// geo_utils.js: Shared core helpers for /asset-studio/ 3D Roblox assets (Three.js r187).
// Coordinate standard: Z-up set coordinates (x = right, y = depth, z = up, front faces -y).
// Scale standard: 1 Roblox stud S = 0.25m (R6 avatar height ~1.35m, door ~1.12m x 2.02m).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const STUD = 0.25;

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

export function toTex(canvas, { srgb = true, repeat = true, anisotropy = 8 } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

export function boxGeo(w, d, h, bevel = 0, segs = 1) {
  const minDim = Math.min(w, d, h);
  const b = bevel > 0 && minDim >= 0.14 ? Math.min(bevel, minDim * 0.22) : 0;
  return b > 0 ? new RoundedBoxGeometry(w, d, h, segs, b) : new THREE.BoxGeometry(w, d, h);
}

// World-scale box UV projection (tile = repeats per metre on every face)
export function projBoxGeo(w, d, h, bevel = 0, tile = 1) {
  const g = boxGeo(w, d, h, bevel, 1);
  const p = g.attributes.position;
  const uv = g.attributes.uv;
  const n = p.count;
  const per = n / 6;
  for (let i = 0; i < n; i++) {
    const s = Math.floor(i / per);
    const X = p.getX(i) * tile;
    const Y = p.getY(i) * tile;
    const Z = p.getZ(i) * tile;
    const [u, v] = [[Y, Z], [-Y, Z], [-X, Z], [X, Z], [-Y, X], [Y, X]][s];
    uv.setXY(i, u, v);
  }
  uv.needsUpdate = true;
  return g;
}

// Batch all static child meshes under `root` by (material, castShadow, receiveShadow)
// while leaving any subtrees listed in `dynamicObjects` untouched for animation.
export function batchStaticMeshes(root, dynamicObjects = [], groupName = 'static_merged') {
  const dynamicSet = new Set();
  for (const obj of dynamicObjects) {
    if (!obj) continue;
    obj.traverse((o) => dynamicSet.add(o));
  }

  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map();
  const toRemove = [];

  root.traverse((obj) => {
    if (!obj.isMesh || dynamicSet.has(obj) || Array.isArray(obj.material)) return;
    const mat = obj.material;
    const key = `${mat.uuid}|${obj.castShadow ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
    const g = obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone();
    for (const attrName of Object.keys(g.attributes)) {
      if (attrName !== 'position' && attrName !== 'normal' && attrName !== 'uv') {
        g.deleteAttribute(attrName);
      }
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) {
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    }
    const relMat = new THREE.Matrix4().multiplyMatrices(rootInv, obj.matrixWorld);
    g.applyMatrix4(relMat);

    if (!buckets.has(key)) buckets.set(key, { mat, cast: obj.castShadow, receive: obj.receiveShadow, geos: [] });
    buckets.get(key).geos.push(g);
    toRemove.push(obj);
  });

  for (const obj of toRemove) {
    if (obj.parent) obj.parent.remove(obj);
    obj.geometry.dispose();
  }

  const mergedGroup = new THREE.Group();
  mergedGroup.name = groupName;
  for (const b of buckets.values()) {
    const mg = mergeGeometries(b.geos, false);
    for (const g of b.geos) g.dispose();
    if (!mg) continue;
    const mesh = new THREE.Mesh(mg, b.mat);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = b.receive;
    mergedGroup.add(mesh);
  }
  root.add(mergedGroup);
  return mergedGroup;
}
