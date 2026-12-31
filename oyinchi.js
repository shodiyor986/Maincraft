// ====================================
// OYINCHI — harakat, sakrash, suzish, uchish, kamera
// + Raketada bo'lganda harakat to'xtaydi
// + E tugmasi "player:interact" hodisasini yuboradi
// ====================================

let locked=false;
let started=false;

const player={
 x:0,y:0,z:0,
 vy:0,
 yaw:0,pitch:0,
 grounded:false,
 hvx:0,hvz:0,      // gorizontal tezlik
 coyote:0,         // yerdan uzilgach sakrash uchun qolgan vaqt
 jumpBuffer:0,     // Space bosilgandan keyin kutish vaqti
 flying:false
};

const keys={};

// --- Konstantalar ---
const PLAYER_RADIUS=0.3;
const PLAYER_HEIGHT=1.8;
const EYE_HEIGHT=1.62;
const STEP_HEIGHT=1.05;      // bir blokli pog'onaga chiqish
const WALK_SPEED=5;
const SPRINT_SPEED=9;
const ACCEL_GROUND=16;       // yerdagi tezlanish
const ACCEL_AIR=6;           // havodagi tezlanish
const COYOTE_TIME=0.12;
const JUMP_BUFFER_TIME=0.12;
const MOUSE_SENS=0.0022;
const PITCH_LIMIT=1.5;
let footstepTimer=0;

// ====================================
// YORDAMCHI FUNKSIYALAR
// ====================================

function isPlayerInShip(){
 return typeof shipRide!=="undefined" && shipRide && shipRide.active;
}

function isMenuOpen(){
 return typeof blockMenuOpen!=="undefined" && blockMenuOpen;
}

function isInWater(){
 return getBlock(
  Math.floor(player.x),
  Math.floor(player.y+0.9),
  Math.floor(player.z)
 )===WATER;
}

// Qattiq blokmi (suv o'tkazadi)
function solid(x,y,z){
 const id=getBlock(Math.floor(x),Math.floor(y),Math.floor(z));
 return id!==0&&id!==WATER;
}

function hasGroundSupport(){
 return solid(player.x,player.y-0.02,player.z);
}

// O'yinchi (silindr) shu nuqtada joylasha oladimi
function canMove(x,y,z){
 const r=PLAYER_RADIUS;
 const corners=[
  [x-r,z-r],[x+r,z-r],
  [x-r,z+r],[x+r,z+r]
 ];

 for(const [cx,cz] of corners){
  if(solid(cx,y+0.1,cz))return false;                     // oyoq
  if(solid(cx,y+PLAYER_HEIGHT-0.1,cz))return false;       // bosh
 }
 return true;
}

// Kiritishdan yo'nalish (kamera yo'nalishiga nisbatan)
function readMoveInput(){
 let ix=0,iz=0;

 const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);
 const rx=Math.cos(player.yaw), rz=-Math.sin(player.yaw);

 if(keys.KeyW){ix+=fx;iz+=fz;}
 if(keys.KeyS){ix-=fx;iz-=fz;}
 if(keys.KeyD){ix+=rx;iz+=rz;}
 if(keys.KeyA){ix-=rx;iz-=rz;}

 const len=Math.hypot(ix,iz);
 if(len>0){
  ix/=len;
  iz/=len;
 }
 return {ix,iz};
}

// ====================================
// HARAKAT (gorizontal va vertikal)
// ====================================

// Bitta o'q bo'yicha harakat. Devor bo'lsa va allowStep yoqilgan bo'lsa,
// bir blokli pog'onaga chiqadi.
// Qaytaradi: to'siq bo'lganmi
function moveAxis(axis,amount,allowStep){
 if(amount===0)return false;

 const nx=axis==="x"?player.x+amount:player.x;
 const nz=axis==="z"?player.z+amount:player.z;

 if(canMove(nx,player.y,nz)){
  player.x=nx;
  player.z=nz;
  return false;
 }

 if(allowStep){
  const stepY=Math.floor(player.y+0.001)+1;
  if(stepY-player.y<=STEP_HEIGHT && canMove(nx,stepY,nz)){
   player.x=nx;
   player.z=nz;
   player.y=stepY;
   return false;
  }
 }

 return true;
}

// Vertikal harakat. Kichik qadamlarda tekshiriladi, shuning uchun
// o'yinchi blok ichiga tushib ketmaydi va yerga aniq tushadi.
function moveVertical(dy){
 if(dy===0)return;

 const steps=Math.max(1,Math.ceil(Math.abs(dy)/0.25));
 const s=dy/steps;

 for(let i=0;i<steps;i++){
  const ny=player.y+s;

  if(canMove(player.x,ny,player.z)){
   player.y=ny;
   player.grounded=false;
   continue;
  }

  // To'siq: pastga tushayotgan bo'lsa — yer ustiga qo'yamiz
  if(s<0){
   player.y=Math.floor(player.y+s+0.1)+1;
   player.grounded=true;
  }
  player.vy=0;
  return;
 }
}

// ====================================
// YURISH, SAKRASH, SUZISH
// ====================================

function updateWalking(dt,inWater){
 const {ix,iz}=readMoveInput();
 const gravityScale=PlanetSystems.getActive().gravity;

 const sprint=keys.ShiftLeft||keys.ShiftRight;
 let maxSpeed=sprint?SPRINT_SPEED:WALK_SPEED;
 if(inWater)maxSpeed*=0.55;

 // Tezlanish: yerda tez, havoda sekinroq
 const rate=player.grounded?ACCEL_GROUND:ACCEL_AIR;
 const k=Math.min(1,rate*dt);
 player.hvx+=(ix*maxSpeed-player.hvx)*k;
 player.hvz+=(iz*maxSpeed-player.hvz)*k;

 // Coyote time va jump buffer
 if(player.grounded)player.coyote=COYOTE_TIME;
 else player.coyote-=dt;
 player.jumpBuffer-=dt;

 if(!inWater&&player.jumpBuffer>0&&player.coyote>0){
  player.vy=JUMP_V;
  player.grounded=false;
  player.coyote=0;
  player.jumpBuffer=0;
 }

 // Tortishish yoki suzish
 if(inWater){
  // Space — yuqoriga suzish, bo'lmasa asta cho'kish
  const target=keys.Space?3.2:-1.2;
  player.vy+=(target-player.vy)*Math.min(1,6*dt);
  player.grounded=false;
 }else{
  let g=GRAVITY*gravityScale;
  // Tugmani erta qo'yib yuborsangiz sakrash past bo'ladi
  if(player.vy>0&&!keys.Space)g*=2.2;
  else if(player.vy<0)g*=1.4;

  player.vy=Math.max(player.vy-g*dt,-MAX_FALL*Math.sqrt(gravityScale));
 }

 const allowStep=player.grounded||inWater;
 const bx=moveAxis("x",player.hvx*dt,allowStep);
 const bz=moveAxis("z",player.hvz*dt,allowStep);

 // Suvda devorga urilsa, yuqoriga ko'tarilib qirg'oqqa chiqadi
 if((bx||bz)&&inWater){
  player.vy=Math.max(player.vy,5.5);
 }

 if(!inWater&&player.vy<=0&&hasGroundSupport()){
  player.y=Math.floor(player.y-0.02)+1;
  player.vy=0;
  player.grounded=true;
 }else{
  moveVertical(player.vy*dt);
 }
}

// ====================================
// UCHISH REJIMI
// ====================================

function setFlying(on){
 player.flying=!!on;
 player.vy=0;
 player.hvx=0;
 player.hvz=0;
 player.grounded=false;
 player.coyote=0;
 player.jumpBuffer=0;

 const ind=document.getElementById("flight-indicator");
 if(ind)ind.style.display=player.flying?"block":"none";
}

function toggleFlight(){
 if(isPlayerInShip())return;
 setFlying(!player.flying);
 if(typeof showMessage==="function"){
  showMessage(player.flying?"🕊 Uchish yoqildi":"🕊 Uchish o'chirildi");
 }
}

function updateFlight(dt){
 const {ix,iz}=readMoveInput();

 const sprint=keys.ShiftLeft||keys.ShiftRight;
 const hs=sprint?FLY_H_SPEED_SPRINT:FLY_H_SPEED;

 // Gorizontal tezlik: tekis, inertsiya bilan
 const kh=Math.min(1,8*dt);
 player.hvx+=(ix*hs-player.hvx)*kh;
 player.hvz+=(iz*hs-player.hvz)*kh;

 // Vertikal: L yoki Space — yuqoriga, K — pastga, tugmalar yo'q bo'lsa muallaq turadi
 let wantVy=0;
 if(keys.KeyL||keys.Space)wantVy+=FLY_UP_SPEED;
 if(keys.KeyK)wantVy+=FLY_DOWN_SPEED;
 if(player.y>=FLY_MAX_ALTITUDE&&wantVy>0)wantVy=0;

 const kv=Math.min(1,10*dt);
 player.vy+=(wantVy-player.vy)*kv;

 player.grounded=false;
 player.coyote=0;
 player.jumpBuffer=0;

 moveAxis("x",player.hvx*dt,false);
 moveAxis("z",player.hvz*dt,false);
 moveVertical(player.vy*dt);
}

// ====================================
// ASOSIY YANGILASH
// ====================================

function updatePlayer(dt){
 // Raketada bo'lsa, harakatni raketa kodi boshqaradi
 if(isPlayerInShip())return;
 if(dt<=0)return;

 if(player.flying){
  updateFlight(dt);
  return;
 }

 const inWater=isInWater();
 updateWalking(dt,inWater);

 const moving=Math.hypot(player.hvx,player.hvz)>0.75;
 footstepTimer-=dt;
 if(moving&&player.grounded&&!inWater&&footstepTimer<=0){
  const surfaceId=getBlock(
   Math.floor(player.x),
   Math.floor(player.y-0.15),
   Math.floor(player.z)
  );
  if(typeof playGameSound==="function")playGameSound("step",surfaceId);
  footstepTimer=keys.ShiftLeft||keys.ShiftRight?0.28:0.38;
 }

 // Juda pastga tushib ketsa, osmondan qayta tushiriladi
 if(player.y<-20){
  dropFromSky(player.x,player.z);
 }
}

// ====================================
// KAMERA
// ====================================

function updateCamera(){
 camera.position.set(
  player.x,
  player.y+EYE_HEIGHT,
  player.z
 );

 camera.rotation.order="YXZ";
 camera.rotation.y=player.yaw;
 camera.rotation.x=player.pitch;
}

// ====================================
// KLAVIATURA VA SICHQONCHA
// ====================================

document.addEventListener("keydown",e=>{
 keys[e.code]=true;

 const playing=started&&locked&&!isMenuOpen();

 if(e.code==="Space"&&started){
  e.preventDefault();
  if(!e.repeat)player.jumpBuffer=JUMP_BUFFER_TIME;
 }

 if(e.code==="KeyH"&&started&&!e.repeat&&!isMenuOpen()){
  e.preventDefault();
  const help=document.getElementById("help");
  if(help)help.classList.toggle("hidden");
  return;
 }

 if(e.code==="KeyG"&&started&&!e.repeat&&!isMenuOpen()){
  e.preventDefault();
  toggleMapExpanded();
  return;
 }

 if(e.code==="Escape"&&started&&!e.repeat&&
    document.getElementById("top").classList.contains("map-expanded")){
  e.preventDefault();
  toggleMapExpanded(false);
  return;
 }

 if(!playing||e.repeat)return;

 if(e.code==="KeyF"){
  toggleFlight();
  return;
 }

 if(e.code==="KeyE"){
  // Kema kodi shu hodisani tinglaydi (minish / tushish)
  window.dispatchEvent(new CustomEvent("player:interact"));
  return;
 }

 if(e.code==="KeyJ"){
  if(typeof swapHeldHands==="function")swapHeldHands();
  return;
 }

 if(!isPlayerInShip()&&e.code.startsWith("Digit")&&typeof selectSlot==="function"){
  const n=Number(e.code.slice(5));
  if(n>=1&&n<=9)selectSlot(n-1);
 }
});

document.addEventListener("keyup",e=>{
 keys[e.code]=false;
});

// Oyna fokusdan chiqsa, tugmalar "yopishib" qolmasligi uchun
window.addEventListener("blur",()=>{
 for(const k in keys)keys[k]=false;
});

document.addEventListener("mousemove",e=>{
 if(!locked)return;

 // Raketada sichqoncha rul vazifasini bajaradi.
 if(isPlayerInShip()){
  shipRide.yaw-=e.movementX*MOUSE_SENS;
  shipRide.pitch-=e.movementY*MOUSE_SENS;
  shipRide.pitch=Math.max(-1.35,Math.min(1.35,shipRide.pitch));
  return;
 }

 player.yaw-=e.movementX*MOUSE_SENS;
 player.pitch-=e.movementY*MOUSE_SENS;
 player.pitch=Math.max(-PITCH_LIMIT,Math.min(PITCH_LIMIT,player.pitch));
});