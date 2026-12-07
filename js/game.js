/* BLACKOUT CITY – Spiellogik */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const screen = $('#screen'), hud = $('#hud'), fx = $('#fx'), app = $('#app');
  const T = Tasks, fmt = T.fmt, sub = T.sub;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtCash = n => Math.round(n).toLocaleString('de-DE');
  const fmtTime = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const pickRand = a => a[Math.floor(Math.random() * a.length)];

  const store = {
    get(k, d) { try { const v = localStorage.getItem('bc_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bc_' + k, JSON.stringify(v)); } catch (e) { /* egal */ } }
  };

  const MISSIONS = [
    { key: 'werkstatt', name: 'Werkstatt', npc: 'oemer', who: 'Meister Ömer', topic: 'Ohmsches Gesetz & Messgeräte',
      intro: 'Na, Azubi? Bevor du raus in die Stadt gehst, check ich, ob du dein Werkzeug kennst. Ohmsches Gesetz, Messgeräte – zeig, was du drauf hast.',
      outro: 'Sauber. Du bist bereit für die Straße.' },
    { key: 'spaeti', name: 'Späti', npc: 'dragan', who: 'Dragan vom Späti', topic: 'Reihenschaltung',
      intro: 'Digga, mein Späti ist komplett dunkel! Die Lichterkette im Schaufenster hängt in Reihe – und ohne Licht kommt keiner rein. Mach das klar!',
      outro: 'Ehrenmann! Mein Laden leuchtet wieder. Nimm dir \'ne Limo.' },
    { key: 'hochhaus', name: 'Hochhaus', npc: 'hilde', who: 'Oma Hilde, 12. Stock', topic: 'Parallelschaltung',
      intro: 'Junger Mann, im 12. Stock geht gar nichts mehr! Mein Enkel sagt, die Steckdosen sind parallel geschaltet. Können Sie mir helfen?',
      outro: 'Wunderbar! Jetzt läuft mein Fernseher wieder. Sie sind ein Schatz!' },
    { key: 'server', name: 'Serverraum', npc: 'zoe', who: 'Zoe, Hackerin', topic: 'Blitzrunde – Reihe oder Parallel? Fakt oder Fake?', arcade: true,
      intro: 'Die Kurzschluss-Crew hat Fake-Infos in mein System gehackt. Sortier den Müll aus – schnell, bevor die Firewall dicht macht! Pfeiltasten ← → oder die Buttons.',
      outro: 'Firewall steht. Nice – du bist schneller als mein Prozessor.' },
    { key: 'baustelle', name: 'Baustelle', npc: 'kai', who: 'Bauleiter Kai', topic: 'Gemischte Schaltungen',
      intro: 'Auf der Baustelle fehlen die passenden Widerstände. Du hast nur Standardteile – kombinier sie clever, dann läuft der Kran wieder.',
      outro: 'Kran läuft wieder. Respekt, Chef!' },
    { key: 'boss', name: 'Umspannwerk', npc: 'boss', who: 'Der Kurzschluss-König', topic: 'BOSS – gemischte Schaltung Schritt für Schritt knacken', boss: true,
      intro: 'HAHAHA! Du hast es bis zum Umspannwerk geschafft? Hier endet dein Weg. Meine gemischte Schaltung knackst du NIE!', outro: '' }
  ];
  const TOPICS = { ohm: 'Ohmsches Gesetz', mess: 'Messgeräte', reihe: 'Reihenschaltung', parallel: 'Parallelschaltung', gemischt: 'Gemischte Schaltung' };
  const RANKS = [[0, 'Kabelträger'], [3000, 'Azubi'], [8000, 'Geselle'], [14000, 'Profi'], [21000, 'Meister'], [28000, 'Strom-Boss'], [35000, 'Legende']];
  const rankFor = s => RANKS.filter(r => s >= r[0]).pop()[1];
  const PRAISE = ['SAUBER!', 'KRASS!', 'NICE!', 'STARK!', 'VOLLTREFFER!', 'LÄUFT!', 'STROM FLIESST!', 'EHRENMANN!'];
  const FAIL = ['KURZSCHLUSS!', 'AUTSCH!', 'DANEBEN!', 'ZZZAP!', 'FUNKEN FLIEGEN!'];
  const TAUNT = ['Das rechnest du nie!', 'Meine Widerstände sind unbesiegbar!', 'Zu langsam, Kabelträger!', 'Hast du überhaupt einen Taschenrechner?', 'Ohm? Nie gehört!', 'Ich liebe die Dunkelheit!'];
  const OUCH = ['Argh! Das… war Glück!', 'NEIN! Meine Widerstände!', 'Woher weißt du DAS?!', 'Autsch! Hör auf zu rechnen!', 'Das… tut… weh!'];

  let player = store.get('player', { name: '', klasse: '', avatar: 0 });
  let run = null, keyFn = null, storySeen = false;

  /* ---------- Aufräumen zwischen Bildschirmen ---------- */
  const cleanups = [];
  function later(fn, ms) { const id = setTimeout(fn, ms); cleanups.push(() => clearTimeout(id)); return id; }
  function clearScreen() {
    timer.stop(); keyFn = null;
    while (cleanups.length) { try { cleanups.pop()(); } catch (e) { /* egal */ } }
    app.scrollTop = 0;
  }

  /* ---------- Timer ---------- */
  const timer = {
    raf: 0, t0: 0, dur: 1, onEnd: null, el: null, lastSec: 99,
    start(sec, el, onEnd) {
      this.stop();
      this.t0 = performance.now(); this.dur = sec * 1000; this.onEnd = onEnd; this.el = el; this.lastSec = 99;
      const tick = now => {
        const f = Math.max(0, 1 - (now - this.t0) / this.dur);
        if (this.el) { this.el.style.width = (f * 100) + '%'; this.el.classList.toggle('low', f < 0.25); }
        const left = Math.ceil((this.dur - (now - this.t0)) / 1000);
        if (left <= 5 && left < this.lastSec && left > 0) { this.lastSec = left; SFX.tick(); }
        if (f <= 0) { this.raf = 0; const cb = this.onEnd; this.onEnd = null; if (cb) cb(); return; }
        this.raf = requestAnimationFrame(tick);
      };
      this.raf = requestAnimationFrame(tick);
    },
    frac() { return Math.max(0, 1 - (performance.now() - this.t0) / this.dur); },
    stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; this.onEnd = null; }
  };

  /* ---------- Effekte ---------- */
  function flash(kind) { const d = document.createElement('div'); d.className = 'flash ' + kind; fx.appendChild(d); setTimeout(() => d.remove(), 700); }
  function shake(el) { if (!el) return; el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  function floatAt(el, text, cls = '') {
    if (!el) return;
    const r = el.getBoundingClientRect(), d = document.createElement('div');
    d.className = 'float ' + cls; d.textContent = text;
    d.style.left = (r.left + r.width / 2) + 'px'; d.style.top = (r.top + Math.min(r.height / 2, 80)) + 'px';
    fx.appendChild(d); setTimeout(() => d.remove(), 1400);
  }
  function banner(text, cls = '') { const d = document.createElement('div'); d.className = 'banner ' + cls; d.textContent = text; fx.appendChild(d); setTimeout(() => d.remove(), 1300); }
  function typeText(el, txt) {
    let i = 0; el.textContent = '';
    const id = setInterval(() => {
      i = Math.min(txt.length, i + 2); el.textContent = txt.slice(0, i);
      if (i % 8 === 0) SFX.tick();
      if (i >= txt.length) clearInterval(id);
    }, 22);
    cleanups.push(() => clearInterval(id));
    el.parentElement.onclick = () => { i = txt.length - 1; };
  }

  /* ---------- HUD & Punkte ---------- */
  const mult = c => (c >= 10 ? 4 : c >= 6 ? 3 : c >= 3 ? 2 : 1);

  function renderHud() {
    if (!run) { hud.hidden = true; hud.innerHTML = ''; return; }
    hud.hidden = false;
    hud.innerHTML = `
      <div class="hud-l">${Pixel.avatar(player.avatar, 34)}<span class="pname">${esc(player.name)}</span></div>
      <div class="hud-c"><span class="cash">$<b id="cash">${fmtCash(run.shown)}</b></span><span class="combo" id="combo"></span></div>
      <div class="hud-r"><span class="fuses" id="fuses"></span>
        <button class="icon-btn" id="sndBtn" title="Ton an/aus" aria-label="Ton an/aus">${SFX.on ? '♪' : '–'}</button>
        <button class="icon-btn" id="quitBtn" title="Run abbrechen" aria-label="Run abbrechen">✕</button></div>`;
    $('#sndBtn').onclick = () => { SFX.toggle(); $('#sndBtn').textContent = SFX.on ? '♪' : '–'; };
    $('#quitBtn').onclick = quitRun;
    updateHud();
  }
  function updateHud(popFuse = false) {
    if (!run) return;
    const f = $('#fuses');
    if (f) f.innerHTML = [0, 1, 2].map(i => `<span class="fuse ${i < run.fuses ? '' : 'blown'} ${popFuse && i === run.fuses ? 'pop' : ''}">${Pixel.svg(i < run.fuses ? 'fuse' : 'fuseX', 30)}</span>`).join('');
    const c = $('#combo');
    if (c) { const m = mult(run.combo); c.textContent = m > 1 ? `x${m} COMBO` : ''; c.className = 'combo m' + m; }
    countCash();
  }
  function countCash() {
    if (countCash.raf) return;
    const step = () => {
      if (!run) { countCash.raf = 0; return; }
      const el = $('#cash'), diff = run.score - run.shown;
      if (Math.abs(diff) < 1) { run.shown = run.score; if (el) el.textContent = fmtCash(run.shown); countCash.raf = 0; return; }
      run.shown += diff > 0 ? Math.max(1, Math.ceil(diff / 7)) : Math.min(-1, Math.floor(diff / 7));
      if (el) el.textContent = fmtCash(run.shown);
      countCash.raf = requestAnimationFrame(step);
    };
    countCash.raf = requestAnimationFrame(step);
  }
  function record(topic, ok, id) {
    const s = run.stats[topic] || (run.stats[topic] = [0, 0]);
    s[1]++; run.total++;
    if (ok) { s[0]++; run.correct++; } else if (run.miss.length < 60) run.miss.push(id);
  }
  function scoreRight(base, frac, topic, id) {
    const before = mult(run.combo);
    run.combo++; run.maxCombo = Math.max(run.maxCombo, run.combo);
    const m = mult(run.combo);
    const pts = Math.round((base + base * 0.5 * frac) * m / 10) * 10;
    run.score += pts; record(topic, true, id);
    if (m > before) { later(() => SFX.combo(m), 250); banner(`COMBO x${m}!`, 'combo-b'); }
    return pts;
  }
  function scoreWrong(topic, id, costFuse) {
    run.combo = 0; run.mErr++; record(topic, false, id);
    if (costFuse) { run.fuses = Math.max(0, run.fuses - 1); later(() => SFX.fuse(), 200); updateHud(true); }
  }

  function newRun() {
    run = { score: 0, shown: 0, combo: 0, maxCombo: 0, fuses: 3, mi: 0, ti: 0, tasks: [], stats: {}, miss: [], correct: 0, total: 0, mErr: 0, mStart: 0, t0: Date.now() };
    City.setLit(0); City.mode('normal');
    renderHud();
  }
  function quitRun() {
    if (!confirm('Run abbrechen? Der Fortschritt geht verloren.')) return;
    clearScreen(); run = null; renderHud(); title();
  }

  /* ---------- Namensfilter ---------- */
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

  /* ---------- Bildschirme ---------- */
  function bindGo() { $$('[data-go]').forEach(b => { b.onclick = () => { SFX.unlock(); SFX.click(); go(b.dataset.go); }; }); }
  function go(name) { ({ title, setup, board, help }[name] || title)(); }

  function title() {
    clearScreen(); run = null; renderHud();
    City.focus(-1); City.setLit(0); City.mode('normal');
    const best = store.get('best', 0);
    screen.className = 'scr-title';
    screen.innerHTML = `
      <div class="title-wrap">
        <h1 class="logo" aria-label="Blackout City"><span class="l1">BLACK<span class="flick">O</span>UT</span><span class="l2">CITY</span></h1>
        <p class="tag">Die Stadt ist dunkel. Nur du kennst dich mit <b>Reihen-</b> und <b>Parallelschaltung</b> aus.</p>
        <div class="menu">
          <button class="btn big" data-go="setup">▶ Spielen</button>
          <button class="btn cyan" data-go="board">★ Rangliste</button>
          <button class="btn ghost" data-go="help">? Anleitung</button>
          <a class="btn red" href="escape/">NEU: Escape-Modus ⚡</a>
        </div>
        ${best ? `<div class="best">Dein Rekord: <b>$${fmtCash(best)}</b> · ${rankFor(best)}</div>` : ''}
        ${Board.online ? '' : '<div class="note">Offline-Modus: Die Rangliste gilt nur auf diesem Gerät.</div>'}
      </div>`;
    bindGo();
    keyFn = e => { if (e.key === 'Enter') { SFX.unlock(); go('setup'); } };
  }

  function setup() {
    clearScreen(); City.focus(-1);
    screen.className = 'scr-setup';
    screen.innerHTML = `
      <div class="panel setup">
        <h2>Dein Profil</h2>
        <label class="fld"><span>Gamertag</span><input id="pName" maxlength="16" autocomplete="off" spellcheck="false" value="${esc(player.name)}" placeholder="z. B. VoltViper"></label>
        <label class="fld"><span>Klasse</span><input id="pKlasse" maxlength="12" autocomplete="off" spellcheck="false" value="${esc(player.klasse)}" placeholder="z. B. 2BFE1"></label>
        <div class="fld"><span>Avatar</span><div class="avatars">${Pixel.AVATARS.map((a, i) => `<button type="button" class="av ${i === (player.avatar | 0) ? 'on' : ''}" data-av="${i}" aria-label="Avatar ${i + 1}">${Pixel.avatar(i, 52)}</button>`).join('')}</div></div>
        <p class="hint">Kein echter Name nötig – nimm einen Gamertag. Beleidigende Namen werden gelöscht.</p>
        <div class="err" id="pErr" role="alert"></div>
        <div class="row"><button class="btn ghost" data-go="title">◀ Zurück</button><button class="btn big" id="startBtn">Los geht's ▶</button></div>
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
      if (storySeen) showMap(); else story();
    };
    $('#startBtn').onclick = start;
    keyFn = e => { if (e.key === 'Enter') start(); };
    if (!player.name) $('#pName').focus();
  }

  function story() {
    clearScreen(); storySeen = true;
    screen.className = 'scr-story';
    screen.innerHTML = `
      <div class="panel dialog">
        <div class="dialog-row">
          <div class="npc">${Pixel.svg('funk', 84)}<div class="npc-name">Leitstelle</div></div>
          <div class="bubble"><p id="typed"></p></div>
        </div>
        <div class="row end"><button class="btn big" id="nextBtn">Verstanden ▶</button></div>
      </div>`;
    typeText($('#typed'), 'Hier spricht die Leitstelle. Die Kurzschluss-Crew hat das Stromnetz von Blackout City sabotiert – die ganze Stadt ist dunkel. Du bist unser letzter Elektro-Profi. Erledige 6 Aufträge, bring Bezirk für Bezirk das Licht zurück und stürz den Kurzschluss-König. Aber Vorsicht: Jeder Fehler brennt eine deiner 3 Sicherungen durch. Sind alle durch – BLACKOUT.');
    const next = () => { SFX.click(); showMap(); };
    $('#nextBtn').onclick = next;
    keyFn = e => { if (e.key === 'Enter') next(); };
  }

  function showMap() {
    clearScreen();
    const m = MISSIONS[run.mi];
    City.focus(run.mi);
    screen.className = 'scr-map';
    screen.innerHTML = `
      <div class="panel mission-card ${m.boss ? 'boss-card' : ''}">
        <div class="kicker">AUFTRAG ${run.mi + 1}/6 · ${esc(m.name.toUpperCase())}</div>
        <div class="dialog-row">
          <div class="npc">${Pixel.svg(m.npc, 84)}<div class="npc-name">${esc(m.who)}</div></div>
          <div class="bubble"><p id="typed"></p></div>
        </div>
        <div class="topic-line">Thema: <b>${esc(m.topic)}</b></div>
        <div class="row end"><button class="btn big ${m.boss ? 'red' : ''}" id="goBtn">${m.boss ? 'Kampf starten ⚡' : 'Auftrag annehmen ▶'}</button></div>
      </div>
      <div class="district-bar">${MISSIONS.map((x, i) => `<div class="dist ${i < run.mi ? 'done' : i === run.mi ? 'now' : ''}"><span class="dn">${i < run.mi ? '✓' : i + 1}</span><span class="dl">${esc(x.name)}</span></div>`).join('')}</div>`;
    typeText($('#typed'), m.intro);
    const start = () => { SFX.click(); startMission(); };
    $('#goBtn').onclick = start;
    keyFn = e => { if (e.key === 'Enter') start(); };
  }

  function startMission() {
    const m = MISSIONS[run.mi];
    run.mErr = 0; run.mStart = run.score;
    City.focus(-1);
    if (m.arcade) return startArcade();
    if (m.boss) return startBoss();
    run.tasks = T.MISSION_TASKS[m.key](); run.ti = 0;
    nextTask();
  }
  function nextTask() {
    if (run.ti >= run.tasks.length) return missionDone();
    showTask(run.tasks[run.ti]);
  }

  /* ---------- Eingabe: Zahl + Taschenrechner ---------- */
  function calcForm(ask, unit) {
    return `<form class="calc" id="calcF" autocomplete="off">
        <label for="ans">${ask ? sub(esc(ask)) + ' =' : ''}</label>
        <input id="ans" inputmode="decimal" enterkeyhint="done" placeholder="?" aria-label="Deine Antwort">
        <span class="unit">${esc(unit)}</span>
        <button class="btn" type="submit">OK</button>
      </form>
      <details class="rechner"><summary>Taschenrechner</summary>
        <div class="rrow"><input id="expr" inputmode="decimal" placeholder="z. B. 20*30/(20+30)" aria-label="Rechnung"><output id="exprOut"></output></div>
      </details>`;
  }
  function evalExpr(s) {
    s = s.replace(/,/g, '.').replace(/[×x]/g, '*').replace(/[÷:]/g, '/');
    if (!s.trim()) return '';
    if (!/^[0-9+\-*/().\s]+$/.test(s)) return '?';
    try { const v = Function('"use strict";return (' + s + ')')(); return isFinite(v) ? '= ' + fmt(v) : '?'; } catch (e) { return '…'; }
  }
  function wireCalc(onSubmit) {
    const f = $('#calcF'), inp = $('#ans');
    f.onsubmit = e => {
      e.preventDefault();
      if (inp.disabled) return;
      const v = T.parseNum(inp.value);
      if (isNaN(v)) { inp.classList.add('bad'); shake(inp); later(() => inp.classList.remove('bad'), 500); return; }
      onSubmit(v);
    };
    const ex = $('#expr'), out = $('#exprOut');
    if (ex) {
      ex.oninput = () => { out.textContent = evalExpr(ex.value); };
      ex.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); const r = evalExpr(ex.value); if (r.startsWith('= ')) { inp.value = r.slice(2); inp.focus(); } } };
    }
    if (matchMedia('(pointer: fine)').matches) setTimeout(() => inp.focus(), 60);
  }

  /* ---------- Normale Aufgabe ---------- */
  function showTask(task) {
    clearScreen();
    const m = MISSIONS[run.mi];
    screen.className = 'scr-task';
    const pips = run.tasks.map((_, i) => `<i class="${i < run.ti ? 'done' : i === run.ti ? 'now' : ''}"></i>`).join('');
    let body = '';
    if (task.type === 'calc') body = calcForm(task.ask, task.unit);
    else if (task.type === 'choice') {
      body = `<div class="choices ${task.visual ? 'visual' : ''}">${task.options.map((o, i) =>
        `<button class="choice" data-i="${i}"><span class="num">${i + 1}</span>${o.svg ? `<span class="opt-svg">${o.svg}</span>` : ''}${o.html ? `<span class="opt-txt">${sub(esc(o.html))}</span>` : ''}<span class="note"></span></button>`).join('')}</div>`;
    } else if (task.type === 'lamps') body = '<div class="row center"><button class="btn big" id="lampOk">Keine leuchtet ✓</button></div>';
    const svg = (task.type === 'pick' || task.type === 'lamps') ? task.render(task.comps) : (task.svg || '');
    screen.innerHTML = `
      <div class="panel task-panel" id="tp">
        <div class="task-head"><span class="mname">${esc(m.name.toUpperCase())}</span><span class="pips">${pips}</span></div>
        <div class="timer"><i id="tbar"></i></div>
        <div class="q">${sub(task.prompt)}</div>
        ${svg ? `<div class="circ-box" id="cbox">${svg}</div>` : ''}
        <div class="answer">${body}</div>
        <div class="feedback" id="fb" hidden></div>
      </div>`;
    const ctx = { task, done: false };
    timer.start(task.time, $('#tbar'), () => answer(ctx, false, true));

    if (task.type === 'calc') {
      wireCalc(v => { const ok = T.checkNum(v, task.answer); const inp = $('#ans'); inp.disabled = true; inp.classList.add(ok ? 'good' : 'bad'); answer(ctx, ok); });
    } else if (task.type === 'choice') {
      const choose = i => {
        if (ctx.done) return;
        markChoices(task, i);
        answer(ctx, task.options[i].ok);
      };
      $$('.choice').forEach(b => { b.onclick = () => choose(+b.dataset.i); });
      keyFn = e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= task.options.length) choose(n - 1); };
    } else if (task.type === 'pick') {
      const choose = id => {
        if (ctx.done) return;
        const ok = task.correct.includes(id);
        task.comps.forEach(c => { c.click = false; c.sel = c.id === id; c.mark = task.correct.includes(c.id) ? 'right' : (c.id === id ? 'wrong' : ''); });
        $('#cbox').innerHTML = task.render(task.comps);
        answer(ctx, ok);
      };
      $('#cbox').onclick = e => { const g = e.target.closest('[data-id]'); if (g) choose(g.dataset.id); };
      keyFn = e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= task.comps.length) choose('R' + n); };
    } else if (task.type === 'lamps') {
      const sel = new Set();
      const redraw = () => {
        task.comps.forEach(c => { c.sel = sel.has(c.id); });
        $('#cbox').innerHTML = task.render(task.comps);
        $('#lampOk').textContent = sel.size ? 'Bestätigen ✓' : 'Keine leuchtet ✓';
      };
      const toggle = id => {
        const c = task.comps.find(x => x.id === id);
        if (ctx.done || !c || c.broken) return;
        if (sel.has(id)) sel.delete(id); else sel.add(id);
        SFX.select(); redraw();
      };
      const confirmL = () => {
        if (ctx.done) return;
        const want = new Set(task.correct);
        const ok = want.size === sel.size && [...want].every(x => sel.has(x));
        task.comps.forEach(c => { c.sel = false; c.click = false; c.lit = want.has(c.id); c.mark = (!c.broken && sel.has(c.id) !== want.has(c.id)) ? 'wrong' : ''; });
        $('#cbox').innerHTML = task.render(task.comps);
        $('#lampOk').disabled = true;
        answer(ctx, ok);
      };
      $('#cbox').onclick = e => { const g = e.target.closest('[data-id]'); if (g) toggle(g.dataset.id); };
      $('#lampOk').onclick = confirmL;
      keyFn = e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= 3) toggle('L' + n); if (e.key === 'Enter') confirmL(); };
    }
  }

  function markChoices(task, picked) {
    $$('.choice').forEach((b, j) => {
      b.disabled = true;
      const o = task.options[j];
      if (o.ok) b.classList.add('right'); else if (j === picked) b.classList.add('wrong'); else b.classList.add('dim');
      if (o.note) b.querySelector('.note').innerHTML = sub(esc(o.note));
    });
  }
  function revealOnTimeout(task) {
    if (task.type === 'choice') markChoices(task, -1);
    if (task.type === 'pick' || task.type === 'lamps') {
      task.comps.forEach(c => {
        c.click = false; c.sel = false;
        if (task.type === 'pick') c.mark = task.correct.includes(c.id) ? 'right' : '';
        else c.lit = task.correct.includes(c.id);
      });
      $('#cbox').innerHTML = task.render(task.comps);
      const lo = $('#lampOk'); if (lo) lo.disabled = true;
    }
    const inp = $('#ans'); if (inp) { inp.disabled = true; inp.classList.add('bad'); }
  }

  function answer(ctx, ok, timeout = false) {
    if (ctx.done) return;
    ctx.done = true;
    const task = ctx.task, frac = timer.frac();
    timer.stop();
    const panel = $('#tp'), fb = $('#fb');
    if (timeout) revealOnTimeout(task);
    if (ok) {
      const pts = scoreRight(task.base, frac, task.topic, task.id);
      SFX.good(); later(() => SFX.cash(), 200); flash('good');
      const svg = $('#cbox svg'); if (svg) svg.classList.add('flow');
      floatAt(panel, `+$${fmtCash(pts)}`, 'cashf');
      fb.className = 'feedback good';
      fb.innerHTML = `<div class="fb-title">${pickRand(PRAISE)} <span class="fb-pts">+$${fmtCash(pts)}</span></div>
        ${task.type === 'calc' ? `<div class="fb-ex">${sub(esc(task.explain))}</div>` : ''}
        <div class="row end"><button class="btn" id="nextBtn">Weiter ▶</button></div>`;
    } else {
      scoreWrong(task.topic, task.id, true);
      SFX.bad(); flash('bad'); shake(panel);
      const sol = task.type === 'calc' ? `<div class="fb-sol">Richtig wäre: <b>${fmt(task.answer)} ${esc(task.unit)}</b></div>` : '';
      fb.className = 'feedback bad';
      fb.innerHTML = `<div class="fb-title">${timeout ? 'ZEIT ABGELAUFEN!' : pickRand(FAIL)} <span class="fb-fuse">−1 Sicherung</span></div>
        ${sol}<div class="fb-ex"><b>Merke:</b> ${sub(esc(task.explain))}</div>
        <div class="row end"><button class="btn ${run.fuses <= 0 ? 'red' : ''}" id="nextBtn">${run.fuses <= 0 ? 'Oh nein … ▶' : 'Weiter ▶'}</button></div>`;
    }
    fb.hidden = false;
    updateHud(!ok);
    const proceed = () => {
      if (ctx.adv) return; ctx.adv = true; SFX.click();
      if (run.fuses <= 0) return gameOver();
      run.ti++; nextTask();
    };
    $('#nextBtn').onclick = proceed;
    keyFn = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); proceed(); } };
    later(() => fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
    if (ok && task.type !== 'calc') later(proceed, 1800);
  }

  /* ---------- Auftrag erledigt ---------- */
  function missionDone() {
    clearScreen();
    const m = MISSIONS[run.mi];
    const flawless = run.mErr === 0;
    run.score += 500 + (flawless ? 500 : 0);
    let fuseBack = false;
    if (flawless && run.fuses < 3) { run.fuses++; fuseBack = true; }
    City.light(run.mi); City.boom(run.mi);
    SFX.mission(); updateHud();
    const earned = run.score - run.mStart;
    screen.className = 'scr-done';
    screen.innerHTML = `
      <div class="stamp">AUFTRAG<br>ERLEDIGT</div>
      <div class="panel done-panel">
        <div class="dialog-row"><div class="npc">${Pixel.svg(m.npc, 72)}<div class="npc-name">${esc(m.who)}</div></div><div class="bubble"><p>${esc(m.outro)}</p></div></div>
        <ul class="bonus">
          <li><span>Auftrag erledigt</span><b>+$500</b></li>
          ${flawless ? '<li class="hl"><span>Fehlerfrei!</span><b>+$500</b></li>' : `<li class="dim"><span>Fehler in diesem Auftrag: ${run.mErr}</span><b>–</b></li>`}
          ${fuseBack ? `<li class="hl"><span>Ersatzsicherung erhalten</span><b>+1 ${Pixel.svg('fuse', 26)}</b></li>` : ''}
          <li class="sum"><span>Verdient in diesem Auftrag</span><b>$${fmtCash(earned)}</b></li>
        </ul>
        <div class="row end"><button class="btn big" id="goBtn">Weiter ▶</button></div>
      </div>`;
    const next = () => { SFX.click(); run.mi++; showMap(); };
    $('#goBtn').onclick = next;
    keyFn = e => { if (e.key === 'Enter') next(); };
  }

  /* ---------- Blitzrunde (Arcade) ---------- */
  function startArcade() {
    clearScreen();
    const set = T.arcade();
    const phases = [
      { title: 'RUNDE 1 · REIHE ODER PARALLEL?', L: 'Reihe', R: 'Parallel', items: set.sort },
      { title: 'RUNDE 2 · FAKT ODER FAKE?', L: 'Fake', R: 'Fakt', items: set.facts }
    ];
    let pi = 0, ii = 0, cur = null, y = 0, dur = 6, raf = 0, lastT = 0, busy = true;
    screen.className = 'scr-arcade';
    screen.innerHTML = `
      <div class="panel arcade-panel" id="tp">
        <div class="task-head"><span class="mname" id="arcTitle"></span><span class="arc-count" id="arcCount"></span></div>
        <div class="arena" id="arena">
          <div class="lane lane-l"><span id="laneL"></span></div><div class="lane lane-r"><span id="laneR"></span></div>
          <div class="drop" id="drop" hidden></div>
          <div class="count-big" id="countBig"></div>
          <div class="arc-fb" id="arcFb"></div>
          <div class="floor"></div>
        </div>
        <div class="arc-btns"><button class="btn big" id="bL"></button><button class="btn big cyan" id="bR"></button></div>
      </div>`;
    const drop = $('#drop'), arena = $('#arena');
    cleanups.push(() => cancelAnimationFrame(raf));
    const maxY = () => Math.max(40, arena.clientHeight - drop.offsetHeight - 14);

    function setupPhase() {
      const p = phases[pi];
      $('#arcTitle').textContent = p.title;
      $('#laneL').textContent = '◀ ' + p.L.toUpperCase();
      $('#laneR').textContent = p.R.toUpperCase() + ' ▶';
      $('#bL').textContent = '◀ ' + p.L; $('#bR').textContent = p.R + ' ▶';
      $('#arcCount').textContent = '';
      ii = 0; countdown(3);
    }
    function countdown(n) {
      const cb = $('#countBig'); drop.hidden = true; cur = null; busy = true;
      if (n === 0) { cb.textContent = 'LOS!'; SFX.combo(3); later(() => { cb.textContent = ''; spawn(); }, 500); return; }
      cb.textContent = n; SFX.tick(); later(() => countdown(n - 1), 650);
    }
    function spawn() {
      const p = phases[pi];
      if (ii >= p.items.length) { pi++; if (pi >= phases.length) return missionDone(); return setupPhase(); }
      cur = p.items[ii];
      $('#arcCount').textContent = `${ii + 1}/${p.items.length}`;
      drop.hidden = false; drop.className = 'drop'; drop.innerHTML = sub(esc(cur.text));
      y = 0; drop.style.transform = 'translate(-50%, 0px)';
      dur = Math.max(3.4, 7.2 - ii * 0.38 - pi * 0.4);
      lastT = performance.now(); busy = false;
      raf = requestAnimationFrame(fall);
    }
    function fall(now) {
      const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
      const H = maxY();
      y += H * dt / dur;
      drop.style.transform = `translate(-50%, ${y}px)`;
      if (y >= H) { decide(null); return; }
      raf = requestAnimationFrame(fall);
    }
    function decide(side) {
      if (busy || !cur) return;
      busy = true; cancelAnimationFrame(raf);
      const p = phases[pi], ok = side === cur.side;
      const frac = Math.max(0, 1 - y / maxY());
      drop.classList.add(side === 'L' ? 'go-l' : side === 'R' ? 'go-r' : 'go-down');
      const fbEl = $('#arcFb');
      if (ok) {
        const pts = scoreRight(50, frac, cur.topic, cur.id);
        SFX.good(); fbEl.className = 'arc-fb good'; fbEl.innerHTML = `+$${fmtCash(pts)}`;
      } else {
        scoreWrong(cur.topic, cur.id, false);
        SFX.bad(); flash('bad');
        fbEl.className = 'arc-fb bad';
        fbEl.innerHTML = `${side ? 'FALSCH' : 'ZU LANGSAM'} → <b>${cur.side === 'L' ? p.L : p.R}</b>${cur.ex ? `<small>${sub(esc(cur.ex))}</small>` : ''}`;
      }
      updateHud();
      later(() => { fbEl.className = 'arc-fb'; fbEl.innerHTML = ''; ii++; spawn(); }, ok ? 600 : 2100);
    }
    $('#bL').onclick = () => decide('L');
    $('#bR').onclick = () => decide('R');
    let tx = null;
    arena.addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    arena.addEventListener('touchend', e => { if (tx === null) return; const dx = e.changedTouches[0].clientX - tx; tx = null; if (Math.abs(dx) > 40) decide(dx < 0 ? 'L' : 'R'); });
    keyFn = e => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); decide('L'); }
      if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); decide('R'); }
    };
    setupPhase();
  }

  /* ---------- Bosskampf ---------- */
  function startBoss() {
    clearScreen();
    const maxHp = 6;
    let hp = maxHp, B = T.boss(), si = 0, solved = [];
    screen.className = 'scr-boss';

    function render() {
      screen.innerHTML = `
        <div class="panel boss-panel" id="tp">
          <div class="boss-top">
            <div class="boss-sprite" id="bossS">${Pixel.svg('boss', 110)}</div>
            <div class="boss-info">
              <div class="boss-name">KURZSCHLUSS-KÖNIG</div>
              <div class="hp" id="hp">${Array.from({ length: maxHp }, (_, i) => `<i class="${i < hp ? 'on' : ''}"></i>`).join('')}</div>
              <div class="taunt" id="taunt">„${esc(pickRand(TAUNT))}“</div>
            </div>
          </div>
          <div class="circ-box">${B.svg}</div>
          <div class="solved" id="solved"></div>
          <div class="timer"><i id="tbar"></i></div>
          <div class="q" id="bq"></div>
          <div class="answer" id="bAns"></div>
          <div class="feedback" id="fb" hidden></div>
        </div>`;
    }
    const updateHp = () => $$('#hp i').forEach((el, i) => { el.className = i < hp ? 'on' : ''; });
    const renderSolved = () => {
      $('#solved').innerHTML = solved.map(s => `<span class="chip ${s.ok ? 'ok' : 'no'}">${sub(esc(s.ask))} = ${fmt(s.val)} ${esc(s.unit)}</span>`).join('');
    };
    const anim = (cls) => { const s = $('#bossS'); s.classList.remove('hit', 'attack'); void s.offsetWidth; s.classList.add(cls); };

    function ask() {
      const st = B.steps[si];
      $('#bq').innerHTML = sub(esc(st.prompt));
      $('#bAns').innerHTML = calcForm(st.ask, st.unit);
      $('#fb').hidden = true;
      const ctx = { done: false };
      keyFn = null;
      const resolve = (ok, timeout) => {
        if (ctx.done) return; ctx.done = true;
        const frac = timer.frac(); timer.stop();
        const inp = $('#ans'); if (inp) { inp.disabled = true; inp.classList.add(ok ? 'good' : 'bad'); }
        solved.push({ ask: st.ask, val: st.answer, unit: st.unit, ok }); renderSolved();
        const fb = $('#fb');
        if (ok) {
          const pts = scoreRight(250, frac, st.topic, st.id);
          hp--; SFX.hit(); anim('hit'); flash('white');
          floatAt($('#bossS'), '−1 HP', 'hpf');
          $('#taunt').textContent = '„' + pickRand(OUCH) + '“';
          fb.className = 'feedback good';
          fb.innerHTML = `<div class="fb-title">TREFFER! <span class="fb-pts">+$${fmtCash(pts)}</span></div><div class="fb-ex">${sub(esc(st.explain))}</div>
            <div class="row end"><button class="btn" id="nextBtn">${hp <= 0 ? 'Finale ▶' : 'Weiter ▶'}</button></div>`;
        } else {
          scoreWrong(st.topic, st.id, true);
          SFX.zap(); anim('attack'); flash('bolt'); shake($('#tp'));
          $('#taunt').textContent = '„' + pickRand(TAUNT) + '“';
          fb.className = 'feedback bad';
          fb.innerHTML = `<div class="fb-title">${timeout ? 'ZEIT UM!' : 'DER KÖNIG SCHLÄGT ZU!'} <span class="fb-fuse">−1 Sicherung</span></div>
            <div class="fb-sol">Richtig wäre: <b>${fmt(st.answer)} ${esc(st.unit)}</b></div>
            <div class="fb-ex"><b>So geht's:</b> ${sub(esc(st.explain))}</div>
            <div class="row end"><button class="btn ${run.fuses <= 0 ? 'red' : ''}" id="nextBtn">${run.fuses <= 0 ? 'Oh nein … ▶' : 'Weiter ▶'}</button></div>`;
        }
        fb.hidden = false;
        updateHud(!ok); updateHp();
        const proceed = () => {
          if (ctx.adv) return; ctx.adv = true; SFX.click();
          if (run.fuses <= 0) return gameOver();
          if (hp <= 0) return bossDefeated();
          si++;
          if (si >= B.steps.length) {
            B = T.boss(); si = 0; solved = [];
            render(); updateHp();
            $('#taunt').textContent = '„Neue Schaltung! Mal sehen, ob du DAS packst!“';
            SFX.zap(); flash('bolt');
          }
          ask();
        };
        $('#nextBtn').onclick = proceed;
        keyFn = e => { if (e.key === 'Enter') { e.preventDefault(); proceed(); } };
        later(() => fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      };
      timer.start(120, $('#tbar'), () => resolve(false, true));
      wireCalc(v => resolve(T.checkNum(v, st.answer), false));
    }
    render();
    SFX.zap(); flash('bolt');
    ask();
  }

  function bossDefeated() {
    clearScreen();
    const fuseBonus = run.fuses * 500;
    run.score += 1500 + fuseBonus; run.won = true;
    City.light(5); City.mode('party');
    SFX.win(); updateHud();
    screen.className = 'scr-done';
    screen.innerHTML = `
      <div class="stamp gold">STADT<br>GERETTET!</div>
      <div class="panel done-panel">
        <div class="dialog-row"><div class="npc ko">${Pixel.svg('boss', 72)}<div class="npc-name">K.O.</div></div>
          <div class="bubble"><p>Nein … NEIN! Meine schöne Dunkelheit … Das war nur Glück, ${esc(player.name)}!</p></div></div>
        <ul class="bonus">
          <li class="hl"><span>Kurzschluss-König besiegt</span><b>+$1.500</b></li>
          <li><span>Übrige Sicherungen (${run.fuses} × $500)</span><b>+$${fmtCash(fuseBonus)}</b></li>
        </ul>
        <div class="row end"><button class="btn big" id="goBtn">Zur Abrechnung ▶</button></div>
      </div>`;
    const next = () => { SFX.click(); finalScreen(true); };
    $('#goBtn').onclick = next;
    keyFn = e => { if (e.key === 'Enter') next(); };
  }

  function gameOver() {
    clearScreen();
    City.mode('blackout'); SFX.boom(); later(() => SFX.over(), 300);
    screen.className = 'scr-over';
    screen.innerHTML = `
      <div class="wasted">BLACKOUT</div>
      <p class="over-sub">Alle Sicherungen durchgebrannt. Die Stadt bleibt dunkel …</p>
      <div class="row center"><button class="btn big" id="goBtn">Zur Abrechnung ▶</button></div>`;
    const next = () => { SFX.click(); finalScreen(false); };
    $('#goBtn').onclick = next;
    later(() => { keyFn = e => { if (e.key === 'Enter') next(); }; }, 800);
  }

  /* ---------- Abrechnung ---------- */
  async function finalScreen(won) {
    clearScreen();
    const r = run;
    const dur = Math.round((Date.now() - r.t0) / 1000);
    const acc = r.total ? Math.round(100 * r.correct / r.total) : 0;
    const missions = won ? 6 : r.mi;
    const entry = {
      name: player.name, klasse: player.klasse, avatar: player.avatar | 0, score: r.score, missions,
      accuracy: acc, duration_s: Math.min(dur, 7200), stats: Object.assign({}, r.stats, { miss: r.miss })
    };
    const best = store.get('best', 0), newBest = r.score > best;
    if (newBest) store.set('best', r.score);
    run = null; renderHud();
    const topicRows = Object.keys(TOPICS).filter(k => r.stats[k]).map(k => {
      const [c, t] = r.stats[k], p = Math.round(100 * c / t);
      return `<div class="trow"><span>${TOPICS[k]}</span><div class="tbar"><i style="width:${p}%" class="${p >= 80 ? 'g' : p >= 50 ? 'y' : 'r'}"></i></div><b>${c}/${t}</b></div>`;
    }).join('');
    const weak = Object.keys(TOPICS).filter(k => r.stats[k] && r.stats[k][1] >= 2)
      .map(k => ({ k, p: r.stats[k][0] / r.stats[k][1] })).sort((a, b) => a.p - b.p)[0];
    const tip = weak && weak.p < 0.8 ? `<p class="tip">Tipp: Schau dir nochmal <b>${TOPICS[weak.k]}</b> an – im Merkzettel unter „Anleitung“.</p>` : (acc >= 90 ? '<p class="tip">Stark! Du hast das Thema richtig drauf.</p>' : '');
    screen.className = 'scr-final';
    screen.innerHTML = `
      <div class="panel final">
        <h2>${won ? 'MISSION KOMPLETT' : 'ABRECHNUNG'}</h2>
        <div class="final-top">${Pixel.avatar(player.avatar, 64)}
          <div class="fwho"><div class="fname">${esc(player.name)} <small>${esc(player.klasse)}</small></div><div class="rank">Rang: <b>${rankFor(r.score)}</b></div></div>
          <div class="fscore">$${fmtCash(r.score)}${newBest ? '<span class="nb">NEUER REKORD!</span>' : ''}</div></div>
        <div class="fstats">
          <div><b>${acc}%</b><span>Trefferquote</span></div><div><b>${missions}/6</b><span>Aufträge</span></div>
          <div><b>${r.maxCombo}</b><span>Beste Combo</span></div><div><b>${fmtTime(dur)}</b><span>Zeit</span></div></div>
        <h3>Deine Themen</h3>
        <div class="topics">${topicRows || '<p class="dim">Noch keine Aufgaben gelöst.</p>'}</div>
        ${tip}
        <div class="submit" id="submitMsg">Wird in die Rangliste eingetragen …</div>
        <div class="row"><button class="btn ghost" id="menuBtn">Menü</button><button class="btn cyan" id="boardBtn">★ Rangliste</button><button class="btn big" id="againBtn">Nochmal ▶</button></div>
      </div>`;
    $('#menuBtn').onclick = () => { SFX.click(); title(); };
    $('#boardBtn').onclick = () => { SFX.click(); board(); };
    $('#againBtn').onclick = () => { SFX.click(); newRun(); showMap(); };
    let msg;
    try {
      const res = await Board.submit(entry);
      if (res.offline) msg = 'Gespeichert (offline – nur auf diesem Gerät).';
      else {
        const rows = await Board.list({ klasse: player.klasse });
        const pos = rows.findIndex(x => String(x.name).toLowerCase() === player.name.toLowerCase()) + 1;
        msg = pos ? `Eingetragen! Dein Bestwert steht auf <b>Platz ${pos}</b> in ${esc(player.klasse)}.` : 'Eingetragen!';
      }
    } catch (e) { msg = 'Rangliste gerade nicht erreichbar – Ergebnis nur lokal gespeichert.'; }
    const sm = $('#submitMsg'); if (sm) sm.innerHTML = msg;
  }

  /* ---------- Rangliste ---------- */
  let boardToken = 0;
  async function board(scope, period) {
    clearScreen();
    if (!run) renderHud();
    City.focus(-1);
    scope = scope || store.get('boardScope', player.klasse ? 'klasse' : 'all');
    period = period || store.get('boardPeriod', 'all');
    if (!player.klasse) scope = 'all';
    store.set('boardScope', scope); store.set('boardPeriod', period);
    screen.className = 'scr-board';
    const btn = (attr, val, label, cur) => `<button data-${attr}="${val}" class="${cur === val ? 'on' : ''}">${label}</button>`;
    screen.innerHTML = `
      <div class="panel board">
        <h2>★ RANGLISTE</h2>
        <div class="tabs">
          <div class="seg">${player.klasse ? btn('scope', 'klasse', esc(player.klasse), scope) : ''}${btn('scope', 'all', 'Alle', scope)}</div>
          <div class="seg">${btn('period', 'day', 'Heute', period)}${btn('period', 'week', '7 Tage', period)}${btn('period', 'all', 'Immer', period)}</div>
        </div>
        <div id="bBody" class="bbody"><div class="loading">Lade …</div></div>
        <div class="row"><button class="btn ghost" data-go="title">◀ Menü</button><button class="btn big" id="playBtn">Spielen ▶</button></div>
      </div>`;
    bindGo();
    $$('[data-scope]').forEach(b => { b.onclick = () => { SFX.click(); board(b.dataset.scope, period); }; });
    $$('[data-period]').forEach(b => { b.onclick = () => { SFX.click(); board(scope, b.dataset.period); }; });
    $('#playBtn').onclick = () => { SFX.click(); if (player.name) { newRun(); if (storySeen) showMap(); else story(); } else setup(); };
    const my = ++boardToken;
    let since = null;
    if (period === 'day') { const d = new Date(); d.setHours(0, 0, 0, 0); since = d.toISOString(); }
    if (period === 'week') since = new Date(Date.now() - 7 * 864e5).toISOString();
    try {
      const rows = await Board.list({ klasse: scope === 'klasse' ? player.klasse : '', since });
      if (my !== boardToken) return;
      const body = $('#bBody'); if (!body) return;
      body.innerHTML = rows.length ? `<ol class="lb">${rows.slice(0, 50).map((x, i) => {
        const me = String(x.name).toLowerCase() === player.name.toLowerCase() && x.klasse === player.klasse;
        return `<li class="${i < 3 ? 'top' + (i + 1) : ''} ${me ? 'me' : ''}"><span class="pos">${i + 1}</span>${Pixel.avatar(x.avatar, 32)}
          <span class="nm">${esc(x.name)}<small>${esc(x.klasse)} · ${x.missions}/6 · ${x.accuracy}%</small></span><span class="sc">$${fmtCash(x.score)}</span></li>`;
      }).join('')}</ol>` : '<div class="empty">Noch keine Einträge. Hol dir Platz 1!</div>';
    } catch (e) {
      if (my !== boardToken) return;
      const body = $('#bBody'); if (body) body.innerHTML = '<div class="empty">Rangliste gerade nicht erreichbar.</div>';
    }
  }

  /* ---------- Anleitung ---------- */
  function help() {
    clearScreen(); City.focus(-1);
    screen.className = 'scr-help';
    const s = sub;
    screen.innerHTML = `
      <div class="panel help">
        <h2>? SO LÄUFT'S</h2>
        <ul class="rules">
          <li>${Pixel.svg('fuse', 30)} Du hast <b>3 Sicherungen</b>. Jeder Fehler brennt eine durch. Alle weg = <b>BLACKOUT</b>.</li>
          <li><b>Combo:</b> 3 richtige Antworten in Folge = x2, 6 = x3, 10 = x4 auf deine Kohle.</li>
          <li><b>Speed-Bonus:</b> Je schneller du antwortest, desto mehr $.</li>
          <li><b>Fehlerfrei</b> durch einen Auftrag = Bonus + Ersatzsicherung.</li>
          <li>Kommazahlen mit Komma oder Punkt: <code>0,5</code> oder <code>0.5</code> – die Einheit steht schon da.</li>
          <li>Ein Taschenrechner ist eingebaut (du darfst auch deinen eigenen nehmen).</li>
          <li>Blitzrunde: Pfeiltasten ← → oder die Buttons. Am Handy kannst du auch wischen.</li>
        </ul>
        <h3>Merkzettel</h3>
        <div class="table-wrap"><table class="merk">
          <tr><th></th><th>Reihenschaltung</th><th>Parallelschaltung</th></tr>
          <tr><td>Strom</td><td>${s('I = I_1 = I_2')}<br><small>überall gleich</small></td><td>${s('I = I_1 + I_2')}<br><small>Knotenregel</small></td></tr>
          <tr><td>Spannung</td><td>${s('U = U_1 + U_2')}<br><small>Maschenregel</small></td><td>${s('U = U_1 = U_2')}<br><small>überall gleich</small></td></tr>
          <tr><td>Widerstand</td><td>${s('R_ges = R_1 + R_2')}</td><td>${s('1/R_ges = 1/R_1 + 1/R_2')}<br><small>bei zwei: ${s('R_ges = (R_1 · R_2) / (R_1 + R_2)')}</small></td></tr>
          <tr><td>${s('R_ges')} ist …</td><td>größer als der größte Einzelwiderstand</td><td>kleiner als der kleinste Einzelwiderstand</td></tr>
          <tr><td>Lampe kaputt</td><td>alle aus</td><td>die anderen leuchten weiter</td></tr>
          <tr><td>Messen</td><td colspan="2">Amperemeter <b>in Reihe</b> · Voltmeter <b>parallel</b> · ohmsches Gesetz: <b>U = R · I</b></td></tr>
        </table></div>
        <div class="row"><button class="btn ghost" data-go="title">◀ Menü</button><button class="btn big" data-go="setup">Spielen ▶</button></div>
      </div>`;
    bindGo();
  }

  /* ---------- Start ---------- */
  document.addEventListener('keydown', e => { if (keyFn) keyFn(e); });
  document.addEventListener('pointerdown', () => SFX.unlock(), { once: true });
  title();
})();
