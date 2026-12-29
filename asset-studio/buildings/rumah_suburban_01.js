// roblox_house.js: Detailed reusable 3D Roblox-scale suburban house asset (Z-up set coordinates:
// x = right, y = depth into set, z = up, front facade faces -y).
// Sized accurately for studio R6 Roblox avatars (S = 0.25 -> ~1.35m tall, ~0.90m wide).
// Zero external texture files required: generates PBR Canvas2D color (sRGB) + bump + roughness maps.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { projBoxGeo } from '../core/geo_utils.js';

const PI = Math.PI;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTex(canvas, { srgb = true, repeat = true, anisotropy = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------------------
// Procedural PBR Texture Generators (Albedo sRGB + Linear Bump + Linear Rough)
// ---------------------------------------------------------------------------
const _houseTexCache = new Map();
export function createHouseTextures({
  wallColor = '#EDE0C8',
  roofColor = '#8F4434',
  brickColor = '#9B513B',
  woodColor = '#8C5936',
  seed = 17,
} = {}) {
  const cacheKey = `${wallColor}|${roofColor}|${brickColor}|${woodColor}|${seed}`;
  if (_houseTexCache.has(cacheKey)) return _houseTexCache.get(cacheKey);
  const R = mulberry32(seed);

  // 1. Horizontal Clapboard Wood Siding (Albedo + Bump + Roughness)
  const siding = (() => {
    const W = 512, H = 512, planks = 10, ph = H / planks;
    const cCol = makeCanvas(W, H), xCol = cCol.getContext('2d');
    const cBmp = makeCanvas(W, H), xBmp = cBmp.getContext('2d');
    const cRgh = makeCanvas(W, H), xRgh = cRgh.getContext('2d');
    const base = new THREE.Color(wallColor);

    for (let i = 0; i < planks; i++) {
      const y0 = i * ph;
      const tone = (R() - 0.5) * 0.045;
      const col = base.clone().offsetHSL(0, (R() - 0.5) * 0.03, tone);
      const grad = xCol.createLinearGradient(0, y0, 0, y0 + ph);
      grad.addColorStop(0, '#' + col.clone().offsetHSL(0, 0, 0.035).getHexString());
      grad.addColorStop(0.78, '#' + col.getHexString());
      grad.addColorStop(0.92, '#' + col.clone().offsetHSL(0, 0.02, -0.07).getHexString());
      grad.addColorStop(1, '#' + col.clone().offsetHSL(0, 0.02, -0.14).getHexString());
      xCol.fillStyle = grad;
      xCol.fillRect(0, y0, W, ph + 1);

      // Subtle wood grain lines
      for (let g = 0; g < 18; g++) {
        const gy = y0 + R() * (ph - 4);
        xCol.fillStyle = `rgba(90,65,40,${(0.025 + R() * 0.035).toFixed(3)})`;
        xCol.fillRect(0, gy, W, 1 + R() * 1.4);
      }

      // Vertical butt joint on alternate boards
      const jx = Math.floor(((i * 197 + 80) % W));
      xCol.fillStyle = 'rgba(45,35,25,0.16)';
      xCol.fillRect(jx, y0, 2, ph);

      // Bump: sloped lap-siding wedge (high at bottom edge, tucked at top edge)
      const bGrad = xBmp.createLinearGradient(0, y0, 0, y0 + ph);
      bGrad.addColorStop(0, '#555555');
      bGrad.addColorStop(0.86, '#DCDCDC');
      bGrad.addColorStop(0.94, '#F5F5F5');
      bGrad.addColorStop(1, '#1E1E1E');
      xBmp.fillStyle = bGrad;
      xBmp.fillRect(0, y0, W, ph + 1);
      xBmp.fillStyle = '#2A2A2A';
      xBmp.fillRect(jx, y0, 2, ph);

      // Roughness: mostly matte painted wood (0.68..0.82)
      const rv = Math.floor(175 + R() * 28);
      xRgh.fillStyle = `rgb(${rv},${rv},${rv})`;
      xRgh.fillRect(0, y0, W, ph + 1);
    }
    return {
      map: toTex(cCol, { srgb: true }),
      bumpMap: toTex(cBmp, { srgb: false }),
      roughnessMap: toTex(cRgh, { srgb: false }),
    };
  })();

  // 2. Overlapping Terracotta / Architectural Shingle Roof Tiles
  const roof = (() => {
    const W = 512, H = 512, rows = 10, cols = 8;
    const rh = H / rows, cw = W / cols;
    const cCol = makeCanvas(W, H), xCol = cCol.getContext('2d');
    const cBmp = makeCanvas(W, H), xBmp = cBmp.getContext('2d');
    const cRgh = makeCanvas(W, H), xRgh = cRgh.getContext('2d');
    const base = new THREE.Color(roofColor);

    xCol.fillStyle = '#2B1612';
    xCol.fillRect(0, 0, W, H);
    xBmp.fillStyle = '#202020';
    xBmp.fillRect(0, 0, W, H);
    xRgh.fillStyle = '#B8B8B8';
    xRgh.fillRect(0, 0, W, H);

    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x0 = c * cw + off;
        const col = base.clone().offsetHSL((R() - 0.5) * 0.03, (R() - 0.5) * 0.08, (R() - 0.5) * 0.08);
        const g = xCol.createLinearGradient(0, y0, 0, y0 + rh);
        g.addColorStop(0, '#' + col.clone().offsetHSL(0, 0, -0.06).getHexString());
        g.addColorStop(0.65, '#' + col.getHexString());
        g.addColorStop(0.92, '#' + col.clone().offsetHSL(0, 0.02, 0.05).getHexString());
        g.addColorStop(1, '#' + col.clone().offsetHSL(0, 0.04, -0.14).getHexString());
        xCol.fillStyle = g;
        xCol.fillRect(x0 + 1.5, y0 + 1, cw - 3, rh - 2);

        // Subtle curved tile highlight ridge
        xCol.fillStyle = 'rgba(255,225,195,0.08)';
        xCol.fillRect(x0 + 6, y0 + 3, cw * 0.35, rh - 8);

        // Bump height
        const bg = xBmp.createLinearGradient(0, y0, 0, y0 + rh);
        bg.addColorStop(0, '#585858');
        bg.addColorStop(0.82, '#D8D8D8');
        bg.addColorStop(0.95, '#FFFFFF');
        bg.addColorStop(1, '#1A1A1A');
        xBmp.fillStyle = bg;
        xBmp.fillRect(x0 + 2, y0 + 1, cw - 4, rh - 2);

        // Matte terracotta/shingle roughness (0.84..0.96 -> no purple sky glare on porch roof)
        const rv = Math.floor(215 + R() * 32);
        xRgh.fillStyle = `rgb(${rv},${rv},${rv})`;
        xRgh.fillRect(x0 + 2, y0 + 1, cw - 4, rh - 2);
      }
    }
    return {
      map: toTex(cCol, { srgb: true }),
      bumpMap: toTex(cBmp, { srgb: false }),
      roughnessMap: toTex(cRgh, { srgb: false }),
    };
  })();

  // 3. Rustic Foundation & Chimney Brick
  const brick = (() => {
    const W = 512, H = 512, rows = 12, cols = 6;
    const rh = H / rows, cw = W / cols;
    const cCol = makeCanvas(W, H), xCol = cCol.getContext('2d');
    const cBmp = makeCanvas(W, H), xBmp = cBmp.getContext('2d');
    const base = new THREE.Color(brickColor);

    xCol.fillStyle = '#C9BFA9'; // warm mortar
    xCol.fillRect(0, 0, W, H);
    xBmp.fillStyle = '#2A2A2A';
    xBmp.fillRect(0, 0, W, H);

    for (let r = 0; r < rows; r++) {
      const y0 = r * rh;
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x0 = c * cw + off;
        const col = base.clone().offsetHSL((R() - 0.5) * 0.035, (R() - 0.5) * 0.1, (R() - 0.5) * 0.09);
        xCol.fillStyle = '#' + col.getHexString();
        xCol.fillRect(x0 + 3, y0 + 3, cw - 6, rh - 6);
        // Subtle texture speckles
        for (let s = 0; s < 10; s++) {
          xCol.fillStyle = R() > 0.5 ? 'rgba(255,235,210,0.08)' : 'rgba(30,15,10,0.12)';
          xCol.fillRect(x0 + 4 + R() * (cw - 10), y0 + 4 + R() * (rh - 10), 4, 3);
        }
        const bv = Math.floor(190 + R() * 55);
        xBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
        xBmp.fillRect(x0 + 3, y0 + 3, cw - 6, rh - 6);
      }
    }
    return {
      map: toTex(cCol, { srgb: true }),
      bumpMap: toTex(cBmp, { srgb: false }),
    };
  })();

  // 4. Weathered Cedar Porch Deck Planks
  const deckWood = (() => {
    const W = 512, H = 512, planks = 8, ph = H / planks;
    const cCol = makeCanvas(W, H), xCol = cCol.getContext('2d');
    const cBmp = makeCanvas(W, H), xBmp = cBmp.getContext('2d');
    const base = new THREE.Color(woodColor);

    xCol.fillStyle = '#2D1B10';
    xCol.fillRect(0, 0, W, H);
    xBmp.fillStyle = '#181818';
    xBmp.fillRect(0, 0, W, H);

    for (let i = 0; i < planks; i++) {
      const y0 = i * ph;
      const col = base.clone().offsetHSL((R() - 0.5) * 0.02, (R() - 0.5) * 0.06, (R() - 0.5) * 0.07);
      xCol.fillStyle = '#' + col.getHexString();
      xCol.fillRect(0, y0 + 2, W, ph - 4);
      xBmp.fillStyle = '#D4D4D4';
      xBmp.fillRect(0, y0 + 2, W, ph - 4);

      for (let g = 0; g < 22; g++) {
        const gy = y0 + 3 + R() * (ph - 7);
        xCol.fillStyle = R() > 0.4 ? 'rgba(40,22,10,0.12)' : 'rgba(255,215,170,0.08)';
        xCol.fillRect(0, gy, W, 1.5);
      }
      // Subtle nail dots
      for (const nx of [28, W - 28]) {
        xCol.fillStyle = 'rgba(30,20,15,0.45)';
        xCol.beginPath(); xCol.arc(nx, y0 + ph * 0.3, 2.2, 0, PI * 2); xCol.fill();
        xCol.beginPath(); xCol.arc(nx, y0 + ph * 0.7, 2.2, 0, PI * 2); xCol.fill();
      }
    }
    return {
      map: toTex(cCol, { srgb: true }),
      bumpMap: toTex(cBmp, { srgb: false }),
    };
  })();

  // 5. Stone Flagstone / Walkway Pavers
  const stone = (() => {
    const W = 512, H = 512;
    const cCol = makeCanvas(W, H), xCol = cCol.getContext('2d');
    const cBmp = makeCanvas(W, H), xBmp = cBmp.getContext('2d');
    xCol.fillStyle = '#6E6659';
    xCol.fillRect(0, 0, W, H);
    xBmp.fillStyle = '#303030';
    xBmp.fillRect(0, 0, W, H);

    const rows = 6, cols = 4, rh = H / rows, cw = W / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const x0 = c * cw + off, y0 = r * rh;
        const l = 0.52 + (R() - 0.5) * 0.14;
        const col = new THREE.Color().setHSL(0.09 + (R() - 0.5) * 0.03, 0.14, l);
        xCol.fillStyle = '#' + col.getHexString();
        xCol.beginPath();
        xCol.roundRect(x0 + 4, y0 + 4, cw - 8, rh - 8, 8);
        xCol.fill();

        const bv = Math.floor(175 + R() * 65);
        xBmp.fillStyle = `rgb(${bv},${bv},${bv})`;
        xBmp.beginPath();
        xBmp.roundRect(x0 + 4, y0 + 4, cw - 8, rh - 8, 8);
        xBmp.fill();
      }
    }
    return {
      map: toTex(cCol, { srgb: true }),
      bumpMap: toTex(cBmp, { srgb: false }),
    };
  })();

  // 6. Warm Glowing Interior Window Backdrop (Curtains + Lamp Glow + Cozy Room)
  const warmRoom = (() => {
    const W = 256, H = 256;
    const c = makeCanvas(W, H), x = c.getContext('2d');
    // Warm tungsten room glow gradient
    const rg = x.createRadialGradient(W * 0.5, H * 0.56, 12, W * 0.5, H * 0.52, W * 0.72);
    rg.addColorStop(0, '#FFF4C8');
    rg.addColorStop(0.45, '#FFB85C');
    rg.addColorStop(0.85, '#C96C34');
    rg.addColorStop(1, '#68301B');
    x.fillStyle = rg;
    x.fillRect(0, 0, W, H);

    // Subtle interior furniture silhouette (lamp shade & shelf)
    x.fillStyle = 'rgba(110, 48, 22, 0.35)';
    x.fillRect(28, 178, 200, 14);
    x.beginPath();
    x.moveTo(106, 145); x.lineTo(150, 145); x.lineTo(140, 114); x.lineTo(116, 114); x.closePath();
    x.fillStyle = 'rgba(255, 240, 185, 0.85)';
    x.fill();
    x.fillStyle = 'rgba(95, 42, 18, 0.45)';
    x.fillRect(125, 145, 6, 33);

    // Soft draped curtains on left and right edges
    for (const side of [-1, 1]) {
      x.save();
      if (side === 1) { x.translate(W, 0); x.scale(-1, 1); }
      const cg = x.createLinearGradient(0, 0, 62, 0);
      cg.addColorStop(0, '#8A4933');
      cg.addColorStop(0.6, '#C88055');
      cg.addColorStop(1, 'rgba(235, 170, 115, 0.05)');
      x.fillStyle = cg;
      x.beginPath();
      x.moveTo(0, 0); x.lineTo(64, 0);
      x.quadraticCurveTo(44, H * 0.48, 24, H * 0.75);
      x.quadraticCurveTo(38, H * 0.88, 52, H);
      x.lineTo(0, H); x.closePath();
      x.fill();
      x.restore();
    }
    // Top pelmet shadow
    const tg = x.createLinearGradient(0, 0, 0, 34);
    tg.addColorStop(0, 'rgba(55,22,12,0.72)');
    tg.addColorStop(1, 'rgba(55,22,12,0)');
    x.fillStyle = tg;
    x.fillRect(0, 0, W, 34);

    return toTex(c, { srgb: true, repeat: false });
  })();

  // 7. House Number Plaque ("24")
  const plaqueTex = (() => {
    const c = makeCanvas(256, 128), x = c.getContext('2d');
    x.fillStyle = '#242A36';
    x.fillRect(0, 0, 256, 128);
    x.strokeStyle = '#E5BE6C';
    x.lineWidth = 8;
    x.strokeRect(10, 10, 236, 108);
    x.fillStyle = '#FFF2CF';
    x.font = 'bold 74px sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('24', 128, 68);
    return toTex(c, { srgb: true, repeat: false });
  })();

  // 8. Woven Welcome Doormat
  const matTex = (() => {
    const c = makeCanvas(256, 128), x = c.getContext('2d');
    x.fillStyle = '#B78852';
    x.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 650; i++) {
      x.fillStyle = R() > 0.5 ? 'rgba(65,38,16,0.18)' : 'rgba(255,230,190,0.14)';
      x.fillRect(R() * 256, R() * 128, 5, 2);
    }
    x.strokeStyle = '#4B2E19';
    x.lineWidth = 8;
    x.strokeRect(12, 12, 232, 104);
    x.fillStyle = '#3E2412';
    x.font = 'bold 34px sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText('WELCOME', 128, 66);
    return toTex(c, { srgb: true, repeat: false });
  })();

  // 9. Soft radial additive light halo sprite
  const glowSpriteTex = (() => {
    const c = makeCanvas(128, 128), x = c.getContext('2d');
    const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255, 245, 210, 1.0)');
    g.addColorStop(0.24, 'rgba(255, 190, 95, 0.58)');
    g.addColorStop(0.6, 'rgba(255, 130, 55, 0.16)');
    g.addColorStop(1, 'rgba(255, 100, 30, 0.0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 128, 128);
    return toTex(c, { srgb: true, repeat: false });
  })();

  const result = { siding, roof, brick, deckWood, stone, warmRoom, plaqueTex, matTex, glowSpriteTex };
  _houseTexCache.set(cacheKey, result);
  return result;
}

// ---------------------------------------------------------------------------
// Main Reusable Roblox House Builder (Z-up: x right, y depth, z up, front -y)
// ---------------------------------------------------------------------------
export function buildRobloxHouse({
  wallColor = '#EFE1C6',
  roofColor = '#8E4333',
  brickColor = '#9B513B',
  trimColor = '#F7F1E3',
  shutterColor = '#46616E',
  doorColor = '#2F656D',
  woodColor = '#8F5A36',
  includeYard = true,
  includeStreetLamp = true,
  includeFairyLights = true,
  includeLights = true,
  seed = 17,
} = {}) {
  const R = mulberry32(seed + 101);
  const tex = createHouseTextures({ wallColor, roofColor, brickColor, woodColor, seed });
  const root = new THREE.Group();
  root.name = 'roblox_hero_house';

  // ---- Shared Materials
  const mWall = new THREE.MeshStandardMaterial({
    map: tex.siding.map,
    bumpMap: tex.siding.bumpMap,
    bumpScale: 0.032,
    roughnessMap: tex.siding.roughnessMap,
    roughness: 0.85,
    metalness: 0.02,
  });
  mWall.userData.tile = 0.55;

  const mRoof = new THREE.MeshStandardMaterial({
    map: tex.roof.map,
    bumpMap: tex.roof.bumpMap,
    bumpScale: 0.055,
    roughnessMap: tex.roof.roughnessMap,
    roughness: 0.92,
    metalness: 0.0,
  });
  mRoof.userData.tile = 0.72;

  const mBrick = new THREE.MeshStandardMaterial({
    map: tex.brick.map,
    bumpMap: tex.brick.bumpMap,
    bumpScale: 0.045,
    roughness: 0.88,
    metalness: 0.02,
  });
  mBrick.userData.tile = 0.85;

  const mDeck = new THREE.MeshStandardMaterial({
    map: tex.deckWood.map,
    bumpMap: tex.deckWood.bumpMap,
    bumpScale: 0.026,
    roughness: 0.76,
    metalness: 0.02,
  });
  mDeck.userData.tile = 0.7;

  const mStone = new THREE.MeshStandardMaterial({
    map: tex.stone.map,
    bumpMap: tex.stone.bumpMap,
    bumpScale: 0.035,
    roughness: 0.88,
    metalness: 0.02,
  });
  mStone.userData.tile = 0.65;

  const mTrim = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.52, metalness: 0.03 });
  const mConcrete = new THREE.MeshStandardMaterial({ color: '#CFC8BC', roughness: 0.88, metalness: 0.02 });
  const mShutter = new THREE.MeshStandardMaterial({ color: shutterColor, roughness: 0.58, metalness: 0.04 });
  const mDoor = new THREE.MeshStandardMaterial({ color: doorColor, roughness: 0.45, metalness: 0.05 });
  const mDarkMetal = new THREE.MeshStandardMaterial({ color: '#2F343D', roughness: 0.36, metalness: 0.65 });
  const mGutter = new THREE.MeshStandardMaterial({ color: '#454C56', roughness: 0.42, metalness: 0.52 });
  const mBrass = new THREE.MeshStandardMaterial({ color: '#E2B459', roughness: 0.25, metalness: 0.85 });
  const mGarageDoor = new THREE.MeshStandardMaterial({ color: '#E7DFCE', roughness: 0.56, metalness: 0.08 });
  const mWoodFence = new THREE.MeshStandardMaterial({ color: '#F4EFE4', roughness: 0.66, metalness: 0.02 });
  const mTerracotta = new THREE.MeshStandardMaterial({ color: '#BC643D', roughness: 0.76, metalness: 0.02 });
  const mSoil = new THREE.MeshStandardMaterial({ color: '#4B3526', roughness: 0.96 });
  const mBark = new THREE.MeshStandardMaterial({ color: '#6E4C34', roughness: 0.9 });

  const mRoomGlow = new THREE.MeshStandardMaterial({
    map: tex.warmRoom,
    emissive: new THREE.Color('#FFB154'),
    emissiveMap: tex.warmRoom,
    emissiveIntensity: 1.55,
    roughness: 0.6,
  });

  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#A9C4D9',
    roughness: 0.06,
    metalness: 0.08,
    transmission: 0.0,
    transparent: true,
    opacity: 0.36,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    reflectivity: 0.95,
  });

  const mLanternGlass = new THREE.MeshStandardMaterial({
    color: '#FFF1C2',
    emissive: new THREE.Color('#FFB04A'),
    emissiveIntensity: 2.8,
    roughness: 0.25,
  });

  const mFairyBulb = new THREE.MeshStandardMaterial({
    color: '#FFEBB5',
    emissive: new THREE.Color('#FFA942'),
    emissiveIntensity: 2.6,
    roughness: 0.3,
  });

  // Track animatable & light elements
  const swayNodes = [];
  const smokePuffs = [];
  const pointLights = [];
  const glowSprites = [];
  let hangingLantern = null;

  // ---- Geometry Helpers (Z-up)
  function addBox(parent, size, loc, mat, { bevel = 0.015, rot = null, cast = true, receive = true } = {}) {
    const [w, d, h] = size;
    const minDim = Math.min(w, d, h);
    const useBevel = bevel > 0 && minDim >= 0.14 ? Math.min(bevel, minDim * 0.22) : 0;
    const geo = mat.userData?.tile
      ? projBoxGeo(w, d, h, useBevel, mat.userData.tile)
      : useBevel > 0
        ? new RoundedBoxGeometry(w, d, h, 1, useBevel)
        : new THREE.BoxGeometry(w, d, h);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(loc[0], loc[1], loc[2]);
    if (rot) {
      mesh.rotation.order = 'ZYX';
      mesh.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    }
    mesh.castShadow = cast && !(mat.emissiveIntensity > 1.2);
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  }

  function addCyl(parent, rTop, rBot, h, loc, mat, { segs = 12, rot = [PI / 2, 0, 0], cast = true } = {}) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, segs), mat);
    mesh.position.set(loc[0], loc[1], loc[2]);
    mesh.rotation.set(rot[0], rot[1], rot[2]);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function addGlow(parent, loc, scale = 1.0, color = '#FFB454', opacity = 0.65) {
    const sMat = new THREE.SpriteMaterial({
      map: tex.glowSpriteTex,
      color: new THREE.Color(color),
      transparent: true,
      opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const sp = new THREE.Sprite(sMat);
    sp.position.set(loc[0], loc[1], loc[2]);
    sp.scale.set(scale, scale, 1);
    parent.add(sp);
    glowSprites.push({ sprite: sp, baseOpacity: opacity });
    return sp;
  }

  // Triangular gable wall filler (extruded along Y or X)
  function addGableWall(parent, span, rise, depth, loc, mat, { alongY = true } = {}) {
    const sh = new THREE.Shape([
      new THREE.Vector2(-span / 2, 0),
      new THREE.Vector2(span / 2, 0),
      new THREE.Vector2(0, rise),
    ]);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false });
    const tile = mat.userData?.tile || 0.55;
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tile, uv.getY(i) * tile);
    const m = new THREE.Matrix4();
    if (alongY) {
      // Triangle spans X, rises along Z, extruded along Y from -depth/2 to +depth/2
      m.set(1, 0, 0, 0, 0, 0, -1, depth / 2, 0, 1, 0, 0, 0, 0, 0, 1);
    } else {
      // Triangle spans Y, rises along Z, extruded along X from -depth/2 to +depth/2
      m.set(0, 0, 1, -depth / 2, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);
    }
    g.applyMatrix4(m);
    const mesh = new THREE.Mesh(g, mat);
    mesh.position.set(loc[0], loc[1], loc[2]);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  // ---- Reusable Architectural Multi-Layer Recessed Window
  // Local coords of window group: width along X, thickness facing -Y (outward), height along Z.
  function addWindow(parent, {
    loc = [0, 0, 0],
    rotZ = 0,
    w = 1.12,
    h = 1.24,
    shutters = true,
    flowerBox = false,
    pediment = true,
    lit = true,
  } = {}) {
    const g = new THREE.Group();
    g.position.set(loc[0], loc[1], loc[2]);
    g.rotation.z = rotZ;
    parent.add(g);

    // Outer casing frame (4 bars around recessed opening)
    const fw = 0.085, fd = 0.11;
    addBox(g, [w + fw * 2, fd, fw], [0, -fd * 0.45, h / 2 + fw / 2], mTrim, { bevel: 0.01 });
    addBox(g, [w + fw * 2, fd, fw], [0, -fd * 0.45, -h / 2 - fw / 2], mTrim, { bevel: 0.01 });
    addBox(g, [fw, fd, h], [-w / 2 - fw / 2, -fd * 0.45, 0], mTrim, { bevel: 0.01 });
    addBox(g, [fw, fd, h], [w / 2 + fw / 2, -fd * 0.45, 0], mTrim, { bevel: 0.01 });

    // Top crown header / pediment
    if (pediment) {
      addBox(g, [w + fw * 2 + 0.14, fd + 0.06, 0.08], [0, -fd * 0.55, h / 2 + fw + 0.04], mTrim, { bevel: 0.012 });
    }
    // Projecting sill + under-sill corbels
    addBox(g, [w + fw * 2 + 0.16, fd + 0.12, 0.065], [0, -fd * 0.7, -h / 2 - fw - 0.025], mTrim, { bevel: 0.01 });
    for (const sx of [-w * 0.36, w * 0.36]) {
      addBox(g, [0.06, 0.12, 0.08], [sx, -fd * 0.65, -h / 2 - fw - 0.09], mTrim, { bevel: 0.008 });
    }

    // Recessed warm-lit interior room backdrop
    const backGeo = new THREE.PlaneGeometry(w - 0.02, h - 0.02);
    backGeo.rotateX(PI / 2);
    const back = new THREE.Mesh(backGeo, lit ? mRoomGlow : mDarkMetal);
    back.position.set(0, -0.022, 0);
    g.add(back);

    // Physical reflective sunset glass pane in front of room backdrop
    const glassGeo = new THREE.PlaneGeometry(w - 0.01, h - 0.01);
    glassGeo.rotateX(PI / 2);
    const glassMesh = new THREE.Mesh(glassGeo, mGlass);
    glassMesh.position.set(0, -0.055, 0);
    g.add(glassMesh);

    // Crisp white window mullions (double-hung meeting rail + crossbars)
    addBox(g, [w - 0.02, 0.045, 0.05], [0, -0.068, 0.02], mTrim, { bevel: 0.005 });
    addBox(g, [0.036, 0.038, h - 0.02], [0, -0.064, 0], mTrim, { bevel: 0.004 });
    addBox(g, [w - 0.02, 0.03, 0.028], [0, -0.062, h * 0.26], mTrim, { bevel: 0.004 });

    // Louvered wooden side shutters
    if (shutters) {
      const sw = Math.min(0.38, w * 0.35);
      for (const s of [-1, 1]) {
        const sx = s * (w / 2 + fw + sw / 2 + 0.02);
        addBox(g, [sw, 0.045, h + fw * 1.4], [sx, -0.032, 0], mShutter, { bevel: 0.008 });
        // Horizontal louver slats for strong grazing sunset shadow lines
        const slats = 7;
        for (let k = 0; k < slats; k++) {
          const sz = -h * 0.42 + (k / (slats - 1)) * h * 0.84;
          addBox(g, [sw - 0.08, 0.025, 0.032], [sx, -0.055, sz], mShutter, { bevel: 0.004, rot: [0.35, 0, 0] });
        }
        // Small dark iron shutter hinges
        for (const hz of [-h * 0.36, h * 0.36]) {
          addBox(g, [0.07, 0.02, 0.035], [s * (w / 2 + fw + 0.03), -0.06, hz], mDarkMetal, { bevel: 0.003 });
        }
      }
    }

    // Wooden flower box with marigolds & lush green foliage
    if (flowerBox) {
      const bw = w + 0.14, bd = 0.28, bh = 0.22;
      const bz = -h / 2 - fw - bh * 0.58;
      addBox(g, [bw, bd, bh], [0, -bd * 0.62, bz], mDeck, { bevel: 0.012 });
      addBox(g, [bw + 0.04, bd + 0.04, 0.035], [0, -bd * 0.62, bz + bh / 2], mTrim, { bevel: 0.008 });
      addBox(g, [bw - 0.06, bd - 0.06, 0.04], [0, -bd * 0.62, bz + bh / 2 - 0.015], mSoil, { bevel: 0.005 });
      const mLeaf = new THREE.MeshStandardMaterial({ color: '#4E7B3A', roughness: 0.78 });
      const flowerCols = ['#FF9D3B', '#FFD147', '#F46A4E', '#FFF1A8'];
      const fMats = flowerCols.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }));
      for (let i = 0; i < 8; i++) {
        const fx = -bw * 0.4 + (i / 7) * bw * 0.8 + (R() - 0.5) * 0.05;
        const fy = -bd * 0.62 + (R() - 0.5) * 0.09;
        const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085 + R() * 0.035, 0), mLeaf);
        leaf.position.set(fx, fy, bz + bh / 2 + 0.06);
        leaf.castShadow = true;
        g.add(leaf);
        const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.046 + R() * 0.02, 0), fMats[i % fMats.length]);
        bloom.position.set(fx + (R() - 0.5) * 0.04, fy - 0.03, bz + bh / 2 + 0.125);
        g.add(bloom);
      }
    }
    return g;
  }

  // ---- Wall Sconce Lantern Helper
  function addWallSconce(parent, loc, rotZ = 0) {
    const g = new THREE.Group();
    g.position.set(loc[0], loc[1], loc[2]);
    g.rotation.z = rotZ;
    parent.add(g);
    addBox(g, [0.11, 0.04, 0.2], [0, -0.02, 0], mDarkMetal, { bevel: 0.006 });
    addBox(g, [0.035, 0.14, 0.035], [0, -0.08, 0.04], mDarkMetal, { bevel: 0.004 });
    addBox(g, [0.15, 0.15, 0.03], [0, -0.14, 0.07], mDarkMetal, { bevel: 0.005 });
    addBox(g, [0.11, 0.11, 0.16], [0, -0.14, -0.02], mLanternGlass, { bevel: 0.008, cast: false });
    addBox(g, [0.13, 0.13, 0.025], [0, -0.14, -0.11], mDarkMetal, { bevel: 0.004 });
    addGlow(g, [0, -0.16, -0.02], 0.65, '#FFB752', 0.62);
    return g;
  }

  // ---- Stylized Roblox-Friendly Faceted Tree Helper
  function addTree(parent, loc, { scale = 1.0, autumn = 0.25 } = {}) {
    const g = new THREE.Group();
    g.position.set(loc[0], loc[1], loc[2]);
    parent.add(g);

    // Tapered segmented trunk + branches
    addCyl(g, 0.16 * scale, 0.24 * scale, 1.55 * scale, [0, 0, 0.77 * scale], mBark, { segs: 8 });
    addCyl(g, 0.07 * scale, 0.12 * scale, 0.75 * scale, [0.22 * scale, 0.05, 1.45 * scale], mBark, {
      segs: 6,
      rot: [PI / 2, 0, -0.55],
    });
    addCyl(g, 0.06 * scale, 0.11 * scale, 0.68 * scale, [-0.2 * scale, -0.1, 1.52 * scale], mBark, {
      segs: 6,
      rot: [PI / 2 + 0.25, 0, 0.52],
    });

    // Multi-layered stylized faceted foliage clusters (catches warm sunset rim light!)
    const crown = new THREE.Group();
    crown.position.set(0, 0, 1.75 * scale);
    g.add(crown);
    const baseCol = new THREE.Color('#4A7A3A').lerp(new THREE.Color('#B56E2E'), autumn);
    const clusters = [
      [0, 0, 0.65, 0.92, 0.05],
      [0.62, -0.25, 0.2, 0.68, 0.0],
      [-0.58, -0.18, 0.28, 0.72, -0.04],
      [0.18, 0.56, 0.32, 0.66, -0.03],
      [-0.25, -0.52, 0.18, 0.62, 0.07],
      [0.05, 0.05, 1.25, 0.62, 0.09],
    ];
    for (const [cx, cy, cz, rad, lightShift] of clusters) {
      const mFol = new THREE.MeshStandardMaterial({
        color: baseCol.clone().offsetHSL((R() - 0.5) * 0.03, 0.05, lightShift),
        roughness: 0.78,
        flatShading: true,
      });
      const blob = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * scale, 1), mFol);
      blob.position.set(cx * scale, cy * scale, cz * scale);
      blob.scale.set(1.05, 1.0, 0.84);
      blob.rotation.set(R() * PI, R() * PI, R() * PI);
      blob.castShadow = true;
      blob.receiveShadow = true;
      crown.add(blob);
    }
    swayNodes.push({ node: crown, phase: R() * PI * 2, amp: 0.018 / Math.sqrt(scale), speed: 0.9 + R() * 0.4 });
    return g;
  }

  function addBush(parent, loc, scale = 1.0, withFlowers = false) {
    const g = new THREE.Group();
    g.position.set(loc[0], loc[1], loc[2]);
    parent.add(g);
    const mFol = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#477537').offsetHSL((R() - 0.5) * 0.04, 0, (R() - 0.5) * 0.06),
      roughness: 0.82,
      flatShading: true,
    });
    const parts = [
      [0, 0, 0.28, 0.38],
      [0.24, -0.08, 0.22, 0.28],
      [-0.22, 0.1, 0.23, 0.3],
    ];
    for (const [x, y, z, rad] of parts) {
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * scale, 1), mFol);
      m.position.set(x * scale, y * scale, z * scale);
      m.scale.set(1.1, 1.0, 0.82);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
    }
    if (withFlowers) {
      const mF = new THREE.MeshStandardMaterial({ color: R() > 0.5 ? '#FFB647' : '#F47664', roughness: 0.55 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2 + R() * 0.5;
        const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05 * scale, 0), mF);
        fl.position.set(Math.cos(a) * 0.28 * scale, Math.sin(a) * 0.24 * scale, (0.34 + R() * 0.14) * scale);
        g.add(fl);
      }
    }
    return g;
  }

  // =========================================================================
  // 1. FOUNDATION PLINTH & MAIN HOUSE CORE (Centered around X = -0.7, Y = 0)
  // =========================================================================
  const houseG = new THREE.Group();
  houseG.name = 'main_structure';
  root.add(houseG);

  // Main 2-story footprint: X in [-4.1, +2.7] (w=6.8), Y in [-2.6, +2.8] (d=5.4)
  const cx = -0.7, cy = 0.1, W1 = 6.8, D1 = 5.4;
  const Z_PLINTH = 0.36;
  const H_F1 = 2.55;
  const H_F2 = 2.25;
  const Z_F1_TOP = Z_PLINTH + H_F1;   // 2.91
  const Z_F2_TOP = Z_F1_TOP + H_F2;   // 5.16

  // Raised brick foundation + concrete water-table ledge
  addBox(houseG, [W1 + 0.16, D1 + 0.16, Z_PLINTH], [cx, cy, Z_PLINTH / 2], mBrick, { bevel: 0.015 });
  addBox(houseG, [W1 + 0.24, D1 + 0.24, 0.07], [cx, cy, Z_PLINTH + 0.02], mConcrete, { bevel: 0.01 });

  // Crawlspace basement vents on left & right foundation walls
  for (const vy of [-1.2, 1.3]) {
    addBox(houseG, [0.06, 0.42, 0.18], [cx - W1 / 2 - 0.08, cy + vy, 0.18], mDarkMetal, { bevel: 0.005 });
  }

  // Ground floor walls & Second floor walls
  addBox(houseG, [W1, D1, H_F1], [cx, cy, Z_PLINTH + H_F1 / 2], mWall, { bevel: 0.02 });
  addBox(houseG, [W1, D1, H_F2], [cx, cy, Z_F1_TOP + H_F2 / 2], mWall, { bevel: 0.02 });

  // Brick wainscot band along front lower wall (porch level)
  addBox(houseG, [W1 + 0.05, 0.08, 0.72], [cx, cy - D1 / 2 - 0.02, Z_PLINTH + 0.36], mBrick, { bevel: 0.01 });
  addBox(houseG, [W1 + 0.1, 0.12, 0.055], [cx, cy - D1 / 2 - 0.03, Z_PLINTH + 0.74], mConcrete, { bevel: 0.008 });

  // Belly-band horizontal molding between Floor 1 & Floor 2 + Upper cornice frieze
  addBox(houseG, [W1 + 0.16, D1 + 0.16, 0.12], [cx, cy, Z_F1_TOP], mTrim, { bevel: 0.012 });
  addBox(houseG, [W1 + 0.18, D1 + 0.18, 0.16], [cx, cy, Z_F2_TOP - 0.04], mTrim, { bevel: 0.012 });

  // Corner trim boards (pilasters) at all 4 corners of the main house
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      addBox(
        houseG,
        [0.18, 0.18, H_F1 + H_F2],
        [cx + sx * (W1 / 2 - 0.01), cy + sy * (D1 / 2 - 0.01), Z_PLINTH + (H_F1 + H_F2) / 2],
        mTrim,
        { bevel: 0.012 }
      );
    }
  }

  // =========================================================================
  // 2. MAIN PITCHED GABLE ROOF + FRONT CROSS-GABLE DORMER + GUTTERS
  // =========================================================================
  const roofRise = 2.15;
  const ovSide = 0.44;  // gable overhang along X
  const ovEave = 0.48;  // eave overhang along Y
  const halfSpan = D1 / 2 + ovEave;
  const roofAngle = Math.atan2(roofRise, D1 / 2);
  const slopeLen = Math.hypot(halfSpan, halfSpan * Math.tan(roofAngle));
  const ridgeZ = Z_F2_TOP + roofRise;

  // Triangular gable end walls (along X, spanning Y)
  addGableWall(houseG, D1, roofRise, W1, [cx, cy, Z_F2_TOP], mWall, { alongY: false });

  // Attic circular louver vents on both gable ends
  for (const sx of [-1, 1]) {
    const vx = cx + sx * (W1 / 2 + 0.03);
    addCyl(houseG, 0.34, 0.34, 0.07, [vx, cy, Z_F2_TOP + roofRise * 0.48], mTrim, { segs: 20, rot: [0, 0, PI / 2] });
    addCyl(houseG, 0.25, 0.25, 0.08, [vx, cy, Z_F2_TOP + roofRise * 0.48], mShutter, { segs: 16, rot: [0, 0, PI / 2] });
  }

  // Left & Right (Front & Back) sloped roof slabs
  for (const sy of [-1, 1]) {
    const midY = cy + sy * (halfSpan * 0.5);
    const midZ = ridgeZ - (halfSpan * 0.5) * Math.tan(roofAngle) + 0.06;
    // White fascia/soffit backing slab
    addBox(houseG, [W1 + ovSide * 2 - 0.04, slopeLen - 0.04, 0.1], [cx, midY, midZ - 0.07], mTrim, {
      bevel: 0.01,
      rot: [-sy * roofAngle, 0, 0],
    });
    // Shingle roof deck on top
    addBox(houseG, [W1 + ovSide * 2, slopeLen, 0.13], [cx, midY, midZ + 0.02], mRoof, {
      bevel: 0.015,
      rot: [-sy * roofAngle, 0, 0],
    });
    // Half-round rain gutter along front & back eaves
    const eaveY = cy + sy * (halfSpan + 0.04);
    const eaveZ = ridgeZ - halfSpan * Math.tan(roofAngle) - 0.02;
    addBox(houseG, [W1 + ovSide * 2 + 0.06, 0.11, 0.09], [cx, eaveY, eaveZ], mGutter, { bevel: 0.02 });
  }

  // Metal ridge cap along top peak
  addBox(houseG, [W1 + ovSide * 2 + 0.08, 0.22, 0.14], [cx, cy, ridgeZ + 0.11], mGutter, { bevel: 0.03 });

  // Vertical rain downspouts at front-left and back-left corners + splash blocks
  for (const sy of [-1, 1]) {
    const dx = cx - W1 / 2 - 0.1;
    const dy = cy + sy * (D1 / 2 + 0.1);
    const topZ = ridgeZ - halfSpan * Math.tan(roofAngle) - 0.04;
    // Angled elbow from eave gutter to wall corner
    addBox(houseG, [0.07, 0.42, 0.07], [dx, dy + sy * 0.2, topZ - 0.1], mGutter, {
      bevel: 0.015,
      rot: [sy * 0.48, 0, 0],
    });
    // Vertical pipe down to ground
    addBox(houseG, [0.075, 0.075, topZ - 0.18], [dx, dy, (topZ - 0.18) / 2 + 0.08], mGutter, { bevel: 0.018 });
    // Bottom kick-out elbow & concrete splash block
    addBox(houseG, [0.075, 0.24, 0.075], [dx, dy + sy * 0.1, 0.1], mGutter, { bevel: 0.015, rot: [-sy * 0.35, 0, 0] });
    addBox(houseG, [0.24, 0.42, 0.05], [dx, dy + sy * 0.32, 0.025], mConcrete, { bevel: 0.008 });
  }

  // Front Cross-Gable Dormer (breaking roofline above center-left bedroom)
  const dormX = cx + 0.85, dormW = 2.35, dormD = 1.9, dormH = 1.38;
  const dormY = cy - D1 / 2 + 0.65;
  const dormBaseZ = Z_F2_TOP - 0.25;
  addBox(houseG, [dormW, dormD, dormH], [dormX, dormY, dormBaseZ + dormH / 2], mWall, { bevel: 0.015 });
  addGableWall(houseG, dormW, 0.92, dormD, [dormX, dormY, dormBaseZ + dormH], mWall, { alongY: true });
  const dHalf = dormW / 2 + 0.28;
  const dAng = Math.atan2(0.92, dormW / 2);
  const dSlope = Math.hypot(dHalf, dHalf * Math.tan(dAng));
  const dRidgeZ = dormBaseZ + dormH + 0.92;
  for (const sx of [-1, 1]) {
    const mx = dormX + sx * (dHalf * 0.5);
    const mz = dRidgeZ - (dHalf * 0.5) * Math.tan(dAng) + 0.05;
    addBox(houseG, [dSlope, dormD + 0.42, 0.08], [mx, dormY - 0.08, mz - 0.05], mTrim, {
      bevel: 0.01,
      rot: [0, sx * dAng, 0],
    });
    addBox(houseG, [dSlope + 0.04, dormD + 0.46, 0.11], [mx, dormY - 0.08, mz + 0.02], mRoof, {
      bevel: 0.012,
      rot: [0, sx * dAng, 0],
    });
  }
  addBox(houseG, [0.16, dormD + 0.5, 0.1], [dormX, dormY - 0.08, dRidgeZ + 0.09], mGutter, { bevel: 0.02 });
  // Dormer recessed window
  addWindow(houseG, {
    loc: [dormX, dormY - dormD / 2, dormBaseZ + dormH * 0.56],
    w: 1.05,
    h: 0.96,
    shutters: true,
    pediment: false,
  });

  // =========================================================================
  // 3. STEPPED BRICK CHIMNEY + ANIMATED EVENING FIREPLACE SMOKE
  // =========================================================================
  const chimX = cx - W1 / 2 - 0.28, chimY = cy + 0.55;
  // Lower wide firebox base
  addBox(houseG, [0.85, 1.32, 2.75], [chimX, chimY, 2.75 / 2], mBrick, { bevel: 0.02 });
  addBox(houseG, [0.92, 1.4, 0.09], [chimX, chimY, 2.78], mConcrete, { bevel: 0.012 });
  // Upper tapered chimney shaft rising cleanly past roof slope
  const chimTopZ = ridgeZ + 0.65;
  addBox(houseG, [0.64, 0.92, chimTopZ - 2.75], [chimX + 0.08, chimY, 2.75 + (chimTopZ - 2.75) / 2], mBrick, { bevel: 0.02 });
  // Corbelled brick crown + concrete cap + terracotta flue pots
  addBox(houseG, [0.76, 1.04, 0.18], [chimX + 0.08, chimY, chimTopZ - 0.08], mBrick, { bevel: 0.015 });
  addBox(houseG, [0.84, 1.12, 0.09], [chimX + 0.08, chimY, chimTopZ + 0.04], mConcrete, { bevel: 0.012 });
  for (const fy of [-0.18, 0.18]) {
    addCyl(houseG, 0.13, 0.15, 0.34, [chimX + 0.08, chimY + fy, chimTopZ + 0.24], mTerracotta, { segs: 12 });
    addCyl(houseG, 0.16, 0.14, 0.06, [chimX + 0.08, chimY + fy, chimTopZ + 0.41], mTerracotta, { segs: 12 });
  }

  // Animated translucent twilight smoke puffs rising from chimney
  const smokeOrigin = new THREE.Vector3(chimX + 0.08, chimY - 0.18, chimTopZ + 0.52);
  for (let i = 0; i < 8; i++) {
    const sMat = new THREE.MeshStandardMaterial({
      color: '#F3D2C3',
      roughness: 1.0,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    });
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.18, 1), sMat);
    puff.castShadow = false;
    puff.receiveShadow = false;
    houseG.add(puff);
    smokePuffs.push({ mesh: puff, mat: sMat, offset: i / 8, driftSeed: R() * PI * 2 });
  }

  // =========================================================================
  // 4. COVERED FRONT PORCH, STEPS, COLUMNS, RAILINGS & FRONT DOOR
  // =========================================================================
  const porchW = 4.65, porchD = 1.65;
  const porchX = cx - 0.95; // aligns left side with main house, leaving space on right for bay window
  const porchY = cy - D1 / 2 - porchD / 2;

  // Brick porch skirt + cedar plank deck
  addBox(houseG, [porchW, porchD, Z_PLINTH - 0.07], [porchX, porchY, (Z_PLINTH - 0.07) / 2], mBrick, { bevel: 0.012 });
  addBox(houseG, [porchW + 0.14, porchD + 0.12, 0.09], [porchX, porchY, Z_PLINTH - 0.025], mDeck, { bevel: 0.01 });

  // Porch Steps (3 crisp steps centered at front door x = porchX + 0.45)
  const doorX = porchX + 0.45;
  const stepW = 1.52;
  for (let s = 0; s < 3; s++) {
    const sy = porchY - porchD / 2 - 0.18 - s * 0.32;
    const sh = Z_PLINTH - (s + 1) * 0.115 + 0.05;
    addBox(houseG, [stepW, 0.34, sh], [doorX, sy, sh / 2], mBrick, { bevel: 0.008 });
    addBox(houseG, [stepW + 0.08, 0.38, 0.05], [doorX, sy - 0.01, sh + 0.02], mConcrete, { bevel: 0.008 });
  }
  // Low brick cheek walls + wrought-iron handrails flanking the steps
  for (const s of [-1, 1]) {
    const rx = doorX + s * (stepW / 2 + 0.1);
    addBox(houseG, [0.16, 0.96, 0.28], [rx, porchY - porchD / 2 - 0.48, 0.14], mBrick, { bevel: 0.01 });
    addBox(houseG, [0.2, 1.0, 0.05], [rx, porchY - porchD / 2 - 0.48, 0.3], mConcrete, { bevel: 0.008 });
    // Iron handrail post & slanted rail
    addBox(houseG, [0.045, 0.045, 0.62], [rx, porchY - porchD / 2 - 0.88, 0.56], mDarkMetal, { bevel: 0.008 });
    addBox(houseG, [0.05, 1.04, 0.045], [rx, porchY - porchD / 2 - 0.42, 0.94], mDarkMetal, {
      bevel: 0.008,
      rot: [-0.26, 0, 0],
    });
  }

  // 4 Craftsman Tapered Porch Columns on Brick Piers
  const colFrontY = porchY - porchD / 2 + 0.14;
  const colXs = [
    porchX - porchW / 2 + 0.16,
    doorX - stepW / 2 - 0.12,
    doorX + stepW / 2 + 0.12,
    porchX + porchW / 2 - 0.16,
  ];
  const porchBeamZ = Z_F1_TOP - 0.24; // 2.67
  for (const xPos of colXs) {
    // Brick pedestal pier
    addBox(houseG, [0.34, 0.34, 0.72], [xPos, colFrontY, Z_PLINTH + 0.36], mBrick, { bevel: 0.012 });
    addBox(houseG, [0.4, 0.4, 0.07], [xPos, colFrontY, Z_PLINTH + 0.75], mConcrete, { bevel: 0.01 });
    // Tapered white craftsman wooden shaft
    const shaftH = porchBeamZ - (Z_PLINTH + 0.78);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, shaftH, 4), mTrim);
    cyl.position.set(xPos, colFrontY, Z_PLINTH + 0.78 + shaftH / 2);
    cyl.rotation.set(PI / 2, PI / 4, 0);
    cyl.castShadow = true;
    cyl.receiveShadow = true;
    houseG.add(cyl);
    // Capital molding
    addBox(houseG, [0.24, 0.24, 0.08], [xPos, colFrontY, porchBeamZ - 0.04], mTrim, { bevel: 0.01 });
  }

  // Porch Railings (between non-step columns + left side return)
  function addRailing(x1, y1, x2, y2, zBase) {
    const dx = x2 - x1, dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const ang = Math.atan2(dy, dx);
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const railH = 0.66;
    // Top & bottom horizontal rails
    addBox(houseG, [len, 0.08, 0.06], [mx, my, zBase + railH], mTrim, { bevel: 0.01, rot: [0, 0, ang] });
    addBox(houseG, [len, 0.065, 0.055], [mx, my, zBase + 0.1], mTrim, { bevel: 0.008, rot: [0, 0, ang] });
    // Vertical balusters
    const count = Math.max(2, Math.floor(len / 0.16));
    for (let i = 1; i < count; i++) {
      const t = i / count;
      addBox(houseG, [0.036, 0.036, railH - 0.1], [x1 + dx * t, y1 + dy * t, zBase + 0.1 + (railH - 0.1) / 2], mTrim, {
        bevel: 0.005,
      });
    }
  }
  addRailing(colXs[0] + 0.17, colFrontY, colXs[1] - 0.17, colFrontY, Z_PLINTH);
  addRailing(colXs[2] + 0.17, colFrontY, colXs[3] - 0.17, colFrontY, Z_PLINTH);
  addRailing(colXs[0], colFrontY + 0.17, colXs[0], cy - D1 / 2, Z_PLINTH);
  addRailing(colXs[3], colFrontY + 0.17, colXs[3], cy - D1 / 2, Z_PLINTH);

  // Porch Roof Beam, Exposed Rafter Tails & Sloped Shingle Porch Roof
  addBox(houseG, [porchW + 0.18, 0.22, 0.22], [porchX, colFrontY, porchBeamZ + 0.11], mTrim, { bevel: 0.012 });
  const pRoofRise = 0.56;
  const pRoofSpan = porchD + 0.36;
  const pRoofAng = Math.atan2(pRoofRise, porchD);
  const pSlopeLen = Math.hypot(pRoofSpan, pRoofSpan * Math.tan(pRoofAng));
  const pRoofMidY = cy - D1 / 2 - pRoofSpan * 0.46;
  const pRoofMidZ = porchBeamZ + 0.22 + pRoofRise * 0.5;
  addBox(houseG, [porchW + 0.46, pSlopeLen - 0.06, 0.07], [porchX, pRoofMidY, pRoofMidZ - 0.04], mTrim, {
    bevel: 0.008,
    rot: [pRoofAng, 0, 0],
  });
  addBox(houseG, [porchW + 0.52, pSlopeLen, 0.1], [porchX, pRoofMidY, pRoofMidZ + 0.04], mRoof, {
    bevel: 0.012,
    rot: [pRoofAng, 0, 0],
  });
  // Porch eave gutter & exposed decorative rafter tails underneath
  addBox(houseG, [porchW + 0.56, 0.09, 0.075], [porchX, colFrontY - 0.32, porchBeamZ + 0.14], mGutter, { bevel: 0.018 });
  for (let i = 0; i < 9; i++) {
    const rx = porchX - porchW / 2 + 0.12 + (i / 8) * (porchW - 0.24);
    addBox(houseG, [0.06, 0.36, 0.09], [rx, colFrontY - 0.14, porchBeamZ + 0.17], mTrim, {
      bevel: 0.008,
      rot: [pRoofAng, 0, 0],
    });
  }

  // Hanging Wrought-Iron Porch Ceiling Lantern (sways gently!)
  const lanternPivot = new THREE.Group();
  lanternPivot.position.set(doorX, porchY + 0.12, porchBeamZ + 0.22);
  houseG.add(lanternPivot);
  addCyl(lanternPivot, 0.018, 0.018, 0.28, [0, 0, -0.14], mDarkMetal, { segs: 6 });
  addBox(lanternPivot, [0.22, 0.22, 0.05], [0, 0, -0.29], mDarkMetal, { bevel: 0.008 });
  addBox(lanternPivot, [0.16, 0.16, 0.22], [0, 0, -0.42], mLanternGlass, { bevel: 0.01, cast: false });
  addBox(lanternPivot, [0.19, 0.19, 0.03], [0, 0, -0.54], mDarkMetal, { bevel: 0.006 });
  addGlow(lanternPivot, [0, 0, -0.42], 1.15, '#FFB854', 0.72);
  hangingLantern = lanternPivot;

  // Front Entrance Door (Sized 1.12m x 2.02m -> roomy for 1.35m Roblox avatar)
  const frontWallY = cy - D1 / 2;
  const doorW = 1.12, doorH = 2.02;
  const doorZ = Z_PLINTH + doorH / 2 + 0.02;
  // Thick molded outer door frame
  addBox(houseG, [doorW + 0.22, 0.14, 0.12], [doorX, frontWallY - 0.04, Z_PLINTH + doorH + 0.08], mTrim, { bevel: 0.012 });
  addBox(houseG, [0.11, 0.12, doorH + 0.04], [doorX - doorW / 2 - 0.055, frontWallY - 0.04, doorZ], mTrim, { bevel: 0.01 });
  addBox(houseG, [0.11, 0.12, doorH + 0.04], [doorX + doorW / 2 + 0.055, frontWallY - 0.04, doorZ], mTrim, { bevel: 0.01 });
  // Door slab
  addBox(houseG, [doorW, 0.09, doorH], [doorX, frontWallY - 0.02, doorZ], mDoor, { bevel: 0.012 });
  // Lower raised wood panels
  for (const px of [-0.24, 0.24]) {
    addBox(houseG, [0.34, 0.035, 0.56], [doorX + px, frontWallY - 0.065, Z_PLINTH + 0.54], mDoor, { bevel: 0.01 });
  }
  // Upper glowing divided transom glass inset on door
  const dGlassG = new THREE.PlaneGeometry(0.76, 0.62);
  dGlassG.rotateX(PI / 2);
  const dGlowMesh = new THREE.Mesh(dGlassG, mRoomGlow);
  dGlowMesh.position.set(doorX, frontWallY - 0.068, Z_PLINTH + 1.48);
  houseG.add(dGlowMesh);
  const dPaneMesh = new THREE.Mesh(dGlassG, mGlass);
  dPaneMesh.position.set(doorX, frontWallY - 0.075, Z_PLINTH + 1.48);
  houseG.add(dPaneMesh);
  addBox(houseG, [0.8, 0.04, 0.04], [doorX, frontWallY - 0.076, Z_PLINTH + 1.48], mTrim, { bevel: 0.005 });
  addBox(houseG, [0.04, 0.04, 0.66], [doorX, frontWallY - 0.076, Z_PLINTH + 1.48], mTrim, { bevel: 0.005 });
  // Brass doorknob, backplate & bottom kickplate
  addBox(houseG, [0.055, 0.025, 0.16], [doorX + 0.4, frontWallY - 0.072, Z_PLINTH + 0.94], mBrass, { bevel: 0.005 });
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 12), mBrass);
  knob.position.set(doorX + 0.4, frontWallY - 0.115, Z_PLINTH + 0.91);
  houseG.add(knob);
  addBox(houseG, [doorW - 0.08, 0.02, 0.16], [doorX, frontWallY - 0.068, Z_PLINTH + 0.12], mBrass, { bevel: 0.004 });

  // House Number Plaque ("24") beside front door + Wall Sconce
  const pMat = new THREE.MeshStandardMaterial({ map: tex.plaqueTex, roughness: 0.42, metalness: 0.15 });
  const pGeo = new THREE.PlaneGeometry(0.36, 0.18);
  pGeo.rotateX(PI / 2);
  const plaque = new THREE.Mesh(pGeo, pMat);
  plaque.position.set(doorX + doorW / 2 + 0.34, frontWallY - 0.05, Z_PLINTH + 1.56);
  houseG.add(plaque);
  addWallSconce(houseG, [doorX - doorW / 2 - 0.28, frontWallY, Z_PLINTH + 1.68]);
  addWallSconce(houseG, [doorX + doorW / 2 + 0.34, frontWallY, Z_PLINTH + 1.88]);

  // Woven Welcome Doormat + Cozy Porch Bench + Terracotta Planter Pot
  const matGeo = new THREE.BoxGeometry(0.86, 0.48, 0.022);
  const doormat = new THREE.Mesh(matGeo, new THREE.MeshStandardMaterial({ map: tex.matTex, roughness: 0.95 }));
  doormat.position.set(doorX, frontWallY - 0.42, Z_PLINTH + 0.032);
  doormat.receiveShadow = true;
  houseG.add(doormat);

  // Wooden Porch Bench on left side of porch
  const benchX = porchX - 1.38, benchY = frontWallY - 0.38;
  addBox(houseG, [1.18, 0.44, 0.06], [benchX, benchY, Z_PLINTH + 0.42], mDeck, { bevel: 0.01 });
  addBox(houseG, [1.18, 0.06, 0.4], [benchX, benchY + 0.2, Z_PLINTH + 0.68], mDeck, { bevel: 0.01, rot: [0.1, 0, 0] });
  for (const bx of [-0.5, 0.5]) {
    addBox(houseG, [0.07, 0.4, 0.42], [benchX + bx, benchY, Z_PLINTH + 0.21], mDarkMetal, { bevel: 0.008 });
    addBox(houseG, [0.06, 0.44, 0.06], [benchX + bx, benchY, Z_PLINTH + 0.58], mDeck, { bevel: 0.008 });
  }

  // Potted porch plant
  const potX = porchX - porchW / 2 + 0.46, potY = colFrontY + 0.32;
  addCyl(houseG, 0.18, 0.13, 0.3, [potX, potY, Z_PLINTH + 0.17], mTerracotta, { segs: 12 });
  addBush(houseG, [potX, potY, Z_PLINTH + 0.24], 0.56, true);

  // =========================================================================
  // 5. FRONT BAY WINDOW + ALL HOUSE WINDOWS (4 FACADES)
  // =========================================================================
  // Front-Right Projecting Bay Window (Ground Floor)
  const bayX = cx + 2.15, bayW = 1.85, bayD = 0.58;
  const bayY = frontWallY - bayD / 2;
  addBox(houseG, [bayW, bayD, H_F1 - 0.26], [bayX, bayY, Z_PLINTH + (H_F1 - 0.26) / 2], mWall, { bevel: 0.015 });
  addBox(houseG, [bayW + 0.1, bayD + 0.1, Z_PLINTH], [bayX, bayY, Z_PLINTH / 2], mBrick, { bevel: 0.012 });
  // Sloped mini rooflet over bay window
  addBox(houseG, [bayW + 0.28, bayD + 0.32, 0.1], [bayX, bayY - 0.06, Z_F1_TOP - 0.18], mRoof, {
    bevel: 0.012,
    rot: [0.36, 0, 0],
  });
  addWindow(houseG, {
    loc: [bayX, frontWallY - bayD, Z_PLINTH + 1.42],
    w: 1.32,
    h: 1.18,
    shutters: false,
    flowerBox: true,
  });

  // Porch Left Living-Room Window (looking out onto porch bench)
  addWindow(houseG, {
    loc: [benchX, frontWallY, Z_PLINTH + 1.44],
    w: 1.05,
    h: 1.12,
    shutters: true,
    flowerBox: false,
  });

  // Second Floor Front Bedroom Windows
  addWindow(houseG, {
    loc: [cx - 1.85, frontWallY, Z_F1_TOP + 1.12],
    w: 1.16,
    h: 1.18,
    shutters: true,
    flowerBox: true,
  });
  addWindow(houseG, {
    loc: [cx + 1.95, frontWallY, Z_F1_TOP + 1.12],
    w: 1.12,
    h: 1.18,
    shutters: true,
    flowerBox: false,
  });

  // Left Wall Windows (facing -X, flanking chimney)
  const leftX = cx - W1 / 2;
  addWindow(houseG, { loc: [leftX, cy - 1.25, Z_PLINTH + 1.42], rotZ: -PI / 2, w: 1.02, h: 1.16, shutters: true });
  addWindow(houseG, { loc: [leftX, cy - 1.25, Z_F1_TOP + 1.12], rotZ: -PI / 2, w: 1.02, h: 1.12, shutters: true });
  addWindow(houseG, { loc: [leftX, cy + 1.82, Z_F1_TOP + 1.12], rotZ: -PI / 2, w: 0.88, h: 1.05, shutters: false });

  // Back Wall Windows (facing +Y) + Back Patio French Door
  const backY = cy + D1 / 2;
  addWindow(houseG, { loc: [cx - 1.85, backY, Z_PLINTH + 1.42], rotZ: PI, w: 1.25, h: 1.18, shutters: true });
  addWindow(houseG, { loc: [cx - 1.85, backY, Z_F1_TOP + 1.12], rotZ: PI, w: 1.12, h: 1.12, shutters: true });
  addWindow(houseG, { loc: [cx + 1.45, backY, Z_F1_TOP + 1.12], rotZ: PI, w: 1.18, h: 1.12, shutters: true });

  // Back Double French Glass Patio Door (at x = cx + 1.35, facing +Y outward into backyard)
  const patioDoorX = cx + 1.35;
  addBox(houseG, [1.72, 0.14, 2.12], [patioDoorX, backY + 0.02, Z_PLINTH + 1.06], mTrim, { bevel: 0.012 });
  // Recessed dark door stiles & warm glowing French door panes facing +Y
  const fdGeo = new THREE.PlaneGeometry(1.46, 1.88);
  fdGeo.rotateX(-PI / 2); // plane normal faces +Y outward into backyard!
  const fdBack = new THREE.Mesh(fdGeo, mRoomGlow);
  fdBack.position.set(patioDoorX, backY + 0.095, Z_PLINTH + 1.06);
  houseG.add(fdBack);
  const fdGlass = new THREE.Mesh(fdGeo, mGlass);
  fdGlass.position.set(patioDoorX, backY + 0.115, Z_PLINTH + 1.06);
  houseG.add(fdGlass);
  // Crisp white French door center stile + grid mullions
  addBox(houseG, [0.1, 0.06, 1.94], [patioDoorX, backY + 0.11, Z_PLINTH + 1.06], mTrim, { bevel: 0.006 });
  for (const sx of [-0.37, 0.37]) {
    addBox(houseG, [0.035, 0.04, 1.88], [patioDoorX + sx, backY + 0.118, Z_PLINTH + 1.06], mTrim, { bevel: 0.004 });
  }
  for (const hz of [0.65, 1.12, 1.58]) {
    addBox(houseG, [1.5, 0.04, 0.035], [patioDoorX, backY + 0.118, Z_PLINTH + hz], mTrim, { bevel: 0.004 });
  }
  // Brass patio door handles
  for (const sx of [-0.08, 0.08]) {
    addBox(houseG, [0.03, 0.06, 0.16], [patioDoorX + sx, backY + 0.145, Z_PLINTH + 0.96], mBrass, { bevel: 0.005 });
  }
  addWallSconce(houseG, [patioDoorX - 1.04, backY, Z_PLINTH + 1.72], PI);
  addWallSconce(houseG, [patioDoorX + 1.04, backY, Z_PLINTH + 1.72], PI);

  // =========================================================================
  // 6. ATTACHED SIDE GARAGE WING (Right side +X)
  // =========================================================================
  const garW = 3.1, garD = 4.45, garH = 2.68;
  const garX = cx + W1 / 2 + garW / 2 - 0.05;
  const garY = cy + 0.35;

  addBox(houseG, [garW + 0.12, garD + 0.12, 0.2], [garX, garY, 0.1], mConcrete, { bevel: 0.01 });
  addBox(houseG, [garW, garD, garH], [garX, garY, 0.2 + garH / 2], mWall, { bevel: 0.02 });
  // Corner pilasters
  for (const sy of [-1, 1]) {
    addBox(houseG, [0.16, 0.16, garH], [garX + garW / 2 - 0.01, garY + sy * (garD / 2 - 0.01), 0.2 + garH / 2], mTrim, {
      bevel: 0.01,
    });
  }
  // Sloped shed garage roof (high at main house wall -garW/2, sloping down to outer edge +garW/2)
  const gRoofTop = 0.2 + garH;
  const gRise = 0.92;
  const gSpan = garW + 0.42;
  const gAng = Math.atan2(gRise, garW);
  const gSlope = Math.hypot(gSpan, gSpan * Math.tan(gAng));
  // Right-angled triangular shed wall filler (exact fit under sloped shed roof)
  {
    const sh = new THREE.Shape([
      new THREE.Vector2(-garW / 2, 0),
      new THREE.Vector2(garW / 2, 0),
      new THREE.Vector2(-garW / 2, gRise),
    ]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: garD, bevelEnabled: false });
    const tile = mWall.userData?.tile || 0.55;
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * tile, uv.getY(i) * tile);
    const mx = new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, garD / 2, 0, 1, 0, 0, 0, 0, 0, 1);
    g.applyMatrix4(mx);
    const shedWall = new THREE.Mesh(g, mWall);
    shedWall.position.set(garX, garY, gRoofTop);
    shedWall.castShadow = true;
    shedWall.receiveShadow = true;
    houseG.add(shedWall);
  }
  const garRoofMidX = garX + 0.14;
  const garRoofMidZ = gRoofTop + gRise * 0.5 - 0.04;
  addBox(houseG, [gSlope, garD + 0.56, 0.08], [garRoofMidX, garY, garRoofMidZ - 0.05], mTrim, {
    bevel: 0.008,
    rot: [0, gAng, 0],
  });
  addBox(houseG, [gSlope + 0.06, garD + 0.62, 0.12], [garRoofMidX, garY, garRoofMidZ + 0.03], mRoof, {
    bevel: 0.012,
    rot: [0, gAng, 0],
  });
  addBox(houseG, [0.1, garD + 0.64, 0.08], [garX + garW / 2 + 0.36, garY, gRoofTop - 0.08], mGutter, { bevel: 0.018 });

  // Detailed Sectional Garage Door (front face -Y)
  const gdW = 2.38, gdH = 2.15, gdY = garY - garD / 2;
  addBox(houseG, [gdW + 0.22, 0.14, gdH + 0.14], [garX, gdY - 0.02, 0.08 + gdH / 2], mTrim, { bevel: 0.012 });
  addBox(houseG, [gdW, 0.08, gdH], [garX, gdY - 0.01, 0.04 + gdH / 2], mGarageDoor, { bevel: 0.01 });
  // 3 rows of recessed embossed panels + top glowing clerestory glass strip
  for (let row = 0; row < 3; row++) {
    const pz = 0.38 + row * 0.52;
    for (let col = 0; col < 4; col++) {
      const px = garX - gdW * 0.36 + (col / 3) * gdW * 0.72;
      addBox(houseG, [0.46, 0.03, 0.36], [px, gdY - 0.055, pz], mGarageDoor, { bevel: 0.008 });
    }
  }
  // Top 4 garage transom glass panes (warm interior glow)
  for (let col = 0; col < 4; col++) {
    const px = garX - gdW * 0.36 + (col / 3) * gdW * 0.72;
    const gg = new THREE.PlaneGeometry(0.42, 0.24);
    gg.rotateX(PI / 2);
    const gm = new THREE.Mesh(gg, mRoomGlow);
    gm.position.set(px, gdY - 0.056, 1.9);
    houseG.add(gm);
    const gp = new THREE.Mesh(gg, mGlass);
    gp.position.set(px, gdY - 0.062, 1.9);
    houseG.add(gp);
  }
  // Metal handle & side sconce
  addBox(houseG, [0.22, 0.04, 0.035], [garX, gdY - 0.08, 0.88], mDarkMetal, { bevel: 0.008 });
  addWallSconce(houseG, [garX + garW / 2 - 0.18, gdY, 2.02]);

  // Side garage window + AC Condenser Unit on Left Side Wall
  addWindow(houseG, { loc: [garX + garW / 2, garY + 0.1, 1.56], rotZ: PI / 2, w: 0.96, h: 0.96, shutters: false });

  // Outdoor AC Condenser Unit (left wall near back)
  const acX = leftX - 0.36, acY = cy + 1.9;
  addBox(houseG, [0.68, 0.86, 0.07], [acX, acY, 0.035], mConcrete, { bevel: 0.008 });
  addBox(houseG, [0.44, 0.74, 0.56], [acX, acY, 0.35], mGarageDoor, { bevel: 0.015 });
  addCyl(houseG, 0.21, 0.21, 0.05, [acX - 0.21, acY, 0.36], mDarkMetal, { segs: 16, rot: [0, 0, PI / 2] });
  addBox(houseG, [0.22, 0.08, 0.08], [acX + 0.26, acY + 0.22, 0.45], mDarkMetal, { bevel: 0.01 });

  // =========================================================================
  // 7. BACKYARD WOODEN PATIO DECK, FURNITURE & WARM STRING FAIRY LIGHTS
  // =========================================================================
  const patioW = 3.8, patioD = 1.85;
  const patioX = cx + 1.1, patioY = backY + patioD / 2;
  addBox(houseG, [patioW, patioD, Z_PLINTH - 0.06], [patioX, patioY, (Z_PLINTH - 0.06) / 2], mBrick, { bevel: 0.01 });
  addBox(houseG, [patioW + 0.12, patioD + 0.12, 0.08], [patioX, patioY, Z_PLINTH - 0.02], mDeck, { bevel: 0.01 });
  // Back patio steps
  for (let s = 0; s < 2; s++) {
    const sy = patioY + patioD / 2 + 0.18 + s * 0.32;
    const sh = Z_PLINTH - (s + 1) * 0.14;
    addBox(houseG, [1.4, 0.34, sh], [patioX, sy, sh / 2], mDeck, { bevel: 0.008 });
  }
  // Patio wooden table + warm tabletop candle lantern + 2 chairs
  const tblX = patioX - 0.65, tblY = patioY + 0.08;
  addCyl(houseG, 0.48, 0.48, 0.05, [tblX, tblY, Z_PLINTH + 0.54], mDeck, { segs: 14 });
  addCyl(houseG, 0.06, 0.09, 0.52, [tblX, tblY, Z_PLINTH + 0.26], mDarkMetal, { segs: 8 });
  addCyl(houseG, 0.26, 0.28, 0.03, [tblX, tblY, Z_PLINTH + 0.02], mDarkMetal, { segs: 12 });
  // Tabletop candle lantern
  addBox(houseG, [0.12, 0.12, 0.18], [tblX, tblY, Z_PLINTH + 0.65], mLanternGlass, { bevel: 0.01, cast: false });
  addGlow(houseG, [tblX, tblY, Z_PLINTH + 0.66], 0.55, '#FFB852', 0.55);

  for (const side of [-1, 1]) {
    const chX = tblX + side * 0.72;
    addBox(houseG, [0.42, 0.42, 0.05], [chX, tblY, Z_PLINTH + 0.36], mDeck, { bevel: 0.008 });
    addBox(houseG, [0.05, 0.42, 0.42], [chX + side * 0.2, tblY, Z_PLINTH + 0.58], mDeck, { bevel: 0.008 });
    for (const lx of [-0.16, 0.16]) {
      for (const ly of [-0.16, 0.16]) {
        addBox(houseG, [0.04, 0.04, 0.36], [chX + lx, tblY + ly, Z_PLINTH + 0.18], mDarkMetal, { bevel: 0.004 });
      }
    }
  }

  // Warm String Fairy Lights draped under front porch beam & backyard patio
  if (includeFairyLights) {
    const addFairyStrand = (p0, p1, bulbs = 9, sag = 0.22) => {
      const pts = [];
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const p = new THREE.Vector3().lerpVectors(p0, p1, t);
        p.z -= Math.sin(t * PI) * sag;
        pts.push(p);
      }
      const curve = new THREE.CatmullRomCurve3(pts);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.009, 5, false), mDarkMetal);
      houseG.add(wire);
      for (let i = 1; i < bulbs; i++) {
        const t = i / bulbs;
        const bp = curve.getPoint(t);
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), mFairyBulb);
        bulb.position.set(bp.x, bp.y, bp.z - 0.032);
        houseG.add(bulb);
        addGlow(houseG, [bp.x, bp.y, bp.z - 0.032], 0.32, '#FFBE5E', 0.48);
      }
    };
    addFairyStrand(
      new THREE.Vector3(colXs[0], colFrontY - 0.08, porchBeamZ + 0.02),
      new THREE.Vector3(colXs[1], colFrontY - 0.08, porchBeamZ + 0.02),
      6,
      0.16
    );
    addFairyStrand(
      new THREE.Vector3(colXs[1], colFrontY - 0.08, porchBeamZ + 0.02),
      new THREE.Vector3(colXs[2], colFrontY - 0.08, porchBeamZ + 0.02),
      7,
      0.18
    );
    addFairyStrand(
      new THREE.Vector3(colXs[2], colFrontY - 0.08, porchBeamZ + 0.02),
      new THREE.Vector3(colXs[3], colFrontY - 0.08, porchBeamZ + 0.02),
      5,
      0.12
    );
    // Back patio corner posts + festive string lights
    for (const px of [patioX - patioW / 2 + 0.1, patioX + patioW / 2 - 0.1]) {
      addBox(houseG, [0.09, 0.09, 2.35], [px, patioY + patioD / 2 - 0.1, Z_PLINTH + 1.175], mDeck, { bevel: 0.01 });
    }
    addFairyStrand(
      new THREE.Vector3(patioX - patioW / 2 + 0.1, patioY + patioD / 2 - 0.1, Z_PLINTH + 2.28),
      new THREE.Vector3(patioX + patioW / 2 - 0.1, patioY + patioD / 2 - 0.1, Z_PLINTH + 2.28),
      10,
      0.26
    );
  }

  // =========================================================================
  // 8. YARD, WALKWAY, DRIVEWAY, PICKET FENCE, MAILBOX, TREES & STREET LAMP
  // =========================================================================
  const sidewalkY = -8.25;
  if (includeYard) {
    const yardG = new THREE.Group();
    yardG.name = 'house_yard';
    root.add(yardG);

    // Stone walkway from front steps to sidewalk
    const walkStartY = porchY - porchD / 2 - 1.05;
    for (let i = 0; i < 6; i++) {
      const sy = walkStartY - i * 0.54;
      if (sy < sidewalkY + 0.55) break;
      addBox(yardG, [1.38 + (R() - 0.5) * 0.08, 0.44, 0.045], [doorX + (R() - 0.5) * 0.04, sy, 0.022], mStone, {
        bevel: 0.01,
        cast: false,
      });
    }

    // Concrete Driveway Apron leading up to Garage
    const drvLen = Math.abs(sidewalkY - (garY - garD / 2));
    addBox(yardG, [garW - 0.2, drvLen, 0.05], [garX, (garY - garD / 2 + sidewalkY) / 2, 0.025], mConcrete, {
      bevel: 0.01,
      cast: false,
    });

    // Sidewalk strip + Street Curb in front of plot
    addBox(yardG, [24.0, 1.35, 0.06], [0.5, sidewalkY, 0.03], mConcrete, { bevel: 0.01, cast: false });
    addBox(yardG, [24.0, 0.22, 0.12], [0.5, sidewalkY - 0.72, 0.05], mConcrete, { bevel: 0.015, cast: false });

    // Classic White Picket Fence (with opening for front gate & driveway)
    const fenceY = -7.35;
    function addPicketSection(x1, y1, x2, y2) {
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      const ang = Math.atan2(dy, dx);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      // Horizontal rails
      addBox(yardG, [len, 0.045, 0.06], [mx, my, 0.28], mWoodFence, { bevel: 0.006, rot: [0, 0, ang] });
      addBox(yardG, [len, 0.045, 0.06], [mx, my, 0.68], mWoodFence, { bevel: 0.006, rot: [0, 0, ang] });
      // Corner posts with pyramid caps
      for (const [px, py] of [[x1, y1], [x2, y2]]) {
        addBox(yardG, [0.12, 0.12, 0.94], [px, py, 0.47], mWoodFence, { bevel: 0.01 });
        addBox(yardG, [0.15, 0.15, 0.06], [px, py, 0.96], mWoodFence, { bevel: 0.012 });
      }
      // Pickets
      const n = Math.max(2, Math.floor(len / 0.18));
      for (let i = 1; i < n; i++) {
        const t = i / n;
        const px = x1 + dx * t, py = y1 + dy * t;
        addBox(yardG, [0.09, 0.03, 0.84], [px, py, 0.44], mWoodFence, { bevel: 0.006, rot: [0, 0, ang] });
      }
    }
    addPicketSection(-6.8, fenceY, doorX - 0.86, fenceY);
    addPicketSection(doorX + 0.86, fenceY, garX - garW / 2 - 0.25, fenceY);
    addPicketSection(-6.8, fenceY, -6.8, 5.4);
    addPicketSection(garX + garW / 2 + 1.8, fenceY, garX + garW / 2 + 1.8, 5.4);
    addPicketSection(-6.8, 5.4, garX + garW / 2 + 1.8, 5.4);

    // Classic Mailbox by front walkway entrance
    const mbX = doorX + 1.18, mbY = fenceY - 0.34;
    addBox(yardG, [0.1, 0.1, 1.05], [mbX, mbY, 0.525], mDeck, { bevel: 0.01 });
    addBox(yardG, [0.24, 0.46, 0.24], [mbX, mbY - 0.05, 1.12], mShutter, { bevel: 0.05 });
    // Little red postal flag
    addBox(yardG, [0.025, 0.05, 0.18], [mbX + 0.135, mbY - 0.04, 1.19], new THREE.MeshStandardMaterial({ color: '#D94336', roughness: 0.45 }), {
      bevel: 0.004,
    });

    // Landscaping: Trees & Flowering Foundation Bushes (framed cleanly around house silhouette)
    addTree(yardG, [-6.0, -2.9, 0], { scale: 1.12, autumn: 0.42 });
    addTree(yardG, [6.4, -2.4, 0], { scale: 1.05, autumn: 0.18 });
    addTree(yardG, [-5.8, 4.1, 0], { scale: 1.42, autumn: 0.65 });
    addTree(yardG, [5.8, 4.6, 0], { scale: 1.32, autumn: 0.25 });

    addBush(yardG, [bayX - 0.65, frontWallY - 0.95, 0], 0.92, true);
    addBush(yardG, [bayX + 0.62, frontWallY - 0.85, 0], 0.85, false);
    addBush(yardG, [porchX - porchW / 2 - 0.45, porchY + 0.2, 0], 1.05, true);
    addBush(yardG, [porchX - porchW / 2 - 0.52, cy - 0.6, 0], 0.95, false);
    addBush(yardG, [garX + garW / 2 + 0.55, garY - 1.2, 0], 0.95, true);
    addBush(yardG, [cx - 2.6, backY + 0.55, 0], 1.0, true);
    addBush(yardG, [doorX - 1.25, fenceY + 0.45, 0], 0.72, true);
    addBush(yardG, [doorX + 1.55, fenceY + 0.48, 0], 0.68, true);

    // Vintage Corner Street Lamp (positioned cleanly on left sidewalk corner, framing the house)
    if (includeStreetLamp) {
      const slX = -6.75, slY = sidewalkY - 0.42;
      addCyl(yardG, 0.16, 0.22, 0.52, [slX, slY, 0.26], mDarkMetal, { segs: 8 });
      addCyl(yardG, 0.065, 0.1, 3.35, [slX, slY, 2.18], mDarkMetal, { segs: 10 });
      addBox(yardG, [0.46, 0.08, 0.08], [slX, slY, 3.45], mDarkMetal, { bevel: 0.01 });
      // Lantern head
      addCyl(yardG, 0.26, 0.16, 0.4, [slX, slY, 4.02], mLanternGlass, { segs: 6, cast: false });
      addCyl(yardG, 0.04, 0.32, 0.24, [slX, slY, 4.32], mDarkMetal, { segs: 6 });
      addGlow(yardG, [slX, slY, 4.02], 2.1, '#FFBA5A', 0.78);

      if (includeLights) {
        const streetPL = new THREE.PointLight('#FFB652', 6.5, 14, 1.8);
        streetPL.position.set(slX, slY, 3.92);
        yardG.add(streetPL);
        pointLights.push({ light: streetPL, baseIntensity: 6.5 });
      }
    }
  }

  // =========================================================================
  // 9. PRACTICAL INTERIOR & PORCH EVENING LIGHTS
  // =========================================================================
  if (includeLights) {
    // Porch hanging lantern warm spill onto front door, steps & wooden deck
    const porchPL = new THREE.PointLight('#FFA948', 4.8, 9.5, 1.85);
    porchPL.position.set(doorX, porchY + 0.05, porchBeamZ - 0.24);
    houseG.add(porchPL);
    pointLights.push({ light: porchPL, baseIntensity: 4.8 });

    // Front Bay Window warm living room spill onto flowerbox & grass
    const bayPL = new THREE.PointLight('#FFA244', 2.4, 6.5, 1.9);
    bayPL.position.set(bayX, frontWallY - bayD - 0.35, Z_PLINTH + 1.35);
    houseG.add(bayPL);
    pointLights.push({ light: bayPL, baseIntensity: 2.4 });

    // Backyard patio string-light warm ambiance
    const patioPL = new THREE.PointLight('#FFAB4E', 3.4, 8.5, 1.85);
    patioPL.position.set(patioX, patioY + 0.1, Z_PLINTH + 2.0);
    houseG.add(patioPL);
    pointLights.push({ light: patioPL, baseIntensity: 3.4 });
  }

  // =========================================================================
  // 9.5 BATCH STATIC MESHES BY MATERIAL (60x fewer draw calls for fast 4K!)
  // =========================================================================
  const dynamicSet = new Set();
  const markDynamic = (obj) => {
    if (!obj) return;
    obj.traverse((o) => dynamicSet.add(o));
  };
  markDynamic(hangingLantern);
  for (const s of swayNodes) markDynamic(s.node);
  for (const p of smokePuffs) markDynamic(p.mesh);

  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const toRemove = [];

  root.traverse((obj) => {
    if (!obj.isMesh || dynamicSet.has(obj) || Array.isArray(obj.material)) return;
    const mat = obj.material;
    const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
    let g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    // Normalize attributes so mergeGeometries succeeds cleanly
    for (const attrName of Object.keys(g.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        g.deleteAttribute(attrName);
      }
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      const cnt = g.attributes.position.count;
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    const relMat = new THREE.Matrix4().multiplyMatrices(rootInv, obj.matrixWorld);
    g.applyMatrix4(relMat);

    if (!buckets.has(key)) buckets.set(key, { mat, cast: obj.castShadow, receive: obj.receiveShadow, geos: [] });
    buckets.get(key).geos.push(g);
    toRemove.push(obj);
  });

  for (const obj of toRemove) {
    if (obj.parent) obj.parent.remove(obj);
    obj.geometry.dispose();
  }

  const mergedGroup = new THREE.Group();
  mergedGroup.name = 'house_static_merged';
  for (const b of buckets.values()) {
    const mg = mergeGeometries(b.geos, false);
    for (const g of b.geos) g.dispose();
    if (!mg) continue;
    const mesh = new THREE.Mesh(mg, b.mat);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    mergedGroup.add(mesh);
  }
  root.add(mergedGroup);

  // =========================================================================
  // 10. ANIMATION & MOOD CONTROLS
  // =========================================================================
  function update(t) {
    // Gentle evening breeze swaying tree crowns
    for (const s of swayNodes) {
      s.node.rotation.x = Math.sin(t * s.speed + s.phase) * s.amp;
      s.node.rotation.y = Math.cos(t * s.speed * 0.8 + s.phase) * s.amp * 0.8;
    }
    // Subtle porch lantern swing
    if (hangingLantern) {
      hangingLantern.rotation.y = Math.sin(t * 1.15) * 0.032;
      hangingLantern.rotation.x = Math.cos(t * 0.85) * 0.02;
    }
    // Rising fading evening chimney smoke puffs
    for (const p of smokePuffs) {
      const life = (t * 0.16 + p.offset) % 1;
      const lift = life * 3.4;
      const driftX = life * 1.15 + Math.sin(t * 0.9 + p.driftSeed) * 0.16 * life;
      const driftY = -life * 0.65 + Math.cos(t * 0.7 + p.driftSeed) * 0.12 * life;
      p.mesh.position.set(smokeOrigin.x + driftX, smokeOrigin.y + driftY, smokeOrigin.z + lift);
      const sc = 0.55 + life * 2.1;
      p.mesh.scale.setScalar(sc);
      p.mat.opacity = Math.sin(life * PI) * 0.34;
    }
  }

  function setLightsIntensity(mult = 1.0) {
    const k = Math.max(0, mult);
    mRoomGlow.emissiveIntensity = 0.25 + 1.35 * k;
    mLanternGlass.emissiveIntensity = 0.3 + 2.6 * k;
    mFairyBulb.emissiveIntensity = 0.2 + 2.4 * k;
    for (const pl of pointLights) pl.light.intensity = pl.baseIntensity * k;
    for (const gs of glowSprites) gs.sprite.material.opacity = Math.min(1, gs.baseOpacity * k);
  }

  return {
    group: root,
    update,
    setLightsIntensity,
    lights: pointLights,
    materials: { mWall, mRoof, mBrick, mDeck, mGlass, mRoomGlow, mLanternGlass },
    anchor: {
      doorWalkway: [doorX, sidewalkY + 1.35, 0],
      porchCenter: [doorX, porchY, Z_PLINTH],
      frontCenter: [cx + 0.6, cy, 2.5],
    },
  };
}
