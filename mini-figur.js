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
    caricature: 'T-Shirt und Hose, beide Arme in die Luft gestreckt',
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
    // 25.12.2026: 67 weitere Themen (Betreiber: „mach schon viele fertig in unser System“)
    birthday: 'kleiner spitzer Partyhut auf dem Kopf, Hemd und Hose, eine Torte mit drei Kerzen in den Händen',
    newyear: 'Zylinder auf dem Kopf, Männer im Anzug mit Fliege, Frauen im Abendkleid, eine funkelnde Wunderkerze in der Hand',
    carnival: 'kleiner Hut mit Blume auf dem Kopf, große Fliege, weite Latzhose mit drei Knöpfen, riesige Schuhe, jongliert drei Bälle',
    oktoberfest: 'Männer mit Trachtenhut, Hemd und Lederhose mit Hosenträgern, Frauen im Dirndl mit Schürze, eine riesige Brezel in den Händen',
    easter: 'Haarreif mit zwei langen Hasenohren auf dem Kopf, Weste über Hemd, Hose, ein Korb mit großen Eiern in der Hand',
    valentine: 'schickes Hemd oder Kleid, zwei kleine Flügel am Rücken, ein großes Herz in den Händen',
    graduation: 'flacher viereckiger Doktorhut mit Quaste auf dem Kopf, langer Talar, eine Urkundenrolle in der Hand, ein Arm jubelt',
    schoolstart: 'T-Shirt und Hose, ein Schulranzen auf dem Rücken, eine große Schultüte mit Schleife in den Armen',
    baby: 'Latzhose und T-Shirt, ein großer Teddybär im Arm, eine Hand hält einen Luftballon',
    bachelorette: 'kleines Krönchen auf den Haaren, breite leere Schärpe quer über der Brust, Hemd oder kurzes Kleid, eine Hand jubelt',
    gala: 'Männer im Smoking mit Fliege, Frauen im langen Abendkleid, eine kleine Sternen-Trophäe in der Hand',
    casino: 'Männer mit Hemd, Weste und Fliege, Frauen im Abendkleid, ein Fächer aus drei großen Spielkarten mit Herz in der Hand',
    disco: 'Hemd mit riesigem Kragen, Schlaghose und Plateauschuhe, ein Arm zeigt schräg nach oben, Hüfte zur Seite',
    twenties: 'Männer mit Hut, Anzug und Hosenträgern, Frauen im Fransenkleid mit Stirnband, Feder und langer Perlenkette, alle tanzen',
    garden: 'Kappe auf dem Kopf, T-Shirt, Grillschürze und kurze Hose, eine große Grillzange mit Würstchen in der Hand',
    santa: 'Zipfelmütze mit Bommel auf dem Kopf, langer Mantel mit breitem Pelzrand und Gürtel, ein großer Geschenkesack über der Schulter',
    sleigh: 'Strickmütze auf dem Kopf, dicke Jacke und langer Schal, sitzen in einem großen Schlitten, davor ein Rentier',
    elf: 'lange spitze Mütze mit Glöckchen auf dem Kopf, Zackenkragen, Gürtelkittel, Ringelstrümpfe und Schnabelschuhe, ein Holzhammer in der Hand',
    nurse: 'kurzärmliger Kasack mit V-Ausschnitt und Brusttasche, bequeme Hose, ein großes Pflaster in den Händen',
    paramedic: 'Einsatzjacke mit zwei Leuchtstreifen, Hose mit Taschen, Stiefel, eine Notfalltasche mit Kreuz in der Hand',
    hairdresser: 'kurze Schürze mit Kamm und Schere in der Tasche, Hemd und Hose, ein großer Föhn in der Hand',
    mechanic: 'Kappe auf dem Kopf, Overall mit Reißverschluss, ein großer Schraubenschlüssel in der einen und eine Ölkanne in der anderen Hand',
    baker: 'flache Bäckermütze auf dem Kopf, Hemd mit Schürze und Hose, ein großes Brot unter dem Arm, ein Nudelholz in der Hand',
    waiter: 'Hemd, Weste, Fliege und lange Schürze, ein Tablett mit einer großen Speiseglocke auf der Hand',
    barista: 'Kappe auf dem Kopf, T-Shirt und lange Schürze, eine riesige dampfende Kaffeetasse in den Händen',
    artist: 'Baskenmütze auf dem Kopf, weiter Malerkittel und Halstuch, eine Farbpalette in der einen und ein Pinsel in der anderen Hand',
    photographer: 'Weste mit vielen Taschen, Hemd und Jeans, eine große Kamera mit Objektiv in den Händen',
    programmer: 'Kapuzenpulli, Jeans und Turnschuhe, Kopfhörer um den Hals, ein aufgeklappter Laptop in der Hand',
    office: 'Anzug oder Hosenanzug, Männer mit Krawatte, eine Aktentasche in der Hand, die andere Hand zeigt Daumen hoch',
    judge: 'lange Robe mit weißem Kragentuch, ein großer Holzhammer in der Hand, ein dickes Buch unter dem Arm',
    vet: 'Arztkittel und Hose, Stethoskop um den Hals, ein kleiner Hund auf dem Arm',
    electrician: 'Kappe auf dem Kopf, Latzhose mit einem Blitz auf der Brust, eine Kabelrolle über der Schulter, eine große Glühbirne in der Hand',
    trucker: 'Kappe auf dem Kopf, kariertes Hemd mit wenigen Linien, Weste und Jeans, ein großes Lenkrad in den Händen',
    tennis: 'Stirnband, Poloshirt, Männer mit kurzer Hose, Frauen mit Tennisrock, holt mit dem Tennisschläger zum Schlag aus',
    basketball: 'ärmelloses Trikot, weite kurze Hose, hohe Turnschuhe, springt hoch und hält einen Basketball über dem Kopf',
    volleyball: 'kurzärmliges Trikot, kurze Hose und Knieschoner, springt hoch, ein großer Volleyball direkt über einer Hand',
    handball: 'Trikot, kurze Hose und Knieschoner, springt hoch und wirft einen kleinen Ball',
    golf: 'Schirmmütze, Poloshirt mit Pullunder, Hose, holt mit dem Golfschläger aus',
    cyclist: 'enges Radtrikot und kurze Radhose, fährt auf einem einfachen Rennrad',
    runner: 'Laufshirt mit leerer Startnummer, kurze Hose und Laufschuhe, rennt mit großen Schritten, eine Medaille um den Hals',
    fitness: 'Sportshirt und kurze Hose, breiter Gürtel, stemmt eine große Langhantel über den Kopf',
    yoga: 'Sportshirt und lange bequeme Hose, steht auf einem Bein, Handflächen über dem Kopf zusammen',
    climber: 'Jacke, Klettergurt, Hose und feste Stiefel, Rucksack auf dem Rücken, ein Eispickel in der Hand, ein aufgerolltes Seil um die Schulter',
    skater: 'verkehrt herum getragene Kappe, Kapuzenpulli, weite Hose und Turnschuhe, springt auf einem Skateboard',
    hockey: 'weites Trikot mit breiten Schultern, dicke Hose, große Handschuhe und Schlittschuhe, ein Eishockeyschläger in den Händen',
    rider: 'Reitjacke, enge Hose und hohe Stiefel, sitzt auf einem kleinen Pferd',
    swimmer: 'T-Shirt und Badeshorts, eine Schwimmbrille auf der Stirn, ein großer Schwimmring um den Bauch',
    sailor: 'runde Matrosenmütze auf dem Kopf, Ringelshirt mit großem Matrosenkragen, weite Hose, ein Seil in den Händen',
    wizard: 'großer spitzer Zauberhut mit Stern auf dem Kopf, langer weiter Umhang, ein Zauberstab mit Funkenstern in der Hand',
    fairy: 'Blumenkranz auf den Haaren, Männer mit Kittel und Hose aus Blättern, Frauen im Kleid aus Blütenblättern, große Schmetterlingsflügel',
    mermaid: 'Hemd mit wenigen großen Schuppen, statt Beinen ein glatter Fischschwanz mit großer Flosse, ein Dreizack in der Hand',
    viking: 'einfacher runder Helm mit zwei kleinen Hörnern auf dem Kopf, Fellumhang, Kittel mit Gürtel, Stiefel, ein großer runder Schild am Arm',
    ninja: 'Stirnband mit langen Enden, einfacher Kampfanzug mit Gürtel, weiche Schuhe, springt in Kampfpose, das Gesicht bleibt ganz frei',
    musketeer: 'breiter Hut mit großer Feder auf dem Kopf, kurzer Umhang, breiter Kragen, Stulpenstiefel, ein Degen in der Hand',
    gladiator: 'Lorbeerkranz auf den Haaren, lange Toga über einer Schulter, Sandalen, eine Schriftrolle in der Hand',
    egypt: 'weißes Pharaonen-Kopftuch mit wenigen Linien, breiter Schmuckkragen, langes schlichtes Gewand mit Gürtel, ein Krummstab in der Hand',
    dragon: 'weiße Weste, Umhang und weiße Stiefel, sitzt auf dem Rücken eines kleinen freundlichen Drachen mit Flügeln',
    explorer: 'breiter Tropenhut auf dem Kopf, Hemd und kurze Hose mit vielen Taschen, Stiefel, ein Fernglas in den Händen',
    adventurer: 'Schlapphut auf dem Kopf, weiße Jacke, Umhängetasche und Hose, eine große Schatzkarte in den Händen',
    agent: 'Männer im schmalen Anzug mit Fliege, Frauen im langen Kleid, Sonnenbrille in die Haare geschoben, ein Aktenkoffer in der Hand',
    magician: 'hoher Zylinder auf dem Kopf, Frack mit Umhang, ein Kaninchen auf dem Arm, ein Zauberstab in der Hand',
    diver: 'Tauchanzug, der den ganzen Körper bedeckt, Taucherbrille auf der Stirn, Flasche auf dem Rücken, große Flossen, schwebt im Wasser',
    balloon: 'Fliegerjacke und Halstuch, steht in einem großen geflochtenen Korb, eine Hand winkt, über den Köpfen nur vier Seile',
    biker: 'Tuch um die Stirn, weiße Jacke mit schrägem Reißverschluss, Jeans und Stiefel, sitzt auf einem großen einfachen Motorrad',
    camping: 'Strickmütze auf dem Kopf, dicke Jacke, Wanderhose und Stiefel, ein Stock mit Marshmallow in der Hand',
    beach: 'Hawaiihemd mit wenigen großen Blüten, kurze Hose und Badelatschen, Blumenkette um den Hals, eine Kokosnuss mit Strohhalm in der Hand',
    animal: 'weicher Ganzkörper-Bärenanzug mit großem hellem Bauch, Haarreif mit zwei runden Ohren auf dem Kopf, dicke Tatzen, beide Arme winken',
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
    birthday: 'drei große Luftballons, oben eine Girlande mit Wimpeln',
    newyear: 'drei große Feuerwerks-Sterne am Himmel, Häuser als Umrisslinie',
    carnival: 'ein Zirkuszelt, Luftschlangen, wenige Konfetti-Punkte',
    oktoberfest: 'ein Riesenrad, ein Festzelt, zwei Wolken',
    easter: 'sanfte Hügellinie, zwei große Tulpen, ein großes Ei',
    valentine: 'vier große Herzen, zwei Wolken',
    graduation: 'ein großer Stapel Bücher, zwei fliegende Doktorhüte',
    schoolstart: 'ein Schulhaus mit Uhr, eine Sonne',
    baby: 'ein Storch mit Bündel am Himmel, zwei Wolken',
    bachelorette: 'eine Discokugel, drei Luftballons, zwei Sterne',
    gala: 'ein Teppich mit Absperrseil und zwei Pfosten, zwei Scheinwerfer',
    casino: 'zwei riesige Spielwürfel mit Punkten auf dem Boden',
    disco: 'eine große Discokugel, Tanzboden mit großen Kacheln',
    twenties: 'ein großes Grammophon, Fächer-Muster als Umriss',
    garden: 'ein runder Grill mit Rauchwolke, ein Gartenzaun',
    santa: 'ein Kamin, ein Tannenbaum, drei Schneeflocken',
    sleigh: 'Schneehügel, zwei Tannen, drei Sterne',
    elf: 'ein Stapel großer Geschenke, ein Tannenbaum',
    nurse: 'ein großes Herz, ein Tropf-Ständer mit Beutel, Bodenlinie',
    paramedic: 'ein einfacher Rettungswagen von der Seite, Bodenlinie',
    hairdresser: 'ein großer runder Spiegel, ein Friseurstuhl',
    mechanic: 'ein einfaches Auto von der Seite, Räder weiß, Bodenlinie',
    baker: 'ein Steinofen, ein Korb mit Brötchen',
    waiter: 'ein runder Tisch mit Tischdecke und Kerze',
    barista: 'eine große Kaffeemaschine auf einer Theke',
    artist: 'eine Staffelei mit leerer Leinwand',
    photographer: 'ein Stativ, zwei Studioleuchten mit Schirm',
    programmer: 'zwei große leere Bildschirme auf einem Tisch',
    office: 'Hochhäuser als eine Umrisslinie, ein steigender Pfeil',
    judge: 'eine große Waage, zwei Säulen',
    vet: 'eine sitzende Katze, eine Hundehütte',
    electrician: 'eine Leiter, ein Schaltkasten mit Blitz',
    trucker: 'ein großer Lastwagen von vorn, Bodenlinie',
    tennis: 'ein Tennisnetz, ein fliegender Ball',
    basketball: 'ein Basketballkorb mit Brett',
    volleyball: 'ein Volleyballnetz, eine Sonne',
    handball: 'ein Handballtor ohne Netz, Bodenlinie',
    golf: 'Hügellinie mit Fahne im Loch, ein runder Baum',
    cyclist: 'eine geschwungene Straße, zwei Berge',
    runner: 'ein Zielbogen, Straßenlinie',
    fitness: 'zwei große Kugelhanteln, Bodenlinie',
    yoga: 'eine große Lotusblüte, eine Sonne',
    climber: 'drei spitze Berge, ein Gipfelkreuz',
    skater: 'eine Halfpipe, zwei Wolken',
    hockey: 'ein Eishockeytor ohne Netz, Bande als Linie',
    rider: 'ein Weidezaun, Hügellinie',
    swimmer: 'Wellenlinien, ein Sprungturm',
    sailor: 'ein Segelboot, eine Wellenlinie, zwei Möwen',
    wizard: 'ein runder Turm, ein Mond, drei Sterne',
    fairy: 'zwei riesige Pilze, eine große Blume',
    mermaid: 'zwei Fische, große Wasserpflanzen, Luftblasen',
    viking: 'ein Drachenboot mit Segel, eine Wellenlinie',
    ninja: 'ein Dach mit geschwungenen Ecken, ein Vollmond',
    musketeer: 'ein Schloss mit zwei Türmen als Umriss',
    gladiator: 'drei Säulen, ein Rundbau mit Bögen als Umriss',
    egypt: 'zwei Pyramiden, eine Palme, eine Sonne',
    dragon: 'Wolken, eine Burg auf einem Berg',
    explorer: 'eine Giraffe, ein Schirmbaum, eine Sonne',
    adventurer: 'eine offene Schatztruhe, zwei große Farnblätter',
    agent: 'ein Sportwagen von der Seite, Hochhäuser als Umrisslinie',
    magician: 'ein Bühnenvorhang, drei Spielkarten in der Luft',
    diver: 'zwei Fische, eine Schildkröte, Luftblasen',
    balloon: 'drei Wolken, ein kleiner ferner Heißluftballon, Hügellinie',
    biker: 'eine geschwungene Straße, zwei Kakteen, eine Sonne',
    camping: 'ein Zelt, ein kleines Lagerfeuer, zwei Tannen',
    beach: 'eine Palme, ein Sonnenschirm mit Liege, eine Wellenlinie',
    animal: 'zwei große Bäume, ein Honigtopf',
  };
  // Für „Einfache Karikatur“ und „Karikatur mit Szene“ (rbPromptFor): Text des Themas + Hintergrund. Der angedeutete Hintergrund aus dem Thema fällt weg.
  const behind = (id, prompt = '') => (String(prompt || '').replace(/,[^,.]*angedeutet[^.]*(?=\.)/, '') + ' Dahinter ganz schlicht, nur wenige große Umrisse: ' + (SCENE[id] || SCENE.classic) + '.').trim();
  // Muss mit „Wandle das Foto in eine saubere schwarze Strichzeichnung um“ beginnen (so erkennt ai-generate eine Strichzeichnung), höchstens 1200 Zeichen
  // Die Verkleidung steht vorn: Am Ende fehlte bei jedem zweiten Bild der Hut (geprüft 23.12.2026)
  const plain = (id, n = 0) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: eine lustige Karikatur mit dickem Filzstift. Jede Person ist komplett verkleidet: ' + (LOOK[id] || LOOK.classic) + '. '
    + 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauen Körper-Schablonen. Zeichne alles neu, auch Gesichter und Haare, kein Stück Foto bleibt übrig. '
    + (n > 1 ? 'Alle ' + n + ' Personen werden ganze Figuren' : 'Jede Person wird eine ganze Figur') + ': großer Kopf am selben Platz in derselben Größe, kurzer Hals, kleiner Körper mit Beinen und Schuhen, so groß wie die Schablone; ihr Grau verschwindet. Frauen mit weiblicher Figur. Haarlänge wie auf dem Foto: kurz bleibt kurz, lang fällt vor die Schultern. '
    + 'Am wichtigsten: Jede Person ist sofort wiedererkennbar – Kopf- und Gesichtsform, Frisur, Augen, Augenbrauen, Nase, Mund und Miene wie auf dem Foto; niemanden dazuerfinden, angeschnittene Nachbarn weglassen. '
    + 'Haare und Vollbart innen immer weiß, nur als Umriss ohne Strähnen; Dreitagebart weglassen. Nur dicke, glatte, durchgehende schwarze Konturen, keine Punkte, Schraffur, Grautöne oder Flächen, kein Hintergrund, kein Text, weißer Rand, nichts angeschnitten.';

  // Mit Hintergrund (Vorgabe): kürzere Sätze, damit auch die längste Kleidung samt Hintergrund unter 1200 Zeichen bleibt
  const prompt = (id, n = 0, bg = true, look = '') => STYLE[look] ? styled(look, { n, wear: LOOK[id] || LOOK.classic, scene: bg ? SCENE[id] || SCENE.classic : '' }) : bg ? 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: lustige Karikatur mit dickem Filzstift. Jede Person ist komplett verkleidet: ' + (LOOK[id] || LOOK.classic) + '. '
    + 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauen Körper-Schablonen. Zeichne alles neu, auch Gesichter und Haare, kein Foto bleibt übrig. '
    + (n > 1 ? 'Alle ' + n + ' Personen werden ganze Figuren' : 'Jede Person wird eine ganze Figur') + ': großer Kopf am selben Platz in derselben Größe, kurzer Hals, kleiner Körper mit Beinen und Schuhen wie die Schablone; ihr Grau verschwindet. Frauen mit weiblicher Figur. '
    + 'Haarlänge wie auf dem Foto. Am wichtigsten: Jede Person ist sofort wiedererkennbar – Kopf- und Gesichtsform, Frisur, Augen, Brauen, Nase, Mund, Miene wie auf dem Foto; niemanden dazuerfinden. '
    + 'Dahinter ganz schlicht, nur wenige große Umrisse: ' + (SCENE[id] || SCENE.classic) + '. '
    + 'Haare und Vollbart innen immer weiß, nur als Umriss ohne Strähnen; Dreitagebart weglassen, Kinn und Wangen glatt. Nur dicke, glatte schwarze Konturen, keine Punkte, Schraffur, Grautöne oder Flächen, kein Text, weißer Rand, nichts angeschnitten.' : plain(id, n);

  // Zeichenstile (Dashboard x.robot.look, 24.12.2026, Betreiber: „trainiere unsere Zeichenstile“): Die Bildart (Karikatur/Porträt) sagt, WAS zu sehen ist, der
  // Stil nur, WIE die Linien aussehen. '' = Klassisch, das sind die Texte oben unverändert. a = Art, l = Linien, own = bringt seinen Hintergrund selbst mit.
  // Wenige lange Linien sind wichtiger als schöne Haare: Jede Strähne ist ein Stifthub (Runde 1 brauchte 3–12 Minuten, geprüft mit dem Testpaar)
  const BART = 'Dreitagebart weglassen, Kinn und Wangen glatt; wer aber einen dichten Vollbart über dem Kinn hat, behält ihn, innen weiß';
  // Kürzeste Fassung, wenn der volle Satz nicht mehr passt, dieselben Worte wie in own(). Nie „nur dichter Vollbart bleibt“: Damit malte die KI aus Stoppeln einen schwarzen Vollbart (25.12.2026)
  const BART0 = 'Haare und Vollbart innen weiß; Dreitagebart weglassen, Kinn und Wangen glatt';
  // Zu lange eigene Beschreibung: nur ganze Wörter weglassen – aus „mit großen K“ malte die KI ein K auf die Schürze (25.12.2026)
  const kappe = (t, n) => { const x = t.slice(0, Math.max(1, n - 1)), w = x.replace(/[\s,;]+\S*$/, ''); return (w.length > x.length - 40 ? w : x).replace(/[\s,;.!?]+$/, '') + '.'; };
  const GLATT = 'Haare nur als große Umrissform, innen leer mit höchstens drei langen Linien, keine Strähnen; ' + BART + '; Stoff ohne Falten';
  const LEER = BART + '; Stoff ohne Falten';
  const STYLE = {
    fein: { a: 'elegantes, naturgetreues Porträt, reduziert auf ganz wenige feine Linien', l: 'Gesicht realistisch und schön, nichts übertrieben. Haare nur als EINE Umrisslinie, innen leer bis auf zwei lange ruhige Linien, keine Locken, keine Strähnen; ' + LEER + '. Dünne, lange, ruhige schwarze Linien' },
    comic: { a: 'Bild wie aus einem Superhelden-Comicheft', l: 'Kantige, kräftige Gesichtszüge, starke Augenbrauen, Haare als wenige große zackige Büschel, innen leer und weiß. ' + LEER + '. Dicke schwarze Konturen. Dahinter ein einziger großer gezackter Knall-Stern als Umriss', own: true },
    manga: { a: 'Figur im japanischen Manga-Stil', l: 'Sehr große glänzende Augen mit Lichtpunkt, winzige Nase, kleiner Mund, spitzes Kinn. Die Frisur vom Foto als wenige große spitze Büschel direkt am Kopf, innen völlig leer und weiß, keine Strähnen. ' + LEER + '. Saubere mittlere schwarze Linien' },
    retro: { a: 'Figur aus einem Schwarzweiß-Trickfilm der 1930er Jahre', l: 'Hohe ovale Augen mit Tortenstück-Pupillen, runde Nase, Pausbacken, Mund und Miene wie auf dem Foto, weiße Handschuhe; die Frisur vom Foto bleibt sichtbar. ' + GLATT + '. Sehr dicke, runde schwarze Konturen' },
    suess: { a: 'süße Kinderbuch-Figur', l: 'Runder, übergroßer Kopf, große runde Augen, runde Bäckchen, winziger Mund mit der Miene vom Foto. ' + GLATT + '. Weiche, runde schwarze Konturen' },
    linie: { a: 'minimalistische Ein-Linien-Zeichnung', l: 'Alles aus einer einzigen, durchgehenden schwarzen Linie, die sich ohne Absetzen durch Gesicht, Haare und Körper schlingt; Haare nur ein, zwei Schwünge, keine Locken, keine Bartstoppeln; viel leere Fläche, elegant, Gesicht trotzdem erkennbar', own: true },
    glanz: { a: 'elegante Mode-Zeichnung wie auf einem Magazin-Titel, reduziert auf wenige Linien', l: 'Frauen mit Wimpern und schönen Lippen. Die Frisur vom Foto als große schwungvolle Form, innen leer mit höchstens drei langen Linien. ' + LEER + '. Dahinter ein großer offener Kreis und fünf Funkelsterne. Ruhige schwarze Linien', own: true },
  };
  // Text für einen Zeichenstil, nie über 1199 Zeichen. o: bust (Porträt), wear (Verkleidung) oder text (eigenes Thema), n, scene, extra (Produkt/Logo),
  // whole (die KI bekommt das ganze Foto statt der Vorlage), words (Aufschrift erlaubt)
  // Comic und Glamour bringen einen eigenen Hintergrund mit. Nennt das Thema selbst einen (auch „Kein Hintergrund“, „Szene: …“), fällt er weg. ohneHinten: bei „Schnell“ immer
  const STERN = /\. Dahinter ein (?:einziger großer gezackter|großer offener)[^.]*(?=\.|$)/, ohneHinten = t => String(t).replace(STERN, ''), ohneStern = (l, text) => /Szene:|hintergrund/i.test(text || '') ? ohneHinten(l) : l;
  function styled(look, o) {
    const q = { ...STYLE[look], l: ohneStern(STYLE[look].l, o.text) }, n = o.n || 0, many = n > 1;
    const make = (text, v) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um' + (v < 0 ? ': ' : ', so wenige Linien wie möglich: ') + q.a + '. ' + (text ? 'Thema: ' + text + ' ' : '') + (o.wear ? (o.bust && /hut|hüt|mütze|helm|krone|haube|kappe|kranz|schleier|ohren|geweih|heiligenschein|tuch/i.test(o.wear) ? 'Verkleidung, auch auf dem Kopf: ' : 'Verkleidung: ') + o.wear + '. ' : text && !o.keep ? 'Alle sind dazu verkleidet, Gesicht frei. ' : '')
      + (o.whole ? 'Alle Personen vom Foto, Reihenfolge wie auf dem Foto, ' + (o.bust ? 'nur Köpfe und Schultern, sehr groß. ' : o.half ? 'als halbe Figuren bis zur Hüfte: großer Kopf, Oberkörper mit Armen, keine Beine. ' : 'als ganze Figuren: großer Kopf, kleiner Körper mit Beinen und Schuhen. ')
        : (v < 0 ? 'Vorlage' : 'Das Bild ist eine Vorlage') + ': fotografierte Köpfe auf hellgrauen ' + (o.bust ? 'Schultern' : 'Schablonen') + '. Zeichne alles neu, kein Foto und kein Grau bleibt übrig. ' + (o.bust ? (many ? 'Alle ' + n + ' Köpfe' : 'Der Kopf') + ' groß am selben Platz, darunter nur Hals und Schultern. '
          : o.car ? 'Großer Kopf am selben Platz. ' : v < 0 ? (many ? 'Alle ' + n : 'Die Person') + ' als ganze Figur: großer Kopf am selben Platz, kleiner Körper mit Schuhen. ' : (many ? 'Alle ' + n + ' Personen werden ganze Figuren' : 'Die Person wird eine ganze Figur') + ': großer Kopf am selben Platz, kleiner Körper mit Beinen und Schuhen. '))
      + (o.extra ? 'Sehr wichtig: ' + o.extra + '. ' : '') + (o.scene && !q.own && v > 0 ? 'Dahinter schlicht, wenige große Umrisse: ' + o.scene + '. ' : '')
      + 'Zeichenstil, sehr wichtig: ' + q.l + '. Jede Person bleibt wiedererkennbar – ' + (v > 1 ? 'Kopfform, Frisur, Brauen, Nase, Mund und Ausdruck vom Foto, ernst bleibt ernst' : v < 0 ? 'Gesicht und Ausdruck vom Foto' : 'Gesicht und Ausdruck vom Foto, ernst bleibt ernst') + '; kurze Haare bleiben kurz, lange lang, Mann bleibt Mann, Frau bleibt Frau; niemanden dazuerfinden. Keine Farben, Grautöne, Schraffur' + (v > 1 ? ', Punkte' : '') + ' oder schwarzen Flächen, kein ' + (o.words ? 'weiterer ' : '') + 'Text, weißer Rand' + (o.bust ? '' : ', nichts angeschnitten') + '.';
    // Zu lang? Erst Nebensachen weglassen, dann den Hintergrund, zuletzt das Ende der eigenen Beschreibung
    const kurz = (x, v, voll) => make(x, v).replace(' mit höchstens drei langen Linien', '').replace(/[;,] Stoff ohne Falten/, '').replace(BART, voll ? BART : BART0.replace('Haare und ', '')).replace(v < 0 ? 'Zeichenstil, sehr wichtig:' : '', v < 0 ? 'Zeichenstil:' : '').replace(/; die Frisur vom Foto bleibt sichtbar/, '');
    let t = String(o.text || '').trim(); if (t && !/[.!?]$/.test(t)) t += '.';
    const p = [() => make(t, 2), () => make(t, 1), () => kurz(t, 1, true), () => kurz(t, 1), () => kurz(t, 1).replace(', so wenige Linien wie möglich', ''), () => kurz(t, 0), () => kurz(t, -1)].map(f => f()).find(x => x.length <= 1199); if (p) return p;
    const s = kurz(t, -1); return t ? kurz(kappe(t, t.length - (s.length - 1199)), -1) : s;
  }
  // Dieselben Stile für die Figuren in Bewegung (frei): Nur der Kopf kommt vom Foto, der Rest vom Thema. Kürzere Stil-Texte, damit auch eine lange eigene
  // Beschreibung ganz ankommt. Beschreibt das eigene Thema eine Szene, gilt die – nicht der Hintergrund, den der Stil mitbringt
  // Die Sätze zu Vorlage, Figur und Köpfen sind dieselben wie bei „Klassisch“ (freiText): Mit anderen Worten entstand bei jedem dritten Bild eine zweite
  // kleine Figur unter dem großen Kopf (28 Bilder, 25.12.2026)
  const FREI = {
    fein: 'Gesicht natürlich und schön, dünne ruhige Linien; Haare nur als Umriss mit zwei langen Linien',
    comic: 'kantige, kräftige Gesichtszüge, starke Brauen, dicke Konturen; Haare kantig, innen weiß. Dahinter ein einziger großer gezackter Knall-Stern als Umriss',
    manga: 'sehr große glänzende Augen mit Lichtpunkt, winzige Nase, spitzes Kinn, saubere Linien; Haare aus wenigen großen Strähnen, innen weiß',
    retro: 'hohe ovale Augen mit Tortenstück-Pupillen, runde Nase, Pausbacken, weiße Handschuhe, sehr dicke runde Konturen; Haare innen weiß',
    suess: 'runder, übergroßer Kopf, große runde Augen, runde Bäckchen, weiche runde Konturen; Haare innen weiß',
    linie: 'lange, dünne, schwungvolle Linien wie in einem Zug, Haare nur ein, zwei Schwünge, sehr wenig Einzelheiten, viel leere Fläche',
    glanz: 'Frauen mit Wimpern und schönen Lippen, ruhige Linien; Haare als große schwungvolle Form, innen weiß. Dahinter ein großer offener Kreis und fünf Funkelsterne',
  };
  const FREI_ART = { comic: 'Figur wie aus einem Comicheft' /* „Superhelden-Comicheft“ zog jedem ein S-Trikot an */, linie: 'elegante, minimalistische Karikatur mit ganz wenigen Linien', fein: 'elegante Karikatur mit wenigen feinen Linien' /* „Porträt“ ergab Kopf und Figur getrennt */, glanz: 'elegante Mode-Zeichnung wie auf einem Magazin-Titel' };
  function styledFrei(look, o) {
    const n = o.n || 0, q = ohneStern(FREI[look], o.text);
    const make = (x, v) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: ' + (FREI_ART[look] || STYLE[look].a) + '. '
      + (o.wear ? 'Jede Person ist komplett verkleidet: ' + o.wear + '. ' : (x ? 'Thema: ' + x + ' ' : '') + (v > 1 ? 'Jede Person trägt ein deutliches Kostüm dazu, Gesicht frei. ' : ''))
      + (n > 1 ? 'Alle ' + n + ' sind' : 'Die Person ist') + ' mitten in der Handlung' + (v > 3 ? o.half ? ', die Arme machen mit' : ', Arme und Beine machen mit' : '') + '. '
      + 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauem Rumpf. Zeichne alles neu, ' + (v > 2 ? 'kein Foto und ' : '') + 'kein Grau bleibt übrig. '
      + 'Aus jedem Kopf und seinem Rumpf wird EINE Figur: riesiger Kopf am selben Platz, daran ein kleiner ' + o.body + '. '
      + kopfSatz(n, o.wear || o.text, v > 1 ? 1 : 0) /* immer mit dem ganzen Text: Beim Kürzen darf der Satz nicht länger werden */
      + (v > 1 ? 'Zeichenstil, sehr wichtig: ' : 'Zeichenstil: ') + q + '. ' + (o.scene && !STYLE[look].own ? 'Dahinter schlicht, wenige große Umrisse: ' + o.scene + '. ' : o.leer && !STYLE[look].own ? 'Kein Hintergrund. ' : '')
      + (v < 1 ? 'Gesicht, Frisur und Ausdruck genau vom Foto, ' + (o.wear ? '' : 'Frau bleibt Frau, ') + 'ernst bleibt ernst. ' : 'Jede Person ist sofort wiedererkennbar: ' + (v > 4 ? 'Kopfform, Frisur, Brauen, Nase' : 'Gesicht und Frisur') + ' wie auf dem Foto. ' + (v > 1 ? 'Mund und Ausdruck genau vom Foto, ernst bleibt ernst. ' : 'Ausdruck genau vom Foto, ernst bleibt ernst. '))
      + (v > 0 ? BART : BART0) + '. '
      + 'Keine Farben, Schraffur, Grautöne oder Flächen, kein Text, keine Logos' + (o.half ? '.' : ', weißer Rand, nichts angeschnitten.');
    const t = o.text || ''; return [6, 5, 4, 3, 2, 1, 0].map(v => make(t, v)).find(p => p.length <= (o.max || 1199)) || make(kappe(t, 1199 - (make(t, 0).length - t.length)), 0);
  }
  // Ohne Vorlage (kein Gesicht erkannt, große Gruppe, Kleidung vom Foto): dieselben Stile mit dem ganzen Foto
  const wholePrompt = (look, id, text = '', bg = true) => text ? styled(look, { whole: true, half: isHalf(text), text: nurKostuem(text).replace(HALF, ''), keep: /Übernimm die Kleidung/.test(text) }) : styled(look, { whole: true, wear: LOOK[id] || LOOK.classic, scene: bg ? SCENE[id] || SCENE.classic : '' });

  // Nur der Kopf kommt vom Foto (Betreiber 24.12.2026: „bei der Zeichnung soll nur der Kopf übernommen werden, der Rest nach Thema generiert“): Alle
  // Karikaturen („Einfache Karikatur“, „Karikatur mit Szene“, eigene Themen) bekommen dieselbe Vorlage aus Köpfen und Körper-Schablonen. Vorher bekam die KI
  // das ganze Foto und übernahm Kleidung und Haltung. Das ganze Foto braucht sie nur noch, wenn das eigene Thema die Kleidung vom Foto verlangt oder keine
  // ganze Figur zeigt.
  const headsOnly = text => !/Zeige nur die Köpfe mit|als Brustbild\.|bis zur Brust\.|Übernimm die Kleidung der Personen/.test(String(text || ''));
  // Wie der Gast aussieht, kommt immer vom Foto: „Cheerful man with glasses and stubble beard“ im Thema setzte sonst jedem eine Brille auf (25.12.2026), auch
  // wenn die KI es ausdrücklich lassen sollte. Kostüm-Teile bleiben: „Sonnenbrille“, „runde Brille“, „langer weißer Bart“
  // „Skibrille“, „Taucher mit Brille“, „Fröhliche Weihnachten“, „Kürbis mit lachendem Gesicht“. Danach werden leere Kommas und Sätze aufgeräumt (Prüfung 25.12.2026)
  const NK = { bart: '(?:Dreitagebart|Stoppelbart|Bart|stubble beard|stubble|beard)', brille: '(?:Brille|glasses)', mit: '(?:mit|with)\\s(?:(?:einer|einem|a)\\s)?', und: '\\s(?:und|and|&)\\s', vor: '(?<![\\p{L}\\d-])', ende: '(?![\\p{L}\\d-])' };
  const nurKostuem = text => { const Z = '(?:\\s(?:laut|frech|breit|herzlich|freundlich|in die Kamera))*', R = (s, f = 'giu') => new RegExp(NK.vor + s + NK.ende, f), { bart, brille, mit, und } = NK; let t = String(text || '');
    if (/(?<!\p{L})(?:\p{L}*lächeln\p{L}*|\p{L}*lachen\p{L}*|lach(?:t|en)|fröhlich\p{L}*|grins\p{L}*|cheerful|smiling|laughing)/iu.test(t)) t = t
      .replace(R('(?:cheerful|smiling|laughing|(?:fröhlich|lachend|lächelnd|grinsend)(?:e[mnrs]?)?)(?!\\s+(?:\\p{L}+\\s)?(?:Weihnacht|Ostern|Fest|Gesicht|Kürbis|Smiley|Sonne|Mond|face|pumpkin|sun))'), '')
      .replace(R(mit + '(?:(?:breite[mn]|große[mn]|freundliche[mn]|leichte[mn])\\s)?(?:Lächeln|Grinsen|Lachen|smile)'), '').replace(new RegExp('(?<!\\p{L})(?:lachen|lächeln|grinsen)' + Z + '\\s(?:und|and|&)\\s', 'giu'), '').replace(new RegExp('\\s(?:und|and|&)\\s(?:lachen|lächeln|grinsen)' + Z + '(?!\\p{L})', 'giu'), '').replace(R('Sie (?:lachen|lächeln|grinsen)' + Z + '(?=\\s*[.!])'), '');
    t = t.replace(new RegExp('(\\p{L}*)(^|\\s)(' + mit + ')(?:' + brille + und + bart + '|' + bart + und + brille + '|' + brille + '|(?:Dreitagebart|Stoppelbart|stubble beard|stubble))' + NK.ende + '(' + und + '(?!sie\\s|they\\s)(?=\\p{L}))?', 'giu'),
      (alles, wer, luecke, m, weiter, pos, ganz) => /(?:ski|tauch|schnorch|schwimm|flieg|pilot|labor|snowboard|motorrad)\p{L}*$/iu.test(wer) || /^\s*(?:bottles|drinks|wine|beer)/i.test(ganz.slice(pos + alles.length)) ? alles : wer + (weiter ? luecke + (/^with/i.test(m) ? 'with ' : 'mit ') : ''));
    t = t.replace(new RegExp('(?:,\\s*|' + und + ')(?:Dreitagebart|Stoppelbart|stubble beard|stubble)' + NK.ende, 'giu'), '');
    return t.replace(/\s+/g, ' ').replace(/\s+([,.!?;])/g, '$1').replace(/\s(?:und|and)(?=[.!?;,]|$)/gi, '').replace(/,(?:\s*,)+/g, ',').replace(/((?:^|\s)(?:ein|eine|einen|der|die|das|a)),\s/gi, '$1 ').replace(/(^|[.!?]\s)[,;]\s*/g, '$1').replace(/,(?=[.!?;])/g, '').replace(/(?:Die Personen sind|(?<!\p{L})Sie)[.]\s?/gu, '').replace(/\.(?:\s*\.)+/g, '.').replace(/^[^\p{L}\d]+$/u, '').trim(); };
  // „Schnell“ mit eigenem Thema (Betreiber 25.12.2026: „nur der Kopf wird übernommen, der Rest nach dem erstellten Charakter“): ganze Figur statt nur Kopf und
  // Schultern, aber ohne Szene und Hintergrund. '' = geht nicht (Kopf-Ausschnitt, Kleidung vom Foto oder keine Figur beschrieben), dann bleibt es bei Kopf und Schultern
  const quickText = text => { const t = String(text || '').trim(); if (!t || !headsOnly(t)) return '';
    const r = t.replace(/(^|\s)(Szene: [^.]*\.|Zeichne einen ausführlichen Hintergrund passend zum Thema\.|Nur ein schlichter, angedeuteter Hintergrund mit wenigen Linien\.|Kein Hintergrund, nur die Personen\.)/g, '$1').replace(/\s+/g, ' ').trim(); return bustText(r) ? r + (/[.!?]$/.test(r) ? '' : '.') + ' Kein Hintergrund, nur die Personen.' : ''; };
  // Eigenes Thema: text = Beschreibung (EventWS.drawPrompt), bg = Hintergrund „Automatisch“ zeichnen. Ausführlich ist besser: Mit einem kurzen Satz zur
  // Vorlage malte die KI bei jedem fünften Bild kleine Extra-Figuren unter die Köpfe (geprüft 24.12.2026). Nur lange Beschreibungen bekommen kürzere Sätze.
  function own(text, n = 0, bg = true, look = '') {
    let t = nurKostuem(text).replace(HALF, '').replace(/Zeige die Personen in ganzer Figur[^.]*\. ?/, '').replace(/Die Kleidung passt zur Figur\. ?/, '').trim(); if (t && !/[.!?]$/.test(t)) t += '.';
    if (STYLE[look]) return styled(look, { n, text: t, scene: bg && !/hintergrund|Szene:/i.test(t) ? 'passend zum Thema' : '' });
    const back = /hintergrund/i.test(t) ? '' : /Szene:/.test(t) ? 'Kostüm gut erkennbar, nur der Hintergrund schlicht: wenige große Umrisse. ' : bg ? 'Dahinter ganz schlicht, nur wenige große Umrisse passend zum Thema. ' : 'Kein Hintergrund. ';
    const make = (x, v) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: lustige Karikatur mit dickem Filzstift. ' + (x ? 'Thema: ' + x + ' ' : '') + 'Jede Person trägt von Hals bis Schuhe ein deutlich erkennbares Kostüm dazu' + (v ? ', Haltung und Gegenstände passen; Gesicht und Haare bleiben frei, keine Maske' : ', Gesicht frei') + '. '
      + 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauen Körper-Schablonen. Zeichne alles neu' + (v ? ', auch Gesichter und Haare' : '') + ', kein Foto bleibt übrig. '
      + (n > 1 ? 'Alle ' + n + ' Personen werden ganze Figuren' : 'Jede Person wird eine ganze Figur') + ': großer Kopf am selben Platz' + (v ? ' in derselben Größe' : '') + ', kurzer Hals, kleiner Körper mit Beinen und Schuhen; ' + (v ? 'das Grau verschwindet. ' : 'kein Grau. ') + (v > 1 ? 'Frauen mit weiblicher Figur. Haarlänge wie auf dem Foto. ' : '')
      + 'Jede Person ist ' + (v ? 'sofort ' : '') + 'wiedererkennbar – ' + (v ? 'Kopf- und Gesichtsform, Frisur, Augen, Brauen, Nase, Mund, Miene' : 'Gesicht und Frisur') + ' wie auf dem Foto; niemanden dazuerfinden. ' + back
      + (v ? 'Haare und Vollbart innen weiß, nur als Umriss; Dreitagebart weglassen, Kinn und Wangen glatt. ' : 'Haare innen weiß; Dreitagebart weglassen, Kinn und Wangen glatt. ') + 'Nur dicke, glatte schwarze Konturen, keine Farben, Schraffur, Grautöne oder Flächen, kein Text, weißer Rand, nichts angeschnitten.';
    return [make(t, 2), make(t, 1)].find(x => x.length <= 1199) || make(kappe(t, 1198 - make('x', 0).length + 1), 0);
  }

  // „Schnell“ (x.robot.speed = 'fast', Betreiber 24.12.2026): nur Kopf und Schultern groß auf dem Blatt, wenige Linien, kein Hintergrund. Vom Thema bleibt,
  // was an Kopf und Oberkörper zu sehen ist
  const BUST = {
    classic: 'schlichtes T-Shirt',
    caricature: 'große Fliege am Hals, schlichtes Hemd',
    superhero: 'Umhang an den Schultern, ein einfacher Stern auf der Brust',
    football: 'Fußballtrikot mit V-Ausschnitt',
    astronaut: 'Raumanzug mit dickem rundem Halsring, ohne Helm',
    pirate: 'großer Piratenhut auf dem Kopf, offene Weste',
    chef: 'hohe bauschige Kochmütze mit Falten auf dem Kopf, Kochjacke',
    doctor: 'Arztkittel mit Kragen, Stethoskop um den Hals',
    firefighter: 'Feuerwehrhelm auf dem Kopf, Jacke mit einem Streifen',
    police: 'Polizeimütze auf dem Kopf, Hemd mit Krawatte',
    soldier: 'Barett auf dem Kopf, Uniformjacke mit Kragen',
    rockstar: 'große Sonnenbrille auf die Haare geschoben, offene Lederjacke',
    dj: 'große Kopfhörer auf dem Kopf, Kapuzenpulli',
    wedding: 'Männer im Smoking mit Fliege, Frauen im Brautkleid, auf dem Kopf ein Brautschleier, der über die Schultern fällt',
    christmas: 'Weihnachtsmütze mit Bommel auf dem Kopf, Pullover',
    halloween: 'Männer mit hohem Vampirkragen, Frauen mit großem spitzem Hexenhut auf dem Kopf',
    cowboy: 'großer Cowboyhut auf dem Kopf, Halstuch',
    knight: 'Ritterrüstung mit Halskragen und runden Schulterplatten, ohne Helm',
    royal: 'kleine Krone oben auf den Haaren, Umhang mit breitem Kragen',
    robot: 'Haarreif mit zwei Antennen auf dem Kopf, Roboterrüstung mit rundem Halsring und zwei Knöpfen, das Gesicht bleibt menschlich',
    manga: 'Schuluniform mit Blazer, Männer mit Krawatte, Frauen mit großer Schleife',
    comic: 'T-Shirt mit einem gezackten Blitz auf der Brust',
    surfer: 'Neoprenanzug mit Reißverschluss, Kette mit einem Haifischzahn',
    skier: 'Skibrille auf der Stirn, Skijacke mit hohem Kragen',
    pilot: 'Pilotenmütze auf dem Kopf, Hemd mit Krawatte',
    racer: 'Rennanzug mit Stehkragen und einem Streifen, ohne Helm',
    boxer: 'Tanktop, ein Boxhandschuh vor der Brust',
    dancer: 'Männer mit Hemd und Weste, Frauen im Kleid mit einer großen Blume im Haar',
    gardener: 'großer Strohhut auf dem Kopf, Latzhose',
    craftsman: 'Bauhelm auf dem Kopf, Latzhose',
    scientist: 'Schutzbrille auf der Stirn, Laborkittel',
    teacher: 'Männer mit Hemd und Pullover, Frauen mit Bluse',
    farmer: 'großer Strohhut auf dem Kopf, Latzhose',
    captain: 'Kapitänsmütze auf dem Kopf, Jacke mit zwei Knopfreihen',
    detective: 'Detektivhut auf dem Kopf, Trenchcoat mit breitem Kragen',
    angel: 'Heiligenschein als Ring über dem Kopf, zwei kleine Flügel hinter den Schultern',
    birthday: 'kleiner spitzer Partyhut auf dem Kopf, schlichtes Hemd',
    newyear: 'Zylinder auf dem Kopf, Männer mit Fliege, Frauen mit großer Halskette',
    carnival: 'kleiner Hut mit Blume auf dem Kopf, riesige Fliege und Rüschenkragen',
    oktoberfest: 'Männer mit Trachtenhut auf dem Kopf, Hemd und Hosenträgern, Frauen im Dirndl mit Blume im Haar',
    easter: 'Haarreif mit zwei langen Hasenohren auf dem Kopf, Hemd mit Schleife',
    valentine: 'Hemd oder Kleid mit einem großen Herz auf der Brust, zwei kleine Flügel hinter den Schultern',
    graduation: 'flacher viereckiger Doktorhut mit Quaste auf dem Kopf, Talar mit breitem Kragen',
    schoolstart: 'T-Shirt, zwei Träger vom Schulranzen über den Schultern',
    baby: 'Latzhose mit einem Teddy-Gesicht auf der Brust, kleine Schleife im Haar',
    bachelorette: 'kleines Krönchen auf den Haaren, breite leere Schärpe quer über der Brust',
    gala: 'Männer im Smoking mit Fliege, Frauen im Abendkleid mit großer Halskette',
    casino: 'Männer mit Hemd, Weste und Fliege, Frauen mit großen Ohrringen und Abendkleid',
    disco: 'Hemd mit riesigem spitzem Kragen, große Kette mit Anhänger',
    twenties: 'Männer mit Hut auf dem Kopf und Krawatte, Frauen mit Stirnband und Feder im Haar, Perlenkette',
    garden: 'Kappe auf dem Kopf, Grillschürze über T-Shirt',
    santa: 'Zipfelmütze mit Bommel auf dem Kopf, Mantel mit breitem Pelzrand',
    sleigh: 'Strickmütze auf dem Kopf, dicker langer Schal',
    elf: 'lange spitze Mütze mit Glöckchen auf dem Kopf, großer Zackenkragen',
    nurse: 'Kasack mit V-Ausschnitt, ein Stift in der Brusttasche',
    paramedic: 'Einsatzjacke mit hohem Kragen und zwei Leuchtstreifen',
    hairdresser: 'Hemd, Schürze mit Kamm und Schere in der Brusttasche',
    mechanic: 'Kappe auf dem Kopf, Overall mit Kragen und Reißverschluss',
    baker: 'flache Bäckermütze auf dem Kopf, Hemd mit Schürze',
    waiter: 'Hemd, Weste und Fliege',
    barista: 'Kappe auf dem Kopf, Schürze mit einer Kaffeetasse auf der Brust',
    artist: 'Baskenmütze auf dem Kopf, Malerkittel und Halstuch',
    photographer: 'Weste mit Taschen, eine Kamera am Gurt um den Hals',
    programmer: 'Kapuzenpulli, Kopfhörer um den Hals',
    office: 'Sakko, Männer mit Krawatte, Frauen mit Bluse',
    judge: 'Robe mit breitem weißem Kragen',
    vet: 'Arztkittel mit einer Pfote auf der Brust, Stethoskop um den Hals',
    electrician: 'Kappe auf dem Kopf, Latzhose mit einem Blitz auf der Brust',
    trucker: 'Kappe auf dem Kopf, Hemd und Weste',
    tennis: 'Stirnband, Poloshirt mit Kragen',
    basketball: 'ärmelloses Basketballtrikot, Stirnband',
    volleyball: 'kurzärmliges Trikot mit V-Ausschnitt, Stirnband',
    handball: 'Trikot mit rundem Ausschnitt',
    golf: 'Schirmmütze auf dem Kopf, Poloshirt mit Pullunder',
    cyclist: 'Radtrikot mit Reißverschluss, Sportbrille in die Haare geschoben',
    runner: 'Laufshirt mit leerer Startnummer, Medaille um den Hals',
    fitness: 'Sportshirt, Stirnband, Handtuch um den Hals',
    yoga: 'bequemes Shirt, Holzperlenkette',
    climber: 'Jacke, aufgerolltes Seil um die Schulter, zwei Rucksackträger',
    skater: 'verkehrt herum getragene Kappe auf dem Kopf, Kapuzenpulli',
    hockey: 'weites Trikot mit breiten Schulterpolstern',
    rider: 'Reitjacke mit hohem Kragen und Plastron',
    swimmer: 'T-Shirt, Schwimmbrille auf der Stirn',
    sailor: 'runde Matrosenmütze auf dem Kopf, Ringelshirt mit großem Matrosenkragen',
    wizard: 'großer spitzer Zauberhut mit Stern auf dem Kopf, Umhang',
    fairy: 'Blumenkranz auf den Haaren, große Schmetterlingsflügel hinter den Schultern',
    mermaid: 'kleine Muschelkrone auf den Haaren, Oberteil aus großen Schuppen',
    viking: 'runder Helm mit zwei kleinen Hörnern auf dem Kopf, Fellkragen',
    ninja: 'Stirnband mit langen Enden, Kampfanzug mit überkreuztem Kragen',
    musketeer: 'breiter Hut mit großer Feder auf dem Kopf, großer Spitzenkragen',
    gladiator: 'Lorbeerkranz auf den Haaren, Toga über einer Schulter',
    egypt: 'weißes Pharaonen-Kopftuch mit wenigen Linien auf dem Kopf, breiter Schmuckkragen',
    dragon: 'Lederweste mit Schulterplatten, ein kleiner Drache sitzt auf der Schulter',
    explorer: 'breiter Tropenhut auf dem Kopf, Hemd mit zwei Brusttaschen, Fernglas um den Hals',
    adventurer: 'Schlapphut auf dem Kopf, Lederjacke, Riemen der Umhängetasche',
    agent: 'Männer im Smoking mit Fliege, Frauen im Abendkleid, Sonnenbrille in die Haare geschoben',
    magician: 'hoher Zylinder auf dem Kopf, Umhang mit hohem Kragen und Fliege',
    diver: 'Taucherbrille auf der Stirn, Tauchanzug mit hohem Kragen',
    balloon: 'Fliegerjacke mit Fellkragen, langes Halstuch',
    biker: 'Tuch um die Stirn, Lederjacke mit breitem Kragen',
    camping: 'Strickmütze auf dem Kopf, dicke Jacke, zwei Rucksackträger',
    beach: 'Hawaiihemd mit großen Blüten, Blumenkette um den Hals, Sonnenbrille in die Haare geschoben',
    animal: 'Haarreif mit zwei runden Bärenohren auf dem Kopf, weicher Bärenanzug',
  };
  // Eigenes Thema für „Schnell“: Ausschnitt, Szene und Hintergrund weglassen, hier sind nur Kopf und Schultern zu sehen. Nur die festen Sätze aus dem
  // Dashboard (event.js DRAW_BODY, DRAW_BG, autoText, Szene) fallen weg – der eigene Text des Betreibers bleibt immer ganz (Prüfung 24.12.2026)
  const NOT_BUST = new RegExp('(^|\\s)(' + ['Zeige nur die Köpfe mit Haaren und Hals', 'Zeige die Personen als Brustbild', 'Zeige die Personen als halbe Figur bis zur Hüfte', 'Zeige die Personen als Porträt bis zur Brust', 'Zeige die Personen in ganzer Figur mit stark vergrößerten Köpfen auf kleinem Körper',
    'Zeige die Personen in ganzer Figur von Kopf bis Fuß', 'Szene: [^.]*', 'Zeichne einen ausführlichen Hintergrund passend zum Thema', 'Nur ein schlichter, angedeuteter Hintergrund mit wenigen Linien', 'Kein Hintergrund, nur die Personen',
    'Dahinter ein schlichter Hintergrund passend zum Thema, nur wenige große Umrisse', 'Die Kleidung passt zur Figur'].join('|') + ')\\.(?=\\s|$)', 'g');
  const bustText = text => { const t = nurKostuem(text).replace(NOT_BUST, '').replace(NOT_BUST, '').trim(); return t && !/[.!?]$/.test(t) ? t + '.' : t; };
  // Haare nur als eine Linie: Die kurzen Haarstriche kosteten den Arm die meiste Zeit (Stift heben), gemessen 24.12.2026 rund 65 statt 104 s bei gleichem Tempo.
  // id = Thema aus der Bibliothek oder Beschreibung eines eigenen Themas (custom). whole: Die KI bekommt das Foto selbst statt der Vorlage (kein Gesicht
  // erkannt, große Gruppe oder „Kleidung vom Foto“)
  function bustPrompt(id, n = 0, custom = false, whole = false, logo = false, look = '') { // logo: Brust frei lassen
    if (STYLE[look]) return styled(look, { bust: true, n, whole, text: custom ? bustText(id) : '', wear: custom || id === 'classic' ? '' : BUST[id] || BUST.classic, keep: /Übernimm die Kleidung/.test(custom ? id : ''), extra: logo ? 'Die Brust bleibt ganz leer und weiß' : '' });
    const t = custom ? bustText(id) : '', wear = /Übernimm die Kleidung/.test(t) ? ' Das Oberteil bleibt wie auf dem Foto, dazu höchstens eine passende Kopfbedeckung' : ' Jede Person ist dazu verkleidet, gut erkennbar an Kopfbedeckung (falls genannt) und Oberteil';
    const make = x => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: einfache, lustige Karikatur mit dickem Filzstift, so wenige Linien wie möglich. '
      + (custom ? (x ? 'Thema: ' + x + wear + '; Gesicht frei, keine Maske, keine Beine, keine Szene. ' : '') : 'Jede Person ist verkleidet: ' + (BUST[id] || BUST.classic) + '. ')
      + (whole ? 'Alle Personen vom Foto, nur Köpfe und Schultern, sehr groß, Reihenfolge wie auf dem Foto; darunter ' : 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauen Schultern. Zeichne alles neu, auch Gesichter und Haare, kein Foto bleibt übrig, das Grau verschwindet. ' + (n > 1 ? 'Alle ' + n + ' Köpfe' : 'Der Kopf') + ' am selben Platz in derselben Größe, darunter ')
      + 'der Oberkörper mit nur wenigen großen Linien' + (logo ? ', Brust ganz leer und weiß' : '') + '. Haarlänge wie auf dem Foto. Am wichtigsten: Jede Person ist sofort wiedererkennbar – Kopf- und Gesichtsform, Frisur, offene Augen mit Pupillen, Brauen, Nase, Mund, Miene wie auf dem Foto; niemanden dazuerfinden. '
      + 'Haare: nur EINE glatte Umrisslinie wie ein Scherenschnitt, innen völlig leer und weiß, keine Locken, keine Strähnen; Dreitagebart weglassen, Kinn und Wangen glatt; wer aber einen dichten Vollbart über dem Kinn hat, behält ihn, innen weiß. Nur dicke, glatte, durchgehende schwarze Konturen, keine Farben, Punkte, Schraffur, Grautöne oder Flächen, kein Hintergrund, kein Text, weißer Rand.';
    // Lange eigene Beschreibung: erst die festen Sätze Schritt für Schritt kürzen, zuletzt das Ende der Beschreibung (vorher blieben ihr nur rund 45 Zeichen)
    const K = [[' Haarlänge wie auf dem Foto.', ''], ['Zeichne alles neu, auch Gesichter und Haare, kein Foto bleibt übrig, das Grau verschwindet', 'Zeichne alles neu, kein Foto und kein Grau bleibt übrig'], [', gut erkennbar an Kopfbedeckung (falls genannt) und Oberteil', ''], [' wie ein Scherenschnitt, innen völlig leer und weiß, keine Locken, keine Strähnen', ', innen weiß, keine Strähnen'],
      ['einfache, lustige Karikatur', 'lustige Karikatur'], [' am selben Platz in derselben Größe', ' am selben Platz'], ['Am wichtigsten: Jede Person ist sofort wiedererkennbar – Kopf-', 'Jede Person ist sofort wiedererkennbar: Kopf-'], ['Nur dicke, glatte, durchgehende schwarze Konturen, keine Farben, Punkte,', 'Nur dicke, glatte schwarze Konturen, keine Farben,']];
    let full = make(t), i = 0; const kurz = p => K.slice(0, i).reduce((x, [von, zu]) => x.replace(von, zu), p); while (full.length > 1199 && i < K.length) { i++; full = kurz(make(t)); }
    return full.length <= 1199 ? full : kurz(make(kappe(t, 1199 - (full.length - t.length))));
  }

  // Mit Produkt (robot-product.js): das Produkt ist in der Vorlage schon an seinem Platz gezeichnet. Kürzere Sätze, damit auch die längste Kleidung
  // unter 1200 Zeichen bleibt; „kein weiterer Text“ statt „kein Text“, sonst fehlte die Aufschrift (geprüft 23.12.2026)
  // logo: Das echte Logo setzt die Fotobox danach selbst auf die Brust (RobotProduct.emblem) – die KI zeichnete es nach und verfälschte es (24.12.2026)
  const CHEST = 'Die Brust jeder Person bleibt eine große, leere, weiße Fläche: schlichtes Oberteil von vorn ohne Reißverschluss, Muster oder Schrift, Arme seitlich, nichts vor der Brust';
  const HOLD = {
    hand: 'Jede Person hält das gezeichnete Produkt fest in der Hand',
    head: 'Jede Person trägt die gezeichnete Kopfbedeckung passend auf dem Kopf',
    body: 'Jede Person trägt genau das gezeichnete Kleidungsstück am Oberkörper',
    car: 'Alle sitzen IN dem gezeichneten Fahrzeug, nur Kopf, Schultern und Arme sind zu sehen, keine Beine',
  };
  // n = Zahl der Personen (bei dreien fehlte sonst manchmal jemand), text = Aufschrift (sonst erfindet die KI auf kleinen Produkten einen Namen),
  // text = false: Der Name wäre auf diesem Blatt zu klein für den Stift, das Produkt bleibt ohne Schrift
  function promptWith(id, place, n = 0, text = '', bg = true, style = '') {
    const car = place === 'car', t = String(text || '').replace(/[„“”"\n]/g, ' ').trim().slice(0, 24), look = place === 'logo' ? (LOOK[id] || LOOK.classic).replace(' und einfachem Stern auf der Brust', '').replace('Pullover mit Stern', 'Pullover').replace(' und Reißverschluss', '') : LOOK[id] || LOOK.classic;
    if (STYLE[style]) return styled(style, { n, wear: look, car, scene: bg ? SCENE[id] || SCENE.classic : '', words: place !== 'logo' && text !== false, extra: place === 'logo' ? 'Die Brust jeder Person bleibt eine große, leere, weiße Fläche, Arme seitlich, nichts davor' : (HOLD[place] || HOLD.hand) + ', gleiche Form und Größe, ' + (text === false ? 'ganz ohne Schrift' : t ? 'Aufschrift genau „' + t + '“' : 'gleiche Aufschrift') });
    const make = (frau, nachbar, stift = 1) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: lustige Karikatur' + (stift ? ' mit dickem Filzstift' : '') + '. Jede Person ist verkleidet: ' + look + '. '
      + 'Das Bild ist eine Vorlage: ' + (n > 1 ? 'genau ' + n + ' ' : '') + 'fotografierte Köpfe ' + (car ? 'über einem Fahrzeug' : 'auf hellgrauen Körper-Schablonen') + '. Zeichne ' + (n > 1 ? 'alle ' + n + ' Personen' : 'alles') + ' neu, auch Gesichter und Haare, kein Foto bleibt übrig. '
      + 'Sehr wichtig: ' + (place === 'logo' ? CHEST + '. ' : (HOLD[place] || HOLD.hand) + ', gleiche Form und Größe, ' + (text === false ? 'Produkt ganz ohne Schrift. ' : t ? 'Aufschrift genau „' + t + '“. ' : 'gleiche Aufschrift. '))
      + (car ? 'Großer Kopf am selben Platz, kurzer Hals, kleine Schultern. ' : 'Jede Person wird eine ganze Figur: großer Kopf am selben Platz, kurzer Hals, kleiner Körper mit Beinen und Schuhen wie die Schablone; ihr Grau verschwindet. ') + (frau && !car ? 'Frauen mit weiblicher Figur. ' : '')
      + 'Haarlänge wie auf dem Foto. Jede Person ist sofort wiedererkennbar – Kopf- und Gesichtsform, Frisur, Augen, Brauen, Nase, Mund, Miene wie auf dem Foto; niemanden dazuerfinden' + (nachbar ? ', angeschnittene Nachbarn weglassen' : '') + '. '
      + (bg ? 'Dahinter schlicht, wenige große Umrisse: ' + (SCENE[id] || SCENE.classic) + '. ' : '')
      + 'Haare und Vollbart innen weiß, nur als Umriss; Dreitagebart weglassen. Nur dicke, glatte schwarze Konturen, keine Schraffur, Grautöne oder Flächen, ' + (bg ? '' : 'kein Hintergrund, ') + 'kein weiterer Text, weißer Rand, nichts angeschnitten.';
    const p = [make(1, 1), make(1, 0), make(0, 0)].find(x => x.length <= 1195) || make(0, 0, 0);
    return place === 'logo' && p.length > 1195 ? p.replace(CHEST, 'Die Brust jeder Person bleibt eine große, leere, weiße Fläche, nichts davor') : p;
  }

  // Körper-Schablone unter dem Kopf (Hals, Rumpf, Arme, Beine, Schuhe): Ohne sie hörte die Figur manchmal an der Hüfte auf (geprüft 23.12.2026).
  // So hell, dass der Arm ein stehengebliebenes Stück nicht zeichnet (und photoLeft es nicht als Foto zählt).
  function puppet(g, x, chin, hF, h, wide = false) { // wide: breite Brust, Platz für ein Logo
    const L = (w, ...p) => { g.lineWidth = w * hF; g.beginPath(); g.moveTo(x + p[0] * hF, chin + p[1] * h); for (let i = 2; i < p.length; i += 2) g.lineTo(x + p[i] * hF, chin + p[i + 1] * h); g.stroke(); };
    g.save(); g.strokeStyle = '#e2e2e2'; g.lineCap = g.lineJoin = 'round';
    L(.2, 0, -.1, 0, .12); if (wide) for (const s of [-1, 1]) L(.46, s * .14, .24, s * .1, .48); L(.46, 0, .24, 0, .48); // Hals, Rumpf
    for (const s of [-1, 1]) { { const o = wide ? s * .16 : 0; L(.14, s * .2 + o, .17, s * .42 + o, .36, s * .44 + o, .52); } L(.2, s * .13, .5, s * .15, .92); L(.13, s * .15, .95, s * .32, .95); } // Arm, Bein, Schuh
    g.restore();
  }

  // Einen Kopf weich aus dem Foto ausschneiden (schwarz-weiß, Gesicht hF Pixel groß, in der Mitte): neben anderen Köpfen schmaler, unter dem Mund enger
  // (kein Kragen, kein Hals aus dem Foto)
  // wide = so weit darf der Ausschnitt links und rechts höchstens reichen (in Gesichtsgrößen); core: nur das Gesicht selbst
  function head(src, f, around, hF, wide = [1, 1], core = false) {
    const D = Math.ceil(hF * 2.6), m = D / 2, F = Math.max(f.w, f.h), cx = f.x + f.w / 2, cy = f.y + f.h / 2, z = hF / F, N = (around || []).map(o => ({ x: o.x + o.w / 2, y: o.y + o.h / 2, F: Math.max(o.w, o.h) }));
    const t = canvas(D, D), x = t.getContext('2d', { willReadFrequently: true });
    x.filter = 'grayscale(1)'; x.drawImage(src, m - cx * z, m - cy * z, (src.naturalWidth || src.width) * z, (src.naturalHeight || src.height) * z);
    const side = s => Math.min(1, 1.2 * Math.min(9, ...N.filter(o => (o.x - cx) * s > F * .15).map(o => Math.hypot(o.x - cx, o.y - cy) / (F + o.F)))) * hF;
    const a = core ? hF * .58 : Math.min(side(-1), wide[0] * hF), b = core ? hF * .58 : Math.min(side(1), wide[1] * hF), d = x.getImageData(0, 0, D, D), p = d.data;
    for (let y = 0; y < D; y++) for (let c = 0; c < D; c++) {
      const dy = (y - m) / hF, eng = dy > .15 ? 1 - Math.min(1, (dy - .15) / .5) * .38 : 1, v = Math.hypot((c - m) / ((c < m ? a : b) * eng), dy / (dy < 0 && !core ? 1.25 : .66));
      p[(y * D + c) * 4 + 3] = Math.round(p[(y * D + c) * 4 + 3] * Math.max(0, Math.min(1, (1 - v) / .1)));
    }
    x.putImageData(d, 0, 0); return t;
  }
  // Vorlage für „Schnell“: Köpfe groß, darunter hellgraue Schultern bis zum unteren Rand. row = alle nebeneinander (unten ist Platz für ein Produkt);
  // sonst stehen drei und vier Personen auf einem hochkanten Blatt in zwei Reihen, die vordere verdeckt die Schultern der hinteren
  function bust(src, faces, aspect = 2 / 3, around = faces, row = false) {
    const n = faces.length; if (!n) return null;
    const H = aspect < 1 ? 1280 : Math.round(1280 / aspect), W = Math.round(H * aspect), out = canvas(W, H), g = out.getContext('2d'), two = n > 2 && aspect < 1 && !row;
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    // Platz je Gesicht (Mitte, 0…1); hinten zuerst zeichnen
    const pos = two ? (n === 3 ? [[.26, .25], [.5, .62], [.74, .25]] : [[.26, .22], [.27, .62], [.73, .62], [.74, .22]]) : faces.map((f, i) => [n === 1 ? .5 : .5 + (i - (n - 1) / 2) * Math.min(1 / n * .94, H * .62 / W), .4 + (i % 2) * .03]);
    // Nebeneinander: Standen die Gäste mit Abstand, bringt jeder Ausschnitt mehr Haare und Hintergrund mit – dann werden die Köpfe etwas kleiner, damit sie
    // sich nicht verdecken (Prüfung 24.12.2026; das Testpaar steht Wange an Wange und zeigte das nicht)
    const mid = f => [f.x + f.w / 2, f.y + f.h / 2], step = n > 1 ? (pos[1][0] - pos[0][0]) * W : 0, gap = (a, b) => Math.hypot(mid(a)[0] - mid(b)[0], mid(a)[1] - mid(b)[1]) / (Math.max(a.w, a.h) + Math.max(b.w, b.h));
    const wide = two || n < 2 ? 1 : Math.min(.85, Math.max(...faces.slice(1).map((f, i) => 1.2 * gap(faces[i], f))));
    const hF = two ? Math.min(W * .4, H * .25) : Math.min(W * (n === 1 ? .55 : .9 / n), H * .37, n > 1 ? step / (.4 + wide) : W), order = faces.map((f, i) => i).sort((a, b) => pos[a][1] - pos[b][1]), m = Math.ceil(hF * 2.6) / 2;
    const cap = i => two ? [.85, .85] : [i ? .85 : 1, i < n - 1 ? .85 : 1];
    for (const i of order) {
      const X = pos[i][0] * W, Y = pos[i][1] * H, k = Y + hF * .5, u = two && pos[i][1] < .5 ? k + hF * .75 : H * .985; // Kinn, Unterkante (hintere Reihe: nur Schultern)
      g.fillStyle = g.strokeStyle = '#e2e2e2'; g.lineCap = 'round'; g.lineWidth = hF * .3; g.beginPath(); g.moveTo(X, k - hF * .1); g.lineTo(X, k + hF * .25); g.stroke();
      g.beginPath(); g.moveTo(X - hF * .3, k + hF * .22); g.quadraticCurveTo(X - hF * .78, k + hF * .3, X - hF * .8, u); g.lineTo(X + hF * .8, u); g.quadraticCurveTo(X + hF * .78, k + hF * .3, X + hF * .3, k + hF * .22); g.closePath(); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = hF * .05; g.stroke(); // weißer Rand: Aneinanderstoßende Schultern blieben sonst als graue Fläche stehen (geprüft 24.12.2026)
      g.drawImage(head(src, faces[i], around, hF, cap(i)), X - m, Y - m);
    }
    for (const i of order) g.drawImage(head(src, faces[i], around, hF, [1, 1], true), pos[i][0] * W - m, pos[i][1] * H - m); // Gesichter zuletzt noch einmal: Kein Nachbar verdeckt eines
    out.spots = faces.map((f, i) => ({ x: pos[i][0], y: pos[i][1], rx: hF * .5 / W, ry: hF * .5 / H }));
    return out;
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
    const hat = product?.place === 'head' ? .35 : 0, hF = Math.min(cw * .53, ch * .94 / ((1 + UP) * (1 + BODY) + hat)), headH = hF * (1 + UP), top = Math.max(H * .015, (ch - headH * (1 + BODY) - hat * hF) / 2) + hat * hF, m = Math.ceil(hF * 2.6) / 2;
    const step = Math.min(cw, hF * 2.1), px = i => W / 2 + (i % cols - (cols - 1) / 2) * step; // auf breiten Blättern nicht weit auseinander
    if (product?.place !== 'car') faces.forEach((f, i) => puppet(g, px(i), Math.floor(i / cols) * ch + top + headH, hF, headH * BODY, product?.place === 'logo'));
    faces.forEach((f, i) => {
      const X = px(i), chin = Math.floor(i / cols) * ch + top + headH; g.drawImage(head(src, f, around, hF), X - m, chin - hF * .5 - m);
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

  // „In Bewegung“ (Betreiber 25.12.2026, Vergleich mit dem Vorbild: „möchte, dass du es so machst“): Die stehende Körper-Schablone (puppet) machte die Figuren
  // steif und die Köpfe klein. Hier sind die Köpfe rund 1,5-mal so groß und versetzt, darunter ist nur Hals und ein kurzer schräger Rumpf in Hellgrau: Arme und
  // Beine zeichnet die KI passend zur Handlung. Ganz ohne Rumpf malte sie kleine Extra-Männchen unter die Köpfe (geprüft 25.12.2026).
  // Die Köpfe werden nie gedreht: Kopfhaltung und Gesichtsausdruck kommen vom Foto („soll so übernommen werden, wie der Gast vor der Kamera steht“).
  // Nur für „Klassisch“ ohne Produkt; Zeichenstile und Produkte brauchen die Schablone (montage).
  // half: „Halber Körper“ (eigenes Thema, Betreiber 25.12.2026) – größere Köpfe, Oberkörper mit Armen bis zur Hüfte
  const isHalf = text => /als halbe Figur bis zur Hüfte/.test(String(text || ''));
  const HALF = /Zeige die Personen als halbe Figur bis zur Hüfte\. ?/g;
  function frei(src, faces, aspect = 2 / 3, around = faces, half = false, prod = null) { // prod: { img, place } = Produkt eines eigenen Themas, fertig als Strichzeichnung
    const n = faces.length; if (!n) return null; const neben = !!prod?.img && !['hand', 'frei'].includes(prod.place) && n === 1; // allein: hohes Produkt oder Figur daneben, sonst vorne in der Mitte
    const H = aspect < 1 ? 1280 : Math.round(1280 / aspect), W = Math.round(H * aspect), rows = n === 4 && aspect < 1 ? 2 : 1, cols = n / rows, ch = H / rows, out = canvas(W, H), g = out.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    const cell = W * (n === 2 && aspect < 1 ? .86 : .9) / cols, tief = n === 3 && aspect < 1, hF = cols === 1 ? Math.min(W * (half ? .56 : .46), ch * (half ? .4 : .3)) : Math.min(cell / (tief ? 1.12 : half ? 1.3 : 1.42), ch * (half ? .34 : .27)), step = Math.min(cell, hF * 1.7), m = Math.ceil(hF * 2.6) / 2;
    const pos = faces.map((f, i) => { const c = i % cols; return [W * (neben ? .36 : .5) + (c - (cols - 1) / 2) * step, (Math.floor(i / cols) + (cols === 1 ? half ? .42 : .38 : tief ? (half ? c === 1 ? .65 : .4 : c === 1 ? .52 : .27) : (c % 2 ? .42 : .36) + (half && rows === 1 ? .1 : 0))) * ch, cols === 1 ? -1 : Math.sign(c - (cols - 1) / 2)]; });
    // Rumpf mit breiten Schultern direkt unter dem Kinn und zwei Armansätzen, leicht schräg. Vorher war er oben rund an einem dünnen Hals: Das sah aus wie
    // ein eigenes Männchen, und bei Helm oder Fliegerbrille bekam es in jedem dritten Bild einen zweiten Kopf (40 Bilder, 25.12.2026)
    g.strokeStyle = g.fillStyle = '#d2d2d2'; g.lineCap = g.lineJoin = 'round';
    for (const [x, y, s] of pos) { const q = s || 1, P = (a, b) => [x + a * q * hF, y + b * hF], line = (w, ...q2) => { g.lineWidth = w * hF; g.beginPath(); q2.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(...p))); g.stroke(); };
      const tiefer = half ? Math.min(tief ? 3.6 : 2.1, (Math.ceil(y / ch) * ch - y) / hF + .1) : 0; // halber Körper: Rumpf bis zum unteren Rand, sonst hörte er zerrissen in der Luft auf
      g.lineWidth = .12 * hF; g.beginPath(); (half ? [[-.42, .58], [.42, .54], [.38, tiefer], [-.34, tiefer]] : [[-.36, .56], [.36, .5], [.36, 1.18], [-.02, 1.24]]).forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...P(...p))); g.closePath(); g.fill(); g.stroke();
      line(.17, [-.34, .6], [-.62, .84]); line(.17, [.34, .56], [.64, .5]); }
    // Standen die Gäste mit Abstand, bringt der Ausschnitt mehr Hintergrund mit und verdeckte die Haare daneben: so breit, dass der Nachbar .62 Platz behält
    const frei1 = (i, s) => Math.min(1, ...pos.filter((p, j) => j !== i && (p[0] - pos[i][0]) * s > 1).map(p => Math.max(.62, Math.hypot(p[0] - pos[i][0], p[1] - pos[i][1]) / hF - .62)));
    faces.forEach((f, i) => g.drawImage(head(src, f, around, hF, [frei1(i, -1), frei1(i, 1)]), pos[i][0] - m, pos[i][1] - m)); // Köpfe aufhellen gegen schwarz ausgemalte Haare half nicht (verglichen 25.12.2026)
    out.spots = pos.map(([x, y]) => ({ x: x / W, y: y / H, rx: hF * .5 / W, ry: hF * .5 / H }));
    // Produkt so groß wie möglich, damit der Name auf dem Blatt zu lesen ist, aber nie über einem Gesicht. Zwei Reihen (vier Personen hochkant): kein Platz (out.prod fehlt)
    if (prod?.img && rows === 1) {
      const P = prod.img, chin = Math.max(...pos.map(p => p[1])) + hF * .64, li = Math.max(W * .5, pos[0][0] + hF * .52), b = neben ? { x: (li + W * .98) / 2, y: H * .64, w: W * .98 - li, h: H * .62 } : { x: W / 2, y: (chin + H * .97) / 2, w: W * (n === 1 && aspect < 1 ? .88 : .8), h: Math.min(H * .4, H * .97 - chin) };
      const k = Math.min(b.w / P.width, b.h / P.height), pw = P.width * k, ph = P.height * k; g.drawImage(G.RobotProduct ? G.RobotProduct.sized(P, pw, ph) : P, b.x - pw / 2, b.y - ph / 2, pw, ph); out.prod = { x: (b.x - pw / 2) / W, y: (b.y - ph / 2) / H, w: pw / W, h: ph / H };
    }
    return out;
  }
  // Text dazu. o: id (fertiges Thema) oder text (eigenes Thema, EventWS.drawPrompt); n Personen; bg = schlichter Hintergrund. Nie über 1199 Zeichen: Erst
  // fallen Nebensachen weg (v = 9 … 0, nur so viele wie nötig), zuletzt das Ende der eigenen Beschreibung. „Genau n Köpfe“ bleibt immer: ohne kamen kleine Extra-Männchen dazu
  // „Roboterkörper“ brachte manchmal kleine Roboter mit eigenem Kopf unter die Gäste, „Lederjacke“ wurde schwarz ausgemalt (25.12.2026)
  const WEAR = {
    robot: 'Verkleidung aus Blech: runde Blechtonne mit zwei Knöpfen als Oberteil, Ärmel und Hosenbeine aus Blechringen, Haarreif mit kleiner Antenne',
    rockstar: 'offene weiße Jacke mit Kragen und Reißverschluss, enge weiße Hose, spielt E-Gitarre',
  };
  const wear = id => WEAR[id] || (LOOK[id] || LOOK.classic).replace(/Piratenhut auf dem Kopf/, 'Piratenhut, seine Krempe verdeckt Stirn und Haare').replace(/([Hh]ut|Hexenhut) auf dem Kopf/, '$1 tief in die Stirn gezogen'); // sonst schwebte der Hut hinter dem Kopf
  // Kein zweiter kleiner Kopf: Nennt das Thema etwas für den Kopf, setzte die KI es sonst auf ein kleines Extra-Männchen darunter (25.12.2026)
  const AUF = /\p{L}*(?:helm|hut|hüte|mütze|kappe|brille|krone|haube|zylinder|kapuze|turban|maske|haarreif|heiligenschein|geweih|ohren|schleier|kranz|stirnband|kopftuch|kopfhörer)(?:e?n|e|s)?(?!\p{L})/giu;
  // „ohne Helm“, „der Helm unter dem Arm“, „Kopfhörer um den Hals“ gehören nicht auf den Kopf (Ritter, Astronaut, Rennfahrer; Prüfung 25.12.2026)
  const NICHT_AUF = /(?<!\p{L})(?:ohne|kein(?:e[nmrs]?)?)\s[^,.]*|[^,.]{0,40}(?:unter (?:dem|den) Arm|um den Hals)[^,.]*/giu;
  const kopfSatz = (n, text, v = 1) => { const w = [...new Set((String(text || '').replace(NICHT_AUF, '').match(AUF) || []).filter(x => !/^(?:\p{L}*bohren|wilhelm|baumkronen?|motorhauben?)$/iu.test(x)).map(x => x[0].toUpperCase() + x.slice(1)))].slice(0, v ? 2 : 1).join(' und ');
    return (n ? 'Genau ' + n + (n > 1 ? ' Köpfe' : ' Kopf') + ' im Bild' : 'Keine weiteren Menschen') + (w ? ': ' + w + ' auf den riesigen Kopf, darunter gleich der Hals' : '') + ', am Körper kein zweiter Kopf' + (n && v ? ', keine weiteren Menschen' : '') + '. '; };
  // Eigenes Thema mit Produkt: Die KI übernimmt die fertige Strichzeichnung aus der Vorlage (frei) und legt die Hände darum. Sonst verbietet der Text jede Schrift
  const PROD = { hand: 'Vorne ist ihr Produkt schon fertig gezeichnet: genau so übernehmen, gleich groß, Schrift Buchstabe für Buchstabe; sie halten es mit den Händen.', side: 'Daneben ist ihr Produkt schon fertig gezeichnet: genau so übernehmen, gleich groß, Schrift Buchstabe für Buchstabe; sie halten es fest.', frei: 'Vorne ist ihr Produkt schon fertig gezeichnet: genau so übernehmen, gleich groß, Schrift Buchstabe für Buchstabe.' /* was sie damit tun, steht im Thema: darauf reiten, darin fliegen */, figur: 'Die Figur daneben ist schon fertig gezeichnet: genau so übernehmen, gleich groß; sie legen den Arm um sie.' };
  function freiText(o, n = 0, bg = true, look = '') {
    if (o.prod) { // Produktsatz zählt zum Thema
      let hg = bg; const satz = ' ' + (n > 1 ? (PROD[o.prod] || PROD.hand).replace('Daneben ist', 'Vorne ist').replace('Die Figur daneben', 'Die Figur vorne') : PROD[o.prod] || PROD.hand) /* ab zwei Personen steht es vorne in der Mitte (frei) */, ganz = p => p.length <= 1199 && p.includes(satz.trim());
      const um = (t, w, max) => freiText({ text: t + satz, max }, n, hg, look).replace(/kein Text(, keine Logos)?/, w), neu = (t, w) => { const q = um(t, w); return q.length > 1199 ? um(t, w, 1208 - w.length) : q; }; // „kein Text“ hat 9 Zeichen
      // Ohne Verbot zeichnet die KI gern das Zeichen einer Sportmarke auf die Schuhe (28.12.2026): die längste Fassung, die passt, ohne dass vom Thema etwas wegfällt
      let t = String(o.text || '').trim(), p = ''; const W = ['Schrift und Logos nur auf dem Produkt, nie auf Kleidung und Schuhen', 'Schrift, Logos nur auf dem Produkt', 'Schrift nur auf dem Produkt'];
      for (hg of bg ? [true, false] : [false]) for (const w of W) if (ganz(p = neu(t, w))) return p; // eher fällt der automatische Hintergrund weg als die Handlung
      while (!ganz(p) && t.length > 40) p = neu(t = t.slice(0, -20).replace(/\S*$/, '').replace(/[\s,.;:]+$/, '') + '.', W[2]); return p;
    }
    const own = o.text !== undefined; const half = own && isHalf(o.text), body = half ? n > 2 ? 'Oberkörper mit Armen, an der Hüfte sauber mit einer Linie geschlossen, keine Beine' /* zwei Reihen: Nur die untere reicht bis zum Rand, sonst hingen die Linien lose in der Luft */ : 'Oberkörper mit Armen, den der untere Blattrand an der Hüfte abschneidet, keine Beine' : 'Körper mit Armen, Beinen und Schuhen'; let t = own ? nurKostuem(o.text).replace(HALF, '').replace(/Zeige die Personen in ganzer Figur[^.]*\. ?/, '').replace(/Die Kleidung passt zur Figur\. ?/, '').replace(/Zeichne eine witzige Karikatur mit liebevoll übertriebenen Gesichtszügen\. ?/, '').trim() : ''; if (t && !/[.!?]$/.test(t)) t += '.';
    if (STYLE[look]) return styledFrei(look, { max: o.max, n, body, half, leer: !bg && !/hintergrund|Szene:/i.test(t), text: t, wear: own ? '' : wear(o.id), scene: !bg ? '' : own ? (/hintergrund|Szene:/i.test(t) ? '' : 'passend zum Thema') : SCENE[o.id] || SCENE.classic });
    const back = own ? (/hintergrund/i.test(t) ? '' : /Szene:/.test(t) ? 'Hintergrund schlicht: wenige große Umrisse. ' : bg ? 'Dahinter schlicht, wenige große Umrisse passend zum Thema. ' : 'Kein Hintergrund. ') : bg ? 'Dahinter schlicht, wenige große Umrisse: ' + (SCENE[o.id] || SCENE.classic) + '. ' : 'Kein Hintergrund. ';
    const make = (x, v) => 'Wandle das Foto in eine saubere schwarze Strichzeichnung um: lustige Karikatur mit dickem Filzstift' + (v > 8 ? ' wie im Malbuch' : '') + '. '
      + (own ? (x ? 'Thema: ' + x + ' ' : '') + (v > 2 ? 'Jede Person trägt ein deutliches Kostüm dazu, Gesicht frei. ' : '') + (n > 1 ? 'Alle ' + n + ' sind' : 'Die Person ist') + ' mitten in der Handlung' + (v > 1 ? half ? ', die Arme machen mit' : ', Arme und Beine machen mit' : '') + '. '
        : 'Jede Person ist komplett verkleidet: ' + wear(o.id) + '. ' + (v > 1 ? 'Lebendige Haltung, Arme und Beine machen mit. ' : ''))
      + 'Das Bild ist eine Vorlage: fotografierte Köpfe auf hellgrauem Rumpf. Zeichne alles neu, ' + (v > 1 ? 'kein Foto und ' : '') + 'kein Grau bleibt übrig. '
      + 'Aus jedem Kopf und seinem Rumpf wird EINE Figur: riesiger Kopf am selben Platz' + (v > 6 ? ' in derselben Größe' : '') + ', daran ein kleiner ' + body + '. ' + kopfSatz(n, own ? t : wear(o.id), v > 0 ? 1 : 0)
      + 'Jede Person ist sofort wiedererkennbar: ' + (v > 4 ? 'Kopfform, Frisur, Augen, Brauen, Nase ' : 'Gesicht und Frisur ') + 'wie auf dem Foto. ' + (v > 5 ? 'Mund, Blick, Ausdruck genau vom Foto: ernst bleibt ernst, geschlossener Mund bleibt zu. ' : 'Mund und Ausdruck genau vom Foto, ernst bleibt ernst. ')
      + back + (v > 0 ? 'Haare' + (v > 1 ? ' und Kleidung' : '') + ' innen weiß' + (v > 7 ? ', Haare mit wenigen langen Linien' : '') + '. ' + BART : BART0) + '. ' + 'Nur dicke, glatte schwarze Konturen, keine Farben, Schraffur, Grautöne oder Flächen, kein Text' + (v > 4 ? ', keine Logos' : '') + (half ? '.' : ', weißer Rand, nichts angeschnitten.');
    return [9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map(v => make(t, v)).find(p => p.length <= (o.max || 1199)) || make(kappe(t, 1199 - (make(t, 0).length - t.length)), 0);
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

  G.MiniFigur = { frei, isHalf, ohneHinten, freiText, nurKostuem, quickText, LOOK, SCENE, STYLE, wholePrompt, behind, prompt, headsOnly, own, BUST, bust, bustText, bustPrompt, promptWith, allFaces, pickFaces, montage, photoLeft, someoneMissing, faceAt, greyArea, MAX, CHEST };
})(typeof window !== 'undefined' ? window : globalThis);
