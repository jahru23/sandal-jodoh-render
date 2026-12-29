// trees_pack.js: Stylized Roblox 3D Trees Pack (Z-up, S = 0.25).
// Exports: buildOakTree, buildPalmTree, buildPineTree.
// Features: procedural bark PBR textures, multi-tier faceted toy-plastic foliage catching golden-hour
// rim light, tropical palm fronds + coconuts, and gentle breeze sway animation via update(t).
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

let _barkCache = null;
function getBarkTextures() {
  if (_barkCache) return _barkCache;
  const R = mulberry32(404);
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  const b = makeCanvas(256, 256), bx = b.getContext('2d');
  x.fillStyle = '#6B4930'; x.fillRect(0, 0, 256, 256);
  bx.fillStyle = '#808080'; bx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 64; i++) {
    const px = R() * 256, py = R() * 256, w = 4 + R() * 10, h = 34 + R() * 90;
    const dark = R() > 0.45;
    x.fillStyle = dark ? 'rgba(46,28,15,0.42)' : 'rgba(138,98,64,0.28)';
    x.fillRect(px, py, w, h);
    bx.fillStyle = dark ? '#383838' : '#C8C8C8';
    bx.fillRect(px, py, w, h);
  }
  _barkCache = {
    map: toTex(c, { srgb: true, repeat: true }),
    bump: toTex(b, { srgb: false, repeat: true }),
  };
  return _barkCache;
}

// ---------------------------------------------------------------------------
// 1. Lush Faceted Oak / Shade Tree (Pohon Rindang)
// ---------------------------------------------------------------------------
export function buildOakTree({
  scale = 1.0,
  canopyColor = '#3E7B3C',
  highlightColor = '#5FA349',
  includeFruit = false,
  sway = true,
  seed = 11,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'tree_oak';

  const bark = getBarkTextures();
  const mBark = new THREE.MeshStandardMaterial({
    map: bark.map,
    bumpMap: bark.bump,
    bumpScale: 0.025,
    roughness: 0.9,
  });
  const mLeafBase = new THREE.MeshStandardMaterial({
    color: canopyColor,
    roughness: 0.82,
    flatShading: true,
  });
  const mLeafTop = new THREE.MeshStandardMaterial({
    color: highlightColor,
    roughness: 0.78,
    flatShading: true,
  });

  // Main trunk + flared roots + 3 sturdy spreading branches
  const trunkH = 2.15 * scale;
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18 * scale, 0.30 * scale, trunkH, 7),
    mBark
  );
  trunk.rotation.x = PI / 2;
  trunk.position.set(0, 0, trunkH / 2);
  trunk.castShadow = trunk.receiveShadow = true;
  root.add(trunk);

  // Flared root buttresses gripping ground z = 0
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * PI * 2 + R() * 0.4;
    const rt = new THREE.Mesh(new THREE.ConeGeometry(0.16 * scale, 0.52 * scale, 5), mBark);
    rt.rotation.x = PI / 2;
    rt.rotation.z = a;
    rt.position.set(Math.cos(a) * 0.24 * scale, Math.sin(a) * 0.24 * scale, 0.18 * scale);
    rt.castShadow = true;
    root.add(rt);
  }

  // Spreading branches supporting canopy clusters
  const branchSpecs = [
    [0.42, 0.25, 0.72, 0.32, -0.45],
    [-0.45, 0.18, 0.76, -0.25, 0.50],
    [0.06, -0.42, 0.68, -0.52, -0.08],
  ];
  for (const [bx, by, bl, rx, ry] of branchSpecs) {
    const br = new THREE.Mesh(new THREE.CylinderGeometry(0.08 * scale, 0.13 * scale, bl * scale, 6), mBark);
    br.rotation.set(PI / 2 + rx, ry, 0);
    br.position.set(bx * scale * 0.62, by * scale * 0.62, trunkH * 0.86);
    br.castShadow = true;
    root.add(br);
  }

  // Canopy pivot group (sways gently in the wind!)
  const canopy = new THREE.Group();
  canopy.position.set(0, 0, trunkH * 0.92);
  root.add(canopy);

  const puffSpecs = [
    // [x, y, z, radius, sx, sy, sz, isHighlight]
    [0.0, 0.0, 0.78, 1.12, 1.12, 1.05, 0.86, false],
    [0.72, 0.28, 0.36, 0.82, 1.08, 1.0, 0.82, false],
    [-0.76, 0.22, 0.42, 0.86, 1.05, 1.08, 0.84, false],
    [0.10, -0.74, 0.32, 0.78, 1.06, 0.96, 0.82, false],
    [-0.22, 0.68, 0.48, 0.76, 1.0, 1.05, 0.82, false],
    // Sunlit top accent puffs
    [0.26, -0.14, 1.32, 0.72, 1.1, 1.04, 0.78, true],
    [-0.44, -0.24, 1.05, 0.62, 1.02, 1.0, 0.76, true],
    [0.64, -0.28, 0.82, 0.56, 1.0, 1.0, 0.76, true],
  ];
  for (const [px, py, pz, r, sx, sy, sz, hi] of puffSpecs) {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), hi ? mLeafTop : mLeafBase);
    puff.scale.set(sx, sy, sz);
    puff.position.set(px * scale, py * scale, pz * scale);
    puff.rotation.set(R() * 2, R() * 2, R() * 2);
    puff.castShadow = puff.receiveShadow = true;
    canopy.add(puff);
  }

  if (includeFruit) {
    const mFruit = new THREE.MeshStandardMaterial({ color: '#E8533F', roughness: 0.45 });
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * PI * 2 + R() * 0.5;
      const fr = new THREE.Mesh(new THREE.SphereGeometry(0.085 * scale, 8, 6), mFruit);
      fr.position.set(Math.cos(a) * 0.92 * scale, Math.sin(a) * 0.92 * scale, (0.35 + R() * 0.65) * scale);
      canopy.add(fr);
    }
  }

  batchStaticMeshes(canopy, [], 'tree_oak_canopy_merged');
  batchStaticMeshes(root, [canopy], 'tree_oak_trunk_merged');

  const phase = R() * PI * 2;
  function update(t) {
    if (!sway) return;
    canopy.rotation.x = Math.sin(t * 1.15 + phase) * 0.022;
    canopy.rotation.y = Math.cos(t * 0.92 + phase) * 0.026;
  }

  return { group: root, canopy, update };
}

// ---------------------------------------------------------------------------
// 2. Tropical Indonesian Palm / Coconut Tree (Pohon Palem / Kelapa)
// ---------------------------------------------------------------------------
export function buildPalmTree({
  height = 4.5,
  lean = 0.24,
  coconuts = true,
  frondColor = '#3E8240',
  sway = true,
  seed = 33,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'tree_palm';

  const bark = getBarkTextures();
  const mTrunk = new THREE.MeshStandardMaterial({
    map: bark.map,
    bumpMap: bark.bump,
    bumpScale: 0.028,
    color: '#A9825E',
    roughness: 0.88,
  });
  const mFrond = new THREE.MeshStandardMaterial({
    color: frondColor,
    roughness: 0.72,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const mFrondHi = new THREE.MeshStandardMaterial({
    color: '#5CA54C',
    roughness: 0.7,
    flatShading: true,
    side: THREE.DoubleSide,
  });
  const mCoco = new THREE.MeshStandardMaterial({ color: '#5D3D24', roughness: 0.82 });

  // Segmented curving ringed palm trunk
  const segs = 8;
  const segH = height / segs;
  let curX = 0, curZ = 0;
  for (let i = 0; i < segs; i++) {
    const frac = i / (segs - 1);
    const rBot = THREE.MathUtils.lerp(0.24, 0.11, frac);
    const rTop = THREE.MathUtils.lerp(0.20, 0.10, frac);
    const tilt = lean * (0.35 + frac * 0.9);
    const nx = Math.sin(tilt) * segH * 0.55;
    const nz = Math.cos(tilt) * segH;

    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, segH * 1.08, 7), mTrunk);
    seg.rotation.x = PI / 2;
    seg.rotation.z = -tilt * 0.6;
    seg.position.set(curX + nx * 0.5, 0, curZ + nz * 0.5);
    seg.castShadow = seg.receiveShadow = true;
    root.add(seg);

    curX += nx;
    curZ += nz;
  }

  // Crown pivot at trunk top
  const crown = new THREE.Group();
  crown.position.set(curX, 0, curZ);
  root.add(crown);

  // Coconuts tucked under frond collar
  if (coconuts) {
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * PI * 2 + 0.4;
      const nut = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), mCoco);
      nut.scale.set(0.95, 0.95, 1.15);
      nut.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, -0.14);
      nut.castShadow = true;
      crown.add(nut);
    }
  }

  // 8 arched palm fronds (2 tiers: 5 outer drooping + 3 upper sunlit)
  const buildFrond = (angle, len, droop, liftZ, mat) => {
    const fg = new THREE.Group();
    fg.rotation.z = angle;
    const pieces = 4;
    let fx = 0, fz = liftZ;
    for (let p = 0; p < pieces; p++) {
      const pf = p / (pieces - 1);
      const plen = len / pieces;
      const pw = THREE.MathUtils.lerp(0.56, 0.16, pf);
      const pitch = 0.25 - pf * droop;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(plen * 1.08, pw, 0.045), mat);
      blade.position.set(fx + Math.cos(pitch) * plen * 0.5, 0, fz + Math.sin(pitch) * plen * 0.5);
      blade.rotation.y = -pitch;
      blade.castShadow = true;
      fg.add(blade);
      fx += Math.cos(pitch) * plen;
      fz += Math.sin(pitch) * plen;
    }
    crown.add(fg);
  };

  for (let i = 0; i < 6; i++) {
    buildFrond((i / 6) * PI * 2 + R() * 0.2, 1.75 + R() * 0.25, 1.15, 0.04, mFrond);
  }
  for (let i = 0; i < 4; i++) {
    buildFrond((i / 4) * PI * 2 + 0.45, 1.32 + R() * 0.18, 0.72, 0.18, mFrondHi);
  }

  batchStaticMeshes(crown, [], 'tree_palm_crown_merged');
  batchStaticMeshes(root, [crown], 'tree_palm_trunk_merged');

  const phase = R() * PI * 2;
  function update(t) {
    if (!sway) return;
    crown.rotation.x = Math.sin(t * 1.35 + phase) * 0.036;
    crown.rotation.y = Math.cos(t * 1.05 + phase) * 0.04;
  }

  return { group: root, crown, update };
}

// ---------------------------------------------------------------------------
// 3. Layered Faceted Pine / Spruce Tree (Pohon Cemara)
// ---------------------------------------------------------------------------
export function buildPineTree({
  height = 4.2,
  foliageColor = '#2E5B3E',
  tipColor = '#467D4F',
  sway = true,
  seed = 55,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'tree_pine';

  const bark = getBarkTextures();
  const mBark = new THREE.MeshStandardMaterial({
    map: bark.map,
    bumpMap: bark.bump,
    bumpScale: 0.02,
    roughness: 0.92,
  });
  const mDark = new THREE.MeshStandardMaterial({ color: foliageColor, roughness: 0.85, flatShading: true });
  const mTip = new THREE.MeshStandardMaterial({ color: tipColor, roughness: 0.8, flatShading: true });

  const s = height / 4.2;
  const trunkH = 1.25 * s;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * s, 0.22 * s, trunkH, 7), mBark);
  trunk.rotation.x = PI / 2;
  trunk.position.set(0, 0, trunkH / 2);
  trunk.castShadow = trunk.receiveShadow = true;
  root.add(trunk);

  const foliage = new THREE.Group();
  foliage.position.set(0, 0, trunkH * 0.85);
  root.add(foliage);

  const tiers = [
    [1.18, 1.35, 0.55, false],
    [0.95, 1.22, 1.25, false],
    [0.72, 1.08, 1.92, true],
    [0.46, 0.92, 2.52, true],
  ];
  for (let i = 0; i < tiers.length; i++) {
    const [rad, h, z, hi] = tiers[i];
    const cone = new THREE.Mesh(new THREE.ConeGeometry(rad * s, h * s, 7), hi ? mTip : mDark);
    cone.rotation.x = PI / 2;
    cone.rotation.z = i * 0.45 + R() * 0.3;
    cone.position.set(0, 0, z * s);
    cone.castShadow = cone.receiveShadow = true;
    foliage.add(cone);
  }

  batchStaticMeshes(foliage, [], 'tree_pine_foliage_merged');
  batchStaticMeshes(root, [foliage], 'tree_pine_trunk_merged');

  const phase = R() * PI * 2;
  function update(t) {
    if (!sway) return;
    foliage.rotation.x = Math.sin(t * 1.1 + phase) * 0.018;
    foliage.rotation.y = Math.cos(t * 0.85 + phase) * 0.022;
  }

  return { group: root, foliage, update };
}

// ---------------------------------------------------------------------------
// 4. Hero Snag Tree (Pohon Mangga Bercabang — untuk adegan nyangkut di pohon!)
// ---------------------------------------------------------------------------
// Features an open, prominent horizontal snag branch at snagAnchor (z ~ 2.55 * scale)
// kept completely clear of foliage occlusion so a character hanging or straddling the
// branch is 100% readable on camera, plus hanging mangoes and shake(intensity, t)!
export function buildPohonNyangkut({
  scale = 1.0,
  canopyColor = '#3A7D38',
  highlightColor = '#66B049',
  includeMangoes = true,
  seed = 777,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'tree_pohon_nyangkut';

  const bark = getBarkTextures();
  const mBark = new THREE.MeshStandardMaterial({
    map: bark.map,
    bumpMap: bark.bump,
    bumpScale: 0.028,
    roughness: 0.90,
  });
  const mLeafBase = new THREE.MeshStandardMaterial({ color: canopyColor, roughness: 0.80, flatShading: true });
  const mLeafHi = new THREE.MeshStandardMaterial({ color: highlightColor, roughness: 0.75, flatShading: true });
  const mMango = new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.36 });

  const shakePivot = new THREE.Group();
  shakePivot.name = 'tree_shake_pivot';
  root.add(shakePivot);

  // Sturdy slightly curved main trunk
  const trunkH = 2.75 * scale;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.36 * scale, trunkH, 8), mBark);
  trunk.rotation.x = PI / 2;
  trunk.position.set(0, 0, trunkH * 0.5);
  trunk.castShadow = trunk.receiveShadow = true;
  shakePivot.add(trunk);

  // Root buttresses gripping ground z = 0
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * PI * 2 + 0.25;
    const rt = new THREE.Mesh(new THREE.ConeGeometry(0.18 * scale, 0.62 * scale, 6), mBark);
    rt.rotation.x = PI / 2;
    rt.rotation.z = a;
    rt.position.set(Math.cos(a) * 0.28 * scale, Math.sin(a) * 0.28 * scale, 0.20 * scale);
    rt.castShadow = true;
    shakePivot.add(rt);
  }

  // Prominent HERO HORIZONTAL SNAG BRANCH extending toward +X / slightly front (-Y)
  // Clear of canopy so Jono hanging/straddling it is super clear!
  const snagCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08 * scale, -0.02 * scale, 2.28 * scale),
    new THREE.Vector3(0.82 * scale, -0.18 * scale, 2.52 * scale),
    new THREE.Vector3(1.65 * scale, -0.32 * scale, 2.60 * scale),
    new THREE.Vector3(2.22 * scale, -0.38 * scale, 2.86 * scale),
  ]);
  const snagBranch = new THREE.Mesh(new THREE.TubeGeometry(snagCurve, 14, 0.13 * scale, 8, false), mBark);
  snagBranch.castShadow = snagBranch.receiveShadow = true;
  shakePivot.add(snagBranch);

  // Forked secondary twig off the snag branch tip (catches shirt/pants!)
  const forkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.42 * scale, -0.28 * scale, 2.58 * scale),
    new THREE.Vector3(1.62 * scale, -0.52 * scale, 2.95 * scale),
  ]);
  const forkTwig = new THREE.Mesh(new THREE.TubeGeometry(forkCurve, 8, 0.068 * scale, 6, false), mBark);
  forkTwig.castShadow = true;
  shakePivot.add(forkTwig);

  // Counter-balance upper branches supporting lush mango canopy
  for (const [bx, by, bz, tx, ty, tz] of [
    [-0.1, 0.05, 2.35, -1.35, 0.25, 3.35],
    [0.0, 0.1, 2.55, 0.20, 1.15, 3.55],
    [0.0, -0.05, 2.60, -0.35, -0.95, 3.50],
  ]) {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(bx * scale, by * scale, bz * scale),
      new THREE.Vector3(tx * scale, ty * scale, tz * scale),
    ]);
    const b = new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.12 * scale, 7, false), mBark);
    b.castShadow = true;
    shakePivot.add(b);
  }

  // Upper leafy crown positioned HIGH (z >= 3.35 * scale) so snag branch at z = 2.58 is wide open!
  const canopy = new THREE.Group();
  canopy.position.set(0, 0, 3.65 * scale);
  shakePivot.add(canopy);

  const puffs = [
    [0.0, 0.0, 0.55, 1.38, 1.20, 1.12, 0.85, false],
    [-1.18, 0.22, -0.05, 1.05, 1.10, 1.05, 0.82, false],
    [0.95, 0.35, 0.12, 0.98, 1.08, 1.02, 0.80, false],
    [-0.25, -0.92, 0.05, 0.92, 1.05, 0.96, 0.80, false],
    [0.22, 1.02, 0.02, 0.96, 1.05, 1.05, 0.82, false],
    [2.12, -0.38, -0.58, 0.62, 1.05, 1.0, 0.78, true], // tuft at tip of snag branch
    [0.35, -0.18, 1.22, 0.88, 1.12, 1.05, 0.78, true],
    [-0.62, -0.25, 0.95, 0.76, 1.05, 1.0, 0.76, true],
  ];
  for (const [px, py, pz, r, sx, sy, sz, hi] of puffs) {
    const p = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), hi ? mLeafHi : mLeafBase);
    p.position.set(px * scale, py * scale, pz * scale);
    p.scale.set(sx, sy, sz);
    p.rotation.set(R() * 2, R() * 2, R() * 2);
    p.castShadow = p.receiveShadow = true;
    canopy.add(p);
  }

  // Hanging ripe mangoes under canopy
  if (includeMangoes) {
    for (const [mx, my, mz] of [
      [-0.82, -0.38, -0.62],
      [0.45, -0.62, -0.55],
      [1.82, -0.35, -0.95],
      [-0.22, 0.72, -0.60],
    ]) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 8, 8), mMango);
      m.scale.set(0.82, 0.82, 1.25);
      m.position.set(mx * scale, my * scale, mz * scale);
      m.castShadow = true;
      canopy.add(m);
    }
  }

  // Exact world-local anchor point on the horizontal snag branch where an actor gets snagged!
  const snagAnchor = new THREE.Vector3(1.22 * scale, -0.24 * scale, 2.58 * scale);

  batchStaticMeshes(canopy, [], 'pohon_nyangkut_canopy');
  batchStaticMeshes(shakePivot, [canopy], 'pohon_nyangkut_trunk');

  const phase = R() * PI * 2;
  let shakeAmp = 0;
  function update(t) {
    canopy.rotation.x = Math.sin(t * 1.3 + phase) * 0.025 + Math.sin(t * 24) * shakeAmp * 0.14;
    canopy.rotation.y = Math.cos(t * 1.0 + phase) * 0.025 + Math.cos(t * 21) * shakeAmp * 0.12;
    shakePivot.rotation.y = Math.sin(t * 22) * shakeAmp * 0.06;
  }

  return {
    root,
    group: root,
    snagAnchor,
    setShake: (amp) => { shakeAmp = amp; },
    update,
  };
}
