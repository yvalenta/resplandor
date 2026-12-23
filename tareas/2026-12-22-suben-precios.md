---
estado: hecha
dueño: yonatan
fecha: 2026-12-22
tema: Entradas y Platos Fuertes suben 5.000 (el Salmón gratinado sigue a 70.000) los cuatro bowls quedan a 17.000 y el Seco baja a 20.000
criterio_cierre: carta_publica en producción devuelve los precios nuevos y https://resplandor.ynt.codes/carta.html los muestra
---

Pedido de Yonatan (2026-12-22), sobre las capturas de Entradas, Platos Fuertes y Bowls: «esto subirá 5.000 · salmón conserva el precio · bowls 17.000».
El 2026-12-23, sobre la captura de Ejecutivos: «cambia únicamente el seco a 20.000» (estaba a 23.000).

- **La base manda:** `docs/sobres/2026-12-22-suben-precios.sql`. Lo corre Yonatan con el local cerrado; se niega si hay una cuenta abierta.
- **Copias al día:** `assets/js/carta-respaldo.js` (cuando la base no responde) y la semilla de `pos.html`.
- **Promociones sin tocar:** combo de hamburguesas a 50.000, dupleta de papas a 39.000, picada con jarra a 160.000 y 2x1 en entradas. Con los
  precios nuevos el descuento es mayor; si cambian, lo decide Yonatan.

## Bitácora

- 2026-12-22: producción leída (solo lectura): los 19 platos en el precio de antes y 0 cuentas abiertas.
- 2026-12-22: sobre ensayado contra Postgres 17 con todas las migraciones (sobre-suben-precios.test.mjs, 5 de 5); 259 pruebas de carta, bowls y sellos en verde. Falta correrlo en producción y publicar las copias.
- 2026-12-23: se suma el Seco a 20.000 en el mismo sobre (aún sin correr en producción). Ensayo 5 de 5 y 259 pruebas en verde. Yonatan pidió merge a main, push y deploy.
- 2026-12-23: `5c99a4d` en `main`, al aire como 2026.12.23-7deb406. Yonatan corrió el sobre en producción; `carta_publica` devuelve los 20 precios
  nuevos y la carta y la landing los muestran. Las promociones siguen iguales.
- 2026-12-23: el CI de ese push falló en `migracion-promo-precio-fijo` (un mutante sobrevivía). No era el cambio: `probarTrigger` usaba el día real y
  solo pasaba los martes. Ahora fija el martes.
