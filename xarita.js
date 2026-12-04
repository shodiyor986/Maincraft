// O'yinchi joylashuviga ergashadigan mini-xarita.
const mapCanvas=document.getElementById("world-map");
const mapContext=mapCanvas?mapCanvas.getContext("2d"):null;
const mapHints=document.getElementById("map-hints");
const mapFlight=document.getElementById("map-flight");
const mapDistance=document.getElementById("map-distance");
const mapPlanetList=document.getElementById("map-planet-list");
const mapBackdrop=document.getElementById("map-backdrop");
const mapPanel=document.getElementById("top");
let mapSize=mapCanvas?mapCanvas.width:0;
let mapCenter=mapSize/2;
let mapRadius=mapCenter-3;
const mapRange=32;
const planetMarkerColors={
 earth:"#318bd1",moon:"#c8c8cc",mars:"#e45c3d",mercury:"#aaa099",
 venus:"#e1ad4f",europa:"#a7d6e8",titan:"#d69142",pluto:"#b8c5d6"
};
const mapColors={
 earth:{land:"#558b42",mountain:"#8b8276",snow:"#e6eef4"},
 moon:{land:"#85858a",mountain:"#b7b7bb",snow:"#d0d0d5"},
 mars:{land:"#ae583b",mountain:"#76544b",snow:"#e3d0c2"},
 mercury:{land:"#8d8177",mountain:"#b3a79e",snow:"#d8d1c9"},
 venus:{land:"#bf873d",mountain:"#876b47",snow:"#e6c987"},
 europa:{land:"#a8c1cf",mountain:"#718a9a",snow:"#e5f0f5"},
 titan:{land:"#b47a3f",mountain:"#766246",snow:"#d9c9a7"},
 pluto:{land:"#a9b5c5",mountain:"#78869a",snow:"#e7edf4"}
};
let lastMapUpdate=0;

function mapDirection(dx,dz){
 if(Math.abs(dx)>Math.abs(dz))return dx>0?"Sharq →":"G‘arb ←";
 return dz>0?"Janub ↓":"Shimol ↑";
}

function drawPlayerMarker(){
 mapContext.save();
 mapContext.translate(mapCenter,mapCenter);
 mapContext.rotate(-player.yaw);
 mapContext.beginPath();
 mapContext.moveTo(0,-7);
 mapContext.lineTo(5,5);
 mapContext.lineTo(0,3);
 mapContext.lineTo(-5,5);
 mapContext.closePath();
 mapContext.fillStyle="#ffffff";
 mapContext.strokeStyle="#102030";
 mapContext.lineWidth=1.5;
 mapContext.fill();
 mapContext.stroke();
 mapContext.restore();
}

function drawPlanetMap(){
 const world=PlanetSystems.getWorld(PlanetSystems.activeId);
 const palette=mapColors[PlanetSystems.activeId]||mapColors.earth;
 const nearest={water:null,mountain:null,land:null};
 const mountainLevel=21;
 mapContext.fillStyle="#182331";
 mapContext.fillRect(0,0,mapSize,mapSize);

 for(let py=0;py<mapSize;py++){
  for(let px=0;px<mapSize;px++){
   const dx=(px-mapCenter)/mapRadius*mapRange;
   const dz=(py-mapCenter)/mapRadius*mapRange;
   const wx=Math.floor(player.x+dx);
   const wz=Math.floor(player.z+dz);
   const height=world.heightAt(wx,wz);
   const isWater=world.block(wx,height+1,wz)===WATER;
   const category=isWater?"water":height>=mountainLevel?"mountain":"land";
   const surface=world.block(wx,height,wz);
   const color=isWater?"#2878bd":
    surface===8?palette.snow:
    category==="mountain"?palette.mountain:palette.land;
   mapContext.fillStyle=color;
   mapContext.fillRect(px,py,1,1);

   const distanceSquared=dx*dx+dz*dz;
   if(distanceSquared>16&&
      (!nearest[category]||distanceSquared<nearest[category].distanceSquared)){
    nearest[category]={dx,dz,distanceSquared};
   }
  }
 }

 mapContext.save();
 mapContext.beginPath();
 mapContext.arc(mapCenter,mapCenter,mapRadius,0,Math.PI*2);
 mapContext.strokeStyle="#ffffffaa";
 mapContext.lineWidth=1;
 mapContext.stroke();
 mapContext.restore();
 drawPlayerMarker();

 const labels=[];
 if(nearest.water)labels.push("Suv "+mapDirection(nearest.water.dx,nearest.water.dz));
 if(nearest.mountain)labels.push("Tog‘ "+mapDirection(nearest.mountain.dx,nearest.mountain.dz));
 if(nearest.land)labels.push("Quruqlik "+mapDirection(nearest.land.dx,nearest.land.dz));
 mapHints.textContent=labels.length?labels.join(" · "):"Atrofdagi hudud";
}

function drawSpaceMap(){
 let selectedId=shipRide.destinationId||null;
 const right=new THREE.Vector3(1,0,0).applyQuaternion(camera.quaternion);
 const up=new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion);
 const markerRadius=mapRadius*0.72;
 const rocketForward=getRocketForward();

 if(!selectedId){
  let bestDot=-Infinity;
  Object.keys(PlanetSystems.definitions).forEach(id=>{
   const direction=spaceScene.getPlanetDirection(id);
   const dot=direction.dot(rocketForward);
   if(dot>bestDot){
    bestDot=dot;
    selectedId=id;
   }
  });
  if(bestDot<0.72)selectedId=PlanetSystems.activeId;
 }
 if(!selectedId)selectedId=PlanetSystems.activeId;

 const planetName=document.getElementById("planet-name");
 const selectedPlanet=PlanetSystems.definitions[selectedId];
 if(planetName)planetName.textContent=selectedPlanet.emoji+" "+selectedPlanet.name;
 if(mapDistance){
  if(shipRide.destinationId===selectedId){
   mapDistance.textContent="Qolgan masofa: "+
    spaceScene.getRemainingDistance(selectedId)+" km";
  }else{
   mapDistance.textContent="Masofa: "+
    spaceScene.getRemainingDistance(selectedId)+" km";
  }
 }

 mapContext.fillStyle="#050a13";
 mapContext.fillRect(0,0,mapSize,mapSize);
 mapContext.strokeStyle="#55708a88";
 mapContext.lineWidth=1;
 mapContext.beginPath();
 mapContext.arc(mapCenter,mapCenter,mapRadius*0.98,0,Math.PI*2);
 mapContext.stroke();
 mapContext.beginPath();
 mapContext.arc(mapCenter,mapCenter,mapRadius*0.58,0,Math.PI*2);
 mapContext.stroke();
 mapContext.beginPath();
 mapContext.moveTo(mapCenter-mapRadius,mapCenter);
 mapContext.lineTo(mapCenter+mapRadius,mapCenter);
 mapContext.moveTo(mapCenter,mapCenter-mapRadius);
 mapContext.lineTo(mapCenter,mapCenter+mapRadius);
 mapContext.stroke();

 mapContext.beginPath();
 mapContext.arc(mapCenter,mapCenter,3,0,Math.PI*2);
 mapContext.fillStyle="#ffffff";
 mapContext.fill();
 const ids=Object.keys(PlanetSystems.definitions);
 ids.forEach((id,index)=>{
  const direction=spaceScene.getPlanetDirection(id);
  let dx=direction.dot(right);
  let dy=-direction.dot(up);
  let length=Math.hypot(dx,dy);
  if(length<0.08){dx=0;dy=-1;length=1;}
  dx/=length;
  dy/=length;
  const selected=id===selectedId;
  const px=mapCenter+dx*markerRadius;
  const py=mapCenter+dy*markerRadius;
  mapContext.beginPath();
  mapContext.arc(px,py,selected?5:3.5,0,Math.PI*2);
  mapContext.fillStyle=planetMarkerColors[id];
  if(selected){
   mapContext.shadowColor="#fff2a8";
   mapContext.shadowBlur=8;
  }
  mapContext.fill();
  mapContext.shadowBlur=0;
  mapContext.fillStyle="#111820";
  mapContext.font="bold 7px Arial";
  mapContext.textAlign="center";
  mapContext.textBaseline="middle";
  mapContext.fillText(String(index+1),px,py);
 });

 const target=PlanetSystems.definitions[selectedId];
 const direction=spaceScene.getPlanetDirection(selectedId);
 let dx=direction.dot(right);
 let dy=-direction.dot(up);
 const length=Math.hypot(dx,dy)||1;
 dx/=length;
 dy/=length;
 const side=dx>0.3?"o‘ng":dx< -0.3?"chap":"to‘g‘ri";
 const vertical=dy< -0.3?"yuqori":dy>0.3?"past":"markaz";
 if(shipRide.destinationId===selectedId){
  const remaining=spaceScene.getRemainingDistance(selectedId);
  mapHints.textContent="🪐 "+target.name+" — "+vertical+" "+side+" tomonda\n"+
   "Qolgan masofa: "+remaining+" km";
 }else{
  const remaining=spaceScene.getRemainingDistance(selectedId);
  mapHints.textContent="🪐 "+target.name+" — "+vertical+" "+side+" tomonda\n"+
   "Masofa: "+remaining+" km";
 }
}

function updateMapFlight(){
 if(!mapFlight)return;
 mapFlight.classList.toggle("active",shipRide.active);
 if(!shipRide.active){
  mapFlight.textContent="";
  return;
 }
 const verticalSpeed=shipRide.velocity.y;
 let movement="Barqaror";
 if(verticalSpeed>0.5)movement="Ko‘tarilish: "+Math.round(verticalSpeed)+" m/s";
 else if(verticalSpeed< -0.5)movement="Pasayish: "+Math.round(Math.abs(verticalSpeed))+" m/s";
 mapFlight.textContent="Balandlik: "+Math.round(shipRide.altitude)+
  " m · "+movement;
}

function resizeMapCanvas(size){
 if(!mapCanvas||mapSize===size)return;
 mapCanvas.width=size;
 mapCanvas.height=size;
 mapSize=size;
 mapCenter=size/2;
 mapRadius=mapCenter-3;
}

function toggleMapExpanded(force){
 if(!mapPanel||!mapBackdrop)return;
 const expanded=typeof force==="boolean"
  ?force:!mapPanel.classList.contains("map-expanded");
 mapPanel.classList.toggle("map-expanded",expanded);
 mapBackdrop.classList.toggle("open",expanded);
 resizeMapCanvas(expanded?128:72);
 lastMapUpdate=0;
}

mapBackdrop.addEventListener("click",()=>toggleMapExpanded(false));

function updateMiniMap(now){
 if(!mapContext||!started||now-lastMapUpdate<500)return;
 lastMapUpdate=now;
 updateMapFlight();
 const inSpace=shipRide.active&&shipRide.phase==="space";
 mapPanel.classList.toggle("space-map",inSpace);
 if(inSpace){
  drawSpaceMap();
 }else{
  drawPlanetMap();
  if(mapDistance)mapDistance.textContent="";
  const planetName=document.getElementById("planet-name");
  const profile=PlanetSystems.getActive();
  if(planetName)planetName.textContent=profile.emoji+" "+profile.name;
 }
}
