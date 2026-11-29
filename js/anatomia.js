/* ==========================================================================
   anatomia.js — model mięśni 2D (przód / tył), warstwa powierzchowna i głęboka
   --------------------------------------------------------------------------
   Układ współrzędnych: viewBox 240 × 480, oś symetrii x = 120.
   Kształty są opisane dla PRAWEJ połowy obrazka (x ≥ 120); lewa połowa
   powstaje przez odbicie lustrzane. Punkt [x, y, 1] = ostry narożnik.
   Warstwa: 's' = tylko powierzchowna, 'd' = tylko głęboka, 'b' = obie.
   Kolejność na liście = kolejność rysowania (pierwsze = najgłębiej).
   ========================================================================== */
(function () {
  'use strict';
  const W = 240, H = 480;

  const GRUPY = [
    { id: 'klatka', n: 'Klatka' }, { id: 'plecy', n: 'Plecy' }, { id: 'barki', n: 'Barki' },
    { id: 'rece', n: 'Ręce' }, { id: 'brzuch', n: 'Brzuch' }, { id: 'nogi', n: 'Nogi' }, { id: 'szyja', n: 'Szyja' }
  ];

  // [id, nazwa, łacina, grupa, podgrupa, głęboki(1/0), opis]
  const LISTA = [
    ['pec_oboj', 'Piersiowy większy – część obojczykowa', 'm. pectoralis major, pars clavicularis', 'klatka', 'Piersiowy większy', 0, 'Górna klatka: zgięcie ramienia i przywodzenie poziome w uniesieniu – wyciskanie na skosie dodatnim, linki od dołu (low-to-high).'],
    ['pec_most', 'Piersiowy większy – część mostkowo-żebrowa', 'm. pectoralis major, pars sternocostalis', 'klatka', 'Piersiowy większy', 0, 'Środkowa, największa część klatki: przywodzenie poziome (płaska, dipy), rotacja wewnętrzna i opuszczanie ramienia z uniesienia (pullover).'],
    ['pec_brzu', 'Piersiowy większy – część brzuszna', 'm. pectoralis major, pars abdominalis', 'klatka', 'Piersiowy większy', 0, 'Dolna klatka – dipy, skos ujemny, linki z góry.'],
    ['pec_mniejszy', 'Piersiowy mniejszy', 'm. pectoralis minor', 'klatka', 'Piersiowy mniejszy i zębaty', 1, 'Pod piersiowym większym; obniża łopatkę (depresja) i razem z zębatym przednim ją wysuwa (protrakcja).'],
    ['zebaty', 'Zębaty przedni', 'm. serratus anterior', 'klatka', 'Piersiowy mniejszy i zębaty', 0, 'Wysuwa łopatkę (protrakcja) i rotuje ją ku górze – pompki plus, dociśnięcie na końcu wyciskania i dipów.'],

    ['d1', 'Naramienny D1', 'm. deltoideus – segment 1 (≈ A1, pars clavicularis)', 'barki', 'Przedni akton (D1–D2)', 0, 'Najbardziej przyśrodkowy segment przedniego aktonu – zgięcie ramienia: shoulder press, wznosy przodem chwytem neutralnym, wąskie dipy.'],
    ['d2', 'Naramienny D2', 'm. deltoideus – segment 2 (≈ A2–A3)', 'barki', 'Przedni akton (D1–D2)', 0, 'Przedni akton – shoulder press (ramię bardziej nad głową), wznosy przodem nachwytem, wznosy bokiem zza tułowia.'],
    ['d3', 'Naramienny D3', 'm. deltoideus – segment 3 (≈ A3/M1, pars acromialis)', 'barki', 'Środkowy akton (D3)', 0, 'Środek barku (szerokość) – wznosy bokiem zza tułowia, wznosy bokiem klasyczne. U Sakomy przy unoszeniu w płaszczyźnie łopatki najmocniej pracowały A3 i M1.'],
    ['d4', 'Naramienny D4', 'm. deltoideus – segment 4 (≈ P1)', 'barki', 'Tylny akton (D4–D7)', 0, 'Przejście środka w tył (≈ P1) – wznosy bokiem sprzed tułowia, Y-raise.'],
    ['d5', 'Naramienny D5', 'm. deltoideus – segment 5 (≈ P1–P2)', 'barki', 'Tylny akton (D4–D7)', 0, 'Tylny akton (≈ P1–P2) – Y-raise, wznosy bokiem sprzed tułowia, odwrotne rozpiętki.'],
    ['d6', 'Naramienny D6', 'm. deltoideus – segment 6 (≈ P2–P3, pars spinalis)', 'barki', 'Tylny akton (D4–D7)', 0, 'Tylny akton – odwrotne rozpiętki (rear delt), reverse pec deck, wiosłowania.'],
    ['d7', 'Naramienny D7', 'm. deltoideus – segment 7 (≈ P3, pars spinalis)', 'barki', 'Tylny akton (D4–D7)', 0, 'Najbardziej przyśrodkowy segment tylnego aktonu – odwrotne rozpiętki, wiosłowania; pomaga też w przywodzeniu.'],
    ['nadgrzebieniowy', 'Nadgrzebieniowy', 'm. supraspinatus', 'barki', 'Stożek rotatorów', 1, 'Stożek rotatorów – odwodzenie ramienia. Najważniejszy na starcie ruchu (ok. 0–15°), ale wg EMG pracuje mocno w całym unoszeniu.'],
    ['podgrzebieniowy', 'Podgrzebieniowy', 'm. infraspinatus', 'barki', 'Stożek rotatorów', 0, 'Stożek rotatorów – rotacja zewnętrzna (główna funkcja), pomaga w odwodzeniu poziomym.'],
    ['obly_mniejszy', 'Obły mniejszy', 'm. teres minor', 'barki', 'Stożek rotatorów', 0, 'Stożek rotatorów – rotacja zewnętrzna (główna funkcja), pomaga w odwodzeniu poziomym, stabilizuje głowę kości ramiennej.'],
    ['podlopatkowy', 'Podłopatkowy', 'm. subscapularis', 'barki', 'Stożek rotatorów', 1, 'Stożek rotatorów – rotacja wewnętrzna (główna funkcja), pomaga w przywodzeniu; leży na przedniej powierzchni łopatki.'],

    ['czw_gorny', 'Czworoboczny – część górna (zstępująca)', 'm. trapezius, pars descendens', 'plecy', 'Czworoboczny', 0, 'Unoszenie (elewacja) i rotacja łopatki ku górze – szrugsy, unoszenie ramion w przód i nad głowę.'],
    ['czw_srodkowy', 'Czworoboczny – część środkowa (poprzeczna)', 'm. trapezius, pars transversa', 'plecy', 'Czworoboczny', 0, 'Ściąganie łopatek (retrakcja) i odwodzenie poziome przy zgiętej ręce – Kelso shrugs, szerokie wiosłowanie.'],
    ['czw_dolny', 'Czworoboczny – część dolna (wstępująca)', 'm. trapezius, pars ascendens', 'plecy', 'Czworoboczny', 0, 'Obniżanie (depresja) i rotacja łopatki ku górze – ściąganie drążka, pullover, Y-raise.'],
    ['rownoleglo', 'Równoległoboczne', 'mm. rhomboidei major et minor', 'plecy', 'Mięśnie łopatki (głębokie)', 1, 'Pod czworobocznym; retrakcja łopatek.'],
    ['dzwigacz', 'Dźwigacz łopatki', 'm. levator scapulae', 'plecy', 'Mięśnie łopatki (głębokie)', 1, 'Unosi kąt górny łopatki.'],
    ['najszerszy', 'Najszerszy grzbietu', 'm. latissimus dorsi', 'plecy', 'Najszerszy i obły większy', 0, 'Wyprost ramienia (straight-arm, pullover – akcent na dolne włókna), przywodzenie (podciąganie, ściąganie – górne włókna) i rotacja wewnętrzna. Części: piersiowa, lędźwiowa i biodrowa.'],
    ['obly_wiekszy', 'Obły większy', 'm. teres major', 'plecy', 'Najszerszy i obły większy', 0, 'Działa jak najszerszy: wyprost, przywodzenie i rotacja wewnętrzna ramienia.'],
    ['prostowniki', 'Prostowniki grzbietu', 'm. erector spinae', 'plecy', 'Prostowniki grzbietu', 0, 'Wyprost kręgosłupa – ławka rzymska, martwe ciągi.'],

    ['biceps_dluga', 'Dwugłowy ramienia – głowa długa', 'm. biceps brachii, caput longum', 'rece', 'Biceps i ramienny', 0, 'Boczna głowa bicepsa; najmocniej rozciągnięta przy ramieniu za tułowiem (recline/incline curl).'],
    ['biceps_krotka', 'Dwugłowy ramienia – głowa krótka', 'm. biceps brachii, caput breve', 'rece', 'Biceps i ramienny', 0, 'Przyśrodkowa głowa bicepsa; mocno pracuje przy supinacji i modlitewniku.'],
    ['ramienny', 'Ramienny', 'm. brachialis', 'rece', 'Biceps i ramienny', 0, 'Pod bicepsem – czysty zginacz łokcia (brachialis).'],
    ['kruczo', 'Kruczo-ramienny', 'm. coracobrachialis', 'rece', 'Biceps i ramienny', 1, 'Zgina i przywodzi ramię.'],
    ['triceps_dluga', 'Trójgłowy – głowa długa', 'm. triceps brachii, caput longum', 'rece', 'Triceps', 0, 'Jedyna głowa przechodząca przez bark – rośnie przy wyprostach nad głową.'],
    ['triceps_boczna', 'Trójgłowy – głowa boczna', 'm. triceps brachii, caput laterale', 'rece', 'Triceps', 0, 'Zewnętrzna „podkowa” tricepsa.'],
    ['triceps_przys', 'Trójgłowy – głowa przyśrodkowa', 'm. triceps brachii, caput mediale', 'rece', 'Triceps', 0, 'Pracuje we wszystkich wyprostach łokcia.'],
    ['ram_prom', 'Ramienno-promieniowy', 'm. brachioradialis', 'rece', 'Przedramiona', 0, 'Zginacz łokcia w chwycie neutralnym i nachwycie.'],
    ['zginacze', 'Zginacze nadgarstka i palców', 'mm. flexores carpi et digitorum', 'rece', 'Przedramiona', 0, 'Chwyt, uginanie nadgarstków.'],
    ['prostowniki_nadg', 'Prostowniki nadgarstka i palców', 'mm. extensores carpi et digitorum', 'rece', 'Przedramiona', 0, 'Wyprosty nadgarstków (wrist extensions).'],
    ['odwracacz', 'Odwracacz', 'm. supinator', 'rece', 'Przedramiona', 1, 'Supinacja przedramienia (razem z bicepsem).'],

    ['prosty_brzucha', 'Prosty brzucha', 'm. rectus abdominis', 'brzuch', 'Prosty brzucha', 0, 'Zgięcie kręgosłupa – allachy, crunche.'],
    ['skosne', 'Skośne brzucha', 'mm. obliqui externus et internus abdominis', 'brzuch', 'Skośne i boczne', 0, 'Rotacja tułowia (odcinek piersiowo-lędźwiowy) i zgięcia boczne – drwal (woodchopper), side crunch.'],
    ['czw_ledzwi', 'Czworoboczny lędźwi', 'm. quadratus lumborum', 'brzuch', 'Skośne i boczne', 1, 'Głęboki – zgięcie boczne tułowia.'],
    ['poprzeczny', 'Poprzeczny brzucha', 'm. transversus abdominis', 'brzuch', 'Poprzeczny brzucha', 1, 'Najgłębszy mięsień brzucha – ściska jamę brzuszną i podnosi ciśnienie śródbrzuszne (stabilizacja tułowia). Vacuum, deska.'],

    ['posladkowy_wielki', 'Pośladkowy wielki', 'm. gluteus maximus', 'nogi', 'Pośladki i biodra', 0, 'Wyprost biodra – hip thrust.'],
    ['posladkowy_sredni', 'Pośladkowy średni', 'm. gluteus medius', 'nogi', 'Pośladki i biodra', 0, 'Odwodzenie i stabilizacja miednicy.'],
    ['biodrowo_ledzwiowy', 'Biodrowo-lędźwiowy', 'm. iliopsoas', 'nogi', 'Pośladki i biodra', 0, 'Zginacz biodra.'],
    ['napinacz', 'Napinacz powięzi szerokiej', 'm. tensor fasciae latae', 'nogi', 'Pośladki i biodra', 0, 'Zgięcie i odwodzenie biodra.'],
    ['prosty_uda', 'Prosty uda', 'm. rectus femoris', 'nogi', 'Czworogłowy uda', 0, 'Jedyna głowa czworogłowego przechodząca przez biodro.'],
    ['obszerny_boczny', 'Obszerny boczny', 'm. vastus lateralis', 'nogi', 'Czworogłowy uda', 0, 'Zewnętrzna część uda.'],
    ['obszerny_przys', 'Obszerny przyśrodkowy', 'm. vastus medialis', 'nogi', 'Czworogłowy uda', 0, '„Łezka” nad kolanem.'],
    ['obszerny_posredni', 'Obszerny pośredni', 'm. vastus intermedius', 'nogi', 'Czworogłowy uda', 1, 'Pod prostym uda.'],
    ['krawiecki', 'Krawiecki', 'm. sartorius', 'nogi', 'Czworogłowy uda', 0, 'Najdłuższy mięsień ciała.'],
    ['dwuglowy_uda', 'Dwugłowy uda', 'm. biceps femoris', 'nogi', 'Tył uda', 0, 'Boczna część tyłu uda.'],
    ['polsciegnisty', 'Półścięgnisty', 'm. semitendinosus', 'nogi', 'Tył uda', 0, 'Przyśrodkowa część tyłu uda.'],
    ['polblonisty', 'Półbłoniasty', 'm. semimembranosus', 'nogi', 'Tył uda', 0, 'Przyśrodkowa, głębsza część tyłu uda.'],
    ['przywodziciele', 'Przywodziciele (długi, krótki, grzebieniowy, smukły)', 'mm. adductores, m. pectineus, m. gracilis', 'nogi', 'Przywodziciele', 0, 'Przywodzenie uda – maszyna do przywodzicieli.'],
    ['przyw_wielki', 'Przywodziciel wielki', 'm. adductor magnus', 'nogi', 'Przywodziciele', 0, 'Przywodzi i prostuje biodro.'],
    ['brzuchaty', 'Brzuchaty łydki', 'm. gastrocnemius', 'nogi', 'Łydki i podudzie', 0, 'Wspięcia na prostych nogach.'],
    ['plaszczkowaty', 'Płaszczkowaty', 'm. soleus', 'nogi', 'Łydki i podudzie', 0, 'Wspięcia na ugiętych nogach (siedząc).'],
    ['piszczelowy', 'Piszczelowy przedni', 'm. tibialis anterior', 'nogi', 'Łydki i podudzie', 0, 'Zgięcie grzbietowe stopy.'],
    ['strzalkowe', 'Strzałkowe', 'mm. fibulares', 'nogi', 'Łydki i podudzie', 0, 'Boczna strona podudzia.'],

    ['mostkowo_oboj', 'Mostkowo-obojczykowo-sutkowy', 'm. sternocleidomastoideus', 'szyja', 'Szyja', 0, 'Zgięcie i rotacja szyi.']
  ];
  const MIESNIE = LISTA.map(r => ({ id: r[0], n: r[1], l: r[2], g: r[3], pg: r[4], gl: !!r[5], o: r[6] || '' }));
  const M = Object.fromEntries(MIESNIE.map(m => [m.id, m]));

  // ----- sylwetka (prawa połowa, od czubka głowy zgodnie z ruchem wskazówek do krocza)
  const SYL = [[120,8],[131,10],[138,18],[140,30],[139,42],[136,52],[132,59],[131,64],[132,70],[135,75],[146,80],[158,84],[168,88],[177,94],[183,104],[186,116],[187,135],[188,155],[189,172],[190,184],[195,198],[198,215],[200,232],[200,244],[204,255],[205,268],[202,282],[195,286],[191,277],[189,264],[187,247],[184,230],[178,212],[173,196],[170,184],[167,168],[164,150],[162,136],[160,126,1],[161,140],[160,158],[156,176],[151,194],[150,204],[153,216],[159,232],[163,250],[164,272],[162,300],[157,326],[153,344],[154,356],[157,372],[157,388],[153,410],[149,430],[148,446],[153,458],[153,468],[146,472],[136,472],[133,464],[134,448],[132,432],[128,412],[127,392],[128,374],[130,358],[130,344],[128,326],[126,300],[124,274],[122,252],[120,246,1]];

  // ----- PRZÓD
  const PRZOD = [
    ['najszerszy', 'b', [[159,130],[162,138],[161,150],[160,162],[158,172],[155,168],[157,156],[158,144],[157,134]]],
    ['skosne', 'b', [[140,148],[146,156],[152,164],[158,171],[155,182],[151,195],[150,206],[152,214],[146,222],[138,231],[131,238],[134,226],[137,210],[140,192],[140,172],[140,158]]],
    ['zebaty', 'b', [
      [[150,139],[158,134],[161,137],[158,142],[151,144]],
      [[150,147],[158,143],[161,147],[158,152],[151,153]],
      [[150,156],[158,152],[160,156],[157,161],[151,162]],
      [[151,165],[157,161],[159,165],[155,170],[151,171]]]],
    ['prosty_brzucha', 'b', [
      [[122,139,1],[131,140],[137,143],[138,152],[122,153,1]],
      [[122,156,1],[138,155],[139,167],[122,168,1]],
      [[122,171,1],[139,170],[139,184],[122,185,1]],
      [[122,188,1],[139,187],[137,203],[133,220],[128,234],[122,241,1]]]],
    ['pec_mniejszy', 'd', [[156,100],[160,104],[150,118],[142,132],[136,131],[138,121],[147,108]]],
    ['podlopatkowy', 'd', [[157,110],[163,112],[165,122],[162,132],[157,128],[155,118]]],
    ['poprzeczny', 'd', [[141,151],[148,159],[155,169],[153,183],[149,197],[148,209],[146,218],[140,226],[134,233],[136,220],[138,206],[140,190],[140,170]]],
    ['pec_brzu', 's', [[122,127,1],[137,125],[151,122],[163,119],[161,126],[155,134],[145,139],[133,140],[124,137]]],
    ['pec_most', 's', [[122,101,1],[132,103],[144,107],[156,111],[166,113,1],[163,119],[151,122],[137,125],[122,127,1]]],
    ['pec_oboj', 's', [[122,86],[132,86],[142,87],[148,89],[152,97],[158,106],[166,113,1],[156,111],[144,107],[132,103],[122,101,1]]],
    ['mostkowo_oboj', 'b', [[129,50],[133,53],[130,64],[126,76],[122,83],[121,80],[123,70],[126,58]]],
    ['czw_gorny', 'b', [[131,63],[134,72],[146,79],[157,84],[154,86],[142,84],[134,80],[130,72]]],
    ['triceps_dluga', 'b', [[161,128],[164,128],[165,138],[166,148],[164,148],[162,138]]],
    ['triceps_przys', 'b', [[165,150],[167,150],[169,162],[172,176],[173,184],[170,184],[168,172],[166,160]]],
    ['ramienny', 's', [[183,148],[186,150],[188,160],[189,172],[188,182],[184,186],[181,184],[183,174],[184,162],[184,152]]],
    ['ramienny', 'd', [[166,140],[172,138],[180,142],[186,150],[189,166],[189,180],[183,186],[175,184],[169,176],[166,158]]],
    ['kruczo', 'd', [[162,124],[167,118],[171,126],[171,142],[168,148],[164,140]]],
    ['biceps_krotka', 's', [[164,124],[168,121],[171,128],[174,140],[176,154],[177,168],[178,182],[175,184],[172,176],[169,162],[167,148],[165,136]]],
    ['biceps_dluga', 's', [[171,124],[175,124],[179,134],[183,146],[184,160],[183,172],[180,182],[178,182],[177,168],[176,154],[174,140],[171,128]]],
    ['d1', 'b', [[146,87,1],[157,84.8,1],[161.5,100],[167.5,116],[172.5,130],[177,141,1],[170,134],[163,123],[156,110],[150,97]]],
    ['d2', 'b', [[157,84.8,1],[169,88,1],[173,102],[176,116],[177,130],[177,141,1],[172.5,130],[167.5,116],[161.5,100]]],
    ['d3', 'b', [[169,88,1],[177,94],[183,104],[186,116],[185,127],[181,135],[177,141,1],[177,130],[176,116],[173,102]]],
    ['zginacze', 'b', [[172,184],[178,183],[184,190],[190,204],[194,222],[196,240],[189,244],[184,230],[178,213],[173,198],[171,190]]],
    ['ram_prom', 's', [[186,170],[190,176],[195,190],[198,206],[200,224],[200,240],[197,242],[194,226],[190,210],[185,194],[183,182]]],
    ['odwracacz', 'd', [[182,182],[188,184],[192,195],[190,203],[185,199],[181,190]]],
    ['biodrowo_ledzwiowy', 'b', [[133,239],[141,231],[147,236],[146,250],[140,262],[134,256]]],
    ['przywodziciele', 'b', [[122,250],[127,244],[133,250],[138,258],[136,272],[132,290],[129,304],[126,300],[124,282],[122,266]]],
    ['obszerny_boczny', 'b', [[158,246],[162,254],[164,272],[163,292],[160,312],[156,328],[152,342],[147,340],[151,326],[155,310],[157,292],[157,272],[156,256]]],
    ['obszerny_posredni', 'd', [[147,250],[155,254],[158,272],[157,294],[153,314],[146,330],[141,333],[140,312],[141,290],[143,268]]],
    ['prosty_uda', 's', [[149,244],[154,248],[157,264],[158,284],[156,304],[151,322],[145,334],[141,336],[140,322],[140,300],[142,280],[145,260]]],
    ['obszerny_przys', 'b', [[136,300],[141,306],[143,320],[142,334],[137,342],[133,340],[133,326],[134,312]]],
    ['napinacz', 'b', [[152,218],[157,222],[160,236],[162,252],[158,258],[154,244],[152,230]]],
    ['krawiecki', 'b', [[149,220],[154,223],[151,238],[146,256],[139,278],[134,302],[132,324],[133,344],[129,345],[128,322],[130,300],[134,276],[140,254],[145,236]]],
    ['strzalkowe', 'b', [[151,356],[155,362],[157,376],[156,392],[153,408],[150,422],[148,430],[147,424],[149,408],[151,392],[152,376],[151,364]]],
    ['piszczelowy', 'b', [[144,356],[149,356],[151,368],[151,386],[148,404],[146,422],[143,436],[141,436],[142,420],[144,402],[145,386],[144,370]]],
    ['brzuchaty', 'b', [[130,358],[134,362],[135,378],[133,394],[130,400],[128,390],[128,374]]],
    ['plaszczkowaty', 'b', [[129,398],[133,396],[135,410],[136,424],[134,432],[131,428],[129,414]]]
  ];
  const PRZOD_NEUTR = [
    [[136,340],[141,337],[146,340],[147,347],[141,353],[135,347]] // rzepka
  ];

  // ----- TYŁ
  const TYL = [
    ['prostowniki', 'b', [[122,140],[127,146],[131,162],[135,180],[138,198],[139,214],[136,228],[130,236],[123,238],[122,224]]],
    ['rownoleglo', 'd', [[121,90],[127,94],[134,102],[137,112],[137,128],[136,138],[129,132],[121,126]]],
    ['dzwigacz', 'd', [[126,58],[130,58],[134,72],[138,88],[137,98],[133,96],[131,80],[127,66]]],
    ['nadgrzebieniowy', 'd', [[136,98],[141,92],[150,88],[159,86],[163,89],[156,93],[147,97],[139,103]]],
    ['podgrzebieniowy', 'b', [[137,106],[146,101],[154,99],[161,104],[165,114],[160,122],[152,126],[144,130],[137,134],[134,122],[135,112]]],
    ['obly_mniejszy', 'b', [[146,130],[155,128],[163,128],[169,130],[166,135],[156,136],[148,136]]],
    ['obly_wiekszy', 'b', [[138,138],[146,137],[155,138],[163,137],[169,134],[168,141],[159,144],[149,147],[141,148]]],
    ['skosne', 'b', [[159,168],[157,180],[152,194],[151,206],[153,214],[146,216],[144,208],[148,196],[153,182]]],
    ['najszerszy', 'b', [[121,150],[128,147],[137,146],[146,144],[154,140],[160,134],[166,128],[164,133],[161,140],[161,152],[159,166],[155,180],[150,193],[146,205],[142,210],[138,204],[134,190],[130,176],[125,162],[121,156]]],
    ['czw_dolny', 's', [[121,111],[128,109],[136,105],[139,108],[135,120],[130,138],[125,156],[122,170],[121,172]]],
    ['czw_srodkowy', 's', [[121,87],[132,88],[144,89],[156,90],[160,91],[152,96],[143,100],[136,105],[128,109],[121,111]]],
    ['czw_gorny', 's', [[121,46],[126,47],[130,56],[131,64],[134,73],[146,80],[158,84],[162,87],[156,90],[144,89],[132,88],[121,87]]],
    ['triceps_dluga', 'b', [[162,132],[167,130],[171,140],[173,154],[174,168],[172,178],[168,175],[165,160],[163,146]]],
    ['triceps_boczna', 'b', [[173,138],[178,142],[183,136],[186,140],[188,152],[188,166],[184,176],[177,176],[175,166],[174,152]]],
    ['triceps_przys', 'b', [[168,174],[172,178],[177,176],[182,178],[180,186],[173,188],[169,183]]],
    ['d3', 'b', [[166,90,1],[172,91],[178,96],[183,104],[186,116],[185,127],[181,135],[177,141,1],[177,130],[176,118],[172,104]]],
    ['d4', 'b', [[158,92,1],[166,90,1],[172,104],[176,118],[177,130],[177,141,1],[174,132],[170,120],[164,106]]],
    ['d5', 'b', [[150,97,1],[158,92,1],[164,106],[170,120],[174,132],[177,141,1],[171,133],[165,122],[157,110]]],
    ['d6', 'b', [[145.5,100,1],[150,97,1],[157,110],[165,122],[171,133],[177,141,1],[174,139],[167,131.5],[159.5,121.5],[151.5,111]]],
    ['d7', 'b', [[141,103,1],[145.5,100,1],[151.5,111],[159.5,121.5],[167,131.5],[174,139],[177,141,1],[171,137],[163,130],[154,121],[146,112]]],
    ['zginacze', 'b', [[171,186],[176,186],[176,198],[181,212],[186,228],[189,244],[186,245],[182,232],[176,214],[172,198]]],
    ['prostowniki_nadg', 'b', [[176,184],[183,184],[188,194],[192,208],[195,224],[196,240],[190,243],[186,228],[181,212],[176,198]]],
    ['ram_prom', 'b', [[186,170],[190,176],[195,190],[198,206],[200,224],[200,238],[197,240],[195,224],[192,208],[188,194],[185,182]]],
    ['posladkowy_sredni', 'b', [[127,214],[137,210],[147,210],[153,216],[157,226],[159,235],[154,238],[144,230],[134,226],[128,222]]],
    ['posladkowy_wielki', 'b', [[122,224],[130,222],[140,226],[150,232],[158,240],[162,250],[162,262],[156,268],[146,272],[135,273],[127,270],[124,262],[122,248]]],
    ['przyw_wielki', 'b', [[123,266],[128,271],[130,278],[126,290],[124,284]]],
    ['obszerny_boczny', 'b', [[156,268],[162,264],[164,280],[162,302],[158,322],[154,340],[151,340],[153,326],[157,308],[158,290],[155,276]]],
    ['polblonisty', 'b', [[124,282],[129,276],[132,290],[133,306],[132,322],[130,340],[128,336],[127,320],[126,304],[125,292]]],
    ['polsciegnisty', 'b', [[130,272],[137,272],[141,284],[142,300],[140,318],[136,334],[133,348],[130,346],[131,330],[133,312],[132,294],[129,282]]],
    ['dwuglowy_uda', 'b', [[137,272],[146,270],[154,276],[158,290],[157,308],[153,326],[149,342],[145,348],[143,336],[145,316],[144,298],[141,284]]],
    ['strzalkowe', 'b', [[153,356],[156,364],[157,380],[156,396],[152,412],[149,424],[148,420],[151,406],[154,392],[154,374]]],
    ['plaszczkowaty', 's', [[128,392],[131,404],[136,410],[140,402],[143,398],[148,402],[153,396],[152,410],[148,424],[143,432],[137,432],[132,424],[129,410]]],
    ['plaszczkowaty', 'd', [[129,362],[152,362],[155,378],[153,398],[149,418],[144,432],[136,432],[131,420],[128,400],[128,380]]],
    ['brzuchaty', 's', [
      [[129,354],[137,350],[140,362],[141,382],[140,400],[136,410],[131,404],[128,390],[128,370]],
      [[141,350],[149,350],[154,360],[156,376],[154,392],[148,402],[143,398],[142,380],[141,362]]]]
  ];
  const TYL_NEUTR = [
    [[137,430],[143,430],[142,446],[138,446]] // ścięgno Achillesa
  ];

  // ----- geometria: wygładzanie Catmull-Rom → Bézier, lustro
  const f = v => Math.round(v * 10) / 10;
  function sciezka(pts, lustro) {
    const q = pts.map(p => [lustro ? W - p[0] : p[0], p[1], p[2] || 0]);
    const n = q.length, k = 1 / 6;
    let d = 'M' + f(q[0][0]) + ' ' + f(q[0][1]);
    for (let i = 0; i < n; i++) {
      const p0 = q[(i - 1 + n) % n], p1 = q[i], p2 = q[(i + 1) % n], p3 = q[(i + 2) % n];
      let c1x = p1[0] + (p2[0] - p0[0]) * k, c1y = p1[1] + (p2[1] - p0[1]) * k;
      let c2x = p2[0] - (p3[0] - p1[0]) * k, c2y = p2[1] - (p3[1] - p1[1]) * k;
      if (p1[2]) { c1x = p1[0]; c1y = p1[1]; }
      if (p2[2]) { c2x = p2[0]; c2y = p2[1]; }
      d += 'C' + f(c1x) + ' ' + f(c1y) + ' ' + f(c2x) + ' ' + f(c2y) + ' ' + f(p2[0]) + ' ' + f(p2[1]);
    }
    return d + 'Z';
  }
  const wielo = pts => Array.isArray(pts[0][0]) ? pts : [pts];
  function przygotuj(lista) {
    return lista.map(([m, w, pts]) => ({
      m, w, d: wielo(pts).map(p => sciezka(p, false) + sciezka(p, true)).join('')
    }));
  }
  const SYL_D = sciezka(SYL.concat(SYL.map(p => [W - p[0], p[1], p[2]]).reverse().slice(1, -1)), false);
  const KSZ = { przod: przygotuj(PRZOD), tyl: przygotuj(TYL) };
  const NEUTR = {
    przod: PRZOD_NEUTR.map(p => sciezka(p, false) + sciezka(p, true)).join(''),
    tyl: TYL_NEUTR.map(p => sciezka(p, false) + sciezka(p, true)).join('')
  };
  // mięśnie mające kształt w danej warstwie (do podpowiedzi)
  const MA_KSZTALT = new Set([...PRZOD, ...TYL].map(r => r[0]));

  /**
   * Rysuje sylwetkę.
   * @param {'przod'|'tyl'} widok
   * @param {{kolor?:(id:string)=>string|null, warstwa?:'s'|'d', wybrany?:string, klasa?:string, tytul?:(id:string)=>string}} o
   */
  function svg(widok, o) {
    o = o || {};
    const warstwa = o.warstwa === 'd' ? 'd' : 's';
    const kol = o.kolor || (() => null);
    let out = '<svg class="cialo ' + (o.klasa || '') + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' +
      (widok === 'przod' ? 'Mięśnie – przód' : 'Mięśnie – tył') + '" data-widok="' + widok + '">';
    out += '<path class="skora" d="' + SYL_D + '"/>';
    out += '<path class="kosc" d="' + NEUTR[widok] + '"/>';
    for (const k of KSZ[widok]) {
      if (k.w !== 'b' && k.w !== warstwa) continue;
      const c = kol(k.m);
      const sel = o.wybrany === k.m ? ' wyb' : '';
      const t = o.tytul ? o.tytul(k.m) : (M[k.m] ? M[k.m].n : k.m);
      out += '<path class="m' + sel + '" data-m="' + k.m + '" d="' + k.d + '"' + (c ? ' style="fill:' + c + '"' : '') +
        '><title>' + t + '</title></path>';
    }
    return out + '</svg>';
  }

  window.ANAT = { W, H, GRUPY, MIESNIE, M, svg, MA_KSZTALT, KSZ, SYL_D, NEUTR };
})();
