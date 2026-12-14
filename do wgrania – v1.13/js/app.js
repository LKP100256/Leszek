/* ==========================================================================
   app.js — logika aplikacji „Progress”
   --------------------------------------------------------------------------
   Sekcje pliku (szukaj nagłówków „// ====”):
   NARZĘDZIA · STAN I ZAPIS · CHMURA · ĆWICZENIA · PLAN · OBJĘTOŚĆ I KOLORY
   WIDOK: TRENING · WIDOK: AKTYWNY TRENING · PRZERWA · WYBÓR ĆWICZENIA
   WIDOK: PLAN · WIDOK: ANATOMIA · WIDOK: ĆWICZENIA · EDYTOR ĆWICZENIA
   WIDOK: HISTORIA · ARKUSZE · AKCJE · START
   Dane: S.profil (plan, własne ćwiczenia, nadpisania, ustawienia),
         S.treningi (zakończone), S.aktywny (trwający trening).
   Chmura: dokumenty w data/users/<id>/ (profil, aktywny, w-RRRRMMDD-...).
   v1.3: plany.js (gotowe plany), cwiczenia2.js (więcej ćwiczeń, mięśnie głębokie),
         badania.js (EMG mięśni głębokich, strefy objętości), TRENER AI (sample).
   ========================================================================== */
(function () {
  'use strict';
  const A = window.ANAT, C = window.CW, BAD = window.BADANIA || { m: {}, zr: {}, obj: {} };
  const LS_KEY = 'trening-sbl-v1';

  // ==== NARZĘDZIA ==========================================================
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const V = $('#view');
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad2 = n => String(n).padStart(2, '0');
  const DZIEN = 864e5;
  const DNI = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
  const DNI_KR = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'];
  const MIES = ['sty', 'lut', 'mar', 'kwi', 'maj', 'cze', 'lip', 'sie', 'wrz', 'paź', 'lis', 'gru'];
  const fmtD = t => { const d = new Date(t); return d.getDate() + ' ' + MIES[d.getMonth()]; };
  const fmtDL = t => DNI[new Date(t).getDay()] + ', ' + fmtD(t);
  const fmtN = v => { v = Math.round((+v || 0) * 10) / 10; return String(v).replace('.', ','); };
  const fmtIn = v => v == null ? '' : String(v).replace('.', ',');
  const parseNum = s => { if (s == null || String(s).trim() === '') return null; const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) ? v : null; };
  const parseInt0 = s => { if (s == null || String(s).trim() === '') return null; const v = parseInt(s, 10); return isFinite(v) ? v : null; };
  function fmtDur(ms) {
    const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    return h ? h + ':' + pad2(m) + ':' + pad2(ss) : m + ':' + pad2(ss);
  }
  const odm = (n, f1, f2, f5) => { if (!Number.isInteger(+n)) return f5; n = Math.abs(+n); const a = n % 10, b = n % 100; return n === 1 ? f1 : (a >= 2 && a <= 4 && (b < 12 || b > 14)) ? f2 : f5; };
  const ser = n => fmtN(n) + ' ' + odm(n, 'seria', 'serie', 'serii');
  const cwn = n => n + ' ' + odm(n, 'ćwiczenie', 'ćwiczenia', 'ćwiczeń');
  const fmtMin = m => { m = Math.round(m || 0); return m >= 60 ? Math.floor(m / 60) + ' h ' + pad2(m % 60) : m + ' min'; };
  const uid = p => (p || '') + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const stamp = t => { const d = new Date(t); return d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + pad2(d.getSeconds()); };
  const klon = o => JSON.parse(JSON.stringify(o));
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ł/g, 'l');
  function startTyg(t) { const d = new Date(t == null ? Date.now() : t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.getTime(); }
  function nrTyg(t) {
    const d = new Date(t == null ? Date.now() : t);
    const x = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const wd = x.getUTCDay() || 7; x.setUTCDate(x.getUTCDate() + 4 - wd);
    const y0 = new Date(Date.UTC(x.getUTCFullYear(), 0, 1));
    return Math.ceil(((x - y0) / DZIEN + 1) / 7);
  }
  const ICON_OK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ICON_SZUKAJ = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>';
  let toastT;
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2400); }

  // ==== STAN I ZAPIS =======================================================
  const nowyProfil = () => ({ plan: null, plany: [], wlasne: {}, nadpisania: {}, ustawienia: { przerwa: 120, dzwiek: true, odwrocAB: false, ekran: true, poziom: 'sred', priorytety: [], masa: null, przerwaR: 60, przerwaJ: 15, rozgProc: 80, mnozniki: true, mnRir: {}, plec: 'm' }, updatedAt: 0 });
  const S = { profil: nowyProfil(), treningi: {}, aktywny: null, aktywnyU: 0, meta: {}, dirty: [], edycja: null };
  const UI = { otwarte: new Set(), autoOtworz: true };

  function wczytajLokalnie() {
    try {
      const raw = localStorage.getItem(LS_KEY); if (!raw) return;
      const d = JSON.parse(raw);
      S.profil = scalProfil(d.profil);
      S.treningi = d.treningi || {}; S.aktywny = d.aktywny || null; S.aktywnyU = d.aktywnyU || 0;
      S.meta = d.meta || {}; S.dirty = Array.isArray(d.dirty) ? d.dirty : [];
    } catch (e) { /* brak pamięci lokalnej – działamy dalej */ }
  }
  function scalProfil(p) {
    const n = nowyProfil(); if (!p) return n;
    return Object.assign(n, p, { ustawienia: Object.assign(n.ustawienia, p.ustawienia || {}), wlasne: p.wlasne || {}, nadpisania: p.nadpisania || {}, plany: Array.isArray(p.plany) ? p.plany : [] });
  }
  let lsT;
  function zapiszLokalnie(teraz) {
    clearTimeout(lsT);
    const f = () => { try { localStorage.setItem(LS_KEY, JSON.stringify({ profil: S.profil, treningi: S.treningi, aktywny: S.aktywny, aktywnyU: S.aktywnyU, meta: S.meta, dirty: S.dirty })); } catch (e) { } };
    if (teraz) f(); else lsT = setTimeout(f, 200);
  }
  function oznacz(id) { if (!S.dirty.includes(id)) S.dirty.push(id); zapiszLokalnie(); planujWysylke(); statusSync(); }
  function zmienProfil() { S.profil.updatedAt = Date.now(); oznacz('profil'); }
  function zmienAktywny() { S.aktywnyU = Date.now(); oznacz('aktywny'); }
  function zmienTrening(w) { w.updatedAt = Date.now(); oznacz(w.id); }
  function obecny() { return (S.edycja && S.treningi[S.edycja]) || S.aktywny; }
  function zmienObecny() { const w = obecny(); if (!w) return; if (S.edycja && S.treningi[S.edycja] === w) zmienTrening(w); else zmienAktywny(); }

  // ==== CHMURA (db) ========================================================
  let CL = null, wysylam = false, wysT = null, ponowMs = 0;
  const SYNC = { st: 'start' };
  function statusSync(st, txt) {
    if (st) SYNC.st = st;
    const el = $('#sync'); if (!el) return;
    const opis = { start: 'Ładowanie…', laczenie: 'Łączenie…', ok: 'Zapisano', zapis: 'Zapisywanie…', offline: 'Offline', lokalnie: 'Zapis lokalny', blad: txt || 'Błąd zapisu' };
    el.className = 'sync ' + SYNC.st;
    el.querySelector('span').textContent = (SYNC.st === 'ok' && S.dirty.length) ? 'Zapisywanie…' : opis[SYNC.st];
  }
  function cialoDok(id) {
    if (id === 'profil') return S.profil.updatedAt ? Object.assign({}, S.profil, { typ: 'profil' }) : null;
    if (id === 'aktywny') return { typ: 'aktywny', trening: S.aktywny, updatedAt: S.aktywnyU };
    return S.treningi[id] ? Object.assign({}, S.treningi[id], { typ: 'trening' }) : null;
  }
  function planujWysylke(ms) { clearTimeout(wysT); wysT = setTimeout(wyslij, ms == null ? 1200 : ms); }
  async function wyslij() {
    if (!CL || wysylam || !S.dirty.length) { if (CL && !S.dirty.length && SYNC.st !== 'offline') statusSync('ok'); return; }
    wysylam = true; statusSync('zapis');
    try {
      while (S.dirty.length) {
        const id = S.dirty.shift();
        const body = cialoDok(id);
        try {
          const ref = CL.col.doc(id);
          if (body) await ref.set(klon(body)); else await ref.delete();
          if (body) S.meta[id] = { u: body.updatedAt || 0, s: 1 }; else delete S.meta[id];
        } catch (e) { if (!S.dirty.includes(id)) S.dirty.unshift(id); throw e; }
        zapiszLokalnie();
      }
      ponowMs = 0; wysylam = false; statusSync('ok');
    } catch (e) {
      wysylam = false; zapiszLokalnie();
      const code = e && e.code;
      if (code === 'quota_exceeded') { statusSync('blad', 'Brak miejsca w chmurze'); toast('Chmura jest pełna – dane zostają w tej przeglądarce. Zrób kopię w Historii.'); }
      else if (['invalid_argument', 'not_granted', 'revoked', 'capability_disabled', 'capability_removed', 'transform_error'].includes(code)) { CL = null; statusSync('lokalnie'); }
      else { ponowMs = Math.min((ponowMs || 4000) * 2, 60000); statusSync('offline'); planujWysylke(ponowMs); }
    }
  }
  function lokalneU(id) {
    if (id === 'profil') return S.profil.updatedAt || 0;
    if (id === 'aktywny') return S.aktywnyU || 0;
    return S.treningi[id] ? (S.treningi[id].updatedAt || 0) : 0;
  }
  function lokalnieJest(id) { return id === 'profil' ? !!S.profil.updatedAt : id === 'aktywny' ? !!S.aktywnyU : !!S.treningi[id]; }
  function zastosuj(id, r) {
    const d = Object.assign({}, r); delete d.typ;
    if (id === 'profil') S.profil = scalProfil(d);
    else if (id === 'aktywny') { S.aktywny = d.trening || null; S.aktywnyU = d.updatedAt || 0; }
    else S.treningi[id] = d;
    S.meta[id] = { u: r.updatedAt || 0, s: 1 };
  }
  function usunLokalnie(id) {
    if (id === 'profil') S.profil = nowyProfil();
    else if (id === 'aktywny') { S.aktywny = null; S.aktywnyU = 0; }
    else delete S.treningi[id];
    delete S.meta[id];
  }
  function scal(docs) {
    const zd = {};
    for (const d of docs) if (d.exists) zd[d.id] = d.data();
    const ids = new Set(Object.keys(zd).concat(['profil', 'aktywny'], Object.keys(S.treningi)));
    for (const id of ids) {
      const r = zd[id], czeka = S.dirty.includes(id), lU = lokalneU(id), jest = lokalnieJest(id);
      if (r) {
        const rU = r.updatedAt || 0;
        if (czeka && (!jest || lU >= rU)) continue;
        if (!jest || rU > lU) zastosuj(id, r);
        else if (lU > rU && !czeka) S.dirty.push(id);
        else S.meta[id] = { u: rU, s: 1 };
      } else if (jest) {
        if (S.meta[id] && S.meta[id].s && !czeka) usunLokalnie(id);
        else if (!czeka) S.dirty.push(id);
      }
    }
  }
  async function initChmura() {
    const cl = window.claude;
    if (!cl || typeof cl.use !== 'function') { statusSync('lokalnie'); return; }
    try {
      statusSync('laczenie');
      const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]);
      if (!db || !user) { statusSync('lokalnie'); return; }
      const id = await user.id();
      if (!id) { statusSync('lokalnie'); return; }
      const col = db.collection('data/users/' + id);
      let gotowe = false;
      const timer = setTimeout(() => { if (!gotowe) statusSync('offline'); }, 10000);
      const snap = await col.get();
      gotowe = true; clearTimeout(timer);
      CL = { db, col };
      const podpis = () => JSON.stringify([S.profil.updatedAt, S.aktywnyU, Object.keys(S.treningi).map(k => k + ':' + (S.treningi[k].updatedAt || 0)).sort()]);
      const przed = podpis();
      scal(snap.docs);
      zapiszLokalnie(true);
      if (podpis() !== przed) render();
      statusSync('ok');
      wyslij();
    } catch (e) {
      const code = e && e.code;
      if (code === 'unavailable') { statusSync('offline'); setTimeout(initChmura, 15000); }
      else statusSync('lokalnie');
    }
  }

  // ==== ĆWICZENIA ==========================================================
  const BAZA_MAP = Object.fromEntries(C.BAZA.map(e => [e.id, e]));
  const KAT_MAP = Object.fromEntries(C.KATEGORIE.map(k => [k.id, k]));
  function cw(id) {
    if (!id) return null;
    const w = S.profil.wlasne[id]; if (w) return w;
    const b = BAZA_MAP[id]; if (!b) return null;
    const o = S.profil.nadpisania[id];
    return o ? Object.assign({}, b, o, { id }) : b;
  }
  function wszystkieCw() { return C.BAZA.map(b => cw(b.id)).concat(Object.values(S.profil.wlasne)); }
  // v1.12 – maszyna (firma) dopisana do nazwy: „Wyciskanie na maszynie · Gym80”
  const nzw = e => e.n + (e.mx ? ' · ' + e.mx : '');
  const nazwa = id => { const e = cw(id); return e ? nzw(e) : '(usunięte ćwiczenie)'; };
  const nazwaC = c => cw(c.ex) ? nazwa(c.ex) : (c.n || '(usunięte ćwiczenie)');
  const glowne = (e, max) => Object.entries((e && e.m) || {}).filter(([, w]) => w >= 1).map(([id]) => A.M[id]).filter(Boolean).slice(0, max || 4);
  const KR = {
    pec_oboj: 'Klatka górna', pec_most: 'Klatka środkowa', pec_brzu: 'Klatka dolna', pec_mniejszy: 'Piersiowy mniejszy',
    biceps_dluga: 'Biceps – gł. długa', biceps_krotka: 'Biceps – gł. krótka', triceps_dluga: 'Triceps – gł. długa',
    triceps_boczna: 'Triceps – gł. boczna', triceps_przys: 'Triceps – gł. przyśr.', czw_gorny: 'Czworoboczny górny',
    czw_srodkowy: 'Czworoboczny środkowy', czw_dolny: 'Czworoboczny dolny', najszerszy: 'Najszerszy', przywodziciele: 'Przywodziciele',
    mostkowo_oboj: 'MOS (szyja)', zginacze: 'Zginacze przedramienia', prostowniki_nadg: 'Prostowniki przedramienia'
  };
  const kr = id => KR[id] || (/^d\d$/.test(id) ? 'Naramienny ' + id.toUpperCase() : (A.M[id] ? A.M[id].n : id));
  const rola = w => w >= 1 ? 'główny' : w >= 0.5 ? 'pomocniczy' : 'stabilizujący';
  function naCo(e) {
    if (!e) return '';
    if (e.cel) return e.cel;
    const m = e.m || {}, ids = Object.keys(m).sort((a, b) => m[b] - m[a]);
    const gl = ids.filter(id => m[id] >= 1), po = ids.filter(id => m[id] >= 0.5 && m[id] < 1);
    const pr = gl.concat(po).map(id => A.M[id]).filter(Boolean), gr = new Set(pr.map(x => x.g)), pg = new Set(pr.map(x => x.pg));
    const lst = a => a.slice(0, 4).map(kr).join(', ');
    return (gr.size >= 2 || (gr.has('nogi') && pg.size >= 3) ? 'Wielostawowe' : 'Akcentuje jedną partię') + ' – rozwija: ' + (lst(gl) || lst(po) || 'brak przypisanych mięśni') + (gl.length && po.length ? '; pomaga: ' + lst(po) : '') + '.';
  }
  function podobienstwo(a, b) {
    let s = 0, na = 0, nb = 0;
    for (const k in a) { na += a[k] * a[k]; if (b[k]) s += a[k] * b[k]; }
    for (const k in b) nb += b[k] * b[k];
    return na && nb ? s / Math.sqrt(na * nb) : 0;
  }
  function filtrujCw(q, kat, miesien) {
    const nq = norm(q);
    const out = wszystkieCw().filter(e => {
      if (kat === 'moje') { if (!e.moje && !e.wlasne) return false; }
      else if (kat && kat !== 'wszystkie' && e.kat !== kat) return false;
      if (miesien && !((e.m[miesien] || 0) > 0)) return false;
      if (nq) {
        const txt = norm(e.n + ' ' + (e.o || '') + ' ' + e.sp + ' ' + Object.keys(e.m).map(id => (A.M[id] ? A.M[id].n + ' ' + A.M[id].l : '') + ' ' + kr(id)).join(' '));
        if (!nq.split(/\s+/).every(t => txt.includes(t))) return false;
      }
      return true;
    });
    if (miesien) out.sort((a, b) => (b.m[miesien] - a.m[miesien]) || ((b.moje ? 1 : 0) - (a.moje ? 1 : 0)));
    return out;
  }
  function wynikiSzukania(q, kat, miesien) {
    const toks = norm(q).split(/\s+/).filter(Boolean);
    const wynik = e => {
      const nn = norm(e.n);
      let sc = toks.every(t => nn.includes(t)) ? 100 + (nn.startsWith(toks[0]) ? 20 : 0) : 0;
      if (!sc && toks.every(t => norm(e.o || '').includes(t))) sc = 50;
      let mw = 0;
      for (const id in e.m) { const tx = norm((A.M[id] ? A.M[id].n + ' ' + A.M[id].l : '') + ' ' + kr(id)); if (toks.every(t => tx.includes(t))) mw = Math.max(mw, e.m[id]); }
      return sc + mw * 10 + (e.moje || e.wlasne ? 1 : 0);
    };
    return filtrujCw(q, kat, miesien).map(e => [e, wynik(e)]).sort((a, b) => (b[1] - a[1]) || a[0].n.localeCompare(b[0].n, 'pl')).map(x => x[0]);
  }
  function historiaCw(id) {
    const out = [];
    for (const w of treningiLista()) {
      for (const c of w.cw) {
        if (c.ex !== id) continue;
        const ok = c.serie.filter(s => s.ok && !s.r && s.kg != null && s.p != null);
        if (!ok.length) continue;
        let best = null, bestE = 0;
        for (const s of ok) { const e1 = s.kg * (1 + (s.p + Math.max(0, s.rir || 0)) / 30); if (e1 > bestE) { bestE = e1; best = s; } }
        out.push({ t: w.start, best, e1: bestE, n: ileS(c.serie.filter(s => s.ok && !s.r)), z: w.przed });
      }
    }
    return out;
  }
  // jednostronne: seria to wiersz L i wiersz P; para L+P = 1 seria dla mięśnia (każda strona dostaje 1 serię)
  const wagaS = s => s.st ? 0.5 : 1;
  const ileS = l => l.reduce((a, s) => a + wagaS(s), 0);
  const fmtSet = s => (s.st ? s.st + ' ' : '') + (s.kg != null ? fmtN(s.kg) : '–') + '×' + (s.p != null ? s.p : '–') + (s.rir != null && s.rir !== '' ? ' RIR ' + (s.rir === -1 ? '−1' : s.rir) : '');

  // ==== PLAN ===============================================================
  const parseRir = t => { const m = String(t || '').match(/RIR\s*([−-]?\d)|([−-]?\d)\s*RIR/i); return m ? parseInt((m[1] || m[2]).replace('−', '-'), 10) : null; };
  const fmtRir = r => r === -1 ? '−1' : String(r);
  function normPlan(p) {
    return {
      id: p.id || null, nazwa: p.nazwa, opis: p.opis || '', rozg: p.rozg != null ? p.rozg : 1, rir: p.rir != null ? p.rir : 2, dni: p.dni.map(d => ({
        id: d.id, dzien: d.dzien, nazwa: d.nazwa, sloty: d.sloty.map((s, i) => Array.isArray(s) ? {
          id: d.id + '-' + i, ex: Array.isArray(s[0]) ? s[0][0] : s[0], alt: Array.isArray(s[0]) ? s[0].slice(1) : null, serie: s[1] || 1, nota: s[2] || '', rir: parseRir(s[2])
        } : s)
      }))
    };
  }
  const PLAN0 = normPlan(Object.assign({ id: 'sbl', rir: 1, opis: 'Plan Leszka: 5 dni (Pull, Anterior, Posterior, Push, Upper), 1–2 serie na ćwiczenie, większość partii 2–3× w tygodniu.' }, C.PLAN));
  const SZABLONY = [PLAN0].concat((window.PLANY || []).map(normPlan));
  function zachowajBiezacy() {
    const p = S.profil.plan; if (!p) return;
    if (!p.id) p.id = uid('p');
    const l = S.profil.plany, i = l.findIndex(x => x.id === p.id);
    if (i >= 0) l[i] = klon(p); else l.push(klon(p));
  }
  function ustawPlan(p, kopia) {
    zachowajBiezacy();
    const n = klon(p); if (kopia || !n.id) n.id = uid('p');
    S.profil.plan = n; S.profil.plany = S.profil.plany.filter(x => x.id !== n.id);
    zmienProfil();
  }
  const opisPlanu = p => p.dni.length + ' ' + odm(p.dni.length, 'dzień', 'dni', 'dni') + ' · ' + ser(p.dni.reduce((a, d) => a + sumaSerii(d), 0)) + ' / tydz.';
  const plan = () => S.profil.plan || PLAN0;
  function edytujPlan(fn) { if (!S.profil.plan) S.profil.plan = klon(PLAN0); fn(S.profil.plan); zmienProfil(); }
  const wariantI = t => (nrTyg(t) + (S.profil.ustawienia.odwrocAB ? 1 : 0)) % 2;
  const wariant = t => wariantI(t) === 0 ? 'A' : 'B';
  const wybor = (s, t) => (!s.alt || !s.alt.length) ? s.ex : (wariantI(t) === 0 ? s.ex : s.alt[0]);
  const sumaSerii = d => d.sloty.reduce((a, s) => a + (+s.serie || 0), 0);
  const szacMin = d => Math.max(10, Math.round((sumaSerii(d) * 3 + d.sloty.reduce((a, s) => a + rozgSlot(s), 0) * 1.5 + d.sloty.length * 1.5) / 5) * 5);
  const dniPos = pl => pl.dni.slice().sort((a, b) => (a.dzien == null ? 9 : (a.dzien + 6) % 7) - (b.dzien == null ? 9 : (b.dzien + 6) % 7));
  function znajdzDzien(id) { return plan().dni.find(d => d.id === id); }

  // ==== OBJĘTOŚĆ I KOLORY ==================================================
  const nowyAcc = () => ({ m: {}, pg: {}, g: {}, serie: 0 });
  // v1.7 – wkład serii w mięsień: główny 1, pomocniczy ½ (metoda „fractional”, Pelland 2026 – najlepiej przewidywała przyrost), stabilizujący ¼.
  // Wyjątki tam, gdzie badanie treningowe zmierzyło przyrost mięśnia pomocniczego:
  const KREDYT = [
    // przysiad/suwnica/wykroki: prosty uda i tył uda bez przyrostu (Kubo 2019, MRI: RF i hamstringi 0%, obszerne +4,6–4,9%)
    { e: /^(przysiad|smith_przysiad|hack|suwnica(?!_jednonoz)|wykrok|bulgarski)/, m: ['prosty_uda', 'dwuglowy_uda', 'polsciegnisty', 'polblonisty'], k: 0, z: 'Kubo 2019' },
    // wiosłowanie: zginacze łokcia rosną ok. połowę tego co po uginaniu (Mannarino 2021: 5,2% vs 11,1%)
    { e: /^(close_grip_row|wiosl_(?!szeroki)|pendlay|meadows|seal_row)/, m: ['biceps_dluga', 'biceps_krotka'], k: 0.5, z: 'Mannarino 2021' }
  ];
  function kredytZ(e, id) { if (!e) return null; for (const r of KREDYT) if (r.e.test(e.baza || e.id) && r.m.includes(id)) return r; return null; }
  const kredyt = (e, id, w) => { const r = kredytZ(e, id); return r && w ? r.k : w; };
  function dolicz(acc, mapa, n, e) {
    const pg = {}, g = {};
    for (const id in mapa) {
      const w = e ? kredyt(e, id, mapa[id]) : mapa[id]; if (!w) continue; acc.m[id] = (acc.m[id] || 0) + w * n;
      const M = A.M[id]; if (!M) continue;
      pg[M.pg] = Math.max(pg[M.pg] || 0, w); g[M.g] = Math.max(g[M.g] || 0, w);
    }
    for (const k in pg) acc.pg[k] = (acc.pg[k] || 0) + pg[k] * n;
    for (const k in g) acc.g[k] = (acc.g[k] || 0) + g[k] * n;
  }
  // Mnożniki objętości (Historia → Ustawienia): bliskość upadku, malejące korzyści w sesji, regeneracja między sesjami
  // RIR → mnożnik (Robinson 2024: liniowo ok. −0,02 SMD na każde RIR; Refalo 2024; Hermann 2024): RIR 2 = 1
  const MN_DOM = { 0: 1.15, 1: 1.07, 2: 1, 3: 0.93, 4: 0.87, 5: 0.8 };
  const mnOn = () => S.profil.ustawienia.mnozniki !== false;
  function mnRir(r) {
    if (r == null || r === '' || isNaN(r)) return 1;
    if (!mnOn()) return r >= 5 ? 0.5 : 1;
    if (r >= 10) return 0;                                // np. lekka rozgrzewka
    if (r > 6) return 0.75 * (10 - r) / 4;
    if (r > 5) return 0.8 - 0.05 * (r - 5);
    // v1.10 – płynnie między pełnymi RIR (Robinson 2024: zależność liniowa), np. RIR 2,5 → 0,965 zamiast skoku 1 → 0,93
    const u = S.profil.ustawienia.mnRir || {}, t = k => u[k] != null ? u[k] : MN_DOM[k];
    if (r <= 0) return t(0);
    const a = Math.floor(r), f = r - a;
    return f ? t(a) + (t(a + 1) - t(a)) * f : t(a);
  }
  // v1.10 – ciężar względem 1RM: od ok. 40% 1RM przyrost podobny (przy tej samej bliskości upadku), przy 20% wyraźnie mniejszy
  // (Lasevicius 2018) → czynnik 1 od 40%, liniowo do 0,5 przy 20% i niżej. Dotyczy rozgrzewki (seria robocza zawsze ≥ 40%).
  const czynnikObc = f => f >= 0.4 ? 1 : f <= 0.2 ? 0.5 : 0.5 + 2.5 * (f - 0.2);
  // v1.10 – szacowany RIR serii rozgrzewkowej z serii roboczej (wzór Brzyckiego: w zakresie 1–12 powt. trafniejszy niż Epley,
  // który przy lżejszym ciężarze zawyża liczbę powtórzeń do upadku). Np. robocza 100 kg × 6, rozgrzewka 80 kg × 9 → RIR ≈ 3 – prawie pełna seria.
  // ref = { kg, n }, n = powtórzenia + RIR serii roboczej; wynik = RIR rozgrzewki (kg × p)
  const rmRef = ref => ref.kg * 36 / (37 - Math.min(ref.n, 30));
  const rirZRef = (kg, p, ref) => Math.max(0, 37 - 36 * kg / rmRef(ref) - p);
  // najmocniejsza seria robocza ćwiczenia jako punkt odniesienia (wg Brzyckiego)
  function refRob(serie) {
    let b = null, be = 0;
    for (const s of serie) { if (!s.ok || s.r || !s.kg || s.p == null) continue; const n = s.p + Math.max(0, s.rir || 0), e = s.kg / (37 - Math.min(n, 30)); if (e > be) { be = e; b = { kg: s.kg, n }; } }
    return b;
  }
  // mnożnik jednej serii R: wpisany RIR → wg niego; inaczej szacunek z ciężaru i powtórzeń względem serii roboczej
  // RIR serii R: wpisany; „5+” (najwyższy wybór) to „5 albo więcej” – wtedy bierz szacunek, jeśli jest wyższy (np. 50% × 5 → RIR ≈ 20 → 0)
  // f = ciężar ÷ szac. 1RM (do czynnika obciążenia)
  function rirRozg(s, ref) {
    const wpis = s.rir != null && s.rir !== '', ok = ref && s.kg && s.p != null, est = ok ? rirZRef(s.kg, s.p, ref) : null, f = ok ? s.kg / rmRef(ref) : 1;
    if (wpis) return { r: +s.rir >= 5 && est != null ? Math.max(+s.rir, est) : +s.rir, wpis: true, f };
    return est != null ? { r: est, wpis: false, f } : null;
  }
  function mnRozgS(s, ref) {
    if (!mnOn()) return 0;
    const x = rirRozg(s, ref); if (x) return mnRir(x.r) * czynnikObc(x.f);
    return S.profil.ustawienia.rozgCiezka ? mnRir(1) : 0;
  }
  // v1.10 – rozgrzewka w planie: średni mnożnik Twoich serii R z ostatnich (≤ 3) treningów tego ćwiczenia;
  // bez historii: „ciężka rozgrzewka” = jak seria robocza o 1 RIR dalej od upadku, inaczej % ciężaru roboczego × 8 powt.
  let RH = null;
  function mnRozgHist(ex) {
    if (RH && RH.has(ex)) return RH.get(ex);
    let suma = 0, ile = 0, tr = 0;
    for (const w of treningiLista()) {
      const c = w.cw.find(x => x.ex === ex && x.serie.some(s => s.ok && s.r && s.kg && s.p != null)); if (!c) continue;
      const ref = refRob(c.serie); if (!ref) continue;
      for (const s of c.serie) if (s.ok && s.r && s.kg && s.p != null) { suma += mnRozgS(s, ref); ile++; }
      if (++tr >= 3) break;
    }
    const v = ile ? suma / ile : null; if (RH) RH.set(ex, v); return v;
  }
  // powtórzenia serii roboczej do szacunku rozgrzewki w planie: typowa seria z historii, inaczej 8
  const powtRob = ex => { const t = ex ? typowa(ex) : null; return t && t.p ? t.p : 8; };
  // rozgrzewka ustawiona w planie: % ciężaru roboczego × powtórzenia → szac. RIR (Brzycki) względem serii roboczej (powt. + docelowy RIR)
  function rozgUst(s, ex, rir) {
    if (!s || !s.rozgP) return null;
    const pw = powtRob(ex), p = s.rozgPow || pw, ref = { kg: 1, n: pw + Math.max(0, +rir || 0) }, r = rirZRef(s.rozgP / 100, p, ref), f = s.rozgP / 100 / rmRef(ref);
    return { proc: s.rozgP, p, pw, rir: r, f, mn: mnOn() ? mnRir(r) * czynnikObc(f) : 0 };
  }
  // kolejność: ustawienie przy ćwiczeniu w planie → Twoja historia → „ciężka rozgrzewka” → % z ustawień × 8 powt.
  function mnRozgPlan(rir, ex, s) {
    const u = S.profil.ustawienia, r = Math.max(0, +rir || 0); if (!mnOn()) return 0;
    const ru = rozgUst(s, ex, r); if (ru) return ru.mn;
    const h = ex ? mnRozgHist(ex) : null; if (h != null) return h;
    if (u.rozgCiezka) return mnRir(r + 1);
    return mnRir(rirZRef((u.rozgProc || 80) / 100, 8, { kg: 1, n: 8 + r }));
  }
  const efSlotu = (s, n, ex) => { const r = rirSlot(s), e = ex || wybor(s); return n * mnRir(r) + rozgSlot(s) * mnRozgPlan(r, e, s); };
  const fSesja = x => !mnOn() || x <= 6 ? x : x <= 11 ? 6 + (x - 6) * 0.6 : 9 + (x - 11) * 0.2;
  function zsumuj(sesje, od) {
    // malejące korzyści w jednej sesji (Remmert 2025); częstotliwość sama nie zmienia przyrostu (Pelland 2026)
    const out = nowyAcc();
    out.f = { m: {}, pg: {}, g: {} };
    for (const ss of sesje) {
      if (ss.t < od) continue;
      for (const typ of ['m', 'pg', 'g']) for (const k in ss.acc[typ]) {
        const x = ss.acc[typ][k];
        out[typ][k] = (out[typ][k] || 0) + fSesja(x); if (x >= 1) out.f[typ][k] = (out.f[typ][k] || 0) + 1;
      }
      out.serie += ss.acc.serie;
    }
    return out;
  }
  function objPlan() {
    const pl = plan(), dni = [], luz = []; RH = new Map();
    for (const d of pl.dni) {
      const acc = nowyAcc();
      for (const s of d.sloty) { const e = cw(wybor(s)), n = +s.serie || 0; acc.serie += n; if (e && n) dolicz(acc, e.m, efSlotu(s, n), e); }
      if (d.dzien != null) dni.push({ t: ((d.dzien + 6) % 7) * DZIEN, acc }); else luz.push(acc);
    }
    dni.sort((a, b) => a.t - b.t); RH = null;
    return zsumuj(dni.map(x => ({ t: x.t - 7 * DZIEN, acc: x.acc })).concat(dni, luz.map((acc, i) => ({ t: (8 + i * 3) * DZIEN, acc }))), 0);
  }
  function treningiLista() { return Object.values(S.treningi).sort((a, b) => b.start - a.start); }
  function zAktywnym() { const l = treningiLista(); if (S.aktywny) l.unshift(S.aktywny); return l; }
  const e1rm = s => s.kg * (1 + (s.p + Math.max(0, s.rir || 0)) / 30);
  function accSesji(w) {
    const acc = nowyAcc();
    for (const c of w.cw) {
      const ref = refRob(c.serie);
      let n = 0, cnt = 0;
      for (const s of c.serie) {
        if (!s.ok) continue;
        const w8 = wagaS(s);
        if (s.r) n += w8 * mnRozgS(s, ref);
        else { cnt += w8; n += w8 * mnRir(s.rir); }
      }
      acc.serie += cnt; const e = cw(c.ex); if (e && n) dolicz(acc, e.m, n, e);
    }
    return acc;
  }
  function objTreningu(w) { return zsumuj([{ t: w.start, acc: accSesji(w) }], 0); }
  function objOkres(od, doT) { return zsumuj(zAktywnym().filter(w => w.start >= od - 3 * DZIEN && w.start < doT).sort((a, b) => a.start - b.start).map(w => ({ t: w.start, acc: accSesji(w) })), od); }
  function objRegen() {
    const acc = nowyAcc(), teraz = Date.now(), tau = 36 * 3600e3;
    for (const w of zAktywnym()) {
      if (teraz - w.start > 6 * DZIEN) continue;
      for (const c of w.cw) {
        const e = cw(c.ex); if (!e) continue;
        for (const s of c.serie) {
          if (!s.ok || s.r) continue;
          const dt = teraz - (s.t || w.start); if (dt < 0) continue;
          const f = Math.exp(-dt / tau) * wagaS(s);
          for (const id in e.m) acc.m[id] = (acc.m[id] || 0) + e.m[id] * f;
        }
      }
    }
    return acc;
  }
  const SKALA = [[0.05, [247, 226, 212]], [3, [242, 184, 150]], [6, [232, 138, 99]], [10, [214, 86, 58]], [15, [181, 47, 40]], [20, [122, 27, 27]]];
  function kolorSerii(v) {
    if (!(v > 0.04)) return null;
    if (v >= 20) return 'rgb(122,27,27)';
    for (let i = 1; i < SKALA.length; i++) {
      const [x1, c1] = SKALA[i - 1], [x2, c2] = SKALA[i];
      if (v <= x2) { const t = Math.max(0, (v - x1) / (x2 - x1)); return 'rgb(' + c1.map((c, k) => Math.round(c + (c2[k] - c) * t)).join(',') + ')'; }
    }
    return 'rgb(122,27,27)';
  }
  const GRAD = 'linear-gradient(90deg, var(--m0) 0%, rgb(247,226,212) 3%, rgb(242,184,150) 15%, rgb(232,138,99) 30%, rgb(214,86,58) 50%, rgb(181,47,40) 75%, rgb(122,27,27) 100%)';
  const regenOpis = v => !(v > 0.5) ? 'Gotowy' : v < 1.5 ? 'Prawie gotowy' : v < 3 ? 'Częściowo' : 'Zmęczony';
  // Strefy serii tygodniowo na mięsień (źródła w badania.js → obj)
  const POZIOMY = {
    pocz: { n: 'początkujący', o: 'Do ok. roku regularnego treningu: rośniesz nawet z małej objętości, a siła rośnie szybko.', prog: [1, 2] },
    sred: { n: 'średnio zaawansowany', o: 'Ok. 1–3 lata treningu: przyrost i siła rosną wolniej niż na początku.', prog: [0.5, 1] },
    zaaw: { n: 'zaawansowany', o: 'Ponad 3 lata, blisko swojego potencjału: postęp wolniejszy. Liczy się, żeby serie były blisko upadku (RIR 0–2); więcej serii daje dalszy, ale coraz mniejszy przyrost.', prog: [0.25, 0.5] }
  };
  const POZ = () => POZIOMY[S.profil.ustawienia.poziom] || POZIOMY.sred;
  const ntM = id => !!((window.MIESNIE_INFO || {})[id] || {}).nt;
  const czT = f => f ? ' <small class="muted">' + f + '×</small>' : '';
  // strefy wg Pelland 2026: 4 = dawka minimalna, 5–10 najwyższa efektywność, 11–18 średnia, 19–29 niska, 30+ najniższa
  const KS = ['#8fb3e8', '#3fa66a', '#efc75e', '#ee8a3c', '#d2453f'], NS = ['niska dawka', 'efektywnie', 'więcej, mniej efektywnie', 'mało efektywnie', 'bardzo mało efektywnie'];
  const mkStr = p => p.map((x, i) => [i ? x : 0.05, KS[i], NS[i], i < 4 ? x + '–' + p[i + 1] : x + '+']);
  const STREFY_P = { pocz: mkStr([0, 4, 10, 19, 30]), sred: mkStr([0, 4, 10, 19, 30]), zaaw: mkStr([0, 4, 10, 19, 30]) };
  const strefy = () => STREFY_P[S.profil.ustawienia.poziom] || STREFY_P.sred;
  const strefa = v => { let z = null; for (const s of strefy()) if (v >= s[0]) z = s; return z; };
  const kolorStrefy = v => { const z = strefa(v); return z ? z[1] : null; };
  const legStref = () => '<div class="zones">' + strefy().map(z => '<span><i style="background:' + z[1] + '"></i>' + z[3] + ' · ' + z[2] + '</span>').join('') + '</div>';
  const zrHtml = k => { const s = BAD.zr[k]; return s ? '<li>' + (s.u ? '<a href="' + esc(s.u) + '" target="_blank" rel="noopener">' + esc(s.t) + '</a>' : esc(s.t)) + '</li>' : ''; };
  // v1.12 – liczba serii to orientacja: liczy się też bliskość upadku, rozłożenie na dni i regeneracja
  const SUBIEKT = '<p class="small"><b>Strefy to orientacja, nie wyrok.</b> Ile serii wystarcza, jest indywidualne – liczy się też, jak blisko upadku i jak często trenujesz. Np. 4 serie do upadku w tygodniu, każda w inny dzień, potrafią w pełni wystarczyć (zalecane minimum to ok. 4 serie tygodniowo na partię – Iversen 2021).</p>';
  function strefaHtml(v) {
    const z = strefa(v);
    return '<p class="small"><span class="zdot" style="background:' + (z ? z[1] : 'var(--m0)') + '"></span>Plan: <b>' + fmtN(v) + ' serii efekt. / tydz. – ' + (z ? z[2] : 'brak') + '</b>. Najwięcej wzrostu z każdej serii: ' + strefy()[1][3] + ' serii; więcej daje dalszy, ale mniejszy przyrost. <button type="button" class="linkbtn" data-a="strefyInfo">Skąd te liczby?</button></p>';
  }
  const czestHtml = (f, v) => f !== 1 || !(v > 6) ? '' : '<p class="small">Cała objętość tej partii jest w <b>jednym dniu</b>. Przy tej samej liczbie serii częstotliwość nie zmieniała przyrostu (Pelland 2026), ale w jednej sesji kolejne serie dają coraz mniej (Remmert 2025) – rozłożenie na 2 dni lepiej je wykorzysta.</p>';
  function infoMiesniaHtml(id) {
    const I = (window.MIESNIE_INFO || {})[id]; if (!I) return '';
    const p = I.t1 ? parseFloat(I.t1) : null;
    const powt = p == null ? '' : p >= 60 ? 'sens ma więcej powtórzeń (ok. 12–30)' : p <= 40 ? 'można więcej pracować w niższych powtórzeniach (ok. 6–12)' : 'pasuje szeroki zakres (ok. 6–20)';
    return '<div class="stack"><h3>Wzorce ruchowe i przykładowe ćwiczenia</h3>' + I.wz.map(([r, l], i) => '<div class="wz"><div class="row between"><b class="small">' + esc(r) + '</b>' + ruchChip(r, id, 'ruch', i) + '</div><div class="chips wrap">' + l.split(' ').filter(x => cw(x)).map(x => '<button type="button" class="chip" data-a="exInfo" data-id="' + x + '">' + esc(nazwa(x)) + '</button>').join('') + '</div></div>').join('') +
      (I.tr ? '<p class="small"><b>Trudny do trenowania:</b> ' + esc(I.tr) + '</p>' : '') +
      '<p class="small"><b>Włókna:</b> ' + (I.t1 ? 'ok. ' + esc(I.t1) + '% wolnokurczliwych (typ I), reszta szybkokurczliwe (typ II) – ' + powt + '. Przy seriach blisko upadku zakres ok. 6–30 powtórzeń daje podobny przyrost, więc to wskazówka, nie reguła.' : 'brak danych o proporcji włókien w tym mięśniu.') + '</p>' +
      (I.t1 ? '<details><summary class="small">Źródła (2)</summary><ul class="src">' + zrHtml('johnson73') + zrHtml('schoenfeld17lh') + '</ul></details>' : '') + '</div>';
  }
  function badaniaHtml(id) {
    const b = BAD.m[id]; if (!b) return '';
    return '<div class="stack"><h3>Badania</h3><table class="sets-t res-t">' +
      b.akt.map(r => '<tr><td>' + esc(r[0]) + '</td><td><b>' + esc(r[1]) + '</b>' + (r[2] ? '<small>' + esc(r[2]) + '</small>' : '') + '</td></tr>').join('') + '</table>' +
      (b.upadek ? '<p class="small"><b>Kiedy upadek:</b> ' + esc(b.upadek) + '</p>' : '') + '<p class="small"><b>Jak trenować:</b> ' + esc(b.jak) + '</p>' + (b.akt.some(r => /MVIC|MVC|maks/i.test(r[1])) ? '<p class="small muted">' + esc(BAD.skala || '') + '</p>' : '') +
      ((b.zr || []).length ? '<details><summary class="small">Źródła (' + b.zr.length + ')</summary><ul class="src">' + b.zr.map(zrHtml).join('') + '</ul></details>' : '') + '</div>';
  }
  const kolorRoli = m => id => { const w = m[id]; return w >= 1 ? 'var(--r1)' : w >= 0.5 ? 'var(--r2)' : w > 0 ? 'var(--r3)' : null; };
  function miniAnat(m, o) {
    o = o || {};
    const kol = kolorRoli(m);
    const t = id => A.M[id].n + (m[id] ? ' – ' + rola(m[id]) : '');
    return '<div class="mini" ' + (o.klik ? 'data-anat="ed"' : '') + '>' +
      A.svg('przod', { kolor: kol, warstwa: o.warstwa || 's', klasa: o.klik ? 'klik' : '', tytul: t }) +
      A.svg('tyl', { kolor: kol, warstwa: o.warstwa || 's', klasa: o.klik ? 'klik' : '', tytul: t }) + '</div>';
  }
  const legRol = '<div class="rolelg"><span><i style="background:var(--r1)"></i>główny</span><span><i style="background:var(--r2)"></i>pomocniczy</span><span><i style="background:var(--r3)"></i>stabilizujący</span></div>';
  function listaRol(m) {
    const gr = [[1, 'Główne', 'r1'], [0.5, 'Pomocnicze', 'r2'], [0.25, 'Stabilizujące', 'r3']];
    return gr.map(([w, t, cl]) => {
      const ids = Object.keys(m).filter(id => (w === 1 ? m[id] >= 1 : w === 0.5 ? m[id] >= 0.5 && m[id] < 1 : m[id] > 0 && m[id] < 0.5));
      return ids.length ? '<div class="row"><b class="small" style="min-width:96px">' + t + '</b>' + ids.map(id => '<span class="tag ' + cl + '">' + esc(kr(id)) + '</span>').join('') + '</div>' : '';
    }).join('');
  }

  // ==== FORMA: postęp siły skorygowany o zmęczenie przed treningiem ========
  // Ten sam wynik przy większym zmęczeniu = lepsza forma. k = ułamek siły na 1 pkt zmęczenia (skala 1–10), z Twoich danych:
  // kolejne treningi z tym samym ćwiczeniem (≤ 3 tyg.) → zmiana log(1RM) względem zmiany zmęczenia; przy małej liczbie danych
  // ściągnięte do założenia 1%/pkt (waga jak ok. 10 par różniących się o 3 pkt), maks. 3%. Związek jest indywidualny (Tolusso 2022).
  const e1Cw = c => c.serie.reduce((b, s) => s.ok && !s.r && s.kg && s.p != null ? Math.max(b, e1rm(s)) : b, 0);
  function wspZm() {
    const ost = {}; let sxy = 0, sxx = 0, n = 0;
    for (const w of treningiLista().reverse()) {
      if (!w.przed) continue;
      for (const c of w.cw) {
        const e = e1Cw(c), p = ost[c.ex]; if (!e) continue;
        if (p && w.start - p.t <= 21 * DZIEN && w.przed !== p.z) { const dz = w.przed - p.z; sxy += dz * Math.log(e / p.e); sxx += dz * dz; n++; }
        ost[c.ex] = { t: w.start, z: w.przed, e };
      }
    }
    return { k: Math.max(0, Math.min(0.03, (0.01 * 90 - sxy) / (sxx + 90))), n };
  }
  let KZ = null; // liczone raz na odświeżenie widoku
  const wspK = () => KZ || (KZ = wspZm());
  const fZm = z => 1 + wspK().k * ((z || 5) - 5);
  const fmtPr = v => (v > 0.05 ? '+' : v < -0.05 ? '−' : '') + fmtN(Math.abs(v)) + '%';
  // r – zmiana szac. 1RM względem poprzedniego razu (średnio na ćwiczenie), k – to samo skorygowane o zmęczenie przed
  function forma(w) {
    let r = 0, k = 0, n = 0;
    for (const c of w.cw) {
      const e = e1Cw(c), pr = e && ostatnio(c.ex, w.start); if (!pr) continue;
      const ep = pr.serie.reduce((b, s) => s.kg && s.p != null ? Math.max(b, e1rm(s)) : b, 0); if (!ep) continue;
      r += e / ep - 1; k += e * fZm(w.przed) / (ep * fZm(pr.w.przed)) - 1; n++;
    }
    return n ? { r: r / n * 100, k: k / n * 100, n } : null;
  }
  const srForma = l => { const f = l.map(forma).filter(Boolean); return f.length ? fmtPr(f.reduce((a, x) => a + x.k, 0) / f.length) : '–'; };
  function formaHtml(w) {
    const f = forma(w); if (!f) return '';
    return '<p class="small"><b>Forma: ' + fmtPr(f.k) + '</b> – zmiana szac. 1RM względem poprzedniego razu (' + cwn(f.n) + '), skorygowana o zmęczenie przed treningiem (' + (w.przed ? w.przed + '/10' : 'nie podano – liczę 5/10') + '); bez korekty ' + fmtPr(f.r) + '. <button type="button" class="linkbtn" data-a="formaInfo">Jak liczę?</button></p>';
  }

  // ==== WSPÓLNE ELEMENTY ===================================================
  const seg = (akcja, opcje, akt) => opcje.map(([v, t]) => '<button type="button" class="' + (String(v) === String(akt) ? 'on' : '') + '" data-a="' + akcja + '" data-v="' + v + '">' + t + '</button>').join('');
  const stat = (b, s) => '<div class="stat"><b>' + b + '</b><span>' + s + '</span></div>';
  function chipsKat(akt, akcja) {
    let h = '<div class="chips">' + '<button class="chip ' + (akt === 'wszystkie' ? 'on' : '') + '" data-a="' + akcja + '" data-v="wszystkie">Wszystkie</button>' +
      '<button class="chip ' + (akt === 'moje' ? 'on' : '') + '" data-a="' + akcja + '" data-v="moje">Moje</button>';
    let gPrev = '';
    for (const k of C.KATEGORIE) {
      if (k.g !== gPrev && (k.g === 'rece' || k.g === 'nogi')) h += '<span class="chip-sep">' + (k.g === 'rece' ? 'Ręce' : 'Nogi') + '</span>';
      gPrev = k.g;
      h += '<button class="chip ' + (akt === k.id ? 'on' : '') + '" data-a="' + akcja + '" data-v="' + k.id + '">' + k.n + '</button>';
    }
    return h + '</div>';
  }
  function pozycjaCw(e, akcja, extra) {
    const gl = glowne(e, 3).map(m => kr(m.id)).join(', ');
    return '<button type="button" class="exitem" data-a="' + akcja + '" data-id="' + esc(e.id) + '"><span class="nm">' + esc(nzw(e)) +
      '<small>' + esc(gl || 'brak przypisanych mięśni') + ' · ' + esc(e.sp) + (e.j ? ' · jednostronne' : '') + '</small></span><span class="tags">' +
      (e.moje ? '<span class="tag acc">Moje</span>' : '') + (e.wlasne ? '<span class="tag acc">Własne</span>' : '') + (extra ? '<span class="tag">' + esc(extra) + '</span>' : '') + '</span></button>';
  }
  function listaPogrupowana(lista, akcja, dodatki) {
    if (!lista.length) return '<div class="empty"><p>Nic nie znaleziono.</p></div>';
    let h = '';
    for (const k of C.KATEGORIE) {
      const l = lista.filter(e => e.kat === k.id).sort((a, b) => ((b.moje || b.wlasne ? 1 : 0) - (a.moje || a.wlasne ? 1 : 0)) || a.n.localeCompare(b.n, 'pl'));
      if (!l.length) continue;
      h += '<div class="grp-title">' + (k.g === 'rece' ? 'Ręce · ' : k.g === 'nogi' ? 'Nogi · ' : '') + k.n + '</div><div class="list">' + l.map(e => pozycjaCw(e, akcja, dodatki ? dodatki(e) : '')).join('') + '</div>';
    }
    return h;
  }
  function tydzienPasek(akcja, wyb) {
    const pl = plan(), t0 = startTyg(), dzis = new Date().getDay();
    const zrob = new Set(treningiLista().filter(w => w.start >= t0).map(w => new Date(w.start).getDay()));
    if (S.aktywny && S.aktywny.start >= t0) zrob.add(new Date(S.aktywny.start).getDay());
    let h = '<div class="week" aria-label="Ten tydzień">';
    for (let i = 0; i < 7; i++) {
      const dz = (i + 1) % 7, pd = pl.dni.find(d => d.dzien === dz);
      const kl = 'd ' + (dz === dzis ? 'dzis ' : '') + (zrob.has(dz) ? 'zrob ' : '') + (wyb === dz ? 'wyb' : ''), wn = '<b>' + DNI_KR[dz] + '</b><span>' + (zrob.has(dz) ? '✓ ' : '') + (pd ? esc(pd.nazwa) : '—') + '</span>';
      h += akcja ? '<button type="button" class="' + kl + '" data-a="' + akcja + '" data-v="' + dz + '" aria-pressed="' + (wyb === dz) + '">' + wn + '</button>' : '<div class="' + kl + '">' + wn + '</div>';
    }
    return h + '</div>';
  }

  // ==== WIDOK: TRENING =====================================================
  function rTrening() {
    const w = obecny(); if (w) return rAktywny(w);
    const pl = plan(), dz0 = new Date().getDay(), dz = UI.podglad != null ? UI.podglad : dz0;
    const dzis = pl.dni.find(d => d.dzien === dz);
    let nast = null;
    if (!dzis) for (let k = 1; k <= 7 && !nast; k++) nast = pl.dni.find(d => d.dzien === (dz + k) % 7);
    const t0 = startTyg(), tyg = treningiLista().filter(t => t.start >= t0);
    const tydz = objOkres(t0, Infinity), pln = objPlan();
    const minT = tyg.reduce((a, t) => a + (t.czasMin || 0), 0);
    const srp = tyg.filter(t => t.srpe), sr = srp.length ? srp.reduce((a, t) => a + t.srpe, 0) / srp.length : null;
    let h = '<section class="hero"><span class="kicker">' + (dz === dz0 ? DNI[dz] + ' · ' + fmtD(Date.now()) : 'Podgląd: ' + DNI[dz]) + ' · tydzień ' + nrTyg() + '</span>';
    if (dzis) h += '<h1>' + esc(dzis.nazwa) + '</h1><div class="meta"><span>' + cwn(dzis.sloty.length) + '</span><span>·</span><span>' + ser(sumaSerii(dzis)) + '</span><span>·</span><span>ok. ' + szacMin(dzis) + ' min</span></div>';
    else h += '<h1>Dzień wolny</h1><div class="meta">' + (nast ? '<span>Następny trening: ' + DNI[nast.dzien] + ' – ' + esc(nast.nazwa) + '</span>' : '') + '</div>';
    h += '<div class="meta"><span>Plan: <b>' + esc(pl.nazwa) + '</b></span><button type="button" class="linkbtn" data-a="planyOkno">zmień plan</button>' + (dz !== dz0 ? '<button type="button" class="linkbtn" data-a="podglad" data-v="' + dz0 + '">wróć do dziś</button>' : '') + '</div>';
    h += '</section>' + tydzienPasek('podglad', dz) + '<p class="small muted">Dotknij dnia, żeby zobaczyć jego trening.</p>';
    if (!S.profil.updatedAt && !Object.keys(S.treningi).length && !S.profil.plan) h += '<div class="card"><h3>Pierwszy raz?</h3><p class="small">Wybierz gotowy plan, ułóż własny albo poproś trenera AI o dopasowanie. Plan zmienisz w każdej chwili w zakładce Plan.</p><div class="row"><button type="button" class="btn primary" data-a="planyOkno">Wybierz plan</button><button type="button" class="btn" data-a="aiOkno">Ułóż z AI</button></div></div>';
    if (dzis) {
      // v1.12 – te same wiersze co w Planie: dotknij = zmiana na stałe, przytrzymaj = kolejność
      h += '<div class="card day"><div data-sort="plan" data-d="' + dzis.id + '">' + dzis.sloty.map(s => slotWiersz(dzis, s)).join('') + '</div>' +
        '<div class="day-dol"><div class="row"><button type="button" class="btn sm" data-a="dodajSlot" data-d="' + dzis.id + '">+ Dodaj ćwiczenie</button><button type="button" class="btn sm" data-a="edDzien" data-d="' + dzis.id + '">Nazwa i dzień</button></div>' +
        '<p class="small muted">Dotknij ćwiczenia, żeby zmienić serie, RIR, rozgrzewkę albo samo ćwiczenie – zmiana zostaje w planie na stałe. Przytrzymaj i przeciągnij, żeby zmienić kolejność.</p>' +
        '<button class="btn primary big block" data-a="start" data-d="' + dzis.id + '">Rozpocznij trening</button></div></div>';
    }
    h += '<div class="card"><h3>' + (dzis ? 'Inny trening' : 'Rozpocznij trening') + '</h3><div class="chips wrap">' +
      dniPos(pl).map(d => '<button class="chip" data-a="start" data-d="' + d.id + '">' + (d.dzien != null ? DNI_KR[d.dzien] + ' · ' : '') + esc(d.nazwa) + '</button>').join('') +
      '<button class="chip" data-a="start" data-d="">Pusty trening</button></div></div>';
    h += '<div class="card"><div class="sect-title"><h3>Ten tydzień</h3><a class="linkbtn" href="#anatomia">Mapa mięśni</a></div><div class="stats">' +
      stat(tyg.length + '/' + pl.dni.length, 'treningi') + stat(fmtN(tydz.serie) + '/' + pln.serie, 'serie') +
      stat(minT ? fmtMin(minT) : '–', 'czas') + stat(sr ? fmtN(sr) : '–', 'śr. intensywność') + stat(srForma(tyg), 'śr. forma') + '</div></div>';
    const ost = treningiLista()[0];
    if (ost) h += '<div class="card"><div class="sect-title"><h3>Ostatni trening</h3><a class="linkbtn" href="#historia">Historia</a></div>' + wierszTreningu(ost) + '</div>';
    V.innerHTML = h;
  }

  // ==== WIDOK: AKTYWNY TRENING =============================================
  const rozgSlot = s => s && s.rozg != null ? s.rozg : (plan().rozg || 0);
  const robocze = c => c.serie.filter(s => !s.r);
  const rirSlot = s => s && s.rir != null ? s.rir : (plan().rir != null ? plan().rir : 2);
  function typowa(id) {
    const h = historiaCw(id).slice(0, 5).filter(x => x.best && x.best.kg != null && x.best.p != null); if (!h.length) return null;
    const med = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
    return { kg: med(h.map(x => x.best.kg)), p: Math.round(med(h.map(x => x.best.p))), n: h.length };
  }
  const nowaS = (r, st) => Object.assign({ kg: null, p: null, rir: null, ok: false, t: 0, r: r ? 1 : 0 }, st ? { st } : null);
  // kolejność stron w ćwiczeniu jednostronnym: c.pp = 'P' → najpierw prawa
  const strony = c => c && c.pp === 'P' ? ['P', 'L'] : ['L', 'P'];
  const nowe = (c, r) => c.j ? strony(c).map(st => nowaS(r, st)) : [nowaS(r)];
  function nowyCw(exId, serie, slot, rozg) {
    const e = cw(exId) || {}, c = { j: e.j ? 1 : 0, pp: e.j && e.pp === 'P' ? 'P' : undefined };
    return Object.assign(c, {
      k: uid('c'), ex: exId, slot: slot ? slot.id : null, nota: slot ? slot.nota || '' : '',
      alt: slot && slot.alt && slot.alt.length ? [slot.ex, slot.alt[0]] : null,
      serie: Array.from({ length: Math.max(0, rozg || 0) }, () => nowe(c, 1)).concat(Array.from({ length: Math.max(1, serie || 3) }, () => nowe(c, 0))).flat()
    });
  }
  // włącz / wyłącz podział serii na L i P (wyłączenie łączy pary – zostaje zrobiona strona)
  function ustawJedno(c, on) {
    if (!!c.j === on) return;
    c.j = on ? 1 : 0;
    const [A, B] = strony(c);
    if (on) { c.serie = c.serie.flatMap(s => s.st ? [s] : [A, B].map(st => Object.assign({}, s, { st }))); return; }
    const bez = s => { const o = Object.assign({}, s); delete o.st; return o; }, uz = new Set(), out = [];
    c.serie.forEach((s, i) => {
      if (s.st === B) { if (!uz.has(i)) out.push(bez(s)); return; }
      if (s.st !== A) { out.push(s); return; }
      const k = c.serie.findIndex((x, n) => n > i && x.st === B && !!x.r === !!s.r && !uz.has(n)), p = k >= 0 ? c.serie[k] : null;
      if (p) uz.add(k);
      out.push(bez(!s.ok && p && p.ok ? p : s));
    });
    c.serie = out;
  }
  // druga strona tej samej serii (L↔P) albo -1
  function partner(c, j) {
    const s = c.serie[j]; if (!s || !s.st) return -1;
    const d = s.st === strony(c)[0] ? 1 : -1, cel = s.st === 'L' ? 'P' : 'L';
    for (let k = j + d; k >= 0 && k < c.serie.length; k += d) { const x = c.serie[k]; if (!!x.r !== !!s.r) continue; if (x.st === cel) return k; if (x.st === s.st) return -1; }
    return -1;
  }
  // zapamiętaj ustawienie ćwiczenia na przyszłe treningi (j = jednostronne, bp = bez przerwy)
  function ustawCw(id, pole, v) {
    if (S.profil.wlasne[id]) S.profil.wlasne[id][pole] = v;
    else if (BAZA_MAP[id]) S.profil.nadpisania[id] = Object.assign({}, S.profil.nadpisania[id], { [pole]: v });
    zmienProfil();
  }
  function propozycja(pr) {
    if (!pr || !pr.serie.length) return '';
    let b = null, be = 0;
    for (const s of pr.serie) { if (s.kg == null || s.p == null) continue; const e1 = s.kg * (1 + (s.p + Math.max(0, s.rir || 0)) / 30); if (e1 > be) { be = e1; b = s; } }
    if (!b || !b.kg) return '';
    const dk = Math.max(0.5, Math.round(b.kg * 0.025 * 2) / 2);
    return '<b>' + fmtN(b.kg) + ' kg × ' + (b.p + 1) + '</b> albo <b>' + fmtN(b.kg + dk) + ' kg × ' + b.p + '</b> (progresja: +1 powtórzenie albo ok. +2,5% ciężaru)';
  }
  function rozpocznij(dId) {
    if (S.aktywny) { S.edycja = null; idz('trening'); toast('Trwa już trening – zakończ go albo odrzuć'); return; }
    const d = dId ? znajdzDzien(dId) : null, t = Date.now();
    const w = { id: 'w-' + stamp(t), start: t, koniec: null, dzienId: d ? d.id : null, nazwa: d ? d.nazwa : 'Trening', przed: null, srpe: null, notatka: '', czasMin: null, cw: [], updatedAt: t };
    if (d) for (const s of d.sloty) w.cw.push(nowyCw(wybor(s), +s.serie || 1, s, rozgSlot(s)));
    S.aktywny = w; S.edycja = null; UI.otwarte = new Set(w.cw[0] ? [w.cw[0].k] : []);
    zmienAktywny(); idz('trening'); window.scrollTo(0, 0); ekranWlacz(); zdarzenie('trening_start');
    arkuszOcena('przed');
  }
  function podpowiedz(c, j, pr) {
    const s0 = c.serie[j], r = !!s0.r, jj = c.serie.slice(0, j).filter(x => !!x.r === r && (x.st || '') === (s0.st || '')).length;
    for (let k = j - 1; k >= 0; k--) { const s = c.serie[k]; if (!!s.r !== r) continue; if (s.kg != null || s.p != null) return { kg: s.kg, p: s.p }; }
    if (r) { const wk = (c.serie.find(x => !x.r && x.kg != null) || {}).kg || (pr && pr.serie.length ? pr.serie[0].kg : null); if (wk) { const pz = pr && pr.rozg && pr.rozg.length ? pr.rozg[Math.min(jj, pr.rozg.length - 1)].p : null; return { kg: Math.round(wk * (S.profil.ustawienia.rozgProc || 80) / 50) / 2, p: pz }; } }
    const pv = pr && (r ? pr.rozg : pr.serie), prev = pv && pv.some(x => x.st) ? pv.filter(x => x.st === (s0.st || 'L')) : pv;
    if (prev && prev.length) { const s = prev[Math.min(jj, prev.length - 1)]; return { kg: s.kg, p: s.p }; }
    return { kg: null, p: null };
  }
  function ostatnio(exId, przed) {
    for (const w of treningiLista()) {
      if (w.start >= przed) continue;
      const c = w.cw.find(x => x.ex === exId && x.serie.some(s => s.ok && !s.r));
      if (c) return { w, serie: c.serie.filter(s => s.ok && !s.r), rozg: c.serie.filter(s => s.ok && s.r) };
    }
    return null;
  }
  // v1.10 – Net progression (jak w Tracked): każda zrobiona seria robocza porównana z serią o tym samym numerze (i stronie) z poprzedniego razu.
  // Werdykt z siły serii wg Brzyckiego (ciężar × (powt. + RIR)) – ten sam wynik przy wyższym RIR = lepiej; ±0,5% = tak samo.
  // v1.13 – RIR liczę tylko, gdy wpisany w obu porównywanych seriach (inaczej brak RIR = 0 zaniżał serię);
  // ciężar dołożony do ćwiczenia z masą ciała (wcześniej 0 kg) = lepiej; zapamiętuję, skąd zmiana: ciężar, powtórzenia czy RIR.
  const jestRir = s => s.rir != null && s.rir !== '';
  const silaS = (s, zRir) => { const p = s.p + (zRir ? Math.max(0, +s.rir || 0) : 0); return s.kg ? s.kg * 36 / (37 - Math.min(30, p)) : p; };
  const ZR0 = () => ({ kg: [0, 0], p: [0, 0], rir: [0, 0] });
  function netProg(c, przed) {
    const pr = ostatnio(c.ex, przed); if (!pr) return null;
    const out = { up: 0, down: 0, same: 0, l: [], zr: ZR0(), pw: pr.w }, nr = {};
    for (const s of c.serie) {
      if (!s.ok || s.r || s.p == null) continue;
      const st = s.st || '', k = nr[st] = (nr[st] || 0) + 1, prev = pr.serie.filter(x => (x.st || '') === st && x.p != null)[k - 1];
      if (!prev) continue;
      const zr = jestRir(s) && jestRir(prev), a = silaS(s, zr), b = silaS(prev, zr);
      const z = !s.kg !== !prev.kg ? (s.kg ? 1 : -1) : b ? a / b - 1 : 0, v = z > 0.005 ? 1 : z < -0.005 ? -1 : 0;
      if (v > 0) out.up++; else if (v < 0) out.down++; else out.same++;
      const dk = (s.kg || 0) - (prev.kg || 0), dp = s.p - prev.p, dr = zr ? s.rir - prev.rir : 0, skad = v ? (dk * v > 0 ? 'kg' : dp * v > 0 ? 'p' : 'rir') : null;
      if (skad) out.zr[skad][v > 0 ? 0 : 1]++;
      const co = [dk ? (dk > 0 ? '+' : '−') + String(Math.round(Math.abs(dk) * 100) / 100).replace('.', ',') + ' kg' : '', dp ? (dp > 0 ? '+' : '−') + Math.abs(dp) + ' powt.' : '', dr ? 'RIR ' + (dr > 0 ? '+' : '−') + Math.abs(dr) : ''].filter(Boolean).join(', ');
      out.l.push({ nazwa: (st ? st + ' ' : '') + k, v, mocno: Math.abs(z) > 0.025, co: co || 'bez zmian', skad });
    }
    out.net = out.up - out.down; out.n = out.l.length;
    return out.n ? out : null;
  }
  const fmtNet = n => (n > 0 ? '+' : n < 0 ? '−' : '±') + fmtN(Math.abs(n));
  function netTreningu(w) {
    const o = { up: 0, down: 0, same: 0, n: 0, zr: ZR0(), cw: [] };
    for (const c of w.cw) {
      const x = netProg(c, w.start); if (!x) continue;
      o.up += x.up; o.down += x.down; o.same += x.same; o.n += x.n; o.cw.push({ c, x });
      for (const k in o.zr) { o.zr[k][0] += x.zr[k][0]; o.zr[k][1] += x.zr[k][1]; }
    }
    o.net = o.up - o.down; return o.n ? o : null;
  }
  // v1.13 – net progression w czasie: treningi od najstarszego, z sumą netto narastająco
  function netOkres(od) {
    const l = treningiLista().filter(w => !od || w.start >= od).reverse().map(w => ({ w, nt: netTreningu(w) })).filter(x => x.nt), s = { up: 0, down: 0, same: 0, n: 0, zr: ZR0() };
    for (const { nt } of l) { s.up += nt.up; s.down += nt.down; s.same += nt.same; s.n += nt.n; for (const k in s.zr) { s.zr[k][0] += nt.zr[k][0]; s.zr[k][1] += nt.zr[k][1]; } }
    s.net = s.up - s.down; return { l, s };
  }

  // ==== OCENA PROGRESU (v1.11) =============================================
  // Dzisiejszy szac. 1RM ćwiczenia (skorygowany o zmęczenie przed treningiem) vs średnia z maks. 3 poprzednich treningów
  // z tym ćwiczeniem (do 6 tyg. wstecz; ostatni zawsze). Zmianę dzielę przez zmienność dzień do dnia (typical error, Hopkins 2000):
  // z = ln(dziś ÷ średnia) ÷ (σ·√(1 + 1/m)). σ – Twoja zmienność z historii (różnice między kolejnymi treningami ≤ 3 tyg.),
  // przy małej liczbie danych ściągnięta do założenia 3% (test-retest 1RM ok. 2–3% – Grgic 2020; RIR szacowany z błędem
  // ok. 1 powt. – Halperin 2022). Stopnie: z ≥ 2 wyraźny progres, ≥ 1 progres, |z| < 1 stabilnie, ≤ −1 lekki spadek, ≤ −2 spadek;
  // rekord = szac. 1RM o min. 1% wyższy niż kiedykolwiek wcześniej (gdy są już min. 3 wcześniejsze treningi z tym ćwiczeniem).
  const PROG_ST = { 2: ['p2', 'wyraźny progres', '▲▲'], 1: ['p1', 'progres', '▲'], 0: ['p0', 'stabilnie', '●'], '-1': ['m1', 'lekki spadek', '▼'], '-2': ['m2', 'spadek', '▼▼'] };
  function sigmaZm() {
    const ost = {}; let sd = 0, ss = 0, n = 0;
    for (const w of treningiLista().reverse()) {
      for (const c of w.cw) {
        const e = e1Cw(c); if (!e) continue;
        const v = Math.log(e * fZm(w.przed)), p = ost[c.ex];
        if (p && p.t !== w.start && w.start - p.t <= 21 * DZIEN) { const d = v - p.v; sd += d; ss += d * d; n++; }
        ost[c.ex] = { t: w.start, v };
      }
    }
    // wariancja różnicy dwóch treningów = 2σ²; średnia różnic (prawdziwy postęp) odjęta; prior 3% z wagą 10 par
    const s2 = n > 1 ? (ss - sd * sd / n) / (n - 1) / 2 : 0, P = 10;
    return { s: Math.max(0.015, Math.min(0.08, Math.sqrt(((n > 1 ? s2 * (n - 1) : 0) + 0.03 ** 2 * P) / ((n > 1 ? n - 1 : 0) + P)))), n };
  }
  let SZ = null; // liczone raz na odświeżenie widoku
  const sigK = () => SZ || (SZ = sigmaZm());
  function ocenaCw(c, w) {
    const e = e1Cw(c); if (!e) return null;
    const prev = []; let rek = 0, ile = 0;
    for (const x of treningiLista()) {
      if (x.start >= w.start) continue;
      const cc = x.cw.find(y => y.ex === c.ex && e1Cw(y)); if (!cc) continue;
      const ep = e1Cw(cc); rek = Math.max(rek, ep); ile++;
      if (prev.length < 3 && (!prev.length || w.start - x.start <= 42 * DZIEN)) prev.push(ep * fZm(x.przed));
    }
    if (!prev.length) return null;
    const m = prev.length, base = Math.exp(prev.reduce((a, v) => a + Math.log(v), 0) / m), cur = e * fZm(w.przed), s = sigK().s;
    const z = Math.log(cur / base) / (s * Math.sqrt(1 + 1 / m));
    return { e, m, pct: (cur / base - 1) * 100, z, st: z >= 2 ? 2 : z >= 1 ? 1 : z > -1 ? 0 : z > -2 ? -1 : -2, rek: ile >= 3 && e >= rek * 1.01 };
  }
  // cały trening: średnie z ćwiczeń (te same progi – dzień „w formie” podnosi wszystkie ćwiczenia naraz, więc nie dzielę przez √n)
  function ocenaTreningu(w) {
    const l = w.cw.map(c => ({ c, o: ocenaCw(c, w) })).filter(x => x.o); if (!l.length) return null;
    const z = l.reduce((a, x) => a + x.o.z, 0) / l.length;
    return { l, z, st: z >= 2 ? 2 : z >= 1 ? 1 : z > -1 ? 0 : z > -2 ? -1 : -2, rek: l.filter(x => x.o.rek).length };
  }
  const progKl = o => o.rek ? 'rek' : PROG_ST[o.st][0];
  const progTag = o => '<span class="tag prog ' + progKl(o) + '" title="' + (o.rek ? 'Rekord – ' : '') + PROG_ST[o.st][1] + ' (szac. 1RM vs ' + (o.m > 1 ? 'średnia z ' + o.m + ' ostatnich treningów' : 'poprzedni trening') + ')">' + (o.rek ? '★' : PROG_ST[o.st][2]) + ' ' + fmtPr(o.pct) + '</span>';
  function progLinia(o) {
    const nz = PROG_ST[o.st][1];
    return '<p class="last prog-l"><span class="pdot ' + progKl(o) + '"></span><b>' + (o.rek ? '★ Rekord · ' + nz : nz[0].toUpperCase() + nz.slice(1)) + ' ' + fmtPr(o.pct) + '</b> – szac. 1RM ' + fmtN(o.e) + ' kg vs ' + (o.m > 1 ? 'średnia z ' + o.m + ' ostatnich treningów' : 'poprzedni trening') +
      ' (po korekcie o zmęczenie; zmienność dzień do dnia ok. ±' + fmtN(sigK().s * 100) + '%). <button type="button" class="linkbtn" data-a="progInfo">Jak liczę?</button></p>';
  }
  function progTreningHtml(w) {
    const t = ocenaTreningu(w); if (!t) return '';
    return '<div class="stack prog-tr" style="gap:6px"><p class="small"><span class="pdot ' + PROG_ST[t.st][0] + '"></span><b>Progres: ' + PROG_ST[t.st][1] + '</b>' + (t.rek ? ' · ★ ' + t.rek + ' ' + odm(t.rek, 'rekord', 'rekordy', 'rekordów') : '') +
      ' – szac. 1RM względem ostatnich treningów, ' + cwn(t.l.length) + '. <button type="button" class="linkbtn" data-a="progInfo">Jak liczę?</button></p>' +
      '<div class="chips wrap">' + t.l.map(x => '<span class="tag prog ' + progKl(x.o) + '">' + (x.o.rek ? '★ ' : '') + esc(nazwaC(x.c)) + ' ' + fmtPr(x.o.pct) + '</span>').join('') + '</div></div>';
  }
  const SKALA_PROG = () => '<div class="prog-skala">' + [['rek', '★ rekord', 'szac. 1RM o min. 1% wyższy niż kiedykolwiek wcześniej']].concat([2, 1, 0, -1, -2].map(k => [PROG_ST[k][0], PROG_ST[k][2] + ' ' + PROG_ST[k][1], { 2: 'zmiana ≥ 2× zmienność dzień do dnia', 1: '1–2× zmienność – prawdopodobny postęp', 0: 'w granicach zmienności – utrzymujesz siłę', '-1': '1–2× zmienność w dół – zwykle zmęczenie, sen, stres', '-2': '≥ 2× w dół – sprawdź regenerację, rozważ lżejszy tydzień' }[k]])).map(([k, n, o]) => '<div class="li"><span class="tag prog ' + k + '">' + n + '</span><span class="small muted">' + o + '</span></div>').join('') + '</div>';
  function arkuszProg() {
    const { s, n } = sigK();
    sheet('<div class="sh-head"><div><span class="kicker">Trening</span><h2>Jak liczę progres</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<p>Dla każdego ćwiczenia biorę najlepszą serię i liczę z niej szacowany 1RM (ciężar × powtórzenia + RIR). Porównuję go ze <b>średnią z 3 ostatnich treningów</b> z tym ćwiczeniem (z ostatnich 6 tygodni), a nie tylko z poprzednim razem – jeden słabszy dzień mniej zmienia wynik. Oba wyniki koryguję o zmęczenie przed treningiem, jak przy formie.</p>' +
      '<p>Siła waha się z dnia na dzień nawet bez zmiany formy: 1RM o ok. 2–3%, a liczba powtórzeń i ocena RIR jeszcze bardziej. Dlatego zmianę oceniam względem tej zmienności, a nie samym kolorem plus/minus:</p>' + SKALA_PROG() +
      '<p><b>Twoja zmienność dzień do dnia: ±' + fmtN(s * 100) + '%</b> (' + (n ? n + ' ' + odm(n, 'para', 'pary', 'par') + ' kolejnych treningów' : 'jeszcze bez danych') + '). Liczę ją z różnic między kolejnymi treningami z tym samym ćwiczeniem (do 3 tygodni odstępu); przy małej liczbie danych zakładam 3%.</p>' +
      '<p class="small muted">Net progression (▲/▼ przy seriach) dalej porównuje każdą serię z tą samą serią z poprzedniego razu: mocniejszy kolor = zmiana siły serii powyżej 2,5%.</p>' +
      '<ul class="src">' + zrHtml('hopkins00') + zrHtml('grgic20') + zrHtml('halperin22') + '</ul>');
  }
  function wierszSerii(c, s, j, ph) {
    const nr = s.r ? 'R' : c.serie.slice(0, j + 1).filter(x => !x.r && x.st === s.st).length, str = s.st ? (s.st === 'L' ? ', lewa strona' : ', prawa strona') : '';
    return '<div class="set ' + (s.ok ? 'done ' : '') + (s.r ? 'warm' : '') + '" data-k="' + c.k + '" data-j="' + j + '"><button type="button" class="sn' + (s.r ? ' rz' : '') + '" data-a="setR" aria-pressed="' + !!s.r + '" aria-label="' + (s.r ? 'Seria rozgrzewkowa' + str + ' – dotknij, żeby zmienić na roboczą' : 'Seria robocza ' + nr + str + ' – dotknij, żeby oznaczyć jako rozgrzewkową') + '">' + nr + (s.st ? '<small>' + s.st + '</small>' : '') + '</button>' +
      '<input data-in="kg" inputmode="decimal" enterkeyhint="next" autocomplete="off" value="' + fmtIn(s.kg) + '" placeholder="' + fmtIn(ph.kg) + '" aria-label="Ciężar w kg, seria ' + (j + 1) + '">' +
      '<span class="x">×</span>' +
      '<input data-in="p" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="' + (s.p == null ? '' : s.p) + '" placeholder="' + (ph.p == null ? '' : ph.p) + '" aria-label="Powtórzenia, seria ' + (j + 1) + '">' +
      '<select data-in="rir" aria-label="RIR – powtórzenia w zapasie, seria ' + (j + 1) + '"><option value="">RIR</option>' +
      [-1, 0, 1, 2, 3, 4, 5].map(v => '<option value="' + v + '"' + (s.rir === v ? ' selected' : '') + '>' + (v === -1 ? '−1' : v === 5 ? '5+' : v) + '</option>').join('') + '</select>' +
      '<button type="button" class="ok" data-a="setOk" aria-pressed="' + !!s.ok + '" aria-label="Seria ' + (j + 1) + ' zrobiona">' + ICON_OK + '</button>' +
      '<button type="button" class="rm" data-a="setRm" aria-label="Usuń serię ' + (j + 1) + '">×</button></div>';
  }
  function kartaCw(w, c, i) {
    const e = cw(c.ex) || { n: nazwaC(c), m: {}, sp: '' };
    const rb = robocze(c), d = ileS(rb.filter(s => s.ok)), n = ileS(rb), rz = ileS(c.serie.filter(s => s.r)), open = UI.otwarte.has(c.k), np = netProg(c, w.start), og = ocenaCw(c, w);
    let h = '<article class="excard ' + (d === n && n ? 'done ' : '') + (open ? 'open' : '') + '" id="c-' + c.k + '" data-sid="' + c.k + '">' +
      '<header data-a="toggle" data-chwyt data-k="' + c.k + '" role="button" aria-expanded="' + open + '"><div class="nr">' + (i + 1) + '</div><div><h3>' + esc(nzw(e)) + '</h3><div class="sub">' +
      glowne(e, 3).map(m => '<span class="tag r1">' + esc(kr(m.id)) + '</span>').join('') + (c.j ? '<span class="tag">L / P</span>' : '') +
      (og ? progTag(og) : np ? '<span class="tag net" title="Net progression względem poprzedniego razu">Net ' + fmtNet(np.net) + '</span>' : '') +
      '</div></div><div class="cnt">' + fmtN(d) + '/' + fmtN(n) + (rz ? '<small>+' + fmtN(rz) + ' R</small>' : '') + '</div></header>';
    if (open) {
      const pr = ostatnio(c.ex, w.start), ty = typowa(c.ex), A = strony(c)[0];
      h += '<div class="body"><div class="row">' +
        '<button type="button" class="chip' + (c.j ? ' on' : '') + '" data-a="cwJedno" data-k="' + c.k + '" aria-pressed="' + !!c.j + '">Jednostronne (L / P)</button>' +
        '<button type="button" class="chip' + (e.bp ? '' : ' on') + '" data-a="cwPrzerwa" data-k="' + c.k + '" aria-pressed="' + !e.bp + '">Przerwa po serii: ' + (e.bp ? 'wył.' : 'wł.') + '</button></div>';
      if (c.j) h += '<div class="seg full strona" role="group" aria-label="Którą stroną zaczynasz">' + [['L', 'Najpierw lewa'], ['P', 'Najpierw prawa']].map(([v, t]) => '<button type="button" class="' + (A === v ? 'on' : '') + '" data-a="cwStrona" data-k="' + c.k + '" data-v="' + v + '" aria-pressed="' + (A === v) + '">' + t + '</button>').join('') + '</div>';
      if (c.nota) h += '<p class="note">' + esc(c.nota) + '</p>';
      if (c.alt) { const inny = c.alt[0] === c.ex ? c.alt[1] : c.alt[0]; h += '<p class="last">Zmiana co tydzień · <button type="button" class="linkbtn" data-a="altZamien" data-k="' + c.k + '">zamień na: ' + esc(nazwa(inny)) + '</button></p>'; }
      if (ty) h += '<p class="last">Typowo <b>' + fmtN(ty.kg) + ' kg × ' + ty.p + '</b>' + (rz ? ' · rozgrzewka ≈ <b>' + fmtN(Math.round(ty.kg * (S.profil.ustawienia.rozgProc || 80) / 50) / 2) + ' kg</b>' : '') + '</p>';
      h += '<div class="sets"><div class="set head" aria-hidden="true"><span>#</span><span>kg</span><span></span><span>powt.</span><span>RIR</span><span></span><span></span></div>';
      c.serie.forEach((s, j) => { h += wierszSerii(c, s, j, podpowiedz(c, j, pr)); });
      h += '</div>';
      if (np) h += '<p class="last net-l">Net progression <b>' + fmtNet(np.net) + '</b> vs ' + fmtD(pr.w.start) + ': ' + np.l.map(x => '<span class="' + (x.v > 0 ? (x.mocno ? 'up2' : 'up') : x.v < 0 ? (x.mocno ? 'down2' : 'down') : 'same') + '">S' + x.nazwa + ' ' + (x.v > 0 ? '▲' : x.v < 0 ? '▼' : '=') + ' ' + x.co + '</span>').join(' · ') + '</p>';
      if (og) h += progLinia(og);
      h += '<div class="row"><button type="button" class="btn sm" data-a="plusSeria" data-k="' + c.k + '">+ Seria</button><button type="button" class="btn sm" data-a="plusR" data-k="' + c.k + '">+ Rozgrzewkowa</button>' +
        '<button type="button" class="btn sm" data-a="zamien" data-k="' + c.k + '">Zamień ćwiczenie</button>' +
        '<button type="button" class="btn sm" data-a="exInfo" data-id="' + esc(c.ex) + '" data-k="' + c.k + '">Szczegóły</button></div></div>';
    }
    return h + '</article>';
  }
  function rAktywny(w) {
    const ed = !!(S.edycja && S.treningi[S.edycja] === w);
    if (UI.autoOtworz && !UI.otwarte.size) { const nf = w.cw.find(c => !robocze(c).every(x => x.ok)) || w.cw[0]; if (nf) UI.otwarte.add(nf.k); }
    UI.autoOtworz = false;
    const tot = w.cw.reduce((a, c) => a + ileS(robocze(c)), 0), done = w.cw.reduce((a, c) => a + ileS(robocze(c).filter(s => s.ok)), 0);
    let h = '<section class="wk-head"><div class="wk-bar"><div><span class="kicker">' + (ed ? 'Edycja · ' + fmtDL(w.start) : DNI[new Date(w.start).getDay()] + ' · ' + fmtD(w.start)) + '</span><h1>' + esc(w.nazwa) + '</h1></div>' +
      '<div class="wk-clock">' + (ed ? '' : '<div><b data-elapsed>' + fmtDur(Date.now() - w.start) + '</b><span>czas</span></div>') + '<div><b>' + fmtN(done) + '/' + fmtN(tot) + '</b><span>serie</span></div></div></div>' +
      '<div class="progress" aria-hidden="true"><i style="width:' + (tot ? Math.round(done / tot * 100) : 0) + '%"></i></div>' +
      '<div class="chips" id="exchips">' + w.cw.map((c, i) => {
        const rb = robocze(c), d = ileS(rb.filter(s => s.ok)), n = ileS(rb);
        return '<button type="button" class="chip exchip ' + (d === n && n ? 'done ' : '') + (UI.otwarte.has(c.k) ? 'on' : '') + '" data-a="idzDo" data-k="' + c.k + '">' + (i + 1) + '. ' + esc(nazwaC(c)) + ' <small>' + fmtN(d) + '/' + fmtN(n) + '</small></button>';
      }).join('') + '</div></section>';
    h += '<div class="stack" data-sort="trening">' + w.cw.map((c, i) => kartaCw(w, c, i)).join('') + '</div>';
    if (w.cw.length > 1) h += '<p class="small muted">Przytrzymaj nazwę ćwiczenia i przeciągnij, żeby zmienić kolejność.</p>';
    if (!w.cw.length) h += '<div class="empty"><p>Brak ćwiczeń w tym treningu.</p></div>';
    h += '<div class="row"><button type="button" class="btn" data-a="dodajCw">+ Dodaj ćwiczenie</button><span class="grow"></span>' +
      (ed ? '<button type="button" class="btn primary" data-a="koniecEdycji">Zapisz zmiany</button>' : '<button type="button" class="btn primary" data-a="zakoncz">Zakończ trening</button>') + '</div>';
    if (ed) h += '<div class="row"><button type="button" class="btn sm ghost" data-a="ocenyEd">Czas, oceny i notatka: ' + (w.czasMin ? w.czasMin + ' min' : '–') + ' · intensywność ' + (w.srpe ? w.srpe + '/10' : '–') + ' · zmęczenie ' + (w.przed ? w.przed + '/10' : '–') + '</button></div>';
    else h += '<div class="row"><button type="button" class="btn sm ghost" data-a="ocenaPrzed">Zmęczenie przed: ' + (w.przed ? w.przed + '/10' : 'nie podano') + '</button><span class="grow"></span><button type="button" class="btn sm ghost danger" data-a="odrzuc">Odrzuć trening</button></div>';
    V.innerHTML = h;
    const bar = $('#exchips'), on = bar && $('.on', bar); if (on) bar.scrollLeft = on.offsetLeft - bar.clientWidth / 2 + on.clientWidth / 2;
  }
  function przewin(k) { requestAnimationFrame(() => { const el = document.getElementById('c-' + k); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); }
  function znajdzSerie(el) {
    const row = el.closest('.set'), w = obecny(); if (!row || !w) return {};
    const c = w.cw.find(x => x.k === row.dataset.k); if (!c) return {};
    const j = +row.dataset.j; return { w, c, j, s: c.serie[j], row };
  }

  // ==== PRZERWA ============================================================
  const PRZ = { koniec: 0, dl: 0, iv: null, osc: [], wibr: false };
  let AC = null;
  function dzwiek(sek) {
    if (!S.profil.ustawienia.dzwiek) return;
    try {
      AC = AC || new (window.AudioContext || window.webkitAudioContext)();
      if (AC.state === 'suspended') AC.resume();
      PRZ.osc.forEach(o => { try { o.stop(); } catch (e) { } }); PRZ.osc = [];
      const t0 = AC.currentTime + Math.max(0.05, sek);
      [0, 0.22, 0.44].forEach(dt => {
        const o = AC.createOscillator(), g = AC.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, t0 + dt); g.gain.exponentialRampToValueAtTime(0.25, t0 + dt + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + 0.16);
        o.connect(g); g.connect(AC.destination); o.start(t0 + dt); o.stop(t0 + dt + 0.2); PRZ.osc.push(o);
      });
    } catch (e) { }
  }
  const LS_PRZ = 'trening-przerwa';
  function zapiszPrzerwe() { try { localStorage.setItem(LS_PRZ, JSON.stringify({ k: PRZ.koniec, dl: PRZ.dl })); } catch (e) { } }
  function wznowPrzerwe() {
    try {
      const d = JSON.parse(localStorage.getItem(LS_PRZ) || 'null');
      if (d && S.aktywny && d.k > Date.now() - 8000) { PRZ.koniec = d.k; PRZ.dl = d.dl || 120000; pokazPrzerwe(); }
    } catch (e) { }
  }
  function startPrzerwa(sek) {
    sek = sek || S.profil.ustawienia.przerwa || 120;
    PRZ.dl = sek * 1000; PRZ.koniec = Date.now() + PRZ.dl; PRZ.wibr = false;
    dzwiek(sek); zapiszPrzerwe(); pokazPrzerwe();
  }
  function pokazPrzerwe() {
    const bar = $('#restbar');
    bar.className = 'restbar'; bar.hidden = false;
    bar.innerHTML = '<div><div class="lbl">Przerwa</div><div class="t">0:00</div></div><div class="b"><button type="button" data-a="przerwaDod" data-v="-15">−15 s</button><button type="button" data-a="przerwaDod" data-v="15">+15 s</button><button type="button" data-a="przerwaStop">Pomiń</button></div><div class="bar"><i></i></div>';
    clearInterval(PRZ.iv); PRZ.iv = setInterval(tikPrzerwa, 250); tikPrzerwa();
  }
  function tikPrzerwa() {
    const bar = $('#restbar'); if (bar.hidden) return;
    const left = PRZ.koniec - Date.now();
    if (left <= 0) {
      if (!bar.classList.contains('koniec')) {
        bar.classList.add('koniec'); $('.lbl', bar).textContent = 'Koniec przerwy'; $('.t', bar).textContent = 'Czas na serię';
        $('.b', bar).innerHTML = '<button type="button" data-a="przerwaStop">OK</button>';
        try { if (navigator.vibrate) navigator.vibrate([250, 120, 250]); } catch (e) { }
      }
      if (left < -8000) stopPrzerwa();
      return;
    }
    $('.t', bar).textContent = fmtDur(left + 999);
    $('.bar i', bar).style.width = Math.max(0, Math.min(100, left / PRZ.dl * 100)) + '%';
  }
  function stopPrzerwa() {
    clearInterval(PRZ.iv); PRZ.iv = null; $('#restbar').hidden = true;
    PRZ.osc.forEach(o => { try { o.stop(); } catch (e) { } }); PRZ.osc = [];
    try { localStorage.removeItem(LS_PRZ); } catch (e) { }
  }

  // ==== EKRAN (blokada wygaszania w trakcie treningu) ======================
  let WL = null, WL_OK = null, WL_CZEKA = false;
  async function ekranWlacz() {
    if (WL || WL_CZEKA || !S.aktywny || S.profil.ustawienia.ekran === false || !('wakeLock' in navigator) || document.hidden) return;
    WL_CZEKA = true;
    try { WL = await navigator.wakeLock.request('screen'); WL_OK = true; WL.addEventListener('release', () => { WL = null; }); }
    catch (e) { WL = null; WL_OK = false; }
    WL_CZEKA = false;
  }
  function ekranWylacz() { if (WL) { try { WL.release(); } catch (e) { } WL = null; } }
  function opisEkranu() {
    if (!('wakeLock' in navigator)) return 'Ta przeglądarka nie umie blokować wygaszania – na czas treningu ustaw w telefonie dłuższy czas wygaszania ekranu.';
    if (WL_OK === false) return 'Przeglądarka nie pozwoliła tej stronie blokować wygaszania – na czas treningu ustaw w telefonie dłuższy czas wygaszania ekranu.';
    if (WL) return 'Działa – ekran nie zgaśnie, dopóki trwa trening.';
    return 'Włącza się sama po rozpoczęciu treningu i wyłącza po jego zakończeniu.';
  }

  // ==== WYBÓR ĆWICZENIA (picker) ===========================================
  let PK = null;
  function picker(o) { PK = Object.assign({ q: '', kat: 'wszystkie', tytul: 'Wybierz ćwiczenie' }, o); rPicker(); }
  function pickerLista() {
    let sug = '';
    if (PK.wzor && !PK.q && PK.kat === 'wszystkie' && cw(PK.wzor)) {
      const e0 = cw(PK.wzor);
      const sim = wszystkieCw().filter(e => e.id !== PK.wzor).map(e => [e, podobienstwo(e0.m, e.m)]).filter(x => x[1] > 0.3).sort((a, b) => b[1] - a[1]).slice(0, 8);
      if (sim.length) sug = '<div class="grp-title">Podobne do: ' + esc(e0.n) + '</div><div class="list">' + sim.map(([e, s]) => pozycjaCw(e, 'pick', Math.round(s * 100) + '% podobne')).join('') + '</div>';
    }
    if (PK.q.trim()) { const l = wynikiSzukania(PK.q, PK.kat); return l.length ? '<div class="list">' + l.map(e => pozycjaCw(e, 'pick')).join('') + '</div>' : '<div class="empty"><p>Nic nie znaleziono.</p></div>'; }
    return sug + listaPogrupowana(filtrujCw(PK.q, PK.kat), 'pick');
  }
  function rPicker() {
    sheet('<div class="sh-head"><h2>' + esc(PK.tytul) + '</h2><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<div class="search">' + ICON_SZUKAJ + '<input class="inp" type="search" id="pk-q" data-q="pk" placeholder="Szukaj ćwiczenia lub mięśnia…" value="' + esc(PK.q) + '" autocomplete="off"></div>' +
      chipsKat(PK.kat, 'pkKat') + '<div id="pk-list">' + pickerLista() + '</div>' +
      '<button type="button" class="btn block" data-a="noweCw" data-z="picker">+ Dodaj nowe ćwiczenie do bazy</button>');
  }

  // ==== WIDOK: PLAN ========================================================
  function slotWiersz(d, s) {
    const teraz = wybor(s), e = cw(teraz);
    let nm = esc(nazwa(teraz));
    if (s.alt && s.alt.length) nm += '<span class="alt"><span class="tag acc">co tydzień</span><span class="tag">za tydzień: ' + esc(nazwa(teraz === s.ex ? s.alt[0] : s.ex)) + '</span></span>';
    const gl = e ? glowne(e, 3).map(m => kr(m.id)).join(', ') : '';
    return '<button type="button" class="slot" data-a="edSlot" data-d="' + d.id + '" data-s="' + s.id + '" data-sid="' + s.id + '" data-chwyt><span class="x">' + s.serie + '×</span><span class="nm">' + nm +
      '<small>' + esc([s.nota, gl, s.rir != null && s.rir !== (plan().rir != null ? plan().rir : 2) && !/RIR/i.test(s.nota || '') ? 'RIR ' + fmtRir(s.rir) : ''].filter(Boolean).join(' · ')) + '</small></span>' + (rozgSlot(s) ? '<span class="rzt">+' + rozgSlot(s) + ' R</span>' : '') + '<span class="chev" aria-hidden="true">›</span></button>';
  }
  // v1.13 – tryb edycji całego planu: nazwa i dzień tygodnia, serie, RIR i usuwanie od razu w wierszach, bez otwierania dni po kolei
  function slotEdWiersz(d, s) {
    const at = ' data-d="' + d.id + '" data-s="' + s.id + '"', st = (a, v, t, l) => '<button type="button" data-a="' + a + '"' + at + ' data-v="' + v + '" aria-label="' + l + '">' + t + '</button>';
    return '<div class="slot ed" data-sid="' + s.id + '"><span class="uchwyt" data-chwyt title="Przytrzymaj i przeciągnij – także do innego dnia" aria-hidden="true">⠿</span>' +
      '<button type="button" class="nm" data-a="edSlot"' + at + '>' + esc(nazwa(s.ex)) + (s.alt && s.alt.length ? '<small>co tydzień z: ' + esc(nazwa(s.alt[0])) + '</small>' : '') + '</button>' +
      '<button type="button" class="x-usun" data-a="pUsun"' + at + ' aria-label="Usuń z planu: ' + esc(nazwa(s.ex)) + '">×</button>' +
      '<span class="ed-ster"><span class="small muted">Serie</span><span class="stepper sm">' + st('pSerie', -1, '−', 'Mniej serii') + '<b>' + s.serie + '</b>' + st('pSerie', 1, '+', 'Więcej serii') + '</span>' +
      '<span class="small muted">RIR</span><span class="stepper sm">' + st('pRir', -1, '−', 'Bliżej upadku') + '<b>' + fmtRir(rirSlot(s)) + '</b>' + st('pRir', 1, '+', 'Dalej od upadku') + '</span></span></div>';
  }
  function rPlan() {
    const pl = plan(), pln = objPlan(), ed = !!UI.planEd;
    let h = '<section class="hero"><span class="kicker">Twój plan treningowy</span><h1>' + esc(pl.nazwa) + '</h1><div class="meta"><span>' + pl.dni.length + ' ' + odm(pl.dni.length, 'dzień treningowy', 'dni treningowe', 'dni treningowych') + '</span><span>·</span><span>' + ser(pln.serie) + ' / tydzień</span><span>·</span><span>tydzień ' + nrTyg() + ' – wariant ' + wariant() + '</span></div>' +
      (pl.opis ? '<p class="small muted">' + esc(pl.opis) + '</p>' : '') +
      '<div class="row"><button type="button" class="btn sm' + (ed ? ' primary' : '') + '" data-a="planEd">' + (ed ? 'Gotowe' : 'Edytuj cały plan') + '</button><button type="button" class="btn sm" data-a="planyOkno">Zmień plan</button>' + (AI.ok !== false ? '<button type="button" class="btn sm" data-a="aiOkno">Trener AI</button>' : '') + '</div></section>';
    h += tydzienPasek('dzienTyg') + '<p class="small muted">Dotknij dnia tygodnia, żeby zmienić, co wtedy trenujesz.</p>';
    h += '<div class="card"><div class="stack"><b class="small">Poziom zaawansowania</b><div class="seg">' + seg('poziom', [['pocz', 'Początkujący'], ['sred', 'Średni'], ['zaaw', 'Zaawansowany']], S.profil.ustawienia.poziom || 'sred') + '</div><p class="small muted">' + esc(POZ().o) + '</p></div>' +
      '<div class="stack"><b class="small">Serie rozgrzewkowe na ćwiczenie (domyślnie)</b><div class="seg">' + seg('planRozg', [[0, '0'], [1, '1'], [2, '2']], pl.rozg || 0) + '</div><p class="small muted">Do objętości liczą się według szacowanego RIR: w treningu z ciężaru i powtórzeń, w planie – tak jak robiłeś rozgrzewkę w ostatnich treningach tego ćwiczenia. Każde ćwiczenie możesz ustawić osobno.</p></div>' +
      '<div class="stack"><b class="small">Docelowy RIR w seriach roboczych (domyślnie)</b><div class="seg">' + seg('planRir', [[0, '0'], [1, '1'], [2, '2'], [3, '3']], pl.rir != null ? pl.rir : 2) + '</div><p class="small muted">Do liczenia objętości planu z mnożnikiem RIR. W treningu liczy się RIR, który wpiszesz przy serii.</p></div></div>';
    h += prioKarta(pln);
    if (ed) h += '<p class="small muted">Tryb edycji: zmieniasz wszystkie dni naraz. Przytrzymaj ⠿ i przeciągnij ćwiczenie – w obrębie dnia albo do innego dnia. Dotknij nazwy, żeby zmienić ćwiczenie, rozgrzewkę albo notatkę.</p>';
    for (const d of dniPos(pl)) {
      if (ed) {
        h += '<section class="card day ed"><header class="ed-gl"><input class="inp" data-pd="nazwa" data-d="' + d.id + '" value="' + esc(d.nazwa) + '" aria-label="Nazwa dnia" autocomplete="off">' +
          '<select class="inp" data-pd="dzien" data-d="' + d.id + '" aria-label="Dzień tygodnia"><option value="">Bez dnia</option>' + [1, 2, 3, 4, 5, 6, 0].map(k => '<option value="' + k + '"' + (d.dzien === k ? ' selected' : '') + '>' + DNI[k] + '</option>').join('') + '</select></header>' +
          '<div data-sort="plan" data-d="' + d.id + '">' + d.sloty.map(s => slotEdWiersz(d, s)).join('') + '</div>' +
          '<footer class="row"><button type="button" class="btn sm" data-a="dodajSlot" data-d="' + d.id + '">+ Dodaj ćwiczenie</button><span class="grow"></span><span class="small muted">' + ser(sumaSerii(d)) + ' · ok. ' + szacMin(d) + ' min</span></footer></section>';
        continue;
      }
      h += '<section class="card day"><header><div><span class="kicker">' + (d.dzien != null ? DNI[d.dzien] : 'Bez przypisanego dnia') + '</span><h2>' + esc(d.nazwa) + '</h2><span class="small muted">' +
        cwn(d.sloty.length) + ' · ' + ser(sumaSerii(d)) + ' · ok. ' + szacMin(d) + ' min</span></div><div class="row"><button type="button" class="btn sm" data-a="edDzien" data-d="' + d.id + '">Edytuj</button>' +
        '<button type="button" class="btn sm primary" data-a="start" data-d="' + d.id + '">Start</button></div></header>' +
        '<div data-sort="plan" data-d="' + d.id + '">' + d.sloty.map(s => slotWiersz(d, s)).join('') + '</div>' +
        '<footer><button type="button" class="btn sm" data-a="dodajSlot" data-d="' + d.id + '">+ Dodaj ćwiczenie</button></footer></section>';
    }
    if (ed) h += '<button type="button" class="btn primary block" data-a="planEd">Gotowe</button>';
    h += '<div class="row"><button type="button" class="btn" data-a="dodajDzien">+ Dodaj dzień treningowy</button><span class="grow"></span>' +
      (S.profil.plan ? '<button type="button" class="btn ghost sm" data-a="resetPlan">Przywróć plan domyślny</button>' : '') + '</div>';
    h += '<p class="small muted">Dotknij ćwiczenia, żeby zmienić liczbę serii, notatkę albo ustawić zmianę co tydzień (wariant A/B przełącza się sam według numeru tygodnia). Przytrzymaj ćwiczenie i przeciągnij, żeby zmienić kolejność.</p>';
    V.innerHTML = h;
  }

  const trafia = (s, pg) => { const e = cw(wybor(s)); return !!e && Object.keys(e.m).some(id => e.m[id] >= 1 && A.M[id] && A.M[id].pg === pg); };
  function prioKarta(pln) {
    const pr = S.profil.ustawienia.priorytety || [], pl = plan();
    let h = '<div class="card"><div class="sect-title"><h3>Priorytet treningowy</h3><button type="button" class="linkbtn" data-a="prioOkno">' + (pr.length ? 'zmień' : 'wybierz') + '</button></div>';
    if (!pr.length) return h + '<p class="small muted">Wybierz 1–3 partie, które chcesz rozwijać najbardziej. Sprawdzę, czy dostają dość serii i czy trenujesz je na początku treningu, kiedy jesteś najmniej zmęczony.</p></div>';
    return h + '<div class="list">' + pr.map(pg => {
      const v = pln.pg[pg] || 0, z = strefa(v), dni = pl.dni.filter(d => d.sloty.some(s => trafia(s, pg))), pierw = dni.filter(d => d.sloty.slice(0, 2).some(s => trafia(s, pg)));
      return '<div class="li"><span class="nm">' + esc(pg) + '<small>' + fmtN(v) + ' serii / tydz. – ' + (z ? z[2] : 'brak') + ' · na początku treningu w ' + pierw.length + ' z ' + dni.length + ' dni</small></span><span class="zdot" style="background:' + (z ? z[1] : 'var(--m0)') + '"></span></div>';
    }).join('') + '</div><button type="button" class="btn sm" data-a="prioKolejnosc">Przesuń ćwiczenia priorytetowe na początek dni</button>' +
      '<p class="small muted">Ćwiczenia robione później trenujesz bardziej zmęczony (słabsza rekrutacja jednostek motorycznych), dlatego priorytet idzie na początek. Dla priorytetu możesz dołożyć serie powyżej 10 – przyrost dalej rośnie, choć mniej na każdą serię.</p></div>';
  }
  function arkuszPriorytety() {
    const pr = S.profil.ustawienia.priorytety || [];
    sheet('<div class="sh-head"><div><span class="kicker">Priorytet treningowy</span><h2>Wybierz do 3 partii</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      A.GRUPY.map(g => '<div class="grp-title">' + g.n + '</div><div class="chips wrap">' + [...new Set(A.MIESNIE.filter(m => m.g === g.id).map(m => m.pg))].map(pg => '<button type="button" class="chip' + (pr.includes(pg) ? ' on' : '') + '" data-a="prioTog" data-v="' + esc(pg) + '">' + esc(pg) + '</button>').join('') + '</div>').join('') +
      '<button type="button" class="btn primary block" data-a="zamknij">Gotowe</button>');
  }
  function trendHtml(hist) {
    const pk = hist.filter(x => x.t >= Date.now() - 56 * DZIEN);
    if (pk.length < 3 || pk[0].t - pk[pk.length - 1].t < 10 * DZIEN) return '<p class="small muted">Tempo progresji pokażę po min. 3 treningach z tym ćwiczeniem w ciągu ok. 2 tygodni.</p>';
    const xs = pk.map(x => x.t / DZIEN), ys = pk.map(x => x.e1 * fZm(x.z)), n = xs.length, mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
    let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
    const pct = sxx ? sxy / sxx * 7 / my * 100 : 0, [lo, hi] = POZ().prog;
    const oc = pct > hi ? 'szybciej niż typowo – super, pilnuj techniki' : pct >= lo ? 'w normie dla Twojego poziomu' : pct > 0 ? 'wolniej niż typowo – sprawdź sen, jedzenie i objętość albo zmień zakres powtórzeń' : 'brak postępu – zmień bodziec (ciężar, zakres, objętość) albo zrób lżejszy tydzień';
    const kl = pct > hi ? 'p2' : pct >= lo ? 'p1' : pct > 0 ? 'p0' : pct > -lo ? 'm1' : 'm2';
    return '<p class="small"><span class="pdot ' + kl + '"></span><b>Tempo:</b> ' + (pct >= 0 ? '+' : '') + fmtN(pct) + '% szac. 1RM na tydzień (ostatnie 8 tyg., skorygowane o zmęczenie przed treningiem). Orientacyjnie dla poziomu „' + POZ().n + '”: ' + String(lo).replace('.', ',') + '–' + String(hi).replace('.', ',') + '% – ' + oc + '.</p>';
  }

  // ==== WIDOK: ANATOMIA ====================================================
  const regenOn = () => S.profil.ustawienia.regen !== false;
  const AN = { tryb: 'plan', widok: 'oba', warstwa: 's', wyb: null, rozw: {} };
  function daneAnat() {
    return { plan: objPlan(), tydzien: objOkres(startTyg(), Infinity), d7: objOkres(Date.now() - 7 * DZIEN, Infinity), regen: regenOn() ? objRegen() : nowyAcc() };
  }
  function rAnatomia() {
    const D = daneAnat();
    if (AN.tryb === 'regen' && !regenOn()) AN.tryb = 'plan';
    const akt = D[AN.tryb === 'regen' ? 'regen' : AN.tryb];
    const kol = id => AN.tryb === 'regen' ? kolorSerii((akt.m[id] || 0) * 2.5) : (ntM(id) && (akt.m[id] || 0) < strefy()[1][0] ? null : kolorStrefy(akt.m[id] || 0));
    const tytul = id => { const v = akt.m[id] || 0, z = strefa(v); return A.M[id].n + ' – ' + (AN.tryb === 'regen' ? regenOpis(akt.m[id]) : fmtN(v) + ' serii' + (z ? ' (' + z[2] + ')' : '')); };
    const fig = w => '<figure>' + A.svg(w, { kolor: kol, warstwa: AN.warstwa, wybrany: AN.wyb, klasa: 'klik', tytul }) + '<figcaption>' + (w === 'przod' ? 'Przód' : 'Tył') + '</figcaption></figure>';
    const opisTrybu = { plan: 'Serie tygodniowo wynikające z Twojego planu.', tydzien: 'Serie zrobione od poniedziałku.', d7: 'Serie zrobione w ostatnich 7 dniach.', regen: 'Zmęczenie mięśni z ostatnich dni (zanika z czasem).' };
    let h = '<section class="hero"><span class="kicker">Mapa mięśni</span><h1>Anatomia</h1><div class="meta"><span>' + opisTrybu[AN.tryb] + '</span></div></section>';
    h += '<div class="an-ctrl"><div class="seg full">' + seg('anTryb', [['plan', 'Plan'], ['tydzien', 'Ten tydzień'], ['d7', '7 dni']].concat(regenOn() ? [['regen', 'Regeneracja']] : []), AN.tryb) + '</div>' +
      '<div class="row between"><div class="seg">' + seg('anWidok', [['oba', 'Oba'], ['przod', 'Przód'], ['tyl', 'Tył'], ['3d', '3D']], AN.widok) + '</div>' +
      '<div class="seg">' + seg('anWarstwa', [['s', 'Powierzchowne'], ['d', 'Głębokie']], AN.warstwa) + '</div></div></div>';
    h += AN.widok === '3d' ? '<section class="m3d"><div id="m3d"></div><div class="row center"><button type="button" class="btn sm" data-a="m3dKrok" data-v="-0.5236" aria-label="Obróć w lewo">◀</button><button type="button" class="btn sm" data-a="m3dObr" data-v="0">Przód</button><button type="button" class="btn sm" data-a="m3dObr" data-v="1.5708">Bok</button><button type="button" class="btn sm" data-a="m3dObr" data-v="3.1416">Tył</button><button type="button" class="btn sm" data-a="m3dKrok" data-v="0.5236" aria-label="Obróć w prawo">▶</button></div><p class="small muted">Ta sama mapa mięśni co w 2D, nałożona na sylwetkę 3D (barki lekko poszerzone). Obracaj: przeciągnij myszą lub palcem, przyciski ◀ ▶ albo klawisze ← → (po kliknięciu w model). Kliknij lub dotknij mięśnia, żeby zobaczyć kartę.</p></section>' :
      '<section class="figs ' + (AN.widok === 'oba' ? '' : 'one') + '" data-anat="wyb">' + (AN.widok !== 'tyl' ? fig('przod') : '') + (AN.widok !== 'przod' ? fig('tyl') : '') + '</section>';
    h += AN.tryb === 'regen' ? '<div class="legend"><div class="grad" style="background:' + GRAD + '"></div><div class="ticks"><span>wypoczęty</span><span>zmęczony</span></div></div>' :
      '<div class="legend">' + legStref() + '<p class="small muted">Serie efektywne tygodniowo na mięsień (mnożnik RIR i rozłożenie na dni – Historia → Ustawienia). ' + esc(BAD.obj.krotko || '') + ' <button type="button" class="linkbtn" data-a="strefyInfo">Skąd te liczby?</button></p>' + SUBIEKT + '</div>';
    h += '<div id="mdet">' + (AN.wyb ? kartaMiesnia(AN.wyb, D) : '<p class="small muted">Dotknij mięśnia, aby zobaczyć ile serii dostaje i które ćwiczenia go trenują.' +
      (AN.warstwa === 's' ? ' Mięśnie głębokie (stożek rotatorów, równoległoboczne, dźwigacz łopatki, piersiowy mniejszy, kruczo-ramienny, odwracacz, czworoboczny lędźwi, poprzeczny brzucha, obszerny pośredni) pokaże przełącznik „Głębokie”.' : '') + ' Przy mięśniach głębokich są wyniki badań: jak mocno pracują w ćwiczeniach wielostawowych, kiedy dochodzą do upadku i jak je trenować.' + '</p>') + '</div>';
    h += tabelaPartii(D);
    V.innerHTML = h;
    if (AN.widok === '3d' && window.Model3D) Model3D.mount($('#m3d'), { kolor: kol, wybrany: AN.wyb, warstwa: AN.warstwa, onHover: (id, x, y) => id ? tip(tytul(id), x, y) : tip(), onPick: id => { AN.wyb = AN.wyb === id ? null : id; render(); const d = $('#mdet'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } });
  }
  function kartaMiesnia(id, D) {
    const m = A.M[id]; if (!m) return '';
    const wPlanie = [];
    for (const d of dniPos(plan())) for (const s of d.sloty) { const ex = wybor(s), e = cw(ex), w = e && e.m[id]; if (w) wPlanie.push({ d, s, ex, w }); }
    const top = filtrujCw('', 'wszystkie', id).filter(e => e.m[id] >= 0.5).slice(0, 8);
    const g = A.GRUPY.find(x => x.id === m.g);
    return '<section class="card mdet"><div class="card-head"><div><span class="kicker">' + esc(g ? g.n : '') + ' · ' + esc(m.pg) + (m.gl ? ' · głęboki' : '') + '</span><h2>' + esc(m.n) + '</h2><p class="lat">' + esc(m.l) + '</p></div>' +
      '<button type="button" class="x-close" data-a="anWyb" data-v="" aria-label="Zamknij szczegóły">×</button></div>' +
      (m.o ? '<p class="small">' + esc(m.o) + '</p>' : '') +
      '<div class="kv">' + stat(fmtN(D.plan.m[id] || 0), 'serii efekt. / tydz. (plan)') + stat(((D.plan.f && D.plan.f.m[id]) || 0) + '×', 'na tydzień w planie') + stat(fmtN(D.tydzien.m[id] || 0), 'w tym tygodniu') + stat(fmtN(D.d7.m[id] || 0), 'ostatnie 7 dni') + (regenOn() ? stat(regenOpis(D.regen.m[id]), 'regeneracja') : '') + '</div>' + (ntM(id) && (D.plan.m[id] || 0) < strefy()[1][0] ? '<p class="small"><b>Nie wymaga osobnego treningu:</b> ' + esc(window.MIESNIE_INFO[id].nt) + '</p>' : strefaHtml(D.plan.m[id] || 0) + czestHtml((D.plan.f && D.plan.f.m[id]) || 0, D.plan.m[id] || 0)) + infoMiesniaHtml(id) + badaniaHtml(id) +
      '<div class="stack"><h3>W Twoim planie</h3>' + (wPlanie.length ? '<div class="list">' + wPlanie.map(x => { const e = cw(x.ex), k = kredyt(e, id, x.w), z = kredytZ(e, id), nr = rozgSlot(x.s), r = rirSlot(x.s);
          return '<div class="li"><span class="nm">' + esc(nazwa(x.ex)) + '<small>' + (x.d.dzien != null ? DNI[x.d.dzien] + ' · ' : '') + esc(x.d.nazwa) + ' · ' + x.s.serie + ' ser.' + (nr ? ' + ' + nr + ' R' : '') + ' · RIR ' + r + ' · ' + rola(x.w) + ' ×' + (k === 0.25 ? '¼' : k === 0.5 ? '½' : fmtN(k)) + (z ? ' (' + z.z + ')' : '') + '</small></span><b class="num">' + fmtN(k * efSlotu(x.s, +x.s.serie || 0, x.ex)) + '</b></div>'; }).join('') + '</div><p class="small muted">Seria × wkład (główny 1, pomocniczy ½, stabilizujący ¼, wyjątki z badań) × mnożnik RIR; seria R wg ustawienia rozgrzewki. Powyżej ok. 6 serii mięśnia w jednej sesji każda kolejna liczy się słabiej.</p>'
        : '<p class="small muted">Żadne ćwiczenie z planu nie trenuje tego mięśnia.</p>') + '</div>' +
      '<div class="stack"><div class="sect-title"><h3>Ćwiczenia na ten mięsień</h3><button type="button" class="linkbtn" data-a="cwDlaMiesnia" data-v="' + id + '">Wszystkie</button></div>' +
      (top.length ? '<div class="list">' + top.map(e => pozycjaCw(e, 'exInfo', rola(e.m[id]))).join('') + '</div>' : '<p class="small muted">Brak ćwiczeń, w których to mięsień główny lub pomocniczy.</p>') + '</div></section>';
  }
  function tabelaPartii(D) {
    const dot = v => '<span class="dot" style="background:' + (kolorStrefy(v) || 'var(--m0)') + '"></span>';
    let h = '<section class="card"><div class="sect-title"><h3>Podział na partie</h3><span class="small muted">serie efektywne / tydz.</span></div><div class="tbl-wrap"><table class="parts"><thead><tr><th>Partia</th><th>Plan</th><th>Ten tydz.</th><th>7 dni</th></tr></thead><tbody>';
    for (const g of A.GRUPY) {
      const ms = A.MIESNIE.filter(m => m.g === g.id);
      const pgs = [...new Set(ms.map(m => m.pg))];
      h += '<tr class="g" data-a="anRozw" data-v="' + g.id + '"><td>' + dot(D.plan.g[g.id]) + g.n + ' <span class="small muted">' + (AN.rozw[g.id] ? '▾' : '▸') + '</span></td><td>' + fmtN(D.plan.g[g.id] || 0) + czT(D.plan.f.g[g.id]) + '</td><td>' + fmtN(D.tydzien.g[g.id] || 0) + '</td><td>' + fmtN(D.d7.g[g.id] || 0) + '</td></tr>';
      for (const pg of pgs) {
        if (pgs.length > 1 || AN.rozw[g.id]) h += '<tr class="pg"><td>' + dot(D.plan.pg[pg]) + esc(pg) + '</td><td>' + fmtN(D.plan.pg[pg] || 0) + czT(D.plan.f.pg[pg]) + '</td><td>' + fmtN(D.tydzien.pg[pg] || 0) + '</td><td>' + fmtN(D.d7.pg[pg] || 0) + '</td></tr>';
        if (AN.rozw[g.id]) for (const m of ms.filter(x => x.pg === pg))
          h += '<tr class="mm" data-a="anWyb" data-v="' + m.id + '"><td>' + esc(m.n) + '</td><td>' + fmtN(D.plan.m[m.id] || 0) + czT(D.plan.f.m[m.id]) + '</td><td>' + fmtN(D.tydzien.m[m.id] || 0) + '</td><td>' + fmtN(D.d7.m[m.id] || 0) + '</td></tr>';
      }
    }
    h += '</tbody></table></div><p class="small muted">Seria liczy się w całości dla mięśnia głównego, w ½ dla pomocniczego i w ¼ dla stabilizującego. Dla partii liczy się najwyższa waga w danej serii. Kolor kropki to strefa z planu (poziom: ' + POZ().n + '): ' + strefy().map(z => z[3] + ' ' + z[2]).join(', ') + '. Liczba z „×” to ile razy w tygodniu partia dostaje min. 1 serię efektywną (przy tej samej objętości częstotliwość nie zmienia przyrostu). Dotknij partii, aby rozwinąć listę mięśni.</p></section>';
    return h;
  }

  // ==== WIDOK: ĆWICZENIA ===================================================
  const CWF = { q: '', kat: 'wszystkie', miesien: null };
  function cwListaHtml() {
    const l = filtrujCw(CWF.q, CWF.kat, CWF.miesien);
    if (CWF.miesien) return l.length ? '<div class="list">' + l.map(e => pozycjaCw(e, 'exInfo', rola(e.m[CWF.miesien]))).join('') + '</div>' : '<div class="empty"><p>Nic nie znaleziono.</p></div>';
    if (CWF.q.trim()) { const w = wynikiSzukania(CWF.q, CWF.kat); return w.length ? '<div class="list">' + w.map(e => pozycjaCw(e, 'exInfo')).join('') + '</div>' : '<div class="empty"><p>Nic nie znaleziono.</p></div>'; }
    return listaPogrupowana(l, 'exInfo');
  }
  function rCwiczenia() {
    const wsz = wszystkieCw();
    let h = '<section class="hero"><span class="kicker">Baza ćwiczeń</span><h1>Ćwiczenia</h1><div class="meta"><span>' + cwn(wsz.length) + '</span><span>·</span><span>' +
      wsz.filter(e => e.moje).length + ' z Twojego planu</span>' + (Object.keys(S.profil.wlasne).length ? '<span>·</span><span>' + Object.keys(S.profil.wlasne).length + ' dodanych przez Ciebie</span>' : '') + '</div></section>';
    h += '<div class="row"><div class="search grow">' + ICON_SZUKAJ + '<input class="inp" type="search" id="cw-q" data-q="cw" placeholder="Szukaj ćwiczenia lub mięśnia…" value="' + esc(CWF.q) + '" autocomplete="off"></div>' +
      '<button type="button" class="btn primary" data-a="noweCw">+ Nowe</button></div>';
    h += chipsKat(CWF.kat, 'cwKat');
    if (CWF.miesien && A.M[CWF.miesien]) h += '<div class="row"><span class="tag acc">Mięsień: ' + esc(A.M[CWF.miesien].n) + '</span><button type="button" class="linkbtn" data-a="cwMiesienX">wyczyść</button></div>';
    h += '<div class="card" id="cw-list">' + cwListaHtml() + '</div>';
    V.innerHTML = h;
  }

  // ==== EDYTOR ĆWICZENIA ===================================================
  let ED = null;
  function edytor(id, powrot) {
    const e = id ? cw(id) : null;
    ED = e ? klon({ id: e.id, n: e.n, kat: e.kat, sp: e.sp, j: e.j ? 1 : 0, o: e.o || '', m: e.m, moje: e.moje, wlasne: e.wlasne }) : { id: null, n: '', kat: 'klatka', sp: 'maszyna', j: 0, o: '', m: {} };
    ED.warstwa = 's'; ED.powrot = powrot || null;
    sheet('<div class="sh-head"><h2>' + (id ? 'Edytuj ćwiczenie' : 'Nowe ćwiczenie') + '</h2><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<label class="fld" for="ed-n">Nazwa</label><input class="inp" id="ed-n" data-ed="n" value="' + esc(ED.n) + '" placeholder="np. Wyciskanie na skosie w Smithcie" autocomplete="off">' +
      '<div class="row"><label class="fld grow">Kategoria<select class="inp" id="ed-kat" data-ed="kat">' + C.KATEGORIE.map(k => '<option value="' + k.id + '"' + (ED.kat === k.id ? ' selected' : '') + '>' + (k.g === 'rece' ? 'Ręce – ' : k.g === 'nogi' ? 'Nogi – ' : '') + k.n + '</option>').join('') + '</select></label>' +
      '<label class="fld grow">Sprzęt<select class="inp" id="ed-sp" data-ed="sp">' + C.SPRZET.map(s => '<option' + (ED.sp === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></label></div>' +
      '<label class="check"><input type="checkbox" id="ed-j" data-ed="j"' + (ED.j ? ' checked' : '') + '> Jednostronne (jednorącz / jednonóż)</label>' +
      '<label class="fld">Opis / wskazówki<textarea class="inp" id="ed-o" data-ed="o" rows="2">' + esc(ED.o) + '</textarea></label>' +
      '<div class="stack"><div class="sect-title"><h3>Pracujące mięśnie</h3><div class="seg">' + seg('edWarstwa', [['s', 'Pow.'], ['d', 'Głęb.']], ED.warstwa) + '</div></div>' +
      '<p class="small muted">Dotykaj mięśni na sylwetce: 1× główny, 2× pomocniczy, 3× stabilizujący, 4× usuń. Możesz też wybrać z listy.</p><div id="ed-m">' + edMiesnie() + '</div></div>' +
      '<div class="row"><button type="button" class="btn ghost" data-a="zamknij">Anuluj</button><span class="grow"></span><button type="button" class="btn primary" data-a="edZapisz">Zapisz ćwiczenie</button></div>');
  }
  function edMiesnie() {
    const ids = Object.keys(ED.m).sort((a, b) => ED.m[b] - ED.m[a]);
    let h = miniAnat(ED.m, { klik: true, warstwa: ED.warstwa }) + legRol;
    h += ids.length ? '<div class="list">' + ids.map(id => '<div class="li"><span class="nm">' + esc(A.M[id] ? A.M[id].n : id) + '</span><select class="inp" style="width:auto;min-height:36px" data-edm="' + id + '" aria-label="Rola mięśnia">' +
      [[1, 'główny'], [0.5, 'pomocniczy'], [0.25, 'stabilizujący'], [0, 'usuń']].map(([v, t]) => '<option value="' + v + '"' + (ED.m[id] === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>').join('') + '</div>'
      : '<p class="small muted">Nie wybrano jeszcze mięśni.</p>';
    h += '<select class="inp" data-edadd aria-label="Dodaj mięsień z listy"><option value="">+ Dodaj mięsień z listy…</option>' +
      A.GRUPY.map(g => '<optgroup label="' + g.n + '">' + A.MIESNIE.filter(m => m.g === g.id && !ED.m[m.id]).map(m => '<option value="' + m.id + '">' + esc(m.n) + '</option>').join('') + '</optgroup>').join('') + '</select>';
    return h;
  }
  function edOdswiez() { const el = $('#ed-m'); if (el) el.innerHTML = edMiesnie(); }
  function edZapisz() {
    const n = (ED.n || '').trim();
    if (!n) { toast('Podaj nazwę ćwiczenia'); const i = $('#ed-n'); if (i) i.focus(); return; }
    if (!Object.keys(ED.m).length) { toast('Zaznacz co najmniej jeden mięsień'); return; }
    const dane = { n, kat: ED.kat, sp: ED.sp, j: ED.j ? 1 : 0, o: ED.o || '', m: ED.m };
    let id = ED.id;
    if (id && BAZA_MAP[id] && !S.profil.wlasne[id]) S.profil.nadpisania[id] = Object.assign({}, S.profil.nadpisania[id], dane);
    else if (id && S.profil.wlasne[id]) S.profil.wlasne[id] = Object.assign({ id, wlasne: 1 }, S.profil.wlasne[id], dane);
    else { id = 'w_' + uid(); S.profil.wlasne[id] = Object.assign({ id, wlasne: 1 }, dane); }
    zmienProfil();
    const powrot = ED.powrot; ED = null;
    toast('Zapisano ćwiczenie');
    if (powrot) { zamknij(); powrot(id); } else { render(); arkuszCw(id); }
  }

  // ==== WIDOK: HISTORIA ====================================================
  function wierszTreningu(w) {
    const d = new Date(w.start), serie = w.cw.reduce((a, c) => a + ileS(c.serie.filter(s => s.ok && !s.r)), 0), fo = forma(w), nt = netTreningu(w), ot = ocenaTreningu(w);
    const bits = [DNI[d.getDay()], (w.czasMin ? w.czasMin + ' min' : null), ser(serie), (w.srpe ? 'intensywność ' + w.srpe + '/10' : null), (w.przed ? 'zmęczenie ' + w.przed + '/10' : null), (fo ? 'forma ' + fmtPr(fo.k) : null), (nt ? 'net ' + fmtNet(nt.net) : null)].filter(Boolean);
    return '<div class="wkline"><button type="button" class="wkrow" data-a="pokazTrening" data-id="' + esc(w.id) + '"><span class="dt"><b>' + d.getDate() + '</b><span>' + MIES[d.getMonth()] + '</span></span><span class="nm">' + (ot ? '<span class="pdot ' + PROG_ST[ot.st][0] + '" title="Progres: ' + PROG_ST[ot.st][1] + '"></span>' : '') + esc(w.nazwa) + (ot && ot.rek ? ' <span class="rek-z" title="Rekordy">★' + (ot.rek > 1 ? ot.rek : '') + '</span>' : '') + '<small>' + esc(bits.join(' · ')) + '</small></span><span class="muted" aria-hidden="true">›</span></button>' +
      '<button type="button" class="btn sm ghost" data-a="edTrening" data-id="' + esc(w.id) + '" aria-label="Edytuj trening ' + esc(w.nazwa) + ', ' + fmtD(w.start) + '">Edytuj</button></div>';
  }
  function listaMiesiecy(l) {
    const mies = w => { const k = new Date(w.start).toLocaleDateString('pl-PL', { month: 'long', year: 'numeric' }); return k[0].toUpperCase() + k.slice(1); }, ile = {};
    l.forEach(w => { ile[mies(w)] = (ile[mies(w)] || 0) + 1; });
    let h = '', k0 = '';
    for (const w of l) { const k = mies(w); if (k !== k0) { h += '<h4 class="mies">' + esc(k) + ' <small>' + ile[k] + '</small></h4>'; k0 = k; } h += wierszTreningu(w); }
    return h;
  }
  function arkuszHistoria() {
    const l = treningiLista();
    sheet('<div class="sh-head"><div><span class="kicker">' + l.length + ' ' + odm(l.length, 'trening', 'treningi', 'treningów') + '</span><h2>Cała historia</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<p class="small muted">Dotknij treningu, żeby zobaczyć szczegóły, albo „Edytuj”, żeby poprawić serie, ćwiczenia, czas, oceny i notatkę.</p><div>' + listaMiesiecy(l) + '</div>');
  }
  function wykres(lista) {
    const Wd = 340, Hd = 150, pl = 6, pr = 6, pt = 18, pb = 24, n = 8, t0 = startTyg();
    const tyg = [];
    for (let k = n - 1; k >= 0; k--) {
      const od = t0 - k * 7 * DZIEN, doT = od + 7 * DZIEN, ws = lista.filter(w => w.start >= od && w.start < doT);
      tyg.push({ od, obc: ws.reduce((a, w) => a + (w.srpe || 0) * (w.czasMin || 0), 0), n: ws.length });
    }
    const max = Math.max(1, ...tyg.map(t => t.obc)), bw = (Wd - pl - pr) / n;
    if (!tyg.some(t => t.obc)) return '<div class="empty"><p class="small">Brak danych. Po treningu oceń intensywność (sRPE) – wykres pokaże obciążenie z 8 tygodni.</p></div>';
    let s = '<svg viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="Obciążenie w ostatnich 8 tygodniach"><line x1="' + pl + '" x2="' + (Wd - pr) + '" y1="' + (Hd - pb) + '" y2="' + (Hd - pb) + '"/>';
    tyg.forEach((t, i) => {
      const h = (Hd - pt - pb) * t.obc / max, x = pl + i * bw + bw * 0.18, w = bw * 0.64, y = Hd - pb - h, d = new Date(t.od);
      if (t.obc) s += '<rect class="bar ' + (i === n - 1 ? 'cur' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="3"/><text class="v" x="' + (x + w / 2).toFixed(1) + '" y="' + (y - 4).toFixed(1) + '" text-anchor="middle">' + Math.round(t.obc) + '</text>';
      s += '<text x="' + (x + w / 2).toFixed(1) + '" y="' + (Hd - pb + 14) + '" text-anchor="middle">' + d.getDate() + '.' + pad2(d.getMonth() + 1) + '</text>';
    });
    return s + '</svg>';
  }
  function rokKarta(rok) {
    const ile = {}, nazwy = {};
    for (const w of treningiLista()) {
      const d = new Date(w.start); if (d.getFullYear() !== rok) continue;
      const k = d.toDateString(); ile[k] = (ile[k] || 0) + 1; nazwy[k] = (nazwy[k] ? nazwy[k] + ', ' : '') + w.nazwa;
    }
    const s0 = new Date(startTyg(new Date(rok, 0, 1).getTime())), dzis = new Date(); dzis.setHours(0, 0, 0, 0);
    const c = 10, g = 2, L = 20, T = 14, tygZ = new Set();
    let svg = '', col = 0, n = 0;
    for (let i = 0; i < 380; i++) {
      const d = new Date(s0.getFullYear(), s0.getMonth(), s0.getDate() + i);
      if (d.getFullYear() > rok && d.getDay() === 1) break;
      col = Math.floor(i / 7);
      if (d.getFullYear() !== rok) continue;
      const r = (d.getDay() + 6) % 7, x = L + col * (c + g), y = T + r * (c + g), k = d.toDateString(), v = ile[k] || 0;
      if (d.getDate() === 1) svg += '<text x="' + x + '" y="9">' + MIES[d.getMonth()] + '</text>';
      if (v) { n += v; tygZ.add(col); }
      svg += '<rect x="' + x + '" y="' + y + '" width="' + c + '" height="' + c + '" rx="2" class="' + (v > 1 ? 't2' : v ? 't1' : d > dzis ? 'fut' : 'e0') + (d.getTime() === dzis.getTime() ? ' dzis' : '') + '"><title>' + d.getDate() + ' ' + MIES[d.getMonth()] + ' – ' + (v ? esc(nazwy[k]) : 'bez treningu') + '</title></rect>';
    }
    let maks = 0, bieg = 0;
    for (let k = 0; k <= col; k++) { bieg = tygZ.has(k) ? bieg + 1 : 0; maks = Math.max(maks, bieg); }
    const dniL = [[0, 'Pn'], [2, 'Śr'], [4, 'Pt'], [6, 'Nd']].map(([r, t]) => '<text x="0" y="' + (T + r * (c + g) + 8) + '">' + t + '</text>').join('');
    const W = L + (col + 1) * (c + g), H = T + 7 * (c + g), teraz = new Date().getFullYear();
    return '<div class="card"><div class="sect-title"><h3>Rok ' + rok + '</h3><div class="row"><button type="button" class="btn sm ghost" data-a="rok" data-v="-1" aria-label="Poprzedni rok">‹</button><button type="button" class="btn sm ghost" data-a="rok" data-v="1" aria-label="Następny rok"' + (rok >= teraz ? ' disabled' : '') + '>›</button></div></div>' +
      '<div class="yr-wrap"><svg class="yr" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Treningi w roku ' + rok + ': ' + n + '">' + dniL + svg + '</svg></div>' +
      '<p class="small muted">' + n + ' ' + odm(n, 'trening', 'treningi', 'treningów') + ' · ' + tygZ.size + ' ' + odm(tygZ.size, 'tydzień', 'tygodnie', 'tygodni') + ' z treningiem · najdłuższa seria: ' + maks + ' tyg. Niebieski = dzień z treningiem (ciemniejszy = 2 treningi), szary = bez treningu.</p></div>';
  }
  // ==== SIŁA: porównanie Twoich ćwiczeń między sobą =======================
  // Proporcje między ćwiczeniami biorę z norm Strength Level dla poziomu z ustawień (początkujący = próg „nowicjusz”,
  // średni = „średni”, zaawansowany = „zaawansowany”). M = średnia geometryczna (1RM ÷ norma) z Twoich ćwiczeń,
  // odchylenie ćwiczenia = 1RM ÷ (M × norma) − 1 – masa ciała nie jest potrzebna, liczy się tylko proporcja między ćwiczeniami.
  // Ciężar na stronę (ćwiczenie jednostronne) ×2, gdy norma dotyczy obu stron (n.j = norma na jedną stronę).
  function silaKarta() {
    const u = S.profil.ustawienia, N = BAD.normy || {}, kob = u.plec === 'k', poz = u.poziom || 'sred';
    const stN = n => kob ? (n.k || n.m.map(x => x * (/przysiad|martwy|nóg|wspięcia/.test(n.n) ? 0.75 : 0.6))) : n.m;
    const wz = n => { const [i, a] = stN(n); return poz === 'pocz' ? 0.76 * i : poz === 'zaaw' ? a : i; };
    const mnoz = (id, c) => N[id].x || ((c && (c.j || c.serie.some(x => x.st))) || (cw(id) || {}).j ? (N[id].j ? 1 : 2) : 1);
    const naj = {};
    for (const w of treningiLista()) {
      if (Date.now() - w.start > 84 * DZIEN) break;
      for (const c of w.cw) { if (!N[c.ex]) continue; const e = e1Cw(c) * mnoz(c.ex, c); if (e > (naj[c.ex] || 0)) naj[c.ex] = e; }
    }
    let h = '<div class="card"><div class="sect-title"><h3>Siła – porównanie ćwiczeń</h3><span class="small muted">szac. 1RM, 12 tyg.</span></div>' +
      '<p class="small">Poziom: <b>' + esc(POZ().n) + '</b> (Twoje ustawienie) <button type="button" class="linkbtn" data-a="ustOkno">zmień</button></p>';
    const ids = Object.keys(naj);
    if (!ids.length) return h + '<p class="small muted">Brak ćwiczeń do porównania z ostatnich 12 tygodni. Porównuję: ' + esc([...new Set(Object.values(N).map(n => n.n))].join(', ')) + '.</p></div>';
    const M = Math.exp(ids.reduce((a, id) => a + Math.log(naj[id] / wz(N[id])), 0) / ids.length), r25 = v => Math.round(v / 2.5) * 2.5, pr0 = v => fmtPr(Math.round(v * 100));
    const po = {}; // jedno ćwiczenie na normę, zrobione mają pierwszeństwo
    for (const id in N) { if (!cw(id)) continue; const k = N[id].n; if (!po[k] || (naj[id] && !naj[po[k]])) po[k] = id; }
    const l = Object.values(po).map(id => { const oc = M * wz(N[id]), m = mnoz(id); return { id, m, oc: oc / m, ma: naj[id] ? naj[id] / m : null, d: naj[id] ? naj[id] / oc - 1 : null }; })
      .sort((a, b) => (a.d == null) - (b.d == null) || (a.d || 0) - (b.d || 0));
    h += '<p class="small muted">0% = tak mocne jak średnio Twoje pozostałe ćwiczenia, minus = odstaje (na górze najsłabsze). Proporcje między ćwiczeniami: normy dla poziomu „' + esc(POZ().n) + '”.</p><div class="list">' +
      l.map(x => '<div class="li"><span class="nm">' + esc(nazwa(x.id)) + '<small>' + (x.ma ? 'masz ≈ ' + fmtN(r25(x.ma)) + ' kg · ' : '') + 'oczekiwane ≈ ' + fmtN(r25(x.oc)) + ' kg 1RM' + (x.m === 2 ? ' na stronę' : '') + ' (≈ ' + fmtN(r25(x.oc / (1 + 8 / 30))) + ' kg × 8)</small></span>' +
        (x.d != null ? '<span class="tag' + (x.d < -0.1 ? ' r1' : x.d > 0.1 ? ' good' : '') + '">' + pr0(x.d) + '</span>' : '<span class="tag">brak</span>') + '</div>').join('') + '</div>';
    const gr = {};
    for (const x of l) { const e = x.d != null && cw(x.id); if (!e) continue; for (const mid in e.m) if (e.m[mid] >= 1 && A.M[mid]) (gr[A.M[mid].pg] = gr[A.M[mid].pg] || []).push(x.d); }
    const pgs = Object.entries(gr).map(([pg, a]) => [pg, a.reduce((s, v) => s + v, 0) / a.length]).sort((a, b) => b[1] - a[1]), op = a => a.map(([pg, v]) => esc(pg) + ' ' + pr0(v)).join(', ');
    if (pgs.length >= 2) h += '<p class="small"><b>Najmocniejsze:</b> ' + op(pgs.slice(0, Math.min(3, pgs.length - 1))) + '<br><b>Najsłabsze:</b> ' + op(pgs.slice(-Math.min(3, pgs.length - 1)).reverse()) + '</p>';
    if (u.masa) h += '<p class="small muted">Na tle norm ogólnych: średnio ' + Math.round(M / u.masa * 100) + '% normy dla poziomu „' + esc(POZ().n) + '” przy masie ' + fmtN(u.masa) + ' kg.</p>';
    return h + '<p class="small muted">Ćwiczenie jednostronne (np. maszyna na jedną rękę) – ciężar na stronę liczę ×2, gdy norma dotyczy obu rąk. Normy: Strength Level (dane zgłaszane przez użytkowników), maszyny różnią się między siłowniami – to orientacja.' + (kob ? ' Dla kobiet, gdy brak danych, liczę 60% (góra) lub 75% (nogi) norm męskich.' : '') + '</p></div>';
  }
  // ==== PROGRES (v1.12): szac. 1RM każdego ćwiczenia w czasie + trend liniowy (regresja) =====
  function regresja(l) {
    const n = l.length, xs = l.map(p => p.t / DZIEN), ys = l.map(p => p.y), mx = xs.reduce((a, b) => a + b) / n, my = ys.reduce((a, b) => a + b) / n;
    let sxy = 0, sxx = 0; for (let i = 0; i < n; i++) { sxy += (xs[i] - mx) * (ys[i] - my); sxx += (xs[i] - mx) ** 2; }
    const b = sxx ? sxy / sxx : 0, a = my - b * mx, y0 = a + b * xs[0], y1 = a + b * xs[n - 1];
    return { n, y0, y1, dni: Math.round(xs[n - 1] - xs[0]), mies: y0 > 0 ? b * 30.44 / y0 * 100 : 0, zm: y1 - y0 };
  }
  function progresCw(od) {
    const mapa = {};
    for (const w of treningiLista()) {
      if (od && w.start < od) break;
      for (const c of w.cw) {
        const e = e1Cw(c); if (!e) continue;
        const l = mapa[c.ex] || (mapa[c.ex] = []), y = e * fZm(w.przed), o = l[l.length - 1], np = netProg(c, w.start), nn = np ? np.net : 0;
        if (o && o.t === w.start) { o.net += nn; if (y > o.y) Object.assign(o, { y, e }); } else l.push({ t: w.start, y, e, z: w.przed, net: nn });
      }
    }
    return Object.keys(mapa).map(id => { const l = mapa[id].reverse(); return Object.assign({ id, l, net: l.slice(1).reduce((a, p) => a + p.net, 0) }, l.length > 1 ? regresja(l) : { n: 1 }); })
      .filter(x => x.n >= 2).sort((a, b) => b.n - a.n || b.l[b.n - 1].t - a.l[a.n - 1].t);
  }
  // tempo na miesiąc vs typowe tempo tygodniowe dla poziomu (POZ().prog) – te same progi co „Tempo” w Szczegółach
  const klProg = m => { const w = m / 4.35, [lo, hi] = POZ().prog; return w > hi ? 'p2' : w >= lo ? 'p1' : w > 0 ? 'p0' : w > -lo ? 'm1' : 'm2'; };
  const OPIS_PROG = { p2: 'szybciej niż typowo dla Twojego poziomu – super, pilnuj techniki', p1: 'w normie dla Twojego poziomu', p0: 'wolniej niż typowo – sprawdź sen, jedzenie i objętość albo zmień zakres powtórzeń', m1: 'lekki spadek – często zmęczenie albo przerwa w treningach', m2: 'spadek – rozważ lżejszy tydzień i sprawdź regenerację' };
  function miniTrend(x) {
    const W = 70, H = 26, t0 = x.l[0].t, t1 = x.l[x.n - 1].t, ys = x.l.map(p => p.y).concat([x.y0, x.y1]), mn = Math.min(...ys), mxv = Math.max(...ys) || 1, rg = (mxv - mn) || 1;
    const X = t => 2 + (t1 > t0 ? (t - t0) / (t1 - t0) : 0.5) * (W - 4), Y = v => H - 3 - (v - mn) / rg * (H - 6);
    return '<svg class="ptr" viewBox="0 0 ' + W + ' ' + H + '" aria-hidden="true"><path class="l" d="M' + x.l.map(p => X(p.t).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join('L') + '"/><line class="tr" x1="' + X(t0).toFixed(1) + '" y1="' + Y(x.y0).toFixed(1) + '" x2="' + X(t1).toFixed(1) + '" y2="' + Y(x.y1).toFixed(1) + '"/></svg>';
  }
  function wierszProg(x) {
    const ost = x.l[x.n - 1];
    return '<button type="button" class="li prog-w" data-a="progCw" data-id="' + esc(x.id) + '"><span class="nm">' + esc(nazwa(x.id)) + '<small>' + x.n + ' ' + odm(x.n, 'trening', 'treningi', 'treningów') + ' · ostatnio ' + fmtN(ost.e) + ' kg szac. 1RM · net ' + fmtNet(x.net) + '</small></span>' + miniTrend(x) +
      '<span class="tag prog ' + (x.dni >= 7 ? klProg(x.mies) : 'p0') + '">' + (x.dni >= 7 ? fmtPr(x.mies) + '/mies.' : 'za krótko') + '</span></button>';
  }
  function wykresProg(x) {
    const Wd = 340, Hd = 190, pL = 36, pR = 10, pT = 12, pB = 26, l = x.l, t0 = l[0].t, t1 = l[x.n - 1].t, ys = l.map(p => p.y).concat([x.y0, x.y1]);
    let mn = Math.min(...ys), mxv = Math.max(...ys); const pad = (mxv - mn) * 0.15 || 2; mn -= pad; mxv += pad;
    const X = t => pL + (t1 > t0 ? (t - t0) / (t1 - t0) : 0.5) * (Wd - pL - pR), Y = v => pT + (1 - (v - mn) / (mxv - mn)) * (Hd - pT - pB);
    let s = '<svg class="progw" viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="Szacowany 1RM od ' + fmtN(l[0].y) + ' do ' + fmtN(l[x.n - 1].y) + ' kg, trend ' + fmtPr(x.mies) + ' na miesiąc">';
    for (let i = 0; i <= 2; i++) { const v = mn + (mxv - mn) * i / 2, y = Y(v).toFixed(1); s += '<line class="gr" x1="' + pL + '" x2="' + (Wd - pR) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (pL - 5) + '" y="' + (+y + 3) + '" text-anchor="end">' + Math.round(v) + '</text>'; }
    s += '<path class="l" d="M' + l.map(p => X(p.t).toFixed(1) + ' ' + Y(p.y).toFixed(1)).join('L') + '"/>';
    s += '<line class="tr" x1="' + X(t0).toFixed(1) + '" y1="' + Y(x.y0).toFixed(1) + '" x2="' + X(t1).toFixed(1) + '" y2="' + Y(x.y1).toFixed(1) + '"/>';
    s += l.map(p => '<circle cx="' + X(p.t).toFixed(1) + '" cy="' + Y(p.y).toFixed(1) + '" r="3.2"/>').join('');
    return s + '<text x="' + pL + '" y="' + (Hd - 8) + '">' + fmtD(t0) + '</text><text x="' + (Wd - pR) + '" y="' + (Hd - 8) + '" text-anchor="end">' + fmtD(t1) + '</text></svg>';
  }
  function arkuszProgres(id) {
    const x = progresCw(0).find(p => p.id === id); if (!x) { arkuszCw(id); return; }
    const kl = x.dni >= 7 ? klProg(x.mies) : 'p0', rek = Math.max(...x.l.map(p => p.e)), tyg = x.dni / 7;
    sheet('<div class="sh-head"><div><span class="kicker">Progres · szac. 1RM</span><h2>' + esc(nazwa(id)) + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' + wykresProg(x) +
      '<div class="stats">' + stat((x.zm >= 0 ? '+' : '−') + fmtN(Math.abs(x.zm)), 'kg w ' + (tyg >= 2 ? Math.round(tyg) + ' tyg.' : x.dni + ' dni')) + stat(x.dni >= 7 ? fmtPr(x.mies) : '–', 'na miesiąc') + stat(Math.round(x.y1), 'trend teraz (kg)') + stat(fmtN(rek), 'rekord (kg)') + '</div>' +
      '<p class="small"><span class="pdot ' + kl + '"></span>' + (x.dni >= 7 ? '<b>Tempo ' + fmtPr(x.mies) + ' na miesiąc</b> – ' + OPIS_PROG[kl] + '.' : 'Za krótki okres na tempo – potrzeba min. tygodnia między pierwszym a ostatnim treningiem.') + '</p>' +
      '<p class="small muted">Punkty: najlepsza seria z każdego treningu jako szacowany 1RM (ciężar × powtórzenia + RIR), skorygowany o zmęczenie przed treningiem. Linia przerywana: trend liniowy (regresja) – równe tempo przyrostu bez wahań z dnia na dzień.' + (cw(id) && cw(id).mx ? ' Liczę tylko tę maszynę: ' + esc(cw(id).mx) + '.' : '') + '</p>' +
      '<table class="sets-t">' + x.l.slice().reverse().slice(0, 12).map((p, j, a) => '<tr><td>' + fmtD(p.t) + (p.z ? ' · zmęcz. ' + p.z + '/10' : '') + '</td><td>' + fmtN(p.e) + ' kg' + (j < a.length - 1 || x.n > 12 ? ' <small class="muted">net ' + fmtNet(p.net) + '</small>' : '') + '</td></tr>').join('') + '</table>' +
      '<div class="row"><button type="button" class="btn sm" data-a="exInfo" data-id="' + esc(id) + '">Szczegóły ćwiczenia</button></div>');
  }
  // ==== NET PROGRESSION (v1.13) =============================================
  // Każda seria robocza vs ta sama seria (numer i strona L/P) z poprzedniego razu: ▲ lepiej, = tak samo, ▼ słabiej (siła serii wg Brzyckiego
  // z ciężaru, powtórzeń i RIR). Net = ▲ − ▼. Suma narastająco rośnie, dopóki więcej serii idzie w górę niż w dół.
  function wykresNet(l) {
    const Wd = 340, Hd = 160, pL = 34, pR = 8, pT = 12, pB = 22, n = l.length;
    let sm = 0; const cum = l.map(x => (sm += x.nt.net));
    const mn = Math.min(0, ...cum), mx = Math.max(0, ...cum), rg = (mx - mn) || 1, mb = Math.max(1, ...l.map(x => Math.abs(x.nt.net)));
    const X = i => pL + (n > 1 ? i / (n - 1) : 0.5) * (Wd - pL - pR), Y = v => pT + (1 - (v - mn) / rg) * (Hd - pT - pB), y0 = Y(0);
    const bw = Math.max(2, Math.min(14, (Wd - pL - pR) / n * 0.6)), bh = (Hd - pT - pB) * 0.3 / mb;
    let s = '<svg class="progw netw" viewBox="0 0 ' + Wd + ' ' + Hd + '" role="img" aria-label="Net progression: suma ' + fmtNet(sm) + ' z ' + n + ' ' + odm(n, 'treningu', 'treningów', 'treningów') + '">';
    s += '<line class="gr" x1="' + pL + '" x2="' + (Wd - pR) + '" y1="' + y0.toFixed(1) + '" y2="' + y0.toFixed(1) + '"/><text x="' + (pL - 5) + '" y="' + (y0 + 3).toFixed(1) + '" text-anchor="end">0</text>';
    for (const v of [mx, mn]) if (v) s += '<text x="' + (pL - 5) + '" y="' + (Y(v) + 3).toFixed(1) + '" text-anchor="end">' + fmtNet(v) + '</text>';
    s += l.map((x, i) => { const v = x.nt.net, h = Math.abs(v) * bh; return v ? '<rect class="' + (v > 0 ? 'up' : 'dn') + '" x="' + (X(i) - bw / 2).toFixed(1) + '" y="' + (v > 0 ? y0 - h : y0).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1.5"/>' : ''; }).join('');
    s += '<path class="cum" d="M' + cum.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('L') + '"/><circle cx="' + X(n - 1).toFixed(1) + '" cy="' + Y(sm).toFixed(1) + '" r="3.4"/>';
    return s + '<text x="' + pL + '" y="' + (Hd - 6) + '">' + fmtD(l[0].w.start) + '</text><text x="' + (Wd - pR) + '" y="' + (Hd - 6) + '" text-anchor="end">' + fmtD(l[n - 1].w.start) + '</text></svg>';
  }
  const netZr = (nz, [u, d], mx) => '<div class="nzr"><span class="small">' + nz + '</span><span class="nzb"><i class="up" style="width:' + (u / mx * 100).toFixed(1) + '%"></i><i class="dn" style="width:' + (d / mx * 100).toFixed(1) + '%"></i></span><span class="small muted">▲ ' + u + ' · ▼ ' + d + '</span></div>';
  const netTag = n => '<span class="tag net ' + (n > 0 ? 'up' : n < 0 ? 'down' : '') + '">' + fmtNet(n) + '</span>';
  function netKarta(od) {
    const { l, s } = netOkres(od);
    let h = '<div class="card"><div class="sect-title"><h3>Net progression</h3><span class="small muted">vs poprzedni raz</span></div>';
    if (!l.length) return h + '<p class="small muted">Pokażę, gdy powtórzysz ćwiczenie: każda seria robocza porówna się z tą samą serią z poprzedniego razu.</p></div>';
    const sr = s.net / l.length, mz = Math.max(1, ...Object.values(s.zr).map(([u, d]) => u + d));
    const pr = v => Math.round(v / s.n * 100) + '%';
    return h + '<div class="stats">' + stat(fmtNet(s.net), 'suma netto') + stat(s.up, '▲ serie lepsze') + stat(s.down, '▼ słabsze') + '</div>' + wykresNet(l) +
      '<p class="small"><b>' + pr(s.up) + ' serii lepszych</b>, ' + pr(s.same) + ' tak samo, ' + pr(s.down) + ' słabszych niż poprzednio – średnio <b>' + fmtNet(Math.round(sr * 10) / 10) + '</b> na trening (' + l.length + ' ' + odm(l.length, 'trening', 'treningi', 'treningów') + '). Słupki – net każdego treningu, linia – suma narastająco: rośnie, dopóki więcej serii idzie w górę niż w dół.</p>' +
      '<div class="stack" style="gap:6px"><b class="small">Skąd zmiany</b>' + netZr('Ciężar', s.zr.kg, mz) + netZr('Powtórzenia', s.zr.p, mz) + netZr('RIR (zapas)', s.zr.rir, mz) + '</div>' +
      '<div class="stack" style="gap:6px"><b class="small">Ostatnie treningi</b><div class="list">' + l.slice(-6).reverse().map(({ w, nt }) => '<button type="button" class="li" data-a="netTr" data-id="' + esc(w.id) + '"><span class="nm">' + esc(w.nazwa) + '<small>' + fmtD(w.start) + ' · ▲ ' + nt.up + ' · = ' + nt.same + ' · ▼ ' + nt.down + '</small></span>' + netTag(nt.net) + '</button>').join('') + '</div></div>' +
      '<p class="small muted">Seria jest lepsza, gdy jej siła (ciężar × powtórzenia z zapasem RIR, wzór Brzyckiego) wzrosła o ponad 0,5%. RIR liczę tylko, gdy wpisałeś go w obu seriach. Każda maszyna ma osobne porównanie.</p></div>';
  }
  function arkuszNet(id) {
    const w = treningiLista().find(x => x.id === id), nt = w && netTreningu(w); if (!nt) return;
    sheet('<div class="sh-head"><div><span class="kicker">Net progression · ' + fmtD(w.start) + '</span><h2>' + esc(w.nazwa) + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<div class="stats">' + stat(fmtNet(nt.net), 'net') + stat(nt.up, '▲ serie lepsze') + stat(nt.down, '▼ słabsze') + '</div><p class="small muted">Bez zmian: ' + nt.same + ' ' + odm(nt.same, 'seria', 'serie', 'serii') + '.</p>' +
      nt.cw.map(({ c, x }) => '<div class="stack" style="gap:4px"><div class="row between"><b>' + esc(nazwa(c.ex)) + '</b>' + netTag(x.net) + '</div><p class="small net-l">vs ' + fmtD(x.pw.start) + ': ' +
        x.l.map(y => '<span class="' + (y.v > 0 ? (y.mocno ? 'up2' : 'up') : y.v < 0 ? (y.mocno ? 'down2' : 'down') : 'same') + '">S' + y.nazwa + ' ' + (y.v > 0 ? '▲' : y.v < 0 ? '▼' : '=') + ' ' + y.co + '</span>').join(' · ') + '</p>' +
        (w.przed && x.pw.przed && Math.abs(w.przed - x.pw.przed) >= 2 ? '<p class="small muted">Zmęczenie przed treningiem ' + w.przed + '/10, poprzednio ' + x.pw.przed + '/10 – ' + (w.przed > x.pw.przed ? 'spadki mogą wynikać ze zmęczenia' : 'byłeś bardziej wypoczęty') + '.</p>' : '') + '</div>').join('') +
      '<div class="row"><button type="button" class="btn sm" data-a="edTrening" data-id="' + esc(w.id) + '">Edytuj trening</button></div>');
  }
  function rProgres() {
    const dni = UI.progDni != null ? UI.progDni : 182, l = progresCw(dni ? Date.now() - dni * DZIEN : 0);
    let h = '<div class="seg full">' + seg('progDni', [[90, '3 mies.'], [182, '6 mies.'], [365, 'Rok'], [0, 'Wszystko']], dni) + '</div>' + netKarta(dni ? Date.now() - dni * DZIEN : 0) +
      '<div class="card"><div class="sect-title"><h3>Progres ćwiczeń</h3><span class="small muted">trend szac. 1RM</span></div>';
    if (!l.length) return h + '<div class="empty"><p class="small">Progres pokażę, gdy zrobisz to samo ćwiczenie co najmniej 2 razy w wybranym okresie.</p></div></div>';
    const z = l.filter(x => x.dni >= 7), sr = z.length ? z.reduce((a, x) => a + x.mies, 0) / z.length : 0, ros = z.filter(x => x.mies > 0.5).length, spa = z.filter(x => x.mies < -0.5).length;
    return h + '<div class="stats">' + stat(z.length ? fmtPr(sr) : '–', 'śr. tempo / mies.') + stat(ros, 'rośnie') + stat(z.length - ros - spa, 'stoi') + stat(spa, 'spada') + '</div>' +
      '<p class="small muted">Każde ćwiczenie (i każda maszyna osobno): szacowany 1RM z najlepszej serii, skorygowany o zmęczenie przed treningiem, z linią trendu. Dotknij, żeby zobaczyć wykres.</p><div class="list">' + l.map(wierszProg).join('') + '</div></div>';
  }
  function rHistoria() {
    const lista = treningiLista(), t0 = startTyg(), tyg = lista.filter(w => w.start >= t0);
    const min = tyg.reduce((a, w) => a + (w.czasMin || 0), 0), serie = objOkres(t0, Infinity).serie;
    const sr = tyg.filter(w => w.srpe), pr = tyg.filter(w => w.przed);
    const obc = tyg.reduce((a, w) => a + (w.srpe || 0) * (w.czasMin || 0), 0);
    let h = '<section class="hero"><span class="kicker">Dziennik treningowy</span><h1>' + (UI.histWidok === 'progres' ? 'Progres' : 'Historia') + '</h1></section>' +
      '<div class="seg full">' + seg('histWidok', [['przeglad', 'Przegląd'], ['progres', 'Progres']], UI.histWidok || 'przeglad') + '</div>';
    if (UI.histWidok === 'progres') { V.innerHTML = h + rProgres(); return; }
    h += '<div class="card"><div class="sect-title"><h3>Ten tydzień</h3><span class="small muted">od ' + fmtD(t0) + '</span></div><div class="stats">' +
      stat(tyg.length, 'treningi') + stat(fmtN(serie), 'serie') + stat(min ? fmtMin(min) : '–', 'czas') +
      stat(sr.length ? fmtN(sr.reduce((a, w) => a + w.srpe, 0) / sr.length) : '–', 'śr. intensywność') +
      stat(pr.length ? fmtN(pr.reduce((a, w) => a + w.przed, 0) / pr.length) : '–', 'śr. zmęczenie przed') + stat(obc ? Math.round(obc) : '–', 'obciążenie') + stat(srForma(tyg), 'śr. forma') + '</div>' +
      '<p class="small muted">Forma = postęp siły względem poprzednich treningów, skorygowany o zmęczenie przed treningiem. <button type="button" class="linkbtn" data-a="formaInfo">Jak liczę?</button></p></div>';
    h += '<div class="card"><div class="sect-title"><h3>Treningi</h3><span class="small muted">' + lista.length + '</span></div>' +
      (lista.length ? '<div>' + listaMiesiecy(lista.slice(0, 8)) + '</div>' + (lista.length > 8 ? '<button type="button" class="btn block" data-a="calaHist">Cała historia · ' + lista.length + ' ' + odm(lista.length, 'trening', 'treningi', 'treningów') + '</button>' : '')
        : '<div class="empty"><p>Nie ma jeszcze zapisanych treningów.</p><a class="btn primary" href="#trening">Rozpocznij pierwszy</a></div>') + '</div>';
    h += rokKarta(UI.rok || new Date().getFullYear());
    h += silaKarta();
    h += '<div class="card chart"><div class="sect-title"><h3>Obciążenie tygodniowe</h3><span class="small muted">intensywność × minuty</span></div>' + wykres(lista) +
      '<p class="small muted">Słupek to suma (intensywność sRPE × czas) wszystkich treningów w tygodniu; jaśniejszy – bieżący tydzień. Skok o więcej niż ~30% tydzień do tygodnia to sygnał, żeby pilnować regeneracji.</p></div>';
    h += '<div class="card"><div class="sect-title"><h3>Ustawienia</h3></div><p class="small muted">Przerwy, rozgrzewka, mnożniki, masa ciała, konto, motyw i kopia zapasowa są pod zębatką ⚙ w prawym górnym rogu.</p>' +
      '<div class="row"><button type="button" class="btn" data-a="ustOkno">Otwórz ustawienia</button></div></div>';
    V.innerHTML = h;
    const yw = $('.yr-wrap'); if (yw) yw.scrollLeft = yw.scrollWidth;
  }

  // ==== STATYSTYKI: Google Analytics tylko po zgodzie (baner przy pierwszym uruchomieniu, przełącznik w ustawieniach) ====
  const GA = 'G-EBXR2Z4DGE', ZGODA = 'zgoda-statystyki';
  const zgoda = () => { try { return localStorage.getItem(ZGODA); } catch (e) { return '0'; } };
  function gaStart() {
    window['ga-disable-' + GA] = false;
    if (window.gtag || location.protocol !== 'https:') return; // lokalnie (testy) bez statystyk
    window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date()); gtag('config', GA, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const sc = document.createElement('script'); sc.async = true; sc.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA; document.head.appendChild(sc);
  }
  function gaStop() { // wycofanie zgody: GA przestaje wysyłać, pliki cookie _ga znikają
    window['ga-disable-' + GA] = true;
    document.cookie.split(';').map(c => c.split('=')[0].trim()).filter(n => /^_ga/.test(n)).forEach(n => ['', ';domain=' + location.hostname, ';domain=.' + location.hostname].forEach(d => { document.cookie = n + '=;max-age=0;path=/' + d; }));
  }
  function ustawZgode(tak) { try { localStorage.setItem(ZGODA, tak ? '1' : '0'); } catch (e) { } if (tak) gaStart(); else gaStop(); }
  const zdarzenie = n => { if (window.gtag && zgoda() === '1') gtag('event', n); };
  function banerZgody() {
    if (zgoda() != null || !window.KONTO) return;
    const b = document.createElement('div'); b.className = 'zgoda'; b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Zgoda na statystyki');
    b.innerHTML = '<p class="small">Czy zgadzasz się na <b>statystyki użycia</b> (Google Analytics)? Pokażą mi, ile osób korzysta z aplikacji i co warto ulepszyć – bez treści Twoich treningów. Zmienisz to w ustawieniach ⚙. <a href="prywatnosc.html">Polityka prywatności</a></p>' +
      '<div class="row"><button type="button" class="btn sm grow" data-z="0">Nie zgadzam się</button><button type="button" class="btn sm grow" data-z="1">Zgadzam się</button></div>';
    b.addEventListener('click', e => { const z = e.target.closest('[data-z]'); if (!z) return; ustawZgode(z.dataset.z === '1'); b.remove(); const us = $('#ust'); if (us) us.innerHTML = ustHtml(); });
    document.body.appendChild(b);
  }

  // ==== USTAWIENIA (zębatka u góry) ========================================
  function ustHtml() {
    const u = S.profil.ustawienia;
    return '<div class="sh-head"><div><span class="kicker">Aplikacja</span><h2>Ustawienia</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<div class="stack"><h3>Konto</h3><p class="small" id="ust-konto">' + (window.KONTO ? 'Sprawdzam konto…' : CL ? 'Dane zapisują się na Twoim koncie Claude.' : 'Dane zapisują się tylko w tej przeglądarce.') + '</p>' +
      (window.KONTO ? '<div class="row"><button type="button" class="btn sm" data-a="kontoOkno">Logowanie i konto</button></div>' : '') +
      '<label class="fld">Nazwa użytkownika (po niej znajdą Cię znajomi, gdy dodamy łączenie z innymi)<input class="inp" data-ustt="nick" maxlength="30" autocomplete="nickname" value="' + esc(u.nick || '') + '" placeholder="np. Leszek"></label></div>' +
      '<div class="stack"><h3>Wygląd</h3><b class="small">Motyw (jasność aplikacji)</b><div class="seg">' + seg('motyw', [['auto', 'Jak w telefonie'], ['light', 'Jasny'], ['dark', 'Ciemny']], u.motyw || 'auto') + '</div></div>' +
      '<div class="stack"><h3>Trening</h3><b class="small">Poziom zaawansowania</b><div class="seg">' + seg('poziom', [['pocz', 'Początkujący'], ['sred', 'Średni'], ['zaaw', 'Zaawansowany']], u.poziom || 'sred') + '</div><p class="small muted">' + esc(POZ().o) + '</p></div>' +
      '<div class="stack"><b class="small">Domyślna przerwa między seriami</b><div class="seg">' + seg('ustPrzerwa', [[60, '1:00'], [90, '1:30'], [120, '2:00'], [150, '2:30'], [180, '3:00'], [240, '4:00']], u.przerwa) + '</div></div>' +
      '<div class="stack"><b class="small">Przerwa po serii rozgrzewkowej</b><div class="seg">' + seg('ustPrzerwaR', [[30, '0:30'], [45, '0:45'], [60, '1:00'], [90, '1:30'], [120, '2:00']], u.przerwaR || 60) + '</div></div>' +
      '<div class="stack"><b class="small">Przerwa między stronami (ćwiczenia jednostronne)</b><div class="seg">' + seg('ustPrzerwaJ', [[10, '10 s'], [15, '15 s'], [20, '20 s'], [30, '30 s'], [45, '45 s']], u.przerwaJ || 15) + '</div></div>' +
      '<div class="stack"><b class="small">Rozgrzewka: % ciężaru roboczego</b><div class="seg">' + seg('ustRozgProc', [[50, '50%'], [60, '60%'], [70, '70%'], [80, '80%'], [90, '90%']], u.rozgProc || 80) + '</div><p class="small muted">Podpowiada ciężar serii R. Do objętości seria R liczy się według wpisanego albo szacowanego RIR (z ciężaru i powtórzeń względem serii roboczej) – np. 80% × 9 przy roboczej × 6 to prawie pełna seria, lekka rozgrzewka daleko od upadku = 0. W planie liczę rozgrzewkę tak, jak robiłeś ją w ostatnich treningach danego ćwiczenia.</p><label class="check"><input type="checkbox" data-a="ustRozgC"' + (u.rozgCiezka ? ' checked' : '') + '> Ciężka rozgrzewka (blisko upadku) – bez wpisanych powtórzeń i historii licz ją jak serię roboczą (o 1 RIR lżej)</label></div>' +
      '<div class="stack"><label class="check"><input type="checkbox" data-a="ustMn"' + (u.mnozniki !== false ? ' checked' : '') + '> Mnożniki objętości: bliskość upadku (RIR) i rozłożenie na dni</label>' +
      (u.mnozniki !== false ? '<div class="row"><label class="fld grow">Mnożnik RIR 0<input class="inp" data-mn="0" inputmode="decimal" value="' + fmtIn(mnRir(0)) + '"></label><label class="fld grow">Mnożnik RIR 1<input class="inp" data-mn="1" inputmode="decimal" value="' + fmtIn(mnRir(1)) + '"></label></div>' : '') +
      '<p class="small muted">' + esc(BAD.mnOpis || '') + '</p><details><summary class="small">Źródła</summary><ul class="src">' + (BAD.mnZr || []).map(zrHtml).join('') + '</ul></details></div>' +
      '<div class="stack"><b class="small">Płeć – do norm siłowych</b><div class="seg">' + seg('plec', [['m', 'Mężczyzna'], ['k', 'Kobieta']], u.plec || 'm') + '</div></div>' +
      '<label class="fld">Masa ciała (kg) – do norm siłowych i oceny przez trenera AI<input class="inp" data-ust="masa" inputmode="decimal" autocomplete="off" value="' + fmtIn(u.masa) + '" placeholder="np. 80"></label>' +
      '<label class="check"><input type="checkbox" data-a="ustDzwiek"' + (u.dzwiek ? ' checked' : '') + '> Sygnał dźwiękowy na koniec przerwy</label>' +
      '<label class="check"><input type="checkbox" data-a="ustTimer"' + (u.timer !== false ? ' checked' : '') + '> Timer przerwy startuje sam po serii</label>' +
      '<label class="check"><input type="checkbox" data-a="ustRegen"' + (u.regen !== false ? ' checked' : '') + '> Regeneracja mięśni – licz i pokazuj zmęczenie z ostatnich dni</label>' +
      '<div class="stack" style="gap:4px"><label class="check"><input type="checkbox" data-a="ustEkran"' + (u.ekran !== false ? ' checked' : '') + '> Nie wygaszaj ekranu w trakcie treningu</label><p class="small muted">' + opisEkranu() + '</p></div>' +
      '<p class="small muted">Działanie w tle: czas treningu i przerwy liczą się od zapisanej godziny, a każda seria zapisuje się od razu. Możesz przełączyć się na inną aplikację albo zablokować telefon – po powrocie trening i przerwa są na miejscu. Przy zgaszonym ekranie strona nie wyśle powiadomienia, więc koniec przerwy usłyszysz tylko z otwartą aplikacją.</p>' +
      '<div class="stack"><b class="small">Ćwiczenia „co tydzień zmiana”</b><p class="small muted">Tydzień ' + nrTyg() + ': robisz wariant ' + wariant() + '.</p><div class="row"><button type="button" class="btn sm" data-a="ustAB">Zamień A/B od tego tygodnia</button></div></div>' +
      '<hr class="sep"><div class="stack"><b class="small">Zapis danych</b><p class="small muted">' +
      (CL ? 'Dane zapisują się prywatnie na Twoim koncie w chmurze (dostępne na każdym urządzeniu, na którym się zalogujesz) oraz w tej przeglądarce.' :
        'Teraz dane zapisują się tylko w tej przeglądarce. Rób czasem kopię zapasową.') + '</p>' +
      '<div class="row"><button type="button" class="btn sm" data-a="kopiaPlik">Pobierz plik kopii</button><button type="button" class="btn sm" data-a="kopiuj">Kopiuj kopię zapasową</button><button type="button" class="btn sm" data-a="importuj">Wczytaj kopię</button></div></div>' +
      '<hr class="sep"><div class="stack"><h3>Prywatność</h3><label class="check"><input type="checkbox" data-a="ustGA"' + (zgoda() === '1' ? ' checked' : '') + '> Statystyki użycia (Google Analytics)</label>' +
      '<p class="small muted">Tylko za Twoją zgodą: ile osób korzysta z aplikacji i których ekranów, bez treści treningów. Wyłączenie usuwa pliki cookie statystyk z tej przeglądarki.</p>' +
      '<p class="small"><a href="regulamin.html">Regulamin</a> · <a href="prywatnosc.html">Polityka prywatności</a></p>' +
      (window.KONTO ? '<div class="row"><button type="button" class="btn sm ghost danger" data-a="usunKonto">Usuń konto i wszystkie dane</button></div>' : '') + '</div>';
  }
  function kontoInfo() {
    if (window.KONTO) KONTO.kto().then(us => { const el = $('#ust-konto'); if (el) el.textContent = us ? 'Zalogowano: ' + (us.email || 'konto Google') + ' – dane zapisują się w chmurze i na tym telefonie.' : 'Nie zalogowano – dane są tylko na tym telefonie.'; }, () => { });
  }
  function motyw() {
    const m = S.profil.ustawienia.motyw || 'auto', r = document.documentElement;
    if (m === 'auto') r.removeAttribute('data-theme'); else r.dataset.theme = m;
    $$('meta[name="theme-color"]').forEach(x => { x.content = m === 'dark' || (m === 'auto' && /dark/.test(x.media)) ? '#0e1116' : '#eceef2'; });
    try { localStorage.setItem('trening-motyw', m); } catch (e) { }
  }

  // ==== ARKUSZE (okna) =====================================================
  let ZAMK = null, POTW = null;
  function sheet(html, onClose) {
    const el = $('#sheet');
    el.innerHTML = '<div class="bg" data-a="zamknij"></div><div class="panel" role="dialog" aria-modal="true"><div class="grab" aria-hidden="true"></div>' + html + '</div>';
    el.hidden = false; document.body.classList.add('lock'); ZAMK = onClose || null;
  }
  function zamknij() {
    const el = $('#sheet'); if (el.hidden) return;
    el.hidden = true; el.innerHTML = ''; document.body.classList.remove('lock');
    const f = ZAMK; ZAMK = null; PK = null; if (f) f();
  }
  // v1.12 – po zamianie ćwiczenia z planu: zostawić tylko na dziś czy zmienić plan na stałe
  function pytajNaStale(w, c, stary, id) {
    const d = !S.edycja && w.dzienId && znajdzDzien(w.dzienId), s = d && c.slot && d.sloty.find(x => x.id === c.slot);
    if (!s || stary === id || (s.ex !== stary && !(s.alt || []).includes(stary))) return;
    UI.naStale = { dId: d.id, sId: s.id, stary, id };
    sheet('<div class="sh-head"><h2>Zamienić też w planie?</h2></div><p class="muted">Dziś robisz <b>' + esc(nazwa(id)) + '</b> zamiast ' + esc(nazwa(stary)) + '.</p>' +
      '<div class="row"><button type="button" class="btn" data-a="zamknij">Tylko dziś</button><span class="grow"></span><button type="button" class="btn primary" data-a="naStale">Na stałe w planie</button></div>');
    return true;
  }
  function potwierdz(tekst, ok, przycisk, opis) {
    POTW = ok;
    sheet('<div class="sh-head"><h2>' + esc(tekst) + '</h2></div>' + (opis ? '<p class="muted">' + esc(opis) + '</p>' : '') +
      '<div class="row"><button type="button" class="btn" data-a="zamknij">Anuluj</button><span class="grow"></span><button type="button" class="btn primary danger" data-a="potwOk">' + esc(przycisk || 'Tak') + '</button></div>');
  }
  const OPIS_SRPE = ['', 'Bardzo, bardzo lekko', 'Lekko', 'Umiarkowanie', 'Dość ciężko', 'Ciężko', 'Ciężko+', 'Bardzo ciężko', 'Bardzo ciężko+', 'Prawie maksymalnie', 'Maksymalnie'];
  const OPIS_ZM = ['', 'Świeży, w pełni wypoczęty', 'Bardzo dobrze', 'Dobrze', 'W porządku', 'Przeciętnie', 'Lekko zmęczony', 'Zmęczony', 'Bardzo zmęczony', 'Wyczerpany', 'Kompletnie wykończony'];
  const skala = (pole, akt, opisy) => '<div class="scale" role="group">' + [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(v => '<button type="button" class="' + (akt === v ? 'on' : '') + '" data-a="ocena" data-p="' + pole + '" data-v="' + v + '" aria-label="' + v + ' – ' + opisy[v] + '">' + v + '</button>').join('') + '</div><p class="scale-desc" id="opis-' + pole + '">' + (akt ? akt + ' – ' + opisy[akt] : '') + '</p>';
  function arkuszOcena() {
    const w = S.aktywny; if (!w) return;
    sheet('<div class="sh-head"><div><span class="kicker">Przed treningiem</span><h2>Jak bardzo jesteś zmęczony?</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Pomiń">×</button></div>' +
      '<p class="small muted">1 = świeży, 10 = wykończony. Pomaga potem zrozumieć słabsze treningi.</p>' + skala('przedSzybko', w.przed, OPIS_ZM) +
      '<button type="button" class="btn block" data-a="zamknij">Pomiń</button>');
  }
  let FIN = null;
  function arkuszKoniec() {
    const w = obecny(); if (!w) return;
    const ed = w !== S.aktywny, min = ed ? w.czasMin || 1 : Math.max(1, Math.round((Date.now() - w.start) / 60000));
    FIN = { czas: min, srpe: w.srpe, przed: w.przed, notatka: w.notatka || '' };
    const ok = w.cw.reduce((a, c) => a + ileS(c.serie.filter(s => s.ok && !s.r)), 0), wsz = w.cw.reduce((a, c) => a + ileS(robocze(c)), 0);
    const ton = w.cw.reduce((a, c) => a + c.serie.filter(s => s.ok && !s.r).reduce((b, s) => b + (s.kg || 0) * (s.p || 0), 0), 0);
    sheet('<div class="sh-head"><div><span class="kicker">' + esc(w.nazwa) + '</span><h2>' + (ed ? 'Czas, oceny i notatka' : 'Zakończ trening') + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Wróć">×</button></div>' +
      '<div class="stats">' + stat(fmtMin(min), 'czas') + stat(fmtN(ok) + '/' + fmtN(wsz), 'serie') + stat(Math.round(ton).toLocaleString('pl-PL') + ' kg', 'objętość') + '</div>' +
      (() => { const nt = netTreningu(w); return nt ? '<p class="small"><b>Net progression ' + fmtNet(nt.net) + '</b> – względem poprzedniego razu: ▲ ' + nt.up + ' ' + odm(nt.up, 'seria lepsza', 'serie lepsze', 'serii lepszych') + ', = ' + nt.same + ', ▼ ' + nt.down + ' ' + odm(nt.down, 'seria słabsza', 'serie słabsze', 'serii słabszych') + '.</p>' : ''; })() + progTreningHtml(w) +
      (ok < wsz ? '<p class="small muted">Niezaznaczone serie (' + fmtN(wsz - ok) + ') nie zostaną zapisane.</p>' : '') +
      '<label class="fld">Czas trwania (min)<input class="inp" id="fin-czas" data-fin="czas" type="number" inputmode="numeric" min="1" max="600" value="' + min + '"></label>' +
      '<div class="stack"><b>Intensywność treningu (sRPE)</b>' + skala('srpe', FIN.srpe, OPIS_SRPE) + '</div>' +
      '<div class="stack"><b>Zmęczenie przed treningiem</b>' + skala('przed', FIN.przed, OPIS_ZM) + '</div>' +
      '<label class="fld">Notatka<textarea class="inp" id="fin-not" data-fin="notatka" rows="2" placeholder="np. słabo spałem, nowy rekord na płaskiej">' + esc(FIN.notatka) + '</textarea></label>' +
      '<button type="button" class="btn primary big block" data-a="' + (ed ? 'zapiszOceny">Zapisz' : 'zapiszTrening">Zapisz trening') + '</button>');
  }
  function zapiszTrening() {
    const w = S.aktywny; if (!w || !FIN) return;
    w.koniec = Date.now(); w.czasMin = Math.max(1, Math.round(+FIN.czas || 1)); w.srpe = FIN.srpe || null; w.przed = FIN.przed || null; w.notatka = FIN.notatka || '';
    w.cw = w.cw.map(c => Object.assign({}, c, { n: nazwaC(c), serie: c.serie.filter(s => s.ok) })).filter(c => c.serie.length);
    S.treningi[w.id] = w; S.aktywny = null;
    zmienTrening(w); zmienAktywny(); stopPrzerwa(); ekranWylacz(); FIN = null; zamknij(); zdarzenie('trening_zapis');
    toast('Trening zapisany'); idz('historia'); arkuszTrening(w.id);
  }
  function arkuszTrening(id) {
    const w = S.treningi[id]; if (!w) return;
    const o = objTreningu(w), ton = w.cw.reduce((a, c) => a + c.serie.reduce((b, s) => b + (s.r ? 0 : (s.kg || 0) * (s.p || 0)), 0), 0);
    const kol = mid => kolorSerii((o.m[mid] || 0) * 2.5);
    sheet('<div class="sh-head"><div><span class="kicker">' + fmtDL(w.start) + '</span><h2>' + esc(w.nazwa) + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<div class="stats">' + stat(w.czasMin ? fmtMin(w.czasMin) : '–', 'czas') + stat(fmtN(o.serie), 'serie') + stat(Math.round(ton).toLocaleString('pl-PL'), 'kg objętości') +
      stat(w.srpe ? w.srpe + '/10' : '–', 'intensywność') + stat(w.przed ? w.przed + '/10' : '–', 'zmęczenie przed') + stat(w.srpe && w.czasMin ? w.srpe * w.czasMin : '–', 'obciążenie') + '</div>' + formaHtml(w) + progTreningHtml(w) +
      (w.notatka ? '<p class="note">' + esc(w.notatka) + '</p>' : '') +
      '<div class="mini">' + A.svg('przod', { kolor: kol }) + A.svg('tyl', { kolor: kol }) + '</div>' +
      w.cw.map(c => '<div class="stack" style="gap:4px"><b>' + esc(nazwaC(c)) + '</b><table class="sets-t">' + c.serie.map((s, j) => '<tr' + (s.r ? ' class="warm"' : '') + '><td>' + (s.r ? 'R' : c.serie.slice(0, j + 1).filter(x => !x.r && x.st === s.st).length) + (s.st || '') + '. ' + (s.kg != null ? fmtN(s.kg) + ' kg' : '–') + ' × ' + (s.p != null ? s.p : '–') + '</td><td>' + (s.rir != null ? 'RIR ' + (s.rir === -1 ? '−1' : s.rir) : '') + '</td></tr>').join('') + '</table></div>').join('') +
      '<div class="row"><button type="button" class="btn" data-a="edTrening" data-id="' + esc(w.id) + '">Edytuj</button><span class="grow"></span><button type="button" class="btn ghost danger" data-a="usunTrening" data-id="' + esc(w.id) + '">Usuń</button></div>');
  }
  // Szczegóły otwarte z karty ćwiczenia w treningu: podpowiedzi i objaśnienia schowane z karty
  function wTreningu(c) {
    const w = obecny(), pr = ostatnio(c.ex, w.start), u = S.profil.ustawienia, ty = typowa(c.ex), proc = u.rozgProc || 80, rz = c.serie.some(s => s.r), A = strony(c);
    let h = '<div class="stack"><h3>W tym treningu</h3>';
    h += pr ? '<p class="last">Ostatnio (' + fmtD(pr.w.start) + '): ' + pr.serie.map(s => '<b>' + fmtSet(s) + '</b>').join(' · ') + '</p>' : '<p class="last">Pierwszy raz – wpisz ciężar i powtórzenia. Szare liczby to podpowiedź; ✓ wpisuje je za Ciebie.</p>';
    const pp = propozycja(pr); if (pp) h += '<p class="last">Na dziś: ' + pp + '</p>';
    const dz = w.przed && pr && pr.w.przed ? w.przed - pr.w.przed : 0;
    if (Math.abs(dz) >= 2) h += '<p class="last">Zmęczenie dziś ' + w.przed + '/10, ostatnio ' + pr.w.przed + '/10 – ' + (dz > 0 ? 'spodziewaj się ok. ' + fmtN(dz * wspK().k * 100) + '% mniej siły; ten sam wynik to też postęp formy.' : 'jesteś świeższy, dobry dzień na progres.') + '</p>';
    if (ty) h += '<p class="last">Typowa seria (ost. ' + ty.n + ' ' + odm(ty.n, 'trening', 'treningi', 'treningów') + '): <b>' + fmtN(ty.kg) + ' kg × ' + ty.p + '</b> · rozgrzewka ok. <b>' + fmtN(Math.round(ty.kg * proc / 50) / 2) + ' kg</b> (' + proc + '% ciężaru roboczego)</p>';
    if (c.j) h += '<p class="last">Jednostronne: każda seria ma wiersz ' + A[0] + ' i ' + A[1] + ' (para = 1 seria do objętości), zaczynasz stroną ' + (A[0] === 'L' ? 'lewą' : 'prawą') + ' – zmienisz to w karcie. Po pierwszej stronie krótka przerwa (' + (u.przerwaJ || 15) + ' s). <button type="button" class="linkbtn" data-a="przerwaKrotka">Przerwa ' + (u.przerwaJ || 15) + ' s</button></p>';
    if (rz) {
      // v1.10 – ile liczy się każda zrobiona seria R: % ciężaru roboczego, szac. RIR, mnożnik (odniesienie: dzisiejsze serie robocze, a przed nimi – ostatni raz)
      const ref = refRob(c.serie) || (pr ? refRob(pr.serie) : null);
      const zr = c.serie.filter(s => s.r && s.ok && s.kg && s.p != null).map(s => {
        const x = rirRozg(s, ref), pokaz = x && (!x.wpis || x.r !== +s.rir);
        return '<b>' + fmtSet(s) + '</b>' + (ref ? ' = ' + Math.round(s.kg / ref.kg * 100) + '% roboczego (≈ ' + Math.round(s.kg / rmRef(ref) * 100) + '% 1RM)' : '') + (pokaz ? ', szac. RIR ≈ ' + fmtN(Math.round(x.r * 10) / 10) : '') + ' → ' + serMn(mnRozgS(s, ref));
      });
      h += '<p class="last">Serie <b>R</b> to rozgrzewka. Do objętości liczą się według RIR (wpisanego albo szacowanego z ciężaru i powtórzeń względem serii roboczej): ciężka, blisko upadku – prawie jak seria robocza, lekka (np. 50% daleko od upadku) – 0. Dotknij numeru serii, żeby zmienić typ.' + (zr.length ? '<br>' + zr.join('<br>') : '') + '</p>';
    }
    return h + '<div class="row"><span class="grow"></span><button type="button" class="btn sm ghost danger" data-a="usunCw" data-k="' + c.k + '">Usuń z treningu</button></div></div>';
  }
  // v1.12 – maszyny: wariant = kopia ćwiczenia (te same mięśnie) z własną nazwą maszyny i osobną historią / progresem
  const rdzen = id => { const e = cw(id); return (e && e.baza) || id; };
  const warianty = id => { const r = rdzen(id); return [r].concat(Object.keys(S.profil.wlasne).filter(k => S.profil.wlasne[k].baza === r)).filter(k => cw(k)); };
  function nowaMaszyna(id) {
    const r = rdzen(id), e = cw(r) || cw(id), nid = 'w_' + uid();
    S.profil.wlasne[nid] = { id: nid, wlasne: 1, baza: r, n: e.n, kat: e.kat, sp: e.sp, j: e.j ? 1 : 0, pp: e.pp, o: e.o || '', m: klon(e.m), mx: 'Maszyna ' + (warianty(r).length + 1) };
    zmienProfil(); return nid;
  }
  // v1.13 – maszyna domyślna (ćwiczenie bazowe) zawsze widoczna; dotknięcie innej = dziś na niej, z pytaniem o plan
  const nazwaMx = v => cw(v).mx || (v === rdzen(v) ? 'Domyślna' : 'bez nazwy');
  function maszynyHtml(id, ck) {
    const e = cw(id), wr = warianty(id), dk = ck ? ' data-k="' + ck + '"' : '';
    return '<div class="stack mx"><div class="sect-title"><h3>Maszyna / firma</h3><span class="small muted">osobny progres dla każdej</span></div>' +
      '<div class="chips wrap">' + wr.map(v => '<button type="button" class="chip' + (v === id ? ' on' : '') + '" data-a="mxWybierz" data-id="' + esc(v) + '"' + dk + ' aria-pressed="' + (v === id) + '">' + (v === id ? '✓ ' : '') + esc(nazwaMx(v)) + '</button>').join('') +
      '<button type="button" class="chip" data-a="mxNowa" data-id="' + esc(id) + '"' + dk + '>+ Inna maszyna</button></div>' +
      '<label class="fld">Nazwa tej maszyny<input class="inp" data-mx="' + esc(id) + '" value="' + esc(e.mx || '') + '" placeholder="' + (id === rdzen(id) ? 'Domyślna – wpisz firmę, np. Technogym' : 'np. Hammer Strength, Gym80') + '" autocomplete="off"></label>' +
      '<p class="small muted">Różne maszyny różnie liczą ciężar, więc każda ma osobną historię i progres. Na co dzień ćwiczysz na domyślnej; gdy dziś jesteś na innej, dotknij jej' + (ck ? ' – zmieni się w tym treningu, a ja zapytam, czy zostawić ją w planie' : '') + '. „+ Inna maszyna” robi kopię ćwiczenia z tymi samymi mięśniami.</p></div>';
  }
  // ruchy ćwiczenia: wzorce z kart mięśni, w których to ćwiczenie jest przykładem (najpierw mięśnie główne)
  function ruchyCw(id) {
    const I = window.MIESNIE_INFO || {}, r = rdzen(id), m = (cw(id) || {}).m || {}, out = [], uz = new Set();
    if (!window.RUCHY) return out;
    for (const [mid, x] of Object.entries(I)) (x.wz || []).forEach(([txt, l], i) => {
      if (!l.split(' ').includes(r)) return;
      const a = RUCHY.znajdz(txt) || txt; if (uz.has(a)) return;
      uz.add(a); out.push({ txt, mid, i, w: m[mid] || 0 });
    });
    return out.sort((a, b) => b.w - a.w).slice(0, 3);
  }
  const ruchChip = (txt, mid, tekst, i) => '<button type="button" class="chip ruch" data-a="ruch" data-v="' + esc(txt) + '" data-m="' + esc(mid || '') + '"' + (i != null ? ' data-i="' + i + '"' : '') + '>▶ ' + esc(tekst || 'ruch') + '</button>';
  // v1.13 – animacja na modelu 3D (js/ruch3d.js z prototypu, ładowany dopiero teraz); do czasu wczytania i bez sieci – schemat 2D
  let RZ = null, R3 = null;
  const r3 = () => R3 || (R3 = import(new URL('js/ruch3d.js', document.baseURI).href).catch(e => { R3 = null; throw e; }));
  const malyRuch = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  function arkuszRuch(txt, mid, i) {
    const id2 = window.RUCHY && RUCHY.znajdz(txt), m = mid && A.M[mid];
    sheet('<div class="sh-head"><div><span class="kicker">' + esc(m ? m.n : 'Wzorzec ruchowy') + '</span><h2>' + esc(txt) + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<div class="ruch-box r3" id="ruch-anim"></div><p class="small muted center" id="ruch-stan">Ładuję model 3D…</p>' +
      '<div class="row center wrap"><button type="button" class="btn sm" data-a="ruchPauza">Pauza</button><span id="ruch-kam" class="row wrap"></span></div><div id="ruch-wz" class="chips wrap"></div>' +
      '<p class="small"><b style="color:var(--warn)">▲ Koncentryczna</b> – mięśnie główne (czerwone) skracają się i podnoszą ciężar. <b style="color:var(--accent)">▼ Ekscentryczna</b> – wydłużają się, kiedy opuszczasz ciężar pod kontrolą, ok. 2–3 s. Pomarańczowe – mięśnie pomocnicze, tarcza – płaszczyzna ruchu. Model obrócisz palcem.</p>' +
      '<div class="row center"><a class="btn sm ghost" href="ruchy3d.html">Wszystkie wzorce 3D</a><a class="btn sm ghost" href="ruchy.html">Schematy 2D</a></div>', () => { if (RZ) RZ.stop(); RZ = null; });
    const box = $('#ruch-anim'), stan = $('#ruch-stan');
    if (id2) RZ = RUCHY.mount(box, id2, { pauza: malyRuch() });
    r3().then(async M3 => {
      const ids = mid && i != null ? M3.dla(mid, i) : [];
      if (!box.isConnected) return;
      if (!ids.length) { stan.textContent = ''; return; }
      const r = await M3.pokaz(box, ids[0], { miesien: mid, pauza: malyRuch() });
      if (!box.isConnected) { r.stop(); return; }
      if (RZ) RZ.stop(); RZ = r;
      const pl = () => { const w = r.w(), p = M3.PL[w.pl]; stan.innerHTML = '<span class="zdot" style="background:' + p[1] + '"></span>' + esc(w.n) + ' · ' + esc(p[0].toLowerCase()); };
      pl();
      $('#ruch-kam').innerHTML = [['auto', 'Auto'], ['przod', 'Przód'], ['bok', 'Bok'], ['tyl', 'Tył'], ['gora', 'Góra']].map(([k, n]) => '<button type="button" class="chip' + (k === 'auto' ? ' on' : '') + '" data-a="ruchKam" data-v="' + k + '">' + n + '</button>').join('');
      if (ids.length > 1) $('#ruch-wz').innerHTML = ids.map((x, j) => '<button type="button" class="chip' + (j ? '' : ' on') + '" data-a="ruchWz" data-v="' + x + '">' + esc(M3.WZ[x].n) + '</button>').join('');
      UI.ruchPl = pl;
    }).catch(() => { if (box.isConnected) stan.textContent = id2 ? 'Model 3D się nie wczytał (brak internetu?) – pokazuję schemat 2D.' : 'Model 3D się nie wczytał – sprawdź internet.'; });
  }
  function arkuszCw(id, ck) {
    const e = cw(id); if (!e) return;
    const wt = obecny(), ct = ck && wt && wt.cw.find(x => x.k === ck);
    const rch = ruchyCw(id), hist = historiaCw(id), dniPl = plan().dni.filter(d => d.sloty.some(s => s.ex === id || (s.alt || []).includes(id)));
    const k = KAT_MAP[e.kat];
    let hh = '';
    if (hist.length) {
      const vals = hist.slice(0, 12).reverse().map(x => x.e1);
      hh = '<div class="stack"><div class="sect-title"><h3>Postęp</h3><button type="button" class="linkbtn" data-a="progCw" data-id="' + esc(id) + '">Wykres i trend</button></div>' + spark(vals) + trendHtml(hist) +
        '<table class="sets-t">' + hist.slice(0, 6).map(x => '<tr><td>' + fmtD(x.t) + ' · ' + fmtN(x.n) + ' ser. · najlepsza ' + fmtSet(x.best) + (x.z ? ' · zmęcz. ' + x.z + '/10' : '') + '</td><td>' + fmtN(x.e1) + ' kg</td></tr>').join('') + '</table></div>';
    } else hh = '<p class="small muted">Brak historii – pojawi się po pierwszym treningu z tym ćwiczeniem.</p>';
    sheet('<div class="sh-head"><div><span class="kicker">' + esc(k ? (k.g === 'rece' ? 'Ręce · ' : k.g === 'nogi' ? 'Nogi · ' : '') + k.n : '') + ' · ' + esc(e.sp) + (e.j ? ' · jednostronne' : '') + '</span><h2>' + esc(nzw(e)) + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      (ct ? wTreningu(ct) : '') + '<p class="naco"><b>Na co:</b> ' + esc(naCo(e)) + '</p>' +
      (rch.length ? '<div class="stack" style="gap:6px"><b class="small">Ruch – animacja</b><div class="chips wrap">' + rch.map(x => ruchChip(x.txt, x.mid, x.txt, x.i)).join('') + '</div></div>' : '') + maszynyHtml(id, ct ? ck : null) + (e.j && BAD.jedno ? '<p class="small muted">' + esc(BAD.jedno) + '</p><details><summary class="small">Źródła</summary><ul class="src">' + (BAD.jednoZr || []).map(zrHtml).join('') + '</ul></details>' : '') + (e.o ? '<p>' + esc(e.o) + '</p>' : '') + miniAnat(e.m) + legRol + '<div class="stack" style="gap:6px">' + listaRol(e.m) + '</div>' +
      (dniPl.length ? '<p class="small">W planie: <b>' + dniPl.map(d => esc(d.nazwa)).join(', ') + '</b></p>' : '') + hh +
      '<div class="row"><button type="button" class="btn" data-a="edCw" data-id="' + esc(id) + '">Edytuj mięśnie i opis</button><button type="button" class="btn" data-a="doPlanu" data-id="' + esc(id) + '">Dodaj do planu</button><span class="grow"></span>' +
      (S.profil.wlasne[id] ? '<button type="button" class="btn ghost danger" data-a="usunWlasne" data-id="' + esc(id) + '">Usuń</button>' : '') +
      (S.profil.nadpisania[id] ? '<button type="button" class="btn ghost sm" data-a="przywrocCw" data-id="' + esc(id) + '">Przywróć oryginał</button>' : '') + '</div>');
  }
  function spark(vals) {
    if (vals.length < 2) return '';
    const W = 300, H = 56, p = 5, mn = Math.min(...vals), mx = Math.max(...vals), rg = (mx - mn) || 1;
    const pts = vals.map((v, i) => [p + i * (W - 2 * p) / (vals.length - 1), H - p - (v - mn) / rg * (H - 2 * p)]);
    const d = 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join('L'), last = pts[pts.length - 1];
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Szacowany 1RM: od ' + fmtN(vals[0]) + ' do ' + fmtN(vals[vals.length - 1]) + ' kg"><path class="a" d="' + d + 'L' + last[0].toFixed(1) + ' ' + H + 'L' + p + ' ' + H + 'Z"/><path class="l" d="' + d + '"/><circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.5"/></svg>';
  }
  // v1.10 – ćwiczenie jednostronne (L i P) ustawiane już w planie; zapis przy ćwiczeniu, jak przełącznik w treningu (ustawCw j / pp)
  function jednoPlan(id, dop) {
    const e = cw(id) || {}, v = e.j ? (e.pp === 'P' ? 'P' : 'L') : '0';
    return '<div class="stack"><b class="small">Strony' + esc(dop) + ' <small class="muted">– jednostronnie: seria = lewa + prawa</small></b><div class="seg">' +
      [['0', 'Obie naraz'], ['L', 'Najpierw L'], ['P', 'Najpierw P']].map(([k, n]) => '<button type="button" data-a="slotJedno" data-id="' + esc(id) + '" data-v="' + k + '" aria-pressed="' + (v === k) + '"' + (v === k ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div></div>';
  }
  // v1.10 – jak ciężka jest rozgrzewka tego ćwiczenia w planie: % ciężaru roboczego × powtórzenia (Auto = z Twoich treningów)
  const serMn = x => { const r = Math.round(x * 100) / 100; return '<b>' + String(r).replace('.', ',') + '</b> ' + (r === 1 ? 'seria' : 'serii'); };
  function rozgPlanUI(s) {
    const ex = wybor(s), r = rirSlot(s), ru = rozgUst(s, ex, r);
    let wyn;
    if (!mnOn()) wyn = 'Mnożniki objętości są wyłączone – rozgrzewka się nie liczy.';
    else if (ru) wyn = 'Seria robocza ≈ ' + ru.pw + ' powt. + RIR ' + fmtRir(r) + ' → rozgrzewka ' + ru.proc + '% × ' + ru.p + ' (≈ ' + Math.round(ru.f * 100) + '% 1RM) to RIR ≈ ' + fmtN(Math.round(ru.rir * 10) / 10) + ', liczy się jak ' + serMn(ru.mn) + '.';
    else { const h = mnRozgHist(ex); wyn = h != null ? 'Z Twoich ostatnich treningów: każda seria R liczy się jak ' + serMn(h) + '.' : 'Brak historii – liczę jak ' + serMn(mnRozgPlan(r, null)) + ' (ustawienia rozgrzewki).'; }
    return '<div class="stack"><b class="small">Ciężar rozgrzewki <small class="muted">– % ciężaru roboczego</small></b><div class="seg">' + seg('slotRozgP', [[0, 'Auto'], [50, '50%'], [60, '60%'], [70, '70%'], [80, '80%'], [90, '90%']], s.rozgP || 0) + '</div>' +
      (ru ? '<div class="row between"><b class="small">Powtórzenia w rozgrzewce</b><div class="stepper"><button type="button" data-a="slotRozgPow" data-v="-1" aria-label="Mniej powtórzeń">−</button><b>' + ru.p + '</b><button type="button" data-a="slotRozgPow" data-v="1" aria-label="Więcej powtórzeń">+</button></div></div>' : '') +
      '<p class="small muted">' + wyn + '</p></div>';
  }
  function arkuszSlot(dId, sId) {
    const d = znajdzDzien(dId), s = d && d.sloty.find(x => x.id === sId); if (!s) { zamknij(); return; }
    const i = d.sloty.indexOf(s);
    UI.slot = { dId, sId };
    sheet('<div class="sh-head"><div><span class="kicker">' + esc(d.nazwa) + ' · pozycja ' + (i + 1) + ' z ' + d.sloty.length + '</span><h2>' + esc(nazwa(s.ex)) + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<div class="row between"><b>Liczba serii</b><div class="stepper"><button type="button" data-a="slotSerie" data-v="-1" aria-label="Mniej serii">−</button><b>' + s.serie + '</b><button type="button" data-a="slotSerie" data-v="1" aria-label="Więcej serii">+</button></div></div>' +
      jednoPlan(s.ex, s.alt && s.alt.length ? ' (wariant A)' : '') + (s.alt && s.alt.length ? jednoPlan(s.alt[0], ' (wariant B)') : '') +
      '<div class="row between"><b>Serie rozgrzewkowe <small class="muted">– w treningu liczą się wg szac. RIR</small></b><div class="stepper"><button type="button" data-a="slotRozg" data-v="-1" aria-label="Mniej serii rozgrzewkowych">−</button><b>' + rozgSlot(s) + '</b><button type="button" data-a="slotRozg" data-v="1" aria-label="Więcej serii rozgrzewkowych">+</button></div></div>' +
      (rozgSlot(s) ? rozgPlanUI(s) : '') +
      '<div class="row between"><b>Docelowy RIR <small class="muted">– do objętości planu</small></b><div class="stepper"><button type="button" data-a="slotRir" data-v="-1" aria-label="Bliżej upadku">−</button><b>' + fmtRir(rirSlot(s)) + '</b><button type="button" data-a="slotRir" data-v="1" aria-label="Dalej od upadku">+</button></div></div>' +
      '<label class="fld">Notatka (np. −1 RIR, segmenty D1–D7)<input class="inp" data-sl="nota" value="' + esc(s.nota || '') + '" placeholder="np. −1 RIR" autocomplete="off"></label>' +
      '<div class="stack"><b>Ćwiczenie' + (s.alt && s.alt.length ? ' – wariant A' : '') + '</b><div class="row"><span class="grow">' + esc(nazwa(s.ex)) + '</span><button type="button" class="btn sm" data-a="slotZmien" data-v="ex">Zmień</button><button type="button" class="btn sm" data-a="exInfo" data-id="' + esc(s.ex) + '">Szczegóły</button></div></div>' +
      '<label class="check"><input type="checkbox" data-a="slotAlt"' + (s.alt && s.alt.length ? ' checked' : '') + '> Zmiana co tydzień (wariant A / B)</label>' +
      (s.alt && s.alt.length ? '<div class="stack"><b>Wariant B</b><div class="row"><span class="grow">' + esc(nazwa(s.alt[0])) + '</span><button type="button" class="btn sm" data-a="slotZmien" data-v="alt">Zmień</button></div><p class="small muted">W tym tygodniu (nr ' + nrTyg() + ') robisz: <b>' + esc(nazwa(wybor(s))) + '</b></p></div>' : '') +
      '<div class="row wrap"><button type="button" class="btn sm" data-a="slotRuch" data-v="-99"' + (i === 0 ? ' disabled' : '') + '>⇈ Na górę</button><button type="button" class="btn sm" data-a="slotRuch" data-v="-1"' + (i === 0 ? ' disabled' : '') + '>↑ Wyżej</button><button type="button" class="btn sm" data-a="slotRuch" data-v="1"' + (i === d.sloty.length - 1 ? ' disabled' : '') + '>↓ Niżej</button><button type="button" class="btn sm" data-a="slotRuch" data-v="99"' + (i === d.sloty.length - 1 ? ' disabled' : '') + '>⇊ Na dół</button><span class="grow"></span><button type="button" class="btn sm ghost danger" data-a="slotUsun">Usuń z planu</button></div>');
  }
  function arkuszDzien(dId) {
    const d = znajdzDzien(dId); if (!d) return;
    UI.dzien = dId;
    sheet('<div class="sh-head"><h2>Dzień treningowy</h2><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<label class="fld">Nazwa<input class="inp" data-dz="nazwa" value="' + esc(d.nazwa) + '" autocomplete="off"></label>' +
      '<label class="fld">Dzień tygodnia<select class="inp" data-dz="dzien"><option value="">Bez przypisanego dnia</option>' + [1, 2, 3, 4, 5, 6, 0].map(k => '<option value="' + k + '"' + (d.dzien === k ? ' selected' : '') + '>' + DNI[k] + '</option>').join('') + '</select></label>' +
      '<div class="row"><button type="button" class="btn ghost danger" data-a="usunDzien">Usuń ten dzień</button><span class="grow"></span><button type="button" class="btn primary" data-a="zamknij">Gotowe</button></div>');
  }
  function arkuszDoPlanu(id) {
    sheet('<div class="sh-head"><div><span class="kicker">Dodaj do planu</span><h2>' + esc(nazwa(id)) + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<div class="list">' + dniPos(plan()).map(d => '<button type="button" class="li" data-a="doDnia" data-d="' + d.id + '" data-id="' + esc(id) + '"><span class="nm">' + esc(d.nazwa) + '<small>' + (d.dzien != null ? DNI[d.dzien] : 'bez dnia') + ' · ' + cwn(d.sloty.length) + '</small></span><span class="tag acc">+ 2 serie</span></button>').join('') + '</div>');
  }
  function arkuszImport() {
    sheet('<div class="sh-head"><h2>Wczytaj kopię zapasową</h2><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<p class="small muted">Wklej skopiowany tekst kopii albo wybierz plik .json. Treningi zostaną dołączone do obecnych, plan i ćwiczenia zastąpione.</p>' +
      '<textarea class="inp" id="imp-txt" rows="5" placeholder="{&quot;wersja&quot;:1, …}"></textarea><input type="file" id="imp-plik" accept=".json,application/json,text/plain">' +
      '<button type="button" class="btn primary block" data-a="importOk">Wczytaj</button>');
  }
  function importuj(txt) {
    let d; try { d = JSON.parse(txt); } catch (e) { toast('To nie wygląda na kopię zapasową'); return; }
    if (!d || typeof d !== 'object' || (!d.treningi && !d.profil)) { toast('Brak danych w kopii'); return; }
    if (d.profil) { S.profil = scalProfil(d.profil); zmienProfil(); }
    let n = 0;
    for (const [id, w] of Object.entries(d.treningi || {})) { if (w && w.cw && w.start) { S.treningi[id] = w; zmienTrening(w); n++; } }
    zamknij(); render(); toast('Wczytano: ' + n + ' treningów');
  }

  // ==== TRENER AI (sample) =================================================
  const AI = { s: null, ok: null, busy: false, wynik: null, plan: null, txt: '' };
  async function initAI() {
    const cl = window.claude;
    if (!cl || typeof cl.use !== 'function') { AI.ok = false; if (TAB === 'plan') render(); return; }
    try { AI.s = await cl.use('sample'); } catch (e) { AI.s = null; }
    AI.ok = !!AI.s;
    if (TAB === 'plan' && !AI.ok) render();
  }
  function aiKontekst(pelny) {
    const pl = plan(), o = objPlan();
    const dni = dniPos(pl).map(d => (d.dzien != null ? DNI[d.dzien] : 'bez dnia') + ' – ' + d.nazwa + ': ' + d.sloty.map(s => s.serie + '× ' + nazwa(wybor(s)) + ' [' + wybor(s) + ']').join(', ')).join('\n') || '(plan bez dni)';
    const partie = A.GRUPY.map(g => g.n + ' ' + fmtN(o.g[g.id] || 0)).join(', ');
    const malo = A.MIESNIE.filter(m => (o.m[m.id] || 0) < 4).map(m => m.n).join(', ');
    const duzo = A.MIESNIE.filter(m => (o.m[m.id] || 0) >= 30).map(m => m.n).join(', ');
    const kat = wszystkieCw().map(e => pelny ? e.id + ' | ' + e.n + ' | ' + (KAT_MAP[e.kat] ? KAT_MAP[e.kat].n : e.kat) + ' | ' + e.sp + ' | ' + glowne(e, 3).map(m => kr(m.id)).join(', ') : e.n).join(pelny ? '\n' : '; ');
    const ost = treningiLista().slice(0, 6).map(w => fmtD(w.start) + ' ' + w.nazwa).join('; ') || 'brak';
    const u = S.profil.ustawienia;
    return 'Poziom: ' + POZ().n + '. Priorytety: ' + ((u.priorytety || []).join(', ') || 'brak') + '. Masa ciała: ' + (u.masa ? fmtN(u.masa) + ' kg' : 'nie podano') + '.\nPlan „' + pl.nazwa + '”:\n' + dni + '\nSerie efektywne tygodniowo na partie (z planu): ' + partie + '\nMięśnie poniżej 4 serii: ' + (malo || 'brak') + '\nMięśnie powyżej 30 serii: ' + (duzo || 'brak') +
      '\nOstatnie treningi: ' + ost + '\nKatalog ćwiczeń' + (pelny ? ' (id | nazwa | kategoria | sprzęt | główne mięśnie)' : '') + ':\n' + kat;
  }
  function aiBlad(e) {
    const c = e && e.code;
    if (c === 'not_granted') { AI.ok = false; return 'Brak zgody na użycie AI w tej aplikacji.'; }
    if (c === 'rate_limited') return 'Za dużo zapytań – spróbuj za kilka minut.';
    return (e && e.message) || 'Nie udało się połączyć z AI.';
  }
  function aiNormPlan(v) {
    if (!v || !Array.isArray(v.dni)) return null;
    const dni = v.dni.slice(0, 7).map((d, i) => ({
      id: uid('d'), dzien: Number.isInteger(d.dzien) && d.dzien >= 0 && d.dzien <= 6 ? d.dzien : null, nazwa: String(d.nazwa || 'Dzień ' + (i + 1)).slice(0, 40),
      sloty: (Array.isArray(d.sloty) ? d.sloty : []).filter(s => s && cw(s.ex)).slice(0, 14).map(s => ({ id: uid('s'), ex: s.ex, alt: null, serie: Math.max(1, Math.min(8, parseInt(s.serie, 10) || 2)), nota: String(s.nota || '').slice(0, 60) }))
    })).filter(d => d.sloty.length);
    return dni.length ? { id: null, nazwa: String(v.nazwa || 'Plan od AI').slice(0, 50), opis: String(v.opis || '').slice(0, 200), rozg: 1, dni } : null;
  }
  const aiTekst = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  function aiWynikHtml() {
    const w = AI.wynik; if (!w) return '';
    if (w.typ === 'czeka') return '<p class="small muted">' + esc(w.txt) + '</p>';
    if (w.typ === 'blad') return '<p class="small" style="color:var(--bad)">' + esc(w.txt) + '</p>';
    if (w.typ === 'tekst') return '<div class="ai-txt small">' + aiTekst(w.txt) + '</div>';
    const p = AI.plan; if (!p) return '';
    return '<div class="ai-plan"><span class="kicker">Propozycja AI</span><h3>' + esc(p.nazwa) + '</h3>' + (p.opis ? '<p class="small">' + esc(p.opis) + '</p>' : '') +
      dniPos(p).map(d => '<p class="small"><b>' + (d.dzien != null ? DNI_KR[d.dzien] + ' · ' : '') + esc(d.nazwa) + ':</b> ' + d.sloty.map(s => s.serie + '× ' + esc(nazwa(s.ex)) + (s.nota ? ' (' + esc(s.nota) + ')' : '')).join(', ') + '</p>').join('') +
      '<p class="small muted">' + esc(opisPlanu(p)) + '</p>' + (w.txt ? '<div class="ai-txt small">' + aiTekst(w.txt) + '</div>' : '') +
      '<button type="button" class="btn primary block" data-a="aiZastosuj">Zastosuj ten plan</button></div>';
  }
  function aiOdswiez() { const el = $('#ai-out'); if (el) el.innerHTML = aiWynikHtml(); $$('[data-a="aiPlan"],[data-a="aiPytaj"],[data-a="aiOcena"]').forEach(b => { b.disabled = AI.busy; }); }
  async function aiOcena() {
    if (!aiGotowe()) return;
    const naj = {};
    for (const w of treningiLista()) {
      if (Date.now() - w.start > 84 * DZIEN) break;
      for (const c of w.cw) for (const s of c.serie) { if (!s.ok || s.r || s.kg == null || s.p == null) continue; const e1 = s.kg * (1 + (s.p + Math.max(0, s.rir || 0)) / 30); if (!naj[c.ex] || e1 > naj[c.ex].e1) naj[c.ex] = { e1, s }; }
    }
    const lista = Object.entries(naj).map(([id, x]) => nazwa(id) + ': ' + fmtSet(x.s) + ' → szac. 1RM ' + fmtN(x.e1) + ' kg').join('\n');
    if (!lista) { toast('Brak zapisanych serii z ostatnich 12 tygodni'); return; }
    AI.busy = true; AI.plan = null; AI.wynik = { typ: 'czeka', txt: 'Oceniam…' }; aiOdswiez();
    const u = S.profil.ustawienia;
    const prompt = 'Jesteś trenerem siłowym. Po polsku, konkretnie, max ok. 200 słów. Na podstawie najlepszych serii z ostatnich 12 tygodni oceń, które partie mięśniowe są u tej osoby relatywnie mocne, a które słabe, na tle typowych norm siłowych (napisz, do jakich norm porównujesz, i że to ocena orientacyjna; dla maszyn i wyciągów normy są mniej pewne). Uwzględnij masę ciała i poziom. Na końcu: jak szybko ta osoba powinna progresować i 2–3 konkretne rady.\n\nPoziom: ' + POZ().n + '. Masa ciała: ' + (u.masa ? fmtN(u.masa) + ' kg' : 'nie podano – zaznacz, że ocena jest mniej dokładna') + '.\nNajlepsze serie:\n' + lista;
    try {
      const r = await AI.s(prompt, { cache: false, modelTier: 'default', onText: o => { AI.wynik = { typ: 'tekst', txt: o.text }; const el = $('#ai-out'); if (el) el.innerHTML = aiWynikHtml(); } });
      AI.wynik = { typ: 'tekst', txt: String(r.text || '') };
    } catch (e) { AI.wynik = { typ: 'blad', txt: aiBlad(e) }; }
    AI.busy = false; aiOdswiez();
  }
  function aiGotowe() {
    if (AI.busy) return false;
    if (!AI.s) { toast(AI.ok === false ? 'Trener AI działa tylko w aplikacji otwartej w Claude' : 'AI jeszcze się łączy – spróbuj za chwilę'); return false; }
    return true;
  }
  async function aiPlan() {
    if (!aiGotowe()) return;
    AI.busy = true; AI.plan = null; AI.wynik = { typ: 'czeka', txt: 'Układam plan… (to może potrwać do minuty)' }; aiOdswiez();
    const prompt = 'Jesteś doświadczonym trenerem siłowym. Odpowiadasz po polsku. Ułóż nowy albo popraw obecny plan treningowy tej osoby (jeśli prosi o drobne zmiany – zachowaj resztę planu).\n' +
      'Zasady: używaj WYŁĄCZNIE ćwiczeń z katalogu – pole "ex" to dokładne id z katalogu. Użytkownik woli mniejszą objętość i wysoką intensywność: serie robocze blisko upadku (RIR 0–1). Celuj w ok. 5–10 serii efektywnych tygodniowo na partię (najwyższa efektywność wg Pelland 2026; seria = 1 dla mięśnia głównego, ½ dla pomocniczego), dla partii priorytetowych do ok. 12–16. Na jedną partię w jednym treningu max ok. 6–8 serii (malejące korzyści w sesji), max ok. 20 serii na trening. W "nota" wpisz krótko zakres powtórzeń i RIR. dzien: 1 = poniedziałek … 6 = sobota, 0 = niedziela.\n' +
      'Odpowiedz samym JSON-em: {"nazwa": "...", "opis": "1 zdanie", "dni": [{"nazwa": "...", "dzien": 1, "sloty": [{"ex": "id", "serie": 3, "nota": "6–10 powt., RIR 1–2"}]}], "uzasadnienie": "3–5 krótkich zdań: co i dlaczego"}\n\n' +
      'O osobie / prośba: ' + (AI.txt.trim() || 'brak opisu – popraw obecny plan według zasad') + '\n\n' + aiKontekst(true);
    try {
      let v;
      if (typeof AI.s.json === 'function') v = await AI.s.json(prompt, { modelTier: 'default' });
      else { const r = await AI.s(prompt, { modelTier: 'default' }); const m = String(r.text || '').match(/\{[\s\S]*\}/); v = m ? JSON.parse(m[0]) : null; }
      const p = aiNormPlan(v);
      if (!p) throw { message: 'AI nie zwróciło poprawnego planu – spróbuj jeszcze raz albo opisz prośbę inaczej.' };
      AI.plan = p; AI.wynik = { typ: 'plan', txt: String((v && v.uzasadnienie) || '') };
    } catch (e) { AI.wynik = { typ: 'blad', txt: aiBlad(e) }; }
    AI.busy = false; aiOdswiez();
  }
  async function aiPytaj() {
    if (!AI.txt.trim()) { toast('Wpisz pytanie'); const el = $('#ai-txt'); if (el) el.focus(); return; }
    if (!aiGotowe()) return;
    AI.busy = true; AI.plan = null; AI.wynik = { typ: 'czeka', txt: 'Myślę…' }; aiOdswiez();
    const prompt = 'Jesteś trenerem siłowym w aplikacji „Progress”. Odpowiadaj po polsku, konkretnie, max ok. 150 słów. Jeśli proponujesz ćwiczenia, wybieraj z katalogu. Nie wymyślaj badań.\n\nPytanie: ' + AI.txt.trim() + '\n\n' + aiKontekst(false);
    try {
      const r = await AI.s(prompt, { cache: false, modelTier: 'default', onText: o => { AI.wynik = { typ: 'tekst', txt: o.text }; const el = $('#ai-out'); if (el) el.innerHTML = aiWynikHtml(); } });
      AI.wynik = { typ: 'tekst', txt: String(r.text || '') + (r.truncated ? ' …' : '') };
    } catch (e) { AI.wynik = { typ: 'blad', txt: aiBlad(e) }; }
    AI.busy = false; aiOdswiez();
  }
  function arkuszAI() {
    if (AI.ok === false) { toast('Trener AI działa tylko w aplikacji otwartej w Claude'); return; }
    sheet('<div class="sh-head"><div><span class="kicker">Trener AI</span><h2>Dopasuj plan</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<p class="small muted">Napisz o sobie: cel, ile dni i czasu masz, sprzęt (siłownia / dom), staż, kontuzje. AI widzi Twój plan, serie na partie i całą bazę ćwiczeń. Propozycję zastosujesz jednym przyciskiem – obecny plan trafi do „Twoich planów”.</p>' +
      '<textarea class="inp" id="ai-txt" data-ai rows="4" placeholder="np. 4 dni po godzinie, siłownia, 2 lata treningu, chcę większe barki i plecy, czasem boli mnie bark przy wyciskaniu nad głowę">' + esc(AI.txt) + '</textarea>' +
      '<div class="row"><button type="button" class="btn primary" data-a="aiPlan"' + (AI.busy ? ' disabled' : '') + '>Ułóż / popraw plan</button><button type="button" class="btn" data-a="aiPytaj"' + (AI.busy ? ' disabled' : '') + '>Zadaj pytanie</button><button type="button" class="btn" data-a="aiOcena"' + (AI.busy ? ' disabled' : '') + '>Mocne i słabe partie</button></div>' +
      '<div id="ai-out" aria-live="polite">' + aiWynikHtml() + '</div>');
  }

  // ==== PLANY I DNI TYGODNIA ===============================================
  function arkuszPlany(fokus) {
    const pl = plan(), moje = S.profil.plany;
    sheet('<div class="sh-head"><div><span class="kicker">Plany treningowe</span><h2>Wybierz plan</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<label class="fld">Nazwa aktywnego planu<input class="inp" id="pl-nazwa" data-pn value="' + esc(pl.nazwa) + '" autocomplete="off"></label>' +
      '<div class="grp-title">Twoje plany</div><div class="list"><div class="li"><span class="nm">' + esc(pl.nazwa) + '<small>' + esc(opisPlanu(pl)) + '</small></span><span class="tag acc">aktywny</span></div>' + moje.map(p => '<div class="li"><button type="button" class="nm plbtn" data-a="planWybierz" data-z="moj" data-id="' + esc(p.id) + '">' + esc(p.nazwa) + '<small>' + esc(opisPlanu(p)) + '</small></button><button type="button" class="btn sm ghost danger" data-a="planUsun" data-id="' + esc(p.id) + '">Usuń</button></div>').join('') + '</div>' +
      '<div class="row"><button type="button" class="btn" data-a="planPusty">+ Nowy plan</button><button type="button" class="btn" data-a="planKopia">Kopiuj aktywny</button><span class="grow"></span>' + (AI.ok !== false ? '<button type="button" class="btn primary" data-a="aiOkno">Ułóż z AI</button>' : '') + '</div>' +
      '<div class="grp-title">Gotowe plany</div><div class="list">' + SZABLONY.map(p => '<button type="button" class="li" data-a="planWybierz" data-z="szablon" data-id="' + esc(p.id) + '"><span class="nm">' + esc(p.nazwa) + '<small>' + esc((p.opis ? p.opis + ' · ' : '') + opisPlanu(p)) + '</small></span><span class="chev" aria-hidden="true">›</span></button>').join('') + '</div>' +
      '<p class="small muted">Plan, z którego przełączasz, zostaje w „Twoich planach” – możesz do niego wrócić. Historia treningów zostaje bez zmian.</p>');
    if (fokus) { const i = $('#pl-nazwa'); if (i) { i.focus(); i.select(); } }
  }
  function arkuszDzienTyg(wd) {
    const pl = plan(), akt = pl.dni.find(d => d.dzien === wd);
    sheet('<div class="sh-head"><div><span class="kicker">Edycja dni</span><h2>' + DNI[wd] + '</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<p class="small muted">Wybierz trening na ten dzień. Jeśli był przypisany do innego dnia, zamieni się z nim miejscami.</p><div class="list">' +
      dniPos(pl).map(d => '<button type="button" class="li" data-a="dzienTygUstaw" data-wd="' + wd + '" data-d="' + esc(d.id) + '"><span class="nm">' + esc(d.nazwa) + '<small>' + (d.dzien != null ? 'teraz: ' + DNI[d.dzien] : 'bez przypisanego dnia') + ' · ' + cwn(d.sloty.length) + ' · ' + ser(sumaSerii(d)) + '</small></span>' + (d === akt ? '<span class="tag acc">teraz</span>' : '') + '</button>').join('') +
      '<button type="button" class="li" data-a="dzienTygUstaw" data-wd="' + wd + '" data-d=""><span class="nm">Wolne<small>bez treningu w ten dzień</small></span>' + (!akt ? '<span class="tag acc">teraz</span>' : '') + '</button></div>' +
      '<div class="row"><button type="button" class="btn sm" data-a="dodajDzien" data-wd="' + wd + '">+ Nowy dzień treningowy na ' + DNI[wd].toLowerCase() + '</button></div>');
  }
  function arkuszStrefy() {
    const o = BAD.obj || {};
    sheet('<div class="sh-head"><div><span class="kicker">Objętość</span><h2>Ile serii tygodniowo?</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      legStref() + SUBIEKT + '<div class="ai-txt small">' + aiTekst(o.dlugo || '') + '</div>' + ((o.zr || []).length ? '<ul class="src">' + o.zr.map(zrHtml).join('') + '</ul>' : ''));
  }
  function arkuszForma() {
    const { k, n } = wspK();
    sheet('<div class="sh-head"><div><span class="kicker">Historia</span><h2>Jak liczę formę</h2></div><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div>' +
      '<p>Forma to średnia zmiana szacowanego 1RM w ćwiczeniach z treningu względem poprzedniego razu, skorygowana o zmęczenie przed treningiem. Każdy punkt zmęczenia powyżej 5/10 podnosi wynik o k, a poniżej – obniża. Ten sam wynik przy zmęczeniu 9/10 liczy się więc lepiej niż przy 1/10. Tak samo korygowane jest tempo progresji w szczegółach ćwiczenia.</p>' +
      '<p><b>Twoje k: ' + fmtN(k * 100) + '% siły na 1 punkt</b> (' + (n ? n + ' ' + odm(n, 'para', 'pary', 'par') + ' treningów' : 'jeszcze bez danych') + '). Porównuję kolejne treningi z tym samym ćwiczeniem (do 3 tygodni odstępu): o ile zmienia się siła, gdy zmienia się zmęczenie. Przy małej liczbie danych zakładam 1% na punkt (założenie aplikacji), maks. 3%.</p>' +
      '<p class="small muted">Ocena regeneracji przed wysiłkiem wiąże się z wynikiem, ale ten związek jest indywidualny – dlatego k liczę z Twoich treningów. Oceniaj zmęczenie przed każdym treningiem, a korekta będzie coraz dokładniejsza.</p>' +
      '<ul class="src">' + zrHtml('laurent11') + zrHtml('tolusso22') + '</ul>');
  }

  // ==== AKCJE ==============================================================
  let wlasnaNaw = false;
  function idz(tab) { if (location.hash !== '#' + tab) { wlasnaNaw = true; location.hash = '#' + tab; } else render(); }
  const AK = {
    zamknij: () => zamknij(),
    potwOk: () => { const f = POTW; POTW = null; zamknij(); if (f) f(); },
    start: el => rozpocznij(el.dataset.d),
    ocena: el => {
      const p = el.dataset.p, v = +el.dataset.v;
      if (p === 'przedSzybko') { if (S.aktywny) { S.aktywny.przed = v; zmienAktywny(); } zamknij(); render(); toast('Zapisano zmęczenie: ' + v + '/10'); return; }
      if (FIN) FIN[p] = v;
      $$('.scale button[data-p="' + p + '"]').forEach(b => b.classList.toggle('on', +b.dataset.v === v));
      const o = $('#opis-' + p); if (o) o.textContent = v + ' – ' + (p === 'srpe' ? OPIS_SRPE : OPIS_ZM)[v];
    },
    ocenaPrzed: () => arkuszOcena(),
    toggle: el => { const k = el.dataset.k; if (UI.otwarte.has(k)) UI.otwarte.delete(k); else UI.otwarte.add(k); render(); if (UI.otwarte.has(k)) przewin(k); },
    idzDo: el => { const k = el.dataset.k; UI.otwarte = new Set([k]); render(); przewin(k); },
    setOk: el => {
      const { w, c, s, row } = znajdzSerie(el); if (!s) return;
      if (!s.ok) {
        const ki = $('[data-in="kg"]', row), pi = $('[data-in="p"]', row);
        if (s.kg == null) s.kg = parseNum(ki.value) != null ? parseNum(ki.value) : parseNum(ki.placeholder);
        if (s.p == null) s.p = parseInt0(pi.value) != null ? parseInt0(pi.value) : parseInt0(pi.placeholder);
        if (s.kg == null && s.p == null) { toast('Wpisz ciężar i powtórzenia'); ki.focus(); return; }
        s.ok = true; s.t = Date.now();
        // po pierwszej stronie krótka przerwa na zmianę strony; „Przerwa po serii: wył.” w ćwiczeniu = bez timera
        const u = S.profil.ustawienia, pj = partner(c, c.serie.indexOf(s));
        if (!S.edycja && u.timer !== false && !(cw(c.ex) || {}).bp) startPrzerwa(pj >= 0 && !c.serie[pj].ok ? (u.przerwaJ || 15) : s.r ? (u.przerwaR || 60) : null);
      } else s.ok = false;
      zmienObecny();
      if (s.ok && !s.r && robocze(c).every(x => x.ok)) {
        const idx = w.cw.indexOf(c), nast = w.cw.slice(idx + 1).concat(w.cw.slice(0, idx)).find(x => !robocze(x).every(y => y.ok));
        UI.otwarte.delete(c.k); if (nast) UI.otwarte.add(nast.k);
        render(); if (nast) przewin(nast.k); else toast('Wszystkie serie zrobione – możesz zakończyć trening');
      } else render();
    },
    setRm: el => {
      const { c, j } = znajdzSerie(el); if (!c) return;
      if (!c.serie[j].r && robocze(c).length <= 1) { toast('Zostaw min. 1 serię roboczą albo usuń całe ćwiczenie'); return; }
      c.serie.splice(j, 1); zmienObecny(); render();
    },
    plusSeria: el => { const w = obecny(), c = w && w.cw.find(x => x.k === el.dataset.k); if (!c) return; c.serie.push(...nowe(c, 0)); zmienObecny(); render(); },
    cwJedno: el => {
      const w = obecny(), c = w && w.cw.find(x => x.k === el.dataset.k); if (!c) return;
      ustawJedno(c, !c.j); ustawCw(c.ex, 'j', c.j); zmienObecny(); render();
      toast(c.j ? 'Jednostronne: każda seria ma L i P' : 'Obustronne: serie połączone');
    },
    cwStrona: el => {
      const w = obecny(), c = w && w.cw.find(x => x.k === el.dataset.k), v = el.dataset.v; if (!c || !c.j || strony(c)[0] === v) return;
      c.serie.map((s, j) => [j, partner(c, j)]).filter(([j, k]) => k > j).forEach(([j, k]) => { const t = c.serie[j]; c.serie[j] = c.serie[k]; c.serie[k] = t; });
      c.pp = v; ustawCw(c.ex, 'pp', v); zmienObecny(); render();
      toast(v === 'P' ? 'Zaczynasz prawą stroną' : 'Zaczynasz lewą stroną');
    },
    cwPrzerwa: el => {
      const w = obecny(), c = w && w.cw.find(x => x.k === el.dataset.k), e = c && cw(c.ex); if (!e) return;
      const wyl = !e.bp; ustawCw(c.ex, 'bp', wyl ? 1 : 0); if (wyl) stopPrzerwa(); render();
      toast(wyl ? 'Bez przerwy po seriach w tym ćwiczeniu' : 'Przerwa po serii włączona');
    },
    usunCw: el => {
      const w = obecny(), c = w && w.cw.find(x => x.k === el.dataset.k); if (!c) return;
      potwierdz('Usunąć „' + nazwaC(c) + '” z tego treningu?', () => { w.cw = w.cw.filter(x => x !== c); zmienObecny(); render(); }, 'Usuń');
    },
    zamien: el => {
      const w = obecny(), c = w && w.cw.find(x => x.k === el.dataset.k); if (!c) return;
      picker({ tytul: 'Zamień: ' + nazwaC(c), wzor: c.ex, cb: id => { const stary = c.ex; c.ex = id; ustawJedno(c, !!(cw(id) || {}).j); zmienObecny(); UI.otwarte.add(c.k); render(); przewin(c.k); pytajNaStale(w, c, stary, id); } });
    },
    naStale: () => {
      const z = UI.naStale; if (!z) return;
      edytujPlan(p => { const d = p.dni.find(x => x.id === z.dId), s = d && d.sloty.find(x => x.id === z.sId); if (!s) return; if (s.alt && s.alt[0] === z.stary) s.alt = [z.id]; else s.ex = z.id; });
      UI.naStale = null; zamknij(); render(); toast('Zmienione na stałe w planie: ' + nazwa(z.id));
    },
    altZamien: el => { const w = obecny(), c = w && w.cw.find(x => x.k === el.dataset.k); if (!c || !c.alt) return; c.ex = c.alt[0] === c.ex ? c.alt[1] : c.alt[0]; ustawJedno(c, !!(cw(c.ex) || {}).j); zmienObecny(); render(); },
    dodajCw: () => picker({ tytul: 'Dodaj ćwiczenie', cb: id => { const w = obecny(); if (!w) return; const c = nowyCw(id, 3); w.cw.push(c); UI.otwarte = new Set([c.k]); zmienObecny(); render(); przewin(c.k); } }),
    zakoncz: () => arkuszKoniec(),
    zapiszTrening: () => {
      const w = S.aktywny; if (!w) return;
      if (!w.cw.some(c => c.serie.some(s => s.ok))) { potwierdz('Nie zaznaczyłeś żadnej serii', () => zapiszTrening(), 'Zapisz mimo to', 'Serie zaznacza się przyciskiem ✓. Bez tego trening zapisze się tylko z czasem i ocenami.'); return; }
      zapiszTrening();
    },
    odrzuc: () => potwierdz('Odrzucić ten trening?', () => { S.aktywny = null; zmienAktywny(); stopPrzerwa(); ekranWylacz(); render(); toast('Trening odrzucony'); }, 'Odrzuć', 'Wpisane serie zostaną usunięte.'),
    koniecEdycji: () => {
      const w = S.treningi[S.edycja]; S.edycja = null;
      if (w) { w.cw = w.cw.map(c => Object.assign({}, c, { n: nazwaC(c), serie: c.serie.filter(s => s.ok) })).filter(c => c.serie.length); zmienTrening(w); }
      toast('Zapisano zmiany'); idz('historia'); if (w) arkuszTrening(w.id);
    },
    edTrening: el => {
      const w = S.treningi[el.dataset.id]; if (!w) return;
      w.cw.forEach(c => c.serie.forEach(s => { if (s.ok == null) s.ok = true; }));
      S.edycja = w.id; UI.otwarte = new Set(w.cw[0] ? [w.cw[0].k] : []); zamknij(); idz('trening'); window.scrollTo(0, 0);
    },
    usunTrening: el => { const id = el.dataset.id; potwierdz('Usunąć ten trening z historii?', () => { delete S.treningi[id]; oznacz(id); render(); toast('Usunięto'); }, 'Usuń'); },
    pokazTrening: el => arkuszTrening(el.dataset.id),
    calaHist: () => arkuszHistoria(),
    ocenyEd: () => arkuszKoniec(),
    zapiszOceny: () => {
      const w = S.edycja && S.treningi[S.edycja]; if (!w || !FIN) return;
      w.czasMin = Math.max(1, Math.round(+FIN.czas || 1)); w.srpe = FIN.srpe || null; w.przed = FIN.przed || null; w.notatka = FIN.notatka || '';
      zmienTrening(w); FIN = null; zamknij(); render(); toast('Zapisano czas, oceny i notatkę');
    },
    przerwaDod: el => { PRZ.koniec += (+el.dataset.v) * 1000; PRZ.dl = Math.max(PRZ.dl, PRZ.koniec - Date.now()); dzwiek((PRZ.koniec - Date.now()) / 1000); zapiszPrzerwe(); tikPrzerwa(); },
    przerwaStop: () => stopPrzerwa(),
    pick: el => { const cb = PK && PK.cb; const id = el.dataset.id; zamknij(); if (cb) cb(id); },
    pkKat: el => { PK.kat = el.dataset.v; rPicker(); },
    exInfo: el => arkuszCw(el.dataset.id, el.dataset.k),
    // plan
    edSlot: el => arkuszSlot(el.dataset.d, el.dataset.s),
    edDzien: el => arkuszDzien(el.dataset.d),
    planEd: () => { UI.planEd = !UI.planEd; render(); },
    pSerie: el => { edytujPlan(p => { const s = p.dni.find(d => d.id === el.dataset.d).sloty.find(x => x.id === el.dataset.s); s.serie = Math.max(1, Math.min(10, (+s.serie || 1) + (+el.dataset.v))); }); render(); },
    pRir: el => { edytujPlan(p => { const s = p.dni.find(d => d.id === el.dataset.d).sloty.find(x => x.id === el.dataset.s); s.rir = Math.max(-1, Math.min(5, rirSlot(s) + (+el.dataset.v))); }); render(); },
    pUsun: el => { const { d, s } = el.dataset; potwierdz('Usunąć z planu: ' + nazwa((znajdzDzien(d).sloty.find(x => x.id === s) || {}).ex) + '?', () => { edytujPlan(p => { const dz = p.dni.find(x => x.id === d); dz.sloty = dz.sloty.filter(x => x.id !== s); }); render(); toast('Usunięto z planu'); }, 'Usuń'); },
    slotSerie: el => { const { dId, sId } = UI.slot; edytujPlan(p => { const s = p.dni.find(d => d.id === dId).sloty.find(x => x.id === sId); s.serie = Math.max(1, Math.min(10, (+s.serie || 1) + (+el.dataset.v))); }); render(); arkuszSlot(dId, sId); },
    slotRuch: el => {
      const { dId, sId } = UI.slot;
      edytujPlan(p => { const d = p.dni.find(x => x.id === dId), i = d.sloty.findIndex(x => x.id === sId), j = Math.max(0, Math.min(d.sloty.length - 1, i + (+el.dataset.v))); if (j !== i) d.sloty.splice(j, 0, d.sloty.splice(i, 1)[0]); });
      render(); arkuszSlot(dId, sId);
    },
    slotRozgP: el => { const { dId, sId } = UI.slot, v = +el.dataset.v; edytujPlan(p => { const s = p.dni.find(d => d.id === dId).sloty.find(x => x.id === sId); if (v) s.rozgP = v; else { delete s.rozgP; delete s.rozgPow; } }); render(); arkuszSlot(dId, sId); },
    slotRozgPow: el => { const { dId, sId } = UI.slot; edytujPlan(p => { const s = p.dni.find(d => d.id === dId).sloty.find(x => x.id === sId); s.rozgPow = Math.max(1, Math.min(30, (s.rozgPow || powtRob(wybor(s))) + (+el.dataset.v))); }); render(); arkuszSlot(dId, sId); },
    slotJedno: el => { const { dId, sId } = UI.slot, id = el.dataset.id, v = el.dataset.v; ustawCw(id, 'j', v === '0' ? 0 : 1); if (v !== '0') ustawCw(id, 'pp', v); render(); arkuszSlot(dId, sId); },
    slotUsun: () => { const { dId, sId } = UI.slot; edytujPlan(p => { const d = p.dni.find(x => x.id === dId); d.sloty = d.sloty.filter(x => x.id !== sId); }); zamknij(); render(); toast('Usunięto z planu'); },
    slotZmien: el => {
      const { dId, sId } = UI.slot, pole = el.dataset.v, d = znajdzDzien(dId), s = d.sloty.find(x => x.id === sId);
      picker({ tytul: pole === 'alt' ? 'Wariant B' : 'Zmień ćwiczenie', wzor: pole === 'alt' ? s.ex : s.ex, cb: id => {
        edytujPlan(p => { const ss = p.dni.find(x => x.id === dId).sloty.find(x => x.id === sId); if (pole === 'alt') ss.alt = [id]; else ss.ex = id; });
        render(); arkuszSlot(dId, sId);
      } });
    },
    slotAlt: el => {
      const { dId, sId } = UI.slot;
      if (el.checked) {
        const s = znajdzDzien(dId).sloty.find(x => x.id === sId);
        picker({ tytul: 'Wariant B (co drugi tydzień)', wzor: s.ex, cb: id => { edytujPlan(p => { p.dni.find(x => x.id === dId).sloty.find(x => x.id === sId).alt = [id]; }); render(); arkuszSlot(dId, sId); } });
      } else { edytujPlan(p => { p.dni.find(x => x.id === dId).sloty.find(x => x.id === sId).alt = null; }); render(); arkuszSlot(dId, sId); }
    },
    dodajSlot: el => {
      const dId = el.dataset.d;
      picker({ tytul: 'Dodaj do: ' + (znajdzDzien(dId) || {}).nazwa, cb: id => { edytujPlan(p => { p.dni.find(x => x.id === dId).sloty.push({ id: uid('s'), ex: id, alt: null, serie: 2, nota: '' }); }); render(); toast('Dodano: ' + nazwa(id)); } });
    },
    dodajDzien: el => { const id = uid('d'), wd = el && el.dataset && el.dataset.wd ? +el.dataset.wd : null; edytujPlan(p => { if (wd != null) p.dni.forEach(d => { if (d.dzien === wd) d.dzien = null; }); p.dni.push({ id, dzien: wd, nazwa: 'Nowy dzień', sloty: [] }); }); render(); arkuszDzien(id); },
    usunDzien: () => { const id = UI.dzien; potwierdz('Usunąć ten dzień z planu?', () => { edytujPlan(p => { p.dni = p.dni.filter(d => d.id !== id); }); render(); }, 'Usuń'); },
    resetPlan: () => potwierdz('Przywrócić plan domyślny?', () => { zachowajBiezacy(); S.profil.plan = null; zmienProfil(); render(); toast('Przywrócono SPLIT (sbl)'); }, 'Przywróć', 'Obecny plan zapisze się w „Twoich planach”. Historia treningów zostaje.'),
    doPlanu: el => arkuszDoPlanu(el.dataset.id),
    doDnia: el => { const dId = el.dataset.d, id = el.dataset.id; edytujPlan(p => { p.dni.find(x => x.id === dId).sloty.push({ id: uid('s'), ex: id, alt: null, serie: 2, nota: '' }); }); zamknij(); render(); toast('Dodano do: ' + znajdzDzien(dId).nazwa); },
    // anatomia
    anTryb: el => { AN.tryb = el.dataset.v; render(); },
    anWidok: el => { AN.widok = el.dataset.v; render(); },
    anWarstwa: el => { AN.warstwa = el.dataset.v; render(); },
    anWyb: el => { AN.wyb = el.dataset.v || null; render(); if (AN.wyb) { const m = $('#mdet'); if (m) m.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } },
    anRozw: el => { AN.rozw[el.dataset.v] = !AN.rozw[el.dataset.v]; render(); },
    cwDlaMiesnia: el => { CWF.miesien = el.dataset.v; CWF.kat = 'wszystkie'; CWF.q = ''; zamknij(); idz('cwiczenia'); },
    // ćwiczenia
    cwKat: el => { CWF.kat = el.dataset.v; render(); },
    cwMiesienX: () => { CWF.miesien = null; render(); },
    noweCw: el => { const cb = el.dataset.z === 'picker' && PK ? PK.cb : null; zamknij(); edytor(null, cb); },
    edCw: el => edytor(el.dataset.id),
    edWarstwa: el => { ED.warstwa = el.dataset.v; $$('[data-a="edWarstwa"]').forEach(b => b.classList.toggle('on', b.dataset.v === ED.warstwa)); edOdswiez(); },
    edZapisz: () => edZapisz(),
    usunWlasne: el => {
      const id = el.dataset.id, wPlanie = plan().dni.some(d => d.sloty.some(s => s.ex === id || (s.alt || []).includes(id)));
      potwierdz('Usunąć ćwiczenie „' + nazwa(id) + '”?', () => {
        delete S.profil.wlasne[id];
        if (wPlanie) edytujPlan(p => p.dni.forEach(d => { d.sloty = d.sloty.filter(s => s.ex !== id); d.sloty.forEach(s => { if (s.alt && s.alt.includes(id)) s.alt = null; }); }));
        zmienProfil(); render(); toast('Usunięto ćwiczenie');
      }, 'Usuń', wPlanie ? 'Jest w Twoim planie – zostanie z niego usunięte. Historia treningów zostaje.' : 'Historia treningów zostaje.');
    },
    przywrocCw: el => { delete S.profil.nadpisania[el.dataset.id]; zmienProfil(); render(); arkuszCw(el.dataset.id); toast('Przywrócono oryginalne ustawienia'); },
    // ustawienia
    ustPrzerwa: el => { S.profil.ustawienia.przerwa = +el.dataset.v; zmienProfil(); render(); },
    ustDzwiek: el => { S.profil.ustawienia.dzwiek = el.checked; zmienProfil(); },
    ustTimer: el => { S.profil.ustawienia.timer = el.checked; zmienProfil(); },
    ustRegen: el => { S.profil.ustawienia.regen = el.checked; zmienProfil(); },
    ustEkran: el => { S.profil.ustawienia.ekran = el.checked; zmienProfil(); if (el.checked) ekranWlacz().then(render); else { ekranWylacz(); render(); } },
    ustAB: () => { S.profil.ustawienia.odwrocAB = !S.profil.ustawienia.odwrocAB; zmienProfil(); render(); toast('W tym tygodniu: wariant ' + wariant()); },
    // v1.10 – kopia jako plik .json (na telefonie trafia do Pobranych)
    kopiaPlik: () => {
      const txt = JSON.stringify({ wersja: 1, data: new Date().toISOString(), profil: S.profil, treningi: S.treningi });
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'application/json' }));
      a.download = 'progress-kopia-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click();
      setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast('Pobrano kopię (' + Object.keys(S.treningi).length + ' treningów)');
    },
    kopiuj: () => {
      const txt = JSON.stringify({ wersja: 1, data: new Date().toISOString(), profil: S.profil, treningi: S.treningi });
      const pokaz = () => sheet('<div class="sh-head"><h2>Kopia zapasowa</h2><button type="button" class="x-close" data-a="zamknij" aria-label="Zamknij">×</button></div><p class="small muted">Zaznacz cały tekst i skopiuj go, np. do notatki albo maila do siebie.</p><textarea class="inp" rows="8" readonly>' + esc(txt) + '</textarea>');
      try { navigator.clipboard.writeText(txt).then(() => toast('Skopiowano kopię zapasową (' + Object.keys(S.treningi).length + ' treningów)'), pokaz); } catch (e) { pokaz(); }
    },
    importuj: () => arkuszImport(),
    importOk: () => {
      const f = $('#imp-plik'), t = $('#imp-txt');
      if (f && f.files && f.files[0]) { f.files[0].text().then(importuj); return; }
      if (t && t.value.trim()) importuj(t.value.trim()); else toast('Wklej tekst kopii albo wybierz plik');
    },
    // v1.3 – dni tygodnia, plany, trener AI, widok roku
    podglad: el => { const v = +el.dataset.v; UI.podglad = v === new Date().getDay() ? null : v; render(); },
    dzienTyg: el => arkuszDzienTyg(+el.dataset.v),
    dzienTygUstaw: el => {
      const wd = +el.dataset.wd, id = el.dataset.d;
      edytujPlan(p => {
        const nowy = id ? p.dni.find(d => d.id === id) : null, stary = nowy ? nowy.dzien : null;
        p.dni.forEach(d => { if (d.dzien === wd && d !== nowy) d.dzien = stary; });
        if (nowy) nowy.dzien = wd;
      });
      zamknij(); render(); const d = id && znajdzDzien(id); toast(DNI[wd] + ': ' + (d ? d.nazwa : 'wolne'));
    },
    planyOkno: () => arkuszPlany(),
    planWybierz: el => {
      const z = el.dataset.z, id = el.dataset.id, p = z === 'moj' ? S.profil.plany.find(x => x.id === id) : SZABLONY.find(x => x.id === id);
      if (!p) return;
      potwierdz('Przełączyć na „' + p.nazwa + '”?', () => { ustawPlan(p, z !== 'moj'); UI.podglad = null; render(); toast('Aktywny plan: ' + p.nazwa); }, 'Przełącz', 'Obecny plan zapisze się w „Twoich planach”. Historia treningów zostaje.');
    },
    planUsun: el => { const id = el.dataset.id; potwierdz('Usunąć zapisany plan?', () => { S.profil.plany = S.profil.plany.filter(x => x.id !== id); zmienProfil(); arkuszPlany(); }, 'Usuń'); },
    planPusty: () => { ustawPlan({ nazwa: 'Nowy plan', opis: '', rozg: 1, dni: [] }, true); idz('plan'); arkuszPlany(true); toast('Wpisz nazwę planu, potem dodaj dni treningowe'); },
    planKopia: () => { const p = plan(); ustawPlan(Object.assign(klon(p), { nazwa: p.nazwa + ' (kopia)' }), true); render(); arkuszPlany(true); toast('Aktywna jest kopia – oryginał został w „Twoich planach”'); },
    ustOkno: () => { sheet('<div id="ust">' + ustHtml() + '</div>'); kontoInfo(); },
    kontoOkno: () => { zamknij(); if (window.KONTO) KONTO.otworz(); },
    motyw: el => { S.profil.ustawienia.motyw = el.dataset.v; zmienProfil(); render(); },
    formaInfo: () => arkuszForma(),
    ruch: el => arkuszRuch(el.dataset.v, el.dataset.m, el.dataset.i != null ? +el.dataset.i : null),
    ruchPauza: el => { if (RZ) el.textContent = RZ.przelacz() ? 'Pauza' : 'Odtwórz'; },
    ruchKam: el => { if (!RZ || !RZ.kamera) return; RZ.kamera(el.dataset.v); el.parentElement.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === el)); },
    ruchWz: el => { if (!RZ || !RZ.wzorzec) return; RZ.wzorzec(el.dataset.v); el.parentElement.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === el)); if (UI.ruchPl) UI.ruchPl(); },
    mxWybierz: el => {
      const id = el.dataset.id, ck = el.dataset.k, w = obecny(), c = ck && w && w.cw.find(x => x.k === ck);
      if (c && c.ex !== id) { const stary = c.ex; c.ex = id; ustawJedno(c, !!(cw(id) || {}).j); zmienObecny(); render(); toast('W tym treningu: ' + nazwa(id)); if (pytajNaStale(w, c, stary, id)) return; }
      arkuszCw(id, c ? ck : undefined);
    },
    mxNowa: el => {
      const nid = nowaMaszyna(el.dataset.id), ck = el.dataset.k, w = obecny(), c = ck && w && w.cw.find(x => x.k === ck);
      if (c) { c.ex = nid; ustawJedno(c, !!(cw(nid) || {}).j); zmienObecny(); }
      render(); arkuszCw(nid, c ? ck : undefined);
      const i = $('[data-mx]'); if (i) { i.focus(); i.select(); }
      toast('Nowa maszyna – wpisz jej nazwę');
    },
    histWidok: el => { UI.histWidok = el.dataset.v; render(); window.scrollTo(0, 0); },
    progDni: el => { UI.progDni = +el.dataset.v; render(); },
    progCw: el => arkuszProgres(el.dataset.id),
    netTr: el => arkuszNet(el.dataset.id),
    progInfo: () => arkuszProg(),
    ustGA: el => { ustawZgode(el.checked); toast(el.checked ? 'Statystyki włączone – dzięki!' : 'Statystyki wyłączone'); },
    usunKonto: () => { zamknij(); KONTO.usun(); },
    aiOkno: () => arkuszAI(),
    aiPlan: () => aiPlan(),
    aiPytaj: () => aiPytaj(),
    aiZastosuj: () => {
      const p = AI.plan; if (!p) return;
      potwierdz('Zastosować „' + p.nazwa + '”?', () => { ustawPlan(p, true); AI.plan = null; AI.wynik = null; UI.podglad = null; idz('plan'); toast('Nowy plan aktywny'); }, 'Zastosuj', 'Obecny plan zapisze się w „Twoich planach”.');
    },
    strefyInfo: () => arkuszStrefy(),
    rok: el => { const r = (UI.rok || new Date().getFullYear()) + (+el.dataset.v); if (r > new Date().getFullYear()) return; UI.rok = r; render(); },
    // v1.4 – rozgrzewka, poziom, priorytety, przerwa między stronami, ocena siły
    setR: el => {
      const { c, s, j } = znajdzSerie(el); if (!s) return;
      const pj = partner(c, j), p = pj >= 0 ? c.serie[pj] : null; // jednostronne: zmień typ obu stron serii
      if (!s.r && robocze(c).length <= (p ? 2 : 1)) { toast('Zostaw min. 1 serię roboczą'); return; }
      s.r = s.r ? 0 : 1; if (p) p.r = s.r; zmienObecny(); render();
    },
    plusR: el => { const w = obecny(), c = w && w.cw.find(x => x.k === el.dataset.k); if (!c) return; c.serie.splice(c.serie.filter(s => s.r).length, 0, ...nowe(c, 1)); zmienObecny(); render(); },
    przerwaKrotka: () => startPrzerwa(S.profil.ustawienia.przerwaJ || 15),
    slotRozg: el => { const { dId, sId } = UI.slot; edytujPlan(p => { const s = p.dni.find(d => d.id === dId).sloty.find(x => x.id === sId); s.rozg = Math.max(0, Math.min(4, rozgSlot(s) + (+el.dataset.v))); }); render(); arkuszSlot(dId, sId); },
    planRozg: el => { const v = +el.dataset.v; edytujPlan(p => { p.rozg = v; }); render(); },
    poziom: el => { S.profil.ustawienia.poziom = el.dataset.v; zmienProfil(); render(); toast('Poziom: ' + POZ().n); },
    prioOkno: () => arkuszPriorytety(),
    prioTog: el => {
      const u = S.profil.ustawienia, v = el.dataset.v, l = (u.priorytety || []).slice(), i = l.indexOf(v);
      if (i >= 0) l.splice(i, 1); else { if (l.length >= 3) { toast('Maksymalnie 3 priorytety'); return; } l.push(v); }
      u.priorytety = l; zmienProfil(); render(); arkuszPriorytety();
    },
    prioKolejnosc: () => {
      const pr = S.profil.ustawienia.priorytety || []; if (!pr.length) return;
      let n = 0;
      edytujPlan(p => p.dni.forEach(d => { const a = d.sloty.filter(s => pr.some(pg => trafia(s, pg))), b = d.sloty.filter(s => !a.includes(s)); if (a.some((s, i) => d.sloty[i] !== s)) n++; d.sloty = a.concat(b); }));
      render(); toast(n ? 'Zmieniono kolejność w ' + n + ' ' + odm(n, 'dniu', 'dniach', 'dniach') : 'Priorytety już są na początku');
    },
    aiOcena: () => aiOcena(),
    // v1.5 – RIR w planie, kolejność, przerwy, mnożniki, 3D, płeć
    slotRir: el => { const { dId, sId } = UI.slot; edytujPlan(p => { const s = p.dni.find(d => d.id === dId).sloty.find(x => x.id === sId); s.rir = Math.max(-1, Math.min(5, rirSlot(s) + (+el.dataset.v))); }); render(); arkuszSlot(dId, sId); },
    planRir: el => { const v = +el.dataset.v; edytujPlan(p => { p.rir = v; }); render(); },
    ustPrzerwaR: el => { S.profil.ustawienia.przerwaR = +el.dataset.v; zmienProfil(); render(); },
    ustPrzerwaJ: el => { S.profil.ustawienia.przerwaJ = +el.dataset.v; zmienProfil(); render(); },
    ustRozgC: el => { S.profil.ustawienia.rozgCiezka = el.checked; zmienProfil(); },
    ustRozgProc: el => { S.profil.ustawienia.rozgProc = +el.dataset.v; zmienProfil(); render(); },
    ustMn: el => { S.profil.ustawienia.mnozniki = el.checked; zmienProfil(); render(); },
    plec: el => { S.profil.ustawienia.plec = el.dataset.v; zmienProfil(); render(); },
    m3dObr: el => { if (window.Model3D) Model3D.obroc(+el.dataset.v); },
    m3dKrok: el => { if (window.Model3D && Model3D.krok) Model3D.krok(+el.dataset.v); }
  };

  document.addEventListener('click', e => {
    const m = e.target.closest('[data-m]'), cont = m && m.closest('[data-anat]');
    if (m && cont) {
      const id = m.dataset.m;
      if (cont.dataset.anat === 'wyb') { AN.wyb = AN.wyb === id ? null : id; render(); if (AN.wyb) { const d = $('#mdet'); if (d) d.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); } return; }
      if (cont.dataset.anat === 'ed' && ED) { const cyk = [0, 1, 0.5, 0.25]; const v = ED.m[id] || 0; const nv = cyk[(cyk.indexOf(v) + 1) % cyk.length]; if (nv) ED.m[id] = nv; else delete ED.m[id]; edOdswiez(); return; }
    }
    const el = e.target.closest('[data-a]'); if (!el) return;
    if (Date.now() - DR_KLIK < 400) { e.preventDefault(); return; } // klik po upuszczeniu przeciąganego elementu
    const f = AK[el.dataset.a]; if (!f) return;
    if (el.tagName === 'A') e.preventDefault();
    f(el, e);
  });
  document.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.in) {
      const { s } = znajdzSerie(t); if (!s) return;
      if (t.dataset.in === 'kg') s.kg = parseNum(t.value);
      else if (t.dataset.in === 'p') s.p = parseInt0(t.value);
      else if (t.dataset.in === 'rir') s.rir = t.value === '' ? null : +t.value;
      zmienObecny(); return;
    }
    if (t.dataset.q === 'pk' && PK) { PK.q = t.value; const l = $('#pk-list'); if (l) l.innerHTML = pickerLista(); return; }
    if (t.dataset.q === 'cw') { CWF.q = t.value; const l = $('#cw-list'); if (l) l.innerHTML = cwListaHtml(); return; }
    if (t.dataset.ed && ED) { const k = t.dataset.ed; ED[k] = t.type === 'checkbox' ? (t.checked ? 1 : 0) : t.value; return; }
    if (t.dataset.fin && FIN) { FIN[t.dataset.fin] = t.value; return; }
    if (t.dataset.ai !== undefined) { AI.txt = t.value; return; }
    if (t.dataset.ust) { S.profil.ustawienia[t.dataset.ust] = parseNum(t.value); zmienProfil(); return; }
    if (t.dataset.ustt) { S.profil.ustawienia[t.dataset.ustt] = t.value.trim().slice(0, 30); zmienProfil(); return; }
    if (t.dataset.mn !== undefined) { const v = parseNum(t.value); if (v != null && v >= 0 && v <= 5) { const u = S.profil.ustawienia; u.mnRir = Object.assign({}, u.mnRir, { [t.dataset.mn]: v }); zmienProfil(); } return; }
    if (t.dataset.pn !== undefined) { const v = t.value; edytujPlan(p => { p.nazwa = v.trim() || 'Mój plan'; }); clearTimeout(UI.slT); UI.slT = setTimeout(render, 400); return; }
    if (t.dataset.sl && UI.slot) { const { dId, sId } = UI.slot; edytujPlan(p => { p.dni.find(x => x.id === dId).sloty.find(x => x.id === sId).nota = t.value; }); clearTimeout(UI.slT); UI.slT = setTimeout(render, 400); return; }
    if (t.dataset.dz && UI.dzien) {
      const id = UI.dzien, k = t.dataset.dz;
      edytujPlan(p => { const d = p.dni.find(x => x.id === id); if (k === 'dzien') d.dzien = t.value === '' ? null : +t.value; else d.nazwa = t.value || 'Dzień'; });
      clearTimeout(UI.slT); UI.slT = setTimeout(render, 300); return;
    }
  });
  document.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.mx) { const id = t.dataset.mx, v = t.value.trim(); ustawCw(id, 'mx', v); const h2 = t.closest('.panel') && t.closest('.panel').querySelector('.sh-head h2'); if (h2) h2.textContent = nazwa(id); render(); return; }
    if (t.dataset.in === 'rir') { const { s } = znajdzSerie(t); if (s) { s.rir = t.value === '' ? null : +t.value; zmienObecny(); } return; }
    if (t.dataset.ed && ED) { ED[t.dataset.ed] = t.type === 'checkbox' ? (t.checked ? 1 : 0) : t.value; return; }
    if (t.dataset.edm !== undefined && ED) { const v = +t.value; if (v) ED.m[t.dataset.edm] = v; else delete ED.m[t.dataset.edm]; edOdswiez(); return; }
    if (t.hasAttribute('data-edadd') && ED && t.value) { ED.m[t.value] = 1; edOdswiez(); return; }
    if (t.dataset.pd && t.dataset.d) { const id = t.dataset.d, v = t.value; edytujPlan(p => { const d = p.dni.find(x => x.id === id); if (!d) return; if (t.dataset.pd === 'nazwa') d.nazwa = v.trim() || d.nazwa; else d.dzien = v === '' ? null : +v; }); render(); return; }
    if (t.dataset.dz === 'dzien' && UI.dzien) { const id = UI.dzien, v = t.value; edytujPlan(p => { const d = p.dni.find(x => x.id === id); if (d) d.dzien = v === '' ? null : +v; }); render(); return; }
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !$('#sheet').hidden) { zamknij(); return; }
    if (e.key === 'Enter' && e.target.dataset && e.target.dataset.in === 'kg') { e.preventDefault(); const n = e.target.closest('.set').querySelector('[data-in="p"]'); if (n) n.focus(); }
  });

  // ==== PRZECIĄGANIE: przytrzymaj i przeciągnij, żeby zmienić kolejność ====
  // Lista [data-sort] z elementami [data-sid], chwytak [data-chwyt]. Palec: przytrzymaj ok. 0,3 s (ruch wcześniej = przewijanie), mysz: od razu.
  // v1.13: przytrzymany palec przy krawędzi ekranu przewija stronę (ćwiczenie dojedzie na samą górę / dół), a w planie można przenieść ćwiczenie do innego dnia
  let DR = null, DR_KLIK = 0, DR_RAF = 0;
  const listyPlanu = () => Array.from(document.querySelectorAll('[data-sort="plan"]'));
  function drStart(e, x, y, dotyk) {
    const ch = e.target.closest && e.target.closest('[data-chwyt]'), it = ch && ch.closest('[data-sid]'), l = it && it.parentElement;
    if (!l || !l.dataset.sort || (l.children.length < 2 && !(l.dataset.sort === 'plan' && listyPlanu().length > 1))) return;
    DR = { it, l, x, y, ly: y, on: false, dotyk, t: dotyk ? setTimeout(drWlacz, 320) : null };
  }
  function drWlacz() {
    if (!DR) return;
    DR.on = true; DR.dy = DR.y - DR.it.getBoundingClientRect().top;
    DR.it.classList.add('drag'); document.body.classList.add('dragging');
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) { }
    if (!DR_RAF) DR_RAF = requestAnimationFrame(drAuto);
  }
  function drAuto() {
    DR_RAF = 0; if (!DR || !DR.on) return;
    // strefy tuż pod nagłówkiem i nad zakładkami; im głębiej w strefie i im dłużej trzymasz, tym szybciej (do ×3 po 2 s)
    const y = DR.ly, g = 96, d = innerHeight - 104, v = y < g ? -Math.min(24, 2 + (g - y) / 3) : y > d ? Math.min(24, 2 + (y - d) / 3) : 0;
    if (v) { const t = performance.now(), s0 = scrollY; DR.az = DR.az || t; scrollBy(0, v * Math.min(3, 1 + (t - DR.az) / 1000)); if (scrollY !== s0) drUloz(y); } else DR.az = 0;
    DR_RAF = requestAnimationFrame(drAuto);
  }
  function drUloz(y) {
    const it = DR.it;
    if (DR.l.dataset.sort === 'plan') { const cel = listyPlanu().find(x => { const r = x.getBoundingClientRect(); return y >= r.top - 8 && y <= r.bottom + 8; }); if (cel) DR.l = cel; }
    const l = DR.l, inne = Array.from(l.children).filter(c => c !== it && c.dataset.sid);
    const za = inne.find(c => { const r = c.getBoundingClientRect(); return y < r.top + r.height / 2; });
    if (za) { if (it.nextElementSibling !== za) l.insertBefore(it, za); } else if (it.parentElement !== l || l.lastElementChild !== it) l.appendChild(it);
    it.style.transform = ''; it.style.transform = 'translateY(' + (y - DR.dy - it.getBoundingClientRect().top) + 'px)';
  }
  function drRuch(x, y, e) {
    if (!DR.on) {
      if (Math.abs(x - DR.x) + Math.abs(y - DR.y) < 8) return;
      if (DR.dotyk) { clearTimeout(DR.t); DR = null; return; } // palec ruszył przed przytrzymaniem = przewijanie
      drWlacz();
    }
    if (e.cancelable) e.preventDefault();
    DR.ly = y; drUloz(y);
  }
  function drKoniec(e) {
    const d = DR; DR = null; if (!d) return;
    clearTimeout(d.t); if (!d.on) return;
    if (e && e.cancelable) e.preventDefault();
    DR_KLIK = Date.now(); document.body.classList.remove('dragging');
    const ids = Array.from(d.l.children).map(c => c.dataset.sid).filter(Boolean);
    const po = (lista, k) => ids.map(id => lista.find(x => k(x) === id)).filter(Boolean).concat(lista.filter(x => !ids.includes(k(x))));
    if (d.l.dataset.sort === 'plan') edytujPlan(p => {
      const wsz = new Map(), gdzie = new Map(), uz = new Set();
      for (const dz of p.dni) for (const s of dz.sloty) { wsz.set(s.id, s); gdzie.set(s.id, dz); }
      for (const l of listyPlanu()) { const dz = p.dni.find(x => x.id === l.dataset.d); if (!dz) continue; const li = Array.from(l.children).map(c => c.dataset.sid).filter(id => wsz.has(id)); dz.sloty = li.map(id => wsz.get(id)); li.forEach(id => uz.add(id)); }
      for (const [id, s] of wsz) if (!uz.has(id) && !gdzie.get(id).sloty.includes(s)) gdzie.get(id).sloty.push(s); // nic nie ginie
    });
    else { const w = obecny(); if (w) { w.cw = po(w.cw, c => c.k); zmienObecny(); } }
    render();
  }
  document.addEventListener('touchstart', e => { if (e.touches.length === 1) drStart(e, e.touches[0].clientX, e.touches[0].clientY, true); else if (DR) drKoniec(); }, { passive: true });
  document.addEventListener('touchmove', e => { if (DR) drRuch(e.touches[0].clientX, e.touches[0].clientY, e); }, { passive: false });
  document.addEventListener('touchend', e => { if (DR) drKoniec(e); });
  document.addEventListener('touchcancel', () => { if (DR) drKoniec(); });
  document.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button === 0) drStart(e, e.clientX, e.clientY, false); });
  document.addEventListener('pointermove', e => { if (DR && !DR.dotyk) drRuch(e.clientX, e.clientY, e); });
  document.addEventListener('pointerup', e => { if (DR && !DR.dotyk) drKoniec(e); });
  document.addEventListener('contextmenu', e => { if (e.target.closest && e.target.closest('[data-chwyt]')) e.preventDefault(); }); // długie przytrzymanie bez menu

  // ==== PODPOWIEDŹ PO NAJECHANIU MYSZĄ: nazwa mięśnia na mapie 2D i w 3D ====
  let TIP = null;
  function tip(txt, x, y) {
    if (!TIP) { TIP = document.createElement('div'); TIP.className = 'tip'; TIP.setAttribute('aria-hidden', 'true'); TIP.hidden = true; document.body.appendChild(TIP); }
    if (!txt) { TIP.hidden = true; return; }
    TIP.textContent = txt; TIP.hidden = false; TIP.style.left = x + 'px'; TIP.style.top = y + 'px';
  }
  const tipEl = e => e.pointerType === 'mouse' && e.target.closest ? e.target.closest('svg.cialo [data-m]') : null;
  document.addEventListener('pointerover', e => { const el = tipEl(e); if (!el) return; const t = el.querySelector('title'); if (t) { el.dataset.t = t.textContent; t.remove(); } tip(el.dataset.t, e.clientX, e.clientY); });
  document.addEventListener('pointermove', e => { if (TIP && !TIP.hidden && tipEl(e)) tip(TIP.textContent, e.clientX, e.clientY); });
  document.addEventListener('pointerout', e => { if (tipEl(e)) tip(); });
  document.addEventListener('click', () => tip(), true);
  window.addEventListener('hashchange', () => tip());

  // ==== RENDER I START =====================================================
  const TABS = ['trening', 'plan', 'anatomia', 'cwiczenia', 'historia'];
  let TAB = 'trening';
  function render() {
    KZ = null; SZ = null; motyw();
    $$('.tabs a').forEach(a => { a.classList.toggle('on', a.dataset.tab === TAB); a.toggleAttribute('aria-current', a.dataset.tab === TAB); });
    const tr = $('.tabs a[data-tab="trening"] span'); if (tr) tr.textContent = S.aktywny ? 'Trwa…' : 'Trening';
    ({ trening: rTrening, plan: rPlan, anatomia: rAnatomia, cwiczenia: rCwiczenia, historia: rHistoria })[TAB]();
    const us = $('#ust'); if (us) { us.innerHTML = ustHtml(); kontoInfo(); } // otwarte ustawienia odświeżają się po zmianie
  }
  function route() {
    const h = (location.hash || '').slice(1);
    const nowy = TABS.includes(h) ? h : 'trening';
    const zmiana = nowy !== TAB; TAB = nowy;
    if (!wlasnaNaw && !$('#sheet').hidden) zamknij();
    wlasnaNaw = false;
    render(); if (zmiana) window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  setInterval(() => { const w = S.aktywny; if (!w) return; $$('[data-elapsed]').forEach(el => { el.textContent = fmtDur(Date.now() - w.start); }); }, 1000);
  document.addEventListener('visibilitychange', () => { if (document.hidden) zapiszLokalnie(true); else if (S.aktywny) { tikPrzerwa(); ekranWlacz(); } });
  window.addEventListener('pagehide', () => zapiszLokalnie(true));

  const ustawWys = () => document.documentElement.style.setProperty('--top-h', $('.top').offsetHeight + 'px');
  window.addEventListener('resize', ustawWys); ustawWys();
  wczytajLokalnie();
  route();
  // v1.10 – ekran ładowania: znika po pierwszym widoku; w zainstalowanej aplikacji (telefon) zostaje min. 0,7 s, żeby start był płynny
  (() => {
    const sp = document.getElementById('splash'); if (!sp) return;
    const inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    const t0 = performance.now(), zostalo = inst ? Math.max(0, 700 - t0) : 0;
    setTimeout(() => { sp.classList.add('gone'); setTimeout(() => sp.remove(), 450); }, zostalo);
  })();
  if (zgoda() === '1') gaStart();
  banerZgody();
  wznowPrzerwe(); ekranWlacz();
  statusSync(window.claude ? 'laczenie' : 'lokalnie');
  setTimeout(initChmura, 0);
  setTimeout(initAI, 0);
})();
