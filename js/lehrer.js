/* Lehrkraft-Auswertung */
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sub = Tasks.sub;
  const TOPICS = { ohm: 'Ohmsches Gesetz', mess: 'Messgeräte', reihe: 'Reihenschaltung', parallel: 'Parallelschaltung', gemischt: 'Gemischte Schaltung' };
  City.setLit(6);

  try { $('#kl').value = localStorage.getItem('bc_teacher_klasse') || ''; } catch (e) { /* egal */ }
  if (!Board.online) $('#status').textContent = 'Hinweis: Keine Supabase-Verbindung in js/config.js eingetragen – es werden nur Ergebnisse dieses Geräts angezeigt.';

  async function load() {
    const klasse = $('#kl').value.trim().toUpperCase().replace(/\s+/g, '');
    try { localStorage.setItem('bc_teacher_klasse', klasse); } catch (e) { /* egal */ }
    const per = $('#per').value;
    const days = { day: 0, week: 7, month: 30 }[per];
    let since = null;
    if (per === 'day') { const d = new Date(); d.setHours(0, 0, 0, 0); since = d.toISOString(); }
    else if (days) since = new Date(Date.now() - days * 864e5).toISOString();
    $('#out').innerHTML = '<div class="card">Lade …</div>';
    let rows;
    try { rows = await Board.list({ klasse, since, withStats: true, raw: true, limit: 2000 }); }
    catch (e) { $('#out').innerHTML = `<div class="card">Fehler: ${esc(e.message)}</div>`; return; }
    if (!rows.length) { $('#out').innerHTML = '<div class="card">Keine Spielrunden in diesem Zeitraum.</div>'; return; }

    const players = new Map();
    const topic = {}; const miss = {};
    let accSum = 0, missionsSum = 0;
    rows.forEach(r => {
      const k = String(r.name).toLowerCase() + '|' + r.klasse;
      const p = players.get(k) || { name: r.name, klasse: r.klasse, runs: 0, best: 0, accSum: 0, maxMissions: 0, last: r.created_at };
      p.runs++; p.best = Math.max(p.best, r.score); p.accSum += r.accuracy; p.maxMissions = Math.max(p.maxMissions, r.missions);
      if (r.created_at > p.last) p.last = r.created_at;
      players.set(k, p);
      accSum += r.accuracy; missionsSum += r.missions;
      const st = r.stats || {};
      Object.keys(TOPICS).forEach(t => {
        if (Array.isArray(st[t])) { topic[t] = topic[t] || [0, 0]; topic[t][0] += st[t][0]; topic[t][1] += st[t][1]; }
      });
      (Array.isArray(st.miss) ? st.miss : []).forEach(id => { miss[id] = (miss[id] || 0) + 1; });
    });

    const bars = Object.keys(TOPICS).filter(t => topic[t]).map(t => {
      const [c, n] = topic[t], p = Math.round(100 * c / n);
      return `<div class="trow"><span>${TOPICS[t]}</span><div class="tbar"><i style="width:${p}%" class="${p >= 80 ? 'g' : p >= 60 ? 'y' : 'r'}"></i></div><b>${p}% <small>(${c}/${n})</small></b></div>`;
    }).join('');
    const topMiss = Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 12)
      .map(([id, n]) => `<li><b>${n}×</b><span>${sub(esc(Tasks.LABELS[id] || id))}</span></li>`).join('');
    const list = [...players.values()].sort((a, b) => b.best - a.best);
    const fmtD = s => new Date(s).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });

    $('#out').innerHTML = `
      <div class="kpis">
        <div class="kpi"><b>${list.length}</b><span>Spieler</span></div>
        <div class="kpi"><b>${rows.length}</b><span>Spielrunden</span></div>
        <div class="kpi"><b>${Math.round(accSum / rows.length)}%</b><span>Ø Trefferquote</span></div>
        <div class="kpi"><b>${(missionsSum / rows.length).toLocaleString('de-DE', { maximumFractionDigits: 1 })}</b><span>Ø geschaffte Aufträge (von 6)</span></div>
      </div>
      <div class="card bars"><h2>TREFFERQUOTE NACH THEMA</h2>${bars}</div>
      <div class="card"><h2>HÄUFIGSTE FEHLER</h2>${topMiss ? `<ul class="miss">${topMiss}</ul>` : '<p>Keine Fehler – stark!</p>'}</div>
      <div class="card"><h2>SPIELER</h2><div class="table-wrap"><table class="runs">
        <tr><th>Gamertag</th><th>Klasse</th><th>Runden</th><th>Bester Score</th><th>Ø Quote</th><th>Max. Aufträge</th><th>Zuletzt</th></tr>
        ${list.map(p => `<tr><td>${esc(p.name)}</td><td>${esc(p.klasse)}</td><td class="num">${p.runs}</td><td class="num">$${p.best.toLocaleString('de-DE')}</td>
          <td class="num">${Math.round(p.accSum / p.runs)}%</td><td class="num">${p.maxMissions}/6</td><td>${fmtD(p.last)}</td></tr>`).join('')}
      </table></div></div>`;
  }

  $('#load').onclick = load;
  $('#kl').addEventListener('keydown', e => { if (e.key === 'Enter') load(); });
  load();
})();
