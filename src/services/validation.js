'use strict';
const {HttpError} = require('./errors');
const fail = message => { throw new HttpError(400,message); };
function object(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) fail('Se requiere un objeto JSON');
  return body;
}
function str(value, key, max) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) fail(key + ' inválido');
  return value.trim();
}
function id(value) {
  if (!/^[1-9]\d*$/.test(String(value)) || Number(value) > 2147483647) fail('ID inválido');
  return Number(value);
}
function data(body, kind, partial = false) {
  object(body);
  const fields = kind === 'authors' ? {name:v=>str(v,'name',120)} :
    {title:v=>str(v,'title',200),content:v=>str(v,'content',20000),authorId:id};
  const result = {};
  for (const key of Object.keys(body)) {
    if (!Object.hasOwn(fields,key)) fail('Campo no permitido: '+ key);
  }
  for (const [key, fn] of Object.entries(fields)) {
    if (!partial || Object.hasOwn(body,key)) result[key] = fn(body[key]);
  }
  if (!Object.keys(result).length) fail('No hay campos para actualizar');
  return result;
}
function credentials(body, signup=false) {
  object(body);
  const email = str(body.email,'email',254).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fail('Correo inválido');
  const password = body.password;
  if (typeof password !== 'string' || password.length < (signup ? 12 : 1) || Buffer.byteLength(password)>72) fail('Contraseña inválida (registro: mínimo 12 caracteres; máximo 72 bytes)');
  return {email,password,...(signup ? {name:str(body.name,'name',120)} : {})};
}
function pagination(query) {
  const page = query.page === undefined ? 1 : id(query.page);
  const limit = query.limit === undefined ? 20 : id(query.limit);
  if (limit > 100 || page > 10000) fail('Paginación fuera de rango');
  return {limit,offset:(page-1)*limit};
}
module.exports = {id,data,credentials,pagination};
