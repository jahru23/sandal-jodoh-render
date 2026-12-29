// r6_accessories.js: Layered 3D Props & External GLB Accessory Attacher for Roblox R6 Pro.
// Coordinate standard: Z-up (x = right, y = depth, z = up, front faces -y).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { buildRobloxHair } from '/shared/lib/roblox_hair.js';
import { loadImage } from './r6_textures.js';

const PI = Math.PI;
const _gltfLoader = new GLTFLoader();
const _glbCache = new Map();

function loadGlbScene(url) {
  if (_glbCache.has(url)) return _glbCache.get(url);
  const p = _gltfLoader.loadAsync(url).then((gltf) => gltf.scene);
  _glbCache.set(url, p);
  return p;
}

function plasticMat(hex, roughness = 0.36, clearcoat = 0.25) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness: 0.0,
    clearcoat,
    clearcoatRoughness: 0.25,
  });
}

function clothMat(hex, roughness = 0.74) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness: 0.0,
  });
}

function metalMat(hex, roughness = 0.30, metalness = 0.78) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(hex),
    roughness,
    metalness,
  });
}

// ---------------------------------------------------------------------------
// 1. Hair Builder (wraps sculpted Roblox hair + supports custom 2D hairStrand texture)
// ---------------------------------------------------------------------------
export function buildProHair(style, color = '#4A2F1C', headSize = 0.312, opts = {}) {
  if (!style || style === 'none') return null;
  const hair = new THREE.Group();
  hair.name = `hair_${style}`;

  const part = (geo, mat, pos = [0, 0, 0], parent = hair, rot = null) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(pos[0] || 0, pos[1] || 0, pos[2] || 0);
    if (rot) m.rotation.set(rot[0] || 0, rot[1] || 0, rot[2] || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    (parent || hair).add(m);
    return m;
  };

  buildRobloxHair(style, color, {
    part,
    neck: hair,
    hs: headSize,
    hz: 0,
    half: headSize * 0.5,
  });

  // Optional 2D AI hair-strand texture override
  if (opts.hairStrandUrl) {
    loadImage(opts.hairStrandUrl).then((img) => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.needsUpdate = true;
      hair.traverse((o) => {
        if (o.isMesh && o.material) {
          o.material = o.material.clone();
          o.material.map = tex;
          o.material.color.set('#ffffff');
          o.material.needsUpdate = true;
        }
      });
    }).catch((err) => console.warn('[r6_accessories] hairStrandUrl skipped:', err.message));
  }
  return hair;
}

// ---------------------------------------------------------------------------
// 2. Native 3D Headwear (Cap, Ojol Helmet, Beanie, Headphones)
// ---------------------------------------------------------------------------
export function buildHeadwear(type, opts = {}) {
  const g = new THREE.Group();
  g.name = `headwear_${type}`;
  const col = opts.color || '#DC2626';
  const accent = opts.accent || '#F8FAFC';

  if (type === 'cap' || type === 'cap_back') {
    const crownMat = clothMat(col, 0.72);
    const brimMat = clothMat(opts.brimColor || '#1E293B', 0.68);
    // Dome crown sitting cleanly above forehead/hair
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.194, 22, 14, 0, PI * 2, 0, PI * 0.52), crownMat);
    dome.rotation.x = PI / 2;
    dome.scale.set(1.04, 1.06, 0.84);
    dome.position.z = 0.072;
    dome.castShadow = true;
    g.add(dome);
    // Top button
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 8), plasticMat(accent, 0.4));
    btn.position.z = 0.236;
    g.add(btn);
    // Curved visor brim (-Y = forward)
    const brim = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.175, 0.024, 2, 0.008), brimMat);
    brim.position.set(0, -0.188, 0.088);
    brim.rotation.x = 0.12;
    brim.castShadow = true;
    g.add(brim);
    // Front patch emblem
    const patch = new THREE.Mesh(new RoundedBoxGeometry(0.09, 0.018, 0.056, 1, 0.004), plasticMat(accent, 0.4));
    patch.position.set(0, -0.196, 0.145);
    patch.rotation.x = -0.25;
    g.add(patch);

    if (type === 'cap_back') g.rotation.z = PI;
    return g;
  }

  if (type === 'ojol_helmet') {
    const shellMat = plasticMat(col || '#16A34A', 0.18, 0.72);
    const darkTrimMat = plasticMat('#111827', 0.45, 0.2);
    const stripeMat = plasticMat('#F8FAFC', 0.22, 0.6);
    const visorMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color('#0F172A'),
      roughness: 0.08,
      metalness: 0.12,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      depthWrite: false,
    });

    // Open-face half helmet: upper dome sits ABOVE eyebrows (z >= +0.058), NEVER covering face!
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.202, 24, 16, 0, PI * 2, 0, PI * 0.48), shellMat);
    dome.rotation.x = PI / 2;
    dome.scale.set(1.02, 1.06, 0.86);
    dome.position.set(0, 0.010, 0.062);
    dome.castShadow = true;
    g.add(dome);

    // Back occipital shell (+Y back of head)
    const backShell = new THREE.Mesh(
      new THREE.CylinderGeometry(0.202, 0.194, 0.165, 20, 1, false, -PI * 0.56, PI * 1.12),
      shellMat
    );
    backShell.rotation.x = PI / 2;
    backShell.rotation.y = 0; // cylinder theta=0 -> after rotX(PI/2) faces -Y, so rotate Y=PI faces +Y (back)
    backShell.rotation.y = PI;
    backShell.position.set(0, 0.012, -0.015);
    backShell.castShadow = true;
    g.add(backShell);

    // Side ear/cheek guards (leaving entire front face open!)
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(new RoundedBoxGeometry(0.038, 0.16, 0.155, 2, 0.014), shellMat);
      cheek.position.set(sx * 0.184, 0.045, -0.015);
      cheek.castShadow = true;
      g.add(cheek);
    }

    // Black rubber brow trim along helmet rim
    const browTrim = new THREE.Mesh(
      new THREE.TorusGeometry(0.201, 0.012, 8, 24, PI * 0.92),
      darkTrimMat
    );
    browTrim.rotation.z = PI * 1.04;
    browTrim.position.set(0, 0.008, 0.066);
    g.add(browTrim);

    // Center white racing stripe along helmet crown
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.196, 0.016, 8, 20, PI * 0.88), stripeMat);
    stripe.rotation.y = PI / 2;
    stripe.rotation.z = PI * 0.06;
    stripe.position.set(0, 0.010, 0.066);
    g.add(stripe);

    // Semi-transparent lifted/tinted visor shield in front of forehead & upper eyes
    const visor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.212, 0.208, 0.092, 22, 1, true, -PI * 0.34, PI * 0.68),
      visorMat
    );
    visor.rotation.x = PI / 2;
    visor.position.set(0, -0.002, 0.042);
    g.add(visor);

    // Visor pivot bolts
    for (const sx of [-1, 1]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.018, 12), metalMat('#334155'));
      bolt.rotation.z = PI / 2;
      bolt.position.set(sx * 0.206, 0.005, 0.052);
      g.add(bolt);
    }
    return g;
  }

  if (type === 'beanie') {
    const knitMat = clothMat(col, 0.88);
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.182, 18, 14, 0, PI * 2, 0, PI * 0.58), knitMat);
    dome.rotation.x = PI / 2;
    dome.scale.set(1.0, 1.0, 1.05);
    dome.position.z = 0.052;
    dome.castShadow = true;
    g.add(dome);
    // Folded cuff rim
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.030, 10, 22), clothMat(opts.cuffColor || col, 0.90));
    cuff.position.z = 0.068;
    cuff.castShadow = true;
    g.add(cuff);
    // Pom-pom
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), clothMat(accent, 0.92));
    pom.position.z = 0.245;
    g.add(pom);
    return g;
  }

  if (type === 'headphones') {
    const bandMat = plasticMat(col || '#1E293B', 0.28, 0.5);
    const accMat = plasticMat(accent || '#EF4444', 0.25, 0.6);
    const padMat = clothMat('#111827', 0.82);

    const band = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 10, 22, PI), bandMat);
    band.rotation.x = PI / 2;
    band.position.z = 0.02;
    band.castShadow = true;
    g.add(band);

    for (const sx of [-1, 1]) {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.058, 0.042, 16), bandMat);
      cup.rotation.z = PI / 2;
      cup.position.set(sx * 0.186, 0, 0.005);
      cup.castShadow = true;
      g.add(cup);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.008, 8, 16), accMat);
      ring.rotation.y = PI / 2;
      ring.position.set(sx * 0.208, 0, 0.005);
      g.add(ring);
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.022, 14), padMat);
      pad.rotation.z = PI / 2;
      pad.position.set(sx * 0.164, 0, 0.005);
      g.add(pad);
    }
    return g;
  }

  if (type === 'peci_hitam') {
    // Classic Indonesian velvet black Songkok / Peci Hitam
    const velvet = clothMat(opts.color || '#141418', 0.92);
    const rim = clothMat(opts.accent || '#2A2A32', 0.85);
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.35, 0.165, 3, 0.024), velvet);
    body.position.set(0, 0.008, 0.175);
    body.castShadow = true;
    g.add(body);
    const band = new THREE.Mesh(new RoundedBoxGeometry(0.328, 0.356, 0.024, 2, 0.008), rim);
    band.position.set(0, 0.008, 0.102);
    g.add(band);
    return g;
  }

  if (type === 'peci_haji') {
    // Authentic crisp white Indonesian Kopiah / Peci Haji (sleek low cylinder + subtle gold trim band)
    const whiteKnit = clothMat(opts.color || '#F8FAFC', 0.86);
    const trimMat = clothMat(opts.accent || '#EAB308', 0.65);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.166, 0.175, 0.112, 24), whiteKnit);
    cap.rotation.x = PI / 2;
    cap.position.set(0, 0.004, 0.156);
    cap.castShadow = true;
    g.add(cap);
    const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.166, 20, 8, 0, PI * 2, 0, PI * 0.45), whiteKnit);
    topCap.rotation.x = PI / 2;
    topCap.scale.set(1, 0.18, 1);
    topCap.position.set(0, 0.004, 0.210);
    g.add(topCap);
    const goldBand = new THREE.Mesh(new THREE.CylinderGeometry(0.177, 0.177, 0.020, 24), trimMat);
    goldBand.rotation.x = PI / 2;
    goldBand.position.set(0, 0.004, 0.106);
    g.add(goldBand);
    return g;
  }

  if (type === 'hijab') {
    // Clean sculpted modest Roblox Hijab framing the face cleanly with ZERO forehead skin poke-through!
    const hMat = clothMat(opts.color || '#E8D5C4', 0.82);
    const underMat = clothMat(opts.underColor || '#FFFBEB', 0.85);
    // Generous upper dome cleanly covering entire top of cylinder head (z >= 0.068)
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.208, 24, 16, 0, PI * 2, 0, PI * 0.52), hMat);
    dome.rotation.x = PI / 2;
    dome.scale.set(1.04, 1.07, 0.96);
    dome.position.set(0, 0.010, 0.068);
    dome.castShadow = true;
    g.add(dome);
    // Subtle inner ciput forehead liner band
    const ciput = new THREE.Mesh(new THREE.CylinderGeometry(0.174, 0.174, 0.040, 20, 1, true, -PI * 0.36, PI * 0.72), underMat);
    ciput.rotation.x = PI / 2;
    ciput.position.set(0, -0.002, 0.088);
    g.add(ciput);
    // Back & side hijab wrap enclosing rear (+Y) and cheeks while leaving front face open!
    const wrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.198, 0.214, 0.285, 20, 1, false, -PI * 0.62, PI * 1.24),
      hMat
    );
    wrap.rotation.x = PI / 2;
    wrap.rotation.y = PI;
    wrap.position.set(0, 0.018, -0.055);
    wrap.castShadow = true;
    g.add(wrap);
    // Side cheek framing panels
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(new RoundedBoxGeometry(0.052, 0.15, 0.24, 2, 0.018), hMat);
      cheek.position.set(sx * 0.176, -0.018, -0.035);
      cheek.castShadow = true;
      g.add(cheek);
    }
    // Chin & soft shoulder shawl drape resting at base of neck
    const chinWrap = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.042, 10, 18), hMat);
    chinWrap.position.set(0, 0.005, -0.158);
    chinWrap.castShadow = true;
    g.add(chinWrap);
    const chestDrape = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.18, 0.14, 3, 0.045), hMat);
    chestDrape.position.set(0, -0.055, -0.228);
    chestDrape.rotation.x = 0.22;
    chestDrape.castShadow = true;
    g.add(chestDrape);
    return g;
  }

  if (type === 'hair_bow') {
    // Cute oversized stylish ribbon bow (Mbak Ayu!)
    const bowMat = plasticMat(opts.color || '#EC4899', 0.35, 0.35);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), bowMat);
    knot.position.set(0.12, -0.02, 0.215);
    g.add(knot);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.045, 0.075, 2, 0.018), bowMat);
      wing.position.set(0.12 + sx * 0.072, -0.02, 0.225);
      wing.rotation.y = sx * -0.28;
      wing.castShadow = true;
      g.add(wing);
    }
    g.rotation.z = -0.18;
    return g;
  }

  if (type === 'rol_rambut') {
    // Iconic comedic Ibu-Ibu Pasar plastic hair curlers on top of head!
    const rMat = plasticMat(opts.color || '#F472B6', 0.32, 0.4);
    const rMat2 = plasticMat(opts.accent || '#38BDF8', 0.32, 0.4);
    for (const [rx, ry, rz, rotZ, alt] of [
      [-0.08, -0.06, 0.19, 0.3, false],
      [0.08, -0.06, 0.19, -0.3, true],
      [0.0, 0.05, 0.21, 0.0, false],
    ]) {
      const curler = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.115, 12), alt ? rMat2 : rMat);
      curler.rotation.z = PI / 2 + rotZ;
      curler.position.set(rx, ry, rz);
      curler.castShadow = true;
      g.add(curler);
    }
    return g;
  }

  return null;
}

// ---------------------------------------------------------------------------
// 3. Face Props (Glasses, Sunglasses, Mustaches & Goatees!)
// ---------------------------------------------------------------------------
export function buildFaceProp(type, opts = {}) {
  const g = new THREE.Group();
  g.name = `faceprop_${type}`;

  if (type === 'kumis_tebal' || type === 'kumis_jenggot_haji') {
    const hairMat = clothMat(opts.color || '#1E1B18', 0.85);
    const yFront = -0.165;
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.028, 0.034, 2, 0.010), hairMat);
      wing.position.set(sx * 0.042, yFront, -0.032);
      wing.rotation.y = sx * -0.18;
      wing.castShadow = true;
      g.add(wing);
    }
    if (type === 'kumis_jenggot_haji') {
      const beard = new THREE.Mesh(new RoundedBoxGeometry(0.095, 0.032, 0.082, 2, 0.016), hairMat);
      beard.position.set(0, yFront + 0.008, -0.125);
      beard.rotation.x = 0.22;
      beard.castShadow = true;
      g.add(beard);
    }
    return g;
  }
  const frameMat = plasticMat(opts.color || '#18181B', 0.22, 0.6);
  const isSun = type === 'sunglasses';
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(isSun ? '#0B0F19' : '#CBEBFF'),
    roughness: 0.06,
    metalness: isSun ? 0.35 : 0.05,
    transparent: true,
    opacity: isSun ? 0.90 : 0.32,
    clearcoat: 1.0,
  });

  const yFront = -0.168;
  const zEye = 0.012;
  for (const sx of [-1, 1]) {
    const rx = sx * 0.056;
    // Frame rim
    const rim = new THREE.Mesh(new RoundedBoxGeometry(0.094, 0.015, 0.062, 2, 0.006), frameMat);
    rim.position.set(rx, yFront, zEye);
    g.add(rim);
    // Lens
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.019, 0.045), lensMat);
    lens.position.set(rx, yFront - 0.001, zEye);
    g.add(lens);
    // Side temple arm
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.014), frameMat);
    arm.position.set(sx * 0.158, -0.075, zEye + 0.004);
    g.add(arm);
    // Front corner hinge
    const corner = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.014, 0.014), frameMat);
    corner.position.set(sx * 0.128, yFront + 0.004, zEye + 0.004);
    g.add(corner);
  }
  // Nose bridge
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.014, 0.014), frameMat);
  bridge.position.set(0, yFront, zEye + 0.006);
  g.add(bridge);

  return g;
}

// ---------------------------------------------------------------------------
// 4. Layered 3D Torso & Back Props (Backpack, Hoodie Collar, Jacket Collar, Belt, Watch)
// ---------------------------------------------------------------------------
export function buildBodyProp(type, opts = {}) {
  const g = new THREE.Group();
  g.name = `bodyprop_${type}`;

  if (type === 'backpack') {
    const bodyMat = clothMat(opts.color || '#2563EB', 0.72);
    const pocketMat = clothMat(opts.accent || '#1D4ED8', 0.75);
    const strapMat = clothMat('#1E293B', 0.78);
    const zipMat = metalMat('#E2E8F0', 0.25, 0.85);

    // Main bag (+Y is back of torso; torso depth is 0.25 -> back face at y = +0.125)
    const bag = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.16, 0.39, 3, 0.036), bodyMat);
    bag.position.set(0, 0.205, 0.01);
    bag.castShadow = true;
    bag.receiveShadow = true;
    g.add(bag);
    // Front lower pocket
    const pocket = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.065, 0.16, 2, 0.022), pocketMat);
    pocket.position.set(0, 0.285, -0.075);
    pocket.castShadow = true;
    g.add(pocket);
    // Zipper strip + pull
    const zip = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.014), zipMat);
    zip.position.set(0, 0.316, -0.015);
    g.add(zip);
    // Top carry handle
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 14, PI), strapMat);
    handle.position.set(0, 0.20, 0.205);
    g.add(handle);
    // Shoulder straps wrapping cleanly over shoulders & down chest
    for (const sx of [-1, 1]) {
      const topS = new THREE.Mesh(new RoundedBoxGeometry(0.056, 0.29, 0.020, 1, 0.005), strapMat);
      topS.position.set(sx * 0.155, 0.015, 0.255);
      g.add(topS);
      const frontS = new THREE.Mesh(new RoundedBoxGeometry(0.054, 0.020, 0.42, 1, 0.005), strapMat);
      frontS.position.set(sx * 0.155, -0.130, 0.05);
      g.add(frontS);
    }
    return g;
  }

  if (type === 'hoodie_collar') {
    const hoodMat = clothMat(opts.color || '#1E293B', 0.78);
    // Sculpted folded hood resting behind neck
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.042, 10, 20, PI * 1.45), hoodMat);
    collar.rotation.z = -PI * 0.22;
    collar.position.set(0, 0.035, 0.258);
    collar.castShadow = true;
    g.add(collar);
    const backHood = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.12, 0.11, 2, 0.032), hoodMat);
    backHood.position.set(0, 0.155, 0.228);
    backHood.rotation.x = 0.28;
    backHood.castShadow = true;
    g.add(backHood);
    return g;
  }

  if (type === 'jacket_collar') {
    const colMat = clothMat(opts.color || '#18181B', 0.68);
    for (const sx of [-1, 1]) {
      const wing = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.04, 0.075, 2, 0.008), colMat);
      wing.position.set(sx * 0.11, -0.04, 0.258);
      wing.rotation.z = sx * -0.25;
      wing.rotation.y = sx * 0.18;
      g.add(wing);
    }
    const backCol = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.05, 0.072, 2, 0.012), colMat);
    backCol.position.set(0, 0.095, 0.264);
    g.add(backCol);
    return g;
  }

  if (type === 'belt_buckle') {
    const strap = new THREE.Mesh(new RoundedBoxGeometry(0.516, 0.266, 0.056, 2, 0.010), clothMat(opts.color || '#18181B', 0.62));
    strap.position.set(0, 0, -0.215);
    g.add(strap);
    const buckle = new THREE.Mesh(new RoundedBoxGeometry(0.088, 0.028, 0.068, 2, 0.008), metalMat(opts.buckleColor || '#F59E0B', 0.22, 0.85));
    buckle.position.set(0, -0.132, -0.215);
    g.add(buckle);
    return g;
  }

  if (type === 'scarf') {
    const scMat = clothMat(opts.color || '#EF4444', 0.82);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.042, 10, 20), scMat);
    ring.position.set(0, 0, 0.255);
    ring.castShadow = true;
    g.add(ring);
    const tail = new THREE.Mesh(new RoundedBoxGeometry(0.085, 0.032, 0.24, 2, 0.010), scMat);
    tail.position.set(0.09, -0.136, 0.13);
    tail.rotation.y = 0.08;
    tail.castShadow = true;
    g.add(tail);
    return g;
  }

  if (type === 'sorban') {
    // Folded Indonesian Islamic Sorban draped cleanly over right shoulder (-X)!
    const sCol = opts.color || '#DC2626';
    const sBase = clothMat('#FAF9F5', 0.82);
    const sAcc = clothMat(sCol, 0.80);
    const topCap = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.285, 0.032, 2, 0.010), sBase);
    topCap.position.set(-0.15, 0, 0.262);
    topCap.castShadow = true;
    g.add(topCap);
    const frontDrop = new THREE.Mesh(new RoundedBoxGeometry(0.135, 0.028, 0.42, 2, 0.008), sBase);
    frontDrop.position.set(-0.15, -0.136, 0.06);
    frontDrop.castShadow = true;
    g.add(frontDrop);
    const backDrop = new THREE.Mesh(new RoundedBoxGeometry(0.135, 0.028, 0.38, 2, 0.008), sBase);
    backDrop.position.set(-0.15, 0.136, 0.08);
    g.add(backDrop);
    for (const sz of [-0.08, 0.04, 0.16]) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.032, 0.024), sAcc);
      st.position.set(-0.15, -0.136, sz);
      g.add(st);
    }
    return g;
  }

  if (type === 'handuk_pundak') {
    // Classic white cotton towel draped over Abang Tukang Bakso's left shoulder (+X)!
    const tMat = clothMat(opts.color || '#F8FAFC', 0.90);
    const bMat = clothMat(opts.accent || '#3B82F6', 0.85);
    const cap = new THREE.Mesh(new RoundedBoxGeometry(0.13, 0.285, 0.035, 2, 0.012), tMat);
    cap.position.set(0.16, 0, 0.262); g.add(cap);
    const front = new THREE.Mesh(new RoundedBoxGeometry(0.125, 0.032, 0.34, 2, 0.010), tMat);
    front.position.set(0.16, -0.136, 0.10); front.castShadow = true; g.add(front);
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.125, 0.032, 0.32, 2, 0.010), tMat);
    back.position.set(0.16, 0.136, 0.11); g.add(back);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.128, 0.035, 0.028), bMat);
    stripe.position.set(0.16, -0.136, -0.02); g.add(stripe);
    return g;
  }

  if (type === 'sarung_waist') {
    // Sculpted folded Indonesian Sarung waistband lipat at lower torso
    const sMat = clothMat(opts.color || '#15803D', 0.82);
    const band = new THREE.Mesh(new RoundedBoxGeometry(0.538, 0.288, 0.092, 3, 0.022), sMat);
    band.position.set(0, 0, -0.225);
    band.castShadow = true;
    g.add(band);
    return g;
  }

  if (type === 'handbag') {
    // Chic designer pastel handbag (attach to hand_L or hand_R slot!)
    const bagMat = plasticMat(opts.color || '#F472B6', 0.32, 0.45);
    const goldMat = metalMat('#FACC15', 0.22, 0.85);
    const bag = new THREE.Mesh(new RoundedBoxGeometry(0.10, 0.24, 0.18, 2, 0.022), bagMat);
    bag.position.set(0, 0, -0.14);
    bag.castShadow = true;
    g.add(bag);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.012, 8, 14, PI), bagMat);
    handle.rotation.z = PI / 2;
    handle.position.set(0, 0, -0.045);
    g.add(handle);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.035), goldMat);
    clasp.position.set(0, 0, -0.10);
    g.add(clasp);
    return g;
  }

  if (type === 'tas_belanja') {
    // Woven Indonesian market shopping basket overflowing with veggies (Ibu Pasar!)
    const bMat = clothMat(opts.color || '#D97706', 0.88);
    const rimMat = clothMat('#92400E', 0.85);
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.32, 0.22, 2, 0.024), bMat);
    body.position.set(0, 0, -0.17);
    body.castShadow = true;
    g.add(body);
    const rim = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.34, 0.035, 2, 0.008), rimMat);
    rim.position.set(0, 0, -0.06);
    g.add(rim);
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.014, 8, 14, PI), rimMat);
    handle.rotation.z = PI / 2;
    handle.position.set(0, 0, -0.045);
    g.add(handle);
    const leek = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.16, 8), clothMat('#22C55E', 0.6));
    leek.rotation.x = PI / 2 - 0.3; leek.position.set(0.04, -0.06, -0.01); g.add(leek);
    const tom = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), plasticMat('#EF4444', 0.3));
    tom.position.set(-0.04, 0.06, -0.04); g.add(tom);
    return g;
  }

  return null;
}

// ---------------------------------------------------------------------------
// 5. External GLB Accessory Attacher (supports extracting a specific mesh from a multi-part GLB!)
// ---------------------------------------------------------------------------
export function attachGlbAccessory(parentNode, spec = {}) {
  if (!spec || !spec.url) return Promise.resolve(null);
  return loadGlbScene(spec.url).then((srcScene) => {
    const wrapper = new THREE.Group();
    wrapper.name = spec.name || 'glb_accessory';

    // Clone full scene or extract only meshes matching spec.meshFilter (string or RegExp)
    let inner;
    if (spec.meshFilter) {
      const rx = spec.meshFilter instanceof RegExp ? spec.meshFilter : new RegExp(spec.meshFilter, 'i');
      inner = new THREE.Group();
      srcScene.updateMatrixWorld(true);
      srcScene.traverse((node) => {
        if (!node.isMesh) return;
        const hit = rx.test(node.name || '') || rx.test(node.parent?.name || '');
        if (!hit) return;
        const clonedMesh = node.clone();
        // Bake world transform of the extracted mesh so orientation stays intact
        clonedMesh.geometry = node.geometry.clone();
        clonedMesh.geometry.applyMatrix4(node.matrixWorld);
        clonedMesh.position.set(0, 0, 0);
        clonedMesh.rotation.set(0, 0, 0);
        clonedMesh.scale.set(1, 1, 1);
        inner.add(clonedMesh);
      });
    } else {
      inner = srcScene.clone(true);
    }

    // glTF is Y-up; our asset-studio R6 rig is Z-up (front = -Y). Rotate +PI/2 around X to stand upright.
    const yToZ = new THREE.Group();
    yToZ.rotation.x = spec.keepAxis ? 0 : PI / 2;
    if (spec.yaw) yToZ.rotation.z = spec.yaw;
    yToZ.add(inner);

    // Apply shadows & optional material tint
    yToZ.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = spec.castShadow ?? true;
      o.receiveShadow = true;
      if (o.material) {
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const cloned = mats.map((m) => {
          const nm = m.clone();
          if (spec.tint && nm.color) nm.color.set(spec.tint);
          if (spec.roughness !== undefined && 'roughness' in nm) nm.roughness = spec.roughness;
          return nm;
        });
        o.material = Array.isArray(o.material) ? cloned : cloned[0];
      }
    });

    // Compute bounds & auto-center + auto-fit width
    yToZ.updateMatrixWorld(true);
    const rawBox = new THREE.Box3().setFromObject(yToZ);
    const rawSize = rawBox.getSize(new THREE.Vector3());
    const maxW = Math.max(rawSize.x, rawSize.y, 1e-4);
    const targetWidth = spec.targetWidth ?? 0.44;
    const scale = spec.scale ?? (targetWidth / maxW);
    yToZ.scale.multiplyScalar(scale);

    yToZ.updateMatrixWorld(true);
    const fitBox = new THREE.Box3().setFromObject(yToZ);
    const fitCenter = fitBox.getCenter(new THREE.Vector3());

    // Place centered in X/Y with bottom resting at z = 0 before applying spec.offset
    yToZ.position.set(-fitCenter.x, -fitCenter.y, -fitBox.min.z);
    wrapper.add(yToZ);

    const [ox, oy, oz] = spec.offset || [0, 0, 0.08];
    wrapper.position.set(ox, oy, oz);
    if (spec.rotation) {
      wrapper.rotation.set(spec.rotation[0] || 0, spec.rotation[1] || 0, spec.rotation[2] || 0);
    }

    parentNode.add(wrapper);
    return wrapper;
  }).catch((err) => {
    console.warn(`[r6_accessories] Failed attaching GLB (${spec.url}):`, err.message);
    return null;
  });
}
