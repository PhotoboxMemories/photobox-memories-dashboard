// Zeichenroboter: eigene Produkte in der Zeichnung (Betreiber 23.12.2026: „ich möchte auch Produkte als PNG hinzufügen, als Hintergrund oder irgendwie
// im Bild integrieren“, „sollen sie auch in der Hand halten können oder je nach Produkt passend platzieren“).
// Dashboard: Produktbild → einmal per KI zur Strichzeichnung (LINE_PROMPT), der Vermieter sieht sie und kann sie neu erzeugen. Fotobox: Plätze
//   'hand' | 'head' | 'body' | 'car' – das Produkt steht in der Vorlage der KI (MiniFigur.montage), die KI zeichnet es mit: Schrift kann leicht abweichen
//   'front' | 'back'                – das Produkt wird nach der KI genau so eingesetzt, wie es hochgeladen wurde: Schrift und Logo bleiben exakt
// Gleiche Datei in app-desktop/app und dashboard (Test robot-product.test.js).
(function (G) {
  'use strict';
  const PLACES = ['logo', 'sign', 'hand', 'head', 'body', 'car', 'front', 'back'], isLogo = p => ['logo', 'sign'].includes(p?.place), MAX = 6, SIZES = { small: .7, big: 1.35 }, byAI = p => ['hand', 'head', 'body', 'car'].includes(p);
  // Größe wählbar (Betreiber 23.12.2026) nur für 'front' und 'back'. In der Hand wirkt sie nicht: Die KI macht das Produkt von selbst passend groß (geprüft
  // 23.12.2026: aus .7 und 1.35 in der Vorlage wurde fast dieselbe Flasche); Kappe, Oberteil und Auto richten sich nach den Personen
  const scale = p => ['front', 'back'].includes(p?.place) && SIZES[p.size] || 1;
  // Beginnt wie alle Strichzeichnungen mit „Wandle das Foto in eine saubere schwarze Strichzeichnung um“ (so erkennt sie ai-generate). Kleingedrucktes fällt
  // weg: Klein auf dem Blatt kann der Stift es nicht schreiben, und die KI macht daraus falsche Wörter (geprüft 23.12.2026 mit vier Produktfotos)
  const LINE_PROMPT = 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: Zeichne genau dieses Produkt als einfaches Ausmalbild, gleiche Form, gleiche Ansicht, an derselben Stelle in derselben Größe. Den großen Markennamen Buchstabe für Buchstabe gleich als klare Druckschrift, kleine Schrift und Kleingedrucktes ganz weglassen. Nur dicke, glatte, geschlossene schwarze Konturen auf reinweißem Grund, so wenige Linien wie möglich. Keine Spiegelungen, keine Tropfen, keine Flächen, keine Schraffur, keine Grautöne, kein Schatten, kein Hintergrund, keine Personen, nichts dazuerfinden.';
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const size = im => [im.naturalWidth || im.width, im.naturalHeight || im.height];

  const clean = list => (Array.isArray(list) ? list : []).filter(p => p && p.id && !p.off && (isLogo(p) ? typeof p.img === 'string' && p.img : typeof p.line === 'string' && p.line)).slice(0, MAX).map(p => ({ id: String(p.id), line: isLogo(p) ? p.img : p.line, text: isLogo(p) ? '' : String(p.text || '').slice(0, 24), place: PLACES.includes(p.place) ? p.place : 'hand', size: SIZES[p.size] ? p.size : '' }));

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
  // spots = Gesichter in der Zeichnung (MiniFigur.bust): Für den Namen wächst das Produkt nicht über Mund und Kinn
  // Hat das Produkt davor einen kleinen Namen, trägt das Ergebnis .strokes (Name als Striche, 0…1) und .clean (Bild ohne Namen) für vectorize()
  function stamp(art, prod, place, n = 2, f = 1, open = false, text = '', field = null, spots = null) {
    const [w, h] = size(art), k = 1248 / Math.max(w, h), W = Math.round(w * k), H = Math.round(h * k), out = canvas(W, H), g = out.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(art, 0, 0, W, H);
    const [pw, ph] = size(prod); let d = g.getImageData(0, 0, W, H), dark = darkOf(d.data, W * H);
    let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let i = 0; i < W * H; i++) if (dark[i]) { const x = i % W, y = i / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) return out;
    const F = field || { w: 97, h: 140 }; // Zeichenfläche in mm (Vorgabe A6 mit 4 mm Rand, auch für die Vorschau im Dashboard); Zeichnung + Produkt füllen sie zusammen (RobotDraw schneidet weiße Ränder weg)
    if (place === 'front') {
      const lay = z => { // Platz und Name bei der Vergrößerung z
        const s = Math.min((x1 - x0) * (n === 1 ? .5 : .46) * z / pw, (y1 - y0) * .34 * z / ph, W * .94 / pw), a = pw * s, b = ph * s, X = n === 1 ? Math.min(W - a - W * .03, x1 - a * .62) : (x0 + x1 - a) / 2, Y = Math.max(0, Math.min(H - b - H * .012, y1 - b + H * .02));
        const mm = s * Math.min(F.w / (Math.max(x1, X + a) - Math.min(x0, X)), F.h / (Math.max(y1, Y + b) - Math.min(y0, Y))); return { s, a, b, X, Y, mm, N: named(prod, text, mm, s / 12.5) };
      };
      // „Groß“ heißt: Der Name soll zu lesen sein. Reicht es knapp nicht (schmale Flasche, Papier mit Logo-Streifen), darf das Produkt noch bis zu 40 % wachsen
      const hits = q => (spots || []).some(p => q.X < (p.x + p.rx * .6) * W && q.X + q.a > (p.x - p.rx * .6) * W && q.Y < (p.y + p.ry * .85) * H);
      let L = lay(f); if (f > 1 && text) for (const k of [1.12, 1.25, 1.4]) { if (L.N.name) break; const g = lay(f * k); if (hits(g)) break; if (g.N.name) L = g; }
      if (prod.strokes) for (const k of [1.15, 1.3, 1.5, 1.75, 2]) { if (prod.low * L.mm >= 2.3) break; const g = lay(f * k); if (hits(g)) break; L = g; } // Schild: auch die kleinste Zeile soll zu lesen sein
      const { s, a, b, X, Y } = L, N = prod.strokes ? { img: prod.blank, strokes: prod.strokes.map(q => q.map(([u, v]) => [u * pw, v * ph])) } : L.N, P = sized(N.img, a, b), m = canvas(W, H), x = m.getContext('2d'); for (const [i, j] of [[-7, 0], [7, 0], [0, -7], [0, 7], [-5, -5], [5, -5], [-5, 5], [5, 5]]) x.drawImage(P, X + i, Y + j); // weißer Saum: Linien der Personen enden kurz vor dem Produkt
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

  // ---------- Echtes Logo (Betreiber 24.12.2026: „muss einfacher sein, Kundenprodukte in die Zeichnung zu integrieren“) ----------
  // Vorher zeichnete die KI das Logo nach: andere Schrift, falscher Name, zweite Zeile weg. Jetzt lässt sie die Brust frei (MiniFigur.promptWith 'logo'),
  // und das Original kommt genau dorthin – ohne KI und ohne Eintippen.
  // ink: Logo-Bild → schwarz auf weiß, zugeschnitten. Hintergrund = durchsichtig oder die Farbe am Rand (auch dunkel oder mit Verlauf). Jede Form für sich
  // (Prüfung 24.12.2026: weißer Name neben buntem Zeichen verschwand, schwarze Schrift auf gelbem Kreis ging in der Fläche unter): Steht auf einer Form
  // etwas in anderer Farbe, bleibt von ihr nur der Rand und das andere wird schwarz; Weiß in einer Farbfläche bleibt frei; eine weiße Karte zählt nicht mit
  const WHITE = 225;
  function ink(im) {
    const [w, h] = size(im), k = Math.min(3, 1400 / Math.max(w, h)), c = canvas(w * k, h * k), g = c.getContext('2d', { willReadFrequently: true }), W = c.width, H = c.height, N = W * H; g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H);
    const d = g.getImageData(0, 0, W, H), p = d.data, open = i => p[i * 4 + 3] < 128, white = i => Math.min(p[i * 4], p[i * 4 + 1], p[i * 4 + 2]) > WHITE, off = (i, r, s, t) => Math.max(Math.abs(p[i * 4] - r), Math.abs(p[i * 4 + 1] - s), Math.abs(p[i * 4 + 2] - t));
    const mid = px => [0, 1, 2].map(j => { const v = px.map(i => p[i * 4 + j]).sort((a, b) => a - b); return v[v.length >> 1]; });
    // Zusammenhängende Fläche gleicher Farbe ab den Startpunkten; ein Verlauf zählt mit (die Farbe darf sich langsam ändern), Kanten halten sie auf
    const R = new Float32Array(N), S = new Float32Array(N), B = new Float32Array(N), flood = (px, col, ok) => {
      const m = new Uint8Array(N), q = []; for (const i of px) if (off(i, ...col) <= 40 && !m[i]) { m[i] = 1; [R[i], S[i], B[i]] = col; q.push(i); }
      const go = (i, o) => { if (m[o] || !ok(o) || off(o, R[i], S[i], B[i]) > 40) return; m[o] = 1; const e = off(o, R[i], S[i], B[i]) > 14 ? 0 : .06; /* weiche Kanten ziehen die Farbe nicht mit */ R[o] = R[i] + (p[o * 4] - R[i]) * e; S[o] = S[i] + (p[o * 4 + 1] - S[i]) * e; B[o] = B[i] + (p[o * 4 + 2] - B[i]) * e; q.push(o); };
      for (let z = 0; z < q.length; z++) { const i = q[z], x = i % W; if (x) go(i, i - 1); if (x < W - 1) go(i, i + 1); if (i >= W) go(i, i - W); if (i < N - W) go(i, i + W); } return { m, q };
    };
    // Farbe einer Fläche an jeder Stelle: Mittel je Feld (28 Punkte), leere Felder von den Nachbarn
    const near = px => {
      const C = 28, U = Math.ceil(W / C), V = Math.ceil(H / C), a = new Float64Array(U * V * 4); for (const i of px) { const o = ((i / W | 0) / C | 0) * U + ((i % W) / C | 0); a[o * 4] += p[i * 4]; a[o * 4 + 1] += p[i * 4 + 1]; a[o * 4 + 2] += p[i * 4 + 2]; a[o * 4 + 3]++; }
      let todo = []; const col = Array.from({ length: U * V }, (_, o) => a[o * 4 + 3] ? [0, 1, 2].map(j => a[o * 4 + j] / a[o * 4 + 3]) : (todo.push(o), null));
      while (todo.length) { const neu = [], rest = []; for (const o of todo) { const n = [o % U ? o - 1 : -1, o % U < U - 1 ? o + 1 : -1, o - U, o + U].map(e => col[e]).filter(Boolean); n.length ? neu.push([o, [0, 1, 2].map(j => n.reduce((s, e) => s + e[j], 0) / n.length)]) : rest.push(o); } if (!neu.length) break; for (const [o, v] of neu) col[o] = v; todo = rest; }
      return i => col[((i / W | 0) / C | 0) * U + ((i % W) / C | 0)];
    };
    const rim = []; for (let x = 0; x < W; x++) rim.push(x, N - W + x); for (let y = 1; y < H - 1; y++) rim.push(y * W, y * W + W - 1);
    const solid = rim.filter(i => !open(i)), F = new Uint8Array(N); // F: gehört zum Logo
    if (solid.length > rim.length / 2) { const f = flood(solid, mid(solid), i => !open(i)), at = near(f.q); for (let i = 0; i < N; i++) if (!open(i) && !f.m[i] && off(i, ...at(i)) > 48) F[i] = 1; } else for (let i = 0; i < N; i++) if (!open(i)) F[i] = 1;
    // Abstand zum Rand der Form (bis 24 Punkte)
    const D = new Uint8Array(N); { let q = []; for (let i = 0; i < N; i++) if (F[i]) { const x = i % W; if (!x || x === W - 1 || i < W || i >= N - W || !F[i - 1] || !F[i + 1] || !F[i - W] || !F[i + W]) { D[i] = 1; q.push(i); } } for (let r = 2; r < 25 && q.length; r++) { const n = []; for (const i of q) { const x = i % W; for (const o of [x ? i - 1 : i, x < W - 1 ? i + 1 : i, i >= W ? i - W : i, i < N - W ? i + W : i]) if (F[o] && !D[o]) { D[o] = r; n.push(o); } } q = n; } }
    const on = new Uint8Array(N), seen = new Uint8Array(N), edge = Math.max(4, Math.round(Math.max(W, H) * .006)); let x0 = W, y0 = H, x1 = -1, y1 = -1;
    for (let s = 0; s < N; s++) {
      if (!F[s] || seen[s]) continue; const px = [s]; seen[s] = 1; // eine Form
      for (let z = 0; z < px.length; z++) { const i = px[z], x = i % W, y = i / W | 0; for (let b = Math.max(0, y - 1); b <= Math.min(H - 1, y + 1); b++) for (let a = Math.max(0, x - 1); a <= Math.min(W - 1, x + 1); a++) { const o = b * W + a; if (F[o] && !seen[o]) { seen[o] = 1; px.push(o); } } }
      if (px.length < 12) continue;
      const deep = px.filter(i => D[i] > 2 && D[i] < 7), ring = deep.length > 20 ? deep : px, col = mid(ring), card = Math.min(...col) > WHITE, f = flood(ring, col, i => F[i]), at = near(f.q), other = i => !f.m[i] && D[i] !== 1 && off(i, ...at(i)) > 64;
      const extra = px.filter(i => other(i) && (card ? D[i] === 0 || D[i] > 3 : !white(i))), set = new Set(extra); // Punkte in anderer Farbe
      const core = extra.filter(i => set.has(i - 2) && set.has(i + 2) && set.has(i - 2 * W) && set.has(i + 2 * W)).length, two = core > px.length * (card ? .003 : .012);
      for (const i of px) on[i] = two ? (set.has(i) || (!card && D[i] && D[i] <= edge) ? 1 : 0) : card || !(other(i) && white(i)) ? 1 : 0;
    }
    for (let i = 0; i < N; i++) if (on[i]) { const x = i % W, y = i / W | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 - x0 < 12 && y1 - y0 < 12) return null;
    for (let i = 0; i < N; i++) { p[i * 4] = p[i * 4 + 1] = p[i * 4 + 2] = on[i] ? 0 : 255; p[i * 4 + 3] = 255; }
    g.putImageData(d, 0, 0); const o = canvas(x1 - x0 + 1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0); return o;
  }
  // chest: größte freie Fläche in der Form des Logos auf der Brust jeder Person (spots = Gesichter 0…1). null: da ist kein Platz
  function chest(art, spots, ratio) {
    const [w, h] = size(art), k = 600 / Math.max(w, h), c = canvas(w * k, h * k), W = c.width, H = c.height, g = c.getContext('2d', { willReadFrequently: true }); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(art, 0, 0, W, H);
    const d = darkOf(g.getImageData(0, 0, W, H).data, W * H, 170), I = new Int32Array((W + 1) * (H + 1)); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) I[(y + 1) * (W + 1) + x + 1] = d[y * W + x] + I[y * (W + 1) + x + 1] + I[(y + 1) * (W + 1) + x] - I[y * (W + 1) + x];
    const full = (x, y, a, b) => I[(y + b) * (W + 1) + x + a] - I[y * (W + 1) + x + a] - I[(y + b) * (W + 1) + x] + I[y * (W + 1) + x];
    const out = (spots || []).map(s => {
      const hF = s.ry * 2 * H, X = s.x * W, chin = (s.y + s.ry) * H, rand = hF * .04;
      for (let a = Math.round(hF * .85); a > hF * .24; a--) {
        const b = Math.round(a / ratio), A = Math.round(a + rand * 2), B = Math.round(b + rand * 2); let m = null; if (b > hF * .8) continue;
        for (let y = Math.round(chin + hF * .2); y + B < Math.min(H, chin + hF * 1.25); y++) for (let x = Math.max(0, Math.round(X - hF * .35 - A / 2)); x <= X + hF * .35 - A / 2 && x + A < W; x++) {
          if (full(x, y, A, B)) continue; const q = Math.abs(x + A / 2 - X) + Math.abs(y + B / 2 - chin - hF * .6) * .6; if (!m || q < m.q) m = { q, x: x + rand, y: y + rand, a, b };
        }
        if (m) return { x: m.x, y: m.y, w: m.a, h: m.b };
      }
      return null;
    }), min = Math.min(...out.filter(Boolean).map(r => r.w)); // alle ungefähr gleich groß
    return out.map(r => { if (!r) return null; const a = Math.min(r.w, min * 1.25), b = a / ratio; return { x: (r.x + (r.w - a) / 2) / W, y: (r.y + (r.h - b) / 2) / H, w: a / W, h: b / H }; });
  }
  // rows: Zeilen eines Logos von oben nach unten (Zeichen, Name, Unterzeile), getrennt durch weiße Streifen. Umlaut- und i-Punkte gehören zur Zeile darunter
  // (sonst würde aus MÜLLER „MULLER“). main = der Name (breite Zeilen; mehrere fast gleich hohe gehören zusammen), ohne Schrift die größte Form
  function rows(logo) {
    const [W, H] = size(logo), d = darkOf(logo.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, W * H), raw = []; let r = null, leer = 0;
    for (let y = 0; y < H; y++) { let a = -1, b = -1; for (let x = 0; x < W; x++) if (d[y * W + x]) { if (a < 0) a = x; b = x; } if (a < 0) { leer++; continue; } if (!r || leer >= Math.max(2, H * .006)) raw.push(r = { y0: y, y1: y, x0: a, x1: b }); leer = 0; r.y1 = y; r.x0 = Math.min(r.x0, a); r.x1 = Math.max(r.x1, b); }
    const high = q => q.y1 - q.y0 + 1, wide = q => q.x1 - q.x0 + 1, blobs = q => { const v = []; let l = null; for (let x = q.x0; x <= q.x1 + 1; x++) { let n = 0; if (x <= q.x1) for (let y = q.y0; y <= q.y1; y++) n += d[y * W + x]; if (n) { if (!l) v.push(l = { w: 0, n: 0 }); l.w++; l.n += n; } else l = null; } return v; };
    const dots = (q, o) => { if (high(q) > high(o) * .4 || o.y0 - q.y1 > high(o) * .4) return false; const v = blobs(q); return v.every(l => l.w < high(o) * .6) && (v.length <= 2 || v.reduce((s, l) => s + l.n / (l.w * high(q)), 0) / v.length > .68); };
    const out = []; for (let i = 0; i < raw.length; i++) { const q = raw[i], o = raw[i + 1]; if (o && dots(q, o)) { o.y0 = q.y0; o.x0 = Math.min(o.x0, q.x0); o.x1 = Math.max(o.x1, q.x1); } else out.push(q); }
    const area = q => high(q) * wide(q), text = out.filter(q => wide(q) > high(q) * 2.4 && blobs(q).length > 1), top = (text.length ? text : out).reduce((a, q) => area(q) > area(a) ? q : a, (text.length ? text : out)[0]);
    for (const q of out) q.main = q === top || (text.includes(q) && high(q) > high(top) * .6); return out;
  }
  const MIN = 2.4, NAME = 1.8; // mm: niedrigere Zeilen verschmieren mit dem Stift (0,5 mm); der Name aus Großbuchstaben geht etwas kleiner
  // emblem: Logo auf jede freie Brust setzen. trace(Logo) → Striche (0…1, RobotDraw.vectorize), damit auch kleine Buchstaben sauber bleiben. Zeilen, die dort
  // für den Stift zu klein wären, fallen weg (out.less), der Name nie. null: kein Platz, oder selbst der Name wäre zu klein – dann als Schild
  function emblem(art, logo, spots, trace = null, field = null) {
    const [w, h] = size(art), F = field || { w: 97, h: 140 }, mm = Math.min(F.w, F.h * w / h), z = rows(logo), high = q => q.y1 - q.y0 + 1;
    const only = keep => { // nur diese Zeilen, dicht zusammengerückt (eine Lücke bleibt höchstens so groß wie eine halbe Zeile)
      if (keep.length === z.length) return logo; const x0 = Math.min(...keep.map(q => q.x0)), x1 = Math.max(...keep.map(q => q.x1)), at = []; let y = 0; keep.forEach((q, i) => { if (i) y += Math.min(q.y0 - keep[i - 1].y1, Math.min(high(q), high(keep[i - 1])) * .5); at.push(Math.round(y)); y += high(q); });
      const c = canvas(x1 - x0 + 1, y), x = c.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); keep.forEach((q, i) => x.drawImage(logo, x0, q.y0, c.width, high(q), 0, at[i], c.width, high(q))); return c;
    };
    const fit = keep => { const l = only(keep), [a, b] = size(l), r = chest(art, spots, a / b).filter(Boolean); if (!r.length) return null; const s = Math.min(...r.map(q => q.w)) * mm / a; return keep.every(q => high(q) * s >= (q.main ? NAME : MIN)) ? { l, r, s } : null; };
    // alles; sonst Zeile für Zeile weglassen, die kleinste zuerst, dann das Zeichen; der Name bleibt
    let keep = z.slice(), ok = fit(keep); const weg = z.filter(q => !q.main).sort((a, b) => high(a) - high(b));
    for (const q of weg) { if (ok) break; keep = keep.filter(o => o !== q); ok = fit(keep); }
    if (!ok) return null; logo = ok.l; const at = ok.r, breit = size(logo)[0] * ok.s, less = keep.length < z.length;
    const paths = trace ? trace(logo, breit) : null, k = 1248 / Math.max(w, h), out = canvas(w * k, h * k), g = out.getContext('2d'), W = out.width, H = out.height; g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(art, 0, 0, W, H);
    const clean = canvas(W, H); clean.getContext('2d').drawImage(out, 0, 0); g.imageSmoothingQuality = 'high'; g.globalCompositeOperation = 'multiply';
    const strokes = paths ? at.flatMap(r => paths.map(q => q.map(([u, v]) => [r.x + u * r.w, r.y + v * r.h]))) : [];
    if (strokes.length) { g.strokeStyle = '#000'; g.lineWidth = 3; g.lineCap = g.lineJoin = 'round'; for (const q of strokes) { g.beginPath(); q.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](u * W, v * H)); g.stroke(); } }
    else for (const r of at) g.drawImage(logo, r.x * W, r.y * H, r.w * W, r.h * H);
    return Object.assign(out, { at, less }, strokes.length ? { clean, strokes } : {});
  }
  // board: Logo groß auf einem weißen Schild mit Rahmen, steht vor den Personen (stamp 'front'). Mit trace schreibt der Arm auch hier das Logo aus eigenen
  // Strichen (.strokes 0…1, .blank = Schild ohne Logo): Durch das ganze Blatt geschickt wurden die Buchstaben unleserlich (Prüfung 24.12.2026)
  function board(logo, trace = null) {
    const [w, h] = size(logo), k = Math.min(900 / w, 520 / h), a = w * k, b = h * k, p = Math.max(36, Math.min(a, b) * .18), c = canvas(a + p * 2, b + p * 2), g = c.getContext('2d'), r = p * .7;
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 8; g.beginPath(); g.moveTo(4 + r, 4); for (const [x1, y1, x2, y2] of [[c.width - 4, 4, c.width - 4, c.height - 4], [c.width - 4, c.height - 4, 4, c.height - 4], [4, c.height - 4, 4, 4], [4, 4, c.width - 4, 4]]) g.arcTo(x1, y1, x2, y2, r); g.closePath(); g.fill(); g.stroke();
    const blank = canvas(c.width, c.height); blank.getContext('2d').drawImage(c, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(logo, p, p, a, b); const s = trace ? trace(logo, Math.min(45 / c.width, 48 / c.height) * a) : [], low = Math.min(...rows(logo).map(q => q.y1 - q.y0 + 1)) * k; // low: kleinste Zeile, danach wächst das Schild (stamp)
    return s.length ? Object.assign(c, { blank, low, strokes: s.map(q => q.map(([u, v]) => [(p + u * a) / c.width, (p + v * b) / c.height])) }) : c;
  }

  G.RobotProduct = { isLogo, ink, rows, chest, emblem, board, PLACES, MAX, byAI, LINE_PROMPT, clean, sheet, scale, named, letters, plain, cutout, sized, stamp, body, outside };
})(typeof window !== 'undefined' ? window : globalThis);
