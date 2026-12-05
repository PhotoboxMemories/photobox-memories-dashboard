// Live-Zeichnung („Strich für Strich“): Ein fertiges Karikaturbild wird vor den Gästen noch einmal gezeichnet – ein Stift fährt die
// Linien nach (große Umrisse zuerst, von oben nach unten, mit Absetzen zwischen den Strichen), bis die Strichzeichnung steht; danach
// füllt ein Pinsel die Farbe Fläche für Fläche hinein. Linien und Flächen kommen aus dem Bild selbst – es braucht keine zweite KI-Anfrage.
// Läuft auf einer <canvas> (Fotobox-Bildschirm, zweiter Bildschirm, Dashboard-Vorschau).
// Betreiber 29.11.2026: „solche Animationen für unsere Live-Karikatur“ – vorher wuchsen die Linien wie ein Fleck (jede zusammenhängende
// Linie breitete sich von einem Punkt aus) und die Farbe wurde in Bahnen von oben nach unten aufgedeckt.
(function (G) {
  'use strict';
  const INK = [29, 29, 27];
  const lum = (p, i) => .299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]; // Helligkeit eines Bildpunkts (RGBA-Feld, Stelle i)

  // Bild vorbereiten: Linien als Wege für den Stift (paths), Farbflächen für den Pinsel (dabs)
  function prepare(img, maxSide = 720) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(1, maxSide / Math.max(iw, ih));
    const w = Math.round(iw * k), h = Math.round(ih * k), c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(img, 0, 0, w, h);
    const d = x.getImageData(0, 0, w, h).data, n = w * h, L = new Float32Array(n);
    for (let i = 0; i < n; i++) L[i] = lum(d, i * 4);
    // Dunkel gegenüber der Umgebung (wie eine Bleistiftskizze): Mittelwert der Umgebung über ein Summenbild
    const S = new Float64Array((w + 1) * (h + 1));
    for (let yy = 0; yy < h; yy++) { let row = 0; for (let xx = 0; xx < w; xx++) { row += L[yy * w + xx]; S[(yy + 1) * (w + 1) + xx + 1] = S[yy * (w + 1) + xx + 1] + row; } }
    const r = Math.max(3, Math.round(Math.min(w, h) / 90)), mask = new Uint8Array(n);
    for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) { // Rand bleibt frei (die Nachbar-Zugriffe unten brauchen ihn nicht zu prüfen)
      const x0 = Math.max(0, xx - r), x1 = Math.min(w, xx + r + 1), y0 = Math.max(0, yy - r), y1 = Math.min(h, yy + r + 1);
      const mean = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0));
      const v = L[yy * w + xx];
      if (v < mean - 16 && v < 205 || v < 45) mask[yy * w + xx] = 1;
    }
    // Abstand jedes dunklen Pixels zum nächsten hellen (Chamfer 3-4, in Dritteln eines Pixels): halbe Strichbreite an dieser Stelle
    const D = new Uint16Array(n), BIG = 60000;
    for (let i = 0; i < n; i++) D[i] = mask[i] ? BIG : 0;
    for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) { const i = yy * w + xx; if (!D[i]) continue; D[i] = Math.min(D[i], D[i - 1] + 3, D[i - w] + 3, D[i - w - 1] + 4, D[i - w + 1] + 4); }
    for (let yy = h - 2; yy > 0; yy--) for (let xx = w - 2; xx > 0; xx--) { const i = yy * w + xx; if (!D[i]) continue; D[i] = Math.min(D[i], D[i + 1] + 3, D[i + w] + 3, D[i + w + 1] + 4, D[i + w - 1] + 4); }
    // Linie oder Fläche? Tief im Dunklen (schwarze Haare, dunkle Kleidung) ist Fläche: Der Stift zeichnet nur ihren Rand, den Rest malt der Pinsel
    const T = Math.max(3, Math.round(Math.min(w, h) / 110)), line = new Uint8Array(n);
    for (let i = 0; i < n; i++) line[i] = mask[i] && D[i] <= T * 3 ? 1 : 0;

    // ---------- Linien → Wege für den Stift ----------
    // Auf 1 Pixel ausdünnen (Zhang-Suen), nur über die noch vorhandenen Pixel
    const sk = line.slice(); let act = []; for (let i = 0; i < n; i++) if (sk[i]) act.push(i);
    for (let changed = true; changed;) {
      changed = false;
      for (let pass = 0; pass < 2; pass++) {
        const del = [];
        for (const i of act) {
          if (!sk[i]) continue;
          const p2 = sk[i - w], p3 = sk[i - w + 1], p4 = sk[i + 1], p5 = sk[i + w + 1], p6 = sk[i + w], p7 = sk[i + w - 1], p8 = sk[i - 1], p9 = sk[i - w - 1];
          const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9; if (B < 2 || B > 6) continue;
          const A = (!p2 && p3) + (!p3 && p4) + (!p4 && p5) + (!p5 && p6) + (!p6 && p7) + (!p7 && p8) + (!p8 && p9) + (!p9 && p2); if (A !== 1) continue;
          if (pass === 0 ? (p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0) : (p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0)) del.push(i);
        }
        if (del.length) { for (const i of del) sk[i] = 0; changed = true; }
      }
      if (changed) act = act.filter(i => sk[i]);
    }
    // Wege: an Endpunkten beginnen und der Linie folgen, solange es weitergeht (auch über Abzweigungen hinweg – so entstehen lange Züge
    // statt vieler Stücke); danach die Reste (Schleifen, zweite Äste): von der Fundstelle aus in beide Richtungen
    const NB = [-1, 1, -w, w, -w - 1, -w + 1, w - 1, w + 1], seen = new Uint8Array(n), raw = []; // gerade Nachbarn zuerst
    const deg = i => { let c2 = 0; for (const o of NB) c2 += sk[i + o]; return c2; };
    const next = i => { for (const o of NB) { const j = i + o; if (sk[j] && !seen[j]) return j; } return -1; };
    const walk = s => { const p = [s]; seen[s] = 1; for (let cur = s; ;) { const j = next(cur); if (j < 0) break; seen[j] = 1; p.push(j); cur = j; } return p; };
    for (const ends of [true, false]) for (const s of act) {
      if (seen[s] || (ends && deg(s) !== 1)) continue;
      let p = walk(s);
      if (!ends) { const j = next(s); if (j >= 0) p = walk(j).reverse().concat(p); }
      if (p.length >= 4) raw.push(p);
    }
    // Reihenfolge wie beim Zeichnen: von oben nach unten (in Bändern), lange Striche zuerst, vom Stift-Ort aus der nächste
    const X = i => i % w, Y = i => (i - i % w) / w, bandH = h / 6;
    const items = raw.map(p => { let top = h; for (let q = 0; q < p.length; q += 4) top = Math.min(top, Y(p[q])); return { p, band: Math.floor(top / bandH), used: false }; });
    const paths = []; let px = w / 2, py = 0, left = items.length;
    while (left) {
      let minBand = 99; for (const it of items) if (!it.used && it.band < minBand) minBand = it.band;
      let best = null, bc = Infinity, rev = false;
      for (const it of items) {
        if (it.used || it.band > minBand + 1) continue;
        const a = it.p[0], b = it.p[it.p.length - 1], da = Math.hypot(X(a) - px, Y(a) - py), db = Math.hypot(X(b) - px, Y(b) - py);
        const cost = Math.min(da, db) - it.p.length * .3 + (it.band - minBand) * bandH * .5;
        if (cost < bc) { bc = cost; best = it; rev = db < da; }
      }
      best.used = true; left--; const p = rev ? best.p.reverse() : best.p; paths.push(Int32Array.from(p));
      const e = p[p.length - 1]; px = X(e); py = Y(e);
    }

    // ---------- Farbflächen für den Pinsel ----------
    // Zusammenhängende Flächen ähnlicher Farbe (grob gerastert); Weiß bleibt Papier, Linien trennen die Flächen
    const REST = 32000, label = new Int16Array(n).fill(-1), q = new Int32Array(n), regs = [];
    const K = new Int16Array(n);
    for (let i = 0; i < n; i++) { const R = d[i * 4], Gc = d[i * 4 + 1], Bc = d[i * 4 + 2]; K[i] = line[i] ? -2 : L[i] > 240 && Math.max(R, Gc, Bc) - Math.min(R, Gc, Bc) < 16 ? -1 : (R >> 5) << 6 | (Gc >> 5) << 3 | (Bc >> 5); }
    const minA = Math.max(80, Math.round(n * .0015));
    for (let s = 0; s < n; s++) {
      if (K[s] < 0 || label[s] !== -1) continue;
      let head = 0, tail = 0; q[tail++] = s; label[s] = REST; const kk = K[s];
      let x0 = w, x1 = 0, y0 = h, y1 = 0, sy = 0;
      while (head < tail) {
        const p = q[head++], xx = p % w, yy = (p - xx) / w; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; sy += yy;
        if (xx > 0 && K[p - 1] === kk && label[p - 1] === -1) { label[p - 1] = REST; q[tail++] = p - 1; }
        if (xx < w - 1 && K[p + 1] === kk && label[p + 1] === -1) { label[p + 1] = REST; q[tail++] = p + 1; }
        if (yy > 0 && K[p - w] === kk && label[p - w] === -1) { label[p - w] = REST; q[tail++] = p - w; }
        if (yy < h - 1 && K[p + w] === kk && label[p + w] === -1) { label[p + w] = REST; q[tail++] = p + w; }
      }
      if (tail >= minA) regs.push({ px: q.slice(0, tail), area: tail, x0, x1, y0, y1, cy: sy / tail });
    }
    regs.sort((a, b) => b.area - a.area); regs.length = Math.min(regs.length, 16); // die größten Flächen einzeln, alles Übrige zum Schluss
    regs.sort((a, b) => a.cy - b.cy); // gemalt wird von oben nach unten
    regs.forEach((g, id) => { for (const p of g.px) label[p] = id; g.px = null; });
    // Flächen ein paar Pixel unter die Linien und in die Übergänge wachsen lassen – sonst bleibt neben jeder Linie ein heller Saum
    for (let pass = 0; pass < 3; pass++) {
      const add = [];
      for (let yy = 1; yy < h - 1; yy++) for (let xx = 1; xx < w - 1; xx++) {
        const i = yy * w + xx; if (label[i] >= 0 && label[i] < REST) continue;
        const a = label[i - 1], b = label[i + 1], c2 = label[i - w], e = label[i + w];
        const id = a >= 0 && a < REST ? a : b >= 0 && b < REST ? b : c2 >= 0 && c2 < REST ? c2 : e >= 0 && e < REST ? e : -1;
        if (id >= 0) add.push(i, id);
      }
      for (let i = 0; i < add.length; i += 2) label[add[i]] = add[i + 1];
    }
    // Pinselwege: je Fläche im Zickzack, nur wo die Fläche ist; zum Schluss einmal über das ganze Blatt (Rest, Schatten, Übergänge)
    const big = Math.max(w, h), dabs = [];
    regs.forEach((g, id) => {
      const R = Math.min(big * .07, Math.max(big * .022, Math.sqrt(g.area) * .22)), at = (xx, yy) => xx >= 0 && yy >= 0 && xx < w && yy < h && label[(yy | 0) * w + (xx | 0)] === id;
      for (let yy = g.y0 + R * .5, row = 0; yy < g.y1 + R * .5; yy += R * .9, row++) {
        const bahn = []; for (let xx = g.x0; xx <= g.x1 + R * .3; xx += R * .55) if (at(xx, yy) || at(xx - R * .5, yy) || at(xx + R * .5, yy) || at(xx, yy - R * .5) || at(xx, yy + R * .5)) bahn.push([xx, yy, R, id]);
        if (row % 2) bahn.reverse(); for (const p of bahn) dabs.push(p);
      }
    });
    const RR = big * .1;
    for (let row = 0, yy = RR * .4; yy < h + RR; yy += RR * .8, row++) for (let i = 0; i <= 8; i++) { const t = i / 8; dabs.push([(row % 2 ? 1 - t : t) * w, yy + Math.sin(t * 6.3) * RR * .15, RR, -1]); }
    return { w, h, data: d, line, D, T, paths, label, dabs, regions: regs.length };
  }

  // Strichzeichnung in Anzeige-Größe aus dem fertigen Bild art (Canvas): dunkel ist, was dunkler ist als seine Umgebung (Linien,
  // Haarsträhnen) – gefüllte dunkle Flächen (Haare, Hose) bleiben innen weiß und bekommen nur ihren Rand (Linien-Maske S.line aus
  // prepare), sonst stünde dort ein schwarzer Fleck. Gehört zu prepare: Dort entstehen die Wege des Stifts (grob, 720 px), hier das,
  // was der Stift sichtbar aufdeckt (scharf) – wer an den Schwellen dreht, prüft beide Stellen.
  function lineArt(S, art) {
    const aw = art.width, ah = art.height, mk = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    const lm = mk(S.w, S.h), lmx = lm.getContext('2d'), lmD = lmx.createImageData(S.w, S.h);
    for (let i = 0; i < S.line.length; i++) if (S.line[i]) lmD.data[i * 4 + 3] = 255;
    lmx.putImageData(lmD, 0, 0);
    const t = mk(aw, ah), tx = t.getContext('2d', { willReadFrequently: true }); tx.drawImage(lm, 0, 0, aw, ah);
    const m = tx.getImageData(0, 0, aw, ah).data, d = art.getContext('2d').getImageData(0, 0, aw, ah), q = d.data;
    // Umgebung: das Bild stark verkleinert und wieder vergrößert (weicher Mittelwert)
    const f = Math.max(4, Math.round(Math.min(aw, ah) / 70)), sm = mk(Math.max(1, Math.round(aw / f)), Math.max(1, Math.round(ah / f))), smx = sm.getContext('2d');
    smx.imageSmoothingQuality = 'high'; smx.drawImage(art, 0, 0, sm.width, sm.height);
    tx.globalCompositeOperation = 'copy'; tx.imageSmoothingQuality = 'high'; tx.drawImage(sm, 0, 0, aw, ah);
    const u = tx.getImageData(0, 0, aw, ah).data;
    for (let i = 0; i < q.length; i += 4) {
      const L = lum(q, i), rel = L < 215 ? Math.min(1, Math.max(0, (lum(u, i) - L - 10) / 42)) : 0, abs = L <= 45 ? 1 : L >= 110 ? 0 : (110 - L) / 65;
      const v = 1 - Math.max(rel, abs * m[i + 3] / 255);
      q[i] = INK[0] + (255 - INK[0]) * v; q[i + 1] = INK[1] + (255 - INK[1]) * v; q[i + 2] = INK[2] + (255 - INK[2]) * v; q[i + 3] = 255;
    }
    const out = mk(aw, ah); out.getContext('2d').putImageData(d, 0, 0); return out;
  }

  // Bleistift mit der Spitze bei (X, Y); lift: abgesetzt (schwebt über dem Blatt, kleiner Schatten an der Stelle)
  function pencil(x, X, Y, s, lift = 0) {
    if (lift) { x.fillStyle = 'rgba(0,0,0,.14)'; x.beginPath(); x.ellipse(X, Y, s * .07, s * .035, 0, 0, 7); x.fill(); X -= s * .05 * lift; Y -= s * .1 * lift; }
    x.save(); x.translate(X, Y); x.rotate(-0.62);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(s * .25, -s * .08, s * 1.15, s * .2);
    x.fillStyle = '#e9c79a'; x.beginPath(); x.moveTo(0, 0); x.lineTo(s * .28, -s * .1); x.lineTo(s * .28, s * .1); x.closePath(); x.fill();
    x.fillStyle = '#1D1D1B'; x.beginPath(); x.moveTo(0, 0); x.lineTo(s * .09, -s * .032); x.lineTo(s * .09, s * .032); x.closePath(); x.fill();
    x.fillStyle = '#F7C838'; x.fillRect(s * .28, -s * .1, s * .9, s * .2); x.fillStyle = '#ffe08a'; x.fillRect(s * .28, -s * .1, s * .9, s * .06);
    x.fillStyle = '#c9c9d1'; x.fillRect(s * 1.18, -s * .1, s * .12, s * .2); x.fillStyle = '#ff8fb0'; x.fillRect(s * 1.3, -s * .1, s * .14, s * .2);
    x.restore();
  }

  // Pinsel: Holzstiel, Metallzwinge, Borsten in der Farbe, die gerade gemalt wird (Spitze bei X/Y)
  function brushTool(x, X, Y, s, color) {
    x.save(); x.translate(X, Y); x.rotate(-0.62);
    x.fillStyle = 'rgba(0,0,0,.18)'; x.fillRect(s * .3, -s * .04, s * 1.2, s * .2);
    x.fillStyle = color; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * .12, -s * .14, s * .34, -s * .115); x.lineTo(s * .34, s * .115); x.quadraticCurveTo(s * .12, s * .14, 0, 0); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = Math.max(1, s * .014); x.stroke();
    x.fillStyle = '#c9c9d1'; x.fillRect(s * .34, -s * .12, s * .2, s * .24); x.fillStyle = '#eeeef2'; x.fillRect(s * .34, -s * .12, s * .2, s * .07);
    x.fillStyle = '#9a5b2c'; x.beginPath(); x.moveTo(s * .54, -s * .1); x.lineTo(s * 1.46, -s * .05); x.quadraticCurveTo(s * 1.53, 0, s * 1.46, s * .05); x.lineTo(s * .54, s * .1); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,255,255,.24)'; x.fillRect(s * .56, -s * .085, s * .86, s * .035);
    x.restore();
  }

  // cv: Ziel-Leinwand · img: fertige Karikatur (heller Hintergrund) · box: {x,y,w,h} Zeichenfläche auf cv (sonst ganze Fläche)
  // Gibt ein Promise zurück, das nach der Animation erfüllt ist. stop() bricht ab.
  // Betreiber 29.11.2026: „mit Bleistift Lineart und danach mit Pinsel das Bild befüllen“ – erst entsteht die ganze Strichzeichnung in
  // Bleistift (Linien scharf aus dem echten Bild), dann füllt ein Pinsel Fläche für Fläche mit den echten Farben.
  function play(cv, img, { box, lineSecs = 9, colorSecs = 3, background, foreground } = {}) {
    const S = prepare(img), ctx = cv.getContext('2d'), w = S.w, h = S.h, n = w * h;
    const B = box || { x: 0, y: 0, w: cv.width, h: cv.height }, k = Math.min(B.w / w, B.h / h);
    const dw = w * k, dh = h * k, ox = B.x + (B.w - dw) / 2, oy = B.y + (B.h - dh) / 2;
    const mk = (W = w, H = h) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
    // Ebenen in der Größe der Anzeige (höchstens 1600 px): Linien und Farben kommen aus dem echten Bild – die Masken (w × h) decken sie nur auf
    const ak = Math.min(1, 1600 / Math.max(dw, dh)), aw = Math.max(1, Math.round(dw * ak)), ah = Math.max(1, Math.round(dh * ak));
    const art = mk(aw, ah), ax = art.getContext('2d', { willReadFrequently: true }); ax.fillStyle = '#fff'; ax.fillRect(0, 0, aw, ah); ax.imageSmoothingQuality = 'high'; ax.drawImage(img, 0, 0, aw, ah);
    const lines = lineArt(S, art);
    const ink = mk(), ix = ink.getContext('2d'), inkData = ix.createImageData(w, h), id = inkData.data;
    const mask = mk(), mx = mask.getContext('2d'), mData = mx.createImageData(w, h), md = mData.data;
    const shown = mk(aw, ah), sx = shown.getContext('2d'), color = mk(aw, ah), cx = color.getContext('2d');
    const src = S.data, tones = new Map(); // Farbe an der Pinselspitze je Fläche
    const tone = ([X0, Y0, R, rid]) => {
      if (tones.has(rid)) return tones.get(rid);
      let best = null, bl = -1;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { // hellste von neun Proben: keine Linie erwischen
        const xx = Math.min(w - 1, Math.max(0, Math.round(X0 + dx * R * .5))), yy = Math.min(h - 1, Math.max(0, Math.round(Y0 + dy * R * .5))), j = (yy * w + xx) * 4;
        if (rid >= 0 && S.label[yy * w + xx] !== rid) continue;
        const l = src[j] + src[j + 1] + src[j + 2]; if (l > bl) { bl = l; best = `rgb(${src[j]},${src[j + 1]},${src[j + 2]})`; }
      }
      best ||= '#e8b04a'; tones.set(rid, best); return best;
    };
    // Zeitplan des Stifts: Zeichnen kostet 1 je Pixel, Absetzen und Hinfahren zum nächsten Strich ein Drittel der Strecke (mindestens etwas)
    const X = i => i % w, Y = i => (i - i % w) / w, plan = []; let cost = 0, lx = w / 2, ly = 0;
    for (const p of S.paths) { const a = p[0], dist = Math.hypot(X(a) - lx, Y(a) - ly), travel = dist < 3 ? 0 : 4 + dist * .33; plan.push({ p, from: [lx, ly], c0: cost, travel }); cost += travel + p.length; const e = p[p.length - 1]; lx = X(e); ly = Y(e); }
    const total = cost || 1;
    let inkNew = true;
    const dot = j => { id[j * 4 + 3] = 255; inkNew = true; };
    const stamp = i => { // Strich an dieser Stelle in seiner Breite freilegen (etwas großzügiger: daneben ist die Strichzeichnung ohnehin weiß)
      const r = Math.min(S.T + 1, Math.ceil(S.D[i] / 3) + 1) + 1, xx = i % w, yy = (i - xx) / w, r2 = (r + .5) * (r + .5);
      for (let dy = -r; dy <= r; dy++) { const y2 = yy + dy; if (y2 < 0 || y2 >= h) continue; for (let dx = -r; dx <= r; dx++) { const x2 = xx + dx; if (x2 < 0 || x2 >= w || dx * dx + dy * dy > r2) continue; const j = y2 * w + x2; if (!id[j * 4 + 3]) dot(j); } }
    };
    const dab = ([X0, Y0, R, rid]) => { // Pinseltupfer: Farbe nur in seiner Fläche (rid), beim letzten Durchgang (-1) überall
      const x0 = Math.max(0, Math.floor(X0 - R)), x1 = Math.min(w - 1, Math.ceil(X0 + R)), y0 = Math.max(0, Math.floor(Y0 - R)), y1 = Math.min(h - 1, Math.ceil(Y0 + R)), R2 = R * R;
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) { if ((xx - X0) * (xx - X0) + (yy - Y0) * (yy - Y0) > R2) continue; const j = yy * w + xx; if (rid < 0 || S.label[j] === rid) md[j * 4 + 3] = 255; }
    };
    let raf = 0, stopped = false, pi = 0, pj = 0, nd = 0, linesDone = false, colorDone = false, finish;
    const pen = Math.min(dw, dh) * .16;
    return Object.assign(new Promise(res => {
      const t0 = performance.now(); finish = res;
      const frame = now => {
        if (stopped) return res(false);
        const t = (now - t0) / 1000;
        if (background) background(ctx); else { ctx.fillStyle = '#fff'; ctx.fillRect(B.x, B.y, B.w, B.h); }
        // Phase 1: Der Bleistift fährt die Linien nach – am Ende steht die ganze Strichzeichnung
        const target = total * Math.min(1, t / lineSecs); let tip = null, lift = 0;
        while (pi < plan.length) {
          const P = plan[pi], d0 = P.c0 + P.travel, len = P.p.length;
          if (target < d0) { const f = (target - P.c0) / P.travel, a = P.p[0]; tip = [P.from[0] + (X(a) - P.from[0]) * f, P.from[1] + (Y(a) - P.from[1]) * f]; lift = Math.sin(Math.PI * f) * .9 + .1; break; }
          const upto = Math.min(len, Math.floor(target - d0) + 1);
          for (; pj < upto; pj++) stamp(P.p[pj]);
          const e = P.p[Math.max(0, pj - 1)]; tip = [X(e), Y(e)];
          if (pj < len) break;
          pi++; pj = 0;
        }
        if (pi >= plan.length && !linesDone) { // was neben den Wegen lag
          linesDone = true;
          for (let i = w + 1; i < n - w - 1; i++) if (S.line[i] && !id[i * 4 + 3]) { dot(i); dot(i - 1); dot(i + 1); dot(i - w); dot(i + w); }
        }
        if (inkNew) { inkNew = false; ix.putImageData(inkData, 0, 0); sx.globalCompositeOperation = 'copy'; sx.drawImage(ink, 0, 0, aw, ah); sx.globalCompositeOperation = 'source-in'; sx.drawImage(lines, 0, 0); }
        // Phase 2: Der Pinsel füllt Fläche für Fläche mit Farbe
        const tc = Math.max(0, t - lineSecs) / colorSecs; let brush = null;
        if (tc > 0) {
          const want = Math.min(S.dabs.length, Math.ceil(S.dabs.length * Math.min(1, tc)));
          const neu = nd < want || tc >= 1 && !colorDone;
          for (; nd < want; nd++) dab(S.dabs[nd]);
          if (nd) brush = S.dabs[nd - 1];
          if (neu) {
            if (tc >= 1) { colorDone = true; for (let i = 3; i < md.length; i += 4) md[i] = 255; }
            mx.putImageData(mData, 0, 0);
            cx.globalCompositeOperation = 'copy'; cx.drawImage(mask, 0, 0, aw, ah); cx.globalCompositeOperation = 'source-in'; cx.drawImage(art, 0, 0);
          }
          ctx.drawImage(color, ox, oy, dw, dh);
        }
        // Die Strichzeichnung liegt über der Farbe und geht am Schluss im fertigen Bild auf
        ctx.save(); ctx.imageSmoothingQuality = 'high'; if (tc > 0) ctx.globalCompositeOperation = 'multiply'; ctx.globalAlpha = tc < .7 ? 1 : Math.max(0, 1 - (tc - .7) / .3);
        if (ctx.globalAlpha > 0) ctx.drawImage(shown, ox, oy, dw, dh);
        ctx.restore();
        if (foreground) foreground(ctx); // z. B. das Sofortbild des Gastes über der Zeichnung
        // Bleistift bzw. Pinsel
        if (t < lineSecs && tip) pencil(ctx, ox + tip[0] * k, oy + tip[1] * k, pen, lift);
        else if (tc > 0 && tc < 1 && brush) brushTool(ctx, ox + brush[0] * k, oy + brush[1] * k, pen, tone(brush));
        if (tc >= 1.15) { ctx.drawImage(art, ox, oy, dw, dh); if (foreground) foreground(ctx); return res(true); } // zum Schluss genau das fertige Bild
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    }), { stop() { stopped = true; cancelAnimationFrame(raf); finish(false); } }); // stop() erfüllt mit false – wer auf das Ende wartet, hängt nicht
  }
  G.SketchDraw = { prepare, play, pencil };
})(window);
