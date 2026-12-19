'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createApp}=require('../src/app');
const {HttpError}=require('../src/services/errors');

/** Doble de persistencia: verifica el contrato HTTP sin usar credenciales reales. */
function fakeRepo() {
  const records={authors:[],posts:[],users:[]};
  let seq=0;
  const repo={
    health:async()=>true,
    createUser:async data=>{
      if(records.users.some(x=>x.email===data.email)){
        const e=new Error();e.name='SequelizeUniqueConstraintError';throw e;
      }
      const user={id:++seq,...data};records.users.push(user);return user;
    },
    userByEmail:async email=>records.users.find(x=>x.email===email),
    userById:async id=>records.users.find(x=>x.id===id),
    list:async(kind,{limit,offset})=>records[kind].slice(offset,offset+limit),
    find:async(kind,id)=>records[kind].find(x=>x.id===id),
    create:async(kind,data)=>{
      if(kind==='posts'&&!records.authors.some(x=>x.id===data.authorId))throw new HttpError(404,'Autor no encontrado');
      const item={id:++seq,...data};records[kind].push(item);return item;
    },
    update:async(kind,id,data)=>{
      const row=records[kind].find(x=>x.id===id);
      return row?Object.assign(row,data):null;
    },
    remove:async(kind,id)=>{
      if(kind==='authors'&&records.posts.some(x=>x.authorId===id))throw new HttpError(409,'El autor tiene publicaciones activas');
      const i=records[kind].findIndex(x=>x.id===id);
      if(i<0)return false;records[kind].splice(i,1);return true;
    }
  };
  return {repo,records};
}
test('Contrato HTTP: autenticación, CRUD, errores y borrado',async t=>{
  const {repo,records}=fakeRepo();
  const app=createApp(repo,{jwtSecret:'a'.repeat(64),signupEnabled:true,trustProxy:false});
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  const base='http://127.0.0.1:'+server.address().port;
  let token,author,post;
  async function req(method,path,status,body,auth=false) {
    const response=await fetch(base+path,{method,headers:{
      ...(body!==undefined?{'Content-Type':'application/json'}:{}),
      ...(auth?{Authorization:'Bearer '+(auth===true?token:auth)}:{})
    },...(body!==undefined?{body:JSON.stringify(body)}:{})});
    const raw=await response.text();
    assert.equal(response.status,status,method+' '+path+' '+raw);
    assert.ok(response.headers.get('x-request-id'));
    return raw?JSON.parse(raw):null;
  }
  await t.test('raíz y salud',async()=>{await req('GET','/',200);await req('GET','/health',200);});
  await t.test('escritura sin token y JWT inválido',async()=>{
    await req('POST','/api/authors',401,{name:'X'});
    await req('GET','/api/profile',401,undefined,'invalid');
  });
  await t.test('registro no expone password y persiste hash',async()=>{
    const data={name:'Estudiante',email:'test@example.test',password:'Test-Password-2026!'};
    const user=await req('POST','/api/signup',201,data);
    assert.equal(user.password,undefined);assert.notEqual(records.users[0].password,data.password);
    await req('POST','/api/signup',409,data);
  });
  await t.test('login y perfil',async()=>{
    await req('POST','/api/login',401,{email:'test@example.test',password:'wrong'});
    const out=await req('POST','/api/login',200,{email:'test@example.test',password:'Test-Password-2026!'});
    token=out.token; assert.equal(out.token_type,'Bearer');
    const profile=await req('GET','/api/profile',200,undefined,true);
    assert.equal(profile.email,'test@example.test');assert.equal(profile.password,undefined);
  });
  await t.test('validación y creación de autor',async()=>{
    await req('POST','/api/authors',400,{name:''},true);
    await req('POST','/api/authors',400,{name:'Test',id:2},true);
    author=await req('POST','/api/authors',201,{name:'Ada'},true);
    await req('GET','/api/authors/'+author.id,200);
  });
  await t.test('creación y actualización de post',async()=>{
    await req('POST','/api/posts',404,{title:'T',content:'C',authorId:999},true);
    post=await req('POST','/api/posts',201,{title:'Primer post',content:'Contenido',authorId:author.id},true);
    const result=await req('PATCH','/api/posts/'+post.id,200,{title:'Actualizado'},true);
    assert.equal(result.content,'Contenido');assert.equal(result.title,'Actualizado');
    await req('GET','/api/posts/'+post.id,200);
  });
  await t.test('paginación, integridad y errores',async()=>{
    const list=await req('GET','/api/posts?page=1&limit=1',200);assert.equal(list.length,1);
    await req('GET','/api/authors?page=0',400);
    await req('DELETE','/api/authors/'+author.id,409,undefined,true);
    await req('PATCH','/api/authors/'+author.id,200,{name:'Ada Lovelace'},true);
    await req('GET','/api/posts/no-id',400);await req('GET','/nope',404);
  });
  await t.test('eliminación de posts por body y autores',async()=>{
    await req('DELETE','/api/posts',204,{id:post.id},true);
    await req('GET','/api/posts/'+post.id,404);
    await req('DELETE','/api/posts',404,{id:post.id},true);
    await req('DELETE','/api/authors/'+author.id,204,undefined,true);
    await req('GET','/api/authors/'+author.id,404);
  });
  await t.test('salud degradada',async()=>{repo.health=async()=>{throw Error('DB');};await req('GET','/health',503);});
});
