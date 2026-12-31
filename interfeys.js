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

const heldItemState={
 right:null,
 left:null,
 rightModel:null,
 leftModel:null,
 torchLight:null
};

if(typeof scene!=="undefined"){
 scene.add(camera);
}

function disposeHeldModel(model){
 if(!model)return;
 model.traverse(child=>{
  if(child.geometry)child.geometry.dispose();
  if(child.material){
   if(Array.isArray(child.material)){
    child.material.forEach(material=>material.dispose());
   }else{
    child.material.dispose();
   }
  }
 });
 if(typeof camera!=="undefined")camera.remove(model);
}

function makeHeldBlock(id){
 const group=new THREE.Group();
 const t=typeof tileFor==="function"?tileFor(id,0):0;
 const material=new THREE.MeshLambertMaterial({
  color:t===9?0x4da4ea:
   t===8?0xb34e36:
   t===5||t===6?0x8a5d32:
   t===3?0x8a8a8a:
   t===4?0xdcc58a:
   t===7?0x4e9d43:
   0x77a95a
 });
 const cube=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.22,0.22),material);
 group.add(cube);
 return group;
}

function makeHeldTool(itemId){
 const group=new THREE.Group();
 const isPickaxe=itemId&&itemId.includes("pickaxe");
 const isAxe=itemId&&itemId.includes("axe");
 const isSword=itemId&&itemId.includes("sword");
 const isRod=itemId&&(itemId.includes("fishing")||itemId.includes("spyglass"));
 const isTorch=itemId==="torch_effect";

 if(isTorch){
  const handle=new THREE.Mesh(
   new THREE.CylinderGeometry(0.025,0.035,0.42,8),
   new THREE.MeshLambertMaterial({color:0x7a4a24})
  );
  handle.position.y=-0.12;
  group.add(handle);
  const flame=new THREE.Mesh(
   new THREE.SphereGeometry(0.07,10,8),
   new THREE.MeshBasicMaterial({color:0xff9a32})
  );
  flame.position.y=0.15;
  group.add(flame);
  const glow=new THREE.PointLight(0xff9a32,2.4,9);
  glow.position.set(0,0.16,0);
  group.add(glow);
  heldItemState.torchLight=glow;
  return group;
 }

 const handle=new THREE.Mesh(
  new THREE.CylinderGeometry(0.018,0.028,0.38,8),
  new THREE.MeshLambertMaterial({color:0x755136})
 );
 handle.position.y=-0.12;
 handle.rotation.z=isSword?0.15:0;
 group.add(handle);

 let head;
 if(isPickaxe){
  head=new THREE.Mesh(
   new THREE.BoxGeometry(0.34,0.055,0.055),
   new THREE.MeshLambertMaterial({color:itemId.includes("diamond")?0x69d5ce:itemId.includes("iron")?0xbfc7c9:0x7e6a55})
  );
 }else if(isAxe){
  head=new THREE.Mesh(
   new THREE.BoxGeometry(0.19,0.14,0.06),
   new THREE.MeshLambertMaterial({color:itemId.includes("diamond")?0x69d5ce:itemId.includes("iron")?0xbfc7c9:0x7e6a55})
  );
  head.position.x=0.09;
 }else if(isSword){
  head=new THREE.Mesh(
   new THREE.BoxGeometry(0.055,0.42,0.025),
   new THREE.MeshLambertMaterial({color:itemId.includes("netherite")?0x4b414b:itemId.includes("diamond")?0x69d5ce:itemId.includes("iron")?0xcfd8da:0x9d7b58})
  );
  head.position.y=0.15;
 }else if(isRod){
  head=new THREE.Mesh(
   new THREE.CylinderGeometry(0.035,0.035,0.12,10),
   new THREE.MeshLambertMaterial({color:0x4b7587})
  );
  head.position.y=0.12;
 }else{
  head=new THREE.Mesh(
   new THREE.BoxGeometry(0.16,0.09,0.09),
   new THREE.MeshLambertMaterial({color:0x9a7e5a})
  );
  head.position.y=0.12;
 }
 group.add(head);
 return group;
}

function makeHeldModel(id){
 if(typeof id==="string"){
  if(GAME_ITEMS[id]){
   return makeHeldTool(id);
  }
  return makeHeldTool(String(id));
 }
 if(typeof id==="number"&&BLOCKS[id]){
  return makeHeldBlock(id);
 }
 return null;
}

function attachHeldModel(model,side){
 if(!model||typeof camera==="undefined")return;
 model.position.set(side==="right"?0.48:-0.48,-0.42,-0.78);
 model.rotation.set(-0.12,side==="right"?-0.42:0.42,-0.08);
 model.scale.setScalar(1);
 camera.add(model);
}

function refreshHeldItems(forceRight){
 disposeHeldModel(heldItemState.rightModel);
 disposeHeldModel(heldItemState.leftModel);
 heldItemState.rightModel=null;
 heldItemState.leftModel=null;
 heldItemState.torchLight=null;

 if(forceRight)heldItemState.right=inventory[selected]||null;
 heldItemState.rightModel=makeHeldModel(heldItemState.right);
 attachHeldModel(heldItemState.rightModel,"right");

 if(heldItemState.left){
  heldItemState.leftModel=makeHeldModel(heldItemState.left);
  attachHeldModel(heldItemState.leftModel,"left");
 }
}

function swapHeldHands(){
 if(!heldItemState.right&&!heldItemState.left){
  showMessage("Qo‘lda ushlab turiladigan narsa yo‘q");
  return;
 }
 const previousRight=heldItemState.right;
 heldItemState.right=heldItemState.left;
 heldItemState.left=previousRight;
 refreshHeldItems();
 showMessage("⬅️↔️ Qo‘llar almashdi");
}

let heldSwingTime=0;
function swingHeldItem(){
 heldSwingTime=0.28;
}
function updateHeldItems(dt){
 heldSwingTime=Math.max(0,heldSwingTime-dt);
 [heldItemState.rightModel,heldItemState.leftModel].forEach((model,index)=>{
  if(!model)return;
  const side=index===0?"right":"left";
  model.position.set(
   side==="right"?0.48:-0.48,
   -0.42-(heldSwingTime>0?Math.sin((0.28-heldSwingTime)*12)*0.12:0),
   -0.78
  );
  model.rotation.z=side==="right"?
   (heldSwingTime>0?-0.7:-0.08):
   (heldSwingTime>0?0.7:0.08);
 });
 if(heldItemState.torchLight){
  heldItemState.torchLight.intensity=2.2+Math.sin(performance.now()*0.012)*0.28;
 }
}

function getCatalogName(id){
 return typeof id==="string"
  ?(GAME_ITEMS[id]?.name||id)
  :(BLOCKS[id]?.name||"Blok");
}

function getActiveHeldItem(){
 if(heldItemState&&heldItemState.right!==null&&heldItemState.right!==undefined){
  return heldItemState.right;
 }
 if(heldItemState&&heldItemState.left!==null&&heldItemState.left!==undefined){
  return heldItemState.left;
 }
 return inventory[selected];
}

function isToolSuitable(toolId,targetId){
 if(typeof toolId!=="string")return false;
 if(toolId.includes("pickaxe")){
  return targetId===3||targetId===7||targetId>=11||(
   BLOCKS[targetId]&&/tosh|stone|g'isht|brick|metal|temir|olmos|bazalt|prizmarin/i.test(BLOCKS[targetId].name)
  );
 }
 if(toolId.includes("axe")){
  return targetId===5||targetId===6||(
   BLOCKS[targetId]&&/yog‘och|daraxt|taxta|taxtasi|jungi|akasiya|kayin|olmaxon|mangrov/i.test(BLOCKS[targetId].name)
  );
 }
 if(toolId.includes("shovel")){
  return targetId===2||targetId===4||targetId===8||(
   BLOCKS[targetId]&&/tuproq|qum|loy|qor|mud/i.test(BLOCKS[targetId].name)
  );
 }
 if(toolId.includes("sword")){
  return false;
 }
 if(toolId==="shears"){
  return targetId===6||targetId===7||(
   BLOCKS[targetId]&&/yaprog|barg|g'ul|chop|liana/i.test(BLOCKS[targetId].name)
  );
 }
 return false;
}

function drawInventory(){
 hotbar.innerHTML="";

 inventory.forEach((id,i)=>{
  const el=document.createElement("div");
  el.className="slot"+(i===selected?" active":"");
  if(typeof id==="string"){
   el.innerHTML='<small>'+((i+1))+'</small>'+
    '<span class="game-item-icon">'+(GAME_ITEMS[id]?.icon||"◆")+'</span>';
  }else{
   const t=tileFor(id,0);
   const col=t%ATLAS_TILES;
   const row=Math.floor(t/ATLAS_TILES);
   el.innerHTML=
    '<small>'+((i+1))+'</small>'+
    '<span class="icon" style="background-image:url('+ATLAS.url+');'+
    'background-position:'+(col/15*100)+'% '+(row/15*100)+'%"></span>';
  }

  hotbar.appendChild(el);
 });
}

function selectSlot(n){
 selected=n;
 drawInventory();
  refreshHeldItems(true);
  if(inventory[selected]==="spyglass"&&typeof camera!=="undefined"){
   camera.fov=35;
   camera.updateProjectionMatrix();
  }else if(typeof camera!=="undefined"){
   camera.fov=72;
   camera.updateProjectionMatrix();
  }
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
 if(typeof shipRide!=="undefined"&&shipRide.ref&&shipRide.ref.userData.flameGroup){
  shipRide.ref.userData.flameGroup.visible=shipRide.active&&shipRide.thrusting;
 }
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
 if(!locked && !IS_TOUCH_DEVICE)return;
 if(blockMenuOpen)return;

 if(typeof shipRide!=="undefined" && shipRide.active)return;
 if(e.button===0&&typeof swingHeldItem==="function")swingHeldItem();

 findTarget();
 if(!target)return;

 const {x,y,z,normal}=target;

 if(e.button===0){
  const id=getBlock(x,y,z);
   if(!id)return;
   const heldAtStart=getActiveHeldItem();
   if((id===WATER||id===LAVA)&&heldAtStart==="bucket"){
    setBlock(x,y,z,0);inventory[selected]=id===WATER?"water_bucket":"lava_bucket";
    refreshHeldItems(true);showMessage(id===WATER?"🪣 Suv chelakka olindi":"🪣 Lava chelakka olindi");return;
   }
   if(id===WATER||id===LAVA)return;

  const targetName=BLOCKS[id]?.name||"";
  if(/yotoq/i.test(targetName)){
   worldTime=2370;
   if(typeof updateSky==="function")updateSky(0);
   showMessage("🛏 Ertalab tong otildi");
   return;
  }
  if(/eshik/i.test(targetName)){
   setBlock(x,y,z,0);
   playGameSound("place",5);
   showMessage("🚪 Eshik ochildi");
   return;
  }

  const held=getActiveHeldItem();
  if(held==="torch_effect"||held==="flint_steel"){
   spawnBlockParticles(x,y,z,0xff7a32);
   playGameSound("place",8);
   showMessage(held==="torch_effect"
    ?"🕯 Mash'ala: bu blok yonayotgan joy sifatida belgilandi"
    :"🔥 Chaqmoq uchqun chiqardi");
   return;
  }
  if(typeof held==="string"&&(
   held.includes("bow")||held.includes("crossbow")||
   held.includes("trident")||held==="arrow"
   ) ){
   playGameSound("effect");
    if(typeof THREE!=="undefined"){
     const projectile=new THREE.Mesh(
      held.includes("crossbow")||held.includes("trident")
       ?new THREE.ConeGeometry(0.08,0.55,8)
       :new THREE.CylinderGeometry(0.018,0.018,0.65,8),
      new THREE.MeshBasicMaterial({
       color:held.includes("trident")?0x7de5ff:0xbca16d
      })
     );
     projectile.position.copy(camera.position);
     projectile.quaternion.copy(camera.quaternion);
     projectile.userData.velocity=new THREE.Vector3();
     camera.getWorldDirection(projectile.userData.velocity);
     projectile.userData.velocity.multiplyScalar(18);
     projectile.userData.life=4;
     scene.add(projectile);
     if(!window.gameProjectiles)window.gameProjectiles=[];
     window.gameProjectiles.push(projectile);
    }
    showMessage("🏹 Qurol ishlatildi");
   return;
  }
  if(typeof held==="string"&&held.includes("sword")){
   spawnBlockParticles(x,y,z,0xffdd55);
   playGameSound("break",id);
   showMessage("⚔ "+getCatalogName(id)+" qilich bilan urildi");
   return;
  }
  if(held==="shears"){
   if(isToolSuitable(held,id)){
    setBlock(x,y,z,0);
    spawnBlockParticles(x,y,z,0x69aa55);
    showMessage("✂ Barglar qaychi bilan olindi");
   }else{
    showMessage("Qaychi bilan faqat barg/yaproq to‘planadi");
   }
   return;
  }
  if(typeof held==="string"&&(
     held.includes("pickaxe")||held.includes("axe")||held.includes("shovel")
  ) ){
   const suitable=isToolSuitable(held,id);
   if(!suitable){
    playGameSound("step",id);
    showMessage("Bu vosita bu blok uchun mos emas");
    return;
   }
  }

  setBlock(x,y,z,y<=SEA_LEVEL?WATER:0);
  spawnBlockParticles(x,y,z);
  playGameSound("break",id);
  showMessage(getCatalogName(id)+" sindirildi");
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
   if(cur!==0&&cur!==WATER&&cur!==LAVA)return;

   const id=inventory[selected];
   if(id==="water_bucket"||id==="lava_bucket"){
    const fluid=id==="water_bucket"?WATER:LAVA;
    if(cur!==0){showMessage("Suyuqlik quyish uchun bo‘sh joy tanlang");return;}
    setBlock(nx,ny,nz,fluid);
    if(typeof queueFluidFlow==="function")queueFluidFlow(nx,ny,nz,fluid,0);
    inventory[selected]="bucket";refreshHeldItems(true);playGameSound("place",fluid);
    showMessage(fluid===WATER?"💧 Suv oqishni boshladi":"🔥 Lava oqishni boshladi");return;
   }
   const heldName=typeof id==="number"?BLOCKS[id]?.name:"";
   if(heldName&&/yotoq/i.test(heldName)){
    setBlock(nx,ny,nz,id);
    worldTime=2370;
    if(typeof updateSky==="function")updateSky(0);
    showMessage("🛏 Yotoqqa yotdingiz — erta tongga o‘tildi");
    return;
   }
   if(heldName&&/eshik/i.test(heldName)){
    setBlock(nx,ny,nz,id);
    showMessage("🚪 Eshiq qo‘yildi");
    return;
   }
   if(heldName&&/deraza/i.test(heldName)){
    setBlock(nx,ny,nz,id);
    showMessage("🪟 Deraza qo‘yildi");
    return;
   }
   if(typeof id==="string"){
    if(id==="flint_steel"){
     spawnBlockParticles(nx,ny,nz,0xff7a32);
     playGameSound("place",8);
     showMessage("🔥 Chaqmoq bilan uchqun chiqarildi");
    }else if(id==="torch_effect"){
     heldItemState.left=id;
     refreshHeldItems();
     playGameSound("place",8);
     showMessage("🕯 Mash'ala yonib turibdi");
    }else if(id==="minecart"||id==="minecart_chest"||id==="minecart_tnt"||
       id==="boat"||id==="sled"){
     const mesh=new THREE.Mesh(
      new THREE.BoxGeometry(id==="boat"?1.8:1.2,
       id==="sled"?0.18:0.5,
       id==="boat"?0.75:1.0),
      new THREE.MeshLambertMaterial({
       color:id==="minecart_tnt"?0xb94735:
        id==="minecart_chest"?0xb27a3e:
        id==="boat"?0x9e6837:
        id==="sled"?0x7f91a1:0x65727d
      })
     );
     mesh.position.set(nx,ny+0.5,nz);
     scene.add(mesh);
     playGameSound("place",5);
     showMessage("Transport qo‘yildi: "+GAME_ITEMS[id].name);
    }else if(GAME_ITEMS[id]?.category==="effect"){
     playGameEffect(id,nx,ny,nz);
     showMessage(GAME_ITEMS[id].name+" ishlatildi");
    }else{
     showMessage(GAME_ITEMS[id]?.name+" tanlandi");
    }
    return;
   }
   if(BLOCKS[id]?.entity==="rocket"){
    if(shipRide.ref){
     shipRide.ref.position.set(nx,ny+1,nz);
     shipRide.position.copy(shipRide.ref.position);
    }
    playGameSound("place");
    showMessage("🚀 Raketa qo‘yildi — E bilan mining");
    return;
   }
   setBlock(nx,ny,nz,id);
   playGameSound("place",id);
   showMessage(getCatalogName(id)+" qo‘yildi");
 }
});

document.addEventListener("contextmenu",e=>{
 e.preventDefault();
});

// ====================================
// BLOKLAR MENYUSI (B tugmasi) + DRAG & DROP
// ====================================

const ALL_BLOCKS=Object.keys(BLOCKS).map(Number);
ALL_BLOCKS.forEach(id=>{
 if(BLOCKS[id]&&!BLOCKS[id].category)BLOCKS[id].category="block";
});
Object.entries(GAME_ITEMS).forEach(([id,item])=>{
 item.category=item.category||"tool";
});
const ALL_CATALOG=[...ALL_BLOCKS.map(id=>({id,type:"block"})),
 ...Object.entries(GAME_ITEMS).map(([id,item])=>({id,type:item.category}))];
let blockMenuCategory="all";

const blockMenu=document.getElementById("block-menu");
const blockMenuGrid=document.getElementById("block-menu-grid");

let blockMenuOpen=false;
let selectedMenuBlockId=null;
let draggingBlockId=null;
let dragGhost=null;

const blockMenuSearch=document.getElementById("block-menu-search");
if(blockMenuSearch){
 blockMenuSearch.addEventListener("input",buildBlockMenu);
}
document.querySelectorAll("#block-menu-categories button").forEach(button=>{
 button.addEventListener("click",()=>{
  blockMenuCategory=button.dataset.category||"all";
  document.querySelectorAll("#block-menu-categories button").forEach(b=>b.classList.remove("active"));
  button.classList.add("active");
  buildBlockMenu();
 });
});

function buildBlockMenu(){
 blockMenuGrid.innerHTML="";
 const query=(document.getElementById("block-menu-search")?.value||"").trim().toLowerCase();
 ALL_CATALOG.forEach(entry=>{
  const id=entry.id;
  const catalogItem=entry.type==="block"?BLOCKS[id]:GAME_ITEMS[id];
  if(!catalogItem)return;
  if(blockMenuCategory==="block"&&entry.type==="block"){}
  else if(blockMenuCategory==="all"){}
  else if(blockMenuCategory!==entry.type)return;
  if(query&&!catalogItem.name.toLowerCase().includes(query)&&!String(id).includes(query))return;
  const item=document.createElement("div");
  item.className="block-item";
  item.dataset.blockId=id;

  if(entry.type==="block"){
   const t=tileFor(id,0);
   const col=t%ATLAS_TILES;
   const row=Math.floor(t/ATLAS_TILES);
   item.innerHTML=
    '<span class="block-icon" style="background-image:url('+ATLAS.url+');'+
    'background-position:'+(col/15*100)+'% '+(row/15*100)+'%"></span>'+
    '<span class="block-name">'+catalogItem.name+'</span>';
  }else{
   item.innerHTML='<span class="game-item-icon">'+catalogItem.icon+'</span>'+
    '<span class="block-name">'+catalogItem.name+'</span>';
  }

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
   String(el.dataset.blockId)===String(selectedMenuBlockId)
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
   if(typeof id==="string"){
    dragGhost.innerHTML='<span class="game-item-icon">'+(GAME_ITEMS[id]?.icon||"◆")+'</span>';
   }else{
    const t=tileFor(id,0);
    const col=t%ATLAS_TILES;
    const row=Math.floor(t/ATLAS_TILES);
    dragGhost.innerHTML=
     '<span class="block-icon" style="background-image:url('+ATLAS.url+');'+
     'background-position:'+(col/15*100)+'% '+(row/15*100)+'%"></span>';
   }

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
     playGameSound("place");
     showMessage("✅ "+getCatalogName(draggingBlockId)+" → "+(idx+1)+"-slot");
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

 if(typeof started!=="undefined" && started && !IS_TOUCH_DEVICE && !locked){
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
   playGameSound("place");
   showMessage("✅ "+getCatalogName(selectedMenuBlockId)+" → "+n+"-slot");
  }
  return;
 }

},true);

document.getElementById("block-menu-close").onclick=closeBlockMenu;

blockMenu.addEventListener("click",e=>{
 if(e.target===blockMenu)closeBlockMenu();
});

let gameAudioContext=null;
let rocketAudioNodes=null;

function playGameSound(type,blockId){
 try{
  gameAudioContext=gameAudioContext||(window.AudioContext||window.webkitAudioContext
   ?new (window.AudioContext||window.webkitAudioContext)():null);
  if(!gameAudioContext)return;
  const oscillator=gameAudioContext.createOscillator();
  const gain=gameAudioContext.createGain();
  oscillator.connect(gain);
  gain.connect(gameAudioContext.destination);
  const now=gameAudioContext.currentTime;
  let start=320,duration=0.1,volume=0.06,wave="triangle";
  if(type==="step"){
   duration=0.055;volume=0.035;start=110;
   if(blockId===1||blockId===6){start=150;wave="triangle";}
   if(blockId===2||blockId===4){start=95;wave="square";}
   if(blockId===3||blockId>=11){start=175;wave="square";}
   if(blockId===5){start=125;wave="triangle";}
   if(blockId===8){start=210;wave="sine";}
   if(blockId===9){start=260;wave="sine";duration=0.08;}
  }else if(type==="break"){
   wave="square";start=180;duration=0.12;volume=0.08;
   if(blockId===1||blockId===6||blockId===5)start=115;
   if(blockId===3||blockId>=11)start=210;
   if(blockId===4||blockId===8)start=150;
   if(blockId===9){start=340;wave="sine";}
  }else if(type==="place"){
   wave="triangle";start=260;duration=0.09;volume=0.055;
   if(blockId===3||blockId>=11){start=190;wave="square";}
   if(blockId===5||blockId===6){start=220;}
   if(blockId===4||blockId===8){start=300;wave="sine";}
  }
  oscillator.type=wave;
  oscillator.frequency.setValueAtTime(start,now);
  oscillator.frequency.exponentialRampToValueAtTime(
   Math.max(45,start*(type==="step"?0.72:1.45)),now+duration
  );
  gain.gain.setValueAtTime(volume,now);
  gain.gain.exponentialRampToValueAtTime(0.001,now+duration);
  oscillator.start(now);oscillator.stop(now+duration);
 }catch(error){}
}

function updateRocketAudio(thrusting){
 try{
  gameAudioContext=gameAudioContext||(window.AudioContext||window.webkitAudioContext
   ?new (window.AudioContext||window.webkitAudioContext)():null);
  if(!gameAudioContext)return;
  if(thrusting){
   if(rocketAudioNodes)return;
   const oscillator=gameAudioContext.createOscillator();
   const noiseGain=gameAudioContext.createGain();
   const lowpass=gameAudioContext.createBiquadFilter();
   oscillator.type="sawtooth";
   oscillator.frequency.setValueAtTime(48,gameAudioContext.currentTime);
   lowpass.type="lowpass";lowpass.frequency.value=260;
   noiseGain.gain.value=0.09;
   oscillator.connect(lowpass);lowpass.connect(noiseGain);
   noiseGain.connect(gameAudioContext.destination);
   oscillator.start();
   rocketAudioNodes={oscillator,gain:noiseGain,lowpass};
  }else if(rocketAudioNodes){
   const now=gameAudioContext.currentTime;
   rocketAudioNodes.gain.gain.cancelScheduledValues(now);
   rocketAudioNodes.gain.gain.setValueAtTime(rocketAudioNodes.gain.gain.value,now);
   rocketAudioNodes.gain.gain.exponentialRampToValueAtTime(0.001,now+0.12);
   rocketAudioNodes.oscillator.stop(now+0.14);
   rocketAudioNodes=null;
  }
 }catch(error){}
}

function spawnBlockParticles(x,y,z,color){
 if(typeof THREE==="undefined"||typeof scene==="undefined")return;
 const particleColor=color||0xb6c4cf;
 for(let i=0;i<10;i++){
  const particle=new THREE.Mesh(
   new THREE.BoxGeometry(0.08,0.08,0.08),
   new THREE.MeshBasicMaterial({color:particleColor})
  );
  particle.position.set(x+(Math.random()-0.5)*0.8,y+(Math.random()-0.5)*0.8,z+(Math.random()-0.5)*0.8);
  particle.userData.velocity=new THREE.Vector3(
   (Math.random()-0.5)*2,
   Math.random()*2.5,
   (Math.random()-0.5)*2
  );
  particle.userData.life=0.45;
  scene.add(particle);
  if(!window.gameParticles)window.gameParticles=[];
  window.gameParticles.push(particle);
 }
}

function updateGameParticles(dt){
 if(!window.gameParticles)return;
 window.gameParticles=window.gameParticles.filter(particle=>{
  particle.userData.life-=dt;
  particle.position.addScaledVector(particle.userData.velocity,dt);
  particle.userData.velocity.y-=8*dt;
  if(particle.userData.life<=0){
   scene.remove(particle);
   particle.geometry.dispose();
   particle.material.dispose();
   return false;
  }
  return true;
 });
 if(window.gameProjectiles){
  window.gameProjectiles=window.gameProjectiles.filter(projectile=>{
   projectile.userData.life-=dt;
   projectile.position.addScaledVector(projectile.userData.velocity,dt);
   projectile.rotation.x+=dt*2;
   if(projectile.userData.life<=0){
    scene.remove(projectile);
    projectile.geometry.dispose();
    projectile.material.dispose();
    return false;
   }
   return true;
  });
 }
}

function playGameEffect(id,x,y,z){
 playGameSound("effect");
 const colors={
  firework_effect:0xffdd55,torch_effect:0xffa02b,glow_effect:0xaadfff,
  smoke_effect:0x88909a,explosion_effect:0xff5a32,water_effect:0x55b8ff,
  magic_effect:0xc779ff,sound_block:0x72e5ad
 };
 spawnBlockParticles(x,y,z,colors[id]||0xffffff);
 if(id==="explosion_effect"){
  const flash=new THREE.PointLight(0xff7a32,8,12);
  flash.position.set(x,y+1,z);scene.add(flash);
  setTimeout(()=>scene.remove(flash),180);
 }
}