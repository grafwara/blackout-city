/* Rangliste für den Escape-Modus (eigene Tabelle escape_scores) */
window.EBoard = (() => {
  const cfg = window.BC_CONFIG || {};
  const url = String(cfg.SUPABASE_URL || '').replace(/\/+$/, '');
  const key = String(cfg.SUPABASE_KEY || '');
  const online = !!(url && key);
  const TABLE = 'escape_scores';
  const COLS = 'name,klasse,avatar,score,escaped,time_left_s,rooms,accuracy,duration_s,created_at';
  const LKEY = 'bc_local_escape';

  function headers(extra = {}) {
    const h = Object.assign({ apikey: key, 'Content-Type': 'application/json' }, extra);
    if (key.startsWith('eyJ')) h.Authorization = 'Bearer ' + key;
    return h;
  }
  function localAll() { try { return JSON.parse(localStorage.getItem(LKEY) || '[]'); } catch (e) { return []; } }
  function localSave(e) {
    try {
      const all = localAll(); all.push(Object.assign({ created_at: new Date().toISOString() }, e));
      all.sort((a, b) => b.score - a.score);
      localStorage.setItem(LKEY, JSON.stringify(all.slice(0, 200)));
    } catch (err) { /* egal */ }
  }
  function bestPerPlayer(rows) {
    const seen = new Set();
    return rows.filter(r => { const k = (r.name + '|' + r.klasse).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  }
  async function submit(entry) {
    localSave(entry);
    if (!online) return { ok: false, offline: true };
    const r = await fetch(`${url}/rest/v1/${TABLE}`, { method: 'POST', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify(entry) });
    if (!r.ok) throw new Error('Speichern fehlgeschlagen (' + r.status + ')');
    return { ok: true };
  }
  async function list({ klasse = '', since = null, withStats = false, raw = false, limit = 400 } = {}) {
    let rows;
    if (!online) rows = localAll().filter(r => (!klasse || r.klasse === klasse) && (!since || r.created_at >= since));
    else {
      let q = `${url}/rest/v1/${TABLE}?select=${COLS}${withStats ? ',stats' : ''}&order=score.desc&limit=${limit}`;
      if (klasse) q += `&klasse=eq.${encodeURIComponent(klasse)}`;
      if (since) q += `&created_at=gte.${encodeURIComponent(since)}`;
      const r = await fetch(q, { headers: headers() });
      if (!r.ok) throw new Error('Rangliste nicht erreichbar (' + r.status + ')');
      rows = await r.json();
    }
    return raw ? rows : bestPerPlayer(rows);
  }
  return { submit, list, online };
})();
