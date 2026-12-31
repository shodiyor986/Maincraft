// O'yin sahnasi, boshlash/pauza boshqaruvi va asosiy kadr sikli.
"use strict";

if (typeof THREE === "undefined") {
 document.getElementById("status").textContent =
  "Three.js yuklanmadi. Internet ulanishini tekshiring.";
 throw new Error("Three.js yuklanmadi");
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);
const camera = new THREE.PerspectiveCamera(
 72, window.innerWidth / window.innerHeight, 0.1, 1200
);
scene.add(camera);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);

const sun = new THREE.DirectionalLight(0xfff2d2, 1.2);
sun.position.set(-80, 120, 60);
scene.add(sun);
const skyHemisphereLight=new THREE.HemisphereLight(0xe4f2ff,0x1b1d28,1.1);
scene.add(skyHemisphereLight);

function updatePlanetEnvironment(profile) {
 const sky = new THREE.Color(profile.sky);
 scene.background.copy(sky);
 if (!scene.fog) scene.fog = new THREE.Fog(sky, profile.fogNear, profile.fogFar);
 scene.fog.color.set(profile.fog);
 scene.fog.near = profile.fogNear;
 scene.fog.far = profile.fogFar;
 if (typeof applyPlanetWeather === "function") applyPlanetWeather(profile);
}

function updateStatus() {
 const coords = document.getElementById("coords");
 if (coords) {
  coords.textContent = "X: " + Math.floor(player.x) +
   " | Y: " + Math.floor(player.y) +
   " | Z: " + Math.floor(player.z);
 }
 const status = document.getElementById("status");
 if (status) {
  status.textContent = shipRide.active
   ? "Raketa: " + shipRide.phase.toUpperCase()
   : (player.flying ? "Uchish rejimi" : "O‘yin davom etmoqda");
 }
}

function startNewGame() {
 const profile = PlanetSystems.setActive("earth");
 const spawn = PlanetSystems.getWorld("earth").findSpawn();
 player.x = spawn.x;
 player.z = spawn.z;
 player.y = spawn.h + 2;
 player.yaw = 0;
 player.pitch = 0;
 player.vy = 0;
 player.grounded = false;
 player.flying = false;
 updatePlanetEnvironment(profile);
 spawnRocket();
 updateWorld();
 updateCamera();
 if(typeof refreshHeldItems==="function")refreshHeldItems(true);
}

async function beginGame() {
 if (started) return;
 started = true;
 if(IS_TOUCH_DEVICE&&screen.orientation&&typeof screen.orientation.lock==="function"){
  screen.orientation.lock("landscape").catch(()=>{});
 }
 document.getElementById("start").style.display = "none";
 if(!IS_TOUCH_DEVICE)renderer.domElement.requestPointerLock();

 try {
  const saved = await loadGame();
  if (!saved) startNewGame();
  else {
   updatePlanetEnvironment(PlanetSystems.getActive());
   if (!shipRide.ref) spawnRocket();
   updateWorld();
   updateCamera();
  }
  startAutoSave();
 } catch (error) {
  console.error("Saqlangan o'yinni yuklashda xatolik:", error);
  showMessage("Saqlangan o‘yin yuklanmadi; yangi dunyo ochildi");
  startNewGame();
 }
 if(typeof refreshHeldItems==="function")refreshHeldItems(true);
}

document.getElementById("play").addEventListener("click", beginGame);
document.getElementById("resume").addEventListener("click", () => {
 if(!IS_TOUCH_DEVICE)renderer.domElement.requestPointerLock();
});
document.getElementById("save").addEventListener("click", saveGame);
document.getElementById("saveFile").addEventListener("click", saveToFileButton);
document.getElementById("loadFile").addEventListener("click", loadFromFileButton);

renderer.domElement.addEventListener("click", () => {
 if (!IS_TOUCH_DEVICE && started && !locked && !blockMenuOpen) renderer.domElement.requestPointerLock();
});
document.addEventListener("pointerlockchange", () => {
 if(!IS_TOUCH_DEVICE) locked = document.pointerLockElement === renderer.domElement;
 const pause = document.getElementById("pause");
 if (!IS_TOUCH_DEVICE && started && !locked && !blockMenuOpen && !window.__menuClosing) {
  pause.style.display = "flex";
 } else {
  pause.style.display = "none";
 }
});

window.addEventListener("resize", () => {
 camera.aspect = window.innerWidth / window.innerHeight;
 camera.updateProjectionMatrix();
 renderer.setSize(window.innerWidth, window.innerHeight);
});

let previousFrame = performance.now();
function animate(now) {
 requestAnimationFrame(animate);
 const dt = Math.min((now - previousFrame) / 1000, 0.05);
 previousFrame = now;

 if (started) {
  if (shipRide.active) {
   updateRocket(dt);
  } else {
   updatePlayer(dt);
   updateCamera();
   updateRocket(dt);
  }
  updateWorld();
  if(typeof updateFluids==="function")updateFluids(dt);
  updateSky(dt);
  if (typeof updateWeatherEffects === "function") updateWeatherEffects(dt);
  if (typeof updateMiniMap === "function") updateMiniMap(now);
  if (typeof updateShipHint === "function") updateShipHint();
  updateStatus();
  if(typeof updateGameParticles==="function")updateGameParticles(dt);
  if(typeof updateHeldItems==="function")updateHeldItems(dt);
 }

 if (typeof spaceScene !== "undefined") spaceScene.update(dt);
 renderer.render(scene, camera);
}

PlanetSystems.setActive("earth");
updatePlanetEnvironment(PlanetSystems.getActive());
requestAnimationFrame(animate);

fetchRealWeather();
