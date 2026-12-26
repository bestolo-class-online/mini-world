import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { contactShadow, lumpy, mat, rbox } from './kit.js';
import { HOLLOW_SITE, LOTS, addObstacle, heightAt } from './layout.js';
import { HOLLOW, HOUSES } from '../houses.js';

function makeArchedDoorShape(w, h) {
  const hw = w * 0.5;
  const r = hw;
  const rectH = h - r;
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, rectH);
  shape.absarc(0, rectH, r, 0, Math.PI, false);
  shape.lineTo(-hw, 0);
  return shape;
}

function buildTeapotHouse(def, lot, doors) {
  const g = new THREE.Group();
  const bodyCol = '#4f8e99';
  const lidCol = '#3b6b7d';
  const knobCol = PALETTE.accent;

  // Stone base pad sunk 0.15 into ground
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.75, 1.88, 0.34, 24),
    mat(PALETTE.stone)
  );
  base.position.set(0, 0.02, -0.05);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Teapot body (positioned slightly back so z_front <= 1.32)
  const body = new THREE.Mesh(
    new THREE.SphereGeometry(1.42, 28, 22),
    mat(bodyCol, { roughness: 0.65 })
  );
  body.scale.set(1.14, 0.88, 1.0);
  body.position.set(0, 1.24, -0.1);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Cream glaze band
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(1.44, 0.075, 10, 32),
    mat(PALETTE.cream)
  );
  band.rotation.x = Math.PI / 2;
  band.scale.set(1.06, 0.94, 1);
  band.position.set(0, 1.68, -0.1);
  g.add(band);

  // Lid rim & dome
  const lidRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.08, 0.1, 10, 28),
    mat(lidCol)
  );
  lidRim.rotation.x = Math.PI / 2;
  lidRim.position.set(0, 2.26, -0.1);
  lidRim.castShadow = true;
  g.add(lidRim);

  const lidDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.06, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.5),
    mat(lidCol)
  );
  lidDome.scale.set(1, 0.68, 1);
  lidDome.position.set(0, 2.26, -0.1);
  lidDome.castShadow = true;
  g.add(lidDome);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), mat(knobCol));
  knob.position.set(0, 3.06, -0.1);
  knob.castShadow = true;
  g.add(knob);

  // Spout on LEFT (-x): tapered along curve
  const spoutCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.25, 1.02, -0.1),
    new THREE.Vector3(-1.78, 1.48, -0.1),
    new THREE.Vector3(-2.06, 2.24, -0.1),
  ]);
  const spoutSegs = 16;
  const radialSegs = 14;
  const spoutPositions = [];
  const spoutIndices = [];
  const frames = spoutCurve.computeFrenetFrames(spoutSegs, false);
  for (let i = 0; i <= spoutSegs; i++) {
    const t = i / spoutSegs;
    const pt = spoutCurve.getPointAt(t);
    const radius = 0.3 * (1 - t) + 0.14 * t;
    const N = frames.normals[i];
    const B = frames.binormals[i];
    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);
      spoutPositions.push(
        pt.x + radius * (cos * N.x + sin * B.x),
        pt.y + radius * (cos * N.y + sin * B.y),
        pt.z + radius * (cos * N.z + sin * B.z)
      );
    }
  }
  for (let i = 0; i < spoutSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * (radialSegs + 1) + j;
      const b = (i + 1) * (radialSegs + 1) + j;
      const c = (i + 1) * (radialSegs + 1) + (j + 1);
      const d = i * (radialSegs + 1) + (j + 1);
      spoutIndices.push(a, b, d, b, c, d);
    }
  }
  const spoutGeom = new THREE.BufferGeometry();
  spoutGeom.setAttribute('position', new THREE.Float32BufferAttribute(spoutPositions, 3));
  spoutGeom.setIndex(spoutIndices);
  spoutGeom.computeVertexNormals();
  const spout = new THREE.Mesh(spoutGeom, mat(bodyCol, { roughness: 0.65 }));
  spout.castShadow = true;
  g.add(spout);

  const spoutTip = spoutCurve.getPointAt(1);
  const spoutDir = spoutCurve.getTangentAt(1).normalize();
  const spoutLip = new THREE.Mesh(
    new THREE.TorusGeometry(0.16, 0.055, 8, 18),
    mat(PALETTE.cream)
  );
  spoutLip.position.copy(spoutTip);
  spoutLip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), spoutDir);
  g.add(spoutLip);

  // Handle on RIGHT (+x)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.25, 1.85, -0.1),
    new THREE.Vector3(2.05, 1.85, -0.1),
    new THREE.Vector3(2.12, 1.25, -0.1),
    new THREE.Vector3(1.32, 0.72, -0.1),
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 16, 0.14, 10, false),
    mat(bodyCol, { roughness: 0.65 })
  );
  handle.castShadow = true;
  g.add(handle);

  // Front doorway (+z) — hollow arch border so door & glow never z-fight
  for (const sx of [-0.52, 0.52]) {
    const pillar = new THREE.Mesh(rbox(0.2, 0.96, 0.26, 0.05), mat(PALETTE.cream));
    pillar.position.set(sx, 0.62, 1.44);
    pillar.castShadow = true;
    g.add(pillar);
  }
  const archRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.52, 0.11, 10, 22, Math.PI),
    mat(PALETTE.cream)
  );
  archRim.position.set(0, 1.08, 1.48);
  archRim.castShadow = true;
  g.add(archRim);

  // Warm interior glow behind door (z = 1.42, ahead of teapot body)
  const glowShape = makeArchedDoorShape(0.88, 1.36);
  const glowGeom = new THREE.ShapeGeometry(glowShape);
  const glowMat = new THREE.MeshBasicMaterial({ color: '#ffe3ad' });
  const doorGlow = new THREE.Mesh(glowGeom, glowMat);
  doorGlow.position.set(0, 0.16, 1.42);
  g.add(doorGlow);

  // Door pivot at left edge (z = 1.52)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.44, 0.16, 1.52);

  const doorShape = makeArchedDoorShape(0.88, 1.36);
  const doorGeom = new THREE.ExtrudeGeometry(doorShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 1,
  });
  const doorMesh = new THREE.Mesh(doorGeom, mat(PALETTE.woodDark));
  doorMesh.position.set(0.44, 0, -0.035);
  doorMesh.castShadow = true;
  doorPivot.add(doorMesh);

  const doorWin = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 14),
    mat(PALETTE.cream, { roughness: 0.4 })
  );
  doorWin.position.set(0.44, 0.94, 0.055);
  doorPivot.add(doorWin);

  const brassKnob = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    mat('#f2c96d', { roughness: 0.35 })
  );
  brassKnob.position.set(0.76, 0.62, 0.06);
  doorPivot.add(brassKnob);

  g.add(doorPivot);
  doors.register(def.lotId, doorPivot, -1.42);

  // Front doorstep
  const step = new THREE.Mesh(rbox(1.32, 0.16, 0.68, 0.04), mat(PALETTE.stone));
  step.position.set(0, 0.06, 1.74);
  step.receiveShadow = true;
  g.add(step);

  // Two round windows (pushed slightly outside body so teal wall never clips)
  const windowMeshes = [];
  for (const side of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(side * 1.24, 1.32, 0.88);
    wg.rotation.y = side * 0.72;

    const wFrame = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.06, 10, 20),
      mat(PALETTE.cream)
    );
    wFrame.position.z = 0.04;
    wg.add(wFrame);

    const wGlassMat = new THREE.MeshPhysicalMaterial({
      color: '#f2dfb8',
      emissive: '#ffd285',
      emissiveIntensity: 0.06,
      roughness: 0.35,
    });
    const wGlass = new THREE.Mesh(new THREE.CircleGeometry(0.29, 18), wGlassMat);
    wGlass.position.z = 0.02;
    wg.add(wGlass);
    windowMeshes.push(wGlass);

    const barV = new THREE.Mesh(rbox(0.05, 0.56, 0.05, 0.01), mat(PALETTE.woodDark));
    const barH = new THREE.Mesh(rbox(0.56, 0.05, 0.05, 0.01), mat(PALETTE.woodDark));
    barV.position.z = 0.045;
    barH.position.z = 0.045;
    wg.add(barV, barH);
    g.add(wg);
  }

  // Ceramic pots beside the house (far enough from door path)
  const pot1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 14, 12),
    mat(PALETTE.accent)
  );
  pot1.scale.set(1, 1.1, 1);
  pot1.position.set(1.32, 0.24, 1.22);
  pot1.castShadow = true;
  g.add(pot1);

  const pot2 = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10),
    mat(PALETTE.cream)
  );
  pot2.position.set(1.66, 0.18, 1.02);
  pot2.castShadow = true;
  g.add(pot2);

  // Smoke puffs from spout (renderOrder > ocean)
  const smokes = [];
  for (let i = 0; i < 4; i++) {
    const smMat = new THREE.MeshBasicMaterial({
      color: '#ffffff',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    const sm = new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), smMat);
    sm.renderOrder = 5;
    sm.userData.phase = i / 4;
    g.add(sm);
    smokes.push(sm);
  }

  const sh = contactShadow(2.2, 0.25);
  g.add(sh);

  return {
    group: g,
    windowMeshes,
    update(t) {
      for (const sm of smokes) {
        const p = (t * 0.28 + sm.userData.phase) % 1;
        sm.position.set(
          -2.08 - p * 0.35 + Math.sin(t * 2 + p * 4) * 0.08,
          2.38 + p * 1.35,
          -0.1 + Math.cos(t * 1.6 + p * 3) * 0.06
        );
        const s = 0.65 + p * 1.45;
        sm.scale.setScalar(s);
        sm.material.opacity = Math.sin(p * Math.PI) * 0.52;
      }
    },
  };
}

function buildWorkshopHouse(def, lot, doors) {
  const g = new THREE.Group();
  const windowMeshes = [];

  // Stone foundation sunk 0.15 into ground
  const base = new THREE.Mesh(rbox(3.2, 0.36, 2.6, 0.08), mat(PALETTE.stone));
  base.position.set(0, 0.02, -0.05);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Warm wooden cabin body (front face at z = 1.05, safely behind doorGlow 1.16 & door 1.24)
  const wall = new THREE.Mesh(rbox(2.75, 1.85, 2.1, 0.06), mat(PALETTE.wood));
  wall.position.set(0, 1.08, 0.0);
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  // Corner timber posts
  for (const sx of [-1.32, 1.32]) {
    for (const sz of [-0.98, 0.98]) {
      const post = new THREE.Mesh(rbox(0.18, 1.9, 0.18, 0.03), mat(PALETTE.woodDeep));
      post.position.set(sx, 1.08, sz);
      post.castShadow = true;
      g.add(post);
    }
  }

  // Gabled pitched roof (two sloped panels + ridge beam)
  const roofCol = PALETTE.earthDeep;
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(rbox(1.88, 0.16, 2.55, 0.04), mat(roofCol));
    panel.position.set(side * 0.82, 2.42, 0.0);
    panel.rotation.z = -side * 0.56;
    panel.castShadow = true;
    panel.receiveShadow = true;
    g.add(panel);
  }
  const gable = new THREE.Mesh(
    new THREE.ConeGeometry(1.42, 1.05, 4),
    mat(PALETTE.cream)
  );
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(1.36, 0.95, 1.05);
  gable.position.set(0, 2.42, 0.0);
  gable.castShadow = true;
  g.add(gable);

  const ridge = new THREE.Mesh(rbox(0.22, 0.18, 2.62, 0.04), mat(PALETTE.woodDeep));
  ridge.position.set(0, 2.94, 0.0);
  ridge.castShadow = true;
  g.add(ridge);

  // Front doorway (+z): frame, interior glow (z = 1.14), door pivot (z = 1.24)
  for (const sx of [-0.5, 0.5]) {
    const jamb = new THREE.Mesh(rbox(0.16, 1.38, 0.24, 0.03), mat(PALETTE.cream));
    jamb.position.set(sx, 0.84, 1.16);
    jamb.castShadow = true;
    g.add(jamb);
  }
  const lintel = new THREE.Mesh(rbox(1.22, 0.18, 0.28, 0.04), mat(PALETTE.cream));
  lintel.position.set(0, 1.56, 1.18);
  lintel.castShadow = true;
  g.add(lintel);

  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 1.32),
    new THREE.MeshBasicMaterial({ color: '#ffe3ad' })
  );
  doorGlow.position.set(0, 0.82, 1.14);
  g.add(doorGlow);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.42, 0.16, 1.24);
  const doorMesh = new THREE.Mesh(rbox(0.84, 1.32, 0.07, 0.02), mat(PALETTE.woodDark));
  doorMesh.position.set(0.42, 0.66, 0);
  doorMesh.castShadow = true;
  doorPivot.add(doorMesh);

  const doorWin = new THREE.Mesh(
    rbox(0.32, 0.32, 0.03, 0.02),
    mat(PALETTE.cream, { roughness: 0.4 })
  );
  doorWin.position.set(0.42, 0.96, 0.045);
  doorPivot.add(doorWin);

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    mat('#f2c96d', { roughness: 0.35 })
  );
  knob.position.set(0.72, 0.64, 0.055);
  doorPivot.add(knob);
  g.add(doorPivot);
  doors.register(def.lotId, doorPivot, -1.42);

  // Front doorstep
  const step = new THREE.Mesh(rbox(1.26, 0.16, 0.64, 0.04), mat(PALETTE.stone));
  step.position.set(0, 0.06, 1.48);
  step.receiveShadow = true;
  g.add(step);

  // Side windows (glow at night)
  for (const side of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(side * 1.4, 1.18, 0.0);
    wg.rotation.y = (side * Math.PI) / 2;

    const frame = new THREE.Mesh(rbox(0.72, 0.62, 0.08, 0.02), mat(PALETTE.woodDeep));
    wg.add(frame);

    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.46),
      new THREE.MeshPhysicalMaterial({
        color: '#f2dfb8',
        emissive: '#ffd285',
        emissiveIntensity: 0.06,
        roughness: 0.35,
      })
    );
    glass.position.z = 0.045;
    wg.add(glass);
    windowMeshes.push(glass);

    const barV = new THREE.Mesh(rbox(0.045, 0.48, 0.04, 0.01), mat(PALETTE.cream));
    const barH = new THREE.Mesh(rbox(0.58, 0.045, 0.04, 0.01), mat(PALETTE.cream));
    barV.position.z = 0.055;
    barH.position.z = 0.055;
    wg.add(barV, barH);
    g.add(wg);
  }

  // Workshop props beside the house (>= 0.8 away from door path)
  // 1. Coral toolbox on right front
  const toolbox = new THREE.Mesh(rbox(0.52, 0.32, 0.3, 0.04), mat(PALETTE.accent));
  toolbox.position.set(1.18, 0.32, 1.18);
  toolbox.rotation.y = -0.25;
  toolbox.castShadow = true;
  g.add(toolbox);

  const tbHandle = new THREE.Mesh(rbox(0.24, 0.08, 0.05, 0.02), mat(PALETTE.woodDeep));
  tbHandle.position.set(1.18, 0.52, 1.18);
  tbHandle.rotation.y = -0.25;
  g.add(tbHandle);

  // 2. Leaning wooden ladder on left front wall
  const ladder = new THREE.Group();
  ladder.position.set(-1.12, 0.16, 1.14);
  ladder.rotation.x = -0.18;
  for (const lx of [-0.18, 0.18]) {
    const rail = new THREE.Mesh(rbox(0.06, 1.35, 0.06, 0.02), mat(PALETTE.woodDark));
    rail.position.set(lx, 0.65, 0);
    rail.castShadow = true;
    ladder.add(rail);
  }
  for (let i = 0; i < 4; i++) {
    const rung = new THREE.Mesh(rbox(0.38, 0.05, 0.05, 0.01), mat(PALETTE.wood));
    rung.position.set(0, 0.25 + i * 0.28, 0);
    ladder.add(rung);
  }
  g.add(ladder);

  g.add(contactShadow(2.2, 0.25));

  return { group: g, windowMeshes, update() {} };
}

function buildLedgerHouse(def, lot, doors) {
  const g = new THREE.Group();
  const windowMeshes = [];

  // Stone base sunk 0.15 into ground
  const base = new THREE.Mesh(rbox(3.25, 0.36, 2.65, 0.08), mat(PALETTE.stone));
  base.position.set(0, 0.02, -0.05);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Cream stucco body (front face at z = 1.05, safely behind doorGlow 1.14 & door 1.24)
  const wall = new THREE.Mesh(rbox(2.8, 1.92, 2.1, 0.08), mat(PALETTE.cream));
  wall.position.set(0, 1.12, 0.0);
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  // Sage-green hipped roof
  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(2.15, 1.18, 4),
    mat(PALETTE.pine)
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.12, 0.9, 0.92);
  roof.position.set(0, 2.58, 0.0);
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Roof eaves trim
  const eaves = new THREE.Mesh(rbox(3.12, 0.14, 2.42, 0.04), mat(PALETTE.woodDark));
  eaves.position.set(0, 2.08, 0.0);
  eaves.castShadow = true;
  g.add(eaves);

  // Front doorway (+z) with sage-green awning
  for (const sx of [-0.5, 0.5]) {
    const jamb = new THREE.Mesh(rbox(0.16, 1.38, 0.24, 0.03), mat(PALETTE.stone));
    jamb.position.set(sx, 0.84, 1.16);
    jamb.castShadow = true;
    g.add(jamb);
  }

  const awning = new THREE.Mesh(rbox(1.36, 0.18, 0.58, 0.06), mat(PALETTE.pineLight));
  awning.position.set(0, 1.62, 1.34);
  awning.rotation.x = 0.22;
  awning.castShadow = true;
  g.add(awning);

  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 1.32),
    new THREE.MeshBasicMaterial({ color: '#ffe3ad' })
  );
  doorGlow.position.set(0, 0.82, 1.14);
  g.add(doorGlow);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.42, 0.16, 1.24);
  const doorMesh = new THREE.Mesh(rbox(0.84, 1.32, 0.07, 0.02), mat(PALETTE.woodDark));
  doorMesh.position.set(0.42, 0.66, 0);
  doorMesh.castShadow = true;
  doorPivot.add(doorMesh);

  const doorWin = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 14),
    mat(PALETTE.cream, { roughness: 0.4 })
  );
  doorWin.position.set(0.42, 0.94, 0.045);
  doorPivot.add(doorWin);

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    mat('#f2c96d', { roughness: 0.35 })
  );
  knob.position.set(0.72, 0.64, 0.055);
  doorPivot.add(knob);
  g.add(doorPivot);
  doors.register(def.lotId, doorPivot, -1.42);

  // Front doorstep
  const step = new THREE.Mesh(rbox(1.26, 0.16, 0.64, 0.04), mat(PALETTE.stone));
  step.position.set(0, 0.06, 1.48);
  step.receiveShadow = true;
  g.add(step);

  // Side windows
  for (const side of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(side * 1.42, 1.18, 0.0);
    wg.rotation.y = (side * Math.PI) / 2;

    const frame = new THREE.Mesh(rbox(0.74, 0.66, 0.08, 0.02), mat(PALETTE.woodDeep));
    wg.add(frame);

    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.5),
      new THREE.MeshPhysicalMaterial({
        color: '#f2dfb8',
        emissive: '#ffd285',
        emissiveIntensity: 0.06,
        roughness: 0.35,
      })
    );
    glass.position.z = 0.045;
    wg.add(glass);
    windowMeshes.push(glass);
    g.add(wg);
  }

  // Coral mailbox on left front & ledger notice board on right front (>= 0.8 from door path)
  const post = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.06, 0.72, 8),
    mat(PALETTE.woodDeep)
  );
  post.position.set(-1.18, 0.44, 1.24);
  post.castShadow = true;
  g.add(post);

  const mailbox = new THREE.Mesh(rbox(0.32, 0.24, 0.38, 0.08), mat(PALETTE.accent));
  mailbox.position.set(-1.18, 0.84, 1.24);
  mailbox.castShadow = true;
  g.add(mailbox);

  const boardPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.68, 8),
    mat(PALETTE.woodDeep)
  );
  boardPost.position.set(1.18, 0.42, 1.24);
  g.add(boardPost);

  const board = new THREE.Mesh(rbox(0.56, 0.42, 0.08, 0.02), mat(PALETTE.wood));
  board.position.set(1.18, 0.82, 1.24);
  board.rotation.y = -0.25;
  board.castShadow = true;
  g.add(board);

  g.add(contactShadow(2.25, 0.25));

  return { group: g, windowMeshes, update() {} };
}

function buildFilterHouse(def, lot, doors) {
  const g = new THREE.Group();
  const windowMeshes = [];
  const roofBlue = PALETTE.seaDeep;
  const trimBlue = PALETTE.seaMid;

  // Stone base sunk 0.15 into ground
  const base = new THREE.Mesh(rbox(3.2, 0.36, 2.6, 0.08), mat(PALETTE.stone));
  base.position.set(0, 0.02, -0.05);
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Cream white walls (front face at z = 1.05)
  const wall = new THREE.Mesh(rbox(2.75, 1.88, 2.1, 0.08), mat(PALETTE.cream));
  wall.position.set(0, 1.1, 0.0);
  wall.castShadow = true;
  wall.receiveShadow = true;
  g.add(wall);

  // Deep sea-blue pitched roof
  for (const side of [-1, 1]) {
    const panel = new THREE.Mesh(rbox(1.86, 0.16, 2.52, 0.04), mat(roofBlue));
    panel.position.set(side * 0.8, 2.42, 0.0);
    panel.rotation.z = -side * 0.56;
    panel.castShadow = true;
    panel.receiveShadow = true;
    g.add(panel);
  }
  const gable = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.02, 4), mat(PALETTE.cream));
  gable.rotation.y = Math.PI / 4;
  gable.scale.set(1.34, 0.95, 1.04);
  gable.position.set(0, 2.42, 0.0);
  gable.castShadow = true;
  g.add(gable);

  const ridge = new THREE.Mesh(rbox(0.2, 0.16, 2.58, 0.04), mat(trimBlue));
  ridge.position.set(0, 2.94, 0.0);
  ridge.castShadow = true;
  g.add(ridge);

  // Cute water droplet finial on roof front
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mat(PALETTE.seaShallow));
  drop.scale.set(0.85, 1.25, 0.85);
  drop.position.set(0, 3.18, 0.85);
  drop.castShadow = true;
  g.add(drop);

  // Front doorway (+z)
  for (const sx of [-0.5, 0.5]) {
    const jamb = new THREE.Mesh(rbox(0.16, 1.38, 0.24, 0.03), mat(trimBlue));
    jamb.position.set(sx, 0.84, 1.16);
    jamb.castShadow = true;
    g.add(jamb);
  }
  const lintel = new THREE.Mesh(rbox(1.22, 0.18, 0.28, 0.04), mat(trimBlue));
  lintel.position.set(0, 1.56, 1.18);
  lintel.castShadow = true;
  g.add(lintel);

  const doorGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 1.32),
    new THREE.MeshBasicMaterial({ color: '#ffe3ad' })
  );
  doorGlow.position.set(0, 0.82, 1.14);
  g.add(doorGlow);

  const doorPivot = new THREE.Group();
  doorPivot.position.set(-0.42, 0.16, 1.24);
  const doorMesh = new THREE.Mesh(rbox(0.84, 1.32, 0.07, 0.02), mat(roofBlue));
  doorMesh.position.set(0.42, 0.66, 0);
  doorMesh.castShadow = true;
  doorPivot.add(doorMesh);

  const doorWin = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 14),
    mat(PALETTE.cream, { roughness: 0.4 })
  );
  doorWin.position.set(0.42, 0.94, 0.045);
  doorPivot.add(doorWin);

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 10, 8),
    mat('#f2c96d', { roughness: 0.35 })
  );
  knob.position.set(0.72, 0.64, 0.055);
  doorPivot.add(knob);
  g.add(doorPivot);
  doors.register(def.lotId, doorPivot, -1.42);

  // Front doorstep
  const step = new THREE.Mesh(rbox(1.26, 0.16, 0.64, 0.04), mat(PALETTE.stone));
  step.position.set(0, 0.06, 1.48);
  step.receiveShadow = true;
  g.add(step);

  // Side windows
  for (const side of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(side * 1.4, 1.18, 0.0);
    wg.rotation.y = (side * Math.PI) / 2;

    const frame = new THREE.Mesh(rbox(0.72, 0.62, 0.08, 0.02), mat(roofBlue));
    wg.add(frame);

    const glass = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.46),
      new THREE.MeshPhysicalMaterial({
        color: '#f2dfb8',
        emissive: '#ffd285',
        emissiveIntensity: 0.06,
        roughness: 0.35,
      })
    );
    glass.position.z = 0.045;
    wg.add(glass);
    windowMeshes.push(glass);
    g.add(wg);
  }

  // Filter cartridges on right front & water jug on left front (>= 0.8 from door path)
  for (let i = 0; i < 2; i++) {
    const cart = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.52, 12),
      mat(PALETTE.cream)
    );
    cart.position.set(1.12 + i * 0.28, 0.42, 1.2);
    cart.castShadow = true;
    g.add(cart);

    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.12, 0.08, 12),
      mat(trimBlue)
    );
    cap.position.set(1.12 + i * 0.28, 0.7, 1.2);
    g.add(cap);
  }

  const jugStand = new THREE.Mesh(rbox(0.46, 0.26, 0.46, 0.04), mat(PALETTE.wood));
  jugStand.position.set(-1.18, 0.28, 1.2);
  jugStand.castShadow = true;
  g.add(jugStand);

  const jug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.18, 0.46, 14),
    mat(PALETTE.seaShallow, { roughness: 0.25 })
  );
  jug.position.set(-1.18, 0.64, 1.2);
  jug.castShadow = true;
  g.add(jug);

  g.add(contactShadow(2.2, 0.25));

  return { group: g, windowMeshes, update() {} };
}

export const BUILDERS = {
  teapot: buildTeapotHouse,
  workshop: buildWorkshopHouse,
  ledger: buildLedgerHouse,
  filter: buildFilterHouse,
};

function buildVacantLot() {
  const g = new THREE.Group();
  const corners = [
    [-1.4, -1.2],
    [1.4, -1.2],
    [-1.4, 1.2],
    [1.4, 1.2],
  ];
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 0.55, 8),
      mat(PALETTE.woodDark)
    );
    post.position.set(cx, 0.2, cz);
    post.castShadow = true;
    g.add(post);
  }

  // Signboard in center-back
  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.08, 1.05, 8),
    mat(PALETTE.woodDeep)
  );
  signPost.position.set(0, 0.44, -0.35);
  signPost.castShadow = true;
  g.add(signPost);

  const board = new THREE.Mesh(rbox(1.1, 0.66, 0.1, 0.04), mat(PALETTE.wood));
  board.position.set(0, 0.88, -0.3);
  board.castShadow = true;
  g.add(board);

  const paper = new THREE.Mesh(rbox(0.86, 0.44, 0.03, 0.02), mat(PALETTE.cream));
  paper.position.set(0, 0.88, -0.24);
  g.add(paper);

  return { group: g, windowMeshes: [], update() {} };
}

function buildBuildingSite() {
  const g = new THREE.Group();
  const posts = [
    [-1.3, -1.0],
    [1.3, -1.0],
    [-1.3, 1.0],
    [1.3, 1.0],
  ];
  for (const [px, pz] of posts) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 2.0, 8),
      mat(PALETTE.woodDark)
    );
    pole.position.set(px, 0.92, pz);
    pole.castShadow = true;
    g.add(pole);
  }

  const roofFrame = new THREE.Mesh(rbox(2.8, 0.12, 2.2, 0.04), mat(PALETTE.wood));
  roofFrame.position.set(0, 1.88, 0);
  roofFrame.castShadow = true;
  g.add(roofFrame);

  const crate = new THREE.Mesh(rbox(0.65, 0.55, 0.65, 0.05), mat(PALETTE.wood));
  crate.position.set(0.55, 0.25, 0.35);
  crate.castShadow = true;
  g.add(crate);

  return { group: g, windowMeshes: [], update() {} };
}

function buildHollowTree() {
  const g = new THREE.Group();

  // Thick trunk (max front z = -0.08 + 1.08 = 1.00)
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 1.08, 2.7, 16),
    mat(PALETTE.trunkDark)
  );
  trunk.position.set(0, 1.2, -0.08);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Outer porch shell in same color as trunk (seamlessly joins trunk)
  const porchShape = makeArchedDoorShape(0.94, 1.26);
  const porch = new THREE.Mesh(
    new THREE.ExtrudeGeometry(porchShape, { depth: 0.42, bevelEnabled: false }),
    mat(PALETTE.trunkDark)
  );
  porch.position.set(0, 0.0, 0.72);
  porch.castShadow = true;
  g.add(porch);

  // Dark arched hollow opening ONLY on the front face (z = 1.145)
  const hollowShape = makeArchedDoorShape(0.74, 1.12);
  const hollow = new THREE.Mesh(
    new THREE.ShapeGeometry(hollowShape),
    mat('#261810', { roughness: 0.95 })
  );
  hollow.position.set(0, 0.0, 1.145);
  g.add(hollow);

  const archRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.41, 0.09, 10, 18, Math.PI),
    mat(PALETTE.trunk)
  );
  archRim.position.set(0, 0.76, 1.14);
  archRim.castShadow = true;
  g.add(archRim);

  for (const sx of [-0.41, 0.41]) {
    const sideBark = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.11, 0.78, 8),
      mat(PALETTE.trunk)
    );
    sideBark.position.set(sx, 0.38, 1.14);
    g.add(sideBark);
  }

  // Cohesive two-tier ancient tree canopy (no awkward sideways clipping)
  const lowerCanopy = new THREE.Mesh(
    lumpy(1.82, 2, 0.13, 71),
    mat(PALETTE.leafDeep)
  );
  lowerCanopy.scale.set(1.12, 0.78, 1.06);
  lowerCanopy.position.set(0, 3.05, -0.05);
  lowerCanopy.castShadow = true;
  lowerCanopy.receiveShadow = true;
  g.add(lowerCanopy);

  const upperCanopy = new THREE.Mesh(
    lumpy(1.26, 2, 0.12, 72),
    mat(PALETTE.leaf)
  );
  upperCanopy.scale.set(1.06, 0.82, 1.02);
  upperCanopy.position.set(0, 3.92, -0.05);
  upperCanopy.castShadow = true;
  g.add(upperCanopy);

  g.add(contactShadow(1.85, 0.28));

  return { group: g, windowMeshes: [], update() {} };
}

export function createBuildings(scene, doors) {
  const entries = [];
  const hitTargets = [];
  const windowMeshes = [];

  const allDefs = [
    ...HOUSES.map((h) => ({ def: h, site: LOTS[h.lotId] })),
    { def: HOLLOW, site: HOLLOW_SITE },
  ];

  for (const { def, site } of allDefs) {
    let built;
    if (def.lotId === 'hollow') {
      built = buildHollowTree();
    } else if (def.status === 'vacant') {
      built = buildVacantLot();
    } else if (def.status === 'building') {
      built = buildBuildingSite();
    } else if (def.builder && BUILDERS[def.builder]) {
      built = BUILDERS[def.builder](def, site, doors);
    } else {
      built = buildVacantLot();
    }

    const y = heightAt(site.x, site.z);
    built.group.position.set(site.x, y, site.z);
    built.group.rotation.y = site.rotY;

    // Tag all meshes for raycasting
    built.group.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.siteId = def.lotId;
        hitTargets.push(obj);
      }
    });

    scene.add(built.group);
    addObstacle(site.x, site.z, def.status === 'vacant' ? 1.5 : 2.15);

    if (built.windowMeshes) {
      windowMeshes.push(...built.windowMeshes);
    }

    // Compute world-space door position & outward normal
    const doorLocal = new THREE.Vector3(0, 0.8, 1.55);
    const dirLocal = new THREE.Vector3(0, 0, 1);
    built.group.updateMatrixWorld(true);
    const doorWorld = doorLocal.applyMatrix4(built.group.matrixWorld);
    const doorDir = dirLocal.applyAxisAngle(new THREE.Vector3(0, 1, 0), site.rotY).normalize();

    entries.push({
      def,
      site,
      group: built.group,
      doorWorld,
      doorDir,
      focusCenter: new THREE.Vector3(site.x, y + 1.45, site.z),
      update: built.update,
    });
  }

  return {
    entries,
    hitTargets,
    windowMeshes,
    findByLotId(id) {
      return entries.find((e) => e.def.lotId === id);
    },
    findBySlug(slug) {
      return entries.find((e) => e.def.slug === slug);
    },
    update(t) {
      for (const e of entries) e.update(t);
    },
  };
}
