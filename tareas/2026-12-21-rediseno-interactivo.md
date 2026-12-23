---
estado: hecha
dueño: yonatan
fecha: 2026-12-21
tema: la landing y la carta se vuelven interactivas sobre la identidad v2 (reloj de sol en la portada, semana desplegable, «Arma tu bowl» con fotos, sillas de celebraciones y regla del día)
criterio_cierre: publicado en main por decisión de Yonatan; https://resplandor.ynt.codes muestra el reloj de sol y «Arma tu bowl», y version.json del sitio es la de este cambio
---

Pedido de Yonatan (2026-12): rediseñar Resplandor con una vista previa para adoptar o descartar. Vio un primer concepto y pidió llevar lo
interactivo al diseño vigente. Después hizo él las imágenes de los ingredientes del bowl y pidió dejarlo listo.

## Lo que cambia

- **Portada:** la foto fundida pasa a un reloj de sol que se arrastra. Lema, foto, luz y tres platos con precio cambian con la hora
  (desayuno de 7 a 11, almuerzo de 12 a 5, confirmado por Yonatan).
- **Promociones:** los siete afiches oficiales en franjas que se abren; la de hoy sale abierta.
- **Arma tu bowl:** sección nueva. Las opciones y el precio salen de la carta en vivo; el botón arma el mensaje de WhatsApp y la persona lo envía.
- **Celebraciones:** las sillas del salón, de 10 a 30; el número pasa al formulario.
- **Carta:** la regla del día en la cabecera.
- Sin JavaScript o sin carta en vivo la página queda completa: foto, carrusel y textos.

Código en `assets/js/interactivo.js` y `assets/css/interactivo.css`; contrato en `docs/identidad-visual.md` §7.1; guardas en
`scripts/pruebas/interactivo.test.mjs`. La prueba H11 de `identidad.test.mjs` se reescribió: vigilaba el rótulo sobre la foto
fundida, que ya no existe; ahora vigila que la foto no vuelva a quedar detrás del rótulo.

## Imágenes del bowl

Son ilustraciones generadas por Yonatan con otro modelo, y la sección lo dice. `scripts/bowl-ingredientes.mjs` recorta el cuarto
de cada una. Los originales (52 MB) no están en el repo. Un ingrediente nuevo en la carta sin imagen deja su cuarto vacío: hay que
sumar la imagen y su nombre a `CON_FOTO`.

## Falta

- Probarlo en un teléfono real y en una mesa con la cuenta abierta.

## Bitácora

- 2026-12-21: suite completa, 134 archivos: 2926 pasan, 45 se saltan (casi todas porque Docker no estaba encendido) y 1 falla,
  `pos-ola-b2-navegador` («Descartar» pide confirmar), con el equipo cargado. Repetida 3 veces pasa 9 de 9 aquí y en la base; en `pos.html`
  solo cambió el sello. Vista a 1440 y 375 px sin scroll lateral. Sin publicar.
- 2026-12-22: Yonatan pidió «merge a main y despliega». `8e0e911` subió a `main` y el sitio sirve 2026.12.21-b3f6a5e: 32 archivos idénticos
  a los del commit, reloj, bowl y carta vistos al aire, sin errores en consola. Al revisarlo apareció un defecto: entre 1024 y unos 1200 px el sol de
  las 5 se cortaba contra el borde derecho. Arreglado en `interactivo.css` (el reloj solo se sale de su caja desde 1280 px), medido a 375,
  1024, 1130, 1279 y 1280 px; 269 pruebas afectadas en verde.
- 2026-12-22 (después de publicar): Yonatan vio en el celular que la lista del bowl era larga y que al escoger las últimas opciones no se veía el
  bowl. La sección medía 1268 px en una pantalla de 812. Hasta 1023 px ahora muestra un grupo a la vez con pestañas. A 360x640, 375x664, 430x740 y
  844x390 caben juntos bowl, opciones y precio; a 320x568 el precio queda a medias bajo la barra fija.
