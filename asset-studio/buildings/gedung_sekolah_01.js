// gedung_sekolah_01.js: Iconic 2-story Roblox School Building ("SDN ROBLOX 01") (Z-up, S = 0.25).
// Features: grand center entrance portico with columns & steps, central clock-tower gable with
// readable analog clock face, symmetrical rows of recessed glowing classroom windows, terracotta
// pitched roofs, signboard, and front flagpole with animated waving Indonesian red-white flag!
import * as THREE from 'three';
import { makeCanvas, toTex, boxGeo, projBoxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

export function buildGedungSekolah({
  schoolName = 'SDN ROBLOX 01',
  wallColor = '#F3E7CC',
  roofColor = '#A34332',
  trimColor = '#FAF6ED',
  includeFlagpole = true,
  includeLight = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'gedung_sekolah_01';

  // Procedural Terracotta Roof Tile Texture (Albedo + Bump) so school roof has crisp tile relief!
  const roofTex = (() => {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    const cb = makeCanvas(256, 256), xb = cb.getContext('2d');
    const base = new THREE.Color(roofColor);
    const rows = 8, cols = 6, rh = 256 / rows, cw = 256 / cols;
    x.fillStyle = '#3A1712'; x.fillRect(0, 0, 256, 256);
    xb.fillStyle = '#242424'; xb.fillRect(0, 0, 256, 256);
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const px = col * cw + off, py = r * rh;
        const shift = ((r * 7 + col * 13) % 5 - 2) * 0.025;
        const tc = base.clone().offsetHSL(0, 0, shift);
        const g = x.createLinearGradient(0, py, 0, py + rh);
        g.addColorStop(0, '#' + tc.clone().offsetHSL(0, 0, -0.05).getHexString());
        g.addColorStop(0.85, '#' + tc.getHexString());
        g.addColorStop(1, '#' + tc.clone().offsetHSL(0, 0, -0.14).getHexString());
        x.fillStyle = g; x.fillRect(px + 1.5, py + 1, cw - 3, rh - 2);
        const bg = xb.createLinearGradient(0, py, 0, py + rh);
        bg.addColorStop(0, '#606060'); bg.addColorStop(0.88, '#EFEFEF'); bg.addColorStop(1, '#1A1A1A');
        xb.fillStyle = bg; xb.fillRect(px + 1.5, py + 1, cw - 3, rh - 2);
      }
    }
    return { map: toTex(c, { srgb: true }), bumpMap: toTex(cb, { srgb: false }) };
  })();

  const mWall = new THREE.MeshStandardMaterial({ color: wallColor, roughness: 0.84 });
  const mTrim = new THREE.MeshStandardMaterial({ color: trimColor, roughness: 0.56 });
  const mRoof = new THREE.MeshStandardMaterial({
    map: roofTex.map,
    bumpMap: roofTex.bumpMap,
    bumpScale: 0.045,
    roughness: 0.9,
  });
  mRoof.userData.tile = 0.75;
  const mBrickBase = new THREE.MeshStandardMaterial({ color: '#94523E', roughness: 0.88 });
  const mConcrete = new THREE.MeshStandardMaterial({ color: '#CEC8BC', roughness: 0.88 });
  const mDoor = new THREE.MeshStandardMaterial({ color: '#6E452A', roughness: 0.52 });
  const mMetal = new THREE.MeshStandardMaterial({ color: '#C6CED8', roughness: 0.35, metalness: 0.72 });
  const mGlass = new THREE.MeshPhysicalMaterial({
    color: '#B6D4E8',
    roughness: 0.08,
    transparent: true,
    opacity: 0.35,
    clearcoat: 1.0,
  });

  // Warm classroom window interior glow
  const winTex = (() => {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 16, 128, 128, 175);
    g.addColorStop(0, '#FFF8D8'); g.addColorStop(0.55, '#FFC66E'); g.addColorStop(1, '#9A542B');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    // Subtle green chalkboard silhouette inside classroom
    x.fillStyle = 'rgba(42, 86, 56, 0.32)'; x.fillRect(36, 95, 184, 72);
    return toTex(c, { srgb: true, repeat: false });
  })();
  const mClassGlow = new THREE.MeshStandardMaterial({
    map: winTex, emissive: '#FFBA5E', emissiveMap: winTex, emissiveIntensity: 1.25, roughness: 0.55,
  });

  // School Name Signboard Texture
  const signTex = (() => {
    const c = makeCanvas(768, 144), x = c.getContext('2d');
    x.fillStyle = '#204B85'; x.fillRect(0, 0, 768, 144);
    x.strokeStyle = '#F5CC54'; x.lineWidth = 10; x.strokeRect(10, 10, 748, 124);
    x.fillStyle = '#FFFFFF'; x.font = 'bold 66px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(schoolName, 384, 74);
    return toTex(c, { srgb: true, repeat: false });
  })();
  const mSign = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 });

  // Analog School Clock Face Texture (set to 4:15 PM sore!)
  const clockTex = (() => {
    const c = makeCanvas(256, 256), x = c.getContext('2d');
    x.fillStyle = '#FFF9EA';
    x.beginPath(); x.arc(128, 128, 122, 0, PI * 2); x.fill();
    x.strokeStyle = '#2C323B'; x.lineWidth = 14; x.stroke();
    // Hour ticks
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * PI * 2;
      x.lineWidth = i % 3 === 0 ? 7 : 3;
      x.beginPath();
      x.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
      x.lineTo(128 + Math.cos(a) * 106, 128 + Math.sin(a) * 106);
      x.stroke();
    }
    // Hands showing ~4:15 PM (sore pulang sekolah!)
    x.lineCap = 'round'; x.strokeStyle = '#1E2228';
    x.lineWidth = 10;
    x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 56, 128 + 36); x.stroke(); // hour hand ~4
    x.lineWidth = 7;
    x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 82, 128 - 4); x.stroke();  // minute hand ~15
    x.fillStyle = '#D93B2E';
    x.beginPath(); x.arc(128, 128, 9, 0, PI * 2); x.fill();
    return toTex(c, { srgb: true, repeat: false });
  })();
  const mClock = new THREE.MeshStandardMaterial({
    map: clockTex, emissive: '#FFF0C4', emissiveMap: clockTex, emissiveIntensity: 0.4, roughness: 0.35,
  });

  const addBox = (size, loc, mat, bevel = 0.016, rot = null) => {
    const [w, d, h] = size;
    const g = mat.userData?.tile ? projBoxGeo(w, d, h, bevel, mat.userData.tile) : boxGeo(w, d, h, bevel);
    const m = new THREE.Mesh(g, mat);
    m.position.set(loc[0], loc[1], loc[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.castShadow = !(mat.emissiveIntensity > 1.1);
    m.receiveShadow = true;
    root.add(m);
    return m;
  };

  // Main 2-story rectangular school wing (W=12.4m, D=5.2m, H=5.4m)
  const W = 12.4, D = 5.2, plinth = 0.42, H1 = 2.65, H2 = 2.55;
  const topZ = plinth + H1 + H2;
  const frontY = -D / 2;

  addBox([W + 0.2, D + 0.2, plinth], [0, 0, plinth / 2], mBrickBase, 0.015);
  addBox([W + 0.3, D + 0.3, 0.08], [0, 0, plinth + 0.02], mConcrete, 0.01);
  addBox([W, D, H1 + H2], [0, 0, plinth + (H1 + H2) / 2], mWall, 0.02);
  // Horizontal floor divider trim + upper cornice
  addBox([W + 0.18, D + 0.18, 0.14], [0, 0, plinth + H1], mTrim, 0.012);
  addBox([W + 0.24, D + 0.24, 0.18], [0, 0, topZ - 0.04], mTrim, 0.012);

  // Main pitched gable roof across full width
  const rRise = 1.95, halfD = D / 2 + 0.48;
  const rAng = Math.atan2(rRise, D / 2);
  const rSlope = Math.hypot(halfD, halfD * Math.tan(rAng));
  const ridgeZ = topZ + rRise;
  // Gable side triangles
  {
    const sh = new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, rRise)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: W, bevelEnabled: false });
    g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, -W / 2, 1, 0, 0, 0, 0, 1, 0, topZ, 0, 0, 0, 1));
    const m = new THREE.Mesh(g, mWall); m.castShadow = m.receiveShadow = true; root.add(m);
  }
  for (const sy of [-1, 1]) {
    const my = sy * (halfD * 0.5);
    const mz = ridgeZ - (halfD * 0.5) * Math.tan(rAng) + 0.06;
    addBox([W + 0.82, rSlope, 0.14], [0, my, mz], mRoof, 0.016, [-sy * rAng, 0, 0]);
  }
  addBox([W + 0.88, 0.22, 0.14], [0, 0, ridgeZ + 0.11], mTrim, 0.02);

  // ---- Grand Central Entrance Portico + Clock-Tower Cross-Gable!
  const cW = 3.8, cD = 1.45;
  // Portico steps & platform
  addBox([cW + 0.4, cD + 0.2, plinth], [0, frontY - cD / 2, plinth / 2], mConcrete, 0.012);
  for (let s = 0; s < 3; s++) {
    const sh = plinth - (s + 1) * 0.12;
    addBox([2.8, 0.34, Math.max(0.06, sh)], [0, frontY - cD - 0.22 - s * 0.3, Math.max(0.06, sh) / 2], mConcrete, 0.008);
  }
  // 4 Classical White School Columns supporting portico pediment
  for (const cx of [-cW / 2 + 0.24, -0.78, 0.78, cW / 2 - 0.24]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, H1 - 0.1, 12), mTrim);
    col.rotation.x = PI / 2;
    col.position.set(cx, frontY - cD + 0.22, plinth + (H1 - 0.1) / 2);
    col.castShadow = col.receiveShadow = true;
    root.add(col);
  }
  // Portico entablature & School Signboard ("SDN ROBLOX 01")
  addBox([cW + 0.3, cD + 0.26, 0.62], [0, frontY - cD / 2, plinth + H1 + 0.18], mTrim, 0.015);
  const sg = new THREE.PlaneGeometry(cW - 0.12, 0.58);
  sg.rotateX(PI / 2);
  const sFace = new THREE.Mesh(sg, mSign);
  sFace.position.set(0, frontY - cD - 0.14, plinth + H1 + 0.18);
  root.add(sFace);

  // Central protruding 2nd-floor bay + triangular pediment with Clock Face!
  addBox([cW - 0.2, 0.55, H2 + 0.1], [0, frontY - 0.25, plinth + H1 + H2 / 2], mWall, 0.016);
  const cRise = 1.65;
  {
    const sh = new THREE.Shape([new THREE.Vector2(-(cW - 0.2) / 2, 0), new THREE.Vector2((cW - 0.2) / 2, 0), new THREE.Vector2(0, cRise)]);
    const g = new THREE.ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: false });
    g.applyMatrix4(new THREE.Matrix4().set(1, 0, 0, 0, 0, 0, -1, 1.1, 0, 1, 0, topZ, 0, 0, 0, 1));
    const m = new THREE.Mesh(g, mTrim); m.position.y = frontY + 0.52; m.castShadow = true; root.add(m);
  }
  const cHalf = cW / 2 + 0.25;
  const cAng = Math.atan2(cRise, (cW - 0.2) / 2);
  const cSlope = Math.hypot(cHalf, cHalf * Math.tan(cAng));
  for (const sx of [-1, 1]) {
    const mx = sx * (cHalf * 0.5);
    const mz = topZ + cRise - (cHalf * 0.5) * Math.tan(cAng) + 0.05;
    addBox([cSlope, 2.55, 0.12], [mx, frontY + 0.45, mz], mRoof, 0.014, [0, sx * cAng, 0]);
  }
  // Analog School Clock Face mounted in central gable!
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.54, 0.1, 24), mTrim);
  clockRim.position.set(0, frontY - 0.58, topZ + 0.65); root.add(clockRim);
  const clockDisk = new THREE.Mesh(new THREE.CircleGeometry(0.48, 24), mClock);
  clockDisk.rotation.x = PI / 2;
  clockDisk.position.set(0, frontY - 0.64, topZ + 0.65);
  root.add(clockDisk);

  // Double Wooden School Entrance Doors
  addBox([2.15, 0.12, 2.15], [0, frontY - 0.04, plinth + 1.075], mTrim, 0.012);
  for (const sx of [-0.48, 0.48]) {
    addBox([0.92, 0.08, 2.02], [sx, frontY - 0.03, plinth + 1.01], mDoor, 0.01);
    const dg = new THREE.PlaneGeometry(0.56, 0.72);
    dg.rotateX(PI / 2);
    const db = new THREE.Mesh(dg, mClassGlow);
    db.position.set(sx, frontY - 0.075, plinth + 1.38); root.add(db);
  }

  // Symmetrical Classroom Windows across Floor 1 & Floor 2
  const addClassWin = (wx, wy, wz, ww = 1.45, wh = 1.25) => {
    addBox([ww + 0.16, 0.11, wh + 0.16], [wx, wy - 0.03, wz], mTrim, 0.01);
    addBox([ww + 0.24, 0.16, 0.07], [wx, wy - 0.06, wz - wh / 2 - 0.08], mTrim, 0.008);
    const pg = new THREE.PlaneGeometry(ww - 0.02, wh - 0.02);
    pg.rotateX(PI / 2);
    const b = new THREE.Mesh(pg, mClassGlow); b.position.set(wx, wy - 0.09, wz); root.add(b);
    const p = new THREE.Mesh(pg, mGlass); p.position.set(wx, wy - 0.1, wz); root.add(p);
    addBox([0.045, 0.04, wh], [wx, wy - 0.1, wz], mTrim, 0.004);
    addBox([ww, 0.04, 0.045], [wx, wy - 0.1, wz + 0.05], mTrim, 0.004);
  };

  for (const wx of [-4.65, -2.85, 2.85, 4.65]) {
    addClassWin(wx, frontY, plinth + 1.42);
    addClassWin(wx, frontY, plinth + H1 + 1.35);
  }
  // Center 2nd-floor triple window above entrance
  addClassWin(0, frontY - 0.5, plinth + H1 + 1.38, 2.2, 1.32);

  // Front Schoolyard Flagpole with Animated Waving Red-White Indonesian Flag!
  let flagMesh = null;
  let flagBasePos = null;
  if (includeFlagpole) {
    const fx = -5.2, fy = frontY - 2.6;
    addBox([0.95, 0.95, 0.24], [fx, fy, 0.12], mConcrete, 0.012);
    addBox([0.62, 0.62, 0.24], [fx, fy, 0.36], mConcrete, 0.012);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.06, 6.2, 10), mMetal);
    pole.rotation.x = PI / 2; pole.position.set(fx, fy, 0.48 + 3.1); pole.castShadow = true; root.add(pole);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: '#E8BC4A', roughness: 0.25, metalness: 0.85 }));
    finial.position.set(fx, fy, 6.72); root.add(finial);

    // Indonesian Red-White Flag canvas texture
    const fc = makeCanvas(256, 160), fctx = fc.getContext('2d');
    fctx.fillStyle = '#DA291C'; fctx.fillRect(0, 0, 256, 80);
    fctx.fillStyle = '#F7F7F5'; fctx.fillRect(0, 80, 256, 80);
    const fTex = toTex(fc, { srgb: true, repeat: false });
    const fGeo = new THREE.PlaneGeometry(1.35, 0.84, 12, 4);
    fGeo.rotateX(PI / 2);
    fGeo.translate(0.675, 0, 0); // anchor left edge at flagpole
    flagBasePos = new Float32Array(fGeo.attributes.position.array);
    flagMesh = new THREE.Mesh(fGeo, new THREE.MeshStandardMaterial({ map: fTex, roughness: 0.72, side: THREE.DoubleSide }));
    flagMesh.position.set(fx + 0.04, fy, 6.18);
    flagMesh.castShadow = true;
    root.add(flagMesh);
  }

  batchStaticMeshes(root, flagMesh ? [flagMesh] : [], 'gedung_sekolah_01_merged');

  let pl = null;
  if (includeLight) {
    pl = new THREE.PointLight('#FFC26A', 4.6, 11.0, 1.85);
    pl.position.set(0, frontY - cD * 0.6, plinth + H1 - 0.35);
    root.add(pl);
  }

  function update(t) {
    if (!flagMesh || !flagBasePos) return;
    const pos = flagMesh.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const bx = flagBasePos[i * 3];
      const by = flagBasePos[i * 3 + 1];
      const bz = flagBasePos[i * 3 + 2];
      const pin = bx / 1.35; // 0 at pole, 1 at flying edge
      const wave = Math.sin(t * 3.8 - bx * 4.2) * 0.11 * pin + Math.sin(t * 2.1 - bx * 2.5) * 0.04 * pin;
      pos.setXYZ(i, bx, by + wave, bz + Math.cos(t * 3.0 - bx * 3.5) * 0.025 * pin);
    }
    pos.needsUpdate = true;
    flagMesh.geometry.computeVertexNormals();
  }

  function setLightsIntensity(mult = 1.0) {
    mClassGlow.emissiveIntensity = 0.25 + 1.05 * mult;
    mClock.emissiveIntensity = 0.15 + 0.3 * mult;
    if (pl) pl.intensity = 4.6 * mult;
  }

  return { group: root, update, setLightsIntensity, light: pl };
}
