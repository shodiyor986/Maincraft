// ====================================
// TEKSTURA — blok teksturalari atlasi
// Protsedural (brauzerda chiziladi), sayyoralarga qarab palitra almashadi
// Katak raqamlari: 0..10 bloklar, 11 — kosmik kema
// ====================================

// Har bir katak o'lchami (piksel)
const TILE=16;

// Atlasdagi kataklar soni (16x16 = 256 katak)
const ATLAS_TILES=32;

// Atlas umumiy o'lchami (piksel)
const ATLAS_PX=TILE*ATLAS_TILES;

// ====================================
// Har bir blok uchun katak raqamlari
// top = tepa, side = yon, bottom = past
// ====================================

const TILES={
 1:{top:0,side:1,bottom:2},      // O't
 2:{top:2,side:2,bottom:2},      // Tuproq
 3:{top:3,side:3,bottom:3},      // Tosh
 4:{top:4,side:4,bottom:4},      // Qum
 5:{top:5,side:6,bottom:5},      // Yog'och
 6:{top:7,side:7,bottom:7},      // Barg
 7:{top:8,side:8,bottom:8},      // G'isht
 8:{top:9,side:9,bottom:9},      // Qor
 9:{top:10,side:10,bottom:10},   // Suv
 10:{top:11,side:11,bottom:11}   // Kosmik kema
};

for(let id=11;id<11+Object.keys(BLOCKS).length-10;id++){
 const tile=12+(id-11);
 TILES[id]={top:tile,side:tile,bottom:tile};
}

// Yuzlar: 0=+x, 1=-x, 2=+y (tepa), 3=-y (past), 4=+z, 5=-z
function tileFor(id,faceIndex){
 const t=TILES[id];
 if(faceIndex===2)return t.top;
 if(faceIndex===3)return t.bottom;
 return t.side;
}

// ====================================
// PALITRALAR — har bir sayyoraning ranglari
// ====================================

const PALETTES={
 earth:{
  grass:[96,160,62],grassLight:[120,184,80],grassDark:[68,124,44],
  dirt:[134,96,67],dirtDark:[100,70,46],
  stone:[128,128,128],stoneDark:[96,96,100],stoneLight:[160,160,164],
  sand:[220,208,160],sandDark:[190,176,128],
  bark:[110,80,48],barkLight:[146,108,66],ring:[190,150,95],
  leaves:[48,120,40],leavesDark:[26,78,24],leavesLight:[84,156,64],
  snow:[240,246,252],snowShade:[200,214,230],
  water:[38,96,186],waterLight:[96,160,232]
 },
 moon:{
  grass:[126,126,130],grassLight:[150,150,154],grassDark:[100,100,104],
  dirt:[108,108,112],dirtDark:[84,84,88],
  stone:[140,140,146],stoneDark:[110,110,116],stoneLight:[172,172,178],
  sand:[178,178,184],sandDark:[150,150,156],
  bark:[84,84,90],barkLight:[110,110,116],ring:[130,130,136],
  leaves:[100,100,108],leavesDark:[70,70,78],leavesLight:[130,130,138],
  snow:[208,208,216],snowShade:[170,170,180],
  water:[52,64,92],waterLight:[90,104,140]
 },
 mars:{
  grass:[176,86,52],grassLight:[204,112,70],grassDark:[134,62,36],
  dirt:[146,72,42],dirtDark:[112,52,30],
  stone:[116,62,44],stoneDark:[88,46,34],stoneLight:[150,84,58],
  sand:[204,132,82],sandDark:[170,104,62],
  bark:[96,54,36],barkLight:[126,72,46],ring:[160,96,60],
  leaves:[150,84,46],leavesDark:[110,58,32],leavesLight:[186,110,64],
  snow:[226,204,192],snowShade:[190,160,146],
  water:[72,70,96],waterLight:[120,116,150]
 },
 mercury:{
  grass:[132,122,112],grassLight:[160,149,137],grassDark:[101,94,88],
  dirt:[105,96,88],dirtDark:[78,71,66],
  stone:[124,117,111],stoneDark:[91,86,82],stoneLight:[157,149,141],
  sand:[166,151,134],sandDark:[132,120,108],
  bark:[92,84,78],barkLight:[118,108,98],ring:[146,133,118],
  leaves:[103,96,88],leavesDark:[78,72,67],leavesLight:[131,121,111],
  snow:[204,198,187],snowShade:[169,160,151],
  water:[74,82,91],waterLight:[112,124,137]
 },
 venus:{
  grass:[185,126,52],grassLight:[213,155,72],grassDark:[146,91,36],
  dirt:[157,103,43],dirtDark:[119,76,33],
  stone:[145,112,74],stoneDark:[108,82,53],stoneLight:[181,143,94],
  sand:[216,169,85],sandDark:[179,131,62],
  bark:[117,78,38],barkLight:[148,101,49],ring:[192,143,69],
  leaves:[166,116,45],leavesDark:[124,83,32],leavesLight:[197,144,61],
  snow:[232,204,147],snowShade:[194,161,111],
  water:[119,89,51],waterLight:[162,123,66]
 },
 europa:{
  grass:[158,184,197],grassLight:[189,211,221],grassDark:[116,147,164],
  dirt:[122,143,158],dirtDark:[92,111,126],
  stone:[139,154,166],stoneDark:[102,119,132],stoneLight:[178,194,204],
  sand:[189,205,214],sandDark:[153,175,190],
  bark:[89,108,124],barkLight:[119,142,157],ring:[170,197,208],
  leaves:[115,149,170],leavesDark:[82,116,139],leavesLight:[151,182,198],
  snow:[234,244,249],snowShade:[194,216,229],
  water:[34,83,122],waterLight:[74,139,185]
 },
 titan:{
  grass:[174,112,46],grassLight:[203,140,60],grassDark:[133,80,34],
  dirt:[135,83,39],dirtDark:[101,60,30],
  stone:[106,91,76],stoneDark:[79,67,57],stoneLight:[137,119,99],
  sand:[194,139,62],sandDark:[157,108,45],
  bark:[94,68,39],barkLight:[125,91,49],ring:[183,126,48],
  leaves:[143,101,42],leavesDark:[105,72,32],leavesLight:[178,129,53],
  snow:[206,187,154],snowShade:[169,146,119],
  water:[83,66,44],waterLight:[129,94,51]
 },
 pluto:{
  grass:[170,181,194],grassLight:[199,209,220],grassDark:[128,142,159],
  dirt:[122,133,148],dirtDark:[91,101,117],
  stone:[133,145,159],stoneDark:[98,110,125],stoneLight:[171,183,196],
  sand:[198,203,210],sandDark:[160,169,181],
  bark:[99,108,122],barkLight:[129,142,158],ring:[183,192,204],
  leaves:[133,149,169],leavesDark:[99,117,139],leavesLight:[166,182,198],
  snow:[238,242,247],snowShade:[201,213,225],
  water:[67,90,116],waterLight:[111,142,172]
 }
};

// ====================================
// YORDAMCHI FUNKSIYALAR
// ====================================

function clamp255(v){
 return v<0?0:v>255?255:Math.round(v);
}

// Barqaror tasodifiy son (0..1)
function hash3(x,y,s){
 let n=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul(s|0,1442695041);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}

// Davriy (tekstura chetlari silliq tutashadigan) value noise
// u,v — [0..1) oralig'ida; cx,cy — katakchalar soni (butun son)
function pnoise(u,v,cx,cy,seed){
 const x=u*cx,y=v*cy;
 const ix=Math.floor(x),iy=Math.floor(y);
 const fx=x-ix,fy=y-iy;
 const sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy);

 const x0=((ix%cx)+cx)%cx,x1=(x0+1)%cx;
 const y0=((iy%cy)+cy)%cy,y1=(y0+1)%cy;

 const a=hash3(x0,y0,seed),b=hash3(x1,y0,seed);
 const c=hash3(x0,y1,seed),d=hash3(x1,y1,seed);

 const t=a+(b-a)*sx;
 const bt=c+(d-c)*sx;
 return t+(bt-t)*sy;
}

// Ko'p oktavali davriy shovqin
function pfbm(u,v,cx,cy,seed,oct){
 let sum=0,amp=1,norm=0,mx=cx,my=cy;
 for(let i=0;i<oct;i++){
  sum+=pnoise(u,v,mx,my,seed+i*17)*amp;
  norm+=amp;
  amp*=0.5;
  mx*=2;my*=2;
 }
 return sum/norm;
}

// Ranglarni aralashtirish va yorqinlikni o'zgartirish
function mixC(a,b,t){
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
}

function shadeC(c,k){
 return [c[0]*k,c[1]*k,c[2]*k];
}

// ====================================
// HAR BIR BLOKNING TEKSTURASI
// ====================================

// O't (tepa)
function tileGrass(u,v,x,y,P){
 const n=pfbm(u,v,4,4,11,3);
 const f=hash3(x,y,12);
 let c=mixC(P.grassDark,P.grass,clamp01((n-0.25)/0.5));
 if(f>0.94)c=mixC(c,P.grassLight,0.7);
 return shadeC(c,0.92+f*0.16);
}

// Tuproq
function tileDirt(u,v,x,y,P){
 const n=pfbm(u,v,8,8,21,2);
 const f=hash3(x,y,22);
 let c=mixC(P.dirtDark,P.dirt,n);
 if(f>0.93)c=shadeC(c,0.72);                 // qorong'i donachalar
 else if(f<0.03)c=mixC(c,P.stoneLight,0.3);  // och tosh bo'lakchalari
 return shadeC(c,0.94+hash3(x,y,23)*0.12);
}

// Tosh: yoriqlar, dog'lar
function tileStone(u,v,x,y,P){
 const n=pfbm(u,v,4,4,31,3);
 const crack=1-Math.abs(pnoise(u,v,8,8,33)*2-1);
 let c=mixC(P.stoneDark,P.stone,n);
 if(crack>0.93)c=shadeC(c,0.62);             // yoriqlar
 const f=hash3(x,y,34);
 if(f>0.95)c=mixC(c,P.stoneLight,0.5);
 else if(f<0.05)c=shadeC(c,0.8);
 return shadeC(c,0.95+hash3(x,y,35)*0.1);
}

// Qum: to'lqin izlari
function tileSand(u,v,x,y,P){
 const w=pnoise(u,v,2,4,41)*4;
 const r=0.5+0.5*Math.sin(v*Math.PI*4+w);
 let c=mixC(P.sandDark,P.sand,r);
 const f=hash3(x,y,42);
 if(f>0.94)c=shadeC(c,1.08);
 else if(f<0.06)c=shadeC(c,0.9);
 return c;
}

// Yog'och tepasi: yillik halqalar
function tileWoodTop(u,v,x,y,P){
 const dx=x-7.5,dy=y-7.5;
 const d=Math.sqrt(dx*dx+dy*dy);
 const n=pfbm(u,v,4,4,51,2);
 const rv=d*0.9+n*1.6;
 const t=0.5+0.5*Math.sin(rv*Math.PI*2);
 let c=mixC(P.bark,P.ring,t);
 if(d>7.6)c=shadeC(c,0.8);
 return shadeC(c,0.95+hash3(x,y,52)*0.1);
}

// Yog'och yon tomoni: vertikal tolalar
function tileWoodSide(u,v,x,y,P){
 const n=pnoise(u,v,8,1,61);
 const g=pnoise(u,v,16,2,62);
 let c=mixC(P.bark,P.barkLight,n);
 if(g>0.7)c=shadeC(c,0.8);
 return shadeC(c,0.94+hash3(x,y,63)*0.12);
}

// Barg: teshiklar va yorug' dog'lar
function tileLeaves(u,v,x,y,P){
 const n=pfbm(u,v,4,4,71,2);
 const f=hash3(x,y,72);
 let c=mixC(P.leavesDark,P.leaves,n);
 if(f<0.12)c=shadeC(c,0.45);
 else if(f>0.9)c=mixC(c,P.leavesLight,0.6);
 return c;
}

// G'isht: g'ishtlar va tutash chok
function tileBrick(u,v,x,y){
 const row=Math.floor(y/4);
 const off=(row%2)*4;
 const mortarY=(y%4)===3;
 const mortarX=((x+off)%8)===7;

 if(mortarY||mortarX){
  return shadeC([190,185,175],0.92+hash3(x,y,81)*0.16);
 }

 const bid=Math.floor((x+off)/8);
 const tone=0.85+hash3(bid,row,82)*0.3;
 return shadeC([150,70,50],tone*(0.95+hash3(x,y,83)*0.1));
}

// Qor
function tileSnow(u,v,x,y,P){
 const n=pfbm(u,v,4,4,91,2);
 let c=mixC(P.snowShade,P.snow,clamp01(n*1.3-0.1));
 if(hash3(x,y,92)>0.96)c=[255,255,255];
 return c;
}

// Suv: to'lqinlar va yaltiroqlik (rang; alfa tilePixel da)
function tileWater(u,v,x,y,P){
 const n=pfbm(u,v,4,4,101,3);
 let c=mixC(P.water,P.waterLight,clamp01(n*1.2-0.1));
 if(hash3(x,y,102)>0.97)c=mixC(c,[255,255,255],0.6);
 return c;
}

// Kosmik kema: metall panel, chok, perchin, ko'k chiroqlar
function tileLava(u,v,x,y){
 const n=pfbm(u,v,5,5,811,3); const pulse=0.5+0.5*Math.sin((x*0.8+y*0.45)+n*8);
 let c=mixC([115,24,5],[255,105,12],clamp01(n*0.9+pulse*0.35));
 if(hash3(x,y,812)>0.91)c=[255,210,60];
 return shadeC(c,0.92+hash3(x,y,813)*0.18);
}

function tileShip(x,y){
 const seam=(x%4===0)||(y%4===0);
 const rivet=(x%4===2&&y%4===2);
 const panel=(Math.floor(x/4)+Math.floor(y/4))%2===0;

 let c;
 if(seam)c=[70,75,85];
 else if(rivet)c=[200,210,220];
 else c=panel?[155,165,180]:[120,130,145];

 if(hash3(x,y,111)>0.96)c=mixC(c,[220,230,240],0.5);   // tirnalish
 if((x===2||x===13)&&(y%7===3))c=[80,180,255];         // ko'k chiroqlar

 return shadeC(c,0.96+hash3(x,y,112)*0.08);
}

function tileNamedBlock(t,x,y,P){
 const info=BLOCKS[t-1];const name=(info&&info.name||"blok").toLowerCase();
 let base=[125,130,136],accent=[175,180,188],dark=[75,80,88];
 if(/olmos|diamond/.test(name)){base=[28,132,145];accent=[115,238,225];dark=[12,76,94];}
 else if(/oltin|gold/.test(name)){base=[174,124,26];accent=[255,220,82];dark=[105,70,12];}
 else if(/temir|iron|metal/.test(name)){base=[105,119,130];accent=[205,214,220];dark=[55,65,75];}
 else if(/zumrad|emerald/.test(name)){base=[18,112,65];accent=[105,224,139];dark=[8,58,34];}
 else if(/redstone|qizil/.test(name)){base=[126,36,34];accent=[236,86,58];dark=[66,16,22];}
 else if(/lazurit|lapis|ko‘k|zangori|blue/.test(name)){base=[30,60,145];accent=[95,145,230];dark=[14,28,78];}
 else if(/shisha|oyna|glass|deraza/.test(name)){base=[105,178,198];accent=[210,244,250];dark=[48,105,132];}
 else if(/yog‘och|daraxt|taxta|wood|bark/.test(name)){base=[104,67,37];accent=[173,126,75];dark=[55,34,19];}
 else if(/barg|yaproq|leaf|gul|o‘t/.test(name)){base=[42,104,44];accent=[116,178,72];dark=[18,62,28];}
 else if(/qum|sand|sariq/.test(name)){base=[174,143,87];accent=[230,205,144];dark=[112,85,48];}
 else if(/g‘isht|brick/.test(name)){base=[139,59,43];accent=[198,106,72];dark=[78,35,31];}
 else if(/obsidian|qora/.test(name)){base=[35,30,55];accent=[106,83,142];dark=[10,10,22];}
 else if(/qor|snow|muz|ice/.test(name)){base=[155,184,202];accent=[242,250,255];dark=[93,124,150];}
 else if(/lava|magma/.test(name)){base=[150,42,12];accent=[255,150,20];dark=[75,16,4];}
 const n=pfbm(x/TILE,y/TILE,4,4,500+t,3),grain=hash3(x,y,900+t);
 let c=mixC(dark,base,n*0.78+0.12);
 if(grain>0.83)c=mixC(c,accent,0.28+grain*0.22);
 if(/ruda|ore|olmos|temir|oltin|zumrad|lazurit/.test(name)&&grain>0.78)c=mixC(c,accent,0.72);
 if(/taxta|plank/.test(name)&&y%5===0)c=mixC(c,dark,0.38);
 if(/g‘isht|brick/.test(name)&&((y%5===0)||(x%8===0)))c=mixC(c,[205,190,166],0.38);
 if(/shisha|oyna|glass|deraza/.test(name)&&((x+y)%9===0))c=mixC(c,[255,255,255],0.72);
 return shadeC(c,0.9+grain*0.2);
}

function tileGeneric(t,x,y,P){
 const family=t%12;
 const palettes=[
  [P.stoneDark,P.stone,P.stoneLight],
  [P.dirtDark,P.dirt,P.sand],
  [P.bark,P.barkLight,P.ring],
  [P.leavesDark,P.leaves,P.leavesLight],
  [P.sandDark,P.sand,P.snow],
  [P.grassDark,P.grass,P.grassLight],
  [P.water,P.waterLight,[180,220,238]],
  [P.snowShade,P.snow,[255,255,255]],
  [P.stoneDark,[205,75,55],[235,155,105]],
  [P.dirtDark,[150,95,50],[220,170,90]],
  [[45,45,52],P.stoneDark,P.stoneLight],
  [[80,80,90],[190,190,200],[255,255,255]]
 ];
 const p=palettes[family];
 const n=pfbm(x/TILE,y/TILE,4,4,120+t,3);
 const crack=(x%8===0||y%8===0)&&family===0;
 let c=mixC(p[0],p[1],n);
 if(crack)c=mixC(c,p[2],0.35);
 if(hash3(x,y,130+t)>0.92)c=mixC(c,p[2],0.55);
 if(family===6&&((x+y)%7===0))c=mixC(c,[230,245,255],0.45);
 if(family===11&&hash3(x,y,140+t)>0.88)c=[120,190,255];
 return shadeC(c,0.92+hash3(x,y,150+t)*0.16);
}

// O't yon tomonining tepa qismi (yashil) uzunligi: 3..5 qator
function grassEdge(x){
 return 3+Math.floor(hash3(x,0,40)*3);
}

// Bitta pikselning rangi (RGBA)
function tilePixel(t,x,y,P){
 const u=x/TILE,v=y/TILE;
 let c;

 switch(t){
  case 0: c=tileGrass(u,v,x,y,P); break;
  case 1: c=(y<grassEdge(x))?tileGrass(u,v,x,y,P):tileDirt(u,v,x,y,P); break;
  case 2: c=tileDirt(u,v,x,y,P); break;
  case 3: c=tileStone(u,v,x,y,P); break;
  case 4: c=tileSand(u,v,x,y,P); break;
  case 5: c=tileWoodTop(u,v,x,y,P); break;
  case 6: c=tileWoodSide(u,v,x,y,P); break;
  case 7: c=tileLeaves(u,v,x,y,P); break;
  case 8: c=tileBrick(u,v,x,y); break;
  case 9: c=tileSnow(u,v,x,y,P); break;
  case 10: c=tileWater(u,v,x,y,P); break;
  case 11: c=tileShip(x,y); break;
  default: c=tileNamedBlock(t,x,y,P); break;
 }

 const a=(t===10)?200:255;
 return [clamp255(c[0]),clamp255(c[1]),clamp255(c[2]),a];
}

// ====================================
// ATLAS YARATISH (canvas orqali)
// ====================================

function createAtlas(palName){
 const P=PALETTES[palName]||PALETTES.earth;

 const cv=document.createElement("canvas");
 cv.width=ATLAS_PX;
 cv.height=ATLAS_PX;
 const ctx=cv.getContext("2d");
 const img=ctx.createImageData(ATLAS_PX,ATLAS_PX);
 const d=img.data;

 const textureCount=Math.max(12,Object.keys(BLOCKS).length+2);
 for(let t=0;t<textureCount;t++){
  const col=t%ATLAS_TILES;
  const row=Math.floor(t/ATLAS_TILES);
  for(let y=0;y<TILE;y++){
   for(let x=0;x<TILE;x++){
    const [r,g,b,a]=tilePixel(t,x,y,P);
    const i=((row*TILE+y)*ATLAS_PX+(col*TILE+x))*4;
    d[i]=r;d[i+1]=g;d[i+2]=b;d[i+3]=a;
   }
  }
 }

 ctx.putImageData(img,0,0);

 const tex=new THREE.CanvasTexture(cv);
 tex.magFilter=THREE.NearestFilter;
 tex.minFilter=THREE.NearestMipmapLinearFilter;
 tex.colorSpace=THREE.SRGBColorSpace;

 return {tex,url:cv.toDataURL()};
}

// Global atlas (Yer palitrasi bilan boshlanadi)
const ATLAS=createAtlas("earth");
let atlasTexture=ATLAS.tex;
let currentPalette="earth";

// Qattiq bloklar uchun material (vertexColor bilan soyali)
const solidMaterial=new THREE.MeshLambertMaterial({
 map:atlasTexture,
 vertexColors:true
});

// Suv uchun material (yarim shaffof)
const waterMaterial=new THREE.MeshLambertMaterial({
 map:atlasTexture,
 vertexColors:true,
 transparent:true,
 opacity:0.7,
 depthWrite:false,
 side:THREE.DoubleSide
});

// ====================================
// SAYYORA PALITRASINI ALMASHTIRISH
// Masalan: setAtlasPalette("mars")
// Chaqirilgandan keyin chunklarni qayta chizish va
// drawInventory() ni chaqirish kerak (hotbar ikonkalari uchun)
// ====================================

function setAtlasPalette(name){
 if(!PALETTES[name]||name===currentPalette)return;
 currentPalette=name;

 const old=ATLAS.tex;
 const next=createAtlas(name);

 ATLAS.tex=next.tex;
 ATLAS.url=next.url;
 atlasTexture=next.tex;

 solidMaterial.map=next.tex;
 solidMaterial.needsUpdate=true;
 waterMaterial.map=next.tex;
 waterMaterial.needsUpdate=true;

 old.dispose();
}