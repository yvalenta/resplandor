/* Resplandor Restaurante — la carta de respaldo: la instantánea de la carta al 3 de
 * septiembre de 2026 (los 30 platos de `productos` con `activo and en_carta`, tal como los
 * servía la vista `carta_publica` ese día). Es la MISMA que sacó a carta.html del apuro
 * desde el 2026-09-06 (commit 2cb1d05): entra cuando Supabase no responde. Decisión de
 * Yonatan, 2026-09-29: cuando la carta en vivo no carga (hoy Supabase responde 402), la
 * landing (#carta) y carta.html muestran ESTA carta con su fecha a la vista, en vez de una
 * caja de error — y NUNCA la hacen pasar por la de hoy.
 *
 * Una corrección a mano, de Yonatan (2026-09-29): el ejecutivo de 19.000 es el seco (arroz,
 * proteína, guarnición y ensalada; no trae sopa ni frijol), el Menú Resplandor de 23.000 sí
 * trae sopa o frijol, y la sopa y carne vale 14.000. La instantánea decía «Frijoles con
 * proteína» y «Sopa con proteína», las dos a 19.000. La `FECHA` sigue siendo el 3-sep: los
 * otros 27 platos no se volvieron a confirmar. En
 * `productos` (Supabase) siguen las dos filas viejas: corregirlas allá antes de que vuelva la
 * carta en vivo, o reaparecen.
 *
 * Otra corrección a mano, de Yonatan (2026-11-10): los almuerzos quedan a 23.000 —el Menú
 * Resplandor (ya lo estaba) y el Seco (antes 19.000)— y entran los cuatro bowls a 15.000 (Bowl
 * criollo, Bowl mixto, Bowl Resplandor y Arma tu bowl), los mismos que carga el sobre
 * docs/sobres/2026-11-10-almuerzos-y-bowls.sql. Son 34 filas. La `FECHA` sigue siendo el 3-sep
 * por la misma razón de antes, y así la instantánea nunca se hace pasar por más fresca de lo
 * que es: lo que cambió está al día y la nota dice la fecha más vieja. Como toda la instantánea,
 * lleva solo las cuatro columnas: sin la etiqueta «Incluye guarapo» de los bowls (tampoco lleva
 * el «Incluye jugo» de la sopa y carne).
 *
 * Y otra, de Yonatan (2026-12-22): Entradas y Platos Fuertes suben 5.000, menos el Salmón gratinado
 * (sigue a 70.000), y los cuatro bowls quedan a 17.000; el Seco baja a
 * 20.000 (2026-12-23): docs/sobres/2026-12-22-suben-precios.sql. La
 * Picada dice «4-6 personas», como en la carta en vivo.
 *
 * Los ingredientes de «Arma tu bowl» viven en UN lugar: su descripción en `productos` (la base).
 * De ahí salen la carta en vivo y los pasos que pregunta el POS. La de acá es una copia más,
 * con la fecha de esta instantánea: si allá cambia un ingrediente, esta copia puede quedar
 * vieja sin que nada se rompa (ninguna prueba mira los ingredientes, solo la forma).
 *
 * Única fuente: carta.html y assets/js/landing.js (cartaVivo) la leen de acá; no hay otra
 * copia. Cuando cambien los precios, se actualiza este archivo (y `FECHA`) a mano, o se
 * arregla Supabase y deja de hacer falta.
 *
 * Lo que NO hace: no alimenta a los agentes. local.json, llms.txt, las herramientas
 * WebMCP (ver_carta) y el MCP remoto (resplandor_ver_carta) siguen siendo solo en vivo: un
 * agente no debe citar como vigente un precio de hace semanas.
 *
 * Sin DOM ni red: solo datos. Corre como <script defer> (antes de landing.js) y como módulo
 * en Node; en los dos deja globalThis.RESPLANDOR_CARTA_RESPALDO.
 */
(() => {
  'use strict';

  const FECHA = '2026-09-03'; // día de la instantánea (AAAA-MM-DD)
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // «3 de septiembre de 2026», a mano: sin Intl ni zona horaria de por medio, así que sale
  // igual en cualquier navegador, en Node y bajo cualquier TZ.
  const fechaTexto = (fecha) => {
    const [a, m, d] = fecha.split('-').map(Number);
    return `${d} de ${MESES[m - 1]} de ${a}`;
  };

  // Mismas cuatro columnas que la vista `carta_publica`.
  const FILAS = [
    { categoria: 'Ejecutivos', nombre: 'Menú Resplandor', precio: 23000, descripcion: 'Menú del día, con sopa o frijol' },
    { categoria: 'Ejecutivos', nombre: 'Seco', precio: 20000, descripcion: 'Arroz, proteína, guarnición y ensalada (sin sopa ni frijol)' },
    { categoria: 'Ejecutivos', nombre: 'Sopa y carne', precio: 14000, descripcion: '' },
    { categoria: 'Ejecutivos', nombre: 'Sancocho trifásico', precio: 20000, descripcion: '' },
    { categoria: 'Bowls', nombre: 'Bowl criollo', precio: 17000, descripcion: 'Arroz, chicharrón, guacamole, maicitos y plátano maduro en trocitos' },
    { categoria: 'Bowls', nombre: 'Bowl mixto', precio: 17000, descripcion: 'Pasta corta sobre mix de lechugas, pollo y carne desmechados, y moneditas de plátano verde' },
    { categoria: 'Bowls', nombre: 'Bowl Resplandor', precio: 17000, descripcion: 'Arroz, pollo agridulce, vegetales salteados y papa con mayonesa' },
    { categoria: 'Bowls', nombre: 'Arma tu bowl', precio: 17000, descripcion: 'Base: arroz, pasta, lechuga o frijol. Proteína: pollo desmechado, carne molida, carne desmechada, atún o huevo cocido. Vegetales: pico de gallo, tomate, zanahoria, pepino o zucchini. Guarnición: plátano maduro, papa cocinada, chips de plátano o yuca frita.' },
    { categoria: 'Entradas', nombre: 'Arepitas montadas', precio: 17000, descripcion: '3 uds: guacamole/chorizo, hogao/carne o morcilla/limón' },
    { categoria: 'Entradas', nombre: 'Patacón al estilo mexicano', precio: 20000, descripcion: '3 uds con carne al pastor, guacamole, sour cream y nachos' },
    { categoria: 'Entradas', nombre: 'Empanadas operadas', precio: 23000, descripcion: '3 uds con proteína a elección, queso mozzarella, plátano y salsa' },
    { categoria: 'Entradas', nombre: 'Ceviche de chicharrón', precio: 27000, descripcion: 'Ceviche de mango en chicharrón con chips de plátano' },
    { categoria: 'Entradas', nombre: 'Papas Resplandor', precio: 30000, descripcion: 'Papas a la francesa, chorizo, pollo, maicitos, queso y dip de tocineta' },
    { categoria: 'Platos Fuertes', nombre: 'Menú infantil', precio: 33000, descripcion: '2 opciones (cerdo o nuggets), papas, arepitas, jugo y helado' },
    { categoria: 'Platos Fuertes', nombre: 'Hamburguesa Resplandor', precio: 35000, descripcion: 'Pan ajonjolí, 150 g de carne, dip de tocineta, puerro, queso cheddar y vegetales' },
    { categoria: 'Platos Fuertes', nombre: 'Ensalada con proteína', precio: 35000, descripcion: 'Pollo, julianas de solomo o cañón en salsa de maracuyá' },
    { categoria: 'Platos Fuertes', nombre: 'Filete de pechuga', precio: 44000, descripcion: 'Dorado en BBQ y finas hierbas, papas a la francesa y ensalada' },
    { categoria: 'Platos Fuertes', nombre: 'Solomo salteado', precio: 53000, descripcion: 'Lomo de res con vegetales sobre arroz y chips de plátano' },
    { categoria: 'Platos Fuertes', nombre: 'Bandeja paisa Resplandor', precio: 54000, descripcion: 'Frijoles, arroz, plátano, chorizo, huevo, aguacate, arepa, morcilla, chicharrón, carne molida y hogao' },
    { categoria: 'Platos Fuertes', nombre: 'Churrasco (250 g)', precio: 59000, descripcion: 'Con papa cocida en salsa de cilantro y ensalada' },
    { categoria: 'Platos Fuertes', nombre: 'Punta de anca (250 g)', precio: 63000, descripcion: 'Madurada, con papas a la francesa, ensalada y salsa' },
    { categoria: 'Platos Fuertes', nombre: 'Salmón gratinado', precio: 70000, descripcion: 'Bañado en 3 quesos, puré de papa criolla y vegetales o ensalada' },
    { categoria: 'Platos Fuertes', nombre: 'Picada Resplandor', precio: 115000, descripcion: 'Para 4-6 personas: carnes, chorizo, morcilla, costilla, mazorca, arepa, papa, guacamole y salsa' },
    { categoria: 'Bebidas', nombre: 'Agua', precio: 4000, descripcion: 'Botella' },
    { categoria: 'Bebidas', nombre: 'Gaseosa', precio: 6000, descripcion: 'Coca-Cola, manzana y otras' },
    { categoria: 'Bebidas', nombre: 'Cerveza', precio: 9000, descripcion: 'Águila, Pilsen o Club Colombia' },
    { categoria: 'Bebidas', nombre: 'Corona', precio: 10500, descripcion: '' },
    { categoria: 'Bebidas', nombre: 'Jugo natural', precio: 12000, descripcion: 'Sujeto a disponibilidad' },
    { categoria: 'Bebidas', nombre: 'Soda saborizada', precio: 14000, descripcion: 'Maracuyá, frutos rojos o natural' },
    { categoria: 'Bebidas', nombre: 'Tequila Smile', precio: 28000, descripcion: 'Cóctel' },
    { categoria: 'Bebidas', nombre: 'Cantarito', precio: 28000, descripcion: 'Cóctel' },
    { categoria: 'Bebidas', nombre: 'Paloma', precio: 30000, descripcion: 'Cóctel' },
    { categoria: 'Bebidas', nombre: 'Margarita', precio: 30000, descripcion: 'Cóctel' },
    { categoria: 'Bebidas', nombre: 'Cóctel Resplandor', precio: 35000, descripcion: 'El de la casa' },
  ].map((f) => Object.freeze(f));

  const FECHA_TEXTO = fechaTexto(FECHA);

  const RESPLANDOR_CARTA_RESPALDO = Object.freeze({
    fecha: FECHA,
    fechaTexto: FECHA_TEXTO,
    // La nota que acompaña a estos precios donde se muestren. Honesta a propósito: dice de
    // qué día son y manda a confirmar, sin fingir que es la carta de hoy.
    nota: `Precios del ${FECHA_TEXTO}; confírmalos al reservar.`,
    filas: Object.freeze(FILAS),
  });

  globalThis.RESPLANDOR_CARTA_RESPALDO = RESPLANDOR_CARTA_RESPALDO;
  if (typeof module !== 'undefined' && module.exports) module.exports = RESPLANDOR_CARTA_RESPALDO;
})();
