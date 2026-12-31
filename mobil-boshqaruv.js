// MOBIL BOSHQARUV — sensorli joystick, kamera va amallar
(()=>{
 "use strict";
 if(!IS_TOUCH_DEVICE)return;

 const root=document.getElementById("mobile-controls");
 const zone=document.getElementById("mobile-stick-zone");
 const base=document.getElementById("mobile-stick-base");
 const knob=document.getElementById("mobile-stick-knob");
 if(!root||!zone||!base||!knob)return;
 root.classList.add("active");

 const held=new Set();
 function setKey(code,on){
  keys[code]=on;
  if(on)held.add(code);else held.delete(code);
 }
 function clearKeys(){
  held.forEach(code=>keys[code]=false);
  held.clear();
 }

 let stickId=null,lookId=null,lookX=0,lookY=0;
 const radius=43;

 function updateStick(e){
  const r=base.getBoundingClientRect();
  let dx=e.clientX-(r.left+r.width/2);
  let dy=e.clientY-(r.top+r.height/2);
  const len=Math.hypot(dx,dy),scale=len>radius?radius/len:1;
  dx*=scale;dy*=scale;
  knob.style.transform="translate("+dx+"px,"+dy+"px)";
  const nx=dx/radius,ny=dy/radius;
  setKey("KeyW",ny<-.24);
  setKey("KeyS",ny>.24);
  setKey("KeyA",nx<-.24);
  setKey("KeyD",nx>.24);
 }

 zone.addEventListener("pointerdown",e=>{
  if(stickId!==null)return;
  stickId=e.pointerId;
  zone.setPointerCapture(e.pointerId);
  updateStick(e);
  e.preventDefault();
 });
 zone.addEventListener("pointermove",e=>{
  if(e.pointerId===stickId)updateStick(e);
 });
 function releaseStick(e){
  if(e.pointerId!==stickId)return;
  stickId=null;
  ["KeyW","KeyA","KeyS","KeyD"].forEach(k=>setKey(k,false));
  knob.style.transform="translate(0,0)";
 }
 zone.addEventListener("pointerup",releaseStick);
 zone.addEventListener("pointercancel",releaseStick);

 // WebGL canvas asosiy.js faylida keyinroq yaratiladi.
 // DOMContentLoaded'da uni minimap canvasidan ajratib olamiz.
 function attachCameraLook(){
  const gameCanvas=document.querySelector("canvas:not(#world-map)");
  if(!gameCanvas)return;
  let touchStartX=0,touchStartY=0,touchMoved=false,touchStartedAt=0,touchHoldTimer=null,touchHoldActive=false,touchBreakInterval=null;
  const sendTouchAction=button=>document.dispatchEvent(new MouseEvent("mousedown",{bubbles:true,button,clientX:innerWidth/2,clientY:innerHeight/2}));
  const stopTouchMining=()=>{
   if(touchHoldTimer){clearTimeout(touchHoldTimer);touchHoldTimer=null;}
   if(touchBreakInterval){clearInterval(touchBreakInterval);touchBreakInterval=null;}
  };
  gameCanvas.addEventListener("pointerdown",e=>{
   if(e.pointerType==="mouse"||lookId!==null)return;
   lookId=e.pointerId;lookX=e.clientX;lookY=e.clientY;
   touchStartX=e.clientX;touchStartY=e.clientY;touchStartedAt=performance.now();
   touchMoved=false;touchHoldActive=false;stopTouchMining();
   touchHoldTimer=setTimeout(()=>{
    if(lookId===e.pointerId&&!touchMoved){
     touchHoldActive=true;sendTouchAction(0);
     touchBreakInterval=setInterval(()=>sendTouchAction(0),240);
    }
   },420);
   try{gameCanvas.setPointerCapture(e.pointerId);}catch(_){}
   e.preventDefault();
  },{passive:false});
  gameCanvas.addEventListener("pointermove",e=>{
   if(e.pointerId!==lookId)return;
   if(Math.hypot(e.clientX-touchStartX,e.clientY-touchStartY)>12){
    touchMoved=true;if(!touchHoldActive)stopTouchMining();
   }
   const dx=e.clientX-lookX,dy=e.clientY-lookY;
   lookX=e.clientX;lookY=e.clientY;
   if(typeof shipRide!=="undefined"&&shipRide.active){
    shipRide.yaw-=dx*MOUSE_SENS*1.7;
    shipRide.pitch-=dy*MOUSE_SENS*1.7;
    shipRide.pitch=Math.max(-1.35,Math.min(1.35,shipRide.pitch));
   }else{
    player.yaw-=dx*MOUSE_SENS*1.7;
    player.pitch-=dy*MOUSE_SENS*1.7;
    player.pitch=Math.max(-PITCH_LIMIT,Math.min(PITCH_LIMIT,player.pitch));
   }
   e.preventDefault();
  },{passive:false});
  const endLook=e=>{
   if(e.pointerId!==lookId)return;
   stopTouchMining();
   if(!touchMoved&&!touchHoldActive&&performance.now()-touchStartedAt<420)sendTouchAction(2);
   lookId=null;
  };
  gameCanvas.addEventListener("pointerup",endLook);
  gameCanvas.addEventListener("pointercancel",e=>{
   if(e.pointerId!==lookId)return;
   stopTouchMining();lookId=null;
  });
 }
 if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded",attachCameraLook,{once:true});
 }else{
  attachCameraLook();
 }

 root.querySelectorAll("[data-key]").forEach(btn=>{
  const code=btn.dataset.key;
  btn.addEventListener("pointerdown",e=>{
   e.preventDefault();
   btn.setPointerCapture(e.pointerId);
   setKey(code,true);
   if(code==="Space")player.jumpBuffer=JUMP_BUFFER_TIME;
   if(code==="KeyE")window.dispatchEvent(new CustomEvent("player:interact"));
   if(code==="KeyF")toggleFlight();
  });
  const up=e=>{e.preventDefault();setKey(code,false);};
  btn.addEventListener("pointerup",up);
  btn.addEventListener("pointercancel",up);
  btn.addEventListener("lostpointercapture",()=>setKey(code,false));
 });

 function tap(button){
  if(!started||blockMenuOpen)return;
  document.dispatchEvent(new MouseEvent("mousedown",{
   bubbles:true,button:button.dataset.action==="break"?0:2,
   clientX:innerWidth/2,clientY:innerHeight/2
  }));
 }
 root.querySelectorAll("[data-action]").forEach(btn=>{
  btn.addEventListener("pointerdown",e=>{
   e.preventDefault();
   tap(btn);
  });
 });
 document.addEventListener("visibilitychange",()=>{if(document.hidden)clearKeys();});
 window.addEventListener("blur",clearKeys);
})();