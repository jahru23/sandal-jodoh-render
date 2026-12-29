// mobil_sedan_taksi.js: Roblox-style Sedan & Taxi (Z-up, front = -Y, S = 0.25).
// Features: sculpted hood/cabin/trunk silhouette, recessed windshield & tinted glass showing
// interior seats + dashboard + steering wheel, headlights/taillights, side mirrors, license plates,
// optional 'taxi' variant (checkered side stripes + glowing roof TAXI sign), 4 dynamic spinning wheels.
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

function makePlateTex(text, bg = '#1A1D24', fg = '#F4F6FA') {
  const c = makeCanvas(256, 80), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 80);
  x.strokeStyle = fg; x.lineWidth = 5; x.strokeRect(6, 6, 244, 68);
  x.fillStyle = fg; x.font = 'bold 34px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 128, 36);
  x.font = 'bold 14px monospace'; x.globalAlpha = 0.8;
  x.fillText('08 · 29', 128, 62);
  return toTex(c, { srgb: true, repeat: false });
}

function makeTaxiStripeTex(baseHex) {
  const c = makeCanvas(512, 96), x = c.getContext('2d');
  x.fillStyle = baseHex; x.fillRect(0, 0, 512, 96);
  const sq = 24;
  for (let col = 0; col < 22; col++) {
    for (let row = 0; row < 2; row++) {
      x.fillStyle = (col + row) % 2 === 0 ? '#1A1C22' : '#FFFDF5';
      x.fillRect(col * sq, 24 + row * sq, sq, sq);
    }
  }
  return toTex(c, { srgb: true, repeat: false });
}

function makeTaxiSignTex() {
  const c = makeCanvas(256, 96), x = c.getContext('2d');
  x.fillStyle = '#FFE46B'; x.fillRect(0, 0, 256, 96);
  x.strokeStyle = '#201B14'; x.lineWidth = 8; x.strokeRect(6, 6, 244, 84);
  x.fillStyle = '#181512'; x.font = '900 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('TAXI', 128, 52);
  return toTex(c, { srgb: true, repeat: false });
}

function buildCarWheel(radius, width, mTire, mRim, mDark) {
  const pivot = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 18), mTire);
  tire.rotation.z = PI / 2;
  tire.castShadow = tire.receiveShadow = true;
  pivot.add(tire);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.62, radius * 0.62, width + 0.015, 14), mRim);
  rim.rotation.z = PI / 2;
  pivot.add(rim);

  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.03, 10), mDark);
  hub.rotation.z = PI / 2;
  pivot.add(hub);

  for (let s = 0; s < 5; s++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.025, radius * 0.14, radius * 1.12), mDark);
    spoke.rotation.x = (s / 5) * PI;
    pivot.add(spoke);
  }
  return pivot;
}

export function buildMobilSedan({
  variant = 'sedan', // 'sedan' | 'taxi'
  bodyColor = null,
  plate = null,
  wheelSpinSpeed = 0,
  includeLight = true,
} = {}) {
  const isTaxi = variant === 'taxi';
  const paintHex = bodyColor || (isTaxi ? '#F2B824' : '#C9443A');
  const plateStr = plate || (isTaxi ? 'B 1042 TAX' : 'B 1945 RBX');

  const root = new THREE.Group();
  root.name = isTaxi ? 'mobil_taksi' : 'mobil_sedan';

  const mPaint = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    roughness: 0.32,
    metalness: 0.18,
    clearcoat: 0.72,
    clearcoatRoughness: 0.18,
  });
  const mTrim = new THREE.MeshStandardMaterial({ color: '#242730', roughness: 0.76, metalness: 0.15 });
  const mChrome = new THREE.MeshStandardMaterial({ color: '#DCE4EC', roughness: 0.22, metalness: 0.88 });
  const mTire = new THREE.MeshStandardMaterial({ color: '#1E2026', roughness: 0.88 });
  const mRim = new THREE.MeshStandardMaterial({ color: '#CFD6DE', roughness: 0.28, metalness: 0.78 });
  const mInterior = new THREE.MeshStandardMaterial({ color: '#393D47', roughness: 0.82 });
  const mSeat = new THREE.MeshStandardMaterial({ color: '#584B45', roughness: 0.86 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#2B3E52',
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.52,
    clearcoat: 1.0,
  });
  const mHead = new THREE.MeshStandardMaterial({
    color: '#FFF9E2',
    emissive: '#FFE4A0',
    emissiveIntensity: 3.0,
    roughness: 0.18,
  });
  const mTail = new THREE.MeshStandardMaterial({
    color: '#D92B2B',
    emissive: '#FF2A1F',
    emissiveIntensity: 2.2,
    roughness: 0.24,
  });
  const mAmber = new THREE.MeshStandardMaterial({
    color: '#F29B2E',
    emissive: '#FF8C1A',
    emissiveIntensity: 1.4,
    roughness: 0.26,
  });

  const addBox = (size, loc, mat, bevel = 0.025, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Dimensions (Z-up, front = -Y)
  const W = 1.84, L = 4.10;
  const wheelR = 0.34, wheelW = 0.23;
  const chassisZ = 0.24;

  // Underbody chassis & rocker skirts
  addBox([W - 0.16, L - 0.26, 0.14], [0, 0, chassisZ + 0.06], mTrim, 0.015);
  // Lower body shell (hood + doors + trunk)
  addBox([W, L - 0.12, 0.56], [0, 0, chassisZ + 0.42], mPaint, 0.045);
  // Subtle sculpted hood bulge + trunk lip
  addBox([W - 0.28, 1.18, 0.10], [0, -1.22, chassisZ + 0.72], mPaint, 0.03);
  addBox([W - 0.18, 0.78, 0.08], [0, 1.46, chassisZ + 0.71], mPaint, 0.025);

  // Front & Rear bumpers with black protective rubber strip
  addBox([W + 0.06, 0.26, 0.24], [0, -L / 2 + 0.06, chassisZ + 0.20], mPaint, 0.03);
  addBox([W + 0.09, 0.10, 0.09], [0, -L / 2 - 0.03, chassisZ + 0.20], mTrim, 0.015);
  addBox([W + 0.06, 0.26, 0.24], [0, L / 2 - 0.06, chassisZ + 0.20], mPaint, 0.03);
  addBox([W + 0.09, 0.10, 0.09], [0, L / 2 + 0.03, chassisZ + 0.20], mTrim, 0.015);

  // Wheel arches / flared fenders
  for (const sx of [-1, 1]) {
    for (const wy of [-1.26, 1.24]) {
      addBox([0.10, 0.84, 0.14], [sx * (W / 2 - 0.01), wy, chassisZ + 0.42], mTrim, 0.012);
    }
    // Side body rub strip + chrome door handles
    addBox([0.04, 2.05, 0.06], [sx * (W / 2 + 0.005), 0.02, chassisZ + 0.34], mTrim, 0.008);
    addBox([0.05, 0.16, 0.045], [sx * (W / 2 + 0.01), -0.22, chassisZ + 0.62], mChrome, 0.008);
    addBox([0.05, 0.16, 0.045], [sx * (W / 2 + 0.01), 0.56, chassisZ + 0.62], mChrome, 0.008);
    // Side mirror stalk + housing
    addBox([0.16, 0.10, 0.11], [sx * (W / 2 + 0.07), -0.62, chassisZ + 0.80], mPaint, 0.018);
  }

  // Cabin Greenhouse (Roof + Pillars + Recessed Interior + Angled Windshields)
  const cabW = W - 0.22, cabZ = chassisZ + 0.70, cabH = 0.56;
  // Roof panel
  addBox([cabW - 0.06, 1.62, 0.09], [0, 0.14, cabZ + cabH], mPaint, 0.028);
  // Interior floor, dashboard, steering wheel, seats (visible through glass!)
  addBox([cabW - 0.18, 1.85, 0.08], [0, 0.10, cabZ - 0.04], mInterior, 0.01);
  addBox([cabW - 0.22, 0.32, 0.22], [0, -0.64, cabZ + 0.10], mInterior, 0.02);
  // Steering wheel (right-hand drive Indonesian standard at +X!)
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 8, 14), mTrim);
  steer.rotation.x = PI / 2 - 0.32;
  steer.position.set(0.36, -0.44, cabZ + 0.22);
  root.add(steer);
  // Front & rear seats
  for (const sx of [-0.36, 0.36]) {
    addBox([0.44, 0.14, 0.40], [sx, -0.02, cabZ + 0.18], mSeat, 0.02);
    addBox([0.24, 0.10, 0.14], [sx, -0.01, cabZ + 0.42], mSeat, 0.02);
  }
  addBox([cabW - 0.28, 0.16, 0.38], [0, 0.72, cabZ + 0.18], mSeat, 0.02);

  // A, B, C Pillars
  for (const sx of [-1, 1]) {
    const px = sx * (cabW / 2 - 0.04);
    // Front A-pillar (sloped backward toward +Y)
    addBox([0.08, 0.09, 0.64], [px, -0.78, cabZ + 0.28], mPaint, 0.012, [-0.46, 0, 0]);
    // Center B-pillar
    addBox([0.07, 0.12, cabH], [px, 0.12, cabZ + cabH / 2], mTrim, 0.01);
    // Rear C-pillar (sloped forward toward -Y)
    addBox([0.09, 0.14, 0.64], [px, 1.04, cabZ + 0.28], mPaint, 0.012, [0.42, 0, 0]);
    // Side windows
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.62, cabH - 0.08), mGlass);
    sw.position.set(sx * (cabW / 2 - 0.045), 0.14, cabZ + cabH / 2 - 0.01);
    root.add(sw);
  }
  // Angled Front Windshield & Rear Glass
  const fWind = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.12, 0.035, 0.62), mGlass);
  fWind.position.set(0, -0.78, cabZ + 0.28);
  fWind.rotation.x = -0.46;
  root.add(fWind);

  const rWind = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.12, 0.035, 0.60), mGlass);
  rWind.position.set(0, 1.04, cabZ + 0.28);
  rWind.rotation.x = 0.42;
  root.add(rWind);

  // Front Grille, Headlights, Turn Signals & Rear Taillights + Exhaust
  addBox([0.82, 0.08, 0.22], [0, -L / 2 + 0.04, chassisZ + 0.46], mTrim, 0.012);
  for (let g = -1; g <= 1; g++) {
    addBox([0.74, 0.05, 0.025], [0, -L / 2 + 0.01, chassisZ + 0.46 + g * 0.06], mChrome, 0.004);
  }
  for (const sx of [-1, 1]) {
    // Headlights + amber corners
    addBox([0.34, 0.08, 0.17], [sx * 0.64, -L / 2 + 0.05, chassisZ + 0.49], mHead, 0.015);
    addBox([0.11, 0.09, 0.14], [sx * 0.85, -L / 2 + 0.09, chassisZ + 0.48], mAmber, 0.012);
    // Rear taillights + amber turn signal
    addBox([0.38, 0.08, 0.16], [sx * 0.64, L / 2 - 0.05, chassisZ + 0.50], mTail, 0.015);
    addBox([0.12, 0.08, 0.12], [sx * 0.85, L / 2 - 0.08, chassisZ + 0.50], mAmber, 0.012);
  }
  // Exhaust pipe (rear right)
  const exh = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), mChrome);
  exh.position.set(0.56, L / 2 + 0.02, chassisZ + 0.08);
  root.add(exh);

  // Indonesian License Plates (front -Y and rear +Y)
  const plateTex = makePlateTex(plateStr, isTaxi ? '#F2C529' : '#181B22', isTaxi ? '#14161A' : '#F4F6FA');
  const mPlate = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.42 });
  const fpGeo = new THREE.PlaneGeometry(0.46, 0.14);
  fpGeo.rotateX(PI / 2);
  const fPlate = new THREE.Mesh(fpGeo, mPlate);
  fPlate.position.set(0, -L / 2 - 0.085, chassisZ + 0.20);
  root.add(fPlate);

  const rpGeo = new THREE.PlaneGeometry(0.46, 0.14);
  rpGeo.rotateX(PI / 2);
  rpGeo.rotateZ(PI);
  const rPlate = new THREE.Mesh(rpGeo, mPlate);
  rPlate.position.set(0, L / 2 + 0.085, chassisZ + 0.28);
  root.add(rPlate);

  // Optional TAXI check stripe + glowing roof TAXI light box
  let mTaxiSign = null;
  if (isTaxi) {
    const stripeTex = makeTaxiStripeTex(paintHex);
    const mStripe = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.45 });
    for (const sx of [-1, 1]) {
      const sGeo = new THREE.PlaneGeometry(2.35, 0.22);
      sGeo.rotateX(PI / 2);
      sGeo.rotateZ(sx > 0 ? PI / 2 : -PI / 2);
      const sMesh = new THREE.Mesh(sGeo, mStripe);
      sMesh.position.set(sx * (W / 2 + 0.012), 0.04, chassisZ + 0.49);
      root.add(sMesh);
    }

    const signTex = makeTaxiSignTex();
    mTaxiSign = new THREE.MeshStandardMaterial({
      map: signTex,
      emissiveMap: signTex,
      emissive: '#FFD95A',
      emissiveIntensity: 1.65,
      roughness: 0.3,
    });
    const roofZ = cabZ + cabH + 0.045;
    addBox([0.56, 0.22, 0.05], [0, -0.10, roofZ + 0.02], mTrim, 0.01);
    addBox([0.52, 0.18, 0.18], [0, -0.10, roofZ + 0.13], mTaxiSign, 0.02);
    // Crisp front/back TAXI text planes
    const tfGeo = new THREE.PlaneGeometry(0.48, 0.16);
    tfGeo.rotateX(PI / 2);
    const tf = new THREE.Mesh(tfGeo, mTaxiSign);
    tf.position.set(0, -0.195, roofZ + 0.13);
    root.add(tf);
    const tbGeo = new THREE.PlaneGeometry(0.48, 0.16);
    tbGeo.rotateX(PI / 2);
    tbGeo.rotateZ(PI);
    const tb = new THREE.Mesh(tbGeo, mTaxiSign);
    tb.position.set(0, -0.005, roofZ + 0.13);
    root.add(tb);
  }

  // 4 Dynamic Spinning Wheels (kept outside static batching!)
  const wheels = [];
  for (const [wx, wy] of [
    [-W / 2 + 0.04, -1.26],
    [W / 2 - 0.04, -1.26],
    [-W / 2 + 0.04, 1.24],
    [W / 2 - 0.04, 1.24],
  ]) {
    const w = buildCarWheel(wheelR, wheelW, mTire, mRim, mTrim);
    w.position.set(wx, wy, wheelR);
    root.add(w);
    wheels.push(w);
  }

  batchStaticMeshes(root, wheels, `${root.name}_static_merged`);

  let headLight = null;
  if (includeLight) {
    headLight = new THREE.PointLight('#FFE2A8', 2.4, 7.5, 1.8);
    headLight.position.set(0, -L / 2 - 0.45, chassisZ + 0.52);
    root.add(headLight);
  }

  function setWheelSpin(rad) {
    for (const w of wheels) w.rotation.x = rad;
  }

  function update(t) {
    if (wheelSpinSpeed !== 0) setWheelSpin(t * wheelSpinSpeed);
  }

  function setLightsIntensity(mult = 1.0) {
    mHead.emissiveIntensity = 0.25 + 2.75 * mult;
    mTail.emissiveIntensity = 0.2 + 2.0 * mult;
    mAmber.emissiveIntensity = 0.15 + 1.25 * mult;
    if (mTaxiSign) mTaxiSign.emissiveIntensity = 0.15 + 1.5 * mult;
    if (headLight) headLight.intensity = 2.4 * mult;
  }

  return { group: root, wheels, update, setWheelSpin, setLightsIntensity, light: headLight };
}
