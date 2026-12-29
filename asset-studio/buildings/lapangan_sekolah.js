// lapangan_sekolah.js: Complete Indonesian School Yard, Basketball/Ceremony Court, Perimeter Fence,
// Entrance Gate ("SDN ROBLOX 01"), Guard Booth & Bleacher Benches (Z-up, front gate = -Y, S = 0.25).
// Pairs seamlessly with buildings/gedung_sekolah_01.js to form a complete bustling school complex!
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

function makeCourtTex() {
  const c = makeCanvas(1024, 640), x = c.getContext('2d');
  // Textured outdoor concrete/acrylic green-terracotta school basketball & ceremony court!
  x.fillStyle = '#B8B4A8'; x.fillRect(0, 0, 1024, 640);
  // Subtle concrete grid outside court
  x.strokeStyle = 'rgba(70,66,60,0.16)'; x.lineWidth = 2;
  for (let gx = 0; gx < 1024; gx += 64) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, 640); x.stroke(); }
  for (let gy = 0; gy < 640; gy += 64) { x.beginPath(); x.moveTo(0, gy); x.lineTo(1024, gy); x.stroke(); }

  // Painted play surface (classic Indonesian school green + terracotta key zones!)
  const padX = 72, padY = 58, cw = 1024 - padX * 2, ch = 640 - padY * 2;
  x.fillStyle = '#3B6F56'; x.fillRect(padX, padY, cw, ch);
  // Inner key paint (left & right)
  x.fillStyle = '#B84A39';
  x.fillRect(padX, 320 - 82, 162, 164);
  x.fillRect(padX + cw - 162, 320 - 82, 162, 164);
  // Center jump circle
  x.beginPath(); x.arc(512, 320, 74, 0, PI * 2); x.fill();

  // Crisp white court lines
  x.strokeStyle = '#F7F5EE'; x.lineWidth = 7;
  x.strokeRect(padX, padY, cw, ch);
  // Half-court line & center circle
  x.beginPath(); x.moveTo(512, padY); x.lineTo(512, padY + ch); x.stroke();
  x.beginPath(); x.arc(512, 320, 74, 0, PI * 2); x.stroke();
  x.beginPath(); x.arc(512, 320, 18, 0, PI * 2); x.stroke();
  // Key rectangles & free throw semicircles
  x.strokeRect(padX, 320 - 82, 162, 164);
  x.strokeRect(padX + cw - 162, 320 - 82, 162, 164);
  x.beginPath(); x.arc(padX + 162, 320, 62, -PI / 2, PI / 2); x.stroke();
  x.beginPath(); x.arc(padX + cw - 162, 320, 62, PI / 2, -PI / 2); x.stroke();
  // 3-point arcs
  x.beginPath(); x.arc(padX + 42, 320, 210, -PI * 0.43, PI * 0.43); x.stroke();
  x.beginPath(); x.arc(padX + cw - 42, 320, 210, PI * 0.57, PI * 1.43); x.stroke();

  return toTex(c, { srgb: true, repeat: false });
}

function makeGateArchTex(name) {
  const c = makeCanvas(768, 160), x = c.getContext('2d');
  x.fillStyle = '#1E3A68'; x.fillRect(0, 0, 768, 160);
  x.strokeStyle = '#F4C94B'; x.lineWidth = 10; x.strokeRect(10, 10, 748, 140);
  x.fillStyle = '#FFFDF5'; x.font = '900 54px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(name, 384, 66);
  x.fillStyle = '#FFE07A'; x.font = 'bold 24px sans-serif';
  x.fillText('SELAMAT DATANG · CERDAS · BERKARAKTER', 384, 118);
  return toTex(c, { srgb: true, repeat: false });
}

function makeBackboardTex() {
  const c = makeCanvas(256, 192), x = c.getContext('2d');
  x.fillStyle = '#F7F8FA'; x.fillRect(0, 0, 256, 192);
  x.strokeStyle = '#D93B2B'; x.lineWidth = 14; x.strokeRect(8, 8, 240, 176);
  x.lineWidth = 10; x.strokeRect(86, 84, 84, 68);
  return toTex(c, { srgb: true, repeat: false });
}

export function buildLapanganSekolah({
  schoolName = 'SDN ROBLOX 01',
  width = 21.0,
  depth = 14.0,
  includeGate = true,
  includeFence = true,
  includeHoops = true,
  includeGuardBooth = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'lapangan_sekolah_01';

  const mConcrete = new THREE.MeshStandardMaterial({ color: '#BDB8AC', roughness: 0.88 });
  const mWall = new THREE.MeshStandardMaterial({ color: '#EFE8D8', roughness: 0.86 });
  const mWallCap = new THREE.MeshStandardMaterial({ color: '#9E332C', roughness: 0.78 });
  const mIron = new THREE.MeshStandardMaterial({ color: '#262C36', roughness: 0.48, metalness: 0.65 });
  const mPole = new THREE.MeshStandardMaterial({ color: '#DCE3EC', roughness: 0.35, metalness: 0.6 });
  const mHoop = new THREE.MeshStandardMaterial({ color: '#E85D2A', roughness: 0.38, metalness: 0.4 });
  const mNet = new THREE.MeshStandardMaterial({ color: '#F6F7FA', roughness: 0.75, wireframe: true });
  const mWood = new THREE.MeshStandardMaterial({ color: '#8C5B34', roughness: 0.74 });
  const mRoof = new THREE.MeshStandardMaterial({ color: '#A83228', roughness: 0.88 });
  const mGlass = new THREE.MeshStandardMaterial({
    color: '#FFE0A3',
    emissive: '#FFAE52',
    emissiveIntensity: 1.0,
    roughness: 0.25,
  });

  const addBox = (size, loc, mat, bevel = 0.015, rot = null) => {
    const m = new THREE.Mesh(boxGeo(size[0], size[1], size[2], bevel), mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // 1. Concrete School Yard Slab (z = 0..0.10) + Painted Basketball/Ceremony Court
  const yardZ = 0.10;
  addBox([width, depth, yardZ], [0, 0, yardZ / 2], mConcrete, 0);

  const courtW = Math.min(width - 4.2, 15.2);
  const courtD = Math.min(depth - 3.6, 9.4);
  const courtMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(courtW, courtD),
    new THREE.MeshStandardMaterial({ map: makeCourtTex(), roughness: 0.82 })
  );
  courtMesh.position.set(0, -0.35, yardZ + 0.006);
  courtMesh.receiveShadow = true;
  root.add(courtMesh);

  // 2. Twin Basketball Hoops (Left -X and Right +X ends of the court!)
  if (includeHoops) {
    const mBack = new THREE.MeshStandardMaterial({ map: makeBackboardTex(), roughness: 0.38 });
    for (const sx of [-1, 1]) {
      const hx = sx * (courtW / 2 - 0.35);
      const hy = -0.35;
      // Heavy steel base pad + vertical mast + angled overhang arm
      addBox([0.52, 0.52, 0.24], [hx + sx * 0.45, hy, yardZ + 0.12], mIron, 0.015);
      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, 3.15, 10), mPole);
      mast.rotation.x = PI / 2; mast.position.set(hx + sx * 0.45, hy, yardZ + 1.68); mast.castShadow = true; root.add(mast);
      addBox([0.92, 0.10, 0.10], [hx + sx * 0.05, hy, yardZ + 2.95], mPole, 0.01);
      // Backboard
      addBox([0.06, 1.38, 0.96], [hx - sx * 0.38, hy, yardZ + 3.05], mPole, 0.01);
      const bbGeo = new THREE.PlaneGeometry(1.32, 0.90);
      bbGeo.rotateX(PI / 2); bbGeo.rotateZ(sx > 0 ? -PI / 2 : PI / 2);
      const bb = new THREE.Mesh(bbGeo, mBack);
      bb.position.set(hx - sx * 0.42, hy, yardZ + 3.05);
      root.add(bb);
      // Orange steel rim + net
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 8, 16), mHoop);
      rim.position.set(hx - sx * 0.68, hy, yardZ + 2.74);
      root.add(rim);
      const net = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.36, 10, 2, true), mNet);
      net.rotation.x = PI / 2; net.position.set(hx - sx * 0.68, hy, yardZ + 2.55);
      root.add(net);
    }
  }

  // 3. Bleacher Benches along side edge (+Y / sides)
  for (const bx of [-4.2, 4.2]) {
    const by = courtD / 2 + 0.65;
    addBox([3.2, 0.44, 0.07], [bx, by, yardZ + 0.42], mWood, 0.01);
    addBox([3.2, 0.44, 0.07], [bx, by + 0.48, yardZ + 0.78], mWood, 0.01);
    for (const lx of [-1.35, 0, 1.35]) {
      addBox([0.08, 0.96, 0.42], [bx + lx, by + 0.24, yardZ + 0.21], mIron, 0.008);
      addBox([0.08, 0.46, 0.36], [bx + lx, by + 0.48, yardZ + 0.60], mIron, 0.008);
    }
  }

  // 4. School Perimeter Wall + Iron Picket Fence (front -Y with wide open gate + left/right sides)
  const gateW = 5.4;
  if (includeFence) {
    const addFenceSpan = (x1, y1, x2, y2) => {
      const dx = x2 - x1, dy = y2 - y1;
      const len = Math.hypot(dx, dy);
      if (len < 0.2) return;
      const ang = Math.atan2(dy, dx);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      // Low plastered masonry wall (0.72m) + red cap + iron fence bars up to 1.65m
      addBox([len, 0.22, 0.72], [mx, my, yardZ + 0.36], mWall, 0.01, [0, 0, ang]);
      addBox([len + 0.04, 0.26, 0.08], [mx, my, yardZ + 0.74], mWallCap, 0.008, [0, 0, ang]);
      // Top & bottom iron rails
      addBox([len, 0.05, 0.05], [mx, my, yardZ + 1.62], mIron, 0.005, [0, 0, ang]);
      addBox([len, 0.05, 0.05], [mx, my, yardZ + 0.90], mIron, 0.005, [0, 0, ang]);
      const pickets = Math.max(3, Math.floor(len / 0.34));
      for (let i = 0; i <= pickets; i++) {
        const f = i / pickets;
        const px = x1 + dx * f, py = y1 + dy * f;
        addBox([0.035, 0.035, 0.86], [px, py, yardZ + 1.24], mIron, 0.003, [0, 0, ang]);
      }
      // Masonry pillars at ends
      for (const [px, py] of [[x1, y1], [x2, y2]]) {
        addBox([0.36, 0.36, 1.78], [px, py, yardZ + 0.89], mWall, 0.015);
        addBox([0.42, 0.42, 0.10], [px, py, yardZ + 1.82], mWallCap, 0.01);
      }
    };

    const frontY = -depth / 2 + 0.16;
    const sideX = width / 2 - 0.16;
    // Front fence left & right of main gate
    addFenceSpan(-sideX, frontY, -gateW / 2, frontY);
    addFenceSpan(gateW / 2, frontY, sideX, frontY);
    // Left & Right side fences
    addFenceSpan(-sideX, frontY, -sideX, depth / 2 - 0.16);
    addFenceSpan(sideX, frontY, sideX, depth / 2 - 0.16);
  }

  // 5. Iconic Indonesian School Arch Gate ("SDN ROBLOX 01")
  if (includeGate) {
    const gy = -depth / 2 + 0.16;
    for (const sx of [-1, 1]) {
      addBox([0.58, 0.58, 3.25], [sx * (gateW / 2 + 0.18), gy, yardZ + 1.625], mWall, 0.02);
      addBox([0.68, 0.68, 0.14], [sx * (gateW / 2 + 0.18), gy, yardZ + 3.30], mWallCap, 0.015);
      // Open swinging iron picket gate leaves folded neatly inward
      const gxLeaf = sx * (gateW / 2 - 0.14);
      addBox([0.05, 1.80, 0.05], [gxLeaf, gy + 0.94, yardZ + 1.54], mIron, 0.005);
      addBox([0.05, 1.80, 0.05], [gxLeaf, gy + 0.94, yardZ + 0.24], mIron, 0.005);
      for (let b = 0; b <= 6; b++) {
        addBox([0.04, 0.04, 1.32], [gxLeaf, gy + 0.08 + b * 0.28, yardZ + 0.89], mIron, 0.003);
      }
    }
    // Overhead signboard beam
    const signW = gateW + 1.1;
    addBox([signW, 0.48, 0.96], [0, gy, yardZ + 3.55], mWall, 0.02);
    addBox([signW + 0.24, 0.72, 0.16], [0, gy, yardZ + 4.08], mWallCap, 0.02);
    const gateTex = makeGateArchTex(schoolName);
    const mGateSign = new THREE.MeshStandardMaterial({ map: gateTex, roughness: 0.42 });
    const gFront = new THREE.PlaneGeometry(signW - 0.24, 0.82);
    gFront.rotateX(PI / 2);
    const gf = new THREE.Mesh(gFront, mGateSign);
    gf.position.set(0, gy - 0.25, yardZ + 3.55);
    root.add(gf);
    const gBack = new THREE.PlaneGeometry(signW - 0.24, 0.82);
    gBack.rotateX(PI / 2); gBack.rotateZ(PI);
    const gb = new THREE.Mesh(gBack, mGateSign);
    gb.position.set(0, gy + 0.25, yardZ + 3.55);
    root.add(gb);
  }

  // 6. School Security Guard Booth (Pos Satpam Sekolah) right inside gate!
  if (includeGuardBooth) {
    const gx = gateW / 2 + 1.65, gy = -depth / 2 + 1.35;
    addBox([1.75, 1.55, 2.05], [gx, gy, yardZ + 1.025], mWall, 0.02);
    addBox([2.15, 1.95, 0.22], [gx, gy, yardZ + 2.16], mRoof, 0.025);
    addBox([1.12, 0.06, 0.78], [gx, gy - 0.78, yardZ + 1.32], mGlass, 0.01);
    addBox([0.06, 0.96, 0.78], [gx - 0.88, gy, yardZ + 1.32], mGlass, 0.01);
  }

  batchStaticMeshes(root, [], 'lapangan_sekolah_01_static_merged');

  return {
    group: root,
    width,
    depth,
    yardZ,
    gatePos: [0, -depth / 2, yardZ],
  };
}
