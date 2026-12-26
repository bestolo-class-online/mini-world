import * as THREE from 'three';
import { PALETTE } from './palette.js';
import { clamp, lerp, mat, rbox } from './kit.js';
import {
  BENCHES,
  DOCK,
  FIELDS,
  LIGHTHOUSE,
  PLAZA,
  POND,
  STAIRS,
  addObstacle,
  groundAt,
  heightAt,
} from './layout.js';

function createFountain(waterMeshes, fountainDrops) {
  const g = new THREE.Group();
  const y = heightAt(PLAZA.x, PLAZA.z);
  g.position.set(PLAZA.x, y, PLAZA.z);

  // Outer stone rim
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.65, 0.45, 24),
    mat(PALETTE.stone)
  );
  rim.position.y = 0.12;
  rim.castShadow = true;
  rim.receiveShadow = true;
  g.add(rim);

  // Water disc
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.seaShallow,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.85,
  });
  const water = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.36, 0.08, 22), waterMat);
  water.position.y = 0.34;
  water.userData.noBake = true;
  g.add(water);
  waterMeshes.push(water);

  // Center pillar & bowl
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.34, 0.95, 14),
    mat(PALETTE.stoneDeep)
  );
  pillar.position.y = 0.55;
  pillar.castShadow = true;
  g.add(pillar);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.25, 0.24, 16),
    mat(PALETTE.stone)
  );
  bowl.position.y = 0.98;
  bowl.castShadow = true;
  g.add(bowl);

  const upperWater = new THREE.Mesh(
    new THREE.CylinderGeometry(0.54, 0.54, 0.06, 16),
    waterMat
  );
  upperWater.position.y = 1.09;
  upperWater.userData.noBake = true;
  g.add(upperWater);
  waterMeshes.push(upperWater);

  // 4 falling water drops from upper bowl into lower pool
  const dropMat = new THREE.MeshBasicMaterial({
    color: PALETTE.seaShallow,
    transparent: true,
    opacity: 0.75,
  });
  for (let i = 0; i < 8; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), dropMat);
    drop.userData.noBake = true;
    drop.userData.angle = ((i % 4) / 4) * Math.PI * 2;
    drop.userData.phase = (i * 0.37) % 1;
    drop.userData.baseX = PLAZA.x;
    drop.userData.baseY = y;
    drop.userData.baseZ = PLAZA.z;
    g.add(drop);
    fountainDrops.push(drop);
  }

  const topKnob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), mat(PALETTE.cream));
  topKnob.position.y = 1.2;
  topKnob.castShadow = true;
  g.add(topKnob);

  addObstacle(PLAZA.x, PLAZA.z, 1.85);
  return g;
}

function createPondWater(waterMeshes) {
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: PALETTE.seaShallow,
    roughness: 0.18,
    metalness: 0.05,
    transparent: true,
    opacity: 0.82,
  });
  const geom = new THREE.CircleGeometry(1, 28);
  geom.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geom, waterMat);
  mesh.position.set(POND.x, 1.12, POND.z);
  mesh.scale.set(POND.rx * 0.92, 1, POND.rz * 0.92);
  mesh.userData.noBake = true;
  waterMeshes.push(mesh);
  return mesh;
}

function createFields() {
  const g = new THREE.Group();
  for (const f of FIELDS) {
    const baseY = heightAt(f.x, f.z);

    // Wooden border posts
    const postPositions = [
      [-f.w * 0.5, -f.d * 0.5],
      [f.w * 0.5, -f.d * 0.5],
      [-f.w * 0.5, f.d * 0.5],
      [f.w * 0.5, f.d * 0.5],
    ];
    for (const [px, pz] of postPositions) {
      const post = new THREE.Mesh(rbox(0.16, 0.55, 0.16, 0.04), mat(PALETTE.woodDark));
      post.position.set(f.x + px, baseY + 0.16, f.z + pz);
      post.castShadow = true;
      g.add(post);
    }

    // Crop rows (3 rows x 5 plants)
    const rows = 3;
    const cols = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cx = f.x + lerp(-f.w * 0.36, f.w * 0.36, c / (cols - 1));
        const cz = f.z + lerp(-f.d * 0.32, f.d * 0.32, r / (rows - 1));
        const cy = heightAt(cx, cz);

        if (f.id === 'corn') {
          const stalk = new THREE.Mesh(
            new THREE.CylinderGeometry(0.05, 0.07, 0.72, 6),
            mat(PALETTE.leafDeep)
          );
          stalk.position.set(cx, cy + 0.28, cz);
          stalk.castShadow = true;
          g.add(stalk);

          const cob = new THREE.Mesh(
            new THREE.CapsuleGeometry(0.06, 0.14, 4, 6),
            mat(f.fruitColor)
          );
          cob.position.set(cx + 0.06, cy + 0.42, cz);
          cob.rotation.z = -0.3;
          g.add(cob);
        } else {
          const bush = new THREE.Mesh(
            new THREE.SphereGeometry(0.22, 8, 7),
            mat(PALETTE.leafDeep)
          );
          bush.position.set(cx, cy + 0.18, cz);
          bush.castShadow = true;
          g.add(bush);

          const tom = new THREE.Mesh(
            new THREE.SphereGeometry(0.07, 6, 6),
            mat(f.fruitColor)
          );
          tom.position.set(cx + 0.1, cy + 0.26, cz + 0.12);
          g.add(tom);
        }
      }
    }
  }
  return g;
}

function createLighthouse() {
  const g = new THREE.Group();
  const y = groundAt(LIGHTHOUSE.x, LIGHTHOUSE.z);
  g.position.set(LIGHTHOUSE.x, y, LIGHTHOUSE.z);

  // Stone base sunk 0.15 into ground
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.32, 0.55, 16),
    mat(PALETTE.stone)
  );
  base.position.y = 0.12;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  // Alternating stripes
  const stripes = [
    { r1: 0.96, r2: 0.84, h: 0.85, y: 0.78, col: PALETTE.cream },
    { r1: 0.84, r2: 0.74, h: 0.75, y: 1.56, col: PALETTE.accent },
    { r1: 0.74, r2: 0.65, h: 0.75, y: 2.3, col: PALETTE.cream },
  ];
  for (const s of stripes) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(s.r2, s.r1, s.h, 16),
      mat(s.col)
    );
    seg.position.y = s.y;
    seg.castShadow = true;
    seg.receiveShadow = true;
    g.add(seg);
  }

  // Gallery ring
  const gallery = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.76, 0.18, 16),
    mat(PALETTE.stoneDeep)
  );
  gallery.position.y = 2.75;
  gallery.castShadow = true;
  g.add(gallery);

  // Lantern room
  const lanternMat = new THREE.MeshPhysicalMaterial({
    color: '#fff3c4',
    emissive: '#ffd580',
    emissiveIntensity: 0.15,
    roughness: 0.3,
  });
  const lantern = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.46, 0.56, 12),
    lanternMat
  );
  lantern.position.y = 3.12;
  lantern.userData.noBake = true;
  g.add(lantern);

  // Roof dome
  const dome = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.62, 14), mat(PALETTE.accent));
  dome.position.y = 3.68;
  dome.castShadow = true;
  g.add(dome);

  addObstacle(LIGHTHOUSE.x, LIGHTHOUSE.z, 1.35);
  return { group: g, lantern };
}

function createDock() {
  const g = new THREE.Group();
  const angle = Math.atan2(DOCK.dirX, DOCK.dirZ);
  g.position.set(DOCK.startX, DOCK.y, DOCK.startZ);
  g.rotation.y = angle;

  const plankCount = 11;
  const step = DOCK.length / plankCount;
  for (let i = 0; i < plankCount; i++) {
    const z = i * step + step * 0.5;
    const plank = new THREE.Mesh(
      rbox(DOCK.width, 0.12, step * 0.84, 0.03),
      mat(i % 2 === 0 ? PALETTE.wood : PALETTE.woodDark)
    );
    plank.position.set(0, -0.04, z);
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);
  }

  // Side beams
  for (const sx of [-DOCK.width * 0.42, DOCK.width * 0.42]) {
    const beam = new THREE.Mesh(
      rbox(0.14, 0.14, DOCK.length, 0.03),
      mat(PALETTE.woodDeep)
    );
    beam.position.set(sx, -0.14, DOCK.length * 0.5);
    g.add(beam);
  }

  // Pilings
  for (let i = 0; i <= 3; i++) {
    const z = (i / 3) * (DOCK.length - 0.4) + 0.2;
    for (const sx of [-DOCK.width * 0.45, DOCK.width * 0.45]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.12, 2.2, 8),
        mat(PALETTE.woodDeep)
      );
      post.position.set(sx, -0.65, z);
      post.castShadow = true;
      g.add(post);
    }
  }

  // Moored canoe beside the dock (pointed bow & stern)
  const boat = new THREE.Group();
  boat.position.set(2.3, -1.18, DOCK.length * 0.68);
  boat.rotation.y = 0.25;

  const canoeShape = new THREE.Shape();
  canoeShape.moveTo(0, 1.25);
  canoeShape.quadraticCurveTo(0.46, 0.45, 0.42, 0);
  canoeShape.quadraticCurveTo(0.46, -0.45, 0, -1.25);
  canoeShape.quadraticCurveTo(-0.46, -0.45, -0.42, 0);
  canoeShape.quadraticCurveTo(-0.46, 0.45, 0, 1.25);

  const hullGeom = new THREE.ExtrudeGeometry(canoeShape, {
    depth: 0.26,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.04,
    bevelSegments: 2,
  });
  hullGeom.rotateX(Math.PI / 2);
  const hull = new THREE.Mesh(hullGeom, mat(PALETTE.woodDark));
  hull.position.y = 0.14;
  hull.castShadow = true;
  boat.add(hull);

  const innerShape = new THREE.Shape();
  innerShape.moveTo(0, 0.98);
  innerShape.quadraticCurveTo(0.32, 0.35, 0.29, 0);
  innerShape.quadraticCurveTo(0.32, -0.35, 0, -0.98);
  innerShape.quadraticCurveTo(-0.32, -0.35, -0.29, 0);
  innerShape.quadraticCurveTo(-0.32, 0.35, 0, 0.98);

  const innerGeom = new THREE.ExtrudeGeometry(innerShape, { depth: 0.06, bevelEnabled: false });
  innerGeom.rotateX(Math.PI / 2);
  const inner = new THREE.Mesh(innerGeom, mat(PALETTE.woodDeep));
  inner.position.y = 0.21;
  boat.add(inner);

  for (const sz of [-0.36, 0.36]) {
    const thwart = new THREE.Mesh(rbox(0.54, 0.06, 0.18, 0.02), mat(PALETTE.wood));
    thwart.position.set(0, 0.22, sz);
    boat.add(thwart);
  }

  // Wooden paddle resting inside
  const paddleShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 1.4, 6),
    mat(PALETTE.wood)
  );
  paddleShaft.rotation.set(Math.PI / 2, 0, 0.22);
  paddleShaft.position.set(0.06, 0.26, 0);
  boat.add(paddleShaft);

  g.add(boat);

  return g;
}

function createBenches() {
  const g = new THREE.Group();
  for (const b of BENCHES) {
    const bg = new THREE.Group();
    const y = heightAt(b.x, b.z);
    bg.position.set(b.x, y, b.z);
    bg.rotation.y = b.rotY;

    // Seat (y = 0.42 above ground)
    const seat = new THREE.Mesh(rbox(1.36, 0.1, 0.52, 0.03), mat(PALETTE.wood));
    seat.position.set(0, 0.42, 0);
    seat.castShadow = true;
    seat.receiveShadow = true;
    bg.add(seat);

    // Backrest
    const back = new THREE.Mesh(rbox(1.36, 0.42, 0.09, 0.03), mat(PALETTE.woodDark));
    back.position.set(0, 0.72, -0.22);
    back.rotation.x = -0.12;
    back.castShadow = true;
    bg.add(back);

    // Legs sunk 0.16 into ground + vertical backrest posts
    for (const lx of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(rbox(0.12, 0.58, 0.44, 0.02), mat(PALETTE.woodDeep));
      leg.position.set(lx, 0.13, 0);
      leg.castShadow = true;
      bg.add(leg);

      const post = new THREE.Mesh(rbox(0.1, 0.5, 0.08, 0.02), mat(PALETTE.woodDeep));
      post.position.set(lx, 0.62, -0.27);
      post.rotation.x = -0.12;
      post.castShadow = true;
      bg.add(post);
    }

    addObstacle(b.x, b.z, 0.75);
    g.add(bg);
  }
  return g;
}

function createStairs() {
  const g = new THREE.Group();
  for (const s of STAIRS) {
    const dx = s.x1 - s.x0;
    const dz = s.z1 - s.z0;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const stepLen = len / s.steps;
    const stepCol = s.type === 'stone' ? PALETTE.stone : PALETTE.wood;
    const sideCol = s.type === 'stone' ? PALETTE.stoneDeep : PALETTE.woodDeep;

    for (let i = 0; i < s.steps; i++) {
      const t = (i + 0.5) / s.steps;
      const sx = lerp(s.x0, s.x1, t);
      const sz = lerp(s.z0, s.z1, t);
      const sy = lerp(s.h0, s.h1, (i + 1) / s.steps);

      const tread = new THREE.Mesh(
        rbox(s.width, 0.28, stepLen * 1.05, 0.04),
        mat(stepCol)
      );
      tread.position.set(sx, sy - 0.14, sz);
      tread.rotation.y = angle;
      tread.castShadow = true;
      tread.receiveShadow = true;
      g.add(tread);
    }

    // Wooden railings for beach stair
    if (s.type === 'wood') {
      const railGroup = new THREE.Group();
      railGroup.position.set(s.x0, s.h0, s.z0);
      railGroup.rotation.y = angle;
      const dh = s.h1 - s.h0;
      const slopeAngle = Math.atan2(-dh, len);
      const railLen = Math.hypot(len, dh);

      for (const rx of [-s.width * 0.52, s.width * 0.52]) {
        const rail = new THREE.Mesh(rbox(0.1, 0.1, railLen, 0.03), mat(sideCol));
        rail.position.set(rx, dh * 0.5 + 0.52, len * 0.5);
        rail.rotation.x = slopeAngle;
        rail.castShadow = true;
        railGroup.add(rail);

        for (const pz of [0.15, len - 0.15]) {
          const py = (pz / len) * dh;
          const post = new THREE.Mesh(rbox(0.12, 0.72, 0.12, 0.03), mat(sideCol));
          post.position.set(rx, py + 0.22, pz);
          post.castShadow = true;
          railGroup.add(post);
        }
      }
      g.add(railGroup);
    }
  }
  return g;
}

function createLamps() {
  const g = new THREE.Group();
  const bulbs = [];
  const positions = [
    [-3.2, 5.4],
    [3.2, 5.4],
    [-6.6, 2.2],
    [6.0, 2.0],
    [-0.9, 10.8],
    [5.2, 11.4],
    [-7.6, 12.6],
    [-5.4, -3.6],
    [3.8, -4.4],
    [-1.4, -12.6],
  ];

  for (const [x, z] of positions) {
    const y = heightAt(x, z);
    const lg = new THREE.Group();
    lg.position.set(x, y, z);

    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 1.75, 8),
      mat(PALETTE.woodDeep)
    );
    pole.position.y = 0.75;
    pole.castShadow = true;
    lg.add(pole);

    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.18, 8),
      mat(PALETTE.ink)
    );
    cap.position.y = 1.78;
    cap.castShadow = true;
    lg.add(cap);

    const bulbMat = new THREE.MeshPhysicalMaterial({
      color: '#fff4d6',
      emissive: '#ffbe6b',
      emissiveIntensity: 0.1,
      roughness: 0.35,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), bulbMat);
    bulb.position.y = 1.6;
    bulb.userData.noBake = true;
    lg.add(bulb);
    bulbs.push(bulb);

    addObstacle(x, z, 0.35);
    g.add(lg);
  }
  return { group: g, bulbs };
}

function createSignposts() {
  const g = new THREE.Group();
  const signs = [
    { x: 1.6, z: 8.8, rotY: 0.25 },
    { x: -5.4, z: -0.6, rotY: -0.35 },
  ];

  for (const s of signs) {
    const y = heightAt(s.x, s.z);
    const sg = new THREE.Group();
    sg.position.set(s.x, y, s.z);
    sg.rotation.y = s.rotY;

    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.07, 1.15, 7),
      mat(PALETTE.woodDeep)
    );
    post.position.y = 0.48;
    post.castShadow = true;
    sg.add(post);

    const board1 = new THREE.Mesh(rbox(0.56, 0.16, 0.06, 0.02), mat(PALETTE.wood));
    board1.position.set(0.1, 0.92, 0.04);
    board1.rotation.y = 0.2;
    board1.castShadow = true;
    sg.add(board1);

    const board2 = new THREE.Mesh(rbox(0.52, 0.16, 0.06, 0.02), mat(PALETTE.woodDark));
    board2.position.set(-0.08, 0.72, -0.03);
    board2.rotation.y = -0.35;
    board2.castShadow = true;
    sg.add(board2);

    addObstacle(s.x, s.z, 0.32);
    g.add(sg);
  }
  return g;
}

export function createProps() {
  const staticGroup = new THREE.Group();
  const dynamicGroup = new THREE.Group();
  const waterMeshes = [];
  const fountainDrops = [];

  staticGroup.add(createFountain(waterMeshes, fountainDrops));
  staticGroup.add(createFields());
  const lh = createLighthouse();
  staticGroup.add(lh.group);
  staticGroup.add(createDock());
  staticGroup.add(createBenches());
  staticGroup.add(createStairs());
  const lamps = createLamps();
  staticGroup.add(lamps.group);
  staticGroup.add(createSignposts());

  dynamicGroup.add(createPondWater(waterMeshes));

  return {
    staticGroup,
    dynamicGroup,
    waterMeshes,
    fountainDrops,
    lighthouseLantern: lh.lantern,
    lampBulbs: lamps.bulbs,
  };
}
