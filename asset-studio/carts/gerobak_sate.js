// gerobak_sate.js: Iconic Indonesian-Roblox Gerobak Sate Madura (Z-up, S = 0.25).
// Features: classic boat-prow wood silhouette, glowing red-orange charcoal grill (bakaran)
// with skewers of sate, animated rising charcoal smoke, bamboo fan (kipas), peanut sauce jar,
// glass meat showcase, hanging warm bulb & sizzling ember PointLight!
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

export function buildGerobakSate({
  woodColor = '#8A5430',
  accentColor = '#C93828',
  label = 'SATE MADURA',
  includeLight = true,
  seed = 88,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'gerobak_sate';

  const mWood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.74 });
  const mAccent = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.55 });
  const mCream = new THREE.MeshStandardMaterial({ color: '#F5EAD4', roughness: 0.6 });
  const mIron = new THREE.MeshStandardMaterial({ color: '#2B2E35', roughness: 0.52, metalness: 0.65 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#D8ECF8',
    roughness: 0.08,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
  });
  const mEmber = new THREE.MeshStandardMaterial({
    color: '#FF5A1F',
    emissive: '#FF4500',
    emissiveIntensity: 2.6,
    roughness: 0.8,
  });

  const signTex = (() => {
    const c = makeCanvas(512, 144), x = c.getContext('2d');
    x.fillStyle = '#FFF3CE'; x.fillRect(0, 0, 512, 144);
    x.strokeStyle = '#C93828'; x.lineWidth = 12; x.strokeRect(10, 10, 492, 124);
    x.fillStyle = '#B8281B'; x.font = 'bold 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(label, 256, 62);
    x.fillStyle = '#4A2B18'; x.font = 'bold 24px sans-serif';
    x.fillText('AYAM • KAMBING • LONTONG', 256, 108);
    return toTex(c, { srgb: true, repeat: false });
  })();
  const mSign = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 });

  const addBox = (size, loc, mat, bevel = 0.012, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  const W = 1.66, D = 0.74, wheelR = 0.32, deckZ = 0.42;

  // Lower wooden cart body + iconic curved Madura boat-prow ends!
  addBox([W, D, 0.54], [0, 0, deckZ + 0.27], mWood, 0.016);
  addBox([W + 0.08, D + 0.06, 0.06], [0, 0, deckZ + 0.55], mCream, 0.01);
  // Decorative red-white prow peaks on left & right ends
  for (const sx of [-1, 1]) {
    addBox([0.24, D * 0.78, 0.36], [sx * (W / 2 + 0.1), 0, deckZ + 0.58], mAccent, 0.018, [0, sx * 0.42, 0]);
  }
  // Front banner
  const sg = new THREE.PlaneGeometry(W - 0.18, 0.38);
  sg.rotateX(PI / 2);
  const sMesh = new THREE.Mesh(sg, mSign);
  sMesh.position.set(0, -D / 2 - 0.015, deckZ + 0.28);
  root.add(sMesh);

  // Spoked wheels + kickstand legs
  for (const wy of [-D / 2 - 0.06, D / 2 + 0.06]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.042, 8, 16), mIron);
    tire.rotation.x = PI / 2; tire.position.set(-0.18, wy, wheelR); tire.castShadow = true; root.add(tire);
    for (let s = 0; s < 6; s++) {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(wheelR * 1.85, 0.025, 0.025), mWood);
      spk.position.set(-0.18, wy, wheelR); spk.rotation.y = (s / 6) * PI; root.add(spk);
    }
  }
  for (const ly of [-D * 0.34, D * 0.34]) {
    addBox([0.055, 0.055, deckZ], [W * 0.38, ly, deckZ / 2], mWood, 0.008);
  }

  // Left Glass Showcase (Raw sate skewers & lontong!)
  const counterZ = deckZ + 0.58;
  const scW = 0.74, scH = 0.64, scX = -0.38;
  for (const cx of [scX - scW / 2, scX + scW / 2]) {
    for (const cy of [-D / 2 + 0.05, D / 2 - 0.05]) {
      addBox([0.045, 0.045, scH], [cx, cy, counterZ + scH / 2], mWood, 0.006);
    }
  }
  addBox([scW + 0.08, D + 0.04, 0.05], [scX, 0, counterZ + scH + 0.02], mWood, 0.01);
  const gFront = new THREE.Mesh(new THREE.BoxGeometry(scW - 0.06, 0.02, scH - 0.06), mGlass);
  gFront.position.set(scX, -D / 2 + 0.05, counterZ + scH / 2); root.add(gFront);

  // Hanging skewers + lontong rolls inside glass case
  const mMeat = new THREE.MeshStandardMaterial({ color: '#A85838', roughness: 0.65 });
  const mLontong = new THREE.MeshStandardMaterial({ color: '#6E8E46', roughness: 0.75 });
  for (let i = 0; i < 4; i++) {
    const lon = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.24, 10), mLontong);
    lon.rotation.z = PI / 2;
    lon.position.set(scX - 0.12, -0.1 + i * 0.09, counterZ + 0.06);
    root.add(lon);
  }
  // Peanut sauce bowl (bumbu kacang)
  const mSauce = new THREE.MeshStandardMaterial({ color: '#7D441E', roughness: 0.4 });
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 12), mSauce);
  jar.rotation.x = PI / 2; jar.position.set(scX + 0.18, 0.02, counterZ + 0.08); root.add(jar);

  // Right-side Long Charcoal Grill (Bakaran Sate!) with glowing red embers & sate skewers
  const grX = 0.42, grY = 0.0, grZ = counterZ + 0.14;
  addBox([0.74, 0.34, 0.18], [grX, grY, grZ], mIron, 0.01);
  // Glowing charcoal bed inside grill
  const embers = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.26, 0.06), mEmber);
  embers.position.set(grX, grY, grZ + 0.08);
  root.add(embers);
  // Row of 8 sizzling sate skewers resting across the grill!
  const mSkewer = new THREE.MeshStandardMaterial({ color: '#E2C58E', roughness: 0.7 });
  for (let i = 0; i < 8; i++) {
    const sx = grX - 0.28 + i * 0.08;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.42, 6), mSkewer);
    stick.position.set(sx, grY, grZ + 0.13);
    root.add(stick);
    for (let k = -1; k <= 1; k++) {
      const chunk = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.055, 0.032), mMeat);
      chunk.position.set(sx, grY + k * 0.075, grZ + 0.135);
      root.add(chunk);
    }
  }
  // Woven Bamboo Fan (Kipas Sate) resting beside grill
  const mBamboo = new THREE.MeshStandardMaterial({ color: '#D7AE6A', roughness: 0.8 });
  addBox([0.24, 0.24, 0.015], [grX + 0.26, -0.25, counterZ + 0.03], mBamboo, 0.004, [0, 0, 0.4]);

  // Overhead wooden roof canopy & warm hanging stall bulb
  const roofZ = counterZ + scH + 0.46;
  for (const cx of [-W / 2 + 0.06, W / 2 - 0.06]) {
    for (const cy of [-D / 2 + 0.06, D / 2 - 0.06]) {
      addBox([0.045, 0.045, roofZ - counterZ], [cx, cy, counterZ + (roofZ - counterZ) / 2], mWood, 0.005);
    }
  }
  addBox([W + 0.3, D + 0.34, 0.07], [0, 0, roofZ], mAccent, 0.015, [0.06, 0, 0]);

  const mBulb = new THREE.MeshStandardMaterial({
    color: '#FFF2C0',
    emissive: '#FFAA3C',
    emissiveIntensity: 3.0,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mBulb);
  bulb.position.set(0.0, -0.04, roofZ - 0.17);
  root.add(bulb);

  // Animated Rising Charcoal Grill Smoke Plume (iconic sate aroma smoke!)
  const smokePuffs = [];
  for (let i = 0; i < 8; i++) {
    const sMat = new THREE.MeshStandardMaterial({
      color: '#EADCD3',
      roughness: 1.0,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
    });
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13, 1), sMat);
    root.add(puff);
    smokePuffs.push({ mesh: puff, mat: sMat, offset: i / 8, seed: R() * PI * 2 });
  }

  batchStaticMeshes(root, smokePuffs.map((p) => p.mesh), 'gerobak_sate_static_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FF9642', 3.8, 7.5, 1.85);
    pl.position.set(0.15, -0.1, roofZ - 0.25);
    root.add(pl);
  }

  function update(t) {
    // Subtle flickering ember glow
    mEmber.emissiveIntensity = 2.2 + Math.sin(t * 7.5) * 0.45 + Math.cos(t * 13.0) * 0.2;
    for (const p of smokePuffs) {
      const life = (t * 0.36 + p.offset) % 1;
      p.mesh.position.set(
        grX + (R() * 0 + Math.sin(t * 1.5 + p.seed) * 0.14 * life) + life * 0.22,
        grY + Math.cos(t * 1.3 + p.seed) * 0.1 * life - life * 0.12,
        grZ + 0.24 + life * 1.35
      );
      p.mesh.scale.setScalar(0.6 + life * 2.1);
      p.mat.opacity = Math.sin(life * PI) * 0.46;
    }
  }

  function setLightsIntensity(mult = 1.0) {
    mBulb.emissiveIntensity = 0.25 + 2.75 * mult;
    if (pl) pl.intensity = 3.8 * mult;
  }

  return { group: root, update, setLightsIntensity, light: pl };
}
