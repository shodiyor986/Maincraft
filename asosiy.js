// ====================================
// ASOSIY — sahna, kamera, renderer, o'yin sikli
// + KOSMOSDA TUN (qora osmon, yulduzlar)
// + SAYYORALAR STATSIONAR
// + UY / KOSMOS SPAWN TEKSHIRUVI
// ====================================

// ====================================
// SAHNA
// ====================================

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x87ceeb);
scene.fog=new THREE.Fog(0x87ceeb,42,78);

const camera=new THREE.PerspectiveCamera(
 75,innerWidth/innerHeight,0.1,20000
);

const renderer=new THREE.WebGLRenderer({antialias:false});
renderer.setSize(innerWidth,innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
renderer.outputColorSpace=THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// Yorug'lik
scene.add(new THREE.HemisphereLight(0xffffff,0x68775b,2));

const sun=new THREE.DirectionalLight(0xffffff,1.3);
sun.position.set(50,80,30);
scene.add(sun);

// ====================================
// KOSMOS YULDUZLARI
// ====================================

const starCount=3000;
const starGeo=new THREE.BufferGeometry();
const starPositions=new Float32Array(starCount*3);
const starColors=new Float32Array(starCount*3);

for(let i=0;i<starCount;i++){
 const i3=i*3;
 const r=1500+Math.random()*4000;
 const theta=Math.random()*Math.PI*2;
 const phi=Math.acos(2*Math.random()-1);
 starPositions[i3]  =r*Math.sin(phi)*Math.cos(theta);
 starPositions[i3+1]=r*Math.cos(phi);
 starPositions[i3+2]=r*Math.sin(phi)*Math.sin(theta);

 const c=Math.random();
 if(c<0.7){starColors[i3]=1;starColors[i3+1]=1;starColors[i3+2]=1;}
 else if(c<0.9){starColors[i3]=0.7;starColors[i3+1]=0.85;starColors[i3+2]=1;}
 else{starColors[i3]=1;starColors[i3+1]=0.95;starColors[i3+2]=0.7;}
}

starGeo.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));
starGeo.setAttribute("color", new THREE.BufferAttribute(starColors, 3));

const starMat=new THREE.PointsMaterial({
 size:4,
 vertexColors:true,
 transparent:true,
 opacity:0,
 sizeAttenuation:true,
 blending:THREE.AdditiveBlending,
 depthWrite:false
});

const starField=new THREE.Points(starGeo, starMat);
scene.add(starField);

// ====================================
// QO'SHIMCHA TUGMALAR — faylga saqlash/yuklash
// ====================================

const pausePanel=document.querySelector("#pause .panel");

if(pausePanel && !document.getElementById("saveFile")){
 const wrap=document.createElement("div");
 wrap.style.marginTop="14px";

 const saveFileBtn=document.createElement("button");
 saveFileBtn.id="saveFile";
 saveFileBtn.textContent="📁 FAYLGA";
 saveFileBtn.style.background="#8b5a2b";
 saveFileBtn.style.padding="10px 16px";
 saveFileBtn.style.fontSize="14px";

 const loadFileBtn=document.createElement("button");
 loadFileBtn.id="loadFile";
 loadFileBtn.textContent="📂 FAYLDAN";
 loadFileBtn.style.background="#8b5a2b";
 loadFileBtn.style.padding="10px 16px";
 loadFileBtn.style.fontSize="14px";
 loadFileBtn.style.marginLeft="8px";

 wrap.appendChild(saveFileBtn);
 wrap.appendChild(loadFileBtn);
 pausePanel.appendChild(wrap);
}

// ====================================
// O'YIN BOSHLASH / PAUZA
// ====================================

const start=document.getElementById("start");
const pause=document.getElementById("pause");

function requestLock(){
 renderer.domElement.requestPointerLock();
}

document.getElementById("play").onclick=async ()=>{
 const savedData=await loadGame();

 if(savedData && savedData.player){
  // Saqlangan pozitsiya qo'llanildi
  // (uy yoki kosmos spawn — applyGameState da hal qilingan)
  updateCamera();
 }else{
  // Yangi o'yin — osmondan tushish
  const s=findSpawn();
  dropFromSky(s.x,s.z);
  worldTime=0;
 }

 lastCX=NaN;
 lastCZ=NaN;
 for(const [k,c] of chunks){
  disposeMeshes(c);
  chunks.delete(k);
 }

 if(typeof shipBlockMeshes!=="undefined"){
  for(const k of Array.from(shipBlockMeshes.keys())){
   const p=k.split(",").map(Number);
   removeShipBlockModel(p[0],p[1],p[2]);
  }
 }

 updateWorld();

 setFlying(false);

 started=true;
 start.style.display="none";

 if(!weatherState.loaded){
  fetchRealWeather();
 }else{
  applyWeatherToScene();
 }

 startAutoSave();

 requestLock();
};

document.getElementById("resume").onclick=()=>{
 requestLock();
};

document.getElementById("save").onclick=saveGame;

if(document.getElementById("saveFile")){
 document.getElementById("saveFile").onclick=saveToFileButton;
}
if(document.getElementById("loadFile")){
 document.getElementById("loadFile").onclick=loadFromFileButton;
}

// ====================================
// POINTER LOCK HOLATI
// ====================================

document.addEventListener("pointerlockchange",()=>{
 locked=document.pointerLockElement===renderer.domElement;

 if(locked){
  pause.style.display="none";
  start.style.display="none";
 }else if(started){
  if(typeof blockMenuOpen!=="undefined" && blockMenuOpen){
   pause.style.display="none";
   return;
  }

  if(window.__menuClosing){
   pause.style.display="none";
   return;
  }

  pause.style.display="flex";

  saveToIndexedDB();
  saveToLocalStorage();
  if(saveFileHandle)writeToSaveFile();
 }
});

// ====================================
// KOSMOS EFFEKTI
// ====================================

const SKY_DAY=new THREE.Color(0x87ceeb);
const SKY_ATMO=new THREE.Color(0x1a2a4a);
const SKY_SPACE=new THREE.Color(0x000000);

function updateShipSky(dt){
 if(typeof shipRide==="undefined")return;

 if(!shipRide.active){
  starMat.opacity=Math.max(0, starMat.opacity-dt*2);

  if(typeof planetObjects!=="undefined"){
   for(const po of planetObjects){
    po.mesh.visible=false;
   }
  }
  return;
 }

 const alt=shipRide.altitude;

 if(typeof planetObjects!=="undefined"){
  for(const po of planetObjects){
   po.mesh.visible=shipRide.phase==="space";
  }
 }

 let targetColor;
 let starTarget=0;
 let fogNear=42, fogFar=78;

 if(alt<30){
  targetColor=SKY_DAY.clone();
  starTarget=0;
  fogNear=42;
  fogFar=78;
 }else if(alt<250){
  const t=(alt-30)/220;
  targetColor=SKY_DAY.clone().lerp(SKY_ATMO, t);
  starTarget=t*0.3;
  fogNear=42+t*500;
  fogFar=78+t*900;
 }else{
  const t=Math.min(1, (alt-250)/150);
  targetColor=SKY_ATMO.clone().lerp(SKY_SPACE, t);
  starTarget=1;
  fogNear=1000+t*5000;
  fogFar=5000+t*15000;
 }

 scene.background.lerp(targetColor, Math.min(1, dt*3));
 scene.fog.color.copy(scene.background);
 scene.fog.near+=(fogNear-scene.fog.near)*Math.min(1,dt*2);
 scene.fog.far+=(fogFar-scene.fog.far)*Math.min(1,dt*2);

 starMat.opacity+=(starTarget-starMat.opacity)*Math.min(1,dt*2);

 if(shipRide.ref){
  starField.position.copy(shipRide.ref.position);
 }
}

// ====================================
// SAYYORALAR — STATSIONAR
// ====================================

function updatePlanets(dt){
 if(typeof planetObjects==="undefined")return;

 for(const po of planetObjects){
  if(!po.planet.isStar){
   po.mesh.rotation.y+=dt*0.03;
  }
 }
}

// ====================================
// O'YIN SIKLI
// ====================================

let last=performance.now();
let frame=0;
let planetsCreated=false;

function animate(now){
 requestAnimationFrame(animate);

 const dt=Math.min((now-last)/1000,0.05);
 last=now;

 if(started){
  if(!planetsCreated && typeof createPlanetObjects==="function"){
   createPlanetObjects();
   planetsCreated=true;
  }

  updateWorld();

  const menuOpen=(typeof blockMenuOpen!=="undefined") && blockMenuOpen;

  if(!menuOpen){
   updatePlayer(dt);
   updateCamera();
   findTarget();
  }

  // Kosmosda updateSky() chaqirilmaydi — tun saqlanadi
  const inSpace=(typeof shipRide!=="undefined" &&
                 shipRide.active &&
                 shipRide.phase==="space");

  if(!inSpace){
   updateSky(dt);
  }else{
   sun.intensity=1.2;
  }

  updatePrecipParticles(dt);
  updateCloudParticles(dt);
  updateShipSky(dt);
  updatePlanets(dt);

  if(typeof updateShipHint==="function")updateShipHint();

  const headInWater=getBlock(
   Math.floor(player.x),
   Math.floor(player.y+1.62),
   Math.floor(player.z)
  )===WATER;

  if(headInWater && !inSpace){
   scene.fog.color.set(0x1b4a8a);
   scene.fog.near=1;
   scene.fog.far=18;
   scene.background.set(0x1b4a8a);
  }

  waterMaterial.opacity=0.66+0.06*Math.sin(now/700);

  frame++;
  if(frame%8===0){
   document.getElementById("coords").textContent=
    "X: "+Math.floor(player.x)+
    " | Y: "+Math.floor(player.y)+
    " | Z: "+Math.floor(player.z);

   document.getElementById("status").textContent=
    "Hududlar: "+chunks.size+
    " | "+BLOCKS[inventory[selected]].name;
  }
 }

 renderer.render(scene,camera);
}

// ====================================
// OYNA O'LCHAMI
// ====================================

window.addEventListener("resize",()=>{
 camera.aspect=innerWidth/innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(innerWidth,innerHeight);
});

// ====================================
// BOSHLANG'ICH JOY
// ====================================

const initialSpawn=findSpawn();
dropFromSky(initialSpawn.x,initialSpawn.z);
worldTime=0;

// ====================================
// ANIMATSIYANI BOSHLASH
// ====================================

requestAnimationFrame(animate);