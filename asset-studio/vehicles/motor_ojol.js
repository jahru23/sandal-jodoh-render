// motor_ojol.js: Roblox-scale Indonesian Motor Matic / Ojol Scooter (Z-up, front = -Y, S = 0.25).
// Features: sculpted front fairing with glowing headlight, handlebars with mirrors & digital cluster,
// floorboard deck, leather seat, exhaust muffler, kickstand, Indonesian license plate, optional green
// insulated delivery box ("OJOL EXPRESS"), and 2 dynamic spinning wheels.
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

function makeDeliveryBoxTex(label = 'OJOL', sub = 'ANTAR CEPAT') {
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#15803D'; x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#22C55E'; x.fillRect(14, 14, 228, 228);
  x.strokeStyle = '#FFFDF5'; x.lineWidth = 8; x.strokeRect(22, 22, 212, 212);
  // Stylized lightning/wheel badge
  x.fillStyle = '#FFFDF5';
  x.beginPath(); x.arc(128, 92, 34, 0, PI * 2); x.fill();
  x.fillStyle = '#15803D';
  x.beginPath(); x.arc(128, 92, 16, 0, PI * 2); x.fill();
  x.fillStyle = '#FFFDF5'; x.font = '900 44px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(label, 128, 164);
  x.fillStyle = '#DCFCE7'; x.font = 'bold 20px sans-serif';
  x.fillText(sub, 128, 206);
  return toTex(c, { srgb: true, repeat: false });
}

function makeMotoPlateTex(text) {
  const c = makeCanvas(192, 80), x = c.getContext('2d');
  x.fillStyle = '#14171E'; x.fillRect(0, 0, 192, 80);
  x.strokeStyle = '#F2F5FA'; x.lineWidth = 5; x.strokeRect(5, 5, 182, 70);
  x.fillStyle = '#F2F5FA'; x.font = 'bold 28px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 96, 36);
  x.font = 'bold 12px monospace'; x.fillText('11 · 29', 96, 61);
  return toTex(c, { srgb: true, repeat: false });
}

function buildScooterWheel(r, w, mTire, mRim, mChrome) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), mTire);
  tire.rotation.z = PI / 2; tire.castShadow = tire.receiveShadow = true; g.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.62, r * 0.62, w + 0.015, 12), mRim);
  rim.rotation.z = PI / 2; g.add(rim);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.42, r * 0.42, w + 0.03, 10), mChrome);
  disc.rotation.z = PI / 2; g.add(disc);
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, r * 0.14, r * 1.15), mRim);
    sp.rotation.x = (i / 3) * PI; g.add(sp);
  }
  return g;
}

export function buildMotorOjol({
  variant = 'ojol', // 'ojol' | 'matic'
  bodyColor = null,
  includeBox = true,
  plate = 'B 4601 OJL',
  wheelSpinSpeed = 0,
  includeLight = true,
} = {}) {
  const isOjol = variant === 'ojol';
  const paintHex = bodyColor || (isOjol ? '#16A34A' : '#D93B3B');

  const root = new THREE.Group();
  root.name = isOjol ? 'motor_ojol' : 'motor_matic';

  const mPaint = new THREE.MeshPhysicalMaterial({
    color: paintHex,
    roughness: 0.34,
    metalness: 0.14,
    clearcoat: 0.65,
  });
  const mTrim = new THREE.MeshStandardMaterial({ color: '#1F232B', roughness: 0.78 });
  const mSeat = new THREE.MeshStandardMaterial({ color: '#272930', roughness: 0.86 });
  const mChrome = new THREE.MeshStandardMaterial({ color: '#D6DEE8', roughness: 0.22, metalness: 0.88 });
  const mTire = new THREE.MeshStandardMaterial({ color: '#1A1C22', roughness: 0.88 });
  const mRim = new THREE.MeshStandardMaterial({ color: '#464D59', roughness: 0.4, metalness: 0.65 });
  const mHead = new THREE.MeshStandardMaterial({
    color: '#FFF9E5',
    emissive: '#FFE5A0',
    emissiveIntensity: 3.1,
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
  const mDash = new THREE.MeshStandardMaterial({
    color: '#193242',
    emissive: '#38BDF8',
    emissiveIntensity: 1.2,
    roughness: 0.2,
  });

  const addBox = (size, loc, mat, bevel = 0.016, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const wheelR = 0.24, wheelW = 0.12;
  const frontY = -0.60, rearY = 0.56;

  // Front Fork & Fender
  for (const sx of [-0.09, 0.09]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.62, 8), mChrome);
    fork.rotation.x = PI / 2 - 0.30;
    fork.position.set(sx, frontY + 0.09, wheelR + 0.25);
    fork.castShadow = true;
    root.add(fork);
  }
  addBox([0.16, 0.34, 0.07], [0, frontY - 0.02, wheelR + 0.23], mPaint, 0.015, [0.22, 0, 0]);

  // Front Shield / Fairing (sloped sleek scooter nose)
  addBox([0.40, 0.22, 0.64], [0, -0.42, 0.64], mPaint, 0.032, [-0.26, 0, 0]);
  addBox([0.34, 0.14, 0.52], [0, -0.35, 0.60], mTrim, 0.02, [-0.26, 0, 0]);
  // Headlight + amber turn signals built into front fairing
  addBox([0.24, 0.08, 0.13], [0, -0.53, 0.68], mHead, 0.014, [-0.24, 0, 0]);
  for (const sx of [-0.16, 0.16]) {
    addBox([0.07, 0.06, 0.08], [sx, -0.51, 0.78], mAmber, 0.008, [-0.24, 0, 0]);
  }

  // Handlebar Cowl, Digital Speedometer, Grips & Mirrors
  addBox([0.34, 0.18, 0.15], [0, -0.31, 0.98], mPaint, 0.022);
  addBox([0.18, 0.08, 0.04], [0, -0.26, 1.06], mDash, 0.006, [0.35, 0, 0]);
  addBox([0.68, 0.05, 0.05], [0, -0.28, 0.98], mTrim, 0.01);
  for (const sx of [-1, 1]) {
    // Rubber grips
    const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.15, 8), mSeat);
    grip.rotation.z = PI / 2;
    grip.position.set(sx * 0.32, -0.28, 0.98);
    root.add(grip);
    // Side mirror stalk + oval head
    addBox([0.02, 0.02, 0.15], [sx * 0.22, -0.30, 1.10], mChrome, 0.003, [0, sx * 0.24, 0]);
    addBox([0.11, 0.04, 0.07], [sx * 0.27, -0.30, 1.18], mTrim, 0.01);
  }

  // Step-through Floorboard Deck + Under-seat Body Fairing
  addBox([0.40, 0.56, 0.10], [0, -0.10, 0.26], mTrim, 0.015);
  addBox([0.42, 0.78, 0.32], [0, 0.42, 0.50], mPaint, 0.035);
  // Sculpted Leather Seat (height ~0.72m — ready for Roblox R6 rider!)
  addBox([0.36, 0.72, 0.14], [0, 0.36, 0.71], mSeat, 0.032);
  // Chrome rear grab bar
  addBox([0.36, 0.18, 0.045], [0, 0.78, 0.72], mChrome, 0.01);

  // Rear Fender, Taillight, Exhaust Muffler, Shock & Side Kickstand
  addBox([0.18, 0.20, 0.16], [0, 0.82, 0.52], mTrim, 0.015, [-0.25, 0, 0]);
  addBox([0.22, 0.07, 0.10], [0, 0.83, 0.62], mTail, 0.012);
  // Right-side Exhaust Muffler
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.54, 10), mTrim);
  muffler.rotation.x = 0.22;
  muffler.position.set(0.20, 0.48, 0.30);
  muffler.castShadow = true;
  root.add(muffler);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.08, 8), mChrome);
  tip.rotation.x = 0.22;
  tip.position.set(0.20, 0.76, 0.36);
  root.add(tip);
  // Side Kickstand on left (-X) touching ground z = 0
  addBox([0.035, 0.035, 0.28], [-0.20, 0.10, 0.13], mTrim, 0.004, [0, -0.34, 0]);

  // Rear License Plate
  const plateTex = makeMotoPlateTex(plate);
  const mPlate = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.45 });
  const rpGeo = new THREE.PlaneGeometry(0.24, 0.10);
  rpGeo.rotateX(PI / 2); rpGeo.rotateZ(PI);
  const rp = new THREE.Mesh(rpGeo, mPlate);
  rp.position.set(0, 0.90, 0.44);
  root.add(rp);

  // Optional Insulated Ojol Delivery Box mounted behind seat!
  if (includeBox) {
    const boxTex = makeDeliveryBoxTex(isOjol ? 'OJOL' : 'DELIVERY', isOjol ? 'ANTAR CEPAT' : 'KURIR KOTA');
    const mBoxFace = new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.42 });
    const mBoxGreen = new THREE.MeshStandardMaterial({ color: isOjol ? '#15803D' : '#2563EB', roughness: 0.48 });
    // Rear rack base
    addBox([0.42, 0.42, 0.05], [0, 0.80, 0.76], mTrim, 0.008);
    // Thermal delivery cube
    addBox([0.48, 0.46, 0.46], [0, 0.80, 1.02], mBoxGreen, 0.025);
    addBox([0.50, 0.48, 0.06], [0, 0.80, 1.24], mTrim, 0.012); // lid trim
    // Crisp side & rear logo decals
    for (const sx of [-1, 1]) {
      const sg = new THREE.PlaneGeometry(0.40, 0.40);
      sg.rotateX(PI / 2); sg.rotateZ(sx > 0 ? PI / 2 : -PI / 2);
      const sm = new THREE.Mesh(sg, mBoxFace);
      sm.position.set(sx * 0.246, 0.80, 1.02);
      root.add(sm);
    }
    const bg = new THREE.PlaneGeometry(0.42, 0.40);
    bg.rotateX(PI / 2); bg.rotateZ(PI);
    const bm = new THREE.Mesh(bg, mBoxFace);
    bm.position.set(0, 1.036, 1.02);
    root.add(bm);
  }

  // 2 Dynamic Spinning Wheels
  const wheels = [];
  for (const wy of [frontY, rearY]) {
    const w = buildScooterWheel(wheelR, wheelW, mTire, mRim, mChrome);
    w.position.set(0, wy, wheelR);
    root.add(w);
    wheels.push(w);
  }

  batchStaticMeshes(root, wheels, `${root.name}_static_merged`);

  let headLight = null;
  if (includeLight) {
    headLight = new THREE.PointLight('#FFE8B2', 1.9, 6.2, 1.8);
    headLight.position.set(0, -0.92, 0.68);
    root.add(headLight);
  }

  function setWheelSpin(rad) {
    for (const w of wheels) w.rotation.x = rad;
  }

  function update(t) {
    if (wheelSpinSpeed !== 0) setWheelSpin(t * wheelSpinSpeed);
  }

  function setLightsIntensity(mult = 1.0) {
    mHead.emissiveIntensity = 0.25 + 2.85 * mult;
    mTail.emissiveIntensity = 0.2 + 2.0 * mult;
    mAmber.emissiveIntensity = 0.15 + 1.25 * mult;
    mDash.emissiveIntensity = 0.2 + 1.0 * mult;
    if (headLight) headLight.intensity = 1.9 * mult;
  }

  return { group: root, wheels, update, setWheelSpin, setLightsIntensity, light: headLight };
}
