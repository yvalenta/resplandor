// Lo interactivo de la landing y de la carta (assets/js/interactivo.js + assets/css/interactivo.css): que cada
// imagen que pide el JS exista y sea liviana, y que sin JS o sin carta en vivo no quede nada a medias.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ruta = (r) => path.join(RAIZ, r), leer = (r) => fs.readFileSync(ruta(r), 'utf8');
const js = leer('assets/js/interactivo.js'), index = leer('index.html');
const ingredientes = js.match(/CON_FOTO = '([^']+)'/)[1].split(' ');

test('cada ingrediente de CON_FOTO tiene su imagen, no sobra ninguna, y ninguna pasa de 110 KB', () => {
  const enDisco = fs.readdirSync(ruta('assets/img/bowl')).filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)).sort();
  assert.deepEqual(enDisco, [...ingredientes, 'cazuela'].sort());
  for (const n of enDisco) assert.ok(fs.statSync(ruta(`assets/img/bowl/${n}.webp`)).size <= 110 * 1024, `${n}.webp pasa de 110 KB`);
});

test('toda foto que nombra interactivo.js existe en disco y no es un crudo ni una pieza de publicidad', () => {
  const fotos = [...js.matchAll(/'((?:assets\/img|img)\/[^']+\.webp)'/g)].map((m) => m[1]);
  assert.ok(fotos.length >= 5, 'no encontré las fotos del reloj');
  for (const f of fotos) {
    assert.ok(fs.existsSync(ruta(f)), `no existe ${f}`);
    assert.doesNotMatch(f, /_originales|publicidad-/);
  }
});

test('sin JS o sin carta en vivo no se ve nada a medias: el bowl, sus enlaces y las sillas nacen escondidos', () => {
  assert.match(index, /<section id="arma-tu-bowl"[^>]*\shidden>/);
  const enlaces = index.match(/<a href="#arma-tu-bowl"[^>]*>/g);
  assert.equal(enlaces.length, 2);
  for (const a of enlaces) assert.match(a, /data-enlace-bowl hidden/);
  assert.match(index, /data-sillas hidden/);
});

test('el bowl avisa que las imágenes son una ilustración, y ningún precio está escrito a mano', () => {
  const seccion = index.match(/<section id="arma-tu-bowl"[\s\S]*?<\/section>/)[0];
  assert.match(seccion, /Las imágenes son una ilustración/);
  assert.doesNotMatch(seccion, /\d{2}\.\d{3}/);
  assert.doesNotMatch(js, /\d{2}\.000/);
});

test('en el celular el bowl muestra un grupo a la vez, y en computador los cuatro', () => {
  const css = leer('assets/css/interactivo.css');
  const movil = css.match(/@media \(max-width: 1023\.98px\) \{\n([\s\S]*?)\n\}/)[1];
  assert.match(css, /^\.bowl-pasos \{ display: none; \}/m, 'las pestañas no van en computador');
  assert.match(movil, /\.bowl-pasos \{ display: grid/);
  assert.match(movil, /\.bowl-grupo \{[^}]*visibility: hidden/);
  assert.match(movil, /\.bowl-grupo\.abierto \{ visibility: visible/);
  assert.match(movil, /\.bowl-plato \{[^}]*100svh/, 'el bowl se ajusta al alto de la pantalla');
  assert.match(js, /abre\(0\);/, 'sin un grupo abierto al empezar no se vería ninguna opción');
});
