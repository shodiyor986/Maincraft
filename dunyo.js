// ====================================
// DUNYO — relef generatori
// (tog'lar, dengizlar, daryolar, daraxtlar)
// ====================================

// Balandlik keshi (tezlik uchun)
const heightCache=new Map();

// ====================================
// Relef balandligini hisoblash
// ====================================

function terrainHeight(x,z){
 const ck=x+"|"+z;
 const cached=heightCache.get(ck);
 if(cached!==undefined)return cached;

 // 1) Kontinent / okean (juda katta masshtab)
 const cont=fbm(x,z,270,1001,3);

 // 2) O'rta masshtabli tepaliklar
 const hills=fbm(x,z,62,2003,4);

 // 3) Mayda detallar
 const det=fbm(x,z,19,4001,3);

 // Quruqlik maskasi (0=suv, 1=quruqlik)
 const landMask=smoothstep(0.44,0.63,cont);

 // Asosiy balandlik: suv tubi (4..10) dan quruqlik (11..20) gacha
 const seaFloor=4+hills*6;
 const landBase=11+hills*9;

 let h=seaFloor+(landBase-seaFloor)*landMask;
 h+=(det-0.5)*4;

 // 4) TOG'LAR — faqat quruqlik markazida
 const mmask=smoothstep(0.58,0.86,cont);
 if(mmask>0.001){
  const r=ridged(x,z,130,3001,4);
  h+=Math.pow(r,2.0)*26*mmask;
 }

 // 5) DARYOLAR — noise izi bo'yicha o'yiq
 const rn=fbm(x,z,85,5003,2);
 const rd=Math.abs(rn-0.5);
 let river=smoothstep(0.007,0.0015,rd);
 if(river>0){
  river*=smoothstep(30,16,h);   // faqat pasttekisliklarda
  if(river>0){
   const bed=SEA_LEVEL-2;
   if(h>bed)h+=(bed-h)*river*0.95;
  }
 }

 h=Math.max(2,Math.min(H-8,Math.floor(h)));

 // Keshni tozalash (cheksiz o'smasin)
 if(heightCache.size>30000)heightCache.clear();
 heightCache.set(ck,h);
 return h;
}

// ====================================
// Daraxtlar joylashuvi
// ====================================

const treeCache=new Map();

function isTree(x,z){
 const ck=x+"|"+z;
 const cached=treeCache.get(ck);
 if(cached!==undefined)return cached;

 let res=false;
 const h=terrainHeight(x,z);

 if(h>SEA_LEVEL+1&&h<34){
  // O'rmon zichligi (katta masshtabli noise)
  const dens=fbm(x,z,110,7001,2);
  const p=0.005+dens*dens*0.06;
  res=hash(x,z)<p;
 }

 if(treeCache.size>30000)treeCache.clear();
 treeCache.set(ck,res);
 return res;
}

// ====================================
// Ustun blok turlari
// ====================================

// Yer usti bloki (qaysi balandlikda qanday blok)
function surfaceId(h){
 if(h<=SEA_LEVEL+1)return 4;   // qumli qirg'oq / suv tubi
 if(h>=33)return 8;            // qorli cho'qqi
 if(h>=28)return 3;            // yalang'och tosh
 return 1;                     // o't
}

// Berilgan balandlikdagi ustun bloklari
function columnId(y,h){
 if(y>h)return 0;
 if(y===h)return surfaceId(h);
 if(h>=28)return 3;
 if(y>h-4)return 2;
 return 3;
}

// ====================================
// Daraxt bloklari (tana + barglar)
// ====================================

function treeBlockId(x,y,z){
 for(let dx=-2;dx<=2;dx++){
  for(let dz=-2;dz<=2;dz++){
   const tx=x+dx,tz=z+dz;
   if(!isTree(tx,tz))continue;

   const th=terrainHeight(tx,tz);
   const top=th+4;
   const d=Math.abs(dx)+Math.abs(dz);

   // Tana (faqat markazda)
   if(dx===0&&dz===0&&y>th&&y<=top)return 5;

   // Barglar (piramida shaklida)
   const dy=y-top;
   if(dy>=-1&&dy<=1&&d<=2)return 6;
   if(dy===2&&d<=1)return 6;
  }
 }
 return 0;
}

// ====================================
// Umumiy blok generatori
// (agar chunk yuklanmagan bo'lsa — shu funksiya ishlatiladi)
// ====================================

function generatedBlock(x,y,z){
 if(y<0||y>=H)return 0;

 const h=terrainHeight(x,z);

 if(y<=h)return columnId(y,h);
 if(y<=SEA_LEVEL)return WATER;

 return treeBlockId(x,y,z);
}

// ====================================
// Spawn nuqtasini topish
// (suv/chuqurlik emas, quruqlik)
// ====================================

function findSpawn(){
 for(let r=0;r<120;r++){
  for(let a=0;a<8;a++){
   const ang=a/8*Math.PI*2+r*0.7;
   const dist=r*6;
   const x=Math.round(Math.cos(ang)*dist);
   const z=Math.round(Math.sin(ang)*dist);

   const h=terrainHeight(x,z);
   if(h>SEA_LEVEL+1&&h<34&&!isTree(x,z)){
    return {x,z,h};
   }
  }
 }
 // Hech narsa topilmasa — markaz
 const h=terrainHeight(0,0);
 return {x:0,z:0,h};
}

// ====================================
// O'yinchini osmondan tushirish
// (player, updateCamera — oyinchi.js dan)
// ====================================

function dropFromSky(x,z){
 const gh=terrainHeight(Math.floor(x),Math.floor(z));
 player.x=x;
 player.z=z;
 player.y=Math.min(H-3,Math.max(gh,SEA_LEVEL)+27);
 player.vy=0;
 player.grounded=false;
 player.hvx=0;
 player.hvz=0;
 player.coyote=0;
 player.jumpBuffer=0;
 updateCamera();
}
