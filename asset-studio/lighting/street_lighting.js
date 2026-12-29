// street_lighting.js: Reusable Roblox-scale street lamps, traffic light (animated 3-state!),
// and Indonesian-style utility power poles with sagging catenary cables (Z-up, S = 0.25).
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

let cachedHalo = null;
function getGlowTex() {
  if (cachedHalo) return cachedHalo;
  const c = makeCanvas(128, 128), x = c.getContext('2d');
  const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,248,220,1)');
  g.addColorStop(0.28, 'rgba(255,195,95,0.62)');
  g.addColorStop(0.65, 'rgba(255,135,55,0.16)');
  g.addColorStop(1, 'rgba(255,100,30,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 128, 128);
  cachedHalo = toTex(c, { srgb: true, repeat: false });
  return cachedHalo;
}

function addSpriteGlow(parent, loc, scale, color = '#FFB85A', opacity = 0.72) {
  const mat = new THREE.SpriteMaterial({
    map: getGlowTex(),
    color: new THREE.Color(color),
    transparent: true,
    opacity,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const sp = new THREE.Sprite(mat);
  sp.position.set(loc[0], loc[1], loc[2]);
  sp.scale.set(scale, scale, 1);
  parent.add(sp);
  return sp;
}

// ---------------------------------------------------------------------------
// 1. Classic Vintage Street Lamp (cast-iron pedestal + hex lantern + halo)
// ---------------------------------------------------------------------------
export function buildClassicStreetLamp({
  height = 4.3,
  includeLight = true,
  warmColor = '#FFB856',
} = {}) {
  const root = new THREE.Group();
  root.name = 'street_lamp_classic';

  const mIron = new THREE.MeshStandardMaterial({ color: '#2A2F38', roughness: 0.38, metalness: 0.72 });
  const mGlass = new THREE.MeshStandardMaterial({
    color: '#FFF4CE',
    emissive: new THREE.Color(warmColor),
    emissiveIntensity: 2.8,
    roughness: 0.22,
  });

  const addCyl = (rt, rb, h, z, mat, segs = 10) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
    m.rotation.x = PI / 2;
    m.position.z = z;
    m.castShadow = mat !== mGlass;
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Fluted octagonal base pedestal
  addCyl(0.2, 0.26, 0.22, 0.11, mIron, 8);
  addCyl(0.14, 0.2, 0.56, 0.5, mIron, 8);
  addCyl(0.16, 0.16, 0.08, 0.8, mIron, 10);
  // Tapered main post
  const postH = height - 1.35;
  addCyl(0.06, 0.095, postH, 0.84 + postH / 2, mIron, 10);
  // Decorative cross-bar ladder rest
  const bar = new THREE.Mesh(boxGeo(0.56, 0.06, 0.06, 0.01), mIron);
  bar.position.z = height - 0.85;
  bar.castShadow = true;
  root.add(bar);
  // Lantern cradle & glowing hex glass housing
  const headZ = height - 0.34;
  addCyl(0.18, 0.08, 0.14, headZ - 0.24, mIron, 6);
  addCyl(0.27, 0.17, 0.42, headZ, mGlass, 6);
  // Corner ribs on lantern
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.44), mIron);
    rib.position.set(Math.cos(a) * 0.21, Math.sin(a) * 0.21, headZ);
    root.add(rib);
  }
  // Stepped cupola roof & finial spire
  addCyl(0.06, 0.33, 0.24, headZ + 0.32, mIron, 6);
  addCyl(0.012, 0.045, 0.18, headZ + 0.52, mIron, 6);

  batchStaticMeshes(root, [], 'street_lamp_classic_merged');

  const glow = addSpriteGlow(root, [0, 0, headZ], 2.2, warmColor, 0.78);
  let pointLight = null;
  if (includeLight) {
    pointLight = new THREE.PointLight(warmColor, 6.5, 14, 1.8);
    pointLight.position.set(0, 0, headZ - 0.08);
    root.add(pointLight);
  }

  function setLightsIntensity(mult = 1.0) {
    mGlass.emissiveIntensity = 0.2 + 2.6 * mult;
    glow.material.opacity = Math.min(1, 0.78 * mult);
    if (pointLight) pointLight.intensity = 6.5 * mult;
  }

  return { group: root, setLightsIntensity, light: pointLight };
}

// ---------------------------------------------------------------------------
// 2. Modern Curved Cobra-Head Street Lamp (reaches over road along -Y)
// ---------------------------------------------------------------------------
export function buildModernStreetLamp({
  height = 5.4,
  armReach = 1.65,
  includeLight = true,
  warmColor = '#FFC676',
} = {}) {
  const root = new THREE.Group();
  root.name = 'street_lamp_modern';

  const mPole = new THREE.MeshStandardMaterial({ color: '#6E7784', roughness: 0.42, metalness: 0.65 });
  const mHead = new THREE.MeshStandardMaterial({ color: '#39404A', roughness: 0.45, metalness: 0.55 });
  const mLed = new THREE.MeshStandardMaterial({
    color: '#FFF6DE',
    emissive: new THREE.Color(warmColor),
    emissiveIntensity: 3.0,
    roughness: 0.2,
  });

  // Base flange + bolts + vertical pole
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.18, 12), mHead);
  base.rotation.x = PI / 2; base.position.z = 0.09; base.castShadow = true; root.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.11, height - 0.45, 12), mPole);
  pole.rotation.x = PI / 2; pole.position.z = 0.18 + (height - 0.45) / 2; pole.castShadow = true; root.add(pole);

  // Curved cantilever arm reaching toward -Y (out over the road)
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, height - 0.42),
    new THREE.Vector3(0, -armReach * 0.25, height + 0.12),
    new THREE.Vector3(0, -armReach * 0.72, height + 0.18),
    new THREE.Vector3(0, -armReach, height + 0.12),
  ]);
  const arm = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.048, 8, false), mPole);
  arm.castShadow = true;
  root.add(arm);

  // Cobra-head luminaire housing + bright LED diffuser plate underneath
  const head = new THREE.Mesh(boxGeo(0.36, 0.68, 0.14, 0.03), mHead);
  head.position.set(0, -armReach - 0.18, height + 0.1);
  head.castShadow = true;
  root.add(head);

  const led = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.5, 0.03), mLed);
  led.position.set(0, -armReach - 0.18, height + 0.02);
  root.add(led);

  batchStaticMeshes(root, [], 'street_lamp_modern_merged');

  const glow = addSpriteGlow(root, [0, -armReach - 0.18, height - 0.04], 2.0, warmColor, 0.65);
  let pointLight = null;
  if (includeLight) {
    pointLight = new THREE.PointLight(warmColor, 7.5, 16, 1.75);
    pointLight.position.set(0, -armReach - 0.18, height - 0.18);
    root.add(pointLight);
  }

  function setLightsIntensity(mult = 1.0) {
    mLed.emissiveIntensity = 0.25 + 2.75 * mult;
    glow.material.opacity = Math.min(1, 0.65 * mult);
    if (pointLight) pointLight.intensity = 7.5 * mult;
  }

  return { group: root, setLightsIntensity, light: pointLight };
}

// ---------------------------------------------------------------------------
// 3. Animated 3-Color Traffic Light (faces -Y, cantilevered over street)
// ---------------------------------------------------------------------------
export function buildTrafficLight({
  height = 4.6,
  armReach = 2.1,
  initialState = 'red',
  autoCycle = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'traffic_light';

  const mPole = new THREE.MeshStandardMaterial({ color: '#454C56', roughness: 0.44, metalness: 0.68 });
  const mBox = new THREE.MeshStandardMaterial({ color: '#262A31', roughness: 0.48, metalness: 0.4 });
  const mYellowTrim = new THREE.MeshStandardMaterial({ color: '#E3B038', roughness: 0.5 });

  // Vertical pole & cantilever cross-arm (extends along +X over lane, lamps face -Y)
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.24, 10), mBox);
  base.rotation.x = PI / 2; base.position.z = 0.12; base.castShadow = true; root.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, height, 10), mPole);
  pole.rotation.x = PI / 2; pole.position.z = 0.24 + height / 2; pole.castShadow = true; root.add(pole);

  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, armReach, 10), mPole);
  arm.rotation.z = PI / 2;
  arm.position.set(armReach / 2, 0, height - 0.25);
  arm.castShadow = true;
  root.add(arm);

  // Overhead horizontal signal housing + side vertical signal housing
  const addSignalHead = (hx, hy, hz) => {
    const housing = new THREE.Mesh(boxGeo(0.42, 0.34, 1.08, 0.025), mBox);
    housing.position.set(hx, hy, hz);
    housing.castShadow = true;
    root.add(housing);
    // Yellow backplate border
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 1.16), mYellowTrim);
    back.position.set(hx, hy + 0.16, hz);
    root.add(back);
    // Visor hoods above each of the 3 lenses
    for (const dz of [0.3, 0, -0.3]) {
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, 0.18, 12, 1, true, -PI * 0.5, PI), mBox);
      visor.position.set(hx, hy - 0.22, hz + dz);
      visor.material.side = THREE.DoubleSide;
      root.add(visor);
    }
  };

  addSignalHead(armReach - 0.35, -0.05, height - 0.42);
  addSignalHead(0, -0.22, 2.75);

  batchStaticMeshes(root, [], 'traffic_light_static_merged');

  // Dynamic glowing lenses (kept unmerged so colors/emissive toggle cleanly!)
  const lensMats = {
    red: new THREE.MeshStandardMaterial({ color: '#4A1515', emissive: '#FF2D2D', emissiveIntensity: 0, roughness: 0.25 }),
    yellow: new THREE.MeshStandardMaterial({ color: '#4A3A12', emissive: '#FFB824', emissiveIntensity: 0, roughness: 0.25 }),
    green: new THREE.MeshStandardMaterial({ color: '#134224', emissive: '#22F068', emissiveIntensity: 0, roughness: 0.25 }),
  };

  const lensCenters = [
    [armReach - 0.35, -0.23, height - 0.42],
    [0, -0.4, 2.75],
  ];
  const lensGlows = { red: [], yellow: [], green: [] };
  const offsets = [['red', 0.3, '#FF3B30'], ['yellow', 0, '#FFCC29'], ['green', -0.3, '#2EE86C']];

  for (const [cx, cy, cz] of lensCenters) {
    for (const [name, dz, hex] of offsets) {
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), lensMats[name]);
      bulb.scale.set(1, 0.45, 1);
      bulb.position.set(cx, cy, cz + dz);
      root.add(bulb);
      const sp = addSpriteGlow(root, [cx, cy - 0.08, cz + dz], 0.85, hex, 0);
      lensGlows[name].push(sp);
    }
  }

  function setState(state) {
    for (const k of ['red', 'yellow', 'green']) {
      const on = k === state;
      lensMats[k].emissiveIntensity = on ? 3.8 : 0.08;
      for (const sp of lensGlows[k]) sp.material.opacity = on ? 0.72 : 0;
    }
  }

  setState(initialState);

  function update(t) {
    if (!autoCycle) return;
    const cycle = t % 10;
    if (cycle < 4.5) setState('green');
    else if (cycle < 6.0) setState('yellow');
    else setState('red');
  }

  return { group: root, setState, update };
}

// ---------------------------------------------------------------------------
// 4. Indonesian-Style Utility Electric Pole + Transformer + Wire Anchor Points
// ---------------------------------------------------------------------------
export function buildUtilityPole({ height = 6.2, transformer = true } = {}) {
  const root = new THREE.Group();
  root.name = 'utility_pole';

  const mConcrete = new THREE.MeshStandardMaterial({ color: '#A9A49B', roughness: 0.9 });
  const mMetal = new THREE.MeshStandardMaterial({ color: '#4B525C', roughness: 0.48, metalness: 0.6 });
  const mCeramic = new THREE.MeshStandardMaterial({ color: '#784134', roughness: 0.32, metalness: 0.1 });
  const mTrafo = new THREE.MeshStandardMaterial({ color: '#5A6470', roughness: 0.55, metalness: 0.45 });

  // Tapered concrete pole
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, height, 10), mConcrete);
  pole.rotation.x = PI / 2;
  pole.position.z = height / 2;
  pole.castShadow = pole.receiveShadow = true;
  root.add(pole);

  // Two steel cross-arms near top + ceramic insulators
  const anchors = [];
  for (const armZ of [height - 0.45, height - 1.05]) {
    const arm = new THREE.Mesh(boxGeo(1.75, 0.09, 0.09, 0.01), mMetal);
    arm.position.set(0, 0, armZ);
    arm.castShadow = true;
    root.add(arm);
    // Diagonal steel braces
    for (const sx of [-1, 1]) {
      const brace = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 0.03), mMetal);
      brace.position.set(sx * 0.25, 0, armZ - 0.22);
      brace.rotation.y = sx * 0.72;
      root.add(brace);
    }
    for (const ix of [-0.72, 0.72]) {
      const ins = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.14, 8), mCeramic);
      ins.rotation.x = PI / 2;
      ins.position.set(ix, 0, armZ + 0.1);
      root.add(ins);
      anchors.push(new THREE.Vector3(ix, 0, armZ + 0.15));
    }
  }

  // Optional cylindrical PLN-style transformer drum mounted on side
  if (transformer) {
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.85, 12), mTrafo);
    drum.rotation.x = PI / 2;
    drum.position.set(0, 0.38, height - 1.95);
    drum.castShadow = true;
    root.add(drum);
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.32, 0.14), mMetal);
    mount.position.set(0, 0.18, height - 1.95);
    root.add(mount);
  }

  batchStaticMeshes(root, [], 'utility_pole_merged');
  return { group: root, wireAnchors: anchors };
}

// Helper to string realistic sagging power cables between two utility poles (world/SET coords)
export function connectUtilityPoles(parent, poleA, poleB, sag = 0.42) {
  const mWire = new THREE.MeshStandardMaterial({ color: '#1F2228', roughness: 0.8 });
  poleA.group.updateMatrixWorld(true);
  poleB.group.updateMatrixWorld(true);
  const g = new THREE.Group();
  g.name = 'power_cables';
  const count = Math.min(poleA.wireAnchors.length, poleB.wireAnchors.length);
  for (let i = 0; i < count; i++) {
    const a = poleA.wireAnchors[i].clone().applyMatrix4(poleA.group.matrix);
    const b = poleB.wireAnchors[i].clone().applyMatrix4(poleB.group.matrix);
    const pts = [];
    for (let k = 0; k <= 12; k++) {
      const t = k / 12;
      const p = new THREE.Vector3().lerpVectors(a, b, t);
      p.z -= Math.sin(t * PI) * sag;
      pts.push(p);
    }
    const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, 0.013, 5, false), mWire);
    g.add(wire);
  }
  parent.add(g);
  return g;
}
