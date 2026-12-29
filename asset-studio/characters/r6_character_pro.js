// r6_character_pro.js: Production-Grade Modular Roblox R6 Character Rig (Three.js r187).
// Coordinate standard: Z-up (x = right, y = depth, z = up, front faces -y).
// Scale standard: 1 stud = 0.25m, R6 total height ~1.35m (feet at z = 0).
// Features:
//   - Classic beveled Roblox R6 body + authentic LatheGeometry rounded-cylinder head
//   - Curved face sticker mesh with 10 expressions, auto-blink, talking mouth, and 2D PNG drop-in
//   - 4-side textured clothes + built-in shoes + drop-in 2D AI Image texture slots
//   - Layered 3D props (backpack, collars, belt, glasses, headwear, sculpted hair) + external .glb attacher
//   - Smooth procedural animations: idle, walk, run, jump, wave, panic, talk, celebrate
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { STUD } from '/asset-studio/core/geo_utils.js';
import { buildCharacterMaterials, createFaceController, EXPRESSIONS } from './r6_textures.js';
import { buildProHair, buildHeadwear, buildFaceProp, buildBodyProp, attachGlbAccessory } from './r6_accessories.js';
import { buildSandalJepit, buildSandalGunung } from '../props/sandal_pack.js';

export { EXPRESSIONS };

// Exact Z-up UV projection for RoundedBoxGeometry so ALL 4 vertical faces (+X, -X, +Y, -Y)
// always map U left-to-right (viewed from outside) and V bottom-to-top (+Z = up).
// Face group order in RoundedBoxGeometry: 0:+X(left), 1:-X(right), 2:+Y(back), 3:-Y(front), 4:+Z(top), 5:-Z(bottom).
function makeZUpRoundedBoxGeo(w, d, h, segs = 3, bevel = 0.020) {
  const g = new RoundedBoxGeometry(w, d, h, segs, bevel);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  const hw = w * 0.5, hd = d * 0.5, hh = h * 0.5;
  const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  for (const grp of g.groups) {
    const end = grp.start + grp.count;
    for (let i = grp.start; i < end; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      let u = 0.5, v = 0.5;
      switch (grp.materialIndex) {
        case 0: // +X (character left): looking from +X toward -X, left is -Y (front), right is +Y (back)
          u = clamp01((y + hd) / d);
          v = clamp01((z + hh) / h);
          break;
        case 1: // -X (character right): looking from -X toward +X, left is +Y (back), right is -Y (front)
          u = clamp01((-y + hd) / d);
          v = clamp01((z + hh) / h);
          break;
        case 2: // +Y (back): looking from +Y toward -Y, left is +X, right is -X
          u = clamp01((-x + hw) / w);
          v = clamp01((z + hh) / h);
          break;
        case 3: // -Y (front): looking from -Y toward +Y, left is -X, right is +X
          u = clamp01((x + hw) / w);
          v = clamp01((z + hh) / h);
          break;
        case 4: // +Z (top)
          u = clamp01((x + hw) / w);
          v = clamp01((y + hd) / d);
          break;
        case 5: // -Z (bottom)
          u = clamp01((x + hw) / w);
          v = clamp01((-y + hd) / d);
          break;
      }
      uv.setXY(i, u, v);
    }
  }
  uv.needsUpdate = true;
  return g;
}

const PI = Math.PI;
let _cachedHeadGeo = null;
let _cachedFaceGeo = null;

// Authentic Roblox classic beveled-cylinder head (Z-up, centered at z = 0, radius ~0.160m, height ~0.312m)
function getRobloxHeadGeometry() {
  if (_cachedHeadGeo) return _cachedHeadGeo;
  const r = 0.160;
  const hh = 0.156;
  const b = 0.044;
  // LatheGeometry revolves around Y; we rotate +PI/2 around X so axis becomes Z!
  const pts = [
    new THREE.Vector2(0.0, -hh),
    new THREE.Vector2(r - b, -hh),
    new THREE.Vector2(r - b * 0.42, -hh + b * 0.14),
    new THREE.Vector2(r - b * 0.10, -hh + b * 0.50),
    new THREE.Vector2(r, -hh + b),
    new THREE.Vector2(r, hh - b),
    new THREE.Vector2(r - b * 0.10, hh - b * 0.50),
    new THREE.Vector2(r - b * 0.42, hh - b * 0.14),
    new THREE.Vector2(r - b, hh),
    new THREE.Vector2(0.0, hh),
  ];
  const g = new THREE.LatheGeometry(pts, 28);
  g.rotateX(PI / 2);
  g.computeVertexNormals();
  _cachedHeadGeo = g;
  return g;
}

// Curved face sticker arc conforming tightly to front (-Y) of the cylinder head
function getCurvedFaceGeometry() {
  if (_cachedFaceGeo) return _cachedFaceGeo;
  const r = 0.1628;
  const faceH = 0.228;
  const arc = PI * 0.50; // 90 deg front arc
  // CylinderGeometry axis is Y; theta=0 is +Z in Y-up. After rotateX(+PI/2):
  // old (x, y, z) -> new (x, -z, y), so old +Z becomes -Y (FRONT!) and old +Y becomes +Z (UP!).
  const g = new THREE.CylinderGeometry(r, r, faceH, 20, 1, true, -arc / 2, arc);
  g.rotateX(PI / 2);
  // Flip U horizontally so left/right of canvas matches viewer looking at front (-Y)
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setX(i, 1 - uv.getX(i));
  }
  uv.needsUpdate = true;
  _cachedFaceGeo = g;
  return g;
}

// ---------------------------------------------------------------------------
// Ready-to-Use Character Presets (Indonesian Roblox Animation Cast)
// ---------------------------------------------------------------------------
export const CHARACTER_PRESETS = {
  budi_anak_sd: {
    name: 'Budi (Anak SD)',
    role: 'Protagonis',
    skinColor: '#F3C391',
    style: 'school_sd',
    shirtColor: '#F8FAFC',
    sleeveColor: '#F8FAFC',
    accentColor: '#DC2626',
    trimColor: '#1E293B',
    pantsColor: '#B91C1C',
    shorts: true,
    sleeveLength: 0.42,
    shoeColor: '#1E293B',
    soleColor: '#F8FAFC',
    expression: 'smile',
    hair: { style: 'spiky', color: '#241B17' },
    bodyProps: [{ type: 'backpack', color: '#2563EB', accent: '#1D4ED8' }],
  },
  raka_street: {
    name: 'Raka (Streetwear)',
    role: 'Teman Heboh',
    skinColor: '#EAB684',
    style: 'hoodie',
    shirtColor: '#DC2626',
    sleeveColor: '#DC2626',
    accentColor: '#FACC15',
    trimColor: '#18181B',
    pantsColor: '#334155',
    sleeveLength: 0.78,
    shoeColor: '#EF4444',
    soleColor: '#F8FAFC',
    chestText: 'BLOX',
    backNumber: '99',
    expression: 'happy',
    hair: { style: 'short', color: '#3E2718' },
    headwear: [{ type: 'cap_back', color: '#18181B', brimColor: '#DC2626', accent: '#FACC15' }],
    bodyProps: [{ type: 'hoodie_collar', color: '#18181B' }],
  },
  abang_ojol: {
    name: 'Bang Ujang (Ojol)',
    role: 'Warga Kota',
    skinColor: '#D89E6C',
    style: 'ojol',
    shirtColor: '#16A34A',
    sleeveColor: '#16A34A',
    accentColor: '#22C55E',
    trimColor: '#111827',
    pantsColor: '#1E3A5F',
    sleeveLength: 0.80,
    shoeColor: '#0F172A',
    soleColor: '#E2E8F0',
    expression: 'cool',
    hair: { style: 'none' },
    headwear: [{ type: 'ojol_helmet', color: '#16A34A' }],
    faceProps: [{ type: 'sunglasses', color: '#111827' }],
    bodyProps: [{ type: 'jacket_collar', color: '#111827' }],
  },
  siti_ceria: {
    name: 'Siti (Ceria)',
    role: 'Sahabat Pintar',
    skinColor: '#F5C99C',
    style: 'sweater',
    shirtColor: '#F472B6',
    sleeveColor: '#F472B6',
    accentColor: '#FDE047',
    trimColor: '#BE185D',
    pantsColor: '#3B5998',
    sleeveLength: 0.76,
    shoeColor: '#EC4899',
    soleColor: '#FFFFFF',
    expression: 'smile',
    hair: { style: 'ponytail', color: '#3B2314' },
    faceProps: [{ type: 'glasses', color: '#7C2D12' }],
    bodyProps: [{ type: 'backpack', color: '#F59E0B', accent: '#D97706' }],
  },
  boss_mafioso: {
    name: 'Pak Boss (GLB Fedora)',
    role: 'Antagonis / Boss',
    skinColor: '#E2B488',
    style: 'suit',
    shirtColor: '#18181B',
    sleeveColor: '#18181B',
    accentColor: '#DC2626',
    trimColor: '#09090B',
    pantsColor: '#111827',
    sleeveLength: 0.82,
    shoeColor: '#0F0F12',
    soleColor: '#334155',
    expression: 'smirk',
    hair: { style: 'none' },
    faceProps: [{ type: 'sunglasses', color: '#111827' }],
    bodyProps: [
      { type: 'jacket_collar', color: '#18181B' },
      { type: 'belt_buckle', color: '#09090B', buckleColor: '#F59E0B' },
    ],
    glbAccessories: [
      {
        name: 'mafioso_fedora',
        url: '/asset-studio/characters/external/mafioso_2.0.glb',
        meshFilter: 'Handle1',
        slot: 'head',
        targetWidth: 0.56,
        offset: [0, 0.008, 0.068],
        rotation: [0.06, 0, 0],
        roughness: 0.58,
      },
    ],
  },
  noob_pro: {
    name: 'Noob Klasik Pro',
    role: 'Maskot Komedi',
    skinColor: '#F7D13E',
    style: 'noob_pro',
    shirtColor: '#2563EB',
    sleeveColor: '#F7D13E',
    accentColor: '#FACC15',
    trimColor: '#1D4ED8',
    pantsColor: '#4D9E3F',
    sleeveLength: 0.0,
    shoeColor: '#F8FAFC',
    soleColor: '#CBD5E1',
    expression: 'derp',
    hair: { style: 'pal', color: '#6E472B' },
    headwear: [{ type: 'headphones', color: '#1E293B', accent: '#38BDF8' }],
    bodyProps: [{ type: 'belt_buckle', color: '#1E293B', buckleColor: '#FACC15' }],
  },
};

// ---------------------------------------------------------------------------
// Main R6 Pro Character Factory
// ---------------------------------------------------------------------------
export function buildR6CharacterPro(config = {}) {
  const preset = typeof config === 'string'
    ? CHARACTER_PRESETS[config] || CHARACTER_PRESETS.budi_anak_sd
    : (config.preset ? { ...CHARACTER_PRESETS[config.preset], ...config } : config);

  const S = STUD; // 0.25m
  const legW = 1.0 * S;     // 0.25m
  const legD = 1.0 * S;     // 0.25m
  const legH = 2.0 * S;     // 0.50m
  const torsoW = 2.0 * S;   // 0.50m
  const torsoD = 1.0 * S;   // 0.25m
  const torsoH = 2.0 * S;   // 0.50m
  const armW = 0.88 * S;    // 0.22m
  const armD = 0.92 * S;    // 0.23m
  const armH = 1.96 * S;    // 0.49m
  const headH = 0.312;

  const root = new THREE.Group();
  root.name = `r6_pro_${preset.name || 'avatar'}`;

  // Materials (4-side textured clothes + shoes + toy-plastic skin)
  const mats = buildCharacterMaterials(preset);

  // Hips root (z = legH so feet rest cleanly at z = 0)
  const hips = new THREE.Group();
  hips.name = 'hips';
  hips.position.z = legH;
  root.add(hips);

  // ---- TORSO ----
  const torsoGroup = new THREE.Group();
  torsoGroup.name = 'torso_pivot';
  torsoGroup.position.z = torsoH * 0.5;
  hips.add(torsoGroup);

  const torsoMesh = new THREE.Mesh(makeZUpRoundedBoxGeo(torsoW, torsoD, torsoH, 3, 0.022), mats.torsoMats);
  torsoMesh.name = 'torso';
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  torsoGroup.add(torsoMesh);

  // Small neck cylinder connector (prevents gap when head tilts)
  const neckStub = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.074, 0.06, 14), mats.skinMat);
  neckStub.rotation.x = PI / 2;
  neckStub.position.z = torsoH * 0.5 + 0.015;
  torsoGroup.add(neckStub);

  // ---- HEAD & FACE ----
  const neck = new THREE.Group();
  neck.name = 'neck';
  neck.position.z = torsoH * 0.5 + 0.022;
  torsoGroup.add(neck);

  const headAnchor = new THREE.Group();
  headAnchor.name = 'head_anchor';
  headAnchor.position.z = headH * 0.5;
  neck.add(headAnchor);

  const headMesh = new THREE.Mesh(getRobloxHeadGeometry(), mats.skinMat);
  headMesh.name = 'head';
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headAnchor.add(headMesh);

  const faceCtrl = createFaceController({
    expression: preset.expression || 'smile',
    blush: preset.blush,
    browColor: preset.browColor,
    glamEyes: preset.glamEyes,
    faceSheetUrl: preset.faceSheetUrl,
    faceSheetCols: preset.faceSheetCols,
    faceSheetRows: preset.faceSheetRows,
    faceSheetMap: preset.faceSheetMap,
    faceUrls: preset.faceUrls,
    removeWhiteBg: preset.removeWhiteBg,
  });

  const faceMat = new THREE.MeshBasicMaterial({
    map: faceCtrl.texture,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const faceMesh = new THREE.Mesh(getCurvedFaceGeometry(), faceMat);
  faceMesh.name = 'face_sticker';
  headAnchor.add(faceMesh);

  // ---- ARMS (pivoting at shoulder) ----
  const makeArm = (side) => {
    const sign = side === 'L' ? 1 : -1;
    const pivot = new THREE.Group();
    pivot.name = `arm_${side}`;
    pivot.position.set(sign * (torsoW * 0.5 + armW * 0.5 + 0.008), 0, torsoH * 0.5 - 0.065);
    torsoGroup.add(pivot);

    const mesh = new THREE.Mesh(makeZUpRoundedBoxGeo(armW, armD, armH, 3, 0.020), mats.armMats);
    mesh.position.z = -(armH * 0.5 - 0.065);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    pivot.add(mesh);

    const handSlot = new THREE.Group();
    handSlot.name = `hand_${side}`;
    handSlot.position.set(0, -0.04, -(armH - 0.09));
    pivot.add(handSlot);
    return { pivot, handSlot };
  };
  const armL = makeArm('L');
  const armR = makeArm('R');

  // ---- LEGS (pivoting at hip) + Foot Sandal Slots + Optional "Betis Gede Sebelah"! ----
  const sandalUpdaters = [];
  let maxSoleLift = 0;

  const makeLeg = (side) => {
    const sign = side === 'L' ? 1 : -1;
    const pivot = new THREE.Group();
    pivot.name = `leg_${side}`;
    pivot.position.set(sign * (legW * 0.5 + 0.006), 0, 0);
    hips.add(pivot);

    const legMatArr = side === 'L' ? (mats.legMatsL || mats.legMats) : (mats.legMatsR || mats.legMats);
    const mesh = new THREE.Mesh(makeZUpRoundedBoxGeo(legW, legD, legH, 3, 0.020), legMatArr);
    mesh.position.z = -legH * 0.5;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    pivot.add(mesh);

    // Comedy Gag: "Betis Gede Sebelah" — hilariously swole blocky muscular calf on the hopping leg!
    if (preset.bigCalfSide === side) {
      const calfMat = preset.shorts ? mats.skinMat : legMatArr[3];
      const bulge = new THREE.Mesh(
        new RoundedBoxGeometry(legW * 1.48, legD * 1.52, legH * 0.44, 3, 0.048),
        calfMat
      );
      bulge.name = `betis_gede_${side}`;
      bulge.position.set(sign * 0.02, 0.045, -legH * 0.64);
      bulge.castShadow = true;
      bulge.receiveShadow = true;
      pivot.add(bulge);
    }

    const footSlot = new THREE.Group();
    footSlot.name = `foot_${side}`;
    footSlot.position.set(0, -0.02, -legH);
    pivot.add(footSlot);

    // Optional 3D Sandal attached directly under foot!
    const sandalSpec = side === 'L' ? preset.sandalL : preset.sandalR;
    if (sandalSpec) {
      const builder = sandalSpec.type === 'gunung' ? buildSandalGunung : buildSandalJepit;
      const sd = builder({ ...sandalSpec, side, wornFit: true, scale: sandalSpec.scale ?? 0.98 });
      sd.root.position.set(0, -0.025, -sd.soleHeight + 0.004);
      footSlot.add(sd.root);
      if (sd.soleHeight > maxSoleLift) maxSoleLift = sd.soleHeight;
      if (sd.update) sandalUpdaters.push(sd.update);
    }

    return { pivot, footSlot };
  };
  const legLObj = makeLeg('L');
  const legRObj = makeLeg('R');
  const legL = legLObj.pivot;
  const legR = legRObj.pivot;
  const baseHipZ = legH + maxSoleLift;
  hips.position.z = baseHipZ;

  // ---- ACCESSORIES (Hair, Headwear, Face Props, Body Props, GLB Props) ----
  const slotMap = {
    head: headAnchor,
    torso: torsoGroup,
    back: torsoGroup,
    hand_L: armL.handSlot,
    hand_R: armR.handSlot,
    foot_L: legLObj.footSlot,
    foot_R: legRObj.footSlot,
  };

  if (preset.hair && preset.hair.style && preset.hair.style !== 'none') {
    const hair = buildProHair(preset.hair.style, preset.hair.color, headH, {
      hairStrandUrl: preset.textures?.hairStrand,
    });
    if (hair) headAnchor.add(hair);
  }

  for (const hw of preset.headwear || []) {
    const m = buildHeadwear(hw.type, hw);
    if (m) headAnchor.add(m);
  }
  for (const fp of preset.faceProps || []) {
    const m = buildFaceProp(fp.type, fp);
    if (m) headAnchor.add(m);
  }
  for (const bp of preset.bodyProps || []) {
    const m = buildBodyProp(bp.type, bp);
    if (m) {
      const target = bp.slot ? (slotMap[bp.slot] || torsoGroup) : torsoGroup;
      target.add(m);
    }
  }

  const asyncTasks = [mats.ready, faceCtrl.ready];
  for (const glbSpec of preset.glbAccessories || []) {
    const target = slotMap[glbSpec.slot || 'head'] || headAnchor;
    asyncTasks.push(attachGlbAccessory(target, glbSpec));
  }

  // ---- PROCEDURAL ANIMATION STATE ----
  const anim = {
    mode: preset.animation || 'idle',
    autoBlink: true,
    talking: false,
    phase: Math.random() * 10,
    nextBlink: 1.5 + Math.random() * 2.5,
    blinkTimer: 0,
  };

  function resetPose() {
    hips.position.set(0, 0, baseHipZ);
    hips.rotation.set(0, 0, 0);
    torsoGroup.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    armL.pivot.rotation.set(0, 0, 0);
    armR.pivot.rotation.set(0, 0, 0);
    legL.rotation.set(0, 0, 0);
    legR.rotation.set(0, 0, 0);
  }

  function update(t, dt = 0.016) {
    const ph = t + anim.phase;

    for (const su of sandalUpdaters) su(t);

    // Auto-blink natural cadence
    if (anim.autoBlink) {
      anim.blinkTimer += dt;
      if (anim.blinkTimer >= anim.nextBlink) {
        faceCtrl.setBlink(true);
        if (anim.blinkTimer >= anim.nextBlink + 0.13) {
          faceCtrl.setBlink(false);
          anim.blinkTimer = 0;
          anim.nextBlink = 2.4 + Math.random() * 2.8;
        }
      }
    } else {
      faceCtrl.setBlink(false);
    }

    // Talking mouth lip-flap
    if (anim.talking || anim.mode === 'talk') {
      const m = 0.5 + 0.5 * Math.sin(t * 17.5) * Math.cos(t * 7.2);
      faceCtrl.setTalk(m);
    } else {
      faceCtrl.setTalk(0);
    }

    resetPose();

    switch (anim.mode) {
      case 'walk': {
        const w = t * 6.8;
        const s = Math.sin(w);
        hips.position.z = baseHipZ + Math.abs(Math.cos(w)) * 0.036;
        hips.rotation.y = s * 0.04;
        torsoGroup.rotation.z = -s * 0.09;
        torsoGroup.rotation.x = -0.05;
        legL.rotation.x = s * 0.62;
        legR.rotation.x = -s * 0.62;
        armL.pivot.rotation.x = -s * 0.54;
        armR.pivot.rotation.x = s * 0.54;
        armL.pivot.rotation.y = 0.06;
        armR.pivot.rotation.y = -0.06;
        neck.rotation.z = s * 0.06;
        break;
      }
      case 'run': {
        const w = t * 12.2;
        const s = Math.sin(w);
        hips.position.z = baseHipZ + Math.abs(Math.cos(w)) * 0.085;
        torsoGroup.rotation.x = -0.22;
        torsoGroup.rotation.z = -s * 0.14;
        legL.rotation.x = s * 1.02;
        legR.rotation.x = -s * 1.02;
        armL.pivot.rotation.x = -s * 1.05 - 0.18;
        armR.pivot.rotation.x = s * 1.05 - 0.18;
        armL.pivot.rotation.y = 0.12;
        armR.pivot.rotation.y = -0.12;
        neck.rotation.x = 0.16;
        break;
      }
      case 'jump': {
        const cyc = (t * 1.65) % 1;
        const air = Math.sin(cyc * PI);
        hips.position.z = baseHipZ + air * 0.42;
        torsoGroup.rotation.x = -0.10 * air;
        armL.pivot.rotation.x = -2.35 * air - 0.2;
        armR.pivot.rotation.x = -2.35 * air - 0.2;
        armL.pivot.rotation.y = 0.35 * air;
        armR.pivot.rotation.y = -0.35 * air;
        legL.rotation.x = 0.48 * air;
        legR.rotation.x = -0.38 * air;
        break;
      }
      case 'wave': {
        const b = Math.sin(ph * 2.4);
        hips.position.z = baseHipZ + b * 0.010;
        torsoGroup.rotation.y = -0.07;
        armR.pivot.rotation.x = -2.55;
        armR.pivot.rotation.y = -0.28 + Math.sin(t * 9.5) * 0.36;
        armL.pivot.rotation.x = 0.12;
        armL.pivot.rotation.y = 0.12;
        neck.rotation.y = 0.10;
        neck.rotation.z = Math.sin(ph * 1.8) * 0.08;
        break;
      }
      case 'panic': {
        const w = t * 15.0;
        const s = Math.sin(w);
        hips.position.z = baseHipZ + Math.abs(Math.cos(w)) * 0.07;
        torsoGroup.rotation.x = 0.10;
        torsoGroup.rotation.y = s * 0.10;
        armL.pivot.rotation.x = -2.75 + s * 0.28;
        armR.pivot.rotation.x = -2.75 - s * 0.28;
        armL.pivot.rotation.y = 0.28 + s * 0.16;
        armR.pivot.rotation.y = -0.28 + s * 0.16;
        legL.rotation.x = s * 0.78;
        legR.rotation.x = -s * 0.78;
        neck.rotation.z = Math.sin(t * 11) * 0.22;
        break;
      }
      case 'talk': {
        const g1 = Math.sin(t * 6.2);
        const g2 = Math.cos(t * 4.5);
        hips.position.z = baseHipZ + Math.sin(t * 3.1) * 0.012;
        torsoGroup.rotation.z = g2 * 0.08;
        armR.pivot.rotation.x = -1.15 + g1 * 0.38;
        armR.pivot.rotation.y = -0.22 + g2 * 0.16;
        armL.pivot.rotation.x = -0.65 - g2 * 0.28;
        armL.pivot.rotation.y = 0.18;
        neck.rotation.x = Math.sin(t * 5.2) * 0.07;
        neck.rotation.z = g2 * 0.10;
        break;
      }
      case 'celebrate': {
        const j = Math.abs(Math.sin(t * 6.2));
        hips.position.z = baseHipZ + j * 0.22;
        torsoGroup.rotation.z = Math.sin(t * 6.2) * 0.12;
        armL.pivot.rotation.x = -2.85;
        armR.pivot.rotation.x = -2.85;
        armL.pivot.rotation.y = 0.38 + Math.sin(t * 12) * 0.15;
        armR.pivot.rotation.y = -0.38 - Math.sin(t * 12) * 0.15;
        legL.rotation.x = j * 0.32;
        legR.rotation.x = -j * 0.25;
        break;
      }
      case 'hop': {
        // Iconic one-footed hopping ("engklek satu kaki") for Sandal Jodoh!
        const hopLeg = preset.hopLeg || (preset.sandalR && !preset.sandalL ? 'R' : 'L');
        const cyc = (t * 2.4) % 1;
        const air = Math.pow(Math.sin(cyc * PI), 0.78);
        const tiltSign = hopLeg === 'L' ? 1 : -1;
        hips.position.z = baseHipZ + air * 0.30;
        hips.rotation.y = tiltSign * (0.06 + air * 0.08);
        torsoGroup.rotation.x = -0.10 - air * 0.08;
        torsoGroup.rotation.y = -tiltSign * 0.06;
        // Outstretched airplane arms for comedic balance (in Z-up, negative Y on +X arm swings OUTWARD!)
        armL.pivot.rotation.y = -0.95 - air * 0.28;
        armR.pivot.rotation.y = 0.95 + air * 0.28;
        armL.pivot.rotation.x = -0.18 + Math.sin(t * 7.5) * 0.12;
        armR.pivot.rotation.x = -0.18 - Math.sin(t * 7.5) * 0.12;
        if (hopLeg === 'L') {
          legL.rotation.x = air * 0.22;
          legR.rotation.x = -0.95 - air * 0.20; // bare right leg tucked up!
        } else {
          legR.rotation.x = air * 0.22;
          legL.rotation.x = -0.95 - air * 0.20; // bare left leg tucked up!
        }
        neck.rotation.x = 0.08;
        break;
      }
      case 'idle':
      default: {
        const br = Math.sin(ph * 2.1);
        hips.position.z = baseHipZ + br * 0.009;
        torsoGroup.rotation.x = br * 0.018;
        armL.pivot.rotation.x = br * 0.045;
        armR.pivot.rotation.x = -br * 0.045;
        armL.pivot.rotation.y = 0.07 + br * 0.018;
        armR.pivot.rotation.y = -0.07 - br * 0.018;
        neck.rotation.z = Math.sin(ph * 0.85) * 0.09;
        neck.rotation.x = Math.sin(ph * 1.3) * 0.035;
        break;
      }
    }
  }

  return {
    root,
    parts: { hips, torso: torsoGroup, neck, head: headAnchor, armL: armL.pivot, armR: armR.pivot, legL, legR },
    slots: slotMap,
    face: faceCtrl,
    ready: Promise.all(asyncTasks),
    attachGlb: (spec) => attachGlbAccessory(slotMap[spec.slot || 'head'] || headAnchor, spec),
    setExpression: (expr) => faceCtrl.setExpression(expr),
    setAnimation: (mode) => { anim.mode = mode; },
    setAutoBlink: (on) => { anim.autoBlink = !!on; },
    setTalking: (on) => { anim.talking = !!on; },
    update,
  };
}
