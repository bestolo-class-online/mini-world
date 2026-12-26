import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { clamp, lerp, smoothstep } from './kit.js';
import { LOTS, heightAt } from './layout.js';
import { HOUSES } from '../houses.js';

export const MOODS = {
  morning: {
    label: '早上',
    zenith: '#a9d3e4',
    horizon: '#fbe3cf',
    hemiSky: '#f3f3ff',
    hemiGround: '#f0cdb0',
    hemiIntensity: 1.6,
    sunColor: '#ffe6c4',
    sunIntensity: 2.75,
    sunPos: [34, 30, 18],
    oceanTint: '#fff3e6',
    night: 0,
  },
  afternoon: {
    label: '午後',
    zenith: '#8fc6d3',
    horizon: '#dcebd9',
    hemiSky: '#ffffff',
    hemiGround: PALETTE.earthLight,
    hemiIntensity: 1.35,
    sunColor: '#fff9f0',
    sunIntensity: 2.25,
    sunPos: [-26, 38, 20],
    oceanTint: '#ffffff',
    night: 0,
  },
  night: {
    label: '晚上',
    zenith: '#1d2b52',
    horizon: '#4a628c',
    hemiSky: '#8ea6e0',
    hemiGround: '#4d4a72',
    hemiIntensity: 0.92,
    sunColor: '#b9ccff',
    sunIntensity: 0.8,
    sunPos: [22, 38, 14],
    oceanTint: '#4c6499',
    night: 1,
  },
};

export function resolveInitialMood() {
  const params = new URLSearchParams(window.location.search);
  const q = params.get('time');
  if (q && MOODS[q]) return q;

  try {
    const saved = sessionStorage.getItem('mini-world:time');
    if (saved && MOODS[saved]) return saved;
  } catch {
    // ignore
  }

  const h = new Date().getHours();
  if (h >= 5 && h < 11) return 'morning';
  if (h >= 11 && h < 18) return 'afternoon';
  return 'night';
}

function createGlowTexture() {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  const half = (size - 1) * 0.5;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - half) / half;
      const dy = (y - half) / half;
      const d = Math.sqrt(dx * dx + dy * dy);
      const a = Math.pow(clamp(1 - smoothstep(0.0, 1.0, d), 0, 1), 1.8);
      const idx = (y * size + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 157;
      data[idx + 2] = 77; // #ff9d4d warm orange
      data[idx + 3] = Math.round(a * 140);
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

export function createLighting({ scene, hemi, sun, ocean, world, buildings }) {
  // Sky dome with 0° -> 25° gradient
  const skyUniforms = {
    uZenith: { value: new THREE.Color(MOODS.afternoon.zenith) },
    uHorizon: { value: new THREE.Color(MOODS.afternoon.horizon) },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uZenith;
      uniform vec3 uHorizon;
      varying vec3 vDir;
      void main() {
        float t = smoothstep(0.0, 0.42, clamp(vDir.y, 0.0, 1.0));
        gl_FragColor = vec4(mix(uHorizon, uZenith, t), 1.0);
        #include <colorspace_fragment>
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(190, 32, 20), skyMat);
  scene.add(skyDome);

  // Warm ground glow decals under lamps & occupied house doorways (no PointLights!)
  const glowTex = createGlowTexture();
  const glowMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glowGeom = new THREE.PlaneGeometry(6, 6);
  glowGeom.rotateX(-Math.PI / 2);

  for (const bulb of world.lampBulbs) {
    const gx = bulb.position.x;
    const gz = bulb.position.z;
    const decal = new THREE.Mesh(glowGeom, glowMat);
    decal.position.set(gx, heightAt(gx, gz) + 0.03, gz);
    decal.renderOrder = 2;
    scene.add(decal);
  }
  for (const h of HOUSES) {
    if (h.status === 'vacant') continue;
    const lot = LOTS[h.lotId];
    const decal = new THREE.Mesh(glowGeom, glowMat);
    decal.position.set(lot.front[0], heightAt(lot.front[0], lot.front[1]) + 0.03, lot.front[1]);
    decal.renderOrder = 2;
    scene.add(decal);
  }

  // Lighthouse rotating beam (soft distance & edge fade, no hard cone cutoff)
  const beamGroup = new THREE.Group();
  beamGroup.position.copy(world.lighthouseLantern.position);
  const beamUniforms = {
    uColor: { value: new THREE.Color('#ffe3a3') },
    uOpacity: { value: 0 },
  };
  const beamMat = new THREE.ShaderMaterial({
    uniforms: beamUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        // vUv.y = 1 at tip (lantern), 0 at far end of cone
        float distFade = pow(clamp(vUv.y, 0.0, 1.0), 1.15);
        float edgeFade = pow(abs(dot(normalize(vNormalView), normalize(vViewPos))), 0.85);
        float alpha = uOpacity * distFade * edgeFade;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const beamGeom = new THREE.ConeGeometry(4.2, 28, 28, 1, true);
  beamGeom.translate(0, -14, 0);
  beamGeom.rotateX(Math.PI / 2);
  const beam1 = new THREE.Mesh(beamGeom, beamMat);
  const beam2 = new THREE.Mesh(beamGeom, beamMat);
  beam2.rotation.y = Math.PI;
  beam1.renderOrder = 4;
  beam2.renderOrder = 4;
  beamGroup.add(beam1, beam2);
  scene.add(beamGroup);

  // Soft bright halo around lighthouse lantern
  const lanternHaloMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: '#ffe8a8',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const lanternHalo = new THREE.Sprite(lanternHaloMat);
  lanternHalo.position.copy(world.lighthouseLantern.position);
  lanternHalo.scale.set(3.4, 3.4, 1);
  lanternHalo.renderOrder = 5;
  scene.add(lanternHalo);

  let currentMood = resolveInitialMood();
  let nightFactor = MOODS[currentMood].night;
  let transition = null;

  const tmpColor = new THREE.Color();

  function applyInstant(moodKey) {
    const m = MOODS[moodKey];
    skyUniforms.uZenith.value.set(m.zenith);
    skyUniforms.uHorizon.value.set(m.horizon);
    scene.background.set(m.horizon);
    scene.fog.color.set(m.horizon);
    ocean.uniforms.fogColor.value.set(m.horizon);
    ocean.uniforms.uLightTint.value.set(m.oceanTint);

    hemi.color.set(m.hemiSky);
    hemi.groundColor.set(m.hemiGround);
    hemi.intensity = m.hemiIntensity;

    sun.color.set(m.sunColor);
    sun.intensity = m.sunIntensity;
    sun.position.set(...m.sunPos);
    nightFactor = m.night;
    updateNightObjects();
  }

  function updateNightObjects() {
    glowMat.opacity = nightFactor * 0.85;
    beamUniforms.uOpacity.value = nightFactor * 0.52;
    beamGroup.visible = nightFactor > 0.02;
    lanternHaloMat.opacity = nightFactor * 0.9;
    lanternHalo.visible = nightFactor > 0.02;

    for (const bulb of world.lampBulbs) {
      bulb.material.emissiveIntensity = lerp(0.1, 1.25, nightFactor);
    }
    world.lighthouseLantern.material.emissiveIntensity = lerp(0.15, 2.6, nightFactor);
    for (const w of buildings.windowMeshes) {
      w.material.emissiveIntensity = lerp(0.06, 1.15, nightFactor);
    }
  }

  function setMood(moodKey, instant = false) {
    if (!MOODS[moodKey]) return;
    currentMood = moodKey;
    try {
      sessionStorage.setItem('mini-world:time', moodKey);
    } catch {
      // ignore
    }

    if (instant) {
      transition = null;
      applyInstant(moodKey);
      return;
    }

    const to = MOODS[moodKey];
    transition = {
      elapsed: 0,
      duration: 2.0,
      from: {
        zenith: skyUniforms.uZenith.value.clone(),
        horizon: skyUniforms.uHorizon.value.clone(),
        hemiSky: hemi.color.clone(),
        hemiGround: hemi.groundColor.clone(),
        hemiIntensity: hemi.intensity,
        sunColor: sun.color.clone(),
        sunIntensity: sun.intensity,
        sunPos: sun.position.clone(),
        oceanTint: ocean.uniforms.uLightTint.value.clone(),
        night: nightFactor,
      },
      to: {
        zenith: new THREE.Color(to.zenith),
        horizon: new THREE.Color(to.horizon),
        hemiSky: new THREE.Color(to.hemiSky),
        hemiGround: new THREE.Color(to.hemiGround),
        hemiIntensity: to.hemiIntensity,
        sunColor: new THREE.Color(to.sunColor),
        sunIntensity: to.sunIntensity,
        sunPos: new THREE.Vector3(...to.sunPos),
        oceanTint: new THREE.Color(to.oceanTint),
        night: to.night,
      },
    };
  }

  applyInstant(currentMood);

  return {
    get mood() {
      return currentMood;
    },
    get isNight() {
      return nightFactor > 0.5;
    },
    setMood,
    update(dt, t) {
      if (beamGroup.visible) {
        beamGroup.rotation.y = t * 0.45;
      }

      if (!transition) return;
      transition.elapsed += dt;
      const p = clamp(transition.elapsed / transition.duration, 0, 1);
      const e = p * p * (3 - 2 * p);
      const { from, to } = transition;

      skyUniforms.uZenith.value.copy(from.zenith).lerp(to.zenith, e);
      skyUniforms.uHorizon.value.copy(from.horizon).lerp(to.horizon, e);
      tmpColor.copy(skyUniforms.uHorizon.value);
      scene.background.copy(tmpColor);
      scene.fog.color.copy(tmpColor);
      ocean.uniforms.fogColor.value.copy(tmpColor);
      ocean.uniforms.uLightTint.value.copy(from.oceanTint).lerp(to.oceanTint, e);

      hemi.color.copy(from.hemiSky).lerp(to.hemiSky, e);
      hemi.groundColor.copy(from.hemiGround).lerp(to.hemiGround, e);
      hemi.intensity = lerp(from.hemiIntensity, to.hemiIntensity, e);

      sun.color.copy(from.sunColor).lerp(to.sunColor, e);
      sun.intensity = lerp(from.sunIntensity, to.sunIntensity, e);
      sun.position.lerpVectors(from.sunPos, to.sunPos, e);

      nightFactor = lerp(from.night, to.night, e);
      updateNightObjects();

      if (p >= 1) transition = null;
    },
  };
}
