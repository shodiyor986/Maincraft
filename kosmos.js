  const planetColors = {
   earth:0x318bd1,moon:0xa9a9ad,mars:0xc34c32,mercury:0x8c8178,
   venus:0xd49b42,europa:0x92b7cc,titan:0xc9873d,pluto:0x99a9c1
  };
  const solarBodies=[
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
  const textureLoader=new THREE.TextureLoader();
  const textureBase="https://www.solarsystemscope.com/textures/";// Kosmosdagi yulduzlar va sayyoralararo parvoz.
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
 let planetHomePositions = new Map();

 const planetColors = {
  earth: 0x318bd1, moon: 0xa9a9ad, mars: 0xc34c32,
  mercury: 0x8c8178, venus: 0xd49b42, europa: 0x92b7cc,
  titan: 0xc9873d, pluto: 0x99a9c1
 };

 function create() {
  if (group) return;
  group = new THREE.Group();
  const positions = new Float32Array(1800 * 3);
  for (let i = 0; i < 1800; i++) {
   const offset = i * 3;
   const u = Math.random() * 2 - 1;
   const angle = Math.random() * Math.PI * 2;
   const radius = 240 + Math.random() * 240;
   const ring = Math.sqrt(1 - u * u);
   positions[offset] = Math.cos(angle) * ring * radius;
   positions[offset + 1] = u * radius;
   positions[offset + 2] = Math.sin(angle) * ring * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  stars = new THREE.Points(geometry, new THREE.PointsMaterial({
   color: 0xffffff, size: 1.4, sizeAttenuation: false, fog: false
  }));
  group.add(stars);

  const ids = Object.keys(PlanetSystems.definitions);
  ids.forEach((id, index) => {
   const material = new THREE.MeshBasicMaterial({
    color: planetColors[id] || 0xffffff
   });
   const mesh = new THREE.Mesh(new THREE.SphereGeometry(5 + (index % 3) * 1.5, 20, 14), material);
   const angle = index / ids.length * Math.PI * 2;
   mesh.position.set(Math.cos(angle) * 90, (index % 3 - 1) * 9, Math.sin(angle) * 90);
   planetHomePositions.set(id, mesh.position.clone());
   mesh.userData.planetId = id;
   group.add(mesh);
  });
  scene.add(group);
  group.visible = false;
 }

 function setVisible(on) {
  create();
  visible = !!on;
  group.visible = visible;
  if (visible) group.position.copy(camera.position);
 }

 function beginTravel(id) {
  if (!shipRide.active || shipRide.phase !== "space") {
   showMessage("Sayyoralar orasida uchish uchun avval kosmosga chiqing");
   return false;
  }
  if (!PlanetSystems.definitions[id] || id === PlanetSystems.activeId) {
   showMessage("Boshqa sayyorani tanlang");
   return false;
  }
  destinationId = id;
  transitTimer = baseTravelTime;
  travelStartTime = baseTravelTime;
  shipRide.destinationId = id;
  shipRide.travelTimer = transitTimer;
  orientRocketTowardPlanet(id);
  showMessage("🛰 " + PlanetSystems.definitions[id].name + " tomon yo‘l olindi");
  return true;
 }

 function orientRocketTowardPlanet(id) {
  create();
  const planet = group.children.find(child => child.userData.planetId === id);
  if (!planet) return;
  const direction = planet.position.clone().normalize();
  shipRide.yaw = Math.atan2(direction.x, -direction.z);
  shipRide.pitch = Math.acos(THREE.MathUtils.clamp(direction.y, -1, 1));
  shipRide.pitch = THREE.MathUtils.clamp(shipRide.pitch, 0.1, 1.35);
  shipRide.velocity.copy(direction).multiplyScalar(2);
 }

 function findPlanetAhead() {
  create();
  const forward = getRocketForward();
  let bestId = null;
  let bestDot = 0.45;
  Object.keys(PlanetSystems.definitions).forEach(id => {
   if (id === PlanetSystems.activeId) return;
   const direction = getPlanetDirection(id);
   const dot = direction.dot(forward);
   if (dot > bestDot) {
    bestDot = dot;
    bestId = id;
   }
  });
  return bestId;
 }

 function update(dt) {
  if (visible && group) {
   group.position.copy(camera.position);
   if (stars) stars.rotation.y += dt * 0.002;
  }

  if (transitTimer > 0) {
   transitTimer -= dt;
   shipRide.travelTimer = transitTimer;
   const progress = THREE.MathUtils.clamp(
    (travelStartTime - transitTimer) / travelStartTime,
    0,
    1
   );
   if (destinationId) {
    orientRocketTowardPlanet(destinationId);
    shipRide.velocity.addScaledVector(getRocketForward(), 12 * dt);
   }
   if (group) {
    group.children.forEach(child => {
     if (!child.userData || !child.userData.planetId) return;
     const id = child.userData.planetId;
     const home = planetHomePositions.get(id);
     if (!home) return;
     if (id === destinationId) {
      const closePosition = home.clone().normalize().multiplyScalar(
       THREE.MathUtils.lerp(90, 12, progress)
      );
      child.position.copy(closePosition);
      child.scale.setScalar(THREE.MathUtils.lerp(1, 5.5, progress));
     } else {
      child.position.copy(home);
      child.scale.setScalar(1);
     }
    });
   }
   if (transitTimer <= 0 && destinationId) {
    const arriving = destinationId;
    destinationId = null;
    arriveAtPlanet(arriving);
   }
  }
 }

 function cancelTravel() {
  destinationId = null;
  transitTimer = 0;
  if (group) {
   group.children.forEach(child => {
    if (!child.userData || !child.userData.planetId) return;
    const home = planetHomePositions.get(child.userData.planetId);
    if (home) child.position.copy(home);
    child.scale.setScalar(1);
   });
  }
 }

  function getRemainingDistance(id) {
   if (id && destinationId === id && transitTimer > 0) {
    const remainingRatio = transitTimer / baseTravelTime;
    const remainingDistance = Math.ceil(baseTravelDistance * remainingRatio);
    return Math.max(0, remainingDistance);
   }
   if (id) {
    const planet = group && group.children.find(child => child.userData.planetId === id);
    if (planet) return Math.max(0, Math.round(planet.position.length()));
   }
   if (transitTimer <= 0) return 0;
   return Math.max(0, Math.round(baseTravelDistance *
    (transitTimer / baseTravelTime)));
 }

 function getPlanetDirection(id) {
  create();
  const planet = group.children.find(child => child.userData.planetId === id);
  return planet ? planet.position.clone().normalize() : new THREE.Vector3(0, 0, -1);
 }

 return { create, setVisible, beginTravel, update, cancelTravel, getPlanetDirection, getRemainingDistance, findPlanetAhead };
})();

function arriveAtPlanet(id) {
 const profile = PlanetSystems.setActive(id);
 const world = PlanetSystems.getWorld(id);
 const spawn = world.findSpawn();
 const surfaceY = spawn.h + 1;

 player.x = spawn.x;
 player.z = spawn.z;
 player.y = surfaceY + 28;
 player.vy = -5;
 player.hvx = 0;
 player.hvz = 0;
 player.grounded = false;

 shipRide.position.set(player.x, player.y, player.z);
 shipRide.velocity.set(0, -5, 0);
 shipRide.altitude = 28;
 shipRide.phase = "atmosphere";
 shipRide.landedPlanet = null;
 shipRide.autoLanding = true;
 shipRide.thrusting = false;
 shipRide.destinationId = null;
 shipRide.travelTimer = 0;
 spaceScene.cancelTravel();
 spaceScene.setVisible(false);
 updateCamera();
 showMessage(profile.emoji + " " + profile.name + " atmosferasiga kirdingiz");
}

function selectSpaceDestination(index) {
 const ids = Object.keys(PlanetSystems.definitions);
 if (index < 0 || index >= ids.length) return;
 spaceScene.beginTravel(ids[index]);
}

document.addEventListener("keydown", event => {
 if (!event.repeat && shipRide.active && shipRide.phase === "space" &&
     /^Digit[1-8]$/.test(event.code)) {
  event.preventDefault();
  selectSpaceDestination(Number(event.code.slice(5)) - 1);
 }
});  function create() {
   if(group)return;
   group=new THREE.Group();
   planetMeshes=new Map();
   const positions=new Float32Array(2600*3);
   for(let i=0;i<2600;i++){
    const o=i*3,u=Math.random()*2-1,a=Math.random()*Math.PI*2,r=260+Math.random()*260;
    const ring=Math.sqrt(1-u*u);
    positions[o]=Math.cos(a)*ring*r;positions[o+1]=u*r;positions[o+2]=Math.sin(a)*ring*r;
   }
   const starGeometry=new THREE.BufferGeometry();
   starGeometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
   stars=new THREE.Points(starGeometry,new THREE.PointsMaterial({color:0xffffff,size:1.25,sizeAttenuation:false,fog:false}));
   group.add(stars);

   // Galaktika tumanligi — procedural, yengil fon effekti
   const nebulaCanvas=document.createElement("canvas");nebulaCanvas.width=512;nebulaCanvas.height=256;
   const nc=nebulaCanvas.getContext("2d");
   const nebulaBlobs=[
    [105,110,120,"rgba(65,95,210,0.42)"],[210,95,105,"rgba(40,175,180,0.34)"],
    [330,140,130,"rgba(135,65,190,0.32)"],[420,65,90,"rgba(35,105,185,0.30)"]
   ];
   nebulaBlobs.forEach(([x,y,r,color])=>{const g=nc.createRadialGradient(x,y,4,x,y,r);g.addColorStop(0,color);g.addColorStop(1,"rgba(0,0,0,0)");nc.fillStyle=g;nc.fillRect(x-r,y-r,r*2,r*2);});
   const nebulaTexture=new THREE.CanvasTexture(nebulaCanvas);
   const nebula=new THREE.Sprite(new THREE.SpriteMaterial({map:nebulaTexture,transparent:true,opacity:0.62,depthWrite:false,blending:THREE.AdditiveBlending}));
   nebula.position.copy(solarCenter).add(new THREE.Vector3(0,0,-85));nebula.scale.set(520,280,1);group.add(nebula);

   // Quyosh: yorqin sirt, toj nuri va markaziy yorug'lik
   const sunMaterial=new THREE.MeshBasicMaterial({color:0xffb12e});
   const sun=new THREE.Mesh(new THREE.SphereGeometry(10,32,24),sunMaterial);
   sun.position.copy(solarCenter);
   textureLoader.load(textureBase+"download/2k_sun.jpg",tex=>{tex.colorSpace=THREE.SRGBColorSpace;sunMaterial.map=tex;sunMaterial.color.set(0xffffff);sunMaterial.needsUpdate=true;},undefined,()=>{});
   sun.userData.isSun=true;group.add(sun);
   const sunLight=new THREE.PointLight(0xffe0a0,2.4,520,1.25);
   sunLight.position.copy(solarCenter);group.add(sunLight);
   const glowCanvas=document.createElement("canvas");glowCanvas.width=glowCanvas.height=128;
   const gc=glowCanvas.getContext("2d"),grad=gc.createRadialGradient(64,64,4,64,64,64);
   grad.addColorStop(0,"rgba(255,220,130,0.9)");grad.addColorStop(0.22,"rgba(255,150,40,0.38)");grad.addColorStop(1,"rgba(255,100,20,0)");
   gc.fillStyle=grad;gc.fillRect(0,0,128,128);
   const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(glowCanvas),transparent:true,depthWrite:false,blending:THREE.AdditiveBlending}));
   glow.scale.set(52,52,1);glow.position.copy(solarCenter);group.add(glow);

   const ringPositions=[];
   solarBodies.forEach(body=>{
    const orbitPoints=[];
    const orbitCenter=body.parent&&planetMeshes.get(body.parent)?planetMeshes.get(body.parent).position:solarCenter;
    for(let n=0;n<=180;n++){const a=n/180*Math.PI*2;orbitPoints.push(orbitCenter.clone().add(new THREE.Vector3(Math.cos(a)*body.orbit,0,Math.sin(a)*body.orbit)));}
    const orbitGeo=new THREE.BufferGeometry().setFromPoints(orbitPoints);
    const orbitLine=new THREE.LineLoop(orbitGeo,new THREE.LineBasicMaterial({color:0x64748b,transparent:true,opacity:0.22}));
    group.add(orbitLine);

    const fallback=new THREE.MeshPhongMaterial({color:planetColors[body.id]||0x8da6c0,shininess:18,specular:0x222222});
    const sphere=new THREE.Mesh(new THREE.SphereGeometry(body.size,body.size>5?32:24,body.size>5?24:18),fallback);
    sphere.userData.planetId=body.decorative?null:body.id;
    sphere.userData.solarId=body.id;sphere.userData.orbit=body.orbit;
    sphere.userData.orbitSpeed=body.speed;sphere.userData.angle=Math.random()*Math.PI*2;
    sphere.userData.homeRadius=body.orbit;sphere.userData.decorative=!!body.decorative;
    group.add(sphere);planetMeshes.set(body.id,sphere);
    if(body.ring){
     const ringTexture=textureLoader.load(textureBase+"download/2k_saturn_ring_alpha.png",t=>{t.colorSpace=THREE.SRGBColorSpace;});
     ringTexture.wrapS=THREE.ClampToEdgeWrapping;
     const ringMesh=new THREE.Mesh(new THREE.RingGeometry(body.size*1.35,body.size*2.15,72),new THREE.MeshBasicMaterial({map:ringTexture,side:THREE.DoubleSide,transparent:true,opacity:0.9,depthWrite:false}));
     ringMesh.rotation.x=Math.PI/2.35;sphere.add(ringMesh);
    }
    const texUrl=body.textureUrl||(textureBase+"download/"+body.texture);
    if(body.texture||body.textureUrl)textureLoader.load(texUrl,tex=>{
     tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=2;
     sphere.material.map=tex;sphere.material.color.set(0xffffff);sphere.material.needsUpdate=true;
    },undefined,()=>{ /* tekstura yuklanmasa tabiiy rangli fallback qoladi */ });
    if(body.id==="earth"){
     const cloudTex=textureLoader.load(textureBase+"download/2k_earth_clouds.jpg");
     const cloudMesh=new THREE.Mesh(new THREE.SphereGeometry(body.size*1.012,24,18),new THREE.MeshBasicMaterial({color:0xffffff,alphaMap:cloudTex,transparent:true,opacity:0.38,depthWrite:false}));
     cloudMesh.userData.cloudLayer=true;sphere.add(cloudMesh);
    }
    const a=sphere.userData.angle;
    const center=body.parent&&planetMeshes.get(body.parent)?planetMeshes.get(body.parent).position:solarCenter;
    sphere.position.copy(center).add(new THREE.Vector3(Math.cos(a)*body.orbit,0,Math.sin(a)*body.orbit));
    planetHomePositions.set(body.id,sphere.position.clone());
   });

   // Asteroid kamari — Mars va Yupiter oralig'ida
   const rockCount=900,rockPos=new Float32Array(rockCount*3),rockColors=new Float32Array(rockCount*3);
   for(let i=0;i<rockCount;i++){
    const a=Math.random()*Math.PI*2,r=67+Math.random()*8,h=(Math.random()-0.5)*2.2,o=i*3;
    rockPos[o]=solarCenter.x+Math.cos(a)*r;rockPos[o+1]=solarCenter.y+h;rockPos[o+2]=solarCenter.z+Math.sin(a)*r;
    const c=0.35+Math.random()*0.35;rockColors[o]=c;rockColors[o+1]=c*0.9;rockColors[o+2]=c*0.8;
   }
   const beltGeo=new THREE.BufferGeometry();
   beltGeo.setAttribute("position",new THREE.Float32BufferAttribute(rockPos,3));
   beltGeo.setAttribute("color",new THREE.Float32BufferAttribute(rockColors,3));
   const belt=new THREE.Points(beltGeo,new THREE.PointsMaterial({size:0.55,vertexColors:true,sizeAttenuation:true}));
   belt.userData.asteroidBelt=true;group.add(belt);
   scene.add(group);group.visible=false;
  }  function update(dt) {
   if(!group)return;
   if(visible){
    group.position.copy(camera.position);
    if(stars)stars.rotation.y+=dt*0.0012;
    group.children.forEach(child=>{
     if(child.userData&&child.userData.asteroidBelt)child.rotation.y+=dt*0.012;
     if(!child.userData||!child.userData.solarId)return;
     const id=child.userData.solarId,home=planetHomePositions.get(id);
     if(transitTimer>0&&id===destinationId)return;
     if(transitTimer<=0){
      child.userData.angle+=child.userData.orbitSpeed*dt;
      const a=child.userData.angle,r=child.userData.homeRadius;
      const body=solarBodies.find(item=>item.id===id);
      const parent=body&&body.parent?planetMeshes.get(body.parent):null;
      const center=parent?parent.position:solarCenter;
      child.position.copy(center).add(new THREE.Vector3(Math.cos(a)*r,Math.sin(a*0.43)*0.9,Math.sin(a)*r));
      planetHomePositions.set(id,child.position.clone());
     }
     child.rotation.y+=dt*0.16;
    });
   }
   if(transitTimer>0){
    transitTimer-=dt;shipRide.travelTimer=transitTimer;
    const progress=THREE.MathUtils.clamp((travelStartTime-transitTimer)/travelStartTime,0,1);
    if(destinationId){orientRocketTowardPlanet(destinationId);shipRide.velocity.addScaledVector(getRocketForward(),12*dt);}
    group.children.forEach(child=>{
     if(!child.userData||!child.userData.solarId)return;
     const id=child.userData.solarId,home=planetHomePositions.get(id);
     if(!home)return;
     if(id===destinationId){
      const close=home.clone().normalize().multiplyScalar(THREE.MathUtils.lerp(90,12,progress));
      child.position.copy(close);child.scale.setScalar(THREE.MathUtils.lerp(1,5.5,progress));
     }else child.scale.setScalar(1);
    });
    if(transitTimer<=0&&destinationId){const arriving=destinationId;destinationId=null;arriveAtPlanet(arriving);}
   }
  }
