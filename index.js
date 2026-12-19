'use strict';
const {loadEnv}=require('./src/config/env');
const {createModels}=require('./src/models');
const {createRepositories}=require('./src/repositories');
const {createApp}=require('./src/app');

async function main() {
  const env=loadEnv();
  const db=createModels(env);
  try { await db.sequelize.authenticate(); }
  catch(error){await db.sequelize.close();throw error;}
  const server=createApp(createRepositories(db),env).listen(env.port,'0.0.0.0',()=>{
    console.log(JSON.stringify({event:'started',port:env.port,environment:env.mode}));
  });
  server.on('error',async err=>{console.error(err.code||err.name);await db.sequelize.close();process.exit(1);});
  let closing=false;
  for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>{
    if(closing)return;
    closing=true;
    const timer=setTimeout(()=>process.exit(1),10000);timer.unref();
    server.close(async()=>{try{await db.sequelize.close();process.exit(0);}catch{process.exit(1);}});
  });
}
main().catch(error=>{console.error('No se pudo iniciar la API:',error.name);process.exitCode=1;});
