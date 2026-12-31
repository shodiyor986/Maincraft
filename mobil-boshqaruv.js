// MOBIL BOSHQARUV — sensorli joystick, kamera va amallar
(()=>{
 "use strict";
 if(!IS_TOUCH_DEVICE)return;
 const root=document.getElementById("mobile-controls");
 const canvas=document.querySelector("canvas");
 const zone=document.getElementById("mobile-stick-zone");
 const base=document.getElementById("mobile-stick-base");
 const knob=document.getElementById("mobile-stick-knob");
 if(!root||!zone||!base||!knob)return;
 root.classList.add("active");
 const held=new Set();
 function setKey(code,on){
  keys[code]=on;
  if(on)held.add(code); else held.delete(code);
 }
 function clearKeys(){ for(const code of held)keys[code]=false; held.clear(); }
 let stickId=null, lookId=null, sx=0,sy=0,lookX=0,lookY=0;
 const radius=43;
 function updateStick(e){
  const r=base.getBoundingClientRect();
  let dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2);
  const len=Math.hypot(dx,dy),scale=len>radius?radius/len:1;
  dx*=scale;dy*=scale;
  knob.style.transform="translate("+dx+"px,"+dy+"px)";
  const nx=dx/radius,ny=dy/radius;
  setKey("KeyW",ny<-.24);setKey("KeyS",ny>.24);
  setKey("KeyA",nx<-.24);setKey("KeyD",nx>.24);
 }
 zone.addEventListener("pointerdown",e=>{
  if(stickId!==null)return;stickId=e.pointerId;zone.setPointerCapture(e.pointerId);updateStick(e);e.preventDefault();
 });
 zone.addEventListener("pointermove",e=>{if(e.pointerId===stickId)updateStick(e);});
 function releaseStick(e){if(e.pointerId!==stickId)return;stickId=null;["KeyW","KeyA","KeyS","KeyD"].forEach(k=>setKey(k,false));knob.style.transform="translate(0,0)";}
 zone.addEventListener("pointerup",releaseStick);zone.addEventListener("pointercancel",releaseStick);
 function lookStart(e){
  if(e.pointerType==="mouse"||lookId!==null)return;
  lookId=e.pointerId;lookX=e.clientX;lookY=e.clientY;
  canvas.setPointerCapture?.(e.pointerId);e.preventDefault();
 }
 function lookMove(e){
  if(e.pointerId!==lookId)return;
  const dx=e.clientX-lookX,dy=e.clientY-lookY;lookX=e.clientX;lookY=e.clientY;
  player.yaw-=dx*MOUSE_SENS*1.7;player.pitch-=dy*MOUSE_SENS*1.7;
  player.pitch=Math.max(-PITCH_LIMIT,Math.min(PITCH_LIMIT,player.pitch));e.preventDefault();
 }
 function lookEnd(e){if(e.pointerId===lookId)lookId=null;}
 canvas.addEventListener("pointerdown",lookStart,{passive:false});
 canvas.addEventListener("pointermove",lookMove,{passive:false});
 canvas.addEventListener("pointerup",lookEnd);canvas.addEventListener("pointercancel",lookEnd);
 root.querySelectorAll("[data-key]").forEach(btn=>{
  const code=btn.dataset.key;
  btn.addEventListener("pointerdown",e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);setKey(code,true);if(code==="Space")player.jumpBuffer=JUMP_BUFFER_TIME;if(code==="KeyE")window.dispatchEvent(new CustomEvent("player:interact"));if(code==="KeyF")toggleFlight();});
  const up=e=>{e.preventDefault();setKey(code,false);};
  btn.addEventListener("pointerup",up);btn.addEventListener("pointercancel",up);btn.addEventListener("lostpointercapture",()=>setKey(code,false));
 });
 function tap(button){
  if(!locked||blockMenuOpen)return;
  const which=button.dataset.action==="break"?0:2;
  document.dispatchEvent(new MouseEvent("mousedown",{bubbles:true,button:which,clientX:innerWidth/2,clientY:innerHeight/2}));
 }
 root.querySelectorAll("[data-action]").forEach(btn=>{
  btn.addEventListener("pointerdown",e=>{e.preventDefault();tap(btn);});
 });
 document.addEventListener("visibilitychange",()=>{if(document.hidden)clearKeys();});
 window.addEventListener("blur",clearKeys);
})();
