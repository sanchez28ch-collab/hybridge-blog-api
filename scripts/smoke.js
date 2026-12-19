'use strict';
/** Verificación pública y no destructiva contra el despliegue real. */
const assert=require('node:assert/strict');
async function main(){
  const base=process.argv[2];
  if(!base)throw Error('Uso: npm run test:smoke -- https://URL-REAL.onrender.com');
  const url=new URL(base);
  if(!['http:','https:'].includes(url.protocol))throw Error('URL inválida');
  for(const [route,status] of [['/',200],['/health',200],['/api/authors',200],['/api/posts',200],['/api/profile',401]]){
    const response=await fetch(new URL(route,url),{signal:AbortSignal.timeout(120000)});
    const body=await response.json();
    assert.equal(response.status,status,route);
    if(route==='/health')assert.equal(body.database,'up');
    if(['/api/authors','/api/posts'].includes(route))assert.ok(Array.isArray(body),route);
    console.log('OK',route,response.status);
  }
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
