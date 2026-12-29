// angkot_01.js: Iconic Indonesian Roblox Angkot Minivan (Z-up, front = -Y, S = 0.25).
// Features: classic flat-nose cab-over minivan body, turquoise paint + yellow route stripe,
// route number/destination signboards ("04 PASAR - SEKOLAH"), open side sliding-door bay showing
// facing passenger benches + driver seat, roof rack with tied cargo box, yellow public-transport
// plates, glowing headlights/taillights, and 4 dynamic spinning wheels.
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

function makeRouteBannerTex(num, text, bg = '#F4D03F', fg = '#1B2430') {
  const c = makeCanvas(512, 96), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 512, 96);
  x.fillStyle = '#D93B2B'; x.fillRect(10, 10, 88, 76);
  x.fillStyle = '#FFFDF5'; x.font = '900 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(num, 54, 50);
  x.fillStyle = fg; x.font = '800 32px sans-serif'; x.textAlign = 'left';
  x.fillText(text, 114, 50);
  return toTex(c, { srgb: true, repeat: false });
}

function makeYellowPlateTex(text) {
  const c = makeCanvas(256, 80), x = c.getContext('2d');
  x.fillStyle = '#F2C529'; x.fillRect(0, 0, 256, 80);
  x.strokeStyle = '#14161A'; x.lineWidth = 6; x.strokeRect(5, 5, 246, 70);
  x.fillStyle = '#14161A'; x.font = 'bold 34px monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 128, 36);
  x.font = 'bold 14px monospace'; x.fillText('ANGKUTAN UMUM', 128, 63);
  return toTex(c, { srgb: true, repeat: false });
}

function buildWheel(r, w, mTire, mRim, mDark) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 16), mTire);
  tire.rotation.z = PI / 2; tire.castShadow = tire.receiveShadow = true; g.add(tire);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.58, r * 0.58, w + 0.015, 12), mRim);
  rim.rotation.z = PI / 2; g.add(rim);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.22, r * 0.22, w + 0.03, 8), mDark);
  hub.rotation.z = PI / 2; g.add(hub);
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(new THREE.BoxGeometry(w + 0.022, r * 0.16, r * 1.05), mDark);
    sp.rotation.x = (i / 4) * PI; g.add(sp);
  }
  return g;
}

export function buildAngkot({
  bodyColor = '#25A4B4',
  stripeColor = '#F4D03F',
  routeNumber = '04',
  routeText = 'PASAR - SEKOLAH',
  plate = 'B 2026 ANG',
  includeRoofRack = true,
  wheelSpinSpeed = 0,
  includeLight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'angkot_01';

  const mBody = new THREE.MeshPhysicalMaterial({
    color: bodyColor,
    roughness: 0.38,
    metalness: 0.12,
    clearcoat: 0.52,
  });
  const mRoof = new THREE.MeshStandardMaterial({ color: '#F3EFE6', roughness: 0.56 });
  const mStripe = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.45 });
  const mTrim = new THREE.MeshStandardMaterial({ color: '#22262E', roughness: 0.78 });
  const mChrome = new THREE.MeshStandardMaterial({ color: '#D6DEE6', roughness: 0.24, metalness: 0.85 });
  const mTire = new THREE.MeshStandardMaterial({ color: '#1D2026', roughness: 0.88 });
  const mRim = new THREE.MeshStandardMaterial({ color: '#CFD6DE', roughness: 0.34, metalness: 0.65 });
  const mInterior = new THREE.MeshStandardMaterial({ color: '#424752', roughness: 0.85 });
  const mBench = new THREE.MeshStandardMaterial({ color: '#8C3E32', roughness: 0.78 });
  const mCardboard = new THREE.MeshStandardMaterial({ color: '#B88954', roughness: 0.86 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#2E495C',
    roughness: 0.1,
    transparent: true,
    opacity: 0.46,
    clearcoat: 1.0,
  });
  const mHead = new THREE.MeshStandardMaterial({
    color: '#FFF8DF',
    emissive: '#FFE099',
    emissiveIntensity: 3.0,
    roughness: 0.2,
  });
  const mTail = new THREE.MeshStandardMaterial({
    color: '#D62828',
    emissive: '#FF2A1F',
    emissiveIntensity: 2.1,
    roughness: 0.25,
  });
  const mAmber = new THREE.MeshStandardMaterial({
    color: '#F29B2E',
    emissive: '#FF8C1A',
    emissiveIntensity: 1.35,
    roughness: 0.26,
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
  const W = 1.72, L = 3.62;
  const wheelR = 0.31, wheelW = 0.21;
  const floorZ = 0.34;
  const beltZ = floorZ + 0.68; // window sill height
  const roofZ = floorZ + 1.40; // roof base height

  // Underbody chassis + floor deck
  addBox([W - 0.16, L - 0.24, 0.14], [0, 0, floorZ - 0.06], mTrim, 0.012);
  addBox([W - 0.10, L - 0.12, 0.08], [0, 0, floorZ + 0.03], mInterior, 0.01);

  // Front lower nose + back wall + left solid lower side + right side with open boarding bay
  addBox([W, 0.18, 0.68], [0, -L / 2 + 0.09, floorZ + 0.36], mBody, 0.03);
  addBox([W, 0.16, 0.68], [0, L / 2 - 0.08, floorZ + 0.36], mBody, 0.03);
  // Left wall (-X) full length lower panel
  addBox([0.12, L - 0.16, 0.68], [-W / 2 + 0.06, 0, floorZ + 0.36], mBody, 0.025);
  // Right wall (+X): cab door front + rear quarter panel (leaving classic open angkot entrance!)
  addBox([0.12, 1.12, 0.68], [W / 2 - 0.06, -L / 2 + 0.62, floorZ + 0.36], mBody, 0.025);
  addBox([0.12, 1.38, 0.68], [W / 2 - 0.06, L / 2 - 0.74, floorZ + 0.36], mBody, 0.025);
  // Boarding step under the open doorway on +X
  addBox([0.22, 0.96, 0.06], [W / 2 - 0.02, -0.05, floorZ - 0.06], mTrim, 0.008);

  // Iconic Yellow Beltline Stripe wrapping around lower body
  addBox([W + 0.03, 0.12, 0.14], [0, -L / 2 + 0.05, beltZ - 0.14], mStripe, 0.01);
  addBox([0.04, L - 0.20, 0.14], [-W / 2 - 0.005, 0, beltZ - 0.14], mStripe, 0.008);
  addBox([0.04, 1.06, 0.14], [W / 2 + 0.005, -L / 2 + 0.62, beltZ - 0.14], mStripe, 0.008);
  addBox([0.04, 1.30, 0.14], [W / 2 + 0.005, L / 2 - 0.74, beltZ - 0.14], mStripe, 0.008);
  addBox([W + 0.03, 0.10, 0.14], [0, L / 2 - 0.04, beltZ - 0.14], mStripe, 0.01);

  // Interior: Dashboard, Steering Wheel, Driver Seat, Facing Passenger Benches
  addBox([W - 0.24, 0.30, 0.30], [0, -L / 2 + 0.30, floorZ + 0.44], mInterior, 0.02);
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.022, 8, 14), mTrim);
  steer.rotation.x = PI / 2 - 0.55;
  steer.position.set(0.38, -L / 2 + 0.52, floorZ + 0.62);
  root.add(steer);
  // Driver + front passenger seats
  for (const sx of [-0.38, 0.38]) {
    addBox([0.42, 0.40, 0.12], [sx, -L / 2 + 0.80, floorZ + 0.28], mBench, 0.015);
    addBox([0.42, 0.12, 0.46], [sx, -L / 2 + 0.98, floorZ + 0.54], mBench, 0.015);
  }
  // Classic long facing angkot passenger benches in the rear cabin!
  addBox([0.36, 1.92, 0.12], [-W / 2 + 0.30, 0.56, floorZ + 0.28], mBench, 0.015);
  addBox([0.10, 1.92, 0.36], [-W / 2 + 0.15, 0.56, floorZ + 0.50], mBench, 0.015);
  addBox([0.36, 1.15, 0.12], [W / 2 - 0.30, 0.94, floorZ + 0.28], mBench, 0.015);
  addBox([0.10, 1.15, 0.36], [W / 2 - 0.15, 0.94, floorZ + 0.50], mBench, 0.015);

  // Upper Window Pillars & Two-Tone Cream Roof
  const winH = roofZ - beltZ;
  for (const sx of [-1, 1]) {
    const px = sx * (W / 2 - 0.06);
    // Slightly raked front A-pillar
    addBox([0.10, 0.10, winH + 0.06], [px, -L / 2 + 0.14, beltZ + winH / 2], mBody, 0.012, [-0.14, 0, 0]);
    // Mid B, C, and Rear D pillars
    addBox([0.09, 0.11, winH], [px, -L / 2 + 1.12, beltZ + winH / 2], mBody, 0.01);
    addBox([0.09, 0.11, winH], [px, 0.42, beltZ + winH / 2], mBody, 0.01);
    addBox([0.11, 0.13, winH], [px, L / 2 - 0.09, beltZ + winH / 2], mBody, 0.012);
  }
  // Upper window header rails
  addBox([W, 0.14, 0.14], [0, -L / 2 + 0.18, roofZ - 0.04], mBody, 0.015);
  addBox([W, 0.14, 0.14], [0, L / 2 - 0.10, roofZ - 0.04], mBody, 0.015);
  // Roof cap (two-tone white/cream classic Indonesian minibus roof)
  addBox([W - 0.04, L - 0.24, 0.13], [0, 0.06, roofZ + 0.06], mRoof, 0.035);

  // Windows (Front windshield, Rear window, Left full windows, Right front + rear windows)
  const fGlass = new THREE.Mesh(new THREE.BoxGeometry(W - 0.18, 0.03, winH - 0.08), mGlass);
  fGlass.position.set(0, -L / 2 + 0.14, beltZ + winH / 2 - 0.02);
  fGlass.rotation.x = -0.14;
  root.add(fGlass);

  const rGlass = new THREE.Mesh(new THREE.BoxGeometry(W - 0.22, 0.03, winH - 0.10), mGlass);
  rGlass.position.set(0, L / 2 - 0.08, beltZ + winH / 2 - 0.02);
  root.add(rGlass);

  const lGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, L - 0.42, winH - 0.10), mGlass);
  lGlass.position.set(-W / 2 + 0.055, 0.06, beltZ + winH / 2 - 0.02);
  root.add(lGlass);

  const rFrontGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.88, winH - 0.10), mGlass);
  rFrontGlass.position.set(W / 2 - 0.055, -L / 2 + 0.62, beltZ + winH / 2 - 0.02);
  root.add(rFrontGlass);
  const rRearGlass = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.24, winH - 0.10), mGlass);
  rRearGlass.position.set(W / 2 - 0.055, L / 2 - 0.72, beltZ + winH / 2 - 0.02);
  root.add(rRearGlass);

  // Front & Rear Bumpers, Grille, Twin Headlights, Taillights, Mirrors
  addBox([W + 0.08, 0.22, 0.20], [0, -L / 2 - 0.02, floorZ + 0.12], mTrim, 0.022);
  addBox([W + 0.08, 0.20, 0.20], [0, L / 2 + 0.02, floorZ + 0.12], mTrim, 0.022);
  addBox([0.84, 0.06, 0.22], [0, -L / 2 - 0.01, floorZ + 0.40], mTrim, 0.01);
  for (let i = -1; i <= 1; i++) {
    addBox([0.76, 0.04, 0.025], [0, -L / 2 - 0.035, floorZ + 0.40 + i * 0.06], mChrome, 0.004);
  }
  for (const sx of [-1, 1]) {
    addBox([0.28, 0.07, 0.18], [sx * 0.62, -L / 2 - 0.01, floorZ + 0.42], mHead, 0.015);
    addBox([0.11, 0.07, 0.10], [sx * 0.62, -L / 2 - 0.01, floorZ + 0.26], mAmber, 0.01);
    addBox([0.16, 0.07, 0.28], [sx * 0.70, L / 2 + 0.01, floorZ + 0.42], mTail, 0.014);
    addBox([0.14, 0.07, 0.10], [sx * 0.70, L / 2 + 0.01, floorZ + 0.22], mAmber, 0.01);
    // Side mirror brackets
    addBox([0.16, 0.06, 0.18], [sx * (W / 2 + 0.10), -L / 2 + 0.24, beltZ + 0.18], mTrim, 0.012);
  }

  // Route Signboards (Front brow & Left/Right side decals)
  const routeTex = makeRouteBannerTex(routeNumber, routeText, stripeColor);
  const mRoute = new THREE.MeshStandardMaterial({ map: routeTex, roughness: 0.42 });
  const fbGeo = new THREE.PlaneGeometry(1.18, 0.22);
  fbGeo.rotateX(PI / 2);
  const fb = new THREE.Mesh(fbGeo, mRoute);
  fb.position.set(0, -L / 2 + 0.055, roofZ - 0.02);
  root.add(fb);

  const sideGeoL = new THREE.PlaneGeometry(1.42, 0.24);
  sideGeoL.rotateX(PI / 2); sideGeoL.rotateZ(-PI / 2);
  const sideL = new THREE.Mesh(sideGeoL, mRoute);
  sideL.position.set(-W / 2 - 0.015, 0.15, floorZ + 0.28);
  root.add(sideL);

  const sideGeoR = new THREE.PlaneGeometry(1.18, 0.22);
  sideGeoR.rotateX(PI / 2); sideGeoR.rotateZ(PI / 2);
  const sideR = new THREE.Mesh(sideGeoR, mRoute);
  sideR.position.set(W / 2 + 0.015, L / 2 - 0.76, floorZ + 0.28);
  root.add(sideR);

  // Yellow Public-Transport License Plates
  const plateTex = makeYellowPlateTex(plate);
  const mPlate = new THREE.MeshStandardMaterial({ map: plateTex, roughness: 0.42 });
  const fpGeo = new THREE.PlaneGeometry(0.44, 0.13);
  fpGeo.rotateX(PI / 2);
  const fp = new THREE.Mesh(fpGeo, mPlate);
  fp.position.set(0, -L / 2 - 0.135, floorZ + 0.12);
  root.add(fp);

  const rpGeo = new THREE.PlaneGeometry(0.44, 0.13);
  rpGeo.rotateX(PI / 2); rpGeo.rotateZ(PI);
  const rp = new THREE.Mesh(rpGeo, mPlate);
  rp.position.set(0, L / 2 + 0.125, floorZ + 0.26);
  root.add(rp);

  // Optional Roof Luggage Rack + Tied Cardboard Box
  if (includeRoofRack) {
    const rackZ = roofZ + 0.16;
    for (const sx of [-0.62, 0.62]) {
      addBox([0.04, 1.85, 0.04], [sx, 0.36, rackZ + 0.07], mChrome, 0.005);
      for (const py of [-0.45, 0.36, 1.18]) {
        addBox([0.04, 0.04, 0.12], [sx, py, rackZ], mTrim, 0.004);
      }
    }
    for (const py of [-0.54, 0.02, 0.62, 1.26]) {
      addBox([1.28, 0.04, 0.04], [0, py, rackZ + 0.03], mChrome, 0.005);
    }
    // Tied delivery box on roof rack
    addBox([0.74, 0.68, 0.38], [0.08, 0.48, rackZ + 0.24], mCardboard, 0.018);
    addBox([0.78, 0.05, 0.40], [0.08, 0.48, rackZ + 0.24], mTrim, 0.004);
  }

  // 4 Dynamic Spinning Wheels
  const wheels = [];
  for (const [wx, wy] of [
    [-W / 2 + 0.05, -1.04],
    [W / 2 - 0.05, -1.04],
    [-W / 2 + 0.05, 1.06],
    [W / 2 - 0.05, 1.06],
  ]) {
    const w = buildWheel(wheelR, wheelW, mTire, mRim, mTrim);
    w.position.set(wx, wy, wheelR);
    root.add(w);
    wheels.push(w);
  }

  batchStaticMeshes(root, wheels, 'angkot_01_static_merged');

  let headLight = null;
  if (includeLight) {
    headLight = new THREE.PointLight('#FFE2A8', 2.4, 7.5, 1.8);
    headLight.position.set(0, -L / 2 - 0.45, floorZ + 0.46);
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
    mTail.emissiveIntensity = 0.2 + 1.9 * mult;
    mAmber.emissiveIntensity = 0.15 + 1.2 * mult;
    if (headLight) headLight.intensity = 2.4 * mult;
  }

  return { group: root, wheels, update, setWheelSpin, setLightsIntensity, light: headLight };
}
