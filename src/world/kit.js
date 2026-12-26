import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const matCache = new Map();
const sheenColor = new THREE.Color('#ffffff');

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function hash2(x, z) {
  const h = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return h - Math.floor(h);
}

export function noise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}

export function fbm2(x, z, octaves = 3) {
  let value = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    value += amp * (noise2D(x * freq, z * freq) * 2 - 1);
    freq *= 2.02;
    amp *= 0.5;
  }
  return value;
}

/**
 * Shared matte soft-vinyl-style material.
 */
export function mat(color, opts = {}) {
  const key = JSON.stringify({ color, ...opts });
  if (matCache.has(key)) return matCache.get(key);

  const params = {
    color: color ?? '#ffffff',
    roughness: 0.74,
    metalness: 0,
    sheen: 0.32,
    sheenRoughness: 0.8,
    sheenColor,
    ...opts,
  };
  const m = new THREE.MeshPhysicalMaterial(params);
  matCache.set(key, m);
  return m;
}

export function rbox(w, h, d, r = 0.12, segs = 3) {
  const maxR = Math.min(w, h, d) * 0.48;
  return new RoundedBoxGeometry(w, h, d, segs, Math.min(r, maxR));
}

export function lumpy(radius = 1, detail = 2, amp = 0.14, seed = 1) {
  const geom = mergeVertices(new THREE.IcosahedronGeometry(radius, detail));
  const pos = geom.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const n = fbm2(x * 1.4 + seed * 7.3, z * 1.4 + y * 1.1 + seed * 3.1, 3);
    const scale = 1 + n * amp;
    pos.setXYZ(i, x * scale, y * scale, z * scale);
  }
  geom.computeVertexNormals();
  return geom;
}

let shadowTexture = null;
function getShadowTexture() {
  if (shadowTexture) return shadowTexture;
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const d = Math.sqrt(dx * dx + dy * dy);
      const a = clamp(1 - smoothstep(0.15, 1.0, d), 0, 1);
      const idx = (y * size + x) * 4;
      data[idx] = 40;
      data[idx + 1] = 30;
      data[idx + 2] = 24;
      data[idx + 3] = Math.round(a * a * 255);
    }
  }
  shadowTexture = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  shadowTexture.needsUpdate = true;
  return shadowTexture;
}

export function contactShadow(radius = 0.7, opacity = 0.24) {
  const geom = new THREE.PlaneGeometry(radius * 2, radius * 2);
  geom.rotateX(-Math.PI / 2);
  const m = new THREE.MeshBasicMaterial({
    map: getShadowTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geom, m);
  mesh.position.y = 0.015;
  return mesh;
}

/**
 * Merge static meshes inside `root` by material signature (converting per-mesh color into vertexColors).
 */
export function bakeStatic(root) {
  root.updateMatrixWorld(true);
  const groups = new Map();
  const toRemove = [];

  root.traverse((obj) => {
    if (!obj.isMesh || obj.userData.noBake) return;
    const m = obj.material;
    if (!m || m.transparent || Array.isArray(m)) return;

    const sig = [
      m.roughness ?? 0.74,
      m.metalness ?? 0,
      m.sheen ?? 0.32,
      m.sheenRoughness ?? 0.8,
      m.flatShading ? 1 : 0,
    ].join('|');

    if (!groups.has(sig)) {
      groups.set(sig, {
        matTemplate: m,
        geoms: [],
        castShadow: obj.castShadow,
        receiveShadow: obj.receiveShadow,
      });
    }

    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    g.applyMatrix4(obj.matrixWorld);

    const count = g.attributes.position.count;
    if (!g.attributes.color) {
      const col = m.color || new THREE.Color('#ffffff');
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        colors[i * 3] = col.r;
        colors[i * 3 + 1] = col.g;
        colors[i * 3 + 2] = col.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    }

    const entry = groups.get(sig);
    entry.geoms.push(g);
    entry.castShadow = entry.castShadow || obj.castShadow;
    entry.receiveShadow = entry.receiveShadow || obj.receiveShadow;
    toRemove.push(obj);
  });

  for (const obj of toRemove) {
    obj.parent?.remove(obj);
  }

  const bakedGroup = new THREE.Group();
  for (const [, entry] of groups) {
    if (!entry.geoms.length) continue;
    const merged = mergeGeometries(entry.geoms, false);
    const bakedMat = mat('#ffffff', {
      roughness: entry.matTemplate.roughness,
      metalness: entry.matTemplate.metalness,
      sheen: entry.matTemplate.sheen,
      sheenRoughness: entry.matTemplate.sheenRoughness,
      flatShading: entry.matTemplate.flatShading,
      vertexColors: true,
    });
    const mesh = new THREE.Mesh(merged, bakedMat);
    mesh.castShadow = entry.castShadow;
    mesh.receiveShadow = entry.receiveShadow;
    bakedGroup.add(mesh);
  }
  return bakedGroup;
}
