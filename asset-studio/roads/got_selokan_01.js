// got_selokan_01.js: Authentic Indonesian Roadside Concrete Gutter / Drainage Trench (Z-up, S = 0.25).
// Strictly recessed below sidewalk z = 0 (curb rim z = +0.04, water z = -0.26, sludge bed z = -0.58)
// so there is ZERO Z-fighting when placed alongside roads or buildings.
// Includes: mossy weathered concrete channel, iron grate crossing, concrete bridge slab, murky rippling
// water, floating debris, rising green stink bubbles, and toggleable/animatable 3D splash crown!
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

function makeMossyConcreteTex() {
  const R = mulberry32(808);
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#8F918A'; x.fillRect(0, 0, 256, 256);
  // Concrete speckle
  for (let i = 0; i < 600; i++) {
    const v = 110 + Math.floor(R() * 65);
    x.fillStyle = `rgba(${v},${v},${v - 6},0.32)`;
    x.fillRect(R() * 256, R() * 256, 2 + R() * 5, 2 + R() * 5);
  }
  // Damp green-brown moss stains along lower waterline
  const g = x.createLinearGradient(0, 140, 0, 256);
  g.addColorStop(0, 'rgba(62, 82, 38, 0)');
  g.addColorStop(0.6, 'rgba(54, 72, 32, 0.55)');
  g.addColorStop(1, 'rgba(38, 44, 24, 0.78)');
  x.fillStyle = g; x.fillRect(0, 140, 256, 116);
  // Cracks
  x.strokeStyle = 'rgba(42,44,40,0.45)'; x.lineWidth = 2;
  for (let k = 0; k < 5; k++) {
    let cx = R() * 256, cy = R() * 140;
    x.beginPath(); x.moveTo(cx, cy);
    for (let s = 0; s < 5; s++) { cx += (R() - 0.5) * 28; cy += 12 + R() * 22; x.lineTo(cx, cy); }
    x.stroke();
  }
  return toTex(c, { srgb: true, repeat: true });
}

function makeMurkyWaterTex() {
  const R = mulberry32(909);
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = '#4B5A32'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 45; i++) {
    x.fillStyle = R() > 0.5 ? 'rgba(92, 112, 54, 0.35)' : 'rgba(48, 54, 30, 0.42)';
    x.beginPath();
    x.ellipse(R() * 256, R() * 256, 18 + R() * 44, 4 + R() * 10, 0, 0, PI * 2);
    x.fill();
  }
  return toTex(c, { srgb: true, repeat: true });
}

export function buildGotSelokan({
  length = 10.0,
  channelWidth = 1.15,
  depth = 0.58,
  waterZ = -0.24,
  includeBridge = true,
  includeGrate = true,
  includeSplash = true,
  seed = 707,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'got_selokan_01';

  const concTex = makeMossyConcreteTex();
  concTex.repeat.set(Math.max(2, Math.round(length / 2)), 1);
  const mConc = new THREE.MeshStandardMaterial({ map: concTex, roughness: 0.90 });
  const mCurbTop = new THREE.MeshStandardMaterial({ color: '#A9ABA4', roughness: 0.86 });
  const mBed = new THREE.MeshStandardMaterial({ color: '#2F3321', roughness: 0.95 });
  const mRust = new THREE.MeshStandardMaterial({ color: '#5A3A29', roughness: 0.68, metalness: 0.55 });
  const mYellowStripe = new THREE.MeshStandardMaterial({ color: '#EAB308', roughness: 0.65 });

  const wallT = 0.18;
  const wallH = depth + 0.04;
  const wallCenterZ = (0.04 - depth) * 0.5;

  // Concrete side retaining walls (along X axis, opening spans Y in [-channelWidth/2, +channelWidth/2])
  for (const sy of [-1, 1]) {
    const wall = new THREE.Mesh(boxGeo(length, wallT, wallH, 0.014), mConc);
    wall.position.set(0, sy * (channelWidth * 0.5 + wallT * 0.5), wallCenterZ);
    wall.castShadow = wall.receiveShadow = true;
    root.add(wall);

    // Sidewalk apron strip bordering the gutter (flush at z = 0.00 so no gap against street)
    const apron = new THREE.Mesh(boxGeo(length, 0.42, 0.04, 0.006), mCurbTop);
    apron.position.set(0, sy * (channelWidth * 0.5 + wallT + 0.19), -0.01);
    apron.receiveShadow = true;
    root.add(apron);
  }

  // Hazard yellow-black painted curb segments along front lip (classic Indonesian roadside warning!)
  const stripeCount = Math.floor(length / 0.8);
  for (let i = 0; i < stripeCount; i++) {
    if (i % 2 === 0) continue;
    const sx = -length * 0.5 + 0.4 + i * 0.8;
    const st = new THREE.Mesh(boxGeo(0.55, wallT + 0.01, 0.014), mYellowStripe);
    st.position.set(sx, -(channelWidth * 0.5 + wallT * 0.5), 0.045);
    root.add(st);
  }

  // Deep concrete trench floor
  const floor = new THREE.Mesh(boxGeo(length, channelWidth + wallT * 2, 0.08), mBed);
  floor.position.set(0, 0, -depth - 0.04);
  floor.receiveShadow = true;
  root.add(floor);

  // End caps so gutter looks tidy even in standalone showcase
  for (const sx of [-1, 1]) {
    const cap = new THREE.Mesh(boxGeo(0.16, channelWidth + wallT * 2, wallH, 0.01), mConc);
    cap.position.set(sx * (length * 0.5 + 0.07), 0, wallCenterZ);
    cap.castShadow = cap.receiveShadow = true;
    root.add(cap);
  }

  // Optional concrete pedestrian crossing slab (jembatan beton rumah) on one end
  if (includeBridge) {
    const bx = -length * 0.30;
    const slab = new THREE.Mesh(boxGeo(1.75, channelWidth + wallT * 2 + 0.16, 0.10, 0.016), mCurbTop);
    slab.position.set(bx, 0, 0.055);
    slab.castShadow = slab.receiveShadow = true;
    root.add(slab);
  }

  // Optional rusty iron grating (teralis besi selokan) on opposite end
  if (includeGrate) {
    const gx = length * 0.32;
    const gLen = 1.45;
    for (const sy of [-1, 1]) {
      const rail = new THREE.Mesh(boxGeo(gLen, 0.06, 0.05), mRust);
      rail.position.set(gx, sy * (channelWidth * 0.5 + 0.04), 0.035);
      root.add(rail);
    }
    for (let k = -5; k <= 5; k++) {
      const bar = new THREE.Mesh(boxGeo(0.045, channelWidth + 0.14, 0.035), mRust);
      bar.position.set(gx + k * 0.125, 0, 0.04);
      bar.castShadow = true;
      root.add(bar);
    }
  }

  // ---- DYNAMIC ELEMENTS (Water, Floating Debris, Bubbles & 3D Splash Crown) ----
  const dynGroup = new THREE.Group();
  dynGroup.name = 'got_dynamic';
  root.add(dynGroup);

  const waterTex = makeMurkyWaterTex();
  waterTex.repeat.set(Math.max(2, length * 0.6), 1);
  const mWater = new THREE.MeshPhysicalMaterial({
    map: waterTex,
    color: '#5B6E3B',
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.15,
    transparent: true,
    opacity: 0.90,
  });
  const waterGeo = new THREE.PlaneGeometry(length - 0.06, channelWidth - 0.02);
  const waterMesh = new THREE.Mesh(waterGeo, mWater);
  waterMesh.position.set(0, 0, waterZ);
  waterMesh.receiveShadow = true;
  dynGroup.add(waterMesh);

  // Floating leaves + plastic bottle + foam bubbles
  const floaters = [];
  const mLeaf = new THREE.MeshStandardMaterial({ color: '#78923B', roughness: 0.8 });
  const mBottle = new THREE.MeshPhysicalMaterial({ color: '#BCE3F7', roughness: 0.15, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 8; i++) {
    const isBottle = i === 2 || i === 5;
    const f = isBottle
      ? new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.14, 8), mBottle)
      : new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.012), mLeaf);
    if (isBottle) f.rotation.z = R() * PI;
    const fx = (R() - 0.5) * (length - 1.2);
    const fy = (R() - 0.5) * (channelWidth - 0.3);
    f.position.set(fx, fy, waterZ + 0.012);
    f.userData = { fx, fy, phase: R() * PI * 2 };
    dynGroup.add(f);
    floaters.push(f);
  }

  // Rising green sewer gas bubbles
  const mBubble = new THREE.MeshStandardMaterial({ color: '#9BD954', roughness: 0.25, transparent: true, opacity: 0.75 });
  const bubbles = [];
  for (let i = 0; i < 10; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.032 + R() * 0.025, 8, 6), mBubble);
    b.userData = { bx: (R() - 0.5) * (length - 1.6), by: (R() - 0.5) * (channelWidth - 0.3), phase: R() };
    dynGroup.add(b);
    bubbles.push(b);
  }

  // 3D Splash Crown at center (x = 0) erupting UPWARD & OUTWARD for Jono's "Nyemplung ke got!" beat!
  const splashCrown = new THREE.Group();
  splashCrown.name = 'got_splash_crown';
  splashCrown.position.set(0, 0, waterZ + 0.02);
  splashCrown.visible = includeSplash;
  const mSplash = new THREE.MeshPhysicalMaterial({
    color: '#6E893E',
    roughness: 0.14,
    clearcoat: 0.9,
    transparent: true,
    opacity: 0.88,
  });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * PI * 2;
    const r = 0.28 + (i % 2) * 0.06;
    const h = 0.44 + (i % 3) * 0.18;
    const jet = new THREE.Group();
    jet.rotation.z = a;
    jet.position.set(Math.cos(a) * r, Math.sin(a) * r, 0);
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.085, h, 7), mSplash);
    // Cone points +Y by default -> rotateX(+PI/2) points tip +Z (UPWARD!), then tilt outward around Y!
    spike.rotation.x = PI / 2;
    spike.rotation.y = 0.34;
    spike.position.set(h * 0.18, 0, h * 0.42);
    jet.add(spike);
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), mSplash);
    drop.position.set(h * 0.42, 0, h * 0.92 + 0.08);
    jet.add(drop);
    splashCrown.add(jet);
  }
  dynGroup.add(splashCrown);

  // Batch static concrete walls/bridge/grate cleanly for fast rendering
  batchStaticMeshes(root, [dynGroup], 'got_static');

  const update = (t) => {
    waterTex.offset.x = (t * 0.12) % 1;
    for (const f of floaters) {
      f.position.z = waterZ + 0.012 + Math.sin(t * 2.6 + f.userData.phase) * 0.012;
      f.rotation.z += 0.004;
    }
    for (const b of bubbles) {
      const p = (t * 0.55 + b.userData.phase) % 1;
      b.position.set(b.userData.bx, b.userData.by, waterZ + 0.01 + p * 0.06);
      const sc = Math.sin(p * PI);
      b.scale.setScalar(Math.max(0.001, sc));
    }
    if (splashCrown.visible) {
      const pulse = 0.92 + Math.sin(t * 6.5) * 0.10;
      splashCrown.scale.set(pulse, pulse, 0.88 + Math.cos(t * 6.5) * 0.14);
    }
  };
  update(0);

  return {
    root,
    waterZ,
    splashCrown,
    setSplash: (on) => { splashCrown.visible = !!on; },
    update,
  };
}
