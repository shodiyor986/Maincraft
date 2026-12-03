// ====================================
// TEKSTURA — blok teksturalari atlasi
// (brauzerda canvas orqali chiziladi)
// ====================================

// Har bir katak o'lchami (piksel)
const TILE=16;

// Atlasdagi kataklar soni (16x16 = 256 katak)
const ATLAS_TILES=16;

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

// Yuzlar: 0=+x, 1=-x, 2=+y(tepa), 3=-y(past), 4=+z, 5=-z
// Qaysi yuz uchun qaysi katak ishlatilishini qaytaradi
function tileFor(id,faceIndex){
 const t=TILES[id];
 if(faceIndex===2)return t.top;
 if(faceIndex===3)return t.bottom;
 return t.side;
}

// ====================================
// Piksel darajasida tekstura chizish
// ====================================

// Barqaror tasodifiy son (piksel shovqini uchun)
function rnd(x,y,s){
 let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263)^Math.imul(s+1,982451653);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}

// Bitta pikselning rangini hisoblash (RGBA)
function tilePixel(t,x,y){
 const r=rnd(x,y,t);
 const r2=rnd(x+11,y+5,t+31);
 let R=0,G=0,B=0,A=255;

 const vary=(base,amt)=>{
  const v=(r-0.5)*amt;
  R=base[0]+v;G=base[1]+v;B=base[2]+v;
 };

 switch(t){
  case 0: // O't (tepa)
   vary([96,160,62],40);
   if(r2<0.12)G-=25;
   break;
  case 1: { // O't yon tomoni: tepada yashil, pastda tuproq
   const edge=3+(rnd(x,0,40)>0.5?1:0);
   if(y<edge)vary([96,160,62],34);
   else vary([134,96,67],36);
   break;
  }
  case 2: // Tuproq
   vary([134,96,67],36);
   if(r2<0.1){R-=18;G-=14;B-=10;}
   break;
  case 3: // Tosh
   vary([128,128,128],40);
   if(r2>0.92){R-=30;G-=30;B-=30;}
   break;
  case 4: // Qum
   vary([220,208,160],18);
   break;
  case 5: { // Yog'och tepasi: halqalar
   const dx=x-7.5,dy=y-7.5;
   const ring=Math.floor(Math.sqrt(dx*dx+dy*dy)*1.1)%2;
   if(ring)vary([150,112,70],14);
   else vary([190,150,95],14);
   break;
  }
  case 6: { // Yog'och po'sti: vertikal chiziqlar
   const cs=(rnd(x,0,22)-0.5)*40;
   vary([110,80,48],12);
   R+=cs;G+=cs*0.8;B+=cs*0.6;
   if(x%5===0){R-=12;G-=10;B-=8;}
   break;
  }
  case 7: // Barg
   vary([48,120,40],50);
   if(r2<0.2)G-=30;
   break;
  case 8: { // G'isht
   const row=Math.floor(y/4);
   const mortarY=y%4===3;
   const mortarX=(x+(row%2)*4)%8===7;
   if(mortarY||mortarX)vary([190,185,175],14);
   else vary([150,70,50],22);
   break;
  }
  case 9: // Qor
   vary([245,250,255],8);
   break;
  case 10: { // Suv
   vary([40,100,190],20);
   if((x+y*2)%7===0){R+=30;G+=30;B+=30;}
   A=200;
   break;
  }
  case 11: { // Kosmik kema — metall panel + yulduzlar
   const panelX=Math.floor(x/4);
   const panelY=Math.floor(y/4);
   const seam=(x%4===0)||(y%4===0);
   const rivet=(x%4===2&&y%4===2);
   const panelShade=((panelX+panelY)%2===0)?0:1;

   if(seam){
    vary([70,75,85],10);        // panel orasidagi chok
   }else if(rivet){
    vary([200,210,220],8);      // perchin
   }else if(panelShade){
    vary([155,165,180],14);     // yorug' panel
   }else{
    vary([120,130,145],14);     // to'q panel
   }

   // Yulduzcha dog'lar
   if(r2>0.94){
    R=255;G=255;B=255;
   }
   // Ko'k chiroq izlari
   if((x===2||x===13)&&(y%7===3)){
    R=80;G=180;B=255;
   }
   break;
  }
 }
 return [R,G,B,A];
}

// ====================================
// Atlas yaratish (canvas orqali)
// ====================================

function createAtlas(){
 const cv=document.createElement("canvas");
 cv.width=ATLAS_PX;
 cv.height=ATLAS_PX;
 const ctx=cv.getContext("2d");
 const img=ctx.createImageData(ATLAS_PX,ATLAS_PX);
 const d=img.data;

 // 12 xil katakni chizamiz (0..11)
 for(let t=0;t<=11;t++){
  const col=t%ATLAS_TILES;
  const row=Math.floor(t/ATLAS_TILES);
  for(let y=0;y<TILE;y++){
   for(let x=0;x<TILE;x++){
    const [r,g,b,a]=tilePixel(t,x,y);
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

// ====================================
// Global atlas va materiallar
// ====================================

const ATLAS=createAtlas();
const atlasTexture=ATLAS.tex;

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