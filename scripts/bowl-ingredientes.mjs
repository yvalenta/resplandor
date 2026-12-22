#!/usr/bin/env node
// Recorta las fotos de «Arma tu bowl»: de cada foto (la cazuela llena de un ingrediente) saca el cuarto que le
// toca, siguiendo los huecos oscuros entre las piezas para no partirlas. Deja assets/img/bowl/*.webp.
//   FOTOS=<carpeta> node scripts/bowl-ingredientes.mjs [nombre…]     sin nombres, todas las de la carpeta
// Las fotos originales no están en el repo (52 MB, y es público): las tiene Yonatan. Son ilustraciones generadas.
// Sin dependencias de npm; usa magick y cwebp.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, parse, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..'), SALIDA = join(RAIZ, 'assets/img/bowl');
const FOTOS = resolve(process.env.FOTOS || join(RAIZ, 'rediseno/referencias-bowl')), PEDIDAS = process.argv.slice(2);
const LADO = 9.6, M = 1.8, COMIDA = 7.55; // px por cm, cm por cuarto, cm que se pasa del centro, radio de la comida
const CUARTO = Object.fromEntries([
  [[-1, -1], 'arroz pasta lechuga frijol'], [[1, -1], 'pollo-desmechado carne-molida carne-desmechada atun huevo-cocido'],
  [[1, 1], 'pico-de-gallo tomate zanahoria pepino zucchini'], [[-1, 1], 'platano-maduro papa-cocinada chips-de-platano yuca-frita'],
].flatMap(([q, l]) => l.split(' ').map((n) => [n, q])));
const lim = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), sua = (a, b, x) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// Donde la medida automática falla (huecos muy negros o brillo en la orilla de la cazuela), va a mano.
const A_MANO = { arroz: { cx: .508, cy: .481, r: .4 }, frijol: { cx: .496, cy: .482, r: .412 } };

// Los de color casi gris: ahí el barro solo se borra cerca de la orilla, para no abrirles huecos.
const GRISES = ['carne-molida', 'atun', 'arroz'];

const T = 1254; // todas se leen a este lado
const leer = (f) => execFileSync('magick', [f, '-resize', `${T}x${T}!`, '-colorspace', 'sRGB', '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 26 });
const pct = (l, p) => [...l].sort((a, b) => a - b)[Math.floor(p * (l.length - 1))];

// Centro y radio de la comida: por cada ángulo, desde adentro hasta el primer tramo largo de barro negro.
function medir(im) {
  const comida = (x, y) => { const i = ((y | 0) * T + (x | 0)) * 3, a = Math.max(im[i], im[i + 1], im[i + 2]), b = Math.min(im[i], im[i + 1], im[i + 2]); return a > 62 && ((a - b) / a > .2 || a > 135); };
  let cx = T / 2, cy = T / 2, r = 0;
  for (let n = 0; n < 6; n++) {
    const p = [];
    for (let g = 0; g < 360; g += 2) {
      const c = Math.cos(g * Math.PI / 180), s = Math.sin(g * Math.PI / 180); let fin = .2 * T, vacio = 0;
      for (let d = .2 * T; d < .48 * T && vacio < .016 * T; d++) comida(cx + c * d, cy + s * d) ? (fin = d, vacio = 0) : vacio++;
      p.push([cx + c * fin, cy + s * fin]);
    }
    const x = p.map((v) => v[0]), y = p.map((v) => v[1]);
    cx = (pct(x, .04) + pct(x, .96)) / 2; cy = (pct(y, .04) + pct(y, .96)) / 2;
    r = pct(p.map((v) => Math.hypot(v[0] - cx, v[1] - cy)), .8);
  }
  return { cx, cy, r };
}

// giro: grados que se rota la foto; PX: px por cm (bajo para tantear giros, alto para el recorte final).
function cuarto(im, { cx, cy, r }, [sx, sy], giro = 0, PX = 132, soloCosto = false, grisaceo = false) {
  const co = Math.cos(giro * Math.PI / 180), se = Math.sin(giro * Math.PI / 180);
  const W = Math.round(LADO * PX), e = r / COMIDA, C = new Float32Array(W * W * 3), L = new Float32Array(W * W), sal = Buffer.alloc(W * W * 4);
  const cm = (p, s) => (s > 0 ? p / PX - M : LADO - M - p / PX), pix = (a, s) => Math.round((s > 0 ? a + M : LADO - M - a) * PX);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const gx = sx * cm(x, sx) * e, gy = sy * cm(y, sy) * e, X = lim(cx + gx * co - gy * se, 0, T - 2), Y = lim(cy + gx * se + gy * co, 0, T - 2), i = X | 0, j = Y | 0, u = X - i, v = Y - j, k = y * W + x;
    for (let c = 0; c < 3; c++) {
      const q = (a, b) => im[((j + b) * T + i + a) * 3 + c];
      C[k * 3 + c] = (q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v;
    }
    L[k] = (C[k * 3] * .3 + C[k * 3 + 1] * .59 + C[k * 3 + 2] * .11) / 255;
  }
  // El borde de cada lado sigue los huecos oscuros y los contornos de las piezas cerca del eje, un poco pasado de él.
  const G = new Float32Array(W * W), P = Math.max(1, Math.round(PX * .03));
  for (let y = P; y < W - P; y++) for (let x = P; x < W - P; x++) { const k = y * W + x; let g = 0; for (let c = 0; c < 3; c++) { const u = C[(k + P) * 3 + c] - C[(k - P) * 3 + c], v = C[(k + P * W) * 3 + c] - C[(k - P * W) * 3 + c], q = u * u + v * v; if (q > g) g = q; } G[k] = lim(Math.sqrt(g) / 110); }
  const camino = (horizontal) => {
    const N = Math.round((8.1 + M) * PX), B = Math.round(2.6 * PX), costo = new Float32Array(N * B), de = new Int16Array(N * B);
    for (let n = 0; n < N; n++) for (let b = 0; b < B; b++) {
      const largo = n / PX - M, ancho = b / PX - 1.7, x = lim(pix(horizontal ? largo : ancho, sx), 0, W - 1), y = lim(pix(horizontal ? ancho : largo, sy), 0, W - 1);
      let m = 1e9, mj = b;
      if (n) for (let j = Math.max(0, b - 5); j <= Math.min(B - 1, b + 5); j++) { const v = costo[(n - 1) * B + j] + Math.abs(j - b) * .06; if (v < m) { m = v; mj = j; } } else m = 0;
      costo[n * B + b] = m + (largo > 7.4 ? .2 : L[y * W + x] * .9 + (1 - G[y * W + x]) * .3) + (ancho + .3) ** 2 * .12; de[n * B + b] = mj;
    }
    const s = new Float32Array(N); let b = 0;
    for (let j = 1; j < B; j++) if (costo[(N - 1) * B + j] < costo[(N - 1) * B + b]) b = j;
    const total = costo[(N - 1) * B + b] / N;
    for (let n = N - 1; n >= 0; n--) { s[n] = b / PX - 1.7; b = de[n * B + b]; }
    const w = Math.round(PX * .09), t = s.map((_, n) => { let c = 0, q = 0; for (let j = Math.max(0, n - w); j <= Math.min(N - 1, n + w); j++) { c += s[j]; q++; } return c / q; });
    return Object.assign((a) => t[lim(Math.round((a + M) * PX), 0, N - 1)], { total });
  };
  const h = camino(true), v = camino(false);
  if (soloCosto) return h.total + v.total;
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const a = cm(x, sx), b = cm(y, sy), k = y * W + x, d = Math.hypot(a, b), max = Math.max(C[k * 3], C[k * 3 + 1], C[k * 3 + 2]), gris = 1 - sua(.12, .3, (max - Math.min(C[k * 3], C[k * 3 + 1], C[k * 3 + 2])) / (max + 1));
    const orilla = 1 - (grisaceo ? sua(6.3, 7.1, d) * (1 - sua(34, 66, max)) : (1 - sua(34 + gris * 40, 66 + gris * 50, max)) * sua(.2, .75, gris + sua(5.2, 6.4, d))); // hacia el borde, el barro de la foto se vuelve transparente
    for (let c = 0; c < 3; c++) sal[k * 4 + c] = C[k * 3 + c];
    sal[k * 4 + 3] = 255 * lim((b - h(a)) * PX / 3) * lim((a - v(b)) * PX / 3) * orilla * (1 - sua(7.4, 7.6, d));
  }
  return { W, sal };
}

// La foto es la cazuela entera: se prueba a girarla y se queda el ángulo donde el corte parte menos piezas.
function mejorGiro(im, g, q) {
  let mejor = 1e9, giro = 0;
  for (let a = -180; a < 180; a += 5) { const c = cuarto(im, g, q, a, 20, true) + Math.abs(a) * .0001; if (c < mejor) { mejor = c; giro = a; } }
  return giro;
}

function cazuela(im) {
  let x0 = T, x1 = 0, y0 = T, y1 = 0;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) if (im[(y * T + x) * 3 + 1] < 95) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, W = Math.ceil(Math.max(rx, ry)) * 2, sal = Buffer.alloc(W * W * 4);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const a = x - W / 2, b = y - W / 2, i = (lim(Math.round(cy + b), 0, T - 1) * T + lim(Math.round(cx + a), 0, T - 1)) * 3, k = (y * W + x) * 4;
    sal[k] = im[i]; sal[k + 1] = im[i + 1]; sal[k + 2] = im[i + 2]; sal[k + 3] = 255 * lim((.992 - Math.hypot(a / rx, b / ry)) * rx / 2);
  }
  return { W, sal };
}

const tmp = mkdtempSync(join(tmpdir(), 'bowl-'));
for (const f of readdirSync(FOTOS)) {
  const { name } = parse(f); if ((name !== 'cazuela' && !CUARTO[name]) || (PEDIDAS.length && !PEDIDAS.includes(name))) continue;
  const im = leer(join(FOTOS, f)), m = A_MANO[name], g = name === 'cazuela' ? null : m ? { cx: m.cx * T, cy: m.cy * T, r: m.r * T } : medir(im), giro = g ? mejorGiro(im, g, CUARTO[name]) : 0, { W, sal } = g ? cuarto(im, g, CUARTO[name], giro, 132, false, GRISES.includes(name)) : cazuela(im);
  const crudo = join(tmp, 'a.rgba'), png = join(tmp, 'a.png');
  writeFileSync(crudo, sal);
  execFileSync('magick', ['-size', `${W}x${W}`, '-depth', '8', `rgba:${crudo}`, '-resize', g ? '634x634' : '1160x1160', png]);
  execFileSync('cwebp', ['-quiet', '-q', g ? '82' : '68', '-alpha_q', '90', png, '-o', join(SALIDA, `${name}.webp`)]);
  console.log(name, g ? `centro ${(g.cx / T).toFixed(3)} ${(g.cy / T).toFixed(3)} radio ${(g.r / T).toFixed(3)} giro ${giro}` : '');
}
rmSync(tmp, { recursive: true });
