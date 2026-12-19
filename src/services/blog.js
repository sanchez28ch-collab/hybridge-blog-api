'use strict';
const {HttpError} = require('./errors');
const v = require('./validation');

function createBlogService(repo,kind) {
  const notFound = () => new HttpError(404,kind==='authors'?'Autor no encontrado':'Publicación no encontrada');
  return {
    list: query=>repo.list(kind,v.pagination(query)),
    get:async value=>{
      const item=await repo.find(kind,v.id(value));
      if (!item) throw notFound();
      return item;
    },
    create: body=>repo.create(kind,v.data(body,kind)),
    update: async (value,body)=>{
      const item=await repo.update(kind,v.id(value),v.data(body,kind,true));
      if (!item) throw notFound();
      return item;
    },
    remove: async value=>{
      if (!await repo.remove(kind,v.id(value))) throw notFound();
    }
  };
}
module.exports = {createBlogService};
