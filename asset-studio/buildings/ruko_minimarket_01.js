// ruko_minimarket_01.js: Vibrant 2-story Roblox Ruko / Minimarket (Z-up, S = 0.25).
// Features: glowing LED shop signboard ("TOKO MART 24"), striped canvas awning, wide reflective
// storefront glass showing warm illuminated minimarket shelves, sliding glass door, outdoor
// drink chiller & bench, 2nd-floor apartment balcony with railing & outdoor AC unit!
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

export function buildRukoMinimarket({
  shopName = 'TOKO MART 24',
  brandColor = '#D93B2E',
  stripeColor2 = '#2368B8',
  wallColor = '#EFE9DC',
  includeLight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'ruko_minimarket_01';

  const mWall = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.82 });
  const mBrand = new THREE.MeshStandardMaterial({ color: brandColor, roughness: 0.45 });
  const mBrand2 = new THREE.MeshStandardMaterial({ color: stripeColor2, roughness: 0.45 });
  const mTrim = new THREE.MeshStandardMaterial({ color: '#F6F4EE', roughness: 0.55 });
  const mConcrete = new THREE.MeshStandardMaterial({ color: '#C6C0B6', roughness: 0.88 });
  const mMetal = new THREE.MeshStandardMaterial({ color: '#39404A', roughness: 0.42, metalness: 0.65 });
  const mRoof = new THREE.MeshStandardMaterial({ color: '#4B5563', roughness: 0.85 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#C2DFF0',
    roughness: 0.06,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
  });

  // Glowing overhead Minimarket Signboard Canvas Texture
  const signTex = (() => {
    const c = makeCanvas(1024, 220), x = c.getContext('2d');
    x.fillStyle = brandColor; x.fillRect(0, 0, 1024, 220);
    x.fillStyle = '#FFD347'; x.fillRect(0, 168, 1024, 24);
    x.fillStyle = stripeColor2; x.fillRect(0, 192, 1024, 28);
    x.fillStyle = '#FFFFFF'; x.font = 'bold 92px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(shopName, 512, 86);
    x.fillStyle = '#FFE994'; x.font = 'bold 30px sans-serif';
    x.fillText('BUKA 24 JAM  •  JAJANAN & MINUMAN DINGIN', 512, 144);
    return toTex(c, { srgb: true, repeat: false });
  })();
  const mSignGlow = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#FFF0C4',
    emissiveMap: signTex,
    emissiveIntensity: 1.15,
    roughness: 0.35,
  });

  // Warm illuminated Minimarket Interior Shelves Texture (seen behind glass storefront!)
  const interiorTex = (() => {
    const c = makeCanvas(512, 256), x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, 0, 256);
    bg.addColorStop(0, '#FFF8DF');
    bg.addColorStop(0.6, '#FFE3A3');
    bg.addColorStop(1, '#D7A86E');
    x.fillStyle = bg; x.fillRect(0, 0, 512, 256);
    // Colorful snack/drink shelves
    const itemCols = ['#E84A3C', '#3896D4', '#F4C430', '#48A85A', '#F07832', '#9C52B8'];
    for (let row = 0; row < 4; row++) {
      const ry = 54 + row * 44;
      x.fillStyle = '#525C68'; x.fillRect(16, ry + 26, 480, 6);
      for (let col = 0; col < 18; col++) {
        x.fillStyle = itemCols[(row * 5 + col) % itemCols.length];
        x.fillRect(24 + col * 26, ry + 4, 18, 22);
      }
    }
    // Ceiling fluorescent glow bar
    x.fillStyle = '#FFFFFF'; x.fillRect(40, 12, 432, 14);
    return toTex(c, { srgb: true, repeat: false });
  })();
  const mShopInterior = new THREE.MeshStandardMaterial({
    map: interiorTex,
    emissive: '#FFE4A8',
    emissiveMap: interiorTex,
    emissiveIntensity: 1.35,
    roughness: 0.5,
  });

  // Warm upstairs apartment window glow
  const aptTex = (() => {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 10, 128, 128, 160);
    g.addColorStop(0, '#FFF4C8'); g.addColorStop(0.55, '#FFB656'); g.addColorStop(1, '#7A3A1E');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    return toTex(c, { srgb: true, repeat: false });
  })();
  const mAptGlow = new THREE.MeshStandardMaterial({
    map: aptTex, emissive: '#FFAF4E', emissiveMap: aptTex, emissiveIntensity: 1.3, roughness: 0.5,
  });

  const addBox = (size, loc, mat, bevel = 0.014, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = !(mat.emissiveIntensity > 1.1);
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const W = 6.4, D = 5.0, H1 = 2.95, H2 = 2.65, plinth = 0.16;
  const frontY = -D / 2;

  // Ground step terrace + main 2-story Ruko structure
  addBox([W + 0.5, D + 1.35, plinth], [0, -0.5, plinth / 2], mConcrete, 0.012);
  addBox([W, D, H1 + H2], [0, 0, plinth + (H1 + H2) / 2], mWall, 0.02);
  // Roof parapet wall + rooftop mechanical box
  const topZ = plinth + H1 + H2;
  addBox([W + 0.24, D + 0.24, 0.42], [0, 0, topZ + 0.18], mRoof, 0.016);
  addBox([W + 0.3, 0.16, 0.14], [0, frontY - 0.1, topZ + 0.42], mBrand, 0.012);
  addBox([1.4, 1.2, 0.65], [-1.6, 0.8, topZ + 0.5], mConcrete, 0.015);

  // ---- Ground Floor: Illuminated Minimarket Storefront (facing -Y)
  const sfH = 2.15, sfZ = plinth + sfH / 2 + 0.06;
  const sg = new THREE.PlaneGeometry(W - 0.6, sfH);
  sg.rotateX(PI / 2);
  const sBack = new THREE.Mesh(sg, mShopInterior);
  sBack.position.set(0, frontY - 0.018, sfZ); root.add(sBack);
  const sGlass = new THREE.Mesh(sg, mGlass);
  sGlass.position.set(0, frontY - 0.055, sfZ); root.add(sGlass);

  // Aluminum storefront framing & double automatic sliding entrance doors (center)
  addBox([W - 0.4, 0.1, 0.09], [0, frontY - 0.05, plinth + sfH + 0.1], mMetal, 0.008);
  addBox([W - 0.4, 0.1, 0.1], [0, frontY - 0.05, plinth + 0.05], mMetal, 0.008);
  for (const mx of [-W / 2 + 0.25, -0.78, 0, 0.78, W / 2 - 0.25]) {
    addBox([0.075, 0.1, sfH + 0.1], [mx, frontY - 0.05, sfZ], mMetal, 0.008);
  }
  // Vertical push handles on sliding doors
  for (const hx of [-0.14, 0.14]) {
    addBox([0.035, 0.06, 0.48], [hx, frontY - 0.1, plinth + 1.05], mTrim, 0.005);
  }

  // ---- Overhead Glowing Fascia Signboard ("TOKO MART 24")
  const signZ = plinth + H1 + 0.22;
  addBox([W + 0.24, 0.24, 1.15], [0, frontY - 0.1, signZ], mBrand, 0.016);
  const sbGeo = new THREE.PlaneGeometry(W + 0.12, 1.05);
  sbGeo.rotateX(PI / 2);
  const sbFace = new THREE.Mesh(sbGeo, mSignGlow);
  sbFace.position.set(0, frontY - 0.228, signZ);
  root.add(sbFace);

  // ---- Striped Canvas Awning Canopy projecting over entrance
  const awY = frontY - 0.62, awZ = plinth + H1 - 0.42;
  const stripes = 12, sw = (W + 0.1) / stripes;
  for (let i = 0; i < stripes; i++) {
    const sx = -(W + 0.1) / 2 + (i + 0.5) * sw;
    addBox([sw - 0.005, 1.15, 0.06], [sx, awY, awZ], i % 2 === 0 ? mBrand : mTrim, 0.006, [0.32, 0, 0]);
    // Hanging front valance flap
    addBox([sw - 0.005, 0.04, 0.2], [sx, frontY - 1.15, awZ - 0.26], i % 2 === 0 ? mBrand : mTrim, 0.005);
  }

  // ---- Outdoor Cold Drink Chiller / Vending Cooler on Left Terrace
  const chX = -W / 2 + 0.62, chY = frontY - 0.42;
  addBox([0.74, 0.58, 1.48], [chX, chY, plinth + 0.74], mBrand2, 0.016);
  const chGlassG = new THREE.PlaneGeometry(0.58, 1.05);
  chGlassG.rotateX(PI / 2);
  const chFace = new THREE.Mesh(chGlassG, mShopInterior);
  chFace.position.set(chX, chY - 0.295, plinth + 0.82); root.add(chFace);

  // ---- Second Floor: Apartment Balcony, Railing, Glowing Windows & AC Unit
  const f2Base = plinth + H1 + 0.72;
  // Projecting balcony slab + horizontal steel railing
  addBox([W - 0.3, 0.92, 0.12], [0, frontY - 0.44, f2Base], mConcrete, 0.012);
  addBox([W - 0.34, 0.05, 0.05], [0, frontY - 0.86, f2Base + 0.72], mMetal, 0.006);
  for (let i = 0; i < 11; i++) {
    const rx = -(W - 0.5) / 2 + (i / 10) * (W - 0.5);
    addBox([0.04, 0.04, 0.7], [rx, frontY - 0.86, f2Base + 0.36], mMetal, 0.004);
  }
  // Two upstairs glowing apartment windows
  for (const wx of [-1.6, 1.6]) {
    addBox([1.45, 0.1, 1.32], [wx, frontY - 0.03, f2Base + 0.95], mTrim, 0.01);
    const wg = new THREE.PlaneGeometry(1.25, 1.12);
    wg.rotateX(PI / 2);
    const wb = new THREE.Mesh(wg, mAptGlow);
    wb.position.set(wx, frontY - 0.085, f2Base + 0.95); root.add(wb);
    const wp = new THREE.Mesh(wg, mGlass);
    wp.position.set(wx, frontY - 0.095, f2Base + 0.95); root.add(wp);
    addBox([0.04, 0.05, 1.14], [wx, frontY - 0.095, f2Base + 0.95], mTrim, 0.004);
  }
  // Outdoor AC unit mounted on 2nd-floor balcony right wall
  addBox([0.62, 0.34, 0.44], [2.45, frontY - 0.24, f2Base + 0.34], mTrim, 0.012);
  const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 14), mMetal);
  fan.position.set(2.38, frontY - 0.42, f2Base + 0.34); root.add(fan);

  batchStaticMeshes(root, [], 'ruko_minimarket_01_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFD08A', 5.2, 11.0, 1.8);
    pl.position.set(0, frontY - 0.95, plinth + H1 - 0.65);
    root.add(pl);
  }

  function setLightsIntensity(mult = 1.0) {
    mSignGlow.emissiveIntensity = 0.25 + 0.95 * mult;
    mShopInterior.emissiveIntensity = 0.25 + 1.15 * mult;
    mAptGlow.emissiveIntensity = 0.25 + 1.05 * mult;
    if (pl) pl.intensity = 5.2 * mult;
  }

  return { group: root, setLightsIntensity, light: pl };
}
