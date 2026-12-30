'use strict';
const App = { views: {}, route: 'hoy' };

/* ---------- utilidades ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const hhmm = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`;
const toMin = s => { const [h, m] = s.split(':').map(Number); return h * 60 + m; };
const fmtDate = (d, o = { weekday: 'short', day: 'numeric', month: 'short' }) => d.toLocaleDateString('es', o);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* Crea elementos sin usar HTML con datos del usuario */
function h(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'style') e.style.cssText = v;
    else if (k === 'value' || (k in e && typeof v !== 'string')) e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat(Infinity).filter(k => k != null && k !== false));
  return e;
}
const ICONS = {
  hoy: 'M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4M12 8a4 4 0 100 8 4 4 0 000-8z',
  horario: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4M10 10v10M15 10v10',
  recordatorios: 'M6 16V11a6 6 0 0112 0v5l2 2H4zM10 21h4',
  libros: 'M5 4h4v16H5zM9 4h5v16H9zM15 5l4-1 2 15-4 1z',
  albumes: 'M3 6h6l2 2h10v11H3zM7 17l4-4 3 3 2-2 3 3',
  buscar: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',
  mas: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5 9-10',
  basura: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', editar: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  atras: 'M15 5l-7 7 7 7', sig: 'M9 5l7 7-7 7', undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6', redo: 'M15 7l5 5-5 5M20 12H10a6 6 0 00-6 6',
  pluma: 'M4 20l3-8 9-9 5 5-9 9zM7 12l5 5M4 20l6-6', lapiz: 'M4 20l1-4L16 5l3 3L8 19zM4 20l4-1',
  resaltador: 'M9 15l-3-3 9-9 6 6-9 9zM6 12l-2 5 3 3 5-2M3 21h8', borrador: 'M8 20l-5-5L13 5l7 7-8 8zM8 10l7 7M12 20h9',
  lazo: 'M12 4c5 0 9 2.5 9 6s-4 6-9 6-9-2.5-9-6 4-6 9-6zM7 15c-2 2 0 4-2 6', forma: 'M4 4h9v9H4zM16 11a5 5 0 100 10 5 5 0 000-10z',
  linea: 'M5 19L19 5', rect: 'M4 6h16v12H4z', elipse: 'M12 5c5 0 8 3 8 7s-3 7-8 7-8-3-8-7 3-7 8-7z', flecha: 'M5 19L19 5M10 5h9v9',
  imagen: 'M4 5h16v14H4zM4 17l5-5 4 4 2-2 5 5M15 9h.01', dedo: 'M9 11V5a2 2 0 014 0v6l5 1a2 2 0 012 2l-1 7H10l-5-6a2 2 0 013-2l1 1',
  paginas: 'M5 4h6v7H5zM14 4h5v7h-5zM5 14h6v6H5zM14 14h5v6h-5z', bajar: 'M12 4v11M7 11l5 5 5-5M5 20h14', reloj: 'M12 4a8 8 0 100 16 8 8 0 000-16zM12 8v4l3 2',
  pdf: 'M6 3h8l5 5v13H6zM14 3v5h5M9 13h7M9 17h7', recortar: 'M7 3v14h14M3 7h14v14', copia: 'M9 9h11v11H9zM5 15H4V4h11v1',
  girar: 'M20 11a8 8 0 10-2.5 6M20 4v7h-7', delante: 'M9 9h11v11H9zM4 15V4h11', detras: 'M4 4h11v11H4zM20 9v11H9', candado: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3', abierto: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 016.8-1',
  teclado: 'M3 7h18v11H3zM7 11h.01M11 11h.01M15 11h.01M8 15h8', zoomin: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4M11 8v6M8 11h6', zoomout: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4M8 11h6'
};
function icon(n) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'i'); s.setAttribute('aria-hidden', 'true');
  const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', ICONS[n] || ''); s.append(p);
  return s;
}
const ib = (name, label, onclick, extra = {}) => h('button', { class: 'ib', type: 'button', 'aria-label': label, title: label, onclick, ...extra }, icon(name));
const btn = (text, onclick, cls = '', ic) => h('button', { class: 'btn ' + cls, type: 'button', onclick }, ic && icon(ic), text);
const field = (label, el) => h('label', { class: 'f' }, label, el);

let toastT;
function toast(msg, ms = 2600) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}

/* ---------- diálogos ---------- */
function dialog(title, body, actions = [], opts = {}) {
  const back = document.activeElement;
  const close = () => { shade.remove(); opts.onclose?.(); back?.focus?.(); };
  const box = h('form', { class: 'dlg' + (opts.wide ? ' wide' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': title,
    onsubmit: e => { e.preventDefault(); $('.btn.primary', box)?.click(); } },
    h('div', { class: 'row' }, h('h2', { class: 'grow' }, title), ib('x', 'Cerrar', () => close())),
    body,
    actions.length ? h('div', { class: 'row wrap', style: 'justify-content:flex-end' }, actions.map(a => btn(a.text, () => { if (a.run?.() !== false) close(); }, a.cls))) : null,
    h('button', { type: 'submit', hidden: true }));
  const shade = h('div', { class: 'shade', onpointerdown: e => { if (e.target === shade) close(); } }, box);
  shade.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
  shade.close = close;
  $('#layer').append(shade);
  (box.querySelector('input:not([type=file]),textarea') || box.querySelector('button')).focus();
  return shade;
}
const ask = (title, text, yes, run) => dialog(title, h('p', {}, text), [{ text: 'Cancelar' }, { text: yes, cls: 'primary', run }]);

/* ---------- almacenamiento: copia local + nube privada ---------- */
const Store = (() => {
  const data = new Map();          // clave "tipo~id" -> {u, v}
  const dirty = new Map();         // clave -> 'set' | 'del'
  const parts = new Map();         // clave -> nº de fragmentos en la nube
  const CHUNK = 60000;
  let idb = null, col = null, timer = 0, flushing = false, status = 'local';
  const listeners = [];
  const emit = keys => listeners.forEach(f => f(keys));

  const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function openIDB() {
    try {
      const r = indexedDB.open('mi-cuaderno', 1);
      r.onupgradeneeded = () => { for (const n of ['rec', 'blob', 'meta']) r.result.createObjectStore(n); };
      idb = await req(r);
    } catch (e) { idb = null; }
  }
  function idbPut(store, key, val) {
    if (!idb) return Promise.resolve(false);
    return new Promise(ok => {
      try {
        const t = idb.transaction(store, 'readwrite');
        val === undefined ? t.objectStore(store).delete(key) : t.objectStore(store).put(val, key);
        t.oncomplete = () => ok(true); t.onerror = t.onabort = () => ok(false);
      } catch (e) { ok(false); }
    });
  }
  async function idbAll(store) {
    if (!idb) return [];
    const s = idb.transaction(store).objectStore(store);
    const [k, v] = await Promise.all([req(s.getAllKeys()), req(s.getAll())]);
    return k.map((key, i) => [key, v[i]]);
  }
  const saveDirty = () => idbPut('meta', 'dirty', [...dirty]);

  async function init() {
    await openIDB();
    try {
      for (const [k, v] of await idbAll('rec')) data.set(k, v);
      const m = new Map(await idbAll('meta'));
      for (const [k, op] of m.get('dirty') || []) dirty.set(k, op);
    } catch (e) { /* sin copia local */ }
    connect();   // no bloquea la primera pantalla
  }

  async function connect() {
    if (!window.claude?.use) return;
    setStatus('conectando');
    try {
      const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
      const me = user && await user.id();
      if (!db || !me) return setStatus('local');
      col = db.collection('data/users/' + me);
      col.onSnapshot(snap => remote(snap), () => setStatus('error'));
    } catch (e) { setStatus('local'); }
  }

  function remote(snap) {
    const groups = new Map();
    for (const d of snap.docs) {
      const [t, id, n] = d.id.split('~');
      const key = t + '~' + id;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)[+n || 0] = d.data();
    }
    const changed = [];
    for (const [key, g] of groups) {
      const head = g[0];
      if (!head) continue;
      parts.set(key, head.n || 1);
      if (dirty.has(key)) continue;
      const local = data.get(key);
      if (local && local.u >= head.u) { if (!local.s) { local.s = 1; idbPut('rec', key, local); } continue; }
      let str = '', ok = true;
      for (let i = 0; i < head.n; i++) { if (!g[i] || g[i].u !== head.u) { ok = false; break; } str += g[i].s; }
      if (!ok) continue;
      try {
        const rec = { u: head.u, v: JSON.parse(str), s: 1 };
        data.set(key, rec); idbPut('rec', key, rec); changed.push(key);
      } catch (e) { /* fragmento incompleto */ }
    }
    const firm = !snap.metadata.fromCache;
    if (firm) {
      for (const [key, rec] of data) {
        if (groups.has(key) || dirty.has(key)) continue;
        if (rec.s) { data.delete(key); idbPut('rec', key, undefined); changed.push(key); }  // borrado en otro equipo
        else dirty.set(key, 'set');                                                          // creado sin conexión
      }
      setStatus(dirty.size ? 'guardando' : 'nube');
      schedule();
    }
    if (changed.length) emit(changed);
  }

  function setStatus(s) { status = s; document.dispatchEvent(new CustomEvent('sync', { detail: s })); }
  function schedule(ms = 900) { if (!col) return; clearTimeout(timer); timer = setTimeout(flush, ms); }

  async function flush() {
    if (!col || flushing) return;
    flushing = true;
    let failed = false;
    if (dirty.size) setStatus('guardando');
    for (const [key, op] of [...dirty]) {
      const rec = data.get(key);
      try {
        const old = parts.get(key) || 0;
        if (op === 'del' || !rec) {
          for (let i = Math.max(old, 1) - 1; i >= 0; i--) await col.doc(i ? key + '~' + i : key).delete();
          parts.delete(key);
          if (dirty.get(key) === op) dirty.delete(key);
        } else {
          const str = JSON.stringify(rec.v), n = Math.max(1, Math.ceil(str.length / CHUNK)), u = rec.u;
          for (let i = n - 1; i >= 0; i--) await col.doc(i ? key + '~' + i : key).set({ u, n, s: str.slice(i * CHUNK, (i + 1) * CHUNK) });
          for (let i = n; i < old; i++) await col.doc(key + '~' + i).delete();
          parts.set(key, n);
          if (data.get(key)?.u === u) { dirty.delete(key); rec.s = 1; idbPut('rec', key, rec); }
        }
      } catch (e) {
        failed = true;
        if (e?.code === 'quota_exceeded') toast('El espacio en la nube está lleno. Borra páginas o cuadernos que no uses.', 6000);
        break;
      }
    }
    flushing = false;
    saveDirty();
    setStatus(failed ? 'error' : dirty.size ? 'guardando' : 'nube');
    if (dirty.size) schedule(failed ? 15000 : 900);
  }

  const key = (t, id) => t + '~' + id;
  return {
    init, flush,
    get status() { return status; },
    on: f => listeners.push(f),
    get: (t, id) => data.get(key(t, id))?.v,
    all(t) { const out = []; for (const [k, r] of data) if (k.startsWith(t + '~')) out.push(r.v); return out; },
    put(t, v) {
      v.id ||= uid();
      const k = key(t, v.id), rec = { u: Math.max(Date.now(), (data.get(k)?.u || 0) + 1), v, s: data.get(k)?.s };
      data.set(k, rec); dirty.set(k, 'set');
      idbPut('rec', k, rec).then(ok => { if (!ok && !col) toast('Este navegador no permite guardar. Exporta un respaldo antes de salir.', 6000); });
      saveDirty(); schedule();
      return v;
    },
    del(t, id) {
      const k = key(t, id);
      data.delete(k); dirty.set(k, 'del');
      idbPut('rec', k, undefined); saveDirty(); schedule();
    },
    dump() { return [...data].map(([k, r]) => [k, r.v]); },
    blobPut: (id, b) => idbPut('blob', id, b),
    async blobGet(id) { try { return idb ? await req(idb.transaction('blob').objectStore('blob').get(id)) : null; } catch (e) { return null; } }
  };
})();

/* ---------- descargas ---------- */
let downloadsNS = null;
async function saveFile(filename, blob) {
  if (window.claude?.use) {
    downloadsNS ||= await window.claude.use('downloads');
    if (!downloadsNS) return toast('La descarga no está disponible en esta vista.');
    try { await downloadsNS.save({ filename, data: blob }); } catch (e) { toast('No se guardó el archivo.'); }
    return;
  }
  const a = h('a', { href: URL.createObjectURL(blob), download: filename });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ---------- navegación ---------- */
const SECTIONS = [['hoy', 'Hoy'], ['horario', 'Horario'], ['recordatorios', 'Recordatorios'], ['libros', 'Libros'], ['albumes', 'Álbumes']];
const STATUS = { local: 'Guardado solo en este equipo', conectando: 'Conectando…', guardando: 'Guardando…', nube: 'Sincronizado con tu cuenta', error: 'Sin conexión, se reintentará' };

function renderNav() {
  const nav = $('#nav');
  const item = (id, label, run, extra) => h('button', { type: 'button', 'data-go': id, onclick: run, 'aria-current': App.route === id ? 'page' : false }, icon(id), h('span', {}, label), extra);
  nav.replaceChildren(h('div', { class: 'brand' }, 'Mi Cuaderno'),
    ...SECTIONS.map(([id, l]) => item(id, l, () => App.go(id))),
    h('div', { class: 'sp' }),
    item('buscar', 'Buscar', () => App.search(), h('kbd', {}, 'Ctrl K')),
    item('ajustes', 'Ajustes', () => App.settings()));
}

App.go = (route, arg) => {
  App.route = SECTIONS.some(s => s[0] === route) ? route : 'hoy';
  App.arg = arg;
  if (location.hash.slice(1) !== App.route) { try { history.replaceState(null, '', '#' + App.route); } catch (e) { /* vista sin historial */ } }
  renderNav(); App.render(true);
};

App.render = (fresh) => {
  const main = $('#main');
  // No reconstruir mientras la persona escribe o arrastra
  if (!fresh && (App.busy || (main.contains(document.activeElement) && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && document.activeElement.value && document.activeElement.type !== 'checkbox'))) { App.pending = true; return; }
  App.pending = false;
  const focusId = document.activeElement?.id;
  const keep = !fresh ? ($('.cal', main)?.scrollTop ?? main.scrollTop) : null;
  main.replaceChildren(App.views[App.route]());
  App.afterRender?.(keep);
  if (keep != null) (($('.cal', main)) || main).scrollTop = keep;
  if (focusId) document.getElementById(focusId)?.focus({ preventScroll: true });
};

/* ---------- buscador global ---------- */
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function mark(text, q) {
  const i = norm(text).indexOf(q);
  if (i < 0) return text.slice(0, 90);
  const a = Math.max(0, i - 30);
  return [a ? '…' : '', text.slice(a, i), h('mark', {}, text.slice(i, i + q.length)), text.slice(i + q.length, i + q.length + 60)];
}
App.search = () => {
  if ($('.results')) return;
  const input = h('input', { type: 'search', placeholder: 'Ideas, recordatorios, horario, páginas, fotos…', 'aria-label': 'Buscar en todo' });
  const out = h('div', { class: 'results' });
  const d = dialog('Buscar', h('div', {}, input, out), [], { wide: true });
  input.oninput = () => {
    const q = norm(input.value.trim());
    out.replaceChildren();
    if (!q) return;
    let total = 0;
    const group = (name, list, text, sub, open) => {
      const hits = list.filter(x => norm(text(x)).includes(q)).slice(0, 8);
      if (!hits.length) return;
      total += hits.length;
      out.append(h('h3', {}, name), ...hits.map(x => h('button', { type: 'button', onclick: () => { d.close(); open(x); } }, h('span', {}, mark(String(text(x)), q)), h('small', {}, sub(x)))));
    };
    group('Ideas', Store.all('idea'), x => x.text, x => 'Buzón', () => App.go('hoy'));
    group('Hábitos', Store.all('habit'), x => x.name, () => 'Hoy', () => App.go('hoy'));
    group('Horario', Store.all('block'), x => x.title + (x.note ? ' · ' + x.note : ''), x => `${fmtDate(fromKey(x.date))}, ${hhmm(x.start)}–${hhmm(x.end)}`, x => App.go('horario', x.date));
    group('Recordatorios', Store.all('rem'), x => x.title, x => `${fmtDate(fromKey(x.date))} ${x.time}${x.done ? ', hecho' : ''}`, () => App.go('recordatorios'));
    group('Libros', Store.all('book'), x => x.name, x => x.kind === 'diario' ? 'Diario' : 'Cuaderno', x => Libros.open(x.id));
    group('Páginas escritas', Store.all('page').filter(p => Store.get('book', p.book)), x => x.text || '', x => `${Store.get('book', x.book).name}, ${fmtDate(new Date(x.created))}`, x => Libros.open(x.book, x.id));
    group('PDF', Store.all('pdf'), x => x.name + (x.course ? ' · ' + x.course : ''), x => `PDF, ${x.pages} páginas`, x => Libros.withPdf(x));
    group('Álbumes', Store.all('album'), x => x.name, () => 'Álbum', x => App.go('albumes', x.id));
    group('Fotos', Store.all('photo'), x => `${x.name} ${x.note || ''} ${fmtDate(new Date(x.taken), { day: 'numeric', month: 'long', year: 'numeric' })}`, x => Store.get('album', x.album)?.name || '', x => { App.go('albumes', x.album); Albumes.view(x.id); });
    if (!total) out.append(h('p', { class: 'empty' }, 'Sin resultados. Prueba con otra palabra.'));
  };
};

/* ---------- app instalable y sin internet (fuera de claude.ai) ---------- */
let installPrompt = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; });
addEventListener('appinstalled', () => { installPrompt = null; toast('Mi Cuaderno quedó instalada.'); });
function offlineApp() {
  if (window.claude || !('serviceWorker' in navigator)) return;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.storage?.persist?.().catch(() => {});   // pide al navegador no borrar tus datos por falta de espacio
}
function installRow() {
  if (window.claude) return null;
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) return h('p', { class: 'soft' }, 'Estás usando la app instalada.');
  if (installPrompt) {
    const b = btn('Instalar como app', async () => { const p = installPrompt; installPrompt = null; b.hidden = true; p.prompt(); await p.userChoice; }, '', 'bajar');
    return b;
  }
  return h('p', { class: 'soft' }, 'Para instalarla: en Chrome o Edge usa el menú del navegador y elige «Instalar». En iPhone o iPad, en Safari: Compartir > Añadir a pantalla de inicio.');
}

/* ---------- ajustes y respaldo ---------- */
App.settings = () => {
  const install = btn('Instalar en esta computadora', async () => { await desktop.install.request(); }, '', 'bajar');
  install.hidden = true;
  let desktop = null;
  window.claude?.use?.('desktop').then(async d => { desktop = d; if (await d?.install?.state() === 'available') install.hidden = false; }).catch(() => {});
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async () => {
    try {
      const j = JSON.parse(await file.files[0].text());
      if (j.app !== 'mi-cuaderno') throw 0;
      let n = 0;
      for (const [k, v] of j.records) { const [t, id] = k.split('~'); if (!Store.get(t, id)) { Store.put(t, v); n++; } }
      toast(n ? `Se restauraron ${n} elementos.` : 'Todo lo del respaldo ya estaba aquí.');
      App.render(true);
    } catch (e) { toast('Ese archivo no es un respaldo de Mi Cuaderno.'); }
    file.value = '';
  } });
  const theme = h('select', { onchange: () => { App.theme(theme.value); } },
    [['', 'Según el equipo'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([v, t]) => h('option', { value: v, selected: (localGet('theme') || '') === v }, t)));
  dialog('Ajustes', h('div', { style: 'display:grid;gap:14px' },
    field('Apariencia', theme),
    install,
    installRow(),
    h('p', { class: 'soft' }, STATUS[Store.status]),
    h('div', { class: 'row wrap' },
      btn('Descargar respaldo', () => saveFile(`mi-cuaderno-${dkey()}.json`, new Blob([JSON.stringify({ app: 'mi-cuaderno', version: 1, records: Store.dump() })], { type: 'application/json' })), '', 'bajar'),
      btn('Restaurar respaldo', () => file.click())),
    h('p', { class: 'soft' }, 'El respaldo incluye textos, trazos, horario y recordatorios. Las fotos de los álbumes y los archivos PDF no van dentro del archivo: guarda tus originales.'),
    file));
};
function localGet(k) { try { return localStorage.getItem('mc-' + k); } catch (e) { return null; } }
function localSet(k, v) { try { localStorage.setItem('mc-' + k, v); } catch (e) { /* opcional */ } }
App.theme = v => {
  localSet('theme', v);
  if (v) document.documentElement.dataset.theme = v; else delete document.documentElement.dataset.theme;
};

/* ---------- arranque ---------- */
App.start = async () => {
  const t = localGet('theme'); if (t) App.theme(t);
  offlineApp();
  await Store.init();
  Store.on(keys => { if (Libros.isOpen()) Libros.remote(keys); else App.render(false); });
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); App.search(); }
  });
  document.addEventListener('focusout', () => setTimeout(() => { if (App.pending) App.render(false); }, 200));
  document.addEventListener('visibilitychange', () => { if (document.hidden) Store.flush(); else tick(); });
  window.addEventListener('hashchange', () => App.go(location.hash.slice(1)));
  App.go(location.hash.slice(1) || 'hoy');
  tick(); setInterval(tick, 20000);
};

/* Cada 20 s: avisos, limpieza de hechos y línea de hora actual */
const warned = new Set();
let lastDay = dkey();
function tick() {
  const now = new Date(), week = 7 * 864e5;
  let changed = false;
  for (const r of Store.all('rem')) {
    if (r.done && Date.now() - r.doneAt > week) { Store.del('rem', r.id); changed = true; continue; }
    const due = fromKey(r.date); due.setMinutes(toMin(r.time));
    const late = now - due;
    if (!r.done && late >= 0 && late < 90000 && !warned.has(r.id + r.date + r.time)) {
      warned.add(r.id + r.date + r.time);
      toast('Recordatorio: ' + r.title, 9000); changed = true;
    }
  }
  if (dkey() !== lastDay) { lastDay = dkey(); changed = true; }
  App.moveNow?.();
  if (changed && !Libros.isOpen()) App.render(false);
}
