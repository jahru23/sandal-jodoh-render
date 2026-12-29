// roblox_hair.js: Classic Roblox-style procedural hair & hats built in Three.js.
// Uses sculpted flat-faceted tapered hair ribbons (never worm/tube noodles) + brushed strand Canvas2D texture
// so every hairstyle has crisp, recognizable Roblox catalog silhouettes in Z-up coordinates (facing -Y).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const PI = Math.PI;
const C = (hex) => new THREE.Color(hex);

// Procedural brushed hair-strand Canvas2D texture (cached per hex color).
const strandTexCache = new Map();
export function hairStrandTexture(hex = '#5C3A21') {
  const key = hex.toLowerCase();
  if (strandTexCache.has(key)) return strandTexCache.get(key);

  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 256;
  const ctx = cv.getContext('2d');

  const base = C(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  const col = (dl, ds = 0) => {
    const c = new THREE.Color().setHSL(
      hsl.h,
      THREE.MathUtils.clamp(hsl.s + ds, 0, 1),
      THREE.MathUtils.clamp(hsl.l + dl, 0.04, 0.94)
    );
    return '#' + c.getHexString();
  };

  // Base vertical gradient (slightly darker roots & tips, brighter mid-band)
  const bg = ctx.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0.0, col(-0.08));
  bg.addColorStop(0.32, col(0.05));
  bg.addColorStop(0.55, col(0.0));
  bg.addColorStop(1.0, col(-0.10));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle deterministic brushed vertical strands
  let s = 1337;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 160; i++) {
    const x = rnd() * 256;
    const w = 1 + rnd() * 3.5;
    const dl = (rnd() - 0.48) * 0.14;
    ctx.fillStyle = col(dl);
    ctx.globalAlpha = 0.25 + rnd() * 0.35;
    ctx.fillRect(x, 0, w, 256);
  }

  // Soft stylized Roblox highlight band across upper-mid hair
  ctx.globalAlpha = 0.18;
  const hi = ctx.createLinearGradient(0, 56, 0, 110);
  hi.addColorStop(0, 'rgba(255,255,255,0)');
  hi.addColorStop(0.5, 'rgba(255,255,255,1)');
  hi.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hi;
  ctx.fillRect(0, 56, 256, 54);
  ctx.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  strandTexCache.set(key, tex);
  return tex;
}

export function makeHairMaterial(hex, ghostify, ch) {
  const mat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#ffffff'),
    map: hairStrandTexture(hex),
    roughness: 0.52,
    metalness: 0.0,
    clearcoat: 0.16,
    clearcoatRoughness: 0.42,
  });
  return ghostify ? ghostify(mat, ch) : mat;
}

// Sculpted flat-faceted tapered hair blade / ribbon along a 3D spine of points.
// Cross-section is a crisp 4-point diamond/flat-plate (width W, thickness T), NOT a round worm tube.
// pts: array of [x, y, z] from root to tip; widths/thicks: array or scalar; upHint: [x,y,z] for blade normal.
export function ribbonGeo(pts, width0, thick0, opts = {}) {
  const {
    taperW = 0.12,   // tip width multiplier (small = crisp pointed lock)
    taperT = 0.18,   // tip thickness multiplier
    midBulge = 1.08, // slight fullness in middle
    upHint = [0, 0, 1],
    flatShaded = true,
  } = opts;

  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const segs = Math.max(5, pts.length * 3);
  const hint = new THREE.Vector3(...upHint).normalize();

  const positions = [];
  const uvs = [];
  const indices = [];

  // 4 vertices per ring: left, top-ridge, right, bottom-ridge (diamond/faceted blade)
  const rings = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pos = curve.getPoint(t);
    const tan = curve.getTangent(t).normalize();

    let side = new THREE.Vector3().crossVectors(tan, hint);
    if (side.lengthSq() < 1e-5) {
      side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(1, 0, 0));
    }
    side.normalize();
    const norm = new THREE.Vector3().crossVectors(side, tan).normalize();

    // Smooth arch width profile: root -> slight bulge -> crisp tip
    const profile = t < 0.35
      ? THREE.MathUtils.lerp(0.88, midBulge, t / 0.35)
      : THREE.MathUtils.lerp(midBulge, taperW, Math.pow((t - 0.35) / 0.65, 1.35));
    const thickProf = THREE.MathUtils.lerp(1.0, taperT, Math.pow(t, 1.2));

    const hw = (width0 * profile) * 0.5;
    const ht = (thick0 * thickProf) * 0.5;

    const vL = pos.clone().addScaledVector(side, -hw);
    const vT = pos.clone().addScaledVector(norm, ht);
    const vR = pos.clone().addScaledVector(side, hw);
    const vB = pos.clone().addScaledVector(norm, -ht);

    const baseIdx = positions.length / 3;
    rings.push(baseIdx);
    for (const [k, v] of [[0, vL], [1, vT], [2, vR], [3, vB]]) {
      positions.push(v.x, v.y, v.z);
      uvs.push(k / 4, t);
    }
  }

  for (let i = 0; i < segs; i++) {
    const a = rings[i];
    const b = rings[i + 1];
    for (let k = 0; k < 4; k++) {
      const k2 = (k + 1) % 4;
      indices.push(a + k, b + k, b + k2);
      indices.push(a + k, b + k2, a + k2);
    }
  }

  // Cap root & tip cleanly
  const r0 = rings[0];
  indices.push(r0 + 0, r0 + 2, r0 + 1, r0 + 0, r0 + 3, r0 + 2);
  const rn = rings[segs];
  indices.push(rn + 0, rn + 1, rn + 2, rn + 0, rn + 2, rn + 3);

  let geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  if (flatShaded) geo = geo.toNonIndexed();
  geo.computeVertexNormals();
  return geo;
}

// Crisp faceted Roblox spike (4-sided curved pyramid blade)
function spikeBlade(part, hairM, neck, base, mid, tip, w, thick, upHint = [0, 0, 1]) {
  return part(
    ribbonGeo([base, mid, tip], w, thick, { taperW: 0.04, taperT: 0.06, midBulge: 0.92, upHint }),
    hairM,
    [0, 0, 0],
    neck
  );
}

// Helper for rounded blocky shell pieces with clamped radius
const RB = (w, d, h, r = 0.04) =>
  new RoundedBoxGeometry(w, d, h, 3, Math.min(r, w * 0.45, d * 0.45, h * 0.45));

// ------------------------------------------------------------------ Classic Roblox Hairstyles
// Coordinate system (neck local, Z-up, character faces -Y, left = +X, right = -X, back = +Y):
// Head is a RoundedBox of size (hs, hs*0.97, hs) centered at (0, 0, hz) where hz = hs/2, top = hs.
// Face sticker sits at y = -half*0.97 - 0.0025, z in [hz - 0.145, hz + 0.125].
// Keep forehead hair ABOVE z ≈ top - 0.075 so eyes/brows are ALWAYS crystal clear!
export function buildRobloxHair(styleName, hairColor, ctx) {
  const { part, neck, hs, hz, half, ghostify, ch } = ctx;
  const style = (styleName || 'short').toLowerCase();
  if (style === 'none' || style === 'bald') return;

  const top = hz + half;
  const hairM = makeHairMaterial(hairColor, ghostify, ch);
  // Subtle darker accent material for under-layers / depth
  const darkCol = C(hairColor).multiplyScalar(0.84);
  const hairDarkM = makeHairMaterial('#' + darkCol.getHexString(), ghostify, ch);

  const addCap = (capH = 0.36, overhang = 0.026, zLift = 0) => {
    part(
      RB(hs + overhang, hs + overhang, hs * capH, 0.055),
      hairM,
      [0, 0.012, top - hs * (capH * 0.32) + zLift],
      neck
    );
  };

  const addBack = (hFrac = 0.72, depthFrac = 0.28, wExtra = 0.032, mat = hairM) => {
    const bh = hs * hFrac;
    part(
      RB(hs + wExtra, hs * depthFrac, bh, 0.045),
      mat,
      [0, half - hs * 0.05, top - hs * 0.14 - bh * 0.5],
      neck
    );
  };

  const addSides = (hFrac = 0.52, thick = 0.044, yShift = 0.035, mat = hairM) => {
    const sh = hs * hFrac;
    for (const sx of [-1, 1]) {
      part(
        RB(thick, hs * 0.68, sh, 0.025),
        mat,
        [sx * (half + thick * 0.28), yShift, top - hs * 0.18 - sh * 0.5],
        neck
      );
    }
  };

  // ---- 1. BACON HAIR (Classic Roblox Pal Hair) ----
  // Snug base cap + iconic layered wide wavy flat-faceted strips sweeping back & sideways
  if (style === 'bacon' || style === 'pal') {
    addCap(0.32, 0.024, -0.004);
    addBack(0.64, 0.25, 0.026, hairDarkM);
    addSides(0.46, 0.038, 0.04, hairDarkM);

    // 5 wide layered "bacon" strips sweeping from forehead over crown to back
    const xPos = [-0.115, -0.058, 0.0, 0.058, 0.115];
    xPos.forEach((x, i) => {
      const arch = 0.042 - Math.abs(x) * 0.12;
      const sway = (i % 2 === 0 ? 1 : -1) * 0.014;
      const zPeak = top + 0.036 + arch;
      const strip = ribbonGeo(
        [
          [x * 0.92, -half - 0.012, top - 0.042 + (i % 2) * 0.008],
          [x + sway * 0.5, -half * 0.42, zPeak],
          [x - sway * 0.6, half * 0.25, zPeak - 0.012],
          [x * 1.06 + sway, half + 0.036, top - 0.055],
          [x * 1.02, half + 0.042, hz - 0.035],
        ],
        0.072,
        0.028,
        { taperW: 0.42, taperT: 0.4, midBulge: 1.06, upHint: [0, 0, 1] }
      );
      part(strip, i % 2 === 0 ? hairM : hairDarkM, [0, 0, 0], neck);
    });

    // Side sweeping layered spikes (3 per side, flaring slightly back like Pal Hair)
    for (const sx of [-1, 1]) {
      for (let k = 0; k < 3; k++) {
        const z0 = top - 0.035 - k * 0.048;
        const flare = 0.038 + k * 0.012;
        const lock = ribbonGeo(
          [
            [sx * (half - 0.01), -half * 0.35 + k * 0.03, z0 + 0.02],
            [sx * (half + flare), 0.02 + k * 0.03, z0 - 0.01],
            [sx * (half + flare * 0.65), half * 0.72 + k * 0.02, z0 - 0.045],
          ],
          0.058,
          0.024,
          { taperW: 0.14, taperT: 0.2, upHint: [sx, 0, 0.3] }
        );
        part(lock, k === 1 ? hairM : hairDarkM, [0, 0, 0], neck);
      }
    }

    // Crisp side-swept front fringe blades (high above eyes)
    for (let k = 0; k < 4; k++) {
      const x0 = -0.10 + k * 0.068;
      spikeBlade(
        part,
        hairM,
        neck,
        [x0, -half + 0.02, top + 0.015],
        [x0 + 0.026, -half - 0.026, top - 0.015],
        [x0 + 0.048, -half - 0.018, top - 0.056],
        0.058,
        0.022,
        [0, -1, 0.25]
      );
    }
    return;
  }

  // ---- 2. ACORN HAIR (Classic Roblox Girl Hair) ----
  // Sleek rounded bob shell + curved cheek-framing bangs + signature top bun with hairband
  if (style === 'acorn') {
    addCap(0.38, 0.032, 0.002);
    addBack(0.88, 0.30, 0.044, hairM);
    addSides(0.82, 0.052, 0.02, hairM);

    // Sweeping parted bangs framing upper forehead
    for (const sx of [-1, 1]) {
      const bang = ribbonGeo(
        [
          [sx * 0.012, -half + 0.015, top + 0.012],
          [sx * 0.095, -half - 0.022, top - 0.022],
          [sx * (half + 0.024), -half * 0.45, hz + 0.025],
          [sx * (half + 0.022), -0.02, hz - 0.085],
        ],
        0.075,
        0.026,
        { taperW: 0.28, taperT: 0.28, upHint: [sx * 0.4, -0.9, 0.2] }
      );
      part(bang, hairM, [0, 0, 0], neck);
    }

    // Classic Acorn top bun + contrasting hairband
    const bandM = ghostify
      ? ghostify(new THREE.MeshPhysicalMaterial({ color: C('#D94B6A'), roughness: 0.45, clearcoat: 0.2 }), ch)
      : new THREE.MeshPhysicalMaterial({ color: C('#D94B6A'), roughness: 0.45 });
    const band = part(new THREE.TorusGeometry(0.052, 0.012, 8, 16), bandM, [0, 0.042, top + 0.036], neck);
    band.rotation.x = 0.22;
    const bun = part(RB(0.118, 0.118, 0.098, 0.045), hairM, [0, 0.052, top + 0.082], neck);
    bun.rotation.x = -0.18;
    return;
  }

  // ---- 3. SHAGGY (Classic Roblox Shaggy Skater Hair) ----
  // Wide layered flat-faceted locks flaring cleanly around sides, back & upper brow
  if (style === 'shaggy') {
    addCap(0.36, 0.034, 0.002);
    addBack(0.76, 0.28, 0.038, hairDarkM);

    // Flared side & back locks arranged symmetrically in 2 clean tiers
    const angles = [-135, -105, -75, -45, 45, 75, 105, 135, 165, -165];
    angles.forEach((deg, idx) => {
      const a = (deg * PI) / 180;
      const sx = Math.sin(a), sy = Math.cos(a);
      const r0 = half * 0.88;
      const flare = 0.068 + (idx % 2) * 0.016;
      const lock = ribbonGeo(
        [
          [sx * r0, sy * r0, top - 0.015],
          [sx * (half + flare * 0.55), sy * (half + flare * 0.55), hz + 0.025],
          [sx * (half + flare), sy * (half + flare), hz - 0.075 - (idx % 2) * 0.02],
        ],
        0.082,
        0.028,
        { taperW: 0.16, taperT: 0.2, upHint: [sx, sy, 0.2] }
      );
      part(lock, idx % 2 === 0 ? hairM : hairDarkM, [0, 0, 0], neck);
    });

    // Wide jagged skater bangs across upper forehead (kept cleanly above eyes)
    for (let k = 0; k < 5; k++) {
      const x = -0.115 + k * 0.058;
      const sweep = (k < 2 ? -1 : 1) * 0.022;
      spikeBlade(
        part,
        hairM,
        neck,
        [x, -half + 0.025, top + 0.024],
        [x + sweep * 0.5, -half - 0.026, top - 0.002],
        [x + sweep, -half - 0.018, top - 0.036 - (k === 2 ? 0.008 : 0)],
        0.064,
        0.022,
        [0, -1, 0.3]
      );
    }
    return;
  }

  // ---- 4. SPIKY (Classic Roblox / Anime Faceted Spikes) ----
  if (style === 'spiky' || style === 'messy') {
    addCap(0.35, 0.026, 0);
    addBack(0.68, 0.26, 0.028, hairDarkM);
    addSides(0.45, 0.036, 0.035, hairDarkM);

    // 7 deliberate faceted crown spikes sweeping slightly upward & back
    const crown = [
      [-0.08, -0.05, -0.06, -0.04, 0.095],
      [0.0, -0.06, 0.01, -0.03, 0.112],
      [0.08, -0.05, 0.07, -0.04, 0.092],
      [-0.09, 0.03, -0.08, 0.06, 0.088],
      [0.0, 0.02, 0.0, 0.06, 0.105],
      [0.09, 0.03, 0.08, 0.06, 0.086],
      [0.0, 0.09, 0.0, 0.13, 0.078],
    ];
    crown.forEach(([x0, y0, dx, dy, h], i) => {
      spikeBlade(
        part,
        i % 2 === 0 ? hairM : hairDarkM,
        neck,
        [x0, y0, top - 0.005],
        [x0 + dx * 0.5, y0 + dy * 0.5, top + h * 0.55],
        [x0 + dx, y0 + dy, top + h],
        0.074,
        0.032,
        [0, 1, 0.1]
      );
    });

    // Crisp front bangs (4 flat tapered blades)
    for (let k = 0; k < 4; k++) {
      const x = -0.095 + k * 0.064;
      spikeBlade(
        part,
        hairM,
        neck,
        [x, -half + 0.02, top + 0.012],
        [x + 0.014, -half - 0.026, top - 0.018],
        [x + 0.024, -half - 0.018, top - 0.058],
        0.058,
        0.022,
        [0, -1, 0.2]
      );
    }
    return;
  }

  // ---- 5. PARTED (Clean Side-Parted Boy Hair) ----
  if (style === 'parted' || style === 'short') {
    addCap(0.36, 0.026, 0);
    addBack(0.68, 0.25, 0.026, hairDarkM);
    addSides(0.46, 0.034, 0.035, hairDarkM);

    // Sculpted side-swoop wave across upper forehead
    const swoop = ribbonGeo(
      [
        [-half * 0.72, -half + 0.01, top + 0.016],
        [-0.02, -half - 0.024, top + 0.014],
        [half * 0.55, -half - 0.022, top - 0.018],
        [half * 0.96, -half * 0.65, top - 0.048],
      ],
      0.078,
      0.034,
      { taperW: 0.32, taperT: 0.35, upHint: [0, -0.7, 0.7] }
    );
    part(swoop, hairM, [0, 0, 0], neck);
    return;
  }

  // ---- 6. BOB / LONG (Classic Straight Girl Hair) ----
  if (style === 'bob' || style === 'long') {
    const isLong = style === 'long';
    addCap(0.38, 0.034, 0.002);
    addBack(isLong ? 1.48 : 1.02, 0.32, 0.052, hairM);
    addSides(isLong ? 1.25 : 0.92, 0.052, 0.022, hairM);

    // Clean curved bangs across upper forehead
    part(RB(hs + 0.032, 0.048, 0.068, 0.022), hairM, [0, -half - 0.006, top - 0.038], neck);
    return;
  }

  // ---- 7. PONYTAIL (Classic High Ponytail) ----
  if (style === 'ponytail') {
    addCap(0.38, 0.03, 0.002);
    addBack(0.70, 0.26, 0.028, hairDarkM);
    addSides(0.55, 0.042, 0.03, hairM);
    part(RB(hs + 0.026, 0.044, 0.062, 0.02), hairM, [0, -half - 0.004, top - 0.036], neck);

    // Hair tie + 3 bundled flared ponytail ribbons
    const bandM = ghostify
      ? ghostify(new THREE.MeshPhysicalMaterial({ color: C('#3B82F6'), roughness: 0.45, clearcoat: 0.2 }), ch)
      : new THREE.MeshPhysicalMaterial({ color: C('#3B82F6'), roughness: 0.45 });
    const band = part(new THREE.TorusGeometry(0.038, 0.011, 8, 16), bandM, [0, half + 0.025, top - 0.042], neck);
    band.rotation.x = PI * 0.35;

    for (const [dx, w] of [[-0.028, 0.065], [0, 0.082], [0.028, 0.065]]) {
      const tail = ribbonGeo(
        [
          [dx * 0.4, half + 0.022, top - 0.042],
          [dx * 1.1, half + 0.095, top - 0.075],
          [dx * 1.35, half + 0.115, hz - 0.04],
          [dx * 1.0, half + 0.085, hz - 0.18],
        ],
        w,
        0.032,
        { taperW: 0.22, taperT: 0.25, upHint: [0, 1, 0.2] }
      );
      part(tail, dx === 0 ? hairM : hairDarkM, [0, 0, 0], neck);
    }
    return;
  }

  // ---- 8. AFRO / BLOCKY CURLS ----
  if (style === 'afro' || style === 'curly') {
    part(RB(hs * 1.36, hs * 1.24, hs * 0.72, 0.09), hairM, [0, 0.032, top - hs * 0.12], neck);
    addBack(0.76, 0.36, 0.09, hairDarkM);
    return;
  }

  // Fallback: neat short
  addCap(0.36, 0.026, 0);
  addBack(0.68, 0.25, 0.026, hairDarkM);
}

// ------------------------------------------------------------------ Classic Roblox Hats in Three.js
export function buildRobloxHat(hatSpec, ctx) {
  if (!hatSpec) return;
  const cfg = typeof hatSpec === 'string' ? { type: hatSpec } : hatSpec;
  const type = (cfg.type || 'cap').toLowerCase();
  const { part, neck, hs, hz, half, ghostify, ch } = ctx;
  const top = hz + half;

  const mkMat = (hex, rough = 0.45, metal = 0.0, coat = 0.2) => {
    const m = new THREE.MeshPhysicalMaterial({ color: C(hex), roughness: rough, metalness: metal, clearcoat: coat });
    return ghostify ? ghostify(m, ch) : m;
  };

  if (type === 'cap') {
    const mainM = mkMat(cfg.color || '#D9383A', 0.52, 0, 0.12);
    const accentM = mkMat(cfg.accent || '#FFFFFF', 0.48, 0, 0.15);
    // Dome
    part(RB(hs * 1.12, hs * 1.12, hs * 0.44, 0.08), mainM, [0, 0.008, top - 0.015], neck);
    // Front visor brim
    const brim = part(RB(hs * 1.06, hs * 0.62, 0.024, 0.01), mainM, [0, -half - 0.072, top - 0.056], neck);
    brim.rotation.x = 0.14;
    // White front patch & top button
    part(RB(hs * 0.42, 0.02, hs * 0.22, 0.008), accentM, [0, -half - 0.016, top + 0.004], neck);
    part(new THREE.SphereGeometry(0.018, 10, 8), accentM, [0, 0.008, top + 0.056], neck);
    return;
  }

  if (type === 'fedora') {
    const mainM = mkMat(cfg.color || '#2A2D34', 0.58, 0, 0.08);
    const bandM = mkMat(cfg.accent || '#C83E3B', 0.45, 0, 0.15);
    // Wide brim
    part(RB(hs * 1.54, hs * 1.62, 0.026, 0.012), mainM, [0, 0, top - 0.024], neck);
    // Ribbon band
    part(RB(hs * 1.12, hs * 1.14, 0.044, 0.02), bandM, [0, 0, top + 0.008], neck);
    // Crown
    part(RB(hs * 1.04, hs * 1.08, hs * 0.42, 0.045), mainM, [0, 0, top + 0.068], neck);
    return;
  }

  if (type === 'beanie') {
    const mainM = mkMat(cfg.color || '#2D5A88', 0.72, 0, 0.04);
    const cuffM = mkMat(cfg.accent || '#1E3F63', 0.76, 0, 0.04);
    part(RB(hs * 1.16, hs * 1.16, hs * 0.22, 0.032), cuffM, [0, 0.006, top - 0.038], neck);
    part(RB(hs * 1.10, hs * 1.10, hs * 0.42, 0.095), mainM, [0, 0.012, top + 0.024], neck);
    part(new THREE.SphereGeometry(0.034, 10, 8), cuffM, [0, 0.018, top + 0.105], neck);
    return;
  }

  if (type === 'crown') {
    const goldM = mkMat(cfg.color || '#F5C542', 0.24, 0.78, 0.35);
    const gemM = mkMat(cfg.accent || '#E11D48', 0.18, 0.1, 0.6);
    const zBase = top + 0.052;
    const ring = part(new THREE.CylinderGeometry(hs * 0.55, hs * 0.50, 0.065, 16, 1, true), goldM, [0, 0, zBase], neck);
    ring.rotation.x = PI / 2;
    ring.material.side = THREE.DoubleSide;
    // 5 crisp triangular crown points
    for (let i = 0; i < 5; i++) {
      const a = (i * 2 * PI) / 5 - PI / 2;
      const px = Math.cos(a) * hs * 0.50;
      const py = Math.sin(a) * hs * 0.50;
      const spike = part(new THREE.ConeGeometry(0.042, 0.088, 4), goldM, [px, py, zBase + 0.062], neck);
      spike.rotation.x = PI / 2;
      spike.rotation.y = a;
    }
    part(new THREE.OctahedronGeometry(0.024, 0), gemM, [0, -hs * 0.53, zBase + 0.004], neck);
    return;
  }

  if (type === 'hardhat') {
    const mainM = mkMat(cfg.color || '#F59E0B', 0.28, 0.05, 0.55);
    const stripeM = mkMat(cfg.accent || '#FFFFFF', 0.35, 0, 0.35);
    part(RB(hs * 1.18, hs * 1.22, hs * 0.46, 0.095), mainM, [0, 0.005, top - 0.008], neck);
    part(RB(hs * 1.26, hs * 1.40, 0.026, 0.012), mainM, [0, -0.028, top - 0.054], neck);
    part(RB(0.052, hs * 1.02, 0.036, 0.012), stripeM, [0, 0.005, top + 0.065], neck);
    return;
  }

  if (type === 'tophat') {
    const mainM = mkMat(cfg.color || '#18181B', 0.48, 0, 0.15);
    const bandM = mkMat(cfg.accent || '#DC2626', 0.42, 0, 0.2);
    const brim = part(new THREE.CylinderGeometry(hs * 0.78, hs * 0.78, 0.022, 20), mainM, [0, 0, top - 0.018], neck);
    brim.rotation.x = PI / 2;
    const band = part(new THREE.CylinderGeometry(hs * 0.53, hs * 0.52, 0.045, 20), bandM, [0, 0, top + 0.014], neck);
    band.rotation.x = PI / 2;
    const cyl = part(new THREE.CylinderGeometry(hs * 0.58, hs * 0.51, hs * 0.76, 20), mainM, [0, 0, top + 0.11], neck);
    cyl.rotation.x = PI / 2;
  }
}
