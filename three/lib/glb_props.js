// glb_props.js: cached GLB/glTF loader & placer for Kenney CC0 city/road/car kits and 3D props
// inside engine.SET (Z-up coordinates: x = right, y = depth, z = up).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const PI = Math.PI;
const deg = (d) => (d * PI) / 180;

export function createGlbProps(engine) {
  const loader = new GLTFLoader();
  const cache = new Map();

  function load(url) {
    if (cache.has(url)) return cache.get(url);
    const p = new Promise((resolve, reject) => {
      loader.load(
        url,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => reject(new Error(`Failed to load GLB prop: ${url} (${err?.message || err})`))
      );
    });
    cache.set(url, p);
    return p;
  }

  function preload(urls) {
    return Promise.all((urls || []).map((u) => load(u)));
  }

  // place(url, opts) -> Promise<THREE.Group>
  //   opts: {
  //     parent (default engine.SET), pos: [x, y, z],
  //     rotZ (radians) or rotDeg (degrees),
  //     scale (uniform number) | targetHeight (Z) | targetWidth (X),
  //     ground (default true: flush min.z = 0), centerXY (default true),
  //     castShadow (default true), receiveShadow (default true), name
  //   }
  async function place(url, opts = {}) {
    const srcScene = await load(url);
    const wrap = new THREE.Group();
    if (opts.name) wrap.name = opts.name;
    wrap.rotation.order = 'ZYX';

    const model = srcScene.clone(true);
    // glTF is Y-up; E.SET is Z-up (rotated -PI/2 on X), so rotate +PI/2 on X to restore Z-up.
    model.rotation.x = PI / 2;

    const castShadow = opts.castShadow ?? true;
    const receiveShadow = opts.receiveShadow ?? true;
    model.traverse((node) => {
      if (!node.isMesh) return;
      node.castShadow = castShadow;
      node.receiveShadow = receiveShadow;
    });

    const inner = new THREE.Group();
    inner.add(model);
    inner.updateMatrixWorld(true);

    const box = new THREE.Box3().setFromObject(inner);
    const size = box.getSize(new THREE.Vector3());

    let s = opts.scale;
    if (s === undefined || s === null) {
      if (opts.targetHeight != null && size.z > 1e-4) {
        s = opts.targetHeight / size.z;
      } else if (opts.targetWidth != null && size.x > 1e-4) {
        s = opts.targetWidth / size.x;
      } else {
        s = 1;
      }
    }
    if (s !== 1) {
      model.scale.multiplyScalar(s);
      inner.updateMatrixWorld(true);
    }

    const scaledBox = new THREE.Box3().setFromObject(inner);
    const center = scaledBox.getCenter(new THREE.Vector3());

    if (opts.centerXY !== false) {
      model.position.x -= center.x;
      model.position.y -= center.y;
    }
    if (opts.ground !== false) {
      model.position.z -= scaledBox.min.z;
    }

    wrap.add(inner);

    const pos = opts.pos || [0, 0, 0];
    wrap.position.set(pos[0], pos[1], pos[2]);
    if (opts.rotZ !== undefined) {
      wrap.rotation.z = opts.rotZ;
    } else if (opts.rotDeg !== undefined) {
      wrap.rotation.z = deg(opts.rotDeg);
    }

    (opts.parent || engine.SET).add(wrap);
    return wrap;
  }

  return { load, preload, place };
}
