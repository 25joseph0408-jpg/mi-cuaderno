'use strict';
/* PDF: biblioteca por curso, visor, búsqueda y recortes */
const Visor = (() => {
  const CDN = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/';
  let lib = null;
  const memory = new Map();          // respaldo si el navegador no puede guardar el archivo
  let panel = null, body, pageBox, countEl, pageInput, picker, searchInput, searchInfo, cropBtn;
  let doc = null, meta = null, num = 1, zoom = 1, task = null, renderId = 0, loadId = 0;
  let cropping = false, flash = null, query = '', hits = [], hitAt = -1, searchId = 0;
  let onCrop = null, onClose = null, onSwitch = null;

  async function engine() {
    if (!lib) {
      lib = await import(CDN + 'legacy/build/pdf.min.mjs');
      lib.GlobalWorkerOptions.workerSrc = CDN + 'legacy/build/pdf.worker.min.mjs';
    }
    return lib;
  }
  const openDoc = async data => (await engine()).getDocument({ data, cMapUrl: CDN + 'cmaps/', cMapPacked: true, standardFontDataUrl: CDN + 'standard_fonts/', isEvalSupported: false }).promise;

  const all = () => Store.all('pdf').sort((a, b) => (a.course || '').localeCompare(b.course || '', 'es') || a.name.localeCompare(b.name, 'es', { numeric: true }));
  const courses = () => [...new Set(all().map(p => p.course).filter(Boolean))];
  const byCourse = () => { const m = new Map(); for (const p of all()) { const c = p.course || 'Sin curso'; if (!m.has(c)) m.set(c, []); m.get(c).push(p); } return m; };

  /* ---------- biblioteca ---------- */
  function courseField(value) {
    const input = h('input', { value: value || '', placeholder: 'Termodinámica, Cálculo…', maxlength: '40', list: 'courses' });
    return [input, h('datalist', { id: 'courses' }, courses().map(c => h('option', { value: c })))];
  }
  const isPDF = f => f.type === 'application/pdf' || /\.pdf$/i.test(f.name);

  /* pide el curso, guarda los archivos y avisa cuál fue el primero */
  function add(files, done) {
    const list = [...files].filter(isPDF);
    if (!list.length) return toast('Ese archivo no es un PDF.');
    const [course, options] = courseField(meta?.course);
    dialog(list.length === 1 ? 'Subir PDF' : `Subir ${list.length} PDF`, h('div', { style: 'display:grid;gap:12px' }, field('Curso', course), options),
      [{ text: 'Subir', cls: 'primary', run: () => { save(list, course.value.trim()).then(first => { if (first) done?.(first); }); } }]);
  }
  async function save(files, course) {
    let first = null, n = 0;
    for (const file of files) {
      toast(`Guardando ${file.name}…`, 20000);
      try {
        const d = await openDoc(new Uint8Array(await file.arrayBuffer()));
        const rec = { id: uid(), name: file.name.replace(/\.pdf$/i, ''), course, pages: d.numPages, size: file.size, added: Date.now() };
        d.destroy();
        if (!await Store.blobPut(rec.id, file)) { memory.set(rec.id, file); toast('Este navegador no conservará el PDF al cerrar.', 5000); }
        Store.put('pdf', rec); first ||= rec; n++;
      } catch (e) {
        toast(navigator.onLine ? `No se pudo leer «${file.name}». ¿Está protegido o dañado?` : 'Sin internet no se puede cargar el lector de PDF.', 6000);
      }
    }
    if (n) toast(n === 1 ? 'PDF guardado.' : `${n} PDF guardados.`);
    if (panel?.isConnected) fillPicker();
    return first;
  }
  function chooseFiles(done) {
    const inp = h('input', { type: 'file', accept: 'application/pdf,.pdf', multiple: true, onchange: () => add(inp.files, done) });
    inp.click();
  }
  function edit(p) {
    const name = h('input', { value: p.name, maxlength: '120' });
    const [course, options] = courseField(p.course);
    dialog('Editar PDF', h('div', { style: 'display:grid;gap:12px' }, field('Nombre', name), field('Curso', course), options), [
      { text: 'Borrar', cls: 'danger', run: () => ask('Borrar PDF', `Se borrará «${p.name}». Los recortes que ya hiciste se quedan en tus cuadernos.`, 'Borrar', () => { memory.delete(p.id); Store.blobPut(p.id, undefined); Store.del('pdf', p.id); App.render(true); }) },
      { text: 'Guardar', cls: 'primary', run: () => { Store.put('pdf', { ...p, name: name.value.trim() || p.name, course: course.value.trim() }); App.render(true); } }]);
  }
  /* bloque «PDF» que aparece debajo de la estantería */
  function library(openPdf) {
    const groups = byCourse();
    return h('section', { class: 'pdflib' },
      h('div', { class: 'row' }, h('h2', { class: 'grow' }, 'PDF de tus cursos'), btn('Subir PDF', () => chooseFiles(() => App.render(true)), '', 'mas')),
      groups.size ? [...groups].map(([c, list]) => h('div', { class: 'panel' }, h('h3', {}, c), list.map(p => h('div', { class: 'item' },
        h('button', { type: 'button', class: 'grow pdfrow', onclick: () => openPdf(p) }, icon('pdf'), h('span', {}, p.name), h('small', { class: 'soft' }, `${p.pages} pág.`)),
        ib('editar', 'Editar ' + p.name, () => edit(p))))))
        : h('p', { class: 'empty' }, 'Sube las guías y diapositivas de tus cursos para recortar ejercicios directo a tu cuaderno.'));
  }

  /* ---------- panel del visor ---------- */
  function build() {
    picker = h('select', { 'aria-label': 'PDF abierto', onchange: () => { if (picker.value === '+') { picker.value = meta?.id || ''; chooseFiles(p => show(p.id)); } else if (picker.value) show(picker.value); } });
    pageInput = h('input', { type: 'number', min: '1', class: 'pagein', 'aria-label': 'Ir a la página', inputmode: 'numeric', onchange: () => go(+pageInput.value), onkeydown: e => { if (e.key === 'Enter') { go(+pageInput.value); pageInput.blur(); } } });
    countEl = h('span', { class: 'soft' });
    searchInput = h('input', { type: 'search', placeholder: 'Buscar en el PDF', 'aria-label': 'Buscar texto en el PDF', onkeydown: e => { if (e.key === 'Enter') { e.preventDefault(); find(e.shiftKey ? -1 : 1); } } });
    searchInfo = h('small', { class: 'soft', 'aria-live': 'polite' });
    cropBtn = btn('Recortar', () => setCrop(!cropping), 'primary', 'recortar');
    pageBox = h('div', { class: 'pdfpage' });
    body = h('div', { class: 'pdfbody' }, pageBox);
    panel = h('section', { class: 'pdfpane', 'aria-label': 'Visor de PDF' },
      h('div', { class: 'bar' }, picker, cropBtn, h('span', { class: 'grow' }), btn('Cuaderno', () => onSwitch?.(), 'onlynarrow', 'libros'), ib('x', 'Cerrar el PDF', () => onClose?.())),
      h('div', { class: 'bar' },
        ib('atras', 'Página anterior del PDF', () => go(num - 1)), pageInput, countEl, ib('sig', 'Página siguiente del PDF', () => go(num + 1)),
        h('span', { class: 'sep' }), ib('zoomout', 'Alejar el PDF', () => setZoom(zoom / 1.25)), ib('zoomin', 'Acercar el PDF', () => setZoom(zoom * 1.25)),
        h('span', { class: 'sep' }), searchInput, ib('atras', 'Resultado anterior', () => find(-1)), ib('sig', 'Resultado siguiente', () => find(1)), searchInfo),
      body);
    pinch();
    body.addEventListener('wheel', e => { if (e.ctrlKey) { e.preventDefault(); setZoom(zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15)); } }, { passive: false });
  }
  function fillPicker() {
    picker.replaceChildren(...[
      !meta && h('option', { value: '' }, 'Elige un PDF…'),
      ...[...byCourse()].map(([c, list]) => h('optgroup', { label: c }, list.map(p => h('option', { value: p.id }, p.name)))),
      h('option', { value: '+' }, '+ Subir PDF…')].filter(Boolean));
    picker.value = meta?.id || '';
  }
  function message(text) { pageBox.style.cssText = ''; pageBox.replaceChildren(h('p', { class: 'empty' }, text)); }

  async function show(id, page, region) {
    const mine = ++loadId;
    const rec = Store.get('pdf', id);
    if (!rec) return toast('Ese PDF ya no está.');
    setCrop(false);
    flash = region || null;
    if (meta?.id === id && doc) return go(page || num, true);
    doc?.destroy(); doc = null; meta = rec; num = page || rec.lastPage || 1; zoom = 1;
    query = ''; hits = []; hitAt = -1; searchInput.value = ''; searchInfo.textContent = '';
    fillPicker(); message('Abriendo…'); countEl.textContent = ''; pageInput.value = '';
    const blob = memory.get(id) || await Store.blobGet(id);
    if (mine !== loadId) return;
    if (!blob) return missing(id);
    try {
      const d = await openDoc(new Uint8Array(await blob.arrayBuffer()));
      if (mine !== loadId) return d.destroy();
      doc = d; go(num, true);
    } catch (e) { if (mine === loadId) message('No se pudo abrir. La primera vez se necesita internet.'); }
  }
  /* la ficha existe (p. ej. por un respaldo) pero falta el archivo: se vuelve a subir conservando los recortes */
  function missing(id) {
    message('El archivo de este PDF no está en este equipo.');
    pageBox.append(btn('Subir el archivo', () => {
      const inp = h('input', { type: 'file', accept: 'application/pdf,.pdf', onchange: async () => {
        const f = inp.files[0]; if (!f) return;
        if (!await Store.blobPut(id, f)) memory.set(id, f);
        meta = null; show(id);
      } });
      inp.click();
    }, 'primary'));
  }
  function go(n, force) {
    if (!doc) return;
    n = clamp(Math.round(n) || num, 1, doc.numPages);
    const changed = n !== num;
    num = n; pageInput.value = n; countEl.textContent = 'de ' + doc.numPages;
    if (!changed && !force) return;
    if (meta.lastPage !== n) { const rec = Store.get('pdf', meta.id); if (rec) meta = Store.put('pdf', { ...rec, lastPage: n }); }
    render().then(() => { if (changed) body.scrollTo(0, 0); });
  }
  function setZoom(z) { zoom = clamp(z, .5, 5); render(); }

  async function render() {
    if (!doc || !panel.isConnected || !body.clientWidth) return;
    const mine = ++renderId;
    task?.cancel();
    const page = await doc.getPage(num);
    if (mine !== renderId) return;
    const base = page.getViewport({ scale: 1 });
    const scale = Math.max(.1, (body.clientWidth - 24) / base.width * zoom);
    const vpt = page.getViewport({ scale });
    let dpr = Math.min(2.5, devicePixelRatio || 1);
    dpr = Math.min(dpr, Math.sqrt(16e6 / (vpt.width * vpt.height)));   // límite de memoria en tablets
    const cv = h('canvas');
    cv.width = Math.round(vpt.width * dpr); cv.height = Math.round(vpt.height * dpr);
    task = page.render({ canvasContext: cv.getContext('2d'), viewport: vpt, transform: [dpr, 0, 0, dpr, 0, 0] });
    try { await task.promise; } catch (e) { return; }
    if (mine !== renderId) return;
    pageBox.style.cssText = `width:${vpt.width}px;height:${vpt.height}px`;
    const marks = h('div'), layer = h('div', { class: 'croplayer' });
    pageBox.replaceChildren(cv, marks, layer);
    pageBox.classList.toggle('cropping', cropping);
    bindCrop(layer);
    if (flash) { const [x, y, w, ht] = flash; flash = null; const el = box('flash', x, y, w, ht); marks.append(el); el.scrollIntoView({ block: 'center', inline: 'center' }); setTimeout(() => el.remove(), 2600); }
    if (query) highlight(page, vpt, marks);
  }
  const box = (cls, x, y, w, ht) => h('div', { class: cls, style: `left:${x * 100}%;top:${y * 100}%;width:${w * 100}%;height:${ht * 100}%` });

  /* ---------- búsqueda ---------- */
  async function find(dir) {
    const q = norm(searchInput.value.trim());
    if (!doc || !q) { query = ''; hits = []; searchInfo.textContent = ''; return render(); }
    if (q !== query) {
      const mine = ++searchId, d = doc, found = [];
      query = q; hits = []; searchInfo.textContent = 'Buscando…';
      for (let i = 1; i <= d.numPages; i++) {
        const t = await (await d.getPage(i)).getTextContent().catch(() => null);
        if (mine !== searchId || d !== doc) return;
        if (t && norm(t.items.map(x => x.str + (x.hasEOL ? ' ' : '')).join('')).includes(q)) found.push(i);
      }
      hits = found;
      hitAt = hits.findIndex(p => p >= num); if (hitAt < 0) hitAt = 0;
    } else if (hits.length) hitAt = (hitAt + dir + hits.length) % hits.length;
    searchInfo.textContent = hits.length ? `Pág. ${hits[hitAt]} (${hitAt + 1} de ${hits.length})` : 'Sin resultados (si es un escaneo, no tiene texto)';
    if (hits.length) go(hits[hitAt], true); else render();
  }
  async function highlight(page, vpt, marks) {
    const mine = renderId, t = await page.getTextContent().catch(() => null);
    if (!t || mine !== renderId) return;
    for (const it of t.items) {
      const s = norm(it.str); if (!s) continue;
      for (let i = s.indexOf(query); i >= 0; i = s.indexOf(query, i + query.length)) {
        const m = lib.Util.transform(vpt.transform, it.transform), ht = Math.hypot(m[2], m[3]), w = it.width * vpt.scale;
        marks.append(box('found', (m[4] + w * i / s.length) / vpt.width, (m[5] - ht * .85) / vpt.height, w * query.length / s.length / vpt.width, ht / vpt.height));
      }
    }
  }

  /* ---------- recorte ---------- */
  function setCrop(on) {
    cropping = on && !!doc;
    if (!panel) return;
    pageBox.classList.toggle('cropping', cropping);
    cropBtn.setAttribute('aria-pressed', String(cropping));
    cropBtn.lastChild.textContent = cropping ? 'Cancelar' : 'Recortar';
    if (cropping) toast('Dibuja un rectángulo sobre lo que quieres recortar.');
  }
  function bindCrop(layer) {
    layer.onpointerdown = e => {
      if (!cropping || e.button > 0 || !e.isPrimary) return;
      e.preventDefault(); layer.setPointerCapture(e.pointerId);
      const r = layer.getBoundingClientRect();
      const at = ev => [clamp((ev.clientX - r.left) / r.width, 0, 1), clamp((ev.clientY - r.top) / r.height, 0, 1)];
      const [x0, y0] = at(e), rect = box('sel', x0, y0, 0, 0);
      let area = null;
      layer.replaceChildren(rect);
      layer.onpointermove = ev => {
        const [x, y] = at(ev);
        area = [Math.min(x, x0), Math.min(y, y0), Math.abs(x - x0), Math.abs(y - y0)];
        rect.style.cssText = box('sel', ...area).style.cssText;
      };
      const end = ev => {
        layer.onpointermove = layer.onpointerup = layer.onpointercancel = null; layer.replaceChildren();
        if (ev.type === 'pointerup' && area && area[2] * r.width > 14 && area[3] * r.height > 14) cut(area);
      };
      layer.onpointerup = layer.onpointercancel = end;
    };
  }
  /* vuelve a dibujar solo la zona elegida, en alta resolución */
  async function cut(area) {
    const d = doc, m = meta, n = num;
    setCrop(false);
    try {
      const page = await d.getPage(n), base = page.getViewport({ scale: 1 });
      const [fx, fy, fw, fh] = area;
      const width = clamp(fw * 1000, 280, 920);                       // tamaño en la hoja (mide 1000)
      let scale = Math.min(8, width * 2 / (fw * base.width));
      scale = Math.min(scale, Math.sqrt(5e6 / (fw * base.width * fh * base.height)));
      const vpt = page.getViewport({ scale });
      const cv = h('canvas'); cv.width = Math.max(1, Math.round(fw * vpt.width)); cv.height = Math.max(1, Math.round(fh * vpt.height));
      await page.render({ canvasContext: cv.getContext('2d'), viewport: vpt, transform: [1, 0, 0, 1, -fx * vpt.width, -fy * vpt.height] }).promise;
      let src = cv.toDataURL('image/png');
      if (src.length > 700000) src = cv.toDataURL('image/jpeg', .92);
      onCrop?.({ src, w: width, h: width * cv.height / cv.width, from: { pdf: m.id, page: n, area } });
    } catch (e) { toast('No se pudo recortar. Inténtalo de nuevo.'); }
  }

  /* pellizcar para acercar */
  function pinch() {
    let start = 0, factor = 1;
    const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    body.addEventListener('touchstart', e => { if (e.touches.length === 2) { start = dist(e.touches); factor = 1; } }, { passive: true });
    body.addEventListener('touchmove', e => { if (start && e.touches.length === 2) { e.preventDefault(); factor = dist(e.touches) / start; pageBox.style.transform = `scale(${factor})`; } }, { passive: false });
    body.addEventListener('touchend', e => { if (start && e.touches.length < 2) { start = 0; pageBox.style.transform = ''; if (Math.abs(factor - 1) > .05) setZoom(zoom * factor); } });
  }

  return {
    add, library, isPDF, show, render, chooseFiles,
    get current() { return meta?.id; },
    get cropping() { return cropping; },
    cancelCrop: () => setCrop(false),
    /* entrega el panel para colocarlo junto al cuaderno */
    mount(handlers) { if (!panel) build(); ({ onCrop, onClose, onSwitch } = handlers); fillPicker(); if (!doc && !meta) message(all().length ? 'Elige un PDF arriba.' : 'Todavía no hay PDF. Elige «+ Subir PDF…» o arrastra uno aquí.'); return panel; },
    reset() { loadId++; renderId++; searchId++; task?.cancel(); doc?.destroy(); doc = meta = null; setCrop(false); panel?.remove(); panel = null; }
  };
})();
