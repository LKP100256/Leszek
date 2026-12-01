/* chmura.js – zapis w chmurze Firebase, gdy aplikacja działa poza Claude.
   Podstawia window.claude (db + user) w tej samej postaci, której używa app.js, więc app.js zostaje bez zmian.
   js/firebase.js = paczka Firebase 13.4.0 (esbuild, eksportuje tylko używane funkcje). */
(function () {
  const KONFIG = { apiKey: "AIzaSyDifjXzWzV6E_CnhMUSE-Mm1tEfKoA1Y6A", authDomain: "trening-silowy-a5fbf.firebaseapp.com", projectId: "trening-silowy-a5fbf", storageBucket: "trening-silowy-a5fbf.firebasestorage.app", messagingSenderId: "624080645038", appId: "1:624080645038:web:d9883774c6781388c0b63f" }; // ← konfiguracja z Firebase: { apiKey, authDomain, projectId, appId }
  if (!KONFIG || window.claude) return; // w Claude działa jego własna chmura
  const LS = 'trening-sbl-v1', POMIN = 'chmura-pominieto', WYCZYSC = 'chmura-wyczysc';
  // po wylogowaniu czyścimy dane tu, przed app.js – przy zamykaniu strony app.js zapisuje je jeszcze raz; 'wszystko' = po usunięciu konta
  const wy = sessionStorage.getItem(WYCZYSC);
  if (wy) { (wy === 'wszystko' ? [LS, 'trening-przerwa', 'trening-motyw', 'zgoda-statystyki'] : [LS]).forEach(k => localStorage.removeItem(k)); sessionStorage.removeItem(WYCZYSC); }

  const KODY = { 'permission-denied': 'not_granted', unauthenticated: 'not_granted', 'resource-exhausted': 'quota_exceeded', 'invalid-argument': 'invalid_argument', 'deadline-exceeded': 'unavailable' };
  const kod = e => { const x = new Error((e && e.message) || 'Błąd chmury'); x.code = KODY[e && e.code] || (e && e.code) || 'unavailable'; return x; };
  const rzuc = e => { throw kod(e); };

  let fb = null, STOP = false; // STOP = trwa usuwanie konta, zapisy z app.js już nie idą do chmury
  const laduj = () => fb || (fb = import('./firebase.js').then(m => {
    const app = m.initializeApp(KONFIG), auth = m.getAuth(app);
    m.getRedirectResult(auth).catch(() => { });
    const kto = new Promise(r => { const off = m.onAuthStateChanged(auth, u => { off(); r(u); }); });
    return { m, auth, db: m.getFirestore(app), kto };
  }, e => { fb = null; throw kod(e); }));

  // Dokument trzymamy jako tekst JSON: Firestore nie przyjmuje tablic w tablicach ani undefined.
  const kolekcja = (f, sciezka) => {
    const c = f.m.collection(f.db, sciezka);
    return {
      get: () => f.m.getDocs(c).then(s => ({
        docs: s.docs.filter(d => typeof d.data().j === 'string').map(d => ({ id: d.id, exists: true, data: () => JSON.parse(d.data().j) }))
      }), rzuc),
      doc: id => {
        const ref = f.m.doc(c, id);
        return { set: b => STOP ? Promise.resolve() : f.m.setDoc(ref, { j: JSON.stringify(b), u: b.updatedAt || 0 }).catch(rzuc), delete: () => STOP ? Promise.resolve() : f.m.deleteDoc(ref).catch(rzuc) };
      }
    };
  };

  window.claude = {
    use: async nazwa => {
      if (nazwa === 'db') { const f = await laduj(); return { collection: s => kolekcja(f, s) }; }
      if (nazwa === 'user') { const f = await laduj(); return { id: async () => { const u = await f.kto; return u ? u.uid : null; } }; }
      return null; // trener AI (sample) działa tylko w Claude
    }
  };

  // ==== Konto: logowanie Google albo e-mail/hasło; okno otwiera się po kliknięciu statusu zapisu u góry ====
  const BLEDY = {
    'auth/invalid-credential': 'Zły e-mail albo hasło.', 'auth/invalid-email': 'Sprawdź adres e-mail.', 'auth/missing-email': 'Wpisz e-mail.',
    'auth/missing-password': 'Wpisz hasło.', 'auth/weak-password': 'Hasło musi mieć co najmniej 6 znaków.',
    'auth/email-already-in-use': 'To konto już istnieje – kliknij „Zaloguj”.', 'auth/popup-closed-by-user': 'Logowanie przerwane.',
    'auth/network-request-failed': 'Brak internetu.', 'auth/too-many-requests': 'Za dużo prób – spróbuj za kilka minut.',
    'auth/unauthorized-domain': 'Ten adres nie jest dodany w Firebase (Authentication → Settings → Authorized domains).',
    'auth/operation-not-allowed': 'Ten sposób logowania jest wyłączony w Firebase (Authentication → Sign-in method).',
    'auth/requires-recent-login': 'Dane w chmurze są usunięte. Żeby usunąć też konto logowania: wyloguj się, zaloguj ponownie i od razu wybierz „Usuń konto”.'
  };
  const DOK = '<a href="regulamin.html">Regulamin</a> · <a href="prywatnosc.html">Polityka prywatności</a>';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  let okno = null;
  const info = t => { const el = okno && okno.querySelector('#k-info'); if (el) el.textContent = t; };
  function zamknij() { if (!okno) return; okno.remove(); okno = null; document.body.classList.remove('lock'); localStorage.setItem(POMIN, '1'); }
  function pokaz(tytul, tresc) {
    if (okno) okno.remove();
    okno = document.createElement('div'); okno.className = 'sheet';
    okno.innerHTML = '<div class="bg" data-c="x"></div><div class="panel" role="dialog" aria-modal="true" aria-labelledby="k-tyt"><div class="grab" aria-hidden="true"></div>' +
      '<div class="sh-head"><h2 id="k-tyt">' + tytul + '</h2><button type="button" class="x-close" data-c="x" aria-label="Zamknij">×</button></div>' + tresc +
      '<p class="small" id="k-info" role="status" aria-live="polite"></p></div>';
    okno.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) b.dataset.c === 'x' ? zamknij() : akcja(b.dataset.c); });
    okno.addEventListener('keydown', e => { if (e.key === 'Escape') zamknij(); });
    document.body.appendChild(okno); document.body.classList.add('lock');
    okno.querySelector('.x-close').focus();
  }
  async function otworz() {
    if (okno) return;
    const u = await (await laduj()).kto;
    pokaz(u ? 'Konto' : 'Zapis w chmurze', u ? '<p class="small muted">Zalogowano jako <b>' + esc(u.email || 'konto Google') + '</b>. Treningi zapisują się w chmurze i na tym telefonie.</p>' +
      '<button type="button" class="btn danger block" data-c="wyloguj">Wyloguj</button>' +
      '<button type="button" class="btn ghost danger block" data-c="usun">Usuń konto i wszystkie dane</button><p class="small">' + DOK + '</p>'
      : '<p class="small muted">Zaloguj się, żeby treningi zapisywały się na Twoim koncie i były na każdym urządzeniu.</p>' +
      '<label class="check zg"><input type="checkbox" id="k-zgoda"><span>Akceptuję <a href="regulamin.html">Regulamin</a> i <a href="prywatnosc.html">Politykę prywatności</a> oraz zgadzam się na zapis moich treningów (także masy ciała i samopoczucia) na koncie w chmurze.</span></label>' +
      '<button type="button" class="btn primary block" data-c="google">Zaloguj przez Google</button>' +
      '<div class="stack" style="gap:8px"><label class="fld">E-mail<input class="inp" id="k-mail" type="email" autocomplete="email"></label>' +
      '<label class="fld">Hasło (min. 6 znaków)<input class="inp" id="k-haslo" type="password" autocomplete="current-password"></label>' +
      '<div class="row"><button type="button" class="btn" data-c="zaloguj">Zaloguj</button><button type="button" class="btn" data-c="nowe">Załóż konto</button>' +
      '<button type="button" class="btn ghost" data-c="reset">Nie pamiętam hasła</button></div></div>' +
      '<button type="button" class="btn ghost block" data-c="x">Pomiń – zapis tylko na tym telefonie (zalogujesz się później, klikając status u góry)</button>');
  }
  // usunięcie konta (Google Play i RODO): ponowne logowanie → dokumenty z Firestore → konto w Firebase Auth → dane lokalne
  async function usun() {
    const u = (await laduj()).auth.currentUser, haslo = u && u.providerData.some(p => p.providerId === 'password');
    pokaz('Usuń konto i dane', '<p>' + (u ? 'Usunę na zawsze konto <b>' + esc(u.email || 'Google') + '</b>: wszystkie treningi, plany i ustawienia w chmurze oraz dane na tym urządzeniu.' : 'Usunę wszystkie treningi, plany i ustawienia zapisane na tym urządzeniu.') + ' Tego nie da się cofnąć.</p>' +
      '<p class="small muted">Chcesz zachować treningi? Najpierw zrób kopię: Ustawienia ⚙ → Kopiuj kopię zapasową.</p>' +
      (haslo ? '<label class="fld">Hasło – potwierdzenie<input class="inp" id="k-haslo" type="password" autocomplete="current-password"></label>' : u ? '<p class="small muted">Potwierdzisz to logowaniem Google.</p>' : '') +
      '<button type="button" class="btn primary danger block" data-c="usunTak">' + (u ? 'Usuń konto na zawsze' : 'Usuń dane z tego urządzenia') + '</button><button type="button" class="btn ghost block" data-c="x">Anuluj</button>');
  }
  async function akcja(c) {
    const { m, auth, db } = await laduj();
    const mail = ((okno.querySelector('#k-mail') || {}).value || '').trim(), haslo = (okno.querySelector('#k-haslo') || {}).value || '';
    const zg = okno.querySelector('#k-zgoda');
    if ((c === 'google' || c === 'nowe') && !zg.checked) { zg.closest('label').classList.add('brak'); return info('Zaznacz zgodę powyżej – bez niej nie mogę zapisywać Twoich treningów na koncie.'); }
    if (c === 'usun') return usun();
    info('Chwila…');
    try {
      if (c === 'usunTak') {
        const u = auth.currentUser;
        if (u) {
          const uid = u.uid;
          try {
            if (u.providerData.some(p => p.providerId === 'password')) await m.signInWithEmailAndPassword(auth, u.email, haslo);
            else { const p = new m.GoogleAuthProvider(); p.setCustomParameters({ login_hint: u.email || '' }); await m.signInWithPopup(auth, p); }
          } catch (e) { if (e.code !== 'auth/popup-blocked' && e.code !== 'auth/operation-not-supported-in-this-environment') throw e; } // bez okienka: uda się, jeśli logowanie było niedawno
          if (!auth.currentUser || auth.currentUser.uid !== uid) { await m.signOut(auth); sessionStorage.setItem(WYCZYSC, '1'); info('Wybrano inne konto – nic nie usunąłem. Zaloguj się ponownie.'); return setTimeout(() => location.reload(), 2500); }
          STOP = true;
          const col = m.collection(db, 'data/users/' + uid);
          for (let i = 0; i < 3; i++) { const q = await m.getDocs(col); if (q.empty) break; await Promise.all(q.docs.map(d => m.deleteDoc(d.ref))); } // drugi przebieg łapie zapis, który był w drodze
          await auth.currentUser.delete();
        }
        sessionStorage.setItem(WYCZYSC, 'wszystko'); localStorage.setItem(POMIN, '1');
        info('Usunięte. Aplikacja uruchomi się od nowa…'); return setTimeout(() => location.reload(), 1500);
      }
      if (c === 'google') {
        const p = new m.GoogleAuthProvider();
        try { await m.signInWithPopup(auth, p); }
        catch (e) { if (e.code !== 'auth/popup-blocked' && e.code !== 'auth/operation-not-supported-in-this-environment') throw e; await m.signInWithRedirect(auth, p); return; }
      } else if (c === 'zaloguj') await m.signInWithEmailAndPassword(auth, mail, haslo);
      else if (c === 'nowe') await m.createUserWithEmailAndPassword(auth, mail, haslo);
      else if (c === 'reset') { await m.sendPasswordResetEmail(auth, mail); return info('Wysłałem link do zmiany hasła na ' + mail + '.'); }
      else if (c === 'wyloguj') {
        let d = {}; try { d = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { }
        if ((d.dirty || []).length && !confirm('Część zmian nie zdążyła się jeszcze zapisać w chmurze. Wylogować mimo to?')) return info('');
        await m.signOut(auth); sessionStorage.setItem(WYCZYSC, '1');
      }
      location.reload(); // app.js łączy się z chmurą przy starcie
    } catch (e) { info(BLEDY[e.code] || 'Błąd: ' + (e.code || e.message)); }
  }

  // dla ustawień w app.js (zębatka u góry): kto jest zalogowany i otwarcie okna konta
  window.KONTO = { otworz: () => otworz().catch(() => { }), kto: () => laduj().then(f => f.kto), usun: () => usun().catch(() => { }) };

  const st = document.getElementById('sync');
  st.setAttribute('role', 'button'); st.tabIndex = 0; st.title = 'Konto i zapis w chmurze'; st.style.cursor = 'pointer';
  st.addEventListener('click', () => otworz().catch(() => { }));
  st.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); otworz().catch(() => { }); } });
  laduj().then(f => f.kto).then(u => { if (!u && !localStorage.getItem(POMIN)) otworz(); }, () => { });
})();
