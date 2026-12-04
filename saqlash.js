// ====================================
// SAQLASH — qurilma xotirasiga to'liq saqlash
// + Kosmosda bo'lsa — yerda spawn
// + Uy qurilgan bo'lsa — uyda spawn
// + IndexedDB + localStorage + fayl
// ====================================

const SAVE_DB_NAME = "minecraft3DSave";
const SAVE_STORE = "saves";
const SAVE_KEY = "mainSave";
const SAVE_FILE_NAME = "minecraft3d-save.json";
const AUTO_SAVE_INTERVAL = 30000;
const SAVE_VERSION = 2;

let saveDB = null;
let saveFileHandle = null;
let autoSaveTimer = null;

// ====================================
// UY JOYLASHUVI
// ====================================

let playerHome = null;   // { x, y, z } — uy markazi

// ====================================
// IndexedDB
// ====================================

function openSaveDB(){
 return new Promise((resolve, reject) => {
  if(saveDB){ resolve(saveDB); return; }

  const req = indexedDB.open(SAVE_DB_NAME, 1);
  req.onupgradeneeded = (e) => {
   const database = e.target.result;
   if(!database.objectStoreNames.contains(SAVE_STORE)){
    database.createObjectStore(SAVE_STORE);
   }
  };
  req.onsuccess = (e) => {
   saveDB = e.target.result;
   resolve(saveDB);
  };
  req.onerror = (e) => reject(e.target.error);
 });
}

// ====================================
// SPAWN NUQTASINI ANIQLASH
// ====================================

function getSafeSpawnPosition(){
 // 1) Uy qurilgan bo'lsa — uyda
 if(playerHome){
  return {
   x: playerHome.x,
   y: playerHome.y + 2,
   z: playerHome.z,
   isHome: true
  };
 }

 // 2) Kosmosda bo'lsa — yerda spawn
 const inSpace = (typeof shipRide !== "undefined" &&
                  shipRide.active &&
                  shipRide.phase === "space");

 if(inSpace){
  const s = PlanetSystems.getWorld(PlanetSystems.activeId).findSpawn();
  return {
   x: s.x,
   y: s.h + 2,
   z: s.z,
   isHome: false
  };
 }

 // 3) Oddiy holat
 return {
  x: player.x,
  y: player.y,
  z: player.z,
  isHome: false
 };
}

// ====================================
// TO'LIQ O'YIN HOLATINI YIG'ISH
// ====================================

function gatherGameState(){
 const spawnPos = getSafeSpawnPosition();

 return {
  version: SAVE_VERSION,
  timestamp: Date.now(),
  planetId: PlanetSystems.activeId,

  player: {
   x: spawnPos.x,
   y: spawnPos.y,
   z: spawnPos.z,
   yaw: player.yaw,
   pitch: player.pitch
  },

  playerHome: playerHome,

  edits: edits,
  editsByPlanet: Object.assign({}, editsByPlanet, {
   [PlanetSystems.activeId]: Object.assign({}, edits)
  }),

  selected: selected,
  inventory: inventory.slice(),

  worldTime: worldTime,
  weather: {
   type: weatherState.type,
   intensity: weatherState.intensity,
   cloudCover: weatherState.cloudCover,
   visibility: weatherState.visibility,
   weatherCode: weatherState.weatherCode,
   lat: weatherState.lat,
   lon: weatherState.lon,
   loaded: weatherState.loaded,
   locationSource: weatherState.locationSource
  }
 };
}

// ====================================
// HOLATNI QO'LLASH
// ====================================

function applyGameState(data){
 if(!data) return false;

 if(data.player){
  Object.assign(player, data.player);
 }

 playerHome = data.playerHome||null;

 for(const k in edits)delete edits[k];
 const targetPlanet=Object.prototype.hasOwnProperty.call(
  PlanetSystems.definitions,data.planetId
 )?data.planetId:PlanetSystems.activeId;
 if(targetPlanet!==PlanetSystems.activeId){
  PlanetSystems.setActive(targetPlanet);
 }
 if(data.editsByPlanet&&typeof data.editsByPlanet==="object"){
  for(const id in data.editsByPlanet){
   if(Object.prototype.hasOwnProperty.call(PlanetSystems.definitions,id)&&
      data.editsByPlanet[id]&&typeof data.editsByPlanet[id]==="object"){
    editsByPlanet[id]=Object.assign({},data.editsByPlanet[id]);
   }
  }
 }else if(data.edits&&typeof data.edits==="object"){
  editsByPlanet[targetPlanet]=Object.assign({},data.edits);
 }
 const activeEdits=editsByPlanet[targetPlanet]||{};
 for(const k in activeEdits){
  if(!Object.prototype.hasOwnProperty.call(activeEdits,k))continue;
  const p=k.split(",").map(Number);
  if(p.length===3&&p.every(Number.isFinite)&&
     Number.isInteger(Number(activeEdits[k]))){
   edits[k]=Number(activeEdits[k]);
  }
 }

 if(typeof data.selected === "number"){
  selected = Math.max(0, Math.min(8, data.selected));
 }

 if(Array.isArray(data.inventory) && data.inventory.length === 9){
  for(let i=0; i<9; i++){
   if(typeof data.inventory[i] === "number"){
    inventory[i] = data.inventory[i];
   }
  }
 }

 if(typeof data.worldTime === "number"){
  worldTime = data.worldTime % TOTAL_CYCLE;
 }

 if(data.weather){
  weatherState.type = data.weather.type || "clear";
  weatherState.intensity = data.weather.intensity || 0;
  weatherState.cloudCover = data.weather.cloudCover || 0;
  weatherState.visibility = data.weather.visibility || 20000;
  weatherState.weatherCode = data.weather.weatherCode || 0;
  weatherState.lat = data.weather.lat || weatherState.lat;
  weatherState.lon = data.weather.lon || weatherState.lon;
  weatherState.loaded = !!data.weather.loaded;
  weatherState.locationSource = data.weather.locationSource||"fallback";
  if(typeof applyPlanetWeather==="function"){
   applyPlanetWeather(PlanetSystems.getActive());
  }
 }

 return true;
}

// ====================================
// IndexedDB saqlash/yuklash
// ====================================

async function saveToIndexedDB(){
 try{
  const db = await openSaveDB();
  const state = gatherGameState();
  return new Promise((resolve, reject) => {
   const tx = db.transaction(SAVE_STORE, "readwrite");
   const store = tx.objectStore(SAVE_STORE);
   const req = store.put(state, SAVE_KEY);
   req.onsuccess = () => resolve(true);
   req.onerror = () => reject(req.error);
  });
 }catch(e){
  console.warn("IndexedDB saqlash xatosi:", e);
  return false;
 }
}

async function loadFromIndexedDB(){
 try{
  const db = await openSaveDB();
  return new Promise((resolve, reject) => {
   const tx = db.transaction(SAVE_STORE, "readonly");
   const store = tx.objectStore(SAVE_STORE);
   const req = store.get(SAVE_KEY);
   req.onsuccess = () => resolve(req.result || null);
   req.onerror = () => reject(req.error);
  });
 }catch(e){
  console.warn("IndexedDB yuklash xatosi:", e);
  return null;
 }
}

// ====================================
// localStorage
// ====================================

function saveToLocalStorage(){
 try{
  localStorage.setItem("minecraft3D", JSON.stringify(gatherGameState()));
  return true;
 }catch(e){
  return false;
 }
}

function loadFromLocalStorage(){
 try{
  const raw = localStorage.getItem("minecraft3D");
  return raw ? JSON.parse(raw) : null;
 }catch(e){
  return null;
 }
}

// ====================================
// Faylga saqlash/yuklash
// ====================================

async function writeToSaveFile(){
 if(!saveFileHandle) return false;
 try{
  const state = gatherGameState();
  const writable = await saveFileHandle.createWritable();
  await writable.write(JSON.stringify(state, null, 2));
  await writable.close();
  return true;
 }catch(e){
  console.warn("Faylga yozish xatosi:", e);
  saveFileHandle = null;
  return false;
 }
}

async function chooseSaveFile(){
 if(!window.showSaveFilePicker){
  downloadSaveFile();
  return;
 }

 try{
  saveFileHandle = await window.showSaveFilePicker({
   suggestedName: SAVE_FILE_NAME,
   types: [{
    description: "Minecraft 3D Save",
    accept: {"application/json": [".json"]}
   }]
  });
  await writeToSaveFile();
  showMessage("✅ Fayl tanlandi — avtomatik saqlanadi!");
 }catch(e){
  if(e.name !== "AbortError"){
   console.warn("Fayl tanlash xatosi:", e);
  }
 }
}

function downloadSaveFile(){
 const state = gatherGameState();
 const blob = new Blob(
  [JSON.stringify(state, null, 2)],
  {type: "application/json"}
 );
 const url = URL.createObjectURL(blob);

 const a = document.createElement("a");
 a.href = url;
 a.download = SAVE_FILE_NAME;
 document.body.appendChild(a);
 a.click();
 document.body.removeChild(a);

 setTimeout(() => URL.revokeObjectURL(url), 1000);
 showMessage("📁 Fayl yuklab olindi: Downloads");
}

function importSaveFile(){
 const input = document.createElement("input");
 input.type = "file";
 input.accept = ".json,application/json";

 input.onchange = async (e) => {
  const file = e.target.files[0];
  if(!file) return;

  try{
   const text = await file.text();
   const data = JSON.parse(text);

   if(applyGameState(data)){
    showMessage("✅ O‘yin fayldan yuklandi!");

    lastCX = NaN;
    lastCZ = NaN;
    for(const [k, c] of chunks){
     disposeMeshes(c);
     chunks.delete(k);
    }
    updateWorld();
    updateCamera();
   }else{
    showMessage("⚠️ Fayl noto‘g‘ri formatda");
   }
  }catch(err){
   console.warn("Fayl yuklash xatosi:", err);
   showMessage("⚠️ Faylni o‘qib bo‘lmadi");
  }
 };

 input.click();
}

// ====================================
// ASOSIY SAQLASH / YUKLASH
// ====================================

async function saveGame(){
 showMessage("💾 Saqlanmoqda...");

 const okIdb = await saveToIndexedDB();
 const okLs = saveToLocalStorage();

 if(saveFileHandle){
  await writeToSaveFile();
 }

 if(okIdb || okLs){
  showMessage("💾 O‘yin qurilma xotirasiga saqlandi!");
 }else{
  showMessage("⚠️ Saqlash xatosi!");
 }
}

async function loadGame(){
 let data = await loadFromIndexedDB();

 if(!data){
  data = loadFromLocalStorage();
 }

 if(data){
  applyGameState(data);
  console.log(
   "O'yin yuklandi:",
   new Date(data.timestamp).toLocaleString(),
   "| Uy:", data.playerHome ? "bor" : "yo'q"
  );
 }

 return data;
}

// ====================================
// AVTOMATIK SAQLASH
// ====================================

function startAutoSave(){
 if(autoSaveTimer) clearInterval(autoSaveTimer);
 autoSaveTimer = setInterval(async () => {
  if(started && locked){
   await saveToIndexedDB();
   saveToLocalStorage();
   if(saveFileHandle) await writeToSaveFile();
  }
 }, AUTO_SAVE_INTERVAL);
}

// ====================================
// CHIQIB KETGANDA SAQLASH
// ====================================

document.addEventListener("visibilitychange", () => {
 if(document.hidden && started){
  saveToLocalStorage();
  saveToIndexedDB();
  if(saveFileHandle) writeToSaveFile();
 }
});

window.addEventListener("beforeunload", () => {
 if(started){
  saveToLocalStorage();
 }
});

window.addEventListener("pagehide", () => {
 if(started){
  saveToLocalStorage();
 }
});

// ====================================
// UYNI BELGILASH
// ====================================

function setPlayerHome(x, y, z){
 playerHome = { x, y, z };
 showMessage("🏠 Uy belgilandi! Endi shu yerda paydo bo'lasiz");
 saveToLocalStorage();
}

function clearPlayerHome(){
 playerHome = null;
 showMessage("🏠 Uy belgisi o'chirildi");
 saveToLocalStorage();
}

// ====================================
// TUGMALAR
// ====================================

function saveToFileButton(){
 if(window.showSaveFilePicker){
  chooseSaveFile();
 }else{
  downloadSaveFile();
 }
}

function loadFromFileButton(){
 importSaveFile();
}