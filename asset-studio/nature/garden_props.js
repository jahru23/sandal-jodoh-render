// garden_props.js: Roblox Street & Yard Landscaping Props (Z-up, S = 0.25).
// Exports: buildFloweringBush, buildPlanterPot, buildGardenRocks, buildHedgeSegment, buildGrassTuftCluster.
// Designed for sidewalks, front yards, schools, minimarket storefronts, and park corners.
import * as THREE from 'three';
import { mulberry32, boxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

// ---------------------------------------------------------------------------
// 1. Flowering Bush (Semak Berbunga)
// ---------------------------------------------------------------------------
export function buildFloweringBush({
  width = 1.15,
  height = 0.72,
  leafColor = '#3C7A3D',
  flowerColors = ['#F25F5C', '#F7C948', '#FFF5DC'],
  includeFlowers = true,
  seed = 19,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'flowering_bush';

  const mLeaf = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.84, flatShading: true });
  const mLeafHi = new THREE.MeshStandardMaterial({ color: '#589D4A', roughness: 0.8, flatShading: true });
  const mSoil = new THREE.MeshStandardMaterial({ color: '#4F3A2B', roughness: 0.94 });

  // Subtle soil mound under bush
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.44, width * 0.5, 0.08, 10), mSoil);
  soil.rotation.x = PI / 2; soil.position.z = 0.04; soil.receiveShadow = true; root.add(soil);

  // Overlapping organic foliage clusters
  const s = width / 1.15;
  const puffs = [
    [0, 0, height * 0.48, 0.44 * s, true],
    [-0.32 * s, 0.06 * s, height * 0.36, 0.34 * s, false],
    [0.34 * s, -0.05 * s, height * 0.38, 0.35 * s, false],
    [0.05 * s, 0.26 * s, height * 0.34, 0.30 * s, false],
    [-0.08 * s, -0.24 * s, height * 0.35, 0.31 * s, true],
  ];
  for (const [px, py, pz, r, hi] of puffs) {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), hi ? mLeafHi : mLeaf);
    m.scale.set(1.05, 1.0, 0.86);
    m.position.set(px, py, pz);
    m.rotation.set(R() * 2, R() * 2, R() * 2);
    m.castShadow = m.receiveShadow = true;
    root.add(m);
  }

  if (includeFlowers) {
    const fMats = flowerColors.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 }));
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * PI * 2 + R() * 0.4;
      const dist = (0.18 + R() * 0.32) * s;
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065 * s, 0), fMats[i % fMats.length]);
      fl.position.set(Math.cos(a) * dist, Math.sin(a) * dist, height * (0.48 + R() * 0.42));
      root.add(fl);
    }
  }

  batchStaticMeshes(root, [], 'flowering_bush_static_merged');
  return { group: root };
}

// ---------------------------------------------------------------------------
// 2. Planter Pot (Pot Terakota / Box Tanaman Minimalis)
// ---------------------------------------------------------------------------
export function buildPlanterPot({
  style = 'terracotta', // 'terracotta' | 'modern'
  plant = 'flowers',    // 'flowers' | 'shrub' | 'tropical'
  seed = 41,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = `planter_${style}`;

  const mTerra = new THREE.MeshStandardMaterial({ color: '#C26442', roughness: 0.78 });
  const mStone = new THREE.MeshStandardMaterial({ color: '#D6D2C9', roughness: 0.82 });
  const mTrim = new THREE.MeshStandardMaterial({ color: '#4B525E', roughness: 0.72 });
  const mSoil = new THREE.MeshStandardMaterial({ color: '#4A3628', roughness: 0.95 });
  const mLeaf = new THREE.MeshStandardMaterial({ color: '#3E8242', roughness: 0.76, flatShading: true });
  const mLeafHi = new THREE.MeshStandardMaterial({ color: '#5DA84D', roughness: 0.74, flatShading: true });
  const mFlowerA = new THREE.MeshStandardMaterial({ color: '#F26457', roughness: 0.55 });
  const mFlowerB = new THREE.MeshStandardMaterial({ color: '#F7C948', roughness: 0.55 });

  let soilZ = 0.46;
  if (style === 'terracotta') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.44, 12), mTerra);
    pot.rotation.x = PI / 2; pot.position.z = 0.22; pot.castShadow = pot.receiveShadow = true; root.add(pot);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.29, 0.08, 12), mTerra);
    rim.rotation.x = PI / 2; rim.position.z = 0.44; rim.castShadow = true; root.add(rim);
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.04, 10), mSoil);
    soil.rotation.x = PI / 2; soil.position.z = 0.45; root.add(soil);
    soilZ = 0.47;
  } else {
    // Sleek rectangular street planter box (modern concrete + dark band)
    const base = new THREE.Mesh(boxGeo(1.18, 0.52, 0.48, 0.02), mStone);
    base.position.set(0, 0, 0.24); base.castShadow = base.receiveShadow = true; root.add(base);
    const band = new THREE.Mesh(boxGeo(1.21, 0.55, 0.08, 0.01), mTrim);
    band.position.set(0, 0, 0.45); band.castShadow = true; root.add(band);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.40, 0.04), mSoil);
    soil.position.set(0, 0, 0.47); root.add(soil);
    soilZ = 0.49;
  }

  const slots = style === 'modern' ? [-0.34, 0.0, 0.34] : [0.0];
  for (const sx of slots) {
    if (plant === 'tropical') {
      // Fan of stylized spiky/tropical leaves (lidah mertua / aglaonema look)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * PI * 2 + R() * 0.3;
        const leaf = new THREE.Mesh(boxGeo(0.12, 0.035, 0.48 + R() * 0.14, 0.008), i % 2 === 0 ? mLeaf : mLeafHi);
        leaf.position.set(sx + Math.cos(a) * 0.11, Math.sin(a) * 0.11, soilZ + 0.22);
        leaf.rotation.set(-Math.sin(a) * 0.38, Math.cos(a) * 0.38, a);
        leaf.castShadow = true;
        root.add(leaf);
      }
    } else {
      const r = style === 'modern' ? 0.24 : 0.26;
      const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), sx === 0 ? mLeafHi : mLeaf);
      bush.scale.set(1.0, 0.92, 0.92);
      bush.position.set(sx, 0, soilZ + r * 0.72);
      bush.castShadow = true;
      root.add(bush);
      if (plant === 'flowers') {
        for (let f = 0; f < 4; f++) {
          const a = (f / 4) * PI * 2 + R();
          const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), f % 2 === 0 ? mFlowerA : mFlowerB);
          fl.position.set(sx + Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65, soilZ + r * 1.15);
          root.add(fl);
        }
      }
    }
  }

  batchStaticMeshes(root, [], `${root.name}_static_merged`);
  return { group: root };
}

// ---------------------------------------------------------------------------
// 3. Garden Rocks Cluster (Batu Taman + Lumut)
// ---------------------------------------------------------------------------
export function buildGardenRocks({
  count = 4,
  scale = 1.0,
  moss = true,
  seed = 67,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'garden_rocks';

  const mRock = new THREE.MeshStandardMaterial({ color: '#7D828A', roughness: 0.88, flatShading: true });
  const mRockDark = new THREE.MeshStandardMaterial({ color: '#61666E', roughness: 0.92, flatShading: true });
  const mMoss = new THREE.MeshStandardMaterial({ color: '#548C44', roughness: 0.86, flatShading: true });

  for (let i = 0; i < count; i++) {
    const isMain = i === 0;
    const rad = (isMain ? 0.36 : 0.16 + R() * 0.16) * scale;
    const a = (i / Math.max(count - 1, 1)) * PI * 2 + R() * 0.6;
    const dist = isMain ? 0 : (0.28 + R() * 0.24) * scale;
    const rx = Math.cos(a) * dist, ry = Math.sin(a) * dist;

    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 0), i % 2 === 0 ? mRock : mRockDark);
    rock.scale.set(1.15 + R() * 0.35, 0.9 + R() * 0.3, 0.62 + R() * 0.25);
    rock.position.set(rx, ry, rad * 0.42);
    rock.rotation.set(R() * 2, R() * 2, R() * 2);
    rock.castShadow = rock.receiveShadow = true;
    root.add(rock);

    if (moss && isMain) {
      const cap = new THREE.Mesh(new THREE.IcosahedronGeometry(rad * 0.56, 1), mMoss);
      cap.scale.set(1.15, 0.95, 0.38);
      cap.position.set(rx + 0.04 * scale, ry - 0.03 * scale, rad * 0.82);
      root.add(cap);
    }
  }

  batchStaticMeshes(root, [], 'garden_rocks_static_merged');
  return { group: root };
}

// ---------------------------------------------------------------------------
// 4. Trimmed Hedge Segment (Pagar Hidup)
// ---------------------------------------------------------------------------
export function buildHedgeSegment({
  length = 2.4,
  height = 0.82,
  depth = 0.52,
  flowers = true,
  seed = 73,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'hedge_segment';

  const mCurb = new THREE.MeshStandardMaterial({ color: '#B7B0A4', roughness: 0.86 });
  const mLeaf = new THREE.MeshStandardMaterial({ color: '#376E38', roughness: 0.86, flatShading: true });
  const mLeafHi = new THREE.MeshStandardMaterial({ color: '#4E8F46', roughness: 0.82, flatShading: true });
  const mFlower = new THREE.MeshStandardMaterial({ color: '#F5B841', roughness: 0.55 });

  // Stone edging curb underneath hedge
  const curb = new THREE.Mesh(boxGeo(length + 0.06, depth + 0.10, 0.14, 0.015), mCurb);
  curb.position.set(0, 0, 0.07); curb.castShadow = curb.receiveShadow = true; root.add(curb);

  // Main trimmed rectangular boxwood core
  const bodyH = height - 0.12;
  const core = new THREE.Mesh(boxGeo(length, depth, bodyH, 0.06), mLeaf);
  core.position.set(0, 0, 0.12 + bodyH / 2);
  core.castShadow = core.receiveShadow = true;
  root.add(core);

  // Organic foliage bumps along top & front so it looks alive, not a flat brick
  const cols = Math.max(3, Math.round(length / 0.48));
  for (let i = 0; i < cols; i++) {
    const px = -length / 2 + 0.24 + (i / Math.max(cols - 1, 1)) * (length - 0.48);
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24, 1), i % 2 === 0 ? mLeafHi : mLeaf);
    puff.scale.set(1.1, 0.95, 0.72);
    puff.position.set(px, (R() - 0.5) * 0.08, height - 0.06);
    puff.rotation.set(R(), R(), R());
    puff.castShadow = true;
    root.add(puff);

    if (flowers && i % 2 === 0) {
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), mFlower);
      fl.position.set(px + (R() - 0.5) * 0.14, -depth / 2 - 0.01, height * 0.68);
      root.add(fl);
    }
  }

  batchStaticMeshes(root, [], 'hedge_segment_static_merged');
  return { group: root };
}

// ---------------------------------------------------------------------------
// 5. Stylized Grass Tuft & Wildflower Cluster (Rumput & Bunga Liar)
// ---------------------------------------------------------------------------
export function buildGrassTuftCluster({
  count = 6,
  radius = 0.48,
  includeWildflowers = true,
  seed = 89,
} = {}) {
  const R = mulberry32(seed);
  const root = new THREE.Group();
  root.name = 'grass_tuft_cluster';

  const mGrass = new THREE.MeshStandardMaterial({ color: '#589444', roughness: 0.85, flatShading: true });
  const mFlower = new THREE.MeshStandardMaterial({ color: '#FFF3B0', roughness: 0.55 });

  for (let i = 0; i < count; i++) {
    const a = (i / count) * PI * 2 + R() * 0.5;
    const d = R() * radius;
    const h = 0.20 + R() * 0.16;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.045, h, 4), mGrass);
    blade.rotation.set(PI / 2 + (R() - 0.5) * 0.42, (R() - 0.5) * 0.42, a);
    blade.position.set(Math.cos(a) * d, Math.sin(a) * d, h * 0.42);
    root.add(blade);
  }
  if (includeWildflowers) {
    for (let f = 0; f < 3; f++) {
      const a = R() * PI * 2, d = R() * radius * 0.8;
      const fl = new THREE.Mesh(new THREE.DodecahedronGeometry(0.04, 0), mFlower);
      fl.position.set(Math.cos(a) * d, Math.sin(a) * d, 0.24 + R() * 0.08);
      root.add(fl);
    }
  }

  batchStaticMeshes(root, [], 'grass_tuft_cluster_static_merged');
  return { group: root };
}
