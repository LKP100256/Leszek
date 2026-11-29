/* ==========================================================================
   plany.js — gotowe plany do wyboru (v1.3)
   --------------------------------------------------------------------------
   Format jak PLAN w cwiczenia.js: slot = [id ćwiczenia, serie, notatka].
   dzien: 1 = poniedziałek … 6 = sobota, 0 = niedziela. Plan Leszka (SPLIT sbl)
   dokłada app.js jako pierwszy. Cel: ok. 10–20 serii na partię tygodniowo.
   ========================================================================== */
window.PLANY = [
  {
    id: 'fbw3', nazwa: 'FBW 3× – całe ciało', opis: 'Dla początkujących: 3 treningi całego ciała, proste ćwiczenia, ok. 9–12 serii na partię.',
    dni: [
      { id: 'fbw-a', dzien: 1, nazwa: 'Całe ciało A', sloty: [
        ['przysiad', 3, '6–10 powt., RIR 2'], ['plaska', 3, '6–10 powt., RIR 2'], ['wiosl_hantla', 3, '8–12 powt.'], ['rdl', 2, '8–10 powt.'],
        ['wyc_hantli_glowa', 2, '8–12 powt.'], ['uginanie_hantle', 2, '10–15 powt.'], ['pushdown_linka', 2, '10–15 powt.'], ['plank', 2, '30–60 s']] },
      { id: 'fbw-b', dzien: 3, nazwa: 'Całe ciało B', sloty: [
        ['suwnica', 3, '8–12 powt.'], ['wyc_skos_hantle', 3, '8–12 powt.'], ['sciaganie_szeroki', 3, '8–12 powt.'], ['leg_curl_lezac', 2, '10–15 powt.'],
        ['wznosy_hantle', 3, '12–20 powt.'], ['face_pull', 2, '12–20 powt.'], ['unoszenie_nog', 2, '10–15 powt.']] },
      { id: 'fbw-c', dzien: 5, nazwa: 'Całe ciało C', sloty: [
        ['bulgarski', 3, '8–12 powt. na nogę'], ['chest_press', 3, '8–12 powt.'], ['wiosl_t', 3, '8–12 powt.'], ['hip_thrust', 2, '8–12 powt.'],
        ['wznosy_linka', 2, '12–20 powt.'], ['mlotkowe', 2, '10–15 powt.'], ['wyprost_nad_glowa', 2, '10–15 powt.'], ['deska_boczna', 2, '30–45 s na stronę']] }
    ]
  },
  {
    id: 'ul4', nazwa: 'Góra / dół 4×', opis: '2× góra i 2× dół w tygodniu, każda partia 2×, ok. 12–16 serii na partię.',
    dni: [
      { id: 'ul-ga', dzien: 1, nazwa: 'Góra A', sloty: [
        ['plaska', 3, '5–8 powt., RIR 1–2'], ['wiosl_sztanga', 3, '6–10 powt.'], ['ohp', 2, '6–10 powt.'], ['sciaganie_szeroki', 3, '8–12 powt.'],
        ['wznosy_hantle', 3, '12–20 powt.'], ['uginanie_sztanga', 2, '8–12 powt.'], ['francuskie', 2, '8–12 powt.']] },
      { id: 'ul-da', dzien: 2, nazwa: 'Dół A', sloty: [
        ['przysiad', 3, '5–8 powt., RIR 1–2'], ['rdl', 3, '6–10 powt.'], ['leg_ext', 2, '10–15 powt.'], ['leg_curl_siedzac', 2, '10–15 powt.'],
        ['lydki_stojac', 3, '10–15 powt.'], ['ab_wheel', 2, '8–12 powt.']] },
      { id: 'ul-gb', dzien: 4, nazwa: 'Góra B', sloty: [
        ['wyc_skos_hantle', 3, '8–12 powt.'], ['wiosl_skos_hantle', 3, '8–12 powt.'], ['podciaganie_nachwyt', 3, '6–10 powt.'], ['wznosy_linka', 3, '12–20 powt.'],
        ['brama_srodek', 2, '12–15 powt.'], ['reverse_pec_deck', 2, '12–20 powt.'], ['bayesian', 2, '10–15 powt.'], ['pushdown_linka', 2, '10–15 powt.']] },
      { id: 'ul-db', dzien: 5, nazwa: 'Dół B', sloty: [
        ['hack', 3, '8–12 powt.'], ['hip_thrust', 3, '8–12 powt.'], ['leg_curl_lezac', 3, '10–15 powt.'], ['bulgarski', 2, '8–12 powt. na nogę'],
        ['lydki_siedzac', 3, '12–20 powt.'], ['unoszenie_nog', 2, '10–15 powt.']] }
    ]
  },
  {
    id: 'ppl3', nazwa: 'Push / Pull / Legs 3×', opis: 'Pchanie, ciągnięcie i nogi – każda partia raz w tygodniu, więcej serii na trening.',
    dni: [
      { id: 'ppl-push', dzien: 1, nazwa: 'Push', sloty: [
        ['plaska', 3, '5–8 powt.'], ['wyc_skos_hantle', 3, '8–12 powt.'], ['ohp', 3, '6–10 powt.'], ['wznosy_hantle', 4, '12–20 powt.'],
        ['dipy', 2, '8–12 powt.'], ['pushdown_linka', 3, '10–15 powt.'], ['wyprost_nad_glowa', 2, '10–15 powt.']] },
      { id: 'ppl-pull', dzien: 3, nazwa: 'Pull', sloty: [
        ['podciaganie_nachwyt', 3, '6–10 powt.'], ['wiosl_sztanga', 3, '6–10 powt.'], ['wiosl_szeroki', 3, '10–12 powt.'], ['face_pull', 3, '12–20 powt.'],
        ['uginanie_sztanga', 3, '8–12 powt.'], ['mlotkowe', 2, '10–15 powt.'], ['szrugsy', 2, '10–15 powt.']] },
      { id: 'ppl-legs', dzien: 5, nazwa: 'Legs', sloty: [
        ['przysiad', 4, '5–8 powt.'], ['rdl', 3, '6–10 powt.'], ['suwnica', 3, '10–15 powt.'], ['leg_curl_lezac', 3, '10–15 powt.'],
        ['lydki_stojac', 4, '10–15 powt.'], ['unoszenie_nog', 3, '10–15 powt.']] }
    ]
  },
  {
    id: 'sila3', nazwa: 'Siła 3× – przysiad, wyciskanie, martwy', opis: 'Nacisk na siłę w bojach: 3–6 powtórzeń, dłuższe przerwy (3–5 min), mniej ćwiczeń.',
    dni: [
      { id: 'sila-a', dzien: 1, nazwa: 'Przysiad + wyciskanie', sloty: [
        ['przysiad', 4, '3–5 powt., RIR 1–2'], ['plaska', 4, '3–5 powt., RIR 1–2'], ['wiosl_sztanga', 3, '6–8 powt.'], ['deska_boczna', 2, '30–45 s na stronę']] },
      { id: 'sila-b', dzien: 3, nazwa: 'Martwy + wyciskanie nad głowę', sloty: [
        ['martwy', 3, '2–5 powt., RIR 1–2'], ['ohp', 4, '4–6 powt.'], ['podciaganie_nachwyt', 3, '5–8 powt.'], ['unoszenie_nog', 2, '10–15 powt.']] },
      { id: 'sila-c', dzien: 5, nazwa: 'Objętość', sloty: [
        ['przysiad_pauza', 3, '5–8 powt.'], ['waskie', 3, '6–8 powt.'], ['rdl', 3, '6–8 powt.'], ['wiosl_t', 3, '8–10 powt.'], ['face_pull', 2, '12–20 powt.']] }
    ]
  },
  {
    id: 'dom3', nazwa: 'Dom 3× – hantle i masa ciała', opis: 'Bez siłowni: para hantli, drążek i ławka (albo krzesło).',
    dni: [
      { id: 'dom-a', dzien: 1, nazwa: 'Dom A', sloty: [
        ['goblet', 3, '10–15 powt.'], ['pompki', 3, 'do RIR 1–2'], ['wiosl_hantla', 3, '10–12 powt.'], ['rdl_hantle', 3, '10–12 powt.'],
        ['wyc_hantli_glowa', 2, '10–12 powt.'], ['uginanie_hantle', 2, '12–15 powt.'], ['dead_bug', 2, '8–10 na stronę']] },
      { id: 'dom-b', dzien: 3, nazwa: 'Dom B', sloty: [
        ['bulgarski', 3, '10–12 powt. na nogę'], ['pompki_nogi_wyzej', 3, 'do RIR 1–2'], ['podciaganie_podchwyt', 3, '5–10 powt.'], ['mostek', 3, '12–15 powt.'],
        ['wznosy_hantle', 3, '15–20 powt.'], ['pompki_diamentowe', 2, 'do RIR 1–2'], ['deska_boczna', 2, '30–45 s na stronę']] },
      { id: 'dom-c', dzien: 5, nazwa: 'Dom C', sloty: [
        ['wykroki_chodzone', 3, '10–12 kroków na nogę'], ['wyc_plaska_hantle', 3, '10–12 powt.'], ['inverted_row', 3, '8–12 powt.'], ['rdl_jednonoz', 2, '10 powt. na nogę'],
        ['odwr_rozpietki', 3, '15–20 powt.'], ['mlotkowe', 2, '12–15 powt.'], ['hollow', 2, '20–40 s']] }
    ]
  }
];
