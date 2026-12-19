'use strict';
const {Router}=require('express');
const {createBlogService}=require('../services/blog');
const {controller}=require('../controllers/blog');
function blogRouter(repo,kind,protect) {
  const r=Router();
  const c=controller(createBlogService(repo,kind));
  r.get('/',c.list);
  r.get('/:id',c.get);
  r.post('/',protect,c.create);
  r.patch('/:id',protect,c.update);
  r.delete('/:id',protect,c.remove);
  if(kind==='posts') r.delete('/',protect,c.remove);
  return r;
}
module.exports={blogRouter};
