import { clamp, fbm2, lerp, smoothstep } from './kit.js';

export const ISLAND_RADIUS = 25;
export const SEA_BED = -3.4;

export const LEVELS = {
  beach: 0.45,
  main: 1.5,
  high: 3.2,
  summit: 4.9,
};

// 5 塊屋地：0 右邊水邊、1 高台中央、2 高台左邊（島主）、3 左前方、4 高台右邊
export const LOTS = [
  { id: 0, x: 14.4, z: 2.2, level: LEVELS.main, rotY: -0.45, front: [12.4, 4.4], r: 2.9 },
  { id: 1, x: 0.0, z: -7.6, level: LEVELS.high, rotY: 0.0, front: [0.0, -4.5], r: 2.9 },
  { id: 2, x: -8.6, z: -7.0, level: LEVELS.high, rotY: 0.25, front: [-7.8, -4.0], r: 2.9 },
  { id: 3, x: -11.2, z: 9.8, level: LEVELS.main, rotY: 0.42, front: [-9.9, 12.6], r: 2.9 },
  { id: 4, x: 8.6, z: -7.4, level: LEVELS.high, rotY: -0.22, front: [7.9, -4.4], r: 2.9 },
];

// 樹洞在池塘後面
export const HOLLOW_SITE = {
  id: 'hollow',
  x: -13.2,
  z: -1.4,
  level: LEVELS.main,
  rotY: 0.4,
  front: [-11.8, 1.0],
  r: 2.6,
};

export const SITES = [...LOTS, HOLLOW_SITE];

export const PLAZA = { x: 0.0, z: 3.0, r: 4.0 };
export const POND = { x: -9.5, z: 2.6, rx: 3.1, rz: 2.3 };
export const LIGHTHOUSE = { x: 0.4, z: -14.2, r: 1.55 };

export const FIELDS = [
  { id: 'corn', label: '玉米田', x: 9.2, z: 0.4, w: 3.8, d: 2.8, fruitColor: '#f5cb5c' },
  { id: 'tomato', label: '番茄田', x: 9.2, z: 4.6, w: 3.8, d: 2.8, fruitColor: '#e5594b' },
];

export const BENCHES = [
  { id: 'cape', x: -4.2, z: 15.6, rotY: 0.1, r: 1.2 },
  { id: 'beach-view', x: 4.6, z: 9.6, rotY: 0.45, r: 1.2 },
  { id: 'summit', x: 3.1, z: -13.6, rotY: -0.45, r: 1.2 },
  { id: 'plaza', x: -4.3, z: 4.6, rotY: 1.1, r: 1.2 },
];

export const DOCK = {
  startX: 11.4,
  startZ: 16.2,
  dirX: Math.sin(0.62),
  dirZ: Math.cos(0.62),
  length: 7.4,
  width: 2.2,
  y: 1.22,
};

// 階梯定義：從 (x0, z0, h0) 到 (x1, z1, h1)
export const STAIRS = [
  {
    id: 'main-to-high',
    type: 'stone',
    x0: -3.8,
    z0: -0.4,
    h0: LEVELS.main,
    x1: -3.8,
    z1: -3.6,
    h1: LEVELS.high,
    width: 2.2,
    steps: 6,
  },
  {
    id: 'high-to-summit',
    type: 'stone',
    x0: -2.8,
    z0: -10.4,
    h0: LEVELS.high,
    x1: -2.8,
    z1: -13.4,
    h1: LEVELS.summit,
    width: 2.0,
    steps: 6,
  },
  {
    id: 'main-to-beach',
    type: 'wood',
    x0: 6.4,
    z0: 11.2,
    h0: LEVELS.main,
    x1: 8.4,
    z1: 14.0,
    h1: LEVELS.beach,
    width: 2.2,
    steps: 5,
  },
];

// 小路折線
export const PATHS = [
  // 廣場往左右、前後主幹道
  [[-4.0, 3.0], [-7.2, 3.0]],
  [[4.0, 3.0], [6.8, 3.0], [6.8, 0.4]],
  [[6.8, 3.0], [6.8, 4.6]],
  [[0.0, 7.0], [0.0, 12.2], [-4.2, 15.6]],
  [[0.0, 12.2], [4.6, 10.6], [6.4, 11.2]],
  // 往左前屋地 (Lot 3) 與右邊水邊屋地 (Lot 0)
  [[-4.2, 15.6], [-8.0, 14.2], [-9.9, 12.6]],
  [[11.2, 4.6], [12.4, 4.4]],
  // 往樹洞
  [[-7.2, 3.0], [-9.2, 1.2], [-11.8, 1.0]],
  // 主台地往石階 1
  [[-1.8, -0.4], [-3.8, -0.4]],
  [[0.0, -0.8], [-3.8, -0.4]],
  // 高台小路：石階 1 上方連到 Lot 2、Lot 1、Lot 4 與石階 2
  [[-3.8, -3.6], [-7.8, -4.0]],
  [[-3.8, -3.6], [0.0, -4.5], [7.9, -4.4]],
  [[-3.8, -3.6], [-2.8, -7.2], [-2.8, -10.4]],
  // 山頂小路：石階 2 上方連到燈塔與山頂長椅
  [[-2.8, -13.4], [0.4, -13.2], [3.1, -13.6]],
];

export const OBSTACLES = [];
export function addObstacle(x, z, r) {
  OBSTACLES.push({ x, z, r });
}

export function coastR(theta) {
  return (
    23.6 +
    1.35 * Math.sin(theta * 2 + 0.4) +
    0.95 * Math.cos(theta * 3 - 0.8) +
    0.55 * Math.sin(theta * 5 + 1.2)
  );
}

function stairProjection(x, z, s) {
  const dx = s.x1 - s.x0;
  const dz = s.z1 - s.z0;
  const lenSq = dx * dx + dz * dz;
  const len = Math.sqrt(lenSq);
  const t = ((x - s.x0) * dx + (z - s.z0) * dz) / lenSq;
  const perp = Math.abs((x - s.x0) * dz - (z - s.z0) * dx) / len;
  return { t, perp, len };
}

function smax(a, b, k = 1.8) {
  const h = clamp(0.5 + 0.5 * (a - b) / k, 0, 1);
  return lerp(b, a, h) + k * h * (1 - h);
}

export function layersAt(x, z) {
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const cr = coastR(theta);

  // 1. 島嶼輪廓與沙灘高度 (0.45)
  const islandMask = 1 - smoothstep(cr - 2.6, cr + 2.8, r);
  let h = lerp(SEA_BED, LEVELS.beach, islandMask);

  // 2. 主台地 (1.5)：在右前方留出較寬的沙灘區，斜坡過渡寬而平順
  const beachCarve =
    Math.exp(-((x - 9.5) ** 2 / 64 + (z - 15.5) ** 2 / 38));
  const mainEdge = cr - 3.2 - beachCarve * 7.2;
  const mainMask = smoothstep(mainEdge - 2.4, mainEdge - 0.1, r);
  h = lerp(h, LEVELS.main, 1 - mainMask);

  // 3. 後方高台 (3.2)：平滑弧形前緣，外緣離海岸留安全距離
  const frontCurve = z + 2.1 + 0.012 * x * x;
  const highRadial = Math.hypot(x * 0.72, z + 9.4) - 11.4;
  const highCoastSafe = r - (cr - 4.2);
  const highEdge = smax(smax(frontCurve, highRadial, 1.8), highCoastSafe, 1.6);
  const highMask = 1 - smoothstep(-2.0, 0.4, highEdge);
  h = lerp(h, LEVELS.high, highMask);

  // 4. 山頂 (4.9)：位於高台後方中央，確保燈塔與山頂長椅底座完全平穩著地
  const summitR = Math.hypot((x - 0.8) * 0.88, (z + 14.4) * 1.12);
  const summitMask = 1 - smoothstep(3.8, 6.0, summitR);
  h = lerp(h, LEVELS.summit, summitMask);

  // 替山頂燈塔與長椅外緣補平（高台與山頂一起確保著地）
  const lhDist = Math.hypot(x - LIGHTHOUSE.x, z - LIGHTHOUSE.z);
  const lhFlat = 1 - smoothstep(LIGHTHOUSE.r + 0.4, LIGHTHOUSE.r + 1.4, lhDist);
  h = lerp(h, LEVELS.summit, lhFlat);

  const sb = BENCHES[2];
  const sbDist = Math.hypot(x - sb.x, z - sb.z);
  const sbFlat = 1 - smoothstep(sb.r + 0.4, sb.r + 1.2, sbDist);
  h = lerp(h, LEVELS.summit, sbFlat);

  // 5. 屋地與樹洞整平（明確依 site.level 決定高度）
  for (const site of SITES) {
    const d = Math.hypot(x - site.x, z - site.z);
    const flat = 1 - smoothstep(site.r - 0.5, site.r + 0.8, d);
    h = lerp(h, site.level, flat);
  }

  // 6. 池塘凹陷（第 1 階段先做出高低，第 2 階段加水）
  const pondNorm = Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz);
  if (pondNorm < 1.35) {
    const dip = 1 - smoothstep(0.35, 1.25, pondNorm);
    h = lerp(h, 0.62, dip);
  }

  // 7. 輕微自然起伏（避開屋地、廣場、田、池塘、山頂設施與海岸外）
  if (islandMask > 0.25) {
    const n = fbm2(x * 0.11, z * 0.11, 2) * 0.08;
    h += n * smoothstep(0.25, 0.9, islandMask) * (1 - lhFlat) * (1 - sbFlat);
  }

  return h;
}

export function groundAt(x, z) {
  let h = layersAt(x, z);

  for (const s of STAIRS) {
    const { t, perp } = stairProjection(x, z, s);
    if (t >= -0.25 && t <= 1.25 && perp <= s.width * 0.5 + 1.1) {
      const alongMask = smoothstep(-0.22, 0.05, t) * (1 - smoothstep(0.95, 1.22, t));
      const sideMask = 1 - smoothstep(s.width * 0.5, s.width * 0.5 + 0.95, perp);
      const rampH = lerp(s.h0, s.h1, clamp(t, 0, 1));
      h = lerp(h, rampH, alongMask * sideMask);
    }
  }

  return h;
}

export function dockAt(x, z) {
  const dx = x - DOCK.startX;
  const dz = z - DOCK.startZ;
  const along = dx * DOCK.dirX + dz * DOCK.dirZ;
  const perp = Math.abs(-dx * DOCK.dirZ + dz * DOCK.dirX);
  if (along >= -0.2 && along <= DOCK.length + 0.1 && perp <= DOCK.width * 0.5 + 0.1) {
    return DOCK.y;
  }
  return null;
}

export function heightAt(x, z) {
  const dockH = dockAt(x, z);
  if (dockH !== null) return dockH;

  let h = groundAt(x, z);
  for (const s of STAIRS) {
    const { t, perp } = stairProjection(x, z, s);
    if (t >= 0 && t <= 1 && perp <= s.width * 0.5) {
      const stepIdx = Math.min(s.steps, Math.floor(clamp(t, 0, 0.9999) * s.steps) + 1);
      h = lerp(s.h0, s.h1, stepIdx / s.steps);
    }
  }
  return h;
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const lenSq = vx * vx + vz * vz;
  const t = lenSq > 0 ? clamp((wx * vx + wz * vz) / lenSq, 0, 1) : 0;
  return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
}

export function pathDistance(x, z) {
  let minD = Infinity;
  for (const poly of PATHS) {
    for (let i = 0; i < poly.length - 1; i++) {
      const d = distToSegment(x, z, poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1]);
      if (d < minD) minD = d;
    }
  }
  const plazaD = Math.hypot(x - PLAZA.x, z - PLAZA.z) - PLAZA.r;
  return Math.min(minD, Math.max(0, plazaD));
}

export function stairSlopeMask(x, z) {
  let m = 0;
  for (const s of STAIRS) {
    const { t, perp } = stairProjection(x, z, s);
    if (t >= -0.15 && t <= 1.15 && perp <= s.width * 0.5 + 0.9) {
      const a = smoothstep(-0.15, 0.05, t) * (1 - smoothstep(0.95, 1.15, t));
      const p = 1 - smoothstep(s.width * 0.5 - 0.1, s.width * 0.5 + 0.85, perp);
      m = Math.max(m, a * p);
    }
  }
  return m;
}

// 走路網節點（全部位於平地、階梯或碼頭上，避開斜坡與噴水池中央）
export const GRAPH_NODES = {
  // 廣場周圍 6 節點（半徑 ~2.9 繞開噴水池）
  plaza_n: [0.0, 0.2],
  plaza_ne: [2.6, 1.5],
  plaza_e: [3.0, 3.2],
  plaza_s: [0.0, 6.0],
  plaza_w: [-3.0, 3.0],
  plaza_nw: [-2.4, 1.2],

  // 左側池塘、樹洞與左前屋地 (Lot 3)
  pond_e: [-6.4, 2.8],
  hollow_front: [-11.4, 1.2],
  cape_path: [-4.2, 14.2],
  lot3_path: [-8.0, 14.0],
  lot3_front: [-9.9, 12.6],
  bench_plaza_stand: [-3.5, 4.8],
  bench_cape_stand: [-4.0, 14.6],

  // 右側農田與右邊屋地 (Lot 0)
  field_hub: [6.5, 2.8],
  field_corn: [6.8, 0.4],
  field_tomato: [6.8, 4.6],
  lot0_front: [12.4, 4.4],

  // 沙灘上方、木階與碼頭
  south_hub: [0.0, 11.8],
  bench_beach_stand: [4.2, 10.6],
  stair_beach_top: [6.2, 11.0],
  stair_beach_bot: [8.6, 14.3],
  beach_mid: [10.4, 15.4],
  dock_start: [11.6, 16.5],
  dock_end: [14.8, 20.8],

  // 石階 1（主台地 ↔ 高台）
  stair1_bot: [-3.8, -0.2],
  stair1_top: [-3.8, -3.8],

  // 高台：Lot 2（慢煮茶屋）、Lot 1、Lot 4
  lot2_front: [-7.8, -4.0],
  lot1_front: [0.0, -4.5],
  lot4_front: [7.9, -4.4],
  high_mid: [-2.8, -7.2],

  // 石階 2（高台 ↔ 山頂）與燈塔、山頂長椅（繞過燈塔前方，不穿過塔身）
  stair2_bot: [-2.8, -10.2],
  stair2_top: [-2.8, -13.4],
  summit_hub: [-0.6, -12.1],
  lighthouse_front: [0.4, -12.2],
  bench_summit_side: [2.3, -12.4],
  bench_summit_stand: [2.5, -13.6],
};

export const GRAPH_EDGES = [
  ['plaza_n', 'plaza_ne'],
  ['plaza_ne', 'plaza_e'],
  ['plaza_e', 'plaza_s'],
  ['plaza_s', 'bench_plaza_stand'],
  ['bench_plaza_stand', 'plaza_w'],
  ['plaza_w', 'plaza_nw'],
  ['plaza_nw', 'plaza_n'],

  ['plaza_w', 'pond_e'],
  ['pond_e', 'hollow_front'],
  ['plaza_e', 'field_hub'],
  ['field_hub', 'field_corn'],
  ['field_hub', 'field_tomato'],
  ['field_tomato', 'lot0_front'],
  ['field_corn', 'lot0_front'],

  ['plaza_s', 'south_hub'],
  ['south_hub', 'cape_path'],
  ['cape_path', 'bench_cape_stand'],
  ['cape_path', 'lot3_path'],
  ['lot3_path', 'lot3_front'],

  ['south_hub', 'bench_beach_stand'],
  ['bench_beach_stand', 'stair_beach_top'],
  ['stair_beach_top', 'stair_beach_bot'],
  ['stair_beach_bot', 'beach_mid'],
  ['beach_mid', 'dock_start'],
  ['dock_start', 'dock_end'],

  ['plaza_nw', 'stair1_bot'],
  ['plaza_n', 'stair1_bot'],
  ['stair1_bot', 'stair1_top'],
  ['stair1_top', 'lot2_front'],
  ['stair1_top', 'lot1_front'],
  ['lot1_front', 'lot4_front'],
  ['stair1_top', 'high_mid'],
  ['high_mid', 'lot1_front'],
  ['high_mid', 'stair2_bot'],
  ['stair2_bot', 'stair2_top'],
  ['stair2_top', 'summit_hub'],
  ['summit_hub', 'lighthouse_front'],
  ['lighthouse_front', 'bench_summit_side'],
  ['bench_summit_side', 'bench_summit_stand'],
];

export const POIS = {
  plaza: ['plaza_n', 'plaza_e', 'plaza_s', 'plaza_w'],
  field: ['field_corn', 'field_tomato'],
  beach: ['stair_beach_bot', 'beach_mid'],
  dock: ['dock_end'],
  lighthouse: ['lighthouse_front', 'summit_hub'],
  pond: ['pond_e'],
  benches: [
    { benchIndex: 0, standNode: 'bench_cape_stand' },
    { benchIndex: 1, standNode: 'bench_beach_stand' },
    { benchIndex: 2, standNode: 'bench_summit_stand' },
    { benchIndex: 3, standNode: 'bench_plaza_stand' },
  ],
};

// Build adjacency list once
const ADJ = new Map();
for (const key of Object.keys(GRAPH_NODES)) ADJ.set(key, []);
for (const [a, b] of GRAPH_EDGES) {
  ADJ.get(a)?.push(b);
  ADJ.get(b)?.push(a);
}

export function nearestNode(x, z) {
  let best = null;
  let bestD = Infinity;
  for (const [id, [nx, nz]] of Object.entries(GRAPH_NODES)) {
    const d = Math.hypot(x - nx, z - nz);
    if (d < bestD) {
      bestD = d;
      best = id;
    }
  }
  return best;
}

export function findPath(startId, goalId) {
  if (startId === goalId) return [GRAPH_NODES[goalId]];
  const open = new Set([startId]);
  const cameFrom = new Map();
  const gScore = new Map([[startId, 0]]);
  const fScore = new Map([
    [
      startId,
      Math.hypot(
        GRAPH_NODES[goalId][0] - GRAPH_NODES[startId][0],
        GRAPH_NODES[goalId][1] - GRAPH_NODES[startId][1]
      ),
    ],
  ]);

  while (open.size > 0) {
    let current = null;
    let bestF = Infinity;
    for (const id of open) {
      const f = fScore.get(id) ?? Infinity;
      if (f < bestF) {
        bestF = f;
        current = id;
      }
    }
    if (current === goalId) {
      const path = [];
      let curr = current;
      while (curr) {
        path.unshift(GRAPH_NODES[curr]);
        curr = cameFrom.get(curr);
      }
      return path;
    }
    open.delete(current);
    const [cx, cz] = GRAPH_NODES[current];
    for (const nb of ADJ.get(current) || []) {
      const [nx, nz] = GRAPH_NODES[nb];
      const tentativeG = (gScore.get(current) ?? Infinity) + Math.hypot(nx - cx, nz - cz);
      if (tentativeG < (gScore.get(nb) ?? Infinity)) {
        cameFrom.set(nb, current);
        gScore.set(nb, tentativeG);
        fScore.set(
          nb,
          tentativeG + Math.hypot(GRAPH_NODES[goalId][0] - nx, GRAPH_NODES[goalId][1] - nz)
        );
        open.add(nb);
      }
    }
  }
  return [GRAPH_NODES[goalId]];
}
