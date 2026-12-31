// Suv va lava oqimi: chelakdan quyilgan suyuqliklar uchun yengil voxel simulyatsiyasi.
(()=>{
 "use strict";
 const queue=[];const seen=new Map();let accumulator=0;
 const WATER_STEP=0.18,LAVA_STEP=0.72;
 window.queueFluidFlow=(x,y,z,type,level=0)=>{
  const key=x+","+y+","+z+","+type,old=seen.get(key);
  if(old!==undefined&&old<=level)return;
  seen.set(key,level);queue.push({x,y,z,type,level});
 };
 window.updateFluids=(dt)=>{
  accumulator+=dt;
  if(accumulator<0.16)return;
  accumulator=0;
  let processed=0;
  while(queue.length&&processed<7){
   const node=queue.shift();processed++;
   const {x,y,z,type,level}=node;
   if(getBlock(x,y,z)!==type)continue;
   const limit=type===WATER?5:2;
   const below=y-1;
   if(below>=0&&getBlock(x,below,z)===0){
    setBlock(x,below,z,type);queueFluidFlow(x,below,z,type,0);continue;
   }
   if(level>=limit)continue;
   const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
   for(const [dx,dz] of dirs){
    if(getBlock(x+dx,y,z+dz)!==0)continue;
    setBlock(x+dx,y,z+dz,type);queueFluidFlow(x+dx,y,z+dz,type,level+1);
   }
  }
 };
})();