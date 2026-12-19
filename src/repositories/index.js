'use strict';
const {HttpError} = require('../services/errors');

/** Adaptador Sequelize. El servicio depende de este contrato, no del ORM. */
function createRepositories(db) {
  const {Author,Post,User,sequelize} = db;
  const model = kind => kind === 'authors' ? Author : Post;
  const getAuthor = async (id, transaction) => {
    const author = await Author.findByPk(id,{transaction,lock:transaction.LOCK.UPDATE});
    if (!author) throw new HttpError(404,'Autor no encontrado');
    return author;
  };
  return {
    list:(kind, options)=>model(kind).findAll({...options,order:[['id','ASC']]}),
    find:(kind,id)=>model(kind).findByPk(id),
    create:(kind,data)=>sequelize.transaction(async t=>{
      if (kind==='posts') await getAuthor(data.authorId,t);
      return model(kind).create(data,{transaction:t});
    }),
    update:(kind,id,data)=>sequelize.transaction(async t=>{
      // Se bloquea primero al autor destino para coordinar las eliminaciones.
      if (kind==='posts' && data.authorId!==undefined) await getAuthor(data.authorId,t);
      const item=await model(kind).findByPk(id,{transaction:t,lock:t.LOCK.UPDATE});
      if (!item) return null;
      return item.update(data,{transaction:t});
    }),
    remove:(kind,id)=>sequelize.transaction(async t=>{
      const item=await model(kind).findByPk(id,{transaction:t,lock:t.LOCK.UPDATE});
      if (!item) return false;
      if (kind==='authors' && await Post.count({where:{authorId:id},transaction:t})) {
        throw new HttpError(409,'El autor tiene publicaciones activas');
      }
      await item.destroy({transaction:t});
      return true;
    }),
    userByEmail: email=>User.scope('withPassword').findOne({where:{email}}),
    userById: id=>User.findByPk(id),
    createUser: data=>User.create(data),
    health:()=>sequelize.authenticate()
  };
}
module.exports = {createRepositories};
