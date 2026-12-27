// Hilfe-Suche (Fotobox und Dashboard – die Datei ist in app-desktop/app und dashboard gleich): Stichwort eintippen → kurze
// Erklärung, wie man es einstellt, wo es steht und ein Knopf, der direkt dorthin springt. Tippfehler und Wörter ohne
// Umlaute werden auch gefunden („standart animation“, „orginal bilder“, „grosse“).
// Eintrag: t = Titel, k = Stichwörter (ohne Umlaute, mit _ verbunden – damit sie nicht übersetzt werden), x = Erklärung,
//   a = Ziel in der Fotobox: 'seite[:unterseite[:bereich]][#element]' oder '@aktion' (Startmenü), '' = nur im Dashboard
//   d = Ziel im Dashboard: 'seite[#einstellung]' im Ereignis oder 'tab:reiter' (Hauptseite), '' = nur an der Fotobox
(function (G) {
  const TOPICS = [
    { t: 'Foto-Aufgaben für Gäste', k: 'foto_aufgaben_aufgabe_fotospiele_fotospiel_spiel_spiele_challenge_hochzeitsspiel_hochzeit_gaeste_aufgabenliste_posen',
      x: 'Vor dem Foto zeigt die Fotobox eine zufällige Aufgabe, zum Beispiel „Mache ein Foto mit der Braut.“. Im Dashboard schaltest du sie unter Gäste → Foto-Aufgaben ein, wählst fertige Gruppen (Hochzeit, Geburtstag, Firmenfeier, Party) oder schreibst eigene Aufgaben.',
      a: '', d: 'tasks#x.tasks.on' },
    { t: 'Viele KI-Stile auf einmal', k: 'ki_stile_alle_uebernehmen_viele_thema_themen_sortiert_kategorie_kategorien_auswahl_ki_fotos',
      x: 'Im Dashboard unter AI-Fotos übernimmst du mit „Alle übernehmen“ ein ganzes Thema oder alle Stile auf einmal in das Ereignis. Bei mehr als 12 Stilen wählen die Gäste an der Fotobox zuerst ein Thema und dann den Stil.',
      a: '', d: 'ai' },
    { t: 'Logo in der Startanimation', k: 'logo_scheibe_mitte_standard_standardanimation_animation_startanimation_standardvideo_startvideo_firmenlogo_eigenes_kamerasymbol',
      x: 'Ohne eigenes Startvideo zeigt die Fotobox die Standard-Animation mit einer weißen Scheibe in der Mitte. Dort wählst du dein Firmenlogo, das Logo des Ereignisses, ein eigenes Bild oder nichts – dazu Größe und Darstellung. Ist ein eigenes Video hochgeladen, wähle im Dashboard unter „Auf dem Startbildschirm zeigen“ einfach „Startanimation mit Logo“ – das Video bleibt gespeichert.',
      a: 'design:start:set#slHead', d: 'start#x.startLogo.src' },
    { t: 'Eigenes Startvideo oder Bild', k: 'startbildschirm_video_bild_hintergrund_schleife_endlos_attract_hochladen_eigenes_startvideo_film',
      x: 'Ein eigenes Video oder Bild läuft in Endlosschleife auf dem Startbildschirm, ein Tipp darauf startet die Fotobox. Im Dashboard lädst du es je Hoch- und Querformat hoch.',
      a: 'design:start:set#scrVidBox', d: 'start' },
    { t: 'Startbildschirm gestalten', k: 'startbildschirm_gestalten_design_text_titel_datum_knopf_startknopf_schaltflaeche_editor_verschieben_schrift_name',
      x: 'Texte, Bilder, Formen und den Start-Knopf frei verschieben, in der Größe ändern und drehen – getrennt für Hoch- und Querformat.',
      a: 'design:start:design', d: 'start' },
    { t: 'Animation auf dem Startbildschirm', k: 'animation_startanimation_startbildschirm_tippen_starten_schleife_neon_gold_stil_aendern_wechseln_auswaehlen',
      x: 'Statt eines Videos läuft auf dem Startbildschirm eine Animation in Schleife, zum Beispiel „Tippen zum Starten!“ oder „Werde zum Star!“. Animation und Stil wählst du im Dashboard unter Startbildschirm → „Animation (selbst wählen)“.',
      a: 'design:start:set#scrVidBox', d: 'start#startDisplay' },
    { t: 'Live-Ansicht auf dem Startbildschirm', k: 'livebild_live_ansicht_liveansicht_spiegel_mirror_kamerabild_startbildschirm',
      x: 'Statt eines Videos zeigt der Startbildschirm das Livebild der Kamera – zum Beispiel beim Spiegel.',
      a: 'design:start:set#scrLive', d: 'start#startDisplay' },
    { t: 'Galerie auf dem Startbildschirm', k: 'galerie_fotostapel_stapel_oben_links_nachdrucken_nachdruck_fotos_ansehen_gaeste',
      x: 'Oben links zeigt die Fotobox einen Fotostapel. Darüber sehen Gäste die Fotos dieses Ereignisses und können sie erneut drucken.',
      a: 'design:start:set#uiGallery', d: '' },
    { t: 'Farben der Fotobox', k: 'farbe_farben_primaerfarbe_akzent_akzentfarbe_knoepfe_gelb_rahmenfarbe_textfarbe',
      x: 'Primärfarbe für Knöpfe und Ränder sowie Rahmen- und Textfarbe für den Ausdruck.',
      a: 'design:start:design#sAccent', d: '' },
    { t: 'Farbe aus dem Bild nehmen (Pipette)', k: 'pipette_farbe_aufnehmen_bild_hintergrund_hintergrundfarbe_farbauswahl_uebernehmen_gleiche_farbe',
      x: 'In jeder Farbauswahl gibt es „Farbe vom Bildschirm nehmen (Pipette)“. Dann tippst du auf eine Stelle, zum Beispiel im Hintergrundbild, und die Fotobox übernimmt genau diese Farbe. Finger gedrückt halten und ziehen zeigt die Farbe vorher.',
      a: 'design:start:design#sAccent', d: '' },
    { t: 'Aufnahmebildschirm und Live-Ansicht in der Vorlage', k: 'aufnahmebildschirm_aufnahme_live_ansicht_vorlage_rahmen_zuschneiden_flash_blitz_weiss_countdown_bildschirm',
      x: 'Ob sich die Gäste beim Countdown schon im fertigen Fotolayout sehen, ob das Livebild zugeschnitten wird und ob ein weißer Blitz kommt.',
      a: 'design:cap', d: 'capture' },
    { t: 'Bildschirm zum Teilen gestalten', k: 'teilen_bildschirm_teilenbildschirm_nach_foto_knoepfe_drucken_qr_wiederholen_fertig_symbole_anordnen_design',
      x: 'Nach dem Foto: Drucken, QR-Code, Wiederholen und Fertig frei anordnen, mit eigenen Symbolen und Farben – je Hoch- und Querformat.',
      a: 'design:share', d: 'share' },
    { t: 'Fotolayout und Vorlagen', k: 'fotolayout_vorlage_vorlagen_rahmen_layout_druck_collage_streifen_fotostreifen_einzelbild_template_png_design_testdruck',
      x: 'Vorlage für den Ausdruck wählen oder selbst gestalten: Fotos, Text, Logo, QR-Code und Sessiondaten – mit Testdruck, Import und Export.',
      a: 'templates', d: 'layout' },
    { t: 'Vorlage wählen: leer oder fertiges Design', k: 'vorlage_waehlen_leer_leeres_layout_ohne_vorlage_boothdesigner_design_hinzufuegen_neu',
      x: 'Fotolayout → Vorlage wählen zeigt oben die leeren Layouts in allen Formaten: nur die Fotofelder, alles Weitere gestaltest du im Editor. Darunter stehen alle BoothDesigner-Designs mit Vorschau. Ein Klick auf ein Design öffnet es zum Formate wählen und Installieren, mit „Zurück“ kommst du wieder zur Auswahl.',
      a: 'templates', d: 'layout' },
    { t: 'Countdown', k: 'countdown_zaehlen_sekunden_vor_foto_zeit_pieps_ton_anzeigedauer',
      x: 'Sekunden vor dem ersten und vor weiteren Fotos, Countdown-Pieps und wie lange das Foto danach zu sehen ist.',
      a: 'modes', d: 'capture' },
    { t: 'Aufnahmearten: Foto, GIF, Boomerang, Video', k: 'modus_modi_fotomodus_gif_boomerang_video_aufnahmearten_fotostreifen_collage_auswahl_anzahl_fotos',
      x: 'Welche Aufnahmearten die Gäste wählen können und wie viele Fotos je Sitzung aufgenommen werden.',
      a: 'modes', d: 'capture' },
    { t: 'Video: Länge und Ton', k: 'video_laenge_sekunden_ton_audio_mikrofon_videobotschaft_aufnahmedauer',
      x: 'Wie lange ein Video dauert und ob der Ton mit aufgenommen wird.',
      a: 'modes', d: 'capture' },
    { t: 'Auch ein GIF aus den Fotos erstellen', k: 'gif_aus_fotos_animiert_zusaetzlich',
      x: 'Aus den Fotos einer Sitzung entsteht zusätzlich ein GIF – es landet auch in der Galerie.',
      a: 'modes#mAlsoGif', d: 'layout#gifFromPhotos' },
    { t: 'Spiegeln', k: 'spiegeln_gespiegelt_seitenverkehrt_mirror_umgedreht_schrift_falsch_herum',
      x: '„Gespiegelte Live-Ansicht“ wirkt wie ein Spiegel. „Aufgenommene Fotos und Videos spiegeln“ dreht auch das fertige Foto.',
      a: 'camera#sMirror', d: 'capture' },
    { t: 'Gesichter erkennen', k: 'gesicht_gesichter_erkennung_gesichtserkennung_zuschnitt_positionieren_mittig_live_ansicht_folgen_ausschalten',
      x: 'Live-Ansicht und fertiges Foto folgen den Gesichtern, damit alle Köpfe im Bild sind. Ausgeschaltet bleibt das Bild immer mittig.',
      a: 'design:cap', d: 'capture' },
    { t: 'Kamera auswählen (Webcam oder Canon)', k: 'kamera_webcam_canon_spiegelreflex_dslr_usb_verbinden_r100_1300d_digicamcontrol_nikon_kameraart',
      x: 'Auf der Seite „Kamera“ wählst du oben die Kamera. Bei „Automatisch erkennen“ nimmt die Fotobox die Canon per USB, sobald sie eingeschaltet ist – sonst die Webcam. Du kannst auch eine Kamera fest wählen. Canon: Modus-Rad auf M, EOS Utility vorher schließen.',
      a: 'camera#sCamPick', d: '' },
    { t: 'Kamera drehen (Hochformat)', k: 'drehen_drehung_hochformat_querformat_grad_gedreht_kamera_quer_hoch',
      x: 'Steht die Kamera hochkant, hier 90 oder 270 Grad einstellen. Das Druckformat richtet sich danach.',
      a: 'camera#sRot', d: '' },
    { t: 'Scharfstellen (Autofokus)', k: 'scharf_scharfstellen_autofokus_fokus_unscharf_af_verschwommen_nachschaerfen_schaerfe_blende_verschlusszeit_spiegel_klappt_klappern_auf_zu_laut_mf_manuell_1300d_spiegelreflex_livebild_gesicht_gesichtserkennung_leise_schnell',
      x: 'Die Canon stellt bei 0 scharf und macht das Foto erst, wenn die Schärfe sitzt – wie beim Druck auf den Auslöser. Es kommt dadurch einen Moment später. Wie sie scharfstellt, wählst du unter „Fokus im Livebild“: Schnell (der Spiegel klappt kurz), Leise (der Spiegel bleibt oben) oder Gesichtserkennung. Die Fotobox ändert das nie von selbst. Findet die Kamera auch beim dritten Versuch keine Schärfe, löst sie trotzdem aus – es gibt immer ein Foto. Am sichersten für eine Fotobox: Objektiv auf MF stellen und einmal von Hand auf den Platz der Gäste scharfstellen – dann bewegt sich nichts mehr.',
      a: 'camera#sAfMethod', d: '' },
    { t: 'Kamera-Schonung (Livebild ruht)', k: 'schonung_schonen_lebensdauer_sensor_spiegel_verschleiss_dauerbetrieb_warm_hitze_ruht_schlaf_livebild_aus',
      x: 'Das Livebild der Canon läuft nur während der Aufnahme: Es geht an, sobald die Gäste ihr Layout gewählt haben (gibt es keine Auswahl: beim Tippen), und wenige Sekunden nach dem letzten Foto wieder aus – Sensor und Spiegel ruhen dazwischen. Das Einschalten dauert 1–2 Sekunden. Bei einer Spiegelreflexkamera ruht auch ein Livebild auf dem Startbildschirm; eine spiegellose Kamera zeigt es weiter und ruht nach 5 Minuten ohne Berührung. In den Kamera-Einstellungen läuft das Livebild immer. Tipp: Netzteil statt Akku und an der Kamera „Automatisch aus“ ausschalten.',
      a: 'camera', d: 'capture' },
    { t: 'Belichtung: ISO, Blende, Verschlusszeit', k: 'iso_blende_verschlusszeit_belichtung_hell_dunkel_zu_weissabgleich_kamerawerte_werte_blitz_belichtungskorrektur',
      x: 'Bei der Canon auf der Seite „Kamera“ im Reiter „Foto“. Im Reiter „Live-Ansicht“ wählst du eigene, hellere Werte nur fürs Livebild. „Testfoto aufnehmen“ zeigt das Ergebnis. Jede Änderung wird sofort gespeichert. Die Belichtungskorrektur stellst du an der Kamera selbst ein.',
      a: 'camera', d: '' },
    { t: 'ISO, Blende oder Verschlusszeit fehlen', k: 'fehlen_fehlt_verschwunden_weg_nicht_einstellbar_iso_blende_verschlusszeit_modus_rad_moduswahlrad_automatik_auto_p_av_tv_video_m_manuell_nur_weissabgleich',
      x: 'Steht das Modus-Rad der Canon nicht auf M, zum Beispiel auf Automatik, P oder Video, bietet die Kamera diese Werte nicht an. Die Seite „Kamera“ zeigt dann oben, worauf das Rad steht. Drehe es auf M – die Werte erscheinen nach ein paar Sekunden von selbst. Auch im Dashboard unter „Geräte“ steht der Hinweis.',
      a: 'camera', d: '' },
    { t: 'Livebild automatisch aufhellen', k: 'livebild_dunkel_dunkler_hell_heller_automatisch_aufhellen_countdown_blitz_helligkeit_spiegelreflex_systemkamera',
      x: 'Ist das Livebild der Spiegelreflex oder Systemkamera dunkel (zum Beispiel mit Werten für den Blitz), hellt die Fotobox es von selbst auf, damit sich die Gäste im Countdown gut sehen. An der Kamera wird nichts umgestellt, das Foto bleibt unverändert. Videos und Boomerangs entstehen aus dem Livebild der Kamera und werden nicht aufgehellt – stelle dafür auf der Seite „Kamera“ im Reiter „Live-Ansicht“ hellere Werte ein. Der Schalter steht auf der Seite „Kamera“ im Reiter „Live-Ansicht“.',
      a: 'camera#sLiveAuto', d: '' },
    { t: 'Größe des fertigen Fotos', k: 'fotogroesse_aufloesung_klein_mittel_gross_kompakt_qualitaet_megapixel_schnell_dateigroesse_mb_fertiges_foto_kamera',
      x: '„Größe des fertigen Fotos“ gilt für jede Kamera. „Kompakt“ ist die Vorgabe: Das fertige Foto bleibt unter 1 MB, ist schnell gespeichert und hochgeladen und reicht für den Druck. „Groß“ speichert es doppelt so groß – am schärfsten, aber mit großen Dateien. „Fotogröße der Kamera“ gibt es nur bei Canon: Für „Kompakt“ reicht „Mittel“, „Groß“ nutzt die volle Auflösung der Kamera.',
      a: 'camera#sOutSize', d: '' },
    { t: 'Drucker einstellen', k: 'drucker_druck_drucken_dnp_selphy_zweitdrucker_hauptdrucker_druckdialog',
      x: 'Hauptdrucker, Drucker je Format und Zweitdrucker wählen, Testdruck machen.',
      a: 'print', d: 'print' },
    { t: 'Automatisch drucken', k: 'automatisch_drucken_autodruck_auto_sofort_druckknopf_schaltflaeche',
      x: 'Druckt jedes Foto sofort – oder die Gäste drücken selbst auf „Drucken“.',
      a: 'print#sAutoPrint', d: 'print' },
    { t: 'Anzahl der Kopien', k: 'kopien_anzahl_wie_viele_ausdrucke_abfragen_mehrere_nachdruck',
      x: 'Mit „Anzahl der Kopien abfragen“ wählen die Gäste selbst, wie oft gedruckt wird – auch beim Nachdruck aus der Galerie. Die Höchstzahl pro Gast stellst du darunter ein.',
      a: 'print#sAskCopies', d: 'print' },
    { t: 'Drucklimit', k: 'drucklimit_limit_maximal_ausdrucke_begrenzen_restlimit_maximum',
      x: 'Höchstzahl an Ausdrucken für das ganze Ereignis und pro Gast. Das Restlimit kann unter dem Drucken-Knopf stehen.',
      a: 'print#sPrintLimit', d: 'print' },
    { t: 'Beschnitt im Layout anzeigen', k: 'beschnitt_schnitt_abgeschnitten_rand_logo_seiten_sicherer_bereich_schnittkante_druck_vorschau_layout',
      x: 'Im Layout-Editor zeigt die rot schraffierte Fläche, was der Drucker am Rand abschneidet. Logo und Text innerhalb der blauen gepunkteten Linie halten. Der Knopf „Beschnitt anzeigen“ oben rechts blendet es ein und aus.',
      a: 'templates', d: 'layout' },
    { t: 'Fotobox fernsteuern', k: 'fernwartung_fernsteuerung_fernzugriff_remote_bildschirm_ansehen_steuern_rustdesk_support_hilfe_zugriff_erlauben',
      x: 'Im Dashboard unter Geräte → Details → „Bildschirm ansehen und steuern“ siehst du den Bildschirm deiner Fotobox und kannst klicken und tippen. Photobox Memories hilft nur, wenn du den Zugriff erlaubst.',
      a: 'general', d: '' },
    { t: 'Druck verschoben oder abgeschnitten', k: 'druck_verschoben_rand_abgeschnitten_skalierung_position_raender_weisser_rand',
      x: 'Skalierung sowie horizontale und vertikale Position je Drucker anpassen.',
      a: 'print', d: '' },
    { t: 'Fertige Designs installieren', k: 'designs_design_installieren_katalog_vorlage_boothdesigner_hochzeit_geburtstag_fotolayout_vorschau',
      x: 'Über 260 fertige Designs für Hochzeit, Geburtstag, Firmenfeier und mehr, jeden Tag kommen neue dazu. Im Dashboard: Ereignis → Fotolayout & Countdown → Neues Layout → Design installieren. An der Fotobox: Aussehen → Fotolayout → Design installieren. Design ansehen, Formate wählen, Namen und Datum eintragen, fertig. Dafür braucht die Fotobox Internet, danach funktioniert das Design auch offline. Mit den Auswahlfeldern über der Liste filterst du nach Format (10×15, Streifen, Quadrat), Hoch- oder Querformat und Anzahl der Fotos und sortierst nach Name oder Anlass.',
      a: 'templates', d: 'layout' },
    { t: 'Vorlagen als ZIP sichern und übernehmen', k: 'zip_vorlagen_export_exportieren_import_importieren_sichern_sicherung_paket_anderes_programm_png_rahmen_umzug_wechsel',
      x: 'Fotolayout → Exportieren speichert eine Vorlage oder alle Vorlagen als ZIP-Datei mit allen Bildern – zum Sichern oder für eine andere Fotobox. Fotolayout → Importieren (oder Design installieren → ZIP importieren) übernimmt so eine ZIP-Datei wieder. Kommst du von einem anderen Fotobox-Programm, geht auch dessen Vorlagen-Paket: PNG-Rahmen mit durchsichtigen Fotofeldern werden erkannt, Doppelstreifen werden zu Einzelstreifen. Vor dem Übernehmen siehst du alle gefundenen Vorlagen mit Vorschau und wählst aus. Danach die Fotofelder im Editor kurz prüfen.',
      a: 'templates', d: 'layout' },
    { t: 'Ereignis über mehrere Tage', k: 'ereignis_mehrere_tage_naechster_tag_weiter_fortsetzen_statistik_druckzaehler_wiederverwenden',
      x: 'Ein Ereignis läuft nicht ab: Die Fotobox kann es auch am nächsten Tag oder Wochen später weiter benutzen. Fotos kommen in dieselbe Galerie, Ausdrucke und Analysen zählen weiter, auch nach einem Wechsel auf ein anderes Ereignis. Das Drucklimit gilt für die ganze Dauer, an der Fotobox lässt sich der Zähler unter Drucken zurücksetzen. Ereignisse mit zugewiesener Fotobox stehen im Dashboard weiter bei den laufenden.',
      a: '@switch', d: 'analytics' },
    { t: 'QR-Code ganz ohne Internet (WLAN für Gäste)', k: 'qr_qrcode_offline_ohne_internet_wlan_hotspot_router_gaeste_keller_kein_empfang',
      x: 'Hat die Fotobox kein Internet, das Handy aber schon, zeigt der QR-Code das Foto, sobald die Fotobox wieder online ist. Für Orte ganz ohne Empfang: an der Fotobox unter Teilen & Drucken „WLAN für Gäste“ einschalten. Das WLAN kommt vom PC (Mobiler Hotspot von Windows) oder von einem eigenen kleinen Router. Beim ersten Mal „In der Windows-Firewall freigeben“ und „WLAN jetzt testen“. Ohne Internet zeigt der QR-Bildschirm dann zwei Codes: erst ins WLAN, dann das Foto.',
      a: 'share', d: '' },
    { t: 'Werbung und Produkte auf der Foto-Seite ohne Internet', k: 'offline_werbung_logo_tasse_mauspad_produkte_verkaufen_foto_seite_wlan_gaeste_link_spaeter',
      x: 'Laden Gäste ihr Foto über „WLAN für Gäste“, sehen sie dort dieselbe Werbung wie auf der Online-Foto-Seite und ihr Foto auf Tasse und Mauspad. Bestellen geht zu Hause: Der Gast speichert sich den Link, und sobald die Fotobox wieder Internet hat und das Foto hochgeladen ist, kann er es bestellen. Verbinde die Fotobox deshalb am besten noch am selben Abend mit dem Internet. Werbung und Preise lädt die Fotobox, solange sie online ist – also vor der Feier einmal mit Internet starten.',
      a: 'share', d: '' },
    { t: 'QR-Code zum Foto', k: 'qr_qrcode_handy_download_herunterladen_scannen_foto_aufs_handy_wlan_selbes_wlan_online_ereignis',
      x: 'Gäste scannen den QR-Code und haben das Foto sofort auf dem Handy – über das Internet, auch mit mobilen Daten. Dafür muss die Fotobox angemeldet und ein Ereignis aus dem Dashboard gewählt sein (sonst gelber Hinweis auf dem Startbildschirm). Ist beim Ereignis „Fotos hochladen“ aus, geht das Foto nur für den QR-Code online, nicht in die Galerie. Dauert das Hochladen länger, zeigt das Handy einen Ladebalken.',
      a: 'share', d: 'share' },
    { t: 'Fotos in die Online-Galerie hochladen', k: 'cloud_online_galerie_hochladen_upload_freigabe_erweiterte_internet',
      x: 'Die Fotobox lädt jedes fertige Foto in die Online-Galerie des Ereignisses. Braucht die Anmeldung mit deinem Konto.',
      a: 'share#shCloud', d: 'dash#x.share.cloud' },
    { t: 'Originalfotos auf der Fotobox speichern', k: 'original_originale_originalbilder_originalfotos_einzelbilder_speichern_festplatte_pc_datenverzeichnis_verzeichnis_ordner_lokal_behalten_sichern',
      x: 'Unter Einstellungen → Allgemein → Verzeichnisse schaltest du „Originalfotos im Datenverzeichnis speichern“ ein. Dann liegt jedes einzelne Foto einer Sitzung zusätzlich unbearbeitet im Ordner des Ereignisses, neben den fertigen Bildern. Nach dem Ereignis holst du sie dort oder über Menü → Ereignis → Exportieren.',
      a: 'general#gKeepOrig', d: '' },
    { t: 'Originalfotos hochladen', k: 'original_originale_originalbilder_originalfotos_einzelbilder_einzelne_aufnahmen_ohne_rahmen',
      x: 'Lädt zusätzlich zum fertigen Foto die einzelnen Aufnahmen ohne Rahmen in die Online-Galerie.',
      a: 'share#shOrig', d: 'share#x.share.origUp' },
    { t: 'Hoch- und Querformat (automatisch)', k: 'hochformat_querformat_hochkant_quer_ausrichtung_drehen_bildschirm_monitor_spiegel_layout_vorlage_kamera_drehung_automatisch',
      x: 'Die Fotobox erkennt selbst, ob ihr Bildschirm hochkant oder quer steht – beim Start und wenn er im Betrieb gedreht wird. Danach richtet sie Fotolayout, Startvideo und Startbildschirm aus: hochkant das erste Hochformat-Layout, quer das erste Querformat-Layout (gibt es keins, das erste Layout). Wählen die Gäste das Layout selbst, sehen sie alle. Die Canon-Kamera meldet mit jedem Foto, wie sie hängt („Autom. Drehen: Ein“) – mit „Drehung: Automatisch“ dreht die Fotobox Livebild und Fotos selbst; vor dem Ereignis ein Testfoto machen. Irrt sie sich, unter Einstellungen → Allgemein „Hochformat“ oder „Querformat“ fest einstellen.',
      a: 'general#sScreenOrient', d: '' },
    { t: 'Alte Druckaufträge löschen (Warteschlange)', k: 'druck_warteschlange_auftraege_loeschen_alt_drucker_papier_leer_spaeter_gedruckt_naechstes_ereignis_reste',
      x: 'Fotos, die nach einem Ereignis noch in der Windows-Warteschlange des Druckers hängen (z. B. Papier leer oder Drucker aus), würden sonst beim nächsten Einschalten gedruckt. Die Fotobox fragt deshalb beim Beenden, ob sie gelöscht werden sollen, und löscht Reste beim Wechsel zum nächsten Ereignis und beim Start (älter als 3 Stunden). Andere Dokumente bleiben. Von Hand: Einstellungen → Drucker → „Jetzt alle wartenden Fotos löschen“. Fotos im Speicher des Druckers selbst: Drucker aus- und einschalten.',
      a: 'print#sClearPrints', d: '' },
    { t: 'Alle 14 Tage einmal online (Online-Pflicht)', k: 'online_pflicht_14_tage_internet_verbinden_gesperrt_sperre_gaeste_betrieb_offline_lizenz_pruefen',
      x: 'Eine angemeldete Fotobox muss mindestens alle 14 Tage einmal mit dem Internet verbunden sein. 3 Tage vorher warnt die Startseite; danach ist der Gäste-Betrieb gesperrt, bis sie wieder verbunden war – Einstellungen bleiben bedienbar. Ein Ereignis ohne Internet (z. B. übers Wochenende) ist kein Problem. Tipp: vor jedem Ereignis kurz verbinden.',
      a: '', d: '' },
    { t: 'Ohne Internet (offline)', k: 'offline_internet_wlan_ohne_verbindung_vorlagen_weg_fehlen_warteschlange_hochladen_nachladen_hotspot',
      x: 'Die Fotobox speichert alle Bilder der Vorlagen und Bildschirme des Ereignisses auf dem PC – auf der Startseite steht dann „Ereignis offline bereit ✓“. Auch die nächsten Ereignisse aus dem Dashboard liegen mit ihren Vorlagen bereit, wenn die Fotobox vorher einmal online war. Ohne Internet laufen Vorlagen, Druck und Galerie weiter; Änderungen an der Fotobox und die Fotos warten und kommen automatisch ins Dashboard, sobald wieder Internet da ist. Nur KI, Live-Karikatur und Videonachricht brauchen Internet.',
      a: '', d: '' },
    { t: 'Ereignisse nach Location ordnen', k: 'location_ort_standort_veranstaltungsort_sortieren_ordnen_filtern_gruppieren_feste_fotobox_dauerhaft_mehrere_locations',
      x: 'Trage im Dashboard in der Übersicht eines Ereignisses neben Name und Datum die Location ein. In der Ereignis-Liste filterst du dann oben nach Location oder zeigst alles nach Location gruppiert. Steht eine Fotobox fest an einem Ort, gib ihr unter „Geräte“ ihre Location – an der Fotobox stehen dann beim Ereignis-Wählen die Ereignisse dieser Location ganz oben, und neue Ereignisse bekommen sie gleich mit. Gibt es mit dem Fotobox-Abo.',
      a: '', d: 'dash' },
    { t: 'Voreinstellungen: Einstellungen speichern und übernehmen', k: 'voreinstellung_voreinstellungen_vorlage_einstellungen_speichern_uebernehmen_standard_location_ort_countdown_schnell_ereignis_erstellen_kopieren_profil',
      x: 'Stelle ein Ereignis einmal so ein, wie du es öfter brauchst (zum Beispiel für eine bestimmte Location), und tippe im Dashboard in der Übersicht des Ereignisses auf „Als Voreinstellung speichern“. Gespeichert werden alle Einstellungen samt Layouts und Logo, aber nicht Name, Datum, Titel, Fotos und Galerie-Passwort. Mit „Voreinstellung übernehmen“ setzt du sie mit einem Klick in ein anderes Ereignis. Beim Anlegen eines neuen Ereignisses stehen deine Voreinstellungen ganz oben. Eine Voreinstellung kannst du mit dem Stern als Standard markieren – dann bekommt jedes neue Ereignis diese Einstellungen.',
      a: '', d: 'dash' },
    { t: 'Kunden-Link: Kunde entfernt selbst Fotos', k: 'kunden_link_kunde_verwalten_brautpaar_passwort_fotos_entfernen_loeschen_papierkorb_wiederherstellen_weiterleiten_whatsapp_email_gaeste_link',
      x: 'Im Dashboard beim Ereignis unter „Online-Galerie“ erstellst du einen Kunden-Link mit Passwort. Den schickst du selbst an deinen Kunden, z. B. das Brautpaar – per WhatsApp, E-Mail oder als kopierte Nachricht. Mit diesem Link kann der Kunde Fotos aus der Galerie entfernen; die Gäste sehen sie dann sofort nicht mehr. Entfernte Fotos liegen 30 Tage im Papierkorb und lassen sich wiederherstellen, danach werden sie gelöscht. Auf der Seite findet der Kunde auch den normalen Gäste-Link zum Weiterschicken. Gäste können über ihren Link nichts löschen. Mit „Neuer Link“ funktioniert der alte Kunden-Link nicht mehr.',
      a: '', d: 'dash#x.gallery.link' },
    { t: 'Wie lange Fotos online bleiben', k: 'wie_lange_online_bleiben_loeschen_geloescht_frist_speicherdauer_aufbewahren_ablauf_monat_galerie_fotos_videos_speicher_voll',
      x: 'Fotos, Videos und Videonachrichten bleiben in der kostenlosen Version 1 Monat in der Online-Galerie und werden danach automatisch gelöscht. Mit dem Plus-Paket stellst du die Frist selbst ein: 1 Monat, 3 Monate, 6 Monate oder 1 Jahr (Online-Dashboard → Meine Lizenzen → Speicher für deine Online-Galerien). Auf dem PC der Fotobox bleiben alle Fotos erhalten. Sag deinen Gästen, dass sie ihre Lieblingsfotos rechtzeitig speichern.',
      a: '', d: 'dash#x.gallery.link' },
    { t: 'Online-Galerie teilen (Link und Passwort)', k: 'galerie_link_teilen_passwort_online_alle_herunterladen_einbetten_webseite_gastzugriff',
      x: 'Link zur Galerie freigeben, mit Passwort schützen, „Alle herunterladen“ erlauben oder die Galerie auf der eigenen Webseite einbetten.',
      a: '', d: 'dash#x.gallery.link' },
    { t: 'Fotos in der Online-Galerie löschen (auch mehrere)', k: 'galerie_fotos_loeschen_mehrere_auswaehlen_markieren_entfernen_online_dashboard_ereignis',
      x: 'Im Dashboard im Ereignis unter den Fotos auf „Mehrere auswählen“ tippen, die Fotos antippen (mit gedrückter Umschalt-Taste einen ganzen Bereich) und dann „Löschen“ oder „Herunterladen“. Ein einzelnes Foto: antippen und in der Großansicht „Löschen“. Auf der Fotobox bleiben die Fotos gespeichert.',
      a: '', d: 'dash' },
    { t: 'Schönheitsfilter', k: 'schoenheitsfilter_haut_glaetten_beauty_weichzeichner_falten',
      x: 'Glättet die Haut – die Stärke ist einstellbar.',
      a: 'effects#sBeauty', d: 'fx' },
    { t: 'Filter (Schwarz-Weiß, Vintage …)', k: 'filter_schwarz_weiss_sw_vintage_farbe_effekte_filterleiste',
      x: 'Welche Filter die Gäste nach dem Foto wählen können.',
      a: 'effects', d: 'fx' },
    { t: 'Aufkleber und Verzieren', k: 'aufkleber_sticker_verzieren_malen_zeichnen_emoji_emojis_deko',
      x: 'Gäste verzieren ihr Foto mit Aufklebern oder malen darauf.',
      a: 'effects#eStickers', d: 'fx' },
    { t: 'Hintergrund nur bei einzelnen Fotos entfernen', k: 'hintergrund_entfernen_einzelnes_foto_fotofeld_layout_mit_ohne_freistellen_behalten_echter_hintergrund_mischen_greenscreen',
      x: 'Im Layout-Editor wählst du ein Fotofeld aus und stellst unter „Hintergrund entfernen“ ein: „Nie – dieses Foto behält den echten Hintergrund“. So ist in einem Layout ein Foto freigestellt und ein anderes zeigt den echten Hintergrund. Im Ereignis muss „Hintergrund entfernen“ eingeschaltet sein.',
      a: 'templates', d: 'layout' },
    { t: 'Hintergrund entfernen (Greenscreen)', k: 'hintergrund_entfernen_greenscreen_green_screen_gruen_austauschen_hintergruende_freistellen',
      x: 'Neuer Hintergrund per KI ohne grüne Wand oder klassisch mit Greenscreen. Eigene Hintergründe hochladen – die Gäste suchen sich einen aus.',
      a: 'bg', d: 'bg' },
    { t: 'Hintergrund entfernen kostet keine Credits', k: 'hintergrund_entfernen_credits_credit_kosten_kostet_kostenlos_gratis_preis_guthaben_ki_hintergrundentfernung_greenscreen_freistellen',
      x: 'Das Entfernen des Hintergrunds kostet keine Credits – auch nicht mit der KI-Hintergrundentfernung. Es läuft direkt auf der Fotobox. Credits brauchst du nur für AI-Fotos und andere Bilder, die die KI neu erzeugt.',
      a: 'bg', d: 'bg' },
    { t: 'AI-Fotos', k: 'ki_kuenstliche_intelligenz_portraet_portraets_stil_stile_superheld_grok_ai_nur_bestimmte_layouts_layout_einzelne_start_auswahl_normales_foto_kachel_negativer_prompt_negativ_vermeiden',
      x: 'Gäste werden zu Filmstars, Superhelden oder Kunstwerken. Stile auswählen, Zustimmung und Texte einstellen. Unter „An der Fotobox“ kannst du AI-Fotos auf bestimmte Layouts beschränken – dann wählen die Gäste zuerst das Layout und nur bei den angehakten gibt es die KI-Stile. „Am Start wählen“ zeigt den Gästen gleich nach dem Tippen zwei Kacheln: „AI-Foto“ oder „Normales Foto“. Beim eigenen Prompt (Benutzerdefinierter Prompt) gibt es unter der Beschreibung das Feld „Negativer Prompt“: Dort stehen Stichworte, was nicht im Bild sein soll, zum Beispiel Schrift, Logos oder zusätzliche Personen.',
      a: 'ai', d: 'ai' },
    { t: 'Plus-Paket', k: 'plus_paket_pluspaket_kostenpflichtig_bezahlen_10_euro_speicher_25_gb_gigabyte_mehr_speicher_eigene_werbung_logo_nummer_telefon_qr_code_loeschen_frist_quartal_halbjahr_jahr_monat_upgrade_abo_buchen',
      x: 'Die Fotobox-Software bleibt kostenlos. Das Plus-Paket kostet 10 € pro Monat oder 100 € pro Jahr, jeweils zzgl. USt., und gilt für dein ganzes Konto. Damit zeigt die Seite hinter dem QR-Code und die Online-Galerie dein eigenes Logo, deine Werbung und alle deine Kontaktdaten. Du bekommst 25 GB Speicher statt 5 GB. Und du bestimmst selbst, wann Fotos gelöscht werden: nach 1 Monat, 3 Monaten, 6 Monaten oder 1 Jahr. Ohne Plus-Paket zeigen die Gäste-Seiten die Werbung von Photobox Memories mit deiner Telefonnummer, und Fotos werden nach 1 Monat gelöscht. Buchen und kündigen kannst du im Online-Dashboard unter „Meine Lizenzen“.',
      a: '', d: 'tab:licenses' },
    { t: 'Kosten und Lizenz', k: 'tarif_tarife_preis_preise_kosten_kostenlos_gratis_basis_pro_abo_lizenz_kaufen_buchen_upgrade_werbung_schloss_gesperrt_test_testen_probe',
      x: 'Die Fotobox-Software ist zurzeit kostenlos – mit deinem eigenen Logo auf der Fotobox. Geld kosten nur KI-Bilder und was du freiwillig dazubuchst, zum Beispiel das Plus-Paket. Credits kaufst du im Online-Dashboard unter „Meine Lizenzen“ → KI-Guthaben. Die Live-Karikatur ist frei und braucht nur Credits. Fotomosaik und Videonachricht kosten je 5 € im Monat inkl. USt. und gelten für alle Fotoboxen deines Kontos – vorher kannst du beide 1 Monat kostenlos testen. Buchen und kündigen kannst du im Online-Dashboard unter „Meine Lizenzen“.',
      a: '', d: 'tab:licenses' },
    { t: 'KI-Guthaben (Credits)', k: 'credits_credit_guthaben_ki_kaufen_aufladen_kosten',
      x: 'Jedes KI-Bild braucht Credits. Den Stand siehst du auf der KI-Seite, aufladen kannst du im Dashboard unter „Meine Lizenzen“.',
      a: 'ai', d: 'tab:licenses' },
    { t: 'Virtueller Berater', k: 'berater_virtueller_animation_animationen_ansage_ansagen_stimme_sprachansage_anleitung_spiegel',
      x: 'Animationen und Ansagen führen die Gäste durch die Aufnahme – je Schritt wählbar, auch gemischt.',
      a: 'voice', d: 'voice' },
    { t: 'Umfrage und Gäste-Daten', k: 'umfrage_formular_name_email_mail_telefon_newsletter_gaeste_daten_fragen_leads_kontakt',
      x: 'Name, E-Mail, Telefon und eigene Fragen abfragen. Die Antworten lädst du im Dashboard unter „Gäste-Daten“ herunter.',
      a: 'guests', d: 'survey' },
    { t: 'Haftungsausschluss', k: 'haftungsausschluss_einverstaendnis_zustimmung_datenschutz_bedingungen_agb_dsgvo',
      x: 'Gäste bestätigen vor der Aufnahme einen Text – sonst wird die Sitzung abgebrochen.',
      a: 'disc', d: 'survey' },
    { t: 'Sprache', k: 'sprache_sprachen_englisch_tuerkisch_deutsch_franzoesisch_flaggen_uebersetzung_language',
      x: 'Sprache des Menüs und der Gäste, Flaggen auf dem Startbildschirm und welche Sprachen angeboten werden.',
      a: 'lang', d: 'lang' },
    { t: 'Sicherheitspin und Sperren', k: 'pin_sicherheitspin_sperren_sperre_passwort_schuetzen_code_menue_gesperrt',
      x: 'Mit einem PIN kommen Gäste nicht ins Menü. „Sperren“ auf der Startseite sperrt die Fotobox sofort. Ohne PIN fragt „Sperren“ nach einem neuen.',
      a: 'general#sPin', d: '' },
    { t: 'Bildschirmtastatur', k: 'tastatur_bildschirmtastatur_touch_keyboard_eingeben_tippen_schreiben_osk_buchstaben',
      x: 'Beim Antippen eines Textfelds blendet die Fotobox die Windows-Tastatur ein. Kommt sie nicht, hilft der Knopf „⌨ Tastatur“ unten rechts.',
      a: 'general#gOsk', d: '' },
    { t: 'Automatisch starten', k: 'autostart_automatisch_starten_windows_vollbild_letztes_ereignis_hochfahren',
      x: 'Beim Windows-Start automatisch öffnen, im Vollbild starten und gleich das letzte Ereignis starten.',
      a: 'general#gAutoEvent', d: '' },
    { t: 'Speichern', k: 'speichern_sichern_uebernehmen_abbrechen_fertig_automatisch_gespeichert_knopf_fehlt',
      x: 'Du musst nichts speichern. Jede Änderung gilt sofort. Oben rechts steht „Alle Änderungen gespeichert“. Mit „Fertig“ kommst du zurück zur Startseite.',
      a: 'general', d: '' },
    { t: 'Ereignis wechseln oder anlegen', k: 'ereignis_event_wechseln_anlegen_neues_neu_feier_hochzeit_auswaehlen',
      x: 'Jede Feier ist ein eigenes Ereignis mit eigenen Einstellungen und eigener Galerie.',
      a: '@switch', d: 'tab:events' },
    { t: 'Anmelden und Lizenz', k: 'anmelden_konto_login_lizenz_lizenzschluessel_registrieren_email_passwort_abmelden',
      x: 'Mit deinem Konto anmelden und den Lizenzschlüssel eintragen – nötig für Online-Galerie, QR-Code und KI.',
      a: 'general#sKey', d: 'tab:licenses' },
    { t: 'Neue Version (Update)', k: 'update_updates_aktualisieren_neue_version_herunterladen_installieren',
      x: 'Die Fotobox sucht selbst nach Updates. Die neueste Version gibt es auch im Dashboard unter „Geräte“.',
      a: '@update', d: 'tab:devices' },
    { t: 'Fotomosaik', k: 'mosaik_fotomosaik_klebewand_tafel_kacheln_grosses_bild',
      x: 'Aus vielen Gästefotos entsteht ein großes Bild – live auf dem Fernseher oder als Klebewand mit nummerierter Tafel.',
      a: 'mosaic', d: 'mosaic' },
    { t: 'Live-Karikatur', k: 'karikatur_karikaturen_zeichnung_zeichnen_live_selfie_zeichner_karikaturist_startvideo',
      x: 'Jedes Foto wird zur Karikatur und live Strich für Strich gezeichnet – auch per Selfie vom Handy.',
      a: 'cari', d: 'cari' },
    { t: 'Videonachricht und Begrüßungsvideo', k: 'videonachricht_nachricht_videobotschaft_begruessung_begruessungsvideo_handy_gaestebuch_brautpaar',
      x: 'Gäste scannen einen QR-Code und hinterlassen mit dem eigenen Handy eine Videonachricht. Vorher sehen sie auf Wunsch dein Begrüßungsvideo.',
      a: 'videomsg', d: 'videomsg' },
    { t: 'Slideshow auf dem Fernseher', k: 'slideshow_diashow_fernseher_beamer_zweiter_bildschirm_tv_praesentation',
      x: 'Zeigt alle Fotos des Ereignisses nacheinander – neue kommen von selbst dazu.',
      a: '@slideshow', d: 'dash' },
    { t: 'Fernsteuerung und Geräte', k: 'fernsteuerung_geraete_status_fernbedienung_testdruck_ferne_online_offline',
      x: 'Im Dashboard unter „Geräte“ siehst du jede Fotobox mit Kamera, Drucker und Ausdrucken und ob sie den aktuellen Stand des Ereignisses übernommen hat. Unter „Details“ kannst du aus der Ferne einen Testdruck auslösen, das Ereignis starten oder beenden, sperren und entsperren, Einstellungen neu laden, ein Update installieren und neu starten.',
      a: 'remote', d: 'tab:devices' },
    { t: 'Windows für die Fotobox einrichten', k: 'windows_einrichten_optimieren_energiesparen_standby_usb_wlan_wifi_adapter_internet_weg_trennt_benachrichtigungen_update_neustart_wischgesten_sperrbildschirm_bildschirmschoner_hoechstleistung_energieplan_festplatte_toene_sounds_uhrzeit_automatisch_anmelden_autologin_kennwort',
      x: 'An der Fotobox unter Menü → System → „Windows einrichten“: Höchstleistung, Standby, Festplatte, USB-Energiesparen, Uhrzeit, Meldungen, Windows-Töne, Wischgesten und Update-Neustarts mit einem Klick – jede Einstellung einzeln und wieder rücknehmbar. Dort auch „Automatisch anmelden“: Windows startet dann ohne Anmelde-Bildschirm.',
      a: 'windows', d: '' },
    { t: 'Dein Logo auf den Gäste-Seiten', k: 'logo_werbung_download_seite_downloadseite_white_label_firmenname_link_mein_logo_galerie',
      x: 'Mit dem Plus-Paket sehen die Gäste auf der Download-Seite und in der Galerie dein Logo, deinen Text und deinen Link. Ohne Plus-Paket erscheint dort die Werbung von Photobox Memories mit deiner Telefonnummer, wenn du sie eingetragen hast. Beides stellst du im Online-Dashboard unter „Meine Lizenzen“ ein.',
      a: '', d: 'tab:licenses' },
    { t: 'Speicherordner auf dem PC', k: 'ordner_speicherort_datenverzeichnis_fotos_pc_festplatte_speichern',
      x: 'In welchem Ordner auf dem PC die Fotos gespeichert werden.',
      a: 'general#sDirName', d: '' },
    { t: 'Fotos exportieren', k: 'export_exportieren_usb_stick_kopieren_alle_fotos_sichern_zip',
      x: 'An der Fotobox: Ereignis auf einen USB-Stick oder in einen Ordner exportieren. Im Dashboard: „Alle herunterladen“ in der Galerie.',
      a: '@export', d: 'dash' },
    { t: 'Manuell synchronisieren (Sync-Knopf)', k: 'sync synchronisieren manuell abgleich hochladen jetzt knopf offline online warteschlange',
      x: 'Der Knopf „Sync“ oben im Menü gleicht sofort mit dem Dashboard ab und lädt alle wartenden Fotos hoch – zum Beispiel, wenn die Fotobox ohne Internet gestartet wurde und jetzt verbunden ist. Sobald Internet da ist, passiert das auch von selbst. Das Ergebnis steht kurz im Knopf (z. B. „Alles hochgeladen“ oder „3 warten noch“).', a: 'status' },
    { t: 'Installierte Version anzeigen', k: 'version versionsnummer installiert welche aktuell update stand',
      x: 'Die Versionsnummer steht im Menü oben neben der Cloud-Anzeige, im Admin-Bereich in der Kopfzeile und unter Status. Im Dashboard siehst du bei „Geräte“ die Version jeder Fotobox.', a: 'status' },
    { t: 'Hochladen hängt (Upload-Status)', k: 'status_warteschlange_upload_haengt_nicht_hochgeladen_offline_wartet',
      x: 'Fotobox: Menü → Ereignis → Upload-Status. Dort siehst du, wie viele Fotos warten und wie viele schon oben sind, die Liste der wartenden Fotos und den Grund, falls es hakt (z. B. Online-Galerie aus, kein Internet, Ereignis gelöscht). „Jetzt hochladen“ startet sofort, „Fehlende Fotos suchen“ vergleicht die Fotos auf der Box mit der Online-Galerie und lädt fehlende nach. Im Dashboard steht dasselbe unter Geräte → Details. Ist die Konto-Anmeldung abgelaufen, lädt die Fotobox trotzdem hoch.',
      a: 'status', d: '' },
    { t: '360°-Video und Slow-Mo (GoPro)', k: '360_grad_spinner_gopro_slowmo_zeitlupe_video_overlay_musik_intro_outro_bluetooth_wlan_adapter',
      x: 'Eine GoPro (ab HERO9) am Spinner filmt kabellos über Bluetooth und WLAN, ohne GoPro die Kamera der Fotobox. Einschalten und einstellen im Dashboard: Ereignis → Aufnahme-Arten → 360 / Slow-Mo (Länge, Zeitlupe, Overlay, Musik, Intro, Outro, Ausgabegröße). GoPro verbinden an der Fotobox: Seite „Kamera“, Reiter „GoPro“ – dort auch „Test-Video“.',
      a: 'camera', d: '' },
    { t: 'Zeichenroboter (Roboterarm zeichnet das Foto)', k: 'zeichenroboter_roboter_arm_dexarm_stift_zeichnen_skizze_portrait_kalibrieren_einmessen_blatt_com_usb',
      x: 'Ein Roboterarm (Rotrics DexArm, per USB) zeichnet das Gästefoto als Strichzeichnung auf Papier. Einrichten an der Fotobox: Einstellungen → Extras → Zeichenroboter: Arm mit USB und Netzteil anschließen, „Verbinden“ (die Fotobox findet den Anschluss selbst). Blatt einmessen, für jedes Papier einzeln (10 × 15, A6, A5, A4 oder „Freie Fläche“ = Fenster der Halterung): Arm vorne festhalten, „Arm freigeben“, Stift mit der Hand auf die erste Ecke, „Ecke merken“, dann „Arm übernimmt“ und mit den Pfeilen (Schritt 20 / 5 / 1 / 0,2 mm) zu den anderen Ecken fahren und jeweils „Ecke merken“. Die Fotobox rechnet daraus ein gerades Rechteck und gleicht ein schräg liegendes Blatt und eine schiefe Unterlage aus. Prüfen mit „Test Rahmen“ oder „Ecken antippen“. Das Bild wird für die Gäste gegenüber um 180° gedreht gezeichnet (abschaltbar), Tempo „Ruhig“ zeichnet am saubersten; das „Tempo des Arms“ steht gleich oben auf der Seite. Was gezeichnet wird, stellst du im Dashboard beim Ereignis unter Zeichenroboter ein. Dort zeigt der Reiter „Zeichenstil“ alle Bildarten und Stile als Bild. Eine Zeichnung darf bis zu 10 Minuten dauern (Weitere Einstellungen → Höchstdauer); ist sie länger, fallen unwichtige Striche weg.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Blatt einstellen und Stift einsetzen', k: 'zeichenroboter_blatt_einstellen_verschieben_pfeile_stift_einsetzen_stifthoehe_wechseln_einfach_gegenueber_mitte_zeigen_merken_rechteck_quer',
      x: 'An der Fotobox: Einstellungen → Extras → Zeichenroboter → „Blatt einstellen“. Am einfachsten: Blatt einlegen, Stift einsetzen, „Mitte zeigen“ tippen (Arm vorne festhalten), die Stiftspitze mit der Hand auf die Mitte des Blatts führen und „Mitte merken“ tippen. Die Fotobox legt automatisch ein Rechteck in Papiergröße um diese Mitte, und der Arm fährt den Rand einmal ab. Liegt das Blatt quer, setze das Häkchen „Blatt liegt quer“. Mit den Pfeilen schiebst du die Zeichnung dann millimetergenau (1 mm pro Klick) und stellst die Stifthöhe ein (0,5 mm pro Klick); der Arm zeigt die neue Stelle kurz danach von selbst. Wähle, ob du dem Arm gegenüber oder hinter ihm stehst – die Pfeile passen sich an. „Stift einsetzen“ fährt den Arm in die Blattmitte auf Stifthöhe: Stift einschieben, bis die Spitze das Papier berührt, festziehen, dann „Stift anheben“. Prüfen mit „Test Rahmen“ oder „Test Dreieck“, „Verschiebung auf 0“ setzt die Pfeile zurück. Das Einmessen mit 4 Ecken und weitere Tests stehen unter „Erweitert“.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Papier mit Logo unten', k: 'zeichenroboter_papier_logo_bedruckt_streifen_unten_vorlage_druck_groesse_zeichnung_flaeche_a6_a5_name_rand',
      x: 'An der Fotobox: Einstellungen → Extras → Zeichenroboter → „Blatt einstellen“. Zuerst das Papier wählen, dann bei „Wo wird gezeichnet?“ auf „Unten frei für Logo“ tippen. Der Arm zeichnet nur in der freien Fläche darüber und füllt sie von selbst. Mit − und + stellst du die Höhe des bedruckten Streifens in Millimetern ein. Das Blatt so einlegen, dass der Streifen unter den Füßen der gezeichneten Personen liegt. Die Einstellung wird für jedes Papier einzeln gemerkt.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Foto mit dem iPad', k: 'zeichenroboter_ipad_tablet_kamera_safari_foto_gaeste_koppeln_qr_code_warteschlange_sketchbot',
      x: 'Die Gäste können das Foto für den Zeichenroboter auch mit deinem eigenen iPad machen, das neben dem Arm steht. An der Fotobox: Einstellungen → Extras → Zeichenroboter → „Foto mit dem iPad“ → „iPad koppeln“. Am iPad den QR-Code mit der Kamera scannen (oder dashboard.photobox-memories.de/zeichnen.html in Safari öffnen und den Code eingeben), dann in Safari „Teilen“ → „Zum Home-Bildschirm“ – so startet die Seite im Vollbild – und die Kamera erlauben. Die Gäste tippen am iPad auf den Auslöser, sehen ein Vorschaubild (nochmal oder weiter), wählen ggf. ein Thema, und die Fotobox zeichnet das Foto, sobald das Ereignis läuft und der Arm frei ist. Kommen mehrere Fotos, warten sie in der Reihe (höchstens 6); das iPad zeigt den Platz und den Fortschritt. Fotobox und iPad brauchen Internet. „Kopplung aufheben“ meldet das iPad ab, „Neuer Code“ koppelt ein anderes iPad. Ohne iPad bleibt alles wie bisher. Mit „Gäste nur am iPad“ (Vorgabe, sobald ein iPad gekoppelt ist) zeigt der Laptop keinen Startbildschirm für Gäste mehr, sondern nur die Originalfotos vom iPad mit Thema und Stand der Zeichnung; der Laptop überträgt nur die Daten und steuert den Arm, eine Kamera braucht er dann nicht. Die Fotos liegen zusätzlich im Fotoordner des Ereignisses (ipad-….jpg).',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Zeichenstil und eigene Stile', k: 'zeichenroboter_stil_zeichenstil_karikatur_einfach_schnell_eigener_stil_prompt_text_thema_vorschau_ipad_auswahl',
      x: 'Im Dashboard: Ereignis → Zeichenroboter. Unter „Themen“ wählst du aus, was die Gäste sehen: links antippen, rechts die Reihenfolge ziehen. Unter „Zeichenstil“ wählst du Bildart und Zeichenstil. Unter „Eigenes Thema“ legst du ein neues Thema an: Ausschnitt und Zeichenstil antippen, dann Figur, Handlung und Ort beschreiben. Vom Gast kommt nur der Kopf mit Brille und Ausdruck. Mit „Erzeugen“ siehst du eine Vorschau – mit dem Testpaar, einer Testperson oder deinem eigenen Foto. Die Karikaturen füllen das Blatt, das an der Fotobox unter Extras → Zeichenroboter eingestellt ist.',
      a: 'robot', d: '' },
    { t: 'Zeichnungen als Diashow und nochmal zeichnen', k: 'zeichenroboter_diashow_slideshow_startbildschirm_event_display_alle_zeichnungen_nochmal_zeichnen_wiederholen_galerie',
      x: 'Einstellungen → Extras → Zeichenroboter → „Zeichnungen auf dem Startbildschirm zeigen“ einschalten, oder im Dashboard beim Ereignis unter Zeichenroboter → Einstellungen. Nach „Event starten“ laufen die fertigen Zeichnungen groß als Diashow. „Alle Zeichnungen“ antippen, Zeichnung wählen, „Nochmal zeichnen“: Der Arm zeichnet dasselbe Bild noch einmal, ohne neue AI-Kosten.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Stand-by-Tanz', k: 'zeichenroboter_standby_stand_by_tanz_tanzen_bewegen_pause_leerlauf_hoch_runter_arm_ausschalten',
      x: 'Wenn gerade niemand zeichnet, bewegt sich der Arm hoch über dem Blatt auf und ab und lockt Gäste an. Einschalten: im Dashboard unter Ereignis → Zeichenroboter → Einstellungen oder an der Fotobox unter Einstellungen → Extras → Zeichenroboter. Mit „Tanz testen“ siehst du es sofort. Beim Ereignis tanzt der Arm nach 1 Minute Ruhe etwa 15 Sekunden, dann macht er 45 Sekunden Pause. Tippt jemand auf den Bildschirm, hört er auf. Nach „Stopp“ und solange ein neues Blatt fehlt, bleibt er stehen.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Logo auf dem Blatt zeigen', k: 'zeichenroboter_logo_png_bild_druckvorlage_blatt_streifen_vorschau_anzeige_firma_hochladen',
      x: 'Ist das Papier unten bedruckt, sehen die Gäste dein Logo auch am Bildschirm. Im Dashboard: Ereignis → Zeichenroboter → Einstellungen → „Logo auf dem Blatt“, dort das Logo oder die ganze Druckvorlage als PNG hochladen. Oder an der Fotobox: Einstellungen → Extras → Zeichenroboter → „Unten frei für Logo“ → „Logo-Bild wählen“. Das Bild ist nur eine Anzeige, der Arm zeichnet es nicht.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Ein Teil der Zeichnung fehlt', k: 'zeichenroboter_kopf_haare_fehlen_abgeschnitten_unvollstaendig_reichweite_zu_nah_zu_weit_blatt_arm_sockel',
      x: 'Der Arm kommt nicht ganz bis an seinen Sockel heran. Liegt das Blatt zu nah, fehlte früher der Teil direkt am Arm, zum Beispiel die Haare. Jetzt macht die Fotobox die Zeichnung von selbst kleiner. Damit sie wieder groß wird: Einstellungen → Extras → Zeichenroboter. Unter der Blatt-Vorschau steht in Rot, wie viele Millimeter fehlen. Das Blatt so weit vom Arm wegschieben und neu einmessen.',
      a: 'robot', d: '' },
    { t: 'Testlauf: Testfotos vor dem Ereignis', k: 'testlauf_testfotos_probelauf_aufbau_test_fotos_loeschen_entfernen_event_starten_vergessen_probe',
      x: 'An der Fotobox auf der Startseite: „Testlauf“ statt „Event starten“ tippen. Dann funktioniert alles genau wie beim Ereignis – Fotos, Drucken, QR-Code, AI-Fotos. Oben steht „TESTLAUF“ mit der Zahl der Testfotos. Danach „Event starten“ tippen: Die Fotobox fragt, ob die Testfotos entfernt werden. „Entfernen“ nimmt sie aus der Galerie, vom QR-Code und aus der Zählung, die Dateien landen im Unterordner „Testlauf“. Vergessen? Dann im Dashboard unter Ereignis → Fotos löschen.',
      a: '', d: '' },
    { t: 'Zeichenroboter: Bildart und Zeichenstil', k: 'zeichenroboter_bildart_zeichenstil_karikatur_portraet_foto_klassisch_niedlich_comic_trickfilm_eine_linie_manga_fein_glamour_grosser_kopf_kleiner_koerper',
      x: 'Im Dashboard: Ereignis → Zeichenroboter → „Zeichenstil“. Die Bildart sagt, was zu sehen ist: „Karikatur“ ist ein großer Kopf auf kleinem Körper in der Kleidung des Themas, „Porträt“ nur Kopf und Schultern, „Wie auf dem Foto“ die ganze Person mit ihrer eigenen Kleidung. Der Zeichenstil sagt, wie die Linien aussehen: Klassisch, Niedlich, Comic, Trickfilm, Eine Linie, Manga, Fein oder Glamour.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Mehrere Papierfächer an einem Arm', k: 'zeichenroboter_mehrere_blaetter_papierfach_papierfaecher_drei_blatt_papier_halter_nacheinander_reihenfolge_links_rechts_mitte_anfangen_einmessen_kalibrieren_drehung_quer_warteschlange',
      x: 'An der Fotobox: Einstellungen → Extras → Zeichenroboter → „Blatt einstellen“ → „Papierfächer am Arm“. Wähle 2 oder 3 Fächer. Tippe jedes Fach an, miss es mit „Mitte zeigen“ ein und stelle Lage, Drehung und Stifthöhe mit den Pfeilen fein ein. „Womit fängt der Arm an?“ legt fest, ob er links, in der Mitte oder rechts beginnt. „Alle Fächer abfahren“ zeigt dir zum Prüfen jeden Rand. Hast du Papier getauscht, tippe auf „In allen Fächern liegt neues Papier“.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Kleidung vom Foto behalten', k: 'zeichenroboter_kleidung_foto_behalten_eigene_kleidung_uebernehmen_gruppe_personen',
      x: 'Bei Karikatur und Porträt kommt vom Foto nur der Kopf; Körper und Kleidung zeichnet die KI passend zum Thema. Soll die Kleidung vom Foto bleiben, wähle beim eigenen Thema „Kleidung vom Foto übernehmen“ oder als Bildart „Wie auf dem Foto“.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Schnell, Ausgewogen oder Sauber', k: 'zeichenroboter_schnell_ausgewogen_sauber_aufwand_dauer_zu_lange_tempo_ecken_wackelig_zittrig_qualitaet_geschwindigkeit',
      x: 'Im Dashboard: Ereignis → Zeichenroboter → „Zeichenstil“, oder an der Fotobox: Einstellungen → Extras → Zeichenroboter → „Aufwand der Zeichnung“. „Schnell“ zeichnet bei fertigen Themen nur Kopf und Schultern, bei eigenen Themen die ganze Figur, immer mit wenigen Linien und ohne Hintergrund. „Ausgewogen“ zeichnet so, wie der Zeichenstil eingestellt ist. „Sauber“ ist wie „Ausgewogen“, aber der Arm bremst an Ecken und engen Bögen. Zum Vergleichen: einmal zeichnen, an der Fotobox auf „Sauber“ stellen, „Nochmal zeichnen“ tippen und beide Blätter nebeneinanderlegen.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Hintergrund', k: 'zeichenroboter_hintergrund_leer_weiss_schlicht_szene_landschaft_berge_kulisse_aus_an_schalter',
      x: 'Im Dashboard: Ereignis → Zeichenroboter → „Zeichenstil“ → „Schlichter Hintergrund passend zum Thema“. Ist der Schalter an, zeichnet der Arm hinter die Personen ein paar einfache Umrisse, zum Beispiel Berge, ein Fußballtor oder eine Burg. Ist er aus, bleibt der Hintergrund weiß. Steht ein Produkt im Hintergrund, zeichnet er nur das Produkt. Bei eigenen Themen wählst du ihn beim Thema: Automatisch (richtet sich nach dem Schalter), Ausführlich, Schlicht oder Keiner.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Logo auf die Kleidung zeichnen', k: 'zeichenroboter_logo_firma_kunde_marke_kleidung_shirt_brust_schild_sponsor_werbung_einfach_png',
      x: 'Im Dashboard: Ereignis → Zeichenroboter → „Logo & Produkte“ → „Logo“ antippen und das Bild auswählen. Fertig: Der Arm zeichnet das Original bei jedem Gast auf die Kleidung, ohne Eintippen und ohne Credits für das Hochladen. Sehr kleine Zeilen lässt er dort weg, weil sie verschmieren würden. „Groß als Schild“ zeigt das ganze Logo vor den Personen. Ist auf der Kleidung kein Platz, zum Beispiel bei großen Gruppen, kommt das Logo auch als Schild.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Eigene Produkte in der Zeichnung', k: 'zeichenroboter_produkt_produkte_png_logo_marke_flasche_hand_halten_kappe_shirt_auto_hintergrund_firma_sponsor_werbung',
      x: 'Im Dashboard: Ereignis → Zeichenroboter → „Logo & Produkte“. Tippe an, was du hast: Dose oder Flasche, Mütze, Kleidung oder Auto, und wähle das Bild aus. Am besten passt ein PNG mit durchsichtigem Hintergrund. Die KI macht daraus einmal eine Strichzeichnung (1 Credit). Steht ein Name auf dem Produkt, trage ihn genau ein. „Beispiel zeichnen“ zeigt das Ergebnis. Bei mehreren Produkten wechseln sie sich ab.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Name auf dem Produkt fehlt', k: 'zeichenroboter_produkt_name_schrift_aufschrift_fehlt_weg_leer_zu_klein_unleserlich_logo_marke_groesse',
      x: 'Der Stift ist etwa einen halben Millimeter dick. Trage den Namen immer genau ein, sonst kann kleine Schrift verschmieren. Ist er für den Stift zu klein, bleibt das Produkt ohne Schrift. In der Hand ist das oft so. Damit der Name aufs Blatt kommt: beim Produkt „Vor den Personen“ und die Größe „Groß“ wählen und den Namen genau eintragen, dann schreibt der Arm ihn in klaren Buchstaben. Oder den Namen gleich unten auf das Papier drucken lassen und „Unten frei für Logo“ wählen.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Foto vom Handy der Gäste', k: 'zeichenroboter_handy_qr_code_gast_eigenes_foto_auswaehlen_schicken_warteschlange_reihe_startbildschirm_karte',
      x: 'Im Dashboard: Ereignis → Zeichenroboter → „Einstellungen“ → „Gäste schicken ein Foto vom eigenen Handy“ (oder an der Fotobox: Einstellungen → Extras → Zeichenroboter). Auf dem Startbildschirm erscheint unten rechts ein QR-Code. Gäste scannen ihn, machen ein Foto oder wählen eins aus dem Handy, suchen das Thema aus und sehen ihren Platz in der Reihe. Der Code gilt nur für das laufende Ereignis.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Nur Zeichnung und Galerie', k: 'zeichenroboter_nur_zeichnung_aufnahme_art_galerie_startbildschirm_qr_code_handy_foto_gif_video_aus',
      x: 'Ist der Zeichenroboter eingeschaltet, gibt es für die Gäste nur noch „Zeichnung“ – Foto, GIF und Video sind dann aus. Jede fertige Zeichnung erscheint im Fotostapel oben links auf dem Startbildschirm. Gäste tippen darauf, sehen alle Zeichnungen des Ereignisses und holen ihre per QR-Code aufs Handy.',
      a: 'robot', d: '' },
    { t: 'Zeichenroboter: Zeichnungen ansehen und nochmal zeichnen', k: 'zeichenroboter_zeichnungen_uebersicht_alle_nochmal_zeichnen_wiederholen_kunde_gast_noch_einmal_liste_galerie',
      x: 'An der Fotobox: Einstellungen → Zeichenroboter → „Alle Zeichnungen“. Dort siehst du jedes Foto mit seiner Zeichnung. „Nochmal zeichnen“ zeichnet dieselbe Zeichnung noch einmal – ohne neue KI und ohne Kosten. Mit iPad steht der Knopf auch direkt unter jedem Foto auf dem Laptop.',
      a: 'robot', d: '' },
    { t: 'Statistik', k: 'statistik_analysen_auswertung_anzahl_fotos_zahlen',
      x: 'Wie viele Fotos, GIFs und Videos an welchem Tag entstanden sind.',
      a: '', d: 'analytics' },
  ];
  const APP_PAGES = { design: 'Bildschirm-Editor', templates: 'Fotolayout', general: 'Allgemein', modes: 'Aufnahme-Arten', camera: 'Kamera',
    voice: 'Virtueller Berater', effects: 'Filter & Effekte', ai: 'AI-Fotos', bg: 'Hintergrund entfernen', guests: 'Umfrage', disc: 'Haftungsausschluss',
    share: 'Teilen', print: 'Drucken', mosaic: 'Fotomosaik', cari: 'Live-Karikatur', videomsg: 'Videonachricht',
    status: 'Upload-Status', remote: 'Fernsteuerung', lang: 'Sprache', windows: 'Windows einrichten', robot: 'Zeichenroboter' };
  const APP_SUBS = { start: 'Startbildschirm', cap: 'Aufnahmebildschirm', share: 'Bildschirm zum Teilen' }, APP_PANELS = { design: 'Design', set: 'Einstellungen' };
  const APP_ACTS = { switch: 'Ereignis wechseln', update: 'Updates', slideshow: 'Slideshow', export: 'Exportieren' };
  const DASH_PAGES = { dash: 'Übersicht', analytics: 'Analysen', layout: 'Fotolayout & Countdown', capture: 'Aufnahme-Arten', voice: 'Virtueller Berater', lang: 'Sprache',
    start: 'Startbildschirm', fx: 'Filter & Effekte', bg: 'Hintergrund entfernen', ai: 'AI-Fotos', survey: 'Umfrage & Haftungsausschluss',
    share: 'Teilen', print: 'Drucken', mosaic: 'Fotomosaik', cari: 'Live-Karikatur', videomsg: 'Videonachricht' };
  const DASH_TABS = { events: 'Ereignisse', devices: 'Geräte', leads: 'Gäste-Daten', licenses: 'Meine Lizenzen' };

  // Ziel zerlegen: Fotobox 'seite:unter:bereich#element' bzw. '@aktion', Dashboard 'seite#einstellung' bzw. 'tab:reiter'
  function appTarget(a) {
    if (!a) return null;
    if (a[0] === '@') return { act: a.slice(1) };
    const [path, focus] = a.split('#'), [page, sub, panel] = path.split(':');
    return { page, sub, panel, focus };
  }
  function dashTarget(d) {
    if (!d) return null;
    if (d.startsWith('tab:')) return { tab: d.slice(4) };
    const [page, focus] = d.split('#');
    return { page, focus };
  }
  // Weg dorthin als Stationen (jede Station ist ein Text der Oberfläche und wird mit übersetzt)
  function appPath(a) {
    const g = appTarget(a); if (!g) return [];
    if (g.act) return ['Startseite', 'Menü', APP_ACTS[g.act] || g.act];
    return ['Menü', APP_PAGES[g.page] || g.page, g.sub && APP_SUBS[g.sub], g.panel && APP_PANELS[g.panel]].filter(Boolean);
  }
  function dashPath(d) {
    const g = dashTarget(d); if (!g) return [];
    return g.tab ? [DASH_TABS[g.tab] || g.tab] : ['Ereignis', DASH_PAGES[g.page] || g.page];
  }

  // Suche: Umlaute wie „ae“, Tippfehler (ein bis zwei Buchstaben) und Wortanfänge zählen auch
  const norm = s => String(s || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i]; let low = i;
      for (let j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); low = Math.min(low, cur[j]); }
      if (low > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function wordScore(w, x) {
    if (x === w) return 1;
    if (x.startsWith(w)) return .85;
    if (w.length >= 4 && x.includes(w)) return .6;
    const max = w.length >= 8 ? 2 : 1;
    if (w.length >= 4 && lev(x, w, max) <= max) return .55;
    if (w.length >= 5 && x.length > w.length && lev(x.slice(0, w.length), w, 1) <= 1) return .45; // Tippfehler am Wortanfang
    return 0;
  }
  // tr: Übersetzung in die Sprache der Oberfläche – dann findet man Themen auch mit Wörtern dieser Sprache
  function search(q, tr = s => s) {
    const qs = norm(q).split(' ').filter(w => w.length >= 2);
    if (!qs.length) return [];
    const res = [];
    for (const t of TOPICS) {
      const fields = [[t.t + ' ' + tr(t.t), 3], [t.k, 2.5], [t.x + ' ' + tr(t.x), 1]].map(([s, wt]) => [norm(s).split(' '), wt]);
      let score = 0, hit = 0;
      for (const w of qs) {
        let best = 0;
        for (const [words, wt] of fields) for (const x of words) { const s = wordScore(w, x) * wt; if (s > best) best = s; }
        if (best) { hit++; score += best; }
      }
      if (hit) res.push({ t, score: score + hit * 4 - (qs.length - hit) * 3 });
    }
    res.sort((a, b) => b.score - a.score);
    return res.filter(r => r.score >= res[0].score * .5).slice(0, 8).map(r => r.t);
  }
  // Häufig gesucht (bei leerem Suchfeld)
  const POPULAR = ['Logo in der Startanimation', 'Fotolayout und Vorlagen', 'Drucker einstellen', 'Anzahl der Kopien', 'QR-Code zum Foto', 'Originalfotos hochladen', 'Kamera auswählen (Webcam oder Canon)', 'Virtueller Berater'];
  const popular = () => POPULAR.map(n => TOPICS.find(t => t.t === n)).filter(Boolean);

  G.FotoboxHelp = { TOPICS, search, popular, appTarget, dashTarget, appPath, dashPath };
})(typeof window !== 'undefined' ? window : globalThis);
