// ====================================
// DUNYO — Yer relefi generatori
// Materiklar, okeanlar, tog'lar, daryolar, qirg'oq, o'rmon, daraxtlar
// Boshqa fayllar ishlatadigan funksiyalar:
// terrainHeight, isTree, columnId, generatedBlock, findSpawn, dropFromSky
// ====================================

// Relef parametrlari. Shu yerdagi raqamlarni o'zgartirib, dunyo ko'rinishini sozlash mumkin.
const TERRAIN={
 CONT_SCALE:270,       // materiklar masshtabi
 HILL_SCALE:62,        // tepaliklar masshtabi
 DETAIL_SCALE:19,      // mayda g'adir-budirlik
 MOUNT_SCALE:160,      // tog' zonalari
 RIDGE_SCALE:130,      // tog' tizmalari
 RIVER_SCALE:85,       // daryolar tarmog'i
 FOREST_SCALE:110,     // o'rmon zichligi
 MOUNT_HEIGHT:24,      // tog'lar qo'shimcha balandligi
 SOFT_CAP:36,          // shu balandlikdan keyin tog'lar sekinroq ko'tariladi
 STONE_H:28,           // shu balandlikdan yalang'och tosh
 SNOW_H:36,            // shu balandlikdan qor
 RIVER_WIDTH:0.012,    // daryo kengligi (noise bo'yicha)
 TREE_MIN_H:SEA_LEVEL+2 // daraxt o'sadigan eng past balandlik
};

// Kontrastni oshirish: fbm qiymatlarini 0..1 oralig'ida kengroq tarqatadi
function contrast(v,k){
 return clamp01((v-0.5)*k+0.5);
}

// Butun sonlardan tezkor kalit (string o'rniga, tezroq ishlaydi)
function ckey(x,z){
 return (x+100000)*200003+(z+100000);
}

const heightCache=new Map();
const treeCache=new Map();

// ====================================
// RELEF BALANDLIGI (xom qiymat, butun songa aylantirilmagan)
// ====================================

function rawTerrain(x,z){
 // 1) Materiklar va okeanlar
 const cont=contrast(fbm(x,z,TERRAIN.CONT_SCALE,1001,3),1.8);
 const landMask=smoothstep(0.44,0.6,cont);

 // 2) Tepaliklar va mayda detallar
 const hills=fbm(x,z,TERRAIN.HILL_SCALE,2003,4);
 const det=fbm(x,z,TERRAIN.DETAIL_SCALE,4001,3);

 // Okean tubi (dengiz sathidan pastda) va quruqlik (dengiz sathidan yuqorida)
 const seaFloor=SEA_LEVEL-6+hills*4;
 const landBase=SEA_LEVEL+2+hills*9;

 let h=seaFloor+(landBase-seaFloor)*landMask;
 h+=(det-0.5)*4;

 // 3) Tog'lar: faqat quruqlik markazida, tizma ko'rinishida
 const mtn=contrast(fbm(x,z,TERRAIN.MOUNT_SCALE,3301,3),2.0);
 const mmask=smoothstep(0.55,0.75,mtn)*landMask;
 if(mmask>0.001){
  const r=ridged(x,z,TERRAIN.RIDGE_SCALE,3001,4);
  h+=Math.pow(r,2)*TERRAIN.MOUNT_HEIGHT*mmask;
 }

 // Yumshoq cheklash: baland tog'lar tekis cho'qqi bo'lib qolmasligi uchun
 if(h>TERRAIN.SOFT_CAP){
  h=TERRAIN.SOFT_CAP+(h-TERRAIN.SOFT_CAP)*0.5;
 }

 // 4) Daryolar: noise bo'yicha ingichka chiziqlar, quruqlikda o'yiladi
 const rn=fbm(x,z,TERRAIN.RIVER_SCALE,5003,2);
 const rd=Math.abs(rn-0.5);
 let river=1-smoothstep(0,TERRAIN.RIVER_WIDTH,rd);
 river*=landMask*(1-smoothstep(SEA_LEVEL+10,SEA_LEVEL+18,h));

 if(river>0){
  const bed=SEA_LEVEL-2;   // daryo tubi dengiz sathidan pastda, suv to'ldiradi
  if(h>bed){
   h+=(bed-h)*river*0.95;
  }
 }

 return h;
}

// Ustun balandligi (butun son, kesh bilan)
function terrainHeight(x,z){
 const k=ckey(x,z);
 const cached=heightCache.get(k);
 if(cached!==undefined)return cached;

 const raw=rawTerrain(x,z);
 const h=Math.max(2,Math.min(H-8,Math.floor(raw)));

 if(heightCache.size>60000)heightCache.clear();
 heightCache.set(k,h);
 return h;
}

// ====================================
// DARAXTLAR
// ====================================

// Shu ustunda daraxt ildizi bormi
function isTree(x,z){
 const k=ckey(x,z);
 const cached=treeCache.get(k);
 if(cached!==undefined)return cached;

 let res=false;
 const h=terrainHeight(x,z);

 if(h>=TERRAIN.TREE_MIN_H&&h<TERRAIN.STONE_H){
  // O'rmon zichligi: katta masshtabli noise, zich joylarda ko'proq daraxt
  const dens=fbm(x,z,TERRAIN.FOREST_SCALE,7001,2);
  const p=0.004+dens*dens*0.05;
  res=hash2(x,z,7919)<p;
 }

 if(treeCache.size>60000)treeCache.clear();
 treeCache.set(k,res);
 return res;
}

// Daraxt shakli: dx,dz — ildizdan siljish, th — ildiz balandligi
// hududlar.js dagi treeLocal bilan bir xil bo'lishi shart
function treeShape(dx,y,dz,th){
 const top=th+4;

 // Tana (faqat markazda)
 if(dx===0&&dz===0&&y>th&&y<=top)return 5;

 // Barglar: piramida shaklida
 const d=Math.abs(dx)+Math.abs(dz);
 const dy=y-top;
 if(dy>=-1&&dy<=1&&d<=2)return 6;
 if(dy===2&&d<=1)return 6;

 return 0;
}

// Berilgan nuqtadagi daraxt bloki (atrofdagi ildizlarni tekshiradi)
function treeBlockId(x,y,z){
 for(let dx=-2;dx<=2;dx++){
  for(let dz=-2;dz<=2;dz++){
   const rx=x-dx,rz=z-dz;   // daraxt ildizi
   if(!isTree(rx,rz))continue;

   const th=terrainHeight(rx,rz);
   const id=treeShape(dx,y,dz,th);
   if(id)return id;
  }
 }
 return 0;
}

// ====================================
// BLOK TURLARI
// ====================================

// Yuza bloki: balandlikka qarab qum, o't, tosh yoki qor
function surfaceId(h){
 if(h<=SEA_LEVEL+1)return 4;          // qum (qirg'oq va okean tubi)
 if(h>=TERRAIN.SNOW_H)return 8;       // qor
 if(h>=TERRAIN.STONE_H)return 3;      // yalang'och tosh
 return 1;                            // o't
}

// Ustundagi blok: yuza, ostidagi qatlamlar yoki tosh
function columnId(y,h){
 if(y>h)return 0;
 if(y===h)return surfaceId(h);

 if(h<=SEA_LEVEL+1&&y>h-4)return 4;   // qirg'oq ostida ham qum
 if(h>=TERRAIN.STONE_H)return 3;      // tog'larda ichi tosh
 if(y>h-4)return 2;                   // tuproq qatlami
 return 3;                            // tosh
}

// ====================================
// UMUMIY BLOK GENERATORI
// (chunk yuklanmagan bo'lsa hududlar.js shu funksiyani ishlatadi)
// ====================================

function generatedBlock(x,y,z){
 if(y<0||y>=H)return 0;

 const h=terrainHeight(x,z);

 if(y<=h)return columnId(y,h);
 if(y<=SEA_LEVEL)return WATER;

 return treeBlockId(x,y,z);
}

// ====================================
// SPAWN NUQTASI
// Quruqlikda, suvdan baland, daraxt ustida emas
// ====================================

function findSpawn(){
 for(let r=0;r<120;r++){
  for(let a=0;a<8;a++){
   const ang=a/8*Math.PI*2+r*0.7;
   const dist=r*6;
   const x=Math.round(Math.cos(ang)*dist);
   const z=Math.round(Math.sin(ang)*dist);

   const h=terrainHeight(x,z);
   if(h>=TERRAIN.TREE_MIN_H&&h<TERRAIN.STONE_H&&!isTree(x,z)){
    return {x,z,h};
   }
  }
 }

 // Topilmasa — markaz (kamdan-kam holat)
 return {x:0,z:0,h:terrainHeight(0,0)};
}

// ====================================
// O'YINCHINI OSMONDAN TUSHIRISH
// (oyinchi.js va asosiy.js ishlatadi)
// ====================================

function dropFromSky(x,z){
 const gx=Math.floor(x),gz=Math.floor(z);
 const gh=terrainHeight(gx,gz);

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