'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createModels}=require('../src/models');
const {createRepositories}=require('../src/repositories');

test('PostgreSQL real: migraciones, relaciones y borrado lógico',{
  skip:process.env.RUN_DB_TESTS!=='true'
},async t=>{
  assert.equal(process.env.NODE_ENV,'test','Solo usar una BD de pruebas desechable');
  assert.ok(process.env.DATABASE_URL_TEST);
  const db=createModels({mode:'test',databaseUrl:process.env.DATABASE_URL_TEST});
  t.after(()=>db.sequelize.close());
  const repo=createRepositories(db);
  await repo.health();
  const author=await repo.create('authors',{name:'Prueba DB'});
  const post=await repo.create('posts',{title:'Prueba',content:'Contenido',authorId:author.id});
  await assert.rejects(repo.remove('authors',author.id),e=>e.status===409);
  await assert.rejects(repo.create('posts',{title:'T',content:'C',authorId:2147483647}),e=>e.status===404);
  await repo.update('posts',post.id,{title:'Editado'});
  assert.equal((await repo.find('posts',post.id)).title,'Editado');
  await repo.remove('posts',post.id);
  assert.equal(await repo.find('posts',post.id),null);
  assert.ok((await db.Post.findByPk(post.id,{paranoid:false})).deletedAt);
  await repo.remove('authors',author.id);
  assert.equal(await repo.find('authors',author.id),null);
});
