'use strict';
const Albumes = (() => {
  let current = null, assets = null, assetsReady = null;
  const urls = new Map();
  const getAssets = () => assetsReady ||= (window.claude?.use ? window.claude.use('assets').then(a => assets = a).catch(() => null) : Promise.resolve(null));

  /* muestra una foto venga de la nube o de este equipo */
  function img(p) {
    const el = h('img', { alt: p.name, loading: 'lazy' });
    if (p.asset) el.src = '/_blob/' + p.asset;
    else if (urls.has(p.id)) el.src = urls.get(p.id);
    else Store.blobGet(p.id).then(b => { if (b) { urls.set(p.id, URL.createObjectURL(b)); el.src = urls.get(p.id); } else el.alt = p.name + ' (guardada en otro equipo)'; });
    return el;
  }
  const photosOf = id => Store.all('photo').filter(p => p.album === id).sort((a, b) => b.taken.localeCompare(a.taken));
  const localISO = d => `${dkey(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;

  async function originalDate(file) {
    try {
      if (!window.exifr) await new Promise((ok, no) => document.head.append(h('script', { src: 'https://cdn.jsdelivr.net/npm/exifr@7.1.3/dist/lite.umd.js', onload: ok, onerror: no })));
      const x = await window.exifr.parse(file, ['DateTimeOriginal', 'CreateDate']);
      const d = x?.DateTimeOriginal || x?.CreateDate;
      if (d instanceof Date && !isNaN(d)) return { date: localISO(d), source: 'camara' };
    } catch (e) { /* sin datos EXIF */ }
    return { date: localISO(new Date(file.lastModified)), source: 'archivo' };
  }

  async function addPhotos(files, albumId) {
    await getAssets();
    let n = 0, failed = 0;
    for (const file of files) {
      toast(`Guardando foto ${n + failed + 1} de ${files.length}…`, 20000);
      const meta = await originalDate(file);
      let blob = file;
      if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) {   // p. ej. HEIC del iPhone
        const u = URL.createObjectURL(file), im = await loadImg(u); URL.revokeObjectURL(u);
        if (!im) { failed++; continue; }
        const cv = document.createElement('canvas'); cv.width = im.width; cv.height = im.height; cv.getContext('2d').drawImage(im, 0, 0);
        blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', .92));
      }
      const id = uid(), rec = { id, album: albumId, name: file.name, note: '', taken: meta.date, original: meta.date, source: meta.source, type: blob.type, added: Date.now() };
      try {
        if (assets) rec.asset = (await assets.upload(blob)).id;
        else if (!await Store.blobPut(id, blob)) { urls.set(id, URL.createObjectURL(blob)); toast('Este navegador no conservará la foto al cerrar.', 5000); }
        Store.put('photo', rec); n++;
      } catch (e) { failed++; }
    }
    toast(failed ? `Se guardaron ${n}; ${failed} no se pudieron guardar.` : n === 1 ? 'Foto guardada.' : `${n} fotos guardadas.`);
    App.render(true);
  }

  async function removePhoto(p) {
    if (p.asset) { await getAssets(); try { await assets?.delete(p.asset); } catch (e) { /* ya no existe */ } }
    else Store.blobPut(p.id, undefined);
    Store.del('photo', p.id);
  }

  async function download(p) {
    let blob = null;
    try { blob = p.asset ? await (await fetch('/_blob/' + p.asset)).blob() : await Store.blobGet(p.id); } catch (e) { /* sin acceso */ }
    if (!blob) return toast('No se pudo leer la foto.');
    // en JPG se escribe la fecha elegida dentro del archivo
    if (blob.type === 'image/jpeg' && p.taken !== p.original) {
      try {
        if (!window.piexif) await new Promise((ok, no) => document.head.append(h('script', { src: 'https://cdn.jsdelivr.net/npm/piexifjs@1.0.6/piexif.js', onload: ok, onerror: no })));
        const url = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(blob); });
        let ex; try { ex = piexif.load(url); } catch (e) { ex = { '0th': {}, Exif: {}, GPS: {} }; }
        const stamp = p.taken.replace(/-/g, ':').replace('T', ' ');
        ex.Exif[piexif.ExifIFD.DateTimeOriginal] = stamp; ex.Exif[piexif.ExifIFD.DateTimeDigitized] = stamp; ex['0th'][piexif.ImageIFD.DateTime] = stamp;
        const bin = atob(piexif.insert(piexif.dump(ex), url).split(',')[1]);
        blob = new Blob([Uint8Array.from(bin, c => c.charCodeAt(0))], { type: 'image/jpeg' });
      } catch (e) { toast('Se descarga con la fecha original.'); }
    }
    saveFile(p.name.replace(/\.(heic|heif)$/i, '.jpg'), blob);
  }

  function view(id) {
    const p = Store.get('photo', id); if (!p) return;
    const list = photosOf(p.album), i = list.findIndex(x => x.id === id);
    const taken = h('input', { type: 'datetime-local', step: '1', value: p.taken });
    const note = h('input', { value: p.note || '', placeholder: 'Descripción (sirve para buscarla)' });
    const big = img(p); big.className = 'big'; big.loading = 'eager';
    const orig = new Date(p.original).toLocaleString('es', { dateStyle: 'long', timeStyle: 'short' });
    const d = dialog(p.name, h('div', { style: 'display:grid;gap:12px' }, big,
      h('div', { class: 'row', style: 'justify-content:center' },
        ib('atras', 'Foto anterior', () => { d.close(); view(list[i - 1].id); }, { disabled: i <= 0 }),
        h('span', { class: 'soft' }, `${i + 1} de ${list.length}`),
        ib('sig', 'Foto siguiente', () => { d.close(); view(list[i + 1].id); }, { disabled: i >= list.length - 1 })),
      field('Fecha de la foto', taken),
      h('div', { class: 'row wrap soft' }, h('span', { class: 'grow' }, `Original: ${orig} (${p.source === 'camara' ? 'leída de la cámara' : 'tomada del archivo, la foto no traía datos de cámara'})`), btn('Restaurar original', () => { taken.value = p.original; })),
      field('Nota', note)),
      [{ text: 'Borrar', cls: 'danger', run: () => { ask('Borrar foto', 'Se borrará de este álbum. No se puede deshacer.', 'Borrar', () => { removePhoto(p).then(() => App.render(true)); }); } },
       { text: 'Descargar', run: () => { download({ ...p, taken: taken.value || p.taken }); return false; } },
       { text: 'Guardar', cls: 'primary', run: () => { let t = taken.value || p.taken; if (t.length === 16) t += ':00'; Store.put('photo', { ...p, taken: t, note: note.value.trim() }); App.render(true); } }], { wide: true });
  }

  function editAlbum(a) {
    const name = h('input', { value: a?.name || '', placeholder: 'Vacaciones, universidad…', maxlength: '50' });
    const actions = a ? [{ text: 'Borrar álbum', cls: 'danger', run: () => ask('Borrar álbum', `Se borrará «${a.name}» con sus ${photosOf(a.id).length} fotos.`, 'Borrar', async () => { for (const p of photosOf(a.id)) await removePhoto(p); Store.del('album', a.id); current = null; App.render(true); }) }] : [];
    actions.push({ text: a ? 'Guardar' : 'Crear', cls: 'primary', run: () => {
      const rec = Store.put('album', { ...a, name: name.value.trim() || 'Sin nombre', created: a?.created || Date.now() });
      current = rec.id; App.render(true);
    } });
    dialog(a ? 'Editar álbum' : 'Nuevo álbum', field('Nombre de la carpeta', name), actions);
  }

  App.views.albumes = () => {
    if (App.arg) { current = App.arg; App.arg = null; }
    const album = current && Store.get('album', current);
    if (!album) {
      const list = Store.all('album').sort((a, b) => a.created - b.created);
      return h('div', { class: 'view' }, head('Álbumes', 'Tus fotos por carpetas.', btn('Nuevo álbum', () => editAlbum(), 'primary', 'mas')),
        list.length ? h('div', { class: 'folders' }, list.map(a => {
          const ph = photosOf(a.id);
          return h('button', { type: 'button', class: 'folder', onclick: () => { current = a.id; App.render(true); } },
            h('span', { class: 'cover' }, ph.length ? img(ph[0]) : icon('albumes')), h('b', {}, a.name), h('small', { class: 'soft' }, `${ph.length} ${ph.length === 1 ? 'foto' : 'fotos'}`));
        })) : h('div', { class: 'panel' }, h('p', {}, 'Todavía no hay carpetas.'), h('p', { class: 'soft', style: 'margin:4px 0 12px' }, 'Crea un álbum y sube fotos; se ordenan por la fecha en que se tomaron.'), btn('Crear el primer álbum', () => editAlbum(), 'primary')));
    }
    const photos = photosOf(album.id);
    const file = h('input', { type: 'file', accept: 'image/*', multiple: true, hidden: true, onchange: () => { const f = [...file.files]; file.value = ''; if (f.length) addPhotos(f, album.id); } });
    const months = new Map();
    for (const p of photos) { const k = cap(new Date(p.taken).toLocaleDateString('es', { month: 'long', year: 'numeric' })); if (!months.has(k)) months.set(k, []); months.get(k).push(p); }
    getAssets();
    return h('div', { class: 'view' },
      head(album.name, `${photos.length} ${photos.length === 1 ? 'foto' : 'fotos'}`,
        btn('Álbumes', () => { current = null; App.render(true); }, '', 'atras'), ib('editar', 'Editar álbum', () => editAlbum(album)), btn('Subir fotos', () => file.click(), 'primary', 'mas')),
      file,
      photos.length ? [...months].map(([m, list]) => [h('h2', { style: 'margin-bottom:8px' }, m), h('div', { class: 'photos' }, list.map(p => h('button', { type: 'button', class: 'ph', 'aria-label': p.name, onclick: () => view(p.id) }, img(p))))])
        : h('p', { class: 'empty' }, 'Este álbum está vacío. Sube fotos desde tu equipo.'));
  };
  return { view };
})();
