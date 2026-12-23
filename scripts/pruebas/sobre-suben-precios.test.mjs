// El sobre docs/sobres/2026-12-22-suben-precios.sql: Entradas y Platos Fuertes suben 5.000 (el Salmón no), los bowls quedan a 17.000 y el Seco a 20.000.
//   · estática: la carta de respaldo y la semilla del POS dicen los mismos precios que el sobre;
//   · contra un Postgres 17 desechable con todas las migraciones (se salta sin Docker): se niega con una cuenta abierta o con una carta
//     distinta a la que se miró, sube lo que debe, repetirlo deja lo mismo y la reversa de la cabecera vuelve a los precios de antes.
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { buscarDocker, levantarPostgres, literal } from './_supabase-simulado.mjs';
import { RAIZ, prepararSimulacion, aplicarMigraciones } from './_cola-impresion-pg.mjs';

const leer = (r) => fs.readFileSync(path.join(RAIZ, r), 'utf8');
const SOBRE = leer('docs/sobres/2026-12-22-suben-precios.sql');
const FILAS = [...SOBRE.matchAll(/^  \('(\w+)', '([^']+)', '([^']+)', (\d+), (\d+)\)/gm)].map(([, id, categoria, nombre, antes, ahora]) => ({ id, categoria, nombre, antes: +antes, ahora: +ahora }));
const REVERSA = SOBRE.split('\n').filter((l) => /^--\s+update public\.productos/.test(l)).map((l) => l.replace(/^--\s+/, '')).join('\n');

test('estática: 20 platos; suben 5.000 menos el Salmón, los cuatro bowls a 17.000 y el Seco a 20.000', () => {
  assert.equal(FILAS.length, 20);
  for (const f of FILAS) {
    const espera = f.categoria === 'Bowls' ? 17000 : f.nombre === 'Seco' ? 20000 : f.nombre === 'Salmón gratinado' ? 70000 : f.antes + 5000;
    assert.equal(f.ahora, espera, f.nombre);
  }
});

test('estática: la carta de respaldo y la semilla del POS llevan los precios del sobre', () => {
  const caja = {};
  vm.createContext(caja);
  vm.runInContext(leer('assets/js/carta-respaldo.js'), caja);
  const llano = (s) => s.replace(/ g\)/, 'g)');
  const respaldo = new Map(caja.RESPLANDOR_CARTA_RESPALDO.filas.map((f) => [llano(f.nombre), f.precio]));
  const pos = leer('pos.html');
  for (const f of FILAS) {
    assert.equal(respaldo.get(f.nombre), f.ahora, `respaldo: ${f.nombre}`);
    assert.ok(pos.includes(`id: '${f.id}', cat: '${f.categoria}', nombre: '${f.nombre}', precio: ${f.ahora},`), `POS: ${f.nombre}`);
  }
});

const docker = buscarDocker();
describe('contra un Postgres 17 desechable', { skip: docker.motivo ? `${docker.motivo}: se salta la parte con base de datos` : false }, () => {
  let pg;
  const sql = (t) => pg.sql(t, { como: 'migrador' });
  const debe = (t) => { const r = sql(t); assert.ok(r.ok, r.error); return r; };
  const precios = () => Object.fromEntries(pg.filas(`select id, precio from public.productos where categoria in ('Entradas', 'Platos Fuertes', 'Bowls', 'Ejecutivos', 'Promociones')`).map((f) => [f.id, Number(f.precio)]));
  const deben = (campo) => ({ ...Object.fromEntries(FILAS.map((f) => [f.id, f[campo]])), 'zp-menu': 23000, 'zp-mar': 50000 });

  before(async () => {
    pg = await levantarPostgres();
    prepararSimulacion(pg);
    const hechas = aplicarMigraciones(pg);
    assert.ok(hechas.every((m) => m.ok), 'la cadena de migraciones no se aplicó');
    debe(`delete from public.productos;
      insert into public.productos (id, categoria, nombre, precio, activo, en_carta) values
      ${FILAS.map((f) => `(${literal(f.id)}, ${literal(f.categoria)}, ${literal(f.nombre)}, ${f.antes}, true, true)`).join(',\n')},
      ('zp-menu', 'Ejecutivos', 'Menú Resplandor', 23000, true, true);
      insert into public.productos (id, categoria, nombre, precio, activo, dia_semana) values ('zp-mar', 'Promociones', 'Combo hamburguesas', 50000, true, 2);
      insert into public.mesas (id, capacidad, estado, token) values (9302, 4, 'ocupada', lpad(to_hex(9302), 48, 'b'));`);
  });
  after(() => pg?.parar());

  test('con una cuenta abierta se niega y no escribe nada', () => {
    debe(`insert into public.ordenes (id, mesa_id, estado, items, total, abierta_en) values
      ('zp-o', 9302, 'abierta', ${literal(JSON.stringify([{ id: 'pf7', nombre: 'Hamburguesa Resplandor', precio: 30000, qty: 1 }]))}::jsonb, 0, now());`);
    const r = sql(SOBRE);
    assert.equal(r.ok, false);
    assert.match(r.error, /Hay 1 cuenta\(s\) abierta\(s\)/);
    assert.deepEqual(precios(), deben('antes'));
    debe(`delete from public.ordenes where id = 'zp-o';`);
  });

  test('con un precio inesperado o un plato de más se niega y no escribe nada', () => {
    debe(`update public.productos set precio = 31000 where id = 'pf7';`);
    let r = sql(SOBRE);
    assert.match(r.error, /Hamburguesa Resplandor \(31000\)/);
    debe(`update public.productos set precio = 30000 where id = 'pf7';
      insert into public.productos (id, categoria, nombre, precio, activo) values ('zp-nuevo', 'Entradas', 'Plato nuevo', 9000, true);`);
    r = sql(SOBRE);
    assert.match(r.error, /Plato nuevo \(9000\)/);
    debe(`delete from public.productos where id = 'zp-nuevo';`);
    assert.deepEqual(precios(), deben('antes'));
  });

  test('sube los precios sin tocar el Menú Resplandor ni la promo, la carta pública los muestra, repetirlo deja lo mismo y la reversa vuelve atrás', () => {
    debe(SOBRE);
    assert.deepEqual(precios(), deben('ahora'));
    const carta = pg.filas(`select nombre, precio from public.carta_publica where nombre in ('Papas Resplandor', 'Salmón gratinado', 'Bowl criollo') order by nombre`, { como: 'anon' });
    assert.deepEqual(carta.map((f) => [f.nombre, Number(f.precio)]), [['Bowl criollo', 17000], ['Papas Resplandor', 30000], ['Salmón gratinado', 70000]]);
    debe(SOBRE);
    assert.deepEqual(precios(), deben('ahora'));
    debe(REVERSA);
    assert.deepEqual(precios(), deben('antes'));
  });
});
