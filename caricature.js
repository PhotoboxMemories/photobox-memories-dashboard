// Live-Karikatur: Jedes Foto wird von der zentralen KI zur Karikatur und danach vor allen Gästen Strich für Strich
// gezeichnet und eingefärbt (sketch-draw.js). Einstellungen je Ereignis in settings.x.caricature (Dashboard und Fotobox).
// Dieselbe Datei läuft in der Fotobox, auf dem zweiten Bildschirm (mosaik.html) und im Dashboard (Vorschau).
(function (G) {
  'use strict';
  const PROMPT = 'Verwandle das Foto in eine handgezeichnete Karikatur: großer Kopf, kleiner Körper, freundlich und schmeichelhaft, ' +
    'alle Personen auf dem Foto, Gesichter gut wiedererkennbar, gleiche Kleidung und Frisur. Kräftige, saubere schwarze Konturlinien wie mit Tusche ' +
    'gezeichnet, flache helle Farben, ein großer goldener Kreis hinter den Personen, sonst reiner weißer Hintergrund. Kein Text, keine Schrift, kein Rahmen.';
  const TITLE = 'Strich für Strich – dein Porträt entsteht';
  const WORK = 'Dein Foto ist da – der Zeichner legt los!'; // solange die KI rechnet
  // Der Zeichner als Video (Betreiber 29.11.2026: „Karikaturist als Animation, Hintergrund Kölner Dom … derselbe Mann begrüßt am
  // Startbildschirm mit Handbewegungen; lädt jemand ein Foto hoch, zeichnet er, bis die KI fertig ist“). Zwei Schleifen im Hochformat
  // (768 × 1344, 10 s, ohne Ton), mit Canva-KI erzeugt; beide beginnen und enden in derselben Haltung, der Wechsel fällt nicht auf.
  // Die Leinwand steht mit der Rückseite zum Gast – was er zeichnet, sieht man erst danach. Dateien nur in der Fotobox (app/media).
  const VIDEO = { wait: 'media/zeichner-gruss.mp4', draw: 'media/zeichner-zeichnet.mp4' };
  // Vorgabe für „Dauer der Zeichnung“ in Sekunden (einstellbar 8–60). Bis November 2026 waren es 20 – einem Kunden war das zu schnell,
  // der Betreiber wollte es langsamer. Gilt für Ereignisse ohne gespeicherten Wert; ein gespeicherter Wert bleibt.
  const SECS = 30;
  const num = (v, a, b, d) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : d; };
  // phone: Gäste schicken Selfies vom Handy (QR-Code auf der Wand) · needCode: zweistelliger Code vom Bildschirm nötig ·
  // approve: jede Einsendung erst im Dashboard freigeben · print: Karikaturen vom Handy ausdrucken · secret: für den Code ·
  // resolution: Bildqualität der KI – '1k' (Standard, 1 Credit pro Bild) oder '2k' (2 Credits); ai-generate rechnet genauso ·
  // artist: der Zeichner als Video (VIDEO) – begrüßt am Startbildschirm, zeichnet, solange die KI rechnet; aus = Blatt mit Bleistift
  function normalize(x) {
    const o = x && typeof x === 'object' ? x : {};
    return { on: o.on === true, prompt: typeof o.prompt === 'string' && o.prompt.trim() ? o.prompt.slice(0, 1200) : '', secs: num(o.secs, 8, 60, SECS),
      resolution: o.resolution === '2k' ? '2k' : '1k', artist: o.artist !== false,
      title: typeof o.title === 'string' ? o.title.slice(0, 80) : '', phone: o.phone !== false, needCode: o.needCode !== false, approve: o.approve === true,
      print: o.print !== false, pos: ['br', 'bl', 'tr', 'tl'].includes(o.pos) ? o.pos : 'br', secret: typeof o.secret === 'string' && /^[0-9a-f]{16,64}$/.test(o.secret) ? o.secret : '' };
  }
  const newSecret = () => [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
  // Zweistelliger Code für die Wand – wechselt alle 2 Minuten, gleiche Rechnung wie in der Funktion „cari“
  const SLOT = 120000;
  async function code(secret, slot = Math.floor(Date.now() / SLOT)) {
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    const s = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('cari:' + slot)));
    return String((((s[0] << 24) | (s[1] << 16) | (s[2] << 8) | s[3]) >>> 0) % 90 + 10);
  }
  const HAND = '"Segoe Print", "Ink Free", "Comic Sans MS", "Snell Roundhand", "Chalkboard SE", cursive';
  // Fertiges Bild mit Gruß in einer Sprechblase (oben) und dem Namen als Unterschrift (unten). Beides wird später
  // Strich für Strich mitgezeichnet, weil es schwarz auf weiß steht.
  function compose(img, { name = '', message = '' } = {}) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = Math.min(1, 1600 / Math.max(iw, ih));
    const W = Math.round(iw * k), H0 = Math.round(ih * k), top = message ? Math.round(W * .3) : 0, bottom = name ? Math.round(W * .14) : 0;
    const c = document.createElement('canvas'); c.width = W; c.height = H0 + top + bottom; const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, c.height); x.drawImage(img, 0, top, W, H0);
    if (message) {
      const fs = Math.round(W * .046); x.font = `600 ${fs}px ${HAND}`;
      const lines = wrap(x, message, W * .62).slice(0, 4), tw = Math.max(...lines.map(l => x.measureText(l).width));
      const bw = Math.min(W * .78, tw + fs * 2.2), bh = lines.length * fs * 1.3 + fs * 1.4, bx = W - bw - W * .05, by = Math.max(W * .02, (top - bh) / 2);
      x.lineWidth = Math.max(3, W * .006); x.strokeStyle = '#1d1d1b'; x.fillStyle = '#fff';
      x.beginPath(); x.roundRect(bx, by, bw, bh, Math.min(bh / 2, fs * 1.4)); x.fill(); x.stroke();
      const tx = bx + bw * .3; x.beginPath(); x.moveTo(tx, by + bh - x.lineWidth); x.lineTo(tx - fs * .9, by + bh + fs * 1.3); x.lineTo(tx + fs * .9, by + bh - x.lineWidth); x.fill(); x.stroke();
      x.fillStyle = '#fff'; x.fillRect(tx - fs * .6, by + bh - x.lineWidth * 2.2, fs * 1.4, x.lineWidth * 1.6); // Übergang Blase → Spitze ohne Linie
      x.fillStyle = '#1d1d1b'; x.textAlign = 'center'; x.textBaseline = 'middle';
      lines.forEach((l, i) => x.fillText(l, bx + bw / 2, by + fs * .7 + fs * 1.3 * (i + .5)));
    }
    if (name) {
      const fs = Math.round(W * .07); x.font = `600 ${fs}px ${HAND}`; x.fillStyle = '#1d1d1b'; x.textAlign = 'right'; x.textBaseline = 'middle';
      x.save(); x.translate(W * .94, top + H0 + bottom / 2); x.rotate(-.04); x.fillText('\u2013 ' + name, 0, 0); x.restore();
    }
    return c;
  }
  const promptOf = c => (c && c.prompt) || PROMPT;
  // KI-Einstellungen für die Fotobox: immer die zentrale KI mit dem Prompt der Live-Karikatur. Die Bildqualität kommt aus der
  // Live-Karikatur selbst (1K = 1 Credit, 2K = 2 Credits), nicht aus den KI-Porträts
  const aiSettings = (ai, c) => ({ connection: 'central', resolution: c && c.resolution === '2k' ? '2k' : '1k', enabled: true, prompt: promptOf(c) });
  const tr = (s, lang) => (lang && lang !== 'de' && G.I18N ? G.I18N.t(s, lang) : s);

  function wrap(x, text, maxW) {
    const words = String(text).split(/\s+/), lines = []; let cur = '';
    for (const w of words) { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
    if (cur) lines.push(cur); return lines;
  }
  function cover(x, img, X, Y, W, H) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, s = Math.max(W / iw, H / ih), sw = W / s, sh = H / s;
    x.drawImage(img, (iw - sw) / 2, Math.max(0, (ih - sh) * .3), sw, sh, X, Y, W, H);
  }
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  // Sofortbild (Breite pw) mit dem Foto des Gastes und der Unterschrift cap, leicht gedreht, mit Schatten – als fertige Leinwand mit
  // Rand .pad ringsum (Platz für Drehung und Schatten). Für die Bühne (stage) und die Video-Ebene (work).
  function polaroid(photo, pw, cap) {
    const ph = pw * 1.22, pad = pw * .3, c = mk(pw + 2 * pad, ph + 2 * pad), b = c.getContext('2d'), m = pw * .07;
    b.translate(pad + pw / 2, pad + ph / 2); b.rotate(-.08); b.translate(-pw / 2, -ph / 2);
    b.shadowColor = 'rgba(0,0,0,.5)'; b.shadowBlur = pw * .11; b.shadowOffsetY = pw * .035; b.fillStyle = '#fff'; b.fillRect(0, 0, pw, ph); b.shadowColor = 'transparent';
    cover(b, photo, m, m, pw - 2 * m, ph - pw * .25 - m);
    b.fillStyle = '#333'; b.textAlign = 'center'; b.font = `600 ${pw * .085}px Fredoka, system-ui, sans-serif`; b.fillText(cap, pw / 2, ph - pw * .085);
    c.pad = pad; return c;
  }
  // Bühne für eine Leinwand W × H: Überschrift, das große weiße Blatt, das Foto des Gastes als Sofortbild.
  // Gibt die Zeichenfläche (box) und Funktionen zurück, die Hintergrund und Sofortbild jedes Bild neu malen.
  // Betreiber 29.11.2026: „der Zeichner ist nicht schön“ – keine Figur mehr: Das Blatt füllt den Bildschirm, es zeichnen nur Stift und Pinsel.
  function stage(W, H, { aspect = .78, photo = null, title = '', lang = '' } = {}) {
    const land = W >= H, u = Math.min(W, H) / 100;
    const head = tr(title || TITLE, lang), kick = tr('Live-Karikatur', lang).toUpperCase(), cap = tr('Dein Foto', lang);
    const fs = land ? H * .062 : W * .054, maxW = land ? W * .38 : W * .88, FONT = k => `700 ${fs * k}px Fredoka, system-ui, sans-serif`;
    const mx = document.createElement('canvas').getContext('2d'); mx.font = FONT(1);
    const lines = wrap(mx, head, maxW), blockH = fs * .6 + lines.length * fs * 1.12, ty = land ? H * .5 - blockH / 2 : H * .028;
    let cw, ch, cx, cy;
    if (land) { ch = H * .9; cw = Math.min(W * .48, ch * aspect); ch = cw / aspect; cx = W * .5; cy = (H - ch) / 2; }
    else { const top = ty + blockH + fs * .5, room = H - top - H * .025; cw = W * .93; ch = Math.min(room, cw / aspect); cw = ch * aspect; cx = (W - cw) / 2; cy = top + (room - ch) / 2; }
    const pad = Math.min(cw, ch) * .03, box = { x: cx + pad, y: cy + pad, w: cw - 2 * pad, h: ch - 2 * pad };
    const pw = (land ? H * .22 : W * .2), ph = pw * 1.22, px = land ? cx - pw * .62 : Math.max(W * .012, cx - pw * .12), py = land ? H - ph - H * .06 : Math.min(cy + ch - ph * .62, H - ph * 1.05);
    // Hintergrund und Sofortbild ändern sich während der Zeichnung nicht: einmal malen, danach je Bild nur kopieren
    // (vorher je Bild zwei Verläufe, zwei Schatten, Text und das verkleinerte Foto – bei 4K spürbar)
    let bg = null, pol = null;
    function background(x) {
      if (!bg) {
        bg = mk(W, H); const b = bg.getContext('2d');
        const g = b.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#2b2924'); g.addColorStop(1, '#121211'); b.fillStyle = g; b.fillRect(0, 0, W, H);
        const r = b.createRadialGradient(cx + cw / 2, cy + ch / 2, 0, cx + cw / 2, cy + ch / 2, Math.max(cw, ch)); r.addColorStop(0, 'rgba(247,200,56,.16)'); r.addColorStop(1, 'rgba(247,200,56,0)');
        b.fillStyle = r; b.fillRect(0, 0, W, H);
        // Überschrift
        const tx = land ? W * .07 : W * .5;
        b.textAlign = land ? 'left' : 'center'; b.textBaseline = 'alphabetic';
        b.fillStyle = '#F7C838'; b.font = FONT(.36); b.fillText(kick, tx, ty + fs * .36);
        b.fillStyle = '#fff'; b.font = FONT(1);
        lines.forEach((l, i) => b.fillText(l, tx, ty + fs * .6 + (i + 1) * fs * 1.08));
        // Blatt
        b.shadowColor = 'rgba(0,0,0,.55)'; b.shadowBlur = u * 4; b.shadowOffsetY = u * 1.2; b.fillStyle = '#fff'; b.fillRect(cx, cy, cw, ch);
        b.shadowColor = 'transparent'; b.fillRect(cx, cy, cw, ch);
      }
      x.drawImage(bg, 0, 0);
    }
    // Sofortbild mit dem Foto des Gastes – liegt über der Zeichnung (unten links; Name und Sprechblase stehen rechts)
    function front(x) {
      if (!photo) return;
      pol ||= polaroid(photo, pw, cap);
      x.drawImage(pol, px - pol.pad, py - pol.pad);
    }
    return { box, background, front };
  }

  // ---------- Skizze mit Bleistift ----------
  // Statt einer Figur (Betreiber 29.11.2026: „nicht schön“): ein Blatt, auf dem der Bleistift eine erste Skizze anlegt – klein als Zeichen
  // „hier wird gezeichnet“ (Karte am Startbildschirm, Band der Wand) und groß auf dem Blatt, solange die KI rechnet.
  const DOODLE = (() => { // Kopf, Haare, Augen, Lächeln, Schultern (Punkte 0…1 auf dem Blatt; null = Stift absetzen)
    const p = [];
    for (let i = 0; i <= 22; i++) { const a = i / 22 * Math.PI * 2 - 1.4; p.push([.5 + .27 * Math.cos(a), .4 + .25 * Math.sin(a)]); }
    p.push(null); for (let i = 0; i <= 8; i++) p.push([.27 + i * .058, .22 - .08 * Math.sin(i / 8 * Math.PI) - (i % 2) * .04]);
    p.push(null, [.38, .36], [.44, .36], null, [.56, .36], [.62, .36], null);
    for (let i = 0; i <= 6; i++) p.push([.38 + i * .04, .5 + .06 * Math.sin(i / 6 * Math.PI)]);
    p.push(null, [.2, .95], [.28, .74], [.42, .66], null, [.8, .95], [.72, .74], [.58, .66]);
    return p;
  })();
  // Skizze bis zum Anteil f (0…1) in das Feld (X, Y, W, H) zeichnen; gibt die Stelle der Stiftspitze zurück (null: noch nichts gezeichnet)
  function doodle(x, X, Y, W, H, f) {
    const n = Math.floor(Math.min(1, f) * DOODLE.length); let up = true, tip = null; x.beginPath();
    for (let i = 0; i < n; i++) { const q = DOODLE[i]; if (!q) { up = true; continue; } tip = [X + q[0] * W, Y + q[1] * H]; if (up) { x.moveTo(tip[0], tip[1]); up = false; } else x.lineTo(tip[0], tip[1]); }
    x.stroke(); return tip;
  }
  const pencil = (...a) => G.SketchDraw.pencil(...a); // sketch-draw.js wird auf allen Seiten vor dieser Datei geladen
  // Skizze im Takt: entsteht in dur Sekunden im Feld (X, Y, W, H), bleibt stehen, verblasst zum Ende des Takts (cyc) und beginnt neu.
  // Gibt zurück, wo der Bleistift hingehört: [x, y, abgesetzt] – an der Spitze der Skizze, danach schwebend bei rest (wippt um bob).
  function sketching(x, t, cyc, dur, X, Y, W, H, rest, bob) {
    const tt = t % cyc, a = x.globalAlpha; x.globalAlpha = a * Math.min(1, (cyc - tt) / .9);
    const tip = doodle(x, X, Y, W, H, tt / dur); x.globalAlpha = a;
    return tt < dur && tip ? [tip[0], tip[1], 0] : [rest[0], rest[1] + Math.sin(t * 2.2) * bob, 1];
  }
  // Kleines Zeichenbrett mit Blatt in ein Quadrat der Kantenlänge S (linke obere Ecke X/Y): Der Stift skizziert gemächlich,
  // mit fast zügig (ein Foto ist da).
  function sketchpad(x, X, Y, S, t, fast) {
    x.save(); x.translate(X, Y); x.scale(S / 100, S / 100); x.lineCap = 'round'; x.lineJoin = 'round';
    x.translate(50, 50); x.rotate(-.045); x.translate(-50, -50);
    x.save(); x.shadowColor = 'rgba(0,0,0,.32)'; x.shadowBlur = S * .05; x.shadowOffsetY = S * .015; x.fillStyle = '#c8975e'; x.beginPath(); x.roundRect(17, 7, 66, 88, 4); x.fill(); x.restore(); // Brett
    x.strokeStyle = '#a87b47'; x.lineWidth = 1.2; x.beginPath(); x.roundRect(17, 7, 66, 88, 4); x.stroke();
    x.fillStyle = '#fffdf8'; x.fillRect(22, 14, 56, 76); x.strokeStyle = 'rgba(0,0,0,.14)'; x.lineWidth = .6; x.strokeRect(22, 14, 56, 76); // Blatt
    x.fillStyle = '#8d939e'; x.beginPath(); x.roundRect(39, 4, 22, 8.5, 2.2); x.fill(); x.fillStyle = '#c9ced6'; x.fillRect(41.5, 5.6, 17, 2); // Klammer
    x.lineWidth = 1.5; x.strokeStyle = '#1D1D1B';
    const p = sketching(x, t, fast ? 5 : 11, fast ? 3.6 : 6.5, 26, 20, 48, 62, [60, 76], 1.4); pencil(x, p[0], p[1], 24, p[2]);
    x.restore();
  }
  // Zeichenbrett in einer eigenen kleinen Leinwand (Karikaturen-Wand, Karte auf dem Startbildschirm): skizziert gemächlich – zügig, solange
  // groß gezeichnet wird (busy). Läuft nur, solange die Leinwand zu sehen ist (versteckt: kein einziger Aufruf je Bild). Gibt stop() zurück.
  function idle(cv) {
    const x = cv.getContext('2d'); let raf = 0, last = 0;
    const tick = ts => {
      raf = requestAnimationFrame(tick);
      if (ts - last < 31) return; // höchstens 30 Bilder/s
      last = ts; x.clearRect(0, 0, cv.width, cv.height); const s = Math.min(cv.width, cv.height); sketchpad(x, (cv.width - s) / 2, (cv.height - s) / 2, s, ts / 1000, !!layer);
    };
    const io = new IntersectionObserver(es => { cancelAnimationFrame(raf); raf = es[es.length - 1].isIntersecting ? requestAnimationFrame(tick) : 0; });
    io.observe(cv);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }

  let layer = null, run = null, workRaf = 0, workT = 0, told = false, opening = false;
  // „carilayer“ (detail: offen?) sagt der Seite, wann die Ebene alles verdeckt – dann hält sie ihr eigenes Video darunter an
  const tell = () => { const on = !!layer; if (on !== told) { told = on; G.dispatchEvent(new CustomEvent('carilayer', { detail: on })); } };
  // Vollbild-Ebene mit Leinwand anlegen (eine vorhandene Ebene wird ersetzt – dann ohne erneutes Einblenden).
  // bottom: so viele Pixel unten frei lassen (dort bleibt z. B. das Band mit QR-Code der Wand sichtbar). closable: Antippen schließt.
  function open(z, closable, bottom) {
    const was = !!layer; opening = true; hide(true); opening = false; // Ablösen einer Ebene meldet kein „zu“
    layer = document.createElement('div'); layer.id = 'cariLive';
    layer.style.cssText = `position:fixed;left:0;top:0;right:0;bottom:${bottom}px;z-index:${z};background:#121211;opacity:${was ? 1 : 0};transition:opacity .4s`;
    const cv = document.createElement('canvas'), dpr = Math.min(2, G.devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round((innerHeight - bottom) * dpr); cv.style.cssText = 'width:100%;height:100%;display:block';
    if (closable) { layer.style.cursor = 'pointer'; layer.title = 'Klicken zum Schließen'; layer.onclick = () => hide(); }
    layer.appendChild(cv); document.body.appendChild(layer); requestAnimationFrame(() => layer && (layer.style.opacity = '1'));
    tell(); return cv;
  }
  // Während die KI rechnet: Der Zeichner zeichnet als Video (video) – ohne Video legt der Bleistift auf dem großen Blatt zart die erste
  // Skizze an (verblasst und beginnt neu).
  // Bleibt stehen, bis show() das fertige Bild zeichnet oder hide() aufgerufen wird (höchstens gut drei Minuten).
  // Gibt die Ebene zurück – damit schließt hide(now, owner) nur diese (und keine, die inzwischen jemand anderes geöffnet hat).
  function work(photo, { lang = '', z = 9100, closable = false, bottom = 0, video = '' } = {}) {
    const cv = open(z, closable, bottom), mine = layer, t0 = performance.now();
    workT = setTimeout(() => hide(false, mine), 200000);
    const sketch = () => {
      const x = cv.getContext('2d'), st = stage(cv.width, cv.height, { photo, title: WORK, lang }), B = st.box, u = Math.min(B.w, B.h) * .9; let last = 0;
      const tick = now => {
        if (layer !== mine) return;
        workRaf = requestAnimationFrame(tick);
        if (now - last < 31) return; // höchstens 30 Bilder/s – die Skizze wächst gemächlich
        last = now; st.background(x);
        x.save(); x.lineWidth = Math.max(2, u * .009); x.strokeStyle = '#1D1D1B'; x.globalAlpha = .22; x.lineCap = 'round'; x.lineJoin = 'round';
        const p = sketching(x, (now - t0) / 1000, 7.4, 5.6, B.x + (B.w - u) / 2, B.y + B.h / 2 - u * .55, u, u, [B.x + B.w * .62, B.y + B.h * .8], u * .012); x.restore();
        st.front(x); pencil(x, p[0], p[1], u * .18, p[2]);
      };
      workRaf = requestAnimationFrame(tick);
    };
    if (!video) { sketch(); return mine; }
    // video: Der Zeichner sitzt hinter seiner Staffelei und zeichnet (Schleife) – darüber Überschrift und das Foto des Gastes, alles in
    // einem Kasten über der (noch leeren) Leinwand. Lässt sich das Video nicht laden, fällt der Kasten weg und der Bleistift zeichnet.
    const box = document.createElement('div'), add = (el, css) => { el.style.cssText = css; box.appendChild(el); return el; };
    box.style.cssText = 'position:absolute;inset:0;overflow:hidden';
    const v = add(document.createElement('video'), `position:absolute;inset:0;width:100%;height:100%;object-fit:${cv.width >= cv.height ? 'contain' : 'cover'};object-position:50% 25%`); // beim Beschneiden bleibt der Dom im Bild
    const head = add(document.createElement('div'), 'position:absolute;left:0;right:0;top:0;padding:3vmin 5vmin 10vmin;text-align:center;color:#fff;font:700 5.4vmin/1.12 Fredoka,system-ui,sans-serif;background:linear-gradient(rgba(0,0,0,.66),rgba(0,0,0,0));text-shadow:0 .3vmin 1.2vmin rgba(0,0,0,.6)');
    const kick = document.createElement('div'); kick.style.cssText = 'font-size:36%;color:#F7C838;margin-bottom:.8vmin'; kick.textContent = tr('Live-Karikatur', lang).toUpperCase();
    head.append(kick, tr(WORK, lang));
    if (photo) { const p = polaroid(photo, 300, tr('Dein Foto', lang)), k = 21 / 300; add(p, `position:absolute;left:${3 - p.pad * k}vmin;bottom:${3 - p.pad * k}vmin;width:${p.width * k}vmin`); } // 21vmin breit, 3vmin vom Rand
    v.onerror = () => { box.remove(); if (layer === mine) sketch(); };
    Object.assign(v, { muted: true, loop: true, playsInline: true, autoplay: true, src: video });
    mine.appendChild(box);
    return mine;
  }
  // Zeichnet die Karikatur live (result/photo: Bild oder Canvas). Gibt ein Promise zurück: true = fertig gezeichnet, false = vorher
  // geschlossen oder von einer neuen Ebene abgelöst.
  async function show(result, photo, { secs = 10, title = '', lang = '', hold = 2500, z = 9100, closable = false, bottom = 0 } = {}) {
    const cv = open(z, closable, bottom), mine = layer;
    const rw = result.naturalWidth || result.width, rh = result.naturalHeight || result.height;
    const st = stage(cv.width, cv.height, { aspect: rw / rh, photo, title, lang });
    const play = run = G.SketchDraw.play(cv, result, { box: st.box, lineSecs: secs * .6, colorSecs: secs * .4, background: st.background, foreground: st.front });
    const ok = await play; if (run === play) run = null;
    if (ok) await new Promise(r => setTimeout(r, hold));
    hide(false, mine); return ok;
  }
  // Ebene schließen (now: ohne Ausblenden). owner: nur, wenn es noch diese Ebene ist (Rückgabe von work()).
  function hide(now, owner) {
    if (owner !== undefined && layer !== owner) return;
    if (run) { run.stop(); run = null; }
    cancelAnimationFrame(workRaf); clearTimeout(workT);
    const l = layer; layer = null; if (!l) return;
    const gone = () => { const v = l.querySelector('video'); if (v) { v.onerror = null; v.pause(); v.removeAttribute('src'); v.load(); } l.remove(); }; // Video gleich freigeben, nicht erst beim Aufräumen des Speichers
    if (!opening) tell();
    if (now) return gone();
    l.style.opacity = '0'; setTimeout(gone, 450);
  }
  G.Caricature = { PROMPT, TITLE, SECS, SLOT, VIDEO, normalize, newSecret, code, compose, promptOf, aiSettings, stage, show, hide, work, idle };
})(window);
