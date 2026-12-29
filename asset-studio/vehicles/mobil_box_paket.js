// mobil_box_paket.js: Roblox-scale Cargo Delivery Box Truck (Z-up, front = -Y, S = 0.25).
// Features: cab-over forward truck cabin with aerodynamic roof fairing, recessed windshield with
// wipers & interior seats/steering, tall corrugated cargo box with crisp "PAKET KILAT" side decals,
// rear roll-up shutter door, amber clearance lights, headlights/taillights, and 4 dynamic wheels.
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

function makeCargoSideTex(brand, tagline, accentHex) {
  const c = makeCanvas(512, 256), x = c.getContext('2d');
  x.fillStyle = '#F4F1EA'; x.fillRect(0, 0, 512, 256);
  // Subtle vertical corrugated aluminum panel ribs
  x.fillStyle = 'rgba(0,0,0,0.045)';
  for (let i = 0; i < 512; i += 24) x.fillRect(i, 0, 6, 256);
  // Dynamic diagonal speed stripe along bottom
  x.fillStyle = accentHex;
  x.fillRect(0, 192, 512, 42);
  x.fillStyle = '#1E293B';
  x.fillRect(0, 234, 512, 14);
  // Stylized parcel box icon on left
  x.fillStyle = accentHex;
  x.fillRect(28, 44, 96, 96);
  x.strokeStyle = '#FFF9EE'; x.lineWidth = 6;
  x.strokeRect(36, 52, 80, 80);
  x.fillStyle = '#FFE07A';
  x.fillRect(66, 52, 20, 42);
  // Brand text
  x.fillStyle = '#1E293B'; x.font = '900 48px sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillText(brand, 144, 86);
  x.fillStyle = accentHex; x.font = '800 24px sans-serif';
  x.fillText(tagline, 146, 134);
  x.fillStyle = '#FFFDF8'; x.font = 'bold 20px sans-serif';
  x.fillText('EXPRESS LOGISTIK KOTA ROBLOX', 28, 213);
  return toTex(c, { srgb: true, repeat: false });
}

function makeShutterTex() {
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#D9DDE4'; x.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    x.fillStyle = '#BCC3CE'; x.fillRect(0, y, 256, 3);
    x.fillStyle = '#ECEFF4'; x.fillRect(0, y + 3, 256, 2);
  }
  x.strokeStyle = '#687182'; x.lineWidth = 8; x.strokeRect(4, 4, 248, 248);
  return toTex(c, { srgb: true, repeat: false });
}

function makeTruckPlateTex(text) {
  const c = makeCanvas(256, 80), x = c.getContext('2d');
  x.fillStyle = '#F2C529'; x.fillRect(0, 0, 256, 80);
  x.strokeStyle = '#14161A'; x.lineWidth = 6; x.strokeRect(5, 5, 246, 70);
  x.fillStyle = '#14161A'; x.font = 'bold 34px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 128, 36);
  x.font = 'bold 14px monospace'; x.fillText('LOGISTIK', 128, 63);
  return toTex(c, { srgb: true, repeat: false });
}

function buildTruckWheel(r, w, mTire, mRim, mDark) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 18), mTire);
  tire.rotation.z = PI / 2; tire.castShadow = tire.receiveShadow = true; g.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.56, r * 0.56, w + 0.02, 14), mRim);
  rim.rotation.z = PI / 2; g.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.24, w + 0.04, 10), mDark);
  hub.rotation.z = PI / 2; g.add(hub);
  for (let i = 0; i < 6; i++) {
    const lug = new THREE.Mesh(new THREE.BoxGeometry(w + 0.032, 0.045, 0.045), mDark);
    const a = (i / 6) * PI * 2;
    lug.position.set(0, Math.cos(a) * r * 0.38, Math.sin(a) * r * 0.38);
    g.add(lug);
  }
  return g;
}

export function buildMobilBoxPaket({
  cabColor = '#E65C2E',
  boxColor = '#F4F1EA',
  brand = 'PAKET KILAT',
  tagline = 'KIRIM CEPAT • AMAN',
  plate = 'B 8821 PKT',
  wheelSpinSpeed = 0,
  includeLight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'mobil_box_paket';

  const mCab = new THREE.MeshPhysicalMaterial({
    color: cabColor,
    roughness: 0.36,
    metalness: 0.14,
    clearcoat: 0.55,
  });
  const mBox = new THREE.MeshStandardMaterial({ color: boxColor, roughness: 0.52, metalness: 0.18 });
  const mAlum = new THREE.MeshStandardMaterial({ color: '#C6CDD6', roughness: 0.34, metalness: 0.72 });
  const mTrim = new THREE.MeshStandardMaterial({ color: '#22262E', roughness: 0.8 });
  const mTire = new THREE.MeshStandardMaterial({ color: '#1B1E24', roughness: 0.9 });
  const mRim = new THREE.MeshStandardMaterial({ color: '#D2D8E0', roughness: 0.32, metalness: 0.75 });
  const mInterior = new THREE.MeshStandardMaterial({ color: '#393E48', roughness: 0.84 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#2B3E52',
    roughness: 0.08,
    transparent: true,
    opacity: 0.5,
    clearcoat: 1.0,
  });
  const mHead = new THREE.MeshStandardMaterial({
    color: '#FFF9E2',
    emissive: '#FFE4A0',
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
    emissive: '#FF9424',
    emissiveIntensity: 1.8,
    roughness: 0.24,
  });

  const addBox = (size, loc, mat, bevel = 0.022, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Dimensions (Z-up, front = -Y)
  const cabW = 1.86, boxW = 2.02, L = 4.92;
  const wheelR = 0.38, wheelW = 0.26;
  const chassisZ = 0.42;

  // Heavy Steel Ladder Chassis Frame + Side Under-run Guard Rails
  addBox([1.28, L - 0.32, 0.20], [0, 0.05, chassisZ + 0.06], mTrim, 0.015);
  for (const sx of [-1, 1]) {
    addBox([0.06, 1.48, 0.16], [sx * (boxW / 2 - 0.08), 0.12, chassisZ - 0.04], mAlum, 0.008);
    // Mudflaps behind rear wheels
    addBox([0.28, 0.04, 0.28], [sx * (cabW / 2 - 0.10), 1.92, 0.24], mTrim, 0.004);
  }

  // ---- Forward Cab-Over Truck Cabin (y = -2.42 .. -0.96) ----
  const cabY = -1.68;
  const cabBaseZ = chassisZ + 0.14;
  // Lower cab body
  addBox([cabW, 1.46, 0.72], [0, cabY, cabBaseZ + 0.36], mCab, 0.035);
  // Interior dashboard + seats + steering wheel
  addBox([cabW - 0.24, 0.32, 0.32], [0, cabY - 0.48, cabBaseZ + 0.62], mInterior, 0.015);
  for (const sx of [-0.42, 0.42]) {
    addBox([0.44, 0.36, 0.48], [sx, cabY + 0.12, cabBaseZ + 0.68], mInterior, 0.02);
  }
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.024, 8, 14), mTrim);
  steer.rotation.x = PI / 2 - 0.5;
  steer.position.set(0.42, cabY - 0.22, cabBaseZ + 0.88);
  root.add(steer);

  // Upper cab greenhouse (pillars + roof + aerodynamic wind deflector)
  const cabWinZ = cabBaseZ + 0.72, cabWinH = 0.70;
  for (const sx of [-1, 1]) {
    const px = sx * (cabW / 2 - 0.07);
    addBox([0.11, 0.11, cabWinH + 0.04], [px, cabY - 0.64, cabWinZ + cabWinH / 2], mCab, 0.012, [-0.12, 0, 0]);
    addBox([0.11, 0.14, cabWinH], [px, cabY + 0.62, cabWinZ + cabWinH / 2], mCab, 0.012);
    // Side window glass
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.08, cabWinH - 0.10), mGlass);
    sw.position.set(sx * (cabW / 2 - 0.06), cabY, cabWinZ + cabWinH / 2 - 0.02);
    root.add(sw);
    // Twin-arm truck side mirrors
    addBox([0.16, 0.04, 0.04], [sx * (cabW / 2 + 0.08), cabY - 0.56, cabWinZ + 0.46], mTrim, 0.004);
    addBox([0.16, 0.04, 0.04], [sx * (cabW / 2 + 0.08), cabY - 0.56, cabWinZ + 0.16], mTrim, 0.004);
    addBox([0.07, 0.10, 0.34], [sx * (cabW / 2 + 0.16), cabY - 0.56, cabWinZ + 0.31], mTrim, 0.01);
  }
  // Cab back wall & roof
  addBox([cabW - 0.08, 0.12, cabWinH], [0, cabY + 0.66, cabWinZ + cabWinH / 2], mCab, 0.015);
  addBox([cabW, 1.42, 0.12], [0, cabY + 0.02, cabWinZ + cabWinH + 0.05], mCab, 0.03);
  // Windshield + wipers
  const fWind = new THREE.Mesh(new THREE.BoxGeometry(cabW - 0.20, 0.035, cabWinH - 0.08), mGlass);
  fWind.position.set(0, cabY - 0.65, cabWinZ + cabWinH / 2 - 0.02);
  fWind.rotation.x = -0.12;
  root.add(fWind);
  for (const wx of [-0.36, 0.24]) {
    addBox([0.46, 0.03, 0.025], [wx, cabY - 0.72, cabWinZ + 0.08], mTrim, 0.003, [0, 0.18, 0]);
  }
  // Aerodynamic roof spoiler / wind deflector bridging cab to tall cargo box
  addBox([cabW - 0.18, 0.96, 0.36], [0, cabY + 0.26, cabWinZ + cabWinH + 0.24], mCab, 0.03, [0.36, 0, 0]);

  // Heavy Front Bumper, Grille, Headlights & License Plate
  addBox([cabW + 0.10, 0.24, 0.26], [0, -L / 2 + 0.04, chassisZ + 0.08], mTrim, 0.02);
  addBox([1.12, 0.08, 0.32], [0, -L / 2 + 0.06, cabBaseZ + 0.42], mTrim, 0.012);
  for (let i = -1; i <= 1; i++) {
    addBox([1.02, 0.05, 0.03], [0, -L / 2 + 0.02, cabBaseZ + 0.42 + i * 0.08], mAlum, 0.004);
  }
  for (const sx of [-1, 1]) {
    addBox([0.28, 0.08, 0.16], [sx * 0.68, -L / 2 + 0.02, chassisZ + 0.12], mHead, 0.014);
    addBox([0.12, 0.08, 0.12], [sx * 0.82, -L / 2 + 0.06, cabBaseZ + 0.42], mAmber, 0.01);
  }

  // ---- Tall Corrugated Aluminum Cargo Box (y = -0.82 .. +2.44) ----
  const boxL = 3.26, boxH = 1.84;
  const boxY = 0.81;
  const boxZ = chassisZ + 0.18 + boxH / 2;
  addBox([boxW, boxL, boxH], [0, boxY, boxZ], mBox, 0.025);
  // Aluminum perimeter edge framing rails
  for (const sx of [-1, 1]) {
    addBox([0.07, boxL + 0.04, 0.07], [sx * (boxW / 2), boxY, chassisZ + 0.20], mAlum, 0.006);
    addBox([0.07, boxL + 0.04, 0.07], [sx * (boxW / 2), boxY, chassisZ + 0.18 + boxH], mAlum, 0.006);
    // Top amber clearance marker lights (front & rear)
    addBox([0.09, 0.08, 0.07], [sx * (boxW / 2 - 0.14), boxY - boxL / 2 - 0.02, chassisZ + 0.18 + boxH - 0.10], mAmber, 0.008);
    addBox([0.09, 0.08, 0.07], [sx * (boxW / 2 - 0.14), boxY + boxL / 2 + 0.02, chassisZ + 0.18 + boxH - 0.10], mTail, 0.008);
  }

  // Crisp "PAKET KILAT" Side Branding Decals (Left -X and Right +X)
  const sideTex = makeCargoSideTex(brand, tagline, cabColor);
  const mSideDecal = new THREE.MeshStandardMaterial({ map: sideTex, roughness: 0.46 });
  for (const sx of [-1, 1]) {
    const sg = new THREE.PlaneGeometry(boxL - 0.16, boxH - 0.18);
    sg.rotateX(PI / 2); sg.rotateZ(sx > 0 ? PI / 2 : -PI / 2);
    const sm = new THREE.Mesh(sg, mSideDecal);
    sm.position.set(sx * (boxW / 2 + 0.012), boxY, boxZ);
    root.add(sm);
  }

  // Rear Roll-Up Shutter Door, Chrome Locking Bar, Step Bumper & Taillights
  const shutterTex = makeShutterTex();
  const mShutter = new THREE.MeshStandardMaterial({ map: shutterTex, roughness: 0.48, metalness: 0.35 });
  const shGeo = new THREE.PlaneGeometry(boxW - 0.28, boxH - 0.24);
  shGeo.rotateX(PI / 2); shGeo.rotateZ(PI);
  const sh = new THREE.Mesh(shGeo, mShutter);
  sh.position.set(0, boxY + boxL / 2 + 0.012, boxZ);
  root.add(sh);
  // Chrome lock handle
  addBox([0.34, 0.06, 0.05], [0, boxY + boxL / 2 + 0.03, chassisZ + 0.42], mAlum, 0.008);
  // Rear step bumper + taillights
  addBox([boxW - 0.06, 0.22, 0.16], [0, boxY + boxL / 2 + 0.04, chassisZ + 0.04], mTrim, 0.015);
  for (const sx of [-1, 1]) {
    addBox([0.34, 0.08, 0.14], [sx * 0.70, boxY + boxL / 2 + 0.08, chassisZ + 0.05], mTail, 0.012);
    addBox([0.12, 0.08, 0.12], [sx * 0.44, boxY + boxL / 2 + 0.08, chassisZ + 0.05], mAmber, 0.01);
  }

  // Yellow Commercial Plates
  const plateTex = makeTruckPlateTex(plate);
  const mPlate = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.42 });
  const fpGeo = new THREE.PlaneGeometry(0.46, 0.14);
  fpGeo.rotateX(PI / 2);
  const fp = new THREE.Mesh(fpGeo, mPlate);
  fp.position.set(0, -L / 2 - 0.085, chassisZ + 0.08);
  root.add(fp);

  const rpGeo = new THREE.PlaneGeometry(0.46, 0.14);
  rpGeo.rotateX(PI / 2); rpGeo.rotateZ(PI);
  const rp = new THREE.Mesh(rpGeo, mPlate);
  rp.position.set(0, boxY + boxL / 2 + 0.155, chassisZ + 0.04);
  root.add(rp);

  // 4 Heavy-Duty Dynamic Spinning Wheels
  const wheels = [];
  for (const [wx, wy] of [
    [-cabW / 2 + 0.08, -1.42],
    [cabW / 2 - 0.08, -1.42],
    [-cabW / 2 + 0.08, 1.38],
    [cabW / 2 - 0.08, 1.38],
  ]) {
    const w = buildTruckWheel(wheelR, wheelW, mTire, mRim, mTrim);
    w.position.set(wx, wy, wheelR);
    root.add(w);
    wheels.push(w);
  }

  batchStaticMeshes(root, wheels, 'mobil_box_paket_static_merged');

  let headLight = null;
  if (includeLight) {
    headLight = new THREE.PointLight('#FFE2A8', 2.6, 8.2, 1.8);
    headLight.position.set(0, -L / 2 - 0.45, chassisZ + 0.36);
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
    mAmber.emissiveIntensity = 0.2 + 1.6 * mult;
    if (headLight) headLight.intensity = 2.6 * mult;
  }

  return { group: root, wheels, update, setWheelSpin, setLightsIntensity, light: headLight };
}
