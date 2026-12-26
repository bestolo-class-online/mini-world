import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { clamp, lerp, mat, rbox } from '../world/kit.js';
import { PALETTE } from '../world/palette.js';

export const SPECIES = {
  bear: {
    fur: '#9c6e4d',
    innerEar: '#d8ab88',
    muzzleColor: '#ebd4be',
    noseColor: '#3a271d',
    muzzleSize: [0.165, 0.125, 0.155],
    muzzlePos: [0, -0.06, 0.31],
    earType: 'round',
    tailType: 'round',
  },
  cat: {
    fur: '#f5efe4',
    innerEar: '#f4b5bd',
    muzzleColor: '#ffffff',
    noseColor: '#f28b9c',
    muzzleSize: [0.135, 0.1, 0.12],
    muzzlePos: [0, -0.065, 0.32],
    earType: 'cat',
    tailType: 'cat',
  },
  rabbit: {
    fur: '#f4b9c2',
    innerEar: '#fce0e5',
    muzzleColor: '#fff5f7',
    noseColor: '#e05a6b',
    muzzleSize: [0.13, 0.098, 0.115],
    muzzlePos: [0, -0.065, 0.32],
    earType: 'rabbit',
    tailType: 'pom',
    bubbleOffset: 0.32,
  },
  fox: {
    fur: '#de7c42',
    innerEar: '#4a3224',
    muzzleColor: '#fdf2e4',
    noseColor: '#362318',
    muzzleSize: [0.135, 0.1, 0.145],
    muzzlePos: [0, -0.065, 0.33],
    earType: 'cat',
    tailType: 'fox',
  },
  owl: {
    fur: '#8c7866',
    innerEar: '#5c4b3d',
    muzzleColor: '#f6ead8',
    noseColor: '#e59a45',
    muzzleSize: [0.14, 0.11, 0.1],
    muzzlePos: [0, -0.04, 0.33],
    earType: 'owl',
    tailType: 'owl',
  },
  penguin: {
    fur: '#4f6f8f',
    innerEar: '#4f6f8f',
    muzzleColor: '#fdf4e6',
    noseColor: '#f09a43',
    muzzleSize: [0.15, 0.115, 0.1],
    muzzlePos: [0, -0.05, 0.33],
    earType: 'none',
    tailType: 'round',
  },
};

function sdCapsule(px, py, pz, ax, ay, az, bx, by, bz, r) {
  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const baLenSq = bax * bax + bay * bay + baz * baz;
  const h = clamp((pax * bax + pay * bay + paz * baz) / baLenSq, 0, 1);
  return Math.hypot(pax - bax * h, pay - bay * h, paz - baz * h) - r;
}

function sdEllipsoid(px, py, pz, cx, cy, cz, rx, ry, rz) {
  const x = px - cx;
  const y = py - cy;
  const z = pz - cz;
  const k0 = Math.hypot(x / rx, y / ry, z / rz);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const k1 = Math.hypot(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return (k0 * (k0 - 1.0)) / k1;
}

function smin(a, b, k) {
  const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1);
  return lerp(b, a, h) - k * h * (1 - h);
}

function armSDF(x, y, z) {
  const upper = sdCapsule(x, y, z, 0, 0, 0, 0, -0.1, 0.008, 0.045);
  const fore = sdCapsule(x, y, z, 0, -0.1, 0.008, 0.004, -0.17, 0.022, 0.056);
  const hand = sdEllipsoid(x, y, z, 0.004, -0.19, 0.026, 0.066, 0.062, 0.06);
  return smin(smin(upper, fore, 0.05), hand, 0.04);
}

function legSDF(x, y, z) {
  const leg = sdCapsule(x, y, z, 0, 0, 0, 0, -0.201, 0, 0.074);
  const foot = sdEllipsoid(x, y, z, 0, -0.231, 0.03, 0.08, 0.055, 0.105);
  return smin(leg, foot, 0.04);
}

function buildLimbGeometry(sdfFn, bounds) {
  const res = 36;
  const mc = new MarchingCubes(res, mat('#ffffff'), false, false, 30000);
  mc.isolation = 0.5;
  mc.reset();

  const [minX, maxX, minY, maxY, minZ, maxZ] = bounds;
  const size = mc.size;
  const size2 = mc.size2;

  for (let iz = 0; iz < size; iz++) {
    const z = lerp(minZ, maxZ, iz / (size - 1));
    for (let iy = 0; iy < size; iy++) {
      const y = lerp(minY, maxY, iy / (size - 1));
      for (let ix = 0; ix < size; ix++) {
        const x = lerp(minX, maxX, ix / (size - 1));
        // Inside SDF (< 0) -> field > 0.5
        mc.field[ix + iy * size + iz * size2] = 0.5 - sdfFn(x, y, z);
      }
    }
  }

  mc.update();

  const src = mc.geometry;
  const srcPos = src.attributes.position;
  const hasIndex = Boolean(src.index);
  const triVertCount = hasIndex ? src.drawRange.count : src.drawRange.count || srcPos.count;

  if (!triVertCount || triVertCount <= 0) {
    throw new Error('MarchingCubes produced 0 vertices for limb geometry');
  }

  const positions = new Float32Array(triVertCount * 3);
  const normals = new Float32Array(triVertCount * 3);
  const idxArr = hasIndex ? src.index.array : null;

  const eps = 0.0025;
  const scale = 1.42;

  for (let i = 0; i < triVertCount; i++) {
    const vi = hasIndex ? idxArr[i] : i;
    // MarchingCubes outputs coordinates in [-1, 1] (or [0, 2] shifted; map via (v * 0.5 + 0.5))
    // Actually Three.js MarchingCubes outputs in [-1, 1] corresponding to ix in [0, size-1]
    const mx = srcPos.getX(vi);
    const my = srcPos.getY(vi);
    const mz = srcPos.getZ(vi);

    const tx = clamp((mx + 1) * 0.5, 0, 1);
    const ty = clamp((my + 1) * 0.5, 0, 1);
    const tz = clamp((mz + 1) * 0.5, 0, 1);

    const x = lerp(minX, maxX, tx);
    const y = lerp(minY, maxY, ty);
    const z = lerp(minZ, maxZ, tz);

    positions[i * 3] = x * scale;
    positions[i * 3 + 1] = y * scale;
    positions[i * 3 + 2] = z * scale;

    // Smooth normal from SDF gradient
    const nx = sdfFn(x + eps, y, z) - sdfFn(x - eps, y, z);
    const ny = sdfFn(x, y + eps, z) - sdfFn(x, y - eps, z);
    const nz = sdfFn(x, y, z + eps) - sdfFn(x, y, z - eps);
    const len = Math.hypot(nx, ny, nz) || 1;
    normals[i * 3] = nx / len;
    normals[i * 3 + 1] = ny / len;
    normals[i * 3 + 2] = nz / len;
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  return out;
}

let sharedArmGeom = null;
let sharedLegGeom = null;

function getLimbGeometries() {
  if (!sharedArmGeom) {
    sharedArmGeom = buildLimbGeometry(armSDF, [-0.14, 0.14, -0.31, 0.08, -0.1, 0.14]);
  }
  if (!sharedLegGeom) {
    sharedLegGeom = buildLimbGeometry(legSDF, [-0.14, 0.14, -0.34, 0.08, -0.12, 0.18]);
  }
  return { armGeom: sharedArmGeom, legGeom: sharedLegGeom };
}

export function createCritter(def) {
  const sp = SPECIES[def.species] || SPECIES.bear;
  const { armGeom, legGeom } = getLimbGeometries();

  const root = new THREE.Group();
  const bodyRig = new THREE.Group();
  root.add(bodyRig);

  const furMat = mat(sp.fur);
  const shirtMat = mat(def.shirtColor || PALETTE.cream);
  const overallsMat = mat(def.overallsColor || PALETTE.accent);
  const pocketMat = mat(def.pocketColor || PALETTE.woodDark);

  // Body (center y = 0.5, r = 0.27)
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.27, 20, 16), overallsMat);
  torso.scale.set(1.0, 1.06, 0.96);
  torso.position.y = 0.5;
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyRig.add(torso);

  // Shirt upper chest band
  const shirt = new THREE.Mesh(
    new THREE.SphereGeometry(0.262, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45),
    shirtMat
  );
  shirt.position.y = 0.51;
  shirt.castShadow = true;
  bodyRig.add(shirt);

  // Front overalls pocket (rounded, tucked onto belly)
  const pocket = new THREE.Mesh(rbox(0.13, 0.095, 0.04, 0.018), pocketMat);
  pocket.position.set(0, 0.46, 0.245);
  bodyRig.add(pocket);

  // Tail (y = 0.4, z = -0.24)
  if (sp.tailType === 'cat') {
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.4, -0.24),
      new THREE.Vector3(0, 0.48, -0.42),
      new THREE.Vector3(0, 0.65, -0.46),
    ]);
    const tail = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 10, 0.045, 8, false), furMat);
    tail.castShadow = true;
    bodyRig.add(tail);
  } else if (sp.tailType === 'fox') {
    const foxTail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.36, 10), furMat);
    foxTail.position.set(0, 0.44, -0.36);
    foxTail.rotation.x = -1.05;
    foxTail.castShadow = true;
    bodyRig.add(foxTail);

    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), mat(sp.muzzleColor));
    tip.position.set(0, 0.51, -0.48);
    bodyRig.add(tip);
  } else if (sp.tailType === 'owl') {
    const fan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.06, 0.22, 8),
      mat(sp.innerEar)
    );
    fan.position.set(0, 0.38, -0.28);
    fan.rotation.x = -1.1;
    fan.castShadow = true;
    bodyRig.add(fan);
  } else {
    const tail = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      mat(sp.tailType === 'pom' ? PALETTE.cream : sp.fur)
    );
    tail.position.set(0, 0.4, -0.25);
    tail.castShadow = true;
    bodyRig.add(tail);
  }

  // Head group (center y = 0.98, r = 0.36 slightly squashed)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.98, 0);
  bodyRig.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 24, 18), furMat);
  head.scale.set(1.04, 0.96, 0.98);
  head.castShadow = true;
  head.receiveShadow = true;
  headGroup.add(head);

  // Ears
  for (const side of [-1, 1]) {
    if (sp.earType === 'round') {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), furMat);
      ear.scale.set(1, 1, 0.65);
      ear.position.set(side * 0.25, 0.27, -0.02);
      ear.castShadow = true;
      headGroup.add(ear);

      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mat(sp.innerEar));
      inner.scale.set(1, 1, 0.5);
      inner.position.set(side * 0.25, 0.27, 0.03);
      headGroup.add(inner);
    } else if (sp.earType === 'cat') {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.2, 8), furMat);
      ear.position.set(side * 0.22, 0.31, 0);
      ear.rotation.z = -side * 0.32;
      ear.castShadow = true;
      headGroup.add(ear);
    } else if (sp.earType === 'owl') {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.16, 6), mat(sp.innerEar));
      tuft.position.set(side * 0.24, 0.31, 0.02);
      tuft.rotation.z = -side * 0.55;
      tuft.castShadow = true;
      headGroup.add(tuft);
    } else if (sp.earType === 'none') {
      // Penguin has smooth rounded head without protruding ears
    } else {
      const ear = new THREE.Mesh(new THREE.CapsuleGeometry(0.07, 0.28, 6, 10), furMat);
      ear.position.set(side * 0.14, 0.44, 0);
      ear.rotation.z = -side * 0.1;
      ear.castShadow = true;
      headGroup.add(ear);
    }
  }

  // Muzzle ellipsoid + nose & mouth flush on muzzle surface
  const [mx, my, mz] = sp.muzzlePos;
  const [rx, ry, rz] = sp.muzzleSize;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), mat(sp.muzzleColor));
  muzzle.scale.set(rx, ry, rz);
  muzzle.position.set(mx, my, mz);
  headGroup.add(muzzle);

  // Nose on muzzle surface (y = my + 0.035)
  const noseOffsetY = 0.032;
  const noseZ = mz + rz * Math.sqrt(Math.max(0.05, 1 - (noseOffsetY / ry) ** 2)) + 0.012;
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mat(sp.noseColor));
  nose.scale.set(1.25, 0.85, 0.85);
  nose.position.set(0, my + noseOffsetY, noseZ);
  headGroup.add(nose);

  // Open eyes + sleeping closed eye arcs
  const openEyes = [];
  const napEyes = [];
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(
      new THREE.SphereGeometry(0.034, 10, 8),
      mat('#2c1e16', { roughness: 0.3 })
    );
    eye.position.set(side * 0.135, 0.045, 0.325);
    headGroup.add(eye);
    openEyes.push(eye);

    // Downward-curved arc for nap/closed eye
    const arc = new THREE.Mesh(
      new THREE.TorusGeometry(0.034, 0.008, 6, 12, Math.PI),
      mat('#2c1e16')
    );
    arc.position.set(side * 0.135, 0.055, 0.335);
    arc.rotation.z = Math.PI; // downward curve
    arc.visible = false;
    headGroup.add(arc);
    napEyes.push(arc);
  }

  // Arms (left/right mirrored)
  const armLeft = new THREE.Mesh(armGeom, furMat);
  armLeft.position.set(0.205, 0.615, 0.01);
  armLeft.rotation.z = 0.36;
  armLeft.castShadow = true;
  bodyRig.add(armLeft);

  const armRight = new THREE.Mesh(armGeom, furMat);
  armRight.scale.x = -1;
  armRight.position.set(-0.205, 0.615, 0.01);
  armRight.rotation.z = -0.36;
  armRight.castShadow = true;
  bodyRig.add(armRight);

  // Legs
  const legLeft = new THREE.Mesh(legGeom, furMat);
  legLeft.position.set(0.132, 0.406, 0);
  legLeft.castShadow = true;
  bodyRig.add(legLeft);

  const legRight = new THREE.Mesh(legGeom, furMat);
  legRight.scale.x = -1;
  legRight.position.set(-0.132, 0.406, 0);
  legRight.castShadow = true;
  bodyRig.add(legRight);

  const state = {
    walking: false,
    sitting: false,
    napping: false,
    phase: 0,
  };

  function update(dt) {
    // Eyes
    for (const e of openEyes) e.visible = !state.napping;
    for (const e of napEyes) e.visible = state.napping;

    if (state.sitting) {
      bodyRig.position.y = lerp(bodyRig.position.y, -0.21, Math.min(1, dt * 10));
      bodyRig.rotation.z = lerp(bodyRig.rotation.z, 0, Math.min(1, dt * 10));
      legLeft.rotation.x = lerp(legLeft.rotation.x, -1.42, Math.min(1, dt * 10));
      legRight.rotation.x = lerp(legRight.rotation.x, -1.42, Math.min(1, dt * 10));
      armLeft.rotation.x = lerp(armLeft.rotation.x, -0.25, Math.min(1, dt * 10));
      armRight.rotation.x = lerp(armRight.rotation.x, -0.25, Math.min(1, dt * 10));
      headGroup.rotation.x = lerp(headGroup.rotation.x, state.napping ? 0.18 : 0, Math.min(1, dt * 6));
      return;
    }

    bodyRig.position.y = lerp(bodyRig.position.y, 0, Math.min(1, dt * 10));
    headGroup.rotation.x = lerp(headGroup.rotation.x, state.napping ? 0.2 : 0, Math.min(1, dt * 6));

    if (state.walking) {
      state.phase += dt * 6.5;
      const s = Math.sin(state.phase);
      legLeft.rotation.x = s * 0.5;
      legRight.rotation.x = -s * 0.5;
      armLeft.rotation.x = -s * 0.45;
      armRight.rotation.x = s * 0.45;
      bodyRig.rotation.z = Math.cos(state.phase) * 0.055;
      bodyRig.position.y = Math.abs(Math.sin(state.phase)) * 0.025;
    } else if (sp.tailType === 'owl') {
    const fan = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.06, 0.22, 8),
      mat(sp.innerEar)
    );
    fan.position.set(0, 0.38, -0.28);
    fan.rotation.x = -1.1;
    fan.castShadow = true;
    bodyRig.add(fan);
  } else {
      legLeft.rotation.x = lerp(legLeft.rotation.x, 0, Math.min(1, dt * 10));
      legRight.rotation.x = lerp(legRight.rotation.x, 0, Math.min(1, dt * 10));
      armLeft.rotation.x = lerp(armLeft.rotation.x, 0, Math.min(1, dt * 10));
      armRight.rotation.x = lerp(armRight.rotation.x, 0, Math.min(1, dt * 10));
      bodyRig.rotation.z = lerp(bodyRig.rotation.z, 0, Math.min(1, dt * 10));
    }
  }

  return {
    root,
    update,
    get walking() {
      return state.walking;
    },
    set walking(v) {
      state.walking = v;
    },
    get sitting() {
      return state.sitting;
    },
    set sitting(v) {
      state.sitting = v;
    },
    get napping() {
      return state.napping;
    },
    set napping(v) {
      state.napping = v;
    },
    bubbleHeight: 1.34 + (sp.bubbleOffset || 0),
  };
}
