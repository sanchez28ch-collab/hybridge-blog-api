'use strict';
const {readdirSync}=require('node:fs');
const {join}=require('node:path');
const {spawnSync}=require('node:child_process');
function walk(dir) {
  return readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?
    walk(join(dir,e.name)):e.name.endsWith('.js')?[join(dir,e.name)]:[]);
}
const files=['index.js',...['src','migrations','test','scripts'].flatMap(walk)];
for(const file of files){
  const result=spawnSync(process.execPath,['--check',file],{stdio:'inherit'});
  if(result.status!==0)process.exit(1);
}
console.log('Sintaxis válida: '+files.length+' archivos.');
