/* Pixel-Szenen der Räume (320×180, wird hochskaliert) */
window.Scenes = (() => {
  const W = 320, H = 180;
  let ctx = null;
  const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  const FONT = {
    A: ['.#.', '#.#', '###', '#.#', '#.#'], B: ['##.', '#.#', '##.', '#.#', '##.'], C: ['.##', '#..', '#..', '#..', '.##'],
    D: ['##.', '#.#', '#.#', '#.#', '##.'], E: ['###', '#..', '##.', '#..', '###'], F: ['###', '#..', '##.', '#..', '#..'],
    G: ['.##', '#..', '#.#', '#.#', '.##'], H: ['#.#', '#.#', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'],
    K: ['#.#', '#.#', '##.', '#.#', '#.#'], L: ['#..', '#..', '#..', '#..', '###'], M: ['#.#', '###', '###', '#.#', '#.#'],
    N: ['##.', '#.#', '#.#', '#.#', '#.#'], O: ['###', '#.#', '#.#', '#.#', '###'], P: ['##.', '#.#', '##.', '#..', '#..'],
    R: ['##.', '#.#', '##.', '#.#', '#.#'], S: ['.##', '#..', '.#.', '..#', '##.'], T: ['###', '.#.', '.#.', '.#.', '.#.'],
    U: ['#.#', '#.#', '#.#', '#.#', '###'], V: ['#.#', '#.#', '#.#', '#.#', '.#.'], W: ['#.#', '#.#', '###', '###', '#.#'],
    X: ['#.#', '#.#', '.#.', '#.#', '#.#'], Z: ['###', '..#', '.#.', '#..', '###'], '0': ['###', '#.#', '#.#', '#.#', '###'],
    '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['##.', '..#', '.#.', '#..', '###'], '3': ['##.', '..#', '.#.', '..#', '##.'],
    '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '##.', '..#', '##.'], '6': ['.##', '#..', '###', '#.#', '###'],
    '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '##.'],
    '-': ['...', '...', '###', '...', '...'], '!': ['.#.', '.#.', '.#.', '...', '.#.'], '?': ['##.', '..#', '.#.', '...', '.#.'], ' ': ['...', '...', '...', '...', '...']
  };
  function txt(s, x, y, c, scale = 1) {
    s = String(s).toUpperCase().replace(/Ä/g, 'A').replace(/Ö/g, 'O').replace(/Ü/g, 'U');
    [...s].forEach((ch, i) => {
      const g = FONT[ch] || FONT[' '];
      g.forEach((row, yy) => [...row].forEach((p, xx) => { if (p === '#') R(x + (i * 4 + xx) * scale, y + yy * scale, scale, scale, c); }));
    });
  }
  const txtW = (s, scale = 1) => String(s).length * 4 * scale - scale;

  function wall(base, mortar) {
    R(0, 0, W, 150, base);
    for (let y = 0; y < 150; y += 8) {
      R(0, y, W, 1, mortar);
      for (let x = (y / 8) % 2 ? 0 : 8; x < W; x += 16) R(x, y, 1, 8, mortar);
    }
  }
  function floor(c1 = '#0c0e1d', c2 = '#151833') {
    R(0, 150, W, 30, c1);
    for (let x = 0; x < W; x += 20) R(x, 150, 1, 30, c2);
    R(0, 165, W, 1, c2);
    R(0, 150, W, 1, '#262b52');
  }
  function pipe(y) {
    R(0, y, W, 5, '#2a2f55'); R(0, y, W, 1, '#3a4170');
    for (let x = 20; x < W; x += 60) R(x, y - 1, 4, 7, '#1d2147');
  }
  function stripes(x, y, w, h) { for (let i = 0; i < w; i += 4) { R(x + i, y, 2, h, '#ffd23d'); R(x + i + 2, y, 2, h, '#111111'); } }
  function glow(x, y, r, color, a) {
    ctx.globalAlpha = a; ctx.fillStyle = color;
    for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) if (xx * xx + yy * yy <= r * r) ctx.fillRect(x + xx, y + yy, 1, 1);
    ctx.globalAlpha = 1;
  }
  function darken(a) { if (a <= 0) return; ctx.globalAlpha = a; R(0, 0, W, H, '#020208'); ctx.globalAlpha = 1; }

  const BOSS = ['..y..yy..y..', '..yy.yy.yy..', '..yyyyyyyy..', '..kkkkkkkk..', '.kPPPPPPPPk.', '.kPrrPPrrPk.', '.kPrrPPrrPk.', '.kPPPPPPPPk.', '.kPwPwPwPwk.', '..kPPPPPPk..', '.y.kkkkkk.y.', 'y..........y'];
  const BPAL = { y: '#ffd23d', k: '#0b0b14', P: '#4b2398', r: '#ff3d4f', w: '#ffffff' };
  function sprite(rows, pal, x, y, s) { rows.forEach((row, yy) => [...row].forEach((ch, xx) => { if (pal[ch]) R(x + xx * s, y + yy * s, s, s, pal[ch]); })); }

  /* ---------- Raum 1: Wachraum ---------- */
  function wachraum(t, st) {
    wall('#1a1d36', '#13152b'); floor(); pipe(6);
    R(10, 14, 12, 7, '#3a4170'); R(20, 17, 5, 3, '#2a2f55'); R(12, 16, 2, 2, Math.floor(t / 500) % 2 ? '#ff3d4f' : '#5a1a28');
    R(92, 22, 24, 13, '#2a2f55'); for (let i = 0; i < 4; i++) R(94, 24 + i * 3, 20, 1, '#11132a');
    R(130, 38, 42, 50, '#e9e2c0'); R(130, 38, 42, 3, '#ff3d4f'); txt('SICHER', 134, 44, '#13132a');
    R(148, 54, 3, 8, '#ffd23d'); R(146, 60, 6, 2, '#ffd23d'); R(146, 62, 3, 8, '#ffd23d');
    R(135, 76, 32, 2, '#9a947a'); R(135, 80, 26, 2, '#9a947a');
    if (!st.lockerOpen) {
      R(28, 58, 40, 92, '#3a4170'); R(28, 58, 40, 2, '#4a5190');
      for (let i = 0; i < 5; i++) R(34, 66 + i * 4, 28, 1, '#252a52');
      R(60, 98, 3, 12, '#c9c9d6'); R(57, 112, 9, 8, '#ffd23d'); R(59, 109, 5, 4, '#8a8fa8');
    } else {
      R(28, 58, 40, 92, '#090a16'); R(30, 90, 36, 2, '#2a2f55'); R(30, 120, 36, 2, '#2a2f55');
      R(36, 108, 8, 12, '#5a4330'); R(48, 112, 12, 8, '#2a2f55');
      R(12, 56, 16, 96, '#2f3560'); R(12, 56, 16, 2, '#4a5190');
    }
    R(110, 112, 100, 6, '#5a4330'); R(110, 112, 100, 1, '#7a5a40'); R(114, 118, 4, 32, '#3a2a1e'); R(202, 118, 4, 32, '#3a2a1e');
    R(150, 118, 30, 10, '#4a3828'); R(163, 122, 4, 2, '#c9c9d6');
    R(122, 98, 2, 14, '#2a2f55'); R(116, 94, 12, 5, '#3a4170');
    R(186, 104, 8, 8, '#ff3d9a'); R(194, 106, 2, 4, '#ff3d9a');
    R(60, 156, 120, 2, '#262b52'); R(176, 152, 2, 6, '#262b52');
    stripes(236, 46, 68, 4);
    R(236, 50, 4, 100, '#2a2f55'); R(300, 50, 4, 100, '#2a2f55');
    if (!st.doorOpen) {
      R(240, 50, 60, 100, '#2c3264'); R(240, 50, 60, 2, '#3a4170');
      R(258, 62, 24, 16, '#0a0c1f'); for (let i = 0; i < 4; i++) R(262 + i * 6, 62, 1, 16, '#3a4170');
      R(244, 100, 52, 2, '#22285a'); R(290, 98, 4, 10, '#c9c9d6');
    } else {
      R(240, 50, 60, 100, '#ffe9a8'); R(240, 50, 60, 30, '#fff4cc');
      glow(270, 100, 26, '#ffd23d', 0.18);
      R(240, 50, 10, 100, '#2c3264');
      if (st.digit !== undefined) txt(String(st.digit), 262, 92, '#ff3d9a', 5);
    }
    R(222, 90, 13, 22, '#11132a'); R(224, 92, 9, 4, st.doorOpen ? '#3dff8b' : '#ff3d4f');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R(224 + c * 3, 98 + r * 4, 2, 2, '#8a8fa8');
    txt('ZELLE 01', 252, 38, '#ff3d4f');
  }

  /* ---------- Raum 2: Schaltraum ---------- */
  function schaltraum(t, st) {
    wall('#17192f', '#11132a'); floor(); pipe(6);
    R(0, 14, W, 3, '#1d2147');
    const lvl = st.stage || 0;
    [60, 160, 250].forEach((x, i) => {
      R(x - 1, 17, 2, 6, '#2a2f55'); R(x - 7, 23, 14, 3, '#3a4170');
      const c = lvl >= 2 ? '#ffd23d' : lvl === 1 ? '#8a7428' : '#2a2c40';
      R(x - 5, 26, 10, 6, c);
      if (lvl >= 1) glow(x, 30, lvl >= 2 ? 22 : 12, '#ffd23d', lvl >= 2 ? 0.16 : 0.08);
    });
    R(20, 52, 30, 26, '#ffd23d'); R(22, 54, 26, 22, '#13132a'); R(34, 58, 3, 7, '#ffd23d'); R(32, 63, 6, 2, '#ffd23d'); R(32, 65, 3, 7, '#ffd23d');
    txt('HV', 28, 82, '#ffd23d');
    R(96, 42, 132, 100, '#2c3264'); R(96, 42, 132, 3, '#4a5190'); R(100, 48, 124, 90, '#1d2147');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) {
      R(106 + c * 14, 54 + r * 18, 8, 12, '#3a4170');
      const on = st.stage >= 2 || ((c + r + Math.floor(t / 400)) % 5 === 0);
      R(108 + c * 14, 56 + r * 18, 4, 3, on ? '#3dff8b' : '#5a1a28');
    }
    R(110, 112, 104, 18, '#11132a'); txt('SCHALTTAFEL', 118, 118, st.stage >= 2 ? '#3dff8b' : '#3df2ff');
    for (let i = 0; i < 6; i++) R(96 + i * 22, 142, 4, 8, '#2a2f55');
    R(60, 142, 2, 8, '#2a2f55'); R(150, 30, 1, 12, '#2a2f55');
    stripes(258, 52, 52, 4);
    R(258, 56, 4, 94, '#2a2f55'); R(306, 56, 4, 94, '#2a2f55');
    if (!st.doorOpen) { R(262, 56, 44, 94, '#2c3264'); R(276, 70, 16, 12, '#0a0c1f'); R(298, 102, 3, 10, '#c9c9d6'); }
    else { R(262, 56, 44, 94, '#ffe9a8'); glow(284, 100, 20, '#ffd23d', 0.18); R(262, 56, 8, 94, '#2c3264'); if (st.digit !== undefined) txt(String(st.digit), 276, 92, '#ff3d9a', 5); }
    R(280, 46, 8, 4, st.doorOpen ? '#3dff8b' : (Math.floor(t / 300) % 2 ? '#ff3d4f' : '#5a1a28'));
    if (st.sparkUntil && t < st.sparkUntil) for (let i = 0; i < 18; i++) R(150 + Math.random() * 40, 60 + Math.random() * 50, 1, 1, Math.random() < 0.5 ? '#ffffff' : '#ffd23d');
    darken(lvl >= 2 ? 0 : lvl === 1 ? 0.25 : 0.45);
  }

  /* ---------- Raum 3: Messlabor ---------- */
  function messlabor(t, st) {
    wall('#181b33', '#12142a'); floor(); pipe(6);
    R(12, 30, 60, 3, '#3a4170'); R(12, 60, 60, 3, '#3a4170'); R(12, 90, 60, 3, '#3a4170');
    [['#3df2ff', 16, 20], ['#ff3d9a', 28, 18], ['#3dff8b', 44, 22], ['#ffd23d', 58, 16]].forEach(([c, x, h]) => { R(x, 30 - h + 10, 8, h - 10, c); R(x + 2, 30 - h + 8, 4, 2, '#8a8fa8'); });
    [18, 30, 42, 54].forEach(x => { R(x, 50, 6, 10, '#e9e2c0'); R(x + 2, 46, 2, 4, '#8a8fa8'); });
    R(16, 76, 20, 14, '#5a4330'); R(40, 80, 26, 10, '#2a2f55');
    R(60, 112, 156, 6, '#3a4170'); R(60, 112, 156, 1, '#5a62a8'); R(64, 118, 4, 32, '#22285a'); R(208, 118, 4, 32, '#22285a');
    R(70, 84, 42, 28, '#2a2f55'); R(73, 87, 30, 20, '#062010');
    for (let x = 0; x < 30; x++) { const y = Math.round(97 + 6 * Math.sin((x + t / 60) / 3)); R(73 + x, y, 1, 1, '#3dff8b'); }
    R(105, 90, 4, 3, '#8a8fa8'); R(105, 96, 4, 3, '#8a8fa8');
    R(128, 96, 70, 16, '#0f5a32'); R(128, 96, 70, 1, '#1f8a52');
    [[134, '#ff3d4f'], [150, '#ffd23d'], [168, '#9b5cff'], [184, '#3df2ff']].forEach(([x, c]) => { R(x, 101, 8, 4, c); R(x - 2, 102, 2, 2, '#c9c9d6'); R(x + 8, 102, 2, 2, '#c9c9d6'); });
    if (st.hasMeter) { R(204, 98, 8, 12, '#ffd23d'); R(205, 100, 6, 3, '#3df2ff'); }
    txt('MESSLABOR', 110, 30, '#3df2ff');
    R(226, 82, 66, 68, '#3a3f5c'); R(226, 82, 66, 2, '#5a6080');
    if (!st.safeOpen) {
      R(230, 86, 58, 60, '#2c3048');
      for (let a = 0; a < 16; a++) { const an = a / 16 * Math.PI * 2; R(259 + Math.cos(an) * 10, 112 + Math.sin(an) * 10, 2, 2, '#8a8fa8'); }
      R(258, 104, 2, 8, '#ffd23d'); R(280, 106, 4, 14, '#c9c9d6');
    } else {
      R(230, 86, 58, 60, '#0b0c18'); R(232, 116, 54, 2, '#2a2f55');
      if (!st.cardTaken) { R(244, 104, 16, 10, '#3df2ff'); glow(252, 108, 10, '#3df2ff', 0.2); }
      R(208, 84, 18, 64, '#2c3048');
      if (st.digit !== undefined) txt(String(st.digit), 262, 92, '#ff3d9a', 3);
    }
    stripes(296, 54, 24, 3);
    R(298, 58, 22, 92, st.doorOpen ? '#ffe9a8' : '#2c3264');
    if (st.doorOpen) glow(309, 100, 14, '#ffd23d', 0.2);
  }

  /* ---------- Raum 5: Leitstand ---------- */
  function leitstand(t, st) {
    wall('#160f24', '#100a1a'); floor('#0d0a18', '#1a1230'); pipe(6);
    const beam = (Math.sin(t / 300) + 1) / 2;
    if (!st.consoleDone) { ctx.globalAlpha = 0.08 + beam * 0.14; R(0, 0, W, H, '#ff3d4f'); ctx.globalAlpha = 1; }
    R(156, 10, 10, 5, st.consoleDone ? '#3dff8b' : (beam > 0.5 ? '#ff3d4f' : '#7a1a28'));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) {
      const x = 46 + c * 66, y = 20 + r * 38;
      R(x, y, 60, 34, '#2a2f55'); R(x + 3, y + 3, 54, 28, '#05060f');
      if (!(r === 0 && c === 1) || st.consoleDone) {
        for (let i = 0; i < 40; i++) R(x + 3 + Math.random() * 54, y + 3 + Math.random() * 28, 1, 1, st.consoleDone ? '#3dff8b' : '#3a4170');
      }
    }
    if (!st.consoleDone) { sprite(BOSS, BPAL, 112 + 13, 23 + 2, 2.4); }
    else txt('OFFLINE', 112 + 16, 36, '#3dff8b');
    R(40, 112, 200, 8, '#2c3264'); R(40, 112, 200, 1, '#4a5190'); R(48, 120, 184, 30, '#1d2147');
    for (let i = 0; i < 12; i++) R(56 + i * 14, 115, 6, 3, ((i + Math.floor(t / 250)) % 4 === 0) ? '#ffd23d' : (st.consoleDone ? '#3dff8b' : '#ff3d4f'));
    R(120, 126, 40, 14, '#11132a'); txt(st.consoleDone ? 'HACKED' : 'LOCKED', 126, 131, st.consoleDone ? '#3dff8b' : '#ff3d4f');
    stripes(252, 40, 58, 4);
    R(252, 44, 4, 106, '#2a2f55'); R(306, 44, 4, 106, '#2a2f55');
    if (!st.exitOpen) {
      R(256, 44, 50, 106, '#3a2a4a'); R(256, 44, 50, 2, '#5a4a70');
      for (let i = 0; i < 4; i++) R(262 + i * 10, 96, 8, 10, st.consoleDone ? '#11132a' : '#1a0a14');
    } else { R(256, 44, 50, 106, '#fff4cc'); glow(281, 100, 30, '#ffd23d', 0.25); }
    R(266, 30, 30, 9, '#0a3a1e'); txt('EXIT', 274, 32, '#3dff8b');
  }

  const DRAW = { wachraum, schaltraum, messlabor, leitstand };

  function draw(c, room, t, st) {
    ctx = c;
    ctx.imageSmoothingEnabled = false;
    DRAW[room](t, st);
  }

  return { draw, W, H, txt, txtW };
})();
