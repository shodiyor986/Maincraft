// ====================================
// HUDUDLAR — chunk (bo'lak) yaratish, yuklash, yangilash
// + Teksturali va soyali mesh, suv alohida
// + O'zgarishlar (edits) saqlanadi va qayta tiklanadi
// + Yuklash kadrlar bo'yicha taqsimlanadi (lag kamayadi)
// + Dunyo generatorini almashtirish imkoni (sayyoralar uchun)
// ====================================

// Har bir kadrda nechta chunk qurilishi mumkin
const MAX_BUILDS_PER_FRAME=3;

// Yuklangan chunklar: "cx,cz" => {cx,cz,data,mesh,water}
const chunks=new Map();

// O'yinchi o'zgartirgan bloklar: "x,y,z" => blok ID
const edits={};
const editsByPlanet=Object.create(null);
let activeEditsPlanet="earth";
editsByPlanet.earth={};

// Yuklash navbati
const buildQueue=[];

// Dunyo generatori. Sayyoralar uchun setWorldGenerator() orqali almashtiriladi.
// block(x,y,z) — bitta blok qaytaradi (chunk yuklanmagan bo'lsa ishlatiladi)
// fill(cx,cz)  — butun chunk ma'lumotini qaytaradi (null bo'lsa standart Yer)
const worldGen={
 block:(x,y,z)=>generatedBlock(x,y,z),
 fill:null
};

// Oxirgi o'yinchi chunk koordinatalari
let lastCX=NaN;
let lastCZ=NaN;

// ====================================
// YORDAMCHI FUNKSIYALAR
// ====================================

function key(cx,cz){
 return cx+","+cz;
}

function floorDiv(a,b){
 return Math.floor(a/b);
}

function mod(a,b){
 return ((a%b)+b)%b;
}

// Chunk ichidagi blok indeksi
function index(x,y,z){
 return (y*D+z)*W+x;
}

function getChunk(cx,cz){
 return chunks.get(key(cx,cz));
}

// ====================================
// BLOKNI OLISH
// ====================================

function getBlock(x,y,z){
 if(y<0||y>=H)return 0;

 const chunk=getChunk(floorDiv(x,W),floorDiv(z,D));
 if(chunk)return chunk.data[index(mod(x,W),y,mod(z,D))];

 // Chunk yuklanmagan: avval o'zgarish, bo'lmasa generator
 const e=edits[x+","+y+","+z];
 if(e!==undefined)return e;
 return worldGen.block(x,y,z);
}

// Chunk ichidagi yoki qo'shni chunkdagi blok (lokal koordinatalarda)
function chunkBlock(chunk,x,y,z){
 if(y<0||y>=H)return 0;
 if(x>=0&&x<W&&z>=0&&z<D)return chunk.data[index(x,y,z)];
 return getBlock(chunk.cx*W+x,y,chunk.cz*D+z);
}

// ====================================
// CHUNK MA'LUMOTINI YARATISH
// ====================================

// Ustun atrofidagi daraxt ildizlari (±2 masofada)
function nearbyTrees(wx,wz){
 const list=[];
 for(let dx=-2;dx<=2;dx++){
  for(let dz=-2;dz<=2;dz++){
   const tx=wx-dx,tz=wz-dz;
   if(!isTree(tx,tz))continue;
   list.push({dx,dz,th:terrainHeight(tx,tz)});
  }
 }
 return list;
}

// Daraxtning shu nuqtadagi bloki (dunyo.js dagi treeBlockId bilan bir xil)
function treeLocal(dx,y,dz,th){
 const top=th+4;
 const d=Math.abs(dx)+Math.abs(dz);

 if(dx===0&&dz===0&&y>th&&y<=top)return 5;

 const dy=y-top;
 if(dy>=-1&&dy<=1&&d<=2)return 6;
 if(dy===2&&d<=1)return 6;
 return 0;
}

// Ustundagi bitta blok (generatedBlock bilan bir xil tartib)
function columnBlock(y,h,trees){
 if(y<0||y>=H)return 0;
 if(y<=h)return columnId(y,h);
 if(y<=SEA_LEVEL)return WATER;

 for(let i=0;i<trees.length;i++){
  const t=trees[i];
  const id=treeLocal(t.dx,y,t.dz,t.th);
  if(id)return id;
 }
 return 0;
}

// Standart Yer generatori: butun chunk
function defaultChunkData(cx,cz){
 const data=new Uint16Array(W*H*D);
 const ox=cx*W,oz=cz*D;

 for(let x=0;x<W;x++){
  for(let z=0;z<D;z++){
   const wx=ox+x,wz=oz+z;
   const h=terrainHeight(wx,wz);
   const trees=nearbyTrees(wx,wz);

   for(let y=0;y<H;y++){
    data[index(x,y,z)]=columnBlock(y,h,trees);
   }
  }
 }
 return data;
}

// Saqlangan o'zgarishlarni chunkka qo'llash
function applyEditsToChunk(data,cx,cz){
 for(const k in edits){
  const p=k.split(",");
  const x=Number(p[0]),y=Number(p[1]),z=Number(p[2]);

  if(floorDiv(x,W)===cx&&floorDiv(z,D)===cz){
   data[index(mod(x,W),y,mod(z,D))]=edits[k];
  }
 }
}

function buildChunkData(cx,cz){
 const data=worldGen.fill?worldGen.fill(cx,cz):defaultChunkData(cx,cz);
 applyEditsToChunk(data,cx,cz);
 return data;
}

// ====================================
// MESH (teksturali, soyali, suv alohida)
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
 if(ax===1){
  a=0;b=2;
 }else{
  a=ax===0?2:0;
  b=1;
 }
 return {...f,index:fi,a,b};
});

// Qattiq blokmi (AO hisobi uchun)
function sampleSolid(chunk,p){
 const id=chunkBlock(chunk,p[0],p[1],p[2]);
 return (id!==0&&id!==WATER)?1:0;
}

// Burchak soyasi (0..3)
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

    // Suv: alohida, yarim shaffof mesh
    if(id===WATER){
     const surf=chunkBlock(chunk,x,y+1,z)===WATER?1:0.85;

     for(const f of FACES){
      const nb=chunkBlock(chunk,x+f.n[0],y+f.n[1],z+f.n[2]);
      if(nb===WATER)continue;
      addFace(Wt,x,y,z,f,WATER,surf,false);
     }
     continue;
    }

    // Qattiq blok
    for(const f of FACES){
     const nb=chunkBlock(chunk,x+f.n[0],y+f.n[1],z+f.n[2]);
     if(nb!==0&&nb!==WATER&&nb!==LAVA)continue;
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
// CHUNK YARATISH / BLOK O'ZGARTIRISH
// ====================================

function createChunk(cx,cz){
 const k=key(cx,cz);
 const existing=chunks.get(k);
 if(existing)return existing;

 const chunk={
  cx,cz,
  data:buildChunkData(cx,cz),
  mesh:null,
  water:null
 };

 chunks.set(k,chunk);
 buildMesh(chunk);
 return chunk;
}

// Blok chegarasiga yaqin bo'lsa, qo'shni chunklar ham qayta chiziladi
function refreshNeighbors(x,z){
 const lx=mod(x,W),lz=mod(z,D);
 const nearX=lx<=1||lx>=W-2;
 const nearZ=lz<=1||lz>=D-2;
 if(!nearX&&!nearZ)return;

 const cx=floorDiv(x,W),cz=floorDiv(z,D);

 for(let ox=-1;ox<=1;ox++){
  for(let oz=-1;oz<=1;oz++){
   if(ox===0&&oz===0)continue;
   if(ox!==0&&!nearX)continue;
   if(oz!==0&&!nearZ)continue;

   const c=getChunk(cx+ox,cz+oz);
   if(c)buildMesh(c);
  }
 }
}

// O'zgarishni saqlash (saqlash.js ham shu funksiyani ishlatadi)
function addEdit(x,y,z,id){
 if(y<0||y>=H)return;

 edits[x+","+y+","+z]=id;

 const chunk=getChunk(floorDiv(x,W),floorDiv(z,D));
 if(!chunk)return;

 chunk.data[index(mod(x,W),y,mod(z,D))]=id;
 buildMesh(chunk);
 refreshNeighbors(x,z);
}

// Blokni sindirish yoki qo'yish (interfeys.js ishlatadi)
function setBlock(x,y,z,id){
 addEdit(x,y,z,id);
}

// ====================================
// YUKLASH VA O'CHIRISH
// ====================================

function unloadFarChunks(pcx,pcz){
 for(const [k,c] of chunks){
  if(Math.abs(c.cx-pcx)>CHUNK_RADIUS+1||
     Math.abs(c.cz-pcz)>CHUNK_RADIUS+1){
   disposeMeshes(c);
   chunks.delete(k);
  }
 }
}

// Atrofdagi yetishmayotgan chunklarni navbatga qo'yish (yaqinidan boshlab)
function enqueueAround(pcx,pcz){
 buildQueue.length=0;

 for(let dx=-CHUNK_RADIUS;dx<=CHUNK_RADIUS;dx++){
  for(let dz=-CHUNK_RADIUS;dz<=CHUNK_RADIUS;dz++){
   const cx=pcx+dx,cz=pcz+dz;
   if(!chunks.has(key(cx,cz))){
    buildQueue.push({cx,cz,d:dx*dx+dz*dz});
   }
  }
 }

 buildQueue.sort((a,b)=>a.d-b.d);
}

// Navbatdan bir nechta chunk yaratish
function processQueue(limit){
 let built=0;

 while(buildQueue.length>0&&built<limit){
  const q=buildQueue.shift();

  // Oyinchi uzoqlashgan bo'lsa, bu chunk kerak emas
  if(Math.abs(q.cx-lastCX)>CHUNK_RADIUS||
     Math.abs(q.cz-lastCZ)>CHUNK_RADIUS)continue;

  if(chunks.has(key(q.cx,q.cz)))continue;

  createChunk(q.cx,q.cz);
  built++;
 }
}

// Har kadrda chaqiriladi
function updateWorld(){
 const pcx=floorDiv(Math.floor(player.x),W);
 const pcz=floorDiv(Math.floor(player.z),D);

 if(pcx!==lastCX||pcz!==lastCZ){
  lastCX=pcx;
  lastCZ=pcz;

  unloadFarChunks(pcx,pcz);
  enqueueAround(pcx,pcz);

  // Oyinchi atrofidagi 3x3 chunk darhol tayyor bo'ladi
  for(let dx=-1;dx<=1;dx++){
   for(let dz=-1;dz<=1;dz++){
    createChunk(pcx+dx,pcz+dz);
   }
  }
 }

 processQueue(MAX_BUILDS_PER_FRAME);
}

// ====================================
// DUNYO GENERATORINI ALMASHTIRISH
// (sayyoralar uchun: Oy, Mars va boshqalar)
// ====================================

function disposeAllChunks(){
 for(const [k,c] of chunks){
  disposeMeshes(c);
  chunks.delete(k);
 }
 buildQueue.length=0;
 lastCX=NaN;
 lastCZ=NaN;
}

// gen = { block(x,y,z), fill(cx,cz) }
function setWorldGenerator(gen){
 const nextPlanet=typeof PlanetSystems!=="undefined"
  ?PlanetSystems.activeId:"earth";
 editsByPlanet[activeEditsPlanet]=Object.assign({},edits);
 activeEditsPlanet=nextPlanet;
 for(const k in edits)delete edits[k];
 Object.assign(edits,editsByPlanet[activeEditsPlanet]||{});
 editsByPlanet[activeEditsPlanet]=Object.assign({},edits);
 worldGen.block=gen.block||((x,y,z)=>generatedBlock(x,y,z));
 worldGen.fill=gen.fill||null;
 disposeAllChunks();
}