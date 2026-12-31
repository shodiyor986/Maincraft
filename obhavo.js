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
 lon:69.2797,
 locationSource:"pending"
};
let weatherPlanetId="earth";
let earthWeatherSnapshot=null;

function snapshotWeather(){
 return {
  type:weatherState.type,
  intensity:weatherState.intensity,
  cloudCover:weatherState.cloudCover,
  visibility:weatherState.visibility,
  weatherCode:weatherState.weatherCode,
  loaded:weatherState.loaded,
  lat:weatherState.lat,
  lon:weatherState.lon,
  locationSource:weatherState.locationSource
 };
}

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
 const isDust=type==="dust";
 const isMethane=type==="methane";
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
  }else if(isDust){
   velocities[i3]  =(0.8+Math.random()*1.5);
   velocities[i3+1]=-(0.2+Math.random()*0.8);
   velocities[i3+2]=(Math.random()-0.5)*1.2;
  }else if(isMethane){
   velocities[i3]  =(Math.random()-0.5)*0.7;
   velocities[i3+1]=-(2+Math.random()*2);
   velocities[i3+2]=(Math.random()-0.5)*0.7;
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
  color:isSnow?0xffffff:(isDust?0xc8753d:(isMethane?0xd89a45:0xaaccff)),
  size:isSnow?0.22:(isDust?0.18:(isMethane?0.16:0.12)),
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

 const precipType=(ws.type==="rain"||ws.type==="snow"||ws.type==="dust"||
  ws.type==="methane")?ws.type:"clear";
 createPrecipParticles(precipType);
 createCloudParticles();

 const profile=PlanetSystems.getActive();
 const vis=ws.visibility;
 if(profile.weather!=="earth"){
  scene.fog.color.set(profile.fog);
  scene.fog.near=profile.fogNear;
  scene.fog.far=profile.fogFar;
 }else if(ws.type==="fog"||vis<2000){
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
  fog:"🌫 Tuman",
  dust:"🌪 Chang bo‘roni",
  methane:"🟠 Metan yomg‘iri"
 }[ws.type]||"🌤 Ochiq";

 const precipPct=Math.round(ws.intensity*100);
 const cloudPct=Math.round(ws.cloudCover);
 const fogText=(ws.type==="fog"||vis<2000)?"ha":"yo‘q";

 const status = document.getElementById("weather-status");
 const location = document.getElementById("weather-location");
 const clouds = document.getElementById("cloud-status");
 if(status) status.textContent=typeLabel+(ws.intensity>0?" — "+precipPct+"%":"");
 if(location){
  if(profile.weather==="earth"){
   location.style.display="block";
   if(ws.locationSource==="pending"){
    location.textContent="📍 Joylashuv aniqlanmoqda...";
   }else{
    const source=ws.locationSource==="device"?"Qurilmangiz":"Zaxira joylashuv";
    location.textContent="📍 "+source+": "+ws.lat.toFixed(2)+"°, "+ws.lon.toFixed(2)+"°";
   }
  }else{
   location.style.display="none";
  }
 }

 if(clouds) clouds.textContent="☁️ Bulut: "+cloudPct+"% | 🌫 Tuman: "+fogText;
}

function applyPlanetWeather(profile) {
 if(profile.weather==="earth") {
  if(weatherPlanetId!=="earth"){
   Object.assign(weatherState,earthWeatherSnapshot||{
    type:"clear",intensity:0,cloudCover:0,visibility:20000,
    weatherCode:0,loaded:false
   });
  }
  weatherPlanetId="earth";
  applyWeatherToScene();
  return;
 }
 if(weatherPlanetId==="earth") earthWeatherSnapshot=snapshotWeather();
 weatherPlanetId=PlanetSystems.activeId;
 weatherState.loaded=true;
 weatherState.intensity=profile.weather==="dust"||profile.weather==="methane"?0.24:0;
 weatherState.cloudCover=profile.weather==="clouds"?88:
  profile.weather==="methane"?48:0;
 weatherState.visibility=profile.weather==="clouds"?5000:20000;
 weatherState.type=profile.weather==="dust"?"dust":
  profile.weather==="methane"?"methane":"clear";
 applyWeatherToScene();
}

function updateWeatherEffects(dt) {
 updatePrecipParticles(dt);
 updateCloudParticles(dt);
}

// ====================================
// OPEN-METEO API
// ====================================

function fetchRealWeather(){
 if(!navigator.geolocation){
  weatherState.locationSource="fallback";
  fetchWeatherByCoords(weatherState.lat,weatherState.lon);
  return;
 }

 try{
  navigator.geolocation.getCurrentPosition(
   pos=>{
    weatherState.lat=pos.coords.latitude;
    weatherState.lon=pos.coords.longitude;
    weatherState.locationSource="device";
    fetchWeatherByCoords(weatherState.lat,weatherState.lon);
   },
   err=>{
    console.warn("Geolocation xatosi:",err.message);
    weatherState.locationSource="fallback";
    applyWeatherToScene();
    fetchWeatherByCoords(weatherState.lat,weatherState.lon);
   },
   {enableHighAccuracy:false,timeout:8000,maximumAge:600000}
  );
 }catch(error){
  console.warn("Joylashuvni aniqlash xatosi:",error);
  weatherState.locationSource="fallback";
  applyWeatherToScene();
  fetchWeatherByCoords(weatherState.lat,weatherState.lon);
 }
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

  let type="clear";
  if(code===45||code===48)type="fog";
  else if((code>=71&&code<=77)||(code>=85&&code<=86))type="snow";
  else if((code>=51&&code<=67)||(code>=80&&code<=82))type="rain";

  let intensity=0;
  if(type==="rain"||type==="snow"){
   intensity=Math.min(1,precip/5);
   if(intensity<0.05)intensity=0.15;
  }

  const updated={
   type,intensity,cloudCover:cloud,visibility:vis,
   weatherCode:code,loaded:true,
   locationSource:weatherState.locationSource
  };
  if(PlanetSystems.activeId==="earth"){
   Object.assign(weatherState,updated);
   earthWeatherSnapshot=snapshotWeather();
   applyWeatherToScene();
  }else{
   earthWeatherSnapshot=updated;
  }

 }catch(e){
  console.warn("Ob-havo API xatosi:",e);
  const fallback={
   type:"clear",intensity:0,cloudCover:0,visibility:20000,
   weatherCode:0,loaded:false,
   locationSource:weatherState.locationSource
  };
  if(PlanetSystems.activeId==="earth"){
   Object.assign(weatherState,fallback);
   earthWeatherSnapshot=snapshotWeather();
   applyWeatherToScene();
  }else{
   earthWeatherSnapshot=fallback;
  }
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
let skySunMesh=null;
let skyMoonMesh=null;
let skyStars=null;
let skyCompanionMesh=null;
let skyCompanionRing=null;
let skyCompanionBand1=null;
let skyCompanionBand2=null;
let skyCompanionBand3=null;
let skySecondaryMoon=null;

function createSkyObjects(){
 if(!skySunMesh){
  skySunMesh=new THREE.Mesh(
   new THREE.SphereGeometry(8,24,16),
   new THREE.MeshBasicMaterial({color:0xffd66b,fog:false})
  );
  scene.add(skySunMesh);
 }

 window.createSkyObjects=createSkyObjects;
 if(!skyMoonMesh){
  skyMoonMesh=new THREE.Mesh(
   new THREE.SphereGeometry(5.5,20,12),
   new THREE.MeshBasicMaterial({color:0xdde8ff,fog:false})
  );
  scene.add(skyMoonMesh);
 }
 if(!skyStars){
  const positions=new Float32Array(900*3);
  for(let i=0;i<900;i++){
   const u=Math.random()*2-1;
   const angle=Math.random()*Math.PI*2;
   const r=Math.sqrt(1-u*u);
   positions[i*3]=Math.cos(angle)*r*420;
   positions[i*3+1]=u*420;
   positions[i*3+2]=Math.sin(angle)*r*420;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute("position",new THREE.Float32BufferAttribute(positions,3));
  skyStars=new THREE.Points(geometry,new THREE.PointsMaterial({
   color:0xffffff,size:1.2,sizeAttenuation:false,transparent:true,
   opacity:0,depthWrite:false,fog:false
  }));
  scene.add(skyStars);
 }
 if(!skyCompanionMesh){
  skyCompanionMesh=new THREE.Mesh(
   new THREE.SphereGeometry(4.5,20,12),
   new THREE.MeshBasicMaterial({color:0xbfdcff,fog:false})
  );
  scene.add(skyCompanionMesh);
 }
 if(!skyCompanionRing){
  skyCompanionRing=new THREE.Mesh(
   new THREE.RingGeometry(1.45,2.05,64),
   new THREE.MeshBasicMaterial({
    color:0xdcc98f,side:THREE.DoubleSide,transparent:true,
    opacity:0.82,depthWrite:false,fog:false
   })
  );
  skyCompanionRing.rotation.x=Math.PI*0.66;
  scene.add(skyCompanionRing);
 }
 if(!skySecondaryMoon){
  skySecondaryMoon=new THREE.Mesh(
   new THREE.SphereGeometry(1.8,16,10),
   new THREE.MeshBasicMaterial({color:0xb2a89a,fog:false})
  );
  scene.add(skySecondaryMoon);
 }
 const createBand=(bandId,color)=>{
  const band=new THREE.Mesh(
   new THREE.TorusGeometry(1,0.018,6,48),
   new THREE.MeshBasicMaterial({color,transparent:true,opacity:0.72,fog:false})
  );
  band.scale.set(1.0,0.18,1);
  scene.add(band);
  return band;
 };
 if(!skyCompanionBand1){
  skyCompanionBand1=createBand("b1",0xf0dfb2);
  skyCompanionBand2=createBand("b2",0xa56e48);
  skyCompanionBand3=createBand("b3",0xf2ead0);
 }
}

function updateSky(dt){
 createSkyObjects();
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
  [skySunMesh,skyMoonMesh,skyStars,skyCompanionMesh,skyCompanionRing,
   skyCompanionBand1,skyCompanionBand2,skyCompanionBand3,skySecondaryMoon]
   .forEach(object=>{if(object)object.visible=false;});
  return;
 }

 [skySunMesh,skyMoonMesh,skyStars,skyCompanionMesh,skyCompanionRing,
  skyCompanionBand1,skyCompanionBand2,skyCompanionBand3,skySecondaryMoon]
  .forEach(object=>{if(object)object.visible=true;});
 worldTime=(worldTime+dt)%TOTAL_CYCLE;

 const isDay=worldTime<DAY_DURATION;
 const skyCycle=isDay?worldTime/DAY_DURATION:
  (1+(worldTime-DAY_DURATION)/NIGHT_DURATION);

 let brightness;
 if(isDay){
  const remainingDay=DAY_DURATION-worldTime;
  const t=worldTime/DAY_DURATION;
  let dawn=1;
  if(t<0.1)dawn=0.35+0.65*(t/0.1);
  let dusk=1;
  if(remainingDay<=50){
   const duskProgress=THREE.MathUtils.clamp((50-remainingDay)/50,0,1);
   dusk=THREE.MathUtils.lerp(1,0.04,THREE.MathUtils.smoothstep(duskProgress,0,1));
  }
  brightness=Math.min(dawn,dusk);
 }else{
  const nightElapsed=worldTime-DAY_DURATION;
  const nightRemaining=NIGHT_DURATION-nightElapsed;
  if(nightRemaining<=40){
   const dawnProgress=THREE.MathUtils.clamp((40-nightRemaining)/40,0,1);
   brightness=THREE.MathUtils.lerp(
    0.04,1,THREE.MathUtils.smoothstep(dawnProgress,0,1)
   );
  }else{
   brightness=0.04;
  }
 }

 currentBrightness=brightness;

 sun.intensity=0.15+1.25*brightness;

 const nightColor=new THREE.Color(0x0a1020);
 const profile=PlanetSystems.getActive();
 const dayColor=new THREE.Color(profile.sky);
 const sunsetColor=new THREE.Color(0xf49a58);
 let sky;
 if(isDay){
  const t=worldTime/DAY_DURATION;
  sky=nightColor.clone().lerp(dayColor,brightness);
  if(DAY_DURATION-worldTime<=50){
   const sunset=THREE.MathUtils.clamp(
    (50-(DAY_DURATION-worldTime))/50,0,1
   );
   sky.lerp(sunsetColor,sunset*0.72);
  }else if(t<0.1){
   const dawn=Math.sin(t/0.14*Math.PI*0.5);
   sky.lerp(sunsetColor,dawn*0.55);
  }
 }else{
  sky=nightColor.clone().lerp(dayColor,brightness);
  if(profile.weather==="earth"){
   sky.multiplyScalar(0.48);
  }
 }
 scene.background.copy(sky);

 if(weatherState.type!=="fog"&&weatherState.visibility>=2000){
  scene.fog.color.copy(sky);
 }

 if(cloudParticles){
  const c=0.25+0.75*brightness;
  cloudParticles.material.uniforms.color.value.setRGB(
   c,c,Math.min(1,c*1.03)
  );
 }

 const orbitT=isDay
  ?worldTime/DAY_DURATION
  :0.5+(worldTime-DAY_DURATION)/NIGHT_DURATION;
 const angle=orbitT*Math.PI*2-Math.PI/2;
 const cx=camera.position.x;
 const cy=camera.position.y;
 const cz=camera.position.z;
 const radius=260;
 skySunMesh.position.set(
  cx+Math.cos(angle)*radius,
  cy+Math.sin(angle)*radius,
  cz+70
 );
 skySunMesh.visible=isDay&&Math.sin(angle)>-0.08;
 skyMoonMesh.position.set(
  cx-Math.cos(angle)*radius,
  cy-Math.sin(angle)*radius,
  cz+70
 );
 skyMoonMesh.visible=!isDay||Math.sin(angle)<-0.08;
 const activeProfile=typeof PlanetSystems!=="undefined"
  ?PlanetSystems.activeId:null;
 const companionData={
  earth:{name:"Oy",color:0xdde8ff,size:5.5},
  moon:{name:"Yer",color:0x6faef5,size:8},
  mars:{name:"Fobos",color:0xb49a82,size:3},
  mercury:{name:"Quyosh",color:0xffc45c,size:7},
  venus:{name:"Quyosh",color:0xffbd55,size:8},
  europa:{name:"Yupiter",color:0xc5a378,size:26},
  titan:{name:"Saturn",color:0xe7bd73,size:31},
  pluto:{name:"Charon",color:0x9ba7b6,size:5.5}
 }[activeProfile]||{name:"Yulduz",color:0xffffff,size:5};
 skyCompanionMesh.material.color.setHex(companionData.color);
 skyCompanionMesh.scale.setScalar(companionData.size/4.5);
 skyCompanionMesh.position.set(
  cx+Math.cos(angle+Math.PI*0.58)*radius*0.78,
  cy+Math.sin(angle+Math.PI*0.58)*radius*0.78,
  cz+70
 );
 const companionVisible=!(
  activeProfile==="mercury"||activeProfile==="venus"
 );
 skyCompanionMesh.visible=companionVisible;

 skyCompanionRing.visible=activeProfile==="titan";
 skyCompanionRing.position.copy(skyCompanionMesh.position);
 skyCompanionRing.quaternion.copy(camera.quaternion);
 skyCompanionRing.rotateZ(-0.58);
 skyCompanionRing.rotateX(0.22);
 skyCompanionRing.scale.setScalar(companionData.size/11*1.65);
 skyCompanionRing.material.opacity=activeProfile==="titan"?
  THREE.MathUtils.clamp((isDay?0.45:1)-brightness*0.15,0.58,0.9):0;

 const isJupiter=activeProfile==="europa";
 [skyCompanionBand1,skyCompanionBand2,skyCompanionBand3].forEach((band,index)=>{
  band.visible=isJupiter;
  if(!band.visible)return;
  band.position.copy(skyCompanionMesh.position);
  band.position.y+=(-3.5+index*3.5)*(companionData.size/26);
  band.scale.set(companionData.size/4.5,0.15,1);
 });

 skySecondaryMoon.visible=activeProfile==="mars"||
  activeProfile==="pluto";
 skySecondaryMoon.position.copy(skyCompanionMesh.position);
 skySecondaryMoon.position.x+=activeProfile==="mars"?10:-8;
 skySecondaryMoon.position.y+=activeProfile==="mars"?5:-3;
 if(activeProfile==="mars"){
  skySecondaryMoon.material.color.setHex(0x918678);
  skySecondaryMoon.scale.setScalar(0.48);
 }else if(activeProfile==="pluto"){
  skySecondaryMoon.material.color.setHex(0x9ba7b6);
  skySecondaryMoon.scale.setScalar(0.82);
 }
 skyStars.position.set(cx,cy,cz);
 skyStars.material.opacity=isDay
  ?Math.max(0,(0.18-brightness)*1.8)
  :Math.max(0.7,1-brightness);

 sun.position.copy(skySunMesh.visible
  ?skySunMesh.position
  :skyMoonMesh.position
 ).sub(camera.position);
 sun.intensity=isDay?0.15+1.25*brightness:0.22;
 if(typeof skyHemisphereLight!=="undefined"){
  skyHemisphereLight.intensity=isDay?0.55+0.55*brightness:0.12;
  skyHemisphereLight.color.set(isDay?0xe4f2ff:0x6f86bb);
  skyHemisphereLight.groundColor.set(isDay?0x5d5948:0x080a10);
 }

 const remaining=isDay?DAY_DURATION-worldTime:TOTAL_CYCLE-worldTime;
 const mins=Math.floor(remaining/60);
 const secs=Math.floor(remaining%60);

 document.getElementById("time-status").textContent=
  (isDay?"☀️ Kunduz":"🌙 Tun")+" — "+
  mins+":"+String(secs).padStart(2,"0")+" qoldi";
}

 window.updateSky=updateSky;