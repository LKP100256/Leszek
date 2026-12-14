/* Progress – animacje wzorców ruchowych (v1.12).
   Schematyczna sylwetka 2D w płaszczyźnie ruchu: z boku (strzałkowa), z przodu / z tyłu (czołowa), z góry (poprzeczna).
   Cykl: koncentryczna (mięsień się skraca, 1,2 s) → pauza → ekscentryczna (wydłuża się pod kontrolą, 2,4 s) → pauza.
   Mięsień = czerwone wrzeciono między przyczepami – grubieje, gdy się skraca.
   shortcut: sylwetka 2D zamiast modelu 3D (model 3D nie ma szkieletu) – do wymiany, gdy będzie model z kośćmi. */
(function () {
  'use strict';
  const RAD = Math.PI / 180, f = v => (+v).toFixed(1);
  const pt = (p, l, a) => [p[0] + l * Math.sin(a * RAD), p[1] + l * Math.cos(a * RAD)]; // a: 0 w dół, 90 w przód (w prawo), 180 w górę, −90 w tył
  const obr = (q, c, d) => { const s = Math.sin(d * RAD), k = Math.cos(d * RAD), x = q[0] - c[0], y = q[1] - c[1]; return [c[0] + x * k - y * s, c[1] + x * s + y * k]; };
  // punkt na odcinku p→q (ułamek u) przesunięty prostopadle o o (dla kierunku w dół: + = w prawo)
  const wz = (p, q, u, o) => { const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1; return [p[0] + dx * u + dy / l * (o || 0), p[1] + dy * u - dx / l * (o || 0)]; };
  const ease = t => t * t * (3 - 2 * t);
  const DEF = { tr: 0, sp: 0, sh: 0, el: 0, wr: 0, sup: 0, hp: 0, kn: 0, pf: 0, nk: 0, ab: 0, elF: 0, lf: 0, ev: 0, ur: 0, sx: 0, hab: 0, hz: 0, elH: 0, ro: 0, rt: 0 };

  // ==== SZKIELETY ===========================================================
  function bok(P, o) { // z boku, przodem w prawo
    const H = [96, 100], at = 180 - P.tr, M = pt(H, 26, at), up = at - P.sp, S = pt(M, 26, up), hu = up - P.nk;
    const N = pt(S, 6, up - P.nk * 0.5), G = pt(N, 10, hu);
    const au = -(P.tr + P.sp) + P.sh, E = pt(S, 28, au), af = au + P.el, W = pt(E, 25, af), X = pt(W, 9, af + P.wr);
    const noga = (hp, kn, pf) => { const K = pt(H, 42, hp), as = hp - kn, A = pt(K, 40, as), s = o.plasko ? as : pf; return { K, A, T: pt(A, 15, as + 90 - s), Pi: pt(A, 5, as - 90 - s) }; };
    const L = noga(P.hp, P.kn, P.pf), L2 = o.obie ? L : noga(0, 0, 0);
    const R = { H, M, S, N, G, E, W, X, af, hu, K: L.K, A: L.A, T: L.T, Pi: L.Pi, K2: L2.K, A2: L2.A, T2: L2.T, Pi2: L2.Pi,
      I: pt(H, 7, -80 - P.tr), J: pt(H, 8, 100 - P.tr), Q: pt(G, 8, hu - 225), Mo: pt(S, 6, 90 - P.tr - P.sp) };
    let d = [0, 0];
    if (o.kotw === 'siedzi') d = [-10, 16];
    else if (o.kotw === 'palce') d = [118 - R.T[0], 186 - R.T[1]];
    else if (o.kotw === 'piety') d = [104 - R.Pi[0], 186 - R.Pi[1]];
    else d = [118 - R.T2[0], 186 - R.T2[1]];
    for (const k in R) if (Array.isArray(R[k])) R[k] = [R[k][0] + d[0], R[k][1] + d[1]];
    return R;
  }
  function przod(P) { // z przodu i z tyłu (ten sam szkielet, z tyłu rysuję łopatki)
    const H = [100, 106], a1 = 180 - P.lf * 0.45, M = pt(H, 26, a1), a2 = 180 - P.lf, N = pt(M, 26, a2), G = pt(N, 15, a2), R = { H, M, N, G };
    for (const s of [1, -1]) {
      const k = s > 0 ? 'r' : 'l', Sx = pt(pt(N, 19, a2 - 90 * s), P.ev, a2), au = a2 - 180 + s * P.ab, E = pt(Sx, 28, au), W = pt(E, 25, au + s * P.elF);
      const Hx = pt(H, 10, 90 * s), hb = s > 0 ? P.hab : 0, K = pt(Hx, 42, s * hb), A = pt(K, 40, s * hb);
      const U = [N[0] + s * (5 + P.sx), N[1] + 8 - P.ev], ro = q => obr(q, U, -s * P.ur);
      Object.assign(R, { ['S' + k]: Sx, ['E' + k]: E, ['W' + k]: W, ['H' + k]: Hx, ['K' + k]: K, ['A' + k]: A, ['T' + k]: pt(A, 9, 90 * s),
        ['U' + k]: U, ['L' + k]: ro([U[0] + s * 15, U[1] + 3]), ['D' + k]: ro([U[0] + s * 3, U[1] + 27]), ['B' + k]: ro([U[0] + s * 1.5, U[1] + 14]) });
    }
    return R;
  }
  function gora(P, o) { // z góry, przodem do góry ekranu
    const C = [100, 118], ob = q => obr([C[0] + q[0], C[1] + q[1]], C, P.rt), R = { C, G: ob([0, -3]) };
    for (const s of [1, -1]) {
      const k = s > 0 ? 'r' : 'l', Sx = ob([s * 24, 0]);
      let E, W;
      if (o.lokiec) { E = ob([s * 24, -2]); W = pt(E, 25, 180 - s * P.ro - P.rt); }
      else { const a = 180 - s * P.hz - P.rt; E = pt(Sx, 28, a); W = pt(E, 25, a + s * P.elH); }
      Object.assign(R, { ['S' + k]: Sx, ['E' + k]: E, ['W' + k]: W, ['H' + k]: [C[0] + s * 15, C[1] + 5] });
    }
    return R;
  }
  function dlon(P) { return { C: [100, 104], a: P.sup }; }
  const RIG = { bok, przod, tyl: przod, gora, dlon };
  const WIDOK = { bok: 'widok z boku', przod: 'widok z przodu', tyl: 'widok z tyłu', gora: 'widok z góry', dlon: 'widok wzdłuż przedramienia' };

  // ==== RUCHY ===============================================================
  // a – rozciągnięcie (start), b – skurcz; m(R) – przyczepy mięśnia; mm(R, k, s) – to samo dla obu stron (k: r/l, s: ±1)
  const S2 = { hp: 90, kn: 90 }, siad = x => Object.assign({}, S2, x);
  const SPEC = {
    lok_zg: { n: 'Zgięcie łokcia (uginanie)', v: 'bok', a: { el: 6 }, b: { el: 140 }, sprz: 'hantla', m: R => [wz(R.S, R.E, 0.25, 4), wz(R.E, R.W, 0.22, 3)] },
    lok_zg_za: { n: 'Zgięcie łokcia z ramieniem za tułowiem (uginanie na skosie)', v: 'bok', kotw: 'siedzi', lawka: 'skos', a: siad({ tr: -35, sh: -35, el: 6 }), b: { el: 135 }, sprz: 'hantla', m: R => [wz(R.S, R.E, 0.04, 4), wz(R.E, R.W, 0.22, 3)] },
    lok_zg_przed: { n: 'Zgięcie łokcia z ramieniem przed tułowiem (modlitewnik)', v: 'bok', kotw: 'siedzi', lawka: 'modlitewnik', a: siad({ tr: 6, sh: 52, el: 14 }), b: { el: 128 }, sprz: 'hantla', m: R => [wz(R.S, R.E, 0.25, 4), wz(R.E, R.W, 0.22, 3)] },
    lok_wy: { n: 'Wyprost łokcia (prostowanie na wyciągu)', v: 'bok', a: { sh: -6, el: 112 }, b: { el: 2 }, sprz: 'linka', m: R => [wz(R.S, R.E, 0.12, -4), wz(R.E, R.W, 0, -4)] },
    lok_wy_nad: { n: 'Wyprost łokcia z ramieniem nad głową', v: 'bok', a: { sh: 165, el: 140 }, b: { el: 4 }, sprz: 'hantla', m: R => [wz(R.S, R.E, 0.04, -4), wz(R.E, R.W, 0, -4)] },
    zg_ram: { n: 'Zgięcie ramienia (unoszenie w przód)', v: 'bok', a: { sh: 2 }, b: { sh: 95 }, sprz: 'hantla', m: R => [wz(R.M, R.S, 1, -5), wz(R.S, R.E, 0.45, 3)] },
    wyprost_ram: { n: 'Wyprost ramienia (ściąganie prostymi rękami)', v: 'bok', a: { sh: 150 }, b: { sh: -15 }, sprz: 'linka', m: R => [wz(R.H, R.M, 0.5, 7), wz(R.S, R.E, 0.22, -2)] },
    pullover: { n: 'Wyprost ramienia z uniesienia (pullover)', v: 'bok', a: { sh: 165, el: 14 }, b: { sh: 22 }, sprz: 'hantla', m: R => [wz(R.H, R.M, 0.95, -7), wz(R.S, R.E, 0.25, 3)] },
    skos: { n: 'Wyciskanie na skosie dodatnim', v: 'bok', kotw: 'siedzi', lawka: 'skos', a: siad({ tr: -40, sh: -12, el: 118 }), b: { sh: 105, el: 8 }, sprz: 'hantla', m: R => [wz(R.M, R.S, 1, -5), wz(R.S, R.E, 0.3, 3)] },
    kreg_wy: { n: 'Wyprost kręgosłupa', v: 'bok', a: { tr: 55, sp: 28, sh: 83 }, b: { tr: 0, sp: -5, sh: -5 }, m: R => [wz(R.H, R.M, 0.15, 6), wz(R.M, R.S, 0.85, 6)] },
    kreg_izo: { n: 'Proste plecy pod ciężarem (izometria)', v: 'bok', izo: 1, obie: 1, kotw: 'palce', plasko: 1, a: { tr: 50, hp: 14, kn: 14, sh: 50 }, b: {}, sprz: 'sztanga', m: R => [wz(R.H, R.M, 0.15, 6), wz(R.M, R.S, 0.85, 6)] },
    kreg_zg: { n: 'Zgięcie kręgosłupa (spięcie brzucha)', v: 'bok', a: { sp: -10, sh: 25, el: 135 }, b: { tr: 12, sp: 52 }, m: R => [wz(R.H, R.M, 0.1, -6), wz(R.M, R.S, 0.75, -6)] },
    bio_wy: { n: 'Wyprost biodra (martwy ciąg na prostych nogach)', v: 'bok', obie: 1, kotw: 'palce', plasko: 1, a: { tr: 72, hp: 16, kn: 16, sh: 72 }, b: { tr: 0, hp: 3, kn: 3, sh: 0 }, sprz: 'sztanga', m: R => [R.I, wz(R.K, R.A, 0.12, -3)] },
    bio_wy_kol: { n: 'Wyprost biodra przy zgiętym kolanie (przysiad)', v: 'bok', obie: 1, kotw: 'palce', plasko: 1, a: { tr: 42, hp: 100, kn: 126, sh: 62, el: 118 }, b: { tr: 4, hp: 0, kn: 0 }, sprz: 'hantla', m: R => [R.I, wz(R.H, R.K, 0.35, -6)] },
    bio_zg: { n: 'Zgięcie biodra (unoszenie kolana)', v: 'bok', a: { hp: 0, kn: 2 }, b: { hp: 100, kn: 95 }, m: R => [wz(R.H, R.M, 0.45, -4), wz(R.H, R.K, 0.3, 4)] },
    kol_wy: { n: 'Wyprost kolana (prostowanie nóg na maszynie)', v: 'bok', kotw: 'siedzi', lawka: 'siedzisko', a: siad({ tr: -8, kn: 95 }), b: { kn: 0 }, m: R => [wz(R.H, R.K, 0.12, 4), wz(R.K, R.A, 0.12, 3)] },
    kol_wy_proste: { n: 'Wyprost kolana przy wyprostowanym biodrze', v: 'bok', a: { kn: 100 }, b: { kn: 0 }, m: R => [R.J, wz(R.K, R.A, 0.12, 3)] },
    kol_zg: { n: 'Zgięcie kolana (uginanie nóg)', v: 'bok', a: { kn: 0 }, b: { kn: 110 }, m: R => [R.I, wz(R.K, R.A, 0.12, -3)] },
    lydka: { n: 'Zgięcie podeszwowe stopy przy prostym kolanie (wspięcia stojąc)', v: 'bok', obie: 1, kotw: 'palce', a: { pf: -12 }, b: { pf: 35 }, m: R => [wz(R.H, R.K, 0.86, -4), R.Pi] },
    lydka_siedz: { n: 'Zgięcie podeszwowe przy zgiętym kolanie (wspięcia siedząc)', v: 'bok', obie: 1, kotw: 'palce', lawka: 'siedzisko', a: siad({ pf: -12 }), b: { pf: 35 }, m: R => [wz(R.K, R.A, 0.18, -3), R.Pi] },
    stopa_grzb: { n: 'Zgięcie grzbietowe stopy (unoszenie palców)', v: 'bok', obie: 1, kotw: 'piety', a: { pf: 22 }, b: { pf: -28 }, m: R => [wz(R.K, R.A, 0.15, 3), wz(R.A, R.T, 0.45, 2)] },
    szyja: { n: 'Zgięcie szyi', v: 'bok', zoom: ['M', 'G', 'Q'], a: { nk: -20 }, b: { nk: 35 }, m: R => [R.Q, R.Mo] },
    nadg_zg: { n: 'Zgięcie nadgarstka (dłoń w górę)', v: 'bok', kotw: 'siedzi', lawka: 'siedzisko', zoom: ['S', 'E', 'W', 'X'], a: siad({ sh: 30, el: 60, wr: -50 }), b: { wr: 55 }, sprz: 'hantla', m: R => [wz(R.E, R.W, 0.1, 2), wz(R.W, R.X, 0.55, 2)] },
    nadg_wy: { n: 'Wyprost nadgarstka (dłoń w dół)', v: 'bok', kotw: 'siedzi', lawka: 'siedzisko', zoom: ['S', 'E', 'W', 'X'], a: siad({ sh: 30, el: 60, wr: -45 }), b: { wr: 40 }, sprz: 'hantla', m: R => [wz(R.E, R.W, 0.1, 2), wz(R.W, R.X, 0.55, 2)] },
    chwyt: { n: 'Chwyt izometryczny', v: 'bok', izo: 1, zoom: ['E', 'W', 'X'], a: { el: 4, wr: 25 }, b: {}, sprz: 'sztanga', m: R => [wz(R.E, R.W, 0.1, 2), wz(R.W, R.X, 0.4, 2)] },
    supinacja: { n: 'Supinacja przedramienia (obrót dłoni w górę)', v: 'dlon', a: { sup: -90 }, b: { sup: 90 } },
    odw: { n: 'Odwodzenie ramienia (unoszenie bokiem)', v: 'przod', a: { ab: 8 }, b: { ab: 88 }, sprz: 'hantle', mm: (R, k, s) => [pt(R['S' + k], 3, 90 * s), wz(R['S' + k], R['E' + k], 0.45, 3 * s)] },
    odw_start: { n: 'Początek odwodzenia ramienia', v: 'przod', a: { ab: 0 }, b: { ab: 35 }, sprz: 'hantle', mm: (R, k, s) => [[R.N[0] + s * 9, R.N[1] + 3], wz(R['S' + k], R['E' + k], 0.12, 3 * s)] },
    wycisk_nad: { n: 'Wyciskanie nad głowę', v: 'przod', a: { ab: 82, elF: 98 }, b: { ab: 168, elF: 6 }, sprz: 'hantle', mm: (R, k, s) => [pt(R['S' + k], 3, 90 * s), wz(R['S' + k], R['E' + k], 0.4, 3 * s)] },
    przyw: { n: 'Przywodzenie ramienia z góry (ściąganie drążka)', v: 'tyl', a: { ab: 165, elF: 6 }, b: { ab: 35, elF: 145 }, sprz: 'drazek', mm: (R, k, s) => [[R.H[0] + s * 12, R.H[1] - 14], wz(R['S' + k], R['E' + k], 0.2, -3 * s)] },
    lop_el: { n: 'Unoszenie łopatek (szrugsy)', v: 'tyl', a: { ev: 0 }, b: { ev: 9 }, sprz: 'hantle', mm: (R, k, s) => [[R.N[0] + s * 3, R.N[1] - 12], R['L' + k]] },
    lop_dep: { n: 'Obniżanie łopatek', v: 'tyl', a: { ev: 5 }, b: { ev: -7 }, mm: (R, k, s) => [[R.M[0] + s * 2, R.M[1] + 10], R['D' + k]] },
    lop_ret: { n: 'Ściąganie łopatek (retrakcja)', v: 'tyl', a: { sx: 6 }, b: { sx: -5 }, mm: (R, k, s) => [[R.N[0] + s * 1, R.N[1] + 16], R['B' + k]] },
    lop_pro: { n: 'Wysuwanie łopatek (protrakcja)', v: 'tyl', a: { sx: -5 }, b: { sx: 7 }, mm: (R, k, s) => [[R.M[0] + s * 17, R.M[1] - 2], R['B' + k]] },
    lop_rot: { n: 'Rotacja łopatek ku górze przy unoszeniu ramion', v: 'tyl', a: { ab: 15 }, b: { ab: 165, ur: 45, ev: 3 }, mm: (R, k, s) => [[R.N[0] + s * 3, R.N[1] - 12], R['L' + k]] },
    tul_bok: { n: 'Zgięcie boczne tułowia', v: 'przod', a: { lf: -22 }, b: { lf: 26 }, m: R => [[R.H[0] + 13, R.H[1] - 6], wz(R.H, R.M, 1.05, -15)] },
    brzuch: { n: 'Napięcie brzucha (ciśnienie śródbrzuszne)', v: 'przod', izo: 1, a: {}, b: {} },
    bio_odw: { n: 'Odwodzenie biodra', v: 'przod', a: { hab: 0 }, b: { hab: 38 }, m: R => [[R.H[0] + 15, R.H[1] - 12], wz(R.Hr, R.Kr, 0.12, 4)] },
    bio_przyw: { n: 'Przywodzenie uda', v: 'przod', a: { hab: 38 }, b: { hab: 0 }, m: R => [[R.H[0] + 3, R.H[1] + 6], wz(R.Hr, R.Kr, 0.62, -4)] },
    przyw_poz: { n: 'Przywodzenie poziome (rozpiętki, wyciskanie)', v: 'gora', a: { hz: 95, elH: 12 }, b: { hz: 6 }, sprz: 'hantle', mm: (R, k, s) => [[R.C[0] + s * 3, R.C[1] - 6], wz(R['S' + k], R['E' + k], 0.3, 3 * s)] },
    odw_poz: { n: 'Odwodzenie poziome (odwrotne rozpiętki)', v: 'gora', a: { hz: 4, elH: 4 }, b: { hz: 100 }, sprz: 'hantle', mm: (R, k, s) => [[R.C[0] + s * 13, R.C[1] + 10], wz(R['S' + k], R['E' + k], 0.3, -3 * s)] },
    rot_zew: { n: 'Rotacja zewnętrzna ramienia', v: 'gora', lokiec: 1, a: { ro: -45 }, b: { ro: 65 }, sprz: 'linka', mm: (R, k, s) => [[R.C[0] + s * 12, R.C[1] + 12], wz(R['E' + k], R['W' + k], 0.15, -3 * s)] },
    rot_wew: { n: 'Rotacja wewnętrzna ramienia', v: 'gora', lokiec: 1, a: { ro: 65 }, b: { ro: -45 }, sprz: 'linka', mm: (R, k, s) => [[R.C[0] + s * 8, R.C[1] - 9], wz(R['E' + k], R['W' + k], 0.15, 3 * s)] },
    tul_rot: { n: 'Rotacja tułowia', v: 'gora', a: { rt: -32 }, b: { rt: 36 }, m: R => [[R.C[0] - 14, R.C[1] + 8], wz(R.Sr, R.Sl, 0.05, 6)] }
  };
  // tekst wzorca (miesnie.js) → animacja; kolejność: od najbardziej szczegółowych
  const MAPA = [
    [/supinacja/i, 'supinacja'], [/chwyt izometryczny|stabilizacja nadgarstka/i, 'chwyt'], [/zgięcie nadgarstka/i, 'nadg_zg'], [/wyprost nadgarstka/i, 'nadg_wy'],
    [/zgięcie łokcia z ramieniem za/i, 'lok_zg_za'], [/zgięcie łokcia z ramieniem przed/i, 'lok_zg_przed'], [/zgięcie łokcia/i, 'lok_zg'],
    [/wyprost łokcia z ramieniem nad/i, 'lok_wy_nad'], [/wyprost łokcia/i, 'lok_wy'],
    [/opuszczanie ramienia z uniesienia/i, 'przyw'], [/rotacja zewnętrzna ramienia/i, 'rot_zew'], [/rotacja wewnętrzna/i, 'rot_wew'],
    [/skos dodatni/i, 'skos'], [/przywodzenie poziome/i, 'przyw_poz'], [/odwodzenie ramienia z tyłu|odwodzenie poziome/i, 'odw_poz'],
    [/zgięcie i odwodzenie ramienia nad głową/i, 'wycisk_nad'], [/zwłaszcza start/i, 'odw_start'], [/odwodzenie ramienia/i, 'odw'],
    [/pullover|wyprost ramienia z uniesienia/i, 'pullover'], [/wyprost i przywodzenie ramienia|przywodzenie ramienia|przywodzenie \(pomocniczo\)/i, 'przyw'],
    [/wyprost ramienia/i, 'wyprost_ram'], [/zgięcie (i przywodzenie )?ramienia/i, 'zg_ram'],
    [/rotacja łopatki ku górze/i, 'lop_rot'], [/unoszenie łopatek|elewacja|unoszenie kąta górnego/i, 'lop_el'], [/obniżanie łopat/i, 'lop_dep'],
    [/retrakcja|ściąganie łopatek/i, 'lop_ret'], [/protrakcja|wysuwanie łopatki/i, 'lop_pro'],
    [/wyprost kręgosłupa/i, 'kreg_wy'], [/izometria|prostych pleców/i, 'kreg_izo'], [/zgięcie kręgosłupa/i, 'kreg_zg'], [/rotacja tułowia/i, 'tul_rot'],
    [/zgięcie boczne/i, 'tul_bok'], [/ściskanie jamy brzusznej/i, 'brzuch'],
    [/wyprost biodra przy głębokim zgięciu kolana/i, 'bio_wy_kol'], [/wyprost biodra/i, 'bio_wy'], [/odwodzenie biodra/i, 'bio_odw'],
    [/zgięcie (i odwodzenie )?biodra|zgięcie biodra i kolana/i, 'bio_zg'], [/wyprost kolana przy wyprostowanym biodrze/i, 'kol_wy_proste'], [/wyprost kolana/i, 'kol_wy'],
    [/zgięcie kolana/i, 'kol_zg'], [/przywodzenie uda/i, 'bio_przyw'], [/zgięcie podeszwowe stopy przy zgiętym/i, 'lydka_siedz'],
    [/zgięcie podeszwowe|nawracanie/i, 'lydka'], [/zgięcie grzbietowe/i, 'stopa_grzb'], [/szyi/i, 'szyja']
  ];
  const znajdz = txt => { for (const [r, id] of MAPA) if (r.test(txt || '')) return id; return null; };

  // ==== RYSOWANIE ===========================================================
  const lin = (p, q, w, kl) => '<line class="' + (kl || 'rz-k') + '" x1="' + f(p[0]) + '" y1="' + f(p[1]) + '" x2="' + f(q[0]) + '" y2="' + f(q[1]) + '" stroke-width="' + w + '"/>';
  const kolo = (p, r, kl) => '<circle class="' + kl + '" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + f(r) + '"/>';
  const sciezka = (pts, w, kl) => '<path class="' + (kl || 'rz-k') + '" stroke-width="' + w + '" d="M' + pts.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + '"/>';
  function wrzeciono(p, q, L0, pul) {
    const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy) || 1, w = Math.max(2.6, Math.min(10, 4.4 * Math.pow(L0 / L, 1.6))) * (1 + (pul || 0));
    const nx = dy / L * w, ny = -dx / L * w, mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
    return '<path class="rz-m" d="M' + f(p[0]) + ' ' + f(p[1]) + 'Q' + f(mx + nx) + ' ' + f(my + ny) + ' ' + f(q[0]) + ' ' + f(q[1]) + 'Q' + f(mx - nx) + ' ' + f(my - ny) + ' ' + f(p[0]) + ' ' + f(p[1]) + 'Z"/>';
  }
  function sprzet(typ, p, a) { // a – kierunek przedramienia
    if (typ === 'hantla') { const q1 = pt(p, 6, a + 90), q2 = pt(p, 6, a - 90); return lin(q1, q2, 2.4, 'rz-s') + kolo(q1, 3.4, 'rz-sk') + kolo(q2, 3.4, 'rz-sk'); }
    if (typ === 'sztanga') return kolo(p, 6.5, 'rz-sk') + kolo(p, 2, 'rz-s0');
    if (typ === 'linka') return lin(p, [p[0], 18], 1.2, 'rz-l');
    return '';
  }
  const pary = (S, R) => S.m ? [S.m(R)] : S.mm ? [S.mm(R, 'r', 1), S.mm(R, 'l', -1)] : [];
  function rysujBok(S, R, P) {
    let h = '';
    if (S.kotw !== 'siedzi' || S.lawka === 'siedzisko') h += lin([24, 188], [176, 188], 1.2, 'rz-z');
    if (S.lawka === 'skos') h += lin(wz(R.H, R.S, -0.25, 9), wz(R.H, R.S, 1.15, 9), 6, 'rz-l6') + lin([R.H[0] - 26, R.H[1] + 9], [R.H[0] + 30, R.H[1] + 9], 6, 'rz-l6');
    if (S.lawka === 'siedzisko') h += lin([R.H[0] - 22, R.H[1] + 9], [R.H[0] + 30, R.H[1] + 9], 6, 'rz-l6') + lin([R.H[0], R.H[1] + 12], [R.H[0], 188], 3, 'rz-l6');
    if (S.lawka === 'modlitewnik') h += lin([R.H[0] - 22, R.H[1] + 9], [R.H[0] + 24, R.H[1] + 9], 6, 'rz-l6') + lin(wz(R.S, R.E, 0.1, 7), wz(R.S, R.E, 1.05, 7), 6, 'rz-l6');
    if (!S.obie && S.kotw !== 'siedzi') h += '<g class="rz-dal">' + sciezka([R.H, R.K2, R.A2], 11) + sciezka([R.Pi2, R.A2, R.T2], 5) + '</g>';
    h += sciezka([R.H, R.M, R.S], 15) + lin(R.S, R.N, 7) + kolo(R.G, 9.5, 'rz-g') + lin(R.G, pt(R.G, 11, R.hu - 90), 3);
    h += sciezka([R.H, R.K, R.A], 12) + sciezka([R.Pi, R.A, R.T], 5.5);
    h += sciezka([R.S, R.E, R.W], 8.5) + lin(R.W, R.X, 6);
    return h;
  }
  function rysujPrzod(S, R, P, t) {
    const tyl = S.v === 'tyl';
    let h = lin([30, 189], [170, 189], 1.2, 'rz-z');
    for (const k of ['r', 'l']) h += sciezka([R['H' + k], R['K' + k], R['A' + k]], 11) + lin(R['A' + k], R['T' + k], 5);
    h += sciezka([R.H, R.M, R.N], 24) + lin(R.Sl, R.Sr, 10) + lin(R.Hl, R.Hr, 12);
    if (tyl) for (const k of ['r', 'l']) h += '<path class="rz-lop" d="M' + [R['U' + k], R['L' + k], R['D' + k]].map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z"/>';
    for (const k of ['r', 'l']) h += sciezka([R['S' + k], R['E' + k], R['W' + k]], 8.5);
    h += lin(R.N, R.G, 7) + kolo(R.G, 10, 'rz-g');
    if (S.v === 'przod' && S.izo) { const c = wz(R.H, R.M, 0.55, 0), p = 0.12 * Math.sin(t * 4); h += '<ellipse class="rz-m" cx="' + f(c[0]) + '" cy="' + f(c[1]) + '" rx="' + f(11 * (1 + p)) + '" ry="' + f(9 * (1 + p)) + '"/>'; }
    return h;
  }
  function rysujGora(S, R, P) {
    let h = '<ellipse class="rz-dal-f" cx="' + R.C[0] + '" cy="' + (R.C[1] + 5) + '" rx="18" ry="9"/>';
    h += '<ellipse class="rz-t" cx="' + R.C[0] + '" cy="' + R.C[1] + '" rx="27" ry="11" transform="rotate(' + f(P.rt) + ' ' + R.C[0] + ' ' + R.C[1] + ')"/>';
    for (const k of ['r', 'l']) h += S.lokiec ? kolo(R['S' + k], 5.5, 'rz-g') + lin(R['E' + k], R['W' + k], 8) : sciezka([R['S' + k], R['E' + k], R['W' + k]], 8.5);
    return h + kolo(R.G, 10.5, 'rz-g') + lin(R.G, pt(R.G, 13, 180 - P.rt), 3);
  }
  function rysujDlon(S, R, P) { // przekrój przedramienia i dłoń obracana z „dłoń w dół” (−90) do „dłoń w górę” (90)
    // kciuk: −90 → w lewo (dłoń w dół), 0 → w górę (chwyt neutralny), 90 → w prawo (dłoń w górę); n – strona dłoni
    const a = R.a, c = R.C, v = pt(c, 38, 180 - a), u = pt(c, 38, -a), n = pt([0, 0], 6.5, 90 + a), q = (p, s) => [p[0] + n[0] * s, p[1] + n[1] * s];
    const poly = (l, kl) => '<path class="' + kl + '" d="M' + l.map(p => f(p[0]) + ' ' + f(p[1])).join('L') + 'Z"/>';
    let h = poly([u, v, q(v, 1), q(u, 1)], 'rz-dl') + poly([u, v, q(v, -1), q(u, -1)], 'rz-dl-w') + kolo(v, 5, 'rz-g') + kolo(c, 14, 'rz-g');
    const kat = 90 + a; // obrót od pozycji „dłoń w dół”
    if (kat > 1) { const p1 = pt(c, 20, 270), p2 = pt(c, 20, 180 - a); h += '<path class="rz-m-l" d="M' + f(p1[0]) + ' ' + f(p1[1]) + 'A20 20 0 0 1 ' + f(p2[0]) + ' ' + f(p2[1]) + '" stroke-width="5"/>'; }
    return h + '<text class="rz-op" x="100" y="40" text-anchor="middle">dłoń widziana od strony palców · kółko = kciuk</text><text class="rz-op b" x="100" y="168" text-anchor="middle">' + (a > 30 ? 'dłoń w górę (supinacja)' : a < -30 ? 'dłoń w dół (pronacja)' : 'chwyt neutralny') + '</text>';
  }
  function rysuj(S, R, P, L0, t) {
    let h = S.v === 'bok' ? rysujBok(S, R, P) : S.v === 'gora' ? rysujGora(S, R, P) : S.v === 'dlon' ? rysujDlon(S, R, P) : rysujPrzod(S, R, P, t);
    const pul = S.izo ? 0.12 * Math.sin(t * 4) : 0;
    pary(S, R).forEach((pq, i) => { h += wrzeciono(pq[0], pq[1], L0[i], pul); });
    if (S.sprz === 'hantla' && R.W) h += sprzet('hantla', R.W, R.af);
    if (S.sprz === 'sztanga' && R.W) h += sprzet('sztanga', R.W);
    if (S.sprz === 'linka' && R.W) h += sprzet('linka', R.W);
    if (S.sprz === 'linka' && R.Wr) h += lin(R.Wr, [R.Wr[0] + 30, R.Wr[1]], 1.2, 'rz-l') + lin(R.Wl, [R.Wl[0] - 30, R.Wl[1]], 1.2, 'rz-l');
    if (S.sprz === 'hantle' && R.Wr) for (const k of ['r', 'l']) h += S.v === 'gora' ? kolo(R['W' + k], 4.5, 'rz-sk') : sprzet('hantla', R['W' + k], 0);
    if (S.sprz === 'drazek' && R.Wr) h += lin([R.Wl[0] - 12, R.Wl[1]], [R.Wr[0] + 12, R.Wr[1]], 3, 'rz-s');
    return h;
  }

  // ==== ANIMACJA ============================================================
  const FAZY = { kon: '▲ Koncentryczna – mięsień się skraca', p1: '■ Pauza w skurczu', ekc: '▼ Ekscentryczna – wydłuża się pod kontrolą', p2: '■ Rozciągnięcie', izo: '● Izometria – napięcie bez ruchu' };
  const CZASY = [1.2, 0.35, 2.4, 0.55];
  let NR = 0;
  function mount(el, id, opc) {
    const S = SPEC[id]; if (!el || !S) return null;
    opc = opc || {};
    const A = Object.assign({}, DEF, S.a), B = Object.assign({}, A, S.b), rig = RIG[S.v];
    const L0 = pary(S, rig(A, S)).map(pq => Math.hypot(pq[1][0] - pq[0][0], pq[1][1] - pq[0][1]) || 1);
    let tf = '';
    if (S.v !== 'dlon') {
      const xs = [], ys = [];
      for (const k of [0, 0.5, 1]) { const P = {}; for (const p in A) P[p] = A[p] + (B[p] - A[p]) * k; const R = rig(P, S); for (const n of (S.zoom || Object.keys(R))) if (Array.isArray(R[n])) { xs.push(R[n][0]); ys.push(R[n][1]); } }
      const m = S.zoom ? 16 : 13, x0 = Math.min(...xs) - m, x1 = Math.max(...xs) + m, y0 = Math.min(...ys) - m, y1 = Math.max(...ys) + m;
      if (S.zoom || x0 < 2 || x1 > 198 || y0 < 17 || y1 > 199) {
        const s = Math.min(196 / (x1 - x0), 182 / (y1 - y0), S.zoom ? 2.2 : 1);
        tf = ' transform="translate(' + f(100 - s * (x0 + x1) / 2) + ' ' + f(108 - s * (y0 + y1) / 2) + ') scale(' + f(s) + ')"';
      }
    }
    const T = S.izo ? [3.2, 0, 0, 0] : CZASY, TT = T[0] + T[1] + T[2] + T[3], X0 = 20, XW = 160;
    let bar = '', x = X0;
    ['kon', 'p1', 'ekc', 'p2'].forEach((k, i) => { if (!T[i]) return; const w = XW * T[i] / TT; bar += '<rect class="rz-b ' + (S.izo ? 'izo' : k) + '" x="' + f(x) + '" y="208" width="' + f(w - 1) + '" height="5" rx="2"/>'; x += w; });
    const cid = 'rzc' + (++NR);
    el.innerHTML = '<svg class="rz" viewBox="0 0 200 222" role="img" aria-label="Animacja: ' + S.n + '"><clipPath id="' + cid + '"><rect x="0" y="16" width="200" height="184"/></clipPath><text class="rz-faza" x="100" y="11" text-anchor="middle"></text><g clip-path="url(#' + cid + ')"><g' + tf + ' class="rz-fig"></g></g>' +
      '<text class="rz-op" x="4" y="203">' + WIDOK[S.v] + '</text>' + bar + '<line class="rz-kur" y1="205" y2="216" stroke-width="1.6"/></svg>';
    const g = el.querySelector('.rz-fig'), txt = el.querySelector('.rz-faza'), kur = el.querySelector('.rz-kur');
    function klatka(t) {
      let k = 0, faza = 'izo';
      if (!S.izo) {
        if (t < T[0]) { k = ease(t / T[0]); faza = 'kon'; }
        else if (t < T[0] + T[1]) { k = 1; faza = 'p1'; }
        else if (t < T[0] + T[1] + T[2]) { k = 1 - ease((t - T[0] - T[1]) / T[2]); faza = 'ekc'; }
        else faza = 'p2';
      }
      const P = {}; for (const p in A) P[p] = A[p] + (B[p] - A[p]) * k;
      g.innerHTML = rysuj(S, rig(P, S), P, L0, t);
      txt.textContent = FAZY[faza]; txt.setAttribute('class', 'rz-faza ' + faza);
      const xx = f(X0 + XW * t / TT); kur.setAttribute('x1', xx); kur.setAttribute('x2', xx);
    }
    if (opc.k != null) { // pojedyncza klatka (testy, podgląd)
      const tt = opc.k <= 0 ? 0 : opc.k >= 1 ? T[0] : T[0] * opc.k;
      klatka(S.izo ? 0.4 : tt); return { stop() { }, przelacz() { } };
    }
    let t0 = performance.now(), raf = 0, stoi = !!opc.pauza, tStop = 0;
    const petla = now => { if (!el.isConnected) return; klatka(((now - t0) / 1000) % TT); raf = requestAnimationFrame(petla); };
    if (stoi) klatka(T[0]); else raf = requestAnimationFrame(petla);
    return {
      stop() { cancelAnimationFrame(raf); stoi = true; },
      przelacz() { if (stoi) { t0 = performance.now() - tStop * 1000; stoi = false; raf = requestAnimationFrame(petla); } else { tStop = ((performance.now() - t0) / 1000) % TT; cancelAnimationFrame(raf); stoi = true; } return !stoi; }
    };
  }
  window.RUCHY = { znajdz, mount, spec: id => SPEC[id] || null, lista: () => Object.keys(SPEC), FAZY };
})();
