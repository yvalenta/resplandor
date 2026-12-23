---
estado: en-curso
dueño: yonatan
fecha: 2026-12-22
tema: Entradas y Platos Fuertes suben 5.000 (el Salmón gratinado sigue a 70.000) y los cuatro bowls quedan a 17.000
criterio_cierre: carta_publica en producción devuelve los precios nuevos y https://resplandor.ynt.codes/carta.html los muestra
---

Pedido de Yonatan (2026-12-22), sobre las capturas de Entradas, Platos Fuertes y Bowls: «esto subirá 5.000 · salmón conserva el precio · bowls 17.000».

- **La base manda:** `docs/sobres/2026-12-22-suben-precios.sql`. Lo corre Yonatan con el local cerrado; se niega si hay una cuenta abierta.
- **Copias al día:** `assets/js/carta-respaldo.js` (cuando la base no responde) y la semilla de `pos.html`.
- **Promociones sin tocar:** combo de hamburguesas a 50.000, dupleta de papas a 39.000, picada con jarra a 160.000 y 2x1 en entradas. Con los
  precios nuevos el descuento es mayor; si cambian, lo decide Yonatan.

## Bitácora

- 2026-12-22: producción leída (solo lectura): los 19 platos en el precio de antes y 0 cuentas abiertas.
- 2026-12-22: sobre ensayado contra Postgres 17 con todas las migraciones (sobre-suben-precios.test.mjs, 5 de 5); 259 pruebas de carta, bowls y sellos en verde. Falta correrlo en producción y publicar las copias.
