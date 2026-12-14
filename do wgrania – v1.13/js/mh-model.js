/* ==========================================================================
   mh-model.js — model „aplikacyjny” z mięśniami z mapy 2D (anatomia.js)
   --------------------------------------------------------------------------
   1. Ciało i szkielet z mh-cialo.js (dane MakeHuman, CC0).
   2. Głowa wygładzona jak u manekina (zamknięte oczodoły, bez rysów twarzy).
   3. Pozycja anatomiczna (ręce wzdłuż ciała, dłonie do przodu) i silnik pozy:
      ruchy stawów podajemy w osiach anatomicznych (X = lewa strona, Y = góra,
      Z = przód), w układzie segmentu-rodzica.
   4. Mapa 2D (240 × 480) rzutowana na ciało w pozycji anatomicznej: tułów
      wg wysokości, ręce i nogi wzdłuż kości. Każdy wierzchołek dostaje
      współrzędne mapy (aMap) i stronę przód/tył (aSide).
   5. Tekstury z kształtów 2D: kolor, wysokość (wypukłe mięśnie i rowki)
      i maska podświetlenia (R = główne, G = pomocnicze, B = wybrany).
   ========================================================================== */
import * as THREE from 'three';
import { wczytajCialo } from './mh-cialo.js';

const TW = 1024, TH = 2048, SK = TW / 240;
const d2r = d => d * Math.PI / 180;
const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const qAx = (ax, kat) => new THREE.Quaternion().setFromAxisAngle(ax, kat);
export const OS = { X: v3(1, 0, 0), Y: v3(0, 1, 0), Z: v3(0, 0, 1) };

// ---------- grupy kości ----------
const PALCE = ['thumb', 'index', 'middle', 'ring', 'pinky'];
const strona = n => /_l$/.test(n) ? 'l' : /_r$/.test(n) ? 'r' : '';
function region(n) {
  if (/^(upperarm|lowerarm|hand)_/.test(n) || PALCE.some(p => n.startsWith(p + '_'))) return 'reka';
  if (/^(thigh|calf|foot|ball)_/.test(n)) return 'noga';
  return 'tulow';
}

// ---------- 2D: punkty orientacyjne mapy (lewa strona ciała = prawa połowa obrazka przodu) ----------
const M2 = {
  y: [[0, 472], ['kostka', 444], ['kolano', 345], ['biodro', 230], ['bark', 106], ['szyja', 78], ['glowa', 42], ['czubek', 8]],
  reka: [[172, 108], [180, 184], [193, 245], [198, 286]],           // bark, łokieć, nadgarstek, czubek palców
  szer: [[8, 0], [20, 15], [34, 20], [52, 16], [64, 11], [76, 15], [84, 34], [100, 50], [112, 46], [126, 40], [150, 41], [176, 36], [204, 30], [232, 39], [246, 42]],
  noga: { x: 142, polSzer: [[230, 22], [290, 20], [345, 11], [380, 12], [446, 7], [472, 9]] },
  rekaPolSzer: [[0, 12], [1, 9], [2, 7], [3, 6]]                    // w jednostkach mapy, wzdłuż łańcucha (indeks segmentu)
};
const lin = (tab, x) => {                                            // interpolacja liniowa po tablicy [[x, y], ...] (x rosnąco)
  if (x <= tab[0][0]) return tab[0][1];
  for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [a, b] = [tab[i - 1], tab[i]]; return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); }
  return tab[tab.length - 1][1];
};

export async function zbudujModel(opcje) {
  const o = Object.assign({ kolorBaza: '#cfd5de', kolorSkora: '#e7eaef' }, opcje);
  const C = await wczytajCialo(o.cialo);
  const { kosci, lista, indeks } = C;
  zamknijOtwory(C);
  wygladzGlowe(C);
  const geo = C.geo;
  geo.computeVertexNormals();

  const mesh = new THREE.SkinnedMesh(geo, new THREE.MeshBasicMaterial());
  mesh.add(lista[0]); mesh.bind(new THREE.Skeleton(lista));
  mesh.frustumCulled = false;

  // ---------- pozycja anatomiczna: korekty N (absolutne obroty w świecie) ----------
  const N = {};
  const glowa = n => kosci[n].userData.glowa, ogon = n => kosci[n].userData.ogon;
  const kier = n => ogon(n).clone().sub(glowa(n)).normalize();
  for (const s of ['l', 'r']) {
    const sx = s === 'l' ? 1 : -1;
    const tUa = v3(sx * Math.sin(d2r(7)), -Math.cos(d2r(7)), 0), Nua = new THREE.Quaternion().setFromUnitVectors(kier('upperarm_' + s), tUa);
    N['upperarm_' + s] = Nua;
    const tFa = v3(sx * Math.sin(d2r(11)), -Math.cos(d2r(11)), 0);
    const al = new THREE.Quaternion().setFromUnitVectors(kier('lowerarm_' + s), tFa);
    const a = glowa('index_01_' + s).clone().sub(glowa('pinky_01_' + s)).applyQuaternion(al);
    const ap = a.sub(tFa.clone().multiplyScalar(a.dot(tFa))).normalize();
    const cel = v3(sx, 0, 0); cel.sub(tFa.clone().multiplyScalar(cel.dot(tFa))).normalize();
    const kat = Math.atan2(ap.clone().cross(cel).dot(tFa), ap.dot(cel));
    N['lowerarm_' + s] = qAx(tFa, kat).multiply(al);
  }
  const Nb = n => { let b = kosci[n]; while (b && b.isBone) { if (N[b.name]) return N[b.name]; b = b.parent; } return new THREE.Quaternion(); };

  // ---------- silnik pozy ----------
  const T = {}, W = {}, I = new THREE.Quaternion();
  const przes = {};                                                  // dodatkowe przesunięcia (np. miednica w przysiadzie)
  function pozuj(ruchy, przesuniecia) {
    ruchy = ruchy || {};
    for (const b of lista) {
      const p = b.parent && b.parent.isBone ? b.parent.name : null;
      const Tp = p ? T[p] : I, Wp = p ? W[p] : I;
      T[b.name] = Tp.clone().multiply(ruchy[b.name] || I);
      W[b.name] = T[b.name].clone().multiply(Nb(b.name));
      b.quaternion.copy(Wp.clone().invert().multiply(W[b.name]));
      const baza = b.userData.baza || (b.userData.baza = b.position.clone());
      b.position.copy(baza);
      const dp = (przesuniecia || {})[b.name];
      if (dp) b.position.add(dp.clone().applyQuaternion(Wp.clone().invert()));   // dp w osiach świata
    }
    mesh.updateMatrixWorld(true);
  }
  pozuj({});

  // ---------- rzut mapy 2D w pozycji anatomicznej ----------
  const nv = geo.attributes.position.count, P0 = new Float32Array(nv * 3), tmp = new THREE.Vector3();
  for (let i = 0; i < nv; i++) { mesh.getVertexPosition(i, tmp); P0[i * 3] = tmp.x; P0[i * 3 + 1] = tmp.y; P0[i * 3 + 2] = tmp.z; }
  const gN = new THREE.BufferGeometry(); gN.setAttribute('position', new THREE.BufferAttribute(P0, 3)); gN.setIndex(geo.index); gN.computeVertexNormals();
  const N0 = gN.attributes.normal.array;
  const wp = n => kosci[n].getWorldPosition(new THREE.Vector3());
  const yLm = { kostka: wp('foot_l').y, kolano: wp('calf_l').y, biodro: wp('thigh_l').y, bark: wp('upperarm_l').y, szyja: wp('neck_01').y, glowa: wp('head').y, czubek: 0 };
  for (let i = 0; i < nv; i++) yLm.czubek = Math.max(yLm.czubek, P0[i * 3 + 1]);
  const yTab = M2.y.map(([k, Y]) => [typeof k === 'number' ? k : yLm[k], Y]).sort((a, b) => a[0] - b[0]);
  const Ymap = y => lin(yTab, y);

  const si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array;
  const reg = lista.map(b => region(b.name)), str = lista.map(b => strona(b.name));
  // profil szerokości tułowia (MH) w funkcji Y mapy
  const prof = new Float32Array(480).fill(0);
  for (let i = 0; i < nv; i++) {
    let wr = 0; for (let k = 0; k < 4; k++) if (reg[si[i * 4 + k]] === 'reka') wr += sw[i * 4 + k];
    if (wr > 0.5) continue;
    const Y = Math.round(Ymap(P0[i * 3 + 1])); if (Y < 0 || Y >= 480) continue;
    prof[Y] = Math.max(prof[Y], Math.abs(P0[i * 3]));
  }
  const prof2 = new Float32Array(480);
  for (let Y = 0; Y < 480; Y++) { let s = 0, n = 0; for (let k = -6; k <= 6; k++) { const v = prof[Y + k]; if (v > 0) { s += v; n++; } } prof2[Y] = n ? s / n : 0; }
  const skalaT = Y => { const m = prof2[Math.max(0, Math.min(479, Math.round(Y)))] || 0.15; return m > 0.01 ? lin(M2.szer, Y) / m : 300; };

  // łańcuchy kończyn w pozycji anatomicznej (współrzędne XY, lewa strona)
  const lancRekaL = ['upperarm_l', 'lowerarm_l', 'hand_l'].map(n => wp(n)).concat([wp('middle_03_l').add(kier('middle_03_l').multiplyScalar(0.025))]);
  const lancNogaL = ['thigh_l', 'calf_l', 'foot_l'].map(n => wp(n));
  const wReg = (i, r) => { let w = 0; for (let k = 0; k < 4; k++) if (reg[si[i * 4 + k]] === r) w += sw[i * 4 + k]; return w; };
  const polSzerMH = (lanc, i0, i1, r) => {                            // „półszerokość” segmentu w MH (do skali)
    let s = 0, n = 0; const A = lanc[i0], B = lanc[i1], ab = B.clone().sub(A); const L2 = ab.lengthSq();
    for (let i = 0; i < nv; i++) {
      if (P0[i * 3] < 0 || wReg(i, r) < 0.9) continue;
      const px = P0[i * 3] - A.x, py = P0[i * 3 + 1] - A.y, t = (px * ab.x + py * ab.y) / L2;
      if (t < 0.35 || t > 0.65) continue;
      const dx = px - t * ab.x, dy = py - t * ab.y, d = Math.hypot(dx, dy); if (d > 0.12) continue;
      s = Math.max(s, d); n++;
    }
    return s || 0.05;
  };
  const kReka = [polSzerMH(lancRekaL, 0, 1, 'reka'), polSzerMH(lancRekaL, 1, 2, 'reka'), polSzerMH(lancRekaL, 2, 3, 'reka')];
  const kNoga = [polSzerMH(lancNogaL, 0, 1, 'noga'), polSzerMH(lancNogaL, 1, 2, 'noga')];

  function rzutLancuch(x, y, lanc, cel, kSzer, polSzer2) {           // → [X, Y] mapy (lewa strona)
    let best = null;
    for (let s = 0; s < lanc.length - 1; s++) {
      const A = lanc[s], B = lanc[s + 1], abx = B.x - A.x, aby = B.y - A.y, L2 = abx * abx + aby * aby;
      let t = ((x - A.x) * abx + (y - A.y) * aby) / L2;
      const tc = Math.max(s === 0 ? -0.6 : 0, Math.min(s === lanc.length - 2 ? 1.4 : 1, t));
      const px = A.x + abx * tc, py = A.y + aby * tc, d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { s, t: tc, d, sg: Math.sign((x - px) * (-aby) + (y - py) * abx) || 1 };
    }
    const { s, t, sg } = best, A2 = cel[s], B2 = cel[s + 1], ex = B2[0] - A2[0], ey = B2[1] - A2[1], L = Math.hypot(ex, ey);
    const nx = ey / L, ny = -ex / L;                                  // prostopadła (w stronę boczną)
    const A = lanc[s], B = lanc[s + 1], perp = v3(-(B.y - A.y), B.x - A.x, 0).normalize();
    const d = (x - (A.x + (B.x - A.x) * t)) * perp.x + (y - (A.y + (B.y - A.y) * t)) * perp.y;
    const k = polSzer2(s, t) / kSzer[s];
    return [A2[0] + ex * t + nx * d * k, A2[1] + ey * t + ny * d * k];
  }
  const celReka = M2.reka, polSzerReka = (s, t) => lin(M2.rekaPolSzer, s + t);
  const aMap = new Float32Array(nv * 2), aSide = new Float32Array(nv), aRestX = new Float32Array(nv), aMus = new Float32Array(nv);
  for (let i = 0; i < nv; i++) {
    const x = P0[i * 3], y = P0[i * 3 + 1], ax = Math.abs(x), lewa = x >= 0;
    let wt = 0, wr = 0, wn = 0;
    for (let k = 0; k < 4; k++) { const r = reg[si[i * 4 + k]], w = sw[i * 4 + k]; if (r === 'tulow') wt += w; else if (r === 'reka') wr += w; else wn += w; }
    let X = 0, Y = 0, ws = 0;
    if (wt > 0) { const Yt = Ymap(y); X += wt * (120 + ax * skalaT(Yt)); Y += wt * Yt; ws += wt; }
    if (wr > 0) { const [Xr, Yr] = rzutLancuch(ax, y, lancRekaL, celReka, kReka, polSzerReka); X += wr * Xr; Y += wr * Yr; ws += wr; }
    if (wn > 0) {
      const Yn = Ymap(y), seg = y > lancNogaL[1].y ? 0 : 1, A = lancNogaL[seg], B = lancNogaL[Math.min(2, seg + 1)];
      const t = B.y === A.y ? 0 : (y - A.y) / (B.y - A.y), axX = A.x + (B.x - A.x) * Math.max(0, Math.min(1, t));
      const k = lin(M2.noga.polSzer, Yn) / kNoga[seg] * 1.0;
      X += wn * (M2.noga.x + (ax - axX) * k); Y += wn * Yn; ws += wn;
    }
    X /= ws; Y /= ws;
    if (!lewa) X = 240 - X;
    aMap[i * 2] = X / 240; aMap[i * 2 + 1] = 1 - Y / 480;
    aSide[i] = N0[i * 3 + 2]; aRestX[i] = x;
    let wh = 0; for (let k = 0; k < 4; k++) if (si[i * 4 + k] === indeks.head) wh += sw[i * 4 + k];
    aMus[i] = 1 - Math.min(1, Math.max(0, (wh - 0.2) / 0.5));
  }
  geo.setAttribute('aMus', new THREE.BufferAttribute(aMus, 1));
  geo.setAttribute('aMap', new THREE.BufferAttribute(aMap, 2));
  geo.setAttribute('aSide', new THREE.BufferAttribute(aSide, 1));
  geo.setAttribute('aRestX', new THREE.BufferAttribute(aRestX, 1));
  // wciąganie brzucha (mięsień poprzeczny): przód brzucha między pępkiem a mostkiem
  const aBrzuch = new Float32Array(nv);
  for (let i = 0; i < nv; i++) {
    const X = aMap[i * 2] * 240, Y = (1 - aMap[i * 2 + 1]) * 480, nz = N0[i * 3 + 2];
    if (nz < 0.2) continue;
    const dy = (Y - 192) / 42, dx = (Math.abs(X - 120)) / 30, r = dx * dx + dy * dy;
    if (r < 1) aBrzuch[i] = (1 - r) * (1 - r) * 0.035 * nz;
  }
  geo.setAttribute('aBrzuch', new THREE.BufferAttribute(aBrzuch, 1));

  // ---------- tekstury z mapy 2D ----------
  const A = window.ANAT;
  const sciezki = w => A.KSZ[w].map(k => ({ m: k.m, w: k.w, p: new Path2D(k.d) }));
  const PS = { przod: sciezki('przod'), tyl: sciezki('tyl') };
  const pow = w => PS[w].filter(k => k.w !== 'd');
  const plotno = () => { const c = document.createElement('canvas'); c.width = TW; c.height = TH; return c; };
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; return t; };

  // wysokość: każdy mięsień to „kopuła” (rozmyty kształt przycięty do kształtu) → brzusiec wyżej, brzegi = rowki
  const bbox = d => { const n = d.match(/-?\d+(\.\d+)?/g).map(Number); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i + 1 < n.length; i += 2) { x0 = Math.min(x0, n[i]); x1 = Math.max(x1, n[i]); y0 = Math.min(y0, n[i + 1]); y1 = Math.max(y1, n[i + 1]); } return [x0, y0, x1, y1]; };
  for (const w of ['przod', 'tyl']) A.KSZ[w].forEach((k, i) => { PS[w][i].bb = bbox(k.d); });
  function malujWysokosc(w) {
    const c = plotno(), g = c.getContext('2d');
    g.fillStyle = '#6b6b6b'; g.fillRect(0, 0, TW, TH);
    for (const k of pow(w)) {
      const [x0, y0, x1, y1] = k.bb, pad = 4, cw = Math.ceil((x1 - x0 + 2 * pad) * SK), ch = Math.ceil((y1 - y0 + 2 * pad) * SK);
      if (cw <= 0 || ch <= 0 || cw > TW * 1.2) continue;
      const m = document.createElement('canvas'); m.width = cw; m.height = ch; const h = m.getContext('2d');
      const r = Math.min(3.2, 0.22 * Math.min(x1 - x0, y1 - y0) / 2 + 0.9);   // promień rozmycia ~ wielkość mięśnia (połowa szerokości kształtu jest liczona z obu stron)
      h.fillStyle = '#000'; h.fillRect(0, 0, cw, ch);
      h.setTransform(SK, 0, 0, SK, (pad - x0) * SK, (pad - y0) * SK);
      h.filter = 'blur(' + (r * SK).toFixed(1) + 'px)'; h.fillStyle = '#fff'; h.fill(k.p); h.fill(k.p); h.filter = 'none';
      h.globalCompositeOperation = 'destination-in'; h.fill(k.p);
      g.drawImage(m, (x0 - pad) * SK, (y0 - pad) * SK);
    }
    const c2 = plotno(), g2 = c2.getContext('2d'); g2.filter = 'blur(' + (SK * 0.55).toFixed(1) + 'px)'; g2.drawImage(c, 0, 0);
    return c2;
  }
  function malujKolor(w) {
    const c = plotno(), g = c.getContext('2d');
    g.fillStyle = o.kolorSkora; g.fillRect(0, 0, TW, TH); g.setTransform(SK, 0, 0, SK, 0, 0); g.lineJoin = 'round';
    const hue = id => { let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
    g.strokeStyle = 'rgba(60,70,90,.30)'; g.lineWidth = 0.55;
    for (const k of pow(w)) { g.fillStyle = o.debug ? `hsl(${hue(k.m)},70%,62%)` : o.kolorBaza; g.fill(k.p); g.stroke(k.p); }
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fill(new Path2D(A.NEUTR[w]));
    return c;
  }
  const kreski = (() => { const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(-4, 20); g.lineTo(20, -4); g.stroke(); return c; })();
  const maskaC = { przod: plotno(), tyl: plotno() };
  function malujMaske(w, gl, po, wyb) {
    const c = maskaC[w], g = c.getContext('2d');
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.filter = 'none'; g.fillStyle = '#000'; g.fillRect(0, 0, TW, TH);
    g.globalCompositeOperation = 'lighter'; g.setTransform(SK, 0, 0, SK, 0, 0);
    const wzor = g.createPattern(kreski, 'repeat');
    const rysuj = (ids, kol) => {
      for (const k of PS[w]) {
        if (!ids.has(k.m)) continue;
        const gleboki = k.w === 'd', maPow = PS[w].some(x => x.m === k.m && x.w !== 'd');
        if (gleboki && maPow) continue;                               // mięsień widoczny: wystarczy kształt powierzchowny
        if (gleboki) {                                                // tylko głęboki: kreskowanie („pod spodem”)
          const c2 = document.createElement('canvas'); c2.width = TW; c2.height = TH; const h = c2.getContext('2d');
          h.setTransform(SK, 0, 0, SK, 0, 0); h.fillStyle = kol; h.fill(k.p); h.globalCompositeOperation = 'destination-in'; h.setTransform(1, 0, 0, 1, 0, 0); h.fillStyle = wzor; h.fillRect(0, 0, TW, TH);
          g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 0.9; g.drawImage(c2, 0, 0); g.globalAlpha = 1; g.setTransform(SK, 0, 0, SK, 0, 0);
          g.strokeStyle = kol; g.lineWidth = 0.8; g.stroke(k.p);
        } else { g.fillStyle = kol; g.fill(k.p); }
      }
    };
    rysuj(po, '#00ff00'); rysuj(gl, '#ff0000'); rysuj(wyb, '#0000ff');
    return c;
  }
  const T_kol = { przod: tex(malujKolor('przod')), tyl: tex(malujKolor('tyl')) };
  const T_wys = { przod: tex(malujWysokosc('przod')), tyl: tex(malujWysokosc('tyl')) };
  malujMaske('przod', new Set(), new Set(), new Set()); malujMaske('tyl', new Set(), new Set(), new Set());
  const T_mas = { przod: tex(maskaC.przod), tyl: tex(maskaC.tyl) };

  // ---------- materiał ----------
  const U = {
    kolF: { value: T_kol.przod }, kolB: { value: T_kol.tyl }, wysF: { value: T_wys.przod }, wysB: { value: T_wys.tyl },
    masF: { value: T_mas.przod }, masB: { value: T_mas.tyl },
    uBump: { value: 0.02 }, uAkt: { value: 1 }, uWciag: { value: 0 }, uStrona: { value: 0 },
    cSkora: { value: new THREE.Color(o.kolorSkora) }, cGl: { value: new THREE.Color('#e03131') }, cPo: { value: new THREE.Color('#f59f00') }, cWyb: { value: new THREE.Color('#2149c4') }
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: `
      #include <common>
      #include <skinning_pars_vertex>
      attribute vec2 aMap; attribute float aSide; attribute float aRestX; attribute float aBrzuch; attribute float aMus;
      uniform float uWciag;
      varying vec2 vMap; varying float vSide; varying float vRestX; varying vec3 vN; varying vec3 vV; varying float vMus;
      void main() {
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        transformed.z -= aBrzuch * uWciag;
        #include <skinning_vertex>
        #include <project_vertex>
        vMap = aMap; vSide = aSide; vRestX = aRestX; vN = normalize(transformedNormal); vV = mvPosition.xyz; vMus = aMus;
      }`,
    fragmentShader: `
      uniform sampler2D kolF, kolB, wysF, wysB, masF, masB;
      uniform float uBump, uAkt, uStrona; uniform vec3 cGl, cPo, cWyb, cSkora;
      varying vec2 vMap; varying float vSide; varying float vRestX; varying vec3 vN; varying vec3 vV; varying float vMus;
      float sF;
      vec2 uvB(vec2 u) { return vec2(1.0 - u.x, u.y); }
      float wys(vec2 u) { return mix(0.42, mix(texture2D(wysB, uvB(u)).r, texture2D(wysF, u).r, sF), vMus); }
      void main() {
        sF = smoothstep(-0.28, 0.28, vSide);
        vec3 kol = mix(cSkora, mix(texture2D(kolB, uvB(vMap)).rgb, texture2D(kolF, vMap).rgb, sF), vMus);
        vec3 ms = mix(texture2D(masB, uvB(vMap)).rgb, texture2D(masF, vMap).rgb, sF) * vMus;
        float strona = uStrona == 0.0 ? 1.0 : step(0.0, vRestX * uStrona);
        // bump z mapy wysokości (rowki między mięśniami, wypukłe brzuśce)
        vec2 dx = dFdx(vMap), dy = dFdy(vMap); float h0 = wys(vMap);
        vec2 dH = vec2(wys(vMap + dx) - h0, wys(vMap + dy) - h0) * uBump;
        vec3 sx = dFdx(vV), sy = dFdy(vV), n = normalize(vN);
        if (!gl_FrontFacing) n = -n;
        vec3 r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1);
        vec3 grad = sign(det) * (dH.x * r1 + dH.y * r2);
        n = normalize(abs(det) * n - grad);
        // podświetlenie
        float aG = ms.r * strona, aP = ms.g * strona * (1.0 - ms.r);
        kol = mix(kol, cPo, aP * (0.55 + 0.35 * uAkt));
        kol = mix(kol, cGl, aG * (0.62 + 0.38 * uAkt));
        kol = mix(kol, cWyb, ms.b * 0.75);
        // światło (studio, względem kamery)
        vec3 V = normalize(-vV), L1 = normalize(vec3(0.45, 0.65, 0.62)), L2 = normalize(vec3(-0.6, 0.15, 0.4));
        float hemi = 0.5 + 0.5 * n.y, dif = max(dot(n, L1), 0.0), dif2 = max(dot(n, L2), 0.0);
        float ao = mix(0.78, 1.0, smoothstep(0.42, 0.72, h0));
        vec3 amb = mix(vec3(0.36, 0.38, 0.43), vec3(0.62, 0.64, 0.68), hemi);
        float sp = pow(max(dot(n, normalize(L1 + V)), 0.0), 30.0) * 0.12;
        float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0) * 0.22;
        vec3 c = kol * (amb * ao + 0.62 * dif + 0.18 * dif2) + sp + rim * vec3(0.85, 0.9, 1.0);
        gl_FragColor = vec4(c, 1.0);
      }`,
    extensions: { derivatives: true }
  });
  mesh.material = mat;

  // ---------- głowa manekina („jajo”), przypięta do kości głowy ----------
  if (C.jajo) {
    const g = new THREE.SphereGeometry(1, 56, 40), p = g.attributes.position, [rx, ry, rz] = C.jajo.r;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const zw = y < 0 ? 1 + 0.22 * y : 1;                            // węższa żuchwa
      const ty = 1 + (z < 0 && y > -0.2 ? 0.07 * (-z) : 0);            // tył czaszki pełniejszy
      x *= zw; z *= zw * ty; if (y < -0.3) z += 0.12 * (y + 0.3);      // broda lekko cofnięta
      p.setXYZ(i, x * rx, y * ry, z * rz);
    }
    g.computeVertexNormals();
    const n = p.count;
    g.setAttribute('aMap', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
    g.setAttribute('aSide', new THREE.BufferAttribute(new Float32Array(n).fill(1), 1));
    g.setAttribute('aRestX', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('aBrzuch', new THREE.BufferAttribute(new Float32Array(n), 1));
    g.setAttribute('aMus', new THREE.BufferAttribute(new Float32Array(n), 1));
    const jajo = new THREE.Mesh(g, mat);
    const hb = kosci.head, hw = hb.getWorldPosition(new THREE.Vector3());
    jajo.position.set(C.jajo.c[0] - hw.x, C.jajo.c[1] - hw.y, C.jajo.c[2] - hw.z);
    hb.add(jajo);
  }

  // ---------- API ----------
  const stawPoz = n => kosci[n].getWorldPosition(new THREE.Vector3());
  function podswietl(glowne, pomocnicze, wybrany, stronaCiala) {
    const g = new Set(glowne || []), p = new Set(pomocnicze || []), w = new Set(wybrany ? [wybrany] : []);
    for (const s of ['przod', 'tyl']) { malujMaske(s, g, p, w); T_mas[s].needsUpdate = true; }
    U.uStrona.value = stronaCiala === 'l' ? 1 : stronaCiala === 'r' ? -1 : 0;
  }
  const hit = document.createElement('canvas').getContext('2d');
  function miesienZTrafienia(tr) {                                   // tr: wynik Raycaster.intersectObject
    if (!tr || !tr.face) return null;
    const { a, b, c } = tr.face, bc = tr.barycoord || new THREE.Vector3(1 / 3, 1 / 3, 1 / 3);
    const u = aMap[a * 2] * bc.x + aMap[b * 2] * bc.y + aMap[c * 2] * bc.z, v = aMap[a * 2 + 1] * bc.x + aMap[b * 2 + 1] * bc.y + aMap[c * 2 + 1] * bc.z;
    const side = aSide[a] * bc.x + aSide[b] * bc.y + aSide[c] * bc.z, przod = side >= 0;
    const X = (przod ? u : 1 - u) * 240, Y = (1 - v) * 480, l = PS[przod ? 'przod' : 'tyl'].filter(k => k.w !== 'd');
    for (let i = l.length - 1; i >= 0; i--) if (hit.isPointInPath(l[i].p, X, Y)) return l[i].m;
    return null;
  }
  return { mesh, kosci, lista, pozuj, T, W, stawPoz, podswietl, miesienZTrafienia, U, info: Object.assign(C.info, { yLm, yTab, kReka, kNoga, otwory: C.otwory || 0, prof: Array.from({ length: 25 }, (_, i) => [i * 10, +(prof2[i * 10] || 0).toFixed(3), lin(M2.szer, i * 10)]) }), P0 };
}

// ---------- zamykanie otworów na głowie (oczy, usta) ----------
function zamknijOtwory(C) {
  const geo = C.geo, idx = Array.from(geo.index.array), pos = geo.attributes.position.array, nv = pos.length / 3;
  const kraw = new Map(), skier = new Set();
  for (let f = 0; f < idx.length; f += 3) for (let k = 0; k < 3; k++) {
    const a = idx[f + k], b = idx[f + (k + 1) % 3], key = a < b ? a + '_' + b : b + '_' + a;
    skier.add(a + '>' + b);
    const e = kraw.get(key); if (e) e.n++; else kraw.set(key, { a, b, n: 1 });
  }
  const nast = new Map();
  for (const e of kraw.values()) if (e.n === 1) { (nast.get(e.a) || nast.set(e.a, []).get(e.a)).push(e.b); (nast.get(e.b) || nast.set(e.b, []).get(e.b)).push(e.a); }
  const odw = new Set(), petle = [];
  for (const s of nast.keys()) {
    if (odw.has(s)) continue;
    const p = [s]; odw.add(s); let prev = -1, cur = s;
    for (;;) { const nx = (nast.get(cur) || []).find(x => x !== prev && (!odw.has(x) || (x === s && p.length > 2))); if (nx == null || nx === s) break; p.push(nx); odw.add(nx); prev = cur; cur = nx; }
    if (p.length >= 3) petle.push(p);
  }
  const hi = C.indeks.head, si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array;
  const wG = v => { let w = 0; for (let k = 0; k < 4; k++) if (si[v * 4 + k] === hi) w += sw[v * 4 + k]; return w; };
  const nowe = [];
  for (const p of petle) {
    if (p.reduce((t, v) => t + wG(v), 0) / p.length < 0.5 || p.length > 120) continue;
    const c = [0, 0, 0]; for (const v of p) for (let k = 0; k < 3; k++) c[k] += pos[v * 3 + k] / p.length;
    nowe.push({ c, p, w: p[0] });
  }
  if (!nowe.length) return;
  const n2 = nv + nowe.length, P = new Float32Array(n2 * 3), SI = new Uint16Array(n2 * 4), SW = new Float32Array(n2 * 4);
  P.set(pos); SI.set(si); SW.set(sw);
  nowe.forEach((h, j) => {
    const v = nv + j; P.set(h.c, v * 3); SI.set(si.slice(h.w * 4, h.w * 4 + 4), v * 4); SW.set(sw.slice(h.w * 4, h.w * 4 + 4), v * 4);
    for (let i = 0; i < h.p.length; i++) { const a = h.p[i], b = h.p[(i + 1) % h.p.length]; if (skier.has(a + '>' + b)) idx.push(b, a, v); else idx.push(a, b, v); }
  });
  C.dom = null;
  geo.setAttribute('position', new THREE.BufferAttribute(P, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(SI, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(SW, 4));
  geo.setIndex(n2 > 65535 ? new THREE.BufferAttribute(new Uint32Array(idx), 1) : new THREE.BufferAttribute(new Uint16Array(idx), 1));
  C.otwory = nowe.length;
}

// ---------- wygładzenie głowy (Taubin: bez kurczenia) ----------
function wygladzGlowe(C) {
  const geo = C.geo, idx = geo.index.array, pos = geo.attributes.position.array, nv = pos.length / 3;
  const hi = C.indeks.head, nb = C.indeks.neck_01, si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array;
  const f = new Float32Array(nv);
  for (let v = 0; v < nv; v++) { let w = 0; for (let k = 0; k < 4; k++) { const b = si[v * 4 + k]; if (b === hi) w += sw[v * 4 + k]; } f[v] = Math.min(1, Math.max(0, (w - 0.45) / 0.4)); }
  const sas = Array.from({ length: nv }, () => new Set());
  for (let i = 0; i < idx.length; i += 3) for (let k = 0; k < 3; k++) { const a = idx[i + k], b = idx[i + (k + 1) % 3]; sas[a].add(b); sas[b].add(a); }
  const S = sas.map(s => Array.from(s)), tmp = new Float32Array(nv * 3);
  const krok = l => {
    for (let v = 0; v < nv; v++) {
      if (!f[v]) { tmp[v * 3] = pos[v * 3]; tmp[v * 3 + 1] = pos[v * 3 + 1]; tmp[v * 3 + 2] = pos[v * 3 + 2]; continue; }
      const L = S[v]; let x = 0, y = 0, z = 0; for (const u of L) { x += pos[u * 3]; y += pos[u * 3 + 1]; z += pos[u * 3 + 2]; }
      const n = L.length || 1, k = l * f[v];
      tmp[v * 3] = pos[v * 3] + k * (x / n - pos[v * 3]); tmp[v * 3 + 1] = pos[v * 3 + 1] + k * (y / n - pos[v * 3 + 1]); tmp[v * 3 + 2] = pos[v * 3 + 2] + k * (z / n - pos[v * 3 + 2]);
    }
    pos.set(tmp);
  };
  for (let it = 0; it < 20; it++) { krok(0.6); krok(-0.63); }
  // wymiary głowy (bez nosa: percentyle) → „jajo” manekina; twarz chowamy pod spód (ściśnięcie do środka)
  const xs = [], ys = [], zs = [];
  for (let v = 0; v < nv; v++) if (f[v] >= 1) { xs.push(pos[v * 3]); ys.push(pos[v * 3 + 1]); zs.push(pos[v * 3 + 2]); }
  if (!xs.length) return;
  const pc = (a, q) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(q * (s.length - 1))]; };
  const x0 = pc(xs, 0.01), x1 = pc(xs, 0.99), y0 = pc(ys, 0.0), y1 = pc(ys, 1), z0 = pc(zs, 0.01), z1 = pc(zs, 0.93);
  const c = [(x0 + x1) / 2, (y0 + y1) / 2 - 0.006, (z0 + z1) / 2 - 0.002];
  C.jajo = { c, r: [(x1 - x0) / 2 * 0.97, (y1 - y0) / 2 * 1.06, (z1 - z0) / 2 * 1.02] };
  for (let v = 0; v < nv; v++) {
    let w = 0; for (let k = 0; k < 4; k++) if (si[v * 4 + k] === hi) w += sw[v * 4 + k];
    const fs = Math.min(1, Math.max(0, (w - 0.15) / 0.35)); if (!fs) continue;
    const k = 1 - 0.3 * fs; for (let j = 0; j < 3; j++) pos[v * 3 + j] = c[j] + (pos[v * 3 + j] - c[j]) * k;
  }
  geo.attributes.position.needsUpdate = true;
}
