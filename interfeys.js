// ====================================
// INTERFEYS — inventar, hotbar, blok sindirish/qo'yish
// + BLOKLAR MENYUSI (B tugmasi) + DRAG & DROP
// + BOSIB TANLASH + 1–9 RAQAMLARI BILAN SLOTGA O'TKAZISH
// + KEMA HUD (pitch/yaw, tezlik, Q tugmasi, sayyora)
// ====================================

// ====================================
// INVENTAR (hotbar)
// ====================================

const inventory=[1,2,3,4,5,6,7,8,10];
let selected=0;

const hotbar=document.getElementById("hotbar");

function drawInventory(){
 hotbar.innerHTML="";

 inventory.forEach((id,i)=>{
  const el=document.createElement("div");
  el.className="slot"+(i===selected?" active":"");

  const t=tileFor(id,0);
  const col=t%ATLAS_TILES;
  const row=Math.floor(t/ATLAS_TILES);

  el.innerHTML=
   '<small>'+(i+1)+'</small>'+
   '<span class="icon" style="background-image:url('+ATLAS.url+');'+
   'background-position:'+(col/15*100)+'% '+(row/15*100)+'%"></span>';

  hotbar.appendChild(el);
 });
}

function selectSlot(n){
 selected=n;
 drawInventory();
}

drawInventory();

// ====================================
// XABAR
// ====================================

let messageTimer;

function showMessage(t){
 const el=document.getElementById("message");
 if(!el)return;
 el.textContent=t;
 el.style.display="block";

 clearTimeout(messageTimer);

 messageTimer=setTimeout(()=>{
  el.style.display="none";
 },2000);
}

// ====================================
// KEMA HUD
// ====================================

function updateShipHint(){
 const hintEl=document.getElementById("ship-hint");
 if(!hintEl)return;

 // Kema rejimida
 if(typeof shipRide!=="undefined" && shipRide.active){
  const alt=Math.floor(shipRide.altitude);
  const speed=Math.floor(shipRide.velocity.length());

  const pitchDeg=Math.round(shipRide.pitch*180/Math.PI);
  const yawDeg=Math.round(((shipRide.yaw*180/Math.PI)%360+360)%360);

  let phaseLabel="";
  if(shipRide.phase==="ground")phaseLabel="🌍 YERDA";
  else if(shipRide.phase==="atmosphere")phaseLabel="☁️ ATMOSFERA";
  else phaseLabel="✨ KOSMOSDA";

  let planetInfo="";
  if(shipRide.landedPlanet){
   const p=shipRide.landedPlanet;
   planetInfo="<br><span style='color:#ffcc44'>🛬 Qo'nilgan: "+p.emoji+" "+p.name+
    " (g: "+p.gravity+" m/s²)</span>";
  }

  const thrustColor=shipRide.thrusting?"#ff8833":"#8ce36c";
  const thrustText=shipRide.thrusting?"🔥 DVIGATEL YONMOQDA":"⚪ DVIGATEL O'CHIQ";

  let controls="";
  if(shipRide.phase==="space"){
   controls="W — burun pastga | S — burun yuqoriga | A/D — burun chap/o'ng | Q — gaz | E — tushish";
  }else{
   controls="W/S — burun | A/D — yo'nalish | Q — gaz | E — tushish";
  }

  hintEl.innerHTML=
   "🚀 "+phaseLabel+" | Balandlik: "+alt+" m | Tezlik: "+speed+" m/s"+
   "<br><span style='color:#88ccff'>Pitch: "+pitchDeg+"° | Yaw: "+yawDeg+"°</span>"+
   " | <span style='color:"+thrustColor+"'>"+thrustText+"</span>"+
   planetInfo+
   "<br><span style='font-size:12px;opacity:0.85'>"+controls+"</span>";

  hintEl.style.display="block";

  // Raketa alangasini boshqarish
  if(shipRide.ref && shipRide.ref.userData.flameGroup){
   shipRide.ref.userData.flameGroup.visible=shipRide.thrusting;
  }

  return;
 }

 // Yaqin raketaga minish
 if(typeof nearbyShip!=="undefined" && nearbyShip){
  hintEl.innerHTML="🚀 <b>E</b> — raketaga minish";
  hintEl.style.display="block";
  return;
 }

 hintEl.style.display="none";
}

// ====================================
// RAYCASTER
// ====================================

const raycaster=new THREE.Raycaster();
raycaster.far=7;

let target=null;

function findTarget(){
 if(typeof shipRide!=="undefined" && shipRide.active){
  target=null;
  return;
 }

 raycaster.setFromCamera(new THREE.Vector2(0,0),camera);

 const objects=[];
 for(const c of chunks.values()){
  if(c.mesh)objects.push(c.mesh);
 }

 if(typeof shipBlockMeshes!=="undefined"){
  for(const mesh of shipBlockMeshes.values()){
   objects.push(mesh);
  }
 }

 const hits=raycaster.intersectObjects(objects,true);
 target=null;

 if(!hits.length)return;

 const hit=hits[0];

 let hitObj=hit.object;
 while(hitObj.parent && !hitObj.userData.isShipBlock){
  hitObj=hitObj.parent;
 }

 if(hitObj.userData.isShipBlock){
  target={
   x:hitObj.userData.bx,
   y:hitObj.userData.by,
   z:hitObj.userData.bz,
   normal:new THREE.Vector3(0,1,0)
  };
  return;
 }

 const n=hit.face.normal;
 const p=hit.point.clone().addScaledVector(n,-0.01);

 target={
  x:Math.floor(p.x),
  y:Math.floor(p.y),
  z:Math.floor(p.z),
  normal:n.clone()
 };
}

// ====================================
// SICHQONCHA — sindirish / qo'yish
// ====================================

document.addEventListener("mousedown",e=>{
 if(!locked)return;
 if(blockMenuOpen)return;

 if(typeof shipRide!=="undefined" && shipRide.active)return;

 findTarget();
 if(!target)return;

 const {x,y,z,normal}=target;

 if(e.button===0){
  const id=getBlock(x,y,z);
  if(!id||id===WATER)return;

  setBlock(x,y,z,y<=SEA_LEVEL?WATER:0);
  showMessage(BLOCKS[id].name+" sindirildi");
 }

 if(e.button===2){
  const nx=x+normal.x;
  const ny=y+normal.y;
  const nz=z+normal.z;

  if(ny<0||ny>=H)return;

  const px=Math.floor(player.x);
  const pz=Math.floor(player.z);
  const py=Math.floor(player.y);

  if(nx===px&&nz===pz&&ny>=py&&ny<=py+1){
   showMessage("Bu yerga blok qo‘yib bo‘lmaydi");
   return;
  }

  const cur=getBlock(nx,ny,nz);
  if(cur!==0&&cur!==WATER)return;

  const id=inventory[selected];

  setBlock(nx,ny,nz,id);
  showMessage(BLOCKS[id].name+" qo‘yildi");
 }
});

document.addEventListener("contextmenu",e=>{
 e.preventDefault();
});

// ====================================
// BLOKLAR MENYUSI (B tugmasi) + DRAG & DROP
// ====================================

const ALL_BLOCKS=[1,2,3,4,5,6,7,8,9,10];

const blockMenu=document.getElementById("block-menu");
const blockMenuGrid=document.getElementById("block-menu-grid");

let blockMenuOpen=false;
let selectedMenuBlockId=null;
let draggingBlockId=null;
let dragGhost=null;

function buildBlockMenu(){
 blockMenuGrid.innerHTML="";

 ALL_BLOCKS.forEach(id=>{
  const item=document.createElement("div");
  item.className="block-item";
  item.dataset.blockId=id;

  const t=tileFor(id,0);
  const col=t%ATLAS_TILES;
  const row=Math.floor(t/ATLAS_TILES);

  item.innerHTML=
   '<span class="block-icon" style="background-image:url('+ATLAS.url+');'+
   'background-position:'+(col/15*100)+'% '+(row/15*100)+'%"></span>'+
   '<span class="block-name">'+BLOCKS[id].name+'</span>';

  item.addEventListener("pointerdown",e=>{
   e.preventDefault();
   selectedMenuBlockId=id;
   highlightSelectedMenuItem();
   startDragBlock(id,e.clientX,e.clientY);
  });

  if(id===10){
   item.title="Ikki marta bosing — 3D raketani ko'rish va uchish";
   item.addEventListener("dblclick", e=>{
    e.preventDefault();
    window.open("kos.html", "_blank");
   });
  }

  blockMenuGrid.appendChild(item);
 });
}

function highlightSelectedMenuItem(){
 blockMenuGrid.querySelectorAll(".block-item").forEach(el=>{
  el.classList.toggle(
   "selected",
   Number(el.dataset.blockId)===selectedMenuBlockId
  );
 });
}

function startDragBlock(id,startX,startY){
 draggingBlockId=id;

 let started=false;

 function beginGhost(){
  if(started)return;
  started=true;

  dragGhost=document.createElement("div");
  dragGhost.className="drag-ghost";

  const t=tileFor(id,0);
  const col=t%ATLAS_TILES;
  const row=Math.floor(t/ATLAS_TILES);

  dragGhost.innerHTML=
   '<span class="block-icon" style="background-image:url('+ATLAS.url+');'+
   'background-position:'+(col/15*100)+'% '+(row/15*100)+'%"></span>';

  document.body.appendChild(dragGhost);
  moveDragGhost(startX,startY);
 }

 function onMove(e){
  if(!started){
   const dx=e.clientX-startX;
   const dy=e.clientY-startY;
   if(Math.hypot(dx,dy)>5)beginGhost();
   if(!started)return;
  }

  moveDragGhost(e.clientX,e.clientY);

  hotbar.querySelectorAll(".slot").forEach(s=>s.classList.remove("drop-target"));

  const el=document.elementFromPoint(e.clientX,e.clientY);
  if(!el)return;

  const slot=el.closest(".slot");
  if(slot)slot.classList.add("drop-target");
 }

 function onUp(e){
  document.removeEventListener("pointermove",onMove);
  document.removeEventListener("pointerup",onUp);

  if(!started){
   draggingBlockId=null;
   return;
  }

  const el=document.elementFromPoint(e.clientX,e.clientY);

  if(el){
   const slot=el.closest(".slot");
   if(slot){
    const slots=Array.from(hotbar.querySelectorAll(".slot"));
    const idx=slots.indexOf(slot);

    if(idx>=0 && draggingBlockId!==null){
     inventory[idx]=draggingBlockId;
     selected=idx;
     drawInventory();
     showMessage("✅ "+BLOCKS[draggingBlockId].name+" → "+(idx+1)+"-slot");
    }
   }
  }

  hotbar.querySelectorAll(".slot").forEach(s=>s.classList.remove("drop-target"));

  if(dragGhost){dragGhost.remove();dragGhost=null;}
  draggingBlockId=null;
 }

 document.addEventListener("pointermove",onMove);
 document.addEventListener("pointerup",onUp);
}

function moveDragGhost(x,y){
 if(!dragGhost)return;
 dragGhost.style.left=x+"px";
 dragGhost.style.top=y+"px";
}

function openBlockMenu(){
 blockMenuOpen=true;
 selectedMenuBlockId=null;
 buildBlockMenu();
 blockMenu.classList.add("open");

 if(document.pointerLockElement){
  document.exitPointerLock();
 }
}

function closeBlockMenu(){
 blockMenuOpen=false;
 selectedMenuBlockId=null;
 blockMenu.classList.remove("open");

 if(dragGhost){
  dragGhost.remove();
  dragGhost=null;
  draggingBlockId=null;
 }

 window.__menuClosing=true;

 if(typeof started!=="undefined" && started && !locked){
  setTimeout(()=>{
   renderer.domElement.requestPointerLock();

   setTimeout(()=>{
    window.__menuClosing=false;
   }, 300);
  }, 120);
 }else{
  setTimeout(()=>{
   window.__menuClosing=false;
  }, 400);
 }
}

document.addEventListener("keydown",e=>{

 if(e.code==="KeyB" && !e.repeat){
  e.preventDefault();
  if(blockMenuOpen)closeBlockMenu();
  else openBlockMenu();
  return;
 }

 if(e.code==="Escape" && blockMenuOpen){
  e.preventDefault();
  e.stopPropagation();
  closeBlockMenu();
  return;
 }

 if(blockMenuOpen && e.code.startsWith("Digit")){
  const n=Number(e.code.slice(5));

  if(n>=1 && n<=9 && selectedMenuBlockId!==null){
   e.preventDefault();
   e.stopPropagation();

   const idx=n-1;
   inventory[idx]=selectedMenuBlockId;
   selected=idx;
   drawInventory();
   showMessage("✅ "+BLOCKS[selectedMenuBlockId].name+" → "+n+"-slot");
  }
  return;
 }

},true);

document.getElementById("block-menu-close").onclick=closeBlockMenu;

blockMenu.addEventListener("click",e=>{
 if(e.target===blockMenu)closeBlockMenu();
});