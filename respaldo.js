'use strict';
/* Respaldo completo en un solo archivo:
   marca + largo de la ficha + ficha (JSON con todos los registros) + los PDF y fotos, uno tras otro. */
const Respaldo = (() => {
  const MARK = 'MICUADERNO2\n', HEAD = MARK.length + 13;   // 12 cifras y un salto de línea

  const withFile = () => [...Store.all('pdf').map(rec => ({ type: 'pdf', rec })), ...Store.all('photo').map(rec => ({ type: 'photo', rec }))];

  async function read({ rec }) {
    let blob = await Store.blobGet(rec.id);      // si no está en este equipo, se baja de tu cuenta
    if (!blob && rec.asset) { try { const r = await fetch('/_blob/' + rec.asset); if (r.ok) blob = await r.blob(); } catch (e) { /* sin acceso */ } }
    return blob;
  }

  /* devuelve el archivo y los nombres de lo que no se pudo incluir */
  async function build() {
    const files = [], blobs = [], missing = [];
    const list = withFile();
    for (const [i, item] of list.entries()) {
      toast(`Preparando respaldo: archivo ${i + 1} de ${list.length}…`, 60000);
      const blob = await read(item);
      if (!blob) { missing.push(item.rec.name); continue; }
      files.push({ id: item.rec.id, size: blob.size, type: blob.type }); blobs.push(blob);
    }
    const header = new TextEncoder().encode(JSON.stringify({ app: 'mi-cuaderno', version: 2, records: Store.dump(), files }));
    const blob = new Blob([MARK, String(header.length).padStart(12, '0') + '\n', header, ...blobs], { type: 'application/octet-stream' });
    return { blob, missing };
  }

  async function download() {
    try {
      const { blob, missing } = await build();
      await saveFile(`mi-cuaderno-${dkey()}.micuaderno`, blob);
      toast(missing.length ? `Respaldo creado, pero faltan ${missing.length} archivo(s) que no están en este equipo: ${missing.slice(0, 3).join(', ')}` : 'Respaldo completo creado.', missing.length ? 9000 : 3000);
    } catch (e) { toast('No se pudo crear el respaldo.'); }
  }

  /* acepta el respaldo completo y también los .json antiguos; solo añade lo que falta */
  async function restore(file) {
    let data, start = 0;
    try {
      if (await file.slice(0, MARK.length).text() === MARK) {
        const size = +(await file.slice(MARK.length, HEAD).text());
        data = JSON.parse(await file.slice(HEAD, HEAD + size).text());
        start = HEAD + size;
        if (start + data.files.reduce((n, f) => n + f.size, 0) !== file.size) return toast('El respaldo está incompleto o dañado.', 5000);
      } else data = JSON.parse(await file.text());
      if (data.app !== 'mi-cuaderno') throw 0;
    } catch (e) { return toast('Ese archivo no es un respaldo de Mi Cuaderno.'); }

    const inFile = new Set((data.files || []).map(f => f.id));
    let added = 0, restored = 0, failed = 0;
    for (const f of data.files || []) {
      toast('Restaurando archivos…', 60000);
      const part = file.slice(start, start + f.size, f.type); start += f.size;
      if (await Store.blobGet(f.id)) continue;
      if (await Store.blobPut(f.id, part)) restored++; else failed++;
    }
    for (const [k, v] of data.records) {
      const [t, id] = k.split('~');
      if (Store.get(t, id)) continue;
      // fuera de claude.ai, la foto se lee del archivo restaurado y no de la nube de Claude
      if (t === 'photo' && v.asset && inFile.has(id) && !window.claude) delete v.asset;
      Store.put(t, v); added++;
    }
    toast(failed ? `${failed} archivo(s) no se pudieron guardar: puede faltar espacio.` : added || restored ? `Se restauraron ${added} elementos y ${restored} archivos.` : 'Todo lo del respaldo ya estaba aquí.', 5000);
    App.render(true);
  }
  return { build, download, restore };
})();
