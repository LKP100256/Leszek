/* ==========================================================================
   model3d.js — obracany model 3D (v1.5), czysty WebGL (bez bibliotek)
   --------------------------------------------------------------------------
   Sylwetka 3D zbudowana z mapy 2D (anatomia.js): kontur „nadmuchany” do 3D,
   mięśnie wyrzeźbione z tych samych kształtów co na rysunku 2D, barki lekko
   poszerzone (sylwetka kulturystyczna). Siatka: js/model3d_dane.js
   (generator: notatki/model3d/). Kolory i podział mięśni rysowane są na żywo
   z kształtów 2D jako tekstury przód/tył, więc model pokazuje te same mięśnie
   i strefy co mapa 2D (też warstwę głęboką). Przeciągnij w poziomie, żeby
   obrócić; dotknij mięśnia, żeby otworzyć jego kartę. Siatka ładuje się
   dopiero przy pierwszym otwarciu widoku 3D.
   ========================================================================== */
window.Model3D = (function () {
  'use strict';
  const TW = 1024, TH = 2048, FOV = 24 * Math.PI / 180, CAM = [0, 0.9, 4.6], PIV = 0.9;
  const KOL = { skora: '#e4ddd6', kosc: '#f3eee8', m0: '#d2c6bd', linia: 'rgba(80,45,30,.32)', wyb: '#2149c4' };
  let gl = null, cv = null, prog = null, progC = null, B = {}, G = null, texF, texB, cvF, cvB, P = null, hitCtx = null;
  let opt = {}, rotY = 0, rotX = 0.04, obietnica = null, aspekt = 0.75;

  // ---------- dane siatki ----------
  function wczytaj() {
    if (!obietnica) obietnica = window.MODEL3D_DANE ? Promise.resolve() : new Promise((ok, zle) => {
      const s = document.createElement('script'); s.src = 'js/model3d_dane.js'; s.onload = ok; s.onerror = zle; document.head.appendChild(s);
    });
    return obietnica;
  }
  function dekoduj() {
    const D = window.MODEL3D_DANE, bin = atob(D.b64), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    const q = new Uint16Array(buf, 0, D.nv * 3), uq = new Uint16Array(buf, D.nv * 6, D.nv * 2), off = D.nv * 10;
    const ind = D.i32 ? new Uint32Array(buf.slice(off, off + D.nf * 12)) : new Uint16Array(buf.slice(off, off + D.nf * 6));
    const pos = new Float32Array(D.nv * 3), uv = new Float32Array(D.nv * 2), nor = new Float32Array(D.nv * 3);
    for (let i = 0; i < D.nv; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = D.min[k] + q[i * 3 + k] / 65535 * (D.max[k] - D.min[k]);
    for (let i = 0; i < D.nv * 2; i++) uv[i] = uq[i] / 65535;
    for (let f = 0; f < ind.length; f += 3) {            // normalne wierzchołków (ważone polem)
      const a = ind[f] * 3, b = ind[f + 1] * 3, c = ind[f + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const v of [a, b, c]) { nor[v] += nx; nor[v + 1] += ny; nor[v + 2] += nz; }
    }
    for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    return { pos, uv, nor, ind, i32: D.i32 };
  }

  // ---------- tekstury z kształtów 2D ----------
  function sciezki() {
    const A = window.ANAT, mk = d => new Path2D(d), lst = l => l.map(k => ({ m: k.m, w: k.w, p: mk(k.d) }));
    return { neutr: { przod: mk(A.NEUTR.przod), tyl: mk(A.NEUTR.tyl) }, przod: lst(A.KSZ.przod), tyl: lst(A.KSZ.tyl) };
  }
  const warstwa = () => opt.warstwa === 'd' ? 'd' : 's';
  const lista = widok => P[widok].filter(k => k.w === 'b' || k.w === warstwa());
  function barwa(id) { const k = opt.kolor ? opt.kolor(id) : null; return typeof k === 'string' && /^(#|rgb)/.test(k) ? k : KOL.m0; }
  function maluj(c2, widok) {
    const c = c2.getContext('2d'), sk = TW / 240, l = lista(widok);
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = KOL.skora; c.fillRect(0, 0, TW, TH);
    c.setTransform(sk, 0, 0, sk, 0, 0); c.lineJoin = 'round';
    c.fillStyle = KOL.kosc; c.fill(P.neutr[widok]);
    for (const k of l) { const b = barwa(k.m); c.fillStyle = b; c.strokeStyle = b; c.lineWidth = 1.2; c.fill(k.p); c.stroke(k.p); }
    c.globalCompositeOperation = 'destination-out'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 0.45; for (const k of l) c.stroke(k.p); c.globalCompositeOperation = 'source-over';
    const w = l.filter(k => k.m === opt.wybrany);
    if (w.length) { c.fillStyle = 'rgba(33,73,196,.22)'; for (const k of w) c.fill(k.p); c.strokeStyle = KOL.wyb; c.lineWidth = 1.5; for (const k of w) c.stroke(k.p); }
  }
  function tekstura(tex, src) {
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    gl.generateMipmap(gl.TEXTURE_2D);
  }

  // ---------- WebGL ----------
  const VS = 'attribute vec3 aPos; attribute vec3 aNor; attribute vec2 aUv; uniform mat4 uMV; uniform mat4 uP; uniform mat3 uN;\n' +
    'varying vec2 vUv; varying vec3 vNo; varying vec3 vNv; varying vec3 vPv;\n' +
    'void main(){ vUv = aUv; vNo = aNor; vNv = uN * aNor; vec4 mv = uMV * vec4(aPos, 1.0); vPv = mv.xyz; gl_Position = uP * mv; }';
  const FS = 'precision mediump float; uniform sampler2D mapF; uniform sampler2D mapB; varying vec2 vUv; varying vec3 vNo; varying vec3 vNv; varying vec3 vPv;\n' +
    'void main(){\n' +
    '  vec3 no = normalize(vNo);\n' +
    '  vec2 ui = vUv - vec2(no.x * 0.0065, no.y * 0.0032) * (1.0 - abs(no.z));\n' +
    '  vec4 tF = texture2D(mapF, ui); vec4 tB = texture2D(mapB, vec2(1.0 - ui.x, ui.y));\n' +
    '  float lin = 0.55 * smoothstep(0.3, 0.75, abs(no.z)); vec3 LC = vec3(0.31, 0.18, 0.12);\n' +
    '  vec3 cF = mix(tF.rgb, LC, (1.0 - tF.a) * lin); vec3 cB = mix(tB.rgb, LC, (1.0 - tB.a) * lin);\n' +
    '  vec3 base = mix(cB, cF, smoothstep(-0.22, 0.22, no.z));\n' +
    '  vec3 N = normalize(vNv); vec3 V = normalize(-vPv); vec3 L = normalize(vec3(0.45, 0.62, 0.65));\n' +
    '  float dif = max(dot(N, L), 0.0); float hemi = 0.5 + 0.5 * N.y;\n' +
    '  vec3 amb = mix(vec3(0.40, 0.41, 0.45), vec3(0.60, 0.61, 0.64), hemi);\n' +
    '  float sp = pow(max(dot(N, normalize(L + V)), 0.0), 26.0) * 0.09;\n' +
    '  float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6) * 0.14;\n' +
    '  gl_FragColor = vec4(base * (amb + 0.62 * dif) + sp + rim * vec3(0.9, 0.93, 1.0), 1.0);\n' +
    '}';
  const VSC = 'attribute vec2 aXZ; uniform mat4 uMV; uniform mat4 uP; varying vec2 vQ; void main(){ vQ = aXZ / vec2(0.475, 0.275); gl_Position = uP * uMV * vec4(aXZ.x, 0.002, aXZ.y, 1.0); }';
  const FSC = 'precision mediump float; varying vec2 vQ; void main(){ float a = 0.3 * (1.0 - smoothstep(0.0, 1.0, length(vQ))); gl_FragColor = vec4(0.08 * a, 0.09 * a, 0.12 * a, a); }';
  function program(vs, fs) {
    const sh = (t, src) => { const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  }
  function bufor(dane, typ) { const t = typ || gl.ARRAY_BUFFER, b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, dane, gl.STATIC_DRAW); return b; }
  function zbuduj() {
    cv = document.createElement('canvas'); cv.style.touchAction = 'pan-y'; cv.style.display = 'block';
    gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) throw new Error('WebGL');
    if (window.MODEL3D_DANE.i32 && !gl.getExtension('OES_element_index_uint')) throw new Error('indeksy');
    G = dekoduj(); P = sciezki(); hitCtx = document.createElement('canvas').getContext('2d');
    prog = program(VS, FS); progC = program(VSC, FSC);
    B.pos = bufor(G.pos); B.nor = bufor(G.nor); B.uv = bufor(G.uv); B.ind = bufor(G.ind, gl.ELEMENT_ARRAY_BUFFER);
    B.cien = bufor(new Float32Array([-0.475, -0.275, 0.475, -0.275, -0.475, 0.275, 0.475, 0.275]));
    cvF = document.createElement('canvas'); cvB = document.createElement('canvas'); cvF.width = cvB.width = TW; cvF.height = cvB.height = TH;
    const ani = gl.getExtension('EXT_texture_filter_anisotropic') || gl.getExtension('WEBKIT_EXT_texture_filter_anisotropic');
    const nowa = () => {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (ani) gl.texParameterf(gl.TEXTURE_2D, ani.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(ani.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
      return t;
    };
    texF = nowa(); texB = nowa();
    // obrót: przeciąganie myszą/palcem (pionowy gest palcem przewija stronę; myszą także pochylenie), poziome kółko/Shift+kółko, strzałki ←/→
    cv.tabIndex = 0; cv.style.cursor = 'grab'; cv.style.userSelect = 'none'; cv.style.outline = 'none';
    cv.setAttribute('aria-label', 'Model 3D – przeciągnij albo użyj strzałek, żeby obrócić');
    let d = null;
    const ruch = e => {
      if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x, dy = e.clientY - d.y;
      if (!d.ruch && Math.abs(dx) + Math.abs(dy) > 5) { d.ruch = true; cv.style.cursor = 'grabbing'; if (opt.onHover) opt.onHover(null); try { cv.setPointerCapture(e.pointerId); } catch (_) { /* brak */ } }
      if (!d.ruch) return;
      if (d.mysz) e.preventDefault();
      rotY = d.r + dx * 0.012; if (d.mysz) rotX = Math.max(-0.35, Math.min(0.35, d.rx + dy * 0.005)); rysuj();
    };
    const koniec = e => {
      if (!d || e.pointerId !== d.id) return; const kl = !d.ruch && e.type === 'pointerup'; d = null; cv.style.cursor = 'grab';
      window.removeEventListener('pointermove', ruch); window.removeEventListener('pointerup', koniec); window.removeEventListener('pointercancel', koniec);
      if (kl) { const id = wybierz(e.clientX, e.clientY); if (id && opt.onPick) opt.onPick(id); }
    };
    cv.addEventListener('pointerdown', e => {
      if (e.button > 0) return;
      if (e.pointerType === 'mouse') { e.preventDefault(); try { cv.focus({ preventScroll: true }); } catch (_) { /* brak */ } }
      d = { id: e.pointerId, x: e.clientX, y: e.clientY, r: rotY, rx: rotX, ruch: false, mysz: e.pointerType === 'mouse' };
      window.addEventListener('pointermove', ruch); window.addEventListener('pointerup', koniec); window.addEventListener('pointercancel', koniec);
    });
    cv.addEventListener('dragstart', e => e.preventDefault());
    let hv = 0;   // najechanie myszą: nazwa mięśnia (bez klikania)
    cv.addEventListener('pointermove', e => {
      if (d || e.pointerType !== 'mouse' || !opt.onHover || hv) return; const x = e.clientX, y = e.clientY;
      hv = requestAnimationFrame(() => { hv = 0; if (d) return; const id = wybierz(x, y); cv.style.cursor = id ? 'pointer' : 'grab'; opt.onHover(id, x, y); });
    });
    cv.addEventListener('pointerleave', () => { if (opt.onHover) opt.onHover(null); });
    cv.addEventListener('wheel', e => { const v = e.shiftKey && !e.deltaX ? e.deltaY : e.deltaX; if (!v || Math.abs(e.deltaX) < Math.abs(e.deltaY) && !e.shiftKey) return; e.preventDefault(); rotY += v * (e.deltaMode ? 0.12 : 0.006); rysuj(); }, { passive: false });
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: -0.26, ArrowRight: 0.26 }[e.key]; if (k == null) return; e.preventDefault(); rotY += k; rysuj(); });
    window.addEventListener('resize', () => { if (opt.el && document.body.contains(cv)) { rozmiar(); rysuj(); } });
  }

  // ---------- macierze (kolumnowe): MV = V · T(piv) · Rx · Ry · T(−piv), kamera bez obrotu ----------
  function perspektywa(a) { const f = 1 / Math.tan(FOV / 2), n = 1, fa = 12; return new Float32Array([f / a, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, 2 * fa * n / (n - fa), 0]); }
  function modelWidok() {
    const cy = Math.cos(rotY), sy = Math.sin(rotY), cx = Math.cos(rotX), sx = Math.sin(rotX);
    const r = [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];     // kolumny Rx·Ry
    const m = new Float32Array(16);
    m[0] = r[0]; m[1] = r[1]; m[2] = r[2]; m[4] = r[3]; m[5] = r[4]; m[6] = r[5]; m[8] = r[6]; m[9] = r[7]; m[10] = r[8];
    m[12] = -PIV * r[3] - CAM[0]; m[13] = PIV - PIV * r[4] - CAM[1]; m[14] = -PIV * r[5] - CAM[2]; m[15] = 1;
    return { m, n: new Float32Array(r) };
  }
  function rysuj() {
    if (!gl || !opt.el || !document.body.contains(cv)) return;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const Pm = perspektywa(aspekt), MV = modelWidok();
    // cień pod stopami (nie obraca się)
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(progC);
    gl.uniformMatrix4fv(gl.getUniformLocation(progC, 'uMV'), false, new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -CAM[0], -CAM[1], -CAM[2], 1]));
    gl.uniformMatrix4fv(gl.getUniformLocation(progC, 'uP'), false, Pm);
    const aXZ = gl.getAttribLocation(progC, 'aXZ'); gl.bindBuffer(gl.ARRAY_BUFFER, B.cien); gl.enableVertexAttribArray(aXZ); gl.vertexAttribPointer(aXZ, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disableVertexAttribArray(aXZ);
    // sylwetka
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
    gl.useProgram(prog);
    gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uMV'), false, MV.m); gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'uP'), false, Pm);
    gl.uniformMatrix3fv(gl.getUniformLocation(prog, 'uN'), false, MV.n);
    const atr = (nazwa, b, k) => { const l = gl.getAttribLocation(prog, nazwa); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, k, gl.FLOAT, false, 0, 0); return l; };
    const l1 = atr('aPos', B.pos, 3), l2 = atr('aNor', B.nor, 3), l3 = atr('aUv', B.uv, 2);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texF); gl.uniform1i(gl.getUniformLocation(prog, 'mapF'), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB); gl.uniform1i(gl.getUniformLocation(prog, 'mapB'), 1);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, B.ind);
    gl.drawElements(gl.TRIANGLES, G.ind.length, G.i32 ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, 0);
    gl.disableVertexAttribArray(l1); gl.disableVertexAttribArray(l2); gl.disableVertexAttribArray(l3);
  }

  // ---------- dotknięcie: promień → trójkąt → UV → kształt 2D ----------
  function wybierz(x, y) {
    const r = cv.getBoundingClientRect(), nx = ((x - r.left) / r.width) * 2 - 1, ny = -((y - r.top) / r.height) * 2 + 1, tf = Math.tan(FOV / 2);
    const doModelu = (v, pkt) => {          // odwrotność: T(piv) · Ry(−rotY) · Rx(−rotX) · T(−piv)
      let [a, b, c] = v; if (pkt) b -= PIV;
      const cx = Math.cos(-rotX), sx = Math.sin(-rotX); [b, c] = [b * cx - c * sx, b * sx + c * cx];
      const cy = Math.cos(-rotY), sy = Math.sin(-rotY); [a, c] = [a * cy + c * sy, -a * sy + c * cy];
      if (pkt) b += PIV; return [a, b, c];
    };
    const o = doModelu(CAM, true), d = doModelu([nx * tf * aspekt, ny * tf, -1], false);
    const p = G.pos, I = G.ind; let best = Infinity, bi = -1, bu = 0, bv = 0;
    for (let f = 0; f < I.length; f += 3) {
      const a = I[f] * 3, b = I[f + 1] * 3, c = I[f + 2] * 3;
      const e1x = p[b] - p[a], e1y = p[b + 1] - p[a + 1], e1z = p[b + 2] - p[a + 2], e2x = p[c] - p[a], e2y = p[c + 1] - p[a + 1], e2z = p[c + 2] - p[a + 2];
      const px = d[1] * e2z - d[2] * e2y, py = d[2] * e2x - d[0] * e2z, pz = d[0] * e2y - d[1] * e2x, det = e1x * px + e1y * py + e1z * pz;
      if (Math.abs(det) < 1e-12) continue;
      const iv = 1 / det, tx = o[0] - p[a], ty = o[1] - p[a + 1], tz = o[2] - p[a + 2], u = (tx * px + ty * py + tz * pz) * iv;
      if (u < 0 || u > 1) continue;
      const qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (d[0] * qx + d[1] * qy + d[2] * qz) * iv;
      if (v < 0 || u + v > 1) continue;
      const t = (e2x * qx + e2y * qy + e2z * qz) * iv;
      if (t > 0 && t < best) { best = t; bi = f; bu = u; bv = v; }
    }
    if (bi < 0) return null;
    const w0 = 1 - bu - bv, ia = I[bi], ib = I[bi + 1], ic = I[bi + 2], uv = G.uv, n = G.nor;
    const U = w0 * uv[ia * 2] + bu * uv[ib * 2] + bv * uv[ic * 2], Vv = w0 * uv[ia * 2 + 1] + bu * uv[ib * 2 + 1] + bv * uv[ic * 2 + 1];
    const przod = w0 * n[ia * 3 + 2] + bu * n[ib * 3 + 2] + bv * n[ic * 3 + 2] >= 0;
    const X = (przod ? U : 1 - U) * 240, Y = (1 - Vv) * 480, l = lista(przod ? 'przod' : 'tyl');
    for (let i = l.length - 1; i >= 0; i--) if (hitCtx.isPointInPath(l[i].p, X, Y)) return l[i].m;
    return null;
  }
  function koloruj() { maluj(cvF, 'przod'); maluj(cvB, 'tyl'); tekstura(texF, cvF); tekstura(texB, cvB); }
  function rozmiar() {
    const w = Math.max(220, opt.el.clientWidth || 320), h = Math.round(Math.min(600, w * 1.35)), dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = w + 'px'; cv.style.height = h + 'px'; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); aspekt = w / h;
  }
  return {
    mount(el, o) {
      opt = Object.assign({}, o, { el });
      if (!gl) el.innerHTML = '<p class="small muted">Ładowanie modelu 3D…</p>';
      wczytaj().then(() => {
        if (!opt.el || !document.body.contains(opt.el)) return;
        if (!gl) zbuduj();
        opt.el.innerHTML = ''; opt.el.appendChild(cv); rozmiar(); koloruj(); rysuj();
      }).catch(() => { if (opt.el) opt.el.innerHTML = '<p class="small muted">Nie udało się wczytać modelu 3D (przeglądarka bez WebGL?).</p>'; });
    },
    obroc(kat) { rotY = kat; rotX = 0.04; rysuj(); },
    krok(dk) { rotY += dk; rysuj(); },
    odswiez(o) { Object.assign(opt, o); if (gl) { koloruj(); rysuj(); } },
    trafienie(x, y) { return gl ? wybierz(x, y) : null; }   // hak do testów
  };
})();
