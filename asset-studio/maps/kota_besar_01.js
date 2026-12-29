// kota_besar_01.js: Reusable Large Dense Roblox City Map (~100m x 100m playable + 150m skyline ring).
// Coordinate standard: Z-up (x=right, y=depth, z=up), S = 0.25m.
// Assembles all Asset Studio packages into a bustling Indonesian-Roblox metropolis:
// - 2x2 Paved Road Grid (4 Intersections, Traffic Lights, Lamps, Utility Poles + Cables, Signs)
// - Central CBD Concrete Plaza (3 High-Rise Towers, Shophouse Row, Asphalt Parking Lot)
// - Complete School Complex (SDN ROBLOX 01 + Basketball/Ceremony Court + Gate + Guard Booth + Street Carts)
// - North Commercial & Kuliner District (TOKO MART 24, Shophouses, Warung Tenda, Hotel Tower)
// - West Residential Komplek (4 Houses, Pos Kamling RT 04, Lush Trees & Hedges)
// - East City Park & Apartment Towers + 4 Dense Corner Districts + Distant Metropolis Skyline Ring!
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mulberry32, makeCanvas, toTex } from '../core/geo_utils.js';

import { buildRoadStraight, buildRoadIntersection } from '../roads/road_modular.js';
import { buildConcretePlaza, buildParkingLot } from '../roads/city_ground.js';
import {
  buildClassicStreetLamp,
  buildModernStreetLamp,
  buildTrafficLight,
  buildUtilityPole,
  connectUtilityPoles,
} from '../lighting/street_lighting.js';
import {
  buildFireHydrant,
  buildTrashBin,
  buildParkBench,
  buildBusStop,
  buildRoadSign,
  buildTrafficCone,
  buildRoadBarrier,
} from '../street_props/urban_props.js';
import { buildGerobakBakso } from '../carts/gerobak_bakso.js';
import { buildGerobakSate } from '../carts/gerobak_sate.js';
import { buildRobloxHouse } from '../buildings/rumah_suburban_01.js';
import { buildRumahMinimalis } from '../buildings/rumah_minimalis_02.js';
import { buildRukoMinimarket } from '../buildings/ruko_minimarket_01.js';
import { buildGedungSekolah } from '../buildings/gedung_sekolah_01.js';
import { buildLapanganSekolah } from '../buildings/lapangan_sekolah.js';
import {
  buildGedungKantor,
  buildDeretRuko,
  buildPosKamling,
  buildWarungTenda,
} from '../buildings/gedung_kota_pack.js';
import { buildMobilSedan } from '../vehicles/mobil_sedan_taksi.js';
import { buildAngkot } from '../vehicles/angkot_01.js';
import { buildMotorOjol } from '../vehicles/motor_ojol.js';
import { buildMobilBoxPaket } from '../vehicles/mobil_box_paket.js';
import { buildOakTree, buildPalmTree, buildPineTree, buildPohonNyangkut } from '../nature/trees_pack.js';
import { buildMasjidKomplek } from '../buildings/masjid_komplek_01.js';
import { buildPasarTradisional } from '../buildings/pasar_tradisional_01.js';
import { buildGotSelokan } from '../roads/got_selokan_01.js';
import {
  buildFloweringBush,
  buildPlanterPot,
  buildGardenRocks,
  buildHedgeSegment,
  buildGrassTuftCluster,
} from '../nature/garden_props.js';

const PI = Math.PI;

function buildDistantSkylineRing(seed = 808) {
  const R = mulberry32(seed);
  const g = new THREE.Group();
  g.name = 'distant_city_skyline';

  // Procedural glowing distant skyscraper window texture
  const c = makeCanvas(128, 256), x = c.getContext('2d');
  const em = makeCanvas(128, 256), ex = em.getContext('2d');
  x.fillStyle = '#4B4457'; x.fillRect(0, 0, 128, 256);
  ex.fillStyle = '#000000'; ex.fillRect(0, 0, 128, 256);
  for (let row = 8; row < 248; row += 16) {
    for (let col = 8; col < 120; col += 16) {
      const lit = R() > 0.52;
      x.fillStyle = lit ? '#FFD894' : '#353143';
      x.fillRect(col, row, 10, 9);
      if (lit) {
        ex.fillStyle = R() > 0.3 ? '#FFC66B' : '#9DC8F0';
        ex.fillRect(col, row, 10, 9);
      }
    }
  }
  const mapTex = toTex(c, { srgb: true, repeat: true });
  const emTex = toTex(em, { srgb: true, repeat: true });

  const mSky = new THREE.MeshStandardMaterial({
    map: mapTex,
    emissiveMap: emTex,
    emissive: '#FFBE6B',
    emissiveIntensity: 0.72,
    roughness: 0.88,
  });

  const geos = [];
  for (let i = 0; i < 76; i++) {
    const ang = (i / 76) * PI * 2 + (R() - 0.5) * 0.06;
    const dist = 58 + R() * 52;
    const bx = Math.cos(ang) * dist;
    const by = Math.sin(ang) * dist;
    // Keep main highway corridors slightly clearer for long dramatic vistas
    if (Math.abs(Math.abs(by) - 14.56) < 6.5 || Math.abs(Math.abs(bx) - 19.56) < 6.5) continue;
    const w = 6.5 + R() * 8.0;
    const d = 6.5 + R() * 8.0;
    const h = 11.0 + R() * 26.0;
    const bGeo = new THREE.BoxGeometry(w, d, h).toNonIndexed();
    bGeo.translate(bx, by, h / 2 - 0.1);
    geos.push(bGeo);
  }
  const merged = mergeGeometries(geos, false);
  for (const bg of geos) bg.dispose();
  if (merged) {
    const mesh = new THREE.Mesh(merged, mSky);
    g.add(mesh);
  }
  return { group: g, material: mSky };
}

export function buildKotaBesar({
  includeVehicles = true,
  includeSkyline = true,
  includeSandalDistricts = true,
  seed = 2026,
} = {}) {
  const root = new THREE.Group();
  root.name = 'kota_besar_01';

  // Modular District Groups (allows toggling far districts off per shot so growing cities stay 60 FPS!)
  const districts = {};
  const getDistrict = (name) => {
    if (!districts[name]) {
      const g = new THREE.Group();
      g.name = `district_${name}`;
      root.add(g);
      districts[name] = g;
    }
    return districts[name];
  };
  let currentDistrict = 'roads';

  const updatables = [];
  const lightables = [];
  const add = (asset, x = 0, y = 0, z = 0, rotZ = 0, districtName = currentDistrict) => {
    const obj = asset.group || asset.root || asset;
    obj.position.set(x, y, z);
    obj.rotation.z = rotZ;
    getDistrict(districtName).add(obj);
    if (typeof asset.update === 'function') updatables.push(asset);
    if (typeof asset.setLightsIntensity === 'function') lightables.push(asset);
    return asset;
  };

  // -------------------------------------------------------------------------
  // 0. Urban Base Terrain (Lowered outer meadow + Split City Apron around Got trench!)
  // -------------------------------------------------------------------------
  const outerGround = new THREE.Mesh(
    new THREE.PlaneGeometry(420, 420),
    new THREE.MeshStandardMaterial({ color: '#4B663B', roughness: 0.95 })
  );
  outerGround.position.z = -0.72;
  outerGround.receiveShadow = true;
  getDistrict('roads').add(outerGround);

  // Split city concrete apron cleanly around the NE roadside Got Selokan cutout (x: 24.8..33.6, y: 19.2..20.8)
  // so the recessed gutter ditch (z = -0.58, water = -0.24) has ZERO Z-fighting!
  const apronMat = new THREE.MeshStandardMaterial({ color: '#7D7A73', roughness: 0.92 });
  const addApron = (x1, x2, y1, y2) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x2 - x1, y2 - y1), apronMat);
    m.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, -0.02);
    m.receiveShadow = true;
    getDistrict('roads').add(m);
  };
  if (includeSandalDistricts) {
    addApron(-48, 24.8, -43, 43);   // West + Center
    addApron(33.6, 48, -43, 43);    // Far East
    addApron(24.8, 33.6, -43, 19.2);// South of Got
    addApron(24.8, 33.6, 20.8, 43); // North of Got
  } else {
    addApron(-48, 48, -43, 43);
  }

  // -------------------------------------------------------------------------
  // 1. Exact 2x2 Road Grid (4 Intersections + Seamless 10m Modular Segments)
  //    IX = [-19.56, +19.56], IY = [-14.56, +14.56]
  //    Central block clear interior: x in [-15, +15] (30m), y in [-10, +10] (20m)
  // -------------------------------------------------------------------------
  const IX = [-19.56, 19.56];
  const IY = [-14.56, 14.56];

  for (const ix of IX) {
    for (const iy of IY) {
      add(buildRoadIntersection({ roadW: 5.6, sidewalkW: 1.6, crosswalks: true }), ix, iy, 0);
    }
  }

  // East-West avenues along y = -14.56 and y = +14.56
  for (const iy of IY) {
    for (const [x, opts] of [
      [-39.12, { length: 10, manhole: false }],
      [-29.12, { length: 10, zebra: true }],
      [-10.0,  { length: 10, zebra: true }],
      [0.0,    { length: 10, speedBump: iy < 0 }], // speed bump in front of school!
      [10.0,   { length: 10, zebra: true }],
      [29.12,  { length: 10 }],
      [39.12,  { length: 10, manhole: false }],
    ]) {
      add(buildRoadStraight(opts), x, iy, 0, 0);
    }
  }

  // North-South streets along x = -19.56 and x = +19.56
  for (const ix of IX) {
    for (const [y, opts] of [
      [-34.12, { length: 10, manhole: false }],
      [-24.12, { length: 10 }],
      [-5.0,   { length: 10, zebra: ix < 0 }],
      [5.0,    { length: 10 }],
      [24.12,  { length: 10 }],
      [34.12,  { length: 10, manhole: false }],
    ]) {
      add(buildRoadStraight(opts), ix, y, 0, PI / 2);
    }
  }

  // -------------------------------------------------------------------------
  // 2. Street Lighting, Traffic Signals, Utility Poles + Power Cables & Props
  // -------------------------------------------------------------------------
  // Traffic lights at the 2 hero South intersections & North-East intersection
  add(buildTrafficLight({ initialState: 'green', autoCycle: true }), -15.3, -10.3, 0.12, 0);
  add(buildTrafficLight({ initialState: 'red', autoCycle: true }), 15.3, -10.3, 0.12, 0);
  add(buildTrafficLight({ initialState: 'green', autoCycle: true }), 15.3, 18.8, 0.12, 0);
  add(buildTrafficLight({ initialState: 'red', autoCycle: false }), -23.8, 10.3, 0.12, PI);

  // Modern LED Street Lamps along main avenues (emissive glow everywhere; 1 hero PointLight at school gate)
  const lampSpecs = [
    [-10.5, -10.4, 0, false, false],
    [10.5,  -10.4, 0, false, false],
    [-10.5,  10.4, PI, false, false],
    [10.5,   10.4, PI, false, false],
    [-3.5,  -18.7, PI, false, true],  // school gate hero light
    [3.5,   -18.7, PI, false, false],
    [-10.5,  18.7, 0, false, false],
    [10.5,   18.7, 0, false, false],
    [-23.7,  0.0, -PI / 2, true, false], // west residential classic lamp
    [23.7,   0.0,  PI / 2, true, false], // east park classic lamp
    [29.5,  -10.4, 0, false, false],
    [-29.5, -10.4, 0, false, false],
  ];
  for (const [lx, ly, rot, classic, lit] of lampSpecs) {
    const l = classic
      ? buildClassicStreetLamp({ includeLight: lit })
      : buildModernStreetLamp({ includeLight: lit });
    add(l, lx, ly, 0.12, rot);
  }

  // Utility Poles + Sagging Catenary Cables along South Avenue south curb (y = -18.9)
  const poleXs = [-32, -14.2, 14.2, 31];
  const poles = poleXs.map((px, i) => add(buildUtilityPole({ transformer: i === 2 }), px, -18.9, 0.12, 0));
  for (let i = 0; i < poles.length - 1; i++) {
    connectUtilityPoles(getDistrict('roads'), poles[i], poles[i + 1], 0.55);
  }

  // Street Props: Bus Stops, Hydrants, Trash Bins, Road Signs, Roadwork Barrier
  add(buildBusStop({ includeLight: false }), -11.8, -19.2, 0.12, PI); // School Bus Stop facing road (+Y)
  add(buildBusStop({ includeLight: false }), -3.8, 19.2, 0.12, 0);     // Commercial Bus Stop (clear of Warung Tenda!)
  add(buildFireHydrant(), -14.8, -10.8, 0.12);
  add(buildFireHydrant(), 14.8, 10.8, 0.12);
  add(buildFireHydrant(), -24.2, -10.8, 0.12);
  add(buildTrashBin(), -13.6, -10.3, 0.12);
  add(buildTrashBin({ accentColor: '#2B6CB0' }), 13.6, -10.3, 0.12);
  add(buildTrashBin(), -8.5, -19.0, 0.12, PI);
  add(buildRoadSign({ kind: 'stop' }), -15.3, -18.3, 0.12, PI);
  add(buildRoadSign({ kind: 'warn' }), 15.1, -18.3, 0.12, PI);
  add(buildRoadSign({ kind: 'park' }), 13.5, -10.6, 0.12, 0);
  // Small roadwork cone/barrier detail on East avenue edge
  add(buildRoadBarrier(), 26.8, -16.8, 0.0, 0.2);
  add(buildTrafficCone(), 25.8, -16.5, 0.0);
  add(buildTrafficCone(), 27.8, -17.0, 0.0);

  // -------------------------------------------------------------------------
  // 3. CENTRAL BLOCK (x: -15..+15, y: -10..+10) — PUSAT KOTA / CBD CONCRETE PLAZA
  // -------------------------------------------------------------------------
  currentDistrict = 'cbd';
  add(buildConcretePlaza({ width: 30.0, depth: 20.0, style: 'concrete', includeCurb: true, includeBollards: true }), 0, 0, 0);

  // 3 High-Rise Office / Apartment Towers along North half of Central Plaza
  add(buildGedungKantor({
    floors: 6, width: 8.8, depth: 7.2,
    facadeColor: '#DCE3EC', accentColor: '#234F82',
    label: 'MENARA BLOX', roofFeature: 'antenna', includeLight: true, seed: 101,
  }), -9.6, 4.4, 0.12, 0);

  add(buildGedungKantor({
    floors: 5, width: 8.6, depth: 7.2,
    facadeColor: '#E8DFD1', accentColor: '#A84232',
    label: 'GRAHA SORE', roofFeature: 'helipad', includeLight: false, seed: 202,
  }), 0.0, 4.6, 0.12, 0);

  add(buildGedungKantor({
    floors: 7, width: 8.6, depth: 7.2,
    facadeColor: '#D6E2E0', accentColor: '#1E6B5C',
    label: 'APARTEMEN MEGA', roofFeature: 'watertower', includeLight: false, seed: 303,
  }), 9.6, 4.4, 0.12, 0);

  // Commercial Shophouse Row (South-West half of Central Plaza facing South Avenue -Y)
  add(buildDeretRuko({ includeLight: true }), -7.2, -5.6, 0.12, 0);

  // Urban Asphalt Parking Lot (South-East half of Central Plaza)
  add(buildParkingLot({ slots: 5, slotWidth: 2.5, depth: 7.2 }), 7.4, -5.6, 0.12, 0);

  // Urban Plaza Planters & Benches in Central Plaza courtyard
  for (const px of [-13.2, -4.8, 4.8, 13.2]) {
    add(buildPlanterPot({ style: 'modern', plant: 'tropical', seed: Math.abs(Math.round(px * 7)) }), px, -0.4, 0.12);
  }
  add(buildParkBench(), -1.8, -0.4, 0.12, 0);
  add(buildParkBench(), 1.8, -0.4, 0.12, 0);

  // -------------------------------------------------------------------------
  // 4. SOUTH-CENTER BLOCK (x: -15..+15, y: -39..-19.12) — KOMPLEK SEKOLAH + LAPANGAN!
  // -------------------------------------------------------------------------
  currentDistrict = 'school';
  add(buildConcretePlaza({ width: 29.0, depth: 20.0, style: 'paving', includeCurb: true }), 0, -29.2, 0);

  // Basketball & Ceremony Court + School Fence + Arch Gate ("SDN ROBLOX 01") + Guard Booth
  // Rotated PI so the grand entrance gate faces North (+Y) onto South Avenue (y = -19.12)!
  add(buildLapanganSekolah({
    schoolName: 'SDN ROBLOX 01',
    width: 22.0,
    depth: 13.4,
    includeGate: true,
    includeFence: true,
    includeHoops: true,
    includeGuardBooth: true,
  }), 0, -26.0, 0.12, PI);

  // Main 2-Story School Building standing behind the court overlooking the basketball hoops!
  add(buildGedungSekolah({ includeFlagpole: true, includeLight: false }), 0, -35.8, 0.12, PI);

  // Bustling Street Carts parked right outside the School Gate along the sidewalk!
  add(buildGerobakBakso({ includeUmbrella: true, includeLight: true }), -6.4, -18.9, 0.12, PI);
  add(buildGerobakSate({ includeLight: false }), 6.4, -18.9, 0.12, PI);

  // School yard framing trees (left & right outside fence)
  add(buildPalmTree({ height: 4.8, seed: 401 }), -12.6, -22.2, 0.12, 0.4);
  add(buildPalmTree({ height: 4.9, seed: 402 }), 12.6, -22.2, 0.12, 2.5);
  add(buildOakTree({ scale: 1.0, seed: 403 }), -12.8, -31.5, 0.12);
  add(buildOakTree({ scale: 1.0, seed: 404 }), 12.8, -31.5, 0.12);

  // -------------------------------------------------------------------------
  // 5. NORTH-CENTER BLOCK (x: -15..+15, y: +19.12..+38) — KAWASAN KOMERSIAL & KULINER
  // -------------------------------------------------------------------------
  currentDistrict = 'north_commercial';
  add(buildConcretePlaza({ width: 29.5, depth: 18.5, style: 'paving', includeCurb: true }), 0, 28.5, 0);

  // TOKO MART 24 Minimarket + 2nd Shophouse Row + Bustling Warung Tenda + Hotel Tower
  add(buildRukoMinimarket({ includeLight: false }), -9.4, 24.4, 0.12, 0);
  add(buildDeretRuko({
    shops: [
      { name: 'LAUNDRY KILAT', sub: 'CUCI · SETRIKA 3 JAM', wall: '#E3EEF5', accent: '#0284C7', awning: '#0EA5E9' },
      { name: 'KOPI SORE', sub: 'ES KOPI SUSU & SNACK', wall: '#F2E7DA', accent: '#78350F', awning: '#92400E' },
    ],
    unitWidth: 4.2,
    includeLight: false,
  }), 1.4, 24.2, 0.12, 0);

  add(buildWarungTenda({
    label: 'PECEL LELE LAMONGAN',
    sub: 'AYAM GORENG • SOTO • ES TEH',
    includeLight: true,
  }), 10.6, 22.0, 0.12, 0);

  add(buildGedungKantor({
    floors: 5, width: 10.5, depth: 6.8,
    facadeColor: '#EFE4D6', accentColor: '#8B3A3A',
    label: 'HOTEL SENJA', roofFeature: 'helipad', includeLight: false, seed: 505,
  }), 0.8, 33.8, 0.12, 0);

  // -------------------------------------------------------------------------
  // 6. WEST-CENTER BLOCK (x: -42..-24.12, y: -10..+10) — KOMPLEK PEMUKIMAN & POS KAMLING
  // -------------------------------------------------------------------------
  currentDistrict = 'west_residential';
  add(buildRobloxHouse({ includeYard: false, includeStreetLamp: false, includeLights: false }), -30.2, 4.8, 0.04, PI / 2);
  add(buildRumahMinimalis({ wallColor: '#EFECE6', accentColor: '#485665', includeLight: false }), -30.2, -5.0, 0.04, PI / 2);
  add(buildRumahMinimalis({ wallColor: '#F3E8D8', accentColor: '#6B4E3D', includeLight: false }), -40.8, 4.8, 0.04, PI / 2);
  add(buildRobloxHouse({ includeYard: false, includeStreetLamp: false, includeLights: false }), -40.8, -5.0, 0.04, PI / 2);
  // Neighborhood Pos Kamling right at residential entrance
  add(buildPosKamling({ label: 'POS KAMLING RT 04', includeLight: true }), -25.8, -0.2, 0.04, PI / 2);
  // Lush residential greenery
  add(buildOakTree({ scale: 0.95, includeFruit: true, seed: 601 }), -25.6, 8.2, 0.0);
  add(buildPalmTree({ height: 4.6, seed: 602 }), -25.6, -8.4, 0.0, 1.2);
  add(buildHedgeSegment({ length: 2.6, flowers: true }), -25.6, 4.6, 0.0, PI / 2);
  add(buildFloweringBush({ seed: 605 }), -25.8, -3.2, 0.0);

  // -------------------------------------------------------------------------
  // 7. EAST-CENTER BLOCK (x: +24.12..+42, y: -10..+10) — TAMAN KOTA & APARTEMEN TIMUR
  // -------------------------------------------------------------------------
  currentDistrict = 'east_park';
  // Central stone paving footpath through East City Park
  add(buildConcretePlaza({ width: 8.6, depth: 18.8, style: 'paving', includeCurb: true }), 28.8, 0, 0);
  add(buildConcretePlaza({ width: 10.5, depth: 19.2, style: 'concrete', includeCurb: true }), 38.4, 0, 0);

  // Park Trees, Benches, Rocks, Hedges & Planters
  add(buildOakTree({ scale: 1.1, includeFruit: true, seed: 701 }), 26.8, 5.8, 0.12);
  add(buildPalmTree({ height: 4.8, coconuts: true, seed: 702 }), 27.0, 0.0, 0.12, 2.2);
  add(buildPineTree({ height: 4.5, seed: 703 }), 26.8, -6.0, 0.12);
  add(buildGardenRocks({ count: 5, scale: 1.15, moss: true, seed: 704 }), 29.6, 2.8, 0.12);
  add(buildFloweringBush({ seed: 705 }), 29.5, -2.6, 0.12);
  add(buildFloweringBush({ seed: 706 }), 26.0, 2.6, 0.12);
  add(buildHedgeSegment({ length: 2.8, flowers: true }), 25.0, -2.5, 0.12, PI / 2);
  add(buildHedgeSegment({ length: 2.8, flowers: true }), 25.0, 2.5, 0.12, PI / 2);
  add(buildParkBench(), 31.2, 5.2, 0.12, -PI / 2);
  add(buildParkBench(), 31.2, -5.2, 0.12, -PI / 2);
  add(buildPlanterPot({ style: 'terracotta', plant: 'flowers', seed: 707 }), 31.2, 0.0, 0.12);
  add(buildGrassTuftCluster({ count: 7, seed: 708 }), 28.6, -4.5, 0.12);

  // Twin Apartment Towers rising behind East City Park!
  add(buildGedungKantor({
    floors: 6, width: 8.6, depth: 7.4,
    facadeColor: '#DDE6EE', accentColor: '#2E628E',
    label: 'TOWER TIMUR A', roofFeature: 'watertower', includeLight: false, seed: 711,
  }), 38.4, 4.8, 0.12, -PI / 2);

  add(buildGedungKantor({
    floors: 5, width: 8.6, depth: 7.4,
    facadeColor: '#EDE2D6', accentColor: '#C05621',
    label: 'TOWER TIMUR B', roofFeature: 'antenna', includeLight: false, seed: 712,
  }), 38.4, -4.8, 0.12, -PI / 2);

  // -------------------------------------------------------------------------
  // 8. FOUR DENSE OUTER CORNER DISTRICTS (NW Masjid, NE Got+Pohon+Tower, SE Pasar, SW Residential)
  // -------------------------------------------------------------------------
  let masjid = null;
  let pasar = null;
  let pasarBakso = null;
  let got = null;
  let pohonNyangkut = null;

  // NE Corner (+32, +28): Roadside Chase Corridor (Got Selokan + Pohon Mangga Nyangkut) + Plaza Utara Tower!
  currentDistrict = 'chase_corridor';
  if (includeSandalDistricts) {
    // Open roadside drainage gutter strictly recessed inside the apron cutout (x: 24.9..33.5, y: 19.2..20.8)
    got = add(buildGotSelokan({ length: 8.6, channelWidth: 1.15, depth: 0.58, includeSplash: false }), 29.2, 20.0, 0.0, 0);
    // Hero gnarled Mango Tree standing right behind the gutter with snagAnchor overhanging clearly!
    pohonNyangkut = add(buildPohonNyangkut({ scale: 1.0, includeMangoes: true }), 28.0, 22.1, 0.0, 0);
    // Plaza Utara behind the chase strip (y: 23.8..36.8, completely clear of Got & Tree!)
    add(buildConcretePlaza({ width: 17.0, depth: 13.0, style: 'concrete' }), 32.8, 30.3, 0);
    add(buildGedungKantor({
      floors: 7, width: 9.2, depth: 7.6,
      facadeColor: '#CFDCE6', accentColor: '#1E3A8A',
      label: 'PLAZA UTARA', roofFeature: 'antenna', includeLight: false, seed: 801,
    }), 33.2, 31.2, 0.12, 0);
    add(buildPalmTree({ height: 4.6, seed: 802 }), 37.5, 22.5, 0.0);
  } else {
    add(buildConcretePlaza({ width: 17.0, depth: 16.5, style: 'concrete' }), 32.8, 27.6, 0);
    add(buildGedungKantor({
      floors: 7, width: 9.2, depth: 7.6,
      facadeColor: '#CFDCE6', accentColor: '#1E3A8A',
      label: 'PLAZA UTARA', roofFeature: 'antenna', includeLight: false, seed: 801,
    }), 32.5, 28.5, 0.12, 0);
    add(buildPalmTree({ height: 4.6, seed: 802 }), 26.2, 22.0, 0.12);
  }

  // SE Corner (+32, -28): PASAR RAKYAT TRADISIONAL + GEROBAK BAKSO (facing North +Y onto South Avenue!)
  currentDistrict = 'pasar_se';
  if (includeSandalDistricts) {
    add(buildConcretePlaza({ width: 17.5, depth: 17.5, style: 'concrete' }), 33.0, -28.0, 0);
    pasar = add(buildPasarTradisional({ includeBaksoDining: true, includeLight: false }), 32.2, -25.8, 0.12, PI);
    pasarBakso = add(buildGerobakBakso({ label: 'BAKSO JODOH', includeUmbrella: true, includeLight: false }), 33.2, -24.4, 0.14, PI - 0.18);
    add(buildOakTree({ scale: 1.0, seed: 804 }), 25.5, -34.2, 0.12);
    add(buildPalmTree({ height: 4.7, seed: 809 }), 40.0, -21.8, 0.12);
  } else {
    add(buildConcretePlaza({ width: 17.5, depth: 17.5, style: 'concrete' }), 33.0, -28.0, 0);
    add(buildGedungKantor({
      floors: 5, width: 9.0, depth: 7.4,
      facadeColor: '#E5DDD0', accentColor: '#2F6F5E',
      label: 'WISMA SELATAN', roofFeature: 'watertower', includeLight: false, seed: 803,
    }), 33.0, -30.5, 0.12, PI);
    add(buildOakTree({ scale: 1.0, seed: 804 }), 26.4, -22.2, 0.12);
  }

  // NW Corner (-32, +28): MASJID AL-IKHLAS + RAK SANDAL KETUKER (facing South -Y onto North Avenue!)
  currentDistrict = 'masjid_nw';
  if (includeSandalDistricts) {
    add(buildConcretePlaza({ width: 16.5, depth: 16.5, style: 'paving' }), -32.2, 27.6, 0);
    masjid = add(buildMasjidKomplek({ name: 'MASJID AL-IKHLAS', includeSandalRack: true, includeLight: false }), -31.8, 27.2, 0.12, 0);
    add(buildPalmTree({ height: 5.0, seed: 811 }), -25.2, 21.8, 0.12);
    add(buildPalmTree({ height: 4.8, seed: 812 }), -38.8, 21.8, 0.12);
    add(buildOakTree({ scale: 0.95, seed: 805 }), -39.2, 32.5, 0.12);
  } else {
    add(buildRumahMinimalis({ wallColor: '#EFE4D4', accentColor: '#3B5978', includeLight: false }), -30.4, 24.8, 0.04, 0);
    add(buildRumahMinimalis({ includeLight: false }), -39.8, 24.8, 0.04, 0);
    add(buildOakTree({ scale: 0.95, seed: 805 }), -25.4, 21.8, 0.0);
  }

  // SW Corner (-32, -28): Residential Extension + Pine & Oak
  currentDistrict = 'corner_sw';
  add(buildRumahMinimalis({ wallColor: '#EFECE2', includeLight: false }), -30.2, -24.4, 0.04, PI);
  add(buildRumahMinimalis({ wallColor: '#E8DFCF', accentColor: '#6D4C41', includeLight: false }), -40.2, -24.8, 0.04, PI);
  add(buildPineTree({ height: 4.6, seed: 806 }), -25.4, -21.6, 0.0);
  add(buildOakTree({ scale: 1.0, seed: 807 }), -35.2, -21.8, 0.0);

  // -------------------------------------------------------------------------
  // 9. Bustling City Vehicles (Cruising Lanes + Parking Lot + School Drop-off)
  // -------------------------------------------------------------------------
  currentDistrict = 'vehicles';
  if (includeVehicles) {
    // South Avenue (Main School & CBD boulevard, y = -14.56)
    add(buildMobilSedan({ variant: 'taxi', includeLight: false }), -6.2, -13.2, 0.0, PI / 2);
    add(buildAngkot({ includeRoofRack: true, includeLight: false }), 1.2, -13.2, 0.0, PI / 2);
    add(buildMobilBoxPaket({ includeLight: false }), 7.8, -16.0, 0.0, -PI / 2);
    add(buildMotorOjol({ variant: 'ojol', includeBox: true, includeLight: false }), -3.4, -17.3, 0.0, -PI / 2 + 0.25);

    // North Avenue (Commercial & Kuliner boulevard, y = +14.56)
    add(buildAngkot({ bodyColor: '#2563EB', routeNumber: '09', routeText: 'KOTA - STASIUN', includeLight: false }), -7.5, 15.9, 0.0, PI / 2);
    add(buildMobilSedan({ variant: 'taxi', includeLight: false }), 5.8, 13.2, 0.0, -PI / 2);
    add(buildMotorOjol({ variant: 'ojol', includeBox: true, includeLight: false }), 11.4, 17.5, 0.0, PI / 2 - 0.2);

    // Parked vehicles neatly inside the CBD Parking Lot (x: 7.4, y: -5.6)
    add(buildMobilSedan({ variant: 'sedan', bodyColor: '#C9443A', includeLight: false }), 4.9, -4.8, 0.20, PI);
    add(buildMobilSedan({ variant: 'sedan', bodyColor: '#2E629E', includeLight: false }), 9.9, -4.8, 0.20, PI);

    // Cross-street vehicles
    add(buildMobilBoxPaket({ cabColor: '#2563EB', brand: 'LOGISTIK 24', includeLight: false }), -18.2, 3.2, 0.0, PI);
    add(buildMobilSedan({ variant: 'sedan', bodyColor: '#3B8A5E', includeLight: false }), 18.2, -2.8, 0.0, 0);
  }

  // -------------------------------------------------------------------------
  // 10. Distant Metropolis Skyline Ring (Zero Empty Horizon!)
  // -------------------------------------------------------------------------
  let skyline = null;
  if (includeSkyline) {
    skyline = buildDistantSkylineRing(seed);
    getDistrict('skyline').add(skyline.group);
  }

  function update(t) {
    for (const u of updatables) u.update(t);
  }

  function setLightsIntensity(mult = 1.0) {
    for (const l of lightables) l.setLightsIntensity(mult);
    if (skyline) skyline.material.emissiveIntensity = 0.15 + 0.58 * mult;
  }

  // Performance optimization: toggle active districts per camera shot (pass null/'all' to enable every district)
  function setActiveDistricts(activeNames) {
    const showAll = !activeNames || activeNames === 'all';
    const set = showAll ? null : new Set(activeNames);
    for (const [name, grp] of Object.entries(districts)) {
      grp.visible = showAll || set.has(name);
    }
  }

  return {
    group: root,
    districts,
    setActiveDistricts,
    update,
    setLightsIntensity,
    masjid,
    pasar,
    pasarBakso,
    got,
    pohonNyangkut,
    zones: {
      cbdCenter: [0, 0, 0.12],
      schoolGate: [0, -19.2, 0.12],
      schoolCourt: [0, -26.0, 0.22],
      commercialNorth: [0, 24.0, 0.12],
      minimarketFront: [-9.4, 20.6, 0.12],
      masjidFront: [-31.8, 22.0, 0.12],
      pasarFront: [32.2, -22.2, 0.14],
      gotCenter: [29.2, 20.0, 0.0],
      pohonBase: [28.0, 22.1, 0.0],
      residentialWest: [-29.0, 0, 0.04],
      cityParkEast: [28.8, 0, 0.12],
    },
  };
}
