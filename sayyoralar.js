// Sayyoralar ro'yxati va dunyo generatorlarini boshqarish.
window.PlanetSystems = (() => {
 "use strict";

 const definitions = {
  earth: {
   name: "Yer", emoji: "🌍", palette: "earth",
   sky: 0x87ceeb, fog: 0x87ceeb, fogNear: 42, fogFar: 78,
   weather: "earth", gravity: 1
  },
  moon: {
   name: "Oy", emoji: "🌕", palette: "moon",
   sky: 0x10131a, fog: 0x10131a, fogNear: 80, fogFar: 180,
   weather: "none", gravity: 0.17
  },
  mars: {
   name: "Mars", emoji: "🔴", palette: "mars",
   sky: 0xb66e50, fog: 0xb66e50, fogNear: 32, fogFar: 92,
   weather: "dust", gravity: 0.38
  },
  mercury: {
   name: "Merkuriy", emoji: "☿️", palette: "mercury",
   sky: 0x050608, fog: 0x050608, fogNear: 70, fogFar: 160,
   weather: "none", gravity: 0.38
  },
  venus: {
   name: "Venera", emoji: "♀️", palette: "venus",
   sky: 0xd59a50, fog: 0xd59a50, fogNear: 18, fogFar: 58,
   weather: "clouds", gravity: 0.9
  },
  europa: {
   name: "Yevropa", emoji: "🧊", palette: "europa",
   sky: 0x8497a7, fog: 0x8497a7, fogNear: 48, fogFar: 110,
   weather: "ice", gravity: 0.13
  },
  titan: {
   name: "Titan", emoji: "🪐", palette: "titan",
   sky: 0xb87832, fog: 0xb87832, fogNear: 20, fogFar: 66,
   weather: "methane", gravity: 0.14
  },
  pluto: {
   name: "Pluton", emoji: "❄️", palette: "pluto",
   sky: 0x66717f, fog: 0x66717f, fogNear: 60, fogFar: 145,
   weather: "ice", gravity: 0.06
  }
 };
 const worlds = Object.create(null);
 let activeId = "earth";

 function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
 }

 function makeWorld(config) {
  const cache = new Map();
  const treeCache = new Map();
  const seed = config.seed || 1;
  const top = config.top || 26;
  const waterLine = config.water ? (config.waterLine || SEA_LEVEL) : -1;

  function craterDelta(x, z) {
   if (!config.craterSize) return 0;
   const spacing = config.craterSize;
   const gridX = Math.floor(x / spacing);
   const gridZ = Math.floor(z / spacing);
   let delta = 0;
   for (let dx = -1; dx <= 1; dx++) {
    for (let dz = -1; dz <= 1; dz++) {
     const gx = gridX + dx;
     const gz = gridZ + dz;
     const cx = (gx + hash2(gx, gz, seed + 103)) * spacing;
     const cz = (gz + hash2(gz, gx, seed + 107)) * spacing;
     const radius = spacing * (0.13 + hash2(gx, gz, seed + 109) * 0.09);
     const distance = Math.hypot(x - cx, z - cz) / radius;
     if (distance < 1) {
      delta -= config.craterDepth * (1 - distance * distance);
     } else if (distance < 1.16) {
      delta += config.craterDepth * 0.16 * (1 - (distance - 1) / 0.16);
     }
    }
   }
   return delta;
  }

  function heightAt(x, z) {
   const key = x + "," + z;
   if (cache.has(key)) return cache.get(key);

   const broad = fbm(x, z, config.scale || 125, seed, 4);
   const detail = fbm(x, z, config.detailScale || 22, seed + 31, 3);
   const ridge = ridged(x, z, config.ridgeScale || 62, seed + 67, 3);
   let h;

   if (config.earth) {
    const continent = smoothstep(0.39, 0.61, fbm(x, z, 250, seed + 3, 3));
    h = SEA_LEVEL - 6 + broad * 4 +
     (SEA_LEVEL + 2 + broad * 8 - (SEA_LEVEL - 6 + broad * 4)) * continent;
    h += (detail - 0.5) * 3;
    h += Math.max(0, ridge - 0.52) * 34 * continent;
   } else {
    h = (config.base || 9) + broad * (config.relief || 14) +
     Math.max(0, ridge - 0.43) * (config.ridgeHeight || 19) +
     (detail - 0.5) * (config.detailHeight || 3);
    h += craterDelta(x, z);
    if (config.cracks) {
     const fissure = Math.abs(Math.sin((x + z * 0.37) * 0.13 + broad * 8));
     h -= Math.max(0, 1 - smoothstep(0, 0.09, fissure)) * 2;
    }
   }

   h = clamp(Math.floor(h), 2, Math.min(H - 8, top));
   if (cache.size > 50000) cache.clear();
   cache.set(key, h);
   return h;
  }

  function hasTree(x, z) {
   if (!config.trees) return false;
   const key = x + "," + z;
   if (treeCache.has(key)) return treeCache.get(key);
   const h = heightAt(x, z);
   const tree = h > SEA_LEVEL + 1 &&
    hash2(x, z, seed + 7919) < 0.018;
   treeCache.set(key, tree);
   if (treeCache.size > 50000) treeCache.clear();
   return tree;
  }

  function treeBlock(x, y, z) {
   for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
     const tx = x - dx;
     const tz = z - dz;
     if (!hasTree(tx, tz)) continue;
     const trunkBase = heightAt(tx, tz);
     const crown = trunkBase + 4;
     if (dx === 0 && dz === 0 && y > trunkBase && y <= crown) return 5;
     const distance = Math.abs(dx) + Math.abs(dz);
     if (y >= crown - 1 && y <= crown + 1 && distance <= 2) return 6;
     if (y === crown + 2 && distance <= 1) return 6;
    }
   }
   return 0;
  }

  function treeCandidates(x, z) {
   const candidates = [];
   for (let dx = -2; dx <= 2; dx++) {
    for (let dz = -2; dz <= 2; dz++) {
     const tx = x - dx;
     const tz = z - dz;
     if (hasTree(tx, tz)) {
      candidates.push({ dx, dz, base: heightAt(tx, tz) });
     }
    }
   }
   return candidates;
  }

  function treeFromCandidates(candidates, y) {
   for (const tree of candidates) {
    const crown = tree.base + 4;
    if (tree.dx === 0 && tree.dz === 0 && y > tree.base && y <= crown) return 5;
    const distance = Math.abs(tree.dx) + Math.abs(tree.dz);
    if (y >= crown - 1 && y <= crown + 1 && distance <= 2) return 6;
    if (y === crown + 2 && distance <= 1) return 6;
   }
   return 0;
  }

  function columnBlock(y, h) {
   if (y > h) return config.water && y <= waterLine ? WATER : 0;
   if (y === h) {
    if (config.snowHeight && h >= config.snowHeight) return 8;
    if (config.earth && h <= SEA_LEVEL + 1) return 4;
    return config.surface || 3;
   }
   if (y > h - 4) return config.subsurface || (config.earth ? 2 : 3);
   return 3;
  }

  function block(x, y, z) {
   if (y < 0 || y >= H) return 0;
   const h = heightAt(x, z);
   if (y <= h) return columnBlock(y, h);
   if (config.water && y <= waterLine) return WATER;
   return treeBlock(x, y, z);
  }

  function fill(cx, cz) {
   const data = new Uint16Array(W * H * D);
   for (let x = 0; x < W; x++) {
    for (let z = 0; z < D; z++) {
     const wx = cx * W + x;
     const wz = cz * D + z;
     const h = heightAt(wx, wz);
     const trees = config.trees ? treeCandidates(wx, wz) : [];
     for (let y = 0; y < H; y++) {
      let id = columnBlock(y, h);
      if (!id && y > h) id = treeFromCandidates(trees, y);
      data[(y * D + z) * W + x] = id;
     }
    }
   }
   return data;
  }

  function findSpawn() {
   for (let radius = 0; radius < 80; radius++) {
    for (let angle = 0; angle < 12; angle++) {
     const theta = angle / 12 * Math.PI * 2 + radius * 0.61;
     const distance = radius * 4;
     const x = Math.round(Math.cos(theta) * distance);
     const z = Math.round(Math.sin(theta) * distance);
     const h = heightAt(x, z);
     if ((!config.water || h > SEA_LEVEL + 1) && !hasTree(x, z)) {
      return { x, z, h };
     }
    }
   }
   return { x: 0, z: 0, h: heightAt(0, 0) };
  }

  return { block, fill, findSpawn, heightAt };
 }

 function register(id, config) {
  if (!definitions[id]) throw new Error("Noma'lum sayyora: " + id);
  worlds[id] = makeWorld(config);
 }

 function setActive(id) {
  const definition = definitions[id];
  if (!definition || !worlds[id]) {
   throw new Error("Sayyora dunyosi yuklanmagan: " + id);
  }
  activeId = id;
  if (typeof setWorldGenerator === "function") setWorldGenerator(worlds[id]);
  if (typeof setAtlasPalette === "function") setAtlasPalette(definition.palette);
  if (typeof drawInventory === "function") drawInventory();
  if (typeof updatePlanetEnvironment === "function") updatePlanetEnvironment(definition);
  const name = document.getElementById("planet-name");
  if (name) name.textContent = definition.emoji + " " + definition.name;
  return definition;
 }

 function getActive() {
  return definitions[activeId];
 }

 function getWorld(id) {
  return worlds[id];
 }

 window.findSpawn = () => {
  const world = worlds[activeId];
  if (!world) throw new Error("Faol sayyora dunyosi topilmadi");
  return world.findSpawn();
 };

 window.dropFromSky = (x, z) => {
  const world = worlds[activeId];
  player.x = x;
  player.z = z;
  player.y = Math.min(H - 3, Math.max(world.heightAt(x, z), SEA_LEVEL) + 27);
  player.vy = 0;
  player.grounded = false;
  player.hvx = 0;
  player.hvz = 0;
  updateCamera();
 };

 return {
  definitions,
  register,
  setActive,
  getActive,
  getWorld,
  makeWorld,
  get activeId() { return activeId; }
 };
})();
