// scene.js: "Di Kota Ini Semua Orang Lahir Cuma Bawa Satu Sandal" ("Sandal Jodoh")
// 103.2 s (3096 frames @ 30 fps) — 20 Fast Chapters inside the Modular Growing City (kota_besar_01.js)
// Powered by Asset Studio:
//   - Modular Growing City (kota_besar_01.js) with per-shot Active District Culling (setActiveDistricts)
//   - Masjid Al-Ikhlas (NW), Pasar Rakyat + Lapak Ukur Sandal (SE), TOKO MART 24 (North),
//     Got Selokan + Pohon Mangga Nyangkut (NE), Central CBD Plaza + Skyline Ring
//   - 12 Custom R6 Pro Cast Characters (sandal_jodoh_cast.js) + Hero 3D Sandal/FX Props (sandal_pack.js)
//   - Energetic ("heboh") camera choreography: whip pans, Dutch tilts, FOV punches, deterministic trauma shake,
//     plus crisp Canvas2D comic overlays (never relying on system emoji fonts, clamped above subtitle zone y <= 1090).
import { createEngine, PI, THREE, b2t, lensFov } from './lib/engine.js';
import { track, at, cameraCuts, headingTo } from './lib/anim.js';
import { createSky } from './lib/sky.js';
import { createCinematic } from './lib/cinematic.js';

import { buildKotaBesar } from '/asset-studio/maps/kota_besar_01.js';
import { buildR6CharacterPro } from '/asset-studio/characters/r6_character_pro.js';
import { buildSandalJodohCharacter } from '/asset-studio/characters/sandal_jodoh_cast.js';
import {
  buildSandalJepit,
  buildSandalGunung,
  buildBaksoSplashFX,
  buildUang50Ribu,
} from '/asset-studio/props/sandal_pack.js';
import { buildAngkot } from '/asset-studio/vehicles/angkot_01.js';
import { buildGerobakBakso } from '/asset-studio/carts/gerobak_bakso.js';

const FPS = 30;
const LAST = 3096; // 103.20 s @ 30fps

// ---------------------------------------------------------------------------
// 1. Engine, Golden-Hour Sky & Sun Lighting
// ---------------------------------------------------------------------------
const E = createEngine({
  sky: '#F4A676',
  exposure: 0.92,
  saturation: 1.32,
  contrast: 1.08,
  ao: 0.55,
  lens: 36,
});
E.camera.far = 280;
E.camera.updateProjectionMatrix();

const sky = createSky(E, {
  time: 'dusk',
  clouds: 26,
  size: [28, 62],
  seed: 42,
  sun: { dir: [-48, 64, 24], size: 3.4, color: '#FFE6A8', glow: 1.55 },
});

// Warm golden-hour directional sun + balanced cool-sky/warm-ground hemisphere fill
const hemiLight = E.lights.hemi('#B8D6FF', '#8A6454', 0.95);
const sunLight = E.lights.sun({
  target: [0, 0, 1.0],
  euler: [42, 18, -32],
  intensity: 2.55,
  color: [1.0, 0.88, 0.72],
  size: 24,
  mapSize: 2048,
});
// Keep shadow frustum following active scene focus so shadows stay crisp across all 100m of the city!
const sunDirOffset = sunLight.position.clone().sub(sunLight.target.position);
function focusSunAt(x, y, z = 0.5) {
  const t = b2t(x, y, z);
  sunLight.target.position.copy(t);
  sunLight.position.copy(t).add(sunDirOffset);
  sunLight.target.updateMatrixWorld();
}

// ---------------------------------------------------------------------------
// 2. Modular Growing City Map (kota_besar_01.js with all Sandal Jodoh Districts!)
// ---------------------------------------------------------------------------
const city = buildKotaBesar({
  includeVehicles: true,
  includeSkyline: true,
  includeSandalDistricts: true,
  seed: 2026,
});
city.setLightsIntensity(0.85);
E.SET.add(city.group);

// Dedicated Moving Chase Angkot 04 on North Avenue (y = 15.8, heading +X)
const chaseAngkot = buildAngkot({
  bodyColor: '#25A4B4',
  stripeColor: '#F4D03F',
  routeNumber: '04',
  routeText: 'PASAR - MASJID',
  plate: 'B 2026 SND',
  includeRoofRack: true,
  wheelSpinSpeed: 12,
  includeLight: false,
});
chaseAngkot.group.position.set(1.0, 15.8, 0.0);
chaseAngkot.group.rotation.z = PI / 2;
chaseAngkot.group.visible = false;
E.SET.add(chaseAngkot.group);

// Dedicated Roadside Gerobak Bakso on North Avenue for Chapter 14 ("Nyerempet gerobak bakso!")
const chaseBaksoCart = buildGerobakBakso({
  label: 'BAKSO URAT PANAS',
  includeUmbrella: true,
  includeLight: false,
  seed: 91,
});
chaseBaksoCart.group.position.set(18.6, 19.2, 0.12);
chaseBaksoCart.group.rotation.z = 0.10;
chaseBaksoCart.group.visible = false;
E.SET.add(chaseBaksoCart.group);

// Dynamic 3D Kuah Bakso Splash FX prop mounted beside the roadside cart
const baksoSplash = buildBaksoSplashFX({ scale: 1.25 });
baksoSplash.root.position.set(18.2, 18.4, 1.05);
baksoSplash.root.visible = false;
E.SET.add(baksoSplash.root);

// Dedicated Hero Flying Yellow Sandal (Chapter 16-17: Rocket flight -> landing at Mbak Ayu's feet!)
const rocketSandal = buildSandalJepit({
  color: '#FACC15',
  side: 'L',
  variant: 'broken_dirty',
  brand: 'SWALLOW',
  scale: 1.35,
});
rocketSandal.root.visible = false;
E.SET.add(rocketSandal.root);

// Cartoon 3D Rocket Exhaust Flame + Smoke Trail following rocketSandal in flight (Ch 16b)!
const rocketTrail = new THREE.Group();
rocketTrail.visible = false;
const mFlameOut = new THREE.MeshBasicMaterial({ color: '#FF6B1A', transparent: true, opacity: 0.88 });
const mFlameIn  = new THREE.MeshBasicMaterial({ color: '#FEF08A', transparent: true, opacity: 0.95 });
const mSmoke    = new THREE.MeshBasicMaterial({ color: '#FFF7ED', transparent: true, opacity: 0.58, depthWrite: false });
const trailPuffs = [];
for (let i = 0; i < 9; i++) {
  const isCore = i < 2;
  const r = isCore ? (0.18 - i * 0.03) : (0.16 + i * 0.05);
  const m = new THREE.Mesh(
    new THREE.IcosahedronGeometry(r, 1),
    i === 0 ? mFlameIn : (i < 3 ? mFlameOut : mSmoke)
  );
  rocketTrail.add(m);
  trailPuffs.push(m);
}
E.SET.add(rocketTrail);

// Golden Glowing Soulmate Halo Ring (used for Ch 2 floating sandal & Ch 9 "Pas Banget!" foot match!)
const magicHalo = new THREE.Group();
magicHalo.visible = false;
const mHaloRing = new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.78, side: THREE.DoubleSide });
const mHaloInner = new THREE.MeshBasicMaterial({ color: '#FFFBEB', transparent: true, opacity: 0.45, side: THREE.DoubleSide });
const haloOuter = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 32), mHaloRing);
const haloInner = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.30, 28), mHaloInner);
magicHalo.add(haloOuter, haloInner);
E.SET.add(magicHalo);

// Dedicated Extreme Close-Up Sandal Pair for Chapter 19 (Mbak Ayu's sparkling yellow vs Jono's broken pentol sandal!)
const closeupDirtySandal = buildSandalJepit({
  color: '#FACC15',
  side: 'L',
  variant: 'broken_dirty',
  brand: 'SWALLOW',
  scale: 1.45,
});
closeupDirtySandal.root.position.set(1.05, -1.78, 0.125);
closeupDirtySandal.root.rotation.z = 0.28;
closeupDirtySandal.root.visible = false;
E.SET.add(closeupDirtySandal.root);

// Floating Glowing Heart/Soulmate Yellow Sandal for Chapter 2 intro showcase
const heroSandalGlow = buildSandalJepit({
  color: '#FACC15',
  side: 'R',
  variant: 'normal',
  brand: 'SWALLOW',
  scale: 1.55,
  includeSparkle: true,
});
heroSandalGlow.root.visible = false;
E.SET.add(heroSandalGlow.root);

// Crisp Blue Rp 50.000 Banknote + Comic Tag prop for Mbak Ayu's punchline (Chapter 19-20)
const uang50 = buildUang50Ribu({ scale: 1.15, showTag: true });
uang50.root.visible = false;
E.SET.add(uang50.root);

// ---------------------------------------------------------------------------
// 3. Complete Cast (All 12 Custom R6 Pro Characters + Hopping Background Citizens)
// ---------------------------------------------------------------------------
const castList = [];
function spawnCast(key, overrides = {}) {
  const ch = buildSandalJodohCharacter(key, overrides);
  ch.setAutoBlink(false); // deterministic blink driven by frame number below!
  ch.root.visible = false;
  E.SET.add(ch.root);
  castList.push(ch);
  return ch;
}

const cJono      = spawnCast('jono');
const cJonoDirty = spawnCast('jono_climax');
const cSari      = spawnCast('sari');
const cPakHaji   = spawnCast('pak_haji');
const cIstri1    = spawnCast('istri_haji_1');
const cIstri2    = spawnCast('istri_haji_2');
const cIstri3    = spawnCast('istri_haji_3');
const cIbuPasar  = spawnCast('ibu_pasar');
const cBapakEig  = spawnCast('bapak_eiger');
const cMbakAyu   = spawnCast('mbak_ayu');
const cAbangBak  = spawnCast('abang_bakso');
const cJombloBig = spawnCast('jomblo_betis_gede');

// Extra hopping single citizens (for CBD intro, Market sandal-comparing, Zonk montage & Masjid outro!)
function spawnCitizen(cfg) {
  const ch = buildR6CharacterPro({ bareFoot: true, barefoot: true, shorts: true, ...cfg });
  ch.setAutoBlink(false);
  ch.root.visible = false;
  E.SET.add(ch.root);
  castList.push(ch);
  return ch;
}

const cWargaBlue = spawnCitizen({
  name: 'WargaBiru', skinColor: '#EAB684', style: 'kaos_santai', shirtColor: '#2563EB', accentColor: '#38BDF8',
  pantsColor: '#1E293B', chestText: 'BIRU', hair: { style: 'short', color: '#2A1D17' },
  sandalR: { type: 'jepit', color: '#2563EB', brand: 'SWALLOW' }, hopLeg: 'R',
});
const cWargaGreen = spawnCitizen({
  name: 'WargaHijau', skinColor: '#F3C391', style: 'hoodie', shirtColor: '#16A34A', accentColor: '#FDE047',
  pantsColor: '#334155', chestText: 'HIJAU', hair: { style: 'bacon', color: '#4A2F1C' },
  sandalL: { type: 'jepit', color: '#16A34A', brand: 'SWALLOW' }, hopLeg: 'L',
});
const cWargaPink = spawnCitizen({
  name: 'WargaPink', skinColor: '#F5C99C', style: 'sweater', shirtColor: '#EC4899', accentColor: '#FEF08A',
  pantsColor: '#475569', glamEyes: true, hair: { style: 'ponytail', color: '#3B2314' },
  sandalR: { type: 'jepit', color: '#EC4899', brand: 'SWALLOW' }, hopLeg: 'R',
});
const cWargaOren = spawnCitizen({
  name: 'WargaOren', skinColor: '#D89E6C', style: 'kaos_santai', shirtColor: '#EA580C', accentColor: '#FACC15',
  pantsColor: '#1E3A5F', chestText: 'JOMBLO', hair: { style: 'spiky', color: '#1F1713' },
  sandalL: { type: 'jepit', color: '#F97316', brand: 'SWALLOW' }, hopLeg: 'L',
});

// Helper: deterministic character pose & placement for any frame f
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOut = (t) => {
  const u = clamp(t, 0, 1);
  return u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
};

function placeChar(ch, {
  pos,
  rotZ = 0,
  rotX = 0,
  rotY = 0,
  anim = 'idle',
  expr = 'smile',
  talk = false,
  t = 0,
  poseFn = null,
}) {
  ch.root.visible = true;
  ch.root.position.set(pos[0], pos[1], pos[2]);
  ch.root.rotation.set(rotX, rotY, rotZ);
  ch.setExpression(expr);
  ch.setAnimation(anim);
  ch.setTalking(talk);
  // Deterministic periodic blink every ~3.4s (never random!)
  const blinkPhase = (t + (ch.root.id % 7) * 0.43) % 3.4;
  ch.face.setBlink(blinkPhase > 3.27 && expr !== 'surprised' && expr !== 'scared' && expr !== 'angry');
  ch.update(t, 0);
  if (poseFn) poseFn(ch.parts, t);
}

// ---------------------------------------------------------------------------
// 4. Camera Choreography (30+ Energetic Cuts Locked to words.json!)
// ---------------------------------------------------------------------------
// Keyframe frame numbers derived directly from audio/words.json (f = round(t * 30) + 1)
const SHOTS = [
  // Ch 1 (1..114): Unobstructed Golden-Hour aerial sweep down open CBD promenade!
  {
    from: 1, whipOut: 3, whipDir: 1,
    keys: [
      [1,   [2.2, -13.5, 7.2,  0.8,  1.0, 2.2]],
      [48,  [1.6,  -8.0, 2.8,  1.0, -1.6, 1.0]],
      [114, [1.2,  -5.6, 1.55, 1.0, -1.6, 0.85]],
    ],
  },
  // Ch 2 (115..195): "Sandal sebelahnya dipegang sama jodohmu" — Jono & glowing golden sandal clean hero frame!
  {
    from: 115, whipIn: 3, whipOut: 3, whipDir: -1,
    keys: [
      [115, [1.05, -4.8, 1.35,  1.08, -1.7, 0.92]],
      [195, [1.22, -4.5, 1.40,  1.08, -1.7, 0.95]],
    ],
  },
  // Ch 3a (196..300): "orang jomblo jalan loncat-loncat satu kaki..." — side tracking hopping singles
  {
    from: 196, whipIn: 3,
    keys: [
      [196, [-1.5, -6.2, 1.45,  0.5, -1.5, 0.85]],
      [300, [ 2.8, -5.8, 1.35,  2.2, -1.5, 0.80]],
    ],
    roll: [[196, -0.04], [250, 0.05], [300, -0.03]],
  },
  // Ch 3b (301..356): "...sampai betisnya gede sebelah!" — LOW-ANGLE HERO ZOOM on GIANT CALF!
  {
    from: 301, whipOut: 4, whipDir: 1,
    keys: [
      [301, [2.1, -4.1, 0.72,  2.2, -1.5, 0.56]],
      [322, [2.2, -3.1, 0.58,  2.2, -1.5, 0.48]],
      [356, [2.5, -3.0, 0.62,  2.2, -1.5, 0.50]],
    ],
    roll: [[301, 0.08], [356, 0.11]],
  },
  // Ch 4 (357..471): "Di pasar, orang bukan kenalan, tapi adu ukuran sandal" — Citizens comparing sandals in Pasar Rakyat!
  {
    from: 357, whipIn: 4,
    keys: [
      [357, [31.8, -16.8, 3.3,  31.8, -25.2, 1.45]],
      [420, [31.8, -20.8, 1.55, 31.8, -25.8, 0.92]],
      [471, [31.8, -21.8, 1.25, 31.8, -25.8, 0.78]],
    ],
  },
  // Ch 5a (472..546): "Ada ibu-ibu nyamperin bapak-bapak di tukang bakso"
  {
    from: 472,
    keys: [
      [472, [29.4, -19.8, 1.55, 31.6, -23.8, 0.95]],
      [546, [30.2, -20.6, 1.38, 31.6, -23.8, 0.92]],
    ],
  },
  // Ch 5b (547..606): "Maaf pak, sandalnya Swallow bukan?" — tight on Ibu Pasar!
  {
    from: 547,
    keys: [
      [547, [31.4, -21.6, 1.25, 30.3, -23.4, 0.95]],
      [606, [31.2, -21.9, 1.22, 30.3, -23.4, 0.95]],
    ],
  },
  // Ch 5c (607..666): "Bukan bu, ini EIGER!" — EPIC LOW-ANGLE FLEX on Bapak's raised EIGER sandal!
  {
    from: 607, whipOut: 4, whipDir: -1,
    keys: [
      [607, [31.2, -20.6, 1.15, 31.7, -23.5, 0.90]],
      [634, [31.3, -20.8, 0.78, 31.7, -23.5, 0.72]],
      [666, [31.5, -20.7, 0.82, 31.7, -23.5, 0.74]],
    ],
    roll: [[607, -0.04], [636, -0.10], [666, -0.08]],
  },
  // Ch 6a (667..750): "Nah, aku Jono. Dari kecil aku jalan pincang..." — CBD promenade hero intro!
  {
    from: 667, whipIn: 4,
    keys: [
      [667, [0.8, -4.6, 1.35,  0.8, -1.6, 0.92]],
      [750, [2.0, -4.5, 1.28,  1.6, -1.6, 0.85]],
    ],
  },
  // Ch 6b (751..840): "...pakai sandal jepit kuning yang udah tipis sebelah." — foot close-up!
  {
    from: 751, whipOut: 3, whipDir: 1,
    keys: [
      [751, [1.9, -3.5, 0.64,  1.9, -1.6, 0.42]],
      [840, [2.6, -3.2, 0.56,  2.4, -1.6, 0.36]],
    ],
    roll: [[751, 0.05], [840, -0.04]],
  },
  // Ch 7a (841..895): "Tiap hari aku keliling kota, ngecek kaki orang satu-satu" (Zonk #1 Biru — both fully in frame!)
  {
    from: 841, whipIn: 3,
    keys: [
      [841, [0.35, -5.6, 1.20,  0.40, -1.6, 0.68]],
      [895, [0.40, -5.1, 1.05,  0.40, -1.6, 0.62]],
    ],
  },
  // Ch 7b (896..944): Zonk #2 Hijau
  {
    from: 896,
    keys: [
      [896, [2.52, -5.3, 1.10,  2.52, -1.6, 0.65]],
      [944, [2.55, -4.9, 1.00,  2.52, -1.6, 0.60]],
    ],
    roll: [[896, -0.05], [944, 0.04]],
  },
  // Ch 7c (945..987): "Tapi zonk terus." — Jono collapses in despair!
  {
    from: 945, whipOut: 4, whipDir: 1,
    keys: [
      [945, [1.5, -4.6, 1.15,  1.5, -1.6, 0.65]],
      [987, [1.5, -3.8, 0.95,  1.5, -1.6, 0.58]],
    ],
  },
  // Ch 8a (988..1090): "Sampai suatu sore, di depan minimarket, aku lihat Sari." — TOKO MART 24!
  {
    from: 988, whipIn: 4,
    keys: [
      [988,  [-11.2, 14.5, 2.35,  -9.2, 21.8, 1.45]],
      [1045, [-10.0, 16.5, 1.45,  -8.8, 20.6, 0.95]],
      [1090, [ -9.0, 17.5, 1.25,  -8.6, 20.5, 0.95]],
    ],
  },
  // Ch 8b (1091..1142): "Sandalnya warna kuning juga." — tight low zoom onto Sari's yellow sandal!
  {
    from: 1091,
    keys: [
      [1091, [-8.7, 18.2, 0.55,  -8.6, 20.5, 0.30]],
      [1142, [-8.4, 18.6, 0.48,  -8.6, 20.5, 0.28]],
    ],
  },
  // Ch 8c (1143..1190): "Jantungku langsung jedag-jedug." — front-3/4 pulsing close-up on Jono's face!
  {
    from: 1143,
    keys: [
      [1143, [-9.85, 17.7, 1.18, -10.1, 20.3, 1.05]],
      [1190, [-9.95, 18.0, 1.20, -10.1, 20.3, 1.06]],
    ],
  },
  // Ch 9a (1191..1265): "Pelan-pelan aku nyoba. Dan pas banget!" — foot-matching close-up!
  {
    from: 1191,
    keys: [
      [1191, [-9.3, 17.8, 0.72,  -9.1, 20.4, 0.44]],
      [1238, [-9.1, 18.3, 0.55,  -9.1, 20.4, 0.36]],
      [1265, [-9.1, 17.6, 0.85,  -9.1, 20.4, 0.62]],
    ],
  },
  // Ch 9b (1266..1388): "Aku hampir nangis bahagia. Akhirnya nggak engklek lagi." — Jono jumps for joy!
  {
    from: 1266,
    keys: [
      [1266, [-9.4, 16.6, 1.35,  -9.2, 20.4, 0.95]],
      [1388, [-8.6, 16.8, 1.45,  -9.2, 20.4, 1.02]],
    ],
    roll: [[1266, -0.04], [1340, 0.05], [1388, 0.0]],
  },
  // Ch 10 (1389..1475): "Tiba-tiba ada yang teriak. Woi, itu sandal saya!" — 3/4 FRONT SNAP ZOOM PAK HAJI!
  {
    from: 1389, whipOut: 4, whipDir: -1,
    keys: [
      [1389, [-11.1, 16.0, 1.32, -11.9, 20.0, 0.98]],
      [1422, [-11.2, 17.0, 1.22, -11.8, 20.0, 1.02]],
      [1475, [-11.3, 17.3, 1.24, -11.8, 20.0, 1.04]],
    ],
    roll: [[1389, 0.0], [1422, -0.09], [1475, -0.07]],
  },
  // Ch 11a (1476..1574): "Ternyata, Sari cuma salah ambil di masjid." — MASJID AL-IKHLAS NW!
  {
    from: 1476, whipIn: 4,
    keys: [
      [1476, [-32.5, 14.5, 3.8,  -32.2, 24.0, 2.2]],
      [1525, [-33.5, 18.0, 1.45, -33.8, 22.0, 0.82]],
      [1574, [-33.8, 18.6, 1.22, -33.9, 22.2, 0.72]],
    ],
  },
  // Ch 11b (1575..1679): "Dan pemilik aslinya adalah Pak Haji, yang istrinya udah tiga!" (ALL 4 UNOBSTRUCTED!)
  {
    from: 1575, whipOut: 4, whipDir: 1,
    keys: [
      [1575, [-31.35, 16.5, 1.48, -31.35, 21.5, 1.00]],
      [1625, [-31.35, 14.3, 1.72, -31.35, 21.6, 1.06]],
      [1679, [-31.35, 14.1, 1.76, -31.35, 21.6, 1.06]],
    ],
  },
  // Ch 12 (1680..1834): "Parahnya, Pak Haji malah ngejar sambil teriak. Woi, sandal nggak boleh pisah!"
  {
    from: 1680, whipIn: 4,
    keys: [
      [1680, [-9.5, 15.4, 1.45,  -8.5, 19.6, 0.95]],
      [1760, [-4.0, 15.2, 1.38,  -3.5, 19.6, 0.95]],
      [1834, [ 2.2, 15.0, 1.42,   2.0, 19.6, 0.98]],
    ],
    roll: [[1680, 0.05], [1755, -0.07], [1834, 0.06]],
  },
  // Ch 13 (1835..1930): "Aku langsung kabur keliling kota. Loncat ke atap angkot." — Inside lamp line (y=11.4, ZERO pole occlusion!)
  {
    from: 1835,
    keys: [
      [1835, [ 4.2, 11.4, 2.35,   5.2, 15.8, 1.55]],
      [1886, [ 9.4, 11.4, 2.55,  10.2, 15.8, 1.80]],
      [1930, [14.5, 11.4, 2.45,  15.0, 16.0, 1.72]],
    ],
    roll: [[1835, -0.05], [1886, 0.08], [1930, -0.05]],
  },
  // Ch 14 (1931..2002): "Nyerempet gerobak bakso sampai kuahnya muncrat!" — Cart + Abang Bakso + Jono + Splash all clear!
  {
    from: 1931,
    keys: [
      [1931, [16.8, 13.4, 1.85,  18.5, 19.0, 1.22]],
      [1974, [17.8, 13.8, 1.75,  18.6, 19.0, 1.18]],
      [2002, [19.2, 13.8, 1.80,  18.6, 19.0, 1.20]],
    ],
    roll: [[1931, 0.0], [1970, -0.09], [2002, 0.05]],
  },
  // Ch 15 (2003..2092): "Nyemplung ke got. Sampai mental nyangkut di atas pohon." — Higher angle shows full murky Got!
  {
    from: 2003,
    keys: [
      [2003, [29.0, 14.8, 2.35,  29.2, 20.0, 0.10]],
      [2042, [29.2, 15.4, 2.25,  29.2, 20.0, 0.15]],
      [2065, [29.2, 15.0, 2.45,  29.2, 21.8, 2.15]],
      [2092, [29.2, 15.8, 2.65,  29.2, 21.8, 2.35]],
    ],
    roll: [[2003, 0.04], [2040, -0.09], [2068, 0.07], [2092, 0.0]],
  },
  // Ch 16a (2093..2138): "Tali sandalku putus." — tight close-up on Jono's snapping yellow sandal!
  {
    from: 2093,
    keys: [
      [2093, [29.2, 18.8, 2.05,  29.2, 21.8, 2.02]],
      [2138, [29.1, 19.3, 1.98,  29.2, 21.8, 1.96]],
    ],
  },
  // Ch 16b (2139..2213): "Dan sandal sebelahnya terbang jauh banget kayak roket!" — EPIC SKY ROCKET TRACK!
  {
    from: 2139, whipOut: 3, whipDir: -1,
    keys: [
      [2139, [26.5, 17.5,  4.2,  25.0, 18.0,  5.5]],
      [2176, [16.5,  4.5, 10.5,  14.5,  9.5, 11.2]],
      [2213, [ 5.5, -6.5,  5.2,   2.8, -1.2,  3.2]],
    ],
    roll: [[2139, -0.10], [2176, 0.12], [2213, -0.04]],
  },
  // Ch 17a (2214..2275): "Eh, mendarat pas di kaki Mbak Ayu." — sandal slides right beside Mbak Ayu's foot!
  {
    from: 2214, whipIn: 3,
    keys: [
      [2214, [1.5, -4.1, 0.85,  1.5, -1.7, 0.35]],
      [2275, [1.5, -3.5, 0.62,  1.5, -1.7, 0.34]],
    ],
  },
  // Ch 17b (2276..2337): "Cewek paling cantik se-kota." — slow-mo beauty tilt-up revealing Mbak Ayu!
  {
    from: 2276, whipOut: 3, whipDir: 1,
    keys: [
      [2276, [1.75, -3.8, 0.68,  1.75, -1.65, 0.65]],
      [2337, [1.75, -3.9, 1.38,  1.75, -1.65, 1.15]],
    ],
  },
  // Ch 18a (2338..2388): "Aku langsung jatuh dari pohon." — comedic drop from mango tree!
  {
    from: 2338, whipIn: 3, whipOut: 3, whipDir: -1,
    keys: [
      [2338, [29.2, 15.8, 2.35,  29.2, 21.8, 2.0]],
      [2372, [29.2, 15.8, 1.25,  29.2, 21.8, 0.45]],
      [2388, [29.2, 15.8, 1.15,  29.2, 21.8, 0.40]],
    ],
  },
  // Ch 18b (2389..2460): "Lari sekuat tenaga. Terus nyoba." — Jono sprints across CBD Plaza!
  {
    from: 2389, whipIn: 3,
    keys: [
      [2389, [4.6, -5.6, 1.48,  4.2, -1.7, 0.92]],
      [2460, [1.2, -4.6, 1.18,  1.2, -1.7, 0.72]],
    ],
    roll: [[2389, 0.06], [2460, -0.04]],
  },
  // Ch 18c (2461..2533): "Pas banget! Aku langsung teriak, JODOH!" — celebration starburst!
  {
    from: 2461,
    keys: [
      [2461, [1.2, -4.3, 0.92,  1.2, -1.7, 0.68]],
      [2512, [1.1, -4.8, 1.38,  1.2, -1.7, 1.05]],
      [2533, [1.1, -4.9, 1.42,  1.2, -1.7, 1.08]],
    ],
  },
  // Ch 19a (2534..2714): "Tapi Mbak Ayu cuma melirik sandalku yang putus, bau got, dan ada pentol bakso nempel di talinya."
  {
    from: 2534,
    keys: [
      [2534, [1.55, -3.9, 1.25,  1.75, -1.65, 1.08]], // Mbak Ayu side-eye glance down!
      [2598, [1.22, -3.35, 0.85, 1.08, -1.78, 0.30]], // Smooth tilt down to the broken pentol sandal!
      [2665, [1.10, -3.18, 0.80, 1.06, -1.78, 0.28]], // Crisp macro framing ENTIRE sandal + Pentol + Stink!
      [2714, [1.14, -3.12, 0.78, 1.06, -1.78, 0.28]],
    ],
    roll: [[2534, 0.0], [2665, -0.05], [2714, -0.05]],
  },
  // Ch 19b (2715..2851): "Lalu dia bilang dengan tenang, ganti rugi dulu ya, 50 ribu, belum ongkos cuci."
  {
    from: 2715,
    keys: [
      [2715, [1.35, -4.6, 1.32,  1.32, -1.68, 0.98]],
      [2788, [1.26, -5.05, 1.35, 1.26, -1.68, 0.96]], // Both shocked Jono & calm Mbak Ayu + Rp 50.000 cleanly in frame!
      [2851, [1.24, -5.15, 1.36, 1.26, -1.68, 0.96]],
    ],
  },
  // Ch 20a (2852..2975): "Di kota ini, jodoh memang ada, tapi sandal putus tetap harus diganti."
  {
    from: 2852, whipOut: 4, whipDir: 1,
    keys: [
      [2852, [1.25, -5.3, 1.45,  1.25, -1.65, 0.96]],
      [2975, [1.25, -6.5, 1.85,  1.25, -1.65, 1.02]],
    ],
  },
  // Ch 20b (2976..3096): "Buruan subscribe sebelum sandalmu ikut ketuker di masjid!" — MASJID SIGN & HEROES ALL CLEAR!
  {
    from: 2976, whipIn: 4,
    keys: [
      [2976, [-31.7, 13.0, 2.95, -31.7, 22.4, 1.95]],
      [3040, [-31.7, 13.5, 2.45, -31.7, 22.0, 1.85]],
      [3096, [-31.7, 13.7, 2.50, -31.7, 22.0, 1.90]],
    ],
  },
];

const cam = cameraCuts(E, SHOTS);
E.setBlur((f) => (cam.whipping(f) ? 14 : null));

// ---------------------------------------------------------------------------
// 5. Active District Optimization + Per-Frame Animation Choreography
// ---------------------------------------------------------------------------
function updateActiveDistricts(f) {
  if (f <= 356 || (f >= 667 && f <= 987) || (f >= 2214 && f <= 2337) || (f >= 2389 && f <= 2975)) {
    // Central CBD Plaza shots
    city.setActiveDistricts(['roads', 'cbd', 'north_commercial', 'east_park', 'west_residential', 'vehicles', 'skyline']);
    focusSunAt(1.5, -1.5, 0.8);
  } else if (f >= 357 && f <= 666) {
    // SE Pasar Rakyat & Gerobak Bakso
    city.setActiveDistricts(['roads', 'pasar_se', 'cbd', 'east_park', 'school', 'vehicles', 'skyline']);
    focusSunAt(31.8, -24.5, 1.0);
  } else if ((f >= 988 && f <= 1475) || (f >= 1680 && f <= 2002)) {
    // TOKO MART 24 & North Avenue Chase Highway
    city.setActiveDistricts(['roads', 'north_commercial', 'cbd', 'masjid_nw', 'chase_corridor', 'vehicles', 'skyline']);
    focusSunAt(f < 1476 ? -9.5 : 8.0, 19.5, 1.0);
  } else if ((f >= 1476 && f <= 1679) || f >= 2976) {
    // NW Masjid Al-Ikhlas
    city.setActiveDistricts(['roads', 'masjid_nw', 'west_residential', 'north_commercial', 'skyline']);
    focusSunAt(-32.0, 23.0, 1.5);
  } else if ((f >= 2003 && f <= 2138) || (f >= 2338 && f <= 2388)) {
    // NE Got Selokan & Pohon Mangga Nyangkut
    city.setActiveDistricts(['roads', 'chase_corridor', 'east_park', 'north_commercial', 'skyline']);
    focusSunAt(29.0, 21.0, 1.2);
  } else {
    // Rocket sandal soaring over whole city!
    city.setActiveDistricts('all');
    focusSunAt(14.0, 8.0, 4.0);
  }
}

// Compute flying rocket sandal position at frame f (2139..2240)
function getRocketSandalPos(f) {
  const u = clamp((f - 2139) / (2238 - 2139), 0, 1);
  // Parabolic arc from Pohon Nyangkut [29.2, 21.5, 2.3] -> high over CBD [14, 9, 12.2] -> Mbak Ayu's feet [1.22, -1.78, 0.13]
  const x = lerp(29.2, 1.22, u);
  const y = lerp(21.5, -1.78, u);
  const z = lerp(2.3, 0.13, u) + Math.sin(u * PI) * 10.6;
  return [x, y, z];
}

function setFrame(f) {
  const t = (f - 1) / FPS;

  // 1. Optimize active city districts & update ambient city elements (steam, breeze, ripples)
  updateActiveDistricts(f);
  city.update(t);

  // Reset all cast & temporary hero props to hidden before placing active ones for frame f
  for (const ch of castList) ch.root.visible = false;
  chaseAngkot.group.visible = false;
  chaseBaksoCart.group.visible = false;
  baksoSplash.root.visible = false;
  rocketSandal.root.visible = false;
  rocketTrail.visible = false;
  magicHalo.visible = false;
  closeupDirtySandal.root.visible = false;
  heroSandalGlow.root.visible = false;
  uang50.root.visible = false;
  city.got.setSplash(false);
  city.pohonNyangkut.setShake(0);

  // =========================================================================
  // CH 1–3 (f = 1..356): CBD PLAZA — KOTA 1 SANDAL & JOMBLO BETIS GEDE!
  // =========================================================================
  if (f <= 356) {
    const zP = 0.12;
    if (f <= 195) {
      placeChar(cJono, {
        pos: [f < 115 ? 0.4 : 0.65, -1.65, zP],
        rotZ: f < 115 ? 0.08 : 0.36,
        anim: f < 65 ? 'hop' : (f < 115 ? 'wave' : 'idle'),
        expr: f < 115 ? 'happy' : 'surprised',
        t,
      });
      if (f < 115) {
        // Bustling hopping citizens for opening town montage
        placeChar(cWargaBlue, { pos: [-1.4, -1.3, zP], rotZ: 0.25, anim: 'hop', expr: 'smile', t: t + 0.4 });
        placeChar(cWargaGreen, { pos: [2.2, -1.4, zP], rotZ: -0.22, anim: 'hop', expr: 'happy', t: t + 0.9 });
        placeChar(cWargaPink, { pos: [3.3, -1.9, zP], rotZ: -0.35, anim: 'hop', expr: 'smile', t: t + 1.3 });
      } else {
        // Clean hero focus in Ch 2: glowing soulmate sandal + rotating golden magic halo ring (zero stray arms!)
        heroSandalGlow.root.visible = true;
        const hz = 0.98 + Math.sin(t * 4.5) * 0.10;
        heroSandalGlow.root.position.set(1.48, -1.85, hz);
        heroSandalGlow.root.rotation.set(0.32, 0.18, t * 2.4);

        magicHalo.visible = true;
        magicHalo.position.set(1.48, -1.82, hz);
        magicHalo.rotation.set(PI / 2, 0, t * 1.4);
        const hs = 0.92 + Math.sin(t * 5.2) * 0.12;
        magicHalo.scale.setScalar(hs);
      }
    } else {
      // Ch 3 (196..356): Hopping singles parade -> HERO ZOOM on Jomblo Betis Gede!
      const uHop = clamp((f - 196) / 104, 0, 1);
      const jx = lerp(-0.6, 2.2, easeOut(uHop));
      placeChar(cJombloBig, {
        pos: [jx, -1.5, zP],
        rotZ: f < 301 ? 0.35 : 0.12,
        anim: f < 305 ? 'hop' : 'idle',
        expr: f < 305 ? 'derp' : 'smirk',
        t,
        poseFn: f >= 305 ? (p) => {
          // Proudly lifts left bare leg & steps right giant calf forward toward camera!
          p.legL.rotation.x = -0.85;
          p.legR.rotation.x = 0.28;
          p.armL.rotation.y = -0.65;
          p.armR.rotation.y = 0.65;
        } : null,
      });
      placeChar(cWargaBlue, { pos: [lerp(-2.4, -0.2, uHop), -1.1, zP], rotZ: 0.45, anim: 'hop', expr: 'smile', t: t + 0.5 });
      placeChar(cWargaOren, { pos: [lerp(0.8, 3.8, uHop), -2.2, zP], rotZ: -0.25, anim: 'hop', expr: 'happy', t: t + 1.1 });
    }
  }

  // =========================================================================
  // CH 4–5 (f = 357..666): PASAR RAKYAT — ADU UKURAN SANDAL & SWALLOW VS EIGER!
  // =========================================================================
  else if (f >= 357 && f <= 666) {
    const zM = 0.14;
    // Abang Bakso cheerfully tending Gerobak Bakso behind them
    placeChar(cAbangBak, {
      pos: [33.4, -25.1, zM],
      rotZ: PI - 0.15,
      anim: f > 610 ? 'celebrate' : 'talk',
      expr: f > 610 ? 'surprised' : 'happy',
      t,
    });
    // Market citizens front-and-center in Ch 4 literally LIFTING & COMPARING their sandals sole-to-sole!
    const cmpWave = 0.65 + Math.sin(t * 5.2) * 0.22;
    placeChar(cWargaPink, {
      pos: [31.25, -25.8, zM],
      rotZ: PI * 0.65,
      anim: 'idle',
      expr: 'happy',
      t,
      poseFn: (p) => { p.legR.rotation.x = -cmpWave; p.armL.rotation.y = -0.5; p.armR.rotation.y = 0.5; },
    });
    placeChar(cWargaGreen, {
      pos: [32.25, -25.8, zM],
      rotZ: PI * 1.35,
      anim: 'idle',
      expr: 'smile',
      t: t + 0.6,
      poseFn: (p) => { p.legL.rotation.x = -cmpWave; p.armL.rotation.y = -0.5; p.armR.rotation.y = 0.5; },
    });

    if (f >= 472) {
      // Ch 5: Ibu Pasar hops up to Bapak Eiger right beside Gerobak Bakso!
      const uIbu = clamp((f - 472) / 55, 0, 1);
      const ibuX = lerp(29.5, 30.35, easeOut(uIbu));
      const ibuY = lerp(-22.8, -23.45, easeOut(uIbu));
      placeChar(cIbuPasar, {
        pos: [ibuX, ibuY, zM],
        rotZ: f < 547 ? (PI * 0.62) : (PI * 0.72),
        anim: f < 528 ? 'hop' : (f >= 547 && f <= 606) ? 'talk' : 'idle',
        expr: f >= 625 ? 'surprised' : (f >= 547 ? 'smile' : 'happy'),
        talk: f >= 547 && f <= 606,
        t,
      });

      const flexAmt = f >= 607 ? easeOut((f - 607) / 18) : 0;
      placeChar(cBapakEig, {
        pos: [31.75, -23.5, zM],
        rotZ: PI - 0.28,
        anim: (f >= 607 && f < 620) ? 'talk' : 'idle',
        expr: f >= 607 ? 'cool' : 'smirk',
        talk: f >= 607 && f <= 660,
        t,
        poseFn: flexAmt > 0 ? (p) => {
          p.legR.rotation.x = -1.25 * flexAmt;
          p.torso.rotation.x = 0.22 * flexAmt;
          p.armL.rotation.y = -0.82 * flexAmt;
          p.armR.rotation.x = -1.15 * flexAmt;
          p.armR.rotation.y = 0.55 * flexAmt;
        } : null,
      });
    }
  }

  // =========================================================================
  // CH 6–7 (f = 667..987): KENALAN SAMA JONO & KELILING KOTA ZONK TERUS!
  // =========================================================================
  else if (f >= 667 && f <= 987) {
    const zP = 0.12;
    if (f <= 840) {
      const uLim = clamp((f - 715) / 120, 0, 1);
      const jx = lerp(0.8, 2.35, uLim);
      placeChar(cJono, {
        pos: [jx, -1.6, zP],
        rotZ: f < 715 ? 0.05 : 0.35,
        anim: f < 715 ? 'wave' : 'hop',
        expr: f < 750 ? 'happy' : 'sad',
        t,
      });
    } else if (f <= 895) {
      // ZONK #1: Jono crouching to inspect Warga Biru's blue sandal!
      placeChar(cWargaBlue, { pos: [0.85, -1.6, zP], rotZ: -0.45, anim: 'idle', expr: 'smirk', t });
      placeChar(cJono, {
        pos: [-0.05, -1.65, zP],
        rotZ: PI * 0.48,
        anim: 'idle',
        expr: f > 875 ? 'sad' : 'surprised',
        t,
        poseFn: (p) => {
          p.hips.position.z -= 0.14;
          p.torso.rotation.x = -0.58;
          p.neck.rotation.x = 0.32;
          p.armR.rotation.x = -0.95;
        },
      });
    } else if (f <= 944) {
      // ZONK #2: Jono inspecting Warga Hijau's green sandal!
      placeChar(cWargaGreen, { pos: [2.95, -1.6, zP], rotZ: -0.40, anim: 'idle', expr: 'derp', t });
      placeChar(cJono, {
        pos: [2.10, -1.65, zP],
        rotZ: PI * 0.46,
        anim: 'idle',
        expr: f > 925 ? 'sad' : 'surprised',
        t,
        poseFn: (p) => {
          p.hips.position.z -= 0.14;
          p.torso.rotation.x = -0.56;
          p.neck.rotation.x = 0.30;
          p.armL.rotation.x = -0.95;
        },
      });
    } else {
      // ZONK #3: Jono collapses dramatically in despair beside Warga Pink!
      placeChar(cWargaPink, { pos: [2.65, -1.5, zP], rotZ: -0.65, anim: 'walk', expr: 'cool', t });
      placeChar(cJono, {
        pos: [1.45, -1.65, zP],
        rotZ: 0.05,
        anim: 'idle',
        expr: 'sad',
        t,
        poseFn: (p) => {
          p.hips.position.z -= 0.22;
          p.torso.rotation.x = -0.35;
          p.armL.rotation.x = -0.4; p.armR.rotation.x = -0.4;
          p.legL.rotation.x = -0.95; p.legR.rotation.x = -0.95;
        },
      });
    }
  }

  // =========================================================================
  // CH 8–10 (f = 988..1475): TOKO MART 24 — KETEMU SARI -> PAS BANGET -> PAK HAJI!
  // =========================================================================
  else if (f >= 988 && f <= 1475) {
    const zN = 0.12;
    // Sari standing outside TOKO MART 24 wearing bright yellow right flip-flop!
    placeChar(cSari, {
      pos: [-8.55, 20.5, zN],
      rotZ: f >= 1389 ? -0.65 : -0.32,
      anim: f >= 1389 ? 'panic' : 'idle',
      expr: f >= 1389 ? 'scared' : (f >= 1230 ? 'happy' : 'smile'),
      t,
    });

    // Jono approaches Sari, tries matching yellow sandal, celebrates, then freezes in terror!
    let jx = -10.1, jy = 20.3, jRot = PI * 0.42, jAnim = 'idle', jExpr = 'surprised';
    if (f < 1060) {
      jx = lerp(-11.8, -10.1, easeOut((f - 988) / 72));
      jAnim = 'hop'; jExpr = 'smile';
    } else if (f < 1191) {
      jx = -10.1; jRot = f >= 1143 ? 0.22 : PI * 0.42; jAnim = 'idle'; jExpr = f >= 1143 ? 'happy' : 'surprised';
    } else if (f < 1266) {
      jx = lerp(-10.1, -9.25, easeInOut((f - 1191) / 48));
      jAnim = f < 1235 ? 'walk' : 'idle';
      jExpr = f < 1235 ? 'smile' : 'happy';
    } else if (f < 1389) {
      jx = -9.25; jRot = 0.08; jAnim = 'celebrate'; jExpr = 'happy';
    } else {
      jx = -9.25; jRot = -PI * 0.45; jAnim = 'panic'; jExpr = 'scared';
    }
    placeChar(cJono, { pos: [jx, jy, zN], rotZ: jRot, anim: jAnim, expr: jExpr, t });

    // Golden ground magic ring bursting around their matching yellow sandals on "PAS BANGET!"
    if (f >= 1230 && f <= 1335) {
      const pu = clamp((f - 1230) / 20, 0, 1);
      magicHalo.visible = true;
      magicHalo.position.set(-8.9, 20.4, zN + 0.03);
      magicHalo.rotation.set(0, 0, t * 2.2);
      magicHalo.scale.setScalar(0.5 + pu * 1.45 + Math.sin(t * 7) * 0.12);
    }

    // Ch 10 (f = 1389..1475): FURIOUS PAK HAJI bursts in from the West pointing 3/4 toward camera/Jono!
    if (f >= 1389) {
      const px = lerp(-13.8, -11.8, easeOut((f - 1389) / 26));
      placeChar(cPakHaji, {
        pos: [px, 20.0, zN],
        rotZ: f < 1416 ? PI * 0.45 : 0.34,
        anim: f < 1416 ? 'run' : 'talk',
        expr: 'angry',
        talk: f >= 1416,
        t,
        poseFn: f >= 1416 ? (p) => {
          // Furious pointing finger straight out while facing 3/4 toward camera!
          p.armR.rotation.x = -1.55;
          p.armR.rotation.y = 0.38;
          p.torso.rotation.x = -0.10;
        } : null,
      });
    }
  }

  // =========================================================================
  // CH 11 (f = 1476..1679): FLASHBACK MASJID AL-IKHLAS & PAK HAJI'S 3 WIVES!
  // =========================================================================
  else if (f >= 1476 && f <= 1679) {
    const zM = 0.12;
    if (f <= 1574) {
      // Sari sheepishly grabbing the yellow sandal in front of the AWAS SANDAL KETUKER rack!
      placeChar(cSari, {
        pos: [-33.85, 21.85, zM],
        rotZ: 0.25,
        anim: 'idle',
        expr: 'surprised',
        t,
        poseFn: (p) => {
          const bend = Math.sin(clamp((f - 1495) / 55, 0, 1) * PI);
          p.torso.rotation.x = -0.45 * bend;
          p.armR.rotation.x = -1.1 * bend;
        },
      });
      placeChar(cWargaBlue, { pos: [-30.4, 21.5, zM], rotZ: -0.3, anim: 'idle', expr: 'smile', t });
    } else {
      // Pak Haji + ALL 3 WIVES staggered cleanly side-by-side so ZERO faces are blocked!
      placeChar(cPakHaji, { pos: [-31.85, 21.05, zM], rotZ: 0.05, anim: 'talk', expr: 'smirk', t });
      if (f >= 1635) placeChar(cIstri1, { pos: [-32.68, 21.85, zM], rotZ: 0.16, anim: 'wave', expr: 'smile', t });
      if (f >= 1646) placeChar(cIstri2, { pos: [-30.92, 21.85, zM], rotZ: -0.06, anim: 'wave', expr: 'happy', t: t + 0.4 });
      if (f >= 1656) placeChar(cIstri3, { pos: [-30.08, 21.55, zM], rotZ: -0.18, anim: 'celebrate', expr: 'smirk', t: t + 0.8 });
    }
  }

  // =========================================================================
  // CH 12 (f = 1680..1834): PAK HAJI NGEJAR NGAMUK DOWN NORTH AVENUE!
  // =========================================================================
  else if (f >= 1680 && f <= 1834) {
    const zN = 0.12;
    const u = clamp((f - 1680) / (1834 - 1680), 0, 1);
    const jx = lerp(-7.5, 4.8, u);
    const hx = lerp(-10.2, 2.2, u);
    placeChar(cJono, { pos: [jx, 19.6, zN], rotZ: PI / 2, anim: 'panic', expr: 'scared', t });
    placeChar(cPakHaji, { pos: [hx, 19.6, zN], rotZ: PI / 2, anim: 'run', expr: 'angry', talk: f >= 1758, t });
  }

  // =========================================================================
  // CH 13 (f = 1835..1930): KABUR LONCAT KE ATAP ANGKOT 04!
  // =========================================================================
  else if (f >= 1835 && f <= 1930) {
    const u = clamp((f - 1835) / (1930 - 1835), 0, 1);
    const angX = lerp(2.2, 16.2, u);
    chaseAngkot.group.visible = true;
    chaseAngkot.group.position.set(angX, 15.8, 0.0);
    chaseAngkot.update(t);

    // Parabolic leap onto the Angkot roof (f = 1835..1872), then surfing on top (f = 1872..1930)!
    let jx, jy, jz, jAnim = 'jump';
    if (f < 1872) {
      const uj = (f - 1835) / (1872 - 1835);
      jx = lerp(4.8, angX + 0.35, uj);
      jy = lerp(18.6, 15.8, uj);
      jz = lerp(0.12, 1.92, uj) + Math.sin(uj * PI) * 1.65;
    } else {
      jx = angX + 0.35;
      jy = 15.8;
      jz = 1.92 + Math.abs(Math.sin(t * 14)) * 0.06;
      jAnim = 'panic';
    }
    placeChar(cJono, { pos: [jx, jy, jz], rotZ: PI / 2, anim: jAnim, expr: 'scared', t });
    // Pak Haji sprinting wildly behind the moving Angkot!
    placeChar(cPakHaji, { pos: [angX - 3.6, 15.8, 0.0], rotZ: PI / 2, anim: 'run', expr: 'angry', t });
  }

  // =========================================================================
  // CH 14 (f = 1931..2002): NYEREMPET GEROBAK BAKSO SAMPAI KUAHNYA MUNCRAT!
  // =========================================================================
  else if (f >= 1931 && f <= 2002) {
    chaseBaksoCart.group.visible = true;
    chaseBaksoCart.update(t);
    const u = clamp((f - 1931) / (2002 - 1931), 0, 1);

    // Cart jolts dramatically when Jono grazes it around f = 1958!
    const hit = f >= 1956 ? Math.sin((f - 1956) * 0.55) * Math.exp(-(f - 1956) * 0.08) : 0;
    chaseBaksoCart.group.rotation.y = hit * 0.24;

    // Abang Bakso jumps back in total shock!
    placeChar(cAbangBak, {
      pos: [18.7, 20.15, 0.12],
      rotZ: 0.05,
      anim: f >= 1956 ? 'panic' : 'idle',
      expr: f >= 1956 ? 'surprised' : 'smile',
      t,
    });

    // Jono sprints past & grazes the cart at full speed!
    placeChar(cJono, {
      pos: [lerp(15.2, 22.8, u), 18.25, 0.12 + Math.sin(u * PI) * 0.45],
      rotZ: PI / 2,
      anim: 'panic',
      expr: 'scared',
      t,
    });

    // Kuah Bakso Splash FX erupts right at f = 1956!
    if (f >= 1956) {
      const su = easeOut((f - 1956) / 14);
      baksoSplash.root.visible = true;
      baksoSplash.root.scale.setScalar(0.25 + su * 1.05);
      baksoSplash.root.position.set(18.2 + su * 0.45, 18.35 - su * 0.25, 1.05 + Math.sin(su * PI) * 0.35);
      baksoSplash.update(t);
    }
  }

  // =========================================================================
  // CH 15–16 (f = 2003..2213): NYEMPLUNG GOT -> NYANGKUT POHON -> SANDAL ROKET!
  // =========================================================================
  else if (f >= 2003 && f <= 2213) {
    const snagPos = [29.22, 21.86, 2.02];

    if (f <= 2042) {
      // PLUNGE INTO GOT SELOKAN!
      const ug = clamp((f - 2003) / 16, 0, 1);
      const jx = lerp(26.2, 29.2, ug);
      const jz = lerp(0.85, -0.34, ug) + Math.sin(ug * PI) * 0.55;
      placeChar(cJonoDirty, {
        pos: [jx, 20.0, jz],
        rotZ: PI * 0.35,
        rotX: f > 2016 ? 0.35 : 0,
        anim: 'panic',
        expr: 'scared',
        t,
      });
      if (f >= 2015) city.got.setSplash(true);
    } else if (f <= 2138) {
      // BOUNCE UP & SNAG ON POHON MANGGA NYANGKUT BRANCH!
      const ub = clamp((f - 2043) / 22, 0, 1);
      const pos = [
        lerp(29.2, snagPos[0], ub),
        lerp(20.0, snagPos[1], ub),
        lerp(-0.25, snagPos[2], ub) + Math.sin(ub * PI) * 1.45,
      ];
      if (f >= 2060 && f <= 2110) {
        city.pohonNyangkut.setShake(Math.exp(-(f - 2060) * 0.05) * 1.1);
      }
      placeChar(cJonoDirty, {
        pos,
        rotZ: 0.08,
        rotX: 0.28,
        anim: 'panic',
        expr: f >= 2093 ? 'surprised' : 'scared',
        t,
      });
    } else {
      // Ch 16b (2139..2213): Jono still dangling on tree while his yellow sandal ROCKETS across the city with fiery smoke trail!
      placeChar(cJonoDirty, { pos: snagPos, rotZ: 0.08, rotX: 0.28, anim: 'panic', expr: 'surprised', t });
      const rp = getRocketSandalPos(f);
      rocketSandal.root.visible = true;
      rocketSandal.root.scale.setScalar(1.85);
      rocketSandal.root.position.set(rp[0], rp[1], rp[2]);
      rocketSandal.root.rotation.set(t * 7.5, t * 5.8, t * 4.2);
      rocketSandal.update(t);

      // Dynamic 3D rocket exhaust flame + trailing smoke puffs along flight curve!
      rocketTrail.visible = true;
      for (let i = 0; i < trailPuffs.length; i++) {
        const pf = Math.max(2139, f - (i + 1) * 1.15);
        const pp = getRocketSandalPos(pf);
        const puff = trailPuffs[i];
        puff.position.set(
          pp[0] + Math.sin(t * 15 + i * 2.1) * 0.07 * i,
          pp[1] + Math.cos(t * 13 + i * 1.7) * 0.07 * i,
          pp[2] + Math.sin(t * 11 + i) * 0.05 * i
        );
        const pulse = 0.85 + Math.sin(t * 24 + i) * 0.22;
        puff.scale.setScalar(pulse);
      }
    }
  }

  // =========================================================================
  // CH 17–20 (f = 2214..3096): MBAK AYU -> JODOH! -> PENTOL & 50RB -> OUTRO MASJID!
  // =========================================================================
  else if (f >= 2214 && f <= 2975) {
    const zP = 0.12;
    if (f >= 2338 && f <= 2388) {
      // Quick comedic cut back to Pohon Nyangkut: Jono tumbles straight off the branch!
      const ud = clamp((f - 2338) / 26, 0, 1);
      const jz = lerp(2.02, 0.0, ud * ud);
      placeChar(cJonoDirty, {
        pos: [29.22, 21.86, jz],
        rotZ: 0.15,
        rotX: ud < 0.9 ? (0.3 + ud * 2.2) : 0,
        anim: ud < 0.9 ? 'panic' : 'idle',
        expr: 'scared',
        t,
      });
    } else {
      // Mbak Ayu standing gracefully on CBD Plaza!
      const holdingCash = f >= 2745 && f <= 2975;
      placeChar(cMbakAyu, {
        pos: [1.80, -1.65, zP],
        rotZ: f >= 2534 ? -0.35 : -0.10,
        anim: (f >= 2720 && f <= 2851) ? 'talk' : 'idle',
        expr: f >= 2880 ? 'smirk' : (f >= 2534 ? 'cool' : 'smile'),
        talk: f >= 2745 && f <= 2851,
        t,
        poseFn: holdingCash ? (p) => {
          p.armL.rotation.x = -1.45;
          p.armL.rotation.y = -0.18;
        } : null,
      });

      // Landed flying sandal beside Mbak Ayu (f = 2214..2459)
      if (f <= 2459) {
        rocketSandal.root.visible = true;
        rocketSandal.root.scale.setScalar(1.0);
        if (f <= 2238) {
          const rp = getRocketSandalPos(f);
          rocketSandal.root.position.set(rp[0], rp[1], rp[2]);
          rocketSandal.root.rotation.set(t * 8, t * 5, 0.25);
        } else {
          rocketSandal.root.position.set(1.18, -1.78, zP + 0.005);
          rocketSandal.root.rotation.set(0, 0, 0.25);
        }
        rocketSandal.update(t);
      }

      // Ch 18b–20a: Jono sprints in, tries sandal, shouts JODOH!, then gets hit with Rp 50.000 bill!
      if (f >= 2389) {
        const uRun = clamp((f - 2389) / 48, 0, 1);
        const jx = f < 2437 ? lerp(8.4, 0.72, easeOut(uRun)) : 0.72;
        let jAnim = 'run', jExpr = 'happy', jRot = -PI * 0.45;
        if (f >= 2437 && f < 2495) {
          jAnim = 'idle'; jExpr = 'happy'; jRot = PI * 0.35;
        } else if (f >= 2495 && f < 2534) {
          jAnim = 'celebrate'; jExpr = 'happy'; jRot = 0.15;
        } else if (f >= 2534 && f < 2745) {
          jAnim = 'idle'; jExpr = 'smile'; jRot = PI * 0.32;
        } else if (f >= 2745 && f < 2860) {
          jAnim = 'idle'; jExpr = 'scared'; jRot = PI * 0.35;
        } else if (f >= 2860) {
          jAnim = 'idle'; jExpr = 'sad'; jRot = PI * 0.38;
        }
        placeChar(cJonoDirty, { pos: [jx, -1.72, zP], rotZ: jRot, anim: jAnim, expr: jExpr, t });
      }

      // Ch 19a (f = 2565..2714): Dedicated crisp close-up of the busted muddy pentol-bakso sandal!
      if (f >= 2565 && f <= 2714) {
        closeupDirtySandal.root.visible = true;
        closeupDirtySandal.update(t);
      }

      // Ch 19b–20a (f = 2745..2975): Crisp Rp 50.000 + Ganti Rugi tag held cleanly clear of Mbak Ayu's handbag!
      if (holdingCash) {
        const popU = easeOut((f - 2745) / 14);
        uang50.root.visible = true;
        uang50.root.position.set(1.24, -2.32, 1.12 + Math.sin(t * 3.5) * 0.03);
        uang50.root.rotation.set(0, 0, 0.0);
        uang50.root.scale.setScalar(0.18 + popU * 0.72);
        uang50.update(t);
      }
    }
  }

  // =========================================================================
  // CH 20b (f = 2976..3096): CALLBACK AT MASJID AL-IKHLAS — ALL 4 HEROES IN FRAME!
  // =========================================================================
  else if (f >= 2976) {
    const zM = 0.12;
    placeChar(cPakHaji,  { pos: [-32.95, 21.6, zM], rotZ:  0.14, anim: 'wave',      expr: 'happy', t });
    placeChar(cJono,     { pos: [-32.05, 21.3, zM], rotZ:  0.02, anim: 'celebrate', expr: 'happy', t: t + 0.3 });
    placeChar(cSari,     { pos: [-31.15, 21.4, zM], rotZ: -0.10, anim: 'wave',      expr: 'smile', t: t + 0.6 });
    placeChar(cBapakEig, { pos: [-30.30, 21.6, zM], rotZ: -0.22, anim: 'celebrate', expr: 'cool',  t: t + 0.9 });
  }

  // =========================================================================
  // CAMERA + ROCKET LOCK-ON + DYNAMIC FOV PUNCH + DETERMINISTIC TRAUMA SHAKE!
  // =========================================================================
  if (f >= 2139 && f <= 2213) {
    // Lock camera dead-on onto the spinning yellow rocket sandal soaring over the sunset skyline!
    const rp = getRocketSandalPos(f);
    const u = clamp((f - 2139) / (2213 - 2139), 0, 1);
    const camPos = [rp[0] + lerp(1.6, 2.2, u), rp[1] - 3.2, rp[2] - 0.55];
    E.aim(camPos, rp, Math.sin(u * PI) * 0.12, 0);
  } else {
    cam(f);
  }

  // Dynamic lens FOV punch for extra comedic energy ("heboh"!)
  let mm = 36;
  if ((f >= 301 && f <= 356) || (f >= 607 && f <= 666)) mm = 30;        // wide heroic low-angle flex!
  else if (f >= 1143 && f <= 1190) mm = 40 - Math.abs(Math.sin(t * 9.5)) * 5.5; // JEDAG-JEDUG heartbeat pulse!
  else if (f >= 1389 && f <= 1475) mm = 29;                              // Pak Haji explosive shout!
  else if (f >= 1835 && f <= 2092) mm = 30;                              // high-octane chase lens!
  else if (f >= 2139 && f <= 2213) mm = 28;                              // rocket sandal wide sky!
  else if (f >= 2276 && f <= 2337) mm = 44;                              // glamorous Mbak Ayu beauty lens!
  else if (f >= 2565 && f <= 2714) mm = 42;                              // macro pentol-bakso inspection!
  E.camera.fov = lensFov(mm);
  E.camera.updateProjectionMatrix();

  // Deterministic trauma shake on major comedy impacts (NEVER Math.random!)
  let shake = 0;
  if (f >= 628 && f <= 644) shake = 0.05;       // EIGER flex punch!
  if (f >= 1416 && f <= 1442) shake = 0.085;    // Pak Haji "WOI!"
  if (f >= 1956 && f <= 1982) shake = 0.09;     // Gerobak Bakso graze!
  if (f >= 2015 && f <= 2036) shake = 0.11;     // Nyemplung Got splash!
  if (f >= 2060 && f <= 2080) shake = 0.08;     // Snag on mango tree!
  if (f >= 2104 && f <= 2120) shake = 0.06;     // Tali putus SNAP!
  if (f >= 2362 && f <= 2378) shake = 0.09;     // Fall from tree THUD!
  if (f >= 2784 && f <= 2802) shake = 0.055;    // Rp 50.000 shock!
  if (shake > 0) {
    E.camera.position.x += Math.sin(f * 3.7) * shake;
    E.camera.position.y += Math.cos(f * 4.3) * shake;
    E.camera.updateMatrixWorld(true);
  }
}

// ---------------------------------------------------------------------------
// 6. Organic Comic-Book Visual FX Overlays (ZERO PPT Boxes! Pure Comic Impact & 3D-Projected Icons!)
// ---------------------------------------------------------------------------
function projSet(x, y, z, W, H) {
  const v = b2t(x, y, z).project(E.camera);
  if (v.z > 1) return null;
  return { x: (v.x * 0.5 + 0.5) * W, y: (-v.y * 0.5 + 0.5) * H };
}

function drawSpeedLines(ctx, W, H, alpha = 0.45, color = '#FEF08A') {
  ctx.save();
  ctx.translate(W * 0.5, H * 0.45);
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * PI * 2;
    const r0 = 340 + (i % 3) * 65;
    ctx.lineWidth = 4 + (i % 4) * 2.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    ctx.lineTo(Math.cos(a) * 1160, Math.sin(a) * 1160);
    ctx.stroke();
  }
  ctx.restore();
}

// Organic hand-crafted comic-book impact lettering (NO rectangle PPT box! Skewed, tilted, layered comic ink!)
function drawComicSfx(ctx, cx, cy, text, {
  size = 104,
  angle = -0.13,
  fillTop = '#FEF08A',
  fillBot = '#F97316',
  stroke = '#141418',
  burstColor = null,
  burstR = 175,
  scale = 1.0,
  rotBurst = 0,
} = {}) {
  const y = clamp(cy, 175, 980);
  const x = clamp(cx, 160, 920);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Optional jagged comic starburst flash behind impact word
  if (burstColor) {
    ctx.save();
    ctx.rotate(rotBurst);
    ctx.fillStyle = burstColor;
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 8;
    ctx.beginPath();
    const spikes = 13;
    for (let i = 0; i < spikes * 2; i++) {
      const rad = i % 2 === 0 ? burstR : burstR * 0.54;
      const a = (i / (spikes * 2)) * PI * 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
      else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Tilted dynamic comic typography with thick extruded ink drop shadow + warm vertical gradient
  ctx.rotate(angle);
  ctx.font = `900 ${size}px Bangers, Impact, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Extruded comic 3D ink shadow
  ctx.fillStyle = stroke;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = size * 0.24;
  ctx.strokeText(text, 8, 10);
  ctx.fillText(text, 8, 10);

  // Crisp white highlight outline ring
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = size * 0.14;
  ctx.strokeText(text, 0, 0);

  // Bold inner ink border + punchy gradient fill
  ctx.strokeStyle = stroke;
  ctx.lineWidth = size * 0.08;
  ctx.strokeText(text, 0, 0);
  const grad = ctx.createLinearGradient(0, -size * 0.5, 0, size * 0.5);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillBot);
  ctx.fillStyle = grad;
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

// Playful floating comic number pop badge (e.g. #1, #2, #3 popping right above Pak Haji's 3 wives!)
function drawCountPop(ctx, cx, cy, label, bg = '#F43F5E', scale = 1.0) {
  const y = clamp(cy, 140, 980);
  const x = clamp(cx, 85, 995);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-0.08);
  ctx.fillStyle = '#141418';
  ctx.beginPath(); ctx.arc(5, 6, 44, 0, PI * 2); ctx.fill();
  ctx.fillStyle = bg;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, 42, 0, PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 46px Bangers, Impact, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 3);
  ctx.restore();
}

// Anime angry vein mark (💢) drawn in crisp vector beside angry character's temple!
function drawAngerVein(ctx, cx, cy, s = 32, pulse = 1.0) {
  ctx.save();
  ctx.translate(cx, clamp(cy, 130, 1020));
  ctx.scale(pulse, pulse);
  ctx.strokeStyle = '#141418'; ctx.lineWidth = 14; ctx.lineCap = 'round';
  const arm = (rot) => {
    ctx.save(); ctx.rotate(rot);
    ctx.beginPath(); ctx.moveTo(s * 0.25, -s * 0.9); ctx.quadraticCurveTo(s * 0.25, -s * 0.25, s * 0.9, -s * 0.25); ctx.stroke();
    ctx.restore();
  };
  for (let i = 0; i < 4; i++) arm(i * PI * 0.5);
  ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 7;
  for (let i = 0; i < 4; i++) arm(i * PI * 0.5);
  ctx.restore();
}

// Comic electric snap zigzag crack lines (for "Tali sandalku putus!")
function drawSnapLines(ctx, cx, cy, s = 95, rot = 0) {
  ctx.save();
  ctx.translate(cx, clamp(cy, 180, 1000));
  ctx.rotate(rot);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2;
    ctx.save(); ctx.rotate(a);
    ctx.strokeStyle = '#141418'; ctx.lineWidth = 13; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 0.45, 0); ctx.lineTo(s * 0.72, -14); ctx.lineTo(s * 1.05, 6); ctx.stroke();
    ctx.strokeStyle = '#FEF08A'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(s * 0.45, 0); ctx.lineTo(s * 0.72, -14); ctx.lineTo(s * 1.05, 6); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function drawHeart(ctx, cx, cy, s, color = '#F43F5E') {
  const y = clamp(cy, 120, 1050);
  ctx.save();
  ctx.translate(cx, y);
  ctx.fillStyle = color;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.35);
  ctx.bezierCurveTo(-s, -s * 0.35, -s * 0.55, -s * 1.05, 0, -s * 0.45);
  ctx.bezierCurveTo(s * 0.55, -s * 1.05, s, -s * 0.35, 0, s * 0.35);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSweat(ctx, cx, cy, s = 34) {
  ctx.save();
  ctx.translate(cx, clamp(cy, 140, 1040));
  ctx.fillStyle = '#38BDF8';
  ctx.strokeStyle = '#0C4A6E';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 0.72, s * 0.25, 0, s * 0.65);
  ctx.quadraticCurveTo(-s * 0.72, s * 0.25, 0, -s);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath(); ctx.arc(-s * 0.16, s * 0.08, s * 0.14, 0, PI * 2); ctx.fill();
  ctx.restore();
}

function drawZonkX(ctx, cx, cy, s = 105, scale = 1.0) {
  ctx.save();
  ctx.translate(cx, clamp(cy, 200, 960));
  ctx.scale(scale, scale);
  ctx.rotate(-0.06);
  ctx.strokeStyle = '#18181B'; ctx.lineWidth = 34; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-s, -s); ctx.lineTo(s, s); ctx.moveTo(s, -s); ctx.lineTo(-s, s); ctx.stroke();
  ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 24;
  ctx.beginPath(); ctx.moveTo(-s, -s); ctx.lineTo(s, s); ctx.moveTo(s, -s); ctx.lineTo(-s, s); ctx.stroke();
  ctx.strokeStyle = '#EF4444'; ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(-s, -s); ctx.lineTo(s, s); ctx.moveTo(s, -s); ctx.lineTo(-s, s); ctx.stroke();
  ctx.restore();
}

function drawSparkle(ctx, cx, cy, r = 28, color = '#FEF08A') {
  ctx.save();
  ctx.translate(cx, clamp(cy, 120, 1050));
  ctx.fillStyle = color;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : r * 0.24;
    const a = (i / 8) * PI * 2;
    if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
    else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
  }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

// Sleek YouTube-style animated red SUBSCRIBE button (for Outro only — zero PPT look!)
function drawSubscribeButton(ctx, cx, cy, t) {
  const pulse = 1 + Math.sin(t * 7.5) * 0.05;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);

  const w = 460, h = 108;
  // Soft red outer glow + crisp dark drop shadow
  ctx.shadowColor = 'rgba(239, 68, 68, 0.62)';
  ctx.shadowBlur = 28;
  ctx.fillStyle = '#E11D48';
  ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 54); ctx.fill();
  ctx.shadowBlur = 0;

  // Glossy top rim highlight
  const g = ctx.createLinearGradient(0, -h * 0.5, 0, h * 0.5);
  g.addColorStop(0, '#FF3B4E');
  g.addColorStop(1, '#B91C1C');
  ctx.fillStyle = g;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.roundRect(-w * 0.5, -h * 0.5, w, h, 54); ctx.fill(); ctx.stroke();

  // Crisp white YouTube play triangle
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(-162, -22); ctx.lineTo(-118, 0); ctx.lineTo(-162, 22);
  ctx.closePath();
  ctx.fill();

  // Bold SUBSCRIBE text with generous padding inside pill
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '900 56px Bangers, Impact, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUBSCRIBE', -86, 4);
  ctx.restore();
}

function drawConfetti(ctx, W, H, f, f0, count = 48) {
  const cols = ['#FACC15', '#EF4444', '#38BDF8', '#22C55E', '#EC4899', '#F97316'];
  const dt = (f - f0) / FPS;
  for (let i = 0; i < count; i++) {
    const sx = ((i * 197 + 43) % 1000) + 40;
    const sy = ((dt * (260 + (i % 5) * 70) + i * 73) % 1060);
    ctx.save();
    ctx.translate(sx + Math.sin(dt * 4 + i) * 28, sy);
    ctx.rotate(dt * (3 + (i % 4)) + i);
    ctx.fillStyle = cols[i % cols.length];
    ctx.fillRect(-14, -7, 28, 14);
    ctx.restore();
  }
}

E.overlay((ctx, f, W, H) => {
  const t = (f - 1) / FPS;
  const popScale = (fStart) => {
    const u = clamp((f - fStart) / 7, 0, 1);
    return u < 1 ? (0.35 + Math.sin(u * PI * 0.72) * 0.85) : 1.0;
  };

  // Ch 2: Pure magical sparkles & floating hearts orbiting the glowing soulmate sandal (ZERO PPT box!)
  if (f >= 120 && f <= 193) {
    const sp = projSet(1.48, -1.85, 1.05, W, H);
    if (sp) {
      drawSparkle(ctx, sp.x - 105, sp.y - 85 + Math.sin(t * 5) * 14, 30, '#FEF08A');
      drawSparkle(ctx, sp.x + 110, sp.y - 60 + Math.cos(t * 4.5) * 14, 24, '#FFFFFF');
      drawHeart(ctx, sp.x + 85, sp.y - 145 + Math.sin(t * 4) * 16, 34);
    }
  }

  // Ch 3b: Low-angle speed lines + anime glint on Jomblo's giant right calf (ZERO PPT box!)
  if (f >= 306 && f <= 355) {
    drawSpeedLines(ctx, W, H, 0.42, '#BAE6FD');
    const cp = projSet(2.2, -1.5, 0.42, W, H);
    if (cp) drawSparkle(ctx, cp.x - 90, cp.y - 40, 38 + Math.sin(t * 14) * 8, '#FEF08A');
  }

  // Ch 5c: BUKAN BU, INI EIGER!! — Pure angled comic-book impact lettering + gleam star on raised Eiger sandal!
  if (f >= 624 && f <= 665) {
    drawSpeedLines(ctx, W, H, 0.62, '#FDBA74');
    drawComicSfx(ctx, W * 0.50, 290, 'EIGER!!', {
      size: 132, angle: -0.14, fillTop: '#FEF08A', fillBot: '#EA580C',
      burstColor: '#DC2626', burstR: 185, scale: popScale(624), rotBurst: -f * 0.08,
    });
    const ep = projSet(31.55, -23.1, 0.55, W, H);
    if (ep) drawSparkle(ctx, ep.x, ep.y, 44 + Math.sin(t * 16) * 10, '#FEF08A');
  }

  // Ch 7: ZONK MONTAGE — Pure slamming red comic 'X' + sweat drop (ZERO PPT box!)
  if (f >= 868 && f <= 894) drawZonkX(ctx, W * 0.58, 560, 108, popScale(868));
  if (f >= 920 && f <= 943) drawZonkX(ctx, W * 0.58, 560, 108, popScale(920));
  if (f >= 952 && f <= 986) {
    const jp = projSet(1.45, -1.65, 1.05, W, H);
    if (jp) drawSweat(ctx, jp.x + 88, jp.y - 25 + ((f % 16) * 4), 38);
    drawComicSfx(ctx, W * 0.52, 310, 'ZONK!!', {
      size: 118, angle: 0.10, fillTop: '#FCA5A5', fillBot: '#DC2626', scale: popScale(952),
    });
  }

  // Ch 8c: JEDAG-JEDUG — Pure pulsing floating hearts around Jono's face (ZERO PPT box!)
  if (f >= 1143 && f <= 1190) {
    const pulse = 1 + Math.abs(Math.sin(t * 9.5)) * 0.28;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2 + t * 2.2;
      drawHeart(ctx, W * 0.5 + Math.cos(a) * 290, 445 + Math.sin(a) * 210, 34 * pulse);
    }
  }

  // Ch 9: PAS BANGET — Pure golden anime sparkles radiating around Jono & Sari (ZERO PPT box!)
  if (f >= 1236 && f <= 1355) {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * PI * 2 + t * 1.1;
      drawSparkle(ctx, W * 0.5 + Math.cos(a) * 320, 480 + Math.sin(a) * 260, 26 + (i % 2) * 12, i % 2 ? '#FEF08A' : '#FFFFFF');
    }
  }

  // Ch 10: Pak Haji "WOI!!" — Pure comic shout + animated red anger vein right beside his temple!
  if (f >= 1412 && f <= 1474) {
    drawSpeedLines(ctx, W, H, 0.68, '#FCA5A5');
    drawComicSfx(ctx, W * 0.52, 290, 'WOI!!', {
      size: 142, angle: -0.12, fillTop: '#FEF08A', fillBot: '#EF4444',
      burstColor: '#FACC15', burstR: 185, scale: popScale(1412), rotBurst: f * 0.10,
    });
    const hp = projSet(-11.8, 20.0, 1.32, W, H);
    if (hp) drawAngerVein(ctx, hp.x - 95, hp.y - 45, 30, 1 + Math.sin(t * 20) * 0.14);
  }

  // Ch 11b: Playful comic numbers #1, #2, #3 popping RIGHT ABOVE EACH WIFE'S HEAD!
  if (f >= 1635 && f <= 1678) {
    const p1 = projSet(-32.68, 21.85, 1.62, W, H);
    if (p1) drawCountPop(ctx, p1.x, p1.y - 42, '#1', '#F43F5E', popScale(1635));
    if (f >= 1646) {
      const p2 = projSet(-30.92, 21.85, 1.62, W, H);
      if (p2) drawCountPop(ctx, p2.x, p2.y - 42, '#2', '#0EA5E9', popScale(1646));
    }
    if (f >= 1656) {
      const p3 = projSet(-30.08, 21.55, 1.62, W, H);
      if (p3) drawCountPop(ctx, p3.x, p3.y - 42, '#3', '#9333EA', popScale(1656));
    }
  }

  // Ch 12–13: Pure kinetic speed lines during Pak Haji chase & Angkot roof surf (ZERO PPT box!)
  if (f >= 1748 && f <= 1833) drawSpeedLines(ctx, W, H, 0.42, '#FEF08A');
  if (f >= 1872 && f <= 1928) drawSpeedLines(ctx, W, H, 0.48, '#7DD3FC');

  // Ch 14: KUAH MUNCRAT — Pure splashy comic SFX!
  if (f >= 1958 && f <= 1998) {
    drawComicSfx(ctx, W * 0.50, 295, 'MUNCRAT!!', {
      size: 112, angle: 0.11, fillTop: '#FEF08A', fillBot: '#F59E0B',
      burstColor: '#DC2626', burstR: 165, scale: popScale(1958), rotBurst: f * 0.08,
    });
  }

  // Ch 15a: BYURR!! (Only at the splash impact moment; Ch 15b Pohon stays clean 3D!)
  if (f >= 2015 && f <= 2044) {
    drawComicSfx(ctx, W * 0.50, 300, 'BYUURR!!', {
      size: 122, angle: -0.10, fillTop: '#D9F99D', fillBot: '#65A30D',
      burstColor: '#365314', burstR: 168, scale: popScale(2015), rotBurst: -f * 0.09,
    });
  }

  // Ch 16a: CETAK!! + Electric comic snap crack lines at Jono's breaking sandal!
  if (f >= 2102 && f <= 2136) {
    drawSnapLines(ctx, W * 0.50, 560, 120, f * 0.15);
    drawComicSfx(ctx, W * 0.50, 290, 'CETAK!!', {
      size: 126, angle: -0.12, fillTop: '#FEF08A', fillBot: '#EF4444', scale: popScale(2102),
    });
  }
  // Ch 16b: Pure kinetic golden speed lines around flying 3D rocket sandal + flame trail (ZERO PPT box!)
  if (f >= 2142 && f <= 2212) drawSpeedLines(ctx, W, H, 0.56, '#FDE047');

  // Ch 17b: Pure dreamy pink-gold sparkles around Mbak Ayu (ZERO PPT box!)
  if (f >= 2278 && f <= 2336) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * PI * 2 + t * 0.9;
      drawSparkle(ctx, W * 0.5 + Math.cos(a) * 315, 480 + Math.sin(a) * 280, 24 + (i % 2) * 12, i % 2 ? '#FBCFE8' : '#FEF08A');
    }
  }

  // Ch 18c: JODOH!! — Explosive tilted comic burst + floating hearts!
  if (f >= 2500 && f <= 2533) {
    drawSpeedLines(ctx, W, H, 0.58, '#FBCFE8');
    drawComicSfx(ctx, W * 0.50, 295, 'JODOH!!', {
      size: 138, angle: -0.10, fillTop: '#FEF08A', fillBot: '#F43F5E',
      burstColor: '#FCE7F3', burstR: 190, scale: popScale(2500), rotBurst: f * 0.08,
    });
    drawHeart(ctx, 190, 340, 44);
    drawHeart(ctx, 890, 340, 44);
  }

  // Ch 19b: Pure falling comic sweat drop right beside shocked Jono's temple (3D Rp 50.000 tag speaks for itself!)
  if (f >= 2755 && f <= 2865) {
    const jp = projSet(0.72, -1.72, 1.32, W, H);
    if (jp) drawSweat(ctx, jp.x - 68, jp.y - 20 + ((f % 16) * 4), 38);
  }

  // Ch 20b: Festive Confetti + Sleek Animated YouTube SUBSCRIBE Button centered cleanly over dark Mosque doors (signboard 100% clear above!)
  if (f >= 2985 && f <= 3096) {
    drawConfetti(ctx, W, H, f, 2985, 50);
    drawSubscribeButton(ctx, W * 0.50, 650, t);
  }
});

// ---------------------------------------------------------------------------
// 7. Cinematic Toy-Realism Polish & Start Engine
// ---------------------------------------------------------------------------
const cine = createCinematic(E, {
  sky,
  avatars: castList.map((c) => c.root),
});

await Promise.all(castList.map((c) => c.ready));

E.start({
  first: 1,
  last: LAST,
  label: 'Sandal Jodoh',
  setFrame,
  extra: { cineInfo: () => cine.info() },
});

// Single-load headless Visual QA hook (?qa=f1,f2,...)
const qaList = new URLSearchParams(location.search).get('qa');
if (qaList) {
  (async () => {
    await E.ready;
    for (const s of qaList.split(',')) {
      const f = Number(s);
      if (!f) continue;
      window.mp.setFrame(f);
      await window.mp.saveStill(f);
    }
    await fetch('/done', { method: 'POST', body: JSON.stringify({ qa: 'ok' }) });
  })();
}
