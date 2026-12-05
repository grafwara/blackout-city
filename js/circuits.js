/* Schaltplan-Zeichner: erzeugt SVG-Schaltpläne (DIN-Symbole) */
window.Circ = (() => {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // "R_1 = 20 Ω" -> Text mit tiefgestellter 1
  function t(str) {
    return esc(str).replace(/([RUIL])_(ges|\d+)/g,
      (m, a, b) => `${a}<tspan dy="5" font-size="13">${b}</tspan><tspan dy="-5">​</tspan>`);
  }

  const W = (x1, y1, x2, y2) => `<line class="w" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const dot = (x, y) => `<circle class="dot" cx="${x}" cy="${y}" r="4"/>`;
  const label = (x, y, str, anchor = 'middle', cls = 'lbl') =>
    `<text class="${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${t(str)}</text>`;

  // zweizeilig: "R_1 = 20 Ω" -> "R1" / "20 Ω"
  function label2(x, y, str, anchor = 'middle') {
    const p = String(str).split(' = ');
    if (p.length < 2) return label(x, y, str, anchor);
    return label(x, y, p[0], anchor, 'lbl name') + label(x, y + 18, p.slice(1).join(' = '), anchor, 'lbl val');
  }

  function meter(cx, cy, type) {
    return `<g class="meter m${type}"><circle cx="${cx}" cy="${cy}" r="13"/><text x="${cx}" y="${cy + 6}" text-anchor="middle">${type}</text></g>`;
  }

  function source(x, cy) {
    return `<g class="src"><line class="plus" x1="${x - 17}" y1="${cy - 5}" x2="${x + 17}" y2="${cy - 5}"/>` +
      `<line class="minus" x1="${x - 8}" y1="${cy + 5}" x2="${x + 8}" y2="${cy + 5}"/></g>`;
  }

  // Bauteil: {id, kind:'R'|'L', lit, broken, sel, click, mark}
  function comp(c, cx, cy, vert) {
    const cls = ['cp', c.kind === 'L' ? 'lamp' : 'res', c.lit ? 'lit' : '', c.broken ? 'broken' : '',
      c.sel ? 'sel' : '', c.click ? 'click' : '', c.mark || ''].join(' ');
    const idAttr = c.id ? ` data-id="${c.id}"` : '';
    let inner = '';
    if (c.kind === 'L') {
      const r = 13, d = r * 0.7071;
      inner = `<circle class="body" cx="${cx}" cy="${cy}" r="${r}"/>` +
        `<line x1="${cx - d}" y1="${cy - d}" x2="${cx + d}" y2="${cy + d}"/>` +
        `<line x1="${cx - d}" y1="${cy + d}" x2="${cx + d}" y2="${cy - d}"/>`;
      if (c.broken) inner += `<path class="crack" d="M${cx - 18} ${cy - 20} l8 9 l-6 5 l10 13"/>`;
    } else {
      const w = vert ? 16 : 40, h = vert ? 40 : 16;
      inner = `<rect class="body" x="${cx - w / 2}" y="${cy - h / 2}" width="${w}" height="${h}"/>`;
    }
    if (c.click) inner = `<rect class="hit" x="${cx - 28}" y="${cy - 28}" width="56" height="56"/>` + inner;
    return `<g class="${cls}"${idAttr}>${inner}</g>`;
  }

  function wrap(s, w, h, o = {}) {
    return `<svg class="circ ${o.cls || ''}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(o.aria || 'Schaltplan')}">${s}</svg>`;
  }

  /* Reihenschaltung: Bauteile oben in einer Linie
     meter: 'A_main' | 'V_series' | 'V_<i>' (V parallel zu Bauteil i) | 'Apar_<i>' */
  function series(o) {
    const comps = o.comps, n = comps.length;
    const Wd = o.w || 400, H = o.h || 200;
    const L = 46, Rt = Wd - 30, T = 74, B = H - 26, mid = (T + B) / 2;
    let s = W(L, T, Rt, T) + W(Rt, T, Rt, B) + W(Rt, B, L, B) + W(L, T, L, mid - 5) + W(L, mid + 5, L, B);
    s += source(L, mid);
    if (o.U) s += label(L - 8, T - 16, o.U, 'start', 'lbl src-lbl');
    const xs = comps.map((c, i) => L + (Rt - L) * (i + 1) / (n + 1));
    const m = o.meter || '';
    const across = (i, type) => {
      const x = xs[i], a = x - 32, b = x + 32, y = T - 40;
      return W(a, T, a, y) + W(a, y, b, y) + W(b, y, b, T) + dot(a, T) + dot(b, T) + meter(x, y, type);
    };
    let mm;
    if ((mm = m.match(/^V_(\d)$/))) s += across(+mm[1], 'V');
    if ((mm = m.match(/^Apar_(\d)$/))) s += across(+mm[1], 'A');
    if (m === 'A_main') s += meter((L + Rt) / 2, B, 'A');
    if (m === 'V_series') s += meter((L + Rt) / 2, B, 'V');
    comps.forEach((c, i) => {
      s += comp(c, xs[i], T, false);
      if (c.label) s += label2(xs[i], T + 34, c.label);
    });
    return wrap(s, Wd, H, o);
  }

  /* Parallelschaltung: Zweige senkrecht
     meter: 'A_main' | 'V_main' | 'Abr_<i>' / 'Vbr_<i>' (im Zweig, in Reihe) | 'Aside_<i>' / 'Vside_<i>' (parallel zum Bauteil) */
  function parallel(o) {
    const comps = o.comps, n = comps.length;
    const Wd = o.w || 420, H = o.h || 230;
    const L = 46, T = 62, B = H - 26, mid = (T + B) / 2;
    const x0 = L + 96, x1 = Wd - 74;
    const xs = comps.map((c, i) => (n === 1 ? x0 : x0 + (x1 - x0) * i / (n - 1)));
    const last = xs[n - 1];
    let s = W(L, T, last, T) + W(L, B, last, B) + W(L, T, L, mid - 5) + W(L, mid + 5, L, B);
    s += source(L, mid);
    if (o.U) s += label(L - 8, T - 16, o.U, 'start', 'lbl src-lbl');
    xs.forEach((x, i) => { s += W(x, T, x, B); if (i < n - 1) s += dot(x, T) + dot(x, B); });
    const m = o.meter || '';
    let post = '', side = -1, mm;
    if (m === 'A_main') post += meter((L + x0) / 2, T, 'A');
    if (m === 'V_main') post += meter((L + x0) / 2, T, 'V');
    if ((mm = m.match(/^(A|V)br_(\d)$/))) post += meter(xs[+mm[2]], T + 26, mm[1]);
    if ((mm = m.match(/^(A|V)side_(\d)$/))) {
      side = +mm[2];
      const x = xs[side], a = mid - 34, b = mid + 34, xr = x + 36;
      post += W(x, a, xr, a) + W(xr, a, xr, b) + W(xr, b, x, b) + dot(x, a) + dot(x, b) + meter(xr, mid, mm[1]);
    }
    comps.forEach((c, i) => { s += comp(c, xs[i], mid, true); });
    s += post;
    comps.forEach((c, i) => {
      if (!c.label) return;
      const left = side === i;
      s += label2(left ? xs[i] - 14 : xs[i] + 14, mid - 2, c.label, left ? 'end' : 'start');
    });
    return wrap(s, Wd, H, o);
  }

  /* Gemischt: R1 in Reihe mit (R2 || R3) */
  function mixed(o) {
    const [c1, c2, c3] = o.comps;
    const Wd = o.w || 420, H = o.h || 230;
    const L = 46, T = 62, B = H - 26, mid = (T + B) / 2;
    const xR1 = 146, x2 = 256, x3 = Wd - 84;
    let s = W(L, T, x3, T) + W(L, B, x3, B) + W(L, T, L, mid - 5) + W(L, mid + 5, L, B) +
      W(x2, T, x2, B) + W(x3, T, x3, B) + dot(x2, T) + dot(x2, B);
    s += source(L, mid);
    if (o.U) s += label(L - 8, T - 16, o.U, 'start', 'lbl src-lbl');
    s += comp(c1, xR1, T, false) + comp(c2, x2, mid, true) + comp(c3, x3, mid, true);
    if (c1.label) s += label2(xR1, T + 34, c1.label);
    if (c2.label) s += label2(x2 + 14, mid - 2, c2.label, 'start');
    if (c3.label) s += label2(x3 + 14, mid - 2, c3.label, 'start');
    return wrap(s, Wd, H, o);
  }

  /* Widerstands-Netz ohne Quelle (Baustelle) */
  function network(kind, o = {}) {
    const Wd = 260, H = 130, mid = H / 2, xl = 14, xr = Wd - 14;
    const R = (x, y) => comp({ kind: 'R' }, x, y, false);
    const term = x => `<circle class="term" cx="${x}" cy="${mid}" r="5"/>`;
    let s = '';
    const block = (a, b, ys, inner) => {
      s += W(xl, mid, a, mid) + W(b, mid, xr, mid) + W(a, ys[0], a, ys[ys.length - 1]) + W(b, ys[0], b, ys[ys.length - 1]);
      ys.forEach((y, i) => { s += W(a, y, b, y); inner(y, i); });
      s += dot(a, mid) + dot(b, mid);
    };
    switch (kind) {
      case 'S2': s += W(xl, mid, xr, mid) + R(Wd * 0.36, mid) + R(Wd * 0.64, mid); break;
      case 'S3': s += W(xl, mid, xr, mid) + R(Wd * 0.25, mid) + R(Wd * 0.5, mid) + R(Wd * 0.75, mid); break;
      case 'P2': block(70, Wd - 70, [mid - 24, mid + 24], y => { s += R(Wd / 2, y); }); break;
      case 'P3': block(70, Wd - 70, [mid - 36, mid, mid + 36], y => { s += R(Wd / 2, y); }); break;
      case 'S1P2': {
        const a = 112, b = Wd - 34, ys = [mid - 26, mid + 26];
        s += W(xl, mid, a, mid) + W(b, mid, xr, mid) + W(a, ys[0], a, ys[1]) + W(b, ys[0], b, ys[1]);
        ys.forEach(y => { s += W(a, y, b, y) + R((a + b) / 2, y); });
        s += R(62, mid) + dot(a, mid) + dot(b, mid);
        break;
      }
      case 'PS21': block(34, Wd - 34, [mid - 28, mid + 28], (y, i) => {
        s += i === 0 ? R(Wd * 0.38, y) + R(Wd * 0.62, y) : R(Wd / 2, y);
      }); break;
    }
    s += term(xl) + term(xr);
    return wrap(s, Wd, H, Object.assign({ cls: 'net' }, o));
  }

  return { series, parallel, mixed, network, t, esc };
})();
