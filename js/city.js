/* Pixel-Skyline im Hintergrund: Bezirke gehen an, wenn Aufträge erledigt sind */
window.City = (() => {
  const cvs = document.getElementById('city');
  const ctx = cvs.getContext('2d');
  const N = 6;
  const WIN = ['#ffd23d', '#fff1b8', '#7fe8ff'];
  let W = 320, H = 200, ground = 190, hMax = 100, lineY = 60;
  let buildings = [], stars = [], cars = [], sparks = [];
  const lit = Array(N).fill(false), litAt = Array(N).fill(-1e9);
  let focus = -1, mode = 'normal', last = 0, raf = 0;

  function rng(seed) { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }

  function layout() {
    const aspect = Math.max(0.3, innerWidth / Math.max(1, innerHeight));
    W = Math.max(220, Math.min(420, Math.round(200 * aspect)));
    H = Math.round(W / aspect);
    cvs.width = W; cvs.height = H;
    ground = H - 10;
    hMax = Math.min(96, Math.round(H * 0.42));
    lineY = ground - hMax - 14;
    const r = rng(1337);
    buildings = [];
    const seg = W / N;
    for (let d = 0; d < N; d++) {
      let x = Math.round(d * seg) + 1;
      const end = Math.round((d + 1) * seg) - 1;
      if (d === N - 1) { buildings.push({ type: 'plant', x, w: end - x, d }); continue; }
      while (x < end - 6) {
        const w = Math.min(end - x, 10 + Math.floor(r() * 15));
        const h = Math.floor(26 + r() * (hMax - 26));
        const wins = [];
        for (let wy = ground - h + 4; wy < ground - 4; wy += 4)
          for (let wx = x + 2; wx < x + w - 2; wx += 3)
            wins.push({ x: wx, y: wy, on: r() < 0.62, c: r() < 0.12 ? 2 : (r() < 0.25 ? 1 : 0) });
        buildings.push({
          type: 'b', x, w, h, d, wins, antenna: r() < 0.3,
          sign: r() < 0.4 ? { c: r() < 0.5 ? '#ff3d9a' : '#3df2ff', w: Math.max(4, Math.floor(w * 0.6)) } : null
        });
        x += w + 1 + Math.floor(r() * 2);
      }
    }
    stars = Array.from({ length: Math.round(W * H / 500) }, () => ({ x: r() * W, y: r() * (lineY - 4), p: r() * 6.28, b: 0.3 + r() }));
    cars = Array.from({ length: Math.max(3, Math.round(W / 55)) }, () => ({ x: r() * W, v: (r() < 0.5 ? -1 : 1) * (10 + r() * 16), c: Math.floor(r() * 4) }));
  }

  function pline(x0, y0, x1, y1) {
    x0 |= 0; y0 |= 0; x1 |= 0; y1 |= 0;
    const dx = Math.abs(x1 - x0), sx = x0 < x1 ? 1 : -1, dy = -Math.abs(y1 - y0), sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (let i = 0; i < 2000; i++) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  const isLit = d => mode !== 'blackout' && (lit[d] || mode === 'party');

  function drawLines(t) {
    const seg = W / N;
    for (let d = 0; d < N; d++) {
      const x0 = Math.round(d * seg), x1 = Math.round((d + 1) * seg);
      ctx.fillStyle = '#1d2147';
      ctx.fillRect(x0, lineY - 2, 1, ground - lineY + 2);
      const on = isLit(d);
      const len = x1 - x0;
      for (let x = x0; x < x1; x++) {
        const u = (x - x0) / len - 0.5;
        const y = Math.round(lineY + 5 * (1 - 4 * u * u));
        ctx.fillStyle = on ? '#2a8fa0' : '#23284f';
        ctx.fillRect(x, y, 1, 1);
        if (on) {
          const k = ((x1 - x) + t / 25) % 14;
          if (k < 1.2) { ctx.fillStyle = '#bff9ff'; ctx.fillRect(x, y, 1, 1); }
        }
      }
    }
  }

  function drawBuilding(b, t) {
    const on = isLit(b.d), since = t - litAt[b.d];
    ctx.fillStyle = on ? '#1c2048' : '#10122a';
    ctx.fillRect(b.x, ground - b.h, b.w, b.h);
    ctx.fillStyle = on ? '#2c3270' : '#171a38';
    ctx.fillRect(b.x, ground - b.h, b.w, 1);
    for (const w of b.wins) {
      let wo = on && w.on;
      if (wo && since < 1600) wo = Math.random() < since / 1600;
      ctx.fillStyle = wo ? WIN[w.c] : '#0a0c1f';
      ctx.fillRect(w.x, w.y, 2, 2);
    }
    if (b.sign && on && Math.sin(t / 170 + b.x) > -0.9) {
      ctx.globalAlpha = 0.3; ctx.fillStyle = b.sign.c;
      ctx.fillRect(b.x, ground - b.h - 5, b.sign.w + 2, 4);
      ctx.globalAlpha = 1;
      ctx.fillRect(b.x + 1, ground - b.h - 4, b.sign.w, 2);
    }
    if (b.antenna) {
      const ax = b.x + Math.floor(b.w / 2);
      ctx.fillStyle = '#2a2f66'; ctx.fillRect(ax, ground - b.h - 6, 1, 6);
      if (on && Math.floor(t / 600) % 2) { ctx.fillStyle = '#ff3d4f'; ctx.fillRect(ax, ground - b.h - 7, 1, 1); }
    }
  }

  function drawPlant(b, t) {
    const on = isLit(b.d);
    const cx = b.x + Math.floor(b.w * 0.62), top = lineY - 8;
    ctx.fillStyle = on ? '#6a73b8' : '#2b3060';
    pline(cx - 9, ground, cx - 2, top); pline(cx + 9, ground, cx + 2, top);
    for (let y = top + 6; y < ground; y += 7) {
      const s = Math.round(2 + (y - top) * 7 / (ground - top));
      pline(cx - s, y, cx + s, y + 6 < ground ? y + 6 : y); pline(cx + s, y, cx - s, y + 6 < ground ? y + 6 : y);
    }
    ctx.fillRect(cx - 9, top + 6, 19, 1); ctx.fillRect(cx - 6, top + 12, 13, 1);
    // Isolatoren
    ctx.fillStyle = on ? '#7ff3ff' : '#3a406e';
    [[cx - 9, top + 7], [cx + 9, top + 7], [cx - 6, top + 13], [cx + 6, top + 13]].forEach(([x, y]) => ctx.fillRect(x, y, 1, 2));
    if (on && Math.floor(t / 500) % 2) { ctx.fillStyle = '#ff3d4f'; ctx.fillRect(cx, top - 1, 1, 1); }
    // Trafohaus
    const hw = Math.max(12, Math.floor(b.w * 0.42)), hh = 18, hx = b.x + 1;
    ctx.fillStyle = on ? '#22285a' : '#12142e'; ctx.fillRect(hx, ground - hh, hw, hh);
    for (let x = 0; x < hw; x += 2) { ctx.fillStyle = (x / 2) % 2 ? '#111' : (on ? '#ffd23d' : '#5c5020'); ctx.fillRect(hx + x, ground - hh, 2, 2); }
    ctx.fillStyle = on ? '#ffd23d' : '#0a0c1f'; ctx.fillRect(hx + 3, ground - 10, 2, 2); ctx.fillRect(hx + hw - 5, ground - 10, 2, 2);
    // Blitz-Schild
    ctx.fillStyle = on ? '#ffd23d' : '#3d3a20';
    ctx.fillRect(hx + Math.floor(hw / 2), ground - 14, 1, 3); ctx.fillRect(hx + Math.floor(hw / 2) - 1, ground - 12, 2, 1); ctx.fillRect(hx + Math.floor(hw / 2) - 1, ground - 11, 1, 3);
    if (on && Math.random() < 0.05) sparks.push({ x: cx + (Math.random() < 0.5 ? -9 : 9), y: top + 7, vx: (Math.random() - 0.5) * 30, vy: -10 - Math.random() * 20, life: 0.5, c: '#bff9ff' });
  }

  function drawStreet(dt) {
    ctx.fillStyle = '#0a0c1c'; ctx.fillRect(0, ground, W, H - ground);
    ctx.fillStyle = '#262b52';
    for (let x = 0; x < W; x += 8) ctx.fillRect(x, ground + 5, 4, 1);
    const seg = W / N;
    for (let d = 0; d < N - 1; d++) {
      const x = Math.round((d + 0.5) * seg);
      ctx.fillStyle = '#2a2f55'; ctx.fillRect(x, ground - 9, 1, 9);
      if (isLit(d)) {
        ctx.fillStyle = '#ffe58a'; ctx.fillRect(x - 1, ground - 10, 3, 1);
        ctx.globalAlpha = 0.12; ctx.fillRect(x - 4, ground - 9, 9, 9); ctx.globalAlpha = 1;
      }
    }
    const CC = ['#ff3d9a', '#3df2ff', '#ffd23d', '#e8ecff'];
    for (const c of cars) {
      c.x += c.v * dt;
      if (c.x > W + 8) c.x = -8; if (c.x < -8) c.x = W + 8;
      const y = c.v > 0 ? ground + 2 : ground + 7, x = Math.round(c.x);
      ctx.fillStyle = CC[c.c]; ctx.fillRect(x, y, 5, 2);
      ctx.fillStyle = '#fff6c0'; ctx.fillRect(c.v > 0 ? x + 5 : x - 1, y, 1, 1);
      ctx.fillStyle = '#ff3d4f'; ctx.fillRect(c.v > 0 ? x - 1 : x + 5, y + 1, 1, 1);
    }
  }

  function drawFocus(t) {
    if (focus < 0) return;
    const seg = W / N, cx = Math.round((focus + 0.5) * seg), y = Math.round(lineY - 16 + Math.sin(t / 200) * 2);
    ctx.fillStyle = '#ffd23d';
    [[-3, 0, 7], [-2, 1, 5], [-1, 2, 3], [0, 3, 1]].forEach(([dx, dy, w]) => ctx.fillRect(cx + dx, y + dy, w, 1));
    ctx.fillRect(cx - 1, y - 4, 3, 4);
  }

  function updateSparks(dt) {
    if (mode === 'party' && Math.random() < 0.06) {
      const x = W * (0.1 + Math.random() * 0.8), y = H * (0.12 + Math.random() * 0.3);
      const col = ['#ff3d9a', '#3df2ff', '#ffd23d', '#3dff8b', '#9b5cff'][Math.floor(Math.random() * 5)];
      for (let i = 0; i < 26; i++) {
        const a = Math.random() * 6.28, s = 10 + Math.random() * 28;
        sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1 + Math.random() * 0.6, c: col });
      }
    }
    sparks = sparks.filter(p => (p.life -= dt) > 0);
    for (const p of sparks) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 22 * dt;
      ctx.globalAlpha = Math.min(1, p.life * 1.5);
      ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1);
    }
    ctx.globalAlpha = 1;
  }

  function frame(t) {
    raf = requestAnimationFrame(frame);
    if (t - last < 33) return;
    const dt = Math.min(0.1, (t - last) / 1000); last = t;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#04050d'); g.addColorStop(0.65, '#0b0e27'); g.addColorStop(1, mode === 'blackout' ? '#1a0a14' : '#171b40');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      ctx.globalAlpha = 0.25 + 0.6 * Math.abs(Math.sin(t / 1000 * s.b + s.p));
      ctx.fillStyle = '#fff'; ctx.fillRect(Math.floor(s.x), Math.floor(s.y), 1, 1);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e9e6c9';
    const mx = Math.round(W * 0.84), my = Math.max(10, Math.round(lineY * 0.35));
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if (x * x + y * y <= 26) ctx.fillRect(mx + x, my + y, 1, 1);
    ctx.fillStyle = '#04050d';
    for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) if ((x - 3) * (x - 3) + (y + 1) * (y + 1) <= 18) ctx.fillRect(mx + x, my + y, 1, 1);
    drawLines(t);
    for (const b of buildings) (b.type === 'plant' ? drawPlant(b, t) : drawBuilding(b, t));
    drawStreet(dt);
    drawFocus(t);
    updateSparks(dt);
  }

  layout();
  addEventListener('resize', () => { clearTimeout(layout.t); layout.t = setTimeout(layout, 150); });
  raf = requestAnimationFrame(frame);

  return {
    setLit(n) { for (let i = 0; i < N; i++) { lit[i] = i < n; litAt[i] = -1e9; } },
    light(i) { lit[i] = true; litAt[i] = performance.now(); },
    focus(i) { focus = i; },
    mode(m) { mode = m; if (m !== 'blackout') { const now = performance.now(); for (let i = 0; i < N; i++) if (lit[i] || m === 'party') litAt[i] = now; } },
    boom(i) {
      const seg = W / N, x = (i + 0.5) * seg, y = ground - 30;
      for (let k = 0; k < 30; k++) { const a = Math.random() * 6.28, s = 8 + Math.random() * 30; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 10, life: 0.8 + Math.random() * 0.5, c: Math.random() < 0.5 ? '#ffd23d' : '#3df2ff' }); }
    }
  };
})();
