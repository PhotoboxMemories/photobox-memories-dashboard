// Zeichenroboter: eigene Produkte in der Zeichnung (Betreiber 23.12.2026: „ich möchte auch Produkte als PNG hinzufügen, als Hintergrund oder irgendwie
// im Bild integrieren“, „sollen sie auch in der Hand halten können oder je nach Produkt passend platzieren“).
// Dashboard: Produktbild → einmal per KI zur Strichzeichnung (LINE_PROMPT), der Vermieter sieht sie und kann sie neu erzeugen. Fotobox: Plätze
//   'hand' | 'head' | 'body' | 'car' – das Produkt steht in der Vorlage der KI (MiniFigur.montage), die KI zeichnet es mit: Schrift kann leicht abweichen
//   'front' | 'back'                – das Produkt wird nach der KI genau so eingesetzt, wie es hochgeladen wurde: Schrift und Logo bleiben exakt
// Gleiche Datei in app-desktop/app und dashboard (Test robot-product.test.js).
(function (G) {
  'use strict';
  const PLACES = ['hand', 'head', 'body', 'car', 'front', 'back'], MAX = 6, SIZES = { small: .7, big: 1.35 }, byAI = p => ['hand', 'head', 'body', 'car'].includes(p);
  // Größe wählbar (Betreiber 23.12.2026) nur für 'front' und 'back'. In der Hand wirkt sie nicht: Die KI macht das Produkt von selbst passend groß (geprüft
  // 23.12.2026: aus .7 und 1.35 in der Vorlage wurde fast dieselbe Flasche); Kappe, Oberteil und Auto richten sich nach den Personen
  const scale = p => ['front', 'back'].includes(p?.place) && SIZES[p.size] || 1;
  // Beginnt wie alle Strichzeichnungen mit „Wandle das Foto in eine saubere schwarze Strichzeichnung um“ (so erkennt sie ai-generate). Kleingedrucktes fällt
  // weg: Klein auf dem Blatt kann der Stift es nicht schreiben, und die KI macht daraus falsche Wörter (geprüft 23.12.2026 mit vier Produktfotos)
  const LINE_PROMPT = 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: Zeichne genau dieses Produkt als einfaches Ausmalbild, gleiche Form, gleiche Ansicht, an derselben Stelle in derselben Größe. Den großen Markennamen Buchstabe für Buchstabe gleich als klare Druckschrift, kleine Schrift und Kleingedrucktes ganz weglassen. Nur dicke, glatte, geschlossene schwarze Konturen auf reinweißem Grund, so wenige Linien wie möglich. Keine Spiegelungen, keine Tropfen, keine Flächen, keine Schraffur, keine Grautöne, kein Schatten, kein Hintergrund, keine Personen, nichts dazuerfinden.';
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const size = im => [im.naturalWidth || im.width, im.naturalHeight || im.height];

  const clean = list => (Array.isArray(list) ? list : []).filter(p => p && p.id && typeof p.line === 'string' && p.line && !p.off).slice(0, MAX).map(p => ({ id: String(p.id), line: p.line, text: String(p.text || '').slice(0, 24), place: PLACES.includes(p.place) ? p.place : 'hand', size: SIZES[p.size] ? p.size : '' }));

  // Produktfoto → weißes Blatt für die KI (durchsichtiger Hintergrund wird weiß, Rand ringsum)
  function sheet(im) {
    const [w, h] = size(im), W = w > h * 1.15 ? 1248 : w > h * .87 ? 1024 : 832, H = W === 1248 ? 832 : W === 1024 ? 1024 : 1248, c = canvas(W, H), g = c.getContext('2d'), k = Math.min(W * .86 / w, H * .86 / h);
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(im, (W - w * k) / 2, (H - h * k) / 2, w * k, h * k); return c;
  }

  // Was liegt außen? Vom Rand her füllen; Linien vorher um r Bildpunkte dicker, damit kleine Lücken dicht sind. dark: Uint8Array (1 = Linie)
  function outside(dark, W, H, r) {
    const b = new Uint8Array(W * H), o = new Uint8Array(W * H), q = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (dark[y * W + x]) for (let j = Math.max(0, y - r), J = Math.min(H - 1, y + r); j <= J; j++) b.fill(1, j * W + Math.max(0, x - r), j * W + Math.min(W - 1, x + r) + 1);
    for (let x = 0; x < W; x++) q.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) q.push(y * W, y * W + W - 1);
    let z = 0; for (let i = 0; i < W * H; i++) z += b[i];
    while (q.length) { const k = q.pop(); if (o[k] || b[k]) continue; o[k] = 1; const x = k % W; if (x) q.push(k - 1); if (x < W - 1) q.push(k + 1); if (k >= W) q.push(k - W); if (k < W * (H - 1)) q.push(k + W); }
    o.lines = z; return o; // lines: Fläche der (dickeren) Linien
  }
  // Fläche des Produkts: alles, was nicht außen liegt. Hat der Umriss eine Lücke, läuft die Füllung hinein und das Innere wäre durchsichtig –
  // dann je Zeile und Spalte von der ersten bis zur letzten Linie füllen (leak: ab welchem Anteil; 0 = nie, bei Personen soll zwischen ihnen Platz bleiben)
  function body(dark, W, H, r = 2, leak = 0) {
    const o = outside(dark, W, H, r), inn = new Uint8Array(W * H), row = new Uint8Array(W * H); let a = 0, z = 0;
    const span = (m, n, at) => { for (let u = 0; u < m; u++) { let l = -1, e = -1; for (let v = 0; v < n; v++) if (dark[at(u, v)]) { if (l < 0) l = v; e = v; } if (l >= 0) for (let v = l; v <= e; v++) row[at(u, v)] = 1; } };
    span(H, W, (u, v) => u * W + v); span(W, H, (u, v) => v * W + u); for (let i = 0; i < W * H; i++) z += row[i];
    for (let i = 0; i < W * H; i++) if (!o[i]) { inn[i] = 1; a++; }
    if (!z || a >= z * leak) return inn;
    // Wenig Fläche heißt nicht immer Lücke (Kopfhörer, Haarreif): Lücke nur, wenn fast nichts umschlossen ist oder mit dichteren Linien deutlich mehr
    const e = a - o.lines, R = Math.max(r + 1, Math.round(Math.max(W, H) * .02)), O = outside(dark, W, H, R); let A = -O.lines; for (let i = 0; i < W * H; i++) A += !O[i];
    return e < z * .1 || A > e * 1.1 ? row : inn;
  }
  const darkOf = (d, n, t = 150) => { const k = new Uint8Array(n); for (let i = 0; i < n; i++) if (d[i * 4 + 3] > 40 && .3 * d[i * 4] + .59 * d[i * 4 + 1] + .11 * d[i * 4 + 2] < t) k[i] = 1; return k; };

  // Strichzeichnung → zugeschnittenes Produkt: außen durchsichtig, innen weiß, Linien schwarz. null = leeres Bild
  function cutout(im) {
    const [w, h] = size(im), k = Math.min(1, 1000 / Math.max(w, h)), c = canvas(w * k, h * k), g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H), p = d.data, dark = darkOf(p, W * H), inn = body(dark, W, H, 2, .75); let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let i = 0; i < W * H; i++) { if (!inn[i]) { p[i * 4 + 3] = 0; continue; } if (dark[i]) { const x = i % W, y = i / W | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } }
    if (x1 - x0 < 20 && y1 - y0 < 20) return null;
    x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(W - 1, x1 + 2); y1 = Math.min(H - 1, y1 + 2);
    g.putImageData(d, 0, 0); const o = canvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); return o;
  }

  // ---- Name auf dem Produkt: Der Stift ist etwa 0,5 mm dick. Fette Buchstaben unter 2,6 mm Breite laufen zu (geprüft 23.12.2026: „NORDTAL“ auf einer
  // 14 mm breiten Flasche wurde „HORDIAL“). Kleine Namen schreibt der Arm deshalb in dünnen Buchstaben aus einer Linie, unter 1,7 mm bleibt der Platz leer.
  // Schrift: Punkte als Ziffernpaare x (0–4) y (0–6), Leerzeichen = neu ansetzen
  const FONT = { A: '062046 1434', B: '06003041423303 3344453606', C: '4130100105163645', D: '06003041453606', E: '40000646 0333', F: '400006 0333', G: '41301001051636454323', H: '0006 4046 0343', I: '2026', J: '4045361605', K: '0006 400346', L: '000646', M: '0600234046', N: '06004640',
    O: '103041453616050110', P: '06003041423303', Q: '103041453616050110 2446', R: '06003041423303 2346', S: '413010010213334445361605', T: '0040 2026', U: '000516364540', V: '002640', W: '0016233640', X: '0046 4006', Y: '002340 2326', Z: '00400646',
    'Ä': '062246 1535 1011 3031', 'Ö': '123243453616050312 1011 3031', 'Ü': '020516364542 1011 3031', 0: '103041453616050110', 1: '112026', 2: '01103041420646', 3: '004022334445361605', 4: '36300444', 5: '400002324345361605', 6: '4130100105163645443303', 7: '004016', 8: '103041423313020110 130405163645443313', 9: '423313020110304145361605',
    '-': '1333', '.': '2526', '&': '46111030310405162643', '+': '2125 0343', '/': '0640', '!': '2024 2526', "'": '2021' };
  const plain = t => String(t || '').toUpperCase().replace(/ß/g, 'SS').replace(/[^A-ZÄÖÜ0-9]/g, c => FONT[c] ? c : FONT[c.normalize('NFD')[0]] ? c.normalize('NFD')[0] : ' ').replace(/\s+/g, ' ').trim();
  // Buchstaben finden: gleich hohe, freistehende dunkle Flecken nebeneinander in einer Reihe. m = Zahl der Buchstaben im eingetragenen Namen: Es zählt die
  // Reihe mit der ähnlichsten Anzahl, sonst gälten Rillen im Deckel oder „ZUCKERFREI“ als Name (Prüfung 23.12.2026)
  function letters(dark, W, H, m = 0) {
    const seen = new Uint8Array(W * H), all = [], wide = [], tiny = [], M = Math.max(W, H), min = m === 2 ? 2 : 3;
    for (let s = 0; s < W * H; s++) if (dark[s] && !seen[s]) { const st = [s], px = []; seen[s] = 1; let x0 = W, x1 = 0, y0 = H, y1 = 0;
      while (st.length) { const k = st.pop(), x = k % W, y = k / W | 0; px.push(k); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        for (let j = Math.max(0, y - 1); j <= Math.min(H - 1, y + 1); j++) for (let i = Math.max(0, x - 1); i <= Math.min(W - 1, x + 1); i++) { const q = j * W + i; if (dark[q] && !seen[q]) { seen[q] = 1; st.push(q); } } }
      const h = y1 - y0 + 1, w = x1 - x0 + 1, l = { px, h, w, x: (x0 + x1) / 2, y: (y0 + y1) / 2 }; if (h > M * .015 && h < M * .3 && w < h * 6) (w < h * 1.8 ? all : wide).push(l); if (h < M * .1 && w < M * .1) tiny.push(l); }
    all.sort((a, b) => a.x - b.x); const used = new Set(), off = r => m ? Math.abs(r.length - m) : -r.length; let best = null;
    for (const a of all) { if (used.has(a)) continue; const row = [a]; for (const b of all) { const l = row[row.length - 1], d = b.x - l.x; if (b.x > l.x && Math.abs(b.h / a.h - 1) < .3 && d < a.h * 2.4 && d > a.h * .15 && Math.abs(b.y - l.y) < Math.max(a.h * .25, d * .35)) row.push(b); }
      if (row.length < min) continue; for (const l of row) used.add(l); if (!best || off(row) < off(best) || (off(row) === off(best) && row[0].h > best[0].h)) best = row; }
    if (!best) return [];
    // Fehlen Buchstaben: Solche, die sich berühren (ein breiter Fleck) oder schräg stehen, liegen in derselben Zeile und gehören auch zum Namen
    const gap = (p, q) => q.x - q.w / 2 - p.x - p.w / 2, a = best[0], b = best[best.length - 1], tilt = (b.y - a.y) / ((b.x - a.x) || 1); let out = best;
    if (!m || best.length < m) {
      const row = all.concat(wide).filter(q => Math.abs(q.y - a.y - (q.x - a.x) * tilt) < a.h * .35 && q.h < a.h * 1.6 && q.h > a.h * .5).sort((p, q) => p.x - q.x);
      let i = row.indexOf(a), j = row.indexOf(b); while (i > 0 && gap(row[i - 1], row[i]) < a.h * .8) i--; while (j < row.length - 1 && gap(row[j], row[j + 1]) < a.h * .8) j++; out = row.slice(i, j + 1);
    } else if (best.length === m + 1 && m > 2) { // ein Zeichen zu viel (Stern neben dem Namen): das am Ende mit dem deutlich größeren Abstand gehört nicht dazu
      const g = best.slice(1).map((q, i) => gap(best[i], q)), mid = Math.max(1, g.slice().sort((p, q) => p - q)[g.length >> 1]), l = g[0], r = g[g.length - 1]; if (Math.max(l, r) > mid * 1.6) out = l > r ? best.slice(1) : best.slice(0, -1);
    }
    // Umriss-Schrift (das Innere von O, A, R …), Umlaut- und i-Punkte, Bindestriche: eigene Flecken, gehen mit ihrem Buchstaben weg
    return out.map(l => { const add = tiny.filter(q => !out.includes(q) && q.h < l.h * .9 && Math.abs(q.x - l.x) < l.w / 2 + l.h * .3 && Math.abs(q.y - l.y) < l.h * .9); return add.length ? { ...l, px: l.px.concat(...add.map(q => q.px)) } : l; });
  }
  // mm = Millimeter je Bildpunkt des Produkts auf dem Blatt, fein = dasselbe, begrenzt durch die Bildauflösung (große Blätter).
  // Rückgabe { img, name, strokes }: Ist der Name groß genug oder passt keine Buchstabenreihe zum eingetragenen Namen, bleibt alles, wie es ist. Sonst ist er
  // aus img entfernt; strokes = dieselben Buchstaben als Striche in Bildpunkten des Produkts (der Arm schreibt sie direkt: durch die Linien-Erkennung
  // geschickt, wurde aus „LUMERA“ „LUnCRY“). name = false: zu klein, das Produkt bleibt ohne Schrift
  function named(prod, text, mm, fein = mm, bold = 3.6, thin = 1.7) {
    const [W, H] = size(prod), same = { img: prod, name: true, strokes: [] }, t = [...plain(text)], m = t.length, cnt = t.filter(z => z !== ' ').length; if (cnt < 2) return same;
    const c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(prod, 0, 0);
    const d = g.getImageData(0, 0, W, H), dark = darkOf(d.data, W * H), row = letters(dark, W, H, cnt), n = row.length; if (n < 2) return same;
    // Name von der Mitte des ersten bis zur Mitte des letzten Buchstabens; hängen Buchstaben zusammen, zählt die Breite des Flecks. Schräglage nach den
    // Unterkanten („Limo“: L und o sind verschieden hoch)
    const a = row[0], b = row[n - 1], cap = Math.max(...row.map(l => l.h)), low = l => l.y + l.h / 2, x0 = a.x - Math.max(0, a.w - a.h) / 2, x1 = b.x + Math.max(0, b.w - b.h) / 2, sl0 = (low(b) - low(a)) / ((b.x - a.x) || 1), sl = Math.abs(sl0) < .03 ? 0 : sl0;
    const dx = x1 - x0, dy = dx * sl, span = Math.hypot(dx, dy), my = low(a) + ((x0 + x1) / 2 - a.x) * sl - cap / 2, fit = span / Math.max(1, m - 1) / cap, touch = row.some(l => l.w > l.h * 1.15);
    if (!(cnt < 4 ? n === cnt : Math.abs(n - cnt) < 2 || (n < cnt && touch && fit > .45 && fit < 1.6))) return same;
    if (span / (m - 1) * Math.min(mm, fein) >= bold) return same;
    // Knapp zu klein: Der Name läuft etwas breiter, wenn die Fläche um ihn Platz hat (bis zur nächsten Linie, bei einer Tasse nicht in den Henkel)
    const wall = (x, s) => { const y = Math.max(0, Math.min(H - 1, Math.round(my))); while (x > 0 && x < W - 1 && !dark[y * W + x]) x += s; return x; }, xl = wall(Math.max(0, Math.floor(a.x - a.w / 2) - 3), -1), xr = wall(Math.min(W - 1, Math.ceil(b.x + b.w / 2) + 3), 1), room = (xr - xl) * .92;
    for (const l of row) for (const k of l.px) for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const q = k + j * W + i; if (q >= 0 && q < W * H && d.data[q * 4 + 3]) d.data[q * 4] = d.data[q * 4 + 1] = d.data[q * 4 + 2] = 255; }
    g.putImageData(d, 0, 0);
    let step = span / (m - 1), mx = (x0 + x1) / 2; if (step * mm < thin && Math.abs(dy) < span * .1 && room / m * mm >= thin) { step = thin / mm; const r = (xr - xl - room) / 2 + step * m / 2; mx = Math.max(xl + r, Math.min(xr - r, mx)); }
    if (step * mm < thin * .999) return { img: c, name: false, strokes: [] };
    const h = Math.max(cap, Math.min(cap * 1.4, 2.2 / mm)), w = Math.min(step * .66, h * .75), cos = dx / span, sin = dy / span, strokes = [];
    t.forEach((ch, i) => { const o = (i - (m - 1) / 2) * step;
      for (const z of (FONT[ch] || '').split(' ')) { const q = []; for (let k = 0; k + 1 < z.length; k += 2) { const u = o + (z[k] / 4 - .5) * w, v = (z[k + 1] / 6 - .5) * h; q.push([mx + u * cos - v * sin, my + u * sin + v * cos]); } if (q.length > 1) strokes.push(q); } });
    return { img: c, name: true, strokes };
  }

  // Produkt in Zielgröße mit kräftigen Linien: Verkleinert würden sie hellgrau und dünn, der Arm (und die KI) ließe sie weg
  function sized(prod, w, h) {
    const [pw] = size(prod), c = canvas(w, h), g = c.getContext('2d'), s = c.width / pw, r = s < .15 ? .5 : s < .3 ? .9 : s < .6 ? .8 : 0; g.imageSmoothingQuality = 'high'; g.drawImage(prod, 0, 0, c.width, c.height);
    if (r) { g.globalCompositeOperation = 'darken'; for (const [i, j] of [[-r, 0], [r, 0], [0, -r], [0, r]]) g.drawImage(prod, i, j, c.width, c.height); }
    return c;
  }

  // Offene Zeichnungen (unten oder seitlich abgeschnitten) an diesen Kanten schließen, sonst liefe das Produkt „dahinter“ durch die Kleidung
  function fence(dark, W, H) {
    const d = dark.slice(); let x0 = W, x1 = -1, y1 = -1; for (let i = 0; i < W * H; i++) if (dark[i]) { const x = i % W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y1 = i / W | 0; } if (y1 < 0) return d;
    const t = Math.round(H * .02), wall = (u0, u1, v0, v1, at) => { let l = -1, e = -1; for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) if (dark[at(u, v)]) { if (l < 0) l = u; e = u; break; } return [l, e]; };
    let [l, e] = wall(x0, x1, Math.max(0, y1 - t), y1, (u, v) => v * W + u); if (l >= 0) for (let x = l; x <= e; x++) for (let v = Math.max(0, y1 - t); v <= y1; v++) d[v * W + x] = 1;
    for (const [a, b] of [[x0, Math.min(W - 1, x0 + t)], [Math.max(0, x1 - t), x1]]) { [l, e] = wall(0, y1, a, b, (u, v) => u * W + v); if (l >= 0) for (let y = l; y <= e; y++) for (let v = a; v <= b; v++) d[y * W + v] = 1; }
    return d;
  }

  // Fertige Zeichnung + Produkt. 'front': unten vor den Personen (bei einer Person seitlich), deckt die Beine dahinter ab. 'back': groß hinter den Personen.
  // n = Zahl der Personen (für 'front'), sonst Mitte; f = gewählte Größe (scale); open = Stil ohne geschlossene Unterkante (Köpfe, Brustbild);
  // text = Name auf dem Produkt, field = Zeichenfläche { w, h } in mm (Vorgabe 4 × 6 Zoll): danach entscheidet named(), wie der Name geschrieben wird
  // Hat das Produkt davor einen kleinen Namen, trägt das Ergebnis .strokes (Name als Striche, 0…1) und .clean (Bild ohne Namen) für vectorize()
  function stamp(art, prod, place, n = 2, f = 1, open = false, text = '', field = null) {
    const [w, h] = size(art), k = 1248 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), out = canvas(W, H), g = out.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(art, 0, 0, W, H);
    const [pw, ph] = size(prod); let d = g.getImageData(0, 0, W, H), dark = darkOf(d.data, W * H);
    let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let i = 0; i < W * H; i++) if (dark[i]) { const x = i % W, y = i / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return out;
    const F = field || { w: 97, h: 140 }; // Zeichenfläche in mm (Vorgabe A6 mit 4 mm Rand, auch für die Vorschau im Dashboard); Zeichnung + Produkt füllen sie zusammen (RobotDraw schneidet weiße Ränder weg)
    if (place === 'front') {
      const lay = z => { // Platz und Name bei der Vergrößerung z
        const s = Math.min((x1 - x0) * (n === 1 ? .5 : .46) * z / pw, (y1 - y0) * .34 * z / ph, W * .94 / pw), a = pw * s, b = ph * s, X = n === 1 ? Math.min(W - a - W * .03, x1 - a * .62) : (x0 + x1 - a) / 2, Y = Math.max(0, Math.min(H - b - H * .012, y1 - b + H * .02));
        return { s, a, b, X, Y, N: named(prod, text, s * Math.min(F.w / (Math.max(x1, X + a) - Math.min(x0, X)), F.h / (Math.max(y1, Y + b) - Math.min(y0, Y))), s / 12.5) };
      };
      // „Groß“ heißt: Der Name soll zu lesen sein. Reicht es knapp nicht (schmale Flasche, Papier mit Logo-Streifen), darf das Produkt noch bis zu 40 % wachsen
      let L = lay(f); if (f > 1 && text) for (const k of [1.12, 1.25, 1.4]) { if (L.N.name) break; const g = lay(f * k); if (g.N.name) L = g; }
      const { s, a, b, X, Y, N } = L, P = sized(N.img, a, b), m = canvas(W, H), x = m.getContext('2d'); for (const [i, j] of [[-7, 0], [7, 0], [0, -7], [0, 7], [-5, -5], [5, -5], [-5, 5], [5, 5]]) x.drawImage(P, X + i, Y + j); // weißer Saum: Linien der Personen enden kurz vor dem Produkt
      x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, W, H);
      g.drawImage(m, 0, 0); g.drawImage(P, X, Y); if (!N.strokes.length) return out;
      const clean = canvas(W, H); clean.getContext('2d').drawImage(out, 0, 0); const st = N.strokes.map(q => q.map(([u, v]) => [X + u * s, Y + v * s]));
      g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#000'; g.lineWidth = 3; for (const q of st) { g.beginPath(); q.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](u, v)); g.stroke(); }
      return Object.assign(out, { clean, strokes: st.map(q => q.map(([u, v]) => [u / W, v / H])) });
    }
    // Breites Produkt (Schachtel, Schriftzug): wie ein Schild über den Personen, sonst verdecken die Köpfe den Namen. Die Personen rücken dafür nach unten
    let s = Math.min(W * .95 / pw, H * .95 / ph) * Math.min(1, f * .85), py = (H - ph * s) / 2;
    if (pw > ph * 1.25) {
      s = Math.min(s, H * .3 * f / ph); py = H * .02; const top = py + ph * s * .88, bw = x1 - x0 + 1, bh = y1 - y0 + 1, k2 = Math.min(1, (H * .985 - top) / bh, W * .97 / bw), c = canvas(W, H), z = c.getContext('2d');
      z.fillStyle = '#fff'; z.fillRect(0, 0, W, H); z.drawImage(out, x0, y0, bw, bh, (W - bw * k2) / 2, H * .985 - bh * k2, bw * k2, bh * k2);
      g.drawImage(c, 0, 0); d = g.getImageData(0, 0, W, H); dark = darkOf(d.data, W * H, 190);
    }
    const inn = body(open ? fence(dark, W, H) : dark, W, H, 6), m = canvas(W, H), x = m.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, H); x.drawImage(sized(prod, pw * s, ph * s), (W - pw * s) / 2, py);
    const q = x.getImageData(0, 0, W, H).data, t = d.data;
    for (let i = 0; i < W * H; i++) if (!inn[i]) for (let j = 0; j < 3; j++) t[i * 4 + j] = Math.min(t[i * 4 + j], q[i * 4 + j]);
    g.putImageData(d, 0, 0); return out;
  }

  G.RobotProduct = { PLACES, MAX, byAI, LINE_PROMPT, clean, sheet, scale, named, letters, plain, cutout, sized, stamp, body, outside };
})(typeof window !== 'undefined' ? window : globalThis);
