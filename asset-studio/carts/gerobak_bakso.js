// gerobak_bakso.js: Iconic Indonesian-Roblox Gerobak Bakso / Cilok (Z-up, S = 0.25).
// Features: painted timber cabinet, glass display showcase (stacked bowls, bakso & mie),
// stainless steaming soup pot (dandang) with animated rising steam puffs, soy/chili bottles,
// spoked push wheels + castor, colorful umbrella canopy, and warm hanging stall bulb!
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

export function buildGerobakBakso({
  bodyColor = '#2A7D8C',
  woodColor = '#8E5A35',
  label = 'BAKSO & MIE AYAM',
  includeUmbrella = true,
  includeLight = true,
  seed = 77,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'gerobak_bakso';

  const mBody = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.56, metalness: 0.05 });
  const mWood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.74 });
  const mTrim = new THREE.MeshStandardMaterial({ color: '#F5EFE2', roughness: 0.55 });
  const mSteel = new THREE.MeshStandardMaterial({ color: '#D2DAE2', roughness: 0.24, metalness: 0.85 });
  const mTire = new THREE.MeshStandardMaterial({ color: '#24272D', roughness: 0.85 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#D4EBF7',
    roughness: 0.08,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
  });

  // Painted signboard banner along the front face of the cart
  const signTex = (() => {
    const c = makeCanvas(512, 160), x = c.getContext('2d');
    x.fillStyle = '#FFF5D6'; x.fillRect(0, 0, 512, 160);
    x.fillStyle = '#D93B2B'; x.fillRect(8, 8, 496, 144);
    x.strokeStyle = '#FFD354'; x.lineWidth = 8; x.strokeRect(16, 16, 480, 128);
    x.fillStyle = '#FFF8DC'; x.font = 'bold 46px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(label, 256, 72);
    x.fillStyle = '#FFE07A'; x.font = 'bold 24px sans-serif';
    x.fillText('ENAK • PANAS • HALAL', 256, 118);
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

  // Cart base dimensions (scaled for 1.35m Roblox vendor standing behind +Y)
  const W = 1.62, D = 0.78, wheelR = 0.34;
  const deckZ = 0.44;

  // Lower chassis & storage cabinet
  addBox([W, D, 0.56], [0, 0, deckZ + 0.28], mBody, 0.018);
  // Wooden framing rails around lower cabinet
  addBox([W + 0.06, D + 0.06, 0.06], [0, 0, deckZ + 0.02], mWood, 0.01);
  addBox([W + 0.08, D + 0.08, 0.06], [0, 0, deckZ + 0.57], mWood, 0.01);
  // Front banner sign panel facing -Y
  const signG = new THREE.PlaneGeometry(W - 0.16, 0.42);
  signG.rotateX(PI / 2);
  const signMesh = new THREE.Mesh(signG, mSign);
  signMesh.position.set(0, -D / 2 - 0.015, deckZ + 0.29);
  root.add(signMesh);

  // Push handles extending out on left (-X) side
  for (const hy of [-D * 0.36, D * 0.36]) {
    addBox([0.52, 0.055, 0.055], [-W / 2 - 0.22, hy, deckZ + 0.54], mWood, 0.01);
  }
  addBox([0.055, D * 0.78, 0.055], [-W / 2 - 0.46, 0, deckZ + 0.54], mWood, 0.01);

  // Two Big Spoked Wheels (left/right under center) + Front Support Leg & Castor
  for (const wy of [-D / 2 - 0.06, D / 2 + 0.06]) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(wheelR, 0.045, 8, 18), mTire);
    tire.rotation.x = PI / 2;
    tire.position.set(0.18, wy, wheelR);
    tire.castShadow = true;
    root.add(tire);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 10), mSteel);
    hub.position.set(0.18, wy, wheelR);
    root.add(hub);
    for (let s = 0; s < 6; s++) {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(wheelR * 1.9, 0.025, 0.028), mWood);
      spk.position.set(0.18, wy, wheelR);
      spk.rotation.y = (s / 6) * PI;
      root.add(spk);
    }
  }
  // Axle & rear wooden kickstand legs
  const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, D + 0.24, 8), mSteel);
  axle.position.set(0.18, 0, wheelR); root.add(axle);
  for (const ly of [-D * 0.36, D * 0.36]) {
    addBox([0.06, 0.06, deckZ], [-W * 0.38, ly, deckZ / 2], mWood, 0.008);
  }

  // Left-side Upper Glass Display Cabinet (Etalase Bakso, Mie & Mangkok)
  const etW = 0.88, etH = 0.68, etX = -0.32;
  const counterZ = deckZ + 0.6;
  for (const cx of [etX - etW / 2, etX + etW / 2]) {
    for (const cy of [-D / 2 + 0.04, D / 2 - 0.04]) {
      addBox([0.05, 0.05, etH], [cx, cy, counterZ + etH / 2], mWood, 0.006);
    }
  }
  addBox([etW + 0.08, D + 0.04, 0.055], [etX, 0, counterZ + etH + 0.02], mWood, 0.01);
  // Glass panes on front, left, right
  const fGlass = new THREE.Mesh(new THREE.BoxGeometry(etW - 0.06, 0.02, etH - 0.06), mGlass);
  fGlass.position.set(etX, -D / 2 + 0.04, counterZ + etH / 2); root.add(fGlass);
  const sGlass = new THREE.Mesh(new THREE.BoxGeometry(0.02, D - 0.1, etH - 0.06), mGlass);
  sGlass.position.set(etX - etW / 2, 0, counterZ + etH / 2); root.add(sGlass);
  // Mid glass shelf
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(etW - 0.08, D - 0.12, 0.02), mGlass);
  shelf.position.set(etX, 0, counterZ + etH * 0.5); root.add(shelf);

  // Stacked Ceramic Bowls (Mangkok Ayam Jago) + Bakso Balls + Yellow Noodles inside showcase!
  const mBowl = new THREE.MeshStandardMaterial({ color: '#F7F7F2', roughness: 0.3 });
  const mBakso = new THREE.MeshStandardMaterial({ color: '#9E795E', roughness: 0.65 });
  const mMie = new THREE.MeshStandardMaterial({ color: '#F2C94C', roughness: 0.72 });
  for (let b = 0; b < 4; b++) {
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.065, 0.065, 12), mBowl);
    bowl.rotation.x = PI / 2;
    bowl.position.set(etX - 0.24, -0.08, counterZ + 0.04 + b * 0.048);
    root.add(bowl);
  }
  // Pile of bakso meatballs + noodles
  for (let i = 0; i < 9; i++) {
    const meatball = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), mBakso);
    meatball.position.set(etX + 0.08 + (i % 3) * 0.08, -0.1 + Math.floor(i / 3) * 0.08, counterZ + 0.05);
    root.add(meatball);
  }
  addBox([0.26, 0.24, 0.11], [etX + 0.14, 0.0, counterZ + etH * 0.5 + 0.07], mMie, 0.025);

  // Condiment Bottles on counter (Kecap manis, Saos sambal merah, Cuka)
  const bottles = [
    [etX - 0.26, -0.14, '#2A1810'],
    [etX - 0.14, -0.14, '#D93226'],
    [etX - 0.02, -0.14, '#E8C652'],
  ];
  for (const [bx, by, col] of bottles) {
    const mB = new THREE.MeshStandardMaterial({ color: col, roughness: 0.32 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.16, 10), mB);
    body.rotation.x = PI / 2; body.position.set(bx, by, counterZ + etH * 0.5 + 0.1); root.add(body);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.07, 8), mTrim);
    cap.rotation.x = PI / 2; cap.position.set(bx, by, counterZ + etH * 0.5 + 0.21); root.add(cap);
  }

  // Right-side Stainless Steel Steaming Soup Pot (Dandang Bakso) + Ladle
  const potX = 0.45, potY = 0.0, potZ = counterZ + 0.14;
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.25, 0.36, 16), mSteel);
  pot.rotation.x = PI / 2; pot.position.set(potX, potY, potZ); pot.castShadow = true; root.add(pot);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.02, 8, 18), mSteel);
  rim.position.set(potX, potY, potZ + 0.18); root.add(rim);
  // Half-open lid so hot broth steam escapes
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 14), mSteel);
  lid.rotation.x = PI / 2 + 0.24;
  lid.position.set(potX + 0.06, potY + 0.08, potZ + 0.22);
  root.add(lid);

  // Small corrugated wooden roof canopy over cart + warm hanging bulb
  const roofZ = counterZ + etH + 0.48;
  for (const cx of [-W / 2 + 0.06, W / 2 - 0.06]) {
    for (const cy of [-D / 2 + 0.06, D / 2 - 0.06]) {
      addBox([0.045, 0.045, roofZ - counterZ], [cx, cy, counterZ + (roofZ - counterZ) / 2], mWood, 0.005);
    }
  }
  addBox([W + 0.28, D + 0.32, 0.07], [0, 0, roofZ], mBody, 0.015, [0.06, 0, 0]);

  // Optional Striped Beach Umbrella beside cart
  if (includeUmbrella) {
    const ux = W / 2 + 0.2, uy = 0.12;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 2.55, 8), mSteel);
    pole.rotation.x = PI / 2; pole.position.set(ux, uy, 1.275); pole.castShadow = true; root.add(pole);
    const mU1 = new THREE.MeshStandardMaterial({ color: '#E64638', roughness: 0.72, side: THREE.DoubleSide });
    const mU2 = new THREE.MeshStandardMaterial({ color: '#FFF6E0', roughness: 0.72, side: THREE.DoubleSide });
    for (let s = 0; s < 8; s++) {
      const seg = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 0.42, 3, 1, true, (s / 8) * PI * 2, PI / 4),
        s % 2 === 0 ? mU1 : mU2
      );
      seg.rotation.x = PI / 2;
      seg.position.set(ux, uy, 2.48);
      seg.castShadow = true;
      root.add(seg);
    }
  }

  // Glowing warm tungsten stall bulb hanging under canopy
  const mBulb = new THREE.MeshStandardMaterial({
    color: '#FFF4C4',
    emissive: '#FFAE42',
    emissiveIntensity: 3.0,
    roughness: 0.2,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mBulb);
  bulb.position.set(0.05, -0.05, roofZ - 0.18);
  root.add(bulb);

  // Animated Rising Soup Steam Puffs
  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const sMat = new THREE.MeshStandardMaterial({
      color: '#FFF6EC',
      roughness: 1.0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.11, 1), sMat);
    root.add(puff);
    steamPuffs.push({ mesh: puff, mat: sMat, offset: i / 6, seed: R() * PI * 2 });
  }

  batchStaticMeshes(root, steamPuffs.map((p) => p.mesh), 'gerobak_bakso_static_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFB44E', 3.4, 7.5, 1.85);
    pl.position.set(0.05, -0.1, roofZ - 0.24);
    root.add(pl);
  }

  function update(t) {
    for (const p of steamPuffs) {
      const life = (t * 0.42 + p.offset) % 1;
      p.mesh.position.set(
        potX + Math.sin(t * 1.8 + p.seed) * 0.08 * life,
        potY + Math.cos(t * 1.4 + p.seed) * 0.06 * life,
        potZ + 0.25 + life * 0.92
      );
      p.mesh.scale.setScalar(0.55 + life * 1.65);
      p.mat.opacity = Math.sin(life * PI) * 0.44;
    }
  }

  function setLightsIntensity(mult = 1.0) {
    mBulb.emissiveIntensity = 0.25 + 2.75 * mult;
    if (pl) pl.intensity = 3.4 * mult;
  }

  return { group: root, update, setLightsIntensity, light: pl };
}
