'use strict';
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const v = require('./validation');
const {HttpError} = require('./errors');
const issuer='hybridge-blog-api', audience='hybridge-blog-client';
function createAuthService(repo,env) {
  return {
    signup:async body=>{
      if (!env.signupEnabled) throw new HttpError(403,'Registro deshabilitado');
      const input=v.credentials(body,true);
      const user=await repo.createUser({...input,password:await bcrypt.hash(input.password,12)});
      return {id:user.id,name:user.name,email:user.email};
    },
    issue:user=>jwt.sign({id:user.id},env.jwtSecret,{algorithm:'HS256',expiresIn:'1h',issuer,audience})
  };
}
module.exports = {createAuthService,issuer,audience};
