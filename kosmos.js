// Kosmosdagi yulduzlar va sayyoralararo parvoz.
const spaceScene = (() => {
 "use strict";
 let group = null;
 let stars = null;
 let visible = false;
 let transitTimer = 0;
 let destinationId = null;
 const baseTravelTime = 18;
 const baseTravelDistance = 90;
 let travelStartTime = baseTravelTime;
 let planetHomePositions = new Map();

 const planetColors = {
  earth: 0x318bd1, moon: 0xa9a9ad, mars: 0xc34c32,
  mercury: 0x8c8178, venus: 0xd49b42, europa: 0x92b7cc,
  titan: 0xc9873d, pluto: 0x99a9c1
 };

 function create() {
  if (group) return;
  group = new THREE.Group();
  const positions = new Float32Array(1800 * 3);
  for (let i = 0; i < 1800; i++) {
   const offset = i * 3;
   const u = Math.random() * 2 - 1;
   const angle = Math.random() * Math.PI * 2;
   const radius = 240 + Math.random() * 240;
   const ring = Math.sqrt(1 - u * u);
   positions[offset] = Math.cos(angle) * ring * radius;
   positions[offset + 1] = u * radius;
   positions[offset + 2] = Math.sin(angle) * ring * radius;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  stars = new THREE.Points(geometry, new THREE.PointsMaterial({
   color: 0xffffff, size: 1.4, sizeAttenuation: false, fog: false
  }));
  group.add(stars);

  const ids = Object.keys(PlanetSystems.definitions);
  ids.forEach((id, index) => {
   const material = new THREE.MeshBasicMaterial({
    color: planetColors[id] || 0xffffff
   });
   const mesh = new THREE.Mesh(new THREE.SphereGeometry(5 + (index % 3) * 1.5, 20, 14), material);
   const angle = index / ids.length * Math.PI * 2;
   mesh.position.set(Math.cos(angle) * 90, (index % 3 - 1) * 9, Math.sin(angle) * 90);
   planetHomePositions.set(id, mesh.position.clone());
   mesh.userData.planetId = id;
   group.add(mesh);
  });
  scene.add(group);
  group.visible = false;
 }

 function setVisible(on) {
  create();
  visible = !!on;
  group.visible = visible;
  if (visible) group.position.copy(camera.position);
 }

 function beginTravel(id) {
  if (!shipRide.active || shipRide.phase !== "space") {
   showMessage("Sayyoralar orasida uchish uchun avval kosmosga chiqing");
   return false;
  }
  if (!PlanetSystems.definitions[id] || id === PlanetSystems.activeId) {
   showMessage("Boshqa sayyorani tanlang");
   return false;
  }
  destinationId = id;
  transitTimer = baseTravelTime;
  travelStartTime = baseTravelTime;
  shipRide.destinationId = id;
  shipRide.travelTimer = transitTimer;
  orientRocketTowardPlanet(id);
  showMessage("🛰 " + PlanetSystems.definitions[id].name + " tomon yo‘l olindi");
  return true;
 }

 function orientRocketTowardPlanet(id) {
  create();
  const planet = group.children.find(child => child.userData.planetId === id);
  if (!planet) return;
  const direction = planet.position.clone().normalize();
  shipRide.yaw = Math.atan2(direction.x, -direction.z);
  shipRide.pitch = Math.acos(THREE.MathUtils.clamp(direction.y, -1, 1));
  shipRide.pitch = THREE.MathUtils.clamp(shipRide.pitch, 0.1, 1.35);
  shipRide.velocity.copy(direction).multiplyScalar(2);
 }

 function findPlanetAhead() {
  create();
  const forward = getRocketForward();
  let bestId = null;
  let bestDot = 0.45;
  Object.keys(PlanetSystems.definitions).forEach(id => {
   if (id === PlanetSystems.activeId) return;
   const direction = getPlanetDirection(id);
   const dot = direction.dot(forward);
   if (dot > bestDot) {
    bestDot = dot;
    bestId = id;
   }
  });
  return bestId;
 }

 function update(dt) {
  if (visible && group) {
   group.position.copy(camera.position);
   if (stars) stars.rotation.y += dt * 0.002;
  }

  if (transitTimer > 0) {
   transitTimer -= dt;
   shipRide.travelTimer = transitTimer;
   const progress = THREE.MathUtils.clamp(
    (travelStartTime - transitTimer) / travelStartTime,
    0,
    1
   );
   if (destinationId) {
    orientRocketTowardPlanet(destinationId);
    shipRide.velocity.addScaledVector(getRocketForward(), 12 * dt);
   }
   if (group) {
    group.children.forEach(child => {
     if (!child.userData || !child.userData.planetId) return;
     const id = child.userData.planetId;
     const home = planetHomePositions.get(id);
     if (!home) return;
     if (id === destinationId) {
      const closePosition = home.clone().normalize().multiplyScalar(
       THREE.MathUtils.lerp(90, 12, progress)
      );
      child.position.copy(closePosition);
      child.scale.setScalar(THREE.MathUtils.lerp(1, 5.5, progress));
     } else {
      child.position.copy(home);
      child.scale.setScalar(1);
     }
    });
   }
   if (transitTimer <= 0 && destinationId) {
    const arriving = destinationId;
    destinationId = null;
    arriveAtPlanet(arriving);
   }
  }
 }

 function cancelTravel() {
  destinationId = null;
  transitTimer = 0;
  if (group) {
   group.children.forEach(child => {
    if (!child.userData || !child.userData.planetId) return;
    const home = planetHomePositions.get(child.userData.planetId);
    if (home) child.position.copy(home);
    child.scale.setScalar(1);
   });
  }
 }

  function getRemainingDistance(id) {
   if (id && destinationId === id && transitTimer > 0) {
    const remainingRatio = transitTimer / baseTravelTime;
    const remainingDistance = Math.ceil(baseTravelDistance * remainingRatio);
    return Math.max(0, remainingDistance);
   }
   if (id) {
    const planet = group && group.children.find(child => child.userData.planetId === id);
    if (planet) return Math.max(0, Math.round(planet.position.length()));
   }
   if (transitTimer <= 0) return 0;
   return Math.max(0, Math.round(baseTravelDistance *
    (transitTimer / baseTravelTime)));
 }

 function getPlanetDirection(id) {
  create();
  const planet = group.children.find(child => child.userData.planetId === id);
  return planet ? planet.position.clone().normalize() : new THREE.Vector3(0, 0, -1);
 }

 return { create, setVisible, beginTravel, update, cancelTravel, getPlanetDirection, getRemainingDistance, findPlanetAhead };
})();

function arriveAtPlanet(id) {
 const profile = PlanetSystems.setActive(id);
 const world = PlanetSystems.getWorld(id);
 const spawn = world.findSpawn();
 const surfaceY = spawn.h + 1;

 player.x = spawn.x;
 player.z = spawn.z;
 player.y = surfaceY + 28;
 player.vy = -5;
 player.hvx = 0;
 player.hvz = 0;
 player.grounded = false;

 shipRide.position.set(player.x, player.y, player.z);
 shipRide.velocity.set(0, -5, 0);
 shipRide.altitude = 28;
 shipRide.phase = "atmosphere";
 shipRide.landedPlanet = null;
 shipRide.autoLanding = true;
 shipRide.thrusting = false;
 shipRide.destinationId = null;
 shipRide.travelTimer = 0;
 spaceScene.cancelTravel();
 spaceScene.setVisible(false);
 updateCamera();
 showMessage(profile.emoji + " " + profile.name + " atmosferasiga kirdingiz");
}

function selectSpaceDestination(index) {
 const ids = Object.keys(PlanetSystems.definitions);
 if (index < 0 || index >= ids.length) return;
 spaceScene.beginTravel(ids[index]);
}

document.addEventListener("keydown", event => {
 if (!event.repeat && shipRide.active && shipRide.phase === "space" &&
     /^Digit[1-8]$/.test(event.code)) {
  event.preventDefault();
  selectSpaceDestination(Number(event.code.slice(5)) - 1);
 }
});
