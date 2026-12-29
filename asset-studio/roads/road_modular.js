// road_modular.js: Modular PBR Roblox-scale road & sidewalk pieces (Z-up: x right, y depth, z up).
// Non-overlapping elevation convention (matches studio town.js):
//   Sidewalk top        : z = +0.12 (curb rises +0.12 above road surface)
//   Zebra / lane marks  : z = +0.012
//   Asphalt road top    : z =  0.00
//   Drain grates        : z = +0.006
// Standard road module size: width = 6.0m asphalt + 2 x 1.6m sidewalks = 9.2m total footprint.
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo, projBoxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

let cachedTex = null;
export function getRoadTextures() {
  if (cachedTex) return cachedTex;
  const R = mulberry32(404);

  // 1. Weathered Asphalt (Albedo sRGB + Bump + Roughness)
  const asphalt = (() => {
    const W = 512, H = 512;
    const cCol = makeCanvas(W, H), xCol = cCol.getContext('2d');
    const cBmp = makeCanvas(W, H), xBmp = cBmp.getContext('2d');
    const cRgh = makeCanvas(W, H), xRgh = cRgh.getContext('2d');

    xCol.fillStyle = '#383B43';
    xCol.fillRect(0, 0, W, H);
    xBmp.fillStyle = '#808080';
    xBmp.fillRect(0, 0, W, H);
    xRgh.fillStyle = '#D8D8D8';
    xRgh.fillRect(0, 0, W, H);

    // Subtle aggregate stone grain & tire wear tracks
    for (let i = 0; i < 6500; i++) {
      const gx = R() * W, gy = R() * H;
      const v = R();
      xCol.fillStyle = v > 0.7 ? 'rgba(130,136,148,0.22)' : v > 0.35 ? 'rgba(22,24,30,0.24)' : 'rgba(86,88,96,0.18)';
      xCol.fillRect(gx, gy, 2 + R() * 2.5, 2 + R() * 2.5);
      const bv = Math.floor(85 + R() * 95);
      xBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
      xBmp.fillRect(gx, gy, 2, 2);
    }
    // Subtle dark tire wear lanes
    for (const ty of [H * 0.27, H * 0.73]) {
      const g = xCol.createLinearGradient(0, ty - 42, 0, ty + 42);
      g.addColorStop(0, 'rgba(20,22,28,0)');
      g.addColorStop(0.5, 'rgba(20,22,28,0.18)');
      g.addColorStop(1, 'rgba(20,22,28,0)');
      xCol.fillStyle = g;
      xCol.fillRect(0, ty - 42, W, 84);
      // Slightly smoother (lower roughness) where tires polish asphalt
      const rg = xRgh.createLinearGradient(0, ty - 38, 0, ty + 38);
      rg.addColorStop(0, 'rgba(215,215,215,0)');
      rg.addColorStop(0.5, 'rgba(155,155,155,0.65)');
      rg.addColorStop(1, 'rgba(215,215,215,0)');
      xRgh.fillStyle = rg;
      xRgh.fillRect(0, ty - 38, W, 76);
    }

    return {
      map: toTex(cCol, { srgb: true }),
      bumpMap: toTex(cBmp, { srgb: false }),
      roughnessMap: toTex(cRgh, { srgb: false }),
    };
  })();

  // 2. Concrete Sidewalk Paving Slabs
  const sidewalk = (() => {
    const W = 512, H = 512, grid = 4, cell = W / grid;
    const cCol = makeCanvas(W, H), xCol = cCol.getContext('2d');
    const cBmp = makeCanvas(W, H), xBmp = cBmp.getContext('2d');
    xCol.fillStyle = '#999287';
    xCol.fillRect(0, 0, W, H);
    xBmp.fillStyle = '#383838';
    xBmp.fillRect(0, 0, W, H);

    for (let r = 0; r < grid; r++) {
      for (let c = 0; c < grid; c++) {
        const l = 0.72 + (R() - 0.5) * 0.06;
        const col = new THREE.Color().setHSL(0.1, 0.08, l);
        xCol.fillStyle = '#' + col.getHexString();
        xCol.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6);
        xBmp.fillStyle = '#D8D8D8';
        xBmp.fillRect(c * cell + 3, r * cell + 3, cell - 6, cell - 6);
        // Subtle concrete speckles
        for (let s = 0; s < 80; s++) {
          xCol.fillStyle = R() > 0.5 ? 'rgba(255,250,240,0.12)' : 'rgba(60,55,48,0.12)';
          xCol.fillRect(c * cell + 4 + R() * (cell - 8), r * cell + 4 + R() * (cell - 8), 3, 3);
        }
      }
    }
    return {
      map: toTex(cCol, { srgb: true }),
      bumpMap: toTex(cBmp, { srgb: false }),
    };
  })();

  // 3. Cast-iron Manhole Cover
  const manhole = (() => {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    x.fillStyle = '#3E434C';
    x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#585F6B';
    x.lineWidth = 10;
    x.beginPath(); x.arc(128, 128, 114, 0, PI * 2); x.stroke();
    x.lineWidth = 5;
    x.beginPath(); x.arc(128, 128, 84, 0, PI * 2); x.stroke();
    x.beginPath(); x.arc(128, 128, 44, 0, PI * 2); x.stroke();
    for (let a = 0; a < 12; a++) {
      const ang = (a / 12) * PI * 2;
      x.beginPath();
      x.moveTo(128 + Math.cos(ang) * 44, 128 + Math.sin(ang) * 44);
      x.lineTo(128 + Math.cos(ang) * 112, 128 + Math.sin(ang) * 112);
      x.stroke();
    }
    return toTex(c, { srgb: true, repeat: false });
  })();

  cachedTex = { asphalt, sidewalk, manhole };
  return cachedTex;
}

function makeRoadMats() {
  const t = getRoadTextures();
  const mAsphalt = new THREE.MeshStandardMaterial({
    map: t.asphalt.map,
    bumpMap: t.asphalt.bumpMap,
    bumpScale: 0.025,
    roughnessMap: t.asphalt.roughnessMap,
    roughness: 0.9,
    metalness: 0.02,
  });
  mAsphalt.userData.tile = 0.28;

  const mSidewalk = new THREE.MeshStandardMaterial({
    map: t.sidewalk.map,
    bumpMap: t.sidewalk.bumpMap,
    bumpScale: 0.018,
    roughness: 0.86,
    metalness: 0.02,
  });
  mSidewalk.userData.tile = 0.55;

  const mCurb = new THREE.MeshStandardMaterial({ color: '#BEB7AA', roughness: 0.88 });
  const mCurbBlack = new THREE.MeshStandardMaterial({ color: '#2F333A', roughness: 0.85 });
  const mCurbWhite = new THREE.MeshStandardMaterial({ color: '#ECE8DF', roughness: 0.8 });
  const mYellow = new THREE.MeshStandardMaterial({ color: '#E8BC4A', roughness: 0.72 });
  const mWhitePaint = new THREE.MeshStandardMaterial({ color: '#EFECE6', roughness: 0.75 });
  const mIron = new THREE.MeshStandardMaterial({ color: '#393E47', roughness: 0.48, metalness: 0.62 });
  const mManhole = new THREE.MeshStandardMaterial({ map: t.manhole, roughness: 0.5, metalness: 0.55 });

  return { mAsphalt, mSidewalk, mCurb, mCurbBlack, mCurbWhite, mYellow, mWhitePaint, mIron, mManhole };
}

function addBlock(parent, size, loc, mat, { bevel = 0.012, rotZ = 0, cast = false, receive = true } = {}) {
  const [w, d, h] = size;
  const g = mat.userData?.tile ? projBoxGeo(w, d, h, bevel, mat.userData.tile) : boxGeo(w, d, h, bevel);
  const m = new THREE.Mesh(g, mat);
  m.position.set(loc[0], loc[1], loc[2]);
  if (rotZ) m.rotation.z = rotZ;
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

// ---------------------------------------------------------------------------
// 1. Straight Modular Road Segment (runs along X, length default 10m)
// ---------------------------------------------------------------------------
export function buildRoadStraight({
  length = 10,
  roadW = 5.6,
  sidewalkW = 1.6,
  curbStripes = true,
  zebra = false,
  manhole = true,
  drains = true,
  speedBump = false,
} = {}) {
  const root = new THREE.Group();
  root.name = 'road_straight';
  const M = makeRoadMats();

  // Asphalt slab (top at z = 0)
  addBlock(root, [length, roadW, 0.08], [0, 0, -0.04], M.mAsphalt, { bevel: 0 });

  // Both Sidewalks + Iconic Indonesian/Roblox Black-White Striped Curbs
  const swH = 0.12;
  for (const sy of [-1, 1]) {
    const swY = sy * (roadW / 2 + sidewalkW / 2 + 0.16);
    addBlock(root, [length, sidewalkW, swH], [0, swY, swH / 2], M.mSidewalk, { bevel: 0.01 });

    // Curb segments along road edge
    const curbY = sy * (roadW / 2 + 0.08);
    if (curbStripes) {
      const segLen = 0.8;
      const count = Math.max(1, Math.round(length / segLen));
      const actual = length / count;
      for (let i = 0; i < count; i++) {
        const cx = -length / 2 + (i + 0.5) * actual;
        addBlock(root, [actual - 0.008, 0.18, swH + 0.01], [cx, curbY, (swH + 0.01) / 2],
          i % 2 === 0 ? M.mCurbWhite : M.mCurbBlack, { bevel: 0.014, cast: true });
      }
    } else {
      addBlock(root, [length, 0.18, swH + 0.01], [0, curbY, (swH + 0.01) / 2], M.mCurb, { bevel: 0.014, cast: true });
    }

    // Rainwater gutter drain grate inset near curb
    if (drains) {
      const gx = sy === -1 ? -length * 0.25 : length * 0.25;
      const gy = sy * (roadW / 2 - 0.26);
      addBlock(root, [0.58, 0.34, 0.014], [gx, gy, 0.004], M.mIron, { bevel: 0 });
      for (let k = -2; k <= 2; k++) {
        addBlock(root, [0.04, 0.28, 0.018], [gx + k * 0.1, gy, 0.006], M.mCurbBlack, { bevel: 0 });
      }
    }
  }

  // Center yellow dashed lane markings (skip where zebra sits)
  const dashStep = 2.5;
  for (let x = -length / 2 + 1.1; x <= length / 2 - 1.1; x += dashStep) {
    if (zebra && Math.abs(x) < 1.8) continue;
    addBlock(root, [1.35, 0.13, 0.014], [x, 0, 0.006], M.mYellow, { bevel: 0 });
  }

  // Optional crisp white Zebra Crosswalk
  if (zebra) {
    const stripes = 6;
    const span = roadW - 0.7;
    for (let i = 0; i < stripes; i++) {
      const y = -span / 2 + (i + 0.5) * (span / stripes);
      addBlock(root, [2.1, 0.44, 0.016], [0, y, 0.007], M.mWhitePaint, { bevel: 0 });
    }
    // White stop lines before crosswalk
    addBlock(root, [0.22, roadW * 0.44, 0.016], [-1.75, -roadW * 0.24, 0.007], M.mWhitePaint, { bevel: 0 });
    addBlock(root, [0.22, roadW * 0.44, 0.016], [1.75, roadW * 0.24, 0.007], M.mWhitePaint, { bevel: 0 });
  }

  // Optional Manhole Cover
  if (manhole) {
    const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.018, 18), M.mManhole);
    mh.rotation.x = PI / 2;
    mh.position.set(length * 0.18, -roadW * 0.22, 0.008);
    mh.receiveShadow = true;
    root.add(mh);
  }

  // Optional Polisi Tidur (Yellow-Black Striped Speed Bump)
  if (speedBump) {
    const segs = 10;
    const sw = (roadW - 0.3) / segs;
    for (let i = 0; i < segs; i++) {
      const y = -(roadW - 0.3) / 2 + (i + 0.5) * sw;
      const g = new THREE.CylinderGeometry(0.11, 0.11, sw - 0.01, 10, 1, false, 0, PI);
      g.rotateZ(PI / 2);
      g.rotateX(PI / 2);
      g.scale(1.6, 1.0, 0.68);
      const m = new THREE.Mesh(g, i % 2 === 0 ? M.mYellow : M.mCurbBlack);
      m.position.set(0, y, 0.0);
      m.castShadow = true;
      m.receiveShadow = true;
      root.add(m);
    }
  }

  batchStaticMeshes(root, [], 'road_straight_merged');
  return { group: root, length, totalWidth: roadW + (sidewalkW + 0.16) * 2 };
}

// ---------------------------------------------------------------------------
// 2. 4-Way Road Intersection with Zebra Crosswalks & Corner Sidewalk Pads
// ---------------------------------------------------------------------------
export function buildRoadIntersection({
  roadW = 5.6,
  sidewalkW = 1.6,
  crosswalks = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'road_intersection';
  const M = makeRoadMats();
  const total = roadW + (sidewalkW + 0.16) * 2;
  const swH = 0.12;

  // Center asphalt square
  addBlock(root, [total, total, 0.08], [0, 0, -0.04], M.mAsphalt, { bevel: 0 });

  // 4 Corner Sidewalk Pads with beveled stone curbs
  const pad = sidewalkW + 0.16;
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const px = sx * (roadW / 2 + pad / 2);
      const py = sy * (roadW / 2 + pad / 2);
      addBlock(root, [pad, pad, swH], [px, py, swH / 2], M.mSidewalk, { bevel: 0.012 });
      // Corner curb trim
      addBlock(root, [pad, 0.16, swH + 0.01], [px, sy * (roadW / 2 + 0.08), (swH + 0.01) / 2], M.mCurbWhite, { bevel: 0.012, cast: true });
      addBlock(root, [0.16, pad, swH + 0.01], [sx * (roadW / 2 + 0.08), py, (swH + 0.01) / 2], M.mCurbBlack, { bevel: 0.012, cast: true });
    }
  }

  // 4-way Zebra Crosswalks
  if (crosswalks) {
    const stripes = 5;
    const span = roadW - 0.8;
    for (const s of [-1, 1]) {
      const off = roadW / 2 + 0.62;
      for (let i = 0; i < stripes; i++) {
        const pos = -span / 2 + (i + 0.5) * (span / stripes);
        addBlock(root, [1.2, 0.42, 0.016], [s * off, pos, 0.007], M.mWhitePaint, { bevel: 0 });
        addBlock(root, [0.42, 1.2, 0.016], [pos, s * off, 0.007], M.mWhitePaint, { bevel: 0 });
      }
    }
  }

  // Center manhole
  const mh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.44, 0.018, 18), M.mManhole);
  mh.rotation.x = PI / 2;
  mh.position.set(0, 0, 0.008);
  mh.receiveShadow = true;
  root.add(mh);

  batchStaticMeshes(root, [], 'road_intersection_merged');
  return { group: root, size: total };
}
