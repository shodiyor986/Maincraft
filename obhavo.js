// ====================================
// OB-HAVO + KUN/TUN
// + Kosmosda kun/tun to'xtaydi (qora osmon, yulduzlar)
// ====================================

// ====================================
// OB-HAVO HOLATI
// ====================================

const weatherState={
 type:"clear",
 intensity:0,
 cloudCover:0,
 visibility:20000,
 weatherCode:0,
 loaded:false,
 lat:41.3111,
 lon:69.2797
};

// ====================================
// YOMG'IR / QOR ZARRACHALARI
// ====================================

let precipParticles=null;
let precipGeometry=null;

const RAIN_COUNT_MAX=1200;
const SNOW_COUNT_MAX=800;
const PRECIP_AREA=28;

function createPrecipParticles(type){
 if(precipParticles){
  scene.remove(precipParticles);
  precipGeometry.dispose();
  precipParticles.material.dispose();
  precipParticles=null;
  precipGeometry=null;
 }

 if(type==="clear"||type==="fog")return;

 const isSnow=type==="snow";
 const maxCount=isSnow?SNOW_COUNT_MAX:RAIN_COUNT_MAX;

 const positions=new Float32Array(maxCount*3);
 const velocities=new Float32Array(maxCount*3);

 for(let i=0;i<maxCount;i++){
  const i3=i*3;
  positions[i3]  =(Math.random()-0.5)*PRECIP_AREA*2;
  positions[i3+1]=Math.random()*PRECIP_AREA*2;
  positions[i3+2]=(Math.random()-0.5)*PRECIP_AREA*2;

  if(isSnow){
   velocities[i3]  =(Math.random()-0.5)*1.2;
   velocities[i3+1]=-(1.2+Math.random()*1.5);
   velocities[i3+2]=(Math.random()-0.5)*1.2;
  }else{
   velocities[i3]  =(Math.random()-0.5)*0.4;
   velocities[i3+1]=-(14+Math.random()*10);
   velocities[i3+2]=(Math.random()-0.5)*0.4;
  }
 }

 precipGeometry=new THREE.BufferGeometry();
 precipGeometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
 precipGeometry.setAttribute("velocity",new THREE.BufferAttribute(velocities,3));

 const material=new THREE.PointsMaterial({
  color:isSnow?0xffffff:0xaaccff,
  size:isSnow?0.22:0.12,
  transparent:true,
  opacity:isSnow?0.85:0.65,
  depthWrite:false,
  blending:THREE.AdditiveBlending
 });

 precipParticles=new THREE.Points(precipGeometry,material);
 precipParticles.frustumCulled=false;
 scene.add(precipParticles);

 const visibleCount=Math.floor(maxCount*weatherState.intensity);
 precipGeometry.setDrawRange(0,visibleCount);
}

// ====================================
// BULUTLAR
// ====================================

let cloudParticles=null;
let cloudGeometry=null;
let cloudTexture=null;

const CLOUD_AREA=110;

function getCloudTexture(){
 if(cloudTexture)return cloudTexture;

 const size=128;
 const cv=document.createElement("canvas");
 cv.width=cv.height=size;
 const ctx=cv.getContext("2d");
 ctx.clearRect(0,0,size,size);

 const puffs=22;
 for(let i=0;i<puffs;i++){
  const angle=Math.random()*Math.PI*2;
  const dist=Math.random()*size*0.28;
  const x=size/2+Math.cos(angle)*dist;
  const y=size/2+Math.sin(angle)*dist;
  const r=size*0.10+Math.random()*size*0.18;

  const grad=ctx.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,   "rgba(255,255,255,0.55)");
  grad.addColorStop(0.45,"rgba(255,255,255,0.28)");
  grad.addColorStop(1,   "rgba(255,255,255,0)");
  ctx.fillStyle=grad;
  ctx.fillRect(0,0,size,size);
 }

 cloudTexture=new THREE.CanvasTexture(cv);
 cloudTexture.needsUpdate=true;
 return cloudTexture;
}

function createCloudParticles(){
 if(cloudParticles){
  scene.remove(cloudParticles);
  cloudGeometry.dispose();
  cloudParticles.material.dispose();
  cloudParticles=null;
  cloudGeometry=null;
 }

 const cover=weatherState.cloudCover;
 if(cover<5)return;

 const gridN=9;
 const puffsPerCluster=14;

 const activeClusters=Math.max(
   1,
   Math.floor(gridN*gridN*Math.pow(cover/100,0.7))
 );

 const clusterCenters=[];
 const cellSize=(CLOUD_AREA*2)/gridN;
 const offset=-CLOUD_AREA;

 for(let gx=0;gx<gridN;gx++){
  for(let gz=0;gz<gridN;gz++){
   const jx=(Math.random()-0.5)*cellSize*0.5;
   const jz=(Math.random()-0.5)*cellSize*0.5;
   clusterCenters.push({
    x:offset+gx*cellSize+cellSize/2+jx,
    z:offset+gz*cellSize+cellSize/2+jz
   });
  }
 }

 for(let i=clusterCenters.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  const tmp=clusterCenters[i];
  clusterCenters[i]=clusterCenters[j];
  clusterCenters[j]=tmp;
 }
 clusterCenters.length=activeClusters;

 const fillCount=cover>70?Math.floor(40*(cover-70)/30):0;
 const totalPuffs=clusterCenters.length*puffsPerCluster+fillCount;

 const positions=new Float32Array(totalPuffs*3);
 const sizes=new Float32Array(totalPuffs);
 const alphas=new Float32Array(totalPuffs);

 const clusterRadius=14+(cover/100)*18;

 let idx=0;
 for(const c of clusterCenters){
  const cy=CLOUD_HEIGHT_MIN+Math.random()*(CLOUD_HEIGHT_MAX-CLOUD_HEIGHT_MIN);

  for(let p=0;p<puffsPerCluster;p++){
   const ang=Math.random()*Math.PI*2;
   const rad=Math.pow(Math.random(),0.5)*clusterRadius;

   positions[idx*3]   =c.x+Math.cos(ang)*rad;
   positions[idx*3+1] =cy+(Math.random()-0.5)*7;
   positions[idx*3+2] =c.z+Math.sin(ang)*rad;

   sizes[idx]=28+Math.random()*24;

   alphas[idx]=0.45+(cover/100)*0.45+Math.random()*0.08;
   if(alphas[idx]>0.98)alphas[idx]=0.98;

   idx++;
  }
 }

 for(let i=0;i<fillCount;i++){
  positions[idx*3]   =(Math.random()-0.5)*CLOUD_AREA*2;
  positions[idx*3+1] =CLOUD_HEIGHT_MIN+10+Math.random()*15;
  positions[idx*3+2] =(Math.random()-0.5)*CLOUD_AREA*2;

  sizes[idx]=60+Math.random()*40;
  alphas[idx]=0.18+(cover/100)*0.12;

  idx++;
 }

 cloudGeometry=new THREE.BufferGeometry();
 cloudGeometry.setAttribute("position",new THREE.BufferAttribute(positions,3));
 cloudGeometry.setAttribute("size",new THREE.BufferAttribute(sizes,1));
 cloudGeometry.setAttribute("alpha",new THREE.BufferAttribute(alphas,1));

 const material=new THREE.ShaderMaterial({
  uniforms:{
   map:{value:getCloudTexture()},
   color:{value:new THREE.Color(0xffffff)}
  },
  vertexShader:`
   attribute float size;
   attribute float alpha;
   varying float vAlpha;
   void main(){
    vAlpha=alpha;
    vec4 mv=modelViewMatrix*vec4(position,1.0);
    gl_PointSize=size*(320.0/-mv.z);
    gl_Position=projectionMatrix*mv;
   }
  `,
  fragmentShader:`
   uniform sampler2D map;
   uniform vec3 color;
   varying float vAlpha;
   void main(){
    vec4 tex=texture2D(map,gl_PointCoord);
    float a=tex.a*vAlpha;
    if(a<0.01)discard;
    gl_FragColor=vec4(color,a);
   }
  `,
  transparent:true,
  depthWrite:false,
  depthTest:true,
  blending:THREE.NormalBlending
 });

 cloudParticles=new THREE.Points(cloudGeometry,material);
 cloudParticles.frustumCulled=false;
 scene.add(cloudParticles);

 cloudGeometry.setDrawRange(0,totalPuffs);
}

// ====================================
// ZARRACHALARNI YANGILASH
// ====================================

function updatePrecipParticles(dt){
 if(!precipParticles||!precipGeometry)return;

 const positions=precipGeometry.attributes.position.array;
 const velocities=precipGeometry.attributes.velocity.array;
 const count=precipGeometry.drawRange.count;

 const cx=camera.position.x;
 const cy=camera.position.y;
 const cz=camera.position.z;

 const half=PRECIP_AREA;

 for(let i=0;i<count;i++){
  const i3=i*3;
  positions[i3]  +=velocities[i3]*dt;
  positions[i3+1]+=velocities[i3+1]*dt;
  positions[i3+2]+=velocities[i3+2]*dt;

  if(positions[i3+1]<cy-half){
   positions[i3]  =cx+(Math.random()-0.5)*half*2;
   positions[i3+1]=cy+half;
   positions[i3+2]=cz+(Math.random()-0.5)*half*2;
  }
  if(positions[i3]<cx-half) positions[i3]+=half*2;
  if(positions[i3]>cx+half) positions[i3]-=half*2;
  if(positions[i3+2]<cz-half) positions[i3+2]+=half*2;
  if(positions[i3+2]>cz+half) positions[i3+2]-=half*2;
 }

 precipGeometry.attributes.position.needsUpdate=true;
}

function updateCloudParticles(dt){
 if(!cloudParticles||!cloudGeometry)return;

 const positions=cloudGeometry.attributes.position.array;
 const count=positions.length/3;

 const cx=camera.position.x;
 const cz=camera.position.z;
 const half=CLOUD_AREA;

 for(let i=0;i<count;i++){
  const i3=i*3;
  positions[i3]+=0.5*dt;

  if(positions[i3]>cx+half) positions[i3]-=half*2;
  if(positions[i3]<cx-half) positions[i3]+=half*2;
  if(positions[i3+2]>cz+half) positions[i3+2]-=half*2;
  if(positions[i3+2]<cz-half) positions[i3+2]+=half*2;
 }

 cloudGeometry.attributes.position.needsUpdate=true;
}

// ====================================
// OB-HAVONI SAHNAGA QO'LLASH
// ====================================

function applyWeatherToScene(){
 const ws=weatherState;

 const precipType=(ws.type==="rain"||ws.type==="snow")?ws.type:"clear";
 createPrecipParticles(precipType);
 createCloudParticles();

 const vis=ws.visibility;
 if(ws.type==="fog"||vis<2000){
  const fogFar=Math.max(15,Math.min(60,vis/50));
  scene.fog.near=2;
  scene.fog.far=fogFar;
 }else{
  scene.fog.near=42;
  scene.fog.far=78;
 }

 const typeLabel={
  clear:"🌤 Ochiq",
  rain:"🌧 Yomg‘ir",
  snow:"❄️ Qor",
  fog:"🌫 Tuman"
 }[ws.type]||"🌤 Ochiq";

 const precipPct=Math.round(ws.intensity*100);
 const cloudPct=Math.round(ws.cloudCover);
 const fogText=(ws.type==="fog"||vis<2000)?"ha":"yo‘q";

 document.getElementById("weather-status").textContent=
  typeLabel+(ws.intensity>0?" — "+precipPct+"%":"");

 document.getElementById("cloud-status").textContent=
  "☁️ Bulut: "+cloudPct+"% | 🌫 Tuman: "+fogText;
}

// ====================================
// OPEN-METEO API
// ====================================

function fetchRealWeather(){
 if(!navigator.geolocation){
  fetchWeatherByCoords(weatherState.lat,weatherState.lon);
  return;
 }

 navigator.geolocation.getCurrentPosition(
  pos=>{
   weatherState.lat=pos.coords.latitude;
   weatherState.lon=pos.coords.longitude;
   fetchWeatherByCoords(weatherState.lat,weatherState.lon);
  },
  err=>{
   console.warn("Geolocation xatosi:",err.message);
   fetchWeatherByCoords(weatherState.lat,weatherState.lon);
  },
  {timeout:8000,maximumAge:600000}
 );
}

async function fetchWeatherByCoords(lat,lon){
 try{
  const url="https://api.open-meteo.com/v1/forecast"+
   "?latitude="+lat.toFixed(4)+
   "&longitude="+lon.toFixed(4)+
   "&current=precipitation,weather_code,cloud_cover,visibility"+
   "&timezone=auto";

  const res=await fetch(url);
  if(!res.ok)throw new Error("HTTP "+res.status);

  const data=await res.json();
  const cur=data.current||{};

  const precip=Number(cur.precipitation)||0;
  const code=Number(cur.weather_code)||0;
  const cloud=Number(cur.cloud_cover)||0;
  const vis=Number(cur.visibility)||20000;

  weatherState.precipitation=precip;
  weatherState.weatherCode=code;
  weatherState.cloudCover=cloud;
  weatherState.visibility=vis;
  weatherState.loaded=true;

  let type="clear";
  if(code===45||code===48)type="fog";
  else if((code>=71&&code<=77)||(code>=85&&code<=86))type="snow";
  else if((code>=51&&code<=67)||(code>=80&&code<=82))type="rain";

  let intensity=0;
  if(type==="rain"||type==="snow"){
   intensity=Math.min(1,precip/5);
   if(intensity<0.05)intensity=0.15;
  }

  weatherState.type=type;
  weatherState.intensity=intensity;

  applyWeatherToScene();

 }catch(e){
  console.warn("Ob-havo API xatosi:",e);
  weatherState.type="clear";
  weatherState.intensity=0;
  weatherState.cloudCover=0;
  applyWeatherToScene();
 }
}

// ====================================
// KUN VA TUN (30 daqiqa kun, 10 daqiqa tun)
// Kosmosda to'xtatiladi
// ====================================

const DAY_DURATION=30*60;
const NIGHT_DURATION=10*60;
const TOTAL_CYCLE=DAY_DURATION+NIGHT_DURATION;

let worldTime=0;
let currentBrightness=1;

function updateSky(dt){
 // ====================================
 // KOSMOSDA KUN/TUN TO'XTATILADI
 // (asosiy.js dan inSpace tekshiruvi orqali chaqirilmaydi,
 //  lekin qo'shimcha himoya sifatida bu yerda ham tekshiramiz)
 // ====================================
 if(typeof shipRide!=="undefined" &&
    shipRide.active &&
    shipRide.phase==="space"){
  // Kosmosda — qora osmon, yorug'lik barqaror
  scene.background.set(0x000000);
  scene.fog.color.set(0x000000);
  sun.intensity=1.2;
  return;
 }

 worldTime=(worldTime+dt)%TOTAL_CYCLE;

 const isDay=worldTime<DAY_DURATION;

 let brightness;
 if(isDay){
  const t=worldTime/DAY_DURATION;
  if(t<0.1){
   brightness=0.35+0.65*(t/0.1);
  }else if(t>0.9){
   brightness=0.35+0.65*((1-t)/0.1);
  }else{
   brightness=1;
  }
 }else{
  brightness=0.15;
 }

 currentBrightness=brightness;

 sun.intensity=0.15+1.25*brightness;

 const nightColor=new THREE.Color(0x0a1020);
 const dayColor=new THREE.Color(0x87ceeb);

 const sky=nightColor.clone().lerp(dayColor,brightness);
 scene.background.copy(sky);

 if(weatherState.type!=="fog"&&weatherState.visibility>=2000){
  scene.fog.color.copy(sky);
 }

 if(cloudParticles){
  const c=0.25+0.75*brightness;
  cloudParticles.material.uniforms.color.value.setRGB(
   c, c, Math.min(1,c*1.03)
  );
 }

 const remaining=isDay?DAY_DURATION-worldTime:TOTAL_CYCLE-worldTime;
 const mins=Math.floor(remaining/60);
 const secs=Math.floor(remaining%60);

 document.getElementById("time-status").textContent=
  (isDay?"☀️ Kunduz":"🌙 Tun")+" — "+
  mins+":"+String(secs).padStart(2,"0")+" qoldi";
}