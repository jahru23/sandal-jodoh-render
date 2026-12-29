// sandal_pack.js: Iconic Indonesian 3D Sandals & Comedy Props Pack (Z-up, S = 0.25).
// Exports:
//   - buildSandalJepit   (Swallow-style flip-flop: normal, worn/tipis sebelah, broken_dirty + pentol bakso!)
//   - buildSandalGunung  (Rugged outdoor adventure sandal with EIGER badge & triple straps)
//   - buildBaksoSplashFX (Exploding kuah bakso wave, flying pentol, noodles & mangkok ayam jago)
//   - buildUang50Ribu    (Indonesian Rp 50.000 blue banknote + optional comic price tag)
//   - buildRakSandalMasjid (Mosque sandal rack + "AWAS SANDAL KETUKER!" sign + scattered sandals)
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo } from '../core/geo_utils.js';

const PI = Math.PI;

// Ergonomic contoured sandal footprint shape in XY (front toes = -Y, heel = +Y, right/left mirrored via side)
function makeSoleShape(len = 0.34, wid = 0.24, side = 'L') {
  const s = side === 'R' ? -1 : 1; // +X is inner arch for left foot, flipped for right
  const hl = len * 0.5;
  const hw = wid * 0.5;
  const sh = new THREE.Shape();
  // Start at heel center (+Y = back, -Y = front toes)
  sh.moveTo(0, hl);
  // Outer curve from heel to outer ball to front toes
  sh.bezierCurveTo(-s * hw * 0.85, hl, -s * hw * 1.05, hl * 0.25, -s * hw * 1.02, -hl * 0.32);
  sh.bezierCurveTo(-s * hw * 1.00, -hl * 0.86, -s * hw * 0.45, -hl * 1.04, 0, -hl * 1.02);
  // Big-toe rounded nose curving back along inner arch
  sh.bezierCurveTo(s * hw * 0.58, -hl * 1.04, s * hw * 0.98, -hl * 0.72, s * hw * 0.92, -hl * 0.22);
  sh.bezierCurveTo(s * hw * 0.74, hl * 0.12, s * hw * 0.88, hl * 0.72, s * hw * 0.65, hl * 0.94);
  sh.bezierCurveTo(s * hw * 0.42, hl * 1.02, s * hw * 0.18, hl, 0, hl);
  return sh;
}

function makeSwallowFootbedTex(brand = 'SWALLOW', accentColor = '#FACC15', variant = 'normal') {
  const cv = makeCanvas(256, 384);
  const ctx = cv.getContext('2d');

  // Classic white rubber footbed with subtle cream/worn aging
  ctx.fillStyle = variant === 'broken_dirty' ? '#D6CCB5' : variant === 'worn' ? '#EFE8D5' : '#FAF9F4';
  ctx.fillRect(0, 0, 256, 384);

  // Embossed diamond anti-slip texture grid
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let y = 14; y < 370; y += 14) {
    for (let x = 14; x < 242; x += 14) {
      ctx.beginPath();
      ctx.arc(x + ((y / 14) % 2) * 7, y, 2.2, 0, PI * 2);
      ctx.fill();
    }
  }

  // Colored rim border outline
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, 220, 348);

  // Heel oval badge ("SWALLOW")
  ctx.save();
  ctx.globalAlpha = variant === 'worn' ? 0.55 : variant === 'broken_dirty' ? 0.42 : 0.92;
  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.ellipse(128, 265, 68, 30, 0, 0, PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = '#1E293B';
  ctx.font = '900 22px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(brand, 128, 265);
  ctx.restore();

  // Worn scuff marks on heel & ball of foot
  if (variant === 'worn' || variant === 'broken_dirty') {
    const rnd = mulberry32(variant === 'worn' ? 88 : 99);
    for (let i = 0; i < (variant === 'broken_dirty' ? 42 : 18); i++) {
      const gx = 32 + rnd() * 192;
      const gy = 36 + rnd() * 312;
      const r = 8 + rnd() * (variant === 'broken_dirty' ? 30 : 18);
      ctx.fillStyle = variant === 'broken_dirty'
        ? (rnd() > 0.4 ? 'rgba(72, 62, 34, 0.58)' : 'rgba(62, 92, 40, 0.52)')
        : 'rgba(110, 92, 66, 0.30)';
      ctx.beginPath();
      ctx.ellipse(gx, gy, r, r * (0.5 + rnd() * 0.7), rnd() * PI, 0, PI * 2);
      ctx.fill();
    }
  }

  return toTex(cv, { srgb: true, repeat: false });
}

// ---------------------------------------------------------------------------
// 1. Iconic Indonesian Rubber Flip-Flop ("Sandal Jepit Swallow")
// ---------------------------------------------------------------------------
export function buildSandalJepit({
  color = '#FACC15',        // bright yellow default (Jono / Sari / Pak Haji)
  strapColor = null,
  side = 'L',               // 'L' | 'R'
  variant = 'normal',       // 'normal' | 'worn' | 'broken_dirty'
  brand = 'SWALLOW',
  scale = 1.0,
  includeSparkle = false,   // Mbak Ayu's pristine matching yellow sandal shine!
  wornFit = false,          // true when worn on an R6 blocky foot so Y-strap wraps cleanly outside the foot block!
} = {}) {
  const opts = { wornFit };
  const root = new THREE.Group();
  root.name = `sandal_jepit_${side}_${variant}`;

  const sCol = strapColor || color;
  const len = (opts.wornFit ? 0.37 : 0.345) * scale;
  const wid = (opts.wornFit ? 0.285 : 0.255) * scale;
  const soleH = (variant === 'worn' ? 0.022 : 0.030) * scale;
  const s = side === 'R' ? -1 : 1;

  const soleShape = makeSoleShape(len, wid, side);

  // Colored rubber lower outsole
  const lowerGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: soleH * 0.62,
    bevelEnabled: true,
    bevelThickness: 0.004 * scale,
    bevelSize: 0.004 * scale,
    bevelSegments: 2,
    curveSegments: 14,
  });
  // Normalize UVs cleanly onto [0,1]x[0,1]
  const applyTopUV = (geo) => {
    const pos = geo.attributes.position;
    const uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      const u = THREE.MathUtils.clamp((pos.getX(i) / wid) + 0.5, 0, 1);
      const v = THREE.MathUtils.clamp(1 - ((pos.getY(i) / len) + 0.5), 0, 1);
      uv.setXY(i, u, v);
    }
    uv.needsUpdate = true;
  };
  applyTopUV(lowerGeo);

  // If worn ("tipis sebelah"), slightly compress heel Z so it visibly looks flattened on one end!
  if (variant === 'worn') {
    const pos = lowerGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const heelFactor = THREE.MathUtils.clamp((y + len * 0.2) / (len * 0.7), 0, 1);
      pos.setZ(i, pos.getZ(i) * (1 - heelFactor * 0.45));
    }
    lowerGeo.computeVertexNormals();
  }

  const mRubber = new THREE.MeshStandardMaterial({
    color: variant === 'broken_dirty' ? '#C7A51E' : color,
    roughness: variant === 'broken_dirty' ? 0.86 : 0.62,
    metalness: 0.0,
  });
  const mTop = new THREE.MeshStandardMaterial({
    map: makeSwallowFootbedTex(brand, color, variant),
    roughness: variant === 'broken_dirty' ? 0.88 : 0.68,
    metalness: 0.0,
  });
  const mStrap = new THREE.MeshPhysicalMaterial({
    color: variant === 'broken_dirty' ? '#CAA722' : sCol,
    roughness: variant === 'broken_dirty' ? 0.78 : 0.42,
    clearcoat: variant === 'broken_dirty' ? 0.08 : 0.35,
  });

  const lowerMesh = new THREE.Mesh(lowerGeo, mRubber);
  lowerMesh.position.z = 0.004 * scale;
  lowerMesh.castShadow = lowerMesh.receiveShadow = true;
  root.add(lowerMesh);

  // Upper white/patterned footbed layer
  const upperGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: soleH * 0.38,
    bevelEnabled: true,
    bevelThickness: 0.003 * scale,
    bevelSize: 0.002 * scale,
    bevelSegments: 2,
    curveSegments: 14,
  });
  applyTopUV(upperGeo);
  if (variant === 'worn') {
    const pos = upperGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const heelFactor = THREE.MathUtils.clamp((y + len * 0.2) / (len * 0.7), 0, 1);
      pos.setZ(i, pos.getZ(i) * (1 - heelFactor * 0.45));
    }
    upperGeo.computeVertexNormals();
  }
  const upperMesh = new THREE.Mesh(upperGeo, mTop);
  upperMesh.position.z = soleH * 0.62 + 0.004 * scale;
  upperMesh.castShadow = upperMesh.receiveShadow = true;
  root.add(upperMesh);

  // Y-Strap Geometry (front toe post + inner arm + outer arm)
  // When wornFit=true (on an R6 0.25m blocky foot), route the toe post forward & flare the arms outside ±0.135m
  // so the iconic yellow Y-strap hugs cleanly outside the foot instead of hiding inside the leg mesh!
  const zTop = soleH + 0.006 * scale;
  const toeY = wornFit ? -len * 0.43 : -len * 0.26;
  const apexY = wornFit ? -len * 0.38 : -len * 0.17;
  const sideOut = wornFit ? 0.50 : 0.42;
  const strapH = (wornFit ? 0.095 : 0.088) * scale;
  const strapR = (wornFit ? 0.0155 : 0.013) * scale;

  const toePost = new THREE.Vector3(s * wid * 0.06, toeY, zTop);
  const apex = new THREE.Vector3(s * wid * 0.04, apexY, zTop + strapH);

  // Vertical toe pin
  const pin = new THREE.Mesh(
    new THREE.CylinderGeometry(strapR * 0.85, strapR, strapH, 10),
    mStrap
  );
  pin.rotation.x = PI / 2;
  pin.position.set(toePost.x, (toeY + apexY) * 0.5, zTop + strapH * 0.5);
  pin.castShadow = true;
  root.add(pin);

  // Inner strap arm (always intact)
  const innerCurve = new THREE.CatmullRomCurve3([
    apex,
    new THREE.Vector3(s * wid * (wornFit ? 0.44 : 0.26), wornFit ? -len * 0.28 : -len * 0.04, zTop + strapH * 0.90),
    new THREE.Vector3(s * wid * sideOut, len * 0.02, zTop + 0.048 * scale),
    new THREE.Vector3(s * wid * (sideOut + 0.02), len * 0.14, zTop - 0.004 * scale),
  ]);
  const innerStrap = new THREE.Mesh(new THREE.TubeGeometry(innerCurve, 14, strapR, 8, false), mStrap);
  innerStrap.castShadow = true;
  root.add(innerStrap);

  // Outer strap arm (INTACT or SNAPPED/DANGLING in 'broken_dirty'!)
  let brokenTipPos = null;
  if (variant === 'broken_dirty') {
    const snapCurve = new THREE.CatmullRomCurve3([
      apex,
      new THREE.Vector3(-s * wid * (wornFit ? 0.44 : 0.22), wornFit ? -len * 0.26 : -len * 0.08, zTop + 0.105 * scale),
      new THREE.Vector3(-s * wid * (wornFit ? 0.62 : 0.44), -len * 0.06, zTop + 0.095 * scale),
      new THREE.Vector3(-s * wid * (wornFit ? 0.72 : 0.56), len * 0.05, zTop + 0.068 * scale),
    ]);
    const snapStrap = new THREE.Mesh(new THREE.TubeGeometry(snapCurve, 12, strapR, 8, false), mStrap);
    snapStrap.castShadow = true;
    root.add(snapStrap);
    brokenTipPos = new THREE.Vector3(-s * wid * (wornFit ? 0.70 : 0.54), len * 0.04, zTop + 0.070 * scale);

    const stub = new THREE.Mesh(new THREE.CylinderGeometry(strapR * 0.9, strapR, 0.036 * scale, 8), mStrap);
    stub.rotation.set(0.35, 0, s * 0.4);
    stub.position.set(-s * wid * sideOut, len * 0.13, zTop + 0.012 * scale);
    root.add(stub);
  } else {
    const outerCurve = new THREE.CatmullRomCurve3([
      apex,
      new THREE.Vector3(-s * wid * (wornFit ? 0.44 : 0.18), wornFit ? -len * 0.28 : -len * 0.05, zTop + strapH * 0.88),
      new THREE.Vector3(-s * wid * sideOut, len * 0.02, zTop + 0.046 * scale),
      new THREE.Vector3(-s * wid * (sideOut + 0.02), len * 0.14, zTop - 0.004 * scale),
    ]);
    const outerStrap = new THREE.Mesh(new THREE.TubeGeometry(outerCurve, 14, strapR, 8, false), mStrap);
    outerStrap.castShadow = true;
    root.add(outerStrap);
  }

  // ---- COMEDY DETAILS FOR 'broken_dirty' (Pentol Bakso + Mud Globs + Stink Puffs!) ----
  const stinkPuffs = [];
  if (variant === 'broken_dirty' && brokenTipPos) {
    // 1. Glossy Indonesian Pentol Bakso impaled right on the broken strap!
    const mBakso = new THREE.MeshStandardMaterial({
      color: '#8E735B',
      roughness: 0.42,
      metalness: 0.05,
    });
    const pentolGroup = new THREE.Group();
    pentolGroup.name = 'pentol_bakso_nempel';
    pentolGroup.position.copy(brokenTipPos);
    const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.048 * scale, 2), mBakso);
    ball.scale.set(1.06, 0.96, 1.02);
    ball.castShadow = true;
    pentolGroup.add(ball);

    // Subtle meatball texture dimples + chopped green daun bawang + chili fleck stuck on it!
    const mOnion = new THREE.MeshStandardMaterial({ color: '#3E8E32', roughness: 0.55 });
    const mChili = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45 });
    for (const [ox, oy, oz, isRed] of [
      [0.032, -0.024, 0.026, false],
      [-0.028, 0.022, 0.032, false],
      [0.010, -0.038, -0.014, true],
      [-0.018, -0.030, 0.022, false],
    ]) {
      const fleck = new THREE.Mesh(
        new THREE.BoxGeometry(0.018 * scale, 0.012 * scale, 0.008 * scale),
        isRed ? mChili : mOnion
      );
      fleck.position.set(ox * scale, oy * scale, oz * scale);
      fleck.rotation.set(ox * 12, oy * 14, oz * 9);
      pentolGroup.add(fleck);
    }
    root.add(pentolGroup);

    // 2. Chunky murky mud globs & green gutter weed clinging to sandal
    const mMud = new THREE.MeshStandardMaterial({ color: '#4B4426', roughness: 0.65 });
    const mSlime = new THREE.MeshStandardMaterial({ color: '#587832', roughness: 0.42 });
    for (const [mx, my, mz, r, slime] of [
      [0.05, 0.07, zTop + 0.004, 0.028, false],
      [-0.06, -0.04, zTop + 0.005, 0.024, true],
      [0.02, 0.12, zTop + 0.004, 0.032, false],
      [-0.04, 0.09, zTop + 0.005, 0.020, true],
    ]) {
      const g = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 0), slime ? mSlime : mMud);
      g.scale.set(1.2, 1.0, 0.35);
      g.position.set(mx * scale, my * scale, mz);
      root.add(g);
    }

    // 3. Rising comic green stink puffs (animated via update(t))
    const mStink = new THREE.MeshBasicMaterial({
      color: '#8CD943',
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.026 * scale, 1), mStink.clone());
      puff.userData = {
        phase: i / 6,
        ox: (Math.sin(i * 2.1) * 0.08) * scale,
        oy: (Math.cos(i * 1.7) * 0.09) * scale,
      };
      root.add(puff);
      stinkPuffs.push(puff);
    }
  }

  // Optional pristine sparkle pin (e.g. Mbak Ayu's clean yellow flip-flop with cute tiny gold flower!)
  if (includeSparkle) {
    const mGold = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.22, metalness: 0.72 });
    const mPearl = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.15, metalness: 0.2 });
    const pinG = new THREE.Group();
    pinG.position.set(apex.x, apex.y, apex.z + 0.012 * scale);
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.014 * scale, 8, 6), mPearl);
      pet.scale.set(1, 1, 0.45);
      pet.position.set(Math.cos(a) * 0.018 * scale, Math.sin(a) * 0.018 * scale, 0);
      pinG.add(pet);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.011 * scale, 8, 6), mGold);
    core.position.z = 0.004 * scale;
    pinG.add(core);
    root.add(pinG);
  }

  const update = (t) => {
    for (const puff of stinkPuffs) {
      const p = (t * 0.65 + puff.userData.phase) % 1;
      puff.position.set(
        puff.userData.ox + Math.sin(t * 3.5 + p * 6) * 0.025 * scale,
        puff.userData.oy + Math.cos(t * 2.8 + p * 5) * 0.022 * scale,
        zTop + 0.06 * scale + p * 0.34 * scale
      );
      const sc = 0.5 + p * 1.15;
      puff.scale.setScalar(sc);
      puff.material.opacity = Math.sin(p * PI) * 0.56;
    }
  };
  update(0.25);

  return { root, soleHeight: soleH + 0.004 * scale, update };
}

// ---------------------------------------------------------------------------
// 2. Iconic Bapak-Bapak Rugged Mountain Sandal ("EIGER")
// ---------------------------------------------------------------------------
export function buildSandalGunung({
  side = 'R',
  strapColor = '#27272A',
  accentColor = '#EA580C',
  brand = 'EIGER',
  scale = 1.0,
} = {}) {
  const root = new THREE.Group();
  root.name = `sandal_gunung_${side}`;

  const len = 0.365 * scale;
  const wid = 0.270 * scale;
  const soleH = 0.048 * scale;

  const soleShape = makeSoleShape(len, wid, side);
  const mLug = new THREE.MeshStandardMaterial({ color: '#18181B', roughness: 0.90 });
  const mEva = new THREE.MeshStandardMaterial({ color: '#3F3F46', roughness: 0.78 });
  const mWebbing = new THREE.MeshStandardMaterial({ color: strapColor, roughness: 0.85 });
  const mAccent = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45 });
  const mBuckle = new THREE.MeshStandardMaterial({ color: '#D4D4D8', roughness: 0.32, metalness: 0.65 });

  // Thick rugged black lug outsole
  const baseGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: soleH * 0.55,
    bevelEnabled: true,
    bevelThickness: 0.005 * scale,
    bevelSize: 0.006 * scale,
    bevelSegments: 2,
    curveSegments: 14,
  });
  const base = new THREE.Mesh(baseGeo, mLug);
  base.position.z = 0.008 * scale;
  base.castShadow = base.receiveShadow = true;
  root.add(base);

  // Serrated grip tread teeth under the outsole
  for (let i = -3; i <= 3; i++) {
    const lug = new THREE.Mesh(boxGeo(wid * 0.86, 0.022 * scale, 0.012 * scale, 0.002), mLug);
    lug.position.set(0, i * (len * 0.125), 0.006 * scale);
    root.add(lug);
  }

  // Contoured dark EVA midsole with orange sport accent line
  const midGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: soleH * 0.42,
    bevelEnabled: true,
    bevelThickness: 0.003 * scale,
    bevelSize: 0.002 * scale,
    bevelSegments: 2,
    curveSegments: 14,
  });
  const mid = new THREE.Mesh(midGeo, mEva);
  mid.position.z = soleH * 0.58 + 0.006 * scale;
  mid.castShadow = mid.receiveShadow = true;
  root.add(mid);

  const zTop = soleH + 0.010 * scale;

  // Triple nylon webbing straps (front toe bridge + instep bridge + ankle heel collar)
  const makeArchStrap = (yPos, archH, strapW) => {
    const pts = [
      new THREE.Vector3(-wid * 0.47, yPos, zTop - 0.005 * scale),
      new THREE.Vector3(-wid * 0.42, yPos, zTop + archH * 0.82),
      new THREE.Vector3(0, yPos - 0.008 * scale, zTop + archH),
      new THREE.Vector3(wid * 0.42, yPos, zTop + archH * 0.82),
      new THREE.Vector3(wid * 0.47, yPos, zTop - 0.005 * scale),
    ];
    const c = new THREE.CatmullRomCurve3(pts);
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 16, strapW * 0.5, 6, false), mWebbing);
    m.scale.set(1, 1.35, 0.72);
    m.castShadow = true;
    root.add(m);
    // Orange reflective stripe running along center of webbing
    const accentM = new THREE.Mesh(new THREE.TubeGeometry(c, 14, strapW * 0.16, 4, false), mAccent);
    accentM.scale.set(1, 1.35, 0.72);
    accentM.position.z = 0.006 * scale;
    root.add(accentM);
  };

  makeArchStrap(-len * 0.18, 0.095 * scale, 0.036 * scale);
  makeArchStrap(len * 0.06, 0.115 * scale, 0.040 * scale);

  // Rear heel-lock strap wrapping around +Y ankle
  const heelCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-wid * 0.45, len * 0.10, zTop + 0.03 * scale),
    new THREE.Vector3(-wid * 0.40, len * 0.42, zTop + 0.10 * scale),
    new THREE.Vector3(0, len * 0.49, zTop + 0.115 * scale),
    new THREE.Vector3(wid * 0.40, len * 0.42, zTop + 0.10 * scale),
    new THREE.Vector3(wid * 0.45, len * 0.10, zTop + 0.03 * scale),
  ]);
  const heelStrap = new THREE.Mesh(new THREE.TubeGeometry(heelCurve, 16, 0.018 * scale, 6, false), mWebbing);
  heelStrap.castShadow = true;
  root.add(heelStrap);

  // Side buckle + bold "EIGER" orange woven brand tag on top strap!
  const buckle = new THREE.Mesh(boxGeo(0.052 * scale, 0.038 * scale, 0.016 * scale, 0.003), mBuckle);
  buckle.position.set(0.02 * scale, len * 0.05, zTop + 0.090 * scale);
  root.add(buckle);

  const badgeTex = (() => {
    const c = makeCanvas(256, 96), x = c.getContext('2d');
    x.fillStyle = '#18181B'; x.fillRect(0, 0, 256, 96);
    x.strokeStyle = accentColor; x.lineWidth = 8; x.strokeRect(6, 6, 244, 84);
    x.fillStyle = accentColor;
    // Tiny triangle mountain peak logo
    x.beginPath(); x.moveTo(24, 68); x.lineTo(48, 26); x.lineTo(72, 68); x.closePath(); x.fill();
    x.fillStyle = '#FFFFFF'; x.font = '900 42px system-ui, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
    x.fillText(brand, 82, 50);
    return toTex(c, { srgb: true, repeat: false });
  })();
  const badgeG = new THREE.PlaneGeometry(0.13 * scale, 0.048 * scale);
  const badge = new THREE.Mesh(badgeG, new THREE.MeshBasicMaterial({ map: badgeTex }));
  badge.position.set(0, -len * 0.18, zTop + 0.090 * scale);
  badge.rotation.x = 0.25;
  root.add(badge);

  return { root, soleHeight: soleH + 0.012 * scale, update: () => {} };
}

// ---------------------------------------------------------------------------
// 3. Exploding Kuah Bakso + Flying Pentol + Mangkok Ayam Jago FX Prop
// ---------------------------------------------------------------------------
export function buildBaksoSplashFX({ scale = 1.0 } = {}) {
  const root = new THREE.Group();
  root.name = 'bakso_splash_fx';

  // Iconic Indonesian Mangkok Ayam Jago (White ceramic bowl with red rooster & green grass band)
  const bowlTex = (() => {
    const c = makeCanvas(512, 192), x = c.getContext('2d');
    x.fillStyle = '#FAF8F2'; x.fillRect(0, 0, 512, 192);
    // Red rim stripe
    x.fillStyle = '#D93829'; x.fillRect(0, 8, 512, 12);
    x.fillStyle = '#1E293B'; x.fillRect(0, 26, 512, 4);
    // Stylized red-black Ayam Jago motif repeated 3 times around bowl
    for (const cx of [86, 256, 426]) {
      x.fillStyle = '#16A34A';
      x.fillRect(cx - 48, 128, 96, 10);
      // Rooster body
      x.fillStyle = '#DC2626';
      x.beginPath(); x.ellipse(cx, 98, 28, 20, -0.2, 0, PI * 2); x.fill();
      // Tail feathers
      x.fillStyle = '#18181B';
      x.beginPath(); x.ellipse(cx - 30, 88, 16, 10, -0.7, 0, PI * 2); x.fill();
      // Head & comb
      x.fillStyle = '#DC2626';
      x.beginPath(); x.arc(cx + 22, 74, 12, 0, PI * 2); x.fill();
      x.fillStyle = '#F59E0B';
      x.beginPath(); x.moveTo(cx + 32, 72); x.lineTo(cx + 42, 76); x.lineTo(cx + 32, 80); x.fill();
    }
    return toTex(c, { srgb: true, repeat: true });
  })();

  const bowlGroup = new THREE.Group();
  const bowlPts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.08 * scale, 0.0),
    new THREE.Vector2(0.09 * scale, 0.03 * scale),
    new THREE.Vector2(0.16 * scale, 0.09 * scale),
    new THREE.Vector2(0.19 * scale, 0.16 * scale),
    new THREE.Vector2(0.17 * scale, 0.16 * scale),
    new THREE.Vector2(0.13 * scale, 0.07 * scale),
    new THREE.Vector2(0.0, 0.03 * scale),
  ];
  const bowlGeo = new THREE.LatheGeometry(bowlPts, 20);
  bowlGeo.rotateX(PI / 2);
  const mBowl = new THREE.MeshStandardMaterial({ map: bowlTex, roughness: 0.22, metalness: 0.05 });
  const bowlMesh = new THREE.Mesh(bowlGeo, mBowl);
  bowlMesh.castShadow = true;
  bowlGroup.add(bowlMesh);
  bowlGroup.rotation.set(0.65, -0.45, 0.2);
  root.add(bowlGroup);

  // Translucent golden-amber Kuah Bakso splash wave & droplets!
  const mBroth = new THREE.MeshPhysicalMaterial({
    color: '#F6C24A',
    roughness: 0.08,
    metalness: 0.0,
    transparent: true,
    opacity: 0.66,
    clearcoat: 1.0,
  });
  const mPentol = new THREE.MeshStandardMaterial({ color: '#8F7156', roughness: 0.42 });
  const mMie = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.55 });
  const mDaun = new THREE.MeshStandardMaterial({ color: '#22C55E', roughness: 0.52 });

  const splashParts = [];
  const rnd = mulberry32(551);

  // Sweeping translucent broth arcs erupting upward-back from the tilted Ayam Jago bowl (leaving bowl face clear!)
  for (let i = 0; i < 4; i++) {
    const ang = -0.55 + (i / 3) * 1.1;
    const dist = (0.34 + rnd() * 0.24) * scale;
    const peakZ = (0.32 + rnd() * 0.22) * scale;
    const arc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02 * scale, 0.14 * scale),
      new THREE.Vector3(Math.sin(ang) * dist * 0.5, Math.cos(ang) * dist * 0.25, peakZ),
      new THREE.Vector3(Math.sin(ang) * dist, Math.cos(ang) * dist * 0.45, peakZ * 0.55),
    ]);
    const stream = new THREE.Mesh(new THREE.TubeGeometry(arc, 12, (0.016 + rnd() * 0.010) * scale, 7, false), mBroth);
    root.add(stream);
    splashParts.push({ mesh: stream, baseScale: 1, phase: i * 1.2 });
  }

  // Flying droplets, pentol bakso balls, yellow noodles & daun bawang flecks!
  for (let i = 0; i < 14; i++) {
    const ang = (rnd() - 0.5) * 1.5;
    const dist = (0.18 + rnd() * 0.42) * scale;
    const z = (0.20 + rnd() * 0.42) * scale;
    let m;
    if (i < 4) {
      m = new THREE.Mesh(new THREE.IcosahedronGeometry((0.044 + rnd() * 0.014) * scale, 2), mPentol);
    } else if (i < 7) {
      m = new THREE.Mesh(new THREE.TorusGeometry(0.036 * scale, 0.009 * scale, 6, 12, PI * 1.4), mMie);
    } else if (i < 10) {
      m = new THREE.Mesh(new THREE.BoxGeometry(0.028 * scale, 0.016 * scale, 0.009 * scale), mDaun);
    } else {
      m = new THREE.Mesh(new THREE.SphereGeometry((0.028 + rnd() * 0.018) * scale, 8, 6), mBroth);
      m.scale.set(0.85, 1.35, 0.85);
    }
    const basePos = new THREE.Vector3(Math.sin(ang) * dist, Math.cos(ang) * dist * 0.35, z);
    m.position.copy(basePos);
    m.rotation.set(rnd() * PI, rnd() * PI, rnd() * PI);
    m.castShadow = true;
    root.add(m);
    splashParts.push({ mesh: m, basePos, phase: rnd() * PI * 2, spin: 2 + rnd() * 4 });
  }

  const update = (t) => {
    bowlGroup.rotation.z = 0.2 + Math.sin(t * 5) * 0.14;
    for (const p of splashParts) {
      if (p.basePos) {
        const bob = Math.sin(t * 4.5 + p.phase) * 0.045 * scale;
        p.mesh.position.set(p.basePos.x, p.basePos.y, p.basePos.z + bob);
        p.mesh.rotation.x += 0.02 * (p.spin || 1);
      }
    }
  };

  return { root, update };
}

// ---------------------------------------------------------------------------
// 4. Crisp Blue Indonesian Rp 50.000 Banknote Prop (Mbak Ayu's Ganti Rugi!)
// ---------------------------------------------------------------------------
export function buildUang50Ribu({ scale = 1.0, showTag = false } = {}) {
  const root = new THREE.Group();
  root.name = 'uang_50_ribu';

  const billTex = (() => {
    const c = makeCanvas(512, 240), x = c.getContext('2d');
    const bg = x.createLinearGradient(0, 0, 512, 240);
    bg.addColorStop(0, '#1D6FA5');
    bg.addColorStop(0.5, '#3594CC');
    bg.addColorStop(1, '#195E8F');
    x.fillStyle = bg; x.fillRect(0, 0, 512, 240);
    // Ornamental currency inner border
    x.strokeStyle = '#BAE6FD'; x.lineWidth = 6; x.strokeRect(12, 12, 488, 216);
    x.strokeStyle = '#E0F2FE'; x.lineWidth = 2; x.strokeRect(22, 22, 468, 196);
    // Watermark circle on left
    x.fillStyle = 'rgba(255,255,255,0.22)';
    x.beginPath(); x.arc(105, 120, 62, 0, PI * 2); x.fill();
    x.fillStyle = '#E0F2FE'; x.font = 'bold 24px system-ui, sans-serif'; x.textAlign = 'center';
    x.fillText('BLOX', 105, 128);
    // Big crisp "50000" numeral
    x.fillStyle = '#FFFFFF';
    x.font = '900 74px system-ui, sans-serif';
    x.textAlign = 'right';
    x.fillText('50.000', 474, 128);
    x.fillStyle = '#FEF08A';
    x.font = 'bold 24px system-ui, sans-serif';
    x.fillText('LIMA PULUH RIBU RUPIAH', 474, 178);
    x.textAlign = 'left';
    x.fillStyle = '#E0F2FE';
    x.font = 'bold 22px system-ui, sans-serif';
    x.fillText('BANK KOTA SANDAL', 36, 52);
    return toTex(c, { srgb: true, repeat: false });
  })();

  const mBill = new THREE.MeshStandardMaterial({ map: billTex, roughness: 0.55, side: THREE.DoubleSide });
  // Slightly curved paper plane so it looks crisp & three-dimensional in hand!
  const g = new THREE.PlaneGeometry(0.42 * scale, 0.20 * scale, 8, 2);
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    pos.setZ(i, Math.sin((px / (0.21 * scale)) * 1.4) * 0.018 * scale);
  }
  g.computeVertexNormals();
  g.rotateX(PI / 2); // stand upright facing -Y
  const bill = new THREE.Mesh(g, mBill);
  bill.castShadow = true;
  root.add(bill);

  if (showTag) {
    const tagTex = (() => {
      const c = makeCanvas(512, 160), x = c.getContext('2d');
      x.fillStyle = '#FEF08A';
      x.beginPath(); x.roundRect(8, 8, 496, 144, 24); x.fill();
      x.strokeStyle = '#DC2626'; x.lineWidth = 10; x.stroke();
      x.fillStyle = '#DC2626'; x.font = '900 40px system-ui, sans-serif'; x.textAlign = 'center';
      x.fillText('GANTI RUGI Rp 50.000', 256, 72);
      x.fillStyle = '#1E293B'; x.font = 'bold 26px system-ui, sans-serif';
      x.fillText('(BELUM ONGKOS CUCI!)', 256, 120);
      return toTex(c, { srgb: true, repeat: false });
    })();
    const tg = new THREE.PlaneGeometry(0.74 * scale, 0.23 * scale);
    tg.rotateX(PI / 2);
    const tag = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: tagTex, transparent: true }));
    tag.position.set(0, 0, 0.24 * scale);
    root.add(tag);
  }

  return { root, update: (t) => { bill.rotation.z = Math.sin(t * 2.5) * 0.08; } };
}

// ---------------------------------------------------------------------------
// 5. Mosque Sandal Rack + "AWAS SANDAL KETUKER!" Sign + Scattered Sandals
// ---------------------------------------------------------------------------
export function buildRakSandalMasjid({
  includeYellowHero = true,
  seed = 314,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'rak_sandal_masjid';

  const mWood = new THREE.MeshStandardMaterial({ color: '#7C4D2B', roughness: 0.78 });
  const mDarkWood = new THREE.MeshStandardMaterial({ color: '#5A351C', roughness: 0.82 });
  const mMetal = new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.35, metalness: 0.72 });

  const W = 1.85, D = 0.46, H = 0.86;
  // 4 corner posts
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const post = new THREE.Mesh(boxGeo(0.055, 0.055, H, 0.008), mDarkWood);
      post.position.set(sx * (W / 2 - 0.04), sy * (D / 2 - 0.04), H / 2);
      post.castShadow = post.receiveShadow = true;
      root.add(post);
    }
  }
  // 3 horizontal slatted shelves
  const shelfZs = [0.14, 0.46, 0.78];
  for (const sz of shelfZs) {
    const shelf = new THREE.Mesh(boxGeo(W, D, 0.036, 0.006), mWood);
    shelf.position.set(0, 0, sz);
    shelf.castShadow = shelf.receiveShadow = true;
    root.add(shelf);
  }

  // Warning Signboard mounted atop the rack: "AWAS SANDAL KETUKER!"
  const signTex = (() => {
    const c = makeCanvas(512, 160), x = c.getContext('2d');
    x.fillStyle = '#FEF08A'; x.fillRect(0, 0, 512, 160);
    x.strokeStyle = '#DC2626'; x.lineWidth = 12; x.strokeRect(10, 10, 492, 140);
    x.fillStyle = '#DC2626'; x.font = '900 33px system-ui, sans-serif'; x.textAlign = 'center';
    x.fillText('AWAS SANDAL KETUKER!', 256, 68);
    x.fillStyle = '#1E293B'; x.font = 'bold 22px system-ui, sans-serif';
    x.fillText('TITIP RAPI • JANGAN SALAH AMBIL', 256, 118);
    return toTex(c, { srgb: true, repeat: false });
  })();
  for (const sx of [-0.45, 0.45]) {
    const rod = new THREE.Mesh(boxGeo(0.03, 0.03, 0.42), mMetal);
    rod.position.set(sx, 0, H + 0.18);
    root.add(rod);
  }
  const board = new THREE.Mesh(boxGeo(1.42, 0.04, 0.42, 0.008), mDarkWood);
  board.position.set(0, 0, H + 0.36);
  board.castShadow = true;
  root.add(board);
  const sg = new THREE.PlaneGeometry(1.34, 0.36);
  sg.rotateX(PI / 2);
  const sFace = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ map: signTex }));
  sFace.position.set(0, -0.022, H + 0.36);
  root.add(sFace);

  // Colorful Flip-Flops on shelves + scattered chaotically on the floor in front (-Y)!
  const colors = ['#2563EB', '#16A34A', '#EF4444', '#EC4899', '#F97316', '#06B6D4', '#8B5CF6'];
  for (let si = 0; si < 2; si++) {
    const sz = shelfZs[si] + 0.018;
    for (let k = 0; k < 4; k++) {
      const col = colors[(si * 4 + k) % colors.length];
      const s1 = buildSandalJepit({ color: col, side: k % 2 ? 'L' : 'R', scale: 0.78 });
      s1.root.position.set(-0.62 + k * 0.42 + (R() - 0.5) * 0.05, (R() - 0.5) * 0.06, sz);
      s1.root.rotation.z = (R() - 0.5) * 0.35;
      root.add(s1.root);
    }
  }

  // Chaotic pile of mismatched single sandals scattered on the veranda floor in front of the rack!
  const floorSpots = [
    [-0.78, -0.58, 0.42, '#2563EB', 'L'],
    [-0.36, -0.72, -0.55, '#16A34A', 'R'],
    [0.08, -0.55, 0.28, '#EF4444', 'L'],
    [0.52, -0.68, -0.82, '#EC4899', 'R'],
    [0.86, -0.48, 1.15, '#F97316', 'L'],
    [-0.18, -0.96, 0.92, '#06B6D4', 'R'],
  ];
  for (const [fx, fy, rotZ, col, side] of floorSpots) {
    const sd = buildSandalJepit({ color: col, side, scale: 0.85 });
    sd.root.position.set(fx, fy, 0.002);
    sd.root.rotation.z = rotZ;
    root.add(sd.root);
  }

  // Hero lone bright yellow sandal sitting prominently front-center (Pak Haji's sandal that Sari accidentally grabs!)
  let heroSandal = null;
  if (includeYellowHero) {
    heroSandal = buildSandalJepit({ color: '#FACC15', side: 'R', scale: 0.94 });
    heroSandal.root.position.set(0.24, -0.92, 0.002);
    heroSandal.root.rotation.z = -0.22;
    root.add(heroSandal.root);
  }

  return { root, heroSandal };
}
