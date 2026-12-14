/* ==========================================================================
   wzorce.js — katalog wzorców ruchowych (ruch stawu w płaszczyźnie)
   --------------------------------------------------------------------------
   Każdy wzorzec: id, n (nazwa), g (grupa), pl (płaszczyzna s/c/p),
   staw (kość, przy której rysujemy płaszczyznę), koniec (kość, której ślad
   rysujemy), od/do (kąt w stopniach; od → do = faza koncentryczna mięśni
   głównych), gl (mięśnie główne), po (pomocnicze), cw (przykłady),
   kam (widok), f(k, ctx) → { ruchy, przes, wciag, lawka }.
   Ruchy: kwaterniony w osiach anatomicznych segmentu-rodzica
   (X = lewa strona ciała, Y = góra, Z = przód).
   ========================================================================== */
import * as THREE from 'three';

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const Q = (ax, deg) => new THREE.Quaternion().setFromAxisAngle(ax, deg * Math.PI / 180);
const M = (...q) => q.reduce((a, b) => a.multiply(b), new THREE.Quaternion());
const SX = s => (s === 'l' ? 1 : -1);
const OBA = ['l', 'r'];

// ---------- ruchy stawów (s = 'l' / 'r') ----------
// osie długie ramienia i przedramienia w pozycji anatomicznej (jak w mh-model.js: 7° i 11° od pionu, w dół)
const osDluga = (deg, s) => new THREE.Vector3(SX(s) * Math.sin(deg * Math.PI / 180), -Math.cos(deg * Math.PI / 180), 0);
const Qa = (ax, deg) => new THREE.Quaternion().setFromAxisAngle(ax, deg * Math.PI / 180);
const bark = {
  zg: a => Q(X, -a),                                   // zgięcie (+) / wyprost (−)
  od: (a, s) => Q(Z, SX(s) * a),                       // odwodzenie (+) / przywodzenie
  poz: (a, s, uniesienie = 90) => M(Q(Y, -SX(s) * a), Q(Z, SX(s) * uniesienie)),  // przywodzenie poziome od odwiedzenia
  rot: (a, s) => Qa(osDluga(7, s), -SX(s) * a)          // rotacja zewnętrzna (+) / wewnętrzna (−) wokół osi długiej ramienia
};
const lok = a => Q(X, -a);                             // zgięcie łokcia
const pron = (a, s) => Qa(osDluga(11, s), SX(s) * a);  // pronacja (+) wokół osi przedramienia, od pozycji anatomicznej (supinacja)
const nadg = a => Q(X, -a);                            // zgięcie (+) / wyprost (−) nadgarstka
const kreg = { zg: a => Q(X, a), bok: (a, s) => Q(Z, -SX(s) * a), rot: (a, s) => Q(Y, SX(s) * a) };
const bio = { zg: a => Q(X, -a), od: (a, s) => Q(Z, SX(s) * a), rot: (a, s) => Q(Y, SX(s) * a) };
const kol = a => Q(X, a);                              // zgięcie kolana
const skok = { pod: a => Q(X, a), naw: (a, s) => Q(Z, SX(s) * a) };
const oboj = { el: (a, s) => Q(Z, SX(s) * a), pro: (a, s) => Q(Y, -SX(s) * a) };
const rytm = a => Math.max(0, a - 50) * 0.2;           // rytm łopatkowo-ramienny (uproszczony: obojczyk unosi się powyżej ~50°)

function pusta() { return { ruchy: {}, przes: {}, wciag: 0, lawka: null }; }
const ust = (r, n, q) => { r.ruchy[n] = r.ruchy[n] ? r.ruchy[n].multiply(q) : q; };
const palce = (r, s, a) => { for (const p of ['index', 'middle', 'ring', 'pinky']) for (const i of ['01', '02', '03']) ust(r, `${p}_${i}_${s}`, Q(X, -a * (i === '01' ? 0.9 : 1))); ust(r, `thumb_02_${s}`, Q(Z, -SX(s) * a * 0.4)); ust(r, `thumb_03_${s}`, Q(Z, -SX(s) * a * 0.5)); };
function siad(r, katKolan = 90, ctx) {                  // siad na ławce (biodra 90°, kolana 90°): ciało niżej o długość uda
  for (const s of OBA) { ust(r, 'thigh_' + s, bio.zg(90)); ust(r, 'calf_' + s, kol(katKolan)); ust(r, 'foot_' + s, skok.pod(katKolan - 90)); }
  r.lawka = true; if (ctx) r.przes.Root = new THREE.Vector3(0, -ctx.L1, 0);
}
function przysiad(r, u, ctx) {                         // u: 0 = stanie, 1 = głęboki przysiad (stopy w miejscu)
  const tt = 108 * u, ts = 36 * u, lean = 42 * u, L1 = ctx.L1, L2 = ctx.L2, rad = Math.PI / 180;
  ust(r, 'pelvis', Q(X, lean));
  for (const s of OBA) { ust(r, 'thigh_' + s, Q(X, -lean - tt)); ust(r, 'calf_' + s, Q(X, tt + ts)); ust(r, 'foot_' + s, Q(X, -ts)); }
  const dy = L2 * Math.cos(ts * rad) + L1 * Math.cos(tt * rad) - (L1 + L2), dz = L2 * Math.sin(ts * rad) - L1 * Math.sin(tt * rad);
  r.przes.pelvis = new THREE.Vector3(0, dy, dz);
  for (const s of OBA) ust(r, 'upperarm_' + s, bark.zg(80 * u));
}

// ---------- katalog ----------
export const GRUPY = [['bark', 'Bark'], ['lopatka', 'Łopatka'], ['lokiec', 'Łokieć i przedramię'], ['nadgarstek', 'Nadgarstek i chwyt'], ['tulow', 'Kręgosłup i brzuch'], ['szyja', 'Szyja'], ['biodro', 'Biodro'], ['kolano', 'Kolano'], ['stopa', 'Stopa']];
export const PL = { s: ['Płaszczyzna strzałkowa', '#d9480f', 'oś czołowa (bok–bok)'], c: ['Płaszczyzna czołowa', '#2149c4', 'oś strzałkowa (przód–tył)'], p: ['Płaszczyzna poprzeczna', '#2b8a3e', 'oś pionowa (długa)'], x: ['Ruch złożony (skos)', '#7048e8', 'oś skośna'], '-': ['Bez ruchu stawu', '#868e96', '—'] };

export const WZORCE = [
  // ---------- BARK ----------
  { id: 'bark_zg', n: 'Zgięcie ramienia', g: 'bark', pl: 's', staw: 'upperarm', koniec: 'hand', od: 0, do: 170, kam: 'bok',
    gl: ['d1', 'd2', 'pec_oboj'], po: ['kruczo', 'biceps_dluga', 'zebaty', 'czw_gorny'], cw: 'wznosy przodem, wyciskanie nad głowę',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.el(rytm(k) * 0.7, s)); ust(r, 'upperarm_' + s, bark.zg(k - rytm(k) * 0.3)); } return r; } },
  { id: 'bark_wy', n: 'Wyprost ramienia (z uniesienia)', g: 'bark', pl: 's', staw: 'upperarm', koniec: 'hand', od: 170, do: -45, kam: 'bok',
    gl: ['najszerszy', 'obly_wiekszy', 'pec_brzu', 'd6', 'd7'], po: ['triceps_dluga', 'pec_most', 'd5'], cw: 'pullover, ściąganie prostymi rękami (straight-arm pulldown), wiosłowanie',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.el(rytm(k) * 0.7, s)); ust(r, 'upperarm_' + s, bark.zg(k - rytm(k) * 0.3)); } return r; } },
  { id: 'bark_od', n: 'Odwodzenie ramienia', g: 'bark', pl: 'c', staw: 'upperarm', koniec: 'hand', od: 0, do: 170, kam: 'przod',
    gl: ['d3', 'd2', 'd4', 'nadgrzebieniowy'], po: ['d5', 'czw_gorny', 'zebaty', 'czw_dolny'], cw: 'wznosy bokiem (hantle, linka, maszyna), full can',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.el(rytm(k), s)); ust(r, 'upperarm_' + s, bark.od(k - rytm(k), s)); ust(r, 'lowerarm_' + s, pron(70 * Math.min(1, k / 90), s)); } return r; } },
  { id: 'bark_pr', n: 'Przywodzenie ramienia (z góry w dół)', g: 'bark', pl: 'c', staw: 'upperarm', koniec: 'hand', od: 170, do: 0, kam: 'przod',
    gl: ['najszerszy', 'obly_wiekszy', 'pec_brzu', 'pec_most'], po: ['kruczo', 'podlopatkowy', 'triceps_dluga', 'czw_dolny'], cw: 'ściąganie drążka, podciąganie, brama z góry',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.el(rytm(k), s)); ust(r, 'upperarm_' + s, bark.od(k - rytm(k), s)); ust(r, 'lowerarm_' + s, M(lok(25 * Math.min(1, k / 120)), pron(70, s))); } return r; } },
  { id: 'bark_pp', n: 'Przywodzenie poziome ramienia', g: 'bark', pl: 'p', staw: 'upperarm', koniec: 'hand', od: 0, do: 100, kam: 'gora',
    gl: ['pec_most', 'pec_oboj', 'd1'], po: ['kruczo', 'd2', 'zebaty', 'pec_brzu'], cw: 'wyciskanie na ławce płaskiej, rozpiętki, butterfly',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'upperarm_' + s, bark.poz(k, s)); ust(r, 'lowerarm_' + s, M(lok(18), pron(80, s))); } return r; } },
  { id: 'bark_op', n: 'Odwodzenie poziome ramienia', g: 'bark', pl: 'p', staw: 'upperarm', koniec: 'hand', od: 95, do: -15, kam: 'gora',
    gl: ['d6', 'd7', 'd5'], po: ['podgrzebieniowy', 'obly_mniejszy', 'czw_srodkowy', 'rownoleglo', 'd4'], cw: 'odwrotne rozpiętki, reverse pec deck, face pull',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'upperarm_' + s, bark.poz(k, s)); ust(r, 'lowerarm_' + s, M(lok(12), pron(80, s))); ust(r, 'clavicle_' + s, oboj.pro(-12 * (1 - k / 95), s)); } return r; } },
  { id: 'bark_rz', n: 'Rotacja zewnętrzna ramienia (ramię przy tułowiu)', g: 'bark', pl: 'p', staw: 'upperarm', koniec: 'hand', od: -30, do: 75, kam: 'gora',
    gl: ['podgrzebieniowy', 'obly_mniejszy'], po: ['d6', 'd7'], cw: 'rotacja zewnętrzna na lince, leżąc bokiem z hantlem',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'upperarm_' + s, M(bark.od(8, s), bark.rot(k, s))); ust(r, 'lowerarm_' + s, M(lok(90), pron(80, s))); } return r; } },
  { id: 'bark_rz90', n: 'Rotacja zewnętrzna 90/90', g: 'bark', pl: 's', staw: 'upperarm', koniec: 'hand', od: 0, do: 90, kam: 'bok',
    gl: ['podgrzebieniowy', 'obly_mniejszy'], po: ['d6', 'd7', 'czw_dolny'], cw: 'rotacja 90/90 z linką lub hantlem, cuban press',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'upperarm_' + s, M(bark.od(88, s), bark.rot(k, s))); ust(r, 'lowerarm_' + s, M(lok(90), pron(80, s))); } return r; } },
  { id: 'bark_rw', n: 'Rotacja wewnętrzna ramienia', g: 'bark', pl: 'p', staw: 'upperarm', koniec: 'hand', od: 60, do: -75, kam: 'gora',
    gl: ['podlopatkowy'], po: ['pec_most', 'najszerszy', 'obly_wiekszy', 'd1'], cw: 'rotacja wewnętrzna na lince',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'upperarm_' + s, M(bark.od(8, s), bark.rot(k, s))); ust(r, 'lowerarm_' + s, M(lok(90), pron(80, s))); } return r; } },
  { id: 'bark_skos', n: 'Zgięcie + przywodzenie poziome w uniesieniu (skos dodatni)', g: 'bark', pl: 'x', staw: 'upperarm', koniec: 'hand', od: 0, do: 90, kam: 'skos',
    gl: ['pec_oboj', 'd1'], po: ['d2', 'pec_most', 'zebaty'], cw: 'wyciskanie na skosie dodatnim, rozpiętki na skosie, linki od dołu (low-to-high)',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.el(6, s)); ust(r, 'upperarm_' + s, bark.poz(k, s, 125)); ust(r, 'lowerarm_' + s, M(lok(18), pron(80, s))); } return r; } },

  // ---------- ŁOPATKA ----------
  { id: 'lop_el', n: 'Unoszenie łopatek (elewacja)', g: 'lopatka', pl: 'c', staw: 'clavicle', koniec: 'upperarm', od: 0, do: 24, kam: 'przod',
    gl: ['czw_gorny', 'dzwigacz'], po: ['rownoleglo'], cw: 'szrugsy ze sztangą lub hantlami',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.el(k, s)); ust(r, 'upperarm_' + s, bark.od(-k * 0.9, s)); } return r; } },
  { id: 'lop_de', n: 'Obniżanie łopatek (depresja)', g: 'lopatka', pl: 'c', staw: 'clavicle', koniec: 'upperarm', od: 22, do: -6, kam: 'tyl',
    gl: ['czw_dolny', 'pec_mniejszy'], po: ['najszerszy', 'pec_brzu'], cw: 'podciąganie łopatkowe (scapular pull-up), start dipów',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.el(k + 8, s)); ust(r, 'upperarm_' + s, bark.od(150 - k, s)); ust(r, 'lowerarm_' + s, pron(70, s)); } return r; } },
  { id: 'lop_pro', n: 'Wysuwanie łopatek (protrakcja)', g: 'lopatka', pl: 'p', staw: 'clavicle', koniec: 'hand', od: -14, do: 22, kam: 'gora',
    gl: ['zebaty', 'pec_mniejszy'], po: ['pec_most'], cw: 'pompki plus, serratus punch, dociśnięcie na końcu wyciskania',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.pro(k, s)); ust(r, 'upperarm_' + s, bark.zg(90)); ust(r, 'lowerarm_' + s, pron(85, s)); } return r; } },
  { id: 'lop_re', n: 'Ściąganie łopatek (retrakcja)', g: 'lopatka', pl: 'p', staw: 'clavicle', koniec: 'hand', od: 18, do: -18, kam: 'gora',
    gl: ['czw_srodkowy', 'rownoleglo'], po: ['czw_dolny', 'czw_gorny', 'd6', 'd7'], cw: 'wiosłowanie, face pull, ściąganie łopatek na drążku',
    f: k => { const r = pusta(); for (const s of OBA) { const u = (18 - k) / 36; ust(r, 'clavicle_' + s, oboj.pro(k, s)); ust(r, 'upperarm_' + s, M(bark.zg(90 - 55 * u), bark.od(25 * u, s))); ust(r, 'lowerarm_' + s, M(lok(85 * u), pron(85, s))); } return r; } },
  { id: 'lop_rg', n: 'Rotacja łopatki ku górze (unoszenie ramion)', g: 'lopatka', pl: 'c', staw: 'clavicle', koniec: 'hand', od: 0, do: 170, kam: 'tyl',
    gl: ['zebaty', 'czw_gorny', 'czw_dolny'], po: ['d3', 'nadgrzebieniowy'], cw: 'wyciskanie nad głowę, wznosy bokiem powyżej 90°, Y-raise',
    f: k => { const r = pusta(); for (const s of OBA) { const e = Math.max(0, k - 30) * 0.3; ust(r, 'clavicle_' + s, oboj.el(e, s)); ust(r, 'upperarm_' + s, bark.od(k - e, s)); ust(r, 'lowerarm_' + s, pron(70 * Math.min(1, k / 90), s)); } return r; } },

  // ---------- ŁOKIEĆ I PRZEDRAMIĘ ----------
  { id: 'lok_zg', n: 'Zgięcie łokcia (podchwyt)', g: 'lokiec', pl: 's', staw: 'lowerarm', koniec: 'hand', od: 0, do: 140, kam: 'bok',
    gl: ['biceps_krotka', 'biceps_dluga', 'ramienny'], po: ['ram_prom'], cw: 'uginanie ze sztangą, z hantlami',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'lowerarm_' + s, lok(k)); ust(r, 'upperarm_' + s, bark.zg(k * 0.08)); } return r; } },
  { id: 'lok_zg_neu', n: 'Zgięcie łokcia (chwyt neutralny / nachwyt)', g: 'lokiec', pl: 's', staw: 'lowerarm', koniec: 'hand', od: 0, do: 140, kam: 'bok',
    gl: ['ramienny', 'ram_prom'], po: ['biceps_dluga', 'biceps_krotka'], cw: 'młotki (hammer curl), uginanie nachwytem',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'lowerarm_' + s, M(lok(k), pron(85, s))); } return r; } },
  { id: 'lok_zg_tyl', n: 'Zgięcie łokcia z ramieniem za tułowiem', g: 'lokiec', pl: 's', staw: 'lowerarm', koniec: 'hand', od: 0, do: 130, kam: 'bok',
    gl: ['biceps_dluga'], po: ['biceps_krotka', 'ramienny'], cw: 'uginanie na ławce skośnej (incline curl), bayesian curl',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'upperarm_' + s, bark.zg(-35)); ust(r, 'lowerarm_' + s, lok(k)); } return r; } },
  { id: 'lok_zg_przod', n: 'Zgięcie łokcia z ramieniem przed tułowiem', g: 'lokiec', pl: 's', staw: 'lowerarm', koniec: 'hand', od: 0, do: 130, kam: 'bok',
    gl: ['biceps_krotka', 'ramienny'], po: ['biceps_dluga'], cw: 'modlitewnik (preacher curl), spider curl',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'upperarm_' + s, bark.zg(50)); ust(r, 'lowerarm_' + s, lok(k)); } return r; } },
  { id: 'lok_wy', n: 'Wyprost łokcia (ramię przy tułowiu)', g: 'lokiec', pl: 's', staw: 'lowerarm', koniec: 'hand', od: 115, do: 0, kam: 'bok',
    gl: ['triceps_boczna', 'triceps_przys'], po: ['triceps_dluga'], cw: 'prostowanie na wyciągu (pushdown), dipy, wąskie wyciskanie',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'upperarm_' + s, bark.zg(8)); ust(r, 'lowerarm_' + s, M(lok(k), pron(85, s))); } return r; } },
  { id: 'lok_wy_glowa', n: 'Wyprost łokcia z ramieniem nad głową', g: 'lokiec', pl: 's', staw: 'lowerarm', koniec: 'hand', od: 140, do: 5, kam: 'bok',
    gl: ['triceps_dluga'], po: ['triceps_boczna', 'triceps_przys'], cw: 'francuskie wyciskanie nad głową, prostowanie zza głowy na lince',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'clavicle_' + s, oboj.el(18, s)); ust(r, 'upperarm_' + s, M(bark.zg(160), bark.od(-6, s))); ust(r, 'lowerarm_' + s, M(lok(k), pron(85, s))); } return r; } },
  { id: 'przed_sup', n: 'Supinacja przedramienia', g: 'lokiec', pl: 'p', staw: 'hand', koniec: 'hand', od: 85, do: -10, kam: 'przod',
    gl: ['biceps_krotka', 'biceps_dluga', 'odwracacz'], po: ['ram_prom'], cw: 'uginanie z supinacją (hantle), obroty hantla',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'lowerarm_' + s, M(lok(90), pron(k * 0.45, s))); ust(r, 'hand_' + s, pron(k * 0.55, s)); } return r; } },
  { id: 'przed_pro', n: 'Pronacja przedramienia', g: 'lokiec', pl: 'p', staw: 'hand', koniec: 'hand', od: -10, do: 85, kam: 'przod',
    gl: ['zginacze'], po: ['ram_prom'], cw: 'obroty hantla do nachwytu (nawrotny obły leży w grupie zginaczy przedramienia)',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'lowerarm_' + s, M(lok(90), pron(k * 0.45, s))); ust(r, 'hand_' + s, pron(k * 0.55, s)); } return r; } },

  // ---------- NADGARSTEK ----------
  { id: 'nad_zg', n: 'Zgięcie nadgarstka', g: 'nadgarstek', pl: 's', staw: 'hand', koniec: 'middle_03', od: -35, do: 70, kam: 'bok',
    gl: ['zginacze'], po: [], cw: 'uginanie nadgarstków podchwytem',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'lowerarm_' + s, lok(90)); ust(r, 'hand_' + s, nadg(k)); palce(r, s, 25 + Math.max(0, k) * 0.5); } return r; } },
  { id: 'nad_wy', n: 'Wyprost nadgarstka', g: 'nadgarstek', pl: 's', staw: 'hand', koniec: 'middle_03', od: 35, do: -60, kam: 'bok',
    gl: ['prostowniki_nadg'], po: [], cw: 'prostowanie nadgarstków nachwytem, uginanie odwrotne (reverse curl)',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'lowerarm_' + s, M(lok(90), pron(85 * 0.45, s))); ust(r, 'hand_' + s, M(pron(85 * 0.55, s), nadg(k))); palce(r, s, 35); } return r; } },
  { id: 'chwyt', n: 'Chwyt (zgięcie palców)', g: 'nadgarstek', pl: 's', staw: 'hand', koniec: 'middle_03', od: 0, do: 85, kam: 'bok',
    gl: ['zginacze'], po: ['prostowniki_nadg'], cw: 'zwis na drążku, spacer farmera, chwyt przy ciągnięciu i uginaniu',
    f: k => { const r = pusta(); for (const s of OBA) { ust(r, 'lowerarm_' + s, lok(90)); palce(r, s, k); } return r; } },

  // ---------- KRĘGOSŁUP I BRZUCH ----------
  { id: 'kr_zg', n: 'Zgięcie kręgosłupa', g: 'tulow', pl: 's', staw: 'spine_01', koniec: 'head', od: 0, do: 55, kam: 'bok',
    gl: ['prosty_brzucha'], po: ['skosne'], cw: 'allachy (ukłony na linkach), spięcia brzucha (crunch)',
    f: k => { const r = pusta(); for (const b of ['spine_01', 'spine_02', 'spine_03']) ust(r, b, kreg.zg(k / 3)); ust(r, 'neck_01', kreg.zg(k * 0.2)); return r; } },
  { id: 'kr_wy', n: 'Wyprost kręgosłupa', g: 'tulow', pl: 's', staw: 'spine_01', koniec: 'head', od: 45, do: -18, kam: 'bok',
    gl: ['prostowniki'], po: ['czw_ledzwi'], cw: 'wyprosty na ławce rzymskiej, superman',
    f: k => { const r = pusta(); for (const b of ['spine_01', 'spine_02', 'spine_03']) ust(r, b, kreg.zg(k / 3)); ust(r, 'neck_01', kreg.zg(k * 0.15)); return r; } },
  { id: 'kr_bok', n: 'Zgięcie boczne tułowia (w prawo)', g: 'tulow', pl: 'c', staw: 'spine_01', koniec: 'head', od: 0, do: 32, kam: 'przod', strona: 'r',
    gl: ['skosne', 'czw_ledzwi'], po: ['prostowniki', 'prosty_brzucha'], cw: 'skłony boczne z hantlem, side crunch',
    f: k => { const r = pusta(); for (const b of ['spine_01', 'spine_02', 'spine_03']) ust(r, b, kreg.bok(k / 3, 'r')); ust(r, 'upperarm_r', bark.od(-k * 0.5, 'r')); return r; } },
  { id: 'kr_rot', n: 'Rotacja tułowia (w lewo)', g: 'tulow', pl: 'p', staw: 'spine_01', koniec: 'head', od: 0, do: 42, kam: 'gora',
    gl: ['skosne'], po: ['prostowniki'], cw: 'drwal (woodchopper), rotacje na lince, Pallof press (izometria)',
    f: k => { const r = pusta(); for (const b of ['spine_01', 'spine_02', 'spine_03']) ust(r, b, kreg.rot(k / 3, 'l')); for (const s of OBA) { ust(r, 'upperarm_' + s, bark.zg(80)); ust(r, 'lowerarm_' + s, pron(85, s)); } return r; } },
  { id: 'zawias', n: 'Skłon w biodrach z prostymi plecami (izometria prostowników)', g: 'tulow', pl: 's', staw: 'thigh', koniec: 'head', od: 75, do: 0, kam: 'bok',
    gl: ['prostowniki', 'posladkowy_wielki', 'dwuglowy_uda', 'polsciegnisty', 'polblonisty'], po: ['przyw_wielki', 'czw_ledzwi'], cw: 'martwy ciąg rumuński, skłony ze sztangą (good morning)',
    f: k => { const r = pusta(); ust(r, 'pelvis', Q(X, k)); for (const s of OBA) { ust(r, 'thigh_' + s, M(Q(X, -k), kol(0))); ust(r, 'calf_' + s, kol(12 * k / 75)); ust(r, 'foot_' + s, skok.pod(-12 * k / 75)); ust(r, 'upperarm_' + s, bark.zg(k * 0.95)); ust(r, 'lowerarm_' + s, pron(85, s)); } r.przes.pelvis = new THREE.Vector3(0, -0.012 * k / 75, -0.1 * k / 75); return r; } },
  { id: 'brzuch_wciag', n: 'Ściskanie brzucha (wciąganie pępka)', g: 'tulow', pl: '-', staw: 'spine_01', koniec: null, od: 0, do: 1, kam: 'bok', bezKata: true,
    gl: ['poprzeczny'], po: ['skosne'], cw: 'vacuum, deska, napięcie brzucha przed ciężką serią',
    f: k => { const r = pusta(); r.wciag = k; return r; } },

  // ---------- SZYJA ----------
  { id: 'szyja_zg', n: 'Zgięcie szyi', g: 'szyja', pl: 's', staw: 'neck_01', koniec: 'head', od: 0, do: 45, kam: 'bok',
    gl: ['mostkowo_oboj'], po: [], cw: 'zginanie szyi z obciążeniem (leżąc na ławce)',
    f: k => { const r = pusta(); ust(r, 'neck_01', kreg.zg(k * 0.55)); ust(r, 'head', kreg.zg(k * 0.45)); return r; } },
  { id: 'szyja_rot', n: 'Rotacja szyi (w lewo)', g: 'szyja', pl: 'p', staw: 'neck_01', koniec: 'head', od: 0, do: 70, kam: 'gora',
    gl: ['mostkowo_oboj'], po: ['czw_gorny', 'dzwigacz'], cw: 'rotacje z oporem ręki (mostkowo-obojczykowo-sutkowy obraca głowę w stronę przeciwną)',
    f: k => { const r = pusta(); ust(r, 'neck_01', kreg.rot(k * 0.5, 'l')); ust(r, 'head', kreg.rot(k * 0.5, 'l')); return r; } },
  { id: 'szyja_bok', n: 'Zgięcie boczne szyi (w prawo)', g: 'szyja', pl: 'c', staw: 'neck_01', koniec: 'head', od: 0, do: 35, kam: 'przod', strona: 'r',
    gl: ['dzwigacz', 'mostkowo_oboj'], po: ['czw_gorny'], cw: 'skłony boczne głowy z oporem',
    f: k => { const r = pusta(); ust(r, 'neck_01', kreg.bok(k * 0.55, 'r')); ust(r, 'head', kreg.bok(k * 0.45, 'r')); return r; } },

  // ---------- BIODRO ----------
  { id: 'bio_zg', n: 'Zgięcie biodra', g: 'biodro', pl: 's', staw: 'thigh', koniec: 'foot', od: 0, do: 105, kam: 'bok', strona: 'l',
    gl: ['biodrowo_ledzwiowy', 'prosty_uda'], po: ['napinacz', 'krawiecki', 'przywodziciele'], cw: 'unoszenie kolan w zwisie, wznosy nóg',
    f: k => { const r = pusta(); ust(r, 'thigh_l', bio.zg(k)); ust(r, 'calf_l', kol(k * 0.85)); return r; } },
  { id: 'bio_wy', n: 'Wyprost biodra', g: 'biodro', pl: 's', staw: 'thigh', koniec: 'foot', od: 75, do: -20, kam: 'bok', strona: 'l',
    gl: ['posladkowy_wielki', 'dwuglowy_uda', 'polsciegnisty', 'polblonisty', 'przyw_wielki'], po: ['prostowniki'], cw: 'hip thrust, martwy ciąg, wykopy w tył na lince',
    f: k => { const r = pusta(); ust(r, 'thigh_l', bio.zg(k)); ust(r, 'calf_l', kol(10)); return r; } },
  { id: 'bio_przysiad', n: 'Wyprost biodra przy głębokim zgięciu kolana (przysiad)', g: 'biodro', pl: 's', staw: 'thigh', koniec: 'calf', od: 100, do: 0, kam: 'bok',
    gl: ['posladkowy_wielki', 'przyw_wielki', 'obszerny_boczny', 'obszerny_przys', 'obszerny_posredni'], po: ['prosty_uda', 'prostowniki', 'plaszczkowaty'], cw: 'przysiad, wypady, przysiad bułgarski',
    f: (k, ctx) => { const r = pusta(); przysiad(r, k / 100, ctx); return r; } },
  { id: 'bio_od', n: 'Odwodzenie biodra', g: 'biodro', pl: 'c', staw: 'thigh', koniec: 'foot', od: 0, do: 45, kam: 'przod', strona: 'l',
    gl: ['posladkowy_sredni', 'napinacz'], po: ['posladkowy_wielki'], cw: 'odwodzenie na maszynie, na lince, leżąc bokiem',
    f: k => { const r = pusta(); ust(r, 'thigh_l', bio.od(k, 'l')); ust(r, 'foot_l', skok.naw(-k * 0.2, 'l')); return r; } },
  { id: 'bio_pr', n: 'Przywodzenie biodra', g: 'biodro', pl: 'c', staw: 'thigh', koniec: 'foot', od: 40, do: -10, kam: 'przod', strona: 'l',
    gl: ['przywodziciele', 'przyw_wielki'], po: [], cw: 'maszyna do przywodzicieli, Copenhagen plank',
    f: k => { const r = pusta(); ust(r, 'thigh_l', M(bio.zg(k < 0 ? 12 : 0), bio.od(k, 'l'))); return r; } },
  { id: 'bio_rz', n: 'Rotacja zewnętrzna biodra (w siadzie)', g: 'biodro', pl: 'p', staw: 'thigh', koniec: 'foot', od: -10, do: 40, kam: 'przod', strona: 'l',
    gl: ['posladkowy_wielki', 'krawiecki'], po: ['posladkowy_sredni'], cw: 'rotacja zewnętrzna na lince lub z gumą, clamshell',
    f: (k, ctx) => { const r = pusta(); siad(r, 90, ctx); r.ruchy.thigh_l = M(bio.zg(90), bio.rot(k, 'l')); return r; } },
  { id: 'bio_rw', n: 'Rotacja wewnętrzna biodra (w siadzie)', g: 'biodro', pl: 'p', staw: 'thigh', koniec: 'foot', od: 10, do: -35, kam: 'przod', strona: 'l',
    gl: ['posladkowy_sredni', 'napinacz'], po: ['przywodziciele'], cw: 'rotacja wewnętrzna na lince lub z gumą',
    f: (k, ctx) => { const r = pusta(); siad(r, 90, ctx); r.ruchy.thigh_l = M(bio.zg(90), bio.rot(k, 'l')); return r; } },

  // ---------- KOLANO ----------
  { id: 'kol_wy', n: 'Wyprost kolana', g: 'kolano', pl: 's', staw: 'calf', koniec: 'foot', od: 90, do: 0, kam: 'bok',
    gl: ['obszerny_boczny', 'obszerny_przys', 'obszerny_posredni', 'prosty_uda'], po: [], cw: 'prostowanie nóg na maszynie, przysiad, prasa',
    f: (k, ctx) => { const r = pusta(); siad(r, k, ctx); return r; } },
  { id: 'kol_wy_bio', n: 'Wyprost kolana przy wyprostowanym biodrze', g: 'kolano', pl: 's', staw: 'calf', koniec: 'foot', od: 105, do: 0, kam: 'bok', strona: 'l',
    gl: ['prosty_uda'], po: ['obszerny_boczny', 'obszerny_przys', 'obszerny_posredni'], cw: 'prostowanie nóg z odchylonym oparciem, sissy squat',
    f: k => { const r = pusta(); ust(r, 'thigh_l', bio.zg(-8)); ust(r, 'calf_l', kol(k)); return r; } },
  { id: 'kol_zg', n: 'Zgięcie kolana', g: 'kolano', pl: 's', staw: 'calf', koniec: 'foot', od: 0, do: 120, kam: 'bok', strona: 'l',
    gl: ['dwuglowy_uda', 'polsciegnisty', 'polblonisty'], po: ['brzuchaty', 'krawiecki'], cw: 'uginanie nóg leżąc, siedząc, stojąc; nordic curl',
    f: k => { const r = pusta(); ust(r, 'thigh_l', bio.zg(5)); ust(r, 'calf_l', kol(k)); ust(r, 'foot_l', skok.pod(15)); return r; } },

  // ---------- STOPA ----------
  { id: 'sk_pod', n: 'Zgięcie podeszwowe przy prostym kolanie', g: 'stopa', pl: 's', staw: 'foot', koniec: 'ball', od: 0, do: 35, kam: 'bok',
    gl: ['brzuchaty'], po: ['plaszczkowaty', 'strzalkowe'], cw: 'wspięcia na palce stojąc, na prasie',
    f: (k, ctx) => { const r = pusta(); for (const s of OBA) { ust(r, 'foot_' + s, skok.pod(k)); ust(r, 'ball_' + s, skok.pod(-k)); } r.przes.Root = new THREE.Vector3(0, ctx.stopa * Math.sin(k * Math.PI / 180), -ctx.stopa * (1 - Math.cos(k * Math.PI / 180))); return r; } },
  { id: 'sk_pod_zg', n: 'Zgięcie podeszwowe przy zgiętym kolanie', g: 'stopa', pl: 's', staw: 'foot', koniec: 'ball', od: -5, do: 35, kam: 'bok',
    gl: ['plaszczkowaty'], po: ['brzuchaty'], cw: 'wspięcia na palce siedząc',
    f: (k, ctx) => { const r = pusta(); siad(r, 90, ctx); for (const s of OBA) r.ruchy['foot_' + s] = skok.pod(k); return r; } },
  { id: 'sk_grz', n: 'Zgięcie grzbietowe stopy', g: 'stopa', pl: 's', staw: 'foot', koniec: 'ball', od: 25, do: -20, kam: 'bok', strona: 'l',
    gl: ['piszczelowy'], po: [], cw: 'unoszenie palców (tibialis raise)',
    f: k => { const r = pusta(); ust(r, 'thigh_l', bio.zg(22)); ust(r, 'calf_l', kol(20)); ust(r, 'foot_l', skok.pod(k)); return r; } },
  { id: 'sk_naw', n: 'Nawracanie stopy (ewersja)', g: 'stopa', pl: 'c', staw: 'foot', koniec: 'ball', od: -12, do: 25, kam: 'przod', strona: 'l',
    gl: ['strzalkowe'], po: [], cw: 'ewersja z gumą, chodzenie na wewnętrznych krawędziach stóp',
    f: k => { const r = pusta(); ust(r, 'thigh_l', bio.zg(22)); ust(r, 'calf_l', kol(20)); ust(r, 'foot_l', skok.naw(k, 'l')); return r; } }
];
export const WZ = Object.fromEntries(WZORCE.map(w => [w.id, w]));

// ---------- mięsień → wzorce (kolejność jak pole wz w miesnie.js) ----------
export const MIESIEN_WZ = {
  pec_oboj: [['bark_skos', 'bark_zg']], pec_most: [['bark_pp'], ['bark_rw', 'bark_wy']], pec_brzu: [['bark_wy'], ['bark_pr']],
  pec_mniejszy: [['lop_de', 'lop_pro']], zebaty: [['lop_pro'], ['lop_rg']],
  d1: [['bark_zg']], d2: [['bark_zg', 'bark_od']], d3: [['bark_od']], d4: [['bark_od', 'bark_op']], d5: [['bark_od', 'bark_op']], d6: [['bark_op'], ['bark_wy']], d7: [['bark_op', 'bark_wy']],
  nadgrzebieniowy: [['bark_od']], podgrzebieniowy: [['bark_rz', 'bark_rz90'], ['bark_op']], obly_mniejszy: [['bark_rz', 'bark_rz90']], podlopatkowy: [['bark_rw'], ['bark_pr']],
  czw_gorny: [['lop_el'], ['lop_rg']], czw_srodkowy: [['lop_re', 'bark_op']], czw_dolny: [['lop_de', 'lop_rg']], rownoleglo: [['lop_re']], dzwigacz: [['lop_el', 'szyja_bok']],
  najszerszy: [['bark_wy'], ['bark_pr'], ['bark_rw']], obly_wiekszy: [['bark_wy', 'bark_pr']], prostowniki: [['kr_wy'], ['zawias']],
  biceps_dluga: [['lok_zg_tyl', 'lok_zg'], ['przed_sup']], biceps_krotka: [['lok_zg_przod', 'lok_zg'], ['przed_sup']], ramienny: [['lok_zg_neu', 'lok_zg']], kruczo: [['bark_zg', 'bark_pr']],
  triceps_dluga: [['lok_wy_glowa'], ['bark_wy']], triceps_boczna: [['lok_wy']], triceps_przys: [['lok_wy', 'lok_wy_glowa']], ram_prom: [['lok_zg_neu']],
  zginacze: [['nad_zg', 'chwyt'], ['chwyt']], prostowniki_nadg: [['nad_wy'], ['chwyt']], odwracacz: [['przed_sup']],
  prosty_brzucha: [['kr_zg']], skosne: [['kr_rot'], ['kr_bok']], czw_ledzwi: [['kr_bok']], poprzeczny: [['brzuch_wciag']],
  posladkowy_wielki: [['bio_wy'], ['bio_przysiad']], posladkowy_sredni: [['bio_od']], biodrowo_ledzwiowy: [['bio_zg']], napinacz: [['bio_zg', 'bio_od']],
  prosty_uda: [['kol_wy_bio'], ['bio_zg']], obszerny_boczny: [['kol_wy', 'bio_przysiad']], obszerny_przys: [['kol_wy', 'bio_przysiad']], obszerny_posredni: [['kol_wy']],
  krawiecki: [['bio_zg', 'kol_zg', 'bio_rz'], ['kol_zg']], dwuglowy_uda: [['kol_zg'], ['bio_wy']], polsciegnisty: [['kol_zg'], ['bio_wy']], polblonisty: [['kol_zg'], ['bio_wy']],
  przywodziciele: [['bio_pr']], przyw_wielki: [['bio_wy'], ['bio_pr']],
  brzuchaty: [['sk_pod']], plaszczkowaty: [['sk_pod_zg']], piszczelowy: [['sk_grz']], strzalkowe: [['sk_naw', 'sk_pod']], mostkowo_oboj: [['szyja_zg', 'szyja_rot']]
};

// Propozycje wzorców, których brakuje w aplikacji (miesnie.js) – do decyzji Leszka
export const PROPOZYCJE = {
  posladkowy_wielki: [['Rotacja zewnętrzna biodra', 'bio_rz']],
  posladkowy_sredni: [['Rotacja wewnętrzna biodra (przednie włókna)', 'bio_rw']],
  napinacz: [['Rotacja wewnętrzna biodra', 'bio_rw']],
  przywodziciele: [['Zgięcie biodra (przywodziciel długi, krótki, grzebieniowy – pomocniczo)', 'bio_zg']],
  mostkowo_oboj: [['Zgięcie boczne szyi', 'szyja_bok']],
  prostowniki: [['Zgięcie boczne tułowia (pomocniczo)', 'kr_bok']],
  ram_prom: [['Powrót przedramienia do chwytu neutralnego z nachwytu i podchwytu', 'przed_sup']],
  zginacze: [['Pronacja przedramienia (nawrotny obły w grupie zginaczy)', 'przed_pro']]
};
