// city_ground.js: Urban Concrete Plaza, Paving Tiles & Asphalt Parking Lot (Z-up, S = 0.25).
// Eliminates bare grass under downtown/commercial/school zones so the city feels dense and real!
// Exports: buildConcretePlaza, buildParkingLot.
import * as THREE from 'three';
import { mulberry32, makeCanvas, toTex, boxGeo, projBoxGeo, batchStaticMeshes } from '../core/geo_utils.js';

const PI = Math.PI;

let _concreteCache = null;
function getConcreteTextures() {
  if (_concreteCache) return _concreteCache;
  const R = mulberry32(707);
  const c = makeCanvas(512, 512), x = c.getContext('2d');
  const b = makeCanvas(512, 512), bx = b.getContext('2d');
  x.fillStyle = '#B8B4AC'; x.fillRect(0, 0, 512, 512);
  bx.fillStyle = '#909090'; bx.fillRect(0, 0, 512, 512);

  // Concrete expansion joint grid (4x4 slabs) + subtle aggregate grain
  const step = 128;
  for (let ty = 0; ty < 4; ty++) {
    for (let tx = 0; tx < 4; tx++) {
      const shade = 178 + Math.floor((R() - 0.5) * 14);
      x.fillStyle = `rgb(${shade},${shade - 3},${shade - 8})`;
      x.fillRect(tx * step + 2, ty * step + 2, step - 4, step - 4);
      for (let i = 0; i < 65; i++) {
        x.fillStyle = R() > 0.5 ? 'rgba(60,56,52,0.12)' : 'rgba(245,242,235,0.15)';
        x.fillRect(tx * step + 4 + R() * (step - 8), ty * step + 4 + R() * (step - 8), 3, 3);
      }
      x.strokeStyle = '#7E7A72'; x.lineWidth = 3;
      x.strokeRect(tx * step + 1, ty * step + 1, step - 2, step - 2);
      bx.strokeStyle = '#303030'; bx.lineWidth = 4;
      bx.strokeRect(tx * step + 1, ty * step + 1, step - 2, step - 2);
    }
  }
  _concreteCache = {
    map: toTex(c, { srgb: true, repeat: true }),
    bump: toTex(b, { srgb: false, repeat: true }),
  };
  return _concreteCache;
}

let _pavingCache = null;
function getPavingTextures() {
  if (_pavingCache) return _pavingCache;
  const R = mulberry32(733);
  const c = makeCanvas(512, 512), x = c.getContext('2d');
  const b = makeCanvas(512, 512), bx = b.getContext('2d');
  x.fillStyle = '#9E9A92'; x.fillRect(0, 0, 512, 512);
  bx.fillStyle = '#989898'; bx.fillRect(0, 0, 512, 512);
  const rows = 16, cols = 8;
  const rw = 512 / cols, rh = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (rw * 0.5);
    for (let k = -1; k <= cols; k++) {
      const px = k * rw + off, py = r * rh;
      const v = 152 + Math.floor((R() - 0.5) * 20);
      x.fillStyle = `rgb(${v + 4},${v},${v - 6})`;
      x.fillRect(px + 2, py + 2, rw - 4, rh - 4);
      bx.fillStyle = '#C4C4C4';
      bx.fillRect(px + 2, py + 2, rw - 4, rh - 4);
      bx.strokeStyle = '#3A3A3A'; bx.lineWidth = 3;
      bx.strokeRect(px + 1, py + 1, rw - 2, rh - 2);
    }
  }
  _pavingCache = {
    map: toTex(c, { srgb: true, repeat: true }),
    bump: toTex(b, { srgb: false, repeat: true }),
  };
  return _pavingCache;
}

// ---------------------------------------------------------------------------
// 1. Concrete / Paving Block Urban Plaza Floor (Lantai Beton Area Kota)
// ---------------------------------------------------------------------------
export function buildConcretePlaza({
  width = 24,
  depth = 20,
  thickness = 0.12,
  style = 'concrete', // 'concrete' | 'paving'
  includeCurb = true,
  includeBollards = false,
} = {}) {
  const root = new THREE.Group();
  root.name = `urban_plaza_${style}`;

  const tex = style === 'paving' ? getPavingTextures() : getConcreteTextures();
  const mSlab = new THREE.MeshStandardMaterial({
    map: tex.map,
    bumpMap: tex.bump,
    bumpScale: style === 'paving' ? 0.018 : 0.012,
    roughness: 0.84,
  });
  const mCurb = new THREE.MeshStandardMaterial({ color: '#9C988F', roughness: 0.88 });
  const mBollard = new THREE.MeshStandardMaterial({ color: '#2F3640', roughness: 0.52, metalness: 0.45 });
  const mStripe = new THREE.MeshStandardMaterial({ color: '#F5C43D', roughness: 0.45 });

  // World-scaled UV slab so concrete/paving tiles never stretch!
  const tileScale = style === 'paving' ? 0.42 : 0.22;
  const slab = new THREE.Mesh(projBoxGeo(width, depth, thickness, 0, tileScale), mSlab);
  slab.position.set(0, 0, thickness / 2);
  slab.receiveShadow = true;
  root.add(slab);

  if (includeCurb) {
    const cH = thickness + 0.03, cW = 0.22;
    for (const sy of [-depth / 2 + cW / 2, depth / 2 - cW / 2]) {
      const m = new THREE.Mesh(boxGeo(width + 0.04, cW, cH, 0.012), mCurb);
      m.position.set(0, sy, cH / 2); m.receiveShadow = true; root.add(m);
    }
    for (const sx of [-width / 2 + cW / 2, width / 2 - cW / 2]) {
      const m = new THREE.Mesh(boxGeo(cW, depth - cW * 2, cH, 0.012), mCurb);
      m.position.set(sx, 0, cH / 2); m.receiveShadow = true; root.add(m);
    }
  }

  if (includeBollards) {
    const count = Math.max(3, Math.floor(width / 3.2));
    for (let i = 0; i < count; i++) {
      const bx = -width / 2 + 1.2 + (i / Math.max(count - 1, 1)) * (width - 2.4);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.68, 10), mBollard);
      post.rotation.x = PI / 2; post.position.set(bx, -depth / 2 + 0.42, thickness + 0.34);
      post.castShadow = true; root.add(post);
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.09, 10), mStripe);
      ring.rotation.x = PI / 2; ring.position.set(bx, -depth / 2 + 0.42, thickness + 0.54);
      root.add(ring);
    }
  }

  batchStaticMeshes(root, [], `${root.name}_static_merged`);
  return { group: root, topZ: thickness };
}

// ---------------------------------------------------------------------------
// 2. Urban Asphalt Parking Lot (Area Parkir Kota dengan Garis Slot & Stopper)
// ---------------------------------------------------------------------------
export function buildParkingLot({
  slots = 5,
  slotWidth = 2.6,
  depth = 7.4,
  includeCurb = true,
} = {}) {
  const root = new THREE.Group();
  root.name = 'urban_parking_lot';

  const width = slots * slotWidth + 1.2;
  const mAsphalt = new THREE.MeshStandardMaterial({ color: '#393D45', roughness: 0.9 });
  const mLine = new THREE.MeshStandardMaterial({ color: '#F2EFE6', roughness: 0.72 });
  const mStop = new THREE.MeshStandardMaterial({ color: '#E8B838', roughness: 0.65 });
  const mCurb = new THREE.MeshStandardMaterial({ color: '#B4B0A6', roughness: 0.85 });

  const base = new THREE.Mesh(boxGeo(width, depth, 0.08, 0), mAsphalt);
  base.position.set(0, 0, 0.04); base.receiveShadow = true; root.add(base);

  const zTop = 0.085;
  // White parking bay divider lines + yellow wheel stoppers
  for (let i = 0; i <= slots; i++) {
    const lx = -((slots * slotWidth) / 2) + i * slotWidth;
    const line = new THREE.Mesh(new THREE.BoxGeometry(0.11, 4.6, 0.01), mLine);
    line.position.set(lx, 0.8, zTop); root.add(line);
  }
  for (let i = 0; i < slots; i++) {
    const cx = -((slots * slotWidth) / 2) + (i + 0.5) * slotWidth;
    const stop = new THREE.Mesh(boxGeo(1.65, 0.16, 0.12, 0.015), mStop);
    stop.position.set(cx, 2.55, 0.13); stop.castShadow = stop.receiveShadow = true; root.add(stop);
  }

  if (includeCurb) {
    const backCurb = new THREE.Mesh(boxGeo(width, 0.24, 0.18, 0.015), mCurb);
    backCurb.position.set(0, depth / 2 - 0.12, 0.09); backCurb.receiveShadow = true; root.add(backCurb);
  }

  batchStaticMeshes(root, [], 'urban_parking_lot_static_merged');
  return { group: root, width, depth, topZ: 0.08 };
}
