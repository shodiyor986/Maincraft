// KOSMIK SAHNA — Quyosh tizimi, orbitalar va sayyoralararo parvoz
"use strict";

const spaceScene = (() => {
 "use strict";

 let group = null;
 let stars = null;
 let visible = false;
 let transitTimer = 0;
 let destinationId = null;
 const baseTravelTime = 18;
 const baseTravelDistance = 90;
 let travelStartTime = baseTravelTime;
 const planetMeshes = new Map();
 const planetHomePositions = new Map();
 const solarCenter = new THREE.Vector3(0, 0, 0);

 const planetColors = {
  mercury:0x8c8178, venus:0xd49b42, earth:0x318bd1, mars:0xc34c32,
  jupiter:0xc69b70, saturn:0xd6bd83, uranus:0x8acbd0, neptune:0x4269b4,
  moon:0xa9a9ad, europa:0x92b7cc, titan:0xc9873d, pluto:0x99a9c1
 };

 const solarBodies = [
  {id:"mercury",name:"Merkuriy",orbit:22,size:1.35,speed:0.20,texture:"2k_mercury.jpg"},
  {id:"venus",name:"Venera",orbit:32,size:2.5,speed:0.15,texture:"2k_venus_surface.jpg"},
  {id:"earth",name:"Yer",orbit:45,size:2.7,speed:0.12,texture:"2k_earth_daymap.jpg"},
  {id:"mars",name:"Mars",orbit:59,size:2.05,speed:0.095,texture:"2k_mars.jpg"},
  {id:"jupiter",name:"Yupiter",orbit:82,size:7.2,speed:0.052,texture:"2k_jupiter.jpg",decorative:true},
  {id:"saturn",name:"Saturn",orbit:108,size:6.2,speed:0.038,texture:"2k_saturn.jpg",ring:true,decorative:true},
  {id:"uranus",name:"Uran",orbit:132,size:4.1,speed:0.026,texture:"2k_uranus.jpg",decorative:true},
  {id:"neptune",name:"Neptun",orbit:155,size:4.0,speed:0.020,texture:"2k_neptune.jpg",decorative:true},
  {id:"moon",name:"Oy",parent:"earth",orbit:6,size:1.25,speed:0.34,texture:"2k_moon.jpg"},
  {id:"europa",name:"Yevropa",parent:"jupiter",orbit:9,size:1.45,speed:0.22,texture:"2k_moon.jpg"},
  {id:"titan",name:"Titan",parent:"saturn",orbit:10,size:1.7,speed:0.16,textureUrl:"https://assets.science.nasa.gov/dynamicimage/assets/science/psd/photojournal/pia/pia22/pia22770/PIA22770.jpg"},
  {id:"pluto",name:"Pluton",orbit:178,size:1.15,speed:0.014,textureUrl:"https://assets.science.nasa.gov/dynamicimage/assets/science/psd/solar/2023/09/p/l/pluto_color_mapmosaic.jpg"}
 ];

 const textureLoader = new THREE.TextureLoader();
 const textureBase = "https://www.solarsystemscope.com/textures/download/";

 function makeGlow() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const gradient = ctx.createRadialGradient(64,64,4,64,64,64);
  gradient.addColorStop(0,"rgba(255,235,160,0.95)");
  gradient.addColorStop(0.24,"rgba(255,155,45,0.42)");
  gradient.addColorStop(1,"rgba(255,100,20,0)");
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
   map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,
   blending:THREE.AdditiveBlending
  }));
  sprite.position.copy(solarCenter);
  sprite.scale.set(52,52,1);
  return sprite;
 }

 function addNebula() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  const blobs = [
   [105,110,120,"rgba(65,95,210,0.42)"],
   [210,95,105,"rgba(40,175,180,0.34)"],
   [330,140,130,"rgba(135,65,190,0.32)"],
   [420,65,90,"rgba(35,105,185,0.30)"]
  ];
  blobs.forEach(([x,y,r,color]) => {
   const g = ctx.createRadialGradient(x,y,4,x,y,r);
   g.addColorStop(0,color);
   g.addColorStop(1,"rgba(0,0,0,0)");
   ctx.fillStyle = g;
   ctx.fillRect(x-r,y-r,r*2,r*2);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
   map:new THREE.CanvasTexture(canvas),transparent:true,opacity:0.62,
   depthWrite:false,blending:THREE.AdditiveBlending
  }));
  sprite.position.copy(solarCenter).add(new THREE.Vector3(0,0,-85));
  sprite.scale.set(520,280,1);
  group.add(sprite);
 }

 function addMilkyWay() {
  // Protsedurali Somon yo'li: tashqi rasm serveriga bog'liq emas.
  const canvas=document.createElement("canvas");
  canvas.width=1536; canvas.height=768;
  const ctx=canvas.getContext("2d");
  const image=ctx.createImageData(canvas.width,canvas.height);
  for(let y=0;y<canvas.height;y++){
   for(let x=0;x<canvas.width;x++){
    const t=(y/canvas.height)-0.5-(x/canvas.width-0.5)*0.34;
    const band=Math.exp(-(t*t)/(2*0.105*0.105));
    const wisps=0.58+0.22*Math.sin(x*0.021+y*0.013)+0.14*Math.sin(x*0.047-y*0.031);
    const dust=Math.max(0,Math.sin(x*0.009+y*0.027)*Math.cos(x*0.017-y*0.011));
    const n=(Math.random()-0.5)*18;
    const glow=band*wisps*(1-dust*0.52);
    const i=(y*canvas.width+x)*4;
    image.data[i]=Math.max(0,5+glow*112+n);
    image.data[i+1]=Math.max(0,7+glow*91+n*0.8);
    image.data[i+2]=Math.max(0,13+glow*132+n*1.1);
    image.data[i+3]=255;
   }
  }
  ctx.putImageData(image,0,0);
  for(let i=0;i<11500;i++){
   const x=Math.random()*canvas.width,y=Math.random()*canvas.height;
   const size=Math.random()<0.035?1.7:Math.random()*0.85+0.2;
   const alpha=0.25+Math.random()*0.75;
   ctx.fillStyle="rgba(235,240,255,"+alpha+")";
   ctx.fillRect(x,y,size,size);
  }
  const tex=new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  const sky=new THREE.Mesh(
   new THREE.SphereGeometry(680,48,32),
   new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide,depthWrite:false,fog:false})
  );
  sky.userData.spaceBackdrop=true;
  group.add(sky);
 }

 function addOrbit(radius, center, parentGroup) {
  const points = [];
  for (let i=0;i<=180;i++) {
   const a = i/180*Math.PI*2;
   const tilt = radius*0.10*Math.sin(a);
   points.push(center.clone().add(new THREE.Vector3(Math.cos(a)*radius,tilt,Math.sin(a)*radius)));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.LineLoop(geometry,new THREE.LineBasicMaterial({
   color:0x8294aa,transparent:true,opacity:0.3,depthWrite:false
  }));
  (parentGroup || group).add(line);
 }

 function create() {
  if (group) return;
  group = new THREE.Group();

  const starPositions = new Float32Array(1800*3);
  for (let i=0;i<1800;i++) {
   const o=i*3, u=Math.random()*2-1, a=Math.random()*Math.PI*2;
   const r=240+Math.random()*240, ring=Math.sqrt(1-u*u);
   starPositions[o]=Math.cos(a)*ring*r;
   starPositions[o+1]=u*r;
   starPositions[o+2]=Math.sin(a)*ring*r;
  }
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(starPositions,3));
  stars = new THREE.Points(starGeometry,new THREE.PointsMaterial({
   color:0xffffff,size:1.35,sizeAttenuation:false,fog:false
  }));
  group.add(stars);
  addMilkyWay();
  addNebula();

  const sunMaterial = new THREE.MeshBasicMaterial({color:0xffb12e});
  const sun = new THREE.Mesh(new THREE.SphereGeometry(10,32,24),sunMaterial);
  sun.position.copy(solarCenter);
  sun.userData.isSun = true;
  group.add(sun);
  textureLoader.load(textureBase+"2k_sun.jpg", tex => {
   tex.colorSpace=THREE.SRGBColorSpace;
   sunMaterial.map=tex;
   sunMaterial.color.set(0xffffff);
   sunMaterial.needsUpdate=true;
  },undefined,()=>{});
  const sunLight = new THREE.PointLight(0xffe0a0,2.4,520,1.25);
  sunLight.position.copy(solarCenter);
  group.add(sunLight);
  group.add(makeGlow());

  // Quyosh yuzasidan chiqib turadigan alanga tillari va issiq korona.
  const fireCanvas=document.createElement("canvas");
  fireCanvas.width=256; fireCanvas.height=256;
  const fctx=fireCanvas.getContext("2d");
  const fireGradient=fctx.createRadialGradient(128,128,38,128,128,126);
  fireGradient.addColorStop(0,"rgba(255,255,210,1)");
  fireGradient.addColorStop(0.34,"rgba(255,220,75,0.98)");
  fireGradient.addColorStop(0.62,"rgba(255,105,12,0.76)");
  fireGradient.addColorStop(0.82,"rgba(245,35,0,0.28)");
  fireGradient.addColorStop(1,"rgba(255,20,0,0)");
  fctx.fillStyle=fireGradient;fctx.fillRect(0,0,256,256);
  const fireTexture=new THREE.CanvasTexture(fireCanvas);
  const fireGroup=new THREE.Group();
  fireGroup.position.copy(solarCenter);
  group.add(fireGroup);
  const fireLayers=[];
  for(let i=0;i<18;i++){
   const material=new THREE.SpriteMaterial({
    map:fireTexture,color:i%3===0?0xffdf67:(i%3===1?0xff7a18:0xff3b08),
    transparent:true,opacity:0.22+Math.random()*0.28,
    blending:THREE.AdditiveBlending,depthWrite:false
   });
   const flameSprite=new THREE.Sprite(material);
   const angle=i/18*Math.PI*2;
   const radius=10.4+Math.random()*2.8;
   flameSprite.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius,0);
   const scale=5+Math.random()*6;
   flameSprite.scale.set(scale,scale*(1.2+Math.random()*0.8),1);
   flameSprite.userData={angle,radius,phase:Math.random()*Math.PI*2,baseScale:scale};
   fireGroup.add(flameSprite);
   fireLayers.push(flameSprite);
  }
  const coronaCanvas=document.createElement("canvas");
  coronaCanvas.width=128;coronaCanvas.height=128;
  const cctx=coronaCanvas.getContext("2d");
  const corona=cctx.createRadialGradient(64,64,22,64,64,64);
  corona.addColorStop(0,"rgba(255,235,130,0.34)");
  corona.addColorStop(0.45,"rgba(255,130,25,0.22)");
  corona.addColorStop(1,"rgba(255,55,0,0)");
  cctx.fillStyle=corona;cctx.fillRect(0,0,128,128);
  const coronaSprite=new THREE.Sprite(new THREE.SpriteMaterial({
   map:new THREE.CanvasTexture(coronaCanvas),transparent:true,
   blending:THREE.AdditiveBlending,depthWrite:false
  }));
  coronaSprite.position.copy(solarCenter);
  coronaSprite.scale.set(42,42,1);
  group.add(coronaSprite);
  sun.userData.fireGroup=fireGroup;
  sun.userData.fireLayers=fireLayers;
  sun.userData.corona=coronaSprite;

  // Avval asosiy sayyoralar, keyin ularning tabiiy yo'ldoshlari yaratiladi.
  solarBodies.forEach(body => {
   const parentMesh = body.parent ? planetMeshes.get(body.parent) : null;
   const orbitCenter = parentMesh ? new THREE.Vector3(0,0,0) : solarCenter;
   addOrbit(body.orbit,orbitCenter,parentMesh || group);

   const material = new THREE.MeshPhongMaterial({
    color:planetColors[body.id] || 0x8da6c0,
    shininess:18,specular:0x222222
   });
   const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(body.size,body.size>5?32:24,body.size>5?24:18),
    material
   );
   const angle = Math.random()*Math.PI*2;
   sphere.userData.solarId=body.id;
   sphere.userData.planetId=body.decorative?null:body.id;
   sphere.userData.orbitSpeed=body.speed;
   sphere.userData.angle=angle;
   sphere.userData.homeRadius=body.orbit;
   sphere.userData.decorative=!!body.decorative;
   sphere.position.copy(parentMesh ? parentMesh.position : solarCenter).add(new THREE.Vector3(
    Math.cos(angle)*body.orbit,0,Math.sin(angle)*body.orbit
   ));
   group.add(sphere);
   planetMeshes.set(body.id,sphere);
   planetHomePositions.set(body.id,sphere.position.clone());

   if (body.ring) {
    textureLoader.load(textureBase+"2k_saturn_ring_alpha.png", ringTexture => {
     ringTexture.colorSpace=THREE.SRGBColorSpace;
     const ring = new THREE.Mesh(
      new THREE.RingGeometry(body.size*1.35,body.size*2.15,72),
      new THREE.MeshBasicMaterial({
       map:ringTexture,side:THREE.DoubleSide,transparent:true,
       opacity:0.9,depthWrite:false
      })
     );
     ring.rotation.x=Math.PI/2.35;
     sphere.add(ring);
    },undefined,()=>{});
   }

   const textureUrl = body.textureUrl || (body.texture ? textureBase+body.texture : null);
   if (textureUrl) {
    textureLoader.load(textureUrl, tex => {
     tex.colorSpace=THREE.SRGBColorSpace;
     tex.anisotropy=2;
     material.map=tex;
     material.color.set(0xffffff);
     material.needsUpdate=true;
    },undefined,()=>{});
   }

   if (body.id==="earth") {
    textureLoader.load(textureBase+"2k_earth_clouds.jpg",cloudTexture => {
     cloudTexture.colorSpace=THREE.SRGBColorSpace;
     const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(body.size*1.012,24,18),
      new THREE.MeshBasicMaterial({
       color:0xffffff,alphaMap:cloudTexture,transparent:true,
       opacity:0.38,depthWrite:false
      })
     );
     clouds.userData.cloudLayer=true;
     sphere.add(clouds);
    },undefined,()=>{});
   }
  });

  // Mars va Yupiter oralig'idagi asteroidlar kamari.
  const rockCount=650;
  const rockPositions=new Float32Array(rockCount*3);
  const rockColors=new Float32Array(rockCount*3);
  for(let i=0;i<rockCount;i++){
   const a=Math.random()*Math.PI*2;
   const r=67+Math.random()*8;
   const h=(Math.random()-0.5)*2.2;
   const o=i*3;
   rockPositions[o]=solarCenter.x+Math.cos(a)*r;
   rockPositions[o+1]=solarCenter.y+h;
   rockPositions[o+2]=solarCenter.z+Math.sin(a)*r;
   const c=0.35+Math.random()*0.35;
   rockColors[o]=c;rockColors[o+1]=c*0.9;rockColors[o+2]=c*0.8;
  }
  const beltGeometry=new THREE.BufferGeometry();
  beltGeometry.setAttribute("position",new THREE.Float32BufferAttribute(rockPositions,3));
  beltGeometry.setAttribute("color",new THREE.Float32BufferAttribute(rockColors,3));
  const belt=new THREE.Points(beltGeometry,new THREE.PointsMaterial({
   size:0.55,vertexColors:true,sizeAttenuation:true
  }));
  belt.userData.asteroidBelt=true;
  group.add(belt);

  scene.add(group);
  group.visible=false;
 }

 function setVisible(on) {
  create();
  const wasVisible=visible;
  visible=!!on;
  group.visible=visible;
  if (visible && !wasVisible) {
   const forward=new THREE.Vector3(0,0,-1).applyQuaternion(camera.quaternion).normalize();
   group.position.copy(camera.position).addScaledVector(forward,220);
   group.quaternion.identity();
  }
 }

 function getPlanetDirection(id) {
  create();
  const mesh=planetMeshes.get(id);
  if (!mesh) return new THREE.Vector3(0,0,-1);
  // Sayyoraga yo'nalish Quyosh markazidan emas, raketaning hozirgi joyidan hisoblanadi.
  // Shunda ekran markaziga yaqin va past/yuqorida turgan sayyoralar ham to'g'ri nishonga olinadi.
  const worldPosition = new THREE.Vector3();
  mesh.getWorldPosition(worldPosition);
  return worldPosition.sub(camera.position).normalize();
 }

 function orientRocketTowardPlanet(id) {
  // Avtomatik sayyoraga burilish o'chirilgan: raketa yo'nalishini faqat foydalanuvchi boshqaradi.
  return false;
 }

 function beginTravel(id) {
  if (!shipRide.active || shipRide.phase!=="space") {
   showMessage("Sayyoralar orasida uchish uchun avval kosmosga chiqing");
   return false;
  }
  if (!PlanetSystems.definitions[id] || id===PlanetSystems.activeId) {
   showMessage("Boshqa sayyorani tanlang");
   return false;
  }
  showMessage("Raketani kerakli sayyoraga o'zingiz burib uchiring");
  return false;
 }

 function findPlanetAhead() {
  create();
  const forward=getRocketForward();
  let bestId=null,bestDot=0.985;
  Object.keys(PlanetSystems.definitions).forEach(id=>{
   if(id===PlanetSystems.activeId)return;
   const dot=getPlanetDirection(id).dot(forward);
   if(dot>bestDot){bestDot=dot;bestId=id;}
  });
  return bestId;
 }

 function update(dt) {
  if (!group) return;
  if (visible) {
   if(stars)stars.rotation.y+=dt*0.00008;
   const sunMesh=group.children.find(child=>child.userData&&child.userData.isSun);
   if(sunMesh&&sunMesh.userData.fireLayers){
    const t=performance.now()*0.001;
    sunMesh.userData.fireLayers.forEach((flame,i)=>{
     const d=flame.userData;
     const pulse=0.82+0.22*Math.sin(t*3.1+d.phase);
     flame.position.set(Math.cos(d.angle+t*0.12)*d.radius,
      Math.sin(d.angle+t*0.12)*d.radius,Math.sin(t*1.7+d.phase)*1.4);
     flame.scale.set(d.baseScale*pulse,d.baseScale*(1.2+0.22*Math.sin(t*2+d.phase)),1);
     flame.material.opacity=0.18+0.22*(0.5+0.5*Math.sin(t*3.4+d.phase));
    });
    if(sunMesh.userData.corona){
     const pulse=1+0.035*Math.sin(t*2.2);
     sunMesh.userData.corona.scale.set(42*pulse,42*pulse,1);
    }
   }
   group.children.forEach(child=>{
    if(child.userData && child.userData.asteroidBelt)child.rotation.y+=dt*0.012;
    if(!child.userData || !child.userData.solarId)return;
    const id=child.userData.solarId;
    if(transitTimer>0 && id===destinationId)return;
    const body=solarBodies.find(item=>item.id===id);
    const parent=body && body.parent ? planetMeshes.get(body.parent) : null;
    const center=parent ? parent.position : solarCenter;
    child.userData.angle+=child.userData.orbitSpeed*dt;
    const a=child.userData.angle,r=child.userData.homeRadius;
    child.position.copy(center).add(new THREE.Vector3(
     Math.cos(a)*r,Math.sin(a*0.43)*0.9,Math.sin(a)*r
    ));
    child.rotation.y+=dt*0.16;
    planetHomePositions.set(id,child.position.clone());
   });
  }

  // Avtomatik nishonga olish va yo'nalishni o'zgartiradigan tranzit o'chirilgan.

 }

 function cancelTravel() {
  destinationId=null;
  transitTimer=0;
  planetMeshes.forEach((mesh,id)=>{
   const home=planetHomePositions.get(id);
   if(home)mesh.position.copy(home);
   mesh.scale.setScalar(1);
  });
 }

 function getRemainingDistance(id) {
  if(id && destinationId===id && transitTimer>0) {
   return Math.max(0,Math.ceil(baseTravelDistance*transitTimer/baseTravelTime));
  }
  if(id) {
   const mesh=planetMeshes.get(id);
   if(mesh)return Math.max(0,Math.round(mesh.position.clone().sub(solarCenter).length()));
  }
  if(transitTimer<=0)return 0;
  return Math.max(0,Math.round(baseTravelDistance*transitTimer/baseTravelTime));
 }

 return {create,setVisible,beginTravel,update,cancelTravel,getPlanetDirection,getRemainingDistance};
})();

function arriveAtPlanet(id) {
 const profile=PlanetSystems.setActive(id);
 const world=PlanetSystems.getWorld(id);
 const spawn=world.findSpawn();
 const surfaceY=spawn.h+1;
 player.x=spawn.x;
 player.z=spawn.z;
 player.y=surfaceY+28;
 player.vy=-5;
 player.hvx=0;
 player.hvz=0;
 player.grounded=false;
 shipRide.position.set(player.x,player.y,player.z);
 shipRide.velocity.set(0,-5,0);
 shipRide.altitude=28;
 shipRide.phase="atmosphere";
 shipRide.landedPlanet=null;
 shipRide.autoLanding=true;
 shipRide.thrusting=false;
 shipRide.destinationId=null;
 shipRide.travelTimer=0;
 spaceScene.cancelTravel();
 spaceScene.setVisible(false);
 updateCamera();
 showMessage(profile.emoji+" "+profile.name+" atmosferasiga kirdingiz");
}

function selectSpaceDestination(index) {
 const ids=Object.keys(PlanetSystems.definitions);
 if(index<0 || index>=ids.length)return;
 spaceScene.beginTravel(ids[index]);
}

document.addEventListener("keydown",event=>{
 if(!event.repeat && shipRide.active && shipRide.phase==="space" && /^Digit[1-8]$/.test(event.code)) {
  event.preventDefault();
  selectSpaceDestination(Number(event.code.slice(5))-1);
 }
});
