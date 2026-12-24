// Zeichenroboter-Stil „Großer Kopf, kleiner Körper“ (Betreiber 19.12.2026).
// Ablauf: Die Fotobox sucht die Gesichter im Foto und setzt jeden Kopf (als Foto, schwarz-weiß) groß auf ein weißes Blatt, darunter ist Platz.
// Die KI (ein Aufruf, auch bei mehreren Personen; nur wenn ein Stück Foto stehen bleibt, ein zweiter) zeichnet daraus zusammenhängende Figuren mit einem kleinen Körper zum Thema (LOOK).
// Bis 1.18.152 zeichnete die KI nur die Köpfe und die Fotobox klebte fertige Körper darunter: Hals, Schultern und lange Haare passten nie zusammen
// (Betreiber 23.12.2026: „die Körper passen nicht“). Wird von index.html (rbMiniArt) benutzt.
(function (G) {
  'use strict';
  const MAX = 4, UP = .72, BODY = 1.3; // höchstens 4 Personen; Platz über dem Gesicht (Haare, Hut) und für den Körper, gemessen am Gesicht bzw. am Kopf
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

  // Gesichter (Pixel im Bild, {x, y, w, h}) → die größten 4, von links nach rechts. Doppelte Treffer (überlappende Suchfenster) fallen weg.
  function allFaces(faces) {
    const out = [];
    for (const f of [...(faces || [])].sort((a, b) => b.w * b.h - a.w * a.h)) {
      const dup = out.some(o => { const ix = Math.max(0, Math.min(o.x + o.w, f.x + f.w) - Math.max(o.x, f.x)), iy = Math.max(0, Math.min(o.y + o.h, f.y + f.h) - Math.max(o.y, f.y)); return ix * iy > .4 * Math.min(o.w * o.h, f.w * f.h); });
      if (!dup && f.w > 8 && f.h > 8) out.push(f);
    }
    return out;
  }
  const pickFaces = faces => allFaces(faces).slice(0, MAX).sort((a, b) => (a.x + a.w / 2) - (b.x + b.w / 2));

  // Kleidung je Thema; Mann und Frau getrennt, wo es einen Unterschied macht (die Fotobox weiß nicht, wer im Foto links steht)
  const LOOK = {
    classic: 'schlichte Freizeitkleidung, eine Hand winkt',
    caricature: 'T-Shirt und Hose, beide Arme fröhlich in die Luft gestreckt',
    superhero: 'Superhelden-Anzug mit Umhang und einfachem Stern auf der Brust, Hände in den Hüften',
    football: 'Fußballtrikot, kurze Hose und Stutzen, ein Fuß auf einem Fußball',
    astronaut: 'einfacher Raumanzug mit Stiefeln, unter dem Arm der Helm mit leerem weißem Visier',
    pirate: 'großer Piratenhut auf dem Kopf, Weste über gestreiftem Hemd, breiter Gürtel, Hose, ein kleiner Säbel',
    chef: 'hohe Kochmütze auf dem Kopf, Kochjacke, Schürze und Hose, ein Kochlöffel in der Hand',
    doctor: 'offener Arztkittel, Stethoskop, lange Hose und Schuhe, ein Klemmbrett in der Hand',
    firefighter: 'Feuerwehrhelm auf dem Kopf, Einsatzjacke mit zwei Streifen, Hose und Stiefel, ein Schlauch in der Hand',
    police: 'Polizeimütze auf dem Kopf, Uniformhemd mit Krawatte, Gürtel und Hose, eine Hand in der Hüfte',
    soldier: 'Barett auf dem Kopf, Uniformjacke mit Taschen und Gürtel, Hose und Stiefel, aufrechte Haltung, keine Waffen',
    rockstar: 'offene Lederjacke und enge Hose, spielt E-Gitarre',
    dj: 'Kopfhörer auf dem Kopf, Kapuzenpulli, Jeans und Turnschuhe, eine Schallplatte in der Hand, die andere Hand in der Luft',
    wedding: 'Männer im Smoking mit Fliege und Blume am Revers, Frauen im langen Brautkleid mit kleinem Blumenstrauß',
    christmas: 'Weihnachtsmütze mit Bommel auf dem Kopf, Pullover mit Stern und Hose, ein Geschenk in den Händen',
    halloween: 'Männer als Vampir mit Umhang und hohem Kragen, Frauen als Hexe mit Kleid und großem spitzem Hexenhut auf dem Kopf, dazu ein kleiner Kürbis',
    cowboy: 'großer Cowboyhut auf dem Kopf, Halstuch, Weste, Gürtel mit großer Schnalle, Hose und Stiefel, ein Lasso in der Hand',
    knight: 'einfache Ritterrüstung ohne Helm, ein Schild und ein kleines Schwert',
    royal: 'kleine Krone oben auf den Haaren und Umhang, Männer als König mit Zepter, Frauen als Königin im langen Kleid',
    robot: 'runder Roboterkörper aus Blech mit zwei Knöpfen und Gelenken, eine kleine Antenne auf dem Kopf, das Gesicht bleibt menschlich',
    manga: 'japanische Schuluniform mit Blazer, Männer mit langer Hose, nur Frauen mit Faltenrock, eine Hand macht das Victory-Zeichen',
    comic: 'Jacke, T-Shirt, Jeans und Turnschuhe, eine Faust in die Luft gestreckt, daneben eine leere Sprechblase',
    surfer: 'Neoprenanzug mit kurzen Ärmeln und Reißverschluss, der Brust und Bauch bedeckt, ein Surfbrett unter dem Arm',
    skier: 'Skibrille auf der Stirn, Skijacke und lange Skihose, auf kurzen Skiern mit zwei Stöcken',
    pilot: 'Pilotenmütze auf dem Kopf, Uniformhemd mit Krawatte und Schulterklappen, Hose, ein kleines Flugzeug in der Hand',
    racer: 'Rennanzug mit einem Streifen, der Helm unter dem Arm',
    boxer: 'Tanktop, das Brust und Bauch bedeckt, kurze Hose, Boxstiefel, zwei große Boxhandschuhe in Kampfpose',
    dancer: 'Männer mit Hemd, Weste und langer Hose, Frauen im schwingenden Kleid; alle tanzen, ein Arm ist ausgestreckt',
    gardener: 'großer Strohhut auf dem Kopf, Latzhose und Gummistiefel, eine Gießkanne in der Hand, daneben eine Sonnenblume',
    craftsman: 'Bauhelm auf dem Kopf, Latzhose und Werkzeuggürtel, ein Schraubenschlüssel in der Hand',
    scientist: 'Schutzbrille auf der Stirn, offener Laborkittel und Hose, ein Reagenzglas in der Hand',
    teacher: 'Männer mit Pullover und Hose, Frauen mit Bluse und Rock, ein Buch unter dem Arm, ein Zeigestock in der Hand',
    farmer: 'großer Strohhut auf dem Kopf, kariertes Hemd mit wenigen Linien, Latzhose und Stiefel, eine Heugabel in der Hand',
    captain: 'Kapitänsmütze auf dem Kopf, Jacke mit zwei Knopfreihen und lange Hose, ein kleines Steuerrad in den Händen',
    detective: 'Detektivhut auf dem Kopf, knielanger Trenchcoat mit Gürtel, Hose, eine Lupe in der Hand',
    angel: 'langes schlichtes Gewand, zwei kleine Flügel, ein Heiligenschein als Ring über dem Kopf',
  };
  // Schlichter Hintergrund je Thema (Betreiber 23.12.2026: „Hintergrund muss auch sein, die sehen so leer aus, mache passende schlichte Hintergründe“).
  // Nur wenige große Umrisse: Jede Einzelheit kostet Zeichenzeit (ein Blumenbogen mit Blättern brauchte am Arm fast 3 Minuten mehr). Die KI zeichnet ihn im
  // selben Aufruf mit; eine fertige Kulisse hinter den Personen sah schlechter aus (Baumkrone hinter dem Kopf, halbe Häuser). x.robot.bg = false: ohne
  const SCENE = {
    classic: 'sanfte Hügellinie, ein runder Baum, zwei Wolken',
    caricature: 'Zirkuszelt, Luftballons',
    superhero: 'Hochhäuser als eine Umrisslinie ohne Fenster, ein Mond',
    football: 'ein Fußballtor ohne Netz, Rasenlinie, zwei Wolken',
    astronaut: 'Mondboden mit zwei Kratern, ein Planet mit Ring, drei Sterne',
    pirate: 'Meer mit einer Wellenlinie, ein kleines Segelschiff, eine Palme',
    chef: 'ein schlichter Herd mit einem Topf, darüber eine Dunstabzugshaube',
    doctor: 'ein großes Herz mit Pulslinie an der Wand, eine Topfpflanze, Bodenlinie',
    firefighter: 'ein einfaches Haus mit zwei großen Flammen, Bodenlinie',
    police: 'Häuser als eine Umrisslinie ohne Fenster, eine Straßenlaterne',
    soldier: 'ein Zelt, zwei Tannen, Hügellinie',
    rockstar: 'Bühnenboden, zwei Scheinwerfer oben mit je zwei Lichtstrahlen',
    dj: 'zwei große Lautsprecherboxen, oben eine schlichte Discokugel',
    wedding: 'ein schlichter Torbogen aus zwei Linien, zwei große Herzen, Bodenlinie',
    christmas: 'ein großer Tannenbaum mit Stern, Schneehügel, drei Sterne',
    halloween: 'Vollmond, kahler Baum, zwei Fledermäuse als Umriss',
    cowboy: 'zwei große Kakteen, ein Tafelberg, eine Sonne',
    knight: 'eine Burg mit zwei Türmen und Fahne als Umriss, Hügellinie',
    royal: 'zwei geraffte Vorhänge links und rechts, Bodenlinie',
    robot: 'drei große Zahnräder, Bodenlinie',
    manga: 'ein spitzer Berg, eine große Sonne, zwei Wolken',
    comic: 'ein einziger riesiger gezackter Knall-Stern als Umriss, Bodenlinie',
    surfer: 'eine Insel mit Palme, Wellenlinien, eine Sonne',
    skier: 'zwei spitze Berge, zwei Tannen, Schneehügel',
    pilot: 'ein Flughafen-Tower, zwei Wolken, Bodenlinie',
    racer: 'ein einfacher Rennwagen von der Seite, zwei Wolken, Bodenlinie',
    boxer: 'ein Boxring mit zwei Eckpfosten und drei Seilen',
    dancer: 'Tanzboden als Bogenlinie, oben eine Girlande mit großen Wimpeln',
    gardener: 'ein Gartenzaun, ein runder Baum, eine Sonne',
    craftsman: 'ein einfaches Haus mit Dach, eine angelehnte Leiter',
    scientist: 'ein Tisch mit zwei großen Glaskolben, ein Atom-Zeichen',
    teacher: 'eine große leere Tafel, Bodenlinie',
    farmer: 'eine Scheune, Hügellinie, eine Sonne',
    captain: 'Meer mit einer Wellenlinie, ein Leuchtturm, zwei Möwen',
    detective: 'zwei schlichte Häuser, eine Straßenlaterne, ein Mond',
    angel: 'große Wolken unten und an den Seiten, drei Sterne',
  };
  // Für „Einfache Karikatur“ und „Karikatur mit Szene“ (rbPromptFor): Text des Themas + Hintergrund. Der angedeutete Hintergrund aus dem Thema fällt weg.
  const behind = (id, prompt = '') => (String(prompt || '').replace(/,[^,.]*angedeutet[^.]*(?=\.)/, '') + ' Dahinter ganz schlicht, nur wenige große Umrisse: ' + (SCENE[id] || SCENE.classic) + '.').trim();
  // Muss mit „Wandle das Foto in eine saubere schwarze Strichzeichnung um“ beginnen (so erkennt ai-generate eine Strichzeichnung), höchstens 1200 Zeichen
  // Die Verkleidung steht vorn: Am Ende fehlte bei jedem zweiten Bild der Hut (geprüft 23.12.2026)
  const plain = (id, n = 0) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: eine lustige Karikatur mit dickem Filzstift. Jede Person ist komplett verkleidet: ' + (LOOK[id] || LOOK.classic) + '. '
    + 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauen Körper-Schablonen. Zeichne alles neu, auch Gesichter und Haare, kein Stück Foto bleibt übrig. '
    + (n > 1 ? 'Alle ' + n + ' Personen werden ganze Figuren' : 'Jede Person wird eine ganze Figur') + ': großer Kopf am selben Platz in derselben Größe, kurzer Hals, kleiner Körper mit Beinen und Schuhen, so groß wie die Schablone; ihr Grau verschwindet. Frauen mit weiblicher Figur. Haarlänge wie auf dem Foto: kurz bleibt kurz, lang fällt vor die Schultern. '
    + 'Am wichtigsten: Jede Person ist sofort wiedererkennbar – Kopf- und Gesichtsform, Frisur, Augen, Augenbrauen, Nase, Mund und Lächeln wie auf dem Foto; niemanden dazuerfinden, angeschnittene Nachbarn weglassen. '
    + 'Haare und Vollbart innen immer weiß, nur als Umriss ohne Strähnen; Dreitagebart weglassen. Nur dicke, glatte, durchgehende schwarze Konturen, keine Punkte, Schraffur, Grautöne oder Flächen, kein Hintergrund, kein Text, weißer Rand, nichts angeschnitten.';

  // Mit Hintergrund (Vorgabe): kürzere Sätze, damit auch die längste Kleidung samt Hintergrund unter 1200 Zeichen bleibt
  const prompt = (id, n = 0, bg = true) => bg ? 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: lustige Karikatur mit dickem Filzstift. Jede Person ist komplett verkleidet: ' + (LOOK[id] || LOOK.classic) + '. '
    + 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauen Körper-Schablonen. Zeichne alles neu, auch Gesichter und Haare, kein Foto bleibt übrig. '
    + (n > 1 ? 'Alle ' + n + ' Personen werden ganze Figuren' : 'Jede Person wird eine ganze Figur') + ': großer Kopf am selben Platz in derselben Größe, kurzer Hals, kleiner Körper mit Beinen und Schuhen wie die Schablone; ihr Grau verschwindet. Frauen mit weiblicher Figur. '
    + 'Haarlänge wie auf dem Foto. Am wichtigsten: Jede Person ist sofort wiedererkennbar – Kopf- und Gesichtsform, Frisur, Augen, Brauen, Nase, Mund, Lächeln wie auf dem Foto; niemanden dazuerfinden. '
    + 'Dahinter ganz schlicht, nur wenige große Umrisse: ' + (SCENE[id] || SCENE.classic) + '. '
    + 'Haare und Vollbart innen immer weiß, nur als Umriss ohne Strähnen; Dreitagebart weglassen, Kinn und Wangen glatt. Nur dicke, glatte schwarze Konturen, keine Punkte, Schraffur, Grautöne oder Flächen, kein Text, weißer Rand, nichts angeschnitten.' : plain(id, n);

  // Nur der Kopf kommt vom Foto (Betreiber 24.12.2026: „bei der Zeichnung soll nur der Kopf übernommen werden, der Rest nach Thema generiert“): Alle
  // Karikaturen („Einfache Karikatur“, „Karikatur mit Szene“, eigene Themen) bekommen dieselbe Vorlage aus Köpfen und Körper-Schablonen. Vorher bekam die KI
  // das ganze Foto und übernahm Kleidung und Haltung. Das ganze Foto braucht sie nur noch, wenn das eigene Thema die Kleidung vom Foto verlangt oder keine
  // ganze Figur zeigt.
  const headsOnly = text => !/Zeige nur die Köpfe mit|als Brustbild\.|bis zur Brust\.|Übernimm die Kleidung der Personen/.test(String(text || ''));
  // Eigenes Thema: text = Beschreibung (EventWS.drawPrompt), bg = Hintergrund „Automatisch“ zeichnen. Ausführlich ist besser: Mit einem kurzen Satz zur
  // Vorlage malte die KI bei jedem fünften Bild kleine Extra-Figuren unter die Köpfe (geprüft 24.12.2026). Nur lange Beschreibungen bekommen kürzere Sätze.
  function own(text, n = 0, bg = true) {
    let t = String(text || '').replace(/Zeige die Personen in ganzer Figur[^.]*\. ?/, '').replace(/Die Kleidung passt zur Figur\. ?/, '').trim(); if (t && !/[.!?]$/.test(t)) t += '.';
    const back = /hintergrund/i.test(t) ? '' : /Szene:/.test(t) ? 'Kostüm gut erkennbar, nur der Hintergrund schlicht: wenige große Umrisse. ' : bg ? 'Dahinter ganz schlicht, nur wenige große Umrisse passend zum Thema. ' : 'Kein Hintergrund. ';
    const make = (x, v) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: lustige Karikatur mit dickem Filzstift. ' + (x ? 'Thema: ' + x + ' ' : '') + 'Jede Person trägt von Hals bis Schuhe ein deutlich erkennbares Kostüm dazu' + (v ? ', Haltung und Gegenstände passen; Gesicht und Haare bleiben frei, keine Maske' : ', Gesicht frei') + '. '
      + 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauen Körper-Schablonen. Zeichne alles neu' + (v ? ', auch Gesichter und Haare' : '') + ', kein Foto bleibt übrig. '
      + (n > 1 ? 'Alle ' + n + ' Personen werden ganze Figuren' : 'Jede Person wird eine ganze Figur') + ': großer Kopf am selben Platz' + (v ? ' in derselben Größe' : '') + ', kurzer Hals, kleiner Körper mit Beinen und Schuhen; ' + (v ? 'das Grau verschwindet. ' : 'kein Grau. ') + (v > 1 ? 'Frauen mit weiblicher Figur. Haarlänge wie auf dem Foto. ' : '')
      + 'Jede Person ist ' + (v ? 'sofort ' : '') + 'wiedererkennbar – ' + (v ? 'Kopf- und Gesichtsform, Frisur, Augen, Brauen, Nase, Mund, Lächeln' : 'Gesicht und Frisur') + ' wie auf dem Foto; niemanden dazuerfinden. ' + back
      + (v ? 'Haare und Vollbart innen weiß, nur als Umriss; Dreitagebart weglassen, Kinn und Wangen glatt. ' : 'Haare innen weiß; Dreitagebart weglassen, Kinn und Wangen glatt. ') + 'Nur dicke, glatte schwarze Konturen, keine Farben, Schraffur, Grautöne oder Flächen, kein Text, weißer Rand, nichts angeschnitten.';
    return [make(t, 2), make(t, 1)].find(x => x.length <= 1199) || make(t.slice(0, 1198 - make('x', 0).length + 1), 0);
  }

  // Mit Produkt (robot-product.js): das Produkt ist in der Vorlage schon an seinem Platz gezeichnet. Kürzere Sätze, damit auch die längste Kleidung
  // unter 1200 Zeichen bleibt; „kein weiterer Text“ statt „kein Text“, sonst fehlte die Aufschrift (geprüft 23.12.2026)
  const HOLD = {
    hand: 'Jede Person hält das gezeichnete Produkt fest in der Hand',
    head: 'Jede Person trägt die gezeichnete Kopfbedeckung passend auf dem Kopf',
    body: 'Jede Person trägt genau das gezeichnete Kleidungsstück am Oberkörper',
    car: 'Alle sitzen IN dem gezeichneten Fahrzeug, nur Kopf, Schultern und Arme sind zu sehen, keine Beine',
  };
  // n = Zahl der Personen (bei dreien fehlte sonst manchmal jemand), text = Aufschrift (sonst erfindet die KI auf kleinen Produkten einen Namen),
  // text = false: Der Name wäre auf diesem Blatt zu klein für den Stift, das Produkt bleibt ohne Schrift
  function promptWith(id, place, n = 0, text = '', bg = true) {
    const car = place === 'car', t = String(text || '').replace(/[„“”"\n]/g, ' ').trim().slice(0, 24);
    const make = (frau, nachbar, stift = 1) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: lustige Karikatur' + (stift ? ' mit dickem Filzstift' : '') + '. Jede Person ist verkleidet: ' + (LOOK[id] || LOOK.classic) + '. '
      + 'Das Bild ist eine Vorlage: ' + (n > 1 ? 'genau ' + n + ' ' : '') + 'fotografierte Köpfe ' + (car ? 'über einem Fahrzeug' : 'auf hellgrauen Körper-Schablonen') + '. Zeichne ' + (n > 1 ? 'alle ' + n + ' Personen' : 'alles') + ' neu, auch Gesichter und Haare, kein Foto bleibt übrig. '
      + 'Sehr wichtig: ' + (HOLD[place] || HOLD.hand) + ', gleiche Form und Größe, ' + (text === false ? 'Produkt ganz ohne Schrift. ' : t ? 'Aufschrift genau „' + t + '“. ' : 'gleiche Aufschrift. ')
      + (car ? 'Großer Kopf am selben Platz, kurzer Hals, kleine Schultern. ' : 'Jede Person wird eine ganze Figur: großer Kopf am selben Platz, kurzer Hals, kleiner Körper mit Beinen und Schuhen wie die Schablone; ihr Grau verschwindet. ') + (frau && !car ? 'Frauen mit weiblicher Figur. ' : '')
      + 'Haarlänge wie auf dem Foto. Jede Person ist sofort wiedererkennbar – Kopf- und Gesichtsform, Frisur, Augen, Brauen, Nase, Mund, Lächeln wie auf dem Foto; niemanden dazuerfinden' + (nachbar ? ', angeschnittene Nachbarn weglassen' : '') + '. '
      + (bg ? 'Dahinter schlicht, wenige große Umrisse: ' + (SCENE[id] || SCENE.classic) + '. ' : '')
      + 'Haare und Vollbart innen weiß, nur als Umriss; Dreitagebart weglassen. Nur dicke, glatte schwarze Konturen, keine Schraffur, Grautöne oder Flächen, ' + (bg ? '' : 'kein Hintergrund, ') + 'kein weiterer Text, weißer Rand, nichts angeschnitten.';
    return [make(1, 1), make(1, 0), make(0, 0)].find(x => x.length <= 1195) || make(0, 0, 0);
  }

  // Körper-Schablone unter dem Kopf (Hals, Rumpf, Arme, Beine, Schuhe): Ohne sie hörte die Figur manchmal an der Hüfte auf (geprüft 23.12.2026).
  // So hell, dass der Arm ein stehengebliebenes Stück nicht zeichnet (und photoLeft es nicht als Foto zählt).
  function puppet(g, x, chin, hF, h) {
    const L = (w, ...p) => { g.lineWidth = w * hF; g.beginPath(); g.moveTo(x + p[0] * hF, chin + p[1] * h); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * hF, chin + p[i + 1] * h); g.stroke(); };
    g.save(); g.strokeStyle = '#e2e2e2'; g.lineCap = g.lineJoin = 'round';
    L(.2, 0, -.1, 0, .12); L(.46, 0, .24, 0, .48); // Hals, Rumpf
    for (const s of [-1, 1]) { L(.14, s * .2, .17, s * .42, .36, s * .44, .52); L(.2, s * .13, .5, s * .15, .92); L(.13, s * .15, .95, s * .32, .95); } // Arm, Bein, Schuh
    g.restore();
  }

  // Vorlage für die KI: die Köpfe nebeneinander auf weißem Grund in der Form des Zeichenbereichs (aspect = Breite/Höhe), unter jedem Platz für den
  // Körper. faces wie aus pickFaces; around = alle Gesichter im Foto (auch die nicht gezeichneten): Nachbarn werden beim Ausschneiden weggelassen.
  // Vier Personen stehen auf einem hochkanten Blatt in zwei Reihen, sonst wären sie sehr klein.
  // product (optional): { img: Produkt aus RobotProduct.cutout, place: 'hand' | 'head' | 'body' | 'car' }
  function montage(src, faces, aspect = 2 / 3, around = faces, product = null) {
    const n = faces.length; if (!n) return null;
    const H = aspect < 1 ? 1280 : Math.round(1280 / aspect), W = Math.round(H * aspect), rows = n === 4 && aspect < 1 ? 2 : 1, cols = n / rows, cw = W / cols, ch = H / rows, out = canvas(W, H), g = out.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    // Gesichtsgröße in der Vorlage, für alle gleich: so groß, dass jeder Kopf in sein Feld und Kopf + Körper aufs Blatt passen
    const hat = product?.place === 'head' ? .35 : 0, hF = Math.min(cw * .53, ch * .94 / ((1 + UP) * (1 + BODY) + hat)), headH = hF * (1 + UP), top = Math.max(H * .015, (ch - headH * (1 + BODY) - hat * hF) / 2) + hat * hF, D = Math.ceil(hF * 2.6), m = D / 2;
    const step = Math.min(cw, hF * 2.1), px = i => W / 2 + (i % cols - (cols - 1) / 2) * step; // auf breiten Blättern nicht weit auseinander
    const N = (around || []).map(f => ({ x: f.x + f.w / 2, y: f.y + f.h / 2, F: Math.max(f.w, f.h) }));
    if (product?.place !== 'car') faces.forEach((f, i) => puppet(g, px(i), Math.floor(i / cols) * ch + top + headH, hF, headH * BODY));
    faces.forEach((f, i) => {
      const F = Math.max(f.w, f.h), cx = f.x + f.w / 2, cy = f.y + f.h / 2, z = hF / F, X = px(i), chin = Math.floor(i / cols) * ch + top + headH;
      const t = canvas(D, D), x = t.getContext('2d', { willReadFrequently: true });
      x.filter = 'grayscale(1)'; x.drawImage(src, m - cx * z, m - cy * z, (src.naturalWidth || src.width) * z, (src.naturalHeight || src.height) * z);
      // Kopf weich ausschneiden: neben anderen Köpfen schmaler, unter dem Mund enger (kein Kragen, kein Hals aus dem Foto)
      const side = s => Math.min(1, 1.2 * Math.min(9, ...N.filter(o => (o.x - cx) * s > F * .15).map(o => Math.hypot(o.x - cx, o.y - cy) / (F + o.F)))) * hF;
      const a = side(-1), b = side(1), d = x.getImageData(0, 0, D, D), p = d.data;
      for (let y = 0; y < D; y++) for (let c = 0; c < D; c++) {
        const dy = (y - m) / hF, eng = dy > .15 ? 1 - Math.min(1, (dy - .15) / .5) * .38 : 1, v = Math.hypot((c - m) / ((c < m ? a : b) * eng), dy / (dy < 0 ? 1.25 : .66));
        p[(y * D + c) * 4 + 3] = Math.round(p[(y * D + c) * 4 + 3] * Math.max(0, Math.min(1, (1 - v) / .1)));
      }
      x.putImageData(d, 0, 0); g.drawImage(t, X - m, chin - hF * .5 - m);
    });
    if (product?.img) {
      // In der Hand ist ein Produkt klein: Ist der Name dort für den Stift zu fein, bleibt das Produkt ohne Schrift (out.name = false) – die KI zeichnet dünne Buchstaben zu ungenau nach.
      // product.field = Zeichenfläche { w, h } in mm
      let P = product.img; if (product.place === 'hand' && product.field && G.RobotProduct) { const z = Math.min(hF * .74 / P.width, hF * 1.2 / P.height), r = G.RobotProduct.named(P, product.text, z * product.field.w / W, z * 1280 / Math.max(W, H) / 12.5, 2.6, 99); P = r.img; out.name = r.name; }
      const put = (x, y, w, h, low) => { const k = Math.min(w / P.width, h / P.height); g.drawImage(G.RobotProduct ? G.RobotProduct.sized(P, P.width * k, P.height * k) : P, x - P.width * k / 2, low ? y - P.height * k : y - P.height * k / 2, P.width * k, P.height * k); }, base = i => Math.floor(i / cols) * ch + top + headH, B = headH * BODY;
      if (product.place === 'car') for (let r = 0; r < rows; r++) { const w = Math.min(W * .96, Math.max(cols * step * 1.05, hF * 2.8)), k = Math.min(w / P.width, B * 1.02 / P.height); put(W / 2, base(r * cols) + Math.min(B * .52, B * .1 + P.height * k / 2), w, B * 1.02); } // auch flache Autos beginnen gleich unter dem Kinn
      else faces.forEach((f, i) => { const X = px(i), Y = base(i), s = i % cols < cols / 2 ? -1 : 1; // außen halten, damit das Produkt nicht vor dem Nachbarn liegt
        if (product.place === 'head') put(X, Y - hF * .97, hF * 1.32, hF * 1.05, true); // Unterkante auf der Stirn
        else if (product.place === 'body') put(X, Y + B * .32, hF * 1.05, B * .52);
        else put(X + s * hF * .52, Y + B * .42, hF * .74, hF * 1.2); });
    }
    out.spots = faces.map((f, i) => ({ x: px(i) / W, y: (Math.floor(i / cols) * ch + top + headH - hF * .5) / H, rx: hF * .5 / W, ry: hF * .5 / H })); // wo in der Zeichnung ein Gesicht sein muss
    return out;
  }

  // Fehlt in der Zeichnung jemand? Bei drei Personen ließ die KI manchmal welche weg (geprüft 23.12.2026): An jedem Platz muss ein gezeichnetes Gesicht sein
  function someoneMissing(img, spots) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = 400 / Math.max(iw, ih), c = canvas(iw * k, ih * k), x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data;
    return (spots || []).some(s => !faceAt(d, c.width, c.height, s));
  }
  // Ist an diesem Platz ein Gesicht? Seit es Hintergründe gibt (23.12.2026), reicht „irgendeine Linie“ nicht: Ein Gesicht mit Haaren verteilt sich über den
  // ganzen Platz. Gemessen an 200 Gesichtern: mindestens 13 von 16 Feldern; wo jemand fehlte, oft nur 7–10 (Tafel, Zaun, Berge)
  function faceAt(d, w, h, s) {
    const x0 = (s.x - s.rx) * w, y0 = (s.y - s.ry) * h, cw = s.rx * w / 2, ch = s.ry * h / 2, cell = new Set();
    for (let b = Math.max(0, Math.round(y0)); b < Math.min(h, y0 + ch * 4); b++) for (let a = Math.max(0, Math.round(x0)); a < Math.min(w, x0 + cw * 4); a++)
      if (d[(b * w + a) * 4] < 150) cell.add(Math.min(3, Math.max(0, Math.floor((b - y0) / ch))) * 4 + Math.min(3, Math.max(0, Math.floor((a - x0) / cw))));
    return cell.size >= 11;
  }

  // Hat die KI ein Stück Foto stehen lassen? Eine Strichzeichnung hat nur Linien: Grau gibt es dort höchstens an den Rändern der Linien, nie als Fläche.
  function photoLeft(img) {
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, k = 400 / Math.max(iw, ih), c = canvas(iw * k, ih * k), x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
    return greyArea(x.getImageData(0, 0, c.width, c.height).data, c.width, c.height) > .006;
  }
  // Anteil der Bildpunkte, um die herum (3 × 3) alles grau ist
  function greyArea(d, w, h) {
    const g = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { const v = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; g[i] = v > 45 && v < 215 ? 1 : 0; }
    let n = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { let all = 1; for (let b = -1; b <= 1 && all; b++) for (let a = -1; a <= 1; a++) if (!g[(y + b) * w + x + a]) { all = 0; break; } n += all; }
    return n / (w * h);
  }

  G.MiniFigur = { LOOK, SCENE, behind, prompt, headsOnly, own, promptWith, allFaces, pickFaces, montage, photoLeft, someoneMissing, faceAt, greyArea, MAX };
})(typeof window !== 'undefined' ? window : globalThis);
