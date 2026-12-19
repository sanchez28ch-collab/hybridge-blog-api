'use strict';
const {HttpError}=require('../services/errors');
function errors(err,req,res,next) {
  if(res.headersSent)return next(err);
  let status=500,message='Error interno del servidor';
  if(err instanceof HttpError){status=err.status;message=err.message;}
  else if(err.type==='entity.parse.failed'){status=400;message='JSON inválido';}
  else if(err.type==='entity.too.large'){status=413;message='Cuerpo demasiado grande';}
  else if(err.name==='SequelizeUniqueConstraintError'){status=409;message='El registro ya existe';}
  else if(err.name==='SequelizeForeignKeyConstraintError'){status=409;message='Conflicto de integridad referencial';}
  else if(err.name==='SequelizeValidationError'){status=400;message='Datos inválidos';}
  if(status>=500)console.error(JSON.stringify({level:'error',requestId:req.requestId,type:err.name}));
  res.status(status).json({error:message,requestId:req.requestId});
}
module.exports={errors};
