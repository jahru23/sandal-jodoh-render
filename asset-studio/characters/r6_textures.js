// r6_textures.js: High-detail 2D Texture & Face Expression Engine for Roblox R6 Pro Characters.
// Supports:
//   1. Procedural HD 4-side clothing + shoes + fabric micro-detail (zero flat/plain sides)
//   2. Drop-in 2D AI Image-Gen textures (torsoFront, torsoBack, torsoSide, sleeve, pantsFront,
//      pantsSide, shoeFront, shoeSide, decalFront, decalBack, hairStrand)
//   3. Classic Roblox 585x559 Shirt & Pants template slicing
//   4. 10-expression HD face sticker system with blink, talking mouth, and auto white-bg keying
import * as THREE from 'three';
import { makeCanvas, mulberry32 } from '/asset-studio/core/geo_utils.js';

export const EXPRESSIONS = [
  'smile',
  'happy',
  'surprised',
  'angry',
  'smirk',
  'scared',
  'sad',
  'derp',
  'cool',
  'sleep',
];

const _imgCache = new Map();
const _texCache = new Map();
let _fabricBumpTex = null;

export function loadImage(url) {
  if (!url) return Promise.resolve(null);
  if (_imgCache.has(url)) return _imgCache.get(url);
  const p = new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error(`Failed to load 2D texture: ${url} (${err?.message || err})`));
    img.src = url;
  });
  _imgCache.set(url, p);
  return p;
}

// Shared subtle fabric weave bump map (linear NoColorSpace) so clothing never looks like raw flat plastic.
export function getFabricBumpTexture() {
  if (_fabricBumpTex) return _fabricBumpTex;
  const cv = makeCanvas(128, 128);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  const rnd = mulberry32(4211);
  for (let y = 0; y < 128; y += 2) {
    for (let x = 0; x < 128; x += 2) {
      const checker = ((x + y) >> 1) & 1;
      const v = 122 + (checker ? 10 : -8) + Math.floor((rnd() - 0.5) * 10);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  _fabricBumpTex = tex;
  return tex;
}

function makeSRGBTex(cv, repeat = false) {
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function shadeHex(hex, amt) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(hsl.h, THREE.MathUtils.clamp(hsl.s + (amt < 0 ? 0.04 : -0.02), 0, 1), THREE.MathUtils.clamp(hsl.l + amt, 0.03, 0.96));
  return '#' + c.getHexString();
}

// Removes near-white background from AI-generated PNG decals/faces so they stick cleanly onto the avatar.
function drawWithOptionalWhiteKey(ctx, img, dx, dy, dw, dh, removeWhiteBg = false, threshold = 236) {
  if (!removeWhiteBg) {
    ctx.drawImage(img, dx, dy, dw, dh);
    return;
  }
  const tmp = makeCanvas(dw, dh);
  const tctx = tmp.getContext('2d');
  tctx.drawImage(img, 0, 0, dw, dh);
  const id = tctx.getImageData(0, 0, dw, dh);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    if (minC > threshold && (maxC - minC) < 22) {
      const fade = THREE.MathUtils.clamp((255 - minC) / Math.max(1, 255 - threshold), 0, 1);
      d[i + 3] = Math.round(d[i + 3] * fade * fade);
    }
  }
  tctx.putImageData(id, 0, 0);
  ctx.drawImage(tmp, dx, dy);
}

// ===========================================================================
// 1. FACE EXPRESSION RENDERER (512x512 HD Cartoon Sticker + Blink + Talk)
// ===========================================================================
function drawGlossyEye(ctx, cx, cy, rx, ry, opts = {}) {
  const { lookX = 0, lookY = 0, irisColor = '#2A1D19', angryTilt = 0, sadTilt = 0, sparkle = true } = opts;
  ctx.save();
  ctx.translate(cx, cy);

  // Outer eye dark outline + white sclera (subtle for classic Roblox + modern charm)
  ctx.fillStyle = '#181416';
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.12, ry * 1.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // Inner glossy dark iris
  ctx.fillStyle = irisColor;
  ctx.beginPath();
  ctx.ellipse(lookX, lookY, rx * 0.92, ry * 0.92, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lower subtle warm bounce highlight inside eye
  const grad = ctx.createRadialGradient(lookX, lookY + ry * 0.35, 2, lookX, lookY + ry * 0.35, rx * 0.85);
  grad.addColorStop(0, 'rgba(255,220,175,0.34)');
  grad.addColorStop(1, 'rgba(255,220,175,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(lookX, lookY, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp cartoon specular highlights
  if (sparkle) {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.32 + lookX * 0.4, -ry * 0.32 + lookY * 0.4, rx * 0.34, ry * 0.30, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(rx * 0.28 + lookX * 0.4, ry * 0.24 + lookY * 0.4, rx * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  // Optional lid mask for angry / sad
  if (angryTilt !== 0 || sadTilt !== 0) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.beginPath();
    const tilt = angryTilt || sadTilt;
    ctx.moveTo(-rx * 1.4, -ry * 1.4);
    ctx.lineTo(rx * 1.4, -ry * 1.4);
    ctx.lineTo(rx * 1.4, -ry * 0.15 + tilt * ry * 0.55);
    ctx.lineTo(-rx * 1.4, -ry * 0.15 - tilt * ry * 0.55);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawFaceProcedural(ctx, w, h, expr, { blink = false, talk = 0, blush = '#FF8A80', browColor = '#2A1D19', glamEyes = false } = {}) {
  ctx.clearRect(0, 0, w, h);

  const eyeY = h * 0.43;
  const lx = w * 0.34;
  const rx = w * 0.66;
  const mouthY = h * 0.67;

  // Soft anime/toy cheek blush
  if (expr !== 'angry' && expr !== 'cool') {
    const bAlpha = expr === 'happy' || expr === 'smile' ? 0.28 : expr === 'scared' ? 0.12 : 0.20;
    for (const bx of [w * 0.22, w * 0.78]) {
      const g = ctx.createRadialGradient(bx, h * 0.56, 4, bx, h * 0.56, w * 0.11);
      g.addColorStop(0, blush);
      g.addColorStop(1, 'rgba(255,138,128,0)');
      ctx.save();
      ctx.globalAlpha = bAlpha;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(bx, h * 0.56, w * 0.11, h * 0.065, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- EYES ----
  if (blink || expr === 'sleep') {
    ctx.strokeStyle = '#1D1719';
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 8, 34, Math.PI * 0.12, Math.PI * 0.88);
      ctx.stroke();
    }
    if (expr === 'sleep') {
      // Cute "Zzz" bubble
      ctx.fillStyle = '#5596E6';
      ctx.font = 'bold 42px system-ui, sans-serif';
      ctx.fillText('z', w * 0.78, h * 0.28);
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.fillText('z', w * 0.85, h * 0.20);
    }
  } else if (expr === 'happy') {
    ctx.strokeStyle = '#1D1719';
    ctx.lineWidth = 15;
    ctx.lineCap = 'round';
    for (const ex of [lx, rx]) {
      ctx.beginPath();
      ctx.arc(ex, eyeY + 18, 36, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    }
  } else if (expr === 'surprised' || expr === 'scared') {
    // Wide cartoon white sclera + small pinpoint pupil
    for (const ex of [lx, rx]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1A1618';
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.ellipse(ex, eyeY, 42, 48, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#181416';
      ctx.beginPath();
      ctx.arc(ex, eyeY + (expr === 'scared' ? 4 : 0), expr === 'scared' ? 13 : 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex - 6, eyeY - 7, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    if (expr === 'scared') {
      // Cartoon cold sweat drop on temple
      ctx.fillStyle = '#5CC8FF';
      ctx.strokeStyle = '#1F5C8C';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w * 0.85, h * 0.21);
      ctx.quadraticCurveTo(w * 0.91, h * 0.34, w * 0.85, h * 0.37);
      ctx.quadraticCurveTo(w * 0.79, h * 0.34, w * 0.85, h * 0.21);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(w * 0.835, h * 0.31, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expr === 'derp') {
    // Classic Roblox comedy cross-eyed / mismatched eyes
    for (const [ex, offX, r] of [[lx, 12, 38], [rx, -14, 30]]) {
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#1A1618';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(ex, eyeY + (r === 30 ? -6 : 4), r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#181416';
      ctx.beginPath();
      ctx.arc(ex + offX, eyeY + (r === 30 ? -10 : 8), 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + offX - 5, eyeY - 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expr === 'cool') {
    // Half-lidded confident eyes
    drawGlossyEye(ctx, lx, eyeY + 4, 32, 34, { lookX: 6 });
    drawGlossyEye(ctx, rx, eyeY + 4, 32, 34, { lookX: 6 });
    ctx.strokeStyle = '#181416';
    ctx.lineWidth = 12;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx - 42, eyeY - 12);
    ctx.lineTo(lx + 40, eyeY - 10);
    ctx.moveTo(rx - 40, eyeY - 10);
    ctx.lineTo(rx + 42, eyeY - 12);
    ctx.stroke();
  } else if (expr === 'angry') {
    drawGlossyEye(ctx, lx, eyeY + 4, 30, 34, { angryTilt: 0.7 });
    drawGlossyEye(ctx, rx, eyeY + 4, 30, 34, { angryTilt: -0.7 });
  } else if (expr === 'sad') {
    drawGlossyEye(ctx, lx, eyeY + 6, 31, 35, { sadTilt: -0.55, lookY: 4 });
    drawGlossyEye(ctx, rx, eyeY + 6, 31, 35, { sadTilt: 0.55, lookY: 4 });
    // Shiny teardrops
    ctx.fillStyle = '#6BD4FF';
    for (const ex of [lx - 22, rx + 22]) {
      ctx.beginPath();
      ctx.ellipse(ex, eyeY + 44, 9, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (expr === 'smirk') {
    drawGlossyEye(ctx, lx, eyeY, 30, 36, { lookX: 8 });
    drawGlossyEye(ctx, rx, eyeY, 30, 36, { lookX: 8 });
  } else {
    // Default 'smile'
    drawGlossyEye(ctx, lx, eyeY, 31, 38);
    drawGlossyEye(ctx, rx, eyeY, 31, 38);
  }

  // Optional cute feminine eyelashes for Sari, Mbak Ayu, Ibu-Ibu
  if (glamEyes && !blink && expr !== 'sleep' && expr !== 'derp') {
    ctx.strokeStyle = '#181416';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx - 26, eyeY - 26); ctx.lineTo(lx - 44, eyeY - 38);
    ctx.moveTo(lx - 32, eyeY - 12); ctx.lineTo(lx - 48, eyeY - 18);
    ctx.moveTo(rx + 26, eyeY - 26); ctx.lineTo(rx + 44, eyeY - 38);
    ctx.moveTo(rx + 32, eyeY - 12); ctx.lineTo(rx + 48, eyeY - 18);
    ctx.stroke();
  }

  // ---- EYEBROWS ----
  ctx.strokeStyle = browColor;
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  if (expr === 'angry') {
    ctx.beginPath();
    ctx.moveTo(lx - 42, eyeY - 56);
    ctx.lineTo(lx + 38, eyeY - 26);
    ctx.moveTo(rx + 42, eyeY - 56);
    ctx.lineTo(rx - 38, eyeY - 26);
    ctx.stroke();
  } else if (expr === 'sad' || expr === 'scared') {
    ctx.beginPath();
    ctx.moveTo(lx - 42, eyeY - 36);
    ctx.lineTo(lx + 34, eyeY - 58);
    ctx.moveTo(rx + 42, eyeY - 36);
    ctx.lineTo(rx - 34, eyeY - 58);
    ctx.stroke();
  } else if (expr === 'surprised') {
    ctx.beginPath();
    ctx.arc(lx, eyeY - 30, 36, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 30, 36, Math.PI * 1.18, Math.PI * 1.82);
    ctx.stroke();
  } else if (expr === 'smirk' || expr === 'cool') {
    ctx.beginPath();
    ctx.moveTo(lx - 38, eyeY - 46);
    ctx.lineTo(lx + 34, eyeY - 44);
    ctx.moveTo(rx - 32, eyeY - 50);
    ctx.quadraticCurveTo(rx + 6, eyeY - 68, rx + 42, eyeY - 48);
    ctx.stroke();
  } else if (expr !== 'sleep') {
    ctx.beginPath();
    ctx.arc(lx, eyeY - 24, 34, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(rx, eyeY - 24, 34, Math.PI * 1.22, Math.PI * 1.78);
    ctx.stroke();
  }

  // ---- MOUTH (supports talking override) ----
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (talk > 0.15) {
    const openH = 18 + talk * 44;
    const openW = 54 + talk * 18;
    ctx.fillStyle = '#5A161E';
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, mouthY + 4, openW, openH, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Upper teeth
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.roundRect(w * 0.5 - openW * 0.65, mouthY - openH + 6, openW * 1.3, Math.min(18, openH * 0.55), 6);
    ctx.fill();
    // Pink tongue
    ctx.fillStyle = '#F26B7A';
    ctx.beginPath();
    ctx.ellipse(w * 0.5, mouthY + openH * 0.45, openW * 0.55, openH * 0.42, 0, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (expr === 'happy') {
    // Big joyful D-mouth with teeth & tongue
    ctx.fillStyle = '#6A1822';
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(w * 0.30, mouthY - 12);
    ctx.lineTo(w * 0.70, mouthY - 12);
    ctx.quadraticCurveTo(w * 0.70, mouthY + 62, w * 0.50, mouthY + 62);
    ctx.quadraticCurveTo(w * 0.30, mouthY + 62, w * 0.30, mouthY - 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(w * 0.33, mouthY - 6, w * 0.34, 18);
    ctx.fillStyle = '#F26B7A';
    ctx.beginPath();
    ctx.ellipse(w * 0.50, mouthY + 42, 48, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'surprised') {
    ctx.fillStyle = '#5A161E';
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.ellipse(w * 0.50, mouthY + 12, 34, 44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F26B7A';
    ctx.beginPath();
    ctx.ellipse(w * 0.50, mouthY + 34, 20, 14, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (expr === 'scared') {
    // Wavy trembling panic mouth
    ctx.fillStyle = '#5A161E';
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.roundRect(w * 0.31, mouthY - 10, w * 0.38, 48, 22);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(w * 0.34, mouthY - 4, w * 0.32, 14);
    ctx.fillRect(w * 0.34, mouthY + 20, w * 0.32, 12);
  } else if (expr === 'angry') {
    // Clenched teeth grimace
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, mouthY + 26);
    ctx.quadraticCurveTo(w * 0.50, mouthY - 12, w * 0.68, mouthY + 26);
    ctx.lineTo(w * 0.64, mouthY + 38);
    ctx.quadraticCurveTo(w * 0.50, mouthY + 14, w * 0.36, mouthY + 38);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'smirk' || expr === 'cool') {
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(w * 0.36, mouthY + 14);
    ctx.quadraticCurveTo(w * 0.56, mouthY + 20, w * 0.70, mouthY - 12);
    ctx.stroke();
  } else if (expr === 'sad') {
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 13;
    ctx.beginPath();
    ctx.moveTo(w * 0.35, mouthY + 28);
    ctx.quadraticCurveTo(w * 0.50, mouthY - 6, w * 0.65, mouthY + 28);
    ctx.stroke();
  } else if (expr === 'derp') {
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, mouthY + 4);
    ctx.quadraticCurveTo(w * 0.50, mouthY + 22, w * 0.68, mouthY + 4);
    ctx.stroke();
    // Sticking-out tongue
    ctx.fillStyle = '#F26B7A';
    ctx.beginPath();
    ctx.moveTo(w * 0.50, mouthY + 12);
    ctx.quadraticCurveTo(w * 0.66, mouthY + 12, w * 0.64, mouthY + 46);
    ctx.quadraticCurveTo(w * 0.56, mouthY + 58, w * 0.48, mouthY + 44);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expr === 'sleep') {
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(w * 0.50, mouthY + 12, 16, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // Classic expressive 'smile'
    ctx.strokeStyle = '#1B1416';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(w * 0.32, mouthY - 2);
    ctx.quadraticCurveTo(w * 0.50, mouthY + 38, w * 0.68, mouthY - 2);
    ctx.stroke();
  }
}

export function createFaceController(opts = {}) {
  const cv = makeCanvas(512, 512);
  const ctx = cv.getContext('2d');
  const tex = makeSRGBTex(cv, false);

  const state = {
    expr: opts.expression || 'smile',
    blink: false,
    talk: 0,
    blush: opts.blush || '#FF8A80',
    browColor: opts.browColor || '#2A1D19',
    glamEyes: !!opts.glamEyes,
    customFaces: {}, // expr -> Image
    sheet: null,     // { img, cols, rows, map, removeWhiteBg }
    removeWhiteBg: opts.removeWhiteBg ?? true,
  };

  function redraw() {
    const customImg = state.customFaces[state.expr];
    if (customImg && !state.blink && state.talk <= 0.15) {
      ctx.clearRect(0, 0, 512, 512);
      drawWithOptionalWhiteKey(ctx, customImg, 0, 0, 512, 512, state.removeWhiteBg);
      tex.needsUpdate = true;
      return;
    }
    if (state.sheet && state.sheet.img && !state.blink && state.talk <= 0.15) {
      const idx = state.sheet.map?.[state.expr];
      if (idx !== undefined) {
        const { img, cols, rows, removeWhiteBg } = state.sheet;
        const cw = img.width / cols;
        const ch = img.height / rows;
        const c = idx % cols;
        const r = Math.floor(idx / cols);
        ctx.clearRect(0, 0, 512, 512);
        const cell = makeCanvas(512, 512);
        cell.getContext('2d').drawImage(img, c * cw, r * ch, cw, ch, 0, 0, 512, 512);
        drawWithOptionalWhiteKey(ctx, cell, 0, 0, 512, 512, removeWhiteBg ?? true);
        tex.needsUpdate = true;
        return;
      }
    }
    drawFaceProcedural(ctx, 512, 512, state.expr, state);
    tex.needsUpdate = true;
  }

  // Optional async load of 2D custom face sheet or individual PNGs
  const ready = [];
  if (opts.faceSheetUrl) {
    ready.push(
      loadImage(opts.faceSheetUrl).then((img) => {
        state.sheet = {
          img,
          cols: opts.faceSheetCols || 4,
          rows: opts.faceSheetRows || 3,
          removeWhiteBg: opts.removeWhiteBg ?? true,
          map: opts.faceSheetMap || Object.fromEntries(EXPRESSIONS.map((e, i) => [e, i])),
        };
        redraw();
      }).catch((err) => console.warn('[r6_textures] faceSheetUrl load skipped:', err.message))
    );
  }
  if (opts.faceUrls && typeof opts.faceUrls === 'object') {
    for (const [k, url] of Object.entries(opts.faceUrls)) {
      ready.push(
        loadImage(url).then((img) => {
          state.customFaces[k] = img;
          if (state.expr === k) redraw();
        }).catch((err) => console.warn(`[r6_textures] faceUrl(${k}) load skipped:`, err.message))
      );
    }
  }

  redraw();

  return {
    texture: tex,
    ready: Promise.all(ready),
    getExpression: () => state.expr,
    setExpression(expr) {
      if (!expr || state.expr === expr) return;
      state.expr = expr;
      redraw();
    },
    setBlink(closed) {
      const b = !!closed;
      if (state.blink === b) return;
      state.blink = b;
      redraw();
    },
    setTalk(amount) {
      const q = Math.round(THREE.MathUtils.clamp(amount, 0, 1) * 5) / 5;
      if (state.talk === q) return;
      state.talk = q;
      redraw();
    },
    dispose() {
      tex.dispose();
    },
  };
}

// ===========================================================================
// 2. 4-SIDE CLOTHING + SHOES SYNTHESIZER (Torso, Arms, Legs)
// ===========================================================================
function drawFabricBase(ctx, w, h, color, seed = 101) {
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, shadeHex(color, 0.05));
  grad.addColorStop(0.55, color);
  grad.addColorStop(1, shadeHex(color, -0.07));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle stitch & woven grain so clothes look rich even close-up
  const rnd = mulberry32(seed);
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let i = 0; i < 240; i++) {
    ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 6, 1.5);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.045)';
  for (let i = 0; i < 180; i++) {
    ctx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 2);
  }
}

function drawStitchLine(ctx, x1, y1, x2, y2, color = 'rgba(255,255,255,0.28)', dash = [8, 6]) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.restore();
}

function drawTorsoCanvas(side, outfit) {
  const isNarrow = side === 'left' || side === 'right';
  const w = isNarrow ? 256 : 512;
  const h = 512;
  const cv = makeCanvas(w, h);
  const ctx = cv.getContext('2d');

  const baseCol = outfit.shirtColor || '#3B82F6';
  const accent = outfit.accentColor || '#F59E0B';
  const trim = outfit.trimColor || '#1E293B';
  const skin = outfit.skinColor || '#F2C18D';
  const style = outfit.style || 'hoodie';

  drawFabricBase(ctx, w, h, baseCol, 200 + side.length * 13);

  // Side seams & shading so left/right torso sides feel fully designed, not blank!
  if (side === 'left' || side === 'right') {
    // Vertical seam down center + subtle armpit shading
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(w * 0.48, 0, 6, h);
    drawStitchLine(ctx, w * 0.44, 18, w * 0.44, h - 18);
    drawStitchLine(ctx, w * 0.56, 18, w * 0.56, h - 18);

    if (style === 'ojol' || style === 'hoodie' || style === 'street') {
      // Side racing stripe / reflector panel
      ctx.fillStyle = accent;
      ctx.fillRect(w * 0.34, 0, w * 0.32, h * 0.88);
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.72;
      ctx.fillRect(w * 0.46, 0, w * 0.08, h * 0.88);
      ctx.globalAlpha = 1;
    } else if (style === 'school_sd') {
      // Lower red waist tuck / belt band
      ctx.fillStyle = trim;
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
    } else if (style === 'suit') {
      // Suit lapel side & pocket flap
      ctx.fillStyle = shadeHex(baseCol, -0.05);
      ctx.fillRect(0, h * 0.70, w, 12);
    }
    // Bottom hem band
    ctx.fillStyle = shadeHex(baseCol, -0.14);
    ctx.fillRect(0, h * 0.90, w, h * 0.10);
    return cv;
  }

  if (side === 'top' || side === 'bottom') {
    if (side === 'top') {
      // Neck opening showing skin collar cleanly
      ctx.fillStyle = shadeHex(baseCol, -0.14);
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.5, w * 0.24, h * 0.28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = skin;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.5, w * 0.19, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    return cv;
  }

  // ---- FRONT & BACK (512x512) ----
  const isFront = side === 'front';

  // Soft fold wrinkles near waist & chest
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.beginPath();
  ctx.ellipse(w * 0.5, h * 0.94, w * 0.46, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  if (style === 'school_sd') {
    // Crisp Indonesian elementary school uniform (Kemeja Putih + Dasi Merah + Saku + Badge)
    if (isFront) {
      // Button placket
      ctx.fillStyle = 'rgba(0,0,0,0.06)';
      ctx.fillRect(w * 0.47, 0, w * 0.06, h * 0.86);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = '#CBD5E1';
        ctx.beginPath();
        ctx.arc(w * 0.5, 145 + i * 74, 8, 0, Math.PI * 2);
        ctx.fill();
      }
      // Shirt collar wings
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.27, 0); ctx.lineTo(w * 0.47, 74); ctx.lineTo(w * 0.50, 26); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(w * 0.73, 0); ctx.lineTo(w * 0.53, 74); ctx.lineTo(w * 0.50, 26); ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Red elementary school tie (Dasi SD Merah)
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(w * 0.45, 34); ctx.lineTo(w * 0.55, 34);
      ctx.lineTo(w * 0.58, 295); ctx.lineTo(w * 0.50, 355); ctx.lineTo(w * 0.42, 295);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shadeHex(accent, -0.14);
      ctx.beginPath();
      ctx.roundRect(w * 0.445, 22, w * 0.11, 34, 8);
      ctx.fill();
      // White SD logo stripe on tie
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(w * 0.465, 255, w * 0.07, 16);

      // Left breast pocket + SD Merah badge
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#CBD5E1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(w * 0.62, 128, 108, 118, [4, 4, 24, 24]);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillRect(w * 0.65, 146, 56, 62);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SD', w * 0.65 + 28, 186);

      // Black school belt at waist
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(w * 0.42, h * 0.855, w * 0.16, h * 0.12);
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(w * 0.445, h * 0.875, w * 0.11, h * 0.08);
    } else {
      // Back yoke + waist belt
      drawStitchLine(ctx, 20, 115, w - 20, 115, 'rgba(100,116,139,0.35)');
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
    }
  } else if (style === 'ojol') {
    // Iconic Indonesian green-black Ojol jacket with reflective stripes & logo
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, w, 120);
    ctx.fillRect(0, h * 0.85, w, h * 0.15);
    // Silver high-vis reflective stripes
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 120, w, 24);
    ctx.fillRect(0, h * 0.78, w, 20);

    if (isFront) {
      // Center waterproof zipper
      ctx.fillStyle = '#111827';
      ctx.fillRect(w * 0.485, 0, w * 0.03, h);
      ctx.fillStyle = '#E2E8F0';
      for (let y = 18; y < h - 18; y += 18) ctx.fillRect(w * 0.494, y, 6, 8);
      // Chest badge "OJOL"
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(w * 0.58, 180, 148, 62, 12);
      ctx.fill();
      ctx.fillStyle = baseCol;
      ctx.font = '900 34px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OJOL', w * 0.58 + 74, 224);
      // Zip pockets
      for (const px of [58, w - 168]) {
        ctx.fillStyle = shadeHex(baseCol, -0.15);
        ctx.beginPath();
        ctx.roundRect(px, 310, 110, 82, 10);
        ctx.fill();
        ctx.fillStyle = '#111827';
        ctx.fillRect(px + 8, 322, 94, 8);
      }
    } else {
      // Big back "OJOL KILAT" emblem
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(w * 0.5, 255, 92, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = baseCol;
      ctx.beginPath();
      ctx.arc(w * 0.5, 255, 76, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 44px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('OJOL', w * 0.5, 270);
    }
  } else if (style === 'suit') {
    // Mafioso / Boss dark tailored suit with white dress shirt & red tie
    if (isFront) {
      // White inner shirt V
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(w * 0.30, 0); ctx.lineTo(w * 0.70, 0);
      ctx.lineTo(w * 0.50, 260); ctx.closePath();
      ctx.fill();
      // Crimson tie
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(w * 0.455, 0); ctx.lineTo(w * 0.545, 0);
      ctx.lineTo(w * 0.56, 220); ctx.lineTo(w * 0.50, 265); ctx.lineTo(w * 0.44, 220);
      ctx.closePath();
      ctx.fill();
      // Suit notched lapels
      ctx.fillStyle = shadeHex(baseCol, 0.08);
      ctx.beginPath();
      ctx.moveTo(w * 0.25, 0); ctx.lineTo(w * 0.36, 0); ctx.lineTo(w * 0.50, 268); ctx.lineTo(w * 0.28, 175);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(w * 0.75, 0); ctx.lineTo(w * 0.64, 0); ctx.lineTo(w * 0.50, 268); ctx.lineTo(w * 0.72, 175);
      ctx.closePath(); ctx.fill();
      // Pocket square + suit buttons
      ctx.fillStyle = accent;
      ctx.fillRect(w * 0.64, 155, 74, 22);
      ctx.fillStyle = '#475569';
      for (const by of [305, 375]) {
        ctx.beginPath(); ctx.arc(w * 0.5, by, 13, 0, Math.PI * 2); ctx.fill();
      }
      // Pocket flaps
      ctx.fillStyle = shadeHex(baseCol, 0.06);
      ctx.fillRect(46, 365, 128, 22);
      ctx.fillRect(w - 174, 365, 128, 22);
    } else {
      drawStitchLine(ctx, w * 0.5, 24, w * 0.5, h - 24, 'rgba(255,255,255,0.14)');
      drawStitchLine(ctx, w * 0.26, 40, w * 0.26, h - 30, 'rgba(255,255,255,0.10)');
      drawStitchLine(ctx, w * 0.74, 40, w * 0.74, h - 30, 'rgba(255,255,255,0.10)');
    }
  } else if (style === 'sweater') {
    // Cozy pastel striped sweater with heart/star badge
    ctx.fillStyle = accent;
    ctx.fillRect(0, 145, w, 74);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 128, w, 17);
    ctx.fillRect(0, 219, w, 17);
    // Ribbed hem & neckline
    ctx.fillStyle = shadeHex(baseCol, -0.10);
    ctx.fillRect(0, h * 0.87, w, h * 0.13);
    for (let x = 14; x < w; x += 22) {
      ctx.fillStyle = 'rgba(0,0,0,0.09)';
      ctx.fillRect(x, h * 0.87, 6, h * 0.13);
    }
    if (isFront) {
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 72, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = shadeHex(baseCol, -0.16);
      ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 74, 0.1, Math.PI - 0.1); ctx.stroke();
      // Cute star emblem on chest
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 64px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★', w * 0.5, 204);
    }
  } else if (style === 'noob_pro') {
    // Upgraded Classic Noob tee: bright iconic blue with stitch lines, pocket, subtle stud print & belt
    drawStitchLine(ctx, 26, 26, 26, h - 60);
    drawStitchLine(ctx, w - 26, 26, w - 26, h - 60);
    if (isFront) {
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 68, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = shadeHex(baseCol, -0.18);
      ctx.lineWidth = 12;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 70, 0.08, Math.PI - 0.08); ctx.stroke();
      // Graphic chest badge "NOOB"
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.roundRect(w * 0.22, 145, w * 0.56, 128, 22);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.font = '900 62px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('NOOB', w * 0.5, 232);
    }
    // Lower waist belt
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(0, h * 0.87, w, h * 0.13);
    if (isFront) {
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(w * 0.42, h * 0.885, w * 0.16, h * 0.10);
    }
  } else if (style === 'kaos_santai') {
    // Casual Indonesian graphic T-shirt (Jono!) with contrast chest stripe & bold emblem
    ctx.fillStyle = accent;
    ctx.fillRect(0, 155, w, 92);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 140, w, 15);
    ctx.fillRect(0, 247, w, 15);
    if (isFront) {
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 68, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = trim; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 72, 0.08, Math.PI - 0.08); ctx.stroke();
      ctx.fillStyle = trim;
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(outfit.chestText || 'JONO', w * 0.5, 222);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 84px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(outfit.backNumber || '01', w * 0.5, 340);
    }
  } else if (style === 'baju_koko') {
    // Crisp Indonesian embroidered Baju Koko (Pak Haji!)
    if (isFront) {
      // Mandarin stand collar trim
      ctx.fillStyle = accent;
      ctx.fillRect(w * 0.34, 0, w * 0.32, 34);
      // Embroidered vertical geometric placket down center chest
      ctx.fillStyle = shadeHex(baseCol, -0.05);
      ctx.fillRect(w * 0.38, 34, w * 0.24, 290);
      ctx.strokeStyle = accent;
      ctx.lineWidth = 7;
      ctx.strokeRect(w * 0.39, 38, w * 0.22, 282);
      // Ornamental diamond embroidery motifs
      ctx.fillStyle = accent;
      for (let y = 76; y <= 284; y += 52) {
        ctx.beginPath();
        ctx.moveTo(w * 0.5, y - 16); ctx.lineTo(w * 0.5 + 20, y);
        ctx.lineTo(w * 0.5, y + 16); ctx.lineTo(w * 0.5 - 20, y);
        ctx.closePath(); ctx.fill();
      }
      // Subtle embroidered chest pocket
      ctx.strokeStyle = accent; ctx.lineWidth = 5;
      ctx.strokeRect(w * 0.68, 165, 96, 108);
    } else {
      drawStitchLine(ctx, 24, 110, w - 24, 110, 'rgba(180,150,80,0.45)');
    }
    // Lower embroidered gold/emerald hem border
    ctx.fillStyle = accent;
    ctx.fillRect(0, h * 0.89, w, 16);
  } else if (style === 'daster_batik') {
    // Iconic Indonesian Ibu-Ibu floral batik daster!
    const rnd = mulberry32(711);
    for (let i = 0; i < 24; i++) {
      const fx = 36 + rnd() * (w - 72);
      const fy = 40 + rnd() * (h - 80);
      const r = 18 + rnd() * 14;
      ctx.fillStyle = i % 2 === 0 ? accent : '#FFFFFF';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(a) * r * 0.65, fy + Math.sin(a) * r * 0.65, r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = trim;
      ctx.beginPath(); ctx.arc(fx, fy, r * 0.32, 0, Math.PI * 2); ctx.fill();
    }
    if (isFront) {
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 74, 0, Math.PI); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 14;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 76, 0.08, Math.PI - 0.08); ctx.stroke();
    }
  } else if (style === 'outdoor_dad') {
    // Khaki adventure utility vest over dark shirt (Bapak Eiger!)
    if (isFront) {
      // Dark inner shirt V
      ctx.fillStyle = trim;
      ctx.beginPath(); ctx.moveTo(w * 0.34, 0); ctx.lineTo(w * 0.66, 0); ctx.lineTo(w * 0.5, 190); ctx.closePath(); ctx.fill();
      // Center zipper
      ctx.fillStyle = '#27272A'; ctx.fillRect(w * 0.485, 175, w * 0.03, h - 175);
      // 4 utility pockets with orange accent tabs
      for (const [px, py, pw, ph] of [[42, 165, 140, 105], [w - 182, 165, 140, 105], [42, 310, 152, 128], [w - 194, 310, 152, 128]]) {
        ctx.fillStyle = shadeHex(baseCol, -0.09);
        ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 10); ctx.fill();
        ctx.fillStyle = shadeHex(baseCol, 0.05);
        ctx.fillRect(px, py, pw, 28);
        ctx.fillStyle = accent;
        ctx.fillRect(px + pw * 0.35, py + 22, pw * 0.3, 12);
      }
      // Outdoor "ADVENTURE" orange badge
      ctx.fillStyle = accent;
      ctx.fillRect(w * 0.66, 98, 112, 42);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '900 24px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('EIGER', w * 0.66 + 56, 128);
    } else {
      ctx.fillStyle = shadeHex(baseCol, -0.08);
      ctx.fillRect(36, 90, w - 72, 140);
      ctx.fillStyle = accent; ctx.fillRect(w * 0.32, 140, w * 0.36, 36);
    }
  } else if (style === 'glam_casual') {
    // Chic pastel cardigan over crisp white inner top + pearl necklace (Mbak Ayu!)
    if (isFront) {
      // White inner blouse panel
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(w * 0.31, 0, w * 0.38, h);
      // Skin neckline
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 68, 0, Math.PI); ctx.fill();
      // Delicate pearl necklace
      ctx.fillStyle = '#FFFBEB';
      for (let i = 0; i < 9; i++) {
        const a = 0.25 + (i / 8) * (Math.PI - 0.5);
        ctx.beginPath();
        ctx.arc(w * 0.5 + Math.cos(a) * 86, 14 + Math.sin(a) * 76, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      // Gold cardigan buttons along open borders
      ctx.fillStyle = '#FACC15';
      for (let y = 140; y <= 410; y += 85) {
        ctx.beginPath(); ctx.arc(w * 0.27, y, 10, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(w * 0.73, y, 10, 0, Math.PI * 2); ctx.fill();
      }
      // Cute waist belt ribbon
      ctx.fillStyle = accent;
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
    } else {
      ctx.fillStyle = accent;
      ctx.fillRect(0, h * 0.84, w, h * 0.16);
    }
  } else if (style === 'gamis_hijab') {
    // Modest pastel tunic/gamis with delicate gold trim (Sari & Istri Pak Haji!)
    ctx.fillStyle = accent;
    ctx.fillRect(0, h * 0.80, w, 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, h * 0.84, w, 10);
    if (isFront) {
      ctx.fillStyle = shadeHex(baseCol, 0.08);
      ctx.beginPath(); ctx.moveTo(w * 0.30, 0); ctx.lineTo(w * 0.70, 0); ctx.lineTo(w * 0.50, 140); ctx.closePath(); ctx.fill();
      // Subtle brooch pin on chest
      ctx.fillStyle = '#FACC15';
      ctx.beginPath(); ctx.arc(w * 0.50, 138, 18, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(w * 0.50, 138, 8, 0, Math.PI * 2); ctx.fill();
    }
  } else if (style === 'tukang_bakso') {
    // Striped casual shirt + iconic red street-vendor apron (Abang Bakso!)
    for (let y = 0; y < h; y += 44) {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(0, y, w, 18);
    }
    if (isFront) {
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(w * 0.5, 0, 62, 0, Math.PI); ctx.fill();
      // Red canvas apron bib + neck strap
      ctx.fillStyle = accent;
      ctx.fillRect(w * 0.18, 128, w * 0.64, h - 128);
      ctx.fillStyle = shadeHex(accent, -0.14);
      ctx.fillRect(w * 0.25, 290, w * 0.50, 135);
      drawStitchLine(ctx, w * 0.25, 296, w * 0.75, 296, '#FEF08A');
      ctx.fillStyle = '#FEF08A'; ctx.font = '900 40px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('BAKSO', w * 0.5, 232);
    }
  } else {
    // Default 'hoodie' / streetwear with color-block chest, drawstrings, kangaroo pocket & graphic
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, w, 130);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 130, w, 28);
    // Ribbed bottom band
    ctx.fillStyle = trim;
    ctx.fillRect(0, h * 0.87, w, h * 0.13);

    if (isFront) {
      // Kangaroo pocket
      ctx.fillStyle = shadeHex(baseCol, -0.10);
      ctx.beginPath();
      ctx.moveTo(100, 315); ctx.lineTo(w - 100, 315);
      ctx.lineTo(w - 64, 445); ctx.lineTo(64, 445);
      ctx.closePath();
      ctx.fill();
      drawStitchLine(ctx, 106, 322, w - 106, 322);
      // Hoodie drawstrings
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(w * 0.42, 24); ctx.lineTo(w * 0.40, 170);
      ctx.moveTo(w * 0.58, 24); ctx.lineTo(w * 0.60, 170);
      ctx.stroke();
      // Streetwear graphic text
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 46px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(outfit.chestText || 'BLOX', w * 0.5, 250);
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = 0.85;
      ctx.font = '900 92px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(outfit.backNumber || '07', w * 0.5, 310);
      ctx.globalAlpha = 1;
    }
  }

  return cv;
}

function drawArmCanvas(side, outfit) {
  const w = 256, h = 512;
  const cv = makeCanvas(w, h);
  const ctx = cv.getContext('2d');

  const sleeveCol = outfit.sleeveColor || outfit.shirtColor || '#3B82F6';
  const accent = outfit.accentColor || '#F59E0B';
  const trim = outfit.trimColor || '#1E293B';
  const skin = outfit.skinColor || '#F2C18D';
  const sleeveFrac = outfit.sleeveLength ?? 0.72; // 0.38 = short sleeve, 0.75 = long sleeve

  if (side === 'bottom') {
    ctx.fillStyle = skin;
    ctx.fillRect(0, 0, w, h);
    return cv;
  }
  if (side === 'top') {
    drawFabricBase(ctx, w, h, outfit.style === 'ojol' || outfit.style === 'hoodie' ? trim : sleeveCol, 333);
    return cv;
  }

  // Skin lower arm / hand
  ctx.fillStyle = skin;
  ctx.fillRect(0, 0, w, h);
  // Subtle palm/knuckle shading at bottom
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.fillRect(0, h * 0.90, w, h * 0.10);

  // Sleeve fabric
  const sH = Math.round(h * sleeveFrac);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, w, sH);
  ctx.clip();
  drawFabricBase(ctx, w, sH, sleeveCol, 305 + side.length * 17);

  if (outfit.style === 'ojol') {
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, w, 120);
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 120, w, 24);
  } else if (outfit.style === 'hoodie') {
    ctx.fillStyle = trim;
    ctx.fillRect(0, 0, w, 118);
    ctx.fillStyle = accent;
    ctx.fillRect(0, 118, w, 22);
  } else if (outfit.style === 'sweater') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 145, w, 58);
  } else if (outfit.style === 'suit') {
    // Crisp white shirt cuff peeking out
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(0, sH - 36, w, 36);
  }

  // Sleeve cuff rib
  if (outfit.style !== 'suit') {
    ctx.fillStyle = shadeHex(sleeveCol, -0.15);
    ctx.fillRect(0, sH - 28, w, 28);
    drawStitchLine(ctx, 10, sH - 32, w - 10, sH - 32);
  }
  ctx.restore();

  // Outer arm stripe on side faces
  if ((side === 'left' || side === 'right') && (outfit.style === 'hoodie' || outfit.style === 'ojol')) {
    ctx.fillStyle = accent;
    ctx.fillRect(w * 0.42, 0, w * 0.16, sH - 28);
  }

  return cv;
}

function drawLegCanvas(side, outfit, legOpts = {}) {
  const w = 256, h = 512;
  const cv = makeCanvas(w, h);
  const ctx = cv.getContext('2d');

  const pantsCol = outfit.pantsColor || '#1E293B';
  const shoeCol = outfit.shoeColor || '#DC2626';
  const soleCol = outfit.soleColor || '#F8FAFC';
  const skin = outfit.skinColor || '#F2C18D';
  const shorts = !!outfit.shorts;
  const barefoot = legOpts.barefoot ?? !!outfit.barefoot;
  const sarung = !!outfit.sarung;
  const skirt = !!outfit.skirt;

  if (side === 'top') {
    drawFabricBase(ctx, w, h, sarung ? (outfit.sarungColor || '#14532D') : pantsCol, 401);
    return cv;
  }
  if (side === 'bottom') {
    if (barefoot) {
      ctx.fillStyle = shadeHex(skin, -0.06);
      ctx.fillRect(0, 0, w, h);
      return cv;
    }
    // Textured rubber shoe sole
    ctx.fillStyle = shadeHex(soleCol, -0.22);
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let y = 24; y < h; y += 36) ctx.fillRect(22, y, w - 44, 14);
    return cv;
  }

  const shoeStart = Math.round(h * 0.74);
  const sockStart = Math.round(h * 0.66);
  const bareStart = Math.round(h * 0.84);

  if (sarung) {
    // Classic Indonesian woven plaid Sarung down to ankle!
    const sCol = outfit.sarungColor || '#15803D';
    const sAcc = outfit.sarungAccent || '#0F172A';
    drawFabricBase(ctx, w, bareStart, sCol, 444);
    // Horizontal & vertical plaid checks
    for (let y = 0; y < bareStart; y += 52) {
      ctx.fillStyle = 'rgba(15,23,42,0.34)'; ctx.fillRect(0, y, w, 16);
      ctx.fillStyle = 'rgba(250,204,21,0.28)'; ctx.fillRect(0, y + 24, w, 6);
    }
    for (let x = 0; x < w; x += 52) {
      ctx.fillStyle = 'rgba(15,23,42,0.28)'; ctx.fillRect(x, 0, 14, bareStart);
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(x + 22, 0, 5, bareStart);
    }
    ctx.fillStyle = sAcc;
    ctx.fillRect(0, bareStart - 16, w, 16);
    // Bare ankle & foot below sarung
    ctx.fillStyle = skin;
    ctx.fillRect(0, bareStart, w, h - bareStart);
  } else if (skirt) {
    // Matching long daster/gamis skirt down to ankle!
    drawFabricBase(ctx, w, bareStart, pantsCol, 455);
    if (outfit.style === 'daster_batik') {
      const rnd = mulberry32(459 + side.length);
      for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? (outfit.accentColor || '#FACC15') : '#FFFFFF';
        ctx.beginPath(); ctx.arc(24 + rnd() * (w - 48), 24 + rnd() * (bareStart - 48), 16, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = shadeHex(pantsCol, -0.14);
    ctx.fillRect(0, bareStart - 18, w, 18);
    ctx.fillStyle = skin;
    ctx.fillRect(0, bareStart, w, h - bareStart);
  } else if (shorts) {
    const shortEnd = Math.round(h * 0.46);
    drawFabricBase(ctx, w, shortEnd, pantsCol, 412);
    ctx.fillStyle = shadeHex(pantsCol, -0.14);
    ctx.fillRect(0, shortEnd - 18, w, 18);
    // Bare legs
    ctx.fillStyle = skin;
    ctx.fillRect(0, shortEnd, w, (barefoot ? h : sockStart) - shortEnd);
    if (!barefoot) {
      // White school/sport socks with colored double stripe
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, sockStart, w, shoeStart - sockStart);
      ctx.fillStyle = outfit.accentColor || '#DC2626';
      ctx.fillRect(0, sockStart + 10, w, 8);
      ctx.fillRect(0, sockStart + 24, w, 8);
    }
  } else {
    const pantsEnd = barefoot ? bareStart : shoeStart;
    // Full trousers with pocket stitch & knee fold
    drawFabricBase(ctx, w, pantsEnd, pantsCol, 418 + side.length * 9);
    // Vertical pant seam on side
    if (side === 'left' || side === 'right') {
      drawStitchLine(ctx, w * 0.5, 16, w * 0.5, pantsEnd - 16, 'rgba(255,255,255,0.20)');
      if (outfit.style === 'hoodie') {
        // Cargo pocket on outer thigh
        ctx.fillStyle = shadeHex(pantsCol, -0.07);
        ctx.beginPath();
        ctx.roundRect(w * 0.20, h * 0.28, w * 0.60, h * 0.22, 10);
        ctx.fill();
        ctx.fillStyle = shadeHex(pantsCol, 0.05);
        ctx.fillRect(w * 0.20, h * 0.28, w * 0.60, 22);
      }
    } else if (side === 'front') {
      // Front pocket curves & knee shading
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(18, 22, 68, 0.15, Math.PI * 0.45);
      ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,0.07)';
      ctx.fillRect(16, h * 0.46, w - 32, 16);
    } else if (side === 'back') {
      // Back jeans pocket
      ctx.fillStyle = shadeHex(pantsCol, -0.06);
      ctx.beginPath();
      ctx.roundRect(w * 0.22, 48, w * 0.56, 98, [6, 6, 26, 26]);
      ctx.fill();
      drawStitchLine(ctx, w * 0.26, 56, w * 0.74, 56, 'rgba(255,220,140,0.45)');
    }
    // Pant hem cuff
    ctx.fillStyle = shadeHex(pantsCol, -0.14);
    ctx.fillRect(0, pantsEnd - 22, w, 22);
    if (barefoot) {
      ctx.fillStyle = skin;
      ctx.fillRect(0, pantsEnd, w, h - pantsEnd);
    }
  }

  // ---- BAREFOOT TOES & ANKLE SHADING (No sneakers — ready for bare foot OR 3D sandal!) ----
  if (barefoot) {
    ctx.fillStyle = 'rgba(0,0,0,0.07)';
    ctx.fillRect(0, h - 18, w, 18);
    if (side === 'front') {
      // Clean stylized Roblox cartoon toe divider lines at bottom edge
      ctx.strokeStyle = shadeHex(skin, -0.22);
      ctx.lineWidth = 5;
      ctx.lineCap = 'round';
      for (const tx of [w * 0.24, w * 0.41, w * 0.58, w * 0.75]) {
        ctx.beginPath();
        ctx.moveTo(tx, h - 42);
        ctx.lineTo(tx, h - 8);
        ctx.stroke();
      }
    }
    return cv;
  }

  // ---- SHOES (Lower 26% of leg) ----
  const shoeH = h - shoeStart;
  const soleH = Math.round(shoeH * 0.28);
  ctx.fillStyle = shoeCol;
  ctx.fillRect(0, shoeStart, w, shoeH - soleH);
  // Subtle shading on upper shoe
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, shoeStart, w, 12);

  if (side === 'front') {
    // Sneaker tongue + criss-cross white laces + rubber toe cap
    ctx.fillStyle = shadeHex(shoeCol, -0.14);
    ctx.fillRect(w * 0.28, shoeStart + 6, w * 0.44, shoeH - soleH - 28);
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const ly = shoeStart + 20 + i * 20;
      ctx.beginPath();
      ctx.moveTo(w * 0.30, ly);
      ctx.lineTo(w * 0.70, ly);
      ctx.stroke();
    }
    // White rubber toe-cap curve
    ctx.fillStyle = soleCol;
    ctx.beginPath();
    ctx.arc(w * 0.5, h - soleH + 14, w * 0.46, Math.PI, 0);
    ctx.fill();
  } else if (side === 'left' || side === 'right') {
    // Sporty swoosh / side stripes on sneaker
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.moveTo(w * 0.22, shoeStart + shoeH * 0.52);
    ctx.lineTo(w * 0.80, shoeStart + shoeH * 0.28);
    ctx.lineTo(w * 0.84, shoeStart + shoeH * 0.40);
    ctx.lineTo(w * 0.24, shoeStart + shoeH * 0.64);
    ctx.closePath();
    ctx.fill();
  } else if (side === 'back') {
    // Heel tab
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(w * 0.38, shoeStart + 8, w * 0.24, 34);
  }

  // Thick midsole + dark outsole stripe
  ctx.fillStyle = soleCol;
  ctx.fillRect(0, h - soleH, w, soleH - 10);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(0, h - 10, w, 10);

  return cv;
}

// ===========================================================================
// 3. MATERIAL BUILDERS (6-face array for Box/RoundedBox + Drop-in 2D overrides)
// ===========================================================================
// BoxGeometry / RoundedBoxGeometry face order in Z-up (front = -Y, char left = +X):
// 0: +X (left), 1: -X (right), 2: +Y (back), 3: -Y (front), 4: +Z (top), 5: -Z (bottom)
const FACE_ORDER = ['left', 'right', 'back', 'front', 'top', 'bottom'];

function makeClothFaceMat(tex, roughness = 0.68) {
  return new THREE.MeshPhysicalMaterial({
    map: tex,
    bumpMap: getFabricBumpTexture(),
    bumpScale: 0.004,
    roughness,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#ffffff'),
  });
}

function overlayDecalOntoCanvas(cv, img, rect = [0.18, 0.20, 0.64, 0.56], removeWhiteBg = true) {
  const ctx = cv.getContext('2d');
  const [rx, ry, rw, rh] = rect;
  drawWithOptionalWhiteKey(ctx, img, cv.width * rx, cv.height * ry, cv.width * rw, cv.height * rh, removeWhiteBg);
}

export function buildCharacterMaterials(outfit = {}) {
  const cacheKey = JSON.stringify({
    s: outfit.style, sh: outfit.shirtColor, sl: outfit.sleeveColor, p: outfit.pantsColor,
    ac: outfit.accentColor, tr: outfit.trimColor, sk: outfit.skinColor,
    shc: outfit.shoeColor, sol: outfit.soleColor, sho: outfit.shorts,
    sll: outfit.sleeveLength, ct: outfit.chestText, bn: outfit.backNumber,
    bf: outfit.barefoot, bfl: outfit.barefootLegs, sar: outfit.sarung, sarc: outfit.sarungColor, skt: outfit.skirt,
    tex: outfit.textures || null,
  });

  // Only cache purely procedural outfits; outfits with custom 2D async URLs build fresh instances
  const hasCustomUrls = outfit.textures && Object.values(outfit.textures).some(Boolean);
  if (!hasCustomUrls && _texCache.has(cacheKey)) {
    return _texCache.get(cacheKey);
  }

  const torsoCanvases = {};
  const armCanvases = {};
  const legCanvases = {};

  const torsoMats = FACE_ORDER.map((side) => {
    const cv = drawTorsoCanvas(side, outfit);
    torsoCanvases[side] = cv;
    return makeClothFaceMat(makeSRGBTex(cv));
  });
  const armMats = FACE_ORDER.map((side) => {
    const cv = drawArmCanvas(side, outfit);
    armCanvases[side] = cv;
    return makeClothFaceMat(makeSRGBTex(cv), 0.64);
  });

  const bfL = Array.isArray(outfit.barefootLegs) ? outfit.barefootLegs.includes('L') : !!outfit.barefoot;
  const bfR = Array.isArray(outfit.barefootLegs) ? outfit.barefootLegs.includes('R') : !!outfit.barefoot;

  const legMats = FACE_ORDER.map((side) => {
    const cv = drawLegCanvas(side, outfit, { barefoot: bfL });
    legCanvases[side] = cv;
    return makeClothFaceMat(makeSRGBTex(cv), 0.70);
  });
  const legMatsL = legMats;
  const legMatsR = bfR === bfL
    ? legMats
    : FACE_ORDER.map((side) => makeClothFaceMat(makeSRGBTex(drawLegCanvas(side, outfit, { barefoot: bfR })), 0.70));

  // Skin material (toy-plastic glossy Roblox finish)
  const skinMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(outfit.skinColor || '#F2C18D'),
    roughness: 0.34,
    metalness: 0.0,
    clearcoat: 0.28,
    clearcoatRoughness: 0.26,
  });

  // Optional async 2D AI texture overrides:
  // Supports BOTH combined blocky panels (recommended for Roblox R6: legFront/legBack/legSide = pants+shoes combined,
  // armFront/armSide/armFull = sleeve+hand combined) AND legacy split slots.
  const ready = [];
  const t = outfit.textures || {};
  const applyOverride = (url, targetList, drawFn) => {
    if (!url) return;
    ready.push(
      loadImage(url).then((img) => {
        for (const { cv, mat } of targetList) {
          drawFn(cv, img);
          mat.map.needsUpdate = true;
        }
      }).catch((err) => console.warn('[r6_textures] custom 2D texture skipped:', err.message))
    );
  };

  const replaceFull = (cv, img) => cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
  const replaceShoe = (cv, img) => {
    const y = Math.round(cv.height * 0.74);
    cv.getContext('2d').drawImage(img, 0, y, cv.width, cv.height - y);
  };
  const replacePantsOnly = (cv, img) => {
    const h = Math.round(cv.height * 0.74);
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, h);
  };

  // Torso (1:1 front/back, side)
  applyOverride(t.torsoFront, [{ cv: torsoCanvases.front, mat: torsoMats[3] }], replaceFull);
  applyOverride(t.torsoBack, [{ cv: torsoCanvases.back, mat: torsoMats[2] }], replaceFull);
  applyOverride(t.torsoSide, [
    { cv: torsoCanvases.left, mat: torsoMats[0] },
    { cv: torsoCanvases.right, mat: torsoMats[1] },
  ], replaceFull);

  // Full combined Arm (sleeve + skin/glove hand in ONE 3:4 image — Roblox blocky standard)
  applyOverride(t.armFull, [0, 1, 2, 3].map((i) => ({ cv: armCanvases[FACE_ORDER[i]], mat: armMats[i] })), replaceFull);
  applyOverride(t.armFront, [
    { cv: armCanvases.front, mat: armMats[3] },
    { cv: armCanvases.back, mat: armMats[2] },
  ], replaceFull);
  applyOverride(t.armSide, [
    { cv: armCanvases.left, mat: armMats[0] },
    { cv: armCanvases.right, mat: armMats[1] },
  ], replaceFull);

  // Full combined Leg (pants + socks + shoes in ONE 3:4 image — Roblox blocky standard!)
  applyOverride(t.legFull, [0, 1, 2, 3].map((i) => ({ cv: legCanvases[FACE_ORDER[i]], mat: legMats[i] })), replaceFull);
  applyOverride(t.legFront, [{ cv: legCanvases.front, mat: legMats[3] }], replaceFull);
  applyOverride(t.legBack, [{ cv: legCanvases.back, mat: legMats[2] }], replaceFull);
  applyOverride(t.legSide, [
    { cv: legCanvases.left, mat: legMats[0] },
    { cv: legCanvases.right, mat: legMats[1] },
  ], replaceFull);

  // Legacy split slots (still supported if provided)
  applyOverride(t.sleeve, [0, 1, 2, 3].map((i) => ({ cv: armCanvases[FACE_ORDER[i]], mat: armMats[i] })), (cv, img) => {
    const sH = Math.round(cv.height * (outfit.sleeveLength ?? 0.72));
    cv.getContext('2d').drawImage(img, 0, 0, cv.width, sH);
  });
  applyOverride(t.pantsFront, [
    { cv: legCanvases.front, mat: legMats[3] },
    { cv: legCanvases.back, mat: legMats[2] },
  ], replacePantsOnly);
  applyOverride(t.pantsSide, [
    { cv: legCanvases.left, mat: legMats[0] },
    { cv: legCanvases.right, mat: legMats[1] },
  ], replacePantsOnly);
  applyOverride(t.shoeFront, [{ cv: legCanvases.front, mat: legMats[3] }], replaceShoe);
  applyOverride(t.shoeSide, [
    { cv: legCanvases.left, mat: legMats[0] },
    { cv: legCanvases.right, mat: legMats[1] },
    { cv: legCanvases.back, mat: legMats[2] },
  ], replaceShoe);
  applyOverride(t.decalFront, [{ cv: torsoCanvases.front, mat: torsoMats[3] }], (cv, img) => {
    overlayDecalOntoCanvas(cv, img, [0.18, 0.22, 0.64, 0.52], true);
  });
  applyOverride(t.decalBack, [{ cv: torsoCanvases.back, mat: torsoMats[2] }], (cv, img) => {
    overlayDecalOntoCanvas(cv, img, [0.16, 0.20, 0.68, 0.54], true);
  });

  const bundle = { torsoMats, armMats, legMats, legMatsL, legMatsR, skinMat, ready: Promise.all(ready) };
  if (!hasCustomUrls) _texCache.set(cacheKey, bundle);
  return bundle;
}
