// urban_props.js: Detailed Roblox-scale street props (Z-up, S = 0.25 -> avatar ~1.35m):
// Fire hydrant, slatted trash bin, park bench, glass bus stop shelter with backlit map,
// road signs (STOP / HATI-HATI / ZEBRA), traffic cone, and hazard road barrier.
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

// ---------------------------------------------------------------------------
// 1. Iconic Red Fire Hydrant (Hidran Air — classic chunky Roblox silhouette)
// ---------------------------------------------------------------------------
export function buildFireHydrant({ color = '#D8342A', capColor = '#DFE3EA' } = {}) {
  const root = new THREE.Group();
  root.name = 'fire_hydrant';

  const mRed = new THREE.MeshStandardMaterial({ color, roughness: 0.38, metalness: 0.25 });
  const mCap = new THREE.MeshStandardMaterial({ color: capColor, roughness: 0.35, metalness: 0.65 });

  const cyl = (rt, rb, h, z, mat, segs = 14) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segs), mat);
    m.rotation.x = PI / 2;
    m.position.z = z;
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Bolted base flange + main barrel + upper flange + dome bonnet + pentagonal nut
  cyl(0.2, 0.23, 0.09, 0.045, mRed, 12);
  cyl(0.145, 0.155, 0.56, 0.36, mRed, 14);
  cyl(0.185, 0.185, 0.06, 0.65, mRed, 12);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 10, 0, PI * 2, 0, PI / 2), mRed);
  dome.rotation.x = PI / 2;
  dome.position.z = 0.67;
  dome.castShadow = true;
  root.add(dome);
  cyl(0.055, 0.06, 0.08, 0.84, mCap, 5);

  // Bolt heads around lower & upper flanges
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    for (const [r, z] of [[0.18, 0.095], [0.165, 0.685]]) {
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.025, 6), mCap);
      bolt.rotation.x = PI / 2;
      bolt.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
      root.add(bolt);
    }
  }

  // Left & Right side hose nozzles + front steamer nozzle
  for (const sx of [-1, 1]) {
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.065, 0.14, 10), mRed);
    noz.rotation.z = PI / 2;
    noz.position.set(sx * 0.16, 0, 0.46);
    noz.castShadow = true;
    root.add(noz);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 6), mCap);
    cap.rotation.z = PI / 2;
    cap.position.set(sx * 0.24, 0, 0.46);
    root.add(cap);
  }
  const frontNoz = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.078, 0.13, 12), mRed);
  frontNoz.position.set(0, -0.16, 0.44);
  frontNoz.castShadow = true;
  root.add(frontNoz);
  const frontCap = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.04, 6), mCap);
  frontCap.position.set(0, -0.23, 0.44);
  root.add(frontCap);

  batchStaticMeshes(root, [], 'fire_hydrant_merged');
  return { group: root };
}

// ---------------------------------------------------------------------------
// 2. Public Street Trash Bin (Slatted wood/metal + pitched hood + recycle icon)
// ---------------------------------------------------------------------------
export function buildTrashBin({ accentColor = '#2E7D5A' } = {}) {
  const root = new THREE.Group();
  root.name = 'trash_bin';

  const mMetal = new THREE.MeshStandardMaterial({ color: '#333942', roughness: 0.45, metalness: 0.65 });
  const mWood = new THREE.MeshStandardMaterial({ color: '#9E6B3E', roughness: 0.72 });
  const mAccent = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.25 });

  // Base pedestal & 4 corner steel posts
  const base = new THREE.Mesh(boxGeo(0.56, 0.56, 0.08, 0.01), mMetal);
  base.position.z = 0.04; base.castShadow = base.receiveShadow = true; root.add(base);
  // Inner dark liner bin
  const inner = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.72), mMetal);
  inner.position.z = 0.44; inner.castShadow = true; root.add(inner);

  // Decorative wooden vertical slats around all 4 sides
  for (let i = -1; i <= 1; i++) {
    const off = i * 0.15;
    for (const s of [-1, 1]) {
      const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.035, 0.66), mWood);
      s1.position.set(off, s * 0.255, 0.43); s1.castShadow = true; root.add(s1);
      const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.11, 0.66), mWood);
      s2.position.set(s * 0.255, off, 0.43); s2.castShadow = true; root.add(s2);
    }
  }
  // Hooded lid with front/back drop slot
  for (const sx of [-0.24, 0.24]) {
    for (const sy of [-0.24, 0.24]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.22), mMetal);
      p.position.set(sx, sy, 0.89); root.add(p);
    }
  }
  const lid = new THREE.Mesh(boxGeo(0.6, 0.6, 0.1, 0.02), mAccent);
  lid.position.z = 1.02; lid.castShadow = true; root.add(lid);

  batchStaticMeshes(root, [], 'trash_bin_merged');
  return { group: root };
}

// ---------------------------------------------------------------------------
// 3. Classic Park Bench (Curved cast-iron legs + warm wooden slats, faces -Y)
// ---------------------------------------------------------------------------
export function buildParkBench({ length = 1.72, woodColor = '#A56A3B' } = {}) {
  const root = new THREE.Group();
  root.name = 'park_bench';

  const mIron = new THREE.MeshStandardMaterial({ color: '#2B3038', roughness: 0.42, metalness: 0.7 });
  const mWood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.7 });

  // 3 Seat planks + 3 Backrest planks (sized for 1.35m Roblox avatar)
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(boxGeo(length, 0.13, 0.042, 0.008), mWood);
    p.position.set(0, -0.17 + i * 0.155, 0.4);
    p.castShadow = p.receiveShadow = true;
    root.add(p);
  }
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(boxGeo(length, 0.042, 0.125, 0.008), mWood);
    p.position.set(0, 0.22 + i * 0.025, 0.56 + i * 0.145);
    p.rotation.x = 0.18;
    p.castShadow = p.receiveShadow = true;
    root.add(p);
  }

  // Left & Right Cast-iron frames + curved armrests
  for (const sx of [-length * 0.42, length * 0.42]) {
    const fLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.42), mIron);
    fLeg.position.set(sx, -0.2, 0.21); fLeg.castShadow = true; root.add(fLeg);
    const bLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.88), mIron);
    bLeg.position.set(sx, 0.22, 0.44); bLeg.rotation.x = 0.1; bLeg.castShadow = true; root.add(bLeg);
    const seatBar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.5, 0.055), mIron);
    seatBar.position.set(sx, 0.01, 0.37); root.add(seatBar);
    const arm = new THREE.Mesh(boxGeo(0.07, 0.48, 0.045, 0.01), mIron);
    arm.position.set(sx, 0.0, 0.58); arm.castShadow = true; root.add(arm);
    const armPost = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.22), mIron);
    armPost.position.set(sx, -0.2, 0.48); root.add(armPost);
  }

  batchStaticMeshes(root, [], 'park_bench_merged');
  return { group: root };
}

// ---------------------------------------------------------------------------
// 4. Glass & Steel Bus Stop Shelter (Halte — backlit route map + bench + roof)
// ---------------------------------------------------------------------------
export function buildBusStop({ accentColor = '#2E6FA8', includeLight = true } = {}) {
  const root = new THREE.Group();
  root.name = 'bus_stop_shelter';

  const mSteel = new THREE.MeshStandardMaterial({ color: '#353D47', roughness: 0.4, metalness: 0.68 });
  const mAccent = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45, metalness: 0.2 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#B6D4E8',
    roughness: 0.08,
    metalness: 0.05,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
  });

  // Backlit City Route Map Lightbox Texture
  const mapTex = (() => {
    const c = makeCanvas(256, 384), x = c.getContext('2d');
    x.fillStyle = '#FFF9EA'; x.fillRect(0, 0, 256, 384);
    x.fillStyle = accentColor; x.fillRect(0, 0, 256, 66);
    x.fillStyle = '#FFFFFF'; x.font = 'bold 28px sans-serif'; x.textAlign = 'center';
    x.fillText('HALTE KOTA', 128, 43);
    // Stylized transit lines
    const lines = [
      ['#E0463A', [[38, 110], [115, 165], [218, 165]]],
      ['#2E8B57', [[42, 260], [115, 165], [160, 295], [220, 295]]],
      ['#F0A629', [[128, 95], [128, 330]]],
    ];
    x.lineWidth = 10; x.lineCap = 'round'; x.lineJoin = 'round';
    for (const [col, pts] of lines) {
      x.strokeStyle = col;
      x.beginPath();
      pts.forEach(([px, py], i) => (i === 0 ? x.moveTo(px, py) : x.lineTo(px, py)));
      x.stroke();
      for (const [px, py] of pts) {
        x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(px, py, 9, 0, PI * 2); x.fill();
        x.strokeStyle = col; x.lineWidth = 4; x.stroke(); x.lineWidth = 10;
      }
    }
    return toTex(c, { srgb: true, repeat: false });
  })();

  const mMapGlow = new THREE.MeshStandardMaterial({
    map: mapTex,
    emissive: '#FFE8BA',
    emissiveMap: mapTex,
    emissiveIntensity: 0.95,
    roughness: 0.35,
  });

  const W = 3.2, D = 1.4, H = 2.45;
  // Base concrete curb pad
  const pad = new THREE.Mesh(boxGeo(W + 0.3, D + 0.3, 0.08, 0.01), new THREE.MeshStandardMaterial({ color: '#C6C0B6', roughness: 0.88 }));
  pad.position.z = 0.04; pad.receiveShadow = true; root.add(pad);

  // 4 Steel corner pillars + center back pillar
  for (const [px, py] of [[-W / 2, D / 2], [0, D / 2], [W / 2, D / 2], [-W / 2, -D / 2 + 0.2], [W / 2, -D / 2 + 0.2]]) {
    const p = new THREE.Mesh(boxGeo(0.09, 0.09, H, 0.01), mSteel);
    p.position.set(px, py, 0.08 + H / 2); p.castShadow = true; root.add(p);
  }
  // Curved-style pitched cantilevered roof + accent fascia band
  const roof = new THREE.Mesh(boxGeo(W + 0.45, D + 0.55, 0.11, 0.02), mSteel);
  roof.position.set(0, -0.05, H + 0.14); roof.rotation.x = 0.08; roof.castShadow = roof.receiveShadow = true; root.add(roof);
  const fascia = new THREE.Mesh(boxGeo(W + 0.48, 0.06, 0.14, 0.01), mAccent);
  fascia.position.set(0, -D / 2 - 0.3, H + 0.1); root.add(fascia);

  // Glass back wall + left side panel
  const backG = new THREE.Mesh(new THREE.BoxGeometry(W - 0.12, 0.03, H - 0.32), mGlass);
  backG.position.set(0, D / 2, 0.24 + (H - 0.32) / 2); root.add(backG);
  const leftG = new THREE.Mesh(new THREE.BoxGeometry(0.03, D - 0.26, H - 0.32), mGlass);
  leftG.position.set(-W / 2, 0.08, 0.24 + (H - 0.32) / 2); root.add(leftG);

  // Right-side backlit city map lightbox!
  const lbox = new THREE.Mesh(boxGeo(0.14, D - 0.18, H - 0.24, 0.015), mSteel);
  lbox.position.set(W / 2, 0.08, 0.2 + (H - 0.24) / 2); lbox.castShadow = true; root.add(lbox);
  const mPlaneG = new THREE.PlaneGeometry(D - 0.34, H - 0.46);
  mPlaneG.rotateX(PI / 2);
  mPlaneG.rotateZ(-PI / 2);
  const mFaceL = new THREE.Mesh(mPlaneG, mMapGlow);
  mFaceL.position.set(W / 2 - 0.075, 0.08, 0.2 + (H - 0.24) / 2);
  root.add(mFaceL);
  const mFaceR = new THREE.Mesh(mPlaneG.clone().rotateZ(PI), mMapGlow);
  mFaceR.position.set(W / 2 + 0.075, 0.08, 0.2 + (H - 0.24) / 2);
  root.add(mFaceR);

  // Built-in wooden shelter bench
  const bench = buildParkBench({ length: 1.95 });
  bench.group.position.set(-0.32, 0.22, 0.08);
  root.add(bench.group);

  // Overhead warm ceiling strip light
  const ledMat = new THREE.MeshStandardMaterial({ color: '#FFF5D8', emissive: '#FFCC78', emissiveIntensity: 2.4 });
  const led = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.03), ledMat);
  led.position.set(-0.15, 0.0, H + 0.06);
  root.add(led);

  batchStaticMeshes(root, [], 'bus_stop_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFC068', 3.6, 8, 1.85);
    pl.position.set(-0.15, -0.05, H - 0.12);
    root.add(pl);
  }

  function setLightsIntensity(mult = 1.0) {
    mMapGlow.emissiveIntensity = 0.2 + 0.85 * mult;
    ledMat.emissiveIntensity = 0.2 + 2.2 * mult;
    if (pl) pl.intensity = 3.6 * mult;
  }

  return { group: root, setLightsIntensity, light: pl };
}

// ---------------------------------------------------------------------------
// 5. Road Signs (STOP / HATI-HATI / PARKIR)
// ---------------------------------------------------------------------------
export function buildRoadSign({ kind = 'stop', height = 2.35 } = {}) {
  const root = new THREE.Group();
  root.name = `road_sign_${kind}`;

  const mPole = new THREE.MeshStandardMaterial({ color: '#8A939E', roughness: 0.42, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, height, 8), mPole);
  pole.rotation.x = PI / 2; pole.position.z = height / 2; pole.castShadow = true; root.add(pole);

  const c = makeCanvas(256, 256), x = c.getContext('2d');
  if (kind === 'stop') {
    x.fillStyle = '#D92E27'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#FFFFFF'; x.lineWidth = 14; x.strokeRect(14, 14, 228, 228);
    x.fillStyle = '#FFFFFF'; x.font = 'bold 74px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('STOP', 128, 132);
  } else if (kind === 'warn') {
    x.fillStyle = '#F2B829'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#1E1F24'; x.lineWidth = 16; x.strokeRect(14, 14, 228, 228);
    x.fillStyle = '#1E1F24'; x.font = 'bold 138px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('!', 128, 134);
  } else {
    x.fillStyle = '#1D62B8'; x.fillRect(0, 0, 256, 256);
    x.strokeStyle = '#FFFFFF'; x.lineWidth = 14; x.strokeRect(14, 14, 228, 228);
    x.fillStyle = '#FFFFFF'; x.font = 'bold 140px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText('P', 128, 136);
  }
  const tex = toTex(c, { srgb: true, repeat: false });
  const mFace = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.1 });

  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.03, 0.62), mPole);
  plate.position.set(0, -0.04, height - 0.16);
  if (kind === 'warn') plate.rotation.y = PI / 4;
  plate.castShadow = true;
  root.add(plate);

  const faceG = new THREE.PlaneGeometry(0.6, 0.6);
  faceG.rotateX(PI / 2);
  const face = new THREE.Mesh(faceG, mFace);
  face.position.set(0, -0.06, height - 0.16);
  if (kind === 'warn') face.rotation.y = PI / 4;
  root.add(face);

  batchStaticMeshes(root, [], `road_sign_${kind}_merged`);
  return { group: root };
}

// ---------------------------------------------------------------------------
// 6. Traffic Cone & Striped Hazard Road Barrier (with blinking amber beacon!)
// ---------------------------------------------------------------------------
export function buildTrafficCone() {
  const root = new THREE.Group();
  root.name = 'traffic_cone';

  const mOrange = new THREE.MeshStandardMaterial({ color: '#F06424', roughness: 0.45 });
  const mReflect = new THREE.MeshStandardMaterial({ color: '#F8F9FA', emissive: '#FFE8CC', emissiveIntensity: 0.25, roughness: 0.3 });
  const mBase = new THREE.MeshStandardMaterial({ color: '#262930', roughness: 0.85 });

  const base = new THREE.Mesh(boxGeo(0.34, 0.34, 0.045, 0.01), mBase);
  base.position.z = 0.022; base.castShadow = true; root.add(base);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.56, 12), mOrange);
  cone.rotation.x = PI / 2; cone.position.z = 0.32; cone.castShadow = true; root.add(cone);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.095, 0.13, 12), mReflect);
  band.rotation.x = PI / 2; band.position.z = 0.36; root.add(band);

  batchStaticMeshes(root, [], 'traffic_cone_merged');
  return { group: root };
}

export function buildRoadBarrier({ width = 1.65 } = {}) {
  const root = new THREE.Group();
  root.name = 'road_barrier';

  const mSteel = new THREE.MeshStandardMaterial({ color: '#4B525C', roughness: 0.48, metalness: 0.6 });
  // Striped hazard board canvas texture
  const stripeTex = (() => {
    const c = makeCanvas(512, 128), x = c.getContext('2d');
    x.fillStyle = '#F5B82E'; x.fillRect(0, 0, 512, 128);
    x.fillStyle = '#202228';
    for (let i = -2; i < 12; i++) {
      x.beginPath();
      x.moveTo(i * 64, 128); x.lineTo(i * 64 + 34, 128);
      x.lineTo(i * 64 + 78, 0); x.lineTo(i * 64 + 44, 0);
      x.closePath(); x.fill();
    }
    return toTex(c, { srgb: true, repeat: false });
  })();
  const mBoard = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.5 });

  // A-frame legs
  for (const sx of [-width * 0.42, width * 0.42]) {
    for (const sy of [-1, 1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.96), mSteel);
      leg.position.set(sx, sy * 0.18, 0.46);
      leg.rotation.x = sy * 0.24;
      leg.castShadow = true;
      root.add(leg);
    }
  }
  const topBoard = new THREE.Mesh(boxGeo(width, 0.05, 0.26, 0.008), mBoard);
  topBoard.position.set(0, 0, 0.78); topBoard.castShadow = true; root.add(topBoard);
  const botBoard = new THREE.Mesh(boxGeo(width, 0.05, 0.18, 0.008), mBoard);
  botBoard.position.set(0, 0, 0.42); botBoard.castShadow = true; root.add(botBoard);

  batchStaticMeshes(root, [], 'road_barrier_static_merged');

  // Blinking amber hazard beacon on top
  const mBeacon = new THREE.MeshStandardMaterial({ color: '#FFAA22', emissive: '#FF8811', emissiveIntensity: 2.5, roughness: 0.2 });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.12, 10), mBeacon);
  beacon.rotation.x = PI / 2;
  beacon.position.set(0, 0, 0.97);
  root.add(beacon);

  function update(t) {
    const pulse = 0.5 + 0.5 * Math.sin(t * 6.0);
    mBeacon.emissiveIntensity = 0.35 + pulse * 3.0;
  }

  return { group: root, update };
}
