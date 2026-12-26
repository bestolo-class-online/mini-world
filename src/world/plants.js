import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { contactShadow, hash2, lumpy, mat, rbox } from './kit.js';
import {
  BENCHES,
  FIELDS,
  LIGHTHOUSE,
  LOTS,
  PLAZA,
  POND,
  SITES,
  STAIRS,
  addObstacle,
  coastR,
  groundAt,
  heightAt,
  pathDistance,
} from './layout.js';

function isSlopeOrEdge(x, z) {
  const r = Math.hypot(x, z);
  const cr = coastR(Math.atan2(z, x));
  if (r > cr - 4.3) return true;

  const y = groundAt(x, z);
  if (y < 1.25) return true;

  // Check slope around (x, z) so nothing spawns on brown earth slopes
  const dx = Math.abs(groundAt(x + 0.6, z) - groundAt(x - 0.6, z));
  const dz = Math.abs(groundAt(x, z + 0.6) - groundAt(x, z - 0.6));
  if (dx + dz > 0.24) return true;

  return false;
}

function isBlockedForTree(x, z) {
  if (isSlopeOrEdge(x, z)) return true;

  // Avoid paths and plaza
  if (pathDistance(x, z) < 2.0) return true;
  if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 1.4) return true;

  // Avoid pond
  if (Math.hypot((x - POND.x) / (POND.rx + 1.4), (z - POND.z) / (POND.rz + 1.4)) < 1) {
    return true;
  }

  // Avoid sites (lots + hollow) and their front (+z) view corridor
  for (const s of SITES) {
    if (Math.hypot(x - s.x, z - s.z) < s.r + 1.5) return true;
    if (Math.abs(x - s.x) < 3.4 && z > s.z && z < s.z + 7.2) return true;
  }

  // Avoid front (+z) view corridor of pond, fields, benches, lighthouse
  if (Math.abs(x - POND.x) < 2.8 && z > POND.z && z < POND.z + 5.5) return true;
  if (Math.abs(x - LIGHTHOUSE.x) < 2.4 && z > LIGHTHOUSE.z && z < LIGHTHOUSE.z + 6.0) return true;
  if (Math.hypot(x - LIGHTHOUSE.x, z - LIGHTHOUSE.z) < LIGHTHOUSE.r + 2.0) return true;

  for (const f of FIELDS) {
    if (Math.abs(x - f.x) < f.w * 0.5 + 1.5 && Math.abs(z - f.z) < f.d * 0.5 + 1.5) return true;
    if (Math.abs(x - f.x) < f.w * 0.5 + 0.8 && z > f.z && z < f.z + 4.5) return true;
  }

  for (const b of BENCHES) {
    if (Math.hypot(x - b.x, z - b.z) < 2.2) return true;
    if (Math.abs(x - b.x) < 1.8 && z > b.z && z < b.z + 4.2) return true;
  }

  for (const st of STAIRS) {
    const mx = (st.x0 + st.x1) * 0.5;
    const mz = (st.z0 + st.z1) * 0.5;
    if (Math.hypot(x - mx, z - mz) < 3.4) return true;
  }

  return false;
}

function makeRoundTree(scale, seed) {
  const g = new THREE.Group();
  const trunkH = 1.05 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14 * scale, 0.2 * scale, trunkH, 8),
    mat(seed % 2 === 0 ? PALETTE.trunk : PALETTE.trunkDark)
  );
  trunk.position.y = trunkH * 0.5 - 0.12;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const leafCol =
    seed % 3 === 0 ? PALETTE.leafLight : seed % 3 === 1 ? PALETTE.leaf : PALETTE.leafDeep;
  const crown = new THREE.Mesh(lumpy(0.92 * scale, 2, 0.12, seed), mat(leafCol));
  crown.position.y = trunkH + 0.48 * scale;
  crown.castShadow = true;
  crown.receiveShadow = true;
  g.add(crown);

  const sh = contactShadow(0.95 * scale, 0.22);
  sh.userData.noBake = true;
  g.add(sh);
  return g;
}

function makePineTree(scale, seed) {
  const g = new THREE.Group();
  const trunkH = 0.8 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13 * scale, 0.18 * scale, trunkH, 7),
    mat(PALETTE.trunkDark)
  );
  trunk.position.y = trunkH * 0.5 - 0.12;
  trunk.castShadow = true;
  g.add(trunk);

  const col1 = seed % 2 === 0 ? PALETTE.pine : PALETTE.pineLight;
  const col2 = seed % 2 === 0 ? PALETTE.pineLight : PALETTE.pine;

  const tiers = [
    { r: 0.82 * scale, h: 0.95 * scale, y: trunkH + 0.28 * scale, c: col1 },
    { r: 0.64 * scale, h: 0.85 * scale, y: trunkH + 0.82 * scale, c: col2 },
    { r: 0.42 * scale, h: 0.7 * scale, y: trunkH + 1.32 * scale, c: col1 },
  ];
  for (const t of tiers) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 9), mat(t.c));
    cone.position.y = t.y;
    cone.castShadow = true;
    cone.receiveShadow = true;
    g.add(cone);
  }

  const sh = contactShadow(0.85 * scale, 0.22);
  sh.userData.noBake = true;
  g.add(sh);
  return g;
}

export function createPlants() {
  const root = new THREE.Group();
  const shadows = new THREE.Group();
  const placedTrees = [];

  // 1. Place ~50 trees
  let seed = 1;
  for (let attempt = 0; attempt < 900 && placedTrees.length < 50; attempt++) {
    const ang = hash2(attempt * 1.3, 7.1) * Math.PI * 2;
    const rad = 4.2 + Math.sqrt(hash2(attempt * 2.7, 3.3)) * 18.5;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;

    if (isBlockedForTree(x, z)) continue;
    let tooClose = false;
    for (const pt of placedTrees) {
      if (Math.hypot(x - pt.x, z - pt.z) < 2.25) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    const scale = 0.88 + hash2(x, z) * 0.28;
    const isPine = z < -2.0 ? hash2(z, x) > 0.42 : hash2(z, x) > 0.7;
    const tree = isPine ? makePineTree(scale, seed) : makeRoundTree(scale, seed);
    const y = heightAt(x, z);
    tree.position.set(x, y, z);
    tree.rotation.y = hash2(x * 2, z * 2) * Math.PI * 2;

    // Extract contact shadow into unbaked group
    tree.traverse((c) => {
      if (c.userData.noBake) {
        shadows.add(c);
        c.position.set(x, y + 0.02, z);
      }
    });

    root.add(tree);
    placedTrees.push({ x, z });
    addObstacle(x, z, 0.52);
    seed++;
  }

  // 2. Place ~32 bushes + small flowers
  let bushCount = 0;
  const placedBushes = [];
  for (let attempt = 0; attempt < 900 && bushCount < 32; attempt++) {
    const ang = hash2(attempt * 3.1, 19.7) * Math.PI * 2;
    const rad = 3.5 + hash2(attempt * 1.9, 11.3) * 18.5;
    const x = Math.cos(ang) * rad;
    const z = Math.sin(ang) * rad;

    if (isSlopeOrEdge(x, z)) continue;
    if (pathDistance(x, z) < 1.45) continue;
    if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.7) continue;
    if (Math.hypot((x - POND.x) / (POND.rx + 0.9), (z - POND.z) / (POND.rz + 0.9)) < 1) continue;

    let nearOther = false;
    for (const pt of placedTrees) {
      if (Math.hypot(x - pt.x, z - pt.z) < 1.65) {
        nearOther = true;
        break;
      }
    }
    if (!nearOther) {
      for (const pb of placedBushes) {
        if (Math.hypot(x - pb.x, z - pb.z) < 1.15) {
          nearOther = true;
          break;
        }
      }
    }
    if (nearOther) continue;

    let nearLot = false;
    for (const s of SITES) {
      if (Math.hypot(x - s.x, z - s.z) < s.r + 0.4) nearLot = true;
    }
    for (const f of FIELDS) {
      if (Math.abs(x - f.x) < f.w * 0.5 + 0.8 && Math.abs(z - f.z) < f.d * 0.5 + 0.8) nearLot = true;
    }
    if (nearLot) continue;

    const s = 0.42 + hash2(x * 3, z) * 0.25;
    const bushCol = bushCount % 2 === 0 ? PALETTE.leaf : PALETTE.leafLight;
    const bush = new THREE.Mesh(lumpy(s, 1, 0.16, attempt), mat(bushCol));
    const y = heightAt(x, z);
    bush.position.set(x, y + s * 0.52 - 0.08, z);
    bush.scale.y = 0.78;
    bush.castShadow = true;
    bush.receiveShadow = true;
    root.add(bush);

    // Occasional little flower on bush
    if (bushCount % 3 === 0) {
      const fl = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 6, 6),
        mat(bushCount % 6 === 0 ? PALETTE.accent : PALETTE.cream)
      );
      fl.position.set(x + 0.12, y + s * 0.82, z + 0.1);
      root.add(fl);
    }

    addObstacle(x, z, s * 0.95);
    placedBushes.push({ x, z });
    bushCount++;
  }

  // 3. Coastal & pond stones
  for (let i = 0; i < 18; i++) {
    const isPondRock = i < 7;
    let x, z;
    if (isPondRock) {
      const a = (i / 7) * Math.PI * 2 + 0.3;
      x = POND.x + Math.cos(a) * (POND.rx + 0.25);
      z = POND.z + Math.sin(a) * (POND.rz + 0.2);
    } else {
      const a = hash2(i * 4.3, 2.9) * Math.PI * 2;
      const cr = coastR(a) - 2.3;
      x = Math.cos(a) * cr;
      z = Math.sin(a) * cr;
    }
    const r = 0.24 + hash2(i, 9.1) * 0.22;
    const rock = new THREE.Mesh(
      lumpy(r, 1, 0.18, i + 40),
      mat(i % 2 === 0 ? PALETTE.stone : PALETTE.stoneDeep)
    );
    rock.position.set(x, heightAt(x, z) + r * 0.35 - 0.1, z);
    rock.scale.y = 0.65;
    rock.castShadow = true;
    rock.receiveShadow = true;
    root.add(rock);
  }

  return { staticGroup: root, shadowsGroup: shadows };
}
