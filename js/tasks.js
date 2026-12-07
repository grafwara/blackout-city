/* Aufgaben-Generatoren: Jede Runde neue Zahlen, damit Wiederholen nicht langweilig wird */
window.Tasks = (() => {
  const rnd = {
    int: (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
    pick: a => a[Math.floor(Math.random() * a.length)],
    shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  };
  rnd.sample = (a, n) => rnd.shuffle(a).slice(0, n);

  const fmt = x => (Math.round(x * 10000) / 10000).toLocaleString('de-DE', { maximumFractionDigits: 3 });
  const sub = s => String(s).replace(/([RUIL])_(ges|\d+)/g, '$1<sub>$2</sub>');
  const isNice = (x, d = 2) => Math.abs(x * 10 ** d - Math.round(x * 10 ** d)) < 1e-7;

  function calc(id, topic, prompt, answer, unit, explain, svg, o = {}) {
    return { id, topic, type: 'calc', prompt, answer, unit, explain, svg, ask: o.ask || '', time: o.time || 80, base: o.base || 150 };
  }

  /* ---------------- Wissensfragen ---------------- */
  const MC = [
    { id: 'm_ohm_formel', topic: 'ohm', q: 'Wie lautet das ohmsche Gesetz?', a: ['U = R · I', 'R = U · I', 'I = U · R', 'U = R / I'], ex: 'U = R · I – umgestellt: I = U / R und R = U / I.' },
    { id: 'm_einheit_i', topic: 'ohm', q: 'Formelzeichen und Einheit der Stromstärke?', a: ['I in Ampere (A)', 'U in Volt (V)', 'R in Ohm (Ω)', 'I in Volt (V)'], ex: 'Stromstärke: Formelzeichen I, Einheit Ampere (A).' },
    { id: 'm_einheit_r', topic: 'ohm', q: 'Formelzeichen und Einheit des Widerstands?', a: ['R in Ohm (Ω)', 'W in Watt (W)', 'R in Ampere (A)', 'Ω in Ohm (R)'], ex: 'Widerstand: Formelzeichen R, Einheit Ohm (Ω).' },
    { id: 'm_ohm_mehr_r', topic: 'ohm', q: 'Die Spannung bleibt gleich, der Widerstand wird doppelt so groß. Was passiert mit dem Strom?', a: ['Er halbiert sich', 'Er verdoppelt sich', 'Er bleibt gleich', 'Er wird null'], ex: 'I = U / R → doppelter Widerstand = halber Strom.' },
    { id: 'm_mess_a', topic: 'mess', q: 'Wie schließt du einen Strommesser (Amperemeter) an?', a: ['In Reihe zum Bauteil', 'Parallel zum Bauteil', 'Direkt an die Pole der Quelle', 'Egal wie'], ex: 'Der Strom muss DURCH das Messgerät fließen → in Reihe.' },
    { id: 'm_mess_v', topic: 'mess', q: 'Wie schließt du einen Spannungsmesser (Voltmeter) an?', a: ['Parallel zum Bauteil', 'In Reihe zum Bauteil', 'Nur hinter die Sicherung', 'Egal wie'], ex: 'Spannung misst man zwischen zwei Punkten → parallel zum Bauteil.' },
    { id: 'm_mess_a_par', topic: 'mess', q: 'Was passiert, wenn du ein Amperemeter parallel zu einer Lampe anschließt?', a: ['Kurzschluss – das Messgerät kann kaputtgehen', 'Es misst die Spannung', 'Die Lampe leuchtet heller', 'Nichts, das ist richtig so'], ex: 'Ein Amperemeter hat fast keinen Widerstand. Parallel geschaltet fließt fast der ganze Strom hindurch → Kurzschluss!' },

    { id: 'm_r_strom', topic: 'reihe', q: 'In einer Reihenschaltung ist die Stromstärke …', a: ['überall gleich groß', 'am ersten Widerstand am größten', 'nach jedem Widerstand kleiner', 'im größten Widerstand am größten'], ex: 'Es gibt nur EINEN Stromweg: I = I_1 = I_2.' },
    { id: 'm_r_rges', topic: 'reihe', q: 'Wie berechnest du den Gesamtwiderstand einer Reihenschaltung?', a: ['R_ges = R_1 + R_2', '1/R_ges = 1/R_1 + 1/R_2', 'R_ges = R_1 · R_2', 'R_ges = R_1 − R_2'], ex: 'In Reihe addieren sich die Widerstände: R_ges = R_1 + R_2 + …' },
    { id: 'm_r_uges', topic: 'reihe', q: 'Die Gesamtspannung einer Reihenschaltung ist …', a: ['die Summe der Teilspannungen', 'an jedem Widerstand gleich', 'kleiner als jede Teilspannung', 'nur am ersten Widerstand messbar'], ex: 'Maschenregel: U = U_1 + U_2 + …' },
    { id: 'm_r_groesste_u', topic: 'reihe', q: 'An welchem Widerstand einer Reihenschaltung liegt die größte Spannung?', a: ['Am größten Widerstand', 'Am kleinsten Widerstand', 'An allen gleich', 'Immer am ersten'], ex: 'Überall gleicher Strom, U = R · I → größter Widerstand = größte Spannung.' },
    { id: 'm_r_ausfall', topic: 'reihe', q: 'In einer Reihenschaltung brennt eine Lampe durch. Was passiert?', a: ['Alle Lampen gehen aus', 'Nur diese Lampe geht aus', 'Die anderen leuchten heller', 'Die anderen leuchten schwächer weiter'], ex: 'Der einzige Stromweg ist unterbrochen → alles aus.' },
    { id: 'm_r_mehr', topic: 'reihe', q: 'Du schaltest einen weiteren Widerstand in Reihe dazu. Der Gesamtwiderstand …', a: ['wird größer', 'wird kleiner', 'bleibt gleich', 'wird null'], ex: 'In Reihe wird jeder neue Widerstand addiert → R_ges steigt.' },
    { id: 'm_r_mehr_i', topic: 'reihe', q: 'Ein weiterer Widerstand kommt in Reihe dazu, U bleibt gleich. Der Strom …', a: ['wird kleiner', 'wird größer', 'bleibt gleich', 'verdoppelt sich'], ex: 'R_ges steigt, also wird I = U / R_ges kleiner.' },
    { id: 'm_r_rges_vgl', topic: 'reihe', q: 'Der Gesamtwiderstand einer Reihenschaltung ist immer …', a: ['größer als der größte Einzelwiderstand', 'kleiner als der kleinste Einzelwiderstand', 'genau der Mittelwert', 'gleich dem kleinsten Einzelwiderstand'], ex: 'Alles wird addiert → R_ges ist größer als jeder einzelne Widerstand.' },
    { id: 'm_r_praxis', topic: 'reihe', q: 'Wo nutzt man eine Reihenschaltung?', a: ['Vorwiderstand für eine LED', 'Steckdosen in der Wohnung', 'Lampen im Haus', 'Scheinwerfer am Auto'], ex: 'Der Vorwiderstand in Reihe nimmt der LED die überschüssige Spannung ab.' },
    { id: 'm_r_gleiche', topic: 'reihe', q: 'Zwei gleiche Lampen liegen in Reihe an 12 V. Welche Spannung hat jede Lampe?', a: ['6 V', '12 V', '24 V', '3 V'], ex: 'Gleiche Lampen teilen sich die Spannung gleichmäßig: 12 V / 2 = 6 V.' },

    { id: 'm_p_spannung', topic: 'parallel', q: 'In einer Parallelschaltung ist die Spannung …', a: ['an allen Zweigen gleich', 'die Summe der Teilspannungen', 'im ersten Zweig am größten', 'am größten Widerstand am kleinsten'], ex: 'Alle Zweige hängen direkt an der Quelle: U = U_1 = U_2.' },
    { id: 'm_p_strom', topic: 'parallel', q: 'Der Gesamtstrom einer Parallelschaltung ist …', a: ['die Summe der Zweigströme', 'in jedem Zweig gleich', 'kleiner als jeder Zweigstrom', 'nur vom größten Widerstand abhängig'], ex: 'Knotenregel: I = I_1 + I_2 + …' },
    { id: 'm_p_rges', topic: 'parallel', q: 'Wie berechnest du den Gesamtwiderstand einer Parallelschaltung?', a: ['1/R_ges = 1/R_1 + 1/R_2', 'R_ges = R_1 + R_2', 'R_ges = R_1 · R_2', 'R_ges = R_1 − R_2'], ex: 'Parallel addieren sich die Kehrwerte. Bei zwei Widerständen: R_ges = (R_1 · R_2) / (R_1 + R_2).' },
    { id: 'm_p_rges_vgl', topic: 'parallel', q: 'Der Gesamtwiderstand einer Parallelschaltung ist immer …', a: ['kleiner als der kleinste Einzelwiderstand', 'größer als der größte Einzelwiderstand', 'genau der Mittelwert', 'gleich dem größten Einzelwiderstand'], ex: 'Jeder Zweig ist ein zusätzlicher Weg für den Strom → R_ges ist kleiner als jeder einzelne Widerstand.' },
    { id: 'm_p_groesster_i', topic: 'parallel', q: 'Durch welchen Zweig einer Parallelschaltung fließt der größte Strom?', a: ['Durch den mit dem kleinsten Widerstand', 'Durch den mit dem größten Widerstand', 'Durch alle gleich viel', 'Immer durch den ersten'], ex: 'Gleiche Spannung an allen Zweigen, I = U / R → kleinster Widerstand = größter Strom.' },
    { id: 'm_p_mehr_i', topic: 'parallel', q: 'Du schaltest einen weiteren Verbraucher parallel dazu. Der Gesamtstrom …', a: ['wird größer', 'wird kleiner', 'bleibt gleich', 'wird null'], ex: 'Ein Zweig mehr = ein Zweigstrom mehr: I = I_1 + I_2 + I_3.' },
    { id: 'm_p_mehr_r', topic: 'parallel', q: 'Ein weiterer Widerstand kommt parallel dazu. Der Gesamtwiderstand …', a: ['wird kleiner', 'wird größer', 'bleibt gleich', 'verdoppelt sich'], ex: 'Mehr Wege für den Strom → R_ges sinkt.' },
    { id: 'm_p_ausfall', topic: 'parallel', q: 'In einer Parallelschaltung fällt eine Lampe aus. Was passiert?', a: ['Die anderen leuchten weiter', 'Alle gehen aus', 'Die anderen gehen auch kaputt', 'Die Spannung verdoppelt sich'], ex: 'Jeder Zweig ist ein eigener Stromweg → die anderen bleiben an.' },
    { id: 'm_p_haus', topic: 'parallel', q: 'Warum sind die Steckdosen im Haus parallel geschaltet?', a: ['Jedes Gerät bekommt volle 230 V und läuft unabhängig', 'Damit überall der gleiche Strom fließt', 'Damit man Strom spart', 'Damit die Sicherung nie auslöst'], ex: 'Parallel: Jedes Gerät bekommt 230 V und kann aus sein, ohne die anderen zu stören.' }
  ];

  /* ---------------- Arcade: Sortieren ---------------- */
  const SORT = [
    { id: 's_r_rges', t: 'R_ges = R_1 + R_2', a: 'L' },
    { id: 's_r_i', t: 'I = I_1 = I_2', a: 'L' },
    { id: 's_r_u', t: 'U = U_1 + U_2', a: 'L' },
    { id: 's_r_weg', t: 'Nur EIN Stromweg', a: 'L' },
    { id: 's_r_aus', t: 'Eine Lampe kaputt → alle aus', a: 'L' },
    { id: 's_r_gross', t: 'R_ges größer als jeder Einzelwiderstand', a: 'L' },
    { id: 's_r_uteil', t: 'Größter Widerstand → größte Spannung', a: 'L' },
    { id: 's_r_led', t: 'LED mit Vorwiderstand', a: 'L' },
    { id: 's_r_teiler', t: 'Spannung teilt sich auf', a: 'L' },
    { id: 's_r_kette', t: 'Alte Lichterkette: eine kaputt → alles dunkel', a: 'L' },
    { id: 's_p_rges', t: '1/R_ges = 1/R_1 + 1/R_2', a: 'R' },
    { id: 's_p_u', t: 'U = U_1 = U_2', a: 'R' },
    { id: 's_p_i', t: 'I = I_1 + I_2', a: 'R' },
    { id: 's_p_wege', t: 'Mehrere Stromwege', a: 'R' },
    { id: 's_p_aus', t: 'Eine Lampe kaputt → Rest leuchtet', a: 'R' },
    { id: 's_p_klein', t: 'R_ges kleiner als jeder Einzelwiderstand', a: 'R' },
    { id: 's_p_iteil', t: 'Kleinster Widerstand → größter Strom', a: 'R' },
    { id: 's_p_dose', t: 'Steckdosen im Haus', a: 'R' },
    { id: 's_p_knoten', t: 'Strom teilt sich auf (Knotenregel)', a: 'R' },
    { id: 's_p_auto', t: 'Scheinwerfer am Auto', a: 'R' },
    { id: 's_p_formel2', t: 'R_ges = (R_1 · R_2) / (R_1 + R_2)', a: 'R' }
  ];

  /* ---------------- Arcade: Fakt oder Fake ---------------- */
  const FACTS = [
    { id: 'f_v_reihe', topic: 'mess', t: 'Ein Voltmeter wird in Reihe geschaltet.', a: false, ex: 'Voltmeter → parallel zum Bauteil.' },
    { id: 'f_a_reihe', topic: 'mess', t: 'Ein Amperemeter wird in Reihe geschaltet.', a: true, ex: 'Der Strom muss durchs Messgerät fließen.' },
    { id: 'f_p_klein', topic: 'parallel', t: 'Parallel: R_ges ist kleiner als der kleinste Einzelwiderstand.', a: true, ex: 'Mehr Stromwege → kleinerer Gesamtwiderstand.' },
    { id: 'f_r_teilt_i', topic: 'reihe', t: 'In der Reihenschaltung teilt sich der Strom auf.', a: false, ex: 'In Reihe ist der Strom überall gleich.' },
    { id: 'f_p_teilt_i', topic: 'parallel', t: 'In der Parallelschaltung teilt sich der Strom auf.', a: true, ex: 'Knotenregel: I = I_1 + I_2.' },
    { id: 'f_10_10_par', topic: 'parallel', t: '10 Ω parallel zu 10 Ω ergibt 20 Ω.', a: false, ex: 'Parallel: 10 Ω / 2 = 5 Ω.' },
    { id: 'f_10_10_reihe', topic: 'reihe', t: '10 Ω in Reihe mit 10 Ω ergibt 20 Ω.', a: true, ex: 'Reihe: 10 Ω + 10 Ω = 20 Ω.' },
    { id: 'f_kohm', topic: 'ohm', t: '1 kΩ = 1000 Ω', a: true, ex: 'kilo = 1000.' },
    { id: 'f_ma', topic: 'ohm', t: '500 mA = 5 A', a: false, ex: '500 mA = 0,5 A.' },
    { id: 'f_ma2', topic: 'ohm', t: '0,2 A = 200 mA', a: true, ex: '0,2 · 1000 = 200 mA.' },
    { id: 'f_ohm', topic: 'ohm', t: 'U = R · I', a: true, ex: 'Das ohmsche Gesetz.' },
    { id: 'f_p_mehr_i', topic: 'parallel', t: 'Mehr Geräte parallel → größerer Gesamtstrom.', a: true, ex: 'Jeder Zweig bringt seinen Strom dazu.' },
    { id: 'f_r_mehr_i', topic: 'reihe', t: 'Mehr Widerstände in Reihe → größerer Strom.', a: false, ex: 'R_ges steigt → der Strom sinkt.' },
    { id: 'f_r_volle_u', topic: 'reihe', t: 'In Reihe liegt an jedem Widerstand die volle Spannung.', a: false, ex: 'Das gilt bei parallel. In Reihe teilt sich die Spannung auf.' },
    { id: 'f_p_u_summe', topic: 'parallel', t: 'Parallel gilt: U = U_1 + U_2', a: false, ex: 'Parallel: U = U_1 = U_2.' },
    { id: 'f_dosen_reihe', topic: 'parallel', t: 'Steckdosen in der Wohnung sind in Reihe geschaltet.', a: false, ex: 'Parallel – jedes Gerät bekommt 230 V.' },
    { id: 'f_r_groesste_u', topic: 'reihe', t: 'In Reihe liegt am größten Widerstand die größte Spannung.', a: true, ex: 'U = R · I bei gleichem I.' },
    { id: 'f_p_groesster_r', topic: 'parallel', t: 'Parallel fließt durch den größten Widerstand der größte Strom.', a: false, ex: 'Umgekehrt: kleinster Widerstand → größter Strom.' },
    { id: 'f_einheit_r', topic: 'ohm', t: 'Der Widerstand wird in Ampere angegeben.', a: false, ex: 'Widerstand → Ohm (Ω).' },
    { id: 'f_einheit_u', topic: 'ohm', t: 'Die Spannung wird in Volt angegeben.', a: true, ex: 'Spannung U in Volt (V).' }
  ];

  /* ---------------- Rechenaufgaben ---------------- */
  function ohm(v = rnd.int(0, 3)) {
    const one = (lbl, U) => Circ.series({ comps: [{ kind: 'R', label: lbl }], U });
    if (v === 3) {
      const I = rnd.pick([2, 4, 5, 6, 10, 12, 20]), Rk = rnd.pick([1, 2, 5]), U = I * Rk;
      return calc('o_milli', 'ohm', `Ein Widerstand R = ${Rk} kΩ liegt an U = ${U} V. Wie groß ist der Strom? <b>Achtung: Ergebnis in mA!</b>`,
        I, 'mA', `I = U / R = ${U} V / ${Rk * 1000} Ω = ${fmt(I / 1000)} A = ${I} mA`, one(`R = ${Rk} kΩ`, `U = ${U} V`), { ask: 'I' });
    }
    let Rv, I, U, t = 0;
    do { Rv = rnd.pick([5, 10, 12, 20, 24, 40, 50, 60, 100, 200]); I = rnd.pick([0.1, 0.2, 0.25, 0.5, 1, 1.5, 2, 3]); U = Rv * I; t++; }
    while ((U > 230 || U < 1 || !isNice(U, 1)) && t < 100);
    if (v === 0) return calc('o_strom', 'ohm', `Ein Widerstand R = ${Rv} Ω liegt an U = ${fmt(U)} V. Wie groß ist der Strom I?`,
      I, 'A', `I = U / R = ${fmt(U)} V / ${Rv} Ω = ${fmt(I)} A`, one(`R = ${Rv} Ω`, `U = ${fmt(U)} V`), { ask: 'I' });
    if (v === 1) return calc('o_spannung', 'ohm', `Durch einen Widerstand R = ${Rv} Ω fließt I = ${fmt(I)} A. Welche Spannung U liegt an?`,
      U, 'V', `U = R · I = ${Rv} Ω · ${fmt(I)} A = ${fmt(U)} V`, one(`R = ${Rv} Ω`, 'U = ?'), { ask: 'U' });
    return calc('o_widerstand', 'ohm', `An einem Widerstand liegen U = ${fmt(U)} V an, es fließt I = ${fmt(I)} A. Wie groß ist R?`,
      Rv, 'Ω', `R = U / I = ${fmt(U)} V / ${fmt(I)} A = ${Rv} Ω`, one('R = ?', `U = ${fmt(U)} V`), { ask: 'R' });
  }

  const RS = [10, 20, 30, 40, 50, 60, 80, 100, 120, 150, 200];
  function reiheCalc(v = rnd.int(0, 5)) {
    const S = (vals, U, lab) => Circ.series({ comps: vals.map((x, i) => ({ kind: 'R', label: lab ? lab(x, i) : `R_${i + 1} = ${x} Ω` })), U });
    if (v === 0) {
      const n = rnd.pick([2, 3]), vals = rnd.sample(RS, n), sum = vals.reduce((a, b) => a + b, 0);
      return calc('r_rges', 'reihe', 'Reihenschaltung: Wie groß ist der Gesamtwiderstand?', sum, 'Ω',
        `R_ges = ${vals.map(x => x + ' Ω').join(' + ')} = ${sum} Ω`, S(vals), { ask: 'R_ges' });
    }
    if (v === 1 || v === 2 || v === 4) {
      let R1, R2, I, U, t = 0;
      do { R1 = rnd.pick(RS.slice(0, 8)); R2 = rnd.pick(RS.slice(0, 8)); I = rnd.pick([0.1, 0.2, 0.25, 0.5, 1, 1.5, 2]); U = (R1 + R2) * I; t++; }
      while ((U > 230 || !isNice(U, 0) || R1 === R2) && t < 300);
      const Rg = R1 + R2;
      if (v === 1) return calc('r_strom', 'reihe', `Reihenschaltung an U = ${fmt(U)} V. Wie groß ist der Strom I?`, I, 'A',
        `R_ges = ${R1} Ω + ${R2} Ω = ${Rg} Ω → I = U / R_ges = ${fmt(U)} V / ${Rg} Ω = ${fmt(I)} A`, S([R1, R2], `U = ${fmt(U)} V`), { ask: 'I', time: 90 });
      if (v === 2) {
        const U1 = I * R1;
        return calc('r_teilspannung', 'reihe', 'Reihenschaltung: Wie groß ist die Teilspannung U_1 an R_1?', U1, 'V',
          `R_ges = ${Rg} Ω → I = ${fmt(U)} V / ${Rg} Ω = ${fmt(I)} A → U_1 = I · R_1 = ${fmt(I)} A · ${R1} Ω = ${fmt(U1)} V`,
          S([R1, R2], `U = ${fmt(U)} V`), { ask: 'U_1', time: 110, base: 200 });
      }
      return calc('r_r2', 'reihe', `Reihenschaltung: U = ${fmt(U)} V, I = ${fmt(I)} A, R_1 = ${R1} Ω. Wie groß ist R_2?`, R2, 'Ω',
        `R_ges = U / I = ${fmt(U)} V / ${fmt(I)} A = ${Rg} Ω → R_2 = R_ges − R_1 = ${Rg} Ω − ${R1} Ω = ${R2} Ω`,
        S([R1, R2], `U = ${fmt(U)} V`, (x, i) => (i === 0 ? `R_1 = ${R1} Ω` : 'R_2 = ?')), { ask: 'R_2', time: 110, base: 200 });
    }
    if (v === 3) {
      const U = rnd.pick([12, 24, 48, 230]), n = rnd.pick([2, 3]), step = U === 230 ? 10 : (U >= 48 ? 2 : 1);
      const parts = []; let rest = U;
      for (let i = 0; i < n - 1; i++) {
        const maxK = Math.floor(rest / step) - (n - 1 - i);
        const k = rnd.int(1, Math.max(1, maxK));
        parts.push(k * step); rest -= k * step;
      }
      parts.push(rest);
      const known = parts.slice(0, -1);
      return calc('r_masche', 'reihe', `Reihenschaltung an U = ${U} V. Gemessen: ${known.map((x, i) => `U_${i + 1} = ${x} V`).join(', ')}. Wie groß ist U_${n}?`,
        rest, 'V', `Maschenregel: U = ${parts.map((x, i) => `U_${i + 1}`).join(' + ')} → U_${n} = ${U} V − ${known.map(x => x + ' V').join(' − ')} = ${rest} V`,
        S(parts, `U = ${U} V`, (x, i) => (i < n - 1 ? `U_${i + 1} = ${x} V` : `U_${n} = ?`)), { ask: `U_${n}` });
    }
    const n = rnd.pick([5, 10, 23, 46]), Ul = 230 / n;
    return calc('r_kette', 'reihe', `Eine Lichterkette hat ${n} gleiche Lampen in Reihe an 230 V. Welche Spannung liegt an jeder Lampe?`,
      Ul, 'V', `Gleiche Lampen → gleiche Teilspannungen: 230 V / ${n} = ${fmt(Ul)} V`,
      Circ.series({ comps: [{ kind: 'L', label: 'L_1' }, { kind: 'L', label: 'L_2' }, { kind: 'L', label: `L_${n}` }], U: 'U = 230 V' }), { ask: 'U' });
  }

  const PAIRS = (() => {
    const c = [4, 6, 8, 10, 12, 15, 20, 24, 30, 40, 60, 80, 100, 120, 150, 200, 300], out = [];
    c.forEach(a => c.forEach(b => { if (a <= b && (a * b) % (a + b) === 0) out.push([a, b, a * b / (a + b)]); }));
    return out;
  })();

  function parCalc(v = rnd.int(0, 5)) {
    const P = (labels, U) => Circ.parallel({ comps: labels.map(l => ({ kind: 'R', label: l })), U });
    if (v === 0) {
      let [a, b, g] = rnd.pick(PAIRS); if (Math.random() < 0.5) [a, b] = [b, a];
      return calc('p_rges', 'parallel', 'Parallelschaltung: Wie groß ist der Gesamtwiderstand?', g, 'Ω',
        `R_ges = (R_1 · R_2) / (R_1 + R_2) = (${a} · ${b}) / (${a} + ${b}) Ω = ${a * b} / ${a + b} Ω = ${g} Ω. Check: kleiner als ${Math.min(a, b)} Ω ✓`,
        P([`R_1 = ${a} Ω`, `R_2 = ${b} Ω`]), { ask: 'R_ges', time: 110, base: 200 });
    }
    if (v === 1) {
      const n = rnd.pick([2, 3, 4]);
      const Rv = rnd.pick([12, 24, 30, 36, 48, 60, 90, 100, 120, 200, 300].filter(x => x % n === 0));
      return calc('p_rges_n', 'parallel', `${n} gleiche Widerstände mit je ${Rv} Ω sind parallel geschaltet. Wie groß ist R_ges?`, Rv / n, 'Ω',
        `Bei n gleichen Widerständen parallel gilt: R_ges = R / n = ${Rv} Ω / ${n} = ${fmt(Rv / n)} Ω`,
        P(Array.from({ length: n }, () => `${Rv} Ω`)), { ask: 'R_ges' });
    }
    if (v === 2 || v === 3) {
      const n = rnd.pick([2, 3]), Is = rnd.sample([0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1, 1.2, 1.5, 2], n), sum = Is.reduce((a, b) => a + b, 0);
      if (v === 2) return calc('p_knoten', 'parallel', 'Parallelschaltung: Wie groß ist der Gesamtstrom I?', sum, 'A',
        `Knotenregel: I = ${Is.map((x, i) => `I_${i + 1}`).join(' + ')} = ${Is.map(x => fmt(x) + ' A').join(' + ')} = ${fmt(sum)} A`,
        P(Is.map((x, i) => `I_${i + 1} = ${fmt(x)} A`)), { ask: 'I' });
      const k = n - 1;
      return calc('p_knoten2', 'parallel', `Parallelschaltung: Der Gesamtstrom ist I = ${fmt(sum)} A. Wie groß ist I_${n}?`, Is[k], 'A',
        `Knotenregel: I = ${Is.map((x, i) => `I_${i + 1}`).join(' + ')} → I_${n} = ${fmt(sum)} A − ${Is.slice(0, k).map(x => fmt(x) + ' A').join(' − ')} = ${fmt(Is[k])} A`,
        P(Is.map((x, i) => (i === k ? `I_${n} = ?` : `I_${i + 1} = ${fmt(x)} A`))), { ask: `I_${n}` });
    }
    const U = rnd.pick([12, 24, 230]);
    const cand = [4, 6, 8, 10, 12, 15, 20, 23, 24, 30, 40, 46, 48, 60, 80, 115, 120, 230, 240, 460]
      .filter(r => isNice(U / r, 2) && U / r <= 10 && U / r >= 0.1);
    const [r1, r2] = rnd.sample(cand, 2), i1 = U / r1, i2 = U / r2;
    const svg = P([`R_1 = ${r1} Ω`, `R_2 = ${r2} Ω`], `U = ${U} V`);
    if (v === 4) return calc('p_zweig', 'parallel', `Parallelschaltung an U = ${U} V. Wie groß ist der Strom I_2 durch R_2?`, i2, 'A',
      `Parallel liegt an jedem Zweig die volle Spannung: U_2 = U = ${U} V → I_2 = U / R_2 = ${U} V / ${r2} Ω = ${fmt(i2)} A`, svg, { ask: 'I_2', time: 90 });
    return calc('p_iges', 'parallel', `Parallelschaltung an U = ${U} V. Wie groß ist der Gesamtstrom I?`, i1 + i2, 'A',
      `I_1 = ${U} V / ${r1} Ω = ${fmt(i1)} A, I_2 = ${U} V / ${r2} Ω = ${fmt(i2)} A → I = I_1 + I_2 = ${fmt(i1 + i2)} A`, svg, { ask: 'I', time: 120, base: 200 });
  }

  function mixedRges() {
    const [a, b, g] = rnd.pick(PAIRS.filter(p => p[0] >= 6 && p[1] <= 120));
    const r1 = rnd.pick([10, 20, 30, 40, 50]);
    return calc('g_rges', 'gemischt', 'Gemischte Schaltung: R_1 liegt in Reihe, R_2 und R_3 sind parallel. Wie groß ist R_ges?', r1 + g, 'Ω',
      `Erst den Parallel-Teil: R_23 = (${a} · ${b}) / (${a} + ${b}) Ω = ${g} Ω. Dann Reihe: R_ges = R_1 + R_23 = ${r1} Ω + ${g} Ω = ${r1 + g} Ω`,
      Circ.mixed({ comps: [{ kind: 'R', label: `R_1 = ${r1} Ω` }, { kind: 'R', label: `R_2 = ${a} Ω` }, { kind: 'R', label: `R_3 = ${b} Ω` }] }),
      { ask: 'R_ges', time: 130, base: 200 });
  }

  /* ---------------- Antippen-Aufgaben ---------------- */
  function pickReihe() {
    const vals = rnd.sample([10, 20, 30, 40, 50, 60, 80, 100], 3), big = Math.random() < 0.6;
    const target = big ? Math.max(...vals) : Math.min(...vals), idx = vals.indexOf(target);
    return {
      id: 'r_pick', topic: 'reihe', type: 'pick', time: 25, base: 100,
      prompt: `Reihenschaltung: An welchem Widerstand liegt die <b>${big ? 'GRÖSSTE' : 'KLEINSTE'}</b> Spannung? Tippe ihn an!`,
      comps: vals.map((x, i) => ({ id: 'R' + (i + 1), kind: 'R', label: `R_${i + 1} = ${x} Ω`, click: true })),
      render: comps => Circ.series({ comps, U: 'U = 24 V' }), correct: ['R' + (idx + 1)],
      explain: `In Reihe fließt überall derselbe Strom. Mit U = R · I gilt: ${big ? 'größter' : 'kleinster'} Widerstand → ${big ? 'größte' : 'kleinste'} Spannung. Also R_${idx + 1} = ${target} Ω.`
    };
  }

  function pickPar() {
    const vals = rnd.sample([10, 20, 30, 40, 50, 60, 80, 100], 3), big = Math.random() < 0.6;
    const target = big ? Math.min(...vals) : Math.max(...vals), idx = vals.indexOf(target);
    return {
      id: 'p_pick', topic: 'parallel', type: 'pick', time: 25, base: 100,
      prompt: `Parallelschaltung: Durch welchen Widerstand fließt der <b>${big ? 'GRÖSSTE' : 'KLEINSTE'}</b> Strom? Tippe ihn an!`,
      comps: vals.map((x, i) => ({ id: 'R' + (i + 1), kind: 'R', label: `R_${i + 1} = ${x} Ω`, click: true })),
      render: comps => Circ.parallel({ comps, U: 'U = 24 V' }), correct: ['R' + (idx + 1)],
      explain: `An allen Zweigen liegt dieselbe Spannung. Mit I = U / R gilt: ${big ? 'kleinster' : 'größter'} Widerstand → ${big ? 'größter' : 'kleinster'} Strom. Also R_${idx + 1} = ${target} Ω.`
    };
  }

  function lamps(topo = rnd.pick(['series', 'parallel', 'mixed'])) {
    const broken = rnd.int(0, 2), ids = ['L1', 'L2', 'L3'];
    let correct, explain, render, id, topic;
    if (topo === 'series') {
      id = 'l_reihe'; topic = 'reihe'; correct = [];
      explain = 'Reihenschaltung: Es gibt nur einen Stromweg. Ist eine Lampe kaputt, ist der Kreis unterbrochen → ALLE aus.';
      render = c => Circ.series({ comps: c, U: 'U = 230 V' });
    } else if (topo === 'parallel') {
      id = 'l_parallel'; topic = 'parallel'; correct = ids.filter((x, i) => i !== broken);
      explain = 'Parallelschaltung: Jeder Zweig ist ein eigener Stromweg. Die anderen Lampen leuchten weiter.';
      render = c => Circ.parallel({ comps: c, U: 'U = 230 V' });
    } else {
      id = 'l_gemischt'; topic = 'gemischt';
      render = c => Circ.mixed({ comps: c, U: 'U = 230 V' });
      if (broken === 0) { correct = []; explain = 'L_1 liegt im Hauptstromweg (in Reihe). Ist sie kaputt, fließt gar kein Strom mehr → alle aus.'; }
      else {
        const other = broken === 1 ? 3 : 2;
        correct = ['L1', 'L' + other];
        explain = `L_2 und L_3 sind parallel. Fällt L_${broken + 1} aus, fließt der Strom weiter über L_1 und L_${other}.`;
      }
    }
    const comps = ids.map((x, i) => ({ id: x, kind: 'L', label: `L_${i + 1}`, broken: i === broken, click: i !== broken }));
    return {
      id, topic, type: 'lamps', time: 30, base: 100, comps, render, correct, explain,
      prompt: `<b>L_${broken + 1} ist durchgebrannt!</b> Welche Lampen leuchten noch? Tippe sie an – oder keine – und bestätige.`
    };
  }

  /* ---------------- Schaltbild-Auswahl ---------------- */
  function meterTask(v = rnd.int(0, 2)) {
    const lamp = [{ kind: 'L' }], two = [{ kind: 'R', label: 'R_1' }, { kind: 'R', label: 'R_2' }];
    const mk = (svg, ok, note) => ({ svg, ok, note });
    let id, prompt, opts, explain;
    if (v === 0) {
      id = 'v_strom'; prompt = 'Welche Schaltung misst den <b>Strom durch die Lampe</b> richtig?';
      opts = [mk(Circ.series({ comps: lamp, meter: 'A_main', w: 300 }), true, 'A in Reihe ✓'),
        mk(Circ.series({ comps: lamp, meter: 'Apar_0', w: 300 }), false, 'A parallel → Kurzschluss!'),
        mk(Circ.series({ comps: lamp, meter: 'V_series', w: 300 }), false, 'V statt A'),
        mk(Circ.series({ comps: lamp, meter: 'V_0', w: 300 }), false, 'misst die Spannung')];
      explain = 'Strommesser (A) immer IN REIHE – der Strom muss durch das Messgerät fließen.';
    } else if (v === 1) {
      id = 'v_spannung'; prompt = 'Welche Schaltung misst die <b>Spannung an R_2</b> richtig?';
      opts = [mk(Circ.series({ comps: two, meter: 'V_1', w: 300 }), true, 'V parallel zu R_2 ✓'),
        mk(Circ.series({ comps: two, meter: 'V_0', w: 300 }), false, 'misst an R_1'),
        mk(Circ.series({ comps: two, meter: 'V_series', w: 300 }), false, 'V in Reihe'),
        mk(Circ.series({ comps: two, meter: 'Apar_1', w: 300 }), false, 'A parallel → Kurzschluss!')];
      explain = 'Spannungsmesser (V) immer PARALLEL zu dem Bauteil, an dem du messen willst.';
    } else {
      id = 'v_gesamt'; prompt = 'Parallelschaltung: Welche Schaltung misst den <b>Gesamtstrom</b> richtig?';
      opts = [mk(Circ.parallel({ comps: two, meter: 'A_main', w: 340 }), true, 'A in der Hauptleitung ✓'),
        mk(Circ.parallel({ comps: two, meter: 'Abr_0', w: 340 }), false, 'misst nur I_1'),
        mk(Circ.parallel({ comps: two, meter: 'V_main', w: 340 }), false, 'V statt A'),
        mk(Circ.parallel({ comps: two, meter: 'Aside_0', w: 340 }), false, 'A parallel → Kurzschluss!')];
      explain = 'Gesamtstrom → Amperemeter in die Hauptleitung, VOR die Verzweigung.';
    }
    return { id, topic: 'mess', type: 'choice', visual: true, prompt, options: rnd.shuffle(opts), explain, time: 30, base: 100 };
  }

  function build(v = rnd.pick([0, 0, 1, 2])) {
    const R0 = rnd.pick([6, 12, 30, 60, 90]);
    const nets = [
      { k: 'S3', v: 3 * R0, ex: `alle in Reihe: ${R0} + ${R0} + ${R0} = ${3 * R0} Ω` },
      { k: 'P3', v: R0 / 3, ex: `alle parallel: ${R0} Ω / 3 = ${fmt(R0 / 3)} Ω` },
      { k: 'S1P2', v: R0 * 1.5, ex: `einer in Reihe + zwei parallel: ${R0} Ω + ${R0} Ω / 2 = ${fmt(R0 * 1.5)} Ω` },
      { k: 'PS21', v: R0 * 2 / 3, ex: `zwei in Reihe, parallel zu einem: (${2 * R0} · ${R0}) / (${2 * R0} + ${R0}) Ω = ${fmt(R0 * 2 / 3)} Ω` }
    ];
    let target, prompt, id;
    if (v === 0) { target = rnd.pick(nets); id = 'b_ziel'; prompt = `Du hast 3 Widerstände mit je ${R0} Ω. Du brauchst genau <b>${fmt(target.v)} Ω</b>. Welche Schaltung baust du?`; }
    else if (v === 1) { target = nets[1]; id = 'b_min'; prompt = `3 Widerstände mit je ${R0} Ω: Welche Schaltung hat den <b>KLEINSTEN</b> Gesamtwiderstand?`; }
    else { target = nets[0]; id = 'b_max'; prompt = `3 Widerstände mit je ${R0} Ω: Welche Schaltung hat den <b>GRÖSSTEN</b> Gesamtwiderstand?`; }
    const options = nets.map(n => ({ svg: Circ.network(n.k), ok: n === target, note: `= ${fmt(n.v)} Ω` }));
    return { id, topic: 'gemischt', type: 'choice', visual: true, prompt, options: rnd.shuffle(options), explain: 'Richtig ist: ' + target.ex, time: 45, base: 150 };
  }

  /* ---------------- Multiple Choice ---------------- */
  function mcTask(q) {
    return { id: q.id, topic: q.topic, type: 'choice', prompt: q.q, options: rnd.shuffle(q.a.map((t, i) => ({ html: t, ok: i === 0 }))), explain: q.ex, time: 25, base: 100 };
  }
  const mcSample = (topics, n) => rnd.sample(MC.filter(q => topics.includes(q.topic)), n).map(mcTask);

  /* ---------------- Aufträge ---------------- */
  const MISSION_TASKS = {
    werkstatt() {
      const [a, b] = rnd.sample([0, 1, 2, 3], 2);
      return [mcSample(['ohm'], 1)[0], ohm(a), meterTask(), ohm(b), mcSample(['mess'], 1)[0]];
    },
    spaeti() {
      const [a, b] = rnd.sample([0, 1, 2, 3, 4, 5], 2), m = mcSample(['reihe'], 2);
      return [m[0], reiheCalc(a), Math.random() < 0.5 ? pickReihe() : lamps('series'), reiheCalc(b), m[1]];
    },
    hochhaus() {
      const [a, b] = rnd.sample([0, 1, 2, 3, 4, 5], 2), m = mcSample(['parallel'], 2);
      return [m[0], parCalc(a), Math.random() < 0.5 ? pickPar() : lamps('parallel'), parCalc(b), m[1]];
    },
    baustelle() {
      return [build(0), mixedRges(), lamps('mixed'), build()];
    }
  };

  function arcade() {
    const L = rnd.sample(SORT.filter(c => c.a === 'L'), 5), R = rnd.sample(SORT.filter(c => c.a === 'R'), 5);
    const sort = rnd.shuffle([...L, ...R]).map(c => ({ id: c.id, text: c.t, side: c.a, topic: c.a === 'L' ? 'reihe' : 'parallel', ex: '' }));
    const facts = rnd.sample(FACTS, 8).map(f => ({ id: f.id, text: f.t, side: f.a ? 'R' : 'L', ex: f.ex || '', topic: f.topic }));
    return { sort, facts };
  }

  function boss() {
    let a, b, g, r1, I, U, U23, I2, t = 0;
    const pairs = PAIRS.filter(p => p[0] >= 6 && p[1] <= 120 && p[2] >= 4);
    do {
      [a, b, g] = rnd.pick(pairs);
      if (Math.random() < 0.5) [a, b] = [b, a];
      r1 = rnd.pick([10, 12, 15, 20, 24, 30, 40, 50, 60]);
      I = rnd.pick([0.2, 0.25, 0.4, 0.5, 0.8, 1, 1.2, 1.5, 2, 2.5, 3]);
      U = (r1 + g) * I; U23 = g * I; I2 = U23 / a; t++;
    } while ((!isNice(U, 0) || U > 230 || U < 6 || !isNice(I2, 2) || !isNice(U23, 1)) && t < 800);
    const Rg = r1 + g, U1 = I * r1;
    const svg = Circ.mixed({ comps: [{ kind: 'R', label: `R_1 = ${r1} Ω` }, { kind: 'R', label: `R_2 = ${a} Ω` }, { kind: 'R', label: `R_3 = ${b} Ω` }], U: `U = ${U} V` });
    const steps = [
      { id: 'boss_r23', topic: 'parallel', ask: 'R_23', unit: 'Ω', answer: g, prompt: 'Schritt 1: R_2 und R_3 sind parallel. Fasse sie zusammen: R_23 = ?', explain: `R_23 = (R_2 · R_3) / (R_2 + R_3) = (${a} · ${b}) / (${a} + ${b}) Ω = ${g} Ω` },
      { id: 'boss_rges', topic: 'gemischt', ask: 'R_ges', unit: 'Ω', answer: Rg, prompt: 'Schritt 2: R_1 liegt in Reihe zu R_23. Gesamtwiderstand R_ges = ?', explain: `R_ges = R_1 + R_23 = ${r1} Ω + ${g} Ω = ${Rg} Ω` },
      { id: 'boss_i', topic: 'ohm', ask: 'I', unit: 'A', answer: I, prompt: 'Schritt 3: Wie groß ist der Gesamtstrom I?', explain: `I = U / R_ges = ${U} V / ${Rg} Ω = ${fmt(I)} A` },
      { id: 'boss_u1', topic: 'reihe', ask: 'U_1', unit: 'V', answer: U1, prompt: 'Schritt 4: Spannung an R_1: U_1 = ?', explain: `U_1 = I · R_1 = ${fmt(I)} A · ${r1} Ω = ${fmt(U1)} V` },
      { id: 'boss_u23', topic: 'reihe', ask: 'U_23', unit: 'V', answer: U23, prompt: 'Schritt 5: Spannung am Parallel-Teil: U_23 = ?', explain: `Maschenregel: U_23 = U − U_1 = ${U} V − ${fmt(U1)} V = ${fmt(U23)} V` },
      { id: 'boss_i2', topic: 'parallel', ask: 'I_2', unit: 'A', answer: I2, prompt: 'Schritt 6: Strom durch R_2: I_2 = ?', explain: `I_2 = U_23 / R_2 = ${fmt(U23)} V / ${a} Ω = ${fmt(I2)} A` }
    ];
    return { svg, steps };
  }

  /* ---------------- Eingabe prüfen ---------------- */
  function parseNum(s) {
    s = String(s).trim().replace(/\s+/g, '').replace(/[a-zA-ZΩµ]+$/, '').replace(',', '.').replace(/\.$/, '');
    if (!/^-?\d*\.?\d+$/.test(s)) return NaN;
    return parseFloat(s);
  }
  function checkNum(val, ans) {
    if (!isFinite(val)) return false;
    const tol = Math.max(0.011, Math.abs(ans) * 0.02);
    return Math.abs(val - ans) <= tol;
  }

  /* ---------------- Klartext für die Lehrkraft-Ansicht ---------------- */
  const LABELS = {
    o_strom: 'Ohm: Strom I = U / R', o_spannung: 'Ohm: Spannung U = R · I', o_widerstand: 'Ohm: Widerstand R = U / I', o_milli: 'Ohm: Rechnen mit kΩ und mA',
    r_rges: 'Reihe: Gesamtwiderstand', r_strom: 'Reihe: Strom aus U und R_ges', r_teilspannung: 'Reihe: Teilspannung U_1', r_masche: 'Reihe: Maschenregel',
    r_r2: 'Reihe: fehlender Widerstand', r_kette: 'Reihe: Spannung je Lampe (Lichterkette)',
    p_rges: 'Parallel: Gesamtwiderstand (2 Widerstände)', p_rges_n: 'Parallel: n gleiche Widerstände', p_knoten: 'Parallel: Knotenregel (Gesamtstrom)',
    p_knoten2: 'Parallel: fehlender Zweigstrom', p_zweig: 'Parallel: Zweigstrom I = U / R', p_iges: 'Parallel: Gesamtstrom aus U, R_1, R_2',
    g_rges: 'Gemischt: Gesamtwiderstand', r_pick: 'Reihe: Wo liegt die größte/kleinste Spannung?', p_pick: 'Parallel: Wo fließt der größte/kleinste Strom?',
    l_reihe: 'Reihe: Lampe kaputt – was leuchtet?', l_parallel: 'Parallel: Lampe kaputt – was leuchtet?', l_gemischt: 'Gemischt: Lampe kaputt – was leuchtet?',
    v_strom: 'Messen: Strom durch Lampe (Schaltbild)', v_spannung: 'Messen: Spannung an R_2 (Schaltbild)', v_gesamt: 'Messen: Gesamtstrom Parallel (Schaltbild)',
    b_ziel: 'Baustelle: Ziel-Widerstand bauen', b_min: 'Baustelle: kleinster Gesamtwiderstand', b_max: 'Baustelle: größter Gesamtwiderstand',
    boss_r23: 'Boss: R_23 (parallel)', boss_rges: 'Boss: R_ges gemischt', boss_i: 'Boss: Gesamtstrom', boss_u1: 'Boss: U_1', boss_u23: 'Boss: U_23 (Maschenregel)', boss_i2: 'Boss: Zweigstrom I_2'
  };
  MC.forEach(q => { LABELS[q.id] = 'Frage: ' + q.q; });
  SORT.forEach(c => { LABELS[c.id] = 'Sortieren: ' + c.t + ' → ' + (c.a === 'L' ? 'Reihe' : 'Parallel'); });
  FACTS.forEach(f => { LABELS[f.id] = 'Fakt/Fake: ' + f.t + ' → ' + (f.a ? 'Fakt' : 'Fake'); });

  return { MISSION_TASKS, arcade, boss, parseNum, checkNum, fmt, sub, LABELS, rnd, MC, PAIRS, isNice };
})();
