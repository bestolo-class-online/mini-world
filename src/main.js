import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PALETTE } from './world/palette.js';
import { clamp, lerp } from './world/kit.js';
import { createWorld } from './world/terrain.js';
import { createDoorManager } from './world/doors.js';
import { createBuildings } from './world/buildings.js';
import { createLighting } from './world/lighting.js';
import { spawnResidents } from './characters/residents.js';
import { createSound } from './sound.js';
import { createUI } from './ui.js';
import { houseUrl } from './houses.js';

const app = document.getElementById('app');

// Renderer (NoToneMapping + PCFShadowMap per spec)
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(app.clientWidth, app.clientHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
app.appendChild(renderer.domElement);

// Scene & Stage 1-3 temporary afternoon lighting
const skyColor = '#dcebd9';
const scene = new THREE.Scene();
scene.background = new THREE.Color(skyColor);
scene.fog = new THREE.Fog(skyColor, 60, 140);

const hemi = new THREE.HemisphereLight('#ffffff', PALETTE.earthLight, 1.35);
scene.add(hemi);

const sun = new THREE.DirectionalLight('#fff9f0', 2.25);
sun.position.set(-26, 38, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 5;
sun.shadow.camera.far = 110;
sun.shadow.camera.left = -30;
sun.shadow.camera.right = 30;
sun.shadow.camera.top = 30;
sun.shadow.camera.bottom = -30;
sun.shadow.bias = -0.0005;
scene.add(sun);

// Camera
const camera = new THREE.PerspectiveCamera(
  32,
  app.clientWidth / app.clientHeight,
  0.5,
  260
);

function getDefaultCameraPose() {
  const aspect = app.clientWidth / Math.max(app.clientHeight, 1);
  const isPortrait = aspect < 0.85;
  const dist = isPortrait ? 72 : 58;
  return {
    fov: isPortrait ? 44 : 32,
    pos: new THREE.Vector3(0, dist * 0.56, dist * 0.84),
    target: new THREE.Vector3(0, 1.5, 0),
    fogNear: dist * 1.15,
    fogFar: dist * 2.55,
  };
}

function fitCameraToViewport(resetPose = false) {
  const pose = getDefaultCameraPose();
  camera.fov = pose.fov;
  camera.aspect = app.clientWidth / Math.max(app.clientHeight, 1);
  camera.updateProjectionMatrix();
  scene.fog.near = pose.fogNear;
  scene.fog.far = pose.fogFar;
  if (resetPose) {
    camera.position.copy(pose.pos);
  }
}
fitCameraToViewport(true);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 7;
controls.maxDistance = 95;
controls.minPolarAngle = 0.25;
controls.maxPolarAngle = Math.PI / 2 - 0.12;
controls.target.set(0, 1.5, 0);
controls.update();

// World + Sound + Doors + Buildings + Lighting + Residents
const sound = createSound();
const world = createWorld(scene);
const { ocean, waterMeshes, fountainDrops } = world;
const doorTmpVec = new THREE.Vector3();
const doors = createDoorManager((id, isOpen, pivot) => {
  pivot.getWorldPosition(doorTmpVec);
  sound.playDoor(isOpen, camera.position.distanceTo(doorTmpVec));
});
const buildings = createBuildings(scene, doors);
const lighting = createLighting({ scene, hemi, sun, ocean, world, buildings });
let activeBubbleTarget = null;
const residents = spawnResidents({
  scene,
  doors,
  buildings,
  onChatBubble(holder, height, line) {
    activeBubbleTarget = { holder, height };
    const wp = new THREE.Vector3(
      holder.position.x,
      holder.position.y + height * 1.08,
      holder.position.z
    );
    const sc = projectToScreen(wp);
    ui.showBubble(line, sc.x, sc.y);
  },
});

// Camera tween state
let camTween = null;
let selectedEntry = null;
let hoveredLotId = null;
let isTransitioning = false;

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function startCamTween(toPos, toTarget, duration = 1.1, onDone = null) {
  camTween = {
    fromPos: camera.position.clone(),
    fromTarget: controls.target.clone(),
    toPos: toPos.clone(),
    toTarget: toTarget.clone(),
    elapsed: 0,
    duration,
    onDone,
  };
}

function getHouseFocusPose(entry) {
  const isPortrait = app.clientWidth / Math.max(app.clientHeight, 1) < 0.85;
  const dist = isPortrait ? 11.2 : 9.4;
  const heightOffset = isPortrait ? 3.2 : 2.6;
  const pos = entry.focusCenter
    .clone()
    .addScaledVector(entry.doorDir, dist)
    .add(new THREE.Vector3(0, heightOffset, 0));
  // Aim slightly below center so the house sits comfortably above the bottom card
  const target = entry.focusCenter.clone().add(new THREE.Vector3(0, isPortrait ? -0.65 : -0.35, 0));
  return { pos, target };
}

const ui = createUI({
  initialMood: lighting.mood,
  sound,
  onSelectTime(mood) {
    lighting.setMood(mood);
  },
  onSelectLot(lotId) {
    if (isTransitioning) return;
    const entry = buildings.findByLotId(lotId);
    if (!entry) return;
    sound.playPop(entry.def.status === 'vacant' ? 'vacant' : 'house');
    selectedEntry = entry;
    const { pos, target } = getHouseFocusPose(entry);
    startCamTween(pos, target, 1.1);
    ui.showCard(entry.def);
  },
  onCloseCard() {
    if (isTransitioning) return;
    selectedEntry = null;
    const pose = getDefaultCameraPose();
    startCamTween(pose.pos, pose.target, 0.9);
  },
  onEnterHouse(house, { inIframe = false } = {}) {
    const url = houseUrl(house);
    if (!url || isTransitioning) return;
    const entry = buildings.findByLotId(house.lotId);
    if (!entry) return;

    if (inIframe) {
      // <a target="_blank"> opens the new tab natively; just play door open/close
      doors.open(house.lotId);
      setTimeout(() => doors.close(house.lotId), 1500);
      return;
    }

    isTransitioning = true;
    controls.enabled = false;
    camera.near = 0.1;
    camera.updateProjectionMatrix();

    residents.pauseForDoor(entry, false);
    doors.open(house.lotId);
    try {
      sessionStorage.setItem('mini-world:last', house.slug);
    } catch {
      // ignore storage errors
    }

    const insidePos = entry.doorWorld.clone().addScaledVector(entry.doorDir, -0.35);
    const insideTarget = entry.doorWorld.clone().addScaledVector(entry.doorDir, -2.5);

    setTimeout(() => ui.setFade(true), 320);
    startCamTween(insidePos, insideTarget, 0.85, () => {
      window.location.href = url;
    });
  },
});

function handleReturnFromHouse() {
  let lastSlug = null;
  try {
    lastSlug = sessionStorage.getItem('mini-world:last');
    if (lastSlug) sessionStorage.removeItem('mini-world:last');
  } catch {
    return;
  }
  if (!lastSlug) return;

  const entry = buildings.findBySlug(lastSlug);
  if (!entry) return;

  isTransitioning = true;
  controls.enabled = false;
  camera.near = 0.1;
  camera.updateProjectionMatrix();

  residents.pauseForDoor(entry, true);
  doors.snapOpen(entry.def.lotId);
  const insidePos = entry.doorWorld.clone().addScaledVector(entry.doorDir, -0.35);
  const insideTarget = entry.doorWorld.clone().addScaledVector(entry.doorDir, -2.5);
  camera.position.copy(insidePos);
  controls.target.copy(insideTarget);
  controls.update();

  ui.setFade(true, true);
  requestAnimationFrame(() => {
    ui.setFade(false);
    const { pos, target } = getHouseFocusPose(entry);
    startCamTween(pos, target, 1.05, () => {
      doors.close(entry.def.lotId);
      residents.resumeAfterDoor();
      camera.near = 0.5;
      camera.updateProjectionMatrix();
      controls.enabled = true;
      isTransitioning = false;
    });
  });
}

handleReturnFromHouse();
window.addEventListener('pageshow', (e) => {
  if (e.persisted) handleReturnFromHouse();
});

// Gentle intro zoom-in on initial load (when not returning from a house)
let hasReturned = false;
try {
  hasReturned = Boolean(sessionStorage.getItem('mini-world:last'));
} catch {
  hasReturned = false;
}
if (!hasReturned && !isTransitioning) {
  const pose = getDefaultCameraPose();
  camera.position.copy(pose.pos).multiplyScalar(1.22);
  startCamTween(pose.pos, pose.target, 1.35);
}

// Raycasting for hover & click
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function updatePointer(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
}

function setHoverHighlight(lotId) {
  if (hoveredLotId === lotId) return;
  if (hoveredLotId !== null) {
    const prev = buildings.findByLotId(hoveredLotId);
    prev?.group.scale.setScalar(1);
  }
  hoveredLotId = lotId;
  if (hoveredLotId !== null) {
    const next = buildings.findByLotId(hoveredLotId);
    next?.group.scale.setScalar(1.025);
    renderer.domElement.style.cursor = 'pointer';
  } else {
    renderer.domElement.style.cursor = 'grab';
  }
}

renderer.domElement.addEventListener('pointermove', (e) => {
  if (isTransitioning) return;
  updatePointer(e);
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(buildings.hitTargets, false);
  setHoverHighlight(hits.length ? hits[0].object.userData.siteId : null);
});

renderer.domElement.addEventListener('pointerdown', (e) => {
  downPos = { x: e.clientX, y: e.clientY };
});

function projectToScreen(worldPos) {
  const v = worldPos.clone().project(camera);
  return {
    x: (v.x * 0.5 + 0.5) * app.clientWidth,
    y: (-v.y * 0.5 + 0.5) * app.clientHeight,
  };
}

function triggerResidentTalk(res) {
  sound.playPop('resident');
  const line = res.onClick(camera.position);
  activeBubbleTarget = { holder: res.holder, height: res.def.height };
  const sc = projectToScreen(res.bubbleWorldPos);
  ui.showBubble(line, sc.x, sc.y);
}

renderer.domElement.addEventListener('pointerup', (e) => {
  if (isTransitioning) return;
  if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;

  updatePointer(e);
  raycaster.setFromCamera(pointer, camera);

  // 1. Direct hit on resident
  const resHits = raycaster.intersectObjects(residents.hitTargets, false);
  // 2. Hit on house/lot/hollow
  const houseHits = raycaster.intersectObjects(buildings.hitTargets, false);

  if (
    resHits.length &&
    (!houseHits.length || resHits[0].distance <= houseHits[0].distance)
  ) {
    const res = residents.findById(resHits[0].object.userData.residentId);
    if (res) {
      triggerResidentTalk(res);
      return;
    }
  }

  if (houseHits.length) {
    const lotId = houseHits[0].object.userData.siteId;
    const entry = buildings.findByLotId(lotId);
    if (entry) {
      ui.hideBubble();
      sound.playPop(entry.def.status === 'vacant' ? 'vacant' : 'house');
      selectedEntry = entry;
      const { pos, target } = getHouseFocusPose(entry);
      startCamTween(pos, target, 1.1);
      ui.showCard(entry.def);
      return;
    }
  }

  // 3. Near resident within 24px (for touch / small screen)
  const rect = renderer.domElement.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;
  for (const res of residents.list) {
    const sc = projectToScreen(res.holder.position.clone().add(new THREE.Vector3(0, 0.6, 0)));
    if (Math.hypot(sc.x - clickX, sc.y - clickY) <= 24) {
      triggerResidentTalk(res);
      return;
    }
  }

  if (ui.isCardOpen()) {
    ui.hideCard();
  }
});

window.addEventListener('resize', () => {
  const w = app.clientWidth;
  const h = app.clientHeight;
  renderer.setSize(w, h);
  fitCameraToViewport(false);
  ocean.uniforms.fogNear.value = scene.fog.near;
  ocean.uniforms.fogFar.value = scene.fog.far;
});

const clock = new THREE.Clock();
let loggedRenderInfo = false;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  ocean.update(t);
  lighting.update(dt, t);
  doors.update(dt);
  buildings.update(t);
  residents.update(dt, lighting.isNight);

  if (activeBubbleTarget) {
    const wp = new THREE.Vector3(
      activeBubbleTarget.holder.position.x,
      activeBubbleTarget.holder.position.y + activeBubbleTarget.height * 1.08,
      activeBubbleTarget.holder.position.z
    );
    const sc = projectToScreen(wp);
    ui.updateBubblePos(sc.x, sc.y);
  }

  for (let i = 0; i < waterMeshes.length; i++) {
    waterMeshes[i].position.y += Math.sin(t * 1.8 + i) * 0.0003;
  }

  for (const d of fountainDrops) {
    const p = (t * 0.95 + d.userData.phase) % 1;
    const r = 0.56 + p * 0.42;
    d.position.set(
      d.userData.baseX + Math.cos(d.userData.angle) * r,
      d.userData.baseY + 1.1 - p * p * 0.74,
      d.userData.baseZ + Math.sin(d.userData.angle) * r
    );
    d.scale.set(0.85, 1.35, 0.85);
  }

  if (camTween) {
    camTween.elapsed += dt;
    const p = clamp(camTween.elapsed / camTween.duration, 0, 1);
    const e = easeInOutCubic(p);
    camera.position.lerpVectors(camTween.fromPos, camTween.toPos, e);
    controls.target.lerpVectors(camTween.fromTarget, camTween.toTarget, e);
    if (p >= 1) {
      const done = camTween.onDone;
      camTween = null;
      if (done) done();
    }
  } else {
    const r = Math.hypot(controls.target.x, controls.target.z);
    if (r > 20) {
      controls.target.x *= 20 / r;
      controls.target.z *= 20 / r;
    }
  }

  controls.update();
  renderer.render(scene, camera);

  if (!loggedRenderInfo) {
    loggedRenderInfo = true;
    console.info('[render info]', renderer.info.render);
  }
}
animate();

export function ready() {
  return Promise.resolve();
}
