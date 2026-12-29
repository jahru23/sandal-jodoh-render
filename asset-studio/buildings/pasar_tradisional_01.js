// pasar_tradisional_01.js: Bustling Indonesian Traditional Market Set ("PASAR RAKYAT") (Z-up, S = 0.25).
// Features:
//   - Colorful Gapura Pasar entrance arch ("PASAR RAKYAT") + overhead festive bunting flags
//   - 3 modular wooden stalls with striped tarpaulin canopies & glowing warm bare market bulbs:
//       1) Lapak Sayur & Buah (crates of tomatoes, oranges, bananas, leafy greens)
//       2) LAPAK UKUR & JODOH SANDAL (meta world-building stall with hanging colorful sandals + foot chart!)
//       3) Lapak Sembako (rice sacks, egg trays, hanging snack sachets)
//   - Wooden Tukang Bakso eating bench + low table with Mangkok Ayam Jago, kecap & sambal bottles
//   - Raised concrete market slab (z = +0.02) so zero Z-fighting against road/ground!
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';
import { buildSandalJepit } from '../props/sandal_pack.js';

const PI = Math.PI;

function makeStripedTarpaulinTex(colA = '#2563EB', colB = '#F8FAFC') {
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  for (let i = 0; i < 8; i++) {
    x.fillStyle = i % 2 === 0 ? colA : colB;
    x.fillRect(i * 32, 0, 32, 256);
  }
  x.fillStyle = 'rgba(0,0,0,0.08)';
  for (let y = 0; y < 256; y += 8) x.fillRect(0, y, 256, 2);
  return toTex(c, { srgb: true, repeat: true });
}

function makeBannerTex(title, subtitle, bg = '#DC2626', accent = '#FACC15') {
  const c = makeCanvas(1024, 220), x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, 1024, 220);
  x.strokeStyle = accent; x.lineWidth = 14; x.strokeRect(14, 14, 996, 192);
  x.fillStyle = '#FFFFFF'; x.font = '900 84px system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(title, 512, 92);
  x.fillStyle = accent; x.font = 'bold 34px system-ui, sans-serif';
  x.fillText(subtitle, 512, 162);
  return toTex(c, { srgb: true, repeat: false });
}

function makeUkurSandalChartTex() {
  const c = makeCanvas(384, 512), x = c.getContext('2d');
  x.fillStyle = '#FEF9C3'; x.fillRect(0, 0, 384, 512);
  x.strokeStyle = '#DC2626'; x.lineWidth = 12; x.strokeRect(12, 12, 360, 488);
  x.fillStyle = '#DC2626'; x.font = '900 40px system-ui, sans-serif'; x.textAlign = 'center';
  x.fillText('UKUR SANDAL', 192, 66);
  x.fillStyle = '#1E293B'; x.font = 'bold 26px system-ui, sans-serif';
  x.fillText('CEK JODOH GRATIS!', 192, 106);
  // Ruler grid & sandal silhouettes
  x.strokeStyle = '#334155'; x.lineWidth = 4;
  for (let i = 0; i < 6; i++) {
    const ry = 152 + i * 54;
    x.beginPath(); x.moveTo(46, ry); x.lineTo(148, ry); x.stroke();
    x.fillStyle = '#1E293B'; x.font = 'bold 24px monospace'; x.textAlign = 'left';
    x.fillText(`SZ ${37 + i}`, 50, ry - 10);
  }
  // Yellow sandal outline illustration on right side
  x.fillStyle = '#FACC15';
  x.beginPath(); x.ellipse(262, 305, 58, 126, 0.08, 0, PI * 2); x.fill();
  x.strokeStyle = '#1E293B'; x.lineWidth = 6; x.stroke();
  x.fillStyle = '#DC2626'; x.font = '900 32px system-ui, sans-serif'; x.textAlign = 'center';
  x.fillText('SWALLOW?', 262, 315);
  return toTex(c, { srgb: true, repeat: false });
}

function buildMarketStall({
  title,
  sub,
  tarpA,
  tarpB,
  bannerBg,
  kind = 'produce', // 'produce' | 'sandal' | 'sembako'
  seed = 10,
}) {
  const R = mulberry32(seed);
  const g = new THREE.Group();
  const mWood = new THREE.MeshStandardMaterial({ color: '#8A5A32', roughness: 0.80 });
  const mDarkWood = new THREE.MeshStandardMaterial({ color: '#5E3B1E', roughness: 0.84 });
  const mTarp = new THREE.MeshStandardMaterial({ map: makeStripedTarpaulinTex(tarpA, tarpB), roughness: 0.72, side: THREE.DoubleSide });
  const mBulb = new THREE.MeshStandardMaterial({ color: '#FFF7CC', emissive: '#FFD166', emissiveIntensity: 3.0 });

  const W = 2.85, D = 1.65, H = 2.48;
  // 4 Bamboo/Timber corner posts
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      const h = sy < 0 ? H : H - 0.25;
      const post = new THREE.Mesh(boxGeo(0.08, 0.08, h, 0.008), mDarkWood);
      post.position.set(sx * (W * 0.48), sy * (D * 0.46), h * 0.5);
      post.castShadow = post.receiveShadow = true;
      g.add(post);
    }
  }
  // Wooden display counter table
  const counter = new THREE.Mesh(boxGeo(W - 0.08, D * 0.62, 0.76, 0.015), mWood);
  counter.position.set(0, -0.14, 0.38);
  counter.castShadow = counter.receiveShadow = true;
  g.add(counter);
  const topBoard = new THREE.Mesh(boxGeo(W + 0.06, D * 0.68, 0.06, 0.01), mDarkWood);
  topBoard.position.set(0, -0.14, 0.78);
  topBoard.castShadow = topBoard.receiveShadow = true;
  g.add(topBoard);

  // Slanted Striped Tarpaulin Roof Canopy
  const roof = new THREE.Mesh(boxGeo(W + 0.45, D + 0.62, 0.05, 0.01), mTarp);
  roof.position.set(0, -0.05, H - 0.04);
  roof.rotation.x = 0.14;
  roof.castShadow = true;
  g.add(roof);

  // Hanging Market Banner Sign across front roof edge
  const bTex = makeBannerTex(title, sub, bannerBg, '#FDE047');
  const bgPlane = new THREE.PlaneGeometry(W - 0.12, 0.46);
  bgPlane.rotateX(PI / 2);
  const banner = new THREE.Mesh(bgPlane, new THREE.MeshBasicMaterial({ map: bTex }));
  banner.position.set(0, -D * 0.5 - 0.24, H - 0.16);
  g.add(banner);

  // Hanging warm bare market bulb on wire
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.32, 6), mDarkWood);
  wire.rotation.x = PI / 2;
  wire.position.set(0, -0.35, H - 0.22);
  g.add(wire);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), mBulb);
  bulb.position.set(0, -0.35, H - 0.38);
  g.add(bulb);

  // ---- STALL GOODS BY KIND ----
  const zTop = 0.81;
  if (kind === 'produce') {
    const crateColors = ['#E11D48', '#F97316', '#FACC15', '#22C55E'];
    const crateMat = new THREE.MeshStandardMaterial({ color: '#B5834C', roughness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const cx = -0.96 + i * 0.64;
      const crate = new THREE.Mesh(boxGeo(0.54, 0.68, 0.22, 0.01), crateMat);
      crate.position.set(cx, -0.14, zTop + 0.11);
      crate.rotation.x = 0.18;
      crate.castShadow = true;
      g.add(crate);
      const mFruit = new THREE.MeshStandardMaterial({ color: crateColors[i], roughness: 0.45 });
      for (let k = 0; k < 6; k++) {
        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), mFruit);
        ball.position.set(cx + ((k % 3) - 1) * 0.14, -0.22 + Math.floor(k / 3) * 0.18, zTop + 0.24 + (R() * 0.04));
        ball.castShadow = true;
        g.add(ball);
      }
    }
  } else if (kind === 'sandal') {
    // Hilarious meta-stall: Rows of colorful 3D Flip-Flops on table + hanging bar + "UKUR SANDAL" chart!
    const cols = ['#FACC15', '#2563EB', '#EF4444', '#16A34A', '#EC4899', '#F97316', '#06B6D4', '#A855F7'];
    for (let i = 0; i < 6; i++) {
      const sd = buildSandalJepit({ color: cols[i], side: i % 2 ? 'L' : 'R', scale: 0.88 });
      sd.root.position.set(-1.0 + i * 0.40, -0.18, zTop + 0.01);
      sd.root.rotation.z = (R() - 0.5) * 0.25;
      g.add(sd.root);
    }
    // Overhead display rack bar with hanging sandals!
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, W - 0.2, 8), mDarkWood);
    bar.rotation.z = PI / 2;
    bar.position.set(0, -0.68, H - 0.62);
    g.add(bar);
    for (let i = 0; i < 5; i++) {
      const sd = buildSandalJepit({ color: cols[(i + 2) % cols.length], side: 'L', scale: 0.78 });
      sd.root.position.set(-0.88 + i * 0.44, -0.68, H - 0.86);
      sd.root.rotation.x = PI / 2;
      g.add(sd.root);
    }
    // Standing "UKUR SANDAL" wooden signboard next to stall!
    const chartTex = makeUkurSandalChartTex();
    const stand = new THREE.Mesh(boxGeo(0.76, 0.06, 1.02, 0.01), mDarkWood);
    stand.position.set(W * 0.5 + 0.48, -0.25, 0.56);
    stand.rotation.x = -0.14;
    stand.castShadow = true;
    g.add(stand);
    const cg = new THREE.PlaneGeometry(0.68, 0.92);
    cg.rotateX(PI / 2);
    const cFace = new THREE.Mesh(cg, new THREE.MeshBasicMaterial({ map: chartTex }));
    cFace.position.set(W * 0.5 + 0.48, -0.29, 0.56);
    cFace.rotation.x = -0.14;
    g.add(cFace);
  } else {
    // Sembako: plump white rice sacks (karung beras) + colorful snack jars
    const mSack = new THREE.MeshStandardMaterial({ color: '#EAE2CE', roughness: 0.88 });
    const mRedStripe = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.65 });
    for (let i = 0; i < 3; i++) {
      const sx = -0.82 + i * 0.76;
      const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.58, 10), mSack);
      sack.rotation.x = PI / 2;
      sack.position.set(sx, -0.15, zTop + 0.29);
      sack.castShadow = true;
      g.add(sack);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 10), mRedStripe);
      band.rotation.x = PI / 2;
      band.position.set(sx, -0.15, zTop + 0.28);
      g.add(band);
    }
    // Colorful kerupuk/jajanan jars
    for (let j = 0; j < 4; j++) {
      const jar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.10, 0.10, 0.28, 10),
        new THREE.MeshStandardMaterial({ color: ['#F59E0B', '#EF4444', '#22C55E', '#38BDF8'][j], roughness: 0.35 })
      );
      jar.rotation.x = PI / 2;
      jar.position.set(-0.92 + j * 0.58, -0.45, zTop + 0.14);
      g.add(jar);
    }
  }

  return g;
}

export function buildPasarTradisional({
  includeBaksoDining = true,
  includeLight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'pasar_tradisional_01';

  const mPaving = new THREE.MeshStandardMaterial({ color: '#B8B0A0', roughness: 0.90 });
  const mPillar = new THREE.MeshStandardMaterial({ color: '#E11D48', roughness: 0.58 });
  const mGold = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.35, metalness: 0.4 });
  const mWood = new THREE.MeshStandardMaterial({ color: '#7D4F2A', roughness: 0.78 });

  // Slightly raised concrete market apron slab (z top = +0.02, zero Z-fighting!)
  const slab = new THREE.Mesh(boxGeo(12.2, 7.2, 0.04), mPaving);
  slab.position.set(0, 0, 0.0);
  slab.receiveShadow = true;
  root.add(slab);

  // ---- 1. COLORFUL GAPURA PASAR ARCHWAY (Wide frame so stalls & bakso cart read cleanly!) ----
  const gapY = -3.15;
  for (const gx of [-3.0, 3.0]) {
    const pil = new THREE.Mesh(boxGeo(0.42, 0.42, 3.45, 0.015), mPillar);
    pil.position.set(gx, gapY, 1.72);
    pil.castShadow = pil.receiveShadow = true;
    root.add(pil);
    const cap = new THREE.Mesh(boxGeo(0.54, 0.54, 0.18, 0.01), mGold);
    cap.position.set(gx, gapY, 3.48);
    root.add(cap);
  }
  const archBeam = new THREE.Mesh(boxGeo(6.8, 0.36, 0.92, 0.018), mPillar);
  archBeam.position.set(0, gapY, 3.55);
  archBeam.castShadow = true;
  root.add(archBeam);
  const gapTex = makeBannerTex('PASAR RAKYAT', 'BUKAN KENALAN — ADU UKURAN SANDAL!', '#B91C1C', '#FDE047');
  const gp = new THREE.PlaneGeometry(6.3, 0.80);
  gp.rotateX(PI / 2);
  const gFace = new THREE.Mesh(gp, new THREE.MeshBasicMaterial({ map: gapTex }));
  gFace.position.set(0, gapY - 0.19, 3.55);
  root.add(gFace);

  // ---- 2. FESTIVE OVERHEAD BUNTING FLAGS (Anchored neatly to stall roof posts!) ----
  const flagCols = ['#EF4444', '#FACC15', '#3B82F6', '#22C55E', '#EC4899', '#F97316'];
  for (const [p1, p2] of [
    [new THREE.Vector3(-4.95, 1.35, 2.48), new THREE.Vector3(-3.0, gapY, 3.25)],
    [new THREE.Vector3(3.0, gapY, 3.25), new THREE.Vector3(5.20, 1.15, 2.48)],
    [new THREE.Vector3(-4.95, 1.35, 2.48), new THREE.Vector3(5.20, 1.15, 2.48)],
  ]) {
    const mid = p1.clone().add(p2).multiplyScalar(0.5);
    mid.z -= 0.32;
    const curve = new THREE.CatmullRomCurve3([p1, mid, p2]);
    const rope = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 16, 0.012, 5, false),
      new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.9 })
    );
    root.add(rope);
    for (let i = 1; i <= 9; i++) {
      const p = curve.getPoint(i / 10);
      const tri = new THREE.Mesh(
        new THREE.ConeGeometry(0.13, 0.26, 3),
        new THREE.MeshStandardMaterial({ color: flagCols[i % flagCols.length], roughness: 0.65 })
      );
      tri.rotation.x = -PI / 2;
      tri.position.set(p.x, p.y, p.z - 0.13);
      root.add(tri);
    }
  }

  // ---- 3. THREE BUSTLING MARKET STALLS ARRANGED IN OPEN U-ARC (Camera-Friendly!) ----
  const stall1 = buildMarketStall({
    title: 'SAYUR & BUAH SEGAR',
    sub: 'TOMAT • PISANG • CABAI',
    tarpA: '#16A34A', tarpB: '#FEF9C3', bannerBg: '#15803D', kind: 'produce', seed: 11,
  });
  stall1.position.set(-3.75, 2.15, 0.02);
  stall1.rotation.z = -0.10;
  root.add(stall1);

  const stall2 = buildMarketStall({
    title: 'LAPAK UKUR SANDAL',
    sub: 'SWALLOW • EIGER • CEK JODOH',
    tarpA: '#2563EB', tarpB: '#F8FAFC', bannerBg: '#1D4ED8', kind: 'sandal', seed: 22,
  });
  stall2.position.set(0.05, 2.35, 0.02);
  root.add(stall2);

  const stall3 = buildMarketStall({
    title: 'WARUNG SEMBAKO',
    sub: 'BERAS • JAJANAN • MINUMAN',
    tarpA: '#EA580C', tarpB: '#FEF3C7', bannerBg: '#C2410C', kind: 'sembako', seed: 33,
  });
  stall3.position.set(4.10, 1.95, 0.02);
  stall3.rotation.z = 0.16;
  root.add(stall3);

  // ---- 4. WOODEN BAKSO EATING BENCH & LOW TABLE (Ready beside Gerobak Bakso!) ----
  if (includeBaksoDining) {
    const dining = new THREE.Group();
    dining.position.set(-3.6, -1.2, 0.02);
    // Wooden bench
    const seat = new THREE.Mesh(boxGeo(1.95, 0.42, 0.06, 0.01), mWood);
    seat.position.set(0, 0.52, 0.44); seat.castShadow = true; dining.add(seat);
    for (const sx of [-0.78, 0.78]) {
      const leg = new THREE.Mesh(boxGeo(0.08, 0.36, 0.44), mWood);
      leg.position.set(sx, 0.52, 0.22); dining.add(leg);
    }
    // Eating table with kecap/sambal bottles & tissue box
    const tTop = new THREE.Mesh(boxGeo(1.85, 0.68, 0.06, 0.01), mWood);
    tTop.position.set(0, -0.18, 0.74); tTop.castShadow = true; dining.add(tTop);
    for (const sx of [-0.78, 0.78]) {
      for (const sy of [-0.24, 0.24]) {
        const leg = new THREE.Mesh(boxGeo(0.07, 0.07, 0.74), mWood);
        leg.position.set(sx, -0.18 + sy, 0.37); dining.add(leg);
      }
    }
    const mKecap = new THREE.MeshStandardMaterial({ color: '#1C1410', roughness: 0.3 });
    const mSambal = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.3 });
    const mBowl = new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.25 });
    for (const [bx, col] of [[-0.55, mKecap], [-0.40, mSambal]]) {
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.22, 8), col);
      bot.rotation.x = PI / 2; bot.position.set(bx, -0.15, 0.88); dining.add(bot);
    }
    for (const bx of [0.15, 0.55]) {
      const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.06, 0.09, 12), mBowl);
      bowl.rotation.x = PI / 2; bowl.position.set(bx, -0.18, 0.82); dining.add(bowl);
    }
    root.add(dining);
  }

  const dynList = [];
  if (includeLight) {
    const marketLight = new THREE.PointLight('#FFD180', 2.2, 13, 1.6);
    marketLight.position.set(0, 0.2, 3.2);
    root.add(marketLight);
    dynList.push(marketLight);
  }

  batchStaticMeshes(root, dynList, 'pasar_static');

  return { root, update: () => {} };
}
