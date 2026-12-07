/* Mini-Schaltungssimulator (Knotenpotentialverfahren) für Kabel-Puzzle und Multimeter */
window.Sim = (() => {
  function gauss(A, b) {
    const n = b.length;
    A = A.map(r => r.slice()); b = b.slice();
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      const d = A[i][i];
      if (Math.abs(d) < 1e-15) continue;
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const f = A[r][i] / d;
        if (!f) continue;
        for (let c = i; c < n; c++) A[r][c] -= f * A[i][c];
        b[r] -= f * b[i];
      }
    }
    return b.map((v, i) => (Math.abs(A[i][i]) < 1e-15 ? 0 : v / A[i][i]));
  }

  /* terminals: Klemmen-IDs · wires: [[a,b],…] (0 Ω) · comps: [{id,a,b,R}] · src: {p,n,U} */
  function solve(terminals, wires, comps, src) {
    const parent = {};
    terminals.forEach(t => { parent[t] = t; });
    const find = t => { while (parent[t] !== t) { parent[t] = parent[parent[t]]; t = parent[t]; } return t; };
    wires.forEach(([a, b]) => { const ra = find(a), rb = find(b); if (ra !== rb) parent[ra] = rb; });
    const P = find(src.p), N = find(src.n);
    if (P === N) return { short: true, find };
    const roots = [...new Set(terminals.map(find))].filter(r => r !== N);
    const idx = {};
    roots.forEach((r, i) => { idx[r] = i; });
    const n = roots.length;
    const G = Array.from({ length: n }, () => Array(n).fill(0));
    const I = Array(n).fill(0);
    for (let i = 0; i < n; i++) G[i][i] = 1e-9;
    comps.forEach(c => {
      const a = find(c.a), b = find(c.b);
      if (a === b) return;
      const g = 1 / c.R, ia = idx[a], ib = idx[b];
      if (ia !== undefined) G[ia][ia] += g;
      if (ib !== undefined) G[ib][ib] += g;
      if (ia !== undefined && ib !== undefined) { G[ia][ib] -= g; G[ib][ia] -= g; }
    });
    const ip = idx[P];
    G[ip] = Array(n).fill(0); G[ip][ip] = 1; I[ip] = src.U;
    const V = gauss(G, I);
    const volt = t => { const r = find(t); return r === N ? 0 : V[idx[r]]; };
    const comp = {};
    let Itot = 0;
    comps.forEach(c => {
      const u = volt(c.a) - volt(c.b);
      comp[c.id] = { U: u, I: u / c.R };
      const a = find(c.a), b = find(c.b);
      if (a === P && b !== P) Itot += u / c.R;
      else if (b === P && a !== P) Itot -= u / c.R;
    });
    return { short: false, volt, comp, I: Itot, find };
  }

  return { solve };
})();
