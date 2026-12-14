/* ruch3d.js – wzorce ruchowe na modelu 3D w aplikacji (v1.13), przeniesione z prototypu prototypy/model-miesnie.html.
   Jeden renderer, scena i model na całą aplikację: model (z three.js ok. 3,7 MB) ładuje się przy pierwszym ▶,
   potem jest w pamięci strony, a sw.js trzyma pliki w pamięci telefonu (działa też offline).
   Mięśnie główne – czerwone, pomocnicze – pomarańczowe, tarcza w kolorze płaszczyzny ruchu, cykl T = 3,4 s. */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { zbudujModel } from './mh-model.js';
import { WZ, PL, MIESIEN_WZ } from './wzorce.js';

export { WZ, PL };
// wzorce 3D dla wzorca nr i z karty mięśnia (kolejność jak pole wz w miesnie.js)
export const dla = (mid, i) => ((MIESIEN_WZ[mid] || [])[i] || []).filter(id => WZ[id]);

const T = 3.4, KAM = { przod: [0, 0.15, 1], bok: [1, 0.12, 0.02], tyl: [0, 0.15, -1], gora: [0.0001, 1, 0.42], skos: [0.75, 0.32, 0.85] };
let G = null, LAD = null;

async function przygotuj() {
  const R = new THREE.WebGLRenderer({ antialias: true, alpha: true }); R.setPixelRatio(Math.min(2, devicePixelRatio));
  R.domElement.className = 'r3-plotno';
  const S = new THREE.Scene(), C = new THREE.PerspectiveCamera(30, 1, 0.05, 60);
  const O = new OrbitControls(C, R.domElement); O.enableDamping = true; O.minDistance = 1.2; O.maxDistance = 9;
  { // cień pod stopami
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(20,28,45,.32)'); gr.addColorStop(1, 'rgba(20,28,45,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.002; S.add(m);
  }
  const lawka = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.07, 0.42), new THREE.MeshLambertMaterial({ color: '#9aa3b2' })); lawka.visible = false; S.add(lawka);
  S.add(new THREE.HemisphereLight('#ffffff', '#9099a8', 2.2));
  const M = await zbudujModel(); S.add(M.mesh);
  const K = M.kosci, wp = n => K[n].getWorldPosition(new THREE.Vector3());
  const ctx = { L1: wp('calf_l').distanceTo(wp('thigh_l')), L2: wp('foot_l').distanceTo(wp('calf_l')), stopa: Math.abs(wp('ball_l').z - wp('foot_l').z) };
  const grupaPl = new THREE.Group(); S.add(grupaPl);
  return { R, S, C, O, M, K, wp, ctx, lawka, grupaPl, tor: null, raf: 0, ro: null };
}
export function wczytaj() { return LAD || (LAD = przygotuj().then(g => (G = g), e => { LAD = null; throw e; })); }

// tarcza płaszczyzny ruchu, oś i ślad końca kończyny (jak w prototypie)
function plaszczyzna(g, w) {
  g.grupaPl.clear(); g.tor = null;
  if (!w.koniec) return;
  const st = w.strona || 'l', bn = n => (g.K[n] ? n : n + '_' + st), pts = [], stawy = [];
  for (let i = 0; i <= 36; i++) { const k = w.od + (w.do - w.od) * i / 36, r = w.f(k, g.ctx); g.M.pozuj(r.ruchy, r.przes); pts.push(g.wp(bn(w.koniec))); stawy.push(g.wp(bn(w.staw))); }
  const c = stawy.reduce((a, b) => a.add(b), new THREE.Vector3()).multiplyScalar(1 / stawy.length), n = new THREE.Vector3();
  for (let i = 0; i < pts.length - 1; i++) n.add(pts[i].clone().sub(c).cross(pts[i + 1].clone().sub(c)));
  if (n.lengthSq() < 1e-10) return;
  n.normalize();
  const kol = new THREE.Color(PL[w.pl][1]), rMax = Math.max(0.12, ...pts.map(p => p.clone().sub(c).projectOnPlane(n).length())) * 1.12;
  const tarcza = new THREE.Mesh(new THREE.CircleGeometry(rMax, 64), new THREE.MeshBasicMaterial({ color: kol, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false }));
  tarcza.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), n); tarcza.position.copy(c); tarcza.renderOrder = 2;
  const obw = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 64 }, (_, i) => new THREE.Vector3(Math.cos(i / 64 * 2 * Math.PI) * rMax, Math.sin(i / 64 * 2 * Math.PI) * rMax, 0))), new THREE.LineBasicMaterial({ color: kol, transparent: true, opacity: 0.45 }));
  obw.quaternion.copy(tarcza.quaternion); obw.position.copy(c);
  const sl = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.006, 6, false), new THREE.MeshBasicMaterial({ color: kol }));
  const os = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, rMax * 0.9, 8), new THREE.MeshBasicMaterial({ color: kol }));
  os.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n); os.position.copy(c);
  const kulka = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 12), new THREE.MeshBasicMaterial({ color: kol }));
  g.grupaPl.add(tarcza, obw, sl, os, kulka);
  g.tor = { kulka, koniec: bn(w.koniec) };
}

export function zatrzymaj() { if (!G) return; cancelAnimationFrame(G.raf); G.raf = 0; if (G.ro) { G.ro.disconnect(); G.ro = null; } }

// pokaż wzorzec id w elemencie box; opc.miesien – mięsień wyróżniony, opc.pauza – start zatrzymany (ograniczony ruch)
export async function pokaz(box, id, opc = {}) {
  const g = await wczytaj();
  zatrzymaj();
  box.textContent = ''; box.appendChild(g.R.domElement);
  const ety = document.createElement('div'); ety.className = 'r3-faza'; box.appendChild(ety);
  let W = null, t = opc.pauza ? T / 2 * 0.999 : 0, gra = !opc.pauza, kam = 'auto';
  const rozmiar = () => { const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; g.R.setSize(w, h, false); g.C.aspect = w / h; g.C.updateProjectionMatrix(); };
  g.ro = new ResizeObserver(rozmiar); g.ro.observe(box); rozmiar();
  const kamera = k => {
    const sn = g.K[W.staw] ? W.staw : W.staw + '_' + (W.strona || 'l'), ty = Math.min(1.3, Math.max(0.75, g.wp(sn).y));
    const d = KAM[k] || KAM.przod, L = Math.hypot(...d), dist = 4.6, s = W.strona === 'r' && k === 'bok' ? -1 : 1;
    g.O.target.set(0, ty, 0); g.C.position.set(s * d[0] / L * dist, ty + d[1] / L * dist, d[2] / L * dist); g.O.update();
  };
  const wybierz = nid => { W = WZ[nid] || W; g.M.podswietl(W.gl, W.po, opc.miesien || null, W.strona); plaszczyzna(g, W); kamera(kam === 'auto' ? W.kam : kam); return W; };
  wybierz(id);
  const zegar = new THREE.Clock();
  const klatka = () => {
    if (!box.isConnected) { zatrzymaj(); return; }
    const dt = Math.min(0.05, zegar.getDelta()); if (gra) t += dt;
    const ph = (t % T) / T, u = 0.5 - 0.5 * Math.cos(ph * 2 * Math.PI), konc = ph < 0.5, k = W.od + (W.do - W.od) * u, r = W.f(k, g.ctx);
    g.M.pozuj(r.ruchy, r.przes); g.M.U.uWciag.value = r.wciag || 0;
    const akt = gra ? (konc ? 1 : 0.35) : 0.8; g.M.U.uAkt.value += (akt - g.M.U.uAkt.value) * Math.min(1, dt * 6);
    if (r.lawka) { const hy = (g.wp('thigh_l').y + g.wp('thigh_r').y) / 2, hz = (g.wp('thigh_l').z + g.wp('calf_l').z) / 2; g.lawka.visible = true; g.lawka.position.set(0, hy - 0.115, hz - 0.02); } else g.lawka.visible = false;
    if (g.tor) g.tor.kulka.position.copy(g.wp(g.tor.koniec));
    ety.textContent = (gra ? (konc ? '▲ Koncentryczna – mięśnie główne się skracają' : '▼ Ekscentryczna – wydłużają się pod kontrolą') : '■ Pauza') + ' · ' + (W.bezKata ? Math.round(u * 100) + '%' : Math.round(k) + '°');
    ety.dataset.f = gra ? (konc ? 'kon' : 'ekc') : '';
    g.O.update(); g.R.render(g.S, g.C); g.raf = requestAnimationFrame(klatka);
  };
  g.raf = requestAnimationFrame(klatka);
  return {
    stop: zatrzymaj,
    przelacz: () => (gra = !gra),
    kamera: k => { kam = k; kamera(k === 'auto' ? W.kam : k); },
    wzorzec: nid => { t = 0; return wybierz(nid); },
    w: () => W
  };
}
