// ====================================
// O'YINCHI — harakat, fizika, uchish, kamera
// + REALISTIK RAKETA: W/S/A/D burun, Q gaz
// + H — uyni belgilash / o'chirish
// ====================================

const player={
 x:0,y:0,z:0,
 vy:0,yaw:0,pitch:0,
 grounded:false,
 hvx:0,hvz:0,
 coyote:0,
 jumpBuffer:0
};

let flying=false;
let locked=false;
let started=false;
const keys={};

// ====================================
// RAKETA HOLATI
// ====================================

const shipRide={
 active:false,
 ref:null,
 bx:0, by:0, bz:0,
 altitude:0,

 yaw:0,
 pitch:0,

 velocity:new THREE.Vector3(0,0,0),
 thrusting:false,
 thrustPower:50,
 maxSpeed:250,

 camYaw:0,
 camPitch:0.3,
 camDist:18,

 phase:"ground",
 landedPlanet:null
};

let nearbyShip=null;

// ====================================
// SAYYORALAR (statsionar)
// ====================================

const PLANETS=[
 {
  name:"Yer", emoji:"🌍", color:0x3a7acc, size:300,
  gravity:9.8, landable:true,
  position:new THREE.Vector3(0,-300,0),
  hasAtmosphere:true, atmosphereColor:0x66aaff
 },
 {
  name:"Mars", emoji:"🔴", color:0xcc4422, size:180,
  gravity:3.7, landable:true,
  position:new THREE.Vector3(800,-200,600),
  hasAtmosphere:true, atmosphereColor:0xdd8866
 },
 {
  name:"Oyna", emoji:"🪐", color:0xddcc88, size:350,
  gravity:0, landable:false,
  position:new THREE.Vector3(-1200,-400,900),
  hasRings:true
 },
 {
  name:"Quyosh", emoji:"☀️", color:0xffcc00, size:600,
  gravity:0, landable:false,
  position:new THREE.Vector3(0,-1500,-2000),
  isStar:true
 }
];

const planetObjects=[];

function createPlanetObjects(){
 if(typeof scene==="undefined")return;
 if(planetObjects.length>0)return;

 const sunP=PLANETS.find(p=>p.isStar);
 if(sunP){
  const sunMesh=new THREE.Mesh(
   new THREE.SphereGeometry(sunP.size, 32, 32),
   new THREE.MeshBasicMaterial({color:sunP.color})
  );
  sunMesh.position.copy(sunP.position);
  scene.add(sunMesh);
  planetObjects.push({planet:sunP, mesh:sunMesh});

  const glow=new THREE.PointLight(0xffcc00, 3, 0);
  glow.position.copy(sunMesh.position);
  scene.add(glow);
 }

 for(const p of PLANETS){
  if(p.isStar)continue;

  const mesh=new THREE.Mesh(
   new THREE.SphereGeometry(p.size, 32, 32),
   new THREE.MeshStandardMaterial({
    color:p.color,
    roughness:0.8,
    metalness:0.1,
    emissive:p.color,
    emissiveIntensity:0.12
   })
  );

  mesh.position.copy(p.position);
  scene.add(mesh);

  if(p.hasRings){
   const ringGeo=new THREE.RingGeometry(p.size*1.4, p.size*2.0, 64);
   const ringMat=new THREE.MeshBasicMaterial({
    color:0xeedd99, side:THREE.DoubleSide,
    transparent:true, opacity:0.6
   });
   const ring=new THREE.Mesh(ringGeo, ringMat);
   ring.rotation.x=Math.PI/2.2;
   mesh.add(ring);
  }

  if(p.hasAtmosphere){
   const atmoGeo=new THREE.SphereGeometry(p.size*1.04, 24, 24);
   const atmoMat=new THREE.MeshBasicMaterial({
    color:p.atmosphereColor,
    transparent:true, opacity:0.18,
    side:THREE.BackSide,
    blending:THREE.AdditiveBlending,
    depthWrite:false
   });
   mesh.add(new THREE.Mesh(atmoGeo, atmoMat));
  }

  planetObjects.push({planet:p, mesh});
 }
}

// ====================================
// UCHISH (oddiy)
// ====================================

function setFlying(on){
 flying=on;
 if(on){
  player.vy=0;
  player.grounded=false;
 }
 const el=document.getElementById("flight-indicator");
 if(el)el.style.display=on?"block":"none";
}

// ====================================
// FIZIKA
// ====================================

function solid(x,y,z){
 const id=getBlock(Math.floor(x),Math.floor(y),Math.floor(z));
 return id!==0&&id!==WATER;
}

function canMove(x,y,z){
 const r=0.27;
 const points=[[x-r,z-r],[x+r,z-r],[x-r,z+r],[x+r,z+r]];
 for(const p of points){
  if(solid(p[0],y+0.1,p[1]))return false;
  if(solid(p[0],y+1.5,p[1]))return false;
 }
 return true;
}

function moveAxis(axis,amount){
 if(amount===0)return false;
 const nx=axis==="x"?player.x+amount:player.x;
 const nz=axis==="z"?player.z+amount:player.z;
 if(canMove(nx,player.y,nz)){
  player.x=nx; player.z=nz;
  return false;
 }
 const stepY=Math.floor(player.y+0.1)+0.9;
 if(stepY-player.y<=1.05 && canMove(nx,stepY,nz)){
  player.x=nx; player.z=nz; player.y=stepY;
  return false;
 }
 return true;
}

function moveVertical(dy){
 if(dy===0)return;
 const ny=player.y+dy;
 if(canMove(player.x,ny,player.z)){
  player.y=ny; player.grounded=false;
  return;
 }
 if(dy<0)player.grounded=true;
 player.vy=0;
}

// ====================================
// YAQIN RAKETA
// ====================================

function findNearbyShip(){
 if(shipRide.active){nearbyShip=null;return;}
 if(typeof shipBlockMeshes==="undefined"){nearbyShip=null;return;}

 nearbyShip=null;
 let bestDist=10;

 for(const [k,mesh] of shipBlockMeshes){
  const dx=mesh.position.x-player.x;
  const dy=mesh.position.y-player.y;
  const dz=mesh.position.z-player.z;
  const d=Math.sqrt(dx*dx+dy*dy+dz*dz);
  if(d<bestDist){bestDist=d; nearbyShip=mesh;}
 }
}

// ====================================
// RAKETAGA MINISH
// ====================================

function enterShip(mesh){
 if(!mesh)return;

 shipRide.active=true;
 shipRide.ref=mesh;
 shipRide.bx=mesh.userData.bx;
 shipRide.by=mesh.userData.by;
 shipRide.bz=mesh.userData.bz;
 shipRide.altitude=0;
 shipRide.velocity.set(0,0,0);
 shipRide.thrusting=false;
 shipRide.phase="ground";
 shipRide.landedPlanet=null;

 shipRide.yaw=0;
 shipRide.pitch=0;

 shipRide.camYaw=Math.PI;
 shipRide.camPitch=0.3;
 shipRide.camDist=18;

 setFlying(false);

 player.x=mesh.position.x;
 player.y=mesh.position.y;
 player.z=mesh.position.z;
 player.vy=0;
 player.hvx=0;
 player.hvz=0;

 showMessage("🚀 Raketaga minganingiz! W/S — burun | A/D — yo'nalish | Q — gaz | E — tushish");
}

function exitShip(){
 if(!shipRide.active)return;

 const mesh=shipRide.ref;
 if(mesh){
  player.x=mesh.position.x+4;
  player.y=mesh.position.y;
  player.z=mesh.position.z;
 }

 player.vy=0;
 player.hvx=0;
 player.hvz=0;
 player.grounded=false;

 shipRide.active=false;
 shipRide.ref=null;
 shipRide.phase="ground";
 shipRide.landedPlanet=null;
 shipRide.thrusting=false;

 showMessage("🚪 Raketadan tushdingiz");
}

// ====================================
// SAYYORAGA QO'NISH
// ====================================

function checkPlanetLanding(){
 if(!shipRide.active||!shipRide.ref)return;
 if(planetObjects.length===0)return;

 const mesh=shipRide.ref;

 for(const po of planetObjects){
  const p=po.planet;
  if(!p.landable)continue;

  const dx=mesh.position.x-po.mesh.position.x;
  const dy=mesh.position.y-po.mesh.position.y;
  const dz=mesh.position.z-po.mesh.position.z;
  const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);

  const landDist=p.size+15;
  if(dist<landDist && dist>p.size-10){
   if(!shipRide.landedPlanet || shipRide.landedPlanet.name!==p.name){
    shipRide.landedPlanet=p;
    shipRide.velocity.set(0,0,0);
    shipRide.thrusting=false;

    const dir=new THREE.Vector3(dx,dy,dz).normalize();
    mesh.position.copy(po.mesh.position).addScaledVector(dir, p.size+5);

    shipRide.phase="ground";
    shipRide.altitude=0;

    showMessage(
     p.emoji+" "+p.name+" sayyorasiga qo'ndingiz! "+
     "(Gravitatsiya: "+p.gravity+" m/s²)"
    );
   }
   return;
  }
 }

 if(shipRide.landedPlanet){
  const po=planetObjects.find(o=>o.planet.name===shipRide.landedPlanet.name);
  if(po){
   const dx=mesh.position.x-po.mesh.position.x;
   const dy=mesh.position.y-po.mesh.position.y;
   const dz=mesh.position.z-po.mesh.position.z;
   const dist=Math.sqrt(dx*dx+dy*dy+dz*dz);
   if(dist>po.planet.size+100){
    shipRide.landedPlanet=null;
   }
  }
 }
}

// ====================================
// RAKETA BOSHQARUVI
// ====================================

function updateShipRide(dt){
 if(!shipRide.active||!shipRide.ref)return;

 const mesh=shipRide.ref;

 const rotSpeed=1.5*dt;

 if(keys.KeyW)shipRide.pitch-=rotSpeed;
 if(keys.KeyS)shipRide.pitch+=rotSpeed;
 if(keys.KeyA)shipRide.yaw+=rotSpeed;
 if(keys.KeyD)shipRide.yaw-=rotSpeed;

 shipRide.pitch=Math.max(-1.4, Math.min(1.4, shipRide.pitch));

 shipRide.thrusting=!!keys.KeyQ;

 const forward=new THREE.Vector3(
  -Math.sin(shipRide.yaw)*Math.cos(shipRide.pitch),
  Math.sin(shipRide.pitch),
  -Math.cos(shipRide.yaw)*Math.cos(shipRide.pitch)
 ).normalize();

 if(shipRide.phase==="ground"||shipRide.phase==="atmosphere"){

  if(shipRide.thrusting){
   shipRide.velocity.addScaledVector(forward, shipRide.thrustPower*dt);
  }else{
   shipRide.velocity.y-=GRAVITY*0.3*dt;
  }

  shipRide.velocity.multiplyScalar(Math.max(0, 1-dt*0.5));

  if(shipRide.velocity.length()>80){
   shipRide.velocity.setLength(80);
  }

  mesh.position.addScaledVector(shipRide.velocity, dt);

  mesh.rotation.order="YXZ";
  mesh.rotation.y=shipRide.yaw;
  mesh.rotation.x=shipRide.pitch;

  shipRide.altitude=mesh.position.y-(shipRide.by+0.5);

  if(shipRide.altitude<0){
   mesh.position.y=shipRide.by+0.5;
   shipRide.altitude=0;
   if(shipRide.velocity.y<0)shipRide.velocity.y=0;
   shipRide.velocity.x*=0.9;
   shipRide.velocity.z*=0.9;
  }

  if(shipRide.altitude<30)shipRide.phase="ground";
  else if(shipRide.altitude<250)shipRide.phase="atmosphere";
  else{
   shipRide.phase="space";
   showMessage("✨ KOSMOSGA CHIQDINGIZ! Endi boshqa sayyoralarga uching");
  }

  player.x=mesh.position.x;
  player.y=mesh.position.y;
  player.z=mesh.position.z;
  return;
 }

 if(shipRide.phase==="space"){

  if(shipRide.thrusting){
   shipRide.velocity.addScaledVector(forward, shipRide.thrustPower*dt);
  }else{
   shipRide.velocity.y-=1.5*dt;
  }

  shipRide.velocity.multiplyScalar(Math.max(0, 1-dt*0.02));

  if(shipRide.velocity.length()>shipRide.maxSpeed){
   shipRide.velocity.setLength(shipRide.maxSpeed);
  }

  mesh.position.addScaledVector(shipRide.velocity, dt);

  mesh.rotation.order="YXZ";
  mesh.rotation.y=shipRide.yaw;
  mesh.rotation.x=shipRide.pitch;

  shipRide.altitude=mesh.position.y-(shipRide.by+0.5);

  if(shipRide.altitude<200 && shipRide.altitude>0){
   shipRide.phase="atmosphere";
  }

  player.x=mesh.position.x;
  player.y=mesh.position.y;
  player.z=mesh.position.z;

  checkPlanetLanding();
 }
}

// ====================================
// KLAVIATURA
// ====================================

document.addEventListener("keydown",e=>{
 keys[e.code]=true;

 if(typeof blockMenuOpen!=="undefined" && blockMenuOpen)return;

 // E — raketaga minish / tushish
 if(e.code==="KeyE" && !e.repeat){
  if(shipRide.active)exitShip();
  else if(nearbyShip)enterShip(nearbyShip);
  return;
 }

 // H — uyni belgilash / o'chirish
 if(e.code==="KeyH" && !e.repeat){
  if(typeof setPlayerHome==="function"){
   if(typeof playerHome!=="undefined" && playerHome){
    clearPlayerHome();
   }else{
    setPlayerHome(
     Math.floor(player.x),
     Math.floor(player.y),
     Math.floor(player.z)
    );
   }
  }
  return;
 }

 if(shipRide.active){
  if(e.code==="Space")e.preventDefault();
  return;
 }

 if(e.code==="Space"){
  e.preventDefault();
  if(!e.repeat)player.jumpBuffer=0.12;
 }

 if(e.code.startsWith("Digit")){
  const n=Number(e.code.slice(5));
  if(n>=1&&n<=9)selectSlot(n-1);
 }

 if(e.code==="KeyF"&&!e.repeat){
  setFlying(!flying);
  showMessage(flying?"🕊 Uchish rejimi YOQILDI":"Uchish rejimi O‘CHIRILDI");
 }

 if((e.code==="KeyL"||e.code==="KeyK")&&!flying){
  setFlying(true);
 }
});

document.addEventListener("keyup",e=>{
 keys[e.code]=false;
});

// ====================================
// KAMERA
// ====================================

function updateCamera(){
 if(shipRide.active && shipRide.ref){
  const mesh=shipRide.ref;
  const d=shipRide.camDist;
  const yaw=shipRide.camYaw;
  const pitch=shipRide.camPitch;

  const cx=mesh.position.x+Math.sin(yaw)*Math.cos(pitch)*d;
  const cy=mesh.position.y+Math.sin(pitch)*d;
  const cz=mesh.position.z+Math.cos(yaw)*Math.cos(pitch)*d;

  camera.position.set(cx,cy,cz);
  camera.lookAt(mesh.position.x, mesh.position.y, mesh.position.z);
  return;
 }

 camera.position.set(player.x, player.y+1.62, player.z);
 camera.rotation.order="YXZ";
 camera.rotation.y=player.yaw;
 camera.rotation.x=player.pitch;
}

// ====================================
// SICHQONCHA
// ====================================

document.addEventListener("mousemove",e=>{
 if(!locked)return;
 if(typeof blockMenuOpen!=="undefined" && blockMenuOpen)return;

 if(shipRide.active){
  shipRide.camYaw-=e.movementX*0.005;
  shipRide.camPitch+=e.movementY*0.005;
  shipRide.camPitch=Math.max(-1.4, Math.min(1.4, shipRide.camPitch));
  return;
 }

 player.yaw-=e.movementX*0.0022;
 player.pitch-=e.movementY*0.0022;
 player.pitch=Math.max(-1.5,Math.min(1.5,player.pitch));
});

document.addEventListener("wheel",e=>{
 if(!locked)return;
 if(shipRide.active){
  e.preventDefault();
  shipRide.camDist+=e.deltaY*0.01;
  shipRide.camDist=Math.max(6, Math.min(80, shipRide.camDist));
 }
},{passive:false});

// ====================================
// ASOSIY YANGILANISH
// ====================================

function updatePlayer(dt){
 if(shipRide.active){
  updateShipRide(dt);
  return;
 }

 findNearbyShip();

 const px=Math.floor(player.x);
 const pz=Math.floor(player.z);
 const here=getBlock(px,Math.floor(player.y+0.3),pz);
 const below=getBlock(px,Math.floor(player.y-0.2),pz);
 const inWater=here===WATER||below===WATER;

 if(!inWater&&!canMove(player.x,player.y,player.z)){
  player.y=Math.min(H-3, terrainHeight(Math.floor(player.x),Math.floor(player.z))+27);
  player.vy=0;
  player.grounded=false;
  player.hvx=0;
  player.hvz=0;
 }

 let ix=0,iz=0;
 const fx=-Math.sin(player.yaw);
 const fz=-Math.cos(player.yaw);
 const rx=Math.cos(player.yaw);
 const rz=-Math.sin(player.yaw);

 if(keys.KeyW){ix+=fx;iz+=fz;}
 if(keys.KeyS){ix-=fx;iz-=fz;}
 if(keys.KeyD){ix+=rx;iz+=rz;}
 if(keys.KeyA){ix-=rx;iz-=rz;}

 const len=Math.hypot(ix,iz);
 if(len>0){ix/=len;iz/=len;}

 const sprint=keys.ShiftLeft||keys.ShiftRight;

 if(flying){
  const maxSpeed=sprint?FLY_H_SPEED_SPRINT:FLY_H_SPEED;
  const k=Math.min(1,12*dt);
  player.hvx+=(ix*maxSpeed-player.hvx)*k;
  player.hvz+=(iz*maxSpeed-player.hvz)*k;

  let targetVy=0;
  if(keys.KeyL)targetVy=FLY_UP_SPEED;
  else if(keys.KeyK)targetVy=FLY_DOWN_SPEED;
  player.vy+=(targetVy-player.vy)*Math.min(1,8*dt);

  moveAxis("x",player.hvx*dt);
  moveAxis("z",player.hvz*dt);
  moveVertical(player.vy*dt);

  if(keys.KeyK && player.grounded){
   setFlying(false);
   showMessage("🕊 Uchish rejimi O‘CHIRILDI");
   return;
  }

  player.grounded=false;
  player.coyote=0;
  player.jumpBuffer=0;

  if(player.y>FLY_MAX_ALTITUDE){
   player.y=FLY_MAX_ALTITUDE;
   if(player.vy>0)player.vy=0;
  }
  return;
 }

 let maxSpeed=sprint?9:5;
 if(inWater)maxSpeed*=0.55;

 const rate=player.grounded?16:6;
 const k=Math.min(1,rate*dt);
 player.hvx+=(ix*maxSpeed-player.hvx)*k;
 player.hvz+=(iz*maxSpeed-player.hvz)*k;

 if(player.grounded)player.coyote=0.12;
 else player.coyote-=dt;

 player.jumpBuffer-=dt;

 if(!inWater&&player.jumpBuffer>0&&player.coyote>0){
  player.vy=JUMP_V;
  player.grounded=false;
  player.coyote=0;
  player.jumpBuffer=0;
 }

 if(inWater){
  const target=keys.Space?3.2:-1.2;
  player.vy+=(target-player.vy)*Math.min(1,6*dt);
  player.grounded=false;
 }else{
  let g=GRAVITY;
  if(player.vy>0&&!keys.Space)g*=2.2;
  else if(player.vy<0)g*=1.4;
  player.vy=Math.max(player.vy-g*dt,-MAX_FALL);
 }

 const bx=moveAxis("x",player.hvx*dt);
 const bz=moveAxis("z",player.hvz*dt);

 if((bx||bz)&&inWater){
  player.vy=Math.max(player.vy,5.5);
 }

 moveVertical(player.vy*dt);

 if(player.y<-20){
  const s=findSpawn();
  player.x=s.x; player.z=s.z; player.y=s.h+27;
  player.vy=0; player.hvx=0; player.hvz=0; player.grounded=false;
 }
}