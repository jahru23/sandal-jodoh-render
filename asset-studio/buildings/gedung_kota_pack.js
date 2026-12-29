// gedung_kota_pack.js: Dense Urban City Buildings & Indonesian Support Structures (Z-up, front = -Y, S = 0.25).
// Exports:
// - buildGedungKantor : 4-8 story Office / Apartment Tower with glass lobby, lit window grid, roof antenna/helipad/watertower
// - buildDeretRuko    : Multi-unit colorful Indonesian Shophouse Row (Warnet, Apotek, Bakery, Laundry)
// - buildPosKamling   : Classic Indonesian Neighborhood Guard Post (bale-bale, kentongan, limasan roof, warm bulb)
// - buildWarungTenda  : Bustling Roadside Street-Food Tent (printed cloth banner, dining table/benches, warm bulbs)
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

function makeTowerWindowTex(cols, rows, seed, wallHex, trimHex) {
  const R = mulberry32(seed);
  const w = 512, h = 512;
  const c = makeCanvas(w, h), x = c.getContext('2d');
  const em = makeCanvas(w, h), ex = em.getContext('2d');
  x.fillStyle = wallHex; x.fillRect(0, 0, w, h);
  ex.fillStyle = '#000000'; ex.fillRect(0, 0, w, h);

  const cw = w / cols, ch = h / rows;
  for (let r = 0; r < rows; r++) {
    // Horizontal floor spandrel accent band
    x.fillStyle = trimHex;
    x.fillRect(0, r * ch, w, Math.max(8, ch * 0.14));
    for (let col = 0; col < cols; col++) {
      const px = col * cw + cw * 0.14;
      const py = r * ch + ch * 0.22;
      const pw = cw * 0.72, ph = ch * 0.64;
      // Outer window frame
      x.fillStyle = '#2B3442';
      x.fillRect(px - 3, py - 3, pw + 6, ph + 6);

      const lit = R() > 0.36;
      if (lit) {
        const warm = R() > 0.3;
        const grad = x.createLinearGradient(px, py, px, py + ph);
        grad.addColorStop(0, warm ? '#FFE6A8' : '#D8ECFF');
        grad.addColorStop(1, warm ? '#F5AE58' : '#96C2E8');
        x.fillStyle = grad;
        x.fillRect(px, py, pw, ph);
        ex.fillStyle = warm ? '#FFCA78' : '#8FC4F2';
        ex.fillRect(px, py, pw, ph);
      } else {
        // Evening reflective dark blue-plum glass
        const grad = x.createLinearGradient(px, py, px, py + ph);
        grad.addColorStop(0, '#3C4E6E');
        grad.addColorStop(1, '#5F617A');
        x.fillStyle = grad;
        x.fillRect(px, py, pw, ph);
      }
      // Window mullion divider + subtle blinds
      x.fillStyle = '#2B3442';
      x.fillRect(px + pw * 0.48, py, 3, ph);
      if (R() > 0.5) {
        x.fillStyle = 'rgba(25,30,40,0.22)';
        x.fillRect(px, py, pw, ph * 0.32);
      }
    }
  }
  return {
    map: toTex(c, { srgb: true, repeat: false }),
    emissiveMap: toTex(em, { srgb: true, repeat: false }),
  };
}

function makeSignTex(title, sub, bgHex, fgHex = '#FFFDF5', accentHex = '#F4C94B') {
  const c = makeCanvas(512, 128), x = c.getContext('2d');
  x.fillStyle = bgHex; x.fillRect(0, 0, 512, 128);
  x.strokeStyle = accentHex; x.lineWidth = 8; x.strokeRect(8, 8, 496, 112);
  x.fillStyle = fgHex; x.font = '900 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(title, 256, sub ? 52 : 66);
  if (sub) {
    x.fillStyle = accentHex; x.font = 'bold 20px sans-serif';
    x.fillText(sub, 256, 98);
  }
  return toTex(c, { srgb: true, repeat: false });
}

function makeHelipadTex() {
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#4B505A'; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#F2C94C'; x.lineWidth = 14;
  x.beginPath(); x.arc(128, 128, 96, 0, PI * 2); x.stroke();
  x.fillStyle = '#F2C94C'; x.font = '900 132px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('H', 128, 134);
  return toTex(c, { srgb: true, repeat: false });
}

// ---------------------------------------------------------------------------
// 1. Multi-Story Office / Apartment Tower (Gedung Bertingkat 4-8 Lantai)
// ---------------------------------------------------------------------------
export function buildGedungKantor({
  floors = 5,
  width = 9.0,
  depth = 7.4,
  facadeColor = '#D9E0E8',
  accentColor = '#2F5C88',
  label = 'MENARA BLOX',
  roofFeature = 'antenna', // 'antenna' | 'helipad' | 'watertower'
  includeLight = false,
  seed = 101,
} = {}) {
  const root = new THREE.Group();
  root.name = `gedung_kantor_${floors}f`;

  const lobbyH = 3.1;
  const floorH = 2.45;
  const upperH = Math.max(2, floors - 1) * floorH;
  const totalH = lobbyH + upperH;

  const mWall = new THREE.MeshStandardMaterial({ color: facadeColor, roughness: 0.78 });
  const mAccent = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.62 });
  const mBase = new THREE.MeshStandardMaterial({ color: '#6E737D', roughness: 0.85 });
  const mDark = new THREE.MeshStandardMaterial({ color: '#282E38', roughness: 0.65, metalness: 0.35 });
  const mRoof = new THREE.MeshStandardMaterial({ color: '#5D626C', roughness: 0.9 });
  const mMetal = new THREE.MeshStandardMaterial({ color: '#BCC4CF', roughness: 0.38, metalness: 0.68 });
  const mLobbyGlass = new THREE.MeshStandardMaterial({
    color: '#FFE5AD',
    emissive: '#FFB357',
    emissiveIntensity: 1.35,
    roughness: 0.16,
  });

  const addBox = (size, loc, mat, bevel = 0.025) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Ground Lobby Base + Recessed Glowing Entrance + Canopy Awning
  addBox([width + 0.3, depth + 0.3, 0.28], [0, 0, 0.14], mBase, 0.015);
  addBox([width - 0.15, depth - 0.15, lobbyH], [0, 0, 0.28 + lobbyH / 2], mBase, 0.02);
  // Wide glowing ground-floor lobby storefront facing -Y
  addBox([width - 1.4, 0.14, lobbyH - 0.55], [0, -depth / 2 + 0.10, 0.28 + (lobbyH - 0.45) / 2], mLobbyGlass, 0.01);
  // Lobby pillars framing entrance
  for (const sx of [-1, 1]) {
    addBox([0.52, 0.52, lobbyH], [sx * (width / 2 - 0.32), -depth / 2 + 0.08, 0.28 + lobbyH / 2], mAccent, 0.015);
    addBox([0.36, 0.36, lobbyH], [sx * 1.45, -depth / 2 + 0.04, 0.28 + lobbyH / 2], mAccent, 0.012);
  }
  // Entrance canopy + glowing building nameplate
  addBox([4.6, 1.45, 0.22], [0, -depth / 2 - 0.65, 0.28 + lobbyH - 0.12], mAccent, 0.02);
  const signTex = makeSignTex(label, 'OFFICE & RESIDENCE', accentColor);
  const mSign = new THREE.MeshStandardMaterial({
    map: signTex,
    emissiveMap: signTex,
    emissive: '#FFE8B8',
    emissiveIntensity: 0.75,
    roughness: 0.35,
  });
  const sg = new THREE.PlaneGeometry(4.2, 0.78);
  sg.rotateX(PI / 2);
  const sm = new THREE.Mesh(sg, mSign);
  sm.position.set(0, -depth / 2 - 1.38, 0.28 + lobbyH + 0.18);
  root.add(sm);
  addBox([4.35, 0.16, 0.88], [0, -depth / 2 - 1.28, 0.28 + lobbyH + 0.18], mDark, 0.015);

  // Upper Tower Core + Corner Architectural Pilasters + Window Grid Facades
  const upZ = 0.28 + lobbyH + upperH / 2;
  addBox([width, depth, upperH], [0, 0, upZ], mWall, 0.03);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    addBox([0.54, 0.54, upperH + 0.3], [sx * (width / 2 - 0.12), sy * (depth / 2 - 0.12), upZ], mAccent, 0.02);
  }
  // Vertical accent fin down front center
  addBox([0.36, 0.26, upperH], [0, -depth / 2 - 0.04, upZ], mAccent, 0.015);

  const winCols = Math.max(4, Math.round(width / 1.45));
  const winRows = Math.max(2, floors - 1);
  const fTex = makeTowerWindowTex(winCols, winRows, seed, facadeColor, accentColor);
  const mFacade = new THREE.MeshStandardMaterial({
    map: fTex.map,
    emissiveMap: fTex.emissiveMap,
    emissive: '#FFD08A',
    emissiveIntensity: 1.05,
    roughness: 0.45,
  });
  const sTex = makeTowerWindowTex(Math.max(3, Math.round(depth / 1.5)), winRows, seed + 17, facadeColor, accentColor);
  const mSideFacade = new THREE.MeshStandardMaterial({
    map: sTex.map,
    emissiveMap: sTex.emissiveMap,
    emissive: '#FFD08A',
    emissiveIntensity: 1.05,
    roughness: 0.45,
  });

  // Apply crisp outward-facing window planes on all 4 facades
  const frontPlane = new THREE.PlaneGeometry(width - 0.92, upperH - 0.25);
  frontPlane.rotateX(PI / 2);
  const fp = new THREE.Mesh(frontPlane, mFacade);
  fp.position.set(0, -depth / 2 - 0.015, upZ);
  root.add(fp);

  const backPlane = new THREE.PlaneGeometry(width - 0.92, upperH - 0.25);
  backPlane.rotateX(PI / 2); backPlane.rotateZ(PI);
  const bp = new THREE.Mesh(backPlane, mFacade);
  bp.position.set(0, depth / 2 + 0.015, upZ);
  root.add(bp);

  for (const sx of [-1, 1]) {
    const spGeo = new THREE.PlaneGeometry(depth - 0.92, upperH - 0.25);
    spGeo.rotateX(PI / 2); spGeo.rotateZ(sx > 0 ? PI / 2 : -PI / 2);
    const sp = new THREE.Mesh(spGeo, mSideFacade);
    sp.position.set(sx * (width / 2 + 0.015), 0, upZ);
    root.add(sp);
  }

  // Rooftop Parapet Wall, Roof Deck, Stairwell Penthouse & HVAC Chillers
  const roofZ = 0.28 + totalH;
  addBox([width + 0.24, depth + 0.24, 0.22], [0, 0, roofZ + 0.11], mAccent, 0.02);
  addBox([width - 0.2, depth - 0.2, 0.10], [0, 0, roofZ + 0.24], mRoof, 0.01);
  // Parapet walls
  for (const sy of [-depth / 2 + 0.14, depth / 2 - 0.14]) {
    addBox([width, 0.24, 0.72], [0, sy, roofZ + 0.56], mWall, 0.012);
  }
  for (const sx of [-width / 2 + 0.14, width / 2 - 0.14]) {
    addBox([0.24, depth - 0.4, 0.72], [sx, 0, roofZ + 0.56], mWall, 0.012);
  }
  // Mechanical penthouse + HVAC boxes
  addBox([2.4, 2.0, 1.85], [-width / 4, depth / 4, roofZ + 1.16], mBase, 0.02);
  addBox([1.15, 0.88, 0.72], [width / 4, depth / 4, roofZ + 0.62], mMetal, 0.015);
  addBox([1.15, 0.88, 0.72], [width / 4, depth / 4 - 1.15, roofZ + 0.62], mMetal, 0.015);

  // Rooftop Hero Feature (Antenna with Blinking Red Beacon / Helipad / Water Tower)
  let mBeacon = null;
  if (roofFeature === 'antenna') {
    const mastH = 4.6;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.16, mastH, 8), mMetal);
    mast.rotation.x = PI / 2; mast.position.set(-width / 4, depth / 4, roofZ + 2.08 + mastH / 2);
    mast.castShadow = true; root.add(mast);
    // Red/white crossbars
    const mRed = new THREE.MeshStandardMaterial({ color: '#D93B2B', roughness: 0.5 });
    for (const hz of [1.2, 2.5, 3.6]) {
      addBox([1.1 - hz * 0.16, 0.10, 0.10], [-width / 4, depth / 4, roofZ + 2.08 + hz], mRed, 0.008);
    }
    mBeacon = new THREE.MeshStandardMaterial({
      color: '#FF3B30',
      emissive: '#FF2D20',
      emissiveIntensity: 3.2,
      roughness: 0.2,
    });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), mBeacon);
    bulb.position.set(-width / 4, depth / 4, roofZ + 2.08 + mastH + 0.12);
    root.add(bulb);
  } else if (roofFeature === 'helipad') {
    const hp = new THREE.Mesh(
      new THREE.PlaneGeometry(4.2, 4.2),
      new THREE.MeshStandardMaterial({ map: makeHelipadTex(), roughness: 0.82 })
    );
    hp.position.set(0.6, -0.5, roofZ + 0.31);
    root.add(hp);
  } else if (roofFeature === 'watertower') {
    const wx = width / 4, wy = -depth / 5;
    for (const lx of [-0.55, 0.55]) for (const ly of [-0.55, 0.55]) {
      addBox([0.12, 0.12, 1.45], [wx + lx, wy + ly, roofZ + 0.98], mDark, 0.008);
    }
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 1.65, 14), mMetal);
    tank.rotation.x = PI / 2; tank.position.set(wx, wy, roofZ + 2.48); tank.castShadow = true; root.add(tank);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.98, 0.52, 14), mAccent);
    cap.rotation.x = PI / 2; cap.position.set(wx, wy, roofZ + 3.55); root.add(cap);
  }

  batchStaticMeshes(root, [], `${root.name}_static_merged`);

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFCA7E', 3.4, 9.5, 1.8);
    pl.position.set(0, -depth / 2 - 1.1, 2.35);
    root.add(pl);
  }

  let lightMult = 1.0;
  function update(t) {
    if (mBeacon) {
      const blink = Math.sin(t * 3.8 + seed) > 0.15 ? 3.5 : 0.2;
      mBeacon.emissiveIntensity = blink * Math.max(0.25, lightMult);
    }
  }

  function setLightsIntensity(mult = 1.0) {
    lightMult = mult;
    mLobbyGlass.emissiveIntensity = 0.25 + 1.1 * mult;
    mFacade.emissiveIntensity = 0.15 + 0.9 * mult;
    mSideFacade.emissiveIntensity = 0.15 + 0.9 * mult;
    mSign.emissiveIntensity = 0.15 + 0.6 * mult;
    if (pl) pl.intensity = 3.4 * mult;
  }

  return { group: root, width, depth, totalH, update, setLightsIntensity, light: pl };
}

// ---------------------------------------------------------------------------
// 2. Colorful Indonesian Commercial Shophouse Row (Deretan Ruko 2-3 Unit)
// ---------------------------------------------------------------------------
export function buildDeretRuko({
  shops = [
    { name: 'WARNET 24J', sub: 'GAMING · PRINT · WIFI', wall: '#EAE2D0', accent: '#1D4ED8', awning: '#2563EB' },
    { name: 'APOTEK SEHAT', sub: 'OBAT · VITAMIN 24 JAM', wall: '#E4EFE8', accent: '#15803D', awning: '#16A34A' },
    { name: 'TOKO ROTI', sub: 'ROTI HANGAT & KOPI', wall: '#F5E6D3', accent: '#B45309', awning: '#D97706' },
  ],
  unitWidth = 4.2,
  depth = 6.8,
  includeLight = false,
} = {}) {
  const root = new THREE.Group();
  root.name = 'deret_ruko';

  const totalW = shops.length * unitWidth;
  const mConcrete = new THREE.MeshStandardMaterial({ color: '#9C988F', roughness: 0.88 });
  const mDark = new THREE.MeshStandardMaterial({ color: '#272C36', roughness: 0.68 });
  const mRoof = new THREE.MeshStandardMaterial({ color: '#585E68', roughness: 0.9 });
  const mMetal = new THREE.MeshStandardMaterial({ color: '#C6CDD6', roughness: 0.4, metalness: 0.6 });
  const mShopGlow = new THREE.MeshStandardMaterial({
    color: '#FFF1C8',
    emissive: '#FFC266',
    emissiveIntensity: 1.45,
    roughness: 0.18,
  });
  const mWinUp = new THREE.MeshStandardMaterial({
    color: '#FFE6B0',
    emissive: '#FFAE52',
    emissiveIntensity: 1.15,
    roughness: 0.22,
  });

  const addBox = (size, loc, mat, bevel = 0.018, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Shared sidewalk apron + roof slab
  addBox([totalW + 0.2, depth + 0.8, 0.16], [0, -0.25, 0.08], mConcrete, 0.01);
  const fz = 0.16, h1 = 3.15, h2 = 2.85, totalH = h1 + h2;
  const signMats = [];

  shops.forEach((sh, idx) => {
    const ux = -totalW / 2 + (idx + 0.5) * unitWidth;
    const mWall = new THREE.MeshStandardMaterial({ color: sh.wall, roughness: 0.82 });
    const mAccent = new THREE.MeshStandardMaterial({ color: sh.accent, roughness: 0.55 });
    const mAwn = new THREE.MeshStandardMaterial({ color: sh.awning, roughness: 0.72 });

    // Main 2-story unit shell
    addBox([unitWidth - 0.06, depth, totalH], [ux, 0, fz + totalH / 2], mWall, 0.02);
    // Decorative top parapet crown
    addBox([unitWidth, 0.34, 0.72], [ux, -depth / 2 + 0.16, fz + totalH + 0.34], mAccent, 0.018);
    // Ground floor glowing glass storefront + door frame
    addBox([unitWidth - 0.76, 0.12, 2.38], [ux, -depth / 2 - 0.01, fz + 1.24], mShopGlow, 0.01);
    addBox([0.14, 0.18, 2.48], [ux - 0.38, -depth / 2 - 0.02, fz + 1.26], mDark, 0.008);
    // Sloped canvas storefront awning
    addBox([unitWidth - 0.24, 1.05, 0.10], [ux, -depth / 2 - 0.48, fz + 2.66], mAwn, 0.012, [-0.34, 0, 0]);
    // Glowing shop signboard above awning
    const sTex = makeSignTex(sh.name, sh.sub, sh.accent);
    const mSign = new THREE.MeshStandardMaterial({
      map: sTex,
      emissiveMap: sTex,
      emissive: '#FFF2CC',
      emissiveIntensity: 0.85,
      roughness: 0.32,
    });
    signMats.push(mSign);
    addBox([unitWidth - 0.30, 0.18, 0.82], [ux, -depth / 2 - 0.10, fz + 3.32], mDark, 0.012);
    const sg = new THREE.PlaneGeometry(unitWidth - 0.42, 0.74);
    sg.rotateX(PI / 2);
    const sm = new THREE.Mesh(sg, mSign);
    sm.position.set(ux, -depth / 2 - 0.20, fz + 3.32);
    root.add(sm);

    // 2nd Floor Recessed Balcony + Railing + Glowing Windows + Outdoor AC Unit
    addBox([unitWidth - 0.26, 0.78, 0.14], [ux, -depth / 2 - 0.34, fz + h1 + 0.68], mConcrete, 0.012);
    addBox([unitWidth - 0.28, 0.05, 0.06], [ux, -depth / 2 - 0.70, fz + h1 + 1.48], mDark, 0.005);
    for (let r = -3; r <= 3; r++) {
      addBox([0.04, 0.04, 0.76], [ux + r * ((unitWidth - 0.5) / 6), -depth / 2 - 0.70, fz + h1 + 1.10], mDark, 0.004);
    }
    for (const wx of [-0.85, 0.85]) {
      addBox([1.15, 0.12, 1.38], [ux + wx, -depth / 2 - 0.01, fz + h1 + 1.72], mWinUp, 0.01);
      addBox([1.24, 0.08, 0.08], [ux + wx, -depth / 2 - 0.04, fz + h1 + 1.02], mDark, 0.006);
    }
    // AC outdoor condenser box on balcony corner
    addBox([0.56, 0.28, 0.44], [ux + unitWidth / 2 - 0.48, -depth / 2 - 0.18, fz + h1 + 1.05], mMetal, 0.01);
  });

  // Flat roof slab
  addBox([totalW - 0.1, depth - 0.1, 0.16], [0, 0, fz + totalH + 0.08], mRoof, 0.01);

  batchStaticMeshes(root, [], 'deret_ruko_static_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFC773', 3.4, 11.0, 1.7);
    pl.position.set(0, -depth / 2 - 1.2, 2.4);
    root.add(pl);
  }

  function setLightsIntensity(mult = 1.0) {
    mShopGlow.emissiveIntensity = 0.25 + 1.2 * mult;
    mWinUp.emissiveIntensity = 0.2 + 0.95 * mult;
    for (const ms of signMats) ms.emissiveIntensity = 0.15 + 0.7 * mult;
    if (pl) pl.intensity = 3.4 * mult;
  }

  return { group: root, width: totalW, depth, setLightsIntensity, light: pl };
}

// ---------------------------------------------------------------------------
// 3. Indonesian Pos Kamling / Neighborhood Guard Post
// ---------------------------------------------------------------------------
export function buildPosKamling({
  label = 'POS KAMLING RT 04',
  includeLight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'pos_kamling';

  const mBase = new THREE.MeshStandardMaterial({ color: '#C8C2B6', roughness: 0.86 });
  const mTile = new THREE.MeshStandardMaterial({ color: '#DED7C8', roughness: 0.62 });
  const mWood = new THREE.MeshStandardMaterial({ color: '#8A5631', roughness: 0.76 });
  const mWoodDark = new THREE.MeshStandardMaterial({ color: '#5E381E', roughness: 0.8 });
  const mRoof = new THREE.MeshStandardMaterial({ color: '#A53D2C', roughness: 0.88 });
  const mBamboo = new THREE.MeshStandardMaterial({ color: '#C49A52', roughness: 0.72 });
  const mBulb = new THREE.MeshStandardMaterial({
    color: '#FFF6D0',
    emissive: '#FFB84D',
    emissiveIntensity: 3.0,
    roughness: 0.2,
  });

  const addBox = (size, loc, mat, bevel = 0.015) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const W = 2.8, D = 2.4;
  // Raised concrete & tile platform + front step
  addBox([W + 0.25, D + 0.25, 0.34], [0, 0, 0.17], mBase, 0.015);
  addBox([W, D, 0.05], [0, 0, 0.365], mTile, 0.008);
  addBox([1.25, 0.42, 0.18], [0, -D / 2 - 0.22, 0.09], mBase, 0.012);

  const pz = 0.39, postH = 2.15;
  // 4 corner wooden posts + top eaves frame
  for (const sx of [-W / 2 + 0.14, W / 2 - 0.14]) for (const sy of [-D / 2 + 0.14, D / 2 - 0.14]) {
    addBox([0.14, 0.14, postH], [sx, sy, pz + postH / 2], mWoodDark, 0.01);
  }
  addBox([W + 0.15, D + 0.15, 0.14], [0, 0, pz + postH], mWoodDark, 0.012);
  // Back half-wall & wooden sitting bench (bale-bale)
  addBox([W - 0.28, 0.12, 0.92], [0, D / 2 - 0.14, pz + 0.46], mWood, 0.012);
  addBox([W - 0.32, 0.85, 0.10], [0, D / 2 - 0.58, pz + 0.38], mWood, 0.015);
  for (const lx of [-0.95, 0.95]) addBox([0.10, 0.10, 0.38], [lx, D / 2 - 0.92, pz + 0.19], mWoodDark, 0.008);
  // Side wooden railings
  for (const sx of [-W / 2 + 0.14, W / 2 - 0.14]) {
    addBox([0.08, D - 0.34, 0.68], [sx, 0, pz + 0.34], mWood, 0.01);
  }
  // Iconic hanging bamboo Kentongan on front-right pillar!
  const kent = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 10), mBamboo);
  kent.rotation.x = PI / 2; kent.position.set(W / 2 - 0.38, -D / 2 + 0.14, pz + 1.48); kent.castShadow = true; root.add(kent);
  addBox([0.03, 0.06, 0.36], [W / 2 - 0.38, -D / 2 + 0.08, pz + 1.48], mWoodDark, 0.004); // sound slit

  // Pyramid terracotta roof (limasan)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(2.42, 1.15, 4), mRoof);
  roof.rotation.x = PI / 2; roof.rotation.y = PI / 4;
  roof.scale.set(1.08, 1.0, 0.96);
  roof.position.set(0, 0, pz + postH + 0.56);
  roof.castShadow = roof.receiveShadow = true;
  root.add(roof);

  // Front signboard ("POS KAMLING RT 04")
  const sTex = makeSignTex(label, 'TAMU WAJIB LAPOR 1x24 JAM', '#1F4E3D');
  const mSign = new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.45 });
  const sg = new THREE.PlaneGeometry(2.15, 0.48);
  sg.rotateX(PI / 2);
  const sm = new THREE.Mesh(sg, mSign);
  sm.position.set(0, -D / 2 - 0.09, pz + postH + 0.02);
  root.add(sm);

  // Hanging warm bulb
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mBulb);
  bulb.position.set(0, 0, pz + postH - 0.24);
  root.add(bulb);

  batchStaticMeshes(root, [], 'pos_kamling_static_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFBC58', 3.0, 7.5, 1.8);
    pl.position.set(0, -0.2, pz + postH - 0.34);
    root.add(pl);
  }

  function setLightsIntensity(mult = 1.0) {
    mBulb.emissiveIntensity = 0.25 + 2.75 * mult;
    if (pl) pl.intensity = 3.0 * mult;
  }

  return { group: root, setLightsIntensity, light: pl };
}

// ---------------------------------------------------------------------------
// 4. Bustling Indonesian Street-Food Tent (Warung Tenda Pecel Lele / Kopi)
// ---------------------------------------------------------------------------
export function buildWarungTenda({
  label = 'PECEL LELE LAMONGAN',
  sub = 'AYAM GORENG • SOTO • ES TEH',
  tentColor = '#2563EB',
  accentColor = '#F59E0B',
  includeLight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'warung_tenda';

  const W = 4.6, D = 2.7, H = 2.35;
  const mTent = new THREE.MeshStandardMaterial({ color: tentColor, roughness: 0.82, side: THREE.DoubleSide });
  const mPole = new THREE.MeshStandardMaterial({ color: '#9BA3AF', roughness: 0.42, metalness: 0.72 });
  const mWood = new THREE.MeshStandardMaterial({ color: '#966238', roughness: 0.76 });
  const mBench = new THREE.MeshStandardMaterial({ color: '#D9534F', roughness: 0.58 });
  const mGlass = new THREE.MeshPhysicalMaterial({ color: '#DCEEFB', roughness: 0.1, transparent: true, opacity: 0.38 });
  const mBulb = new THREE.MeshStandardMaterial({
    color: '#FFF6CF',
    emissive: '#FFBE55',
    emissiveIntensity: 3.2,
    roughness: 0.2,
  });

  const addBox = (size, loc, mat, bevel = 0.012, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Steel frame poles
  for (const sx of [-W / 2 + 0.08, 0, W / 2 - 0.08]) for (const sy of [-D / 2 + 0.08, D / 2 - 0.08]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, H, 8), mPole);
    pole.rotation.x = PI / 2; pole.position.set(sx, sy, H / 2); pole.castShadow = true; root.add(pole);
  }
  // Pitched tarpaulin tent roof (two angled panels)
  addBox([W + 0.26, D * 0.58, 0.06], [0, -D * 0.26, H + 0.16], mTent, 0.008, [0.22, 0, 0]);
  addBox([W + 0.26, D * 0.58, 0.06], [0, D * 0.26, H + 0.16], mTent, 0.008, [-0.22, 0, 0]);

  // Iconic Printed Street-Food Cloth Banner Skirt wrapping lower front & sides!
  const bannerTex = makeSignTex(label, sub, accentColor, '#1C1917', '#D92B2B');
  const mBanner = new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.78, side: THREE.DoubleSide });
  // Front upper valance + lower skirt
  const valGeo = new THREE.PlaneGeometry(W - 0.1, 0.56);
  valGeo.rotateX(PI / 2);
  const val = new THREE.Mesh(valGeo, mBanner);
  val.position.set(0, -D / 2 + 0.02, H - 0.28);
  root.add(val);

  const backSkirt = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.04, 1.55), mTent);
  backSkirt.position.set(0, D / 2 - 0.06, 0.92); root.add(backSkirt);
  for (const sx of [-1, 1]) {
    const sideSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.04, D - 0.14, 1.45), mTent);
    sideSkirt.position.set(sx * (W / 2 - 0.06), 0, 0.88); root.add(sideSkirt);
  }

  // Long Dining Table + Red Plastic Benches + Glass Food Etalase
  addBox([2.45, 0.78, 0.06], [-0.55, -0.15, 0.72], mWood, 0.01);
  for (const lx of [-1.62, 0.52]) for (const ly of [-0.46, 0.16]) {
    addBox([0.06, 0.06, 0.70], [lx, ly, 0.35], mWood, 0.005);
  }
  for (const by of [-0.78, 0.48]) {
    addBox([2.35, 0.32, 0.05], [-0.55, by, 0.42], mBench, 0.008);
    for (const lx of [-1.52, 0.42]) addBox([0.05, 0.28, 0.40], [lx, by, 0.20], mPole, 0.004);
  }
  // Right-side food showcase counter
  addBox([1.12, 0.72, 0.76], [1.45, 0.15, 0.38], mWood, 0.012);
  const etGlass = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.58, 0.52), mGlass);
  etGlass.position.set(1.45, 0.15, 1.02); root.add(etGlass);

  // Two hanging warm tungsten bulbs
  for (const bx of [-1.0, 1.1]) {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), mBulb);
    bulb.position.set(bx, -0.1, H - 0.25);
    root.add(bulb);
  }

  batchStaticMeshes(root, [], 'warung_tenda_static_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFC060', 3.6, 8.5, 1.75);
    pl.position.set(0, -0.2, H - 0.38);
    root.add(pl);
  }

  function setLightsIntensity(mult = 1.0) {
    mBulb.emissiveIntensity = 0.25 + 2.95 * mult;
    if (pl) pl.intensity = 3.6 * mult;
  }

  return { group: root, setLightsIntensity, light: pl };
}
