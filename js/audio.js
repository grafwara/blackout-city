/* 8-Bit-Soundeffekte, komplett per WebAudio erzeugt (keine Dateien nötig) */
window.SFX = (() => {
  let ctx = null, master = null, on = true;
  try { on = localStorage.getItem('bc_sound') !== '0'; } catch (e) { /* egal */ }

  function ac() {
    if (!ctx) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      ctx = new C();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(f, d = 0.1, type = 'square', vol = 0.5, when = 0, slideTo = null) {
    if (!on) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + d + 0.03);
  }

  function noise(d = 0.2, vol = 0.4, when = 0, hp = 800) {
    if (!on) return;
    const c = ac(); if (!c) return;
    const t = c.currentTime + when;
    const len = Math.floor(c.sampleRate * d);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + d);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t); src.stop(t + d + 0.03);
  }

  const api = {
    click() { tone(660, 0.04, 'square', 0.25); },
    select() { tone(880, 0.05, 'square', 0.25); },
    good() { tone(523, 0.08, 'square', 0.4); tone(659, 0.08, 'square', 0.4, 0.07); tone(988, 0.16, 'square', 0.4, 0.14); },
    bad() { tone(200, 0.28, 'sawtooth', 0.45, 0, 70); noise(0.18, 0.25); },
    cash() { tone(1319, 0.05, 'square', 0.25); tone(1760, 0.14, 'square', 0.25, 0.05); },
    combo(n) { [0, 1, 2].forEach(i => tone(440 + n * 110 + i * 120, 0.07, 'triangle', 0.4, i * 0.06)); },
    fuse() { noise(0.4, 0.55, 0, 300); tone(110, 0.35, 'sawtooth', 0.45, 0, 40); },
    mission() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.13, 'square', 0.32, i * 0.1)); },
    hit() { noise(0.15, 0.5, 0, 1500); tone(260, 0.18, 'square', 0.5, 0, 90); },
    zap() { noise(0.35, 0.5, 0, 2000); tone(1400, 0.35, 'sawtooth', 0.35, 0, 90); },
    over() { [392, 330, 262, 196, 131].forEach((f, i) => tone(f, 0.32, 'sawtooth', 0.32, i * 0.24)); },
    win() {
      const m = [523, 523, 784, 784, 880, 1047, 880, 784, 1047, 1319, 1568];
      m.forEach((f, i) => tone(f, 0.16, 'square', 0.3, i * 0.12));
      m.forEach((f, i) => tone(f / 2, 0.16, 'triangle', 0.3, i * 0.12));
    },
    tick() { tone(1200, 0.025, 'square', 0.12); },
    whoosh() { noise(0.12, 0.25, 0, 3000); },
    boom() { noise(0.5, 0.4, 0, 120); },
    get on() { return on; },
    unlock() { ac(); },
    raw: { tone, noise },
    toggle() {
      on = !on;
      try { localStorage.setItem('bc_sound', on ? '1' : '0'); } catch (e) { /* egal */ }
      if (on) api.click();
      return on;
    }
  };
  return api;
})();
