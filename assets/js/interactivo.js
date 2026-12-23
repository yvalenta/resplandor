/* Resplandor Restaurante: lo interactivo de la landing y la regla del día de la carta. Sin librerías.
   Todo parte del HTML que ya existe: si este archivo o la carta en vivo fallan, la página queda como estaba. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const ABRE = 420, FIN_DES = 660, ALM = 720, CIERRA = 1020; // minutos: desayuno 7 a 11, almuerzo 12 a 5
  const bogota = () => new Date(Date.now() - 5 * 3600e3);
  const ahora = () => { const d = bogota(); return d.getUTCHours() * 60 + d.getUTCMinutes(); };
  const estado = (m) => (m < ABRE ? 'antes' : m < FIN_DES ? 'desayuno' : m < ALM ? 'cambio' : m < CIERRA ? 'almuerzo' : 'cerrado');
  const TITULO = {
    antes: 'Hoy abrimos a las 7, con desayuno', desayuno: 'Hay desayuno hasta las 11', cambio: 'El almuerzo sale a las 12',
    almuerzo: 'Hay almuerzo hasta las 5', cerrado: 'Mañana abrimos a las 7, con desayuno',
  };
  const hora = (min) => {
    const m = ((Math.round(min) % 1440) + 1440) % 1440, h = Math.floor(m / 60);
    return `${h % 12 || 12}:${String(m % 60).padStart(2, '0')} ${h < 12 ? 'a. m.' : 'p. m.'}`;
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const valor = (f) => (f.precio ? '$ ' + String(f.precio).replace(/\B(?=(\d{3})+$)/g, '.') : f.etiqueta || '');
  const turno = (m) => (m < FIN_DES ? 'a' : m < ALM ? 'c' : 'b');
  const nodo = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };

  /* ── carta.html: la jornada en una regla ── */
  function regla() {
    const caja = $('[data-regla]');
    if (!caja) return;
    const pinta = () => {
      const m = ahora(), e = estado(m), d = { a: '', b: '', c: '' }, x = (t) => ((t - ABRE) / 600) * 600;
      for (let t = ABRE + 5; t < CIERRA; t += 10) d[turno(t)] += `M${x(t) - 4} 54L${x(t) + 4} 54L${x(t)} ${(34 - 22 * Math.exp(-(((t - m) / 40) ** 2))).toFixed(1)}Z`;
      const dentro = m >= ABRE && m < CIERRA;
      caja.innerHTML = `<p>${TITULO[e]}</p><svg viewBox="0 0 600 54" preserveAspectRatio="none" aria-hidden="true">${['a', 'b', 'c'].map((k) => `<path class="r-${k}" d="${d[k]}"/>`).join('')}${dentro ? `<circle class="sol" cx="${x(m)}" cy="6" r="6"/>` : ''}</svg>`;
    };
    pinta(); setInterval(pinta, 60000);
  }

  /* ── hero: el reloj de sol ── */
  function reloj(filas) {
    const caja = $('[data-reloj]');
    if (!caja) return;
    const hero = caja.closest('.hero'), h1 = $('h1', hero), lema = $('.lema', hero), lista = $('ul', hero), RI = 322, RS = 446;
    // La jornada ocupa 200° arriba y la noche 160° abajo; el mediodía queda en la cima.
    const ang = (m) => (m >= ABRE && m <= CIERRA ? -100 + (m - ABRE) / 3 : 100 + (((m - CIERRA + 1440) % 1440) / 840) * 160);
    const minDe = (g) => { const a = (((g + 100) % 360) + 360) % 360; return a <= 200 ? ABRE + a * 3 : (CIERRA + ((a - 200) / 160) * 840) % 1440; };
    const pt = (a, r) => { const t = (a * Math.PI) / 180; return `${(Math.sin(t) * r).toFixed(1)} ${(-Math.cos(t) * r).toFixed(1)}`; };
    const diente = (a, medio, r, largo) => `M${pt(a - medio, r)}L${pt(a + medio, r)}L${pt(a, r + largo)}Z`;
    const horas = Array.from({ length: 11 }, (_, i) => i + 7);
    // El aro es la franja del mural, en círculo.
    const aro = [0, 1, 2].map((k) => `<path class="g-${k}" d="${Array.from({ length: 24 }, (_, i) => (k ? diente(i * 15 + (k - 1) * 7.5, 3.5, 300, 17) : diente(i * 15 + 3.75, 3.5, 317, -17) + diente(i * 15 + 11.25, 3.5, 317, -17))).join('')}"/>`).join('');
    caja.append(nodo(`<svg viewBox="-490 -490 980 980"><circle class="pista" r="402"/><g pointer-events="none">${aro}<path class="r-c"/><path class="r-a"/><path class="r-b"/>
      <g aria-hidden="true">${horas.map((h) => { const [x, y] = pt(ang(h * 60), RS).split(' '); return `<text x="${x}" y="${y}">${h > 12 ? h - 12 : h}</text>`; }).join('')}</g><circle class="halo" r="50"/><circle class="sol" r="30"/></g>
      <circle class="agarre" r="56" tabindex="0" role="slider" aria-label="Hora del día. Mueve el sol para ver qué hay" aria-valuemin="0" aria-valuemax="1439"/></svg>`));
    const linea = nodo('<p class="reloj-hora"><span></span><button type="button" hidden>Volver a ahora</button></p>'), volver = $('button', linea);
    lema.before(linea);
    hero.classList.add('con-reloj');
    lista.className = 'reloj-lista mt-6 flex flex-col text-sm';
    lista.setAttribute('aria-label', 'Lo que hay a esta hora');
    const agarre = $('.agarre', caja), textos = $$('text', caja);

    const FOTO = {
      desayuno: 'assets/img/reloj/desayuno.webp', cambio: 'assets/img/reloj/mesa.webp',
      bowl: 'img/referencias/platos/bowl-cerdo-mango-fondo-oscuro-960.webp', jugos: 'img/referencias/bebidas/jugos-vasos-de-barro-splash-960.webp',
      noche: 'img/referencias/salon/mural-mujer-indigena-salon-960.webp',
    };
    const LISTA = {
      almuerzo: ['Menú Resplandor', 'Sopa y carne', 'Bowl Resplandor'], bowl: ['Ceviche de chicharrón', 'Patacón al estilo mexicano', 'Papas Resplandor'],
      jugos: ['Jugo natural', 'Soda saborizada', 'Hamburguesa Resplandor'],
    };
    LISTA.cambio = LISTA.almuerzo;
    const escenaDe = (e, m) => (e === 'desayuno' || e === 'cambio' ? e : e !== 'almuerzo' ? 'noche' : m < 810 ? 'almuerzo' : m < 930 ? 'bowl' : 'jugos');
    const pide = (k) => {
      if (!$(`[data-e="${k}"]`, caja)) $('svg', caja).before(nodo(`<img class="reloj-escena" data-e="${k}" src="${FOTO[k]}" alt=""${k === 'noche' ? ' style="object-position:50% 34%;object-fit:cover"' : ''}>`));
    };
    // La luz del día sobre el telón: [minuto, color, fuerza].
    const LUZ = [[0, 'turquesa', 10], [400, 'turquesa', 10], [430, 'maiz', 44], [600, 'maiz', 34], [720, 'turquesa', 46], [860, 'turquesa', 42], [970, 'letrero', 44], [1015, 'naranja', 48], [1050, 'turquesa', 10], [1440, 'turquesa', 10]];
    let min = ahora(), movido = false, antE = '', antS = '';

    function pinta() {
      const A = ang(min), e = estado(min), d = { a: '', b: '', c: '' };
      const lejos = (a) => { const x = Math.abs(a - A) % 360; return Math.min(x, 360 - x); };
      for (let m = ABRE + 5; m < CIERRA; m += 10) { const a = ang(m); d[turno(m)] += diente(a, 1.5, RI, 52 + 34 * Math.exp(-((lejos(a) / 21) ** 2))); }
      for (let i = 1; i < 24; i++) { const a = 100 + (i * 160) / 24; d.c += diente(a, 1.5, RI, 22 + 60 * Math.exp(-((lejos(a) / 18) ** 2))); }
      for (const k in d) $('.r-' + k, caja).setAttribute('d', d[k]);
      const [x, y] = pt(A, RS).split(' ');
      for (const c of $$('.halo, .sol, .agarre', caja)) { c.setAttribute('cx', x); c.setAttribute('cy', y); }
      textos.forEach((t, i) => { t.style.opacity = lejos(ang(horas[i] * 60)) < 9 ? 0 : 1; });
      let i = 1; while (LUZ[i][0] < min) i++;
      const [ma, ca, fa] = LUZ[i - 1], [mb, cb, fb] = LUZ[i], p = (min - ma) / (mb - ma);
      hero.style.setProperty('--cielo', `color-mix(in oklab, var(--color-${ca}), var(--color-${cb}) ${(p * 100).toFixed(1)}%)`);
      hero.style.setProperty('--luz', `${(fa + (fb - fa) * p).toFixed(1)}%`);
      agarre.setAttribute('aria-valuenow', Math.round(min) % 1440);
      agarre.setAttribute('aria-valuetext', `${hora(min)} ${TITULO[e]}`);
      linea.firstChild.textContent = movido ? `A las ${hora(min)}` : `Son las ${hora(min)} en La Estrella`;
      volver.hidden = !movido;
      if (e !== antE) { lema.textContent = TITULO[e]; antE = e; }
      const s = escenaDe(e, min);
      if (s !== antS) {
        antS = s; pide(s); void caja.offsetWidth;
        for (const n of $$('.reloj-escena', caja)) n.classList.toggle('es', n.dataset.e === s);
        const l = LISTA[s] ? LISTA[s].map((n) => filas.find((f) => f.nombre === n)).filter(Boolean) : filas.filter((f) => f.categoria === 'Desayunos').sort((a, b) => a.precio - b.precio);
        lista.innerHTML = l.slice(0, 3).map((f) => `<li><span>${esc(f.nombre)}</span><b>${esc(valor(f))}</b></li>`).join('');
      }
    }
    const centra = () => {
      const a = hero.getBoundingClientRect(), b = caja.getBoundingClientRect();
      hero.style.setProperty('--luz-x', `${b.x - a.x + b.width / 2}px`); hero.style.setProperty('--luz-y', `${b.y - a.y + b.height / 2}px`);
    };
    let anima = 0;
    function viaja(meta, ms) {
      cancelAnimationFrame(anima);
      if (quieto.matches) { min = meta % 1440; pinta(); return; }
      const de = min, t0 = performance.now();
      const paso = (t) => {
        const p = Math.min(1, Math.max(0, (t - t0) / ms)), s = p < .5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
        min = (de + (meta - de) * s) % 1440; pinta();
        if (p < 1) anima = requestAnimationFrame(paso);
      };
      anima = requestAnimationFrame(paso);
    }
    const minEn = (e) => { const b = caja.getBoundingClientRect(); return minDe((Math.atan2(e.clientX - b.x - b.width / 2, b.y + b.height / 2 - e.clientY) * 180) / Math.PI); };
    const todas = () => Object.keys(FOTO).forEach(pide);
    const arrastra = (e) => { cancelAnimationFrame(anima); movido = true; min = minEn(e); pinta(); };
    agarre.addEventListener('pointerdown', (e) => { todas(); agarre.setPointerCapture(e.pointerId); arrastra(e); });
    agarre.addEventListener('pointermove', (e) => { if (agarre.hasPointerCapture(e.pointerId)) arrastra(e); });
    $('.pista', caja).addEventListener('click', (e) => { movido = true; viaja(minEn(e), 700); });
    agarre.addEventListener('keydown', (e) => {
      const p = { ArrowRight: 10, ArrowUp: 10, ArrowLeft: -10, ArrowDown: -10, PageUp: 60, PageDown: -60 }[e.key];
      if (p) min = (min + p + 1440) % 1440; else if (e.key === 'Home') min = ABRE; else if (e.key === 'End') min = CIERRA - 5; else return;
      e.preventDefault(); cancelAnimationFrame(anima); movido = true; pinta();
    });
    volver.addEventListener('click', () => { agarre.focus({ preventScroll: true }); movido = false; viaja(ahora(), 900); });
    setInterval(() => { if (!movido) { min = ahora(); pinta(); } }, 30000);
    addEventListener('resize', centra);
    pinta(); centra();
  }

  /* ── promociones: los afiches oficiales en franjas ── */
  function semana(filas) {
    const zona = $('[data-promos-zona]');
    if (!zona) return;
    const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
    const TONO = ['selva arroz', 'barro arroz', 'turquesa papel', 'maiz telon', 'telon arroz', 'letrero telon', 'pared telon'];
    const hoy = RESPLANDOR_VIVO.diaSemanaDe(new Date()) - 1;
    const promos = DIAS.map((d) => filas.find((f) => f.categoria === 'Promociones' && f.dia === d)), fotos = DIAS.map((_, i) => $(`[data-dia="${i + 1}"] picture`, zona));
    if (promos.some((p) => !p) || fotos.some((p) => !p)) return; // falta un día: se queda el carrusel
    const caja = nodo(`<div class="semana">${DIAS.map((d, i) => { const [f, t] = TONO[i].split(' '), p = promos[i]; return `<div class="dia" style="--f:var(--color-${f});--t:var(--color-${t})">
      <button type="button" aria-expanded="false" aria-controls="dia-${i}"><span>${d}</span><small>${i === hoy ? 'Hoy' : esc(valor(p).replace('$ ', '$'))}</small></button>
      <div class="dia-panel" id="dia-${i}"><div class="dia-dice"><p>${d}${i === hoy ? ', hoy' : ''}</p><p class="valor">${esc(valor(p))}</p><h3>${esc(p.nombre)}</h3><p>${esc(p.descripcion)}</p></div></div></div>`; }).join('')}</div>`);
    const dias = $$('.dia', caja);
    dias.forEach((n, i) => {
      const p = fotos[i].cloneNode(true);
      for (const x of $$('[sizes]', p)) x.sizes = '(min-width: 1024px) 461px, 100vw';
      $('.dia-panel', n).prepend(p);
      $('button', n).addEventListener('click', () => abre(i));
      n.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && innerWidth > 1023) abre(i); });
    });
    const abre = (k) => dias.forEach((n, i) => { n.classList.toggle('abierto', i === k); $('button', n).setAttribute('aria-expanded', i === k); });
    const mide = () => caja.style.setProperty('--ancho', `${(caja.clientWidth * 13) / 19}px`);
    zona.before(caja); zona.hidden = true;
    caja.after(nodo('<p class="mt-4"><a href="carta.html#promociones" class="btn btn-linea">Ver en la carta <svg class="icono" aria-hidden="true"><use href="#i-chevron-right" /></svg></a></p>'));
    const intro = $('#promos-titulo').nextElementSibling;
    intro.textContent = 'Cada día trae una promoción diferente. La de hoy está abierta; elige otro día para verla.';
    abre(hoy); mide(); addEventListener('resize', mide);
  }

  /* ── arma tu bowl: las opciones salen de la descripción del plato en la carta ── */
  const CON_FOTO = 'arroz pasta lechuga frijol pollo-desmechado carne-molida carne-desmechada atun huevo-cocido pico-de-gallo tomate zanahoria pepino zucchini platano-maduro papa-cocinada chips-de-platano yuca-frita'.split(' ');
  const archivo = (s) => s.toLowerCase().normalize('NFD').replace(/[^a-z ]/g, '').trim().replace(/ +/g, '-');
  function bowl(filas) {
    const sec = $('#arma-tu-bowl'), f = filas.find((x) => x.nombre === 'Arma tu bowl');
    if (!sec || !f) return;
    const grupos = f.descripcion.split('.').map((x) => x.trim()).filter((x) => x.includes(':')).map((x) => {
      const [n, r] = x.split(':');
      return [n.trim(), r.split(/,| o /).map((v) => v.trim()).filter(Boolean)];
    });
    if (grupos.length !== 4) return; // el bowl dibujado tiene cuatro cuartos
    const elegido = {};
    // Las pestañas solo se ven en el celular y la tableta: un grupo a la vez, para que el bowl no salga de la pantalla.
    $('[data-grupos]', sec).innerHTML = `<div class="bowl-pasos">${grupos.map(([n], i) => `<button type="button" aria-expanded="false" aria-controls="bowl-g${i}"><b>${esc(n)}</b> <span></span></button>`).join('')}</div>` + grupos.map(([n, op], i) => `<fieldset class="bowl-grupo" id="bowl-g${i}"><legend>${esc(n)}</legend><div class="fichas">${op.map((o, j) =>
      `<label class="ficha"><input type="radio" name="bowl-${i}" value="${esc(o)}"${j ? '' : ' checked'}><span>${esc(o[0].toUpperCase() + o.slice(1))}</span></label>`).join('')}</div></fieldset>`).join('');
    $('[data-precio]', sec).textContent = valor(f);
    $('[data-nota]', sec).textContent = f.etiqueta || '';
    const plato = $('.bowl-plato', sec), cuartos = $$('.bowl-cuarto', sec), pasos = $$('.bowl-pasos button', sec), cajas = $$('.bowl-grupo', sec);
    const abre = (k) => cajas.forEach((c, i) => { c.classList.toggle('abierto', i === k); pasos[i].setAttribute('aria-expanded', i === k); });
    const pon = (i, cae) => {
      const v = $(`[name="bowl-${i}"]:checked`, sec).value, a = archivo(v);
      elegido[grupos[i][0]] = v;
      $('span', pasos[i]).textContent = v[0].toUpperCase() + v.slice(1);
      cuartos[i].innerHTML = CON_FOTO.includes(a) ? `<img src="assets/img/bowl/${a}.webp" alt="" loading="lazy"${cae ? ' class="cae"' : ''}>` : '';
      plato.setAttribute('aria-label', 'Tu bowl: ' + Object.values(elegido).join(', '));
      $('[data-pedir]', sec).href = RESPLANDOR_SOLICITUD.enlaceWhatsApp(`¡Hola, Resplandor! Quiero un bowl así:\n${Object.entries(elegido).map(([k, x]) => `${k}: ${x}`).join('\n')}`);
    };
    grupos.forEach((_, i) => { pon(i); $$(`[name="bowl-${i}"]`, sec).forEach((n) => n.addEventListener('change', () => {
      pon(i, true);
      if (pasos[i].offsetParent) plato.scrollIntoView({ block: 'nearest', behavior: quieto.matches ? 'auto' : 'smooth' });
    })); });
    pasos.forEach((b, i) => b.addEventListener('click', () => abre(i)));
    // Tocar un cuarto del bowl abre su grupo; con teclado se llega por las pestañas.
    plato.addEventListener('click', (e) => {
      const r = plato.getBoundingClientRect(), der = e.clientX > r.x + r.width / 2, aba = e.clientY > r.y + r.height / 2;
      abre(aba ? (der ? 2 : 3) : der ? 1 : 0);
    });
    abre(0);
    // Al acercarse a la sección se piden los demás ingredientes, para que el cambio sea inmediato.
    new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); CON_FOTO.forEach((a) => { new Image().src = `assets/img/bowl/${a}.webp`; }); } }, { rootMargin: '200px' }).observe(sec);
    sec.hidden = false;
    $$('[data-enlace-bowl]').forEach((a) => { a.hidden = false; });
  }

  /* ── celebraciones: cuántas sillas del salón ── */
  function sillas() {
    const caja = $('[data-sillas]');
    if (!caja) return;
    const max = RESPLANDOR.capacidad, desde = RESPLANDOR.minimoPersonasEvento;
    caja.innerHTML = `<div class="sillas" aria-hidden="true">${'<svg viewBox="0 0 40 64"><ellipse cx="20" cy="19" rx="14" ry="17"/><path d="M7 38h26l3 6H4zM7 44v18M33 44v18"/></svg>'.repeat(max)}</div>
      <div><p class="sillas-n"><span></span><small>personas</small></p><input type="range" min="${desde}" max="${max}" value="20" aria-label="Cuántas personas van a la celebración"><p class="text-sm">Elige cuántos son y cotiza el plan: el número ya va puesto.</p></div>`;
    caja.hidden = false;
    const n = $('input', caja), pinta = () => { $('.sillas-n span', caja).textContent = n.value; $$('.sillas svg', caja).forEach((s, i) => s.classList.toggle('va', i < +n.value)); };
    n.addEventListener('input', pinta); pinta();
    caja.closest('section').addEventListener('click', (e) => { // después del @click que abre el formulario
      if (!e.target.closest('button')) return;
      const s = globalThis.Alpine?.store('solicitud');
      if (s && RESPLANDOR_SOLICITUD.minimoPersonasPara(s.datos.tipo) > 1) s.datos.personas = n.value;
    });
  }

  async function iniciar() {
    regla(); sillas();
    if (!$('[data-reloj]')) return;
    try {
      const filas = await RESPLANDOR_VIVO.leerCarta({ timeoutMs: 5000 });
      if (filas.length < 10) return;
      reloj(filas); semana(filas); bowl(filas);
    } catch { /* sin carta en vivo: quedan la foto, el carrusel y los textos de siempre */ }
  }
  iniciar();
})();
