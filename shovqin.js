// ====================================
// SHOVQIN — protsedural noise funksiyalari
// (dunyo relefini yaratish uchun)
// ====================================

// Qiymatni 0..1 oralig'iga cheklash
function clamp01(t){
 return t<0?0:t>1?1:t;
}

// Yumshoq o'tish (smoothstep egri chizig'i)
function smooth(t){
 return t*t*(3-2*t);
}

// Ikki qiymat orasidagi yumshoq o'tish
function smoothstep(a,b,t){
 const x=clamp01((t-a)/(b-a));
 return x*x*(3-2*x);
}

// --- Barqaror tasodifiy son (hash) ---

// Oddiy hash: dunyo koordinatalari bo'yicha 0..1
function hash(x,z){
 let n=Math.imul(x,374761393)^Math.imul(z,668265263);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}

// Seed bilan hash (turli shovqin qatlamlari uchun)
function hash2(x,z,seed){
 let n=Math.imul(x,374761393)^Math.imul(z,668265263)^Math.imul(seed,982451653);
 n=Math.imul(n^(n>>>13),1274126177);
 return ((n^(n>>>16))>>>0)/4294967295;
}

// --- Value Noise (tekis shovqin) ---

// Berilgan masshtabda silliq shovqin qaytaradi
function vnoise(x,z,scale,seed){
 const gx=x/scale,gz=z/scale;
 const ix=Math.floor(gx),iz=Math.floor(gz);
 const fx=smooth(gx-ix),fz=smooth(gz-iz);

 const a=hash2(ix,iz,seed);
 const b=hash2(ix+1,iz,seed);
 const c=hash2(ix,iz+1,seed);
 const d=hash2(ix+1,iz+1,seed);

 const t=a+(b-a)*fx;
 const u=c+(d-c)*fx;
 return t+(u-t)*fz;
}

// --- Fraktal Brownian Motion (bir necha oktava) ---

// Har bir oktava masshtabi va amplitudasi kamayadi — tabiiy relyef
function fbm(x,z,scale,seed,oct){
 let sum=0,amp=1,norm=0,s=scale;
 for(let i=0;i<oct;i++){
  sum+=vnoise(x,z,s,seed+i*131)*amp;
  norm+=amp;
  amp*=0.5;
  s*=0.5;
 }
 return sum/norm;
}

// --- Ridged Noise (tog' tizmalari uchun) ---

// O'tkir cho'qqilar hosil qiladi — tog'lar uchun
function ridged(x,z,scale,seed,oct){
 let sum=0,amp=1,norm=0,s=scale;
 for(let i=0;i<oct;i++){
  let n=vnoise(x,z,s,seed+i*131);
  n=1-Math.abs(n*2-1);   // V-shakl hosil qilish
  n*=n;                   // o'tkirlashtirish
  sum+=n*amp;
  norm+=amp;
  amp*=0.5;
  s*=0.5;
 }
 return sum/norm;
}