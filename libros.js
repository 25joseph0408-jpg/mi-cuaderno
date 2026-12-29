'use strict';
const PW = 1000, PH = 1414;
const COVERS = ['#1f4d43', '#243a73', '#7a2638', '#9a6b12', '#4c3a6e', '#2f3440'];
const PAPERS = [['liso', 'Liso'], ['rayado', 'Rayado'], ['cuadros', 'Cuadriculado'], ['puntos', 'Punteado'], ['cornell', 'Cornell'], ['ingenieria', 'Ingeniería'], ['isometrico', 'Isométrico'], ['pentagrama', 'Pentagrama']];
const INKS = ['#1b2233', '#2747c7', '#c93a52', '#1d7a4c', '#7a3fc0'];
const MARKS = ['#ffd447', '#7ee08a', '#7cc8ff', '#ff9ec4'];

/* ---------- dibujo ---------- */
function drawPaper(c, type) {
  c.fillStyle = type === 'ingenieria' ? '#f3f8ea' : '#fdfdfb'; c.fillRect(0, 0, PW, PH);
  const line = (x1, y1, x2, y2, col, w = 1) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
  if (type === 'rayado') { for (let y = 127; y < PH - 70; y += 40) line(0, y, PW, y, '#c9d6ea'); line(90, 0, 90, PH, '#e7a3ad'); }
  if (type === 'cuadros') { for (let x = 20; x < PW; x += 40) line(x, 0, x, PH, '#d5dfee'); for (let y = 7; y < PH; y += 40) line(0, y, PW, y, '#d5dfee'); }
  if (type === 'ingenieria') {
    for (let x = 90, i = 0; x <= 970; x += 20, i++) line(x, 120, x, 1360, i % 5 ? '#d3e4c4' : '#a9cb93');
    for (let y = 120, i = 0; y <= 1360; y += 20, i++) line(90, y, 970, y, i % 5 ? '#d3e4c4' : '#a9cb93');
    line(90, 0, 90, PH, '#8bb574', 2); line(0, 120, PW, 120, '#8bb574', 2);
  }
  if (type === 'puntos') { c.fillStyle = '#aab4c6'; for (let x = 40; x < PW; x += 40) for (let y = 47; y < PH; y += 40) c.fillRect(x - 1.5, y - 1.5, 3, 3); }
  if (type === 'cornell') { for (let y = 167; y < 1127; y += 40) line(280, y, PW, y, '#d5ddea'); line(0, 127, PW, 127, '#d98d98', 2); line(280, 127, 280, 1127, '#d98d98', 2); line(0, 1127, PW, 1127, '#d98d98', 2); }
  if (type === 'isometrico') {
    const s = 40, t = Math.tan(Math.PI / 6);
    for (let y = -PW; y < PH + PW; y += s) { line(0, y, PW, y + PW * t, '#dbe2ee'); line(0, y, PW, y - PW * t, '#dbe2ee'); }
    for (let x = 0; x < PW; x += s / 2 / t) line(x, 0, x, PH, '#dbe2ee');
  }
  if (type === 'pentagrama') for (let y = 140; y < PH - 120; y += 140) for (let i = 0; i < 5; i++) line(70, y + i * 16, PW - 70, y + i * 16, '#8d97ab');
}

/* trazo: {k:'pen'|'pencil'|'hl'|'line'|'rect'|'ellipse'|'arrow', c, w, p:[x,y,presión0-99,…]} */
function drawStroke(c, s) {
  const p = s.p; if (!p.length) return;
  c.save();
  c.strokeStyle = c.fillStyle = s.c; c.lineCap = c.lineJoin = 'round'; c.lineWidth = s.w;
  if (s.k === 'hl') { c.globalAlpha = .4; c.globalCompositeOperation = 'multiply'; c.lineCap = 'butt'; }
  if (s.k === 'pencil') c.globalAlpha = .72;
  if (s.k === 'line' || s.k === 'arrow' || s.k === 'rect' || s.k === 'ellipse') {
    const [x1, y1] = p, x2 = p[p.length - 3], y2 = p[p.length - 2];
    c.beginPath();
    if (s.k === 'rect') c.rect(x1, y1, x2 - x1, y2 - y1);
    else if (s.k === 'ellipse') c.ellipse((x1 + x2) / 2, (y1 + y2) / 2, Math.abs(x2 - x1) / 2, Math.abs(y2 - y1) / 2, 0, 0, 7);
    else {
      c.moveTo(x1, y1); c.lineTo(x2, y2);
      if (s.k === 'arrow') { const a = Math.atan2(y2 - y1, x2 - x1), l = 14 + s.w * 2; for (const d of [-.45, .45]) { c.moveTo(x2, y2); c.lineTo(x2 - l * Math.cos(a + d), y2 - l * Math.sin(a + d)); } }
    }
    c.stroke();
  } else if (p.length === 3) { c.beginPath(); c.arc(p[0], p[1], s.w / 2, 0, 7); c.fill(); }
  else if (s.k === 'pen') {                        // grosor según presión
    let px = p[0], py = p[1];
    for (let i = 3; i < p.length; i += 3) {
      const last = i + 3 >= p.length, mx = last ? p[i] : (p[i] + p[i + 3]) / 2, my = last ? p[i + 1] : (p[i + 1] + p[i + 4]) / 2;
      c.lineWidth = s.w * (.45 + p[i + 2] / 90);
      c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(p[i], p[i + 1], mx, my); c.stroke(); px = mx; py = my;
    }
  } else {                                        // un solo recorrido: sin puntos oscuros
    c.beginPath(); c.moveTo(p[0], p[1]);
    for (let i = 3; i < p.length - 3; i += 3) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 3]) / 2, (p[i + 1] + p[i + 4]) / 2);
    c.lineTo(p[p.length - 3], p[p.length - 2]); c.stroke();
  }
  c.restore();
}
/* puntos de muestreo para borrar y seleccionar */
function outline(s) {
  const p = s.p, x1 = p[0], y1 = p[1], x2 = p[p.length - 3], y2 = p[p.length - 2], out = [];
  const seg = (a, b, c, d) => { const n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / 8)); for (let i = 0; i <= n; i++) out.push([a + (c - a) * i / n, b + (d - b) * i / n]); };
  if (s.k === 'rect') { seg(x1, y1, x2, y1); seg(x2, y1, x2, y2); seg(x2, y2, x1, y2); seg(x1, y2, x1, y1); }
  else if (s.k === 'ellipse') { for (let a = 0; a < 6.3; a += .08) out.push([(x1 + x2) / 2 + Math.cos(a) * Math.abs(x2 - x1) / 2, (y1 + y2) / 2 + Math.sin(a) * Math.abs(y2 - y1) / 2]); }
  else if (s.k === 'line' || s.k === 'arrow') seg(x1, y1, x2, y2);
  else { if (p.length === 3) out.push([x1, y1]); for (let i = 3; i < p.length; i += 3) seg(p[i - 3], p[i - 2], p[i], p[i + 1]); }
  return out;
}
const center = im => [im.x + im.w / 2, im.y + im.h / 2];
function corners(im) {
  const a = (im.r || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), [cx, cy] = center(im);
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const x = i * im.w / 2, y = j * im.h / 2; return [cx + x * c - y * s, cy + x * s + y * c]; });
}
const imgCss = im => `left:${im.x}px;top:${im.y}px;width:${im.w}px;height:${im.h}px;transform:rotate(${im.r || 0}deg);--r:${im.r || 0}deg`;
function inPoly(x, y, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}
function wrapText(c, text, max) {
  const out = [];
  for (const par of text.split('\n')) {
    let l = '';
    for (const w of par.split(' ')) { const t = l ? l + ' ' + w : w; if (c.measureText(t).width > max && l) { out.push(l); l = w; } else l = t; }
    out.push(l);
  }
  return out;
}
const loadImg = src => new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/* página completa como imagen (miniaturas y exportación) */
async function renderPage(pg, scale) {
  const cv = document.createElement('canvas'); cv.width = PW * scale; cv.height = PH * scale;
  const c = cv.getContext('2d'); c.scale(scale, scale);
  drawPaper(c, pg.paper);
  for (const im of pg.images || []) { const img = await loadImg(im.src); if (!img) continue; c.save(); c.translate(...center(im)); c.rotate((im.r || 0) * Math.PI / 180); c.drawImage(img, -im.w / 2, -im.h / 2, im.w, im.h); c.restore(); }
  c.fillStyle = '#1b2233'; c.font = '24px Newsreader, Georgia, serif'; c.textBaseline = 'alphabetic';
  wrapText(c, pg.text || '', 826).forEach((l, i) => c.fillText(l, 110, 87 + 28 + i * 40));
  if (pg.date) { c.fillStyle = '#5d667b'; c.font = 'italic 25px Newsreader, Georgia, serif'; c.fillText(pg.date, 110, 62); }
  (pg.strokes || []).forEach(s => drawStroke(c, s));
  return cv;
}

/* ---------- estantería ---------- */
const pagesOf = id => Store.all('page').filter(p => p.book === id).sort((a, b) => a.order - b.order || a.created - b.created);

function newPage(book, order) {
  const d = new Date();
  return Store.put('page', { book: book.id, order, paper: book.paper, created: d.getTime(), text: '', strokes: [], images: [],
    date: book.kind === 'diario' ? cap(fmtDate(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })) : '' });
}

function editBook(b) {
  const isNew = !b;
  b = b ? { ...b } : { kind: 'diario', name: '', color: COVERS[0], paper: 'rayado' };
  const name = h('input', { value: b.name, placeholder: 'Mi diario, Termodinámica…', maxlength: '50' });
  const paper = h('select', {}, PAPERS.map(([v, t]) => h('option', { value: v, selected: v === b.paper }, t)));
  const kind = h('select', { onchange: () => { paper.value = kind.value === 'diario' ? 'rayado' : 'cuadros'; } },
    h('option', { value: 'diario', selected: b.kind === 'diario' }, 'Diario (para escribir con teclado)'),
    h('option', { value: 'cuaderno', selected: b.kind === 'cuaderno' }, 'Cuaderno de apuntes (para lápiz digital)'));
  const sw = h('div', { class: 'swatches' }, COVERS.map(c => h('button', { type: 'button', class: 'sw', style: '--c:' + c, 'aria-label': 'Color de tapa', 'aria-pressed': String(c === b.color),
    onclick: e => { b.color = c; $$('.sw', sw).forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); } })));
  const actions = [];
  if (!isNew) actions.push({ text: 'Borrar libro', cls: 'danger', run: () => ask('Borrar libro', `Se borrará «${b.name}» con todas sus páginas. No se puede deshacer.`, 'Borrar', () => { pagesOf(b.id).forEach(p => Store.del('page', p.id)); Store.del('book', b.id); App.render(true); }) });
  actions.push({ text: isNew ? 'Crear' : 'Guardar', cls: 'primary', run: () => {
    const book = Store.put('book', { ...b, name: name.value.trim() || (kind.value === 'diario' ? 'Mi diario' : 'Apuntes'), kind: kind.value, paper: paper.value, created: b.created || Date.now() });
    if (isNew) { newPage(book, 1); Libros.open(book.id); } else App.render(true);
  } });
  dialog(isNew ? 'Nuevo libro' : 'Editar libro', h('div', { style: 'display:grid;gap:12px' }, field('Nombre', name), field('Tipo', kind), field('Hoja para las páginas nuevas', paper), h('div', {}, 'Tapa'), sw), actions);
}

App.views.libros = () => {
  const books = Store.all('book').sort((a, b) => a.created - b.created);
  return h('div', { class: 'view' }, head('Libros', 'Tus diarios y cuadernos.', btn('Nuevo libro', () => editBook(), 'primary', 'mas')),
    books.length ? h('div', { class: 'shelves' }, books.map(b => {
      const n = pagesOf(b.id).length;
      return h('div', { class: 'slot' },
        h('div', { class: 'stand' }, h('button', { type: 'button', class: 'book ' + b.kind, style: `--c:${b.color};--t:${Math.min(20, 6 + n)}px;z-index:0`, 'aria-label': 'Abrir ' + b.name, onclick: () => Libros.open(b.id) },
          h('span', { class: 'label' }, b.name), b.kind === 'diario' && h('span', { class: 'band' }), h('span', { class: 'kind' }, b.kind === 'diario' ? 'Diario' : 'Cuaderno'))),
        h('div', { class: 'meta' }, `${n} ${n === 1 ? 'página' : 'páginas'}`, ib('editar', 'Editar ' + b.name, () => editBook(b))));
    })) : h('div', { class: 'panel' }, h('p', {}, 'Tu estantería está vacía.'), h('p', { class: 'soft', style: 'margin:4px 0 12px' }, 'Crea un diario para escribir o un cuaderno para tomar apuntes a mano.'), btn('Crear el primer libro', () => editBook(), 'primary')), Visor.library(p => Libros.withPdf(p)));
};

/* ---------- editor ---------- */
const Libros = (() => {
  const E = { book: null, idx: 0, mode: 'type', tool: 'pen', shape: 'line', color: INKS[0], hl: MARKS[0], size: 1, zoom: 1, two: false, penOnly: false, pdf: false, side: 'nb' };
  const SIZES = { pen: [2.4, 4, 7], pencil: [2, 3, 5], hl: [18, 30, 46], shape: [2.5, 4, 7], eraser: [12, 24, 48] };
  const undo = new Map(), redo = new Map(), dirtyPages = new Map();
  let root, work, nb, vp, spread, views = [], saveT = 0, scale = 1, sel = null, lastPen = false;
  const pointers = new Map();
  let gesture = null, drawing = null;

  const pages = () => pagesOf(E.book.id);
  const draft = p => dirtyPages.get(p.id) || structuredClone(p);
  function touch(pg) { dirtyPages.set(pg.id, pg); clearTimeout(saveT); saveT = setTimeout(save, 700); }
  function save() { clearTimeout(saveT); for (const p of dirtyPages.values()) Store.put('page', p); dirtyPages.clear(); }
  function snapshot(pg) {
    const u = undo.get(pg.id) || []; u.push({ s: pg.strokes.slice(), i: pg.images.slice(), p: pg.paper });
    if (u.length > 60) u.shift(); undo.set(pg.id, u); redo.set(pg.id, []);
  }
  function history_(from, to) {
    const v = views.find(v => from.get(v.pg.id)?.length && v === active()) || views.find(v => from.get(v.pg.id)?.length);
    if (!v) return;
    const st = from.get(v.pg.id).pop(), t = to.get(v.pg.id) || [];
    t.push({ s: v.pg.strokes.slice(), i: v.pg.images.slice(), p: v.pg.paper }); to.set(v.pg.id, t);
    v.pg.strokes = st.s; v.pg.images = st.i; v.pg.paper = st.p; sel = null; touch(v.pg); paintPaper(v); paint(v); placeImages(v); refreshBar();
  }
  let act = 0;
  const active = () => views[act] || views[0];
  const narrow = () => E.mode === 'type' && innerWidth < 640;
  /* mide el texto con las medidas reales de la hoja, también en el celular */
  let meter;
  function overflows(text) {
    if (!meter) { meter = h('textarea', { class: 'meter', tabindex: '-1', 'aria-hidden': 'true' }); document.body.append(meter); }
    meter.value = text;
    return meter.scrollHeight > meter.clientHeight + 4;
  }

  function open(bookId, pageId, pdfId) {
    E.book = Store.get('book', bookId); if (!E.book) return;
    let list = pages(); if (!list.length) list = [newPage(E.book, 1)];
    const found = list.findIndex(p => p.id === pageId);
    E.idx = found >= 0 ? found : list.length - 1;
    E.mode = E.book.kind === 'diario' ? 'type' : 'draw';
    E.zoom = 1; E.two = E.mode === 'type' && innerWidth > 1100;
    root = $('#editor'); root.hidden = false; $('#app').inert = true;
    E.pdf = false; E.side = 'nb'; Visor.reset(); root.replaceChildren(); work = null;
    build();
    if (pdfId) showPdf(true, { pdf: pdfId });
  }
  function close() { save(); views = []; Visor.reset(); work = null; root.hidden = true; root.replaceChildren(); $('#app').inert = false; E.book = null; App.render(true); }

  /* ---- PDF junto al cuaderno ---- */
  const link = id => { const p = Store.get('pdf', id); if (p) Store.put('pdf', { ...p, book: E.book.id, used: Date.now() }); };
  function setSide(side) { E.side = side; work.dataset.side = side; layout(); if (side === 'pdf') Visor.render(); }
  function showPdf(on, target) {
    E.pdf = on;
    if (!on) { Visor.cancelCrop(); $('.pdfpane', work)?.remove(); $('.split', work)?.remove(); E.side = 'nb'; work.dataset.side = 'nb'; build(); return; }
    if (!$('.pdfpane', work)) work.prepend(Visor.mount({ onCrop: addCrop, onClose: () => showPdf(false), onSwitch: () => setSide('nb') }), splitter());
    E.side = work.dataset.side = 'pdf'; build(); Visor.render();
    const last = Store.all('pdf').filter(p => p.book === E.book.id).sort((a, b) => b.used - a.used)[0];
    if (target) { link(target.pdf); Visor.show(target.pdf, target.page, target.area); }
    else if (!Visor.current && last) Visor.show(last.id);
    else Visor.render();
  }
  function splitter() {
    const el = h('div', { class: 'split', role: 'separator', tabindex: '0', 'aria-label': 'Ajustar el tamaño del PDF y del cuaderno', 'aria-orientation': 'vertical' });
    let pct = +localGet('split') || 50;
    const apply = v => { pct = clamp(v, 25, 75); work.style.setProperty('--split', pct + '%'); };
    const done = () => { localSet('split', Math.round(pct)); layout(); Visor.render(); };
    apply(pct);
    el.onpointerdown = e => {
      e.preventDefault(); el.setPointerCapture(e.pointerId);
      el.onpointermove = m => { const r = work.getBoundingClientRect(); apply((m.clientX - r.left) / r.width * 100); };
      el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null; done(); };
    };
    el.onkeydown = e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); apply(pct + (e.key === 'ArrowLeft' ? -3 : 3)); done(); } };
    return el;
  }
  /* altura ocupada en la hoja, para no tapar lo ya escrito */
  function usedHeight(v) {
    const pg = v.pg;
    let y = pg.images.length ? Math.max(0, bounds([], pg.images)[3]) : 0;
    if (pg.strokes.length) y = Math.max(y, bounds(pg.strokes)[3]);
    if (pg.text?.trim()) { const c = v.bg.getContext('2d'); c.save(); c.font = '24px Newsreader, Georgia, serif'; y = Math.max(y, 87 + wrapText(c, pg.text.trimEnd(), 826).length * 40); c.restore(); }
    return y;
  }
  function addCrop(crop) {
    if (E.mode !== 'draw') { E.mode = 'draw'; E.two = false; build(); }
    if (E.tool === 'move' || E.tool === 'lazo') { E.tool = 'pen'; sel = null; root.classList.remove('move-img'); }
    link(crop.from.pdf);
    setSide('nb'); refreshBar();
    const v = active(), k = Math.min(1, 1100 / crop.h), w = crop.w * k, ht = crop.h * k;
    const used = usedHeight(v), want = used ? used + 30 : 110, y = clamp(want, 40, Math.max(40, PH - ht - 40));
    snapshot(v.pg);
    v.pg.images = [...v.pg.images, { id: uid(), src: crop.src, x: (PW - w) / 2, y, w, h: ht, from: crop.from }];
    touch(v.pg); placeImages(v);
    vp.scrollTop = Math.max(0, y * scale - 40);
    toast(y < want ? 'La hoja estaba llena: el recorte quedó encima. Muévelo o usa «Página nueva».' : 'Recorte añadido. Ya puedes escribir.', 3500);
  }

  const toggle = (name, label, on, run) => ib(name, label, run, { 'aria-pressed': String(on) });
  function toolbar() {
    const bar = h('div', { class: 'bar main', role: 'toolbar', 'aria-label': 'Herramientas' });
    const set = o => { Object.assign(E, o); sel = null; markSel(); refreshBar(); views.forEach(paint); root.classList.toggle('move-img', E.tool === 'move'); };
    bar.append(ib('atras', 'Volver a la estantería', close), h('span', { class: 'title' }, E.book.name),
      btn('PDF', () => { if (!E.pdf) showPdf(true); else if (E.side === 'nb' && innerWidth <= 800) setSide('pdf'); else showPdf(false); }, E.pdf ? 'primary' : '', 'pdf'),
      h('div', { class: 'seg' }, [['type', 'teclado', 'Teclado'], ['draw', 'pluma', 'Lápiz']].map(([m, ic, t]) =>
        h('button', { type: 'button', 'aria-pressed': String(E.mode === m), onclick: () => { E.mode = m; sel = null; if (m === 'draw') E.two = false; build(); } }, icon(ic), t))),
      h('span', { class: 'sep' }));
    if (E.mode === 'draw') {
      bar.append(...[['pen', 'pluma', 'Pluma (sensible a la presión)'], ['pencil', 'lapiz', 'Lápiz'], ['hl', 'resaltador', 'Resaltador'], ['eraser', 'borrador', 'Borrador de trazos'], ['lazo', 'lazo', 'Lazo: selecciona trazos e imágenes'], ['shape', 'forma', 'Formas'], ['move', 'imagen', 'Mover y redimensionar imágenes']]
        .map(([t, ic, l]) => toggle(ic, l, E.tool === t, () => set({ tool: t }))));
      if (E.tool === 'shape') bar.append(h('span', { class: 'sep' }), ...[['line', 'linea', 'Recta'], ['arrow', 'flecha', 'Flecha'], ['rect', 'rect', 'Rectángulo'], ['ellipse', 'elipse', 'Elipse']]
        .map(([k, ic, l]) => toggle(ic, l, E.shape === k, () => set({ shape: k }))));
      if (!['eraser', 'lazo', 'move'].includes(E.tool)) {
        const isHl = E.tool === 'hl', cur = isHl ? E.hl : E.color, list = isHl ? MARKS : INKS;
        const pick = v => set(isHl ? { hl: v } : { color: v });
        bar.append(h('span', { class: 'sep' }), ...list.map(c => h('button', { type: 'button', class: 'dot', style: '--c:' + c, 'aria-label': 'Color ' + c, 'aria-pressed': String(c === cur), onclick: () => pick(c) })),
          h('input', { type: 'color', value: cur, 'aria-label': 'Otro color', title: 'Otro color', style: 'width:30px;height:30px;border:0;background:none', onchange: e => pick(e.target.value) }));
      }
      if (!['lazo', 'move'].includes(E.tool)) bar.append(h('span', { class: 'sep' }), ...[0, 1, 2].map(i => h('button', { type: 'button', class: 'ib', 'aria-label': ['Fino', 'Medio', 'Grueso'][i], title: ['Fino', 'Medio', 'Grueso'][i], 'aria-pressed': String(E.size === i), onclick: () => set({ size: i }) },
        h('span', { style: `width:${6 + i * 5}px;height:${6 + i * 5}px;border-radius:50%;background:currentColor` }))));
      bar.append(h('span', { class: 'sep' }), ib('undo', 'Deshacer', () => history_(undo, redo)), ib('redo', 'Rehacer', () => history_(redo, undo)),
        toggle('dedo', 'Solo lápiz: el dedo desplaza, no dibuja', E.penOnly, () => { E.penOnly = !E.penOnly; toast(E.penOnly ? 'El dedo ahora solo desplaza la hoja.' : 'También puedes dibujar con el dedo.'); refreshBar(); }));
    } else {
      bar.append(btn('Hora', insertTime, '', 'reloj'), ib('undo', 'Deshacer cambios en imágenes', () => history_(undo, redo)), ib('redo', 'Rehacer', () => history_(redo, undo)));
    }
    const paper = h('select', { 'aria-label': 'Tipo de hoja', onchange: () => { const v = active(); snapshot(v.pg); v.pg.paper = paper.value; touch(v.pg); paintPaper(v); } },
      PAPERS.map(([v, t]) => h('option', { value: v, selected: v === active()?.pg.paper }, t)));
    bar.append(h('span', { class: 'sep' }), paper, ib('mas', 'Insertar imagen', addImage), ib('paginas', 'Ver todas las páginas', overview),
      ib('zoomout', 'Alejar', () => zoomBy(.8)), ib('zoomin', 'Acercar', () => zoomBy(1.25)), ib('bajar', 'Exportar', exportMenu));
    return bar;
  }
  function refreshBar() { const old = $('.bar.main', root); if (!old) return; const x = old.scrollLeft; const n = toolbar(); old.replaceWith(n); n.scrollLeft = x; selBar(); }
  /* botones flotantes de lo que está seleccionado */
  function selBar() {
    $('.selbar', nb)?.remove();
    if (!sel) return;
    const imgs = selImages(), locked = imgs.length > 0 && imgs.every(i => i.lock), free = sel.items.length || imgs.some(i => !i.lock);
    const b = (ic, label, run) => ib(ic, label, run);
    nb.append(h('div', { class: 'selbar', role: 'toolbar', 'aria-label': 'Selección' },
      free && [b('copia', 'Duplicar', dupSel), b('girar', 'Girar 90°', rotateSel)],
      sel.items.length > 0 && b('resaltador', 'Cambiar color', colorSel),
      imgs.length > 0 && [!locked && btn('Al frente', () => reorder(true)), !locked && btn('Atrás', () => reorder(false)),
        btn(locked ? 'Desbloquear' : 'Bloquear', () => setLock(!locked), '', locked ? 'abierto' : 'candado')],
      free && b('basura', 'Borrar', delSel),
      b('x', 'Quitar selección', () => select(sel.v, [], []))));
  }

  function build() {
    save(); sel = null;
    const list = pages();
    E.idx = clamp(E.idx, 0, list.length - 1);
    const two = E.two && !E.pdf && innerWidth > 900;
    const first = two ? E.idx - (E.idx % 2) : E.idx;
    const shown = list.slice(first, first + (two ? 2 : 1));
    act = Math.max(0, shown.findIndex(p => p.id === list[E.idx].id));
    root.className = E.mode === 'draw' ? 'draw' : narrow() ? 'type flow' : 'type';
    if (E.mode === 'draw' && E.tool === 'move') root.classList.add('move-img');
    views = shown.map((p, i) => makePage(draft(p), first + i));
    spread = h('div', { class: 'spread' + (two ? ' two' : '') }, views.map(v => v.holder));
    vp = h('div', { class: 'vp' }, spread);
    const go = d => { E.idx = clamp((two ? first : E.idx) + d * (two ? 2 : 1), 0, list.length - 1); sel = null; build(); };
    const atEnd = first + shown.length >= list.length;
    const pager = h('div', { class: 'pager' },
      ib('atras', 'Página anterior', () => go(-1), { disabled: first === 0 }),
      h('span', {}, `${shown.length > 1 ? `${first + 1}–${first + 2}` : first + 1} de ${list.length}`),
      ib('sig', 'Página siguiente', () => go(1), { disabled: atEnd }),
      btn('Página nueva', () => { const all = pages(); newPage(E.book, all[all.length - 1].order + 1); E.idx = all.length; build(); }, '', 'mas'),
      innerWidth > 900 && !E.pdf && btn(E.two ? 'Una página' : 'Doble página', () => { E.two = !E.two; build(); }));
    if (!work) { nb = h('div', { class: 'nb' }); work = h('div', { class: 'work', 'data-side': E.side }, nb); root.replaceChildren(h('div', { class: 'bar main' }), work); }
    nb.replaceChildren(vp, pager);
    refreshBar(); bindInput(); layout();
    if (!two && vp.clientWidth < 700) vp.scrollTop = 0;
  }

  function layout() {
    if (!views.length || !vp.clientWidth) return;
    const n = views.length, fitW = (vp.clientWidth - 28) / (PW * n), fitH = (vp.clientHeight - 36) / PH;
    if (narrow() !== root.classList.contains('flow')) return build();
    const fit = n > 1 ? Math.min(fitW, Math.max(fitH, .55)) : Math.min(fitW, E.mode === 'draw' ? 1 : .8);
    scale = Math.max(.2, fit * E.zoom);
    for (const v of views) {
      v.holder.style.width = PW * scale + 'px'; v.holder.style.height = PH * scale + 'px';
      v.page.style.transform = `scale(${scale})`; v.page.style.setProperty('--s', scale);
      const dpr = Math.min(2.5, devicePixelRatio || 1), k = Math.min(3, scale * dpr);
      for (const cv of [v.bg, v.ink]) { cv.width = Math.round(PW * k); cv.height = Math.round(PH * k); cv.getContext('2d').setTransform(k, 0, 0, k, 0, 0); }
      paintPaper(v); paint(v);
    }
  }
  let resizeT = 0;
  addEventListener('resize', () => { if (E.book && views.length) { layout(); clearTimeout(resizeT); resizeT = setTimeout(() => { if (E.pdf) Visor.render(); }, 200); } });
  function zoomBy(f) { E.zoom = clamp(E.zoom * f, .5, 4); layout(); }

  function makePage(pg, num) {
    pg.strokes ||= []; pg.images ||= [];
    const v = { pg };
    v.bg = h('canvas'); v.ink = h('canvas', { class: 'ink', 'aria-label': 'Zona de dibujo' });
    v.text = h('textarea', { 'aria-label': 'Texto de la página ' + (num + 1), spellcheck: 'true', value: pg.text || '', placeholder: E.mode === 'type' ? 'Escribe aquí…' : '',
      onfocus: () => { act = views.indexOf(v); E.idx = num; }, oninput: () => onType(v) });
    v.imgs = h('div');
    v.page = h('div', { class: 'page' }, v.bg, v.imgs, v.text, pg.date && h('div', { class: 'pdate' }, pg.date), h('div', { class: 'pnum' }, num + 1), v.ink);
    v.holder = h('div', { class: 'holder' }, v.page);
    placeImages(v);
    return v;
  }
  const paintPaper = v => drawPaper(v.bg.getContext('2d'), v.pg.paper);
  function paint(v) {
    const c = v.ink.getContext('2d');
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, v.ink.width, v.ink.height); c.restore();
    v.pg.strokes.forEach(s => drawStroke(c, s));
    if (drawing?.v === v && drawing.stroke) drawStroke(c, drawing.stroke);
    c.save(); c.setLineDash([9, 7]); c.strokeStyle = '#2747c7'; c.lineWidth = 2;
    if (drawing?.v === v && drawing.lasso) { c.beginPath(); drawing.lasso.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke(); }
    if (sel?.v === v && E.tool === 'lazo') { const [a, b, d, e] = selBounds(); c.strokeRect(a - 10, b - 10, d - a + 20, e - b + 20); }
    c.restore();
  }

  /* ---- texto ---- */
  function onType(v) {
    const t = v.text;
    if (overflows(t.value)) {                           // página llena: el resto pasa a la siguiente
      const full = t.value, caretEnd = t.selectionStart >= full.length - 1, caret = t.selectionStart;
      let lo = 0, hi = full.length;
      while (lo < hi) { const m = (lo + hi + 1) >> 1; overflows(full.slice(0, m)) ? hi = m - 1 : lo = m; }
      let cut = Math.max(full.lastIndexOf(' ', lo), full.lastIndexOf('\n', lo)); if (cut < lo - 60) cut = lo;
      const rest = full.slice(cut).replace(/^[ \n]/, '');
      t.value = full.slice(0, cut); v.pg.text = t.value; touch(v.pg); save();
      const list = pages(), i = list.findIndex(p => p.id === v.pg.id);
      let next = list[i + 1];
      if (next) Store.put('page', { ...next, text: rest + (next.text ? '\n' + next.text : '') });
      else { next = newPage(E.book, list[i].order + 1); Store.put('page', { ...next, text: rest }); }
      E.idx = caretEnd ? i + 1 : i; build();
      const nv = views[act]; nv.text.focus();
      const pos = caretEnd ? rest.length : Math.min(caret, nv.text.value.length); nv.text.setSelectionRange(pos, pos);
      if (overflows(nv.text.value)) onType(nv);   // texto pegado de varias páginas
      return;
    }
    v.pg.text = t.value; touch(v.pg);
  }
  function insertTime() {
    const v = active(), d = new Date();
    v.text.focus();
    v.text.setRangeText(`${pad(d.getHours())}:${pad(d.getMinutes())} — `, v.text.selectionStart, v.text.selectionEnd, 'end');
    onType(v);
  }

  /* ---- lápiz, dedos y ratón ---- */
  const toPage = (v, e) => { const r = v.ink.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * PW, (e.clientY - r.top) / r.height * PH]; };
  function bounds(items, images = []) {
    let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
    for (const points of [...items.map(outline), ...images.map(corners)]) for (const [x, y] of points) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); }
    return [a, b, c, d];
  }
  const selImages = () => sel.v.pg.images.filter(i => sel.ids.includes(i.id));
  const selBounds = () => bounds(sel.items, selImages());
  function markSel() { for (const v of views) for (const el of $$('.pim', v.imgs)) el.classList.toggle('on', sel?.v === v && sel.ids.includes(el.dataset.id)); }
  function select(v, items, ids) {
    sel = items.length || ids.length ? { v, items, ids } : null;
    markSel(); refreshBar(); paint(v);
  }
  function bindInput() {
    pointers.clear(); gesture = drawing = null;
    if (E.mode !== 'draw') return;
    vp.addEventListener('pointerdown', down); vp.addEventListener('pointermove', move);
    vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', up);
    vp.addEventListener('contextmenu', e => e.preventDefault());
  }
  function down(e) {
    if (e.target.closest('.pim')) return;
    if (e.pointerType === 'pen' && !lastPen) { lastPen = true; if (!E.penOnly) { E.penOnly = true; setTimeout(refreshBar); toast('Lápiz detectado: la palma y el dedo ya no dibujan.'); } }
    vp.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    const touches = [...pointers.values()].filter(p => p.type === 'touch');
    if (e.pointerType === 'touch' && drawing?.type === 'pen') return;     // palma apoyada
    if (touches.length === 2) {                                         // pellizcar / mover
      if (drawing) cancelDraw();
      const [a, b] = touches;
      gesture = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, t: Date.now(), moved: false, zoom: E.zoom };
      return;
    }
    if (e.pointerType === 'touch' && E.penOnly) return;
    if (E.tool === 'move') return;
    if (e.button > 0 && e.pointerType === 'mouse') return;
    const v = views.find(v => { const r = v.ink.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
    if (!v) return;
    act = views.indexOf(v);
    const [x, y] = toPage(v, e);
    const eraser = E.tool === 'eraser' || (e.pointerType === 'pen' && (e.buttons & 32));
    drawing = { v, id: e.pointerId, type: e.pointerType, before: v.pg.strokes.slice(), beforeI: v.pg.images.slice(), changed: false };
    if (eraser) { drawing.erase = true; erase(x, y); return; }
    if (E.tool === 'lazo') {
      if (sel?.v === v && (sel.items.length || selImages().some(i => !i.lock))) { const [a, b, c, d] = selBounds(); if (x > a - 16 && x < c + 16 && y > b - 16 && y < d + 16) { drawing.drag = [x, y]; return; } }
      sel = null; markSel(); refreshBar(); drawing.lasso = [[x, y]]; paint(v); return;
    }
    const kind = E.tool === 'shape' ? E.shape : E.tool;
    drawing.stroke = { k: kind, c: kind === 'hl' ? E.hl : E.color, w: SIZES[E.tool === 'shape' ? 'shape' : E.tool][E.size], p: [Math.round(x), Math.round(y), pressure(e)] };
    armHold(); paint(v);
  }
  const pressure = e => e.pointerType === 'pen' ? clamp(Math.round(e.pressure * 99), 1, 99) : 50;
  /* mantener quieto al final convierte el trazo en recta */
  function armHold() {
    clearTimeout(drawing.hold);
    const d = drawing;
    d.hold = setTimeout(() => {
      const s = d.stroke; if (drawing !== d || !s || !['pen', 'pencil', 'hl'].includes(s.k) || s.p.length < 18) return;
      const p = s.p, len = Math.hypot(p[p.length - 3] - p[0], p[p.length - 2] - p[1]);
      if (len < 60) return;
      s.p = [p[0], p[1], 50, p[p.length - 3], p[p.length - 2], 50]; s.k = s.k === 'hl' ? 'hl' : 'line'; d.straight = true; paint(d.v);
    }, 550);
  }
  function move(e) {
    const p = pointers.get(e.pointerId); if (!p) return;
    const prev = { ...p }; p.x = e.clientX; p.y = e.clientY;
    if (gesture) {
      const t = [...pointers.values()].filter(p => p.type === 'touch'); if (t.length < 2) return;
      const [a, b] = t, d = Math.hypot(a.x - b.x, a.y - b.y), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (Math.abs(d - gesture.d) > 24) { gesture.pinch = true; gesture.moved = true; }
      if (Math.hypot(mx - gesture.mx, my - gesture.my) > 6) gesture.moved = true;
      if (gesture.moved) { vp.scrollLeft -= mx - gesture.mx; vp.scrollTop -= my - gesture.my; gesture.mx = mx; gesture.my = my; }
      if (gesture.pinch) { gesture.f = d / gesture.d; spread.style.transform = `scale(${gesture.f})`; spread.style.transformOrigin = '50% 0'; }
      return;
    }
    if (!drawing || drawing.id !== e.pointerId) {
      if (p.type === 'touch' && !drawing) { vp.scrollLeft -= p.x - prev.x; vp.scrollTop -= p.y - prev.y; }
      return;
    }
    const v = drawing.v;
    const events = e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e];
    for (const ev of events) {
      const [x, y] = toPage(v, ev);
      if (drawing.erase) erase(x, y);
      else if (drawing.lasso) drawing.lasso.push([x, y]);
      else if (drawing.drag) {
        const dx = Math.round(x - drawing.drag[0]), dy = Math.round(y - drawing.drag[1]);
        if (dx || dy) { if (!drawing.changed) snapshot(v.pg); mapSel((px, py) => [px + dx, py + dy]); drawing.drag = [drawing.drag[0] + dx, drawing.drag[1] + dy]; drawing.changed = true; }
      } else if (drawing.stroke) {
        const s = drawing.stroke, q = s.p;
        const shape = drawing.straight || ['line', 'arrow', 'rect', 'ellipse'].includes(s.k);
        if (shape) { s.p = [q[0], q[1], 50, Math.round(x), Math.round(y), 50]; }
        else if (Math.hypot(x - q[q.length - 3], y - q[q.length - 2]) > 1.6) { q.push(Math.round(x), Math.round(y), pressure(ev)); armHold(); }
      }
    }
    paint(v);
  }
  function up(e) {
    pointers.delete(e.pointerId);
    if (gesture) {
      if (![...pointers.values()].some(p => p.type === 'touch')) {
        const g = gesture; gesture = null; spread.style.transform = '';
        if (g.pinch) { E.zoom = clamp(g.zoom * g.f, .5, 4); layout(); }
        else if (!g.moved && Date.now() - g.t < 300) history_(undo, redo);     // toque con dos dedos = deshacer
      }
      return;
    }
    const d = drawing; if (!d || d.id !== e.pointerId) return;
    clearTimeout(d.hold); drawing = null;
    const v = d.v;
    if (d.stroke) {
      snapshot(v.pg); v.pg.strokes.push(d.stroke); touch(v.pg);
    } else if (d.lasso) {
      const L = d.lasso, tap = L.every(([x, y]) => Math.hypot(x - L[0][0], y - L[0][1]) < 8);
      let items = [], ids = [];
      if (tap) {                       // un toque selecciona la imagen de encima, también si está bloqueada
        const hit = [...v.pg.images].reverse().find(im => inPoly(L[0][0], L[0][1], corners(im)));
        if (hit) ids = [hit.id];
      } else {
        items = v.pg.strokes.filter(s => { const o = outline(s); return o.filter(([x, y]) => inPoly(x, y, L)).length > o.length * .6; });
        ids = v.pg.images.filter(im => !im.lock && inPoly(...center(im), L)).map(im => im.id);
      }
      select(v, items, ids);
    } else if (d.erase && d.changed) {
      const now = v.pg.strokes; v.pg.strokes = d.before; snapshot(v.pg); v.pg.strokes = now; touch(v.pg);
    } else if (d.drag && d.changed) touch(v.pg);
    paint(v);
  }
  function cancelDraw() {
    const d = drawing; drawing = null; clearTimeout(d.hold);
    if (d.erase || d.drag) { d.v.pg.strokes = d.before; d.v.pg.images = d.beforeI; sel = null; placeImages(d.v); refreshBar(); }
    paint(d.v);
  }
  function erase(x, y) {
    const v = drawing.v, r = SIZES.eraser[E.size];
    const keep = v.pg.strokes.filter(s => !outline(s).some(([a, b]) => Math.hypot(a - x, b - y) < r + s.w / 2));
    if (keep.length !== v.pg.strokes.length) { v.pg.strokes = keep; drawing.changed = true; sel = null; markSel(); selBar(); paint(v); }
  }
  function replaceSel(fn) {
    const map = new Map(sel.items.map(s => [s, fn(s)]));
    sel.v.pg.strokes = sel.v.pg.strokes.map(s => map.get(s) || s);
    sel.items = [...map.values()];
  }
  /* aplica una transformación a trazos e imágenes seleccionados */
  function mapSel(point, turn = 0) {
    const v = sel.v;
    replaceSel(s => { const p = s.p.slice(); for (let i = 0; i < p.length; i += 3) { const [x, y] = point(p[i], p[i + 1]); p[i] = Math.round(x); p[i + 1] = Math.round(y); } return { ...s, p }; });
    v.pg.images = v.pg.images.map(im => {
      if (!sel.ids.includes(im.id) || im.lock) return im;
      const [x, y] = point(...center(im));
      return { ...im, x: x - im.w / 2, y: y - im.h / 2, r: ((im.r || 0) + turn) % 360 };
    });
    for (const el of $$('.pim', v.imgs)) { const im = v.pg.images.find(i => i.id === el.dataset.id); if (im) el.style.cssText = imgCss(im); }
  }
  function commit() { touch(sel.v.pg); paint(sel.v); }
  function rotateSel() {
    snapshot(sel.v.pg);
    let [a, b, c, d] = selBounds();
    const cx = (a + c) / 2, cy = (b + d) / 2;
    mapSel((x, y) => [cx - (y - cy), cy + (x - cx)], 90);
    [a, b, c, d] = selBounds();                                   // que no se salga de la hoja
    const dx = a < 0 ? -a : c > PW ? PW - c : 0, dy = b < 0 ? -b : d > PH ? PH - d : 0;
    if (dx || dy) mapSel((x, y) => [x + dx, y + dy]);
    commit();
  }
  function delSel() {
    const { v, items, ids } = sel, gone = v.pg.images.filter(i => ids.includes(i.id) && !i.lock);
    if (!items.length && !gone.length) return toast('Está bloqueada. Desbloquéala para borrarla.');
    snapshot(v.pg);
    v.pg.strokes = v.pg.strokes.filter(s => !items.includes(s));
    v.pg.images = v.pg.images.filter(i => !gone.includes(i));
    sel = null; touch(v.pg); paint(v); placeImages(v); refreshBar();
  }
  function dupSel() {
    const { v, items } = sel; snapshot(v.pg);
    const copy = items.map(s => ({ ...s, p: s.p.map((n, i) => i % 3 === 2 ? n : n + 28) }));
    const imgs = selImages().filter(i => !i.lock).map(i => ({ ...i, id: uid(), x: i.x + 28, y: i.y + 28 }));
    v.pg.strokes = [...v.pg.strokes, ...copy]; v.pg.images = [...v.pg.images, ...imgs];
    placeImages(v); select(v, copy, imgs.map(i => i.id)); touch(v.pg);
  }
  function reorder(front) {
    const v = sel.v, chosen = selImages(), rest = v.pg.images.filter(i => !chosen.includes(i));
    snapshot(v.pg); v.pg.images = front ? [...rest, ...chosen] : [...chosen, ...rest];
    placeImages(v); commit();
  }
  function setLock(lock) {
    const v = sel.v; snapshot(v.pg);
    v.pg.images = v.pg.images.map(i => sel.ids.includes(i.id) ? { ...i, lock } : i);
    placeImages(v); commit(); selBar();
    if (lock) toast('Imagen fija. Para soltarla, tócala y elige «Desbloquear».');
  }
  function colorSel() {
    dialog('Color de la selección', h('div', { class: 'swatches' }, [...INKS, ...MARKS].map(c => h('button', { type: 'button', class: 'sw', style: '--c:' + c, 'aria-label': 'Color ' + c,
      onclick: e => { snapshot(sel.v.pg); replaceSel(s => ({ ...s, c })); touch(sel.v.pg); paint(sel.v); e.target.closest('.shade').close(); } }))));
  }

  /* ---- imágenes dentro de la página ---- */
  function addImage() {
    const inp = h('input', { type: 'file', accept: 'image/*', onchange: () => { if (inp.files[0]) addImageFile(inp.files[0]); } });
    inp.click();
  }
  /* sirve para el botón, Ctrl+V y arrastrar un archivo */
  async function addImageFile(file, v, at) {
    const url = URL.createObjectURL(file), img = await loadImg(url); URL.revokeObjectURL(url);
    if (!img || !E.book) return toast('No se pudo leer esa imagen.');
    const k = Math.min(1, 1600 / Math.max(img.width, img.height)), cv = document.createElement('canvas');
    cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
    const c = cv.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height); c.drawImage(img, 0, 0, cv.width, cv.height);
    let src = cv.toDataURL('image/png');
    if (src.length > 700000) src = cv.toDataURL('image/jpeg', .9);
    let w = Math.min(600, cv.width), ht = w * cv.height / cv.width;
    if (ht > 1100) { w *= 1100 / ht; ht = 1100; }
    if (E.pdf) setSide('nb');
    v = v && views.includes(v) ? v : active();
    snapshot(v.pg);
    v.pg.images = [...v.pg.images, { id: uid(), src, x: at ? clamp(at[0] - w / 2, 0, PW - w) : (PW - w) / 2, y: at ? clamp(at[1] - ht / 2, 0, PH - ht) : clamp(usedHeight(v) + 30, 110, Math.max(110, PH - ht - 40)), w, h: ht }];
    touch(v.pg); placeImages(v);
    if (E.mode === 'draw') { E.tool = 'move'; sel = null; root.classList.add('move-img'); refreshBar(); }
    toast(E.mode === 'draw' ? 'Arrástrala para colocarla. Luego elige la pluma para escribir encima.' : 'Arrastra la imagen para moverla.', 4200);
  }
  function goSource(from) {
    if (!Store.get('pdf', from.pdf)) return toast('Ese PDF ya no está.');
    showPdf(true, from);
  }
  function placeImages(v) {
    const change = list => { snapshot(v.pg); v.pg.images = list; touch(v.pg); placeImages(v); paint(v); };
    v.imgs.replaceChildren(...v.pg.images.map(im => {
      const corner = (cls, label, ic, run) => h('button', { type: 'button', class: cls, 'aria-label': label, title: label, onpointerdown: run && (e => e.stopPropagation()), onclick: run }, icon(ic));
      const el = h('div', { class: 'pim' + (im.lock ? ' lock' : ''), 'data-id': im.id, style: imgCss(im) }, h('img', { src: im.src, alt: 'Imagen insertada', draggable: 'false' }),
        !im.lock && [corner('del', 'Quitar imagen', 'x', () => change(v.pg.images.filter(i => i.id !== im.id))),
          corner('dup', 'Duplicar imagen', 'copia', () => change([...v.pg.images, { ...im, id: uid(), x: clamp(im.x + 30, 0, PW - 60), y: clamp(im.y + 30, 0, PH - 60) }])),
          corner('size', 'Cambiar tamaño', 'forma'), corner('rot', 'Girar: arrastra en círculo', 'girar')],
        im.lock && corner('locked', 'Desbloquear imagen', 'candado', () => change(v.pg.images.map(i => i.id === im.id ? { ...i, lock: false } : i))),
        im.from && corner('src', `Volver al PDF, página ${im.from.page}`, 'pdf', () => goSource(im.from)));
      el.onpointerdown = e => {
        e.preventDefault(); e.stopPropagation();
        select(v, [], [im.id]);
        if (im.lock) return;
        const how = e.target.closest('.size') ? 'size' : e.target.closest('.rot') ? 'rot' : 'move';
        const sx = e.clientX, sy = e.clientY, o = { ...im }, a = (o.r || 0) * Math.PI / 180, cos = Math.cos(a), sin = Math.sin(a);
        const box = el.getBoundingClientRect(), mx = box.left + box.width / 2, my = box.top + box.height / 2;
        let n = o;
        el.setPointerCapture(e.pointerId);
        el.onpointermove = m => {
          const dx = (m.clientX - sx) / scale, dy = (m.clientY - sy) / scale;
          if (how === 'move') n = { ...o, x: clamp(o.x + dx, 0, PW - 60), y: clamp(o.y + dy, 0, PH - 60) };
          else if (how === 'rot') {
            let r = (o.r || 0) + (Math.atan2(m.clientY - my, m.clientX - mx) - Math.atan2(sy - my, sx - mx)) * 180 / Math.PI;
            r = (r % 360 + 360) % 360;
            const near = Math.round(r / 45) * 45;                  // se «pega» a 0, 45, 90…
            n = { ...o, r: Math.abs(r - near) < 5 ? near % 360 : Math.round(r) };
          } else {                                                 // la esquina opuesta se queda quieta
            const w = Math.max(60, o.w + dx * cos + dy * sin), ht = w * o.h / o.w, gw = (w - o.w) / 2, gh = (ht - o.h) / 2;
            const cx = o.x + o.w / 2 + gw * cos - gh * sin, cy = o.y + o.h / 2 + gw * sin + gh * cos;
            n = { ...o, w, h: ht, x: cx - w / 2, y: cy - ht / 2 };
          }
          el.style.cssText = imgCss(n);
        };
        el.onpointerup = el.onpointercancel = () => { el.onpointermove = el.onpointerup = el.onpointercancel = null; if (n !== o) change(v.pg.images.map(i => i.id === im.id ? n : i)); };
      };
      return el;
    }));
    if (sel?.v === v) { if (sel.ids.some(id => !v.pg.images.some(i => i.id === id))) { sel = null; refreshBar(); } markSel(); }
  }
  /* ---- páginas y exportación ---- */
  const trash = [];
  function overview() {
    save();
    const grid = h('div', { class: 'thumbs' });
    const d = dialog('Páginas', grid, [], { wide: true, onclose: () => { if (E.book) build(); } });
    const fill = () => {
      const list = pages();
      grid.replaceChildren(...list.map((p, i) => {
        const box = h('div');
        renderPage(p, .2).then(cv => { cv.setAttribute('role', 'button'); cv.tabIndex = 0; cv.setAttribute('aria-label', 'Ir a la página ' + (i + 1)); cv.onclick = cv.onkeydown = e => { if (e.type === 'click' || e.key === 'Enter') { E.idx = i; d.close(); } }; box.append(cv); });
        const swap = k => { const q = list[i + k], a = p.order, b = q.order; Store.put('page', { ...p, order: b }); Store.put('page', { ...q, order: a }); fill(); };
        return h('div', { class: 'thumb' }, box, h('div', { class: 'row' }, h('span', {}, i + 1),
          ib('atras', 'Mover antes', () => swap(-1), { disabled: i === 0 }), ib('sig', 'Mover después', () => swap(1), { disabled: i === list.length - 1 }),
          ib('mas', 'Duplicar página', () => { const next = list[i + 1]; Store.put('page', { ...structuredClone(p), id: null, order: next ? (p.order + next.order) / 2 : p.order + 1, created: Date.now() }); fill(); }),
          ib('basura', 'Borrar página', () => ask('Borrar página', `Se borrará la página ${i + 1}.`, 'Borrar', () => { trash.push(p); Store.del('page', p.id); if (!pages().length) newPage(E.book, 1); fill(); }), {})));
      }));
      const last = trash.findLast(p => p.book === E.book.id);
      if (last) grid.append(btn('Recuperar página borrada', () => { trash.splice(trash.indexOf(last), 1); Store.put('page', last); fill(); }, '', 'undo'));
    };
    fill();
  }
  function exportMenu() {
    save();
    dialog('Exportar', h('p', { class: 'soft' }, 'Guarda una copia para enviar o imprimir.'), [
      { text: 'Esta página (imagen)', run: () => { renderPage(active().pg, 1.6).then(cv => cv.toBlob(b => saveFile(`${E.book.name}-pagina-${E.idx + 1}.png`, b), 'image/png')); } },
      { text: 'Libro completo (PDF)', cls: 'primary', run: () => { exportPDF(); } }]);
  }
  async function exportPDF() {
    toast('Preparando el PDF…', 8000);
    try {
      if (!window.jspdf) await new Promise((ok, no) => document.head.append(h('script', { src: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', onload: ok, onerror: no })));
      const pdf = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4' }), list = pages(), name = E.book.name;
      for (let i = 0; i < list.length; i++) { if (i) pdf.addPage(); const cv = await renderPage(list[i], 1.4); pdf.addImage(cv.toDataURL('image/jpeg', .85), 'JPEG', 0, 0, 210, 297); }
      saveFile(name + '.pdf', pdf.output('blob'));
    } catch (e) { toast('No se pudo crear el PDF. Revisa tu conexión.'); }
  }

  document.addEventListener('keydown', e => {
    if (!E.book || $('.shade')) return;
    const typing = /TEXTAREA|INPUT|SELECT/.test(document.activeElement?.tagName);
    if (e.key === 'Escape') { if (Visor.cropping) Visor.cancelCrop(); else if (document.activeElement?.closest('.pdfpane')) document.activeElement.blur(); else close(); }
    else if (!typing) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? history_(redo, undo) : history_(undo, redo); }
      else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); history_(redo, undo); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel) delSel();
    }
  });
  document.addEventListener('paste', e => {
    if (!E.book || $('.shade')) return;
    const f = [...e.clipboardData.files].find(f => f.type.startsWith('image/'));
    if (f) { e.preventDefault(); addImageFile(f); }
  });
  const hasFiles = e => [...e.dataTransfer.types].includes('Files');
  document.addEventListener('dragover', e => { if (hasFiles(e)) e.preventDefault(); });
  document.addEventListener('drop', e => {
    if (!hasFiles(e)) return;
    e.preventDefault();
    if ($('.shade')) return;
    const files = [...e.dataTransfer.files], pdfs = files.filter(Visor.isPDF);
    if (!E.book) { if (pdfs.length && App.route === 'libros') Visor.add(pdfs, () => App.render(true)); return; }
    if (pdfs.length) return Visor.add(pdfs, p => showPdf(true, { pdf: p.id }));
    const v = views.find(v => { const r = v.ink.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; });
    const at = v && toPage(v, e);
    files.filter(f => f.type.startsWith('image/')).forEach(f => addImageFile(f, v, at));
  });
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden && E.book) { save(); Store.flush(); } });

  function withPdf(p) {
    const books = Store.all('book').sort((a, b) => a.created - b.created), start = id => open(id, null, p.id);
    if (Store.get('book', p.book)) return start(p.book);
    if (!books.length) {
      const b = Store.put('book', { kind: 'cuaderno', name: p.course || 'Apuntes', color: COVERS[1], paper: 'cuadros', created: Date.now() });
      newPage(b, 1); return start(b.id);
    }
    if (books.length === 1) return start(books[0].id);
    const d = dialog('¿En qué cuaderno vas a resolver?', h('div', { class: 'results' }, books.map(b => h('button', { type: 'button', onclick: () => { d.close(); start(b.id); } }, b.name, h('small', {}, b.kind === 'diario' ? 'Diario' : 'Cuaderno')))));
  }

  return {
    open, withPdf, isOpen: () => !!E.book,
    remote(keys) {      // cambios llegados de otro equipo mientras el libro está abierto
      if (!E.book || drawing || $('.shade') || document.activeElement?.tagName === 'TEXTAREA') return;
      if (!Store.get('book', E.book.id)) return close();
      if (keys.some(k => k.startsWith('page~') && !dirtyPages.has(k.slice(5)))) build();
    }
  };
})();
