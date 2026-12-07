/* Kabeltunnel-Rennen: 3 Spuren, Antwort-Tore, Blitze sammeln, Funken ausweichen */
window.Race = (() => {
  const T = Tasks, rnd = T.rnd, fmt = T.fmt;
  const W = 320, H = 180, HOR = 62, BOT = 180, D0 = 60, FAR = 900, KART_D = 12;
  const LANE_COL = ['#ff3d9a', '#ffd23d', '#3df2ff'];

  /* ---------- Fragen mit kurzen Antworten ---------- */
  function question() {
    const kind = rnd.pick(['rs', 'rp', 'rp', 'ohmI', 'ohmU', 'rpn', 'knoten', 'con', 'con', 'con']);
    const mk = (q, right, wrongs, topic, id, ex) => ({ q, ans: rnd.shuffle([{ t: right, ok: true }, ...wrongs.slice(0, 2).map(w => ({ t: w, ok: false }))]), topic, id, ex });
    if (kind === 'rs') {
      const [a, b] = rnd.sample([10, 20, 30, 40, 50, 60, 100], 2);
      return mk(`Reihe: R_1 = ${a} Ω, R_2 = ${b} Ω → R_ges?`, `${a + b} Ω`, [`${Math.abs(a - b) || a * 2 + 5} Ω`, `${a * b} Ω`], 'reihe', 'race_rs', `${a} + ${b} = ${a + b} Ω`);
    }
    if (kind === 'rp') {
      let [a, b, g] = rnd.pick(T.PAIRS.filter(p => p[1] <= 120 && p[0] !== p[1]));
      return mk(`Parallel: ${a} Ω und ${b} Ω → R_ges?`, `${g} Ω`, [`${a + b} Ω`, `${Math.round((a + b) / 2)} Ω`], 'parallel', 'race_rp', `(${a}·${b})/(${a}+${b}) = ${g} Ω`);
    }
    if (kind === 'rpn') {
      const n = rnd.pick([2, 3, 4]), R = rnd.pick([12, 24, 60, 120]);
      return mk(`${n} × ${R} Ω parallel → R_ges?`, `${R / n} Ω`, [`${R * n} Ω`, `${R} Ω`], 'parallel', 'race_rpn', `${R} Ω / ${n} = ${R / n} Ω`);
    }
    if (kind === 'ohmI') {
      const R = rnd.pick([4, 6, 10, 12, 20]), I = rnd.pick([0.5, 1, 2, 3]), U = R * I;
      return mk(`U = ${fmt(U)} V, R = ${R} Ω → I?`, `${fmt(I)} A`, [`${fmt(U * R)} A`, `${fmt(R / U)} A`], 'ohm', 'race_ohmI', `I = U / R = ${fmt(I)} A`);
    }
    if (kind === 'ohmU') {
      const R = rnd.pick([5, 10, 20, 50]), I = rnd.pick([0.2, 0.5, 2]);
      return mk(`R = ${R} Ω, I = ${fmt(I)} A → U?`, `${fmt(R * I)} V`, [`${fmt(R / I)} V`, `${fmt(R + I)} V`], 'ohm', 'race_ohmU', `U = R · I = ${fmt(R * I)} V`);
    }
    if (kind === 'knoten') {
      const [a, b] = rnd.sample([0.2, 0.3, 0.5, 0.8, 1, 1.5], 2);
      return mk(`Parallel: I_1 = ${fmt(a)} A, I_2 = ${fmt(b)} A → I?`, `${fmt(a + b)} A`, [`${fmt(Math.abs(a - b))} A`, `${fmt(Math.max(a, b))} A`], 'parallel', 'race_knoten', `Knotenregel: I = I_1 + I_2`);
    }
    const C = [
      ['Reihe: Der Strom ist …', 'überall gleich', ['geteilt', 'null'], 'reihe', 'race_c1', 'Nur ein Stromweg → gleicher Strom.'],
      ['Parallel: Die Spannung ist …', 'überall gleich', ['geteilt', 'doppelt'], 'parallel', 'race_c2', 'Jeder Zweig hängt direkt an der Quelle.'],
      ['Amperemeter schaltet man …', 'in Reihe', ['parallel', 'egal'], 'mess', 'race_c3', 'Strom muss durchs Messgerät fließen.'],
      ['Voltmeter schaltet man …', 'parallel', ['in Reihe', 'egal'], 'mess', 'race_c4', 'Spannung misst man zwischen zwei Punkten.'],
      ['Mehr R parallel → R_ges …', 'sinkt', ['steigt', 'bleibt'], 'parallel', 'race_c5', 'Mehr Stromwege → kleinerer Widerstand.'],
      ['Mehr R in Reihe → Strom …', 'sinkt', ['steigt', 'bleibt'], 'reihe', 'race_c6', 'R_ges steigt → I sinkt.'],
      ['Reihe: eine Lampe kaputt →', 'alle aus', ['Rest an', 'heller'], 'reihe', 'race_c7', 'Der einzige Stromweg ist unterbrochen.'],
      ['Parallel: eine Lampe kaputt →', 'Rest an', ['alle aus', 'dunkler'], 'parallel', 'race_c8', 'Die anderen Zweige bleiben geschlossen.'],
      ['Reihe: Spannungen …', 'addieren sich', ['gleich', 'null'], 'reihe', 'race_c9', 'Maschenregel: U = U_1 + U_2.']
    ];
    const c = rnd.pick(C);
    return mk(c[0], c[1], c[2], c[3], c[4], c[5]);
  }

  function start(host, api) {
    const NG = 8, SPACING = 700, FIRST = 520;
    const gates = Array.from({ length: NG }, (_, k) => {
      const q = question();
      return { pos: FIRST + k * SPACING, q, lane: q.ans.findIndex(a => a.ok), done: false };
    });
    const FINISH = FIRST + NG * SPACING - 200;
    const items = [];
    gates.forEach(g => {
      [170, 340, 520].forEach((off, i) => {
        const pos = g.pos + off;
        if (pos > FINISH - 60) return;
        const lane = rnd.int(0, 2);
        if (i === 1 && Math.random() < 0.75) {
          const sl = (lane + rnd.int(1, 2)) % 3;
          items.push({ type: 'spark', pos: pos + 40, lane: sl });
        }
        items.push({ type: 'bolt', pos, lane });
      });
    });

    host.innerHTML = `
      <div class="race-wrap">
        <div class="race-q"><div class="rq-top"><span class="rq-label" id="rqLabel">TOR 1/${NG}</span><span class="rq-text" id="rqText"></span></div>
          <div class="rq-ans"><span class="lane-a l0" id="ra0"></span><span class="lane-a l1" id="ra1"></span><span class="lane-a l2" id="ra2"></span></div></div>
        <div class="race-stage" id="rStage"><canvas id="raceCv" width="${W}" height="${H}"></canvas>
          <div class="race-count" id="raceCount"></div><div class="race-toast" id="raceToast"></div></div>
        <div class="race-hud"><span id="rSpeed">0 km/h</span><span id="rBolts">⚡ 0</span><span class="rprog"><i id="rProg"></i></span></div>
        <div class="race-ctrl"><button class="btn big" id="rL" aria-label="Spur nach links">◀ LINKS</button><button class="btn big cyan" id="rR" aria-label="Spur nach rechts">RECHTS ▶</button></div>
      </div>`;
    const cv = host.querySelector('#raceCv'), ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = false;
    const $ = s => host.querySelector(s);
    let traveled = 0, v = 0, lane = 1, px = 1, running = false, finished = false, raf = 0, last = 0;
    let bolts = 0, right = 0, wrong = 0, shakeT = 0, boostT = 0, flashT = 0, flashC = '';
    let gi = 0, toastT = 0;
    const t0 = performance.now();
    const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const sc = d => D0 / (D0 + Math.max(0, d));
    const yAt = d => HOR + (BOT - HOR) * sc(d);
    const laneX = (l, s) => 160 + (l - 1) * 0.667 * 170 * s;

    function showQ() {
      const g = gates[gi];
      if (!g) { $('#rqLabel').textContent = 'ZIEL'; $('#rqText').innerHTML = 'Gib Gas bis zur Ziellinie!'; ['#ra0', '#ra1', '#ra2'].forEach(s => { $(s).textContent = ''; }); return; }
      $('#rqLabel').textContent = `TOR ${gi + 1}/${NG}`;
      $('#rqText').innerHTML = T.sub(escapeHtml(g.q.q));
      g.q.ans.forEach((a, i) => { $('#ra' + i).innerHTML = T.sub(escapeHtml(a.t)); });
    }
    function toast(html, cls) { const el = $('#raceToast'); el.className = 'race-toast show ' + cls; el.innerHTML = html; toastT = performance.now() + 1600; }
    function steer(dir) { if (!running) return; lane = Math.max(0, Math.min(2, lane + dir)); SFX.raw.tone(500 + lane * 120, 0.04, 'square', 0.15); }

    $('#rL').onclick = () => steer(-1);
    $('#rR').onclick = () => steer(1);
    let tx = null;
    $('#rStage').addEventListener('touchstart', e => { tx = e.touches[0].clientX; }, { passive: true });
    $('#rStage').addEventListener('touchend', e => {
      if (tx === null) return;
      const dx = e.changedTouches[0].clientX - tx; tx = null;
      if (Math.abs(dx) > 30) steer(dx < 0 ? -1 : 1);
    });
    $('#rStage').addEventListener('click', e => {
      const r = cv.getBoundingClientRect();
      steer(e.clientX - r.left < r.width / 2 ? -1 : 1);
    });
    api.setKeys(e => {
      if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); steer(-1); }
      if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); steer(1); }
    });

    const passed = (obj, before, after) => before < obj.pos - KART_D && after >= obj.pos - KART_D;

    function update(dt) {
      const base = 92;
      if (running) {
        if (v < base) v = Math.min(base, v + 30 * dt);
        else if (v > base) v = Math.max(base, v - 10 * dt);
      }
      px += (lane - px) * Math.min(1, dt * 12);
      const before = traveled;
      traveled += v * dt;
      const pl = Math.round(px);
      gates.forEach((g, k) => {
        if (g.done || !passed(g, before, traveled)) return;
        g.done = true; gi = k + 1;
        if (pl === g.lane) {
          right++; v = Math.min(165, v + 38); boostT = 1.2;
          const pts = api.addScore(150);
          api.record(g.q.topic, true, g.q.id);
          SFX.good(); flashC = 'rgba(61,255,139,.25)'; flashT = 0.25;
          toast(`TURBO! +${pts}`, 'good');
        } else {
          wrong++; v = 32; shakeT = 0.5;
          api.record(g.q.topic, false, g.q.id);
          api.penalty(5, 'Falsches Tor');
          SFX.bad(); flashC = 'rgba(255,61,79,.35)'; flashT = 0.35;
          toast(`CRASH! Richtig: <b>${T.sub(escapeHtml(g.q.ans[g.lane].t))}</b><small>${T.sub(escapeHtml(g.q.ex))}</small>`, 'bad');
        }
        showQ();
      });
      items.forEach(it => {
        if (it.done || !passed(it, before, traveled)) return;
        it.done = true;
        if (pl !== it.lane) return;
        if (it.type === 'bolt') { bolts++; api.addScore(25, true); SFX.raw.tone(1320, 0.05, 'square', 0.2); SFX.raw.tone(1760, 0.08, 'square', 0.2, 0.05); }
        else { v = Math.min(v, 40); shakeT = 0.4; SFX.zap(); flashC = 'rgba(255,210,61,.3)'; flashT = 0.3; api.penalty(3, 'Funken'); }
      });
      if (!finished && traveled >= FINISH) {
        finished = true; running = false;
        SFX.mission();
        toast('ZIEL!', 'good');
        setTimeout(() => api.onDone({ bolts, right, wrong, time: Math.round((performance.now() - t0) / 1000) }), 1400);
      }
      if (finished) v = Math.max(0, v - 60 * dt);
      shakeT = Math.max(0, shakeT - dt); boostT = Math.max(0, boostT - dt); flashT = Math.max(0, flashT - dt);
    }

    function draw(t) {
      ctx.save();
      if (shakeT > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 6);
      R(-10, -10, W + 20, H + 20, '#05060f');
      for (let y = HOR; y < BOT; y++) {
        const s = (y - HOR + 0.5) / (BOT - HOR), d = D0 / s - D0, hw = 170 * s;
        const band = Math.floor((traveled + d) / 40) % 2;
        R(0, y, W, 1, band ? '#0b0d1e' : '#0e1124');
        R(160 - hw, y, hw * 2, 1, band ? '#151935' : '#1b2042');
        if (band) { R(160 - hw / 3, y, 1, 1, '#3a4170'); R(160 + hw / 3, y, 1, 1, '#3a4170'); }
        R(160 - hw - 1, y, 2, 1, '#ff3d9a'); R(160 + hw - 1, y, 2, 1, '#3df2ff');
      }
      const ringStart = Math.ceil(traveled / 60) * 60;
      for (let p = ringStart + FAR - (FAR % 60); p >= ringStart; p -= 60) {
        const d = p - traveled; if (d <= 0 || d > FAR) continue;
        const s = sc(d), y = yAt(d), hw = 170 * s * 1.25, h = 170 * s * 1.45;
        ctx.globalAlpha = Math.min(1, 0.25 + s * 1.2);
        R(160 - hw, y - h, hw * 2, Math.max(1, 2 * s), '#2a2f66');
        R(160 - hw, y - h, Math.max(1, 2 * s), h, '#2a2f66'); R(160 + hw, y - h, Math.max(1, 2 * s), h, '#2a2f66');
        R(160 - 3 * s, y - h + 2 * s, 6 * s, 2 * s, (Math.floor(p / 60) % 3 === 0) ? '#ffd23d' : '#3df2ff');
        ctx.globalAlpha = 1;
      }
      const objs = [];
      gates.forEach(g => { const d = g.pos - traveled; if (d > -5 && d < FAR) objs.push({ d, g }); });
      items.forEach(it => { const d = it.pos - traveled; if (!it.done && d > 0 && d < FAR) objs.push({ d, it }); });
      const fd = FINISH - traveled; if (fd > -5 && fd < FAR) objs.push({ d: fd, finish: true });
      objs.sort((a, b) => b.d - a.d);
      objs.forEach(o => {
        const s = sc(o.d), y = yAt(o.d), hw = 170 * s;
        if (o.finish) {
          for (let i = 0; i < 12; i++) R(160 - hw + i * hw / 6, y - 3 * s, hw / 6, 3 * s, i % 2 ? '#ffffff' : '#111111');
          R(160 - hw, y - hw * 0.9, 2 * s, hw * 0.9, '#ffffff'); R(160 + hw - 2 * s, y - hw * 0.9, 2 * s, hw * 0.9, '#ffffff');
          return;
        }
        if (o.g) {
          const g = o.g, top = y - hw * 0.62;
          R(160 - hw, top - 3 * s, hw * 2, 3 * s, '#3a4170');
          R(160 - hw, top, 2 * s, hw * 0.62, '#3a4170'); R(160 + hw - 2 * s, top, 2 * s, hw * 0.62, '#3a4170');
          for (let i = 0; i < 3; i++) {
            const cx = laneX(i, s), pw = hw * 0.5, ph = hw * 0.34;
            ctx.globalAlpha = g.done ? 0.35 : 0.9;
            R(cx - pw / 2, top + 2 * s, pw, ph, LANE_COL[i]);
            R(cx - pw / 2 + 2 * s, top + 4 * s, pw - 4 * s, ph - 4 * s, '#0b0d1e');
            R(cx - pw / 4, top + ph * 0.45, pw / 2, Math.max(1, 3 * s), LANE_COL[i]);
            ctx.globalAlpha = 1;
          }
          return;
        }
        const it = o.it, cx = laneX(it.lane, s);
        if (it.type === 'bolt') {
          const k = Math.max(1, 3 * s), bob = Math.sin(t / 120 + it.pos) * 2 * s;
          R(cx, y - 14 * k / 3 + bob - 6 * k, k * 2, k * 2, '#ffd23d'); R(cx - k, y - 14 * k / 3 + bob - 4 * k, k * 2, k * 2, '#ffd23d');
          R(cx - k * 2, y - 14 * k / 3 + bob - 2 * k, k * 3, k, '#ffd23d'); R(cx - k, y - 14 * k / 3 + bob - k, k * 2, k * 2, '#fff6c0');
        } else {
          const bw = hw * 0.5, bh = hw * 0.14;
          for (let i = 0; i < 6; i++) R(cx - bw / 2 + i * bw / 6, y - bh, bw / 6, bh, i % 2 ? '#111111' : '#ffd23d');
          for (let i = 0; i < 10; i++) R(cx + (Math.random() - 0.5) * bw, y - bh - Math.random() * hw * 0.35, Math.max(1, 2 * s), Math.max(1, 2 * s), Math.random() < 0.5 ? '#ffffff' : '#ff3d4f');
        }
      });
      const ks = sc(KART_D), ky = yAt(KART_D), kx = 160 + (px - 1) * 0.667 * 170 * ks;
      if (boostT > 0 || (running && v > 100)) for (let i = 0; i < 3; i++) R(kx - 4 + i * 3, ky + 1, 2, 3 + Math.random() * 6, i === 1 ? '#ffffff' : '#ffd23d');
      R(kx - 22, ky - 6, 9, 8, '#111111'); R(kx + 13, ky - 6, 9, 8, '#111111');
      R(kx - 18, ky - 14, 36, 10, '#ff3d9a'); R(kx - 14, ky - 18, 28, 4, '#c2176e');
      R(kx - 7, ky - 26, 14, 10, '#3dff8b'); R(kx - 5, ky - 22, 10, 4, '#3df2ff');
      R(kx - 16, ky - 12, 4, 2, '#ff3d4f'); R(kx + 12, ky - 12, 4, 2, '#ff3d4f');
      ctx.restore();
      if (flashT > 0) { ctx.fillStyle = flashC; ctx.fillRect(0, 0, W, H); }
      if (performance.now() > toastT) { const el = $('#raceToast'); if (el) el.className = 'race-toast'; }
      const sp = $('#rSpeed'); if (sp) sp.textContent = Math.round(v * 0.8) + ' km/h';
      const bo = $('#rBolts'); if (bo) bo.textContent = '⚡ ' + bolts;
      const pr = $('#rProg'); if (pr) pr.style.width = Math.min(100, traveled / FINISH * 100) + '%';
    }

    function loop(now) {
      raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      update(dt); draw(now);
    }
    showQ();
    raf = requestAnimationFrame(loop);
    let n = 3;
    const cEl = $('#raceCount');
    const tick = () => {
      if (n === 0) { cEl.textContent = 'GO!'; SFX.combo(3); running = true; v = 40; setTimeout(() => { cEl.textContent = ''; }, 600); return; }
      cEl.textContent = n; SFX.tick(); n--; api.later(tick, 700);
    };
    tick();
    return () => cancelAnimationFrame(raf);
  }

  function escapeHtml(s) { return String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  return { start, question };
})();
