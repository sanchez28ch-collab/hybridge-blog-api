'use strict';
const express=require('express');
const helmet=require('helmet');
const {rateLimit}=require('express-rate-limit');
const {randomUUID}=require('node:crypto');
const {blogRouter}=require('./routes/blog');
const {createPassport}=require('./middleware/passport');
const {createAuthService}=require('./services/auth');
const {credentials}=require('./services/validation');
const {HttpError}=require('./services/errors');
const {errors}=require('./middleware/errors');

/** Factory: permite iniciar HTTP sin conectar una base de datos en pruebas. */
function createApp(repo,env) {
  const app=express();
  app.disable('x-powered-by');
  if(env.trustProxy)app.set('trust proxy',1);
  app.use((req,res,next)=>{
    const start=Date.now();
    req.requestId=randomUUID();
    res.set('X-Request-Id',req.requestId);
    res.on('finish',()=>console.log(JSON.stringify({level:'info',requestId:req.requestId,
      method:req.method,status:res.statusCode,durationMs:Date.now()-start})));
    next();
  });
  app.use(helmet());
  app.use(express.json({limit:'64kb'}));
  const limiter=rateLimit({windowMs:15*60*1000,limit:15,standardHeaders:'draft-7',legacyHeaders:false,
    message:{error:'Demasiados intentos; intente más tarde'}});
  const {passport,login,protect}=createPassport(repo,env);
  const auth=createAuthService(repo,env);
  app.use(passport.initialize());
  app.get('/',(req,res)=>res.json({message:'Bienvenido a la API de Hybridge Blog Posts',version:'1.0.0',
    endpoints:{health:'/health',authors:'/api/authors',posts:'/api/posts'}}));
  app.get('/health',async(req,res)=>{
    try{await repo.health();res.json({status:'ok',database:'up'});}
    catch{res.status(503).json({status:'unavailable',database:'down'});}
  });
  app.post('/api/signup',limiter,async(req,res)=>res.status(201).json(await auth.signup(req.body)));
  app.post('/api/login',limiter,(req,res,next)=>{
    req.body={...credentials(req.body)};
    next();
  },login,(req,res)=>res.json({token:auth.issue(req.user),token_type:'Bearer'}));
  app.get('/api/profile',protect,(req,res)=>res.json({id:req.user.id,name:req.user.name,email:req.user.email}));
  app.use('/api/authors',blogRouter(repo,'authors',protect));
  app.use('/api/posts',blogRouter(repo,'posts',protect));
  app.use((req,res,next)=>next(new HttpError(404,'Ruta no encontrada')));
  app.use(errors);
  return app;
}
module.exports={createApp};
