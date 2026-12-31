// Raketani yaratish, minish, uchirish va qo'ndirish.
const shipBlockMeshes = new Map();
let nearbyShip = null;
const shipRide = {
 active: false,
 phase: "ground",
 ref: null,
 position: new THREE.Vector3(),
 velocity: new THREE.Vector3(),
 pitch: 0,
 yaw: 0,
 altitude: 0,
 thrusting: false,
 landedPlanet: null,
 destinationId: null,
 travelTimer: 0,
 autoLanding: false
};

function createRocket() {
 const rocket = new THREE.Group();
 const bodyMaterial = new THREE.MeshLambertMaterial({ color: 0xe7e9ed });
 const darkMaterial = new THREE.MeshLambertMaterial({ color: 0x374858 });
 const accentMaterial = new THREE.MeshLambertMaterial({ color: 0xe75a38 });

 const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.78, 3.2, 10), bodyMaterial);
 body.position.y = 1.8;
 rocket.add(body);

 const nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.3, 10), accentMaterial);
 nose.position.y = 4.05;
 rocket.add(nose);

 const engine = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.58, 0.75, 10), darkMaterial);
 engine.position.y = 0.05;
 rocket.add(engine);

 for (let i = 0; i < 4; i++) {
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.9, 0.78), accentMaterial);
  const angle = i * Math.PI / 2;
  fin.position.set(Math.sin(angle) * 0.72, 0.75, Math.cos(angle) * 0.72);
  fin.rotation.y = -angle;
  rocket.add(fin);
 }

 const windowMesh = new THREE.Mesh(
  new THREE.SphereGeometry(0.24, 12, 10),
  new THREE.MeshBasicMaterial({ color: 0x69c8e8 })
 );
 windowMesh.position.set(0, 2.8, 0.58);
 rocket.add(windowMesh);

 const flameGroup = new THREE.Group();
 const flame = new THREE.Mesh(
  new THREE.ConeGeometry(0.38, 1.5, 10),
  new THREE.MeshBasicMaterial({ color: 0xff8a24, transparent: true, opacity: 0.85 })
 );
 flame.rotation.x = Math.PI;
 flame.position.y = -0.75;
 flameGroup.add(flame);
 flameGroup.position.y = -0.32;
 flameGroup.visible = false;
 rocket.add(flameGroup);
 rocket.userData.flameGroup = flameGroup;
 scene.add(rocket);
 return rocket;
}

function getSurfaceHeight(x, z) {
 const world = PlanetSystems.getWorld(PlanetSystems.activeId);
 return world ? world.heightAt(Math.floor(x), Math.floor(z)) : SEA_LEVEL;
}

function spawnRocket() {
 if (shipRide.ref) scene.remove(shipRide.ref);
 shipRide.ref = createRocket();
 const y = getSurfaceHeight(player.x, player.z) + 1;
 shipRide.ref.position.set(player.x + 3, y, player.z);
 shipRide.position.copy(shipRide.ref.position);
 shipRide.velocity.set(0, 0, 0);
 shipRide.active = false;
 shipRide.phase = "ground";
 shipRide.landedPlanet = null;
 shipRide.autoLanding = false;
 nearbyShip = null;
}

function boardRocket() {
 shipRide.active = true;
 shipRide.phase = "ground";
 shipRide.position.copy(shipRide.ref.position);
 shipRide.velocity.set(0, 0, 0);
 shipRide.pitch = 0;
 shipRide.yaw = player.yaw;
 shipRide.altitude = 0;
 shipRide.landedPlanet = null;
 shipRide.autoLanding = false;
 player.x = shipRide.position.x;
 player.y = shipRide.position.y;
 player.z = shipRide.position.z;
 showMessage("🚀 Raketa boshqaruvi: Q — dvigatel, E — tushish");
}

function leaveRocket() {
 if (shipRide.phase !== "ground") {
  showMessage("Avval raketani xavfsiz qo‘ndiring");
  return;
 }
 shipRide.active = false;
 shipRide.autoLanding = false;
 player.x = shipRide.position.x + 1.5;
 player.y = getSurfaceHeight(player.x, player.z) + 1;
 player.z = shipRide.position.z;
 player.vy = 0;
 updateCamera();
 showMessage("Raketadan tushdingiz");
}

function getRocketForward() {
 // pitch=0 — gorizontal uchish; yaw faqat chap/o'ng yo'nalishni o'zgartiradi.
 // Shu sabab raketa tik holatda o'z uzun o'qi atrofida aylanmaydi.
 const cp = Math.cos(shipRide.pitch);
 return new THREE.Vector3(
  Math.sin(shipRide.yaw) * cp,
  Math.sin(shipRide.pitch),
  -Math.cos(shipRide.yaw) * cp
 ).normalize();
}

function crashRocket() {
 const spawn = PlanetSystems.getWorld(PlanetSystems.activeId).findSpawn();
 shipRide.position.set(spawn.x, spawn.h + 1, spawn.z);
 shipRide.velocity.set(0, 0, 0);
 shipRide.altitude = 0;
 shipRide.phase = "ground";
 shipRide.landedPlanet = null;
 shipRide.autoLanding = false;
 showMessage("⚠️ Qattiq qo‘nish! Raketa qayta tiklandi");
}

function updateRocket(dt) {
 if (!shipRide.active) {
  if(typeof updateRocketAudio==="function")updateRocketAudio(false);
  if (!shipRide.ref) return;
  const distance = shipRide.ref.position.distanceTo(
   new THREE.Vector3(player.x, player.y, player.z)
  );
  nearbyShip = distance < 5 ? shipRide.ref : null;
  return;
 }
 if (dt <= 0) return;

 const step = Math.min(dt, 0.05);
 if (keys.KeyW) shipRide.pitch = Math.min(Math.PI / 2 - 0.04, shipRide.pitch + step * 0.8);
 if (keys.KeyS) shipRide.pitch = Math.max(-Math.PI / 2 + 0.04, shipRide.pitch - step * 0.8);
 if (keys.KeyA) shipRide.yaw += step * 0.8;
 if (keys.KeyD) shipRide.yaw -= step * 0.8;

 shipRide.thrusting = !!keys.KeyQ&&!shipRide.autoLanding;
 if(typeof updateRocketAudio==="function")updateRocketAudio(shipRide.thrusting);
 const profile = PlanetSystems.getActive();
 const gravity = GRAVITY * profile.gravity;
 const forward = getRocketForward();
 // Q faqat dvigatelni yoqadi; sayyorani avtomatik tanlash o'chirilgan.
if (shipRide.thrusting&&!shipRide.autoLanding) {
  shipRide.velocity.addScaledVector(forward, 18 * step);
 }
 const groundBefore=getSurfaceHeight(shipRide.position.x,shipRide.position.z)+1;
 const altitudeBefore=Math.max(0,shipRide.position.y-groundBefore);
 if(shipRide.phase!=="space"){
  if(shipRide.autoLanding){
   const targetDescent=altitudeBefore>10?-3.5:-1.2;
   shipRide.velocity.y+=(targetDescent-shipRide.velocity.y)*Math.min(1,step*3);
  }else{
   shipRide.velocity.y-=gravity*0.08*step;
  }
 }
 shipRide.velocity.multiplyScalar(Math.max(0, 1 - step * (shipRide.phase === "space" ? 0.01 : 0.025)));
 shipRide.position.addScaledVector(shipRide.velocity, step);

 const ground = getSurfaceHeight(shipRide.position.x, shipRide.position.z) + 1;
 shipRide.altitude = Math.max(0, shipRide.position.y - ground);
 if (shipRide.altitude > 18 && shipRide.phase === "ground") {
  shipRide.phase = "atmosphere";
 }
 if (shipRide.altitude > H + 12) {
  shipRide.phase = "space";
  spaceScene.setVisible(true);
 }

 if (shipRide.position.y <= ground && shipRide.phase !== "space") {
  const speed = shipRide.velocity.length();
  if (speed > 12) {
   crashRocket();
  } else {
   shipRide.position.y = ground;
   shipRide.velocity.set(0, 0, 0);
   shipRide.altitude = 0;
   shipRide.phase = "ground";
   shipRide.landedPlanet = profile;
   shipRide.autoLanding = false;
   spaceScene.setVisible(false);
  }
 }

 shipRide.ref.position.copy(shipRide.position);
 // Raketa burilganda vertikal yo'nalishlarda ham o'z o'qi atrofida aylanib ketmasin.
 // Raketaning burilishi faqat boshqaruv yo'nalishiga mos; roll/propeller aylanishi yo'q.
 // Barqaror koordinata bazisi: raketa oldinga qaraydi, lekin o'z o'qi
 // atrofida aylanmaydi. Tik uchishda ham yonlama yo'nalish yaw orqali saqlanadi.
 const worldUp = new THREE.Vector3(0, 1, 0);
 const right = new THREE.Vector3(
  Math.cos(shipRide.yaw), 0, Math.sin(shipRide.yaw)
 );
 right.addScaledVector(forward, -right.dot(forward));
 if (right.lengthSq() < 1e-8) {
  right.set(1, 0, 0);
  right.addScaledVector(forward, -right.dot(forward));
 }
 right.normalize();
 const back = new THREE.Vector3().crossVectors(right, forward).normalize();
 const rocketBasis = new THREE.Matrix4().makeBasis(right, forward, back);
 shipRide.ref.quaternion.setFromRotationMatrix(rocketBasis);
 player.x = shipRide.position.x;
 player.y = shipRide.position.y;
 player.z = shipRide.position.z;
 player.yaw = shipRide.yaw;
 const horizontalForward=new THREE.Vector3(forward.x,0,forward.z);
 if(horizontalForward.lengthSq()<0.01){
  horizontalForward.set(
   Math.sin(shipRide.yaw),0,-Math.cos(shipRide.yaw)
  );
 }else{
  horizontalForward.normalize();
 }
 const cameraTarget=shipRide.position.clone()
  .addScaledVector(horizontalForward,shipRide.phase==="space"?-14:-12)
  .add(new THREE.Vector3(0,shipRide.phase==="space"?12:9,0));
 camera.position.copy(cameraTarget);
 let lookTarget=shipRide.position.clone()
  .addScaledVector(forward,2.5)
  .add(new THREE.Vector3(0,1.5,0));
camera.lookAt(lookTarget);
 updateShipHint();
}

window.addEventListener("player:interact", () => {
 if (!shipRide.active) {
  if (nearbyShip) boardRocket();
  return;
 }
 if (shipRide.phase === "ground") leaveRocket();
});
