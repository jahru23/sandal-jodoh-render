// rumah_minimalis_02.js: Modern 1-story Indonesian-Roblox Komplek House (Z-up, S = 0.25).
// Architectural variety paired with rumah_suburban_01.js: stone accent pillar, modern flat-eave
// pitched roof, slatted wood carport canopy, corner recessed windows with glowing warm interiors,
// minimalist ceramic terrace, wooden slat fence, and warm wall wash lights!
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo, projBoxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

function makeMinimalisTex(seed = 202) {
  const R = mulberry32(seed);

  // Subtle modern troweled stucco plaster (albedo + fine bump)
  const stucco = (() => {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    const cb = makeCanvas(256, 256), xb = cb.getContext('2d');
    x.fillStyle = '#EAE4DA'; x.fillRect(0, 0, 256, 256);
    xb.fillStyle = '#808080'; xb.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const gx = R() * 256, gy = R() * 256;
      x.fillStyle = R() > 0.5 ? 'rgba(255,252,245,0.22)' : 'rgba(130,120,108,0.14)';
      x.fillRect(gx, gy, 3 + R() * 4, 2 + R() * 3);
      const b = Math.floor(105 + R() * 46);
      xb.fillStyle = `rgb(${b},${b},${b})`;
      xb.fillRect(gx, gy, 3, 3);
    }
    return { map: toTex(c, { srgb: true }), bumpMap: toTex(cb, { srgb: false }) };
  })();

  // Natural stacked slate stone cladding (batu alam) for minimalist pillar
  const batuAlam = (() => {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    const cb = makeCanvas(256, 256), xb = cb.getContext('2d');
    x.fillStyle = '#3B3D42'; x.fillRect(0, 0, 256, 256);
    xb.fillStyle = '#262626'; xb.fillRect(0, 0, 256, 256);
    const rows = 10, rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      let cx = 0;
      while (cx < 256) {
        const w = 36 + R() * 54;
        const l = 0.28 + R() * 0.16;
        const col = new THREE.Color().setHSL(0.08, 0.06, l);
        x.fillStyle = '#' + col.getHexString();
        x.fillRect(cx + 2, r * rh + 2, w - 4, rh - 4);
        const bv = Math.floor(165 + R() * 75);
        xb.fillStyle = `rgb(${bv},${bv},${bv})`;
        xb.fillRect(cx + 2, r * rh + 2, w - 4, rh - 4);
        cx += w;
      }
    }
    return { map: toTex(c, { srgb: true }), bumpMap: toTex(cb, { srgb: false }) };
  })();

  // Warm glowing living room interior with soft curtains
  const warmRoom = (() => {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    const g = x.createRadialGradient(128, 140, 14, 128, 128, 180);
    g.addColorStop(0, '#FFF5CC');
    g.addColorStop(0.5, '#FFBA60');
    g.addColorStop(1, '#7A3A1E');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    // Clean minimalist sheer curtains on edges
    x.fillStyle = 'rgba(130, 74, 46, 0.42)';
    x.fillRect(0, 0, 38, 256);
    x.fillRect(218, 0, 38, 256);
    return toTex(c, { srgb: true, repeat: false });
  })();

  return { stucco, batuAlam, warmRoom };
}

export function buildRumahMinimalis({
  wallColor = '#ECE6DC',
  accentColor = '#566470',
  roofColor = '#3E4752',
  woodColor = '#9B653C',
  includeLight = true,
  seed = 202,
} = {}) {
  const tex = makeMinimalisTex(seed);
  const root = new THREE.Group();
  root.name = 'rumah_minimalis_02';

  const mWall = new THREE.MeshStandardMaterial({
    color: wallColor,
    map: tex.stucco.map,
    bumpMap: tex.stucco.bumpMap,
    bumpScale: 0.015,
    roughness: 0.88,
  });
  mWall.userData.tile = 0.6;

  const mStone = new THREE.MeshStandardMaterial({
    map: tex.batuAlam.map,
    bumpMap: tex.batuAlam.bumpMap,
    bumpScale: 0.04,
    roughness: 0.88,
  });
  mStone.userData.tile = 0.9;

  const mAccent = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.72 });
  const mRoof = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.86, metalness: 0.05 });
  const mWood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.68 });
  const mFrame = new THREE.MeshStandardMaterial({ color: '#2B3038', roughness: 0.45, metalness: 0.5 });
  const mTile = new THREE.MeshStandardMaterial({ color: '#D4CEC2', roughness: 0.72 });
  const mPoly = new THREE.MeshPhysicalMaterial({
    color: '#9FB6C8',
    roughness: 0.16,
    transparent: true,
    opacity: 0.46,
    clearcoat: 0.8,
  });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#A9C4D9',
    roughness: 0.06,
    transparent: true,
    opacity: 0.36,
    clearcoat: 1.0,
  });
  const mRoomGlow = new THREE.MeshStandardMaterial({
    map: tex.warmRoom,
    emissive: '#FFB252',
    emissiveMap: tex.warmRoom,
    emissiveIntensity: 1.5,
    roughness: 0.55,
  });
  const mLamp = new THREE.MeshStandardMaterial({
    color: '#FFF4CC',
    emissive: '#FFB34E',
    emissiveIntensity: 2.8,
  });

  const addBox = (size, loc, mat, bevel = 0.014, rot = null) => {
    const [w, d, h] = size;
    const g = mat.userData?.tile ? projBoxGeo(w, d, h, bevel, mat.userData.tile) : boxGeo(w, d, h, bevel);
    const m = new THREE.Mesh(g, mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = !(mat.emissiveIntensity > 1.2);
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Main footprint: 1-story modern house (W=6.4, D=5.2, H=3.0) + right-side carport (W=2.8)
  const W = 6.2, D = 5.0, H = 3.05, plinth = 0.24;
  const cx = -0.9, cy = 0.4;

  // Foundation plinth & tiled front terrace
  addBox([W + 0.16, D + 0.16, plinth], [cx, cy, plinth / 2], mAccent, 0.012);
  addBox([W, D, H], [cx, cy, plinth + H / 2], mWall, 0.02);

  // Projecting modern box frame around left living room facade (iconic Indonesian minimalis!)
  const frontY = cy - D / 2;
  addBox([3.3, 0.46, H + 0.24], [cx - 1.3, frontY - 0.18, plinth + H / 2 + 0.06], mAccent, 0.02);
  addBox([3.06, 0.48, H - 0.08], [cx - 1.3, frontY - 0.22, plinth + H / 2 + 0.02], mWall, 0.015);

  // Textured Batu Alam (Stacked Stone) Entrance Pillar + Ceramic Terrace Deck
  addBox([3.1, 1.35, plinth], [cx + 1.45, frontY - 0.675, plinth / 2], mTile, 0.012);
  addBox([0.48, 0.48, H + 0.1], [cx + 0.1, frontY - 1.12, plinth + (H + 0.1) / 2], mStone, 0.018);

  // Flat concrete canopy slab over front terrace + warm recessed downlight
  addBox([3.4, 1.5, 0.18], [cx + 1.45, frontY - 0.72, plinth + H - 0.15], mAccent, 0.016);
  addBox([0.36, 0.36, 0.03], [cx + 1.45, frontY - 0.68, plinth + H - 0.25], mLamp, 0.004);

  // Modern Sloped Mono-Pitch / Butterfly Contemporary Roof with deep clean eaves
  const roofAng = 0.24;
  const roofSlab = addBox([W + 0.95, D + 1.2, 0.18], [cx, cy - 0.1, plinth + H + 0.62], mRoof, 0.02, [roofAng, 0, 0]);
  // Clerestory wall filling the slope front
  addBox([W - 0.06, 0.24, 0.95], [cx, frontY + 0.14, plinth + H + 0.48], mWall, 0.01);
  // Warm narrow modern clerestory glass strip along upper front facade!
  const clGeo = new THREE.PlaneGeometry(W - 0.8, 0.34);
  clGeo.rotateX(PI / 2);
  const clGlow = new THREE.Mesh(clGeo, mRoomGlow);
  clGlow.position.set(cx, frontY - 0.01, plinth + H + 0.48);
  root.add(clGlow);
  const clGlass = new THREE.Mesh(clGeo, mGlass);
  clGlass.position.set(cx, frontY - 0.025, plinth + H + 0.48);
  root.add(clGlass);

  // Minimalist Horizontal Wooden Front Door (1.12m x 2.02m) + Brass vertical bar pull
  const doorX = cx + 1.45;
  addBox([1.28, 0.12, 2.12], [doorX, frontY - 0.03, plinth + 1.06], mFrame, 0.01);
  addBox([1.12, 0.08, 2.02], [doorX, frontY - 0.02, plinth + 1.01], mWood, 0.01);
  for (let i = 0; i < 4; i++) {
    addBox([0.82, 0.025, 0.03], [doorX, frontY - 0.065, plinth + 0.5 + i * 0.36], mFrame, 0.004);
  }
  addBox([0.035, 0.06, 0.56], [doorX + 0.4, frontY - 0.09, plinth + 1.02], new THREE.MeshStandardMaterial({ color: '#D8B15B', roughness: 0.25, metalness: 0.85 }), 0.005);

  // Tall Minimalist Living Room Window (Left projecting box, warm glow + dark aluminum mullions)
  const addModernWin = (wx, wy, wz, ww, wh, rotZ = 0) => {
    const g = new THREE.Group();
    g.position.set(wx, wy, wz);
    g.rotation.z = rotZ;
    root.add(g);
    const frame = (sz, lp) => {
      const m = new THREE.Mesh(boxGeo(sz[0], sz[1], sz[2], 0.008), mFrame);
      m.position.set(lp[0], lp[1], lp[2]); m.castShadow = true; g.add(m);
    };
    frame([ww + 0.12, 0.12, 0.07], [0, -0.05, wh / 2 + 0.035]);
    frame([ww + 0.12, 0.12, 0.07], [0, -0.05, -wh / 2 - 0.035]);
    frame([0.07, 0.12, wh], [-ww / 2 - 0.035, -0.05, 0]);
    frame([0.07, 0.12, wh], [ww / 2 + 0.035, -0.05, 0]);
    frame([0.045, 0.08, wh], [0, -0.055, 0]);

    const pg = new THREE.PlaneGeometry(ww - 0.02, wh - 0.02);
    pg.rotateX(PI / 2);
    const back = new THREE.Mesh(pg, mRoomGlow);
    back.position.set(0, -0.02, 0); g.add(back);
    const pane = new THREE.Mesh(pg, mGlass);
    pane.position.set(0, -0.055, 0); g.add(pane);
  };

  addModernWin(cx - 1.3, frontY - 0.46, plinth + 1.46, 2.25, 1.56, 0);
  addModernWin(cx - W / 2, cy, plinth + 1.5, 1.4, 1.25, -PI / 2);
  addModernWin(cx - 0.8, cy + D / 2, plinth + 1.5, 1.7, 1.3, PI);

  // Decorative vertical wood slat screen beside terrace
  for (let i = 0; i < 6; i++) {
    addBox([0.06, 0.12, H - 0.2], [cx + 2.45 + i * 0.12, frontY - 0.65, plinth + (H - 0.2) / 2], mWood, 0.006);
  }

  // Right-side Minimalist Carport (Steel posts + wood rafters + translucent polycarbonate roof + concrete pad)
  const cpW = 2.9, cpD = 4.6, cpX = cx + W / 2 + cpW / 2, cpY = cy - 0.2;
  addBox([cpW, cpD, 0.06], [cpX, cpY, 0.03], mTile, 0.008);
  for (const sy of [-cpD / 2 + 0.2, cpD / 2 - 0.2]) {
    addBox([0.1, 0.1, 2.65], [cpX + cpW / 2 - 0.15, cpY + sy, 2.65 / 2], mFrame, 0.01);
  }
  addBox([cpW + 0.16, 0.1, 0.12], [cpX, cpY - cpD / 2 + 0.2, 2.66], mFrame, 0.01);
  addBox([cpW + 0.16, 0.1, 0.12], [cpX, cpY + cpD / 2 - 0.2, 2.66], mFrame, 0.01);
  for (let i = 0; i < 7; i++) {
    const ry = cpY - cpD / 2 + 0.35 + (i / 6) * (cpD - 0.7);
    addBox([cpW + 0.1, 0.07, 0.09], [cpX, ry, 2.74], mWood, 0.006);
  }
  addBox([cpW + 0.24, cpD + 0.2, 0.04], [cpX, cpY, 2.82], mPoly, 0.005);

  // Warm minimalist up-down wall sconce on batu alam pillar
  addBox([0.1, 0.09, 0.26], [cx + 0.1, frontY - 1.39, plinth + 1.65], mFrame, 0.008);
  addBox([0.08, 0.07, 0.03], [cx + 0.1, frontY - 1.39, plinth + 1.8], mLamp, 0.004);
  addBox([0.08, 0.07, 0.03], [cx + 0.1, frontY - 1.39, plinth + 1.5], mLamp, 0.004);

  // Minimalist front garden planter strip with stylized shrubs
  addBox([3.2, 0.56, 0.28], [cx - 1.3, frontY - 0.95, 0.14], mStone, 0.012);
  const mShrub = new THREE.MeshStandardMaterial({ color: '#4B7D3E', roughness: 0.8, flatShading: true });
  for (let i = 0; i < 4; i++) {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), mShrub);
    b.position.set(cx - 2.35 + i * 0.7, frontY - 0.95, 0.42);
    b.scale.set(1.1, 0.9, 0.8);
    b.castShadow = true;
    root.add(b);
  }

  batchStaticMeshes(root, [], 'rumah_minimalis_02_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFB352', 4.2, 9.0, 1.85);
    pl.position.set(doorX, frontY - 0.75, plinth + H - 0.42);
    root.add(pl);
  }

  function setLightsIntensity(mult = 1.0) {
    mRoomGlow.emissiveIntensity = 0.25 + 1.25 * mult;
    mLamp.emissiveIntensity = 0.25 + 2.55 * mult;
    if (pl) pl.intensity = 4.2 * mult;
  }

  return { group: root, setLightsIntensity, light: pl };
}
