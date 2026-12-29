// masjid_komplek_01.js: Iconic Indonesian Neighborhood Mosque ("MASJID AL-IKHLAS") (Z-up, S = 0.25).
// Features:
//   - Emerald-green ribbed onion dome (kubah) + golden crescent finial + 4 mini corner domes
//   - Slender tiled Minaret tower crowned with twin metallic TOA horn loudspeakers
//   - Raised tiled veranda (serambi) with pointed Islamic arches & geometric roster lattice
//   - Ornate teak double doors, glowing emerald-gold arched windows, "MASJID AL-IKHLAS" signboard
//   - Side Tempat Wudhu (ceramic tiles + metal faucets)
//   - Integrated Mosque Sandal Rack + scattered colorful flip-flops right on the front steps!
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';
import { buildRakSandalMasjid } from '../props/sandal_pack.js';

const PI = Math.PI;

function makeTileTex(base = '#EFECE4', line = '#C7C1B2', tiles = 4) {
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = base; x.fillRect(0, 0, 256, 256);
  const step = 256 / tiles;
  x.strokeStyle = line; x.lineWidth = 3;
  for (let i = 0; i <= tiles; i++) {
    x.beginPath(); x.moveTo(i * step, 0); x.lineTo(i * step, 256); x.stroke();
    x.beginPath(); x.moveTo(0, i * step); x.lineTo(256, i * step); x.stroke();
  }
  return toTex(c, { srgb: true, repeat: true });
}

function makeRosterTex(bg = '#176B47', fg = '#E8DFC5') {
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 256, 256);
  x.strokeStyle = fg; x.lineWidth = 8;
  for (let r = 0; r < 4; r++) {
    for (let k = 0; k < 4; k++) {
      const cx = 32 + k * 64, cy = 32 + r * 64;
      x.beginPath();
      x.moveTo(cx, cy - 22); x.lineTo(cx + 22, cy); x.lineTo(cx, cy + 22); x.lineTo(cx - 22, cy);
      x.closePath();
      x.stroke();
      x.beginPath(); x.arc(cx, cy, 8, 0, PI * 2); x.stroke();
    }
  }
  return toTex(c, { srgb: true, repeat: true });
}

function makeMosqueSignTex(name = 'MASJID AL-IKHLAS', sub = 'KOMPLEK KOTA SANDAL') {
  const c = makeCanvas(1024, 220), x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1024, 220);
  g.addColorStop(0, '#0F5132'); g.addColorStop(0.5, '#198754'); g.addColorStop(1, '#0F5132');
  x.fillStyle = g; x.fillRect(0, 0, 1024, 220);
  x.strokeStyle = '#FACC15'; x.lineWidth = 12; x.strokeRect(14, 14, 996, 192);
  x.strokeStyle = '#FEF08A'; x.lineWidth = 3; x.strokeRect(28, 28, 968, 164);
  // Decorative crescent moons on both ends
  for (const cx of [102, 922]) {
    x.fillStyle = '#FACC15';
    x.beginPath(); x.arc(cx, 110, 42, 0, PI * 2); x.fill();
    x.fillStyle = '#146C43';
    x.beginPath(); x.arc(cx + 16, 102, 34, 0, PI * 2); x.fill();
  }
  x.fillStyle = '#FFFBEB'; x.font = '900 72px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(name, 512, 92);
  x.fillStyle = '#FDE047'; x.font = 'bold 30px system-ui, sans-serif';
  x.fillText(sub, 512, 156);
  return toTex(c, { srgb: true, repeat: false });
}

function buildOnionDome(radius, height, mDome, mGold) {
  const g = new THREE.Group();
  const pts = [
    new THREE.Vector2(radius * 0.90, 0.0),
    new THREE.Vector2(radius * 1.04, height * 0.24),
    new THREE.Vector2(radius * 0.98, height * 0.50),
    new THREE.Vector2(radius * 0.68, height * 0.74),
    new THREE.Vector2(radius * 0.26, height * 0.90),
    new THREE.Vector2(0.0, height),
  ];
  const domeGeo = new THREE.LatheGeometry(pts, 24);
  domeGeo.rotateX(PI / 2);
  const dome = new THREE.Mesh(domeGeo, mDome);
  dome.castShadow = dome.receiveShadow = true;
  g.add(dome);

  // Ornamental gold ribs along dome
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * PI * 2;
    const rib = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.98, radius * 0.028, 6, 16, PI * 0.52), mGold);
    rib.rotation.x = PI / 2;
    rib.rotation.y = a;
    rib.position.z = height * 0.26;
    g.add(rib);
  }

  // Golden spire + crescent moon finial (mustaka)
  const spireH = radius * 0.58;
  const spire = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.025, radius * 0.045, spireH, 10), mGold);
  spire.rotation.x = PI / 2;
  spire.position.z = height + spireH * 0.45;
  g.add(spire);

  const orb = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.095, 12, 10), mGold);
  orb.position.z = height + spireH * 0.58;
  g.add(orb);

  // Crescent ring
  const crescent = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.14, radius * 0.032, 8, 16, PI * 1.45), mGold);
  crescent.rotation.x = PI / 2;
  crescent.rotation.y = 0.5;
  crescent.position.z = height + spireH + radius * 0.08;
  g.add(crescent);

  return g;
}

export function buildMasjidKomplek({
  name = 'MASJID AL-IKHLAS',
  includeSandalRack = true,
  includeLight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'masjid_komplek_01';

  const tileTex = makeTileTex('#F2EFE6', '#CFC8B8', 4);
  tileTex.repeat.set(6, 5);
  const rosterTex = makeRosterTex('#156542', '#EFE8D5');
  rosterTex.repeat.set(2, 1);

  const mWall = new THREE.MeshStandardMaterial({ color: '#F5F1E6', roughness: 0.80 });
  const mGreen = new THREE.MeshStandardMaterial({ color: '#157347', roughness: 0.56 });
  const mDarkGreen = new THREE.MeshStandardMaterial({ color: '#0E5233', roughness: 0.60 });
  const mDome = new THREE.MeshPhysicalMaterial({
    color: '#198754',
    roughness: 0.28,
    metalness: 0.22,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });
  const mGold = new THREE.MeshStandardMaterial({ color: '#F4C430', roughness: 0.24, metalness: 0.84 });
  const mTile = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.45 });
  const mRoster = new THREE.MeshStandardMaterial({ map: rosterTex, roughness: 0.70 });
  const mTeak = new THREE.MeshStandardMaterial({ color: '#6E3F22', roughness: 0.66 });
  const mSteel = new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.26, metalness: 0.82 });
  const mWinGlow = new THREE.MeshStandardMaterial({
    color: '#FFF3C4',
    emissive: '#FFBE55',
    emissiveIntensity: 1.45,
    roughness: 0.35,
  });

  const addBox = (size, loc, mat, bevel = 0.015, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // ---- 1. RAISED TILED PLINTH & FRONT STAIRS (z = 0..0.46) ----
  const baseW = 9.4, baseD = 8.4, plinthH = 0.46;
  addBox([baseW, baseD, plinthH], [0, 0.3, plinthH * 0.5], mTile, 0.02);
  // Green tile edging around plinth sides (strictly below top z = 0.46 so ZERO Z-fighting!)
  addBox([baseW + 0.08, baseD + 0.08, 0.10], [0, 0.3, plinthH - 0.08], mDarkGreen, 0.01);

  // 3 Wide Front Steps descending toward -Y (y = -3.9..-4.75)
  const stepW = 5.4;
  addBox([stepW, 0.34, 0.32], [0, -4.06, 0.16], mTile, 0.012);
  addBox([stepW + 0.3, 0.36, 0.16], [0, -4.40, 0.08], mTile, 0.012);

  // ---- 2. MAIN PRAYER HALL (Behind veranda, y = -1.8..+4.1) ----
  const hallW = 8.4, hallD = 5.8, hallH = 4.25;
  const hallY = 1.25;
  addBox([hallW, hallD, hallH], [0, hallY, plinthH + hallH * 0.5], mWall, 0.025);
  // Decorative emerald cornice & gold band around upper roofline
  addBox([hallW + 0.36, hallD + 0.36, 0.36], [0, hallY, plinthH + hallH + 0.14], mGreen, 0.02);
  addBox([hallW + 0.44, hallD + 0.44, 0.10], [0, hallY, plinthH + hallH + 0.34], mGold, 0.01);
  // Parapet crown walls
  addBox([hallW + 0.24, hallD + 0.24, 0.42], [0, hallY, plinthH + hallH + 0.56], mWall, 0.015);
  // Green emerald dado band along lower walls
  addBox([hallW + 0.06, hallD + 0.06, 0.92], [0, hallY, plinthH + 0.46], mGreen, 0.01);

  // ---- 3. FRONT VERANDA (SERAMBI) WITH POINTED ISLAMIC ARCHES (y = -3.7..-1.65) ----
  const colXs = [-3.9, -1.45, 1.45, 3.9];
  const verY = -3.55;
  const verH = 3.55;
  for (const cx of colXs) {
    // Column plinth + shaft + golden capital
    addBox([0.46, 0.46, 0.42], [cx, verY, plinthH + 0.21], mDarkGreen, 0.015);
    addBox([0.34, 0.34, verH - 0.62], [cx, verY, plinthH + 0.42 + (verH - 0.62) * 0.5], mWall, 0.015);
    addBox([0.44, 0.44, 0.22], [cx, verY, plinthH + verH - 0.11], mGold, 0.012);
  }
  // Veranda roof slab + emerald fascia + geometric roster frieze
  addBox([8.6, 2.45, 0.34], [0, -2.65, plinthH + verH + 0.17], mGreen, 0.02);
  addBox([8.72, 2.55, 0.09], [0, -2.65, plinthH + verH + 0.36], mGold, 0.01);
  // Decorative arches spanning between columns (sculpted green spandrels)
  for (const [x1, x2] of [[-3.9, -1.45], [-1.45, 1.45], [1.45, 3.9]]) {
    const span = x2 - x1;
    const midX = (x1 + x2) * 0.5;
    addBox([span - 0.24, 0.22, 0.42], [midX, verY, plinthH + verH - 0.28], mGreen, 0.01);
    for (const sx of [-1, 1]) {
      addBox([0.38, 0.24, 0.42], [midX + sx * (span * 0.36), verY, plinthH + verH - 0.64], mGreen, 0.01, [0, sx * 0.45, 0]);
    }
  }
  // Side low balustrade walls with roster pattern
  for (const sx of [-1, 1]) {
    addBox([0.20, 2.0, 0.92], [sx * 3.9, -2.60, plinthH + 0.46], mRoster, 0.01);
    addBox([0.28, 2.08, 0.10], [sx * 3.9, -2.60, plinthH + 0.95], mDarkGreen, 0.01);
  }

  // ---- 4. ORNATE DOUBLE ENTRANCE DOORS & GLOWING ARCHED WINDOWS ----
  const frontWallY = hallY - hallD * 0.5 - 0.03;
  // Grand central teak double doors + gold handle bars
  addBox([2.10, 0.16, 2.52], [0, frontWallY, plinthH + 1.26], mDarkGreen, 0.015);
  for (const sx of [-0.46, 0.46]) {
    addBox([0.86, 0.12, 2.28], [sx, frontWallY - 0.04, plinthH + 1.16], mTeak, 0.014);
    addBox([0.05, 0.06, 0.42], [sx * 0.22, frontWallY - 0.11, plinthH + 1.15], mGold, 0.008);
  }
  // Transom geometric roster above door
  addBox([1.88, 0.10, 0.56], [0, frontWallY - 0.02, plinthH + 2.74], mRoster, 0.01);

  // Warm glowing side windows on front & lateral walls
  for (const wx of [-2.65, 2.65]) {
    addBox([1.15, 0.14, 1.85], [wx, frontWallY, plinthH + 1.78], mGreen, 0.012);
    addBox([0.92, 0.08, 1.62], [wx, frontWallY - 0.05, plinthH + 1.78], mWinGlow, 0.008);
    addBox([0.94, 0.10, 0.08], [wx, frontWallY - 0.07, plinthH + 1.78], mGold, 0.005);
    addBox([0.08, 0.10, 1.64], [wx, frontWallY - 0.07, plinthH + 1.78], mGold, 0.005);
  }
  for (const sx of [-1, 1]) {
    for (const wy of [-0.2, 2.4]) {
      addBox([0.14, 1.25, 1.85], [sx * (hallW * 0.5 + 0.02), wy, plinthH + 1.82], mGreen, 0.012);
      addBox([0.08, 1.02, 1.62], [sx * (hallW * 0.5 + 0.06), wy, plinthH + 1.82], mWinGlow, 0.008);
    }
  }

  // ---- 5. GLOWING "MASJID AL-IKHLAS" SIGNBOARD ON VERANDA FASCIA ----
  const signTex = makeMosqueSignTex(name);
  const mSign = new THREE.MeshStandardMaterial({
    map: signTex,
    emissive: '#FFF5CC',
    emissiveMap: signTex,
    emissiveIntensity: 0.72,
    roughness: 0.35,
  });
  addBox([4.6, 0.12, 0.96], [0, -3.86, plinthH + verH + 0.45], mDarkGreen, 0.015);
  const sg = new THREE.PlaneGeometry(4.44, 0.86);
  sg.rotateX(PI / 2);
  const sFace = new THREE.Mesh(sg, mSign);
  sFace.position.set(0, -3.93, plinthH + verH + 0.45);
  root.add(sFace);

  // ---- 6. GRAND EMERALD ONION DOME + 4 CORNER MINI DOMES ----
  const roofZ = plinthH + hallH + 0.72;
  // Octagonal drum base for main dome
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.28, 0.78, 8), mWall);
  drum.rotation.x = PI / 2;
  drum.position.set(0, hallY, roofZ + 0.35);
  drum.castShadow = drum.receiveShadow = true;
  root.add(drum);
  const drumBand = new THREE.Mesh(new THREE.CylinderGeometry(2.24, 2.24, 0.18, 8), mGold);
  drumBand.rotation.x = PI / 2;
  drumBand.position.set(0, hallY, roofZ + 0.70);
  root.add(drumBand);

  const mainDome = buildOnionDome(2.18, 2.65, mDome, mGold);
  mainDome.position.set(0, hallY, roofZ + 0.72);
  root.add(mainDome);

  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const mini = buildOnionDome(0.55, 0.72, mDome, mGold);
      mini.position.set(sx * 3.45, hallY + sy * 2.15, roofZ + 0.05);
      root.add(mini);
    }
  }

  // ---- 7. SLENDER MINARET TOWER + TWIN METALLIC TOA HORN LOUDSPEAKERS! ----
  const minX = 4.65, minY = -2.85;
  addBox([1.45, 1.45, 2.4], [minX, minY, 1.2], mWall, 0.02);
  addBox([1.52, 1.52, 0.22], [minX, minY, 2.4], mGreen, 0.015);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.62, 5.4, 8), mWall);
  shaft.rotation.x = PI / 2;
  shaft.position.set(minX, minY, 5.1);
  shaft.castShadow = shaft.receiveShadow = true;
  root.add(shaft);
  // Balcony collar
  const balc = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.66, 0.45, 8), mGreen);
  balc.rotation.x = PI / 2;
  balc.position.set(minX, minY, 7.85);
  balc.castShadow = true;
  root.add(balc);
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.36, 8, 1, true), mGold);
  rail.rotation.x = PI / 2;
  rail.position.set(minX, minY, 8.22);
  root.add(rail);
  const topDome = buildOnionDome(0.58, 0.92, mDome, mGold);
  topDome.position.set(minX, minY, 8.38);
  root.add(topDome);

  // Twin iconic Indonesian TOA Horn Loudspeakers facing street & neighborhood!
  for (const ang of [-0.5, 0.5, 2.2, -2.2]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.32, 10, 1, true), mSteel);
    horn.rotation.z = ang;
    horn.position.set(minX + Math.sin(ang) * 0.72, minY - Math.cos(ang) * 0.72, 8.18);
    root.add(horn);
  }

  // ---- 8. SIDE TEMPAT WUDHU (Left side -X) ----
  const wudX = -4.95;
  addBox([1.25, 3.6, 0.24], [wudX, 0.6, 0.12], mTile, 0.01);
  addBox([0.16, 3.4, 0.95], [wudX + 0.52, 0.6, 0.62], mGreen, 0.01);
  for (let i = 0; i < 4; i++) {
    const fy = -0.6 + i * 0.8;
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 8), mSteel);
    pipe.rotation.z = PI / 2;
    pipe.position.set(wudX + 0.34, fy, 0.82);
    root.add(pipe);
  }

  // ---- 9. OPTIONAL WARM SERAMBI PORCH LIGHT ----
  const dynList = [];
  if (includeLight) {
    const porchLight = new THREE.PointLight('#FFD78A', 2.4, 11, 1.7);
    porchLight.position.set(0, -3.1, plinthH + verH - 0.35);
    root.add(porchLight);
    dynList.push(porchLight);
  }

  // ---- 10. INTEGRATED MOSQUE SANDAL RACK + SCATTERED SANDALS RIGHT AT FRONT STEPS! ----
  let sandalRack = null;
  if (includeSandalRack) {
    sandalRack = buildRakSandalMasjid({ includeYellowHero: true });
    sandalRack.root.position.set(-2.65, -4.45, 0);
    sandalRack.root.rotation.z = 0.12;
    root.add(sandalRack.root);
    dynList.push(sandalRack.root);
  }

  batchStaticMeshes(root, dynList, 'masjid_static');

  return {
    root,
    sandalRack,
    heroSandal: sandalRack?.heroSandal || null,
    update: () => {},
  };
}
