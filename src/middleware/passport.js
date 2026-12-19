'use strict';
const {Passport}=require('passport');
const {Strategy:Local}=require('passport-local');
const {Strategy:JWT,ExtractJwt}=require('passport-jwt');
const bcrypt=require('bcryptjs');
const {issuer,audience}=require('../services/auth');
const {HttpError}=require('../services/errors');
const v=require('../services/validation');

function createPassport(repo,env) {
  const passport=new Passport();
  const dummyHash=bcrypt.hashSync('placeholder-not-a-real-credential',12);
  passport.use('local',new Local({usernameField:'email',passwordField:'password'},async(email,password,done)=>{
    try {
      const input=v.credentials({email,password});
      const user=await repo.userByEmail(input.email);
      const valid=await bcrypt.compare(input.password,user?.password || dummyHash);
      return done(null,user && valid ? user : false);
    } catch(error){return done(error);}
  }));
  passport.use('jwt',new JWT({
    jwtFromRequest:ExtractJwt.fromAuthHeaderAsBearerToken(),secretOrKey:env.jwtSecret,
    algorithms:['HS256'],issuer,audience
  },async(payload,done)=>{
    try {return done(null,await repo.userById(payload.id)||false);}
    catch(error){return done(error);}
  }));
  const guard=type=>(req,res,next)=>passport.authenticate(type,{session:false},(error,user)=>{
    if(error)return next(error);
    if(!user)return next(new HttpError(401,'Credenciales o token inválidos'));
    req.user=user;
    return next();
  })(req,res,next);
  return {passport,login:guard('local'),protect:guard('jwt')};
}
module.exports={createPassport};
