// ====================================
// HUDUDLAR — chunk yaratish, mesh qurish, bloklar
// + REALISTIK RAKETA MODELI (Starship uslubi)
// + statsionar sayyoralar (updateWorld da o'chirilmaydi)
// ====================================

const chunks=new Map();
const edits={};
const editsByChunk={};
const shipBlockMeshes=new Map();

let lastCX=NaN;
let lastCZ=NaN;

// ====================================
// Yordamchi funksiyalar
// ====================================

function key(cx,cz){return cx+","+cz;}
function floorDiv(a,b){return Math.floor(a/b);}
function mod(a,b){return ((a%b)+b)%b;}
function index(x,y,z){return (y*D+z)*W+x;}

// ====================================
// Bloklarni olish / qo'yish
// ====================================

function getChunk(cx,cz){
 return chunks.get(key(cx,cz));
}

function getBlock(x,y,z){
 const cx=floorDiv(x,W);
 const cz=floorDiv(z,D);
 const chunk=getChunk(cx,cz);

 const shipKey=x+","+y+","+z;
 if(shipBlockMeshes.has(shipKey))return 10;

 if(chunk){
  return chunk.data[index(mod(x,W),y,mod(z,D))]||0;
 }

 return generatedBlock(x,y,z);
}

function chunkBlock(chunk,x,y,z){
 if(y<0||y>=H)return 0;
 if(x>=0&&x<W&&z>=0&&z<D)return chunk.data[index(x,y,z)];
 return getBlock(chunk.cx*W+x,y,chunk.cz*D+z);
}

function addEdit(x,y,z,id){
 const k=x+","+y+","+z;
 edits[k]=id;
 const ck=key(floorDiv(x,W),floorDiv(z,D));
 if(!editsByChunk[ck])editsByChunk[ck]={};
 editsByChunk[ck][k]=id;
}

// ====================================
// REALISTIK RAKETA MODELI
// ====================================

function createShipBlockModel(x,y,z){
 const k=x+","+y+","+z;
 if(shipBlockMeshes.has(k))return;

 const group=new THREE.Group();
 group.userData.isShipBlock=true;
 group.userData.enterable=true;
 group.userData.bx=x;
 group.userData.by=y;
 group.userData.bz=z;

 // Materiallar
 const steelMat=new THREE.MeshStandardMaterial({
  color:0xd0d5dd,
  metalness:0.95,
  roughness:0.15,
  emissive:0x0a0e14,
  emissiveIntensity:0.08
 });

 const heatShieldMat=new THREE.MeshStandardMaterial({
  color:0x1a1a1a,
  metalness:0.3,
  roughness:0.8,
  emissive:0x0a0505,
  emissiveIntensity:0.05
 });

 const darkMetalMat=new THREE.MeshStandardMaterial({
  color:0x2a2e35,
  metalness:0.9,
  roughness:0.35
 });

 const nozzleMat=new THREE.MeshStandardMaterial({
  color:0x4a4a4a,
  metalness:0.95,
  roughness:0.2,
  emissive:0x1a0800,
  emissiveIntensity:0.3
 });

 const glassMat=new THREE.MeshStandardMaterial({
  color:0x88ccff,
  metalness:0.9,
  roughness:0.05,
  transparent:true,
  opacity:0.7,
  emissive:0x112244,
  emissiveIntensity:0.4
 });

 const redGlowMat=new THREE.MeshBasicMaterial({color:0xff3333});
 const blueGlowMat=new THREE.MeshBasicMaterial({color:0x44aaff});
 const greenGlowMat=new THREE.MeshBasicMaterial({color:0x44ff44});

 // 1. Asosiy korpus
 const bodyHeight=1.1;
 const bodyRadius=0.18;

 const bodyGeo=new THREE.CylinderGeometry(
  bodyRadius,
  bodyRadius*1.05,
  bodyHeight,
  24,
  1
 );

 const body=new THREE.Mesh(bodyGeo, steelMat);
 body.position.y=0;
 body.castShadow=true;
 body.receiveShadow=true;
 group.add(body);

 // 2. Burun
 const noseGeo=new THREE.ConeGeometry(bodyRadius, 0.35, 24, 1, false);
 const nose=new THREE.Mesh(noseGeo, steelMat);
 nose.position.y=bodyHeight/2+0.175;
 nose.castShadow=true;
 group.add(nose);

 // Issiqlik qalqoni
 const heatShieldGeo=new THREE.ConeGeometry(bodyRadius*0.4, 0.15, 24);
 const heatShield=new THREE.Mesh(heatShieldGeo, heatShieldMat);
 heatShield.position.y=bodyHeight/2+0.31;
 group.add(heatShield);

 // 3. Kokpit
 const cockpitGeo=new THREE.SphereGeometry(
  0.06, 16, 12, 0, Math.PI*2, 0, Math.PI/2
 );
 const cockpit=new THREE.Mesh(cockpitGeo, glassMat);
 cockpit.position.y=bodyHeight/2-0.05;
 cockpit.position.z=bodyRadius*0.8;
 cockpit.rotation.x=Math.PI/2;
 group.add(cockpit);

 // 4. Grid fins (4 ta)
 const finGeo=new THREE.BoxGeometry(0.04, 0.22, 0.16);
 for(let i=0;i<4;i++){
  const fin=new THREE.Mesh(finGeo, darkMetalMat);
  const ang=(i/4)*Math.PI*2 + Math.PI/4;
  fin.position.set(
   Math.cos(ang)*bodyRadius*0.95,
   -bodyHeight/2+0.15,
   Math.sin(ang)*bodyRadius*0.95
  );
  fin.rotation.y=-ang;
  fin.castShadow=true;
  group.add(fin);
 }

 // 5. Yon qanotlar (2 ta)
 const wingGeo=new THREE.BoxGeometry(0.08, 0.35, 0.28);
 for(let i=0;i<2;i++){
  const wing=new THREE.Mesh(wingGeo, steelMat);
  const ang=i*Math.PI;
  wing.position.set(
   Math.cos(ang)*(bodyRadius*1.1),
   -bodyHeight/2+0.05,
   Math.sin(ang)*(bodyRadius*1.1)
  );
  wing.rotation.y=-ang;
  wing.castShadow=true;
  group.add(wing);
 }

 // 6. Dvigatellar (3 ta)
 const nozzleGeo=new THREE.CylinderGeometry(0.05, 0.07, 0.12, 16, 1);

 const centerNozzle=new THREE.Mesh(nozzleGeo, nozzleMat);
 centerNozzle.position.y=-bodyHeight/2-0.06;
 centerNozzle.castShadow=true;
 group.add(centerNozzle);

 const sideNozzle1=new THREE.Mesh(nozzleGeo, nozzleMat);
 sideNozzle1.position.set(0.1, -bodyHeight/2-0.06, 0);
 sideNozzle1.castShadow=true;
 group.add(sideNozzle1);

 const sideNozzle2=new THREE.Mesh(nozzleGeo, nozzleMat);
 sideNozzle2.position.set(-0.1, -bodyHeight/2-0.06, 0);
 sideNozzle2.castShadow=true;
 group.add(sideNozzle2);

 // 7. Yonilg'i baklari
 const tankGeo=new THREE.CylinderGeometry(0.03, 0.03, 0.15, 8);
 for(let i=0;i<2;i++){
  const tank=new THREE.Mesh(tankGeo, darkMetalMat);
  const ang=i*Math.PI;
  tank.position.set(
   Math.cos(ang)*bodyRadius*1.15,
   -bodyHeight/2+0.3,
   Math.sin(ang)*bodyRadius*1.15
  );
  group.add(tank);
 }

 // 8. Navigatsiya chiroqlari
 const navGreen=new THREE.Mesh(
  new THREE.SphereGeometry(0.02, 8, 8),
  greenGlowMat
 );
 navGreen.position.set(bodyRadius*1.05, -bodyHeight/2+0.25, 0);
 group.add(navGreen);

 const navRed=new THREE.Mesh(
  new THREE.SphereGeometry(0.02, 8, 8),
  redGlowMat
 );
 navRed.position.set(-bodyRadius*1.05, -bodyHeight/2+0.25, 0);
 group.add(navRed);

 const navBlue=new THREE.Mesh(
  new THREE.SphereGeometry(0.025, 8, 8),
  blueGlowMat
 );
 navBlue.position.y=bodyHeight/2+0.08;
 group.add(navBlue);

 // 9. Antenna
 const antennaGeo=new THREE.CylinderGeometry(0.008, 0.008, 0.15, 6);
 const antenna=new THREE.Mesh(antennaGeo, darkMetalMat);
 antenna.position.set(bodyRadius*0.3, bodyHeight/2+0.15, 0);
 group.add(antenna);

 const antennaTip=new THREE.Mesh(
  new THREE.SphereGeometry(0.015, 6, 6),
  blueGlowMat
 );
 antennaTip.position.set(bodyRadius*0.3, bodyHeight/2+0.23, 0);
 group.add(antennaTip);

 // 10. Yon panellar
 for(let i=0;i<3;i++){
  const panelGeo=new THREE.BoxGeometry(0.06, 0.04, 0.02);
  const panel=new THREE.Mesh(panelGeo, darkMetalMat);
  panel.position.set(
   bodyRadius*0.9,
   bodyHeight/2-0.15-i*0.15,
   0.05
  );
  panel.rotation.y=-0.3;
  group.add(panel);
 }

 // 11. Alanga
 const flameGroup=new THREE.Group();
 group.add(flameGroup);

 const flameGeo=new THREE.ConeGeometry(0.08, 0.4, 12);
 const flameMat=new THREE.MeshBasicMaterial({
  color:0xff8833,
  transparent:true,
  opacity:0.85,
  blending:THREE.AdditiveBlending,
  depthWrite:false
 });

 const flame=new THREE.Mesh(flameGeo, flameMat);
 flame.position.y=-bodyHeight/2-0.26;
 flame.rotation.x=Math.PI;
 flameGroup.add(flame);

 const innerFlame=new THREE.Mesh(
  new THREE.ConeGeometry(0.04, 0.25, 12),
  new THREE.MeshBasicMaterial({
   color:0xffffff,
   transparent:true,
   opacity:0.9,
   blending:THREE.AdditiveBlending,
   depthWrite:false
  })
 );
 innerFlame.position.y=-bodyHeight/2-0.2;
 innerFlame.rotation.x=Math.PI;
 flameGroup.add(innerFlame);

 flameGroup.visible=false;
 group.userData.flameGroup=flameGroup;

 // 12. O'lcham va pozitsiya
 group.scale.setScalar(2.5);
 group.position.set(x+0.5, y+0.5, z+0.5);

 scene.add(group);
 shipBlockMeshes.set(k, group);
}

function removeShipBlockModel(x,y,z){
 const k=x+","+y+","+z;
 const mesh=shipBlockMeshes.get(k);
 if(!mesh)return;

 scene.remove(mesh);

 mesh.traverse(obj=>{
  if(obj.geometry)obj.geometry.dispose();
  if(obj.material){
   if(Array.isArray(obj.material)){
    obj.material.forEach(m=>m.dispose());
   }else{
    obj.material.dispose();
   }
  }
 });

 shipBlockMeshes.delete(k);
}

// ====================================
// Blok qo'yish
// ====================================

function setBlock(x,y,z,id){
 if(y<0||y>=H)return;

 const cx=floorDiv(x,W);
 const cz=floorDiv(z,D);

 createChunk(cx,cz);

 const c=getChunk(cx,cz);

 if(id===10){
  removeShipBlockModel(x,y,z);
  c.data[index(mod(x,W),y,mod(z,D))]=0;
  addEdit(x,y,z,10);
  createShipBlockModel(x,y,z);
 }else{
  removeShipBlockModel(x,y,z);
  c.data[index(mod(x,W),y,mod(z,D))]=id;
  addEdit(x,y,z,id);
 }

 rebuildAround(cx,cz);
}

function rebuildAround(cx,cz){
 const list=[
  [cx,cz],[cx+1,cz],[cx-1,cz],
  [cx,cz+1],[cx,cz-1]
 ];

 for(const a of list){
  const c=getChunk(a[0],a[1]);
  if(c)buildMesh(c);
 }
}

// ====================================
// Yuz ta'riflari
// ====================================

const FACES=[
 {n:[1,0,0],  v:[[1,0,0],[1,1,0],[1,1,1],[1,0,1]], shade:0.8},
 {n:[-1,0,0], v:[[0,0,1],[0,1,1],[0,1,0],[0,0,0]], shade:0.8},
 {n:[0,1,0],  v:[[0,1,1],[1,1,1],[1,1,0],[0,1,0]], shade:1.0},
 {n:[0,-1,0], v:[[0,0,0],[1,0,0],[1,0,1],[0,0,1]], shade:0.5},
 {n:[0,0,1],  v:[[1,0,1],[1,1,1],[0,1,1],[0,0,1]], shade:0.65},
 {n:[0,0,-1], v:[[0,0,0],[0,1,0],[1,1,0],[1,0,0]], shade:0.65}
].map((f,fi)=>{
 const ax=f.n.findIndex(c=>c!==0);
 let a,b;
 if(ax===1){a=0;b=2;}
 else{a=ax===0?2:0;b=1;}
 return {...f,index:fi,a,b};
});

function sampleSolid(chunk,p){
 const id=chunkBlock(chunk,p[0],p[1],p[2]);
 return (id!==0&&id!==WATER)?1:0;
}

function aoValue(chunk,x,y,z,f,v){
 const sa=v[f.a]===1?1:-1;
 const sb=v[f.b]===1?1:-1;

 const p=[x+f.n[0],y+f.n[1],z+f.n[2]];

 const pa=p.slice();pa[f.a]+=sa;
 const pb=p.slice();pb[f.b]+=sb;
 const pc=pa.slice();pc[f.b]+=sb;

 const s1=sampleSolid(chunk,pa);
 const s2=sampleSolid(chunk,pb);
 const c=sampleSolid(chunk,pc);

 return (s1&&s2)?0:3-(s1+s2+c);
}

function disposeMeshes(chunk){
 if(chunk.mesh){
  scene.remove(chunk.mesh);
  chunk.mesh.geometry.dispose();
  chunk.mesh=null;
 }
 if(chunk.water){
  scene.remove(chunk.water);
  chunk.water.geometry.dispose();
  chunk.water=null;
 }
}

// ====================================
// Chunk mesh qurish
// ====================================

function buildMesh(chunk){
 disposeMeshes(chunk);

 const S={p:[],c:[],uv:[],i:[]};
 const Wt={p:[],c:[],uv:[],i:[]};

 const ox=chunk.cx*W;
 const oz=chunk.cz*D;

 const addFace=(B,x,y,z,f,id,surf,useAO)=>{
  const tile=tileFor(id,f.index);
  const col=tile%ATLAS_TILES;
  const row=Math.floor(tile/ATLAS_TILES);
  const base=B.p.length/3;

  for(let k=0;k<4;k++){
   const v=f.v[k];

   B.p.push(
    ox+x+v[0],
    y+(v[1]?surf:0),
    oz+z+v[2]
   );

   const ao=useAO?aoValue(chunk,x,y,z,f,v):3;
   const lum=f.shade*(useAO?0.5+ao*0.17:1);
   B.c.push(lum,lum,lum);

   B.uv.push(
    (col+v[f.a])/ATLAS_TILES,
    1-(row+1-v[f.b])/ATLAS_TILES
   );
  }

  B.i.push(base,base+1,base+2,base,base+2,base+3);
 };

 for(let x=0;x<W;x++){
  for(let y=0;y<H;y++){
   for(let z=0;z<D;z++){

    const id=chunk.data[index(x,y,z)];
    if(!id)continue;

    if(id===WATER){
     const surf=chunkBlock(chunk,x,y+1,z)===WATER?1:0.85;

     for(const f of FACES){
      const nb=chunkBlock(chunk,x+f.n[0],y+f.n[1],z+f.n[2]);
      if(nb===WATER)continue;
      addFace(Wt,x,y,z,f,WATER,surf,false);
     }
     continue;
    }

    for(const f of FACES){
     const nb=chunkBlock(chunk,x+f.n[0],y+f.n[1],z+f.n[2]);
     if(nb!==0&&nb!==WATER)continue;
     addFace(S,x,y,z,f,id,1,true);
    }
   }
  }
 }

 const makeMesh=(B,mat)=>{
  const g=new THREE.BufferGeometry();
  g.setAttribute("position",new THREE.Float32BufferAttribute(B.p,3));
  g.setAttribute("color",new THREE.Float32BufferAttribute(B.c,3));
  g.setAttribute("uv",new THREE.Float32BufferAttribute(B.uv,2));
  g.setIndex(B.i);
  g.computeVertexNormals();
  return new THREE.Mesh(g,mat);
 };

 if(S.i.length){
  chunk.mesh=makeMesh(S,solidMaterial);
  scene.add(chunk.mesh);
 }
 if(Wt.i.length){
  chunk.water=makeMesh(Wt,waterMaterial);
  scene.add(chunk.water);
 }
}

// ====================================
// Yangi chunk yaratish
// ====================================

function createChunk(cx,cz){
 const k=key(cx,cz);
 if(chunks.has(k))return;

 const chunk={
  cx,cz,
  data:new Uint8Array(W*H*D),
  mesh:null,
  water:null
 };

 for(let x=0;x<W;x++){
  for(let z=0;z<D;z++){
   const wx=cx*W+x;
   const wz=cz*D+z;
   const h=terrainHeight(wx,wz);

   for(let y=0;y<=h;y++){
    chunk.data[index(x,y,z)]=columnId(y,h);
   }

   for(let y=h+1;y<=SEA_LEVEL&&y<H;y++){
    chunk.data[index(x,y,z)]=WATER;
   }
  }
 }

 for(let x=-2;x<W+2;x++){
  for(let z=-2;z<D+2;z++){
   const wx=cx*W+x;
   const wz=cz*D+z;
   if(!isTree(wx,wz))continue;

   const th=terrainHeight(wx,wz);
   const top=th+4;

   for(let y=th+1;y<=top;y++){
    if(x>=0&&x<W&&z>=0&&z<D&&y>=0&&y<H){
     chunk.data[index(x,y,z)]=5;
    }
   }

   for(let dx=-2;dx<=2;dx++){
    for(let dz=-2;dz<=2;dz++){
     const d=Math.abs(dx)+Math.abs(dz);
     const lx=x+dx,lz=z+dz;
     if(lx<0||lx>=W||lz<0||lz>=D)continue;

     for(let dy=-1;dy<=2;dy++){
      const ok=(dy<=1&&d<=2)||(dy===2&&d<=1);
      if(!ok)continue;

      const ly=top+dy;
      if(ly<0||ly>=H)continue;

      const p=index(lx,ly,lz);
      if(chunk.data[p]===0)chunk.data[p]=6;
     }
    }
   }
  }
 }

 const ec=editsByChunk[k];
 if(ec){
  for(const ek in ec){
   const p=ek.split(",").map(Number);

   if(ec[ek]===10){
    chunk.data[index(mod(p[0],W),p[1],mod(p[2],D))]=0;
   }else{
    chunk.data[index(mod(p[0],W),p[1],mod(p[2],D))]=ec[ek];
   }
  }
 }

 chunks.set(k,chunk);
 buildMesh(chunk);

 if(ec){
  for(const ek in ec){
   if(ec[ek]===10){
    const p=ek.split(",").map(Number);
    createShipBlockModel(p[0],p[1],p[2]);
   }
  }
 }
}

// ====================================
// Dunyoni yuklash
// ====================================

function updateWorld(){
 const cx=floorDiv(Math.floor(player.x),W);
 const cz=floorDiv(Math.floor(player.z),D);

 if(cx!==lastCX||cz!==lastCZ){
  lastCX=cx;
  lastCZ=cz;

  for(const [k,c] of chunks){
   if(Math.abs(c.cx-cx)>CHUNK_RADIUS+1 ||
      Math.abs(c.cz-cz)>CHUNK_RADIUS+1){
    disposeMeshes(c);
    chunks.delete(k);
   }
  }

  for(const [k,mesh] of shipBlockMeshes){
   if(typeof shipRide!=="undefined" && shipRide.active && shipRide.ref===mesh){
    continue;
   }

   const p=k.split(",").map(Number);
   const scx=floorDiv(p[0],W);
   const scz=floorDiv(p[2],D);
   if(Math.abs(scx-cx)>CHUNK_RADIUS+2 ||
      Math.abs(scz-cz)>CHUNK_RADIUS+2){
    removeShipBlockModel(p[0],p[1],p[2]);
   }
  }
 }

 let budget=3;
 for(let r=0;r<=CHUNK_RADIUS&&budget>0;r++){
  for(let dx=-r;dx<=r&&budget>0;dx++){
   for(let dz=-r;dz<=r&&budget>0;dz++){
    if(Math.max(Math.abs(dx),Math.abs(dz))!==r)continue;
    const k=key(cx+dx,cz+dz);
    if(chunks.has(k))continue;
    createChunk(cx+dx,cz+dz);
    budget--;
   }
  }
 }

 document.getElementById("status").textContent=
 "Hududlar: "+chunks.size;
}