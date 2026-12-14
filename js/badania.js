/* ==========================================================================
   badania.js — mięśnie głębokie w ćwiczeniach + strefy objętości (v1.3)
   --------------------------------------------------------------------------
   akt: [ćwiczenie, jak mocno mięsień pracuje (EMG, % maksymalnego skurczu
   MVIC – NIE udział w całym ruchu), skrót źródła]. zr: klucze z ZR.
   ========================================================================== */
window.BADANIA = {
  skala: 'Liczby to aktywacja w % maksymalnego skurczu (MVIC): jak mocno mięsień pracuje względem swojego maksimum – nie jaką część ruchu wykonuje, bo tego nie da się zmierzyć. Orientacyjnie: <20% niska, 20–40% umiarkowana, 40–60% wysoka, >60% bardzo wysoka (Escamilla 2009). W aplikacji stabilizator na 20–40% liczy się jako ¼ serii, na 40–60% jako ½, pełna seria tylko dla mięśnia, który decyduje o upadku.',
  zr: {
    escamilla09: { t: 'Escamilla i in. 2009, Sports Med 39(8):663–685 – przegląd: aktywność mięśni barku w ćwiczeniach' },
    reinold07: { t: 'Reinold i in. 2007, J Athl Train 42(4):464–469 – nadgrzebieniowy w full can / empty can', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2140071' },
    watt11: { t: 'Wattanaprakornkul i in. 2011, J Electromyogr Kinesiol 21(6):1041–1049 – stożek rotatorów w wyciskaniu i wiosłowaniu', u: 'https://pubmed.ncbi.nlm.nih.gov/21978788/' },
    region: { t: 'Regionalna aktywność podgrzebieniowego i nadgrzebieniowego w rotacji zewnętrznej (fine-wire EMG), Sports Health', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9460097' },
    ijspt: { t: 'IJSPT – stożek rotatorów w ćwiczeniach zakresu ruchu (fine-wire EMG)', u: 'https://ijspt.scholasticahq.com/article/29513.pdf' },
    moseley92: { t: 'Moseley i in. 1992, Am J Sports Med 20(2):128–134 – mięśnie łopatki w programie ćwiczeń', u: 'https://pubmed.ncbi.nlm.nih.gov/1558238/' },
    parlevliet21: { t: 'Parlevliet i in. 2021, Am J Sports Med 49:2729–2736 – głębokie mięśnie łopatki (fine-wire EMG)' },
    castelein16: { t: 'Castelein i in. 2016, Man Ther 22:158–164 – zębaty przedni a piersiowy mniejszy', u: 'https://pubmed.ncbi.nlm.nih.gov/26749459/' },
    travill61: { t: 'Travill i Basmajian 1961, Anat Rec – EMG mięśni supinujących przedramię' },
    mcgill96: { t: 'McGill, Juker, Kropf 1996, Clin Biomech 11(3):170–172 – czworoboczny lędźwi', u: 'https://libra.unine.ch/handle/123456789/22822' },
    andersson96: { t: 'Andersson i in. 1996, Clin Biomech 11(7):392–400 – czworoboczny lędźwi i prostowniki', u: 'https://pubmed.ncbi.nlm.nih.gov/11415651/' },
    kubo19: { t: 'Kubo i in. 2019, Eur J Appl Physiol 119:1933–1942 – głębokość przysiadu a objętość mięśni', u: 'https://pubmed.ncbi.nlm.nih.gov/31230110/' },
    kojic22: { t: 'Kojic i in. 2022, Int J Environ Res Public Health – przysiad a głowy czworogłowego', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9737272' },
    juker98: { t: 'Juker i in. 1998, Med Sci Sports Exerc 30(2):301–310 – biodrowo-lędźwiowy i mięśnie brzucha' },
    schoenfeld17: { t: 'Schoenfeld i in. 2017, J Sports Sci 35(11):1073–1082 – serie tygodniowo a przyrost mięśni (metaanaliza)', u: 'https://researchgate.net/profile/Brad-Schoenfeld/publication/305455324_Dose-response_relationship_between_weekly_resistance_training_volume_and_increases_in_muscle_mass_A_systematic_review_and_meta-analysis/links/59dc0269458515e9ab4527d6/Dose-response-relationship-between-weekly-resistance-training-volume-and-increases-in-muscle-mass-A-systematic-review-and-meta-analysis.pdf' },
    johnson73: { t: 'Johnson i in. 1973, J Neurol Sci 18:111–129 – typy włókien w 36 mięśniach człowieka (autopsja)', u: 'https://pubmed.ncbi.nlm.nih.gov/4120482/' },
    schoenfeld17lh: { t: 'Schoenfeld i in. 2017, J Strength Cond Res 31(12):3508–3523 – niskie vs wysokie obciążenia (metaanaliza)' },
    bld21: { t: 'Deficyt obustronny (bilateral limb deficit), BMC Sports Sci Med Rehabil 2021', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8362259' },
    biolsport15: { t: 'Biol Sport 2015;32:35–40 – prostowanie nóg jednonóż vs obunóż u trenujących', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4314602' },
    macdougall85: { t: 'MacDougall i in. 1985, J Appl Physiol 58:785–790 – ciśnienie tętnicze w ciężkim treningu siłowym' },
    nunes25: { t: 'Nunes i in. 2025, Int J Sports Med 46(5):334–343 – preacher vs incline curl', u: 'https://pubmed.ncbi.nlm.nih.gov/39809454/' },
    zabaleta23: { t: 'Zabaleta-Korta i in. 2023, J Hum Kinet – incline vs preacher curl, przyrost regionalny', u: 'https://pubmed.ncbi.nlm.nih.gov/37559762/' },
    maeo23: { t: 'Maeo i in. 2023, Eur J Sport Sci 23(7):1240–1250 – triceps nad głową vs neutralnie', u: 'https://pubmed.ncbi.nlm.nih.gov/35819335/' },
    maeo21: { t: 'Maeo i in. 2021, Med Sci Sports Exerc 53(4):825–837 – uginanie nóg siedząc vs leżąc' },
    marchetti11: { t: 'Marchetti i Uchida 2011, J Appl Biomech 27:380–384 – pullover: piersiowy vs najszerszy (EMG)' },
    kinoshita23: { t: 'Kinoshita i in. 2023, Front Physiol 14:1272106 – wspięcia stojąc vs siedząc', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10753835' },
    plotkin23: { t: 'Plotkin i in. 2023, Front Physiol 14:1279170 – hip thrust vs przysiad', u: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10593473/' },
    robinson24: { t: 'Robinson i in. 2024, Sports Med 54(9) – bliskość upadku a hipertrofia i siła (metaregresja)', u: 'https://rke.abertay.ac.uk/en/publications/exploring-the-dose-response-relationship-between-estimated-resist/' },
    refalo24: { t: 'Refalo i in. 2024, J Sports Sci 42(1):85–101 – upadek vs 1–2 RIR u trenujących', u: 'https://pubmed.ncbi.nlm.nih.gov/38393985/' },
    schoenfeld16: { t: 'Schoenfeld i in. 2016, Sports Med 46(11):1689–1697 – częstotliwość: 2× w tygodniu lepiej niż 1×', u: 'https://pubmed.ncbi.nlm.nih.gov/27102172/' },
    grgic19: { t: 'Grgic, Schoenfeld, Latella 2019, J Sci Med Sport 22(3):361–370 – częstotliwość a hipertrofia (przegląd)', u: 'https://pubmed.ncbi.nlm.nih.gov/30236847/' },
    laurent11: { t: 'Laurent i in. 2011, J Strength Cond Res 25(3):620–628 – skala odczuwanej regeneracji (PRS) a wynik w kolejnym wysiłku', u: 'https://pubmed.ncbi.nlm.nih.gov/20581704/' },
    hopkins00: { t: 'Hopkins 2000, Sports Med 30(1):1–15 – miary rzetelności: typowy błąd (zmienność dzień do dnia) i ocena, czy zmiana jest prawdziwa', u: 'https://doi.org/10.2165/00007256-200030010-00001' },
    grgic20: { t: 'Grgic i in. 2020, Sports Med Open 6:31 – powtarzalność testu 1RM (przegląd systematyczny): zmienność zwykle kilka procent', u: 'https://doi.org/10.1186/s40798-020-00260-z' },
    halperin22: { t: 'Halperin i in. 2022, Sports Med 52(2):377–390 – trafność szacowania powtórzeń do upadku (RIR): błąd średnio ok. 1 powtórzenia', u: 'https://doi.org/10.1007/s40279-021-01559-x' },
    tolusso22: { t: 'Tolusso i in. 2022, Int J Sports Physiol Perform 17(6):886–892 – PRS po przysiadach; związek z wynikiem jest indywidualny', u: 'https://doi.org/10.1123/ijspp.2021-0360' },
    strengthlevel: { t: 'Strength Level – normy siłowe względem masy ciała (dane zgłaszane przez użytkowników, nie badanie naukowe)', u: 'https://strengthlevel.com/strength-standards/male/kg' },
    hermann24: { t: 'Hermann, …, Schoenfeld 2024 (preprint SportRxiv) – jedna seria do upadku vs 2 RIR u trenujących, 8 tyg.: przyrost częściej na korzyść upadku, różnice umiarkowane', u: 'https://sportrxiv.org/index.php/server/preprint/download/484/1032/967' },
    remmert25: { t: 'Remmert, Pelland i in. 2025 (preprint SportRxiv) – objętość na sesję: malejące korzyści, plateau przyrostu ok. 11 serii na partię w sesji', u: 'https://sportrxiv.org/index.php/server/preprint/view/537' },
    iversen21: { t: 'Iversen i in. 2021, Sports Med 51(10):2079–2095 – „No Time to Lift?”: min. 4 serie tygodniowo na partię, objętość ważniejsza niż częstotliwość', u: 'https://pubmed.ncbi.nlm.nih.gov/34125411/' },
    pelland26: { t: 'Pelland i in. 2026, Sports Med 56(2):481–505 – objętość i częstotliwość a hipertrofia i siła (67 badań, serie „ułamkowe”): dawka minimalna ok. 4 serie, najwyższa efektywność 5–10', u: 'https://sportrxiv.org/index.php/server/preprint/view/460' }
  },
  m: {
    nadgrzebieniowy: {
      akt: [
        ['Unoszenie ramion w płaszczyźnie łopatki: full can, empty can, prone full can', 'ok. 62–67% MVIC – bardzo wysoka, podobna we wszystkich trzech', 'Reinold 2007'],
        ['Wyciskania i wiosłowania', 'brak dokładnych pomiarów – pracuje jako stabilizator barku', '']],
      upadek: 'W wyciskaniach i wiosłowaniach serię kończy klatka, plecy albo triceps – nadgrzebieniowy ma wtedy zapas. Do upadku dochodzi w unoszeniu w płaszczyźnie łopatki (full can) i we wznosach bokiem.',
      jak: 'Full can: ramię ok. 30° przed linią barku, kciuk w górę, unoszenie do wysokości barku. Aktywacja jak w empty can, a mniej drażni bark. 2–4 serie tygodniowo po 12–20 powtórzeń (RIR 1–3) jako dodatek do wznosów bokiem.',
      zr: ['reinold07', 'escamilla09']
    },
    podgrzebieniowy: {
      akt: [
        ['Wyciskanie na ławce', 'wyraźnie wyższa niż podłopatkowego – stabilizuje bark od tyłu', 'Wattanaprakornkul 2011'],
        ['Wiosłowanie', 'niższa niż podłopatkowego', 'Wattanaprakornkul 2011'],
        ['Rotacja zewnętrzna stojąc', 'ok. 37–60% MVIC przy maksymalnym wysiłku, ok. 22–29% przy umiarkowanym (zależy od części mięśnia i ustawienia ramienia)', 'Sports Health, fine-wire EMG']],
      upadek: 'W wyciskaniu pracuje, ale nie ogranicza ruchu. Do upadku dochodzi dopiero w rotacji zewnętrznej i w face pullach.',
      jak: 'Rotacja zewnętrzna z linką lub hantlą (ramię przy tułowiu albo w pozycji 90/90), face pull. 2–4 serie tygodniowo po 12–20 powtórzeń.',
      zr: ['watt11', 'region']
    },
    podlopatkowy: {
      akt: [
        ['Wiosłowanie', 'wyższa niż podgrzebieniowego – stabilizuje bark od przodu', 'Wattanaprakornkul 2011'],
        ['Wyciskanie na ławce', 'niższa niż podgrzebieniowego', 'Wattanaprakornkul 2011'],
        ['Ćwiczenia bierne i wspomagane (wahadło, ślizgi)', 'nawet tu nie spada poniżej ok. 15% MVIC – pracuje prawie zawsze', 'IJSPT, fine-wire EMG']],
      upadek: 'W wiosłowaniach i ściąganiach jest stabilizatorem, więc nie dochodzi do upadku. Do upadku: rotacja wewnętrzna z oporem.',
      jak: 'Rotacja wewnętrzna z linką: najpierw ramię przy tułowiu, potem w odwiedzeniu 90° (90/90). 2–3 serie tygodniowo po 12–20 powtórzeń jako dodatek.',
      zr: ['watt11', 'ijspt']
    },
    rownoleglo: {
      akt: [
        ['Wiosłowanie', 'powyżej 50% maks. testu mięśniowego przez większość ruchu – jedno z 4 najlepszych ćwiczeń na mięśnie łopatki', 'Moseley 1992'],
        ['Ćwiczenia łopatkowe leżąc (na brzuchu i na boku)', '25–45% MVIC – umiarkowana', 'Parlevliet 2021']],
      upadek: 'W wiosłowaniu z pełnym ściągnięciem łopatek pracują mocno, więc pod koniec serii są blisko swojego limitu. W ściąganiu drążka i w wyciskaniach – nie.',
      jak: 'Wiosłowania z pauzą 1 s przy ściągniętych łopatkach, Kelso shrugs, unoszenie T na ławce. Liczą się razem z wiosłowaniami – 10–20 serii tygodniowo na plecy zwykle wystarcza.',
      zr: ['moseley92', 'parlevliet21']
    },
    dzwigacz: {
      akt: [
        ['Wiosłowanie', 'powyżej 50% maks. testu mięśniowego – jedno z najlepszych ćwiczeń', 'Moseley 1992'],
        ['Ćwiczenia łopatkowe leżąc', '25–45% MVIC – umiarkowana', 'Parlevliet 2021']],
      upadek: 'Mocno pracuje w wiosłowaniach i szrugsach, w wyciskaniach słabo. Rzadko to on ogranicza ruch.',
      jak: 'Szrugsy i wiosłowania zwykle wystarczają, osobny trening rzadko jest potrzebny.',
      zr: ['moseley92', 'parlevliet21']
    },
    pec_mniejszy: {
      akt: [
        ['Pompki plus (przy ścianie i na podłodze), serratus punch', '15–29% MVIC – niska do umiarkowanej', 'Castelein 2016'],
        ['Ćwiczenia łopatkowe leżąc na boku', 'niska', 'Parlevliet 2021'],
        ['Wyciskania, dipy', 'brak dokładnych pomiarów', '']],
      upadek: 'Pomaga zębatemu przy wysuwaniu łopatki – w żadnym z badanych ćwiczeń nie zbliża się do maksimum.',
      jak: 'Osobny trening zwykle niepotrzebny. Mocniej pracuje w pompkach plus i dipach; serratus punch angażuje go najmniej względem zębatego.',
      zr: ['castelein16', 'parlevliet21']
    },
    kruczo: {
      akt: [['Ćwiczenia siłowe', 'brak wiarygodnych pomiarów EMG – mięsień trudno dostępny dla elektrody', '']],
      upadek: 'Nie wiadomo. Anatomicznie zgina i przywodzi ramię, więc pomaga przy wyciskaniach, rozpiętkach i wznosach przodem – raczej nie ogranicza ruchu.',
      jak: 'Rozpiętki, wznosy przodem, wyciskania na skosie.',
      zr: []
    },
    odwracacz: {
      akt: [
        ['Supinacja bez oporu', 'pracuje sam, biceps prawie milczy', 'Travill i Basmajian 1961'],
        ['Supinacja z oporem lub przy zgiętym łokciu', 'dołącza biceps i przejmuje dużą część pracy', 'Travill i Basmajian 1961']],
      upadek: 'W uginaniach z supinacją o upadku decyduje biceps, nie odwracacz.',
      jak: 'Rotacje przedramienia z młotkiem albo hantlą trzymaną za jeden koniec, przy prostym łokciu – wtedy biceps mniej pomaga.',
      zr: ['travill61']
    },
    czw_ledzwi: {
      akt: [
        ['Ciężkie podnoszenie sztangi (do 70 kg)', 'ok. 74% maksimum – bardzo wysoka', 'McGill 1996'],
        ['Deska boczna', 'ok. 54% maksimum – wysoka', 'McGill 1996'],
        ['Zgięcie boczne tułowia leżąc na boku', 'najwyższa ze zbadanych zadań', 'Andersson 1996']],
      upadek: 'W ciężkim martwym ciągu i przy noszeniu ciężaru w jednej ręce pracuje blisko maksimum, więc może się mocno zmęczyć. W symetrycznym przysiadzie mniej.',
      jak: 'Deska boczna, spacer walizkowy (ciężar w jednej ręce), skłony boczne. 2–4 serie tygodniowo.',
      zr: ['mcgill96', 'andersson96']
    },
    obszerny_posredni: {
      akt: [
        ['Przysiad (pełny i do połowy)', 'rośnie jak obszerny boczny i przyśrodkowy (ok. +5% objętości prostowników kolana); prosty uda nie rośnie', 'Kubo 2019'],
        ['Przysiad do równoległej', 'wzrost wszystkich głów czworogłowego', 'Kojic 2022']],
      upadek: 'To jeden z głównych mięśni przysiadu – kiedy kończysz serię, jest razem z pozostałymi obszernymi blisko upadku. Liczy się jako pełna seria.',
      jak: 'Przysiady, suwnica, hack, prostowanie nóg w pełnym zakresie. Prosty uda potrzebuje dodatkowo prostowania nóg, bo przysiad prawie go nie rozwija.',
      zr: ['kubo19', 'kojic22']
    },
    biceps_dluga: {
      akt: [
        ['Uginanie na ławce skośnej (incline – ramię za tułowiem)', 'większy przyrost górnej (bliżej barku) części zginaczy łokcia niż preacher', 'Nunes 2025'],
        ['Uginanie na modlitewniku (preacher)', 'większy przyrost dolnej (bliżej łokcia) części zginaczy łokcia', 'Nunes 2025; Zabaleta-Korta 2023']],
      jak: 'Łącz oba: recline/incline curl (górna część) i preacher (dolna). Badania mierzyły biceps i ramienny razem, więc nie rozdzielają głów ani ramiennego.',
      zr: ['nunes25', 'zabaleta23']
    },
    biceps_krotka: {
      akt: [['Preacher vs incline curl', 'preacher: większy przyrost dolnej części zginaczy łokcia, incline: górnej', 'Nunes 2025']],
      jak: 'Preacher i spider curl (ramię przed tułowiem) plus uginanie z supinacją.', zr: ['nunes25', 'zabaleta23']
    },
    ramienny: {
      akt: [['Uginanie na modlitewniku (preacher)', 'większy przyrost dolnej części zginaczy łokcia – tam ramienny jest relatywnie duży, ale nie mierzono go osobno', 'Nunes 2025']],
      jak: 'Preacher, uginanie młotkowe i nachwytem (biceps pomaga wtedy mniej).', zr: ['nunes25']
    },
    triceps_dluga: {
      akt: [['Wyprosty nad głową vs prostowanie na wyciągu (12 tyg.)', 'głowa długa +28,5% vs +19,6% objętości – mimo mniejszych ciężarów nad głową', 'Maeo 2023']],
      jak: 'Główne ćwiczenie na triceps rób nad głową (wyciąg, hantla, francuskie z łokciami za głową).', zr: ['maeo23']
    },
    triceps_boczna: {
      akt: [['Wyprosty nad głową vs prostowanie na wyciągu (12 tyg.)', 'głowy boczna i przyśrodkowa razem +14,6% vs +10,5%', 'Maeo 2023']],
      jak: 'Pushdown dalej ma sens, ale wyprosty nad głową rozwijały triceps lepiej – także głowy jednostawowe.', zr: ['maeo23']
    },
    pec_brzu: {
      akt: [['Pullover ze sztangą', 'piersiowy większy aktywniejszy niż najszerszy', 'Marchetti i Uchida 2011'], ['Dipy, skos ujemny', 'brak badań przyrostu samej części brzusznej', '']],
      jak: 'Wyprost ramienia z uniesienia: pullover z hantlą na ławce, linki z góry. Dipy jako uzupełnienie.', zr: ['marchetti11']
    },
    dwuglowy_uda: {
      akt: [['Uginanie nóg siedząc (biodro zgięte) vs leżąc', 'większy przyrost tyłu uda siedząc (mięśnie bardziej rozciągnięte); bez różnicy dla głowy krótkiej dwugłowego', 'Maeo 2021']],
      jak: 'Uginanie siedząc jako główne, leżąc lub stojąc jako uzupełnienie; do tego RDL.', zr: ['maeo21']
    },
    polsciegnisty: { akt: [['Uginanie nóg siedząc vs leżąc', 'większy przyrost siedząc', 'Maeo 2021']], jak: 'Uginanie siedząc.', zr: ['maeo21'] },
    polblonisty: { akt: [['Uginanie nóg siedząc vs leżąc', 'większy przyrost siedząc', 'Maeo 2021']], jak: 'Uginanie siedząc.', zr: ['maeo21'] },
    brzuchaty: {
      akt: [['Wspięcia stojąc (kolano proste) vs siedząc (12 tyg.)', 'brzuchaty boczny +12,4% vs +1,7%, przyśrodkowy +9,2% vs +0,6%', 'Kinoshita 2023']],
      jak: 'Wspięcia na prostych nogach – siedząc brzuchaty prawie nie rośnie.', zr: ['kinoshita23']
    },
    plaszczkowaty: {
      akt: [['Wspięcia stojąc vs siedząc (12 tyg.)', 'podobny przyrost: +2,1% vs +2,9%', 'Kinoshita 2023']],
      jak: 'Rośnie w obu wersjach; wspięcia stojąc rozwijają przy okazji brzuchaty, więc są lepszym wyborem.', zr: ['kinoshita23']
    },
    posladkowy_wielki: {
      akt: [['Hip thrust vs przysiad (9 tyg., ta sama liczba serii)', 'podobny przyrost pośladków; przysiad dodatkowo rozwinął czworogłowy i przywodziciele', 'Plotkin 2023']],
      jak: 'Hip thrust albo przysiad – dla pośladków podobnie; wybierz to, co lepiej pasuje do reszty planu.', zr: ['plotkin23']
    },
    biodrowo_ledzwiowy: {
      akt: [
        ['Podnoszenie sztangi (do 100 kg)', 'poniżej 15% MVC – niska', 'Juker 1998'],
        ['Brzuszki (sit-up), wszystkie odmiany', '15–35% MVC – umiarkowana', 'Juker 1998'],
        ['Spięcia (curl-up)', 'poniżej 10% MVC', 'Juker 1998']],
      upadek: 'W przysiadach i martwych ciągach prawie nie pracuje, więc nie dochodzi do upadku. Do upadku: unoszenie nóg lub kolan w zwisie albo na poręczach.',
      jak: 'Unoszenie nóg lub kolan w zwisie albo na poręczach, unoszenie kolana z oporem.',
      zr: ['juker98']
    }
  },
  mnOpis: 'RIR 2 = seria normalna (×1). Domyślnie wg badań: RIR 0 i −1 ×1,15, RIR 1 ×1,07, RIR 3 ×0,93, RIR 4 ×0,87, RIR 5+ ×0,8 – metaregresja Robinsona (2024) pokazała liniowy wzrost przyrostu im bliżej upadku (ok. −0,02 SMD na każde RIR, czyli kilka procent). U trenujących 0 i 1–2 RIR dały podobny przyrost (Refalo 2024), a przy jednej serii na ćwiczenie seria do upadku wypadała nieco lepiej niż 2 RIR (Hermann 2024, preprint). Seria rozgrzewkowa liczy się według szacowanego RIR (od RIR 7 coraz mniej, lekka rozgrzewka = 0 – to założenie aplikacji). Jedna partia w jednej sesji: do 6 serii w pełni, 6–11 po 0,6, ponad 11 po 0,2 (plateau ok. 11 serii na sesję – Remmert 2025), więc te same serie rozłożone na 2–3 dni liczą się więcej. Częstotliwość sama w sobie nie zmieniała przyrostu przy tej samej objętości (Pelland 2026). Mnożniki RIR 0 i 1 możesz zmienić poniżej.',
  mnZr: ['robinson24', 'refalo24', 'hermann24', 'remmert25', 'pelland26'],
  normy: {
    plaska: { n: 'wyciskanie na ławce', m: [1.25, 1.5], k: [0.75, 1.1] }, przysiad: { n: 'przysiad', m: [1.75, 2.25], k: [1.25, 1.75] },
    martwy: { n: 'martwy ciąg', m: [2, 2.5] }, lat_pulldown: { n: 'ściąganie drążka', m: [1, 1.5] }, sciaganie_szeroki: { n: 'ściąganie drążka', m: [1, 1.5] },
    leg_ext: { n: 'prostowanie nóg', m: [1.25, 1.75] }, close_grip_row: { n: 'wiosłowanie siedząc', m: [1, 1.5] }, wiosl_szeroki: { n: 'wiosłowanie siedząc', m: [1, 1.5] },
    leg_curl: { n: 'uginanie nóg siedząc', m: [1, 1.5] }, leg_curl_siedzac: { n: 'uginanie nóg siedząc', m: [1, 1.5] },
    pushdown_linka: { n: 'prostowanie ramion na wyciągu', m: [0.7, 1.05], k: [0.45, 0.7] }, pushdown_drazek: { n: 'prostowanie ramion na wyciągu', m: [0.7, 1.05], k: [0.45, 0.7] },
    pushdown_single: { n: 'prostowanie ramion na wyciągu (×2 – jednorącz)', m: [0.7, 1.05], k: [0.45, 0.7], x: 2 },
    lydki_siedzac: { n: 'wspięcia siedząc', m: [1.25, 1.75], k: [1, 1.75] }, shoulder_press: { n: 'wyciskanie nad głowę siedząc', m: [1, 1.25], k: [0.5, 0.75] },
    uginanie_hantle: { n: 'uginanie hantli (na hantlę)', m: [0.25, 0.35], j: 1 },
    wznosy_linka: { n: 'wznosy bokiem na wyciągu', m: [0.23, 0.45], j: 1 }, wznosy_zza: { n: 'wznosy bokiem na wyciągu', m: [0.23, 0.45], j: 1 }, wznosy_sprzed: { n: 'wznosy bokiem na wyciągu', m: [0.23, 0.45], j: 1 }
  },
  jedno: 'Ćwiczenie jednostronne: na jedną kończynę zwykle wygenerujesz więcej siły niż w wersji obustronnej (deficyt obustronny, najczęściej kilka–kilkanaście procent, większy w dużych, wielostawowych ćwiczeniach nóg). Między stronami zrób krótką przerwę (ok. 10–30 s): w trakcie ciężkiej serii ciśnienie tętnicze mocno rośnie, a po jej przerwaniu szybko spada.',
  jednoZr: ['bld21', 'biolsport15', 'macdougall85'],
  obj: {
    krotko: 'Wg najnowszej metaregresji (Pelland 2026, 67 badań): ok. 4 serie tygodniowo to dawka minimalna, 5–10 daje najwięcej wzrostu z każdej serii, powyżej 10 przyrost dalej rośnie, ale każda kolejna seria daje mniej.',
    dlugo: '**Jak liczymy:** seria efektywna = 1 dla mięśnia głównego, ½ dla pomocniczego, ¼ dla stabilizującego – takie serie „ułamkowe” najlepiej przewidywały przyrost w metaanalizie Pellanda i in. (2026, 67 badań). Do tego mnożnik bliskości upadku (RIR) i malejące korzyści w jednej sesji.\n**0–4 – niska dawka:** poniżej dawki minimalnej z metaanaliz (ok. 4 serie tygodniowo dawały już wykrywalny przyrost). To orientacja – seria do upadku robiona w osobne dni może wystarczyć nawet przy ok. 4 seriach w tygodniu (Iversen 2021).\n**4–10 – efektywnie:** najwyższa efektywność – każda seria daje najwięcej wzrostu. Mieści się tu np. 2 serie do upadku 3× w tygodniu.\n**10–19 – więcej, mniej efektywnie:** przyrost dalej rośnie, ale na kolejny wykrywalny efekt trzeba dołożyć ok. 6–11 serii.\n**19–30 – mało efektywnie:** jeszcze trochę więcej wzrostu za dużo pracy i regeneracji.\n**30+ – bardzo mało efektywnie:** najmniejszy zysk z każdej serii.\n**Intensywność:** przyrost rośnie, im bliżej upadku kończysz serię – liniowo, kilka procent na każde RIR (Robinson 2024). U trenujących 0 i 1–2 RIR dały podobny przyrost (Refalo 2024), a przy jednej serii na ćwiczenie seria do upadku wypadała nieco lepiej niż 2 RIR (Hermann 2024, preprint). Siła rosła podobnie niezależnie od RIR.\n**Częstotliwość:** przy tej samej objętości nie zmieniała przyrostu mięśni (wpływała tylko na siłę) (Pelland 2026). Pośrednio ma znaczenie, bo w jednej sesji kolejne serie na partię dają coraz mniej (ok. 11 serii to plateau – Remmert 2025).\n**Wniosek:** mała objętość + wysoka intensywność (np. 2 serie RIR 0–1, 2–3× w tygodniu) to bardzo efektywny wybór. Większa objętość nie jest gorsza – daje dalszy przyrost, tylko mniejszy z każdej serii.\nMałe mięśnie i stabilizatory (stożek rotatorów, przedramiona, łydki) często zbierają dużo serii „ubocznie” z ćwiczeń wielostawowych – dla nich ¼ serii to lekka praca. Mięśni, których się zwykle osobno nie trenuje (np. piszczelowy, krawiecki), nie oznaczam jako „za mało”. Progi są orientacyjne: zależą od stażu, snu, jedzenia i bliskości upadku.',
    zr: ['pelland26', 'iversen21', 'robinson24', 'refalo24', 'hermann24', 'remmert25', 'schoenfeld17', 'grgic19']
  }
};
