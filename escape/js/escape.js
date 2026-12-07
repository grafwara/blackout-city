/* BLACKOUT CITY: ESCAPE – Spiellogik */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const screen = $('#screen'), hud = $('#hud'), fx = $('#fx'), app = $('#app'), cityCv = $('#city');
  const T = Tasks, fmt = T.fmt, sub = T.sub, rnd = T.rnd;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtCash = n => Math.round(n).toLocaleString('de-DE');
  const clockStr = s => { s = Math.max(0, Math.ceil(s)); return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
  const store = {
    get(k, d) { try { const v = localStorage.getItem('bc_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bc_' + k, JSON.stringify(v)); } catch (e) { /* egal */ } }
  };

  const TOTAL = 20 * 60, HINT_COST = 45;
  const ROOM_NAMES = ['Wachraum', 'Schaltraum', 'Messlabor', 'Kabeltunnel', 'Leitstand'];
  const TOPICS = { ohm: 'Ohmsches Gesetz', mess: 'Messgeräte', reihe: 'Reihenschaltung', parallel: 'Parallelschaltung', gemischt: 'Gemischte Schaltung' };
  const RANKS = [[0, 'Gefangener'], [3000, 'Ausbrecher'], [6000, 'Fluchtprofi'], [9000, 'Phantom'], [12000, 'Legende']];
  const rankFor = s => RANKS.filter(r => s >= r[0]).pop()[1];

  let player = store.get('player', { name: '', klasse: '', avatar: 0 });
  let run = null, keyFn = null, storySeen = false;

  /* ---------- Aufräumen ---------- */
  const cleanups = [];
  function later(fn, ms) { const id = setTimeout(fn, ms); cleanups.push(() => clearTimeout(id)); return id; }
  function clearScreen() {
    keyFn = null;
    while (cleanups.length) { try { cleanups.pop()(); } catch (e) { /* egal */ } }
    app.scrollTop = 0;
  }
  function showCity(on) { cityCv.style.display = on ? '' : 'none'; }

  /* ---------- Effekte ---------- */
  function flash(kind) { const d = document.createElement('div'); d.className = 'flash ' + kind; fx.appendChild(d); setTimeout(() => d.remove(), 700); }
  function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  function floatText(text, cls, el) {
    const d = document.createElement('div');
    d.className = 'float ' + (cls || '');
    d.textContent = text;
    const r = (el || hud).getBoundingClientRect();
    d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + r.height / 2 + 20) + 'px';
    fx.appendChild(d); setTimeout(() => d.remove(), 1400);
  }
  function banner(text, cls = '') { const d = document.createElement('div'); d.className = 'banner ' + cls; d.textContent = text; fx.appendChild(d); setTimeout(() => d.remove(), 1500); }
  const S = {
    door() { SFX.raw.noise(0.5, 0.35, 0, 200); SFX.raw.tone(110, 0.5, 'sawtooth', 0.25, 0, 60); later(() => SFX.mission(), 400); },
    alarm() { [0, 0.25, 0.5].forEach(w => SFX.raw.tone(880, 0.18, 'square', 0.3, w, 440)); },
    beep() { SFX.raw.tone(1200, 0.05, 'square', 0.18); },
    pickup() { [660, 880, 1320].forEach((f, i) => SFX.raw.tone(f, 0.09, 'triangle', 0.35, i * 0.07)); },
    radio() { SFX.raw.noise(0.12, 0.12, 0, 2500); }
  };

  /* ---------- Spielzustand ---------- */
  function newRun() {
    const digits = Array.from({ length: 4 }, () => rnd.int(1, 9));
    run = {
      left: TOTAL, lastTick: 0, clockOn: false, penalties: 0, hints: 0, score: 0, shown: 0,
      room: 0, digits, found: [false, false, false, false], order: rnd.shuffle([0, 1, 2, 3]),
      items: ['flashlight'], stats: {}, miss: [], correct: 0, total: 0, bolts: 0, t0: Date.now(), ended: false,
      rs: { wachraum: {}, schaltraum: { stage: 0, wires: [] }, messlabor: {}, leitstand: {} }
    };
    renderHud();
  }
  function record(topic, ok, id) {
    const s = run.stats[topic] || (run.stats[topic] = [0, 0]);
    s[1]++; run.total++;
    if (ok) { s[0]++; run.correct++; } else if (run.miss.length < 60) run.miss.push(id);
  }
  function addScore(n, silent) {
    run.score += n;
    if (!silent) floatText('+' + n, 'cashf', $('#hudScore'));
    updateHud();
    return n;
  }
  function penalty(sec, why) {
    if (!run || run.ended) return;
    run.left -= sec; run.penalties += sec;
    S.alarm(); flash('bad'); shake($('#scene') || $('#rStage'));
    floatText(`−${sec} s ${why || ''}`, 'penf', $('#clock'));
    updateHud();
    if (run.left <= 0) timeUp();
  }
  function awardDigit(i) {
    run.found[i] = true;
    S.pickup();
    banner(`CODE-ZIFFER ${run.digits[i]} GEFUNDEN!`, 'code-b');
    updateHud();
  }
  function addItem(id, label) {
    if (!run.items.includes(id)) run.items.push(id);
    S.pickup(); banner('ITEM: ' + label.toUpperCase(), 'item-b'); updateHud();
  }

  /* ---------- Uhr ---------- */
  let clockTimer = 0;
  function startClock() {
    stopClock();
    run.clockOn = true; run.lastTick = performance.now();
    clockTimer = setInterval(() => {
      if (!run || !run.clockOn) return;
      const now = performance.now(), dt = (now - run.lastTick) / 1000; run.lastTick = now;
      const before = Math.ceil(run.left);
      run.left -= dt;
      const after = Math.ceil(run.left);
      if (after !== before && after <= 60 && after > 0) SFX.tick();
      updateClock();
      if (run.left <= 0) timeUp();
    }, 200);
  }
  function stopClock() { clearInterval(clockTimer); if (run) run.clockOn = false; }

  /* ---------- HUD ---------- */
  const ITEM_ICONS = { flashlight: ['flashlight', 'Taschenlampe'], note: ['note', 'Notiz'], meter: ['meter', 'Multimeter'], keycard: ['keycard', 'Schlüsselkarte'] };
  function renderHud() {
    if (!run) { hud.hidden = true; hud.innerHTML = ''; return; }
    hud.hidden = false;
    hud.innerHTML = `
      <div class="hud-l"><span class="clock" id="clock">${clockStr(run.left)}</span><span class="hscore">$<b id="hudScore">${fmtCash(run.score)}</b></span></div>
      <div class="hud-c"><span class="code-slots" id="codeSlots"></span><span class="inv" id="inv"></span></div>
      <div class="hud-r">
        <button class="icon-btn hintb" id="hintBtn" title="Zoe anfunken (−${HINT_COST} s)" aria-label="Hinweis von Zoe">?</button>
        <button class="icon-btn" id="sndBtn" title="Ton an/aus" aria-label="Ton an/aus">${SFX.on ? '♪' : '–'}</button>
        <button class="icon-btn" id="quitBtn" title="Flucht abbrechen" aria-label="Abbrechen">✕</button></div>`;
    $('#sndBtn').onclick = () => { SFX.toggle(); $('#sndBtn').textContent = SFX.on ? '♪' : '–'; };
    $('#quitBtn').onclick = () => { if (confirm('Flucht abbrechen? Der Fortschritt geht verloren.')) { stopClock(); run = null; title(); } };
    $('#hintBtn').onclick = askHint;
    updateHud();
  }
  function updateClock() {
    const c = $('#clock'); if (!c || !run) return;
    c.textContent = clockStr(run.left);
    c.classList.toggle('warn', run.left <= 300);
    c.classList.toggle('danger', run.left <= 120);
  }
  function updateHud() {
    if (!run) return;
    updateClock();
    const sc = $('#hudScore'); if (sc) sc.textContent = fmtCash(run.score);
    const cs = $('#codeSlots');
    if (cs) cs.innerHTML = run.digits.map((d, i) => `<span class="slot ${run.found[i] ? 'on' : ''}" title="${ROOM_NAMES[i === 3 ? 3 : i]}"><small>${['W', 'S', 'M', 'T'][i]}</small>${run.found[i] ? d : '_'}</span>`).join('');
    const inv = $('#inv');
    if (inv) {
      inv.innerHTML = run.items.map(id => `<button class="item" data-item="${id}" title="${ITEM_ICONS[id][1]}" aria-label="${ITEM_ICONS[id][1]}">${id === 'note' ? '<span class="note-ic">✉</span>' : Pixel.svg(ITEM_ICONS[id][0], 26)}</button>`).join('');
      $$('.item', inv).forEach(b => { b.onclick = () => useItem(b.dataset.item); });
    }
  }
  function useItem(id) {
    if (id === 'note' && run.rs.wachraum.note) return showNote();
    const txt = { flashlight: 'Deine Taschenlampe. Die Batterie hält – hoffentlich.', meter: 'Multimeter: Voltmeter misst parallel, Amperemeter in Reihe. Gleich wichtig!', keycard: 'Schlüsselkarte „KABELTUNNEL“. Öffnet die Tunneltür im Messlabor.' }[id];
    if (txt) say('du', txt);
  }

  /* ---------- Funk / Dialog ---------- */
  const WHO = { zoe: ['zoe', 'ZOE (FUNK)'], boss: ['boss', 'KURZSCHLUSS-KÖNIG'], du: [null, 'DU'], sys: [null, 'SYSTEM'] };
  function say(who, text) {
    const box = $('#radio'); if (!box) return;
    const [spr, name] = WHO[who] || WHO.sys;
    box.className = 'radio ' + who;
    box.innerHTML = `${spr ? Pixel.svg(spr, 40) : (who === 'du' ? Pixel.avatar(player.avatar, 40) : '')}<div><b>${name}</b><p id="rTxt"></p></div>`;
    if (who === 'zoe' || who === 'boss') S.radio();
    const p = $('#rTxt', box);
    let i = 0;
    const id = setInterval(() => { i = Math.min(text.length, i + 2); p.innerHTML = sub(esc(text.slice(0, i))); if (i >= text.length) clearInterval(id); }, 18);
    cleanups.push(() => clearInterval(id));
  }

  /* ---------- Namensfilter (wie Version 1) ---------- */
  const BAD_SUB = ['fick', 'fuck', 'fotz', 'hure', 'nutte', 'schlampe', 'wichs', 'wixx', 'spast', 'schwuchtel', 'behindert', 'missgeburt', 'nazi', 'hitler',
    'neger', 'nigg', 'kanak', 'arsch', 'penis', 'pimmel', 'schwanz', 'titte', 'muschi', 'vagina', 'porn', 'bitch', 'shit', 'cunt', 'vergewalt', 'judensau', 'siegheil', 'hurensohn'];
  const BAD_EXACT = ['heil', 'hh', 'ss', 'kz', 'sex', 'dick', 'opfer', 'afd', 'sieg', 'nsdap'];
  function validName(n) {
    if (n.length < 2) return 'Dein Gamertag braucht mindestens 2 Zeichen.';
    if (!/^[\p{L}\p{N} _.\-]+$/u.test(n)) return 'Erlaubt sind Buchstaben, Zahlen, Leerzeichen und _ . -';
    const flat = n.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/7/g, 't').replace(/[^a-zäöüß]/g, '');
    const tokens = n.toLowerCase().split(/[ _.\-]+/);
    if (BAD_SUB.some(w => flat.includes(w)) || BAD_EXACT.includes(flat) || tokens.some(t => BAD_EXACT.includes(t)) || /(^|\D)(88|1488)(\D|$)/.test(n))
      return 'Such dir bitte einen anderen Gamertag aus.';
    return '';
  }

  /* ---------- Menüs ---------- */
  function bindGo() { $$('[data-go]').forEach(b => { b.onclick = () => { SFX.unlock(); SFX.click(); ({ title, setup, board, help }[b.dataset.go] || title)(); }; }); }

  function title() {
    clearScreen(); stopClock(); run = null; renderHud();
    showCity(true); City.focus(-1); City.setLit(0); City.mode('normal');
    const best = store.get('escape_best', 0);
    screen.className = 'scr-title';
    screen.innerHTML = `
      <div class="title-wrap">
        <h1 class="logo" aria-label="Blackout City Escape"><span class="l1">BLACK<span class="flick">O</span>UT</span><span class="l2">CITY</span><span class="l3">ESCAPE: KRAFTWERK</span></h1>
        <p class="tag">Der Kurzschluss-König hat dich eingesperrt. <b>20 Minuten</b> bis zum totalen Blackout. Finde den Fluchtcode!</p>
        <div class="menu">
          <button class="btn big red" data-go="setup">▶ Ausbruch starten</button>
          <button class="btn cyan" data-go="board">★ Fluchtrekorde</button>
          <button class="btn ghost" data-go="help">? So läuft's</button>
          <a class="btn ghost small" href="../">◀ Version 1: Missionen</a>
        </div>
        ${best ? `<div class="best">Dein Rekord: <b>$${fmtCash(best)}</b> · ${rankFor(best)}</div>` : ''}
        ${EBoard.online ? '' : '<div class="note">Offline-Modus: Rangliste nur auf diesem Gerät.</div>'}
      </div>`;
    bindGo();
    keyFn = e => { if (e.key === 'Enter') { SFX.unlock(); setup(); } };
  }

  function setup() {
    clearScreen(); showCity(true);
    screen.className = 'scr-setup';
    screen.innerHTML = `
      <div class="panel setup">
        <h2>Wer bricht aus?</h2>
        <label class="fld"><span>Gamertag</span><input id="pName" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(player.name)}" placeholder="z. B. VoltViper"></label>
        <label class="fld"><span>Klasse</span><input id="pKlasse" maxlength="12" autocomplete="off" spellcheck="false" value="${esc(player.klasse)}" placeholder="z. B. 2BFE1"></label>
        <div class="fld"><span>Avatar</span><div class="avatars">${Pixel.AVATARS.map((a, i) => `<button type="button" class="av ${i === (player.avatar | 0) ? 'on' : ''}" data-av="${i}" aria-label="Avatar ${i + 1}">${Pixel.avatar(i, 52)}</button>`).join('')}</div></div>
        <p class="hint">Kein echter Name nötig – nimm einen Gamertag. Tipp: Kopfhörer auf, Taschenrechner bereit.</p>
        <div class="err" id="pErr" role="alert"></div>
        <div class="row"><button class="btn ghost" data-go="title">◀ Zurück</button><button class="btn big red" id="startBtn">Einsperren lassen ▶</button></div>
      </div>`;
    bindGo();
    let av = player.avatar | 0;
    $$('.av').forEach(b => { b.onclick = () => { av = +b.dataset.av; $$('.av').forEach(x => x.classList.toggle('on', x === b)); SFX.select(); }; });
    const start = () => {
      const name = $('#pName').value.trim().replace(/\s+/g, ' ');
      const klasse = $('#pKlasse').value.trim().toUpperCase().replace(/\s+/g, '');
      const err = validName(name) || (klasse.length < 2 ? 'Bitte gib deine Klasse ein (z. B. 2BFE1).' : '');
      if (err) { $('#pErr').textContent = err; SFX.bad(); shake($('.setup')); return; }
      player = { name, klasse, avatar: av }; store.set('player', player);
      SFX.unlock(); SFX.click();
      newRun();
      if (storySeen) enterRoom(0); else intro();
    };
    $('#startBtn').onclick = start;
    keyFn = e => { if (e.key === 'Enter') start(); };
  }

  function intro() {
    clearScreen(); storySeen = true; showCity(false);
    screen.className = 'scr-intro';
    const steps = [
      ['boss', 'HAHAHA! Willkommen in MEINEM Kraftwerk. Die Tür ist zu, der Code ist weg – und in 20 Minuten schicke ich die ganze Stadt in den totalen Blackout!'],
      ['zoe', 'Hier ist Zoe, ich bin im Funknetz. Hör zu: Der Fluchtcode hat 4 Ziffern. Jede ist in einem Raum versteckt. Löse die Rätsel, sammle die Ziffern und raus da! Wenn du hängst, drück das ? – aber jeder Hinweis kostet 45 Sekunden.'],
      ['zoe', 'Und Vorsicht: Falsche Codes lösen Alarm aus und kosten Zeit. Jetzt: Taschenlampe an. Los!']
    ];
    let i = 0;
    screen.innerHTML = `
      <div class="panel intro-panel">
        <div class="monitor"><div class="mon-inner" id="monInner"></div></div>
        <div class="radio big" id="radio"></div>
        <div class="row end"><button class="btn big red" id="nextBtn">Weiter ▶</button></div>
      </div>`;
    const show = () => {
      const [who, text] = steps[i];
      $('#monInner').innerHTML = who === 'boss' ? Pixel.svg('boss', 140, 'bossmon') : Pixel.svg('zoe', 120);
      say(who, text);
      if (who === 'boss') { SFX.zap(); flash('bolt'); }
    };
    const next = () => { SFX.click(); i++; if (i < steps.length) show(); else enterRoom(0); };
    $('#nextBtn').onclick = next;
    keyFn = e => { if (e.key === 'Enter') next(); };
    show();
  }

  /* ---------- Raum-Rahmen ---------- */
  let sceneLoop = 0;
  let curRoom = null, light = { x: 160, y: 90 };
  const overlay = document.createElement('canvas'); overlay.width = Scenes.W; overlay.height = Scenes.H;

  function enterRoom(i) {
    clearScreen(); showCity(false);
    run.room = i;
    if (!run.clockOn) startClock();
    if (i === 3) return enterTunnel();
    const room = ROOMS[i];
    curRoom = room;
    screen.className = 'scr-room';
    screen.innerHTML = `
      <div class="room ${room.dark ? 'dark' : ''}" id="roomBox">
        <div class="room-head"><span class="rname">RAUM ${i + 1}/5 · ${room.name.toUpperCase()}</span><span class="rgoal" id="rgoal"></span></div>
        <div class="scene" id="scene">
          <canvas id="sceneCv" width="${Scenes.W}" height="${Scenes.H}"></canvas>
          <div class="hotspots" id="hotspots"></div>
          <div class="room-card" id="roomCard"><span>RAUM ${i + 1}</span><b>${room.name.toUpperCase()}</b></div>
        </div>
        <div class="radio" id="radio"></div>
        <div class="panel-layer" id="panelLayer" hidden></div>
      </div>`;
    const cv = $('#sceneCv'), ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const st = run.rs[room.key];
    renderHotspots();
    setGoal();
    const sceneEl = $('#scene');
    const move = e => {
      const r = cv.getBoundingClientRect();
      light.x = (e.clientX - r.left) / r.width * Scenes.W;
      light.y = (e.clientY - r.top) / r.height * Scenes.H;
      if (room.dark) updateLit();
    };
    sceneEl.addEventListener('pointermove', move);
    sceneEl.addEventListener('pointerdown', move);
    light = { x: 160, y: 100 };
    const octx = overlay.getContext('2d');
    const frame = t => {
      sceneLoop = requestAnimationFrame(frame);
      Scenes.draw(ctx, room.key, t, st);
      if (room.dark && !st.lightOn) {
        octx.globalCompositeOperation = 'source-over';
        octx.clearRect(0, 0, Scenes.W, Scenes.H);
        octx.fillStyle = 'rgba(2,2,8,0.95)'; octx.fillRect(0, 0, Scenes.W, Scenes.H);
        octx.globalCompositeOperation = 'destination-out';
        const flick = 1 + Math.sin(t / 90) * 0.03 + (Math.random() < 0.02 ? -0.15 : 0);
        const g = octx.createRadialGradient(light.x, light.y, 4, light.x, light.y, 46 * flick);
        g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.65, 'rgba(0,0,0,.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        octx.fillStyle = g; octx.beginPath(); octx.arc(light.x, light.y, 46 * flick, 0, Math.PI * 2); octx.fill();
        ctx.drawImage(overlay, 0, 0);
      }
    };
    sceneLoop = requestAnimationFrame(frame);
    cleanups.push(() => cancelAnimationFrame(sceneLoop));
    keyFn = e => { if (e.key === 'Escape') closePanel(); };
    S.door();
    later(() => { const c = $('#roomCard'); if (c) c.classList.add('gone'); }, 1600);
    room.enter(st);
    if (room.dark) updateLit();
  }

  function renderHotspots() {
    const room = curRoom, st = run.rs[room.key], box = $('#hotspots');
    box.innerHTML = room.hotspots(st).map(h => `<button class="hs ${room.dark ? '' : 'lit'}" data-hs="${h.id}" aria-label="${esc(h.label)}" title="${esc(h.label)}"
      style="left:${h.x / Scenes.W * 100}%;top:${h.y / Scenes.H * 100}%;width:${h.w / Scenes.W * 100}%;height:${h.h / Scenes.H * 100}%"><i></i></button>`).join('');
    $$('.hs', box).forEach(b => { b.onclick = e => { e.stopPropagation(); SFX.select(); room.click(b.dataset.hs, st); }; });
    if (room.dark) updateLit();
  }
  function updateLit() {
    const st = run.rs[curRoom.key];
    $$('.hs').forEach(b => {
      if (st.lightOn) { b.classList.add('lit'); return; }
      const h = curRoom.hotspots(st).find(x => x.id === b.dataset.hs); if (!h) return;
      const cx = h.x + h.w / 2, cy = h.y + h.h / 2;
      const dx = Math.max(0, Math.abs(light.x - cx) - h.w / 2), dy = Math.max(0, Math.abs(light.y - cy) - h.h / 2);
      b.classList.toggle('lit', Math.hypot(dx, dy) < 30);
    });
  }
  function setGoal() { const g = $('#rgoal'); if (g && curRoom) g.innerHTML = sub(esc(curRoom.goal(run.rs[curRoom.key]))); }

  /* ---------- Panels ---------- */
  function openPanel(titleText, html, cls = '') {
    const layer = $('#panelLayer');
    layer.hidden = false;
    layer.innerHTML = `<div class="epanel ${cls}" role="dialog" aria-label="${esc(titleText)}"><div class="ep-head"><b>${esc(titleText)}</b><button class="icon-btn" id="epClose" aria-label="Schließen">✕</button></div><div class="ep-body">${html}</div></div>`;
    $('#epClose').onclick = closePanel;
    return $('.ep-body', layer);
  }
  function closePanel() {
    const l = $('#panelLayer'); if (l) { l.hidden = true; l.innerHTML = ''; }
    if (curRoom) keyFn = e => { if (e.key === 'Escape') closePanel(); };
  }

  function numberLock(body, { label, unit, check, onOk, onWrong, placeholder }) {
    body.insertAdjacentHTML('beforeend', `<form class="calc lockf" autocomplete="off"><label for="lockIn">${label}</label><input id="lockIn" inputmode="decimal" placeholder="${placeholder || '?'}"><span class="unit">${esc(unit || '')}</span><button class="btn" type="submit">OK</button></form>
      <details class="rechner"><summary>Taschenrechner</summary><div class="rrow"><input id="expr" inputmode="decimal" placeholder="z. B. 24*24/(24+24)" aria-label="Rechnung"><output id="exprOut"></output></div></details><div class="lock-msg" id="lockMsg"></div>`);
    const f = $('.lockf', body), inp = $('#lockIn', body);
    let busy = false;
    f.onsubmit = e => {
      e.preventDefault();
      if (busy || inp.disabled) return;
      const v = T.parseNum(inp.value);
      if (isNaN(v)) { shake(inp); return; }
      if (check(v)) { busy = true; inp.classList.add('good'); inp.disabled = true; onOk(v); }
      else { busy = true; later(() => { busy = false; }, 400); inp.classList.add('bad'); later(() => inp.classList.remove('bad'), 600); inp.select(); onWrong(v); }
    };
    const ex = $('#expr', body), out = $('#exprOut', body);
    ex.oninput = () => { out.textContent = evalExpr(ex.value); };
    ex.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const r = evalExpr(ex.value); if (r.startsWith('= ')) { inp.value = r.slice(2); inp.focus(); } } };
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => inp.focus(), 60);
  }
  function evalExpr(s) {
    s = s.replace(/,/g, '.').replace(/[×x]/g, '*').replace(/[÷:]/g, '/');
    if (!s.trim()) return '';
    if (!/^[0-9+\-*/().\s]+$/.test(s)) return '?';
    try { const v = Function('"use strict";return (' + s + ')')(); return isFinite(v) ? '= ' + fmt(v) : '?'; } catch (e) { return '…'; }
  }
  function keypad(body, len, onEnter) {
    body.insertAdjacentHTML('beforeend', `<div class="keypad"><div class="kp-disp" id="kpDisp">${'_'.repeat(len)}</div><div class="kp-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, 'OK'].map(k => `<button class="kp-k ${k === 'OK' ? 'ok' : k === 'C' ? 'clr' : ''}" data-k="${k}">${k}</button>`).join('')}</div></div>`);
    let val = '';
    const disp = $('#kpDisp', body);
    const upd = () => { disp.textContent = (val + '_'.repeat(len)).slice(0, len); };
    const press = k => {
      if (disp.classList.contains('good')) return;
      disp.classList.remove('bad');
      if (k === 'C') { val = ''; S.beep(); }
      else if (k === 'OK') {
        if (val.length !== len) { shake(disp); return; }
        const v = val; val = '';
        onEnter(v, ok => { disp.classList.add(ok ? 'good' : 'bad'); if (!ok) later(() => { if (disp.classList.contains('bad')) { disp.classList.remove('bad'); upd(); } }, 900); });
        return;
      }
      else if (val.length < len) { val += k; S.beep(); }
      upd();
    };
    $$('.kp-k', body).forEach(b => { b.onclick = () => press(b.dataset.k); });
    keyFn = e => {
      if (e.key === 'Escape') return closePanel();
      if (/^[0-9]$/.test(e.key)) press(+e.key);
      else if (e.key === 'Backspace') { val = val.slice(0, -1); upd(); }
      else if (e.key === 'Enter') press('OK');
    };
  }
  function mcLock(body, q, onOk, onWrong) {
    const opts = rnd.shuffle(q.a.map((t, i) => ({ t, ok: i === 0 })));
    body.insertAdjacentHTML('beforeend', `<p class="lock-q">${sub(esc(q.q))}</p><div class="choices">${opts.map((o, i) => `<button class="choice" data-i="${i}"><span class="num">${i + 1}</span><span class="opt-txt">${sub(esc(o.t))}</span></button>`).join('')}</div>`);
    const pick = i => {
      const bs = $$('.choice', body); if (bs[0].disabled) return;
      bs.forEach((b, j) => { b.disabled = true; if (opts[j].ok) b.classList.add('right'); else if (j === i) b.classList.add('wrong'); });
      if (opts[i].ok) onOk(); else onWrong(q);
    };
    $$('.choice', body).forEach(b => { b.onclick = () => pick(+b.dataset.i); });
    keyFn = e => { if (e.key === 'Escape') return closePanel(); const n = parseInt(e.key, 10); if (n >= 1 && n <= opts.length) pick(n - 1); };
  }

  /* ---------- Hinweise ---------- */
  function askHint() {
    if (!run || run.ended) return;
    const text = run.room === 3 ? 'Fahr durch das Tor mit der richtigen Antwort. Die Farben oben passen zu den Toren: links pink, Mitte gelb, rechts cyan.' : ROOMS[run.room].hint(run.rs[ROOMS[run.room].key]);
    if (!confirm(`Zoe anfunken? Das kostet ${HINT_COST} Sekunden.`)) return;
    run.hints++; run.left -= HINT_COST; run.penalties += HINT_COST;
    floatText(`−${HINT_COST} s Hinweis`, 'penf', $('#clock')); updateHud();
    if ($('#radio')) say('zoe', text); else alert(text);
    if (run.left <= 0) timeUp();
  }

  /* =========================================================
     RAUM 1: WACHRAUM
     ========================================================= */
  const LOCK_QS = T.MC.filter(q => ['reihe', 'parallel', 'mess'].includes(q.topic));
  function makeNote() {
    const vals = rnd.sample([47, 68, 100, 120, 150, 220, 330, 470], 3);
    return { vals, code: vals.reduce((a, b) => a + b, 0) };
  }
  function showNote() {
    const n = run.rs.wachraum.note;
    const body = openPanel('Notiz vom Wachmann', `<div class="paper"><p>Türcode = <b>Gesamtwiderstand</b> dieser Schaltung.<br><small>(Damit ich's nicht wieder vergesse!)</small></p>
      ${Circ.series({ comps: n.vals.map((x, i) => ({ kind: 'R', label: `R_${i + 1} = ${x} Ω` })), U: 'U = 230 V', cls: 'paper-circ' })}</div>`);
    return body;
  }
  const wachraum = {
    key: 'wachraum', name: 'Wachraum', dark: true,
    goal: st => !st.lockerOpen ? 'Durchsuche den dunklen Raum. Irgendwo muss ein Hinweis sein.' : !st.doorOpen ? 'Gib den Türcode am Tastenfeld ein.' : 'Die Tür ist offen – raus hier!',
    hotspots: st => [
      { id: 'locker', x: 28, y: 58, w: 40, h: 92, label: 'Spind' },
      { id: 'desk', x: 110, y: 94, w: 100, h: 30, label: 'Schreibtisch' },
      { id: 'poster', x: 130, y: 38, w: 42, h: 50, label: 'Poster' },
      { id: 'vent', x: 90, y: 20, w: 28, h: 16, label: 'Lüftungsgitter' },
      { id: 'camera', x: 6, y: 10, w: 22, h: 14, label: 'Kamera' },
      { id: 'keypad', x: 218, y: 86, w: 20, h: 30, label: 'Tastenfeld' },
      { id: 'door', x: 240, y: 50, w: 60, h: 100, label: st.doorOpen ? 'Durch die Tür gehen' : 'Tür' }
    ],
    enter(st) {
      if (!st.note) { st.note = makeNote(); st.qPool = rnd.shuffle(LOCK_QS); st.qi = 0; st.wrong = 0; }
      later(() => say('du', 'Stockdunkel hier … Zum Glück hab ich die Taschenlampe. Mal umsehen.'), 900);
    },
    click(id, st) {
      if (id === 'camera') return say('boss', 'Ich sehe dich, kleiner Elektriker … Tick, tack! HAHAHA!');
      if (id === 'vent') return say('du', 'Zu eng zum Durchkriechen. Und es riecht nach verschmortem Kabel.');
      if (id === 'desk') return say('du', st.lockerOpen ? 'Nur Kaugummi und ein alter Stundenplan. Der Spind war ergiebiger.' : 'In der Schublade: Kaugummi und ein Stundenplan. Kein Code. Vielleicht im Spind?');
      if (id === 'poster') return say('du', 'Ein Sicherheitsposter: „Erst Strom aus, dann schrauben!“ Ganz klein unten: „Reihenschaltung: R_ges = R_1 + R_2 + R_3“.');
      if (id === 'locker') {
        if (st.lockerOpen) return showNote();
        const body = openPanel('Spind – Quiz-Schloss', '<p class="lock-intro">Auf dem Schloss blinkt ein Display: <b>„Nur Elektro-Profis kommen hier rein.“</b></p>');
        const q = st.qPool[st.qi % st.qPool.length]; st.qi++;
        mcLock(body, q, () => {
          record(q.topic, true, q.id);
          st.lockerOpen = true; addScore(200);
          later(() => {
            closePanel(); addItem('meter', 'Multimeter');
            later(() => { addItem('note', 'Notiz'); showNote(); say('zoe', 'Ein Multimeter! Das brauchst du später. Und die Notiz – das ist der Türcode!'); setGoal(); renderHotspots(); updateLit(); }, 900);
          }, 900);
        }, () => {
          record(q.topic, false, q.id);
          penalty(20, 'Alarm');
          body.insertAdjacentHTML('beforeend', `<div class="lock-msg bad">FALSCH! ${sub(esc(q.ex))}<br><button class="btn" id="againBtn">Neue Frage</button></div>`);
          $('#againBtn').onclick = () => wachraum.click('locker', st);
        });
        return;
      }
      if (id === 'keypad') {
        if (st.doorOpen) return say('du', 'Die Tür ist schon offen.');
        const body = openPanel('Tastenfeld', `<p class="lock-intro">3-stelliger Code. ${st.lockerOpen ? 'Steht auf der Notiz.' : 'Woher bekomme ich den bloß?'}</p>`);
        keypad(body, 3, (val, done) => {
          if (+val === st.note.code) {
            done(true); record('reihe', true, 'esc_r1_code');
            st.doorOpen = true; st.digit = run.digits[0];
            addScore(500); S.door();
            later(() => { closePanel(); awardDigit(0); say('zoe', `Tür offen! Auf der Innenseite steht eine ${run.digits[0]} – das ist deine erste Code-Ziffer. Weiter!`); setGoal(); renderHotspots(); }, 700);
          } else {
            done(false); record('reihe', false, 'esc_r1_code'); st.wrong++;
            penalty(20, 'Falscher Code');
            if (st.wrong >= 2 && st.lockerOpen) say('zoe', 'Reihenschaltung: Einfach alle Widerstände addieren! R_ges = R_1 + R_2 + R_3.');
          }
        });
        return;
      }
      if (id === 'door') {
        if (st.doorOpen) return enterRoom(1);
        return say('du', 'Verriegelt. Rechts daneben ist ein Tastenfeld.');
      }
    },
    hint: st => !st.lockerOpen ? 'Leuchte mal die linke Wand ab: Der Spind hat ein Quiz-Schloss.' : !st.doorOpen ? `Der Code ist der Gesamtwiderstand auf der Notiz. Reihenschaltung: ${st.note.vals.join(' + ')} = ?` : 'Geh durch die Tür!'
  };

  /* =========================================================
     RAUM 2: SCHALTRAUM (Kabel ziehen)
     ========================================================= */
  const BOARD = {
    terms: { 'B+': [96, 66], 'B-': [96, 286], L1a: [300, 76], L1b: [480, 76], L2a: [300, 176], L2b: [480, 176], L3a: [300, 276], L3b: [480, 276] },
    lamps: [['L1', 'L1a', 'L1b', 76], ['L2', 'L2a', 'L2b', 176], ['L3', 'L3a', 'L3b', 276]],
    R: 24, U: 12
  };
  const WIRE_COL = ['#ff3d4f', '#3df2ff', '#ffd23d', '#3dff8b', '#ff8a3d', '#ff3d9a', '#9b5cff', '#ffffff'];
  function simBoard(wires) {
    const comps = BOARD.lamps.map(([id, a, b]) => ({ id, a, b, R: BOARD.R }));
    return Sim.solve(Object.keys(BOARD.terms), wires, comps, { p: 'B+', n: 'B-', U: BOARD.U });
  }
  function boardSvg(st, sel, res) {
    const T2 = BOARD.terms;
    let s = '';
    s += `<rect x="60" y="80" width="72" height="190" rx="4" class="bat"/><rect x="82" y="70" width="28" height="10" class="bat-cap"/>
      <text x="96" y="166" class="b-lbl" text-anchor="middle">12 V</text><text x="96" y="190" class="b-sub" text-anchor="middle">Batterie</text>
      <text x="124" y="62" class="b-pol plus">+</text><text x="124" y="304" class="b-pol minus">−</text>`;
    BOARD.lamps.forEach(([id, a, b, y], i) => {
      const c = res && !res.short ? res.comp[id] : null;
      const u = c ? Math.abs(c.U) : 0, p = u * u / BOARD.R, br = Math.min(1, Math.sqrt(p / 6));
      s += `<line x1="${T2[a][0]}" y1="${y}" x2="${T2[b][0]}" y2="${y}" class="lamp-lead"/>`;
      s += `<circle cx="390" cy="${y}" r="${30 + br * 16}" class="lamp-glow" style="opacity:${br * 0.6}"/>`;
      s += `<circle cx="390" cy="${y}" r="24" class="lamp-body" style="fill:rgba(255,210,61,${br})"/><line x1="373" y1="${y - 17}" x2="407" y2="${y + 17}" class="lamp-x"/><line x1="373" y1="${y + 17}" x2="407" y2="${y - 17}" class="lamp-x"/>`;
      s += `<text x="390" y="${y - 32}" class="l-name" text-anchor="middle">L${i + 1}</text><text x="390" y="${y + 46}" class="l-read" text-anchor="middle">${fmt(Math.round(u * 10) / 10)} V</text>`;
    });
    st.wires.forEach(([a, b], i) => {
      const [x1, y1] = T2[a], [x2, y2] = T2[b];
      const dx = (x2 - x1) / 3, sag = 30 + (i % 3) * 12;
      const d = `M${x1} ${y1} C${x1 + dx} ${y1 + sag},${x2 - dx} ${y2 + sag},${x2} ${y2}`;
      s += `<path d="${d}" class="wire" style="stroke:${WIRE_COL[i % WIRE_COL.length]}"/><path d="${d}" class="wire-hit" data-w="${i}"><title>Kabel entfernen</title></path>`;
    });
    Object.entries(T2).forEach(([id, [x, y]]) => {
      const pol = id === 'B+' ? 'plus' : id === 'B-' ? 'minus' : '';
      s += `<g class="term ${pol} ${sel === id ? 'sel' : ''}" data-t="${id}"><circle cx="${x}" cy="${y}" r="26" class="t-hit"/><circle cx="${x}" cy="${y}" r="11" class="t-dot"/></g>`;
    });
    const itot = res && !res.short ? res.I : 0;
    s += `<text x="96" y="330" class="b-sub" text-anchor="middle">I = ${fmt(Math.round(Math.abs(itot) * 100) / 100)} A</text>`;
    return `<svg class="wireboard" viewBox="0 0 580 345" role="img" aria-label="Schalttafel mit Batterie und drei Lampen">${s}</svg>`;
  }
  const schaltraum = {
    key: 'schaltraum', name: 'Schaltraum', dark: false,
    goal: st => st.stage === 0 ? 'Notbeleuchtung: Verdrahte die 3 Lampen in REIHE.' : st.stage === 1 ? 'Jetzt PARALLEL: Jede Lampe soll volle 12 V bekommen.' : !st.doorOpen ? 'Beantworte die Prüffrage an der Schalttafel.' : 'Tür offen – weiter ins Messlabor!',
    hotspots: st => [
      { id: 'panel', x: 96, y: 42, w: 132, h: 100, label: 'Schalttafel' },
      { id: 'lamps', x: 40, y: 14, w: 230, h: 22, label: 'Deckenlampen' },
      { id: 'sign', x: 18, y: 50, w: 34, h: 40, label: 'Warnschild' },
      { id: 'door', x: 258, y: 52, w: 52, h: 98, label: st.doorOpen ? 'Durch die Tür gehen' : 'Tür' }
    ],
    enter(st) {
      st.ans = st.ans || 0; st.wrong = st.wrong || 0;
      later(() => say('zoe', 'Der Schaltraum! Die Notbeleuchtung ist abgeklemmt. Öffne die Schalttafel und zieh die Kabel – erst in Reihe, dann parallel.'), 900);
    },
    click(id, st) {
      if (id === 'lamps') return say('du', st.stage >= 2 ? 'Volle Helligkeit. Jede Lampe hängt direkt an den 12 V.' : st.stage === 1 ? 'Schwach … In Reihe bekommt jede Lampe nur ein Drittel der Spannung.' : 'Drei Lampen, alle aus.');
      if (id === 'sign') return say('du', '„Achtung Hochspannung!“ – Plus und Minus NIE direkt verbinden, sonst Kurzschluss.');
      if (id === 'door') return st.doorOpen ? enterRoom(2) : say('du', 'Verriegelt. Das Schloss hängt an der Schalttafel.');
      if (id === 'panel') return this.openBoard(st);
    },
    openBoard(st) {
      const body = openPanel('Schalttafel', `<p class="task-line" id="taskLine"></p><div class="board-wrap" id="boardWrap"></div>
        <div class="row"><span class="b-help">Tippe zwei Klemmen an = Kabel. Kabel antippen = entfernen.</span><button class="btn ghost" id="clearW">Alle Kabel lösen</button></div><div id="stageOut"></div>`, 'wide');
      let sel = null;
      const draw = () => {
        const res = simBoard(st.wires);
        $('#boardWrap').innerHTML = boardSvg(st, sel, res);
        $('#taskLine').innerHTML = sub(esc(this.goal(st)));
        return res;
      };
      const check = res => {
        if (res.short) return;
        const us = BOARD.lamps.map(([id]) => Math.abs(res.comp[id].U));
        if (st.stage === 0) {
          if (us.every(u => Math.abs(u - 4) < 0.05)) {
            st.stage = 1; record('reihe', true, 'esc_r2_reihe'); addScore(300); S.pickup();
            banner('REIHENSCHALTUNG!', 'item-b');
            say('zoe', 'Licht! Aber schwach: In Reihe teilen sich die 12 V auf – jede Lampe bekommt nur 4 V. Und der Strom ist überall gleich.');
          } else if (us.every(u => u > 11.9)) say('du', 'Alle hell – aber das ist parallel. Gefragt ist erst die Reihenschaltung: nur EIN Stromweg!');
        } else if (st.stage === 1) {
          if (us.every(u => u > 11.9)) {
            st.stage = 2; record('parallel', true, 'esc_r2_parallel'); addScore(300); S.pickup();
            banner('PARALLELSCHALTUNG!', 'item-b');
            say('zoe', 'JA! Volle Helligkeit: Parallel bekommt jede Lampe die vollen 12 V. Jetzt noch die Prüffrage, dann geht das Schloss auf.');
            this.quiz(st);
          }
        }
      };
      const handle = id => {
        if (st.stage >= 2) return;
        if (!sel) { sel = id; SFX.select(); draw(); return; }
        if (sel === id) { sel = null; draw(); return; }
        const a = sel, b = id; sel = null;
        if (!st.wires.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) st.wires.push([a, b]);
        S.beep();
        const res = draw();
        if (res.short) {
          st.sparkUntil = performance.now() + 900;
          SFX.fuse(); record('reihe', false, 'esc_r2_short');
          penalty(30, 'KURZSCHLUSS');
          say('zoe', 'KURZSCHLUSS! Plus und Minus waren direkt verbunden – ohne Lampe dazwischen. Ich hab das letzte Kabel rausgezogen.');
          st.wires.pop(); draw();
          return;
        }
        const stageBefore = st.stage;
        check(res);
        if (st.stage !== stageBefore) draw();
        setGoal();
      };
      $('#boardWrap').onclick = e => {
        const t = e.target.closest('[data-t]'), w = e.target.closest('[data-w]');
        if (t) handle(t.dataset.t);
        else if (w && st.stage < 2) { st.wires.splice(+w.dataset.w, 1); SFX.raw.tone(300, 0.06, 'square', 0.2); check(draw()); }
      };
      $('#clearW').onclick = () => { if (st.stage >= 2) return; st.wires = []; sel = null; draw(); };
      draw();
      if (st.stage >= 2 && !st.doorOpen) this.quiz(st);
    },
    quiz(st) {
      const out = $('#stageOut'); if (!out) return;
      out.innerHTML = '<div class="quiz-box"><p class="lock-q">PRÜFFRAGE: Jede Lampe hat <b>24 Ω</b>. Wie groß ist der Gesamtwiderstand der drei parallelen Lampen?</p></div>';
      numberLock($('.quiz-box', out), {
        label: 'R<sub>ges</sub> =', unit: 'Ω', check: v => Math.abs(v - 8) < 0.2,
        onOk: () => { record('parallel', true, 'esc_r2_quiz'); addScore(400); this.open(st, 'Richtig: 24 Ω / 3 = 8 Ω.'); },
        onWrong: () => {
          st.wrong++; record('parallel', false, 'esc_r2_quiz'); penalty(20, 'Falsch');
          const m = $('#lockMsg');
          if (st.wrong >= 2) { $('#lockIn').disabled = true; m.className = 'lock-msg bad'; m.innerHTML = 'Lösung: Drei gleiche Widerstände parallel → R_ges = R / 3 = 24 Ω / 3 = <b>8 Ω</b>. Das Schloss gibt nach …'; later(() => this.open(st, ''), 2600); }
          else { m.className = 'lock-msg bad'; m.innerHTML = sub('Nicht ganz. Tipp: n gleiche Widerstände parallel → R_ges = R / n.'); }
        }
      });
    },
    open(st, msg) {
      if (st.doorOpen) return;
      st.doorOpen = true; st.digit = run.digits[1]; S.door();
      later(() => { closePanel(); awardDigit(1); say('zoe', `${msg} Die Tür ist auf – da steht eine ${run.digits[1]}! Weiter ins Messlabor.`); setGoal(); renderHotspots(); }, 900);
    },
    hint: st => st.stage === 0 ? 'Reihe = ein einziger Weg: Plus → L1 → L2 → L3 → Minus. Verbinde immer die rechte Klemme einer Lampe mit der linken der nächsten.'
      : st.stage === 1 ? 'Parallel = jede Lampe bekommt ihren eigenen Weg: Alle linken Klemmen an Plus, alle rechten an Minus.'
        : !st.doorOpen ? 'Drei gleiche Widerstände parallel: R_ges = R / 3.' : 'Weiter durch die Tür rechts!'
  };

  /* =========================================================
     RAUM 3: MESSLABOR (Multimeter)
     ========================================================= */
  const PTS = { P1: [110, 60], P2: [290, 60], P3: [390, 60], P4: [470, 250] };
  function labVals(st) {
    const I = st.U / (100 + st.Rx);
    return { I, V: { P1: st.U, P2: st.U - I * 100, P3: st.U - I * 100, P4: 0 } };
  }
  function labSvg(st, probes) {
    let s = '';
    s += `<path d="M60 250 L60 60 L470 60 L470 250 L60 250" class="w"/>`;
    s += `<rect x="40" y="130" width="40" height="60" class="bat"/><text x="60" y="166" class="b-lbl" text-anchor="middle">?</text><text x="20" y="120" class="b-sub">U = ?</text>`;
    s += `<rect x="160" y="48" width="80" height="24" class="res"/><text x="200" y="100" class="l-name" text-anchor="middle">R₁ = 100 Ω</text>`;
    s += `<rect x="314" y="52" width="52" height="16" rx="3" class="bridge"/><text x="340" y="100" class="b-sub" text-anchor="middle">Brücke</text>`;
    s += `<rect x="458" y="115" width="24" height="80" class="res rx"/><text x="500" y="160" class="l-name">Rₓ = ?</text>`;
    Object.entries(PTS).forEach(([id, [x, y]]) => {
      const pr = probes[0] === id ? 'red' : probes[1] === id ? 'black' : '';
      s += `<g class="mterm ${pr}" data-p="${id}"><circle cx="${x}" cy="${y}" r="26" class="t-hit"/><circle cx="${x}" cy="${y}" r="13" class="t-dot"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="p-lbl">${id.slice(1)}</text></g>`;
    });
    return `<svg class="labboard" viewBox="0 0 560 300" role="img" aria-label="Messschaltung mit Batterie, R1, Brücke und unbekanntem Rx; Messpunkte 1 bis 4">${s}</svg>`;
  }
  const messlabor = {
    key: 'messlabor', name: 'Messlabor', dark: false,
    goal: st => !st.safeOpen ? 'Bestimme den unbekannten Widerstand Rₓ – er ist der Tresorcode.' : !st.cardTaken ? 'Nimm die Schlüsselkarte aus dem Tresor.' : 'Mit der Karte durch die Tunneltür rechts!',
    hotspots: st => [
      { id: 'board', x: 124, y: 90, w: 78, h: 26, label: 'Messplatine' },
      { id: 'scope', x: 68, y: 82, w: 46, h: 32, label: 'Oszilloskop' },
      { id: 'shelf', x: 10, y: 14, w: 64, h: 80, label: 'Regal' },
      { id: 'safe', x: 224, y: 80, w: 70, h: 70, label: st.safeOpen ? 'Tresor (offen)' : 'Tresor' },
      { id: 'door', x: 294, y: 54, w: 26, h: 96, label: 'Tunneltür' }
    ],
    enter(st) {
      if (!st.Rx) { st.U = rnd.pick([12, 24]); st.Rx = rnd.pick([47, 68, 82, 120, 150, 220, 330]); st.mode = 'V'; st.wrong = 0; st.hasMeter = true; }
      later(() => say('zoe', 'Das Messlabor. Der Tresor öffnet sich nur mit dem Wert von Rₓ in Ohm. Nimm dein Multimeter – aber schließ es RICHTIG an!'), 900);
    },
    click(id, st) {
      if (id === 'scope') return say('du', 'Eine schöne Sinuskurve. Wechselspannung – hilft mir hier aber nicht.');
      if (id === 'shelf') return say('du', 'Glühbirnen, Kabel, ein Glas mit … Sicherungen? Lieber nichts anfassen.');
      if (id === 'door') {
        if (!st.cardTaken) return say('du', 'Ein Kartenleser. Ohne Schlüsselkarte geht hier nichts.');
        st.doorOpen = true; S.door();
        return later(() => enterRoom(3), 700);
      }
      if (id === 'safe') {
        if (st.safeOpen) {
          if (!st.cardTaken) { st.cardTaken = true; addItem('keycard', 'Schlüsselkarte'); say('zoe', 'Die Karte für den Kabeltunnel! Der Tunnel führt zum Leitstand. Halt dich fest – es wird schnell!'); setGoal(); renderHotspots(); }
          return;
        }
        const body = openPanel('Tresor', '<p class="lock-intro">Das Display zeigt: <b>„Wert von Rₓ in Ohm eingeben“</b></p>');
        numberLock(body, {
          label: 'R<sub>x</sub> =', unit: 'Ω', check: v => Math.abs(v - st.Rx) <= st.Rx * 0.03,
          onOk: () => { record('ohm', true, 'esc_r3_rx'); addScore(500); this.open(st, `Rₓ = ${st.Rx} Ω – korrekt!`); },
          onWrong: () => {
            st.wrong++; record('ohm', false, 'esc_r3_rx'); penalty(20, 'Falscher Code');
            const m = $('#lockMsg'); m.className = 'lock-msg bad';
            if (st.wrong >= 3) {
              $('#lockIn').disabled = true;
              const v = labVals(st);
              m.innerHTML = `Lösung: Rₓ = Uₓ / I = ${fmt(v.V.P3)} V / ${fmt(v.I)} A = <b>${st.Rx} Ω</b>. Der Tresor gibt nach …`;
              later(() => this.open(st, ''), 3000);
            } else m.innerHTML = 'Falsch. Miss die Spannung direkt an Rₓ und den Strom – dann R = U / I.';
          }
        });
        return;
      }
      if (id === 'board') return this.openLab(st);
    },
    open(st, msg) {
      if (st.safeOpen) return;
      st.safeOpen = true; st.digit = run.digits[2]; S.door();
      later(() => { closePanel(); awardDigit(2); say('zoe', `${msg} Im Tresor: eine Schlüsselkarte und die Ziffer ${run.digits[2]}! Schnapp dir die Karte.`); setGoal(); renderHotspots(); }, 900);
    },
    openLab(st) {
      const body = openPanel('Messplatine + Multimeter', `<div class="lab">
        <div class="lab-board" id="labBoard"></div>
        <div class="dmm">
          <div class="dmm-lcd" id="dmmLcd">-- --</div>
          <div class="dmm-modes"><button class="dmm-m" data-m="V">V<small>Spannung</small></button><button class="dmm-m" data-m="A">A<small>Strom</small></button></div>
          <div class="dmm-help" id="dmmHelp"></div>
          <button class="btn ghost" id="dmmReset">Messspitzen lösen</button>
        </div></div><div class="lab-log" id="labLog"></div>`, 'wide');
      let probes = [];
      const v = labVals(st);
      const lcd = $('#dmmLcd', body), help = $('#dmmHelp', body);
      const draw = () => {
        $('#labBoard').innerHTML = labSvg(st, probes);
        $$('.dmm-m', body).forEach(b => b.classList.toggle('on', b.dataset.m === st.mode));
        help.innerHTML = probes.length === 0 ? 'Tippe den Punkt für die <b class="red">rote</b> Messspitze an.' : probes.length === 1 ? 'Jetzt den Punkt für die <b>schwarze</b> Messspitze.' : 'Messung läuft. Neue Messung: einfach wieder einen Punkt antippen.';
      };
      const log = html => { $('#labLog').insertAdjacentHTML('afterbegin', `<div>${html}</div>`); };
      const measure = () => {
        const [a, b] = probes;
        if (st.mode === 'V') {
          const u = v.V[a] - v.V[b];
          lcd.textContent = fmt(Math.round(u * 100) / 100) + ' V'; lcd.className = 'dmm-lcd';
          log(`V: Punkt ${a.slice(1)} → ${b.slice(1)}: <b>${fmt(Math.round(u * 100) / 100)} V</b>`);
          if (!st.vRec) { st.vRec = true; record('mess', true, 'esc_r3_vmess'); }
        } else {
          const pair = [a, b].sort().join('');
          if (pair === 'P2P3') {
            const ma = Math.round(v.I * 10000) / 10;
            lcd.textContent = fmt(ma) + ' mA'; lcd.className = 'dmm-lcd';
            log(`A an der Brücke (in Reihe): <b>${fmt(ma)} mA</b> ✓`);
            if (!st.aRec) { st.aRec = true; record('mess', true, 'esc_r3_amess'); }
          } else {
            lcd.textContent = 'FUSE'; lcd.className = 'dmm-lcd blown';
            SFX.fuse(); record('mess', false, 'esc_r3_short');
            log('<span class="bad">KNALL! Amperemeter parallel angeschlossen = Kurzschluss. Die Messgerät-Sicherung ist durch.</span>');
            penalty(30, 'Kurzschluss');
            say('zoe', 'Autsch! Ein Amperemeter misst nur IN REIHE. Hier im Stromkreis ist dafür die Brücke zwischen Punkt 2 und 3 vorgesehen.');
          }
        }
      };
      $('#labBoard').onclick = e => {
        const g = e.target.closest('[data-p]'); if (!g) return;
        if (probes.length >= 2) probes = [];
        if (probes[0] === g.dataset.p) return;
        probes.push(g.dataset.p); S.beep();
        draw();
        if (probes.length === 2) measure();
      };
      $$('.dmm-m', body).forEach(b => { b.onclick = () => { st.mode = b.dataset.m; probes = []; lcd.textContent = '-- --'; SFX.select(); draw(); }; });
      $('#dmmReset').onclick = () => { probes = []; lcd.textContent = '-- --'; draw(); };
      draw();
    },
    hint: st => !st.safeOpen ? 'Spannung an Rₓ: Modus V, Punkte 3 und 4. Strom: Modus A, NUR an der Brücke (Punkte 2 und 3). Dann Rₓ = U / I – mA in A umrechnen!' : !st.cardTaken ? 'Klick nochmal auf den offenen Tresor.' : 'Die Tunneltür ganz rechts!'
  };

  /* =========================================================
     RAUM 4: KABELTUNNEL (Rennen)
     ========================================================= */
  function enterTunnel() {
    clearScreen(); curRoom = null;
    screen.className = 'scr-room';
    screen.innerHTML = `<div class="room racing"><div class="room-head"><span class="rname">RAUM 4/5 · KABELTUNNEL</span><span class="rgoal">Fahr durch die richtigen Tore – Blitze sammeln, Funken ausweichen!</span></div>
      <div id="raceHost"></div><div class="radio" id="radio"></div></div>`;
    say('zoe', 'Das ist der Kabeltunnel zum Leitstand. Steig ins E-Kart! Fahr durch das Tor mit der richtigen Antwort. Richtig = Turbo, falsch = Crash.');
    const stop = Race.start($('#raceHost'), {
      addScore: (n, silent) => addScore(n, silent),
      penalty, record, later,
      setKeys: fn => { keyFn = fn; },
      onDone: res => {
        if (!run || run.ended || run.room !== 3) return;
        run.bolts += res.bolts;
        awardDigit(3);
        say('zoe', `Geschafft! ${res.right} von 8 Toren richtig, ${res.bolts} Blitze. Am Tunnelende leuchtet eine ${run.digits[3]}. Jetzt: der Leitstand!`);
        later(() => {
          const host = $('#raceHost');
          if (host) host.insertAdjacentHTML('beforeend', '<div class="row center"><button class="btn big red" id="toBoss">Zum Leitstand ▶</button></div>');
          const b = $('#toBoss'); if (b) { b.onclick = () => enterRoom(4); keyFn = e => { if (e.key === 'Enter') enterRoom(4); }; }
        }, 800);
      }
    });
    cleanups.push(stop);
  }

  /* =========================================================
     RAUM 5: LEITSTAND (Finale)
     ========================================================= */
  const leitstand = {
    key: 'leitstand', name: 'Leitstand', dark: false,
    goal: st => !st.consoleDone ? 'Leg den König per Überlast-Protokoll an der Konsole lahm.' : !st.exitOpen ? 'Gib den 4-stelligen Fluchtcode am Notausgang ein.' : 'RAUS!',
    hotspots: st => [
      { id: 'console', x: 40, y: 108, w: 200, h: 42, label: 'Konsole' },
      { id: 'monitors', x: 44, y: 18, w: 196, h: 76, label: 'Monitorwand' },
      { id: 'exit', x: 252, y: 28, w: 58, h: 122, label: 'Notausgang' }
    ],
    enter(st) {
      if (!st.boss) { st.boss = T.boss(); st.si = 0; st.solved = []; }
      later(() => say('boss', 'DU?! Wie bist du hier reingekommen? Egal – meine Überlast-Schaltung knackst du NIE!'), 900);
    },
    click(id, st) {
      if (id === 'monitors') return say(st.consoleDone ? 'du' : 'boss', st.consoleDone ? 'Alle Bildschirme: OFFLINE. Tschüss, König.' : 'Meine Kameras sehen ALLES. Tick, tack …');
      if (id === 'console') return st.consoleDone ? say('du', 'Die Konsole ist geknackt.') : this.openConsole(st);
      if (id === 'exit') {
        if (!st.consoleDone) return say('du', 'Der Notausgang ist elektronisch gesperrt. Erst die Konsole!');
        return this.openExit(st);
      }
    },
    openConsole(st) {
      const B = st.boss;
      const body = openPanel('Überlast-Protokoll', `<p class="lock-intro">Der König hat sich in dieser Schaltung verschanzt. Berechne sie Schritt für Schritt – jeder richtige Wert überlastet sein System.</p>
        <div class="circ-box">${B.svg}</div><div class="solved" id="solved"></div><p class="lock-q" id="stepQ"></p><div id="stepIn"></div>`, 'wide');
      const steps = B.steps.slice(0, 4);
      const renderSolved = () => { $('#solved').innerHTML = st.solved.map(s => `<span class="chip ${s.ok ? 'ok' : 'no'}">${sub(esc(s.ask))} = ${fmt(s.val)} ${esc(s.unit)}</span>`).join(''); };
      const ask = () => {
        renderSolved();
        if (st.si >= steps.length) {
          st.consoleDone = true; addScore(300); SFX.zap(); flash('bolt');
          $('#stepQ').innerHTML = '<b class="okc">SYSTEM ÜBERLASTET!</b>'; $('#stepIn').innerHTML = '';
          later(() => { closePanel(); say('boss', 'NEEEIN! Meine Schaltung … meine schöne Dunkelheit …'); setGoal(); renderHotspots(); later(() => say('zoe', `Der König ist offline! Jetzt den Fluchtcode am Notausgang. Achtung, die Reihenfolge der Ziffern: ${run.order.map(i => ROOM_NAMES[i]).join(' → ')}.`), 2500); }, 1400);
          return;
        }
        const s = steps[st.si];
        $('#stepQ').innerHTML = sub(esc(s.prompt));
        $('#stepIn').innerHTML = '';
        let tries = 0;
        numberLock($('#stepIn'), {
          label: sub(esc(s.ask)) + ' =', unit: s.unit, check: v => T.checkNum(v, s.answer),
          onOk: () => { record(s.topic, true, s.id); addScore(300); SFX.zap(); st.solved.push({ ask: s.ask, val: s.answer, unit: s.unit, ok: true }); st.si++; later(ask, 500); },
          onWrong: () => {
            tries++; record(s.topic, false, s.id); penalty(20, 'Falsch');
            const m = $('#lockMsg'); m.className = 'lock-msg bad';
            if (tries >= 2) { $('#lockIn').disabled = true; m.innerHTML = `So geht's: ${sub(esc(s.explain))}`; st.solved.push({ ask: s.ask, val: s.answer, unit: s.unit, ok: false }); st.si++; later(ask, 3200); }
            else m.textContent = 'Falsch! Noch ein Versuch.';
          }
        });
      };
      ask();
    },
    openExit(st) {
      const code = run.order.map(i => run.digits[i]).join('');
      const body = openPanel('Notausgang', `<p class="lock-intro">Fluchtcode eingeben. Reihenfolge laut Zoe:<br><b>${run.order.map(i => ROOM_NAMES[i]).join(' → ')}</b></p>
        <p class="lock-intro small">Deine Ziffern: ${run.digits.map((d, i) => `${ROOM_NAMES[i]} = <b>${d}</b>`).join(' · ')}</p>`);
      keypad(body, 4, (val, done) => {
        if (val === code) { done(true); st.exitOpen = true; S.door(); addScore(500); later(() => { closePanel(); escaped(); }, 900); }
        else { done(false); penalty(20, 'Falscher Code'); }
      });
    },
    hint: st => !st.consoleDone ? 'Erst den Parallel-Teil zusammenfassen: R₂₃ = (R₂ · R₃)/(R₂ + R₃). Dann R_ges = R₁ + R₂₃, dann I = U / R_ges.' : `Code-Reihenfolge: ${run.order.map(i => `${ROOM_NAMES[i]} (${run.digits[i]})`).join(' → ')}`
  };

  const ROOMS = [wachraum, schaltraum, messlabor, null, leitstand];

  /* ---------- Ende ---------- */
  function escaped() {
    run.ended = true; stopClock();
    const left = Math.max(0, Math.round(run.left));
    const bonus = left * 10 + 2000;
    run.score += bonus;
    showCity(true); City.setLit(6); City.mode('party'); SFX.win();
    finalScreen(true, left, bonus);
  }
  function timeUp() {
    if (!run || run.ended) return;
    run.ended = true; stopClock(); run.left = 0;
    clearScreen(); closePanel();
    showCity(true); City.setLit(0); City.mode('blackout'); SFX.boom(); setTimeout(() => SFX.over(), 300);
    screen.className = 'scr-over';
    screen.innerHTML = `<div class="wasted">BLACKOUT</div><p class="over-sub">Die Zeit ist abgelaufen. Der Kurzschluss-König hat gewonnen … diesmal.</p>
      <div class="row center"><button class="btn big" id="goBtn">Zur Abrechnung ▶</button></div>`;
    renderHud();
    $('#goBtn').onclick = () => finalScreen(false, 0, 0);
  }

  async function finalScreen(won, left, bonus) {
    clearScreen();
    const r = run;
    const dur = Math.round((Date.now() - r.t0) / 1000);
    const acc = r.total ? Math.round(100 * r.correct / r.total) : 0;
    const rooms = won ? 5 : r.room;
    const entry = { name: player.name, klasse: player.klasse, avatar: player.avatar | 0, score: Math.max(0, Math.round(r.score)), escaped: won,
      time_left_s: left, rooms, accuracy: acc, duration_s: Math.min(dur, 7200), stats: Object.assign({}, r.stats, { miss: r.miss, hints: r.hints, penalties: Math.round(r.penalties) }) };
    const best = store.get('escape_best', 0), newBest = entry.score > best;
    if (newBest) store.set('escape_best', entry.score);
    run = null; renderHud();
    const topicRows = Object.keys(TOPICS).filter(k => r.stats[k]).map(k => {
      const [c, t] = r.stats[k], p = Math.round(100 * c / t);
      return `<div class="trow"><span>${TOPICS[k]}</span><div class="tbar"><i style="width:${p}%" class="${p >= 80 ? 'g' : p >= 50 ? 'y' : 'r'}"></i></div><b>${c}/${t}</b></div>`;
    }).join('');
    screen.className = 'scr-final';
    screen.innerHTML = `
      ${won ? '<div class="stamp gold">ENTKOMMEN!</div>' : ''}
      <div class="panel final">
        <h2>${won ? 'FLUCHT GESCHAFFT' : 'ABRECHNUNG'}</h2>
        <div class="final-top">${Pixel.avatar(player.avatar, 64)}
          <div class="fwho"><div class="fname">${esc(player.name)} <small>${esc(player.klasse)}</small></div><div class="rank">Rang: <b>${rankFor(entry.score)}</b></div></div>
          <div class="fscore">$${fmtCash(entry.score)}${newBest ? '<span class="nb">NEUER REKORD!</span>' : ''}</div></div>
        <div class="fstats">
          <div><b>${won ? clockStr(left) : '00:00'}</b><span>Zeit übrig</span></div><div><b>${rooms}/5</b><span>Räume</span></div>
          <div><b>${acc}%</b><span>Trefferquote</span></div><div><b>${Math.round(r.penalties)} s</b><span>Strafzeit</span></div></div>
        ${won ? `<p class="tip">Zeitbonus: ${clockStr(left)} × 10 + 2.000 Fluchtbonus = <b>$${fmtCash(bonus)}</b></p>` : ''}
        <h3>Deine Themen</h3>
        <div class="topics">${topicRows || '<p class="dim">Noch keine Aufgaben gelöst.</p>'}</div>
        <div class="submit" id="submitMsg">Wird in die Fluchtrekorde eingetragen …</div>
        <div class="row"><button class="btn ghost" id="menuBtn">Menü</button><button class="btn cyan" id="boardBtn">★ Fluchtrekorde</button><button class="btn big red" id="againBtn">Nochmal ▶</button></div>
      </div>`;
    $('#menuBtn').onclick = () => { SFX.click(); title(); };
    $('#boardBtn').onclick = () => { SFX.click(); board(); };
    $('#againBtn').onclick = () => { SFX.click(); newRun(); enterRoom(0); };
    let msg;
    try {
      const res = await EBoard.submit(entry);
      if (res.offline) msg = 'Gespeichert (offline – nur auf diesem Gerät).';
      else {
        const rows = await EBoard.list({ klasse: player.klasse });
        const pos = rows.findIndex(x => String(x.name).toLowerCase() === player.name.toLowerCase()) + 1;
        msg = pos ? `Eingetragen! Dein Bestwert: <b>Platz ${pos}</b> in ${esc(player.klasse)}.` : 'Eingetragen!';
      }
    } catch (e) { msg = 'Rangliste gerade nicht erreichbar – Ergebnis nur lokal gespeichert.'; }
    const sm = $('#submitMsg'); if (sm) sm.innerHTML = msg;
  }

  /* ---------- Rangliste ---------- */
  let boardToken = 0;
  async function board(scope, period) {
    clearScreen(); stopClock(); if (!run) renderHud(); showCity(true); City.focus(-1);
    scope = scope || store.get('eboardScope', player.klasse ? 'klasse' : 'all');
    period = period || store.get('eboardPeriod', 'all');
    if (!player.klasse) scope = 'all';
    store.set('eboardScope', scope); store.set('eboardPeriod', period);
    screen.className = 'scr-board';
    const btn = (attr, val, label, cur) => `<button data-${attr}="${val}" class="${cur === val ? 'on' : ''}">${label}</button>`;
    screen.innerHTML = `
      <div class="panel board">
        <h2>★ FLUCHTREKORDE</h2>
        <div class="tabs">
          <div class="seg">${player.klasse ? btn('scope', 'klasse', esc(player.klasse), scope) : ''}${btn('scope', 'all', 'Alle', scope)}</div>
          <div class="seg">${btn('period', 'day', 'Heute', period)}${btn('period', 'week', '7 Tage', period)}${btn('period', 'all', 'Immer', period)}</div>
        </div>
        <div id="bBody" class="bbody"><div class="loading">Lade …</div></div>
        <div class="row"><button class="btn ghost" data-go="title">◀ Menü</button><button class="btn big red" id="playBtn">Ausbruch starten ▶</button></div>
      </div>`;
    bindGo();
    $$('[data-scope]').forEach(b => { b.onclick = () => { SFX.click(); board(b.dataset.scope, period); }; });
    $$('[data-period]').forEach(b => { b.onclick = () => { SFX.click(); board(scope, b.dataset.period); }; });
    $('#playBtn').onclick = () => { SFX.click(); if (player.name) { newRun(); storySeen ? enterRoom(0) : intro(); } else setup(); };
    const my = ++boardToken;
    let since = null;
    if (period === 'day') { const d = new Date(); d.setHours(0, 0, 0, 0); since = d.toISOString(); }
    if (period === 'week') since = new Date(Date.now() - 7 * 864e5).toISOString();
    try {
      const rows = await EBoard.list({ klasse: scope === 'klasse' ? player.klasse : '', since });
      if (my !== boardToken) return;
      const body = $('#bBody'); if (!body) return;
      body.innerHTML = rows.length ? `<ol class="lb">${rows.slice(0, 50).map((x, i) => {
        const me = String(x.name).toLowerCase() === player.name.toLowerCase() && x.klasse === player.klasse;
        return `<li class="${i < 3 ? 'top' + (i + 1) : ''} ${me ? 'me' : ''}"><span class="pos">${i + 1}</span>${Pixel.avatar(x.avatar, 32)}
          <span class="nm">${esc(x.name)}<small>${esc(x.klasse)} · ${x.escaped ? 'entkommen, ' + clockStr(x.time_left_s) + ' übrig' : 'gefangen (' + x.rooms + '/5)'} · ${x.accuracy}%</small></span><span class="sc">$${fmtCash(x.score)}</span></li>`;
      }).join('')}</ol>` : '<div class="empty">Noch niemand entkommen. Sei der Erste!</div>';
    } catch (e) {
      if (my !== boardToken) return;
      const body = $('#bBody'); if (body) body.innerHTML = '<div class="empty">Rangliste gerade nicht erreichbar.</div>';
    }
  }

  /* ---------- Anleitung ---------- */
  function help() {
    clearScreen(); showCity(true);
    screen.className = 'scr-help';
    screen.innerHTML = `
      <div class="panel help">
        <h2>? SO LÄUFT DIE FLUCHT</h2>
        <ul class="rules">
          <li><b>20 Minuten</b> bis zum Blackout. Die Uhr läuft immer – auch wenn du nachdenkst.</li>
          <li>4 Räume, 4 <b>Code-Ziffern</b>. Im Leitstand brauchst du alle für den Notausgang.</li>
          <li>Klick auf Dinge im Raum: Spind, Tresor, Tastenfeld … Manches ist nur Deko, manches ein Rätsel.</li>
          <li>Falsche Codes und Kurzschlüsse kosten <b>Strafzeit</b>. Ein Hinweis von Zoe (?) kostet 45 s.</li>
          <li>Kabeltunnel: Pfeiltasten ← → oder die Buttons. Richtiges Tor = Turbo, falsches = Crash.</li>
          <li>Punkte = gelöste Rätsel + 10 $ pro übriger Sekunde + 2.000 $ Fluchtbonus.</li>
          <li>Taschenrechner ist eingebaut. Kommazahlen mit Komma oder Punkt.</li>
        </ul>
        <h3>Spickzettel</h3>
        <div class="table-wrap"><table class="merk">
          <tr><th></th><th>Reihe</th><th>Parallel</th></tr>
          <tr><td>Strom</td><td>${sub('I = I_1 = I_2')}</td><td>${sub('I = I_1 + I_2')}</td></tr>
          <tr><td>Spannung</td><td>${sub('U = U_1 + U_2')}</td><td>${sub('U = U_1 = U_2')}</td></tr>
          <tr><td>Widerstand</td><td>${sub('R_ges = R_1 + R_2')}</td><td>${sub('R_ges = (R_1 · R_2) / (R_1 + R_2)')}</td></tr>
          <tr><td>Messen</td><td colspan="2">Amperemeter <b>in Reihe</b> · Voltmeter <b>parallel</b> · U = R · I</td></tr>
        </table></div>
        <div class="row"><button class="btn ghost" data-go="title">◀ Menü</button><button class="btn big red" data-go="setup">Ausbruch starten ▶</button></div>
      </div>`;
    bindGo();
  }

  /* ---------- Start ---------- */
  document.addEventListener('keydown', e => { if (keyFn) keyFn(e); });
  document.addEventListener('pointerdown', () => SFX.unlock(), { once: true });
  if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__esc = { enterRoom, newRun, get run() { return run; } };
  title();
})();
