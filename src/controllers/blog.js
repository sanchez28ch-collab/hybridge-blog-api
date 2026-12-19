'use strict';
function controller(service) {
  return {
    list:async(req,res)=>res.json(await service.list(req.query)),
    get:async(req,res)=>res.json(await service.get(req.params.id)),
    create:async(req,res)=>{
      const item=await service.create(req.body);
      res.location(req.baseUrl+'/'+item.id).status(201).json(item);
    },
    update:async(req,res)=>res.json(await service.update(req.params.id,req.body)),
    remove:async(req,res)=>{
      // Se acepta ID en URL (REST clásico) o en body (actividad previa de posts).
      await service.remove(req.params.id ?? req.body?.id);
      res.status(204).end();
    }
  };
}
module.exports={controller};
