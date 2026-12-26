import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { bakeStatic, clamp, fbm2, mat, smoothstep } from './kit.js';
import {
  FIELDS,
  LOTS,
  PLAZA,
  POND,
  groundAt,
  pathDistance,
  stairSlopeMask,
} from './layout.js';
import { createOcean } from './ocean.js';
import { createPlants } from './plants.js';
import { createProps } from './props.js';

export function createTerrain() {
  const size = 66;
  const segs = 230;
  const geom = new THREE.PlaneGeometry(size, size, segs, segs);
  geom.rotateX(-Math.PI / 2);

  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    pos.setY(i, groundAt(x, z));
  }
  geom.computeVertexNormals();

  const norm = geom.attributes.normal;
  const colors = new Float32Array(pos.count * 3);

  const cGrass = new THREE.Color(PALETTE.grass);
  const cGrassLight = new THREE.Color(PALETTE.grassLight);
  const cGrassDeep = new THREE.Color(PALETTE.grassDeep);
  const cEarth = new THREE.Color(PALETTE.earth);
  const cEarthDeep = new THREE.Color(PALETTE.earthDeep);
  const cEarthLight = new THREE.Color(PALETTE.earthLight);
  const cSand = new THREE.Color(PALETTE.sand);
  const cSandWet = new THREE.Color(PALETTE.sandWet);
  const cPath = new THREE.Color(PALETTE.path);
  const cPathEdge = new THREE.Color(PALETTE.pathEdge);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const ny = norm.getY(i);
    const n = fbm2(x * 0.16, z * 0.16, 2);

    // Base grass with subtle variation
    tmp.copy(cGrass);
    if (n > 0) tmp.lerp(cGrassLight, clamp(n * 0.75, 0, 0.6));
    else tmp.lerp(cGrassDeep, clamp(-n * 0.75, 0, 0.55));

    // Slope -> earth
    const slope = 1 - smoothstep(0.76, 0.93, ny);
    const stairSide = stairSlopeMask(x, z);
    const earthMix = Math.max(slope, stairSide * 0.92);
    if (earthMix > 0.01) {
      const eCol = y > 2.4 ? cEarthDeep : cEarth;
      tmp.lerp(eCol, clamp(earthMix, 0, 1));
    }

    // Beach & underwater sand
    const sandMask = 1 - smoothstep(0.55, 1.05, y);
    if (sandMask > 0.01) {
      const wet = 1 - smoothstep(-0.15, 0.35, y);
      const sCol = cSand.clone().lerp(cSandWet, wet);
      tmp.lerp(sCol, sandMask);
    }

    // Pond basin
    const pondNorm = Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz);
    if (pondNorm < 1.25) {
      const pm = 1 - smoothstep(0.65, 1.2, pondNorm);
      tmp.lerp(cSandWet, pm * 0.85);
    }

    // Paths & Plaza
    const pd = pathDistance(x, z);
    const isPlaza = Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.35;
    if (pd < 1.35 || isPlaza) {
      const edgeMask = 1 - smoothstep(0.85, 1.35, pd);
      const coreMask = 1 - smoothstep(0.55, 0.95, pd);
      tmp.lerp(cPathEdge, edgeMask * 0.9);
      tmp.lerp(cPath, coreMask);
    }

    // Lot pads (subtle earth/path blend)
    for (const lot of LOTS) {
      const ld = Math.hypot(x - lot.x, z - lot.z);
      if (ld < lot.r) {
        const lm = 1 - smoothstep(lot.r - 0.9, lot.r, ld);
        tmp.lerp(cEarthLight, lm * 0.45);
      }
    }

    // Fields (tilled soil)
    for (const f of FIELDS) {
      const dx = Math.abs(x - f.x) - f.w * 0.5;
      const dz = Math.abs(z - f.z) - f.d * 0.5;
      const d = Math.max(dx, dz);
      if (d < 0.45) {
        const fm = 1 - smoothstep(-0.15, 0.4, d);
        tmp.lerp(cEarthDeep, fm * 0.95);
      }
    }

    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mesh = new THREE.Mesh(
    geom,
    mat('#ffffff', { vertexColors: true, roughness: 0.82, sheen: 0.18 })
  );
  mesh.receiveShadow = true;
  return mesh;
}

export function createWorld(scene) {
  const terrain = createTerrain();
  scene.add(terrain);

  const ocean = createOcean();
  scene.add(ocean.mesh);

  const props = createProps();
  const plants = createPlants();

  // Merge static plants & props via bakeStatic()
  const staticCombined = new THREE.Group();
  staticCombined.add(props.staticGroup);
  staticCombined.add(plants.staticGroup);

  const baked = bakeStatic(staticCombined);
  scene.add(baked);

  // Keep unbaked dynamic/transparent parts (contact shadows, lamp bulbs, lantern, pond/fountain water)
  scene.add(plants.shadowsGroup);
  scene.add(props.dynamicGroup);
  for (const w of props.waterMeshes) {
    if (!w.parent || w.parent !== props.dynamicGroup) {
      w.updateMatrixWorld(true);
      const worldPos = new THREE.Vector3();
      w.getWorldPosition(worldPos);
      scene.add(w);
      w.position.copy(worldPos);
    }
  }
  for (const bulb of props.lampBulbs) {
    bulb.updateMatrixWorld(true);
    const wp = new THREE.Vector3();
    bulb.getWorldPosition(wp);
    scene.add(bulb);
    bulb.position.copy(wp);
  }
  {
    props.lighthouseLantern.updateMatrixWorld(true);
    const wp = new THREE.Vector3();
    props.lighthouseLantern.getWorldPosition(wp);
    scene.add(props.lighthouseLantern);
    props.lighthouseLantern.position.copy(wp);
  }

  for (const drop of props.fountainDrops) {
    drop.updateMatrixWorld(true);
    const wp = new THREE.Vector3();
    drop.getWorldPosition(wp);
    scene.add(drop);
    drop.position.copy(wp);
  }

  return {
    terrain,
    ocean,
    waterMeshes: props.waterMeshes,
    fountainDrops: props.fountainDrops,
    lampBulbs: props.lampBulbs,
    lighthouseLantern: props.lighthouseLantern,
  };
}
