/* ==========================================================================
   cwiczenia2.js — rozszerzenie bazy ćwiczeń (v1.3) + mięśnie głębokie
   --------------------------------------------------------------------------
   Ładowany po cwiczenia.js, przed app.js. Dopisuje nowe ćwiczenia do CW.BAZA
   i dokłada mięśnie głębokie do ćwiczeń wielostawowych według badań EMG
   (szczegóły i źródła: js/badania.js). Zasada wag dla stabilizatorów:
   ok. 20–40% MVIC = .25, ok. 40–60% = .5; pełna seria (1) tylko dla mięśnia,
   który decyduje o upadku w danym ćwiczeniu.
   ========================================================================== */
(function () {
  'use strict';
  const CW = window.CW; if (!CW) return;
  const E = (id, n, kat, sp, m, x) => Object.assign({ id, n, kat, sp, m: CW.parseM(m) }, x || {});
  const J = { j: 1 };

  const NOWE = [
    /* ---------- KLATKA ---------- */
    E('smith_plaska', 'Wyciskanie na ławce płaskiej w Smithcie', 'klatka', 'maszyna', 'pec_most:1 pec_oboj:.5 pec_brzu:.5 d1:.5 triceps_boczna:.5 triceps_przys:.5 podgrzebieniowy:.25'),
    E('wyc_ujemny_hantle', 'Wyciskanie hantli na skosie ujemnym', 'klatka', 'hantle', 'pec_brzu:1 pec_most:1 triceps_boczna:.5 triceps_przys:.5 d1:.25 podgrzebieniowy:.25'),
    E('floor_press', 'Wyciskanie z podłogi (floor press)', 'klatka', 'sztanga', 'pec_most:1 triceps_boczna:1 triceps_przys:1 pec_oboj:.5 d1:.5 triceps_dluga:.25 podgrzebieniowy:.25'),
    E('chest_press_skos', 'Wyciskanie na maszynie na skosie', 'klatka', 'maszyna', 'pec_oboj:1 pec_most:.5 d1:.5 d2:.25 triceps_boczna:.5 triceps_przys:.5'),
    E('pompki_nogi_wyzej', 'Pompki z nogami na podwyższeniu', 'klatka', 'masa ciała', 'pec_oboj:1 pec_most:.5 d1:.5 d2:.25 triceps_boczna:.5 triceps_przys:.5 zebaty:.5 pec_mniejszy:.25 prosty_brzucha:.25'),
    E('rozpietki_skos', 'Rozpiętki z hantlami na skosie dodatnim', 'klatka', 'hantle', 'pec_oboj:1 pec_most:.5 d1:.25 kruczo:.25'),
    E('brama_srodek', 'Krzyżowanie linek na wysokości klatki', 'klatka', 'wyciąg', 'pec_most:1 pec_oboj:.5 pec_brzu:.5 d1:.25'),
    E('dipy_maszyna', 'Dipy na maszynie', 'klatka', 'maszyna', 'pec_brzu:1 pec_most:1 triceps_boczna:1 triceps_przys:1 triceps_dluga:.5 d1:.25'),
    E('pompki_plus', 'Pompki plus (wysunięcie łopatek)', 'klatka', 'masa ciała', 'zebaty:1 pec_mniejszy:.25 pec_most:.5 triceps_boczna:.25 triceps_przys:.25 prosty_brzucha:.25',
      { o: 'Na końcu pompki dociśnij podłogę i wysuń łopatki. Piersiowy mniejszy pracuje tu na ok. 15–29% maksimum (Castelein 2016).' }),
    E('pullover_hantla', 'Pullover z hantlą na ławce (dół klatki)', 'klatka', 'hantle', 'pec_brzu:1 pec_most:1 najszerszy:.5 triceps_dluga:.5 obly_wiekszy:.25 zebaty:.25 zginacze:.25',
      { o: 'Wyprost ramienia z uniesienia w płaszczyźnie strzałkowej – akcent na dolne włókna piersiowego. W EMG pullover aktywował piersiowy mocniej niż najszerszy (Marchetti i Uchida 2011).' }),
    E('serratus_punch', 'Serratus punch (wypychanie linki)', 'klatka', 'wyciąg', 'zebaty:1 pec_mniejszy:.25 d1:.25', J),

    /* ---------- PLECY ---------- */
    E('pendlay', 'Wiosłowanie Pendlay (od podłogi)', 'plecy', 'sztanga', 'najszerszy:1 czw_srodkowy:1 rownoleglo:1 obly_wiekszy:.5 @tyl:.5 prostowniki:.5 dzwigacz:.5 @bic:.25 ramienny:.25 podlopatkowy:.25'),
    E('wiosl_podchwyt', 'Wiosłowanie sztangą podchwytem', 'plecy', 'sztanga', 'najszerszy:1 czw_srodkowy:.5 rownoleglo:.5 obly_wiekszy:.5 @bic:.5 ramienny:.5 prostowniki:.5 dzwigacz:.5 d7:.25 podlopatkowy:.25'),
    E('wiosl_skos_hantle', 'Wiosłowanie hantlami na ławce skośnej (podparcie klatki)', 'plecy', 'hantle', 'czw_srodkowy:1 rownoleglo:1 najszerszy:.5 @tyl:.5 obly_wiekszy:.5 dzwigacz:.5 @bic:.25 podlopatkowy:.25'),
    E('meadows', 'Wiosłowanie Meadowsa (landmine jednorącz)', 'plecy', 'sztanga', 'najszerszy:1 czw_srodkowy:.5 rownoleglo:.5 obly_wiekszy:.5 d7:.5 dzwigacz:.5 @bic:.25', J),
    E('seal_row', 'Seal row (leżąc na wysokiej ławce)', 'plecy', 'sztanga', 'czw_srodkowy:1 rownoleglo:1 najszerszy:1 @tyl:.5 dzwigacz:.5 @bic:.25 ramienny:.25 podlopatkowy:.25'),
    E('inverted_row', 'Wiosłowanie w zwisie (inverted row)', 'plecy', 'masa ciała', 'czw_srodkowy:1 rownoleglo:1 najszerszy:.5 @tyl:.5 @bic:.5 dzwigacz:.5 prosty_brzucha:.25'),
    E('podciaganie_neutralne', 'Podciąganie chwytem neutralnym', 'plecy', 'masa ciała', 'najszerszy:1 ramienny:1 obly_wiekszy:.5 @bic:.5 ram_prom:.5 czw_dolny:.25 rownoleglo:.25'),
    E('sciaganie_podchwyt', 'Ściąganie drążka podchwytem', 'plecy', 'wyciąg', 'najszerszy:1 @bic:1 ramienny:.5 obly_wiekszy:.5 czw_dolny:.25'),
    E('pullover_maszyna', 'Pullover na maszynie', 'plecy', 'maszyna', 'najszerszy:1 obly_wiekszy:1 triceps_dluga:.25 pec_most:.25'),
    E('martwy_sumo', 'Martwy ciąg sumo', 'plecy', 'sztanga', 'posladkowy_wielki:1 przyw_wielki:1 @quad:.5 prostowniki:.5 @ham:.5 przywodziciele:.5 czw_ledzwi:.5 czw_gorny:.25 zginacze:.25'),
    E('trap_bar', 'Martwy ciąg z trap bar', 'plecy', 'sztanga', 'posladkowy_wielki:1 @quad:.5 prostowniki:.5 @ham:.5 przyw_wielki:.5 czw_gorny:.5 czw_ledzwi:.5 zginacze:.25'),
    E('rack_pull', 'Martwy ciąg z podwyższenia (rack pull)', 'plecy', 'sztanga', 'prostowniki:1 czw_gorny:1 posladkowy_wielki:.5 czw_srodkowy:.5 zginacze:.5 czw_ledzwi:.5 @ham:.25'),
    E('hiperekstensja_45', 'Wyprosty tułowia na ławce 45°', 'plecy', 'inne', 'prostowniki:1 posladkowy_wielki:.5 @ham:.5 przyw_wielki:.25'),
    E('szrugsy_sztanga', 'Szrugsy ze sztangą', 'plecy', 'sztanga', 'czw_gorny:1 dzwigacz:.5 zginacze:.5 czw_srodkowy:.25'),
    E('prone_t', 'Unoszenie T na ławce (leżąc, kciuki w górę)', 'plecy', 'hantle', 'czw_srodkowy:1 rownoleglo:.5 @tyl:.5 d5:.5 podgrzebieniowy:.5 czw_dolny:.5'),
    E('podciaganie_lopatkowe', 'Podciąganie łopatkowe (scapular pull-up)', 'plecy', 'masa ciała', 'czw_dolny:1 najszerszy:.5 rownoleglo:.5 zginacze:.5 pec_mniejszy:.25'),

    /* ---------- BARKI ---------- */
    E('smith_ohp', 'Wyciskanie nad głowę w Smithcie', 'barki', 'maszyna', 'd1:1 d2:1 d3:.5 triceps_boczna:.5 triceps_przys:.5 czw_gorny:.25 zebaty:.25 pec_oboj:.25'),
    E('landmine_press', 'Wyciskanie landmine jednorącz', 'barki', 'sztanga', 'd1:1 pec_oboj:.5 d2:.5 zebaty:.5 triceps_boczna:.5 triceps_przys:.5 skosne:.25', J),
    E('z_press', 'Z-press (wyciskanie siedząc na podłodze)', 'barki', 'sztanga', 'd1:1 d2:1 d3:.5 triceps_boczna:.5 triceps_przys:.5 czw_gorny:.5 zebaty:.5 prosty_brzucha:.25'),
    E('wznosy_lezac_bokiem', 'Wznosy bokiem leżąc na boku (ławka skośna)', 'barki', 'hantle', 'd3:1 d4:1 nadgrzebieniowy:.5 d2:.25', J),
    E('wznosy_y_skos', 'Unoszenie Y w opadzie na ławce skośnej', 'barki', 'hantle', 'd4:1 d5:1 d3:.5 czw_dolny:.5 nadgrzebieniowy:.25'),
    E('wznosy_przod_linka', 'Wznosy przodem z linką', 'barki', 'wyciąg', 'd1:1 d2:1 pec_oboj:.5 zebaty:.25 kruczo:.25'),
    E('cuban_press', 'Cuban press (rotacja zewnętrzna + wyciskanie)', 'barki', 'hantle', 'podgrzebieniowy:1 obly_mniejszy:1 d3:.5 d4:.5 nadgrzebieniowy:.5 czw_gorny:.25'),
    E('rotacja_zew_bokiem', 'Rotacja zewnętrzna leżąc na boku (hantla)', 'barki', 'hantle', 'podgrzebieniowy:1 obly_mniejszy:1 d7:.25', J),
    E('rotacja_90', 'Rotacja zewnętrzna 90/90 z linką', 'barki', 'wyciąg', 'podgrzebieniowy:1 obly_mniejszy:1 nadgrzebieniowy:.25 d6:.25 d7:.25', J),
    E('rotacja_wew_90', 'Rotacja wewnętrzna 90/90 z linką', 'barki', 'wyciąg', 'podlopatkowy:1 pec_most:.25 najszerszy:.25', J),

    /* ---------- BICEPS ---------- */
    E('drag_curl', 'Drag curl (sztanga prowadzona przy tułowiu)', 'biceps', 'sztanga', 'biceps_dluga:1 biceps_krotka:.5 ramienny:.5'),
    E('modlitewnik_hantla', 'Uginanie hantlą na modlitewniku jednorącz', 'biceps', 'hantle', 'biceps_krotka:1 biceps_dluga:.5 ramienny:.5', J),
    E('uginanie_maszyna', 'Uginanie ramion na maszynie', 'biceps', 'maszyna', '@bic:1 ramienny:.5'),
    E('mlotkowe_lina', 'Uginanie młotkowe z liną na wyciągu', 'biceps', 'wyciąg', 'ram_prom:1 ramienny:1 biceps_dluga:.5'),

    /* ---------- TRICEPS ---------- */
    E('jm_press', 'JM press', 'triceps', 'sztanga', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5 pec_most:.25'),
    E('wyprost_maszyna', 'Prostowanie ramion na maszynie', 'triceps', 'maszyna', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5'),
    E('pushdown_podchwyt', 'Prostowanie ramion na wyciągu podchwytem', 'triceps', 'wyciąg', 'triceps_przys:1 triceps_boczna:.5 triceps_dluga:.5'),
    E('wyprost_glowa_jednoracz', 'Wyprost nad głową jednorącz na wyciągu', 'triceps', 'wyciąg', 'triceps_dluga:1 triceps_boczna:.5 triceps_przys:.5', J),
    E('tate_press', 'Tate press (hantle leżąc)', 'triceps', 'hantle', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5'),
    E('pompki_diamentowe', 'Pompki diamentowe (wąskie)', 'triceps', 'masa ciała', 'triceps_boczna:1 triceps_przys:1 triceps_dluga:.5 pec_most:.5 d1:.25 zebaty:.25'),

    /* ---------- PRZEDRAMIONA ---------- */
    E('zottman', 'Uginanie Zottmana', 'przedramiona', 'hantle', 'ramienny:1 ram_prom:1 @bic:.5 prostowniki_nadg:.5'),
    E('zgin_nadg_za_plecami', 'Uginanie nadgarstków za plecami (sztanga)', 'przedramiona', 'sztanga', 'zginacze:1'),
    E('wrist_roller', 'Wałek nadgarstkowy (wrist roller)', 'przedramiona', 'inne', 'zginacze:1 prostowniki_nadg:1 d1:.25'),
    E('rotacje_przedramienia', 'Rotacje przedramienia z młotkiem (supinacja / pronacja)', 'przedramiona', 'inne', 'odwracacz:1 zginacze:.25 biceps_krotka:.25',
      { j: 1, o: 'Łokieć prosty lub lekko ugięty – wtedy biceps mniej pomaga i więcej pracy robi odwracacz (Travill i Basmajian 1961).' }),
    E('gripper', 'Ściskacz (gripper)', 'przedramiona', 'inne', 'zginacze:1', J),
    E('odch_promieniowe', 'Odchylenie promieniowe nadgarstka (młotek)', 'przedramiona', 'inne', 'prostowniki_nadg:.5 zginacze:.5 ram_prom:.25', J),

    /* ---------- BRZUCH ---------- */
    E('dead_bug', 'Dead bug (martwy robak)', 'brzuch', 'masa ciała', 'prosty_brzucha:1 skosne:.5 biodrowo_ledzwiowy:.25'),
    E('vacuum', 'Vacuum (wciąganie brzucha)', 'brzuch', 'masa ciała', 'poprzeczny:1',
      { o: 'Wydech, potem wciągnij pępek do kręgosłupa i trzymaj 10–20 s, oddychając płytko.' }),
    E('bird_dog', 'Bird dog (klęk podparty, ręka i noga)', 'brzuch', 'masa ciała', 'prostowniki:.5 posladkowy_wielki:.5 skosne:.25 czw_ledzwi:.25'),
    E('deska_boczna', 'Deska boczna (side plank)', 'brzuch', 'masa ciała', 'skosne:1 czw_ledzwi:.5 posladkowy_sredni:.25',
      { o: 'Czworoboczny lędźwi pracuje tu na ok. 54% maksimum (McGill 1996).' }),
    E('spacer_walizkowy', 'Spacer walizkowy (ciężar w jednej ręce)', 'brzuch', 'hantle', 'skosne:1 czw_ledzwi:.5 zginacze:.5 czw_gorny:.25 posladkowy_sredni:.25', J),
    E('reverse_crunch', 'Odwrotne spięcia (reverse crunch)', 'brzuch', 'masa ciała', 'prosty_brzucha:1 skosne:.5 biodrowo_ledzwiowy:.25'),
    E('brzuszki_maszyna', 'Spięcia brzucha na maszynie', 'brzuch', 'maszyna', 'prosty_brzucha:1 skosne:.25'),
    E('hollow', 'Hollow hold (łódka)', 'brzuch', 'masa ciała', 'prosty_brzucha:1 skosne:.5 biodrowo_ledzwiowy:.5'),
    E('unoszenie_kolan_porecze', 'Unoszenie kolan na poręczach (krzesło kapitana)', 'brzuch', 'masa ciała', 'biodrowo_ledzwiowy:1 prosty_brzucha:.5 skosne:.25 prosty_uda:.25'),
    E('drwal', 'Drwal na wyciągu (woodchopper)', 'brzuch', 'wyciąg', 'skosne:1 prosty_brzucha:.25 posladkowy_wielki:.25'),
    E('sit_up', 'Brzuszki pełne (sit-up)', 'brzuch', 'masa ciała', 'prosty_brzucha:1 biodrowo_ledzwiowy:.25 skosne:.25',
      { o: 'Biodrowo-lędźwiowy pracuje tu na ok. 15–35% maksimum, przy spięciach (curl-up) poniżej 10% (Juker 1998).' }),

    /* ---------- NOGI ---------- */
    E('goblet', 'Przysiad goblet (z hantlą)', 'uda_przod', 'hantle', '@quad:1 posladkowy_wielki:.5 przyw_wielki:.5 prosty_brzucha:.25 prostowniki:.25'),
    E('przysiad_pauza', 'Przysiad z pauzą', 'uda_przod', 'sztanga', '@quad:1 posladkowy_wielki:1 przyw_wielki:1 prosty_uda:.5 przywodziciele:.5 prostowniki:.5'),
    E('pendulum', 'Przysiad wahadłowy (pendulum squat)', 'uda_przod', 'maszyna', '@quad:1 prosty_uda:.5 posladkowy_wielki:.5 przyw_wielki:.25'),
    E('smith_przysiad', 'Przysiad w Smithcie', 'uda_przod', 'maszyna', '@quad:1 prosty_uda:.5 posladkowy_wielki:.5 przyw_wielki:.5'),
    E('belt_squat', 'Przysiad z pasem (belt squat)', 'uda_przod', 'maszyna', '@quad:1 posladkowy_wielki:.5 przyw_wielki:.5'),
    E('wykroki_chodzone', 'Wykroki chodzone', 'uda_przod', 'hantle', '@quad:1 posladkowy_wielki:1 przyw_wielki:.5 prosty_uda:.25 posladkowy_sredni:.25', J),
    E('step_up', 'Wejścia na skrzynię (step-up)', 'uda_przod', 'hantle', '@quad:1 posladkowy_wielki:1 posladkowy_sredni:.25 przyw_wielki:.25', J),
    E('suwnica_jednonoz', 'Suwnica jednonóż', 'uda_przod', 'maszyna', '@quad:1 posladkowy_wielki:.5 przyw_wielki:.5 posladkowy_sredni:.25', J),
    E('reverse_nordic', 'Odwrotny nordic (reverse nordic)', 'uda_przod', 'masa ciała', 'prosty_uda:1 @quad:1'),
    E('spanish_squat', 'Hiszpański przysiad z taśmą (spanish squat)', 'uda_przod', 'inne', '@quad:1 prosty_uda:.25'),
    E('unoszenie_kolana', 'Unoszenie kolana z oporem (zginacze biodra)', 'uda_przod', 'inne', 'biodrowo_ledzwiowy:1 prosty_uda:.5 napinacz:.25 krawiecki:.25', J),
    E('wykrok_tyl', 'Wykrok w tył', 'posladki', 'hantle', 'posladkowy_wielki:1 @quad:1 przyw_wielki:.5 posladkowy_sredni:.25', J),
    E('hip_thrust_maszyna', 'Hip thrust na maszynie', 'posladki', 'maszyna', 'posladkowy_wielki:1 @ham:.25 przyw_wielki:.25 posladkowy_sredni:.25'),
    E('odwodzenie_linka', 'Odwodzenie nogi w bok na wyciągu', 'posladki', 'wyciąg', 'posladkowy_sredni:1 napinacz:.5 posladkowy_wielki:.25', J),
    E('odwodzenie_lezac', 'Odwodzenie nogi leżąc na boku', 'posladki', 'masa ciała', 'posladkowy_sredni:1 napinacz:.5', J),
    E('ghr', 'Glute-ham raise (GHR)', 'uda_tyl', 'maszyna', '@ham:1 posladkowy_wielki:.5 brzuchaty:.5'),
    E('rdl_hantle', 'Martwy ciąg rumuński z hantlami', 'uda_tyl', 'hantle', '@ham:1 posladkowy_wielki:1 przyw_wielki:.5 prostowniki:.5 zginacze:.25'),
    E('rdl_jednonoz', 'Martwy ciąg rumuński na jednej nodze', 'uda_tyl', 'hantle', '@ham:1 posladkowy_wielki:1 posladkowy_sredni:.5 przyw_wielki:.5 prostowniki:.25', J),
    E('leg_curl_jednonoz', 'Uginanie nogi leżąc jednonóż', 'uda_tyl', 'maszyna', '@ham:1 brzuchaty:.5', J),
    E('przywodzenie_linka', 'Przywodzenie nogi na wyciągu', 'przywodziciele', 'wyciąg', 'przywodziciele:1 przyw_wielki:.5', J),
    E('lydki_stojac', 'Wspięcia na palce stojąc (maszyna / Smith)', 'lydki', 'maszyna', 'brzuchaty:1 plaszczkowaty:.5'),
    E('lydki_jednonoz', 'Wspięcia na palce jednonóż z hantlą', 'lydki', 'hantle', 'brzuchaty:1 plaszczkowaty:.5 strzalkowe:.25', J),
    E('donkey', 'Wspięcia osła (donkey calf raise)', 'lydki', 'maszyna', 'brzuchaty:1 plaszczkowaty:.5'),

    /* ---------- SZYJA ---------- */
    E('szyja_prostowanie', 'Prostowanie szyi z obciążeniem', 'szyja', 'inne', 'czw_gorny:.5 dzwigacz:.5'),
    E('szyja_bok', 'Zgięcie boczne szyi z obciążeniem', 'szyja', 'inne', 'mostkowo_oboj:1 czw_gorny:.25 dzwigacz:.25', J)
  ];

  /* Mięśnie głębokie w ćwiczeniach z bazy (dopisywane, jeśli ich brak):
     - wyciskania: podgrzebieniowy aktywniejszy niż podłopatkowy (Wattanaprakornkul 2011)
     - wiosłowania: odwrotnie; dźwigacz i równoległoboczne > 50% maks. testu (Moseley 1992)
     - pompki: piersiowy mniejszy 15–29% MVIC (Castelein 2016)
     - martwy ciąg: czworoboczny lędźwi ok. 74% maks. przy ciężkim podnoszeniu (McGill 1996) */
  const GLEBOKIE = {
    'plaska wyc_plaska_hantle wyc_skos_sztanga wyc_skos_hantle wyc_skos_ujemny chest_press smith_skos hammer_supinacja hammer_dodatni waskie': 'podgrzebieniowy:.25',
    'close_grip_row wiosl_sztanga wiosl_hantla wiosl_t wiosl_szeroki wiosl_maszyna': 'podlopatkowy:.25 dzwigacz:.5',
    'pompki': 'pec_mniejszy:.25',
    'martwy': 'czw_ledzwi:.5',
    'farmer': 'czw_ledzwi:.25',
    // poprzeczny brzucha – orientacyjnie (notatka Leszka: deska, vacuum; brak dokładnych pomiarów EMG)
    'plank dead_bug hollow': 'poprzeczny:.5',
    'ab_wheel pallof deska_boczna': 'poprzeczny:.25'
  };

  /* Mięśnie pomocnicze (anatomia): chwyt pracuje także z paskami (słabiej), krawiecki i smukły
     pomagają w uginaniu kolana, strzałkowe – we wspięciach. Ustawiane jako max(obecna, nowa). */
  const POMOC = {
    'lat_pulldown close_grip_row keenan_flaps kelso_wide kelso straight_arm pullover podciaganie_nachwyt podciaganie_podchwyt podciaganie_neutralne sciaganie_szeroki sciaganie_neutralny sciaganie_jednoracz sciaganie_podchwyt wiosl_sztanga wiosl_hantla wiosl_t wiosl_szeroki wiosl_maszyna pendlay wiosl_podchwyt wiosl_skos_hantle meadows seal_row inverted_row': 'zginacze:.25',
    'recline_curl supinacja brachialis uginanie_sztanga uginanie_lamana uginanie_hantle modlitewnik spider_curl bayesian uginanie_linka koncentryczne drag_curl modlitewnik_hantla uginanie_maszyna': 'zginacze:.25',
    'martwy martwy_sumo trap_bar rack_pull szrugsy szrugsy_sztanga': 'zginacze:.5',
    'mlotkowe mlotkowe_lina': 'prostowniki_nadg:.25',
    'leg_curl leg_curl_siedzac leg_curl_lezac standing_leg_curl leg_curl_jednonoz nordic ghr': 'krawiecki:.25 przywodziciele:.25',
    'unoszenie_nog unoszenie_kolan_porecze': 'krawiecki:.25',
    'calves lydki_stojac donkey lydki_suwnica': 'strzalkowe:.25'
  };
  const ids = new Set(CW.BAZA.map(e => e.id));
  for (const e of NOWE) if (!ids.has(e.id)) { CW.BAZA.push(e); ids.add(e.id); }
  for (const lista in GLEBOKIE) {
    const dod = CW.parseM(GLEBOKIE[lista]);
    for (const id of lista.split(' ')) {
      const e = CW.BAZA.find(x => x.id === id); if (!e) continue;
      for (const k in dod) if (!(k in e.m)) e.m[k] = dod[k];
    }
  }
  for (const lista in POMOC) {
    const dod = CW.parseM(POMOC[lista]);
    for (const id of lista.split(' ')) { const e = CW.BAZA.find(x => x.id === id); if (e) for (const k in dod) e.m[k] = Math.max(e.m[k] || 0, dod[k]); }
  }
})();
