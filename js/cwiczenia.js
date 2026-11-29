/* ==========================================================================
   cwiczenia.js — baza ćwiczeń + domyślny plan (SPLIT sbl)
   --------------------------------------------------------------------------
   Mięśnie zapisane jako "id:waga". Waga: 1 = główny, .5 = pomocniczy,
   .25 = stabilizujący. Seria liczy się dla mięśnia jako seria × waga.
   Skróty: @bic (obie głowy bicepsa), @tri (3 głowy tricepsa),
           @ham (tył uda), @quad (obszerne uda), @tyl (D6+D7), @przod (D1+D2).
   moje: 1 = ćwiczenie z Twojego planu.
   ========================================================================== */
(function () {
  'use strict';
  const MAKRA = {
    bic: ['biceps_dluga', 'biceps_krotka'],
    tri: ['triceps_boczna', 'triceps_przys', 'triceps_dluga'],
    ham: ['dwuglowy_uda', 'polsciegnisty', 'polblonisty'],
    quad: ['obszerny_boczny', 'obszerny_przys', 'obszerny_posredni'],
    tyl: ['d6', 'd7'],
    przod: ['d1', 'd2']
  };
  function parseM(s) {
    const out = {};
    for (const tok of s.trim().split(/\s+/)) {
      const [k, v] = tok.split(':');
      const w = parseFloat(v);
      if (k[0] === '@') (MAKRA[k.slice(1)] || []).forEach(id => { out[id] = w; });
      else out[k] = w;
    }
    return out;
  }
  const E = (id, n, kat, sp, m, x) => Object.assign({ id, n, kat, sp, m: parseM(m) }, x || {});
  const MOJE = (id, n, kat, sp, m, o, x) => E(id, n, kat, sp, m, Object.assign({ moje: 1, o }, x || {}));

  const KATEGORIE = [
    { id: 'klatka', n: 'Klatka', g: 'klatka' },
    { id: 'plecy', n: 'Plecy', g: 'plecy' },
    { id: 'barki', n: 'Barki', g: 'barki' },
    { id: 'biceps', n: 'Biceps', g: 'rece' },
    { id: 'triceps', n: 'Triceps', g: 'rece' },
    { id: 'przedramiona', n: 'Przedramiona', g: 'rece' },
    { id: 'brzuch', n: 'Brzuch', g: 'brzuch' },
    { id: 'uda_przod', n: 'Przód uda', g: 'nogi' },
    { id: 'uda_tyl', n: 'Tył uda', g: 'nogi' },
    { id: 'posladki', n: 'Pośladki', g: 'nogi' },
    { id: 'przywodziciele', n: 'Przywodziciele', g: 'nogi' },
    { id: 'lydki', n: 'Łydki', g: 'nogi' },
    { id: 'szyja', n: 'Szyja', g: 'szyja' }
  ];
  const SPRZET = ['sztanga', 'hantle', 'wyciąg', 'maszyna', 'masa ciała', 'inne'];

  const BAZA = [
    /* ---------- TWOJE ĆWICZENIA (z planu) ---------- */
    MOJE('plaska', 'Płaska', 'klatka', 'sztanga', 'pec_most:1 pec_oboj:.5 pec_brzu:.5 d1:.5 d2:.25 triceps_boczna:.5 triceps_przys:.5 triceps_dluga:.25 zebaty:.25',
      'Wyciskanie sztangi na ławce płaskiej.'),
    MOJE('hammer_supinacja', 'Hammer z supinacją', 'klatka', 'maszyna', 'pec_oboj:1 pec_most:.5 d1:.5 d2:.25 triceps_boczna:.5 triceps_przys:.5',
      'Wyciskanie na maszynie Hammer Strength chwytem z supinacją – akcent na górną klatkę. Sprawdź, czy to ta maszyna.'),
    MOJE('hammer_dodatni', 'Hammer dodatni z supinacją', 'klatka', 'maszyna', 'pec_oboj:1 pec_most:.5 d1:.5 d2:.5 triceps_boczna:.5 triceps_przys:.5 zebaty:.25',
      'Wyciskanie na skosie dodatnim na maszynie Hammer Strength (chwyt z supinacją) – górna klatka.'),
    MOJE('shoulder_press', 'Shoulder press', 'barki', 'maszyna', 'd1:1 d2:1 d3:.5 triceps_boczna:.5 triceps_przys:.5 triceps_dluga:.25 czw_gorny:.25 zebaty:.25 pec_oboj:.25',
      'Wyciskanie nad głowę – segmenty D1, D2.'),
    MOJE('wznosy_zza', 'Wznosy bokiem zza tułowia', 'barki', 'wyciąg', 'd2:1 d3:1 d4:.5 nadgrzebieniowy:.5 czw_gorny:.25',
      'Wznosy bokiem na wyciągu, linka prowadzona za plecami – segmenty D2, D3.', { j: 1 }),
    MOJE('wznosy_sprzed', 'Wznosy bokiem sprzed tułowia', 'barki', 'wyciąg', 'd3:1 d4:1 d5:1 nadgrzebieniowy:.5 czw_gorny:.25',
      'Wznosy bokiem na wyciągu, linka przed ciałem – segmenty D3, D4, D5.', { j: 1 }),
    MOJE('rear_delt_fly', 'Rear delt cable fly', 'barki', 'wyciąg', '@tyl:1 d5:.5 podgrzebieniowy:.5 obly_mniejszy:.5 czw_srodkowy:.25 rownoleglo:.25',
      'Odwrotne rozpiętki na wyciągu – tylny akton (D5–D7).'),
    MOJE('recline_curl', 'Recline curl', 'biceps', 'hantle', 'biceps_dluga:1 biceps_krotka:.5 ramienny:.5 ram_prom:.25',
      'Uginanie na ławce odchylonej (ramię za tułowiem) – rozciąga głowę długą bicepsa.'),
    MOJE('supinacja', 'Supinacja', 'biceps', 'hantle', 'biceps_krotka:1 biceps_dluga:.5 odwracacz:1 ram_prom:.25',
      'Ćwiczenie na supinację przedramienia (obrót dłoni na zewnątrz) – biceps i odwracacz. Popraw mapowanie, jeśli robisz to inaczej.'),
    MOJE('brachialis', 'Brachialis', 'biceps', 'hantle', 'ramienny:1 ram_prom:.5 biceps_krotka:.25 biceps_dluga:.25',
      'Uginanie ukierunkowane na mięsień ramienny (np. nachwyt lub chwyt neutralny, modlitewnik).'),
    MOJE('brachioradialis_curl', 'Brachioradialis curls', 'przedramiona', 'hantle', 'ram_prom:1 ramienny:.5 prostowniki_nadg:.25 biceps_dluga:.25',
      'Uginanie młotkowe / nachwytem – mięsień ramienno-promieniowy.'),
    MOJE('wrist_ext', 'Wrist extensions', 'przedramiona', 'hantle', 'prostowniki_nadg:1',
      'Prostowanie nadgarstków.'),
    MOJE('pushdown_single', 'Triceps pushdown single arm', 'triceps', 'wyciąg', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5',
      'Prostowanie ramienia na wyciągu jednorącz.', { j: 1 }),
    MOJE('triceps_ext', 'Triceps extensions', 'triceps', 'wyciąg', 'triceps_dluga:1 triceps_boczna:.5 triceps_przys:.5',
      'Wyprosty ramion – przyjęta wersja nad głową (głowa długa). Zmień mapowanie, jeśli robisz inną.'),
    MOJE('kelso_wide', 'Wide Kelso shrugs', 'plecy', 'maszyna', 'czw_srodkowy:1 rownoleglo:1 czw_dolny:.5 @tyl:.25 czw_gorny:.25',
      'Szrugsy Kelso szerokim chwytem z podparciem klatki – ściąganie łopatek (retrakcja).'),
    MOJE('kelso', 'Kelso shrugs', 'plecy', 'maszyna', 'czw_srodkowy:1 rownoleglo:1 czw_dolny:.5 czw_gorny:.25 @tyl:.25',
      'Szrugsy Kelso z podparciem klatki – retrakcja łopatek.'),
    MOJE('keenan_flaps', 'Keenan flaps', 'plecy', 'wyciąg', 'najszerszy:1 obly_wiekszy:.5 triceps_dluga:.25',
      'Izolacja najszerszego grzbietu na wyciągu (prowadzenie ramienia w dół, jednorącz).', { j: 1 }),
    MOJE('close_grip_row', 'Close grip row', 'plecy', 'wyciąg', 'najszerszy:1 czw_srodkowy:.5 rownoleglo:.5 obly_wiekszy:.5 @tyl:.25 @bic:.25 ramienny:.5 ram_prom:.25 prostowniki:.25',
      'Wiosłowanie wąskim chwytem (V-uchwyt) siedząc na wyciągu.'),
    MOJE('lat_pulldown', 'Lat pulldowns', 'plecy', 'wyciąg', 'najszerszy:1 obly_wiekszy:.5 czw_dolny:.5 rownoleglo:.25 @bic:.5 ramienny:.5 ram_prom:.25 d7:.25',
      'Ściąganie drążka / uchwytu do klatki.'),
    MOJE('rzymska', 'Rzymska', 'plecy', 'inne', 'prostowniki:1 posladkowy_wielki:.5 @ham:.5 przyw_wielki:.5',
      'Wyprosty tułowia na ławce rzymskiej.'),
    MOJE('allachy', 'Allachy', 'brzuch', 'wyciąg', 'prosty_brzucha:1 skosne:.5',
      'Allahy – spięcia brzucha na klęczkach z linką wyciągu górnego (cable crunch).'),
    MOJE('crunche', 'Crunche', 'brzuch', 'masa ciała', 'prosty_brzucha:1 skosne:.25', 'Spięcia brzucha.'),
    MOJE('side_crunch', 'Side crunch', 'brzuch', 'masa ciała', 'skosne:1 czw_ledzwi:.25', 'Spięcia boczne.'),
    MOJE('side_crunch_machine', 'Side crunches machine', 'brzuch', 'maszyna', 'skosne:1 czw_ledzwi:.5 prosty_brzucha:.25', 'Skłony boczne na maszynie.'),
    MOJE('leg_ext', 'Leg extensions', 'uda_przod', 'maszyna', 'prosty_uda:1 @quad:1', 'Prostowanie nóg na maszynie.'),
    MOJE('leg_curl', 'Leg curl', 'uda_tyl', 'maszyna', '@ham:1 brzuchaty:.25', 'Uginanie nóg na maszynie.'),
    MOJE('standing_leg_curl', 'Standing leg curl', 'uda_tyl', 'maszyna', '@ham:1 brzuchaty:.5', 'Uginanie nogi stojąc, jednonóż.', { j: 1 }),
    MOJE('hip_thrust', 'Hip thrust', 'posladki', 'sztanga', 'posladkowy_wielki:1 @ham:.25 przyw_wielki:.25 posladkowy_sredni:.25 obszerny_boczny:.25 obszerny_przys:.25',
      'Wypychanie bioder z oparciem pleców o ławkę.'),
    MOJE('przywodziciele_maszyna', 'Przywodziciele', 'przywodziciele', 'maszyna', 'przywodziciele:1 przyw_wielki:.5', 'Przywodzenie nóg na maszynie.'),
    MOJE('calves', 'Calves extensions', 'lydki', 'maszyna', 'brzuchaty:1 plaszczkowaty:.5', 'Wspięcia na palce (łydki).'),

    /* ---------- KLATKA ---------- */
    E('wyc_plaska_hantle', 'Wyciskanie hantli na ławce płaskiej', 'klatka', 'hantle', 'pec_most:1 pec_oboj:.5 pec_brzu:.5 d1:.5 d2:.25 triceps_boczna:.5 triceps_przys:.5 triceps_dluga:.25'),
    E('wyc_skos_sztanga', 'Wyciskanie na skosie dodatnim (sztanga)', 'klatka', 'sztanga', 'pec_oboj:1 pec_most:.5 d1:.5 d2:.5 triceps_boczna:.5 triceps_przys:.5'),
    E('wyc_skos_hantle', 'Wyciskanie hantli na skosie dodatnim', 'klatka', 'hantle', 'pec_oboj:1 pec_most:.5 d1:.5 d2:.5 triceps_boczna:.5 triceps_przys:.5'),
    E('wyc_skos_ujemny', 'Wyciskanie na skosie ujemnym', 'klatka', 'sztanga', 'pec_brzu:1 pec_most:1 triceps_boczna:.5 triceps_przys:.5 d1:.25'),
    E('chest_press', 'Wyciskanie na maszynie (chest press)', 'klatka', 'maszyna', 'pec_most:1 pec_oboj:.5 pec_brzu:.5 d1:.5 triceps_boczna:.5 triceps_przys:.5'),
    E('smith_skos', 'Wyciskanie na skosie w maszynie Smitha', 'klatka', 'maszyna', 'pec_oboj:1 pec_most:.5 d1:.5 d2:.5 triceps_boczna:.5 triceps_przys:.5'),
    E('rozpietki_hantle', 'Rozpiętki z hantlami', 'klatka', 'hantle', 'pec_most:1 pec_oboj:.5 pec_brzu:.5 d1:.25'),
    E('butterfly', 'Butterfly (pec deck)', 'klatka', 'maszyna', 'pec_most:1 pec_oboj:.5 pec_brzu:.5 d1:.25'),
    E('brama_gora', 'Krzyżowanie linek z góry', 'klatka', 'wyciąg', 'pec_brzu:1 pec_most:1 pec_mniejszy:.25 d1:.25'),
    E('brama_dol', 'Krzyżowanie linek od dołu (low-to-high)', 'klatka', 'wyciąg', 'pec_oboj:1 pec_most:.5 d1:.5'),
    E('pompki', 'Pompki', 'klatka', 'masa ciała', 'pec_most:1 pec_oboj:.5 pec_brzu:.5 d1:.5 triceps_boczna:.5 triceps_przys:.5 zebaty:.5 prosty_brzucha:.25'),
    E('dipy', 'Pompki na poręczach (dipy)', 'klatka', 'masa ciała', 'pec_brzu:1 pec_most:1 triceps_boczna:1 triceps_przys:1 triceps_dluga:.5 d1:.5 pec_mniejszy:.5'),
    E('pullover', 'Pullover (hantla / linka)', 'klatka', 'hantle', 'najszerszy:1 pec_most:.5 triceps_dluga:.5 zebaty:.5 obly_wiekszy:.5'),

    /* ---------- PLECY ---------- */
    E('podciaganie_nachwyt', 'Podciąganie nachwytem', 'plecy', 'masa ciała', 'najszerszy:1 obly_wiekszy:.5 czw_dolny:.5 rownoleglo:.5 @bic:.5 ramienny:.5 ram_prom:.5 d7:.25'),
    E('podciaganie_podchwyt', 'Podciąganie podchwytem', 'plecy', 'masa ciała', 'najszerszy:1 @bic:1 ramienny:.5 obly_wiekszy:.5 czw_dolny:.25'),
    E('sciaganie_szeroki', 'Ściąganie drążka szerokim chwytem', 'plecy', 'wyciąg', 'najszerszy:1 obly_wiekszy:.5 czw_dolny:.5 rownoleglo:.5 @bic:.5 ramienny:.5 d7:.25'),
    E('sciaganie_neutralny', 'Ściąganie wąskim chwytem neutralnym', 'plecy', 'wyciąg', 'najszerszy:1 obly_wiekszy:.5 @bic:.5 ramienny:.5 ram_prom:.25'),
    E('sciaganie_jednoracz', 'Ściąganie jednorącz na wyciągu', 'plecy', 'wyciąg', 'najszerszy:1 obly_wiekszy:.5 @bic:.5 ramienny:.25', { j: 1 }),
    E('wiosl_sztanga', 'Wiosłowanie sztangą w opadzie', 'plecy', 'sztanga', 'najszerszy:1 czw_srodkowy:1 rownoleglo:1 obly_wiekszy:.5 @tyl:.5 prostowniki:.5 @bic:.5 ramienny:.5 ram_prom:.5 @ham:.25'),
    E('wiosl_hantla', 'Wiosłowanie hantlą jednorącz', 'plecy', 'hantle', 'najszerszy:1 czw_srodkowy:.5 rownoleglo:.5 obly_wiekszy:.5 d7:.5 @bic:.25 ramienny:.5', { j: 1 }),
    E('wiosl_t', 'Wiosłowanie T-bar z podparciem klatki', 'plecy', 'maszyna', 'czw_srodkowy:1 rownoleglo:1 najszerszy:1 @tyl:.5 @bic:.25 ramienny:.5'),
    E('wiosl_szeroki', 'Wiosłowanie siedząc szerokim chwytem', 'plecy', 'wyciąg', 'czw_srodkowy:1 rownoleglo:1 @tyl:.5 najszerszy:.5 podgrzebieniowy:.25 ramienny:.25'),
    E('wiosl_maszyna', 'Wiosłowanie na maszynie', 'plecy', 'maszyna', 'najszerszy:1 czw_srodkowy:.5 rownoleglo:.5 @bic:.25 ramienny:.5'),
    E('straight_arm', 'Ściąganie prostymi rękami (straight-arm)', 'plecy', 'wyciąg', 'najszerszy:1 obly_wiekszy:1 triceps_dluga:.25 pec_most:.25'),
    E('martwy', 'Martwy ciąg klasyczny', 'plecy', 'sztanga', 'prostowniki:1 posladkowy_wielki:1 @ham:.5 przyw_wielki:.5 czw_gorny:.5 czw_srodkowy:.25 najszerszy:.25 obszerny_boczny:.5 obszerny_przys:.5 prosty_uda:.25 zginacze:.5'),
    E('good_morning', 'Skłony ze sztangą (good morning)', 'plecy', 'sztanga', 'prostowniki:1 @ham:1 posladkowy_wielki:.5 przyw_wielki:.5'),
    E('szrugsy', 'Szrugsy (wzruszanie ramion)', 'plecy', 'hantle', 'czw_gorny:1 dzwigacz:.5 czw_srodkowy:.25 zginacze:.25'),
    E('face_pull', 'Face pull', 'plecy', 'wyciąg', '@tyl:1 podgrzebieniowy:1 obly_mniejszy:1 czw_srodkowy:.5 rownoleglo:.5 d5:.5 czw_dolny:.25'),
    E('y_raise', 'Unoszenie Y na ławce skośnej (Y-raise)', 'plecy', 'hantle', 'czw_dolny:1 d4:.5 d5:.5 nadgrzebieniowy:.5 czw_srodkowy:.5'),

    /* ---------- BARKI ---------- */
    E('ohp', 'Wyciskanie żołnierskie (OHP)', 'barki', 'sztanga', 'd1:1 d2:1 d3:.5 triceps_boczna:.5 triceps_przys:.5 czw_gorny:.5 zebaty:.5 pec_oboj:.25'),
    E('wyc_hantli_glowa', 'Wyciskanie hantli nad głowę siedząc', 'barki', 'hantle', 'd1:1 d2:1 d3:.5 triceps_boczna:.5 triceps_przys:.5 czw_gorny:.25'),
    E('arnold', 'Wyciskanie Arnolda', 'barki', 'hantle', 'd1:1 d2:1 d3:.5 d4:.25 triceps_boczna:.5 triceps_przys:.5'),
    E('wznosy_hantle', 'Wznosy bokiem z hantlami', 'barki', 'hantle', 'd3:1 d4:1 d2:.5 d5:.5 nadgrzebieniowy:.5 czw_gorny:.25'),
    E('wznosy_maszyna', 'Wznosy bokiem na maszynie', 'barki', 'maszyna', 'd3:1 d4:1 d5:.5 nadgrzebieniowy:.25'),
    E('wznosy_linka', 'Wznosy bokiem linką jednorącz (klasyczne)', 'barki', 'wyciąg', 'd3:1 d4:1 d2:.5 d5:.5 nadgrzebieniowy:.5', { j: 1 }),
    E('wznosy_przod', 'Wznosy przodem (front raise)', 'barki', 'hantle', 'd1:1 d2:1 pec_oboj:.5 zebaty:.25'),
    E('reverse_pec_deck', 'Odwrotne rozpiętki na maszynie (reverse pec deck)', 'barki', 'maszyna', '@tyl:1 d5:.5 podgrzebieniowy:.5 obly_mniejszy:.5 czw_srodkowy:.5 rownoleglo:.5'),
    E('odwr_rozpietki', 'Odwrotne rozpiętki w opadzie (hantle)', 'barki', 'hantle', '@tyl:1 d5:.5 podgrzebieniowy:.5 obly_mniejszy:.5 czw_srodkowy:.5 rownoleglo:.5'),
    E('upright_row', 'Wiosłowanie wzdłuż tułowia (upright row)', 'barki', 'sztanga', 'd3:1 d4:1 czw_gorny:1 d2:.5 @bic:.25'),
    E('rotacja_zew', 'Rotacja zewnętrzna ramienia (linka / hantla)', 'barki', 'wyciąg', 'podgrzebieniowy:1 obly_mniejszy:1 d7:.25', { j: 1 }),
    E('rotacja_wew', 'Rotacja wewnętrzna ramienia (linka)', 'barki', 'wyciąg', 'podlopatkowy:1 pec_most:.25 obly_wiekszy:.25', { j: 1 }),
    E('full_can', 'Unoszenie w płaszczyźnie łopatki 0–30° (full can)', 'barki', 'hantle', 'nadgrzebieniowy:1 d3:.5 d4:.5'),

    /* ---------- BICEPS ---------- */
    E('uginanie_sztanga', 'Uginanie ramion ze sztangą', 'biceps', 'sztanga', '@bic:1 ramienny:.5 ram_prom:.5 zginacze:.25'),
    E('uginanie_lamana', 'Uginanie ramion sztangą łamaną', 'biceps', 'sztanga', '@bic:1 ramienny:.5 ram_prom:.5'),
    E('uginanie_hantle', 'Uginanie hantli z supinacją', 'biceps', 'hantle', '@bic:1 ramienny:.5 ram_prom:.25'),
    E('modlitewnik', 'Uginanie na modlitewniku (preacher)', 'biceps', 'sztanga', 'biceps_krotka:1 biceps_dluga:.5 ramienny:.5'),
    E('spider_curl', 'Spider curl', 'biceps', 'hantle', 'biceps_krotka:1 biceps_dluga:.5 ramienny:.5'),
    E('bayesian', 'Bayesian curl (linka zza pleców)', 'biceps', 'wyciąg', 'biceps_dluga:1 biceps_krotka:.5 ramienny:.25', { j: 1 }),
    E('uginanie_linka', 'Uginanie na wyciągu dolnym', 'biceps', 'wyciąg', '@bic:1 ramienny:.5'),
    E('koncentryczne', 'Uginanie koncentryczne w podporze o udo', 'biceps', 'hantle', 'biceps_krotka:1 biceps_dluga:.5 ramienny:.5', { j: 1 }),
    E('mlotkowe', 'Uginanie młotkowe (hammer curl)', 'biceps', 'hantle', 'ram_prom:1 ramienny:1 biceps_dluga:.5 biceps_krotka:.25'),

    /* ---------- TRICEPS ---------- */
    E('francuskie', 'Wyciskanie francuskie leżąc (skull crusher)', 'triceps', 'sztanga', 'triceps_dluga:1 triceps_boczna:.5 triceps_przys:.5'),
    E('wyprost_nad_glowa', 'Wyprosty nad głową z linką', 'triceps', 'wyciąg', 'triceps_dluga:1 triceps_boczna:.5 triceps_przys:.5'),
    E('wyprost_hantla', 'Wyprost hantli zza głowy', 'triceps', 'hantle', 'triceps_dluga:1 triceps_boczna:.5 triceps_przys:.5'),
    E('pushdown_linka', 'Prostowanie ramion na wyciągu (linka)', 'triceps', 'wyciąg', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5'),
    E('pushdown_drazek', 'Prostowanie ramion na wyciągu (drążek)', 'triceps', 'wyciąg', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5'),
    E('waskie', 'Wyciskanie wąskim chwytem', 'triceps', 'sztanga', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5 pec_most:.5 d1:.5'),
    E('dipy_lawka', 'Pompki w podporze tyłem (na ławce)', 'triceps', 'masa ciała', '@tri:1 triceps_dluga:.5 d1:.25'),
    E('kickback', 'Prostowanie ramienia w opadzie (kickback)', 'triceps', 'hantle', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5', { j: 1 }),

    /* ---------- PRZEDRAMIONA ---------- */
    E('zgin_nadg', 'Uginanie nadgarstków (wrist curl)', 'przedramiona', 'sztanga', 'zginacze:1'),
    E('nachwyt_sztanga', 'Uginanie ramion nachwytem (reverse curl)', 'przedramiona', 'sztanga', 'ram_prom:1 ramienny:1 prostowniki_nadg:.5 @bic:.25'),
    E('farmer', 'Spacer farmera', 'przedramiona', 'hantle', 'zginacze:1 czw_gorny:.5 prostowniki_nadg:.25 skosne:.25 prostowniki:.25'),
    E('zwis', 'Zwis na drążku', 'przedramiona', 'masa ciała', 'zginacze:1 najszerszy:.25'),

    /* ---------- BRZUCH ---------- */
    E('unoszenie_nog', 'Unoszenie nóg w zwisie', 'brzuch', 'masa ciała', 'prosty_brzucha:1 biodrowo_ledzwiowy:1 skosne:.5'),
    E('plank', 'Deska (plank)', 'brzuch', 'masa ciała', 'prosty_brzucha:1 skosne:.5 zebaty:.25'),
    E('ab_wheel', 'Kółko (ab wheel)', 'brzuch', 'inne', 'prosty_brzucha:1 skosne:.5 najszerszy:.25'),
    E('russian_twist', 'Rosyjskie skręty', 'brzuch', 'inne', 'skosne:1 prosty_brzucha:.5'),
    E('pallof', 'Pallof press', 'brzuch', 'wyciąg', 'skosne:1 prosty_brzucha:.5'),
    E('sklony_boczne', 'Skłony boczne z hantlą', 'brzuch', 'hantle', 'skosne:1 czw_ledzwi:.5', { j: 1 }),

    /* ---------- NOGI ---------- */
    E('przysiad', 'Przysiad ze sztangą', 'uda_przod', 'sztanga', '@quad:1 prosty_uda:.5 posladkowy_wielki:1 przyw_wielki:1 przywodziciele:.5 prostowniki:.5'),
    E('przysiad_przedni', 'Przysiad przedni', 'uda_przod', 'sztanga', '@quad:1 prosty_uda:.5 posladkowy_wielki:.5 przyw_wielki:.5 prostowniki:.5'),
    E('hack', 'Hack przysiad (maszyna)', 'uda_przod', 'maszyna', '@quad:1 prosty_uda:.5 posladkowy_wielki:.5'),
    E('suwnica', 'Suwnica (leg press)', 'uda_przod', 'maszyna', '@quad:1 prosty_uda:.5 posladkowy_wielki:.5 przyw_wielki:.5'),
    E('wykroki', 'Wykroki', 'uda_przod', 'hantle', '@quad:1 posladkowy_wielki:1 prosty_uda:.5 przyw_wielki:.5 posladkowy_sredni:.25', { j: 1 }),
    E('bulgarski', 'Przysiad bułgarski', 'uda_przod', 'hantle', '@quad:1 posladkowy_wielki:1 przyw_wielki:.5 posladkowy_sredni:.25', { j: 1 }),
    E('sissy', 'Sissy squat', 'uda_przod', 'masa ciała', 'prosty_uda:1 @quad:1'),
    E('leg_curl_siedzac', 'Uginanie nóg siedząc', 'uda_tyl', 'maszyna', '@ham:1 brzuchaty:.25'),
    E('leg_curl_lezac', 'Uginanie nóg leżąc', 'uda_tyl', 'maszyna', '@ham:1 brzuchaty:.5'),
    E('rdl', 'Martwy ciąg rumuński (RDL)', 'uda_tyl', 'sztanga', '@ham:1 posladkowy_wielki:1 przyw_wielki:.5 prostowniki:.5 zginacze:.25 czw_gorny:.25'),
    E('nordic', 'Nordic curl', 'uda_tyl', 'masa ciała', '@ham:1 brzuchaty:.25'),
    E('mostek', 'Mostek biodrowy (glute bridge)', 'posladki', 'sztanga', 'posladkowy_wielki:1 @ham:.25'),
    E('odwodzenie_maszyna', 'Odwodzenie nóg na maszynie', 'posladki', 'maszyna', 'posladkowy_sredni:1 napinacz:.5 posladkowy_wielki:.25'),
    E('kickback_linka', 'Odwodzenie nogi w tył na wyciągu', 'posladki', 'wyciąg', 'posladkowy_wielki:1 @ham:.25', { j: 1 }),
    E('copenhagen', 'Deska kopenhaska', 'przywodziciele', 'masa ciała', 'przywodziciele:1 skosne:.5'),
    E('lydki_siedzac', 'Wspięcia na palce siedząc', 'lydki', 'maszyna', 'plaszczkowaty:1 brzuchaty:.25'),
    E('lydki_suwnica', 'Wspięcia na palce na suwnicy', 'lydki', 'maszyna', 'brzuchaty:1 plaszczkowaty:.5'),
    E('tibialis_raise', 'Unoszenie palców stóp (tibialis raise)', 'lydki', 'masa ciała', 'piszczelowy:1'),

    /* ---------- SZYJA ---------- */
    E('szyja_zgiecie', 'Zginanie szyi z obciążeniem', 'szyja', 'inne', 'mostkowo_oboj:1')
  ];

  /* ---------- DOMYŚLNY PLAN: SPLIT (sbl) ----------
     slot: [ćwiczenie | [A, B] (zmiana co tydzień), liczba serii, notatka]
     dzien: 0 = niedziela, 1 = poniedziałek … 6 = sobota */
  const PLAN = {
    nazwa: 'SPLIT (sbl)', rir: 0, rozg: 1,
    dni: [
      { id: 'wt', dzien: 2, nazwa: 'Pull', sloty: [
        ['recline_curl', 1], ['supinacja', 1], ['kelso_wide', 2], ['keenan_flaps', 2], ['close_grip_row', 1],
        ['rear_delt_fly', 1], ['rzymska', 1], ['brachialis', 1], ['leg_curl', 1], ['hip_thrust', 1]] },
      { id: 'sr', dzien: 3, nazwa: 'Anterior', sloty: [
        ['plaska', 2], ['hammer_supinacja', 1], ['shoulder_press', 1, 'D1, D2'],
        ['wznosy_zza', 1, 'Wznosy bokiem · D2, D3'], ['wznosy_sprzed', 1, 'Wznosy bokiem · D3, D4, D5'],
        ['pushdown_single', 2], ['allachy', 1], ['leg_ext', 2], ['side_crunch_machine', 1], ['przywodziciele_maszyna', 2]] },
      { id: 'cz', dzien: 4, nazwa: 'Posterior', sloty: [
        ['recline_curl', 1], ['supinacja', 1], ['lat_pulldown', 2], ['kelso_wide', 2], ['standing_leg_curl', 2, '−1 RIR'],
        ['close_grip_row', 1], ['rzymska', 1], ['rear_delt_fly', 1], ['brachioradialis_curl', 1], ['wrist_ext', 1], ['calves', 2]] },
      { id: 'pt', dzien: 5, nazwa: 'Push', sloty: [
        ['plaska', 2], ['hammer_dodatni', 2], ['shoulder_press', 1], ['wznosy_sprzed', 1, 'Wznosy bokiem'], ['wznosy_zza', 1, 'Wznosy bokiem'],
        ['triceps_ext', 2], ['crunche', 2], ['side_crunch', 1], ['leg_ext', 1]] },
      { id: 'nd', dzien: 0, nazwa: 'Upper', sloty: [
        ['plaska', 2], ['recline_curl', 1], ['supinacja', 1], [['wznosy_zza', 'wznosy_sprzed'], 1, 'Wznosy bokiem'],
        ['hammer_dodatni', 1], ['keenan_flaps', 2], ['kelso', 1], ['shoulder_press', 1], ['triceps_ext', 2], ['rear_delt_fly', 1],
        [['brachialis', 'brachioradialis_curl'], 1], ['crunche', 1], ['side_crunch', 1]] }
    ]
  };

  window.CW = { BAZA, KATEGORIE, SPRZET, PLAN, parseM };
})();
