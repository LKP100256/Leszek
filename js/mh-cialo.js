/* ==========================================================================
   mh-cialo.js — ciało z danych MakeHuman (CC0) składane w przeglądarce
   --------------------------------------------------------------------------
   Pliki w prototypy/mh/: siatka bazowa (base-*.npy), kształty (t-*.npy),
   szkielet game_engine.mhskel (53 kości), wagi default_weights.mhw.
   Wynik: { geo (THREE.BufferGeometry ze skinIndex/skinWeight), kosci, szkielet,
   info } — kości mają w pozycji spoczynkowej obrót zerowy (osie = osie świata),
   więc obroty anatomiczne liczymy w osiach: X = lewa strona ciała, Y = góra,
   Z = przód. Jednostka: metr.
   ========================================================================== */
import * as THREE from 'three';

const DIR = 'mh/';

// ---------- .npy ----------
function npy(buf) {
  const u8 = new Uint8Array(buf), dv = new DataView(buf);
  if (u8[0] !== 0x93) throw new Error('to nie jest .npy');
  const v = u8[6], hl = v === 1 ? dv.getUint16(8, true) : dv.getUint32(8, true), off = v === 1 ? 10 + hl : 12 + hl;
  const head = new TextDecoder().decode(u8.slice(v === 1 ? 10 : 12, off));
  const descr = /'descr':\s*'([^']+)'/.exec(head)[1], shape = /'shape':\s*\(([^)]*)\)/.exec(head)[1].split(',').filter(s => s.trim()).map(Number);
  const T = { '<f4': Float32Array, '<u4': Uint32Array, '<u2': Uint16Array, '<i2': Int16Array, '|u1': Uint8Array, '|S1': Uint8Array }[descr];
  if (!T) throw new Error('typ ' + descr);
  return { a: new T(buf.slice(off)), shape };
}
const pobierz = (n, typ) => fetch(DIR + n).then(r => { if (!r.ok) throw new Error(n + ' ' + r.status); return typ === 'json' ? r.json() : r.arrayBuffer(); });
const pobierzNpy = n => pobierz(n).then(npy);

// ---------- sylwetka: kształty makro (MakeHuman) ----------
// mięśnie 0..1 (0,5 = przeciętnie), waga 0..1 (0,5 = przeciętnie), proporcje idealne 0..1
export const DOMYSLNE = { miesnie: 1.0, waga: 0.36, proporcje: 1.0 };
function wagiMakro(o) {
  const m = o.miesnie, w = o.waga, mu = m >= 0.5 ? { average: 1 - (m - 0.5) * 2, max: (m - 0.5) * 2 } : { average: m * 2, min: 1 - m * 2 };
  const wt = w <= 0.5 ? { min: 1 - w * 2, average: w * 2 } : { average: 1 - (w - 0.5) * 2, max: (w - 0.5) * 2 };
  const lista = [['african-male-young', 1 / 3], ['asian-male-young', 1 / 3], ['caucasian-male-young', 1 / 3]];
  for (const [mk, mv] of Object.entries(mu)) for (const [wk, wv] of Object.entries(wt)) {
    if (mv * wv <= 0) continue;
    lista.push([`universal-male-young-${mk}muscle-${wk}weight`, mv * wv]);
    if (o.proporcje > 0) lista.push([`male-young-${mk}muscle-${wk}weight-idealproportions`, mv * wv * o.proporcje]);
  }
  return lista;
}

export async function wczytajCialo(opcje) {
  const o = Object.assign({}, DOMYSLNE, opcje);
  const [coord, fvert, group, fgstr, fgidx, ge, def, wag] = await Promise.all([
    pobierzNpy('base-coord.npy'), pobierzNpy('base-fvert.npy'), pobierzNpy('base-group.npy'), pobierzNpy('base-fgstr.npy'), pobierzNpy('base-fgidx.npy'),
    pobierz('game_engine.mhskel', 'json'), pobierz('default.mhskel', 'json'), pobierz('default_weights.mhw', 'json')]);
  const nv = coord.shape[0], P = new Float32Array(coord.a);

  // kształty
  const cele = wagiMakro(o);
  await Promise.all(cele.map(async ([n, w]) => {
    let idx, vec;
    try { [idx, vec] = await Promise.all([pobierzNpy('t-' + n + '.index.npy'), pobierzNpy('t-' + n + '.vector.npy')]); } catch (e) { console.warn('brak kształtu', n); return; }
    const I = idx.a, V = vec.a, k = w * 1e-3;
    for (let i = 0; i < I.length; i++) { const p = I[i] * 3; P[p] += V[i * 3] * k; P[p + 1] += V[i * 3 + 1] * k; P[p + 2] += V[i * 3 + 2] * k; }
  }));

  // grupy ścian → tylko ciało (bez pomocniczych helper-* i joint-*)
  const s = new TextDecoder().decode(fgstr.a), gi = Array.from(fgidx.a), nazwy = gi.map((st, i) => s.slice(st, i + 1 < gi.length ? gi[i + 1] : s.length).replace(/\0/g, ''));
  const nf = fvert.shape[0], F = fvert.a, G = group.a, cialo = nazwy.map(n => !/^(helper|joint)/.test(n));
  const uzyte = new Int32Array(nv).fill(-1), tri = [];
  let n2 = 0;
  const id = v => (uzyte[v] < 0 ? (uzyte[v] = n2++) : uzyte[v]);
  for (let f = 0; f < nf; f++) {
    if (!cialo[G[f]]) continue;
    const a = F[f * 4], b = F[f * 4 + 1], c = F[f * 4 + 2], d = F[f * 4 + 3];
    tri.push(id(a), id(b), id(c));
    if (d !== c && d !== a) tri.push(uzyte[a], uzyte[c], id(d));
  }
  // jednostka: MakeHuman liczy w decymetrach → metry; stopy na y = 0
  const pos = new Float32Array(n2 * 3), orig = new Int32Array(n2);
  let minY = Infinity;
  for (let v = 0; v < nv; v++) if (uzyte[v] >= 0) { const j = uzyte[v]; orig[j] = v; for (let k = 0; k < 3; k++) pos[j * 3 + k] = P[v * 3 + k] * 0.1; minY = Math.min(minY, pos[j * 3 + 1]); }
  for (let j = 0; j < n2; j++) pos[j * 3 + 1] -= minY;

  // stawy: średnia wierzchołków z listy (te same przesunięcia)
  const staw = nazwa => { const L = ge.joints[nazwa]; let x = 0, y = 0, z = 0; for (const v of L) { x += P[v * 3]; y += P[v * 3 + 1]; z += P[v * 3 + 2]; } const n = L.length; return new THREE.Vector3(x / n * 0.1, y / n * 0.1 - minY, z / n * 0.1); };

  // kości (kolejność: rodzic przed dzieckiem)
  const defs = ge.bones, kolej = [], odw = new Set();
  const dodaj = n => { if (odw.has(n)) return; const p = defs[n].parent; if (p) dodaj(p); odw.add(n); kolej.push(n); };
  Object.keys(defs).forEach(dodaj);
  const kosci = {}, lista = [];
  for (const n of kolej) {
    const d = defs[n], b = new THREE.Bone(); b.name = n;
    b.userData.glowa = staw(d.head); b.userData.ogon = staw(d.tail);
    const p = d.parent ? kosci[d.parent] : null;
    if (p) { b.position.copy(b.userData.glowa).sub(p.userData.glowa); p.add(b); } else b.position.copy(b.userData.glowa);
    kosci[n] = b; lista.push(b);
  }
  const indeks = Object.fromEntries(lista.map((b, i) => [b.name, i]));

  // wagi: kości domyślnego szkieletu → kości game_engine (przez "reference"; brak = najbliższy przodek)
  const mapa = {};
  for (const [n, d] of Object.entries(defs)) for (const r of (d.reference || [])) mapa[r] = n;
  const rodzicDef = n => (def.bones[n] || {}).parent;
  const docelowa = n => { let x = n; while (x && !mapa[x]) x = rodzicDef(x); return x ? mapa[x] : 'pelvis'; };
  const acc = Array.from({ length: n2 }, () => new Map());
  for (const [db, L] of Object.entries(wag.weights)) {
    const gb = indeks[docelowa(db)];
    for (const [v, w] of L) { const j = uzyte[v]; if (j < 0) continue; const m = acc[j]; m.set(gb, (m.get(gb) || 0) + w); }
  }
  const si = new Uint16Array(n2 * 4), sw = new Float32Array(n2 * 4), dom = new Uint8Array(n2);
  for (let j = 0; j < n2; j++) {
    const e = [...acc[j].entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    if (!e.length) e.push([indeks.pelvis, 1]);
    const sum = e.reduce((t, x) => t + x[1], 0);
    e.forEach(([b, w], k) => { si[j * 4 + k] = b; sw[j * 4 + k] = w / sum; });
    dom[j] = e[0][0];
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  geo.setIndex(n2 > 65535 ? new THREE.BufferAttribute(new Uint32Array(tri), 1) : new THREE.BufferAttribute(new Uint16Array(tri), 1));
  geo.computeVertexNormals();
  return { geo, kosci, lista, indeks, dom, orig, info: { wierzcholki: n2, trojkaty: tri.length / 3, grupy: nazwy, minY } };
}
