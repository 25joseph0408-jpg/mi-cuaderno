'use strict';
const PHONE_TITLE_ACTIONS = () => [ib('ajustes', 'Ajustes y respaldo', () => App.settings(), { class: 'ib onlyphone' })];
const head = (title, sub, ...actions) => h('header', { class: 'head' },
  h('div', {}, h('h1', {}, title), sub && h('p', { class: 'soft' }, sub)),
  h('div', { class: 'row wrap' }, actions, PHONE_TITLE_ACTIONS()));

/* bloques que caen en un día (incluye los semanales) */
const blocksOn = key => {
  const wd = fromKey(key).getDay();
  return Store.all('block').filter(b => b.date === key || (b.weekly && b.date <= key && fromKey(b.date).getDay() === wd && !(b.skip || []).includes(key)))
    .sort((a, b) => a.start - b.start);
};
const remSort = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);

/* ---------- HOY ---------- */
function toggleRem(r, done) { Store.put('rem', { ...r, done, doneAt: done ? Date.now() : 0 }); App.render(true); }

App.views.hoy = () => {
  const now = new Date(), today = dkey(now), min = now.getHours() * 60 + now.getMinutes();
  const hour = now.getHours(), hello = hour >= 5 && hour < 12 ? 'Buenos días' : hour >= 12 && hour < 19 ? 'Buenas tardes' : 'Buenas noches';
  const blocks = blocksOn(today);
  const current = blocks.find(b => b.start <= min && min < b.end), next = blocks.find(b => b.start > min);
  const rems = Store.all('rem').filter(r => !r.done && r.date <= today).sort(remSort);

  const nowBox = h('section', { class: 'panel nowbox' },
    h('p', { class: 'soft' }, current ? `Ahora, hasta las ${hhmm(current.end)}` : next ? `Lo siguiente, a las ${hhmm(next.start)}` : 'Tu horario de hoy'),
    h('strong', {}, current?.title || next?.title || (blocks.length ? 'Ya no quedan actividades' : 'Sin actividades todavía')),
    current && next && h('p', { class: 'soft' }, `Después: ${next.title} a las ${hhmm(next.start)}`),
    h('div', { style: 'margin-top:10px' }, btn('Ver horario', () => App.go('horario'))));

  const remBox = h('section', { class: 'panel' }, h('h2', {}, 'Pendientes de hoy'),
    rems.length ? rems.map(r => {
      const late = r.date < today || toMin(r.time) < min;
      return h('div', { class: 'item' },
        h('input', { type: 'checkbox', 'aria-label': 'Marcar como hecho: ' + r.title, onchange: () => toggleRem(r, true) }),
        h('span', { class: 'grow' }, r.title),
        h('span', { class: late ? 'late' : 'soft' }, r.date < today ? fmtDate(fromKey(r.date), { day: 'numeric', month: 'short' }) : r.time));
    }) : h('p', { class: 'empty' }, 'Nada pendiente para hoy.'),
    h('div', { style: 'margin-top:8px' }, btn('Nuevo recordatorio', () => editRem(), '', 'mas')));

  const habits = Store.all('habit').sort((a, b) => a.created - b.created);
  const habitInput = h('input', { id: 'habit-new', placeholder: 'Nuevo hábito, p. ej. Leer 20 min', 'aria-label': 'Nuevo hábito', maxlength: '60' });
  const habitBox = h('section', { class: 'panel' }, h('h2', {}, 'Hábitos'),
    habits.map(hb => {
      const on = !!hb.log?.[today];
      let streak = 0;
      for (let d = on ? now : addDays(now, -1); hb.log?.[dkey(d)]; d = addDays(d, -1)) streak++;
      return h('div', { class: 'habit' },
        h('button', { type: 'button', class: 'tick', 'aria-pressed': String(on), 'aria-label': 'Cumplido hoy: ' + hb.name, onclick: () => {
          const log = { ...hb.log }; on ? delete log[today] : log[today] = 1;
          Store.put('habit', { ...hb, log }); App.render(true);
        } }, icon('check')),
        h('div', { class: 'grow' }, h('div', {}, hb.name),
          h('div', { class: 'row' }, h('span', { class: 'dots', title: 'Últimos 7 días' }, Array.from({ length: 7 }, (_, i) => h('i', { class: hb.log?.[dkey(addDays(now, i - 6))] ? 'on' : '' }))),
            h('small', { class: 'soft' }, streak ? `${streak} ${streak === 1 ? 'día seguido' : 'días seguidos'}` : ''))),
        ib('basura', 'Borrar hábito', () => ask('Borrar hábito', `Se borrará «${hb.name}» y su historial.`, 'Borrar', () => { Store.del('habit', hb.id); App.render(true); })));
    }),
    h('form', { class: 'row', style: 'margin-top:8px', onsubmit: e => {
      e.preventDefault(); const name = habitInput.value.trim(); if (!name) return;
      habitInput.value = ''; Store.put('habit', { name, log: {}, created: Date.now() }); App.render(true);
    } }, habitInput, h('button', { class: 'btn', type: 'submit' }, 'Añadir')));

  const ideaInput = h('textarea', { id: 'idea-new', class: 'field', rows: '2', placeholder: 'Suelta una idea y pulsa Enter', 'aria-label': 'Nueva idea',
    onkeydown: e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); addIdea(); } } });
  const addIdea = () => {
    const text = ideaInput.value.trim(); if (!text) return;
    ideaInput.value = ''; Store.put('idea', { text, created: Date.now() }); App.render(true);
  };
  const ideas = Store.all('idea').sort((a, b) => b.created - a.created);
  const ideaBox = h('section', { class: 'panel' }, h('h2', {}, 'Buzón de ideas'),
    h('div', { style: 'display:grid;gap:8px;margin:8px 0' }, ideaInput, h('div', {}, btn('Guardar idea', addIdea, 'primary'))),
    ideas.length ? ideas.map(i => h('div', { class: 'item' },
      h('span', { class: 'grow' }, i.text),
      ib('recordatorios', 'Convertir en recordatorio', () => editRem({ title: i.text }, () => Store.del('idea', i.id))),
      ib('basura', 'Borrar idea', () => { Store.del('idea', i.id); App.render(true); }))) : h('p', { class: 'empty' }, 'El buzón está vacío.'));

  return h('div', { class: 'view' }, head(hello, cap(fmtDate(now, { weekday: 'long', day: 'numeric', month: 'long' }))),
    h('div', { class: 'today' }, h('div', {}, nowBox, remBox, habitBox), h('div', {}, ideaBox)));
};

/* ---------- HORARIO ---------- */
const HOUR = 52, COLORS = ['#b9cdff', '#ffe08a', '#bfe8c9', '#ffc4cc', '#dcc9ff', '#d3dae6'];
let calStart = null;
const spanDays = () => innerWidth < 640 ? 3 : 7;
const mondayOf = d => addDays(d, -((d.getDay() + 6) % 7));

function editBlock(b, occurrence) {
  const isNew = !b.id;
  let color = b.color || COLORS[0], deleted = false;
  const title = h('input', { value: b.title || '', placeholder: 'Clase de Termodinámica, gimnasio…', maxlength: '80' });
  const date = h('input', { type: 'date', value: occurrence || b.date });
  const s = h('input', { type: 'time', value: hhmm(b.start) }), e = h('input', { type: 'time', value: b.end >= 1440 ? '23:59' : hhmm(b.end) });
  const weekly = h('input', { type: 'checkbox', checked: !!b.weekly });
  const note = h('input', { value: b.note || '', placeholder: 'Aula, enlace, detalle (opcional)' });
  const sw = h('div', { class: 'swatches' }, COLORS.map(c => h('button', { type: 'button', class: 'sw', style: '--c:' + c, 'aria-label': 'Color', 'aria-pressed': String(c === color),
    onclick: ev => { color = c; $$('.sw', sw).forEach(x => x.setAttribute('aria-pressed', String(x === ev.currentTarget))); } })));
  const actions = [];
  if (!isNew && b.weekly) actions.push({ text: 'Quitar solo este día', cls: 'danger', run: () => { Store.put('block', { ...b, skip: [...(b.skip || []), occurrence] }); App.render(true); } });
  if (!isNew) actions.push({ text: b.weekly ? 'Borrar toda la serie' : 'Borrar', cls: 'danger', run: () => { Store.del('block', b.id); App.render(true); } });
  actions.push({ text: 'Guardar', cls: 'primary', run: () => {
    const start = toMin(s.value || '00:00'); let end = e.value === '23:59' ? 1440 : toMin(e.value || '00:00');
    if (!date.value) { toast('Elige una fecha.'); return false; }
    if (end <= start) { toast('La hora final debe ser posterior a la inicial. Si pasa de medianoche, crea dos bloques.', 4500); return false; }
    // al editar una serie se conserva su fecha de inicio si no se cambió el día
    const newDate = !isNew && b.weekly && weekly.checked && date.value === occurrence ? b.date : date.value;
    Store.put('block', { ...b, title: title.value.trim() || 'Sin título', date: newDate, start, end, weekly: weekly.checked, note: note.value.trim(), color });
    App.render(true);
  } });
  dialog(isNew ? 'Nuevo bloque' : 'Editar bloque', h('div', { style: 'display:grid;gap:12px' },
    field('Actividad', title), field('Día', date),
    h('div', { class: 'row' }, h('div', { class: 'grow' }, field('Empieza', s)), h('div', { class: 'grow' }, field('Termina', e))),
    h('label', { class: 'row' }, weekly, 'Repetir cada semana'), field('Nota', note), sw), actions);
}

/* reparte en carriles los bloques que se cruzan */
function lanes(list) {
  let group = [], end = -1;
  const out = [];
  const close = () => { const ends = []; for (const it of group) { let i = ends.findIndex(x => x <= it.b.start); if (i < 0) i = ends.length; ends[i] = it.b.end; it.lane = i; } group.forEach(it => { it.n = ends.length; out.push(it); }); group = []; };
  for (const b of list) { if (b.start >= end && group.length) close(); group.push({ b }); end = Math.max(end, b.end); }
  close();
  return out;
}

function placeEv(el, start, end) {
  el.style.top = start / 60 * HOUR + 'px';
  el.style.height = Math.max(18, (end - start) / 60 * HOUR - 1) + 'px';
}
const snap = m => Math.round(m / 15) * 15;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const minAt = (col, y) => clamp((y - col.getBoundingClientRect().top) / HOUR * 60, 0, 1440);

function dragBlock(ev, el, b, key, resize) {
  if (ev.button) return;
  ev.preventDefault(); ev.stopPropagation();
  const sx = ev.clientX, sy = ev.clientY, dur = b.end - b.start;
  let moved = false, start = b.start, end = b.end, col = el.parentElement;
  const offset = minAt(col, sy) - b.start;
  App.busy = true;
  el.setPointerCapture(ev.pointerId);
  const move = e => {
    if (!moved && Math.hypot(e.clientX - sx, e.clientY - sy) < 6) return;
    moved = true;
    if (resize) end = clamp(snap(minAt(col, e.clientY)), start + 15, 1440);
    else {
      const over = $$('.col').find(c => { const r = c.getBoundingClientRect(); return e.clientX >= r.left && e.clientX < r.right; });
      if (over && over !== col) { col = over; col.append(el); el.setPointerCapture(ev.pointerId); }
      start = clamp(snap(minAt(col, e.clientY) - offset), 0, 1440 - dur); end = start + dur;
    }
    placeEv(el, start, end);
    el.lastElementChild.previousElementSibling.textContent = `${hhmm(start)}–${end === 1440 ? '24:00' : hhmm(end)}`;
  };
  const up = e => {
    el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    App.busy = false;
    if (!moved && e.type === 'pointerup') return editBlock(b, key);
    if (moved) {
      const to = col.dataset.key;
      if (b.weekly && to !== key) {             // mover un solo día de la serie
        Store.put('block', { ...b, skip: [...(b.skip || []), key] });
        Store.put('block', { ...b, id: null, weekly: false, skip: [], date: to, start, end });
        toast('Movido solo en esta semana.');
      } else {
        if (b.weekly && (start !== b.start || end !== b.end)) toast('Se cambió la hora de toda la serie.');
        Store.put('block', { ...b, date: b.weekly ? b.date : to, start, end });
      }
    }
    App.render(true); App.restoreCal?.();
  };
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

/* crear arrastrando sobre un hueco (ratón o lápiz); con el dedo, un toque */
function dragNew(ev, col) {
  if (ev.target !== col || ev.button) return;
  const key = col.dataset.key, a = Math.floor(minAt(col, ev.clientY) / 30) * 30;
  if (ev.pointerType === 'touch') return;
  ev.preventDefault();
  const ghost = h('div', { class: 'ev ghost', style: 'left:2px;right:2px;background:' + COLORS[0] });
  let b = a + 60, lo = a, dragged = false;
  App.busy = true;
  col.setPointerCapture(ev.pointerId);
  const move = e => {
    const m = snap(minAt(col, e.clientY));
    if (!dragged && Math.abs(e.clientY - ev.clientY) < 6) return;
    dragged = true; lo = Math.min(a, m); b = Math.max(a + 15, m);
    if (!ghost.isConnected) col.append(ghost);
    placeEv(ghost, lo, b); ghost.textContent = `${hhmm(lo)}–${hhmm(b)}`;
  };
  const up = e => {
    col.removeEventListener('pointermove', move); col.removeEventListener('pointerup', up); col.removeEventListener('pointercancel', up);
    App.busy = false; ghost.remove();
    if (e.type === 'pointerup') editBlock({ date: key, start: lo, end: Math.min(1440, b) });
  };
  col.addEventListener('pointermove', move); col.addEventListener('pointerup', up); col.addEventListener('pointercancel', up);
}

App.views.horario = () => {
  const n = spanDays(), now = new Date(), today = dkey(now);
  if (App.arg) { calStart = fromKey(App.arg); if (n === 7) calStart = mondayOf(calStart); App.arg = null; App.wantNow = true; }
  calStart ||= n === 7 ? mondayOf(now) : addDays(now, 0);
  if (n === 7) calStart = mondayOf(calStart);
  const days = Array.from({ length: n }, (_, i) => addDays(calStart, i));
  const cols = `46px repeat(${n},minmax(0,1fr))`;
  const shift = k => { calStart = addDays(calStart, k * n); App.render(true); };

  const body = h('div', { class: 'calbody', style: 'grid-template-columns:' + cols },
    h('div', { class: 'hours' }, Array.from({ length: 24 }, (_, i) => h('span', {}, pad(i) + ':00'))),
    days.map(d => {
      const key = dkey(d);
      const col = h('div', { class: 'col' + (key === today ? ' is-today' : ''), 'data-key': key,
        onpointerdown: e => dragNew(e, col),
        onclick: e => { if (e.target === col && e.pointerType === 'touch') { const a = Math.floor(minAt(col, e.clientY) / 60) * 60; editBlock({ date: key, start: a, end: a + 60 }); } } });
      for (const { b, lane, n: total } of lanes(blocksOn(key))) {
        const el = h('div', { class: 'ev', tabindex: '0', role: 'button', style: `background:${b.color};left:calc(${lane / total * 100}% + 1px);width:calc(${100 / total}% - 3px)`,
          onkeydown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); editBlock(b, key); } } },
          h('b', {}, b.title), h('span', {}, `${hhmm(b.start)}–${b.end === 1440 ? '24:00' : hhmm(b.end)}`), h('span', { class: 'h' }));
        placeEv(el, b.start, b.end);
        el.onpointerdown = e => dragBlock(e, el, b, key, e.target.classList.contains('h'));
        col.append(el);
      }
      if (key === today) col.append(h('div', { class: 'nowline' }));
      return col;
    }),
    days.some(d => dkey(d) === today) && h('span', { class: 'nowlabel' }));

  const newBlock = () => { const m = Math.min(1380, Math.ceil((new Date().getHours() * 60 + new Date().getMinutes()) / 60) * 60); editBlock({ date: days.some(d => dkey(d) === today) ? today : dkey(days[0]), start: m, end: m + 60 }); };

  return h('div', { class: 'view sched' },
    head('Horario', cap(`${fmtDate(days[0], { day: 'numeric', month: 'short' })} – ${fmtDate(days[n - 1], { day: 'numeric', month: 'short', year: 'numeric' })}`),
      ib('atras', 'Anterior', () => shift(-1)),
      btn('Ahora', () => { calStart = null; App.wantNow = true; App.render(true); }),
      ib('sig', 'Siguiente', () => shift(1)),
      btn('Bloque', newBlock, 'primary', 'mas')),
    h('div', { class: 'cal', onscroll: e => { App.calTop = e.target.scrollTop; } },
      h('div', { class: 'calhead', style: 'grid-template-columns:' + cols }, h('div'),
        days.map(d => h('div', { class: dkey(d) === today ? 'is-today' : '' }, cap(fmtDate(d, { weekday: 'short' })), h('b', {}, d.getDate())))),
      body));
};

App.moveNow = () => {
  const line = $('.nowline'), label = $('.nowlabel');
  if (!line) return;
  const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
  line.style.top = m / 60 * HOUR + 'px';
  if (label) { label.style.top = line.style.top; label.textContent = hhmm(m); }
};
App.restoreCal = () => { const c = $('.cal'); if (c && App.calTop != null) c.scrollTop = App.calTop; };
App.afterRender = keep => {
  if (App.route !== 'horario') { App.wantNow = true; return; }
  App.moveNow();
  const cal = $('.cal');
  if (keep != null) return;
  if (App.wantNow !== false) {
    const d = new Date();
    requestAnimationFrame(() => { cal.scrollTop = Math.max(0, (d.getHours() + d.getMinutes() / 60) * HOUR - cal.clientHeight / 2); App.calTop = cal.scrollTop; });
    App.wantNow = false;
  } else App.restoreCal();
};
let lastSpan = spanDays();
addEventListener('resize', () => { if (spanDays() !== lastSpan) { lastSpan = spanDays(); if (App.route === 'horario') App.render(true); } });

/* ---------- RECORDATORIOS ---------- */
function editRem(r = {}, after) {
  const title = h('input', { value: r.title || '', placeholder: '¿Qué tienes que recordar?', maxlength: '200' });
  const soon = new Date(Date.now() + 3600e3);
  const date = h('input', { type: 'date', value: r.date || dkey(soon) });
  const time = h('input', { type: 'time', value: r.time || `${pad(soon.getHours())}:00` });
  dialog(r.id ? 'Editar recordatorio' : 'Nuevo recordatorio', h('div', { style: 'display:grid;gap:12px' },
    field('Recordatorio', title), h('div', { class: 'row' }, h('div', { class: 'grow' }, field('Fecha', date)), h('div', { class: 'grow' }, field('Hora', time)))),
    [{ text: 'Cancelar' }, { text: 'Guardar', cls: 'primary', run: () => {
      if (!title.value.trim() || !date.value || !time.value) { toast('Escribe el texto, la fecha y la hora.'); return false; }
      Store.put('rem', { done: false, ...r, title: title.value.trim(), date: date.value, time: time.value });
      after?.(); App.render(true);
    } }]);
}

App.views.recordatorios = () => {
  const now = new Date(), today = dkey(now), min = now.getHours() * 60 + now.getMinutes();
  const all = Store.all('rem').filter(r => !r.done || Date.now() - r.doneAt < 7 * 864e5).sort(remSort);
  const row = r => {
    const late = !r.done && (r.date < today || (r.date === today && toMin(r.time) < min));
    const left = 7 - Math.floor((Date.now() - r.doneAt) / 864e5);
    return h('div', { class: 'item' + (r.done ? ' done' : '') },
      h('input', { type: 'checkbox', checked: !!r.done, 'aria-label': (r.done ? 'Volver a pendiente: ' : 'Marcar como hecho: ') + r.title, onchange: e => toggleRem(r, e.target.checked) }),
      h('div', { class: 'grow' }, h('div', {}, r.title),
        h('small', { class: late ? 'late' : 'soft' }, r.done ? `Se borra en ${left} ${left === 1 ? 'día' : 'días'}` : `${late ? 'Atrasado · ' : ''}${r.date === today ? 'Hoy' : cap(fmtDate(fromKey(r.date)))}, ${r.time}`)),
      !r.done && ib('editar', 'Editar', () => editRem(r)),
      ib('basura', 'Borrar', () => { Store.del('rem', r.id); App.render(true); }));
  };
  const column = (name, list, empty) => h('section', { class: 'panel' }, h('h2', {}, name, h('span', {}, list.length)), list.length ? list.map(row) : h('p', { class: 'empty' }, empty));

  const t = h('input', { id: 'rem-title', placeholder: 'Nuevo recordatorio', 'aria-label': 'Texto del recordatorio', maxlength: '200' });
  const d = h('input', { id: 'rem-date', type: 'date', value: today, 'aria-label': 'Fecha' });
  const tm = h('input', { id: 'rem-time', type: 'time', value: hhmm(Math.min(1439, (now.getHours() + 1) * 60)), 'aria-label': 'Hora exacta' });
  const quick = h('form', { class: 'quick', onsubmit: e => {
    e.preventDefault();
    if (!t.value.trim() || !d.value || !tm.value) return toast('Escribe el texto, la fecha y la hora.');
    const title = t.value.trim(); t.value = '';
    Store.put('rem', { title, date: d.value, time: tm.value, done: false }); App.render(true);
  } }, t, d, tm, h('button', { class: 'btn primary', type: 'submit' }, 'Añadir'));

  return h('div', { class: 'view' }, head('Recordatorios', 'Los hechos se borran solos a los 7 días.'), quick,
    h('div', { class: 'board' },
      column('Hoy', all.filter(r => !r.done && r.date <= today), 'Nada para hoy.'),
      column('Próximo', all.filter(r => !r.done && r.date > today), 'Sin fechas próximas.'),
      column('Hecho', all.filter(r => r.done).sort((a, b) => b.doneAt - a.doneAt), 'Lo que marques aparecerá aquí.')));
};
