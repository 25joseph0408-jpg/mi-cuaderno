'use strict';
/* Conexión con Supabase: sesión, registros y archivos. La clave «publishable» es pública a propósito:
   lo que protege los datos son las reglas de supabase.sql y tu contraseña. */
const Nube = (() => {
  const URL_BASE = 'https://wlraprlysaysozqkvhgy.supabase.co';
  const KEY = 'sb_publishable_VuYy6MLQcL39QgaqwhqOvw_KaWOtMiU';
  const SESSION = 'mc-sesion';
  let session = null;
  try { session = JSON.parse(localStorage.getItem(SESSION)); } catch (e) { /* sin sesión */ }

  function keepSession(s) {
    session = s;
    try { s ? localStorage.setItem(SESSION, JSON.stringify(s)) : localStorage.removeItem(SESSION); } catch (e) { /* solo esta vez */ }
  }
  const fromAuth = j => ({ access: j.access_token, refresh: j.refresh_token, expires: Date.now() + (j.expires_in || 3600) * 1000, id: j.user.id, email: j.user.email });

  const MESSAGES = {
    invalid_credentials: 'Correo o contraseña incorrectos.',
    email_not_confirmed: 'Falta confirmar tu correo: abre el enlace que te llegó.',
    user_already_exists: 'Ese correo ya tiene cuenta: usa «Entrar».',
    weak_password: 'Usa una contraseña más larga.',
    signup_disabled: 'No se permiten cuentas nuevas.',
    email_address_not_authorized: 'Supabase solo envía correos al de tu cuenta de Supabase. Usa ese mismo.',
    over_email_send_rate_limit: 'Se enviaron demasiados correos. Espera una hora.'
  };
  async function fail(r) {
    const j = await r.json().catch(() => ({}));
    const code = j.error_code || j.code;
    const e = new Error(MESSAGES[code] || j.msg || j.message || j.error_description || `Error ${r.status}`);
    e.status = r.status; e.code = code;
    throw e;
  }
  async function auth(path, body) {
    const r = await fetch(URL_BASE + '/auth/v1/' + path, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (!r.ok) await fail(r);
    return r.json();
  }

  let refreshing = null;
  async function token() {
    if (!session) throw new Error('Sin sesión');
    if (Date.now() < session.expires - 60000) return session.access;
    refreshing ||= auth('token?grant_type=refresh_token', { refresh_token: session.refresh })
      .then(j => keepSession(fromAuth(j)))
      .catch(e => { if (e.status === 400 || e.status === 401) keepSession(null); throw e; })   // sesión caducada
      .finally(() => { refreshing = null; });
    await refreshing;
    return session.access;
  }
  async function call(path, opts = {}) {
    const headers = { apikey: KEY, Authorization: 'Bearer ' + await token(), ...opts.headers };
    return fetch(URL_BASE + path, { ...opts, headers });
  }

  const filePath = id => `/storage/v1/object/files/${session.id}/${encodeURIComponent(id)}`;

  return {
    get user() { return session && { id: session.id, email: session.email }; },
    async signIn(email, password) { keepSession(fromAuth(await auth('token?grant_type=password', { email, password }))); },
    /* devuelve false si hay que confirmar el correo antes de entrar */
    async signUp(email, password) {
      const back = encodeURIComponent(location.origin + location.pathname);
      const j = await auth('signup?redirect_to=' + back, { email, password });
      if (!j.access_token) return false;
      keepSession(fromAuth(j)); return true;
    },
    signOut() { keepSession(null); },

    /* registros cambiados desde una fecha del servidor, por tandas */
    async changes(since, offset) {
      const q = `select=key,u,v,deleted,updated_at&order=updated_at,key&limit=200&offset=${offset}` + (since ? `&updated_at=gte.${encodeURIComponent(since)}` : '');
      const r = await call('/rest/v1/records?' + q);
      if (!r.ok) await fail(r);
      return r.json();
    },
    async save(rows) {
      const r = await call('/rest/v1/records?on_conflict=user_id,key', { method: 'POST', headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify(rows.map(row => ({ user_id: session.id, ...row }))) });
      if (!r.ok) await fail(r);
    },
    async upload(id, blob) {
      const r = await call(filePath(id), { method: 'POST', headers: { 'x-upsert': 'true', 'Content-Type': blob.type || 'application/octet-stream' }, body: blob });
      if (!r.ok) await fail(r);
    },
    async download(id) {
      const r = await call(filePath(id).replace('/object/', '/object/authenticated/'));
      return r.ok ? r.blob() : null;
    },
    async remove(id) {
      const r = await call(filePath(id), { method: 'DELETE' });
      if (!r.ok && r.status !== 400 && r.status !== 404) await fail(r);
    }
  };
})();
