# Anforderungen: Wochentisch (Phase 1)

Status: Entwurf 1.5 · Rolle: Requirements Engineering · Grundlage: `docs/PROJEKT-BRIEF.md`

Änderungen 1.5 (Iteration 5, Druckvariante B, Entscheid PL; markiert «(geändert: Iteration 5)»): Begriffe Kärtchen/Raster, US-01 AK5, US-16 AK1/AK2, US-17 AK3/AK4, US-18 AK1, Druckanleitung (3 pro Feld, alte Ausdrucke), Kärtchenzahl pro Bogen, F4 Schritte 1 und 3; Nachtrag Auftraggeber: alle Druckarten A4 quer (Kärtchen-Bogen 8 × 8 = 64, Erklärblatt quer), US-50 AK2, F17 Schritte 4 und 6. Prüfung durch das RE steht aus.

Änderungen 1.4 (Iteration 4, ergänzt durch Entwicklung im Auftrag der Projektleitung; markiert «(ergänzt: visuelle Hilfen)»; Grundlage `docs/design/visuelle-hilfen.md`, vom Auftraggeber freigegeben): neue Stories US-49 (Wochengrenze sichtbar), US-50 (Leseanleitung und Erklärblatt), US-51 (Einkauf für die nächste Woche); neuer Flow F17; Kapitel 8. Prüfung durch das RE steht aus.

Änderungen 1.3 (Iteration 3, Bedienung iPhone/iPad; von der Projektleitung als gewollt bestätigt; markiert «(geändert: Iteration 3)»; Grundlage `docs/usability-review.md`, `docs/design.md` § 12, `docs/journey-bericht.md`, Entscheide E-D40 … E-D48): Ziel in 1.1; US-01 AK5, US-02 AK4–AK6, US-03 (Fokus, Suche ohne Akzente/Umlaute, Suche leert sich, «Im Feld», Doppeltipp), US-05 AK4, US-23 AK4/AK6, US-25 AK4, US-27 AK1/AK2/AK6, US-28 AK1, US-44 AK2 (Zuordnung ausdrücklich «Umlaute exakt»); neue Stories US-45 (Ansicht «Übersicht»/«Tage»), US-46 (Woche nach Datum wählen), US-47 (Vorschläge aus der Historie), US-48 (Weg in den Familienkalender); NFR-34 (Ausnahme Auswahl), neue NFR-35 (≤ 40 Taps) und NFR-36 (Auswahl mit 100+ Gerichten); Tabelle 4.8; 5.1, F7, F13 (Schritte 7 und 11), neuer Flow F15; Kapitel 7 (O-05, O-18 … O-20, R-14) und 8.

Ergänzung durch Design (8.12.2026, Backlog B-18): Tabelle 4.8 um die Elemente aus dem Usability-Review iPhone/iPad erweitert (markiert «(ergänzt durch Design: Usability iPhone/iPad …)»); keine bestehenden Namen geändert. Offen für das RE: US-27 AK6 (Ersetzen bei gleicher UID) auf iOS nicht gesichert, siehe `docs/usability-review.md` Kapitel 4.
Änderungen 1.2 (Iteration 2, Nachtrag RE nach Testbericht Kapitel 8, B-12): Text-Export/-Import B-07 (markiert «(ergänzt: Text-Export)»): Abschnitt 4.7.1 mit US-42 … US-44 (Entscheid Projektleitung «Nur Gerichte» = Abgleich statt Ersetzen, T-15), US-30 AK5/AK6, NFR-34 Doppeltipp-Schutz (T-16), Flows F13 und F14, Tabelle 4.8, A-01, O-02, O-16/O-17, Kapitel 8.
Änderungen 1.1.1 (Iteration 2, Entwicklung im Auftrag der Projektleitung): A-03, A-04, US-40 AK4/AK5 (Papier 160–250 g/m², Abstand 30–40 cm, Entscheide D-06/D-08), F8 (`meals` statt `weeks`).
Änderungen 1.1: einstellbarer Wochenbeginn (markiert «(ergänzt: Wochenbeginn)»), Anleitung Drucken und Scannen («(ergänzt: Druckanleitung)»), Anzahl Exemplare pro Gericht beim Kärtchen-Druck («(ergänzt: Mehrfachdruck)»).

Verbindlichkeit: «muss» = Pflicht für Phase 1, «soll» = erwünscht, Abweichung im Testbericht begründen.
Alle Beispieldaten in diesem Dokument sind frei erfunden.

---

## 1 Produktvision, Zielgruppe, Abgrenzung

### 1.1 Vision

Wochentisch macht die Essensplanung einer Familie für Mittag- und Abendessen sichtbar und gemeinsam
gestaltbar. Geplant wird wahlweise direkt auf iPhone/iPad oder physisch mit Kärtchen auf einem
ausgedruckten Wochenraster, das per Foto in die App übernommen wird. Die fertige Woche landet als
Kalendertermine im Familienkalender. Alles läuft auf dem Gerät, ohne Konto, ohne Server, ohne Kosten.

Ziel für die Bedienung (geändert: Iteration 3): Auf dem iPhone sieht man die ganze Woche auf einen Blick, und eine Woche mit 10 Mahlzeiten ist mit höchstens 40 Taps geplant (NFR-35), auch mit 100 und mehr Gerichten (NFR-36). Der Weg der fertigen Woche in den bestehenden, geteilten Apple-Familienkalender wird in der App erklärt (US-48).

### 1.2 Zielgruppe

- **Eltern** planen, pflegen die Gerichteliste, drucken Raster und Kärtchen, importieren Fotos, exportieren in den Kalender.
- **Kinder** (ab ca. 6 Jahren) legen Kärtchen auf das Raster und wählen Gerichte mit aus; sie bedienen die App höchstens gelegentlich.
- Geräte: iPhone (hoch), iPad (hoch und quer), Safari iOS/iPadOS 26, installiert als Web-App.

### 1.3 Abgrenzung Phase 1 (nicht im Umfang)

- Kein Benutzerkonto, keine Anmeldung, keine Mehrbenutzer-Synchronisation, kein Server-Sync, keine Cloud.
- Keine Rezepte, Zutaten, Nährwerte, Einkaufsliste, Mengen- oder Portionenplanung.
- Kein abonnierbarer Kalender (kein webcal-Feed); nur einmaliger .ics-Export pro Woche.
- Keine native App (Capacitor/App Store folgt in Phase 2; Architektur darf das nicht verbauen).
- Keine KI- oder Server-Bilderkennung; keine Texterkennung (OCR) handgeschriebener Kärtchen.
- Keine weiteren Mahlzeiten (Frühstück, Zvieri); keine Mehrsprachigkeit (nur Deutsch CH).
- Keine Push-Mitteilungen, keine Erinnerungen.

---

## 2 Personas (erfunden)

**P1 «Planerin» – Mutter, 41, Teilzeit berufstätig.** Plant am Sonntagabend die Woche auf dem iPad,
nutzt den Familienkalender auf dem iPhone. Will in unter 5 Minuten fertig sein, wiederkehrende Wochen
als Vorlage nutzen. Technisch sicher, aber ungeduldig bei Fehlermeldungen ohne Lösungshinweis.

**P2 «Mitplaner» – Vater, 44.** Druckt gern, mag das physische Raster am Kühlschrank. Fotografiert
das gelegte Raster mit dem iPhone, oft schräg und bei Küchenlicht. Erwartet, dass der Import
«einfach geht» und Fehler konkret benannt werden.

**P3 «Kärtchenlegerin» – Kind, 8.** Liest Gerichtnamen, erkennt Kategorien an der Farbe, legt
Kärtchen. Beschriftet leere Kärtchen selbst («Kürbissuppe»). Bedient die App nur unter Aufsicht;
grosse Touch-Ziele und klare Symbole helfen.

---

## 3 Begriffe

| Begriff | Bedeutung |
|---|---|
| Mahlzeit | Kalenderdatum × Mittag/Abend, z. B. «Fr 4. Dez. 2026 Abend». Gerichte werden pro Mahlzeit (Datum + Mittag/Abend) gespeichert, nicht pro Woche. (ergänzt: Wochenbeginn) |
| Wochenbeginn | Einstellung Wochentag (Mo–So) × Mahlzeit (Mittag/Abend), Vorgabe **Montag Mittag**. Legt fest, mit welcher Mahlzeit eine Planwoche beginnt. (ergänzt: Wochenbeginn) |
| Woche (Planwoche) | Fenster von **14 aufeinanderfolgenden Mahlzeiten** ab dem Wochenbeginn; bei Vorgabe Montag Mittag = Montag Mittag bis Sonntag Abend. Bei Wochenbeginn Freitag Abend z. B. Fr 4. Dez. Abend bis Fr 11. Dez. Mittag. Anzeige als «KW n · d.–d. Monat JJJJ» (Regel US-37). Wo dieses Dokument «Woche» sagt, ist die Planwoche gemeint. (geändert: Wochenbeginn) |
| Position | Platz einer Mahlzeit in der Planwoche, 0 (erste Mahlzeit ab Wochenbeginn) bis 13. (ergänzt: Wochenbeginn) |
| Feld | Eine Mahlzeit innerhalb der angezeigten Planwoche; 14 Felder pro Woche. Innerhalb einer Planwoche kommt jede Kombination Wochentag × Mahlzeit genau einmal vor, darum bleibt die Bezeichnung «Freitag Abend» eindeutig. (geändert: Wochenbeginn) |
| Gericht | Name (1–80 Zeichen), Kategorie, Kärtchen-Nummer 0–239 oder «ohne Nr.». |
| Kategorie | Hauptgericht, Beilage, Gemüse & Salat, Kalt & einfach, Spezial (je eine Farbe). |
| Kärtchen | Gedrucktes Gericht 36,1 × 22 mm mit ArUco-Marker 13 mm (Wörterbuch ARUCO_MIP_36h12) der Kärtchen-Nummer (geändert: Iteration 5). |
| Leeres Kärtchen | Kärtchen mit reservierter Nummer ohne Gericht, zum Selbstbeschriften. |
| Raster | Wochenraster A4 quer mit Eckmarkern 244 (oben links), 245 (oben rechts), 246 (unten links), 247 (unten rechts); Raster bis Iteration 4 mit 240–243 gelten als veraltet (geändert: Iteration 5). |
| Vorlage | Gespeicherte Belegung der 14 Felder mit Name, unabhängig vom Datum; gespeichert nach Position 0–13 (nicht nach Wochentag). (geändert: Wochenbeginn) |
| Exemplare | Anzahl gedruckter Kärtchen desselben Gerichts; alle Exemplare tragen dieselbe Kärtchen-Nummer. (ergänzt: Mehrfachdruck) |
| Ersetzen / Ergänzen | Ersetzen: Ziel-Woche wird zuerst geleert. Ergänzen: Gerichte werden an bestehende Felder angehängt. |

---

## 4 Funktionale Anforderungen (User Stories)

Format: Als … möchte ich …, damit … · AK = Akzeptanzkriterien (alle müssen erfüllt sein).

### 4.1 Woche

**US-01 Woche anzeigen** – Als Elternteil möchte ich die aktuelle Woche mit allen 14 Feldern sehen, damit ich den Plan überblicke.
- AK1: Beim Start wird die aktuelle Planwoche angezeigt (lokale Zeit; Regel bei abweichendem Wochenbeginn: US-37 AK3). (geändert: Wochenbeginn)
- AK2: Kopfzeile zeigt die Wochenbezeichnung, z. B. «KW 50 · 7.–13. Dez. 2026» (Bildungsregel US-37 AK1). (geändert: Wochenbeginn)
- AK3: Jedes Feld ist eindeutig einem Kalenderdatum zugeordnet, sichtbar mit Wochentag und Datum («Montag 7. Dez.»); alle Felder mit dem heutigen Datum sind hervorgehoben (nicht nur über Farbe). (geändert: Wochenbeginn)
- AK4: Jedes Feld zeigt seine Gerichte in gespeicherter Reihenfolge mit Kategoriefarbe; leere Felder zeigen eine Hinzufügen-Schaltfläche.
- AK5: iPad quer (1180×820): alle 14 Felder ohne Scrollen sichtbar (Raster 7 Spalten × 2 Zeilen; Darstellung bei Wochenbeginn mitten am Tag: Design-Anforderung DA-01 in 4.1.1). iPhone (390×844) und iPad hoch: Ansicht nach US-45 – «Übersicht» (Tabelle der ganzen Woche, Vorgabe iPhone) oder «Tage» (vertikal scrollbare Liste, Vorgabe iPad hoch); kein horizontales Scrollen der Seite. (geändert: Wochenbeginn; geändert: Iteration 3)
- AK6: Die Felder erscheinen in Positionsreihenfolge 0–13 (zeitlich), beginnend mit der Mahlzeit des Wochenbeginns. (ergänzt: Wochenbeginn)

**US-02 Woche navigieren** – Als Elternteil möchte ich zu vorherigen/nächsten Wochen wechseln, damit ich vorausplanen kann.
- AK1: Schaltflächen «Vorherige Woche» und «Nächste Woche» verschieben das Fenster um genau 14 Mahlzeiten (= 7 Tage); der Wochenbeginn bleibt erhalten. (geändert: Wochenbeginn)
- AK2: «Heute» springt zur aktuellen Planwoche (US-37 AK3) zurück; nur sichtbar/aktiv, wenn eine andere Woche angezeigt wird. (geändert: Wochenbeginn)
- AK3: Jahreswechsel korrekt: Woche ab 28.12.2026 wird als «KW 53 · 28. Dez.–3. Jan. 2027» angezeigt (Wochenbeginn Montag Mittag; für andere Wochenbeginne siehe US-37 AK2).
- AK4: Die zuletzt angezeigte Woche bleibt bei Neuladen nicht erhalten; Start immer in der aktuellen Woche. Der aufgerufene Bereich (Route, z. B. `#/gerichte`) bleibt dagegen erhalten; offene Dialoge sind nach dem Neuladen geschlossen, nicht gespeicherte Eingaben verworfen (E-D46, F13 Schritt 11). (geändert: Iteration 3)
- AK5: In der Ansicht «Übersicht» (US-45) wechselt horizontales Wischen auf der Tabelle die Woche (nach links = «Nächste Woche», nach rechts = «Vorherige Woche»; mind. 60 px waagrecht, weniger als 30 px senkrecht). Das ist eine zusätzliche Bedienung; die Schaltflächen bleiben. (geändert: Iteration 3)
- AK6: Eine beliebige Woche ist über die Wochenbezeichnung direkt wählbar (US-46), ohne wiederholtes «Nächste Woche» (Journey U-09). (geändert: Iteration 3)

**US-03 Gericht zu Feld hinzufügen** – Als Elternteil möchte ich einem Feld ein bestehendes Gericht zuordnen.
- AK1: Antippen von «Hinzufügen» in einem Feld (in der Übersicht: Antippen des Feldes, US-45) öffnet einen Auswahldialog mit Titel «Montag Mittag» (Tag + Mahlzeit des Feldes); das Datum des Feldes ist im Dialog sichtbar («7. Dez.»). Das Suchfeld «Gericht suchen» hat beim Öffnen den Fokus (die Tastatur ist sofort bereit; VoiceOver nennt zuerst den Dialognamen). Auf dem iPhone ist die Auswahl ein Sheet mit Grabber, das auch Wischen nach unten schliesst; auf dem iPad öffnet sie im Raster und in «Tage» als Popover neben dem Feld. (geändert: Wochenbeginn; geändert: Iteration 3)
- AK2: Suche (geändert: Iteration 3; ersetzt «Umlaute exakt»): Teilstring, ohne Gross-/Kleinschreibung, ohne Akzente und andere diakritische Zeichen, «ae»/«oe»/«ue» gelten als «ä»/«ö»/«ü». Beispiele: «alpler» findet «Älplermagronen», «rosti» findet «Rösti», «gemuese» und «gemuse» finden «Ofengemüse», «RUEBLI» findet «Rüebli». Reihenfolge der Treffer: (1) Name beginnt mit dem Suchtext, (2) ein Wort des Namens beginnt damit, (3) Name enthält ihn; innerhalb jeder Stufe alphabetisch (deutsche Sortierung). Mit Suchtext zeigt der Dialog eine einzige Liste «Treffer» mit Anzahl (nicht nach Kategorie gruppiert, Kategorie über die Farbe), die Trefferstelle ist markiert, die Kategorie-Filter sind ausgeblendet. Ohne Suchtext: «Vorschläge» (US-47), danach «Alle Gerichte», nach Kategorie gruppiert, mit Filter. Die gleiche Suche gilt in «Gerichte» (US-12) und beim Kärtchen-Druck (US-41). Nicht betroffen: Duplikatprüfung (US-04 AK4) und Zuordnung beim Abgleich (US-44 AK2) bleiben «Umlaute exakt».
- AK3: Antippen eines Gerichts fügt es am Ende des Feldes an und speichert sofort; danach ist das Suchfeld leer und behält den Fokus (geändert: Iteration 3). Die Taste «Suchen»/Enter fügt das Gericht hinzu, wenn es genau einen Treffer gibt, sonst nichts. Jede Hinzufügung wird angesagt («Pizza hinzugefügt.», `aria-live`). Der Dialog bleibt für weitere Auswahlen offen, bis «Fertig» gewählt wird (oder Wischen nach unten bzw. Klick ausserhalb des Popovers, AK1).
- AK4: Dasselbe Gericht darf mehrfach im selben Feld und in mehreren Feldern stehen (durch getrennte Tipps). Ein Doppeltipp auf dieselbe Zeile (zweiter Tipp innerhalb von 400 ms) fügt das Gericht nur einmal hinzu (geändert: Iteration 3, E-D41, NFR-34).
- AK5: Es gibt keine Obergrenze pro Feld; ab dem 4. Gericht zeigt das Feld den Hinweis «Passt gedruckt nicht mehr ins Raster» (max. 3 Kärtchen pro Feld, Druckvariante B). (geändert: Iteration 5)
- AK6 (geändert: Iteration 3): Ist das Feld belegt, zeigt der Dialog oben den Abschnitt «Im Feld» als Liste der Gerichte in Feldreihenfolge (Chips mit Kategoriefarbe), je mit «<Gericht> entfernen» (Wirkung wie US-05: nur dieser Eintrag, Meldung mit «Rückgängig»). Nach dem Entfernen erhält der nächste Chip den Fokus, sonst das Suchfeld. Die Reihenfolge ändert man in «Tage» bzw. im Raster (US-06).
- AK7 (geändert: Iteration 3): iPhone 375×667 mit eingeblendeter Bildschirmtastatur (291 px): Mit Suchtext sind mindestens 4 Trefferzeilen sichtbar. Scrollen der Liste schliesst die Tastatur.

**US-04 Neues Gericht direkt anlegen** – Als Elternteil möchte ich beim Hinzufügen ein noch nicht vorhandenes Gericht anlegen.
- AK1: Liefert die Suche keinen exakten Treffer, erscheint «„<Suchtext>“ neu anlegen».
- AK2: Danach Kategorie wählen (Vorgabe: Hauptgericht) und bestätigen; das Gericht erhält die kleinste freie Kärtchen-Nummer und wird sofort ins Feld eingefügt.
- AK3: Name wird getrimmt, max. 80 Zeichen; leerer Name ist nicht möglich.
- AK4: Existiert ein Gericht mit gleichem Namen (ohne Gross-/Kleinschreibung), wird kein Duplikat angelegt, sondern das bestehende vorgeschlagen.

**US-05 Gericht aus Feld entfernen** – Als Elternteil möchte ich ein Gericht aus einem Feld entfernen.
- AK1: Jeder Eintrag hat eine Entfernen-Aktion (zugänglicher Name «<Gericht> entfernen»); Entfernen wirkt nur auf diesen einen Eintrag.
- AK2: Kein Bestätigungsdialog; stattdessen Meldung «Entfernt» mit «Rückgängig» (mind. 5 s sichtbar).
- AK3: Das Gericht selbst bleibt in der Gerichteliste.
- AK4 (geändert: Iteration 3): In der Ansicht «Übersicht» (US-45) hat das Feld keine eigenen Entfernen-Aktionen; entfernt wird im Abschnitt «Im Feld» der Auswahl (US-03 AK6) mit gleicher Wirkung. In «Tage» und im Raster bleibt die Entfernen-Aktion am Eintrag.

**US-06 Reihenfolge im Feld ändern** – Als Elternteil möchte ich die Reihenfolge der Gerichte in einem Feld ändern (z. B. Hauptgericht zuoberst).
- AK1: Ziehen (Drag & Drop, Touch) innerhalb eines Feldes ändert die Reihenfolge.
- AK2: Gleichwertige Alternative ohne Ziehen: Aktionen «Nach oben» / «Nach unten» je Eintrag (auch für VoiceOver).
- AK3: Die Reihenfolge wird gespeichert und in Druck-Übersicht und iCal (Reihenfolge der Namen) übernommen.
- AK4 (soll): Ziehen in ein anderes Feld verschiebt das Gericht.

**US-07 Woche leeren** – Als Elternteil möchte ich alle Felder der angezeigten Woche auf einmal leeren.
- AK1: Aktion «Woche leeren» fragt nach: «Alle 14 Felder der KW n leeren?» mit «Leeren» / «Abbrechen»; bei abweichendem Wochenbeginn nennt die Frage zusätzlich den Datumsbereich («Alle 14 Felder der KW 50 (4.–11. Dez.) leeren?»). Geleert werden genau die 14 Mahlzeiten der Planwoche, keine anderen Mahlzeiten derselben Kalendertage. (geändert: Wochenbeginn)
- AK2: Nach «Leeren» sind alle Felder leer; Meldung mit «Rückgängig» stellt den vorherigen Stand wieder her.
- AK3: Bei bereits leerer Woche ist die Aktion deaktiviert.

**US-08 Woche kopieren** – Als Elternteil möchte ich eine Woche in eine andere Woche kopieren.
- AK1: Aktion «Woche kopieren» bietet als Ziel die nächste Woche an (Vorgabe) und erlaubt die Wahl einer anderen Woche (±52 Wochen).
- AK2: Ist die Ziel-Woche nicht leer, muss «Ersetzen» oder «Ergänzen» gewählt werden; bei leerer Ziel-Woche entfällt die Frage.
- AK3: Nach dem Kopieren bietet die App «Zur Woche wechseln» an.
- AK4: Kopiert wird positionsweise: Position p der Quell-Planwoche → Position p der Ziel-Planwoche (Datum + 7 Tage × Wochenabstand, gleiche Mahlzeit). Ziele werden als Planwochen mit Bezeichnung nach US-37 angeboten; «Ersetzen» leert nur die 14 Mahlzeiten der Ziel-Planwoche. (ergänzt: Wochenbeginn)

**US-45 Ansicht der Woche: «Übersicht» und «Tage»** (geändert: Iteration 3) – Als Elternteil möchte ich auf dem iPhone die ganze Woche auf einen Blick sehen, damit ich (und die Kinder) Lücken und den Plan erkennen, ohne zu scrollen.
- AK1: Auf iPhone und iPad hoch steht unter dem Wochenkopf die Auswahl «Ansicht» mit «Übersicht» und «Tage». Vorgabe: iPhone (Breite < 700 px) «Übersicht», iPad hoch (700–1023 px) «Tage». Im Raster (iPad quer, US-01 AK5) gibt es keine Auswahl.
- AK2: Die gewählte Ansicht wird auf dem Gerät gemerkt (`wochentisch:ui.weekView`) und gilt nach Neuladen weiter; sie gehört nicht zu den Nutzdaten (nicht im Datenexport).
- AK3: «Übersicht» ist eine Tabelle: eine Zeile pro Kalendertag mit Kurzname und Datum («Mo» «7.», zugänglich «Montag 7. Dez.»), Spalten «Mittag» und «Abend». Heute ist hervorgehoben, nicht nur über Farbe (Wort «heute»). Auf 390×844 ist die Woche mit bis zu 2 Gerichten je Feld ohne Scrollen sichtbar; auf 375×667 ohne horizontales Scrollen.
- AK4: Jedes Feld der Übersicht ist ein einziger Knopf, der die Auswahl dieses Feldes öffnet (US-03): belegt «Montag Mittag bearbeiten» mit Beschreibung Datum + Gerichte («7. Dez.: Spaghetti Bolognese, Gemischter Salat»), leer «Hinzufügen: Montag Mittag». Ein Feld zeigt höchstens 2 Gerichte (Name nie abgeschnitten); ab 3 Gerichten das erste und «+n weitere» (z. B. «+2 weitere»).
- AK5: Bei Wochenbeginn ≠ Montag Mittag gelten Reihenfolge und Kennzeichnung nach US-37 AK5 und DA-01 (Halbtag ohne Knopf mit Hinweis auf die Vor- bzw. Folgewoche, Start und Ende markiert).
- AK6: Unter der Tabelle steht bei nicht leerer Woche «In Kalender exportieren» (US-48). Wischen wechselt die Woche (US-02 AK5). Ziehen und «nach oben/unten» gibt es nur in «Tage» und im Raster (US-06); entfernt wird in der Auswahl (US-05 AK4).
- AK7: «Tage» entspricht der bisherigen Liste (US-01 AK5); die Flows F1–F14 laufen auf V1/V3 in «Tage» (5.1).

**US-46 Woche nach Datum wählen** (geändert: Iteration 3, Journey U-09) – Als Elternteil möchte ich direkt zu einer Woche weit voraus oder zurück springen, damit ich nicht zehnmal «Nächste Woche» tippen muss.
- AK1: Die Wochenbezeichnung im Kopf (US-01 AK2) ist ein Knopf (Name = Wochenbezeichnung, Beschreibung «Antippen, um eine Woche nach Datum zu wählen»); Antippen öffnet den Dialog «Woche wählen».
- AK2: Der Dialog hat das Datumsfeld «Datum» (Vorgabe: ein Datum der angezeigten Woche, Fokus beim Öffnen), darunter die Bezeichnung der Planwoche zum gewählten Datum (aktualisiert bei jeder Änderung, `aria-live`; z. B. 28.3.2027 → «KW 12 · 22.–28. März 2027»), die Schaltflächen «Zur Woche», «Heute» und «Abbrechen».
- AK3: «Zur Woche» zeigt die Planwoche, die die Mahlzeit Mittag des gewählten Datums enthält (Wochenbeginn nach US-37; bei Wochenbeginn Fr Abend liefert Fr 11.12.2026 «KW 50 · 4.–11. Dez. 2026»). «Heute» zeigt die aktuelle Planwoche (US-02 AK2). «Abbrechen»/Escape ändert nichts. Danach liegt der Fokus wieder auf der Wochenbezeichnung.
- AK4: Ein leeres oder ungültiges Datum ändert nichts und erzeugt keinen Fehler.

**US-47 Vorschläge aus der Historie** (geändert: Iteration 3) – Als Elternteil möchte ich die Gerichte, die wir oft oder zuletzt an diesem Tag hatten, ohne Suchen antippen können, weil wir meist aus denselben 15–20 Gerichten planen.
- AK1: Bei leerem Suchfeld zeigt die Auswahl (US-03) oben den Abschnitt «Vorschläge» mit höchstens 6 Gerichten, gleiche Zeilen wie die Liste.
- AK2: Reihenfolge: zuerst Gerichte, die in den letzten 4 Planwochen im selben Feld (Wochentag + Mahlzeit) standen, neueste zuerst, mit Hinweis «letzten Mi Abend» bzw. «vor 2 Wochen»; aufgefüllt mit den häufigsten Gerichten der letzten 8 Wochen, Hinweis «oft». Gerichte, die schon im Feld stehen, und gelöschte Gerichte erscheinen nicht; jedes Gericht höchstens einmal.
- AK3: Ohne passende Historie fehlt der Abschnitt. Mit Suchtext ist er ausgeblendet.
- AK4: Quelle sind ausschliesslich die gespeicherten Mahlzeiten; es entsteht kein neues Datenfeld, der Datenexport bleibt unverändert.
- AK5: Antippen eines Vorschlags wirkt wie Antippen in der Liste (US-03 AK3/AK4); danach verschwindet es aus den Vorschlägen.

### 4.1.1 Wochenbeginn (ergänzt: Wochenbeginn)

Hintergrund (Auftraggeber): Bei manchen Familien beginnt die Planungs- und Einkaufswoche nicht am Montag, z. B. am Freitag Abend: Der Freitag Mittag gehört noch zur alten Woche, der Freitag Abend schon zur neuen. Festgelegt (Projektleitung): Mahlzeiten werden pro Kalenderdatum gespeichert; eine Planwoche ist das Fenster von 14 aufeinanderfolgenden Mahlzeiten ab dem Wochenbeginn; Vorlagen speichern Positionen 0–13; eine Änderung des Wochenbeginns verschiebt keine gespeicherten Mahlzeiten, nur das Fenster.

**US-36 Wochenbeginn einstellen** – Als Elternteil möchte ich festlegen, mit welchem Wochentag und welcher Mahlzeit meine Planwoche beginnt, damit Plan, Einkauf und Kalender zu unserem Rhythmus passen.
- AK1: Die Einstellung liegt im Bereich «Mehr» (Abschnitt Planung) unter «Wochenbeginn»; Auswahl Wochentag (Montag … Sonntag) × Mahlzeit (Mittag / Abend), also 14 Möglichkeiten. Vorgabe: Montag Mittag.
- AK2: Eine Vorschau zeigt die Spanne der Planwoche als Kurzform erste – letzte Mahlzeit: «Deine Woche: Fr Abend – Fr Mittag»; bei Vorgabe «Deine Woche: Mo Mittag – So Abend»; bei Mo Abend «Deine Woche: Mo Abend – Mo Mittag». Die Vorschau aktualisiert sich sofort bei jeder Auswahl und wird für VoiceOver angekündigt (`aria-live`).
- AK3: Gespeichert wird sofort bei Auswahl (wie die Kalender-Einstellungen, US-28); Bestätigung «Gespeichert».
- AK4: Bei einer Änderung erscheint der Hinweis «Wochenbeginn geändert. Alle geplanten Mahlzeiten bleiben an ihrem Datum – nur die Einteilung der Wochen ändert sich. Drucke ein neues Wochenraster, das alte passt zum bisherigen Wochenbeginn.» Es geht nichts verloren: Die gespeicherten Mahlzeiten (Datum, Mittag/Abend, Gerichte, Reihenfolge) sind vor und nach der Änderung identisch; Vorlagen bleiben unverändert (Positionen 0–13).
- AK5: Nach der Änderung zeigt der Bereich «Woche» die aktuelle Planwoche nach neuem Wochenbeginn (US-37 AK3).
- AK6: Der Wochenbeginn ist Teil der Einstellungen im Datenexport/-import (US-29, US-30) und wird bei «Alle Daten löschen» auf Montag Mittag zurückgesetzt. Ältere Exportdateien ohne Wochenbeginn ergeben Montag Mittag.

**US-37 Planwoche anzeigen und navigieren** – Als Elternteil möchte ich die Woche gemäss meinem Wochenbeginn sehen und wechseln, damit ich immer genau die Mahlzeiten meiner Planungswoche vor mir habe.
- AK1: Wochenbezeichnung «KW n · <erstes Datum>–<letztes Datum> <Jahr>» mit erstem und letztem Kalenderdatum des Fensters, Monat nur wo nötig, Jahr am Ende (Format wie US-01 AK2): Wochenbeginn Fr Abend, Fenster ab 4.12.2026 → «KW 50 · 4.–11. Dez. 2026»; ab 11.12.2026 → «KW 51 · 11.–18. Dez. 2026»; ab 27.11.2026 → «KW 49 · 27. Nov.–4. Dez. 2026». Die KW ist die ISO-Kalenderwoche der Mahlzeit an Position 7 (8. Mahlzeit; liegt immer in der KW mit den meisten Mahlzeiten des Fensters, bei Gleichstand 7/7 in der späteren). Bei Montag Mittag ergibt das die bisherige Bezeichnung.
- AK2: Jahreswechsel: Wochenbeginn Fr Abend, Fenster Fr 25.12.2026 Abend – Fr 1.1.2027 Mittag → «KW 53 · 25. Dez.–1. Jan. 2027»; nächstes Fenster → «KW 1 · 1.–8. Jan. 2027». Das Jahr in Dateinamen (iCal) ist das ISO-Jahr dieser KW.
- AK3: Aktuelle Planwoche = das Fenster, das die aktuelle Mahlzeit enthält. Aktuelle Mahlzeit: heutiges Datum, vor 14:00 Uhr Mittag, ab 14:00 Uhr Abend (lokale Zeit). Beispiel Wochenbeginn Fr Abend: Fr 11.12.2026 10:00 → «KW 50 · 4.–11. Dez. 2026»; Fr 11.12.2026 14:00 → «KW 51 · 11.–18. Dez. 2026». Bei Wochenbeginn mit Mittag (z. B. Vorgabe) ist die Uhrzeit ohne Einfluss (Umbruch um Mitternacht, bisheriges Verhalten). (Regel 14:00 siehe O-13.)
- AK4: «Heute»-Markierung: Alle Felder der angezeigten Planwoche, deren Datum heute ist, sind hervorgehoben; ist heute der Umbruchtag, ist in jeder der beiden Planwochen nur das eine Feld mit heutigem Datum markiert (z. B. Fr 11. Dez. Mittag in KW 50, Fr 11. Dez. Abend in KW 51).
- AK5: Jedes Feld zeigt sein Datum; Kalendertage, die nur mit einer Mahlzeit im Fenster liegen (erster und letzter Tag bei Beginn Abend), sind als solche erkennbar, ohne dass die fehlende Mahlzeit wie ein leeres Feld der Woche wirkt (Gestaltung: DA-01).
- AK6: Navigation, «Heute» und Neuladen verhalten sich wie US-02, bezogen auf Planwochen.

**US-38 Wochenfunktionen arbeiten mit der Planwoche** – Als Elternteil möchte ich, dass Vorlagen, Kopieren, Kalender und Druck genau meine Planwoche verwenden.
- AK1: Vorlage speichern (US-09) speichert die 14 Mahlzeiten der angezeigten Planwoche als Positionen 0–13; Vorschlag «Vorlage KW n» mit KW nach US-37 AK1.
- AK2: Vorlage anwenden (US-10) legt Position p auf Position p der angezeigten Planwoche, unabhängig vom Wochenbeginn beim Speichern. Folge (bewusst): Eine unter Montag Mittag gespeicherte Vorlage beginnt bei Wochenbeginn Fr Abend am Freitag Abend; die mitgelieferte «Beispielwoche» ebenfalls. Die Vorschau einer Vorlage (US-11 AK1) beschriftet die 14 Felder mit Wochentag + Mahlzeit gemäss aktuellem Wochenbeginn (ohne Datum).
- AK3: Woche leeren (US-07) und Woche kopieren (US-08 AK4) betreffen genau die 14 Mahlzeiten der Planwoche(n); Mahlzeiten ausserhalb, auch am selben Kalendertag, bleiben unverändert.
- AK4: iCal (US-27) exportiert genau die belegten der 14 Mahlzeiten des Fensters, keine weiteren Mahlzeiten derselben Kalendertage; Dateiname mit KW und ISO-Jahr nach US-37 AK1/AK2; UID weiterhin pro Datum + Mahlzeit (`<JJJJMMTT>-<M|A>@wochentisch`), damit ein erneuter Export nach Änderung des Wochenbeginns dieselben Termine ersetzt statt verdoppelt.
- AK5: Wochenübersicht-Druck (US-19): Titel = Wochenbezeichnung nach US-37 AK1, enthält genau die 14 Mahlzeiten des Fensters, jedes Feld eindeutig einem Datum zugeordnet (DA-01); Wochenwähler der Druckseite nach Planwochen.
- AK6: Gericht-Verwendungszählung (US-15) zählt weiterhin Mahlzeiten (Felder) und Vorlagen, unabhängig vom Wochenbeginn.

**US-39 Foto-Import mit Wochenbeginn** – Als Elternteil möchte ich, dass ein fotografiertes Raster auf die richtigen Daten übernommen wird, auch wenn meine Woche nicht am Montag beginnt.
- AK1: Das leere Wochenraster (US-16) wird für den eingestellten Wochenbeginn gedruckt: 14 Felder mit Wochentag + Mahlzeit in Positionsreihenfolge, ohne Datum (wiederverwendbar), und dem Text «Wochenbeginn: <Wochentag> <Mahlzeit>» (z. B. «Wochenbeginn: Freitag Abend»). Zusätzlich trägt das Raster den Wochenbeginn maschinenlesbar (Kodierung: Architektur, O-11), ohne die Eckmarker (seit Iteration 5: 244–247) und die Druckgeometrie der Felder für Kärtchen einzuschränken.
- AK2: Zuordnung beim Import: Feld des Rasters → Position 0–13 → Datum + Mahlzeit der gewählten Ziel-Planwoche. Die Ziel-Planwoche wird wie bisher gewählt (US-25 AK1; Vorgabe angezeigte Woche) und in der Prüfansicht mit Spanne angezeigt: «KW 50 · Fr 4. Dez. Abend – Fr 11. Dez. Mittag».
- AK3: Die Prüfansicht (US-23 AK2) beschriftet jedes Feld der erkannten Woche mit Wochentag, Datum und Mahlzeit der Ziel-Planwoche («Freitag 4. Dez. Abend»); ein Wechsel der Ziel-Planwoche aktualisiert die Beschriftung sofort.
- AK4: Wurde das Raster für einen anderen Wochenbeginn gedruckt als eingestellt (maschinenlesbar erkannt), übernimmt die App die Zuordnung des gedruckten Rasters und fragt nach der Planwoche: Hinweis «Dieses Raster wurde für den Wochenbeginn Montag Mittag gedruckt (eingestellt: Freitag Abend).»; die Ziel-Auswahl bietet dann Wochen nach dem gedruckten Wochenbeginn an (z. B. «Mo 7. Dez. Mittag – So 13. Dez. Abend»), Vorgabe ist diejenige, die die meisten Mahlzeiten mit der angezeigten Planwoche teilt (bei Gleichstand die spätere). «Ersetzen» leert genau diese 14 Mahlzeiten. Nach «Übernehmen» zeigt die App die Planwoche (nach eingestelltem Wochenbeginn), die die erste übernommene Mahlzeit enthält.
- AK5: Ein Raster ohne maschinenlesbaren Wochenbeginn (gedruckt vor dieser Änderung) gilt als «Montag Mittag»; ist ein anderer Wochenbeginn eingestellt, gilt AK4.
- AK6: «Ersetzen» (US-25 AK2) leert nur die 14 Mahlzeiten der Ziel-Planwoche; Mahlzeiten ausserhalb, auch am selben Kalendertag, bleiben unverändert.

**DA-01 Anforderung an das Design (offen, Entscheid Designer):** Wie die 14 Mahlzeiten einer Planwoche mit Beginn mitten am Tag dargestellt werden – im Wochenraster 7 × 2 (iPad quer), in der Liste (iPhone, iPad hoch), auf dem gedruckten Wochenraster (A4 quer, mit Kärtchen-Feldern 71 mm hoch gemäss `js/layout.js`), in der Wochenübersicht zum Aufhängen und in der Prüfansicht des Foto-Imports –, entscheidet das Design. Verbindlich ist nur:
- jedes Feld zeigt eindeutig, zu welchem Datum (am Bildschirm und in der Wochenübersicht) bzw. zu welchem Wochentag und welcher Mahlzeit (leeres Raster) es gehört; insbesondere dürfen die beiden Felder mit gleichem Wochentag (z. B. Freitag Abend am Anfang, Freitag Mittag am Ende) nicht verwechselbar sein;
- die zeitliche Reihenfolge (Position 0–13) ist erkennbar, Anfang und Ende der Planwoche sind markiert;
- bei Vorgabe Montag Mittag bleibt die bisherige Darstellung (Mo–So × Mittag/Abend) erhalten;
- US-01 AK5 (iPad quer ohne Scrollen, iPhone ohne horizontales Scrollen), NFR-15/16 und die Feldgeometrie für die Erkennung (NFR-09) gelten weiter; ein für einen Wochenbeginn gedrucktes Raster muss auch Kindern (P3) zeigen, wohin welches Kärtchen gehört.

**US-49 Wochengrenze sichtbar** (ergänzt: visuelle Hilfen) – Als Familienmitglied möchte ich bei einem Wochenbeginn am Abend sofort sehen, wo die Planwoche wechselt, damit ich die beiden Felder desselben Wochentags nicht verwechsle (DA-01, `docs/design/visuelle-hilfen.md` § 1, Variante A).
- AK1: Beginnt die Planwoche am Abend, ist im gedruckten Wochenraster das Ende-Feld (Spalte 0, Mittag) hellgrau getönt (#EBEBEB), zwischen Ende- und Start-Feld liegt ein schwarzer Balken mit «Wochenwechsel», das Start-Feld ist dick umrandet; die Felder tragen «▶ Start · Freitag Abend» bzw. «■ Ende · nächster Freitag». Feldgeometrie, Eckmarker und Zuordnung bleiben unverändert.
- AK2: iPad quer: Ende-Feld schraffiert mit «nächster Freitag · letzte Mahlzeit», Schnitt «Wochenwechsel» zwischen Mittag und Abend der ersten Spalte, Start-Feld mit 2-px-Rahmen; das Raster bleibt ohne Scrollen sichtbar (US-01 AK5).
- AK3: iPhone «Übersicht»: Halbtage schraffiert mit «KW 49 / Vorwoche» (kein Knopf) und «KW 51 › / nächste Woche» (Knopf «Abend gehört zur nächsten Woche (KW 51) – KW 51 öffnen», wechselt zur nächsten Woche); senkrechter Schnitt in der ersten und letzten Zeile. «Tage» und iPad hoch: Schnittzeile «Wochenwechsel · ab hier KW 50/51», am Ende Knopf «KW 51 planen».
- AK4: Die Erkennung (NFR-07–09) erreicht mit Kärtchen im getönten Feld dieselbe Rate wie ohne Tönung, auch im Graustufen-Foto und im Schwarzweiss-Laserdruck (Prüfsatz `tests/fixtures/toenung/`).
- AK5: Bei Wochenbeginn Montag Mittag ändert sich in App und Druck nichts Sichtbares (keine neuen Elemente).

**US-50 Leseanleitung und Erklärblatt** (ergänzt: visuelle Hilfen) – Als Elternteil möchte ich, dass das Blatt erklärt, wie es zu lesen ist, damit auch Kinder und Gäste es verstehen (§ 2).
- AK1: Bei jedem Wochenbeginn ausser Montag Mittag steht im Fuss des Rasters eine Zeile «So lesen: …» mit Piktogramm (Text für Beginn Abend bzw. Mittag nach § 2.1), einzeilig zwischen den unteren Eckmarkern.
- AK2: Unter «Drucken» → «Wochenraster» gibt es bei Wochenbeginn ≠ Montag Mittag den Knopf «Erklärblatt drucken (A4 quer)»: ein eigener Druckauftrag, eine Seite A4 quer (geändert: Iteration 5), ohne Eckmarker, mit Kontrolllinie, Weg 1–14, «Welcher Freitag ist welcher?» (bzw. «Wann kommt das neue Blatt?»), Kärtchen-Regeln und – bei Erinnerung – «Einkaufen».

**US-51 Einkauf für die nächste Woche** (ergänzt: visuelle Hilfen) – Als Elternteil möchte ich rechtzeitig daran erinnert werden, die nächste Woche zu planen und einzukaufen (§ 3).
- AK1: Mehr → Wochenbeginn → radiogroup «Einkauf für die nächste Woche»: «Automatisch: <Tag> Nachmittag», «Anderer Tag …» (Wochentag und Vormittag/Nachmittag/Abend), «Keine Erinnerung». Automatisch: Beginn Abend → Beginntag Nachmittag, Beginn Mittag → Vortag Nachmittag, Sonntag → Samstag. Fehlt die Einstellung, gilt «Automatisch», bei Montag Mittag «Keine Erinnerung». Die Einstellung ist Teil von Export/Import (`settings.shopping`).
- AK2: In der aktuellen Planwoche erscheint ab 72 h vor dem Einkauf ein Hinweis «KW 51 noch nicht geplant» bzw. «KW 51: erst n von 14 Mahlzeiten geplant» mit «Beginnt Fr 11. Dez. Abend · Einkauf Fr Nachmittag (in 2 Tagen)» und Knopf «Planen ›»/«KW 51 planen» (wechselt zur nächsten Woche). Er verschwindet bei 7 geplanten Mahlzeiten und wenn die neue Woche beginnt; in anderen Wochen erscheint er nicht.
- AK3: Bei Erinnerung steht im Druckkopf des Rasters «Einkauf für die nächste Woche: Freitag Nachmittag».

### 4.2 Vorlagen

**US-09 Vorlage speichern** – Als Elternteil möchte ich die angezeigte Woche als Vorlage speichern.
- AK1: «Als Vorlage speichern» verlangt einen Namen (1–60 Zeichen), Vorschlag «Vorlage KW n».
- AK2: Existiert der Name bereits, fragt die App «Vorlage überschreiben?».
- AK3: Bei leerer Woche ist die Aktion deaktiviert.
- AK4: Gespeichert werden Positionen 0–13 der Planwoche (US-38 AK1). (ergänzt: Wochenbeginn)

**US-10 Vorlage anwenden** – Als Elternteil möchte ich eine Vorlage auf die angezeigte Woche anwenden.
- AK1: «Vorlage anwenden» listet alle Vorlagen mit Namen und Anzahl belegter Felder.
- AK2: Ist die Woche nicht leer, Wahl «Ersetzen» / «Ergänzen»; sonst direkt anwenden.
- AK3: Meldung «Vorlage „<Name>“ angewendet» mit «Rückgängig».
- AK4: Gerichte, die seit dem Speichern gelöscht wurden, werden übersprungen (keine Fehlermeldung, keine Lücken).
- AK5: Positionsweise Anwendung gemäss US-38 AK2; «Ersetzen» leert nur die 14 Mahlzeiten der Planwoche. (ergänzt: Wochenbeginn)

**US-11 Vorlagen verwalten** – Als Elternteil möchte ich Vorlagen ansehen, umbenennen und löschen.
- AK1: Liste aller Vorlagen; Antippen zeigt eine Vorschau der 14 Felder (nur lesen), beschriftet nach aktuellem Wochenbeginn (US-38 AK2). (geändert: Wochenbeginn)
- AK2: Umbenennen mit denselben Regeln wie US-09.
- AK3: Löschen mit Bestätigung «Vorlage „<Name>“ löschen?»; Wochen, auf die sie angewendet wurde, bleiben unverändert.
- AK4: Beim ersten Start ist die Vorlage «Beispielwoche» vorhanden.

### 4.3 Gerichte

**US-12 Gerichteliste** – Als Elternteil möchte ich alle Gerichte nach Kategorie gruppiert mit Kärtchen-Nummer sehen.
- AK1: Jeder Eintrag zeigt Name, Kategoriefarbe und «Nr. X» (oder «ohne Nr.»).
- AK2: Suche wie US-03 AK2; Filter nach Kategorie.
- AK3: Innerhalb einer Kategorie alphabetisch (deutsche Sortierung, «Ä» bei «A»).
- AK4: Reservierte leere Kärtchen werden in einem eigenen Abschnitt «Leere Kärtchen» mit ihren Nummern aufgeführt und können freigegeben werden.

**US-13 Gericht anlegen** – Als Elternteil möchte ich ein Gericht mit Name und Kategorie anlegen.
- AK1: Regeln wie US-04 AK2–AK4.
- AK2: Sind alle Nummern 0–239 vergeben, wird das Gericht «ohne Nr.» angelegt, mit Hinweis «Keine Kärtchen-Nummer frei – dieses Gericht kann nicht gedruckt und gescannt werden».

**US-14 Gericht bearbeiten** – Als Elternteil möchte ich Name und Kategorie ändern.
- AK1: Umbenennen und Kategorie ändern wirken sofort in allen Wochen und Vorlagen (Bezug per ID, nicht per Name).
- AK2: Die Kärtchen-Nummer bleibt beim Bearbeiten unverändert und ist sichtbar, aber nicht frei editierbar.
- AK3: Hinweis nach Namensänderung: «Gedrucktes Kärtchen Nr. X zeigt noch den alten Namen».

**US-15 Gericht löschen** – Als Elternteil möchte ich ein nicht mehr gebrauchtes Gericht löschen.
- AK1: Wird das Gericht verwendet, nennt die Warnung die Anzahl: «„<Name>“ steht in 3 Feldern von Wochen und in 1 Vorlage. Trotzdem löschen?» (Zählung über Wochen **und** Vorlagen).
- AK2: Nicht verwendete Gerichte: einfache Bestätigung «„<Name>“ löschen?».
- AK3: Nach dem Löschen ist das Gericht aus allen Wochen und Vorlagen entfernt.
- AK4: Die Bestätigung erinnert: «Kärtchen Nr. X wegwerfen» (siehe offener Punkt O-03 zur Wiederverwendung).

### 4.4 Druck

Allgemein: Druck über den Systemdruckdialog (`window.print()`); vorher eine Druckvorschau in der App.

**US-16 Wochenraster drucken** – Als Elternteil möchte ich das leere Wochenraster drucken.
- AK1: A4 quer, ein Blatt, vier Eckmarker 244–247 in Kopf- und Fusszone (je 16 mm inkl. weissem Rand, Mittelpunkte (20|20), (277|20), (20|182), (277|182) gemäss `js/layout.js`: ≥ 12 mm von links/rechts/oben, ≥ 20 mm vom unteren Rand); übriger Inhalt ≥ 8 mm seitlich/oben und ≥ 12 mm unten; auch mit Kopf-/Fusszeilen des Browsers bzw. nicht bedruckbarem Rand (5 mm rundum, 15 mm unten) genau eine Seite, alle Marker und Felder vollständig. (geändert: Iteration 5)
- AK2: 14 Felder 37,7 × 68,5 mm (7 Spalten à 38,9 mm), Platz für 3 Kärtchen untereinander (geändert: Iteration 5); bei Wochenbeginn Montag Mittag 7 Spalten (Montag–Sonntag) × 2 Zeilen (Mittag, Abend). Bei anderem Wochenbeginn: Beschriftung und Anordnung nach US-39 AK1 und DA-01. (geändert: Wochenbeginn)
- AK3: Legende der Kategoriefarben und Hinweis «Kärtchen ins Feld legen · Foto in der App importieren».
- AK4: Text «Wochenbeginn: <Wochentag> <Mahlzeit>» und maschinenlesbarer Wochenbeginn (US-39 AK1). (ergänzt: Wochenbeginn)

**US-17 Kärtchen drucken** – Als Elternteil möchte ich Kärtchen-Bögen für ausgewählte oder alle Gerichte drucken.
- AK1: Auswahl über die Anzahl Exemplare pro Gericht (US-41); ein Gericht mit Anzahl 0 wird nicht gedruckt. Die bisherigen Auswahlen sind als Komfortfunktionen abgedeckt: «Alle Gerichte» = «Alle auf 1», «Gerichte der angezeigten Woche» = «Anzahl aus Woche oder Vorlage übernehmen». (geändert: Mehrfachdruck)
- AK2: entfällt, ersetzt durch US-41 (Anzahl pro Gericht statt einer Kopienzahl für die ganze Auswahl). (geändert: Mehrfachdruck)
- AK3: A4 quer (wie alle Druckarten), 7 Spalten × 7 Zeilen = 49 Kärtchen pro Bogen (Kärtchen 36,1 × 22 mm; Kärtchen ≥ 20 mm über dem unteren Rand), weitere Bögen automatisch, Seitenzahl im Kopf; ≥ 8 mm Rand, genau eine Seite pro Bogen. (geändert: Iteration 5)
- AK4: Jedes Kärtchen 36,1 × 22 mm (Feldbreite − 2 × 0,8 mm): Farbstreifen der Kategorie (1,8 mm), Code 13 mm unten links, Name oben über die volle Breite und daneben rechts vom Code, 11 → 9 pt so gross, dass das längste Wort ungetrennt passt (keine automatische Silbentrennung; nur überlange Einzelwörter getrennt, sehr lange Namen 8 pt mit «…»), Kategorie-Symbol und «Nr. X» 7 pt unten rechts, gestrichelte Schnittlinien. (geändert: Iteration 5)
- AK5: Gerichte «ohne Nr.» sind nicht wählbar (mit Hinweis).
- AK6: Anzeige vor dem Druck: «n Kärtchen auf m Bögen» (live, US-41 AK5).

**US-18 Leere Kärtchen drucken** – Als Kind/Elternteil möchte ich leere Kärtchen zum Selbstbeschriften.
- AK1: Anzahl 1–49 wählbar (Vorgabe 6). (geändert: Iteration 5)
- AK2: Die App reserviert die kleinsten freien Nummern und zeigt sie an («Reserviert: Nr. 36–41»).
- AK3: Leeres Kärtchen: grauer Streifen, weisser Grund, Marker, Schreiblinie, «Nr. X».
- AK4: Reservierte Nummern werden keinem neuen Gericht automatisch vergeben, bis sie beim Scan benannt oder in der Gerichteliste freigegeben werden.
- AK5: Kann mit US-17 auf denselben Bögen kombiniert werden.

**US-19 Wochenübersicht drucken** – Als Familie möchten wir die geplante Woche zum Aufhängen drucken.
- AK1: A4 quer, Titel = Wochenbezeichnung (US-37 AK1), Tabelle der 14 Mahlzeiten der Planwoche (bei Montag Mittag 7 Tage × 2 Mahlzeiten) mit Namen und Kategoriefarbe, jedes Feld mit Datum (DA-01), ohne Marker. (geändert: Wochenbeginn)
- AK2: Bis 4 Gerichte pro Feld ohne Kürzung lesbar (Schrift ≥ 9 pt); mehr Gerichte verkleinern die Schrift bis min. 7 pt, das Blatt bleibt einseitig.

**US-40 Anleitung Drucken und Scannen** (ergänzt: Druckanleitung) – Als Elternteil möchte ich eine kurze Anleitung, wie ich Raster und Kärtchen drucke, vorbereite, lege und fotografiere, damit die Erkennung beim ersten Versuch klappt.
- AK1: Zwei Anleitungen: «Anleitung Drucken» (im Bereich «Drucken») und «Anleitung Scannen» (im Bereich «Scannen»). Beim ersten Öffnen des jeweiligen Bereichs ist die Anleitung automatisch sichtbar; nach «Anleitung schliessen» erscheint sie dort nicht mehr automatisch (Merker getrennt pro Bereich, auf dem Gerät, nicht Teil des Datenexports; «Alle Daten löschen» setzt ihn zurück).
- AK2: Danach jederzeit über die Schaltfläche «Anleitung» im jeweiligen Bereich erreichbar, auch offline; zusätzlich bietet jede Fehlermeldung der Erkennung (US-22) einen Weg zur «Anleitung Scannen» (soll).
- AK3: Kurz und schrittweise: nummerierte Schritte, je Schritt eine Handlung in höchstens 2 kurzen Sätzen; «Anleitung Drucken» höchstens 8 Schritte, «Anleitung Scannen» höchstens 6 Schritte; ergänzende Tipps (z. B. Laminieren) klar als optional abgesetzt. Ohne Fachbegriffe wie «ArUco» oder «Homographie»; der Marker heisst für Nutzer «Code».
- AK4: «Anleitung Drucken» deckt mindestens ab:
  1. **Papier:** Raster auf normales A4-Papier (80–120 g/m² genügt; dickeres hält länger, muss flach liegen). Kärtchen auf dickeres Papier oder dünnen Karton (ca. 160–250 g/m², geändert: Entscheid D-06), damit sie sich nicht wellen und gut zu greifen sind – nur so dick, wie der Drucker laut Angaben verarbeitet. Matt, nicht glänzend (Fotopapier spiegelt).
  2. **Druckeinstellungen:** A4, Grösse 100 % bzw. «Tatsächliche Grösse», nicht «An Seite anpassen»/skalieren; Kontrolle mit der 100-mm-Linie und einem Lineal (NFR-20). Farbe empfohlen (Kategoriefarben), Schwarzweiss funktioniert für die Erkennung ebenfalls (NFR-22); kein Tinten-/Tonersparmodus (blasse Codes werden schlechter erkannt). Raster und Kärtchen in Originalgrösse, Raster genau 1 Blatt.
  3. **Laminieren und Alternativen:** Glänzende Laminierfolie und glänzende Klarsichthüllen spiegeln und können die Erkennung stören (Lichtreflexe auf Codes und Eckmarkern); wenn schützen, dann matte Folie bzw. matte (entspiegelte) Hülle, oder Raster für das Foto aus der Hülle nehmen. Alternativen: Kärtchen auf Magnetfolie bzw. mit Magnetstreifen auf der Rückseite (Raster am Kühlschrank), Kärtchen auf festen Karton kleben; kein Klebeband über den Code.
  4. **Ausschneiden:** entlang der gestrichelten Linien; den weissen Rand rund um den Code nicht wegschneiden, Code nicht knicken oder beschriften.
  5. **Leere Kärtchen:** Namen auf die Schreiblinie schreiben, nicht auf den Code; die App fragt beim ersten Scan nach dem Namen (US-24).
  6. **Neues Raster nötig** nach Änderung des Wochenbeginns (US-36 AK4). (ergänzt: Wochenbeginn)
- AK5: «Anleitung Scannen» deckt mindestens ab:
  1. **Kärtchen legen:** jedes Kärtchen ganz in ein Feld, nicht über Feldlinien; Code vollständig sichtbar, nicht überlappen, nicht abdecken; untereinander mit etwas Abstand – die Reihenfolge von oben nach unten wird übernommen; max. 3 Kärtchen pro Feld passen (geändert: Iteration 5); Eckmarker frei lassen; Raster und Kärtchen von vor Iteration 5 nicht mehr verwenden.
  2. **Raster vorbereiten:** flach hinlegen, nicht gewellt oder geknickt, alle vier Eckmarker unverdeckt.
  3. **Licht:** hell und gleichmässig, Blitz aus (Reflexe), keine harten Schatten – nicht selbst zwischen Lampe und Blatt stehen; keine Spiegelungen auf Folien.
  4. **Foto aufnehmen:** möglichst von oben (leicht schräg geht), ca. 30–40 cm Abstand (geändert: Entscheid D-08), ganzes Blatt mit allen vier Ecken im Bild und möglichst bildfüllend, ruhig halten, scharf stellen (A-04, NFR-07).
  5. **Prüfen:** Prüfansicht kontrollieren, fehlende Kärtchen nachtragen oder neues Foto (US-23).
- AK6: Fachliche Richtigkeit: Jede Aussage muss mit den Anforderungen und Annahmen dieses Dokuments übereinstimmen (A-02–A-05, NFR-07, NFR-09, NFR-20, NFR-22) und darf nichts versprechen, was nicht getestet ist (z. B. keine Zusage, dass glänzend laminierte Kärtchen erkannt werden). Die Texte schreibt das Design (`docs/design.md`); der Tester prüft sie gegen die Themenliste AK4/AK5.
- AK7: Die Anleitung ist ein `dialog` (oder eine `region`) mit zugänglichem Namen «Anleitung Drucken» bzw. «Anleitung Scannen», per Escape bzw. «Anleitung schliessen» schliessbar; Fokus zurück auf das auslösende Element (NFR-17). Bilder/Symbole sind optional und haben einen Alternativtext.

**US-41 Anzahl Exemplare pro Gericht** (ergänzt: Mehrfachdruck) – Als Elternteil möchte ich pro Gericht festlegen, wie viele Kärtchen gedruckt werden, weil manche Gerichte (z. B. Reis) mehrmals pro Woche vorkommen.
- AK1: In «Drucken» → «Kärtchen» zeigt eine Liste alle Gerichte mit Kärtchen-Nummer (nach Kategorie gruppiert, Suche wie US-12) je mit einer Anzahl 0–20; Bedienung per Stepper «<Gericht> weniger» / «<Gericht> mehr» und direkte Zahleingabe (`spinbutton` «Anzahl <Gericht>»). Gerichte «ohne Nr.» erscheinen deaktiviert mit Hinweis (US-17 AK5).
- AK2: Vorgabe beim Öffnen: jedes druckbare Gericht 1. Die Anzahlen gelten für den aktuellen Druck und müssen nicht gespeichert werden.
- AK3: Komfortfunktionen: «Alle auf 1», «Alle auf 0» und «Anzahl aus Woche oder Vorlage übernehmen». Letztere fragt nach einer Woche (Planwochen-Wähler, Vorgabe angezeigte Woche) oder einer Vorlage und setzt für jedes Gericht die Anzahl seiner Vorkommen darin (alle Einträge in allen 14 Feldern, auch mehrfach im selben Feld), für alle übrigen Gerichte 0. Beispiel Vorlage «Beispielwoche»: Reis, Gemischter Salat und Gurkensalat je 2, 20 weitere Gerichte je 1 → 26 Kärtchen.
- AK4: Einzelanzahlen lassen sich danach weiter anpassen (z. B. Reis von 2 auf 3).
- AK5: Kärtchenzahl und Bogenzahl werden bei jeder Änderung sofort angezeigt («27 Kärtchen auf 1 Bogen»; leere Kärtchen nach US-18 zählen mit; 49 Kärtchen pro Bogen (geändert: Iteration 5)); bei 0 Kärtchen «0 Kärtchen» und «Drucken» deaktiviert. Die Vorschau aktualisiert sich ebenfalls.
- AK6: Alle Exemplare eines Gerichts tragen dieselbe Kärtchen-Nummer (bereits gedruckte Kärtchen behalten ihre Nummer, Nachdruck ergibt identische Kärtchen); Exemplare desselben Gerichts liegen auf dem Bogen nebeneinander.
- AK7: Beim Scan werden alle Exemplare derselben Nummer erkannt und je ihrem Feld zugeordnet (US-23 AK5).

### 4.5 Foto-Import

**US-20 Foto aufnehmen oder wählen** – Als Elternteil möchte ich das gelegte Raster fotografieren oder ein Foto aus der Mediathek wählen.
- AK1: Zwei Aktionen: «Foto aufnehmen» (Kamera, Rückkamera bevorzugt) und «Aus Fotos wählen».
- AK2: Akzeptiert JPEG, PNG und HEIC (wie von Safari geliefert); Bilder bis 48 MP. Andere Dateien: «Diese Datei ist kein Bild».
- AK3: EXIF-Ausrichtung wird berücksichtigt (hochkant aufgenommenes Foto wird korrekt erkannt).

**US-21 Erkennung mit Fortschritt** – Als Elternteil möchte ich sehen, dass die Erkennung läuft.
- AK1: Fortschrittsanzeige mit Phasen «Bild wird vorbereitet» → «Marker werden gesucht» → «Plan wird ausgewertet» (Rolle `progressbar` oder Statusmeldung für VoiceOver).
- AK2: «Abbrechen» ist während der Erkennung möglich; Daten bleiben unverändert.
- AK3: Die Oberfläche bleibt bedienbar (Erkennung im Web Worker).

**US-22 Fehlermeldungen bei der Erkennung** – Als Elternteil möchte ich bei einem unbrauchbaren Foto genau wissen, was ich ändern muss.
- AK1: Weniger als 2 Eckmarker gefunden (geändert: Iteration 5): Meldung nennt die fehlenden Ecken (mit Ecken-Skizze), z. B. «Ecke unten rechts nicht gefunden. Ganzes Blatt ins Bild nehmen und die Ecken nicht abdecken.»
- AK1a: Ab 2 erkannten Eckmarkern wird ausgewertet (Homographie aus allen Eckpunkten aller erkannten Eckmarker); fehlen welche, zeigt die Prüfansicht «Nicht alle Ecken erkannt – bitte Zuordnung prüfen.» (geändert: Iteration 5)
- AK2: Kein Eckmarker gefunden: «Kein Wochenraster gefunden. Bitte das ganze Raster von oben fotografieren, gut beleuchtet.»; wurden nur Kärtchen-Marker gefunden, zusätzlich «Es wurden Kärtchen erkannt, aber kein Raster.»
- AK3: Vier Ecken, aber keine Kärtchen in Feldern: «Keine Kärtchen im Raster erkannt.»
- AK4: Jede Fehlermeldung bietet «Neues Foto» und «Abbrechen»; die Daten bleiben unverändert.
- AK5: Kärtchen ausserhalb der Felder werden ignoriert und in der Prüfansicht als «n Kärtchen ausserhalb der Felder» gemeldet.

**US-23 Prüfansicht mit Overlay** – Als Elternteil möchte ich das Erkennungsergebnis vor dem Übernehmen prüfen.
- AK1: Das Foto wird mit Overlay angezeigt: erkannte Eckmarker, projizierte Feldgrenzen, jedes erkannte Kärtchen umrandet und mit Gerichtname beschriftet; unbekannte Nummern deutlich markiert (Farbe **und** Symbol).
- AK2: Darunter die erkannte Woche als 14-Felder-Liste, Reihenfolge pro Feld nach Höhe im Feld (oben zuerst); jedes Feld mit Wochentag, Datum und Mahlzeit der Ziel-Planwoche beschriftet (US-39 AK3). (geändert: Wochenbeginn)
- AK3: Einzelne erkannte Einträge können vor dem Übernehmen entfernt werden.
- AK4: Zusammenfassung «n Kärtchen erkannt, davon k neu zu benennen»; bei k = 0 nur «n Kärtchen erkannt» (geändert: Iteration 3, Journey U-06).
- AK5: Mehrere Exemplare derselben Nummer (in verschiedenen Feldern oder im selben Feld) werden alle erkannt, einzeln umrandet und je als Eintrag ihres Feldes übernommen; n zählt jedes Exemplar. (ergänzt: Mehrfachdruck)
- AK6 (geändert: Iteration 3): iPhone: Statt des grossen Fotos steht oben eine Ergebnis-Karte mit Vorschaubild (höchstens ca. 96 × 72 px, Foto mit Overlay; die Kärtchen sind darin nur mit ihrer Nummer beschriftet, damit sich nichts überlappt, Journey U-07), der Zusammenfassung (AK4), den gefundenen Ecken und der Zahl der Kärtchen ausserhalb, sowie «Foto ansehen». «Foto ansehen» öffnet den Dialog «Foto» im Vollbild mit dem Foto samt Overlay (AK1), vergrösserbar per Doppeltipp und Zwei-Finger-Zoom, und «Schliessen». Die Beschreibung des Overlays bleibt zugänglich («Foto mit 4 erkannten Ecken und 12 Kärtchen, davon 1 ausserhalb der Felder»). Danach folgen die offenen Kärtchen (US-24) und die erkannte Woche (AK2). iPad unverändert.

**US-24 Unbekannte und leere Kärtchen auflösen** – Als Elternteil möchte ich Nummern ohne Gericht direkt zuordnen.
- AK1: Nummer eines reservierten leeren Kärtchens: Frage «Kärtchen Nr. X: Was steht darauf?» mit Namensfeld und Kategorie; neues Gericht erhält genau diese Nummer.
- AK2: Unbekannte Nummer (weder Gericht noch reserviert): Wahl «Bestehendem Gericht zuordnen» (Suche; das Gericht erhält Nummer X, eine bisherige Nummer wird frei) oder «Als neues Gericht anlegen» oder «Ignorieren».
- AK3: «Übernehmen» ist erst möglich, wenn alle unbekannten Nummern aufgelöst (inkl. «Ignorieren») sind.
- AK4: Dieselbe Nummer mehrfach im Foto wird nur einmal abgefragt.

**US-25 Übernehmen in Ziel-Woche** – Als Elternteil möchte ich festlegen, in welche Woche und wie übernommen wird.
- AK1: Ziel-Woche wählbar; Vorgabe ist die angezeigte Woche, Auswahl mindestens «diese Woche» / «nächste Woche» / beliebige Woche. Ziel-Wochen sind Planwochen; Anzeige und Sonderfall abweichend gedrucktes Raster nach US-39 AK2/AK4. (geändert: Wochenbeginn)
- AK2: Wahl «Ersetzen» (Vorgabe) oder «Ergänzen»; «Ersetzen» leert nur die 14 Mahlzeiten der Ziel-Woche (US-39 AK6). (geändert: Wochenbeginn)
- AK3: Nach «Übernehmen» wechselt die App zur Ziel-Woche und zeigt «Plan übernommen: n Gerichte» mit «Rückgängig».
- AK4 (geändert: Iteration 3): iPhone: Eine feste Aktionsleiste über der Tab-Leiste zeigt in einer Zeile Ziel und Art («Ziel: KW 50 · diese Woche · ersetzen») mit «Ändern» und darunter «Übernehmen» in voller Breite; «Übernehmen» ist ohne Scrollen erreichbar (Journey U-05). «Ändern» öffnet den Dialog «Ziel-Woche» mit der Auswahl der Ziel-Woche (AK1) und «Ersetzen»/«Ergänzen» (AK2) und «Fertig»; die Zeile in der Leiste zeigt die Wahl sofort. Sind noch Nummern offen (US-24 AK3), ist «Übernehmen» deaktiviert und die Begründung steht darunter. Die Auswahlen bleiben zusätzlich in der Seite erreichbar (E-D43). Meldungen erscheinen über der Leiste, nie darauf.

**US-26 Import rückgängig** – Als Elternteil möchte ich einen fehlerhaften Import zurücknehmen.
- AK1: «Rückgängig» ist mind. 10 s sichtbar und zusätzlich bis zur nächsten Änderung über das Menü der Woche erreichbar.
- AK2: Rückgängig stellt den gesamten Datenstand vor dem Übernehmen wieder her (Woche, neu angelegte Gerichte, Nummernzuordnungen, Reservierungen).

### 4.6 iCal

**US-27 iCal exportieren** – Als Elternteil möchte ich die angezeigte Woche in meinen Kalender übernehmen.
- AK1: «In Kalender exportieren» erzeugt eine .ics-Datei `wochentisch-KW50-2026.ics` (Schema `wochentisch-KW<n>-<Jahr>.ics`, KW und ISO-Jahr nach US-37 AK1/AK2). (geändert: Wochenbeginn) Die Aktion steht in «Wochenaktionen», unter der Übersicht (iPhone, US-45 AK6) und im Kopf des Rasters (iPad quer, sichtbare Beschriftung «In Kalender»); sie öffnet zuerst den Dialog «In den Familienkalender» (US-48), erst «Kalenderdatei teilen» erzeugt die Datei. Ist dort «Nicht mehr anzeigen» gesetzt, wird direkt geteilt. (geändert: Iteration 3)
- AK2: Ist `navigator.share` mit Dateien verfügbar, öffnet sich das Teilen-Menü; sonst Download. Danach Meldung «Kalenderdatei erstellt: <Dateiname>. Beim Hinzufügen den Familienkalender wählen.» (geändert: Iteration 3, Journey U-13)
- AK3: Ein Termin (VEVENT) pro belegtem Feld der angezeigten Planwoche – genau die 14 Mahlzeiten des Fensters, keine weiteren Mahlzeiten derselben Kalendertage (US-38 AK4); leere Felder erzeugen keinen Termin; ist die Woche leer, ist der Export deaktiviert. (geändert: Wochenbeginn)
- AK4: SUMMARY = «Mittag: » bzw. «Abend: » + Gerichtnamen in Feldreihenfolge, durch «, » getrennt.
- AK5: DTSTART/DTEND mit `TZID=Europe/Zurich`, VTIMEZONE enthalten; Termine als «frei» (TRANSP:TRANSPARENT).
- AK6: UID stabil pro Tag + Mahlzeit: `<JJJJMMTT>-<M|A>@wochentisch`; erneuter Export derselben Woche erzeugt identische UIDs, damit der Kalender ersetzt statt verdoppelt. Ob Apple Kalender beim erneuten Datei-Import gleiche UIDs tatsächlich ersetzt, ist **nicht gesichert** (Recherche: eventuell keine Aktualisierung oder Duplikate) und am Gerät zu prüfen (O-18, R-14); bis dahin weist die App darauf hin (US-48 AK3). Prüfbar ist nur die Datei (identische UIDs). (geändert: Iteration 3)
- AK7: RFC 5545: CRLF-Zeilenenden, Zeilen ≤ 75 Oktette gefaltet, Sonderzeichen `, ; \` maskiert.

**US-28 iCal-Einstellungen** – Als Elternteil möchte ich Zeiten, Dauer und den Namen in der Kalenderdatei festlegen.
- AK1: Mittag (Vorgabe 12:00), Abend (Vorgabe 18:30), Dauer 5–240 min (Vorgabe 45), Feld «Name in der Datei (optional)» (bisher «Kalendername»; höchstens 40 Zeichen, Vorgabe «Wochentisch», X-WR-CALNAME). (geändert: Iteration 3)
- AK2: Ungültige Eingaben werden nicht gespeichert und am Feld erklärt. Ein leeres Feld «Name in der Datei (optional)» ist kein Fehler; die Datei verwendet dann «Wochentisch». (geändert: Iteration 3)
- AK3: Einstellungen gelten für alle künftigen Exporte und sind Teil des Datenexports.
- AK4 (geändert: Iteration 3, Journey U-11): Ein Hilfetext beim Feld erklärt, dass der Name nur in Kalender-Apps wirkt, die ein Abo anlegen, und dass Apple Kalender beim Hinzufügen nach dem Kalender fragt (dort den Familienkalender wählen). Im Bereich «Mehr» steht der Abschnitt «Daten» vor «Kalender».

**US-48 Weg in den Familienkalender** (geändert: Iteration 3) – Als Elternteil möchte ich beim Export erfahren, wie die Woche in unseren bestehenden, geteilten Apple-Familienkalender kommt, damit die Termine nicht im falschen Kalender oder doppelt landen.
- AK1: «In Kalender exportieren» öffnet den Dialog «In den Familienkalender» (iPhone Sheet, iPad Dialog). Unter dem Titel: Wochenbezeichnung und Anzahl Termine («KW 50 · 7.–13. Dez. 2026 · 14 Termine»).
- AK2: Drei nummerierte Schritte: (1) «Kalenderdatei teilen» antippen und «Kalender» wählen; Ausweichweg, falls «Kalender» fehlt: «In Dateien sichern» und die Datei in «Dateien» antippen, oder die Datei an sich selbst mailen und in Mail öffnen (per Mail/Teilen der zuverlässige Weg); (2) in der Vorschau «Alle hinzufügen» antippen – Apple lässt dann beim Import den Zielkalender wählen; (3) den Familienkalender wählen, nicht «Wochentisch» (so sehen alle in der Familienfreigabe die Termine).
- AK3: Hinweis «Woche schon einmal übernommen?»: Ein erneuter Import derselben Woche aktualisiert die Termine auf dem iPhone eventuell nicht; darum zuerst die alten Termine dieser Woche im Kalender löschen, sonst kann es sie doppelt oder veraltet geben. Der Hinweis bleibt, bis die Geräteprüfung (O-18) das Gegenteil zeigt.
- AK4: Die iOS-Bezeichnungen («Kalender», «In Dateien sichern», «Dateien», «Alle hinzufügen») stehen in `js/texts.js` an einer Stelle (`T.ios`) und sind noch am Gerät zu prüfen (O-18).
- AK5: «Kalenderdatei teilen» erzeugt und teilt die Datei direkt im Antippen (US-27 AK1–AK2) und schliesst den Dialog; «Fertig» schliesst ohne Export. Checkbox «Nicht mehr anzeigen»: danach teilt «In Kalender exportieren» direkt (Merker auf dem Gerät, nicht im Datenexport).
- AK6: In «Mehr», Abschnitt Kalender, öffnet «So kommt die Woche in den Familienkalender» denselben Dialog nur mit «Fertig» (ohne «Kalenderdatei teilen») und setzt «Nicht mehr anzeigen» zurück.
- AK7: Bei leerer Woche ist «In Kalender exportieren» deaktiviert bzw. (unter der Übersicht) nicht vorhanden (US-27 AK3).

### 4.7 Daten, App, Datenschutz

**US-29 Daten exportieren** – Als Elternteil möchte ich alle Daten sichern, um das Gerät zu wechseln.
- AK1: «Daten exportieren» erzeugt `wochentisch-daten-JJJJ-MM-TT.json` (Teilen-Menü oder Download).
- AK2: Inhalt: Schema-Version, Gerichte, geplante Mahlzeiten, Vorlagen, reservierte leere Kärtchen, Einstellungen (inkl. Wochenbeginn, ergänzt: Wochenbeginn). Keine Geräte- oder Personendaten.

**US-30 Daten importieren** – Als Elternteil möchte ich eine Sicherung auf einem anderen Gerät einlesen.
- AK1: Vor dem Import Zusammenfassung «n Gerichte, w Wochen, v Vorlagen. Alle Daten auf diesem Gerät werden ersetzt.» mit «Importieren» / «Abbrechen».
- AK2: Ungültiges JSON oder fremde Datei: «Die Datei konnte nicht gelesen werden. Es wurde nichts geändert.»
- AK3: Teilweise beschädigte Daten werden bereinigt (ungültige Einträge verworfen, doppelte Nummern entfernt); Meldung nennt die Anzahl bereinigter Einträge.
- AK4: Neuere Schema-Version als die App kennt: Import abgelehnt mit Hinweis «Bitte App aktualisieren».
- AK5 (soll, ergänzt: Text-Export): Auch der Datei-Import legt vor dem Ersetzen die interne Sicherung an und bietet danach «Rückgängig» wie US-43 AK4 (ein Ablauf für Datei und Text).
- AK6 (ergänzt: Text-Export): Eine Datei mit `scope: "dishes"` (Inhalt «Nur Gerichte», US-42 AK3) ersetzt nie alle Daten, sondern wird wie ein Text «Nur Gerichte» abgeglichen (US-44). Eine Datei ohne App-Kennung `"app": "wochentisch"` gilt nur dann als Sicherung, wenn sie mindestens ein gültiges Gericht enthält; `{"dishes":[]}` ist eine fremde Datei (AK2).

**US-31 Daten zurücksetzen** – Als Elternteil möchte ich alle Daten löschen.
- AK1: «Alle Daten löschen» verlangt eine zweite Bestätigung (Eingabe oder zweiter Schritt «Endgültig löschen»).
- AK2: Danach ist der Zustand wie beim ersten Start (Beispieldaten, US-32).
- AK3: Die App empfiehlt vorher den Export (Schaltfläche «Zuerst exportieren»).

**US-32 Erster Start** – Als neue Nutzerin möchte ich sofort loslegen können.
- AK1: Ohne gespeicherte Daten startet die App mit 36 Beispielgerichten (Kärtchen-Nr. 0–35, Liste in `js/store.js`) und der Vorlage «Beispielwoche»; alle Wochen sind leer.
- AK2: Ein einmaliger Willkommenshinweis erklärt die zwei Wege (digital / Kärtchen + Foto) und ist schliessbar; danach erscheint er nicht wieder.
- AK3: Beschädigte gespeicherte Daten führen nicht zum Absturz: Start mit Beispieldaten und Meldung «Gespeicherte Daten waren beschädigt».

**US-33 Installation als Web-App** – Als Elternteil möchte ich die App auf den Home-Bildschirm legen.
- AK1: In Safari (nicht installiert) erscheint ein schliessbarer Hinweis «Teilen → Zum Home-Bildschirm» mit Symbol; nach Schliessen erscheint er 30 Tage nicht.
- AK2: Im installierten Modus (`display-mode: standalone`) erscheint kein Hinweis.
- AK3: Web-App-Manifest mit Name «Wochentisch», Icons (mind. 180 px Apple-Touch-Icon, 192 px, 512 px), `display: standalone`, Theme-Farbe.

**US-34 Offline** – Als Elternteil möchte ich die App ohne Netz nutzen.
- AK1: Nach dem ersten vollständigen Laden funktionieren alle Funktionen inkl. Foto-Import, Druck und Export ohne Netz.
- AK2: Neue App-Versionen werden beim nächsten Online-Start geladen; Hinweis «Neue Version verfügbar – neu laden» statt stillem Wechsel mitten in der Bearbeitung.

**US-35 Datenschutz-Info** – Als Elternteil möchte ich wissen, was mit meinen Daten geschieht.
- AK1: Seite «Datenschutz» (aus «Mehr» erreichbar (geändert durch Design)) erklärt: Daten nur auf diesem Gerät (localStorage), Fotos werden nicht gespeichert und nicht übertragen, kein Tracking, keine Konten; Löschen über «Alle Daten löschen» oder Entfernen der Web-App.
- AK2: Hinweis, dass iOS Website-Daten bei Nichtnutzung löschen kann und regelmässiger Export empfohlen ist.
- AK3: Link zum Quellcode und zur Lizenz (MIT) sowie Angabe der Fremdbibliothek js-aruco2.

### 4.7.1 Daten als Text (ergänzt: Text-Export)

Hintergrund (Auftraggeber, Backlog B-07): Die Familie will ihre Daten ohne Datei weitergeben können, z. B. als Text in einen Chat kopieren, damit die Daten ausserhalb der App übernommen, gelesen oder bearbeitet und wieder eingefügt werden können (anderes Gerät, andere Person, Hilfe beim Ergänzen der Gerichteliste). Entscheid Projektleitung (7.12.2026, nach Testbericht T-15): Ein vollständiger Text ersetzt alle Daten nach Bestätigung (wie der Datei-Import), mit automatischer interner Sicherung und «Rückgängig». Ein Text «Nur Gerichte» ersetzt nichts, sondern gleicht nur die Gerichteliste ab; Planung, Vorlagen, Einstellungen und nicht enthaltene Gerichte bleiben unverändert. Damit ist E-D35 («Nur Gerichte» ersetzt ebenfalls alle Daten) überholt.

Begriffe dieses Abschnitts:
- **Vollständiger Text**: Text mit allen Daten (Inhalt wie die Exportdatei, US-29 AK2), ohne `scope` oder mit `scope: "all"`.
- **Text «Nur Gerichte»**: Text mit `scope: "dishes"`, der nur die Gerichteliste enthält (US-42 AK3).
- **Zielgerät**: das Gerät, auf dem der Text eingefügt wird.

**US-42 Daten als Text kopieren** (ergänzt: Text-Export) – Als Elternteil möchte ich meine Daten oder nur meine Gerichteliste als Text kopieren, damit ich sie ohne Datei, z. B. per Chat, weitergeben oder ausserhalb der App bearbeiten kann.
- AK1: Im Bereich «Mehr», Abschnitt Daten, öffnet die Schaltfläche «Als Text kopieren» den Dialog «Als Text kopieren». Er enthält die Auswahl «Umfang» mit «Alle Daten» (Vorgabe) und «Nur Gerichte», einen Hinweis zum Inhalt, ein mehrzeiliges, schreibgeschütztes Textfeld «Daten als Text» mit dem fertigen Text, die Schaltfläche «Kopieren» und «Fertig». Der Text steht beim Öffnen sofort im Feld; ein Wechsel des Umfangs aktualisiert Feld und Hinweis sofort.
- AK2: «Alle Daten»: Der Text ist gültiges JSON mit App-Kennung `"app": "wochentisch"`, `schema` und denselben Nutzdaten wie die Exportdatei (US-29 AK2: Gerichte, Mahlzeiten, Vorlagen, reservierte leere und stillgelegte Nummern, Einstellungen inkl. Wochenbeginn), lesbar eingerückt. Keine Geräte- oder Personendaten (NFR-14). Hinweis: «Der Text enthält alle Gerichte mit Kategorie und Kärtchen-Nummer, die Mahlzeiten pro Datum, die Vorlagen und die Einstellungen.»
- AK3: «Nur Gerichte»: Der Text enthält App-Kennung, `schema`, `scope: "dishes"` und die Gerichte (Name, Kategorie, Kärtchen-Nummer bzw. «ohne Nr.»); keine Mahlzeiten, keine Vorlagen, keine Einstellungen. Hinweis sinngemäss: «Der Text enthält nur die Gerichte mit Kategorie und Kärtchen-Nummer, ohne Planung. Beim Einfügen wird nur die Gerichteliste abgeglichen; die Planung bleibt erhalten.» (Reservierte leere und stillgelegte Nummern dürfen enthalten sein, werden beim Einfügen aber nicht übernommen, US-44 AK6.)
- AK4: «Kopieren» schreibt genau den angezeigten Text in die Zwischenablage und meldet «Text kopiert. Du kannst ihn jetzt einfügen, z. B. in einen Chat.» (Statusmeldung, `aria-live`).
- AK5: Ist die Zwischenablage nicht verfügbar oder wird der Zugriff verweigert, erscheint «Kopieren nicht möglich. Markiere den Text im Feld und kopiere ihn von Hand.»; der Fokus liegt im Textfeld und der ganze Text ist markiert (auch in Safari iOS, Prüfung auf dem Gerät, Testbericht B-15). Keine unbehandelte Ausnahme.
- AK6: Kopieren ändert keine Daten. «Fertig» oder Escape schliesst den Dialog; der Fokus kehrt auf «Als Text kopieren» zurück (NFR-17).
- AK7: Rundreise: Ein mit «Alle Daten» kopierter Text, auf einem Gerät im Zustand S0 eingefügt und bestätigt (US-43), ergibt Nutzdaten, die mit denen des Quellgeräts identisch sind (`JSON.stringify` gleich). Gerichtnamen mit Sonderzeichen, Anführungszeichen, Emoji und HTML (`</textarea>`, `<img …>`) bleiben unverändert erhalten und werden im Feld als Text angezeigt (NFR-33).

**US-43 Text einfügen und prüfen (vollständiger Text)** (ergänzt: Text-Export) – Als Elternteil möchte ich einen kopierten Text in die App einfügen, damit ich alle Daten auf diesem Gerät übernehme, ohne eine Datei zu übertragen.
- AK1: Im Bereich «Mehr», Abschnitt Daten, öffnet «Text einfügen» den Dialog «Text einfügen» mit Hinweis, dem Textfeld «Text der Sicherung» (Fokus beim Öffnen), «Prüfen» und «Abbrechen». Einfügen und «Prüfen» ändern noch keine Daten.
- AK2: «Prüfen» bewertet den Text; Leerraum und Zeilenumbrüche vor und nach dem JSON sind erlaubt. Fehlerfälle zeigen die Meldung im Dialog als `alert`, das Feld erhält `aria-invalid`, der eingefügte Text bleibt im Feld, die gespeicherten Daten bleiben byte-gleich:
  - leer oder nur Leerraum: «Bitte zuerst einen Text einfügen.»
  - kein gültiges JSON (z. B. abgeschnitten), Prosa, Text mit Vorspann oder Nachsatz (z. B. «Hier sind meine Daten: {…}»), JSON-Array, Objekt ohne App-Kennung und ohne gültiges Gericht (z. B. `{"hallo":1}`, `{"dishes":[]}`), andere App-Kennung: «Dieser Text ist keine Wochentisch-Sicherung. Es wurde nichts geändert.»
  - neuere Schema-Version: «Diese Sicherung stammt von einer neueren Version. Bitte App aktualisieren. Es wurde nichts geändert.»
  - länger als 5 MB: «Der Text ist zu lang (über 5 MB). Es wurde nichts geändert.» (nicht «Datei», Testbericht T-18)
- AK3: Gültiger vollständiger Text: Bestätigung «Daten importieren?» mit der Zusammenfassung wie US-30 AK1 («37 Gerichte, 2 Wochen, 2 Vorlagen. Alle Daten auf diesem Gerät werden ersetzt.»), Tipp zum Sichern, «Zuerst sichern» (Datei-Export nach US-29, Bestätigung bleibt offen), «Importieren» und «Abbrechen». «Abbrechen» ändert nichts.
- AK4: Vor dem Ersetzen speichert die App automatisch eine interne Sicherung des bisherigen Datenstands auf dem Gerät (ohne Download, nicht Teil des Exports; es gibt höchstens eine, der nächste Import überschreibt sie; sie übersteht ein Neuladen). Nach «Importieren» zeigt die App den Bereich «Woche» und die Meldung «Daten importiert» bzw. «Daten importiert – n Einträge bereinigt.» (US-30 AK3) mit «Rückgängig» (mind. 10 s sichtbar); zusätzlich ist «Import rückgängig» im Dialog «Wochenaktionen» bis zur nächsten Datenänderung erreichbar, auch nach Neuladen (wie US-26 AK1).
- AK5: «Rückgängig» bzw. «Import rückgängig» stellt den gesamten Datenstand vor dem Import byte-gleich wieder her (Gerichte, Mahlzeiten, Vorlagen, Reservierungen, Einstellungen inkl. Wochenbeginn) und meldet «Rückgängig gemacht».
- AK6: Kann die interne Sicherung nicht gespeichert werden (Speicher voll), sagt die Bestätigung das zusätzlich («Rückgängig ist nur bis zum Neuladen möglich. Zuerst sichern empfohlen.»); der Import bleibt möglich.

**US-44 Text «Nur Gerichte» einfügen: Gerichteliste abgleichen** (ergänzt: Text-Export) – Als Elternteil möchte ich eine weitergegebene oder ausserhalb der App bearbeitete Gerichteliste einfügen, damit meine Gerichte ergänzt und aktualisiert werden, ohne dass meine Planung verloren geht.
- AK1: Ein gültiger Text mit `scope: "dishes"` (Prüfung wie US-43 AK1/AK2) ersetzt nie alle Daten. Statt «Daten importieren?» erscheint die Bestätigung «Gerichte abgleichen?».
- AK2: Zuordnung: Ein Gericht im Text gehört zu dem Gericht des Zielgeräts mit gleichem Namen (getrimmt, ohne Gross-/Kleinschreibung, Umlaute und Akzente exakt; die tolerante Suche nach US-03 AK2 gilt hier nicht, geändert: Iteration 3); ohne gleichnamiges Gericht ist es **neu**. Die Kärtchen-Nummer dient nicht der Zuordnung, sondern wird übernommen (AK3). Interne IDs im Text werden für die Zuordnung nicht verwendet; Gerichte ohne `id` (z. B. im Chat ergänzt) sind zulässig. Begründung: Zwei Geräte vergeben für eigene Gerichte unabhängig dieselben freien Nummern (z. B. Nr. 36); eine Zuordnung über die Nummer würde ein fremdes Gericht umbenennen und damit die Planung verändern.
- AK3: Ergebnis (der Text gewinnt):
  - **neu**: wird mit Name, Kategorie und Kärtchen-Nummer aus dem Text angelegt (neue ID); «ohne Nr.» im Text: kleinste freie Nummer wie US-13 AK2.
  - zugeordnet, Name (exakte Schreibweise), Kategorie und Nummer gleich: **unverändert**.
  - zugeordnet mit Unterschied in Schreibweise, Kategorie oder Nummer: **geändert**; die Werte kommen aus dem Text (bei «ohne Nr.» im Text behält das Gericht seine Nummer). Das Gericht behält seine ID; Mahlzeiten und Vorlagen zeigen danach die neue Schreibweise bzw. Kategorie (wie US-14 AK1).
  - **Nummernkonflikt**: Beansprucht ein Gericht des Textes eine Nummer, die auf dem Zielgerät ein anderes Gericht trägt, bekommt der Text die Nummer. Das andere Gericht erhält die kleinste freie Nummer (nicht reserviert, nicht stillgelegt, nicht im Text verwendet; bei mehreren in der Reihenfolge ihrer bisherigen Nummer), sonst «ohne Nr.» (US-13 AK2), und zählt als geändert. Steht dieses Gericht selbst im Text, bekommt es die Nummer aus dem Text.
  - Gerichte des Zielgeräts, die nicht im Text stehen, bleiben unverändert und werden nicht gelöscht (ausser Nummernkonflikt).
  - Nach dem Abgleich gibt es keine doppelten Namen und keine doppelten Kärtchen-Nummern. Enthält der Text selbst doppelte Namen oder Nummern, wird er wie US-30 AK3 bereinigt (der erste Eintrag gilt), und die Bestätigung nennt die Anzahl bereinigter Einträge.
  - Hinweis: Ein im Text umbenanntes Gericht ergibt ein neues Gericht; das bisherige bleibt (mit neuer Nummer, falls der Text seine Nummer beansprucht). Umbenennen ohne neues Gericht geht in der App (US-14).
- AK4: Konflikte werden in der Bestätigung als Liste «Konflikte» einzeln mit Nummer und Namen angezeigt, jeweils mit der Auflösung zugunsten des Textes:
  - Nummer belegt durch ein anderes Gericht: «Nr. 36: Hörnli mit Ghackets bekommt Nr. 42, Nr. 36 wird Kürbis «Spezial» & Co.»
  - Gericht bekommt eine andere Nummer: «Lasagne: Nr. 12 wird Nr. 40 (Kärtchen neu drucken).»
  - Nummer ist hier als leeres Kärtchen reserviert oder stillgelegt: «Nr. 40: Reservierung aufgehoben, Nr. 40 wird Lasagne.»
  Reine Änderungen von Kategorie oder Schreibweise sind keine Konflikte, zählen aber als geändert.
- AK5: Die Bestätigung nennt die Zahlen in der Form «X neu, Y geändert, Z unverändert, Planung bleibt erhalten.» (Beispiel: «1 neu, 3 geändert, 34 unverändert, Planung bleibt erhalten.»), darunter «Vorlagen und Einstellungen bleiben ebenfalls unverändert.», die Liste «Konflikte» (falls vorhanden) und die Schaltflächen «Abgleichen» und «Abbrechen». X + Z + (geänderte Gerichte aus dem Text) = Anzahl Gerichte im Text; Y enthält auch Zielgerichte, die nur eine neue Nummer erhalten. «Abbrechen» ändert nichts. Sind X und Y 0, zeigt der Dialog «Keine Änderungen nötig: alle n Gerichte sind schon gleich.» nur mit «Fertig».
- AK6: Nach «Abgleichen» sind Mahlzeiten (alle Daten, alle Einträge, Reihenfolge; Bezug per ID), Vorlagen und Einstellungen (inkl. Wochenbeginn und Kalender-Einstellungen) des Zielgeräts byte-gleich wie vorher. Reservierungen und stillgelegte Nummern des Zielgeräts bleiben, ausser ein Gericht des Textes beansprucht die Nummer; Reservierungen und stillgelegte Nummern aus dem Text werden nicht übernommen.
- AK7: Vor dem Abgleich wird die interne Sicherung angelegt (US-43 AK4/AK6). Danach Meldung «Gerichte abgeglichen: X neu, Y geändert» mit «Rückgängig» (mind. 10 s) und «Import rückgängig» in «Wochenaktionen» wie US-43 AK4; Rückgängig stellt den Datenstand byte-gleich wieder her (US-43 AK5). Die App bleibt im Bereich, in dem eingefügt wurde, und wechselt nicht die Woche.
- AK8: Gerichte, die neu angelegt wurden oder eine neue Nummer haben, sind sofort druckbar (US-17, US-41) und werden beim Scan mit ihrer Nummer erkannt (US-23).

### 4.8 Verbindliche Bedienelemente für Tests

Damit Flows automatisiert prüfbar sind, muss jedes Element per Rolle + zugänglichem Namen (Playwright `getByRole`) eindeutig auffindbar sein. Die folgenden Namen sind verbindlich; Änderungen durch Design nur zusammen mit Anpassung dieses Dokuments.

| Element | Rolle | Name |
|---|---|---|
| Wochenwechsel | button | «Vorherige Woche», «Nächste Woche», «Heute» |
| Feld hinzufügen | button | «Hinzufügen: Montag Mittag» (Tag + Mahlzeit) |
| Eintrag entfernen / verschieben | button | «<Gericht> entfernen», «<Gericht> nach oben», «<Gericht> nach unten» |
| Feld (Container) | group/region | «Montag Mittag» usw. |
| Hauptbereiche | link | «Woche», «Gerichte», «Scannen», «Drucken», «Mehr» (geändert durch Design: vorher «Foto», «Einstellungen»; Tab-Leiste gemäss `docs/design.md` §4) |
| Wochenaktionen öffnen | button | «Wochenaktionen» – öffnet den Dialog «Wochenaktionen» (ergänzt durch Design) |
| Wochenaktionen | button | «Woche leeren», «Woche kopieren», «Als Vorlage speichern», «Vorlage anwenden», «In Kalender exportieren»; zusätzlich «Vorlagen verwalten» und, solange verfügbar, «Import rückgängig» (ergänzt durch Design). Alle im Dialog «Wochenaktionen». |
| Eintrag auswählen (nur Wochenraster 7×2, iPad quer) | button | «<Gericht> verschieben» (`aria-expanded`); blendet «<Gericht> nach oben» / «<Gericht> nach unten» ein (ergänzt durch Design) |
| Dialoge | dialog | Titel als zugänglicher Name |
| Foto | button | «Foto aufnehmen», «Aus Fotos wählen», «Übernehmen», «Neues Foto», «Rückgängig» |
| Daten | button | «Daten exportieren», «Daten importieren», «Alle Daten löschen»; in den Bestätigungen «Zuerst sichern», «Importieren», «Zuerst exportieren», «Weiter», «Endgültig löschen» (ergänzt durch Design) |
| Wochenbeginn öffnen (Mehr) | link oder button | «Wochenbeginn» (ergänzt: Wochenbeginn) |
| Wochenbeginn Wochentag | radiogroup oder combobox | «Wochenbeginn Wochentag»; Optionen (`radio`/`option`) «Montag» … «Sonntag» (ergänzt: Wochenbeginn) |
| Wochenbeginn Mahlzeit | radiogroup | «Wochenbeginn Mahlzeit»; Optionen `radio` «Mittag», «Abend» (ergänzt: Wochenbeginn) |
| Vorschau Wochenbeginn | status | Text «Deine Woche: Fr Abend – Fr Mittag» (Inhalt, kein fester Name) (ergänzt: Wochenbeginn) |
| Feld, Hinzufügen (bei jedem Wochenbeginn) | group/region, button | Namen unverändert «Freitag Abend» bzw. «Hinzufügen: Freitag Abend» (eindeutig, da jede Kombination Wochentag × Mahlzeit genau einmal pro Planwoche vorkommt); das Datum ist sichtbar und als Beschreibung (`aria-describedby`) zugänglich, aber nicht Teil des Namens (ergänzt: Wochenbeginn) |
| Wochenbezeichnung | heading, button | Text «KW 50 · 4.–11. Dez. 2026» (US-37 AK1) (ergänzt: Wochenbeginn); die Überschrift enthält einen button mit diesem Text als Namen (Beschreibung «Antippen, um eine Woche nach Datum zu wählen»), er öffnet den Dialog «Woche wählen» (US-46) (geändert: Iteration 3) |
| Woche wählen | dialog, Datumsfeld, button | dialog «Woche wählen»; Datumsfeld (`input type=date`, per Beschriftung «Datum» auffindbar, `getByLabel`); Bezeichnung der gewählten Planwoche als Text (`aria-live`); button «Zur Woche», «Heute», «Abbrechen» (geändert: Iteration 3; Namen aus `js/texts.js`) |
| Anleitung | button | «Anleitung» (in «Drucken» und «Scannen»), «Anleitung schliessen»; dialog/region «Anleitung Drucken», «Anleitung Scannen» (ergänzt: Druckanleitung). Zusätzlich «Alles klar» (schliesst ebenfalls) und in Fehlermeldungen der Erkennung «Tipps fürs Foto» (öffnet «Anleitung Scannen», US-40 AK2) (ergänzt durch Design) |
| Leere Kärtchen (Kärtchen-Druck) | checkbox, spinbutton, button | checkbox «Leere Kärtchen»; spinbutton «Anzahl leere Kärtchen»; button «Weniger leere Kärtchen», «Mehr leere Kärtchen» (ergänzt durch Design) |
| Anzahl pro Gericht (Kärtchen-Druck) | spinbutton, button | spinbutton «Anzahl <Gericht>»; button «<Gericht> weniger», «<Gericht> mehr» (ersetzt «Weniger Kopien»/«Mehr Kopien») (ergänzt: Mehrfachdruck) |
| Komfortfunktionen Kärtchen-Druck | button | «Alle auf 1», «Alle auf 0», «Anzahl aus Woche oder Vorlage übernehmen» (öffnet dialog «Anzahl übernehmen» mit Auswahl Woche/Vorlage und «Übernehmen») (ergänzt: Mehrfachdruck) |
| Daten als Text (Mehr, Abschnitt Daten) | button | «Als Text kopieren», «Text einfügen» (ergänzt: Text-Export; Namen aus `js/texts.js`) |
| Als Text kopieren | dialog, radiogroup, textbox, button, status | dialog «Als Text kopieren»; radiogroup «Umfang» mit radio «Alle Daten», «Nur Gerichte»; textbox «Daten als Text» (schreibgeschützt); button «Kopieren», «Fertig»; status mit «Text kopiert. …» bzw. «Kopieren nicht möglich. …» (Inhalt, kein fester Name) (ergänzt: Text-Export) |
| Text einfügen | dialog, textbox, button, alert | dialog «Text einfügen»; textbox «Text der Sicherung»; button «Prüfen», «Abbrechen»; Fehlermeldung als `alert`, Feld mit `aria-invalid` und `aria-describedby` auf die Meldung (ergänzt: Text-Export) |
| Bestätigung vollständiger Text | dialog, button | dialog «Daten importieren?» (wie Datei-Import) mit «Zuerst sichern», «Importieren», «Abbrechen» (ergänzt: Text-Export) |
| Bestätigung «Nur Gerichte» | dialog, list, button | dialog «Gerichte abgleichen?»; list «Konflikte» (nur wenn vorhanden); button «Abgleichen», «Abbrechen»; ohne Änderungen nur «Fertig» (ergänzt: Text-Export; neu festgelegt, in Iteration 2 noch nicht umgesetzt) |
| Rückgängig nach Import | button | «Rückgängig» in der Meldung; «Import rückgängig» im Dialog «Wochenaktionen» (ergänzt: Text-Export) |
| Ansicht der Woche (iPhone, iPad hoch) | radiogroup, radio | radiogroup «Ansicht» mit radio «Übersicht», «Tage»; Vorgabe iPhone «Übersicht», iPad hoch «Tage», gespeichert in `wochentisch:ui.weekView`; Flows F1–F14 laufen in «Tage» (5.1, E-D40), F15 mit den Vorgaben der App (ergänzt durch Design: Usability iPhone/iPad, `docs/design.md` § 12; geändert: Iteration 3, US-45) |
| Feld in der Übersicht | table, row, button | Tabelle der Woche (`table`, Zeilen mit Zeilenkopf «Montag 7. Dez.», Zeile von heute enthält «heute»); belegt: «Montag Mittag bearbeiten» (Beschreibung «7. Dez.: <Gerichte>»); leer: «Hinzufügen: Montag Mittag» (unverändert); ab 3 Gerichten Text «+n weitere» (US-45) (ergänzt durch Design: Usability iPhone/iPad, `docs/design.md` § 12) |
| Kalender-Export ausserhalb der Wochenaktionen | button | «In Kalender exportieren» unter der Übersicht (iPhone) bzw. im Rasterkopf mit sichtbarer Beschriftung «In Kalender» (iPad); gleicher Name wie in «Wochenaktionen», sichtbar nur, wenn dieser Dialog geschlossen ist (ergänzt durch Design: Usability iPhone/iPad, `docs/design.md` § 12) |
| Weg in den Familienkalender | dialog, button, checkbox | dialog «In den Familienkalender» (öffnet vor dem Teilen, US-48) mit button «Kalenderdatei teilen», «Fertig», checkbox «Nicht mehr anzeigen»; Hinweis mit Titel «Woche schon einmal übernommen?»; in «Mehr» button «So kommt die Woche in den Familienkalender» (Dialog dann ohne «Kalenderdatei teilen») (ergänzt durch Design: Usability iPhone/iPad, `docs/design.md` § 12; geändert: Iteration 3) |
| Name in der Kalenderdatei (Mehr, Abschnitt Kalender) | textbox | «Name in der Datei (optional)» (ersetzt «Kalendername», US-28 AK1) (geändert: Iteration 3) |
| Gericht-Auswahl | searchbox, list, heading, button, group | searchbox «Gericht suchen» hat beim Öffnen den Fokus; list «Im Feld» (nur bei belegtem Feld, `listitem` je Eintrag in Feldreihenfolge) mit button «<Gericht> entfernen» (innerhalb des Dialogs); Überschriften «Vorschläge», «Treffer» (mit Anzahl), «Alle Gerichte» (mit Anzahl); group «Kategorie filtern» nur ohne Suchtext; die Zeilen heissen wie bisher nach dem Gericht; button «Fertig» (ergänzt durch Design: Usability iPhone/iPad, `docs/design.md` § 12; geändert: Iteration 3, US-03, US-47) |
| Prüfansicht iPhone | img, button, dialog, radiogroup | img mit Namen «Foto mit 4 erkannten Ecken und 12 Kärtchen, davon 1 ausserhalb der Felder» (Inhalt je Foto); button «Foto ansehen» öffnet dialog «Foto» (img, button «Schliessen»); in der Aktionsleiste button «Ändern» öffnet dialog «Ziel-Woche» mit radiogroup «Ziel-Woche» (radio «Diese Woche», «Nächste», «Andere …»), radiogroup «Bestehendes» (radio «Ersetzen», «Ergänzen») und button «Fertig»; «Übernehmen», «Neues Foto» unverändert (ergänzt durch Design: Usability iPhone/iPad, `docs/design.md` § 12; geändert: Iteration 3, US-23 AK6, US-25 AK4) |

---

## 5 Definierte Flows (verbindlich für den Test)

### 5.1 Gemeinsame Testbedingungen

- Server: `python3 -m http.server 8080` im Projektordner, URL `http://localhost:8080/`.
- Viewports: **V1** iPhone 390×844 (hoch, `isMobile`, `hasTouch`, DPR 3), **V2** iPad 1180×820 (quer, Touch, DPR 2), **V3** iPad 820×1180 (hoch, Touch, DPR 2). Jeder Flow läuft in V1, V2 und V3, sofern nicht anders vermerkt.
- Uhr fixiert: `2026-12-09T10:00:00` Europe/Zurich (Mittwoch). Aktuelle Woche = **KW 50 · 7.–13. Dez. 2026**, nächste Woche = **KW 51 · 14.–20. Dez. 2026**.
- Ausgangszustand «S0»: leerer localStorage (erster Start, Beispieldaten nach US-32).
- Beispielgerichte mit Nummern (aus `js/store.js`): 0 Spaghetti Bolognese, 3 Pizza, 7 Ofenpoulet, 10 Tomatensuppe, 12 Lasagne, 16 Reis, 17 Salzkartoffeln, 21 Brot, 22 Gemischter Salat, 23 Ofengemüse, 25 Gurkensalat, 28 Brot & Käse, 32 Resteessen; insgesamt 36 (Nr. 0–35).
- In jedem Flow gilt zusätzlich: keine Konsolenfehler (`pageerror`), keine Requests an andere Origins als `localhost:8080`.
- Bedienung gemäss `docs/design.md` (ergänzt durch Design): Die Wochenaktionen (z. B. «Woche leeren», «Vorlage anwenden», «In Kalender exportieren») liegen im Dialog «Wochenaktionen»; ein Flow-Schritt «Woche leeren» bedeutet also «Wochenaktionen» → «Woche leeren». Im Wochenraster iPad quer (V2) erscheinen «<Gericht> nach oben/unten» erst nach Antippen von «<Gericht> verschieben». «Vorschau» in F4 ist der immer sichtbare Bereich (`region` «Vorschau») der Druckseite, kein eigener Knopf.
- Wochenbeginn (ergänzt: Wochenbeginn): In F1–F11 gilt die Vorgabe **Montag Mittag**; alle dort genannten Wochen sind damit unverändert. Abweichender Wochenbeginn wird in F12 geprüft. Ein Flow-Schritt «Wochenbeginn Freitag Abend» bedeutet: «Mehr» → «Wochenbeginn» → Wochentag «Freitag», Mahlzeit «Abend».
- Anleitung (ergänzt: Druckanleitung): Beim ersten Öffnen von «Drucken» bzw. «Scannen» erscheint die Anleitung automatisch (US-40); sofern der Flow nichts anderes sagt, wird sie mit «Anleitung schliessen» geschlossen, bevor die Flow-Schritte weitergehen.
- Iteration 3 (geändert: Iteration 3, E-D40): F1–F14 prüfen die bisherigen Abläufe. Dafür setzt der Test vor dem Start die Gerätemerker `wochentisch:ui.weekView = 'tage'` (Ansicht «Tage» auf V1/V3, US-45) und `calendarGuideOff = true` («Nicht mehr anzeigen» im Dialog «In den Familienkalender», US-48 AK5: «In Kalender exportieren» teilt direkt), sofern der Flow nichts anderes sagt. Die Neuerungen mit den Vorgaben der App (iPhone «Übersicht», Dialog vor dem Teilen) prüft F15. Ein Flow-Schritt «„Spag“ suchen» bedeutet Tippen ins Suchfeld, das bereits den Fokus hat (US-03 AK1); nach Antippen eines Gerichts ist das Suchfeld leer (US-03 AK3).
- Foto-Testdaten liegen unter `tests/fixtures/` und werden synthetisch erzeugt (Druck-HTML gerendert, Kärtchen platziert, perspektivisch verzerrt, mit Rauschen/Unschärfe). Keine echten Fotos mit Personen oder Wohnräumen.

### F1 Erster Start und Woche digital planen

Vorbedingung: S0. Testdaten: Gerichte Spaghetti Bolognese, Gemischter Salat, Pizza; neues Gericht «Kürbisrisotto» (Kategorie Hauptgericht).

1. App öffnen.
2. Willkommenshinweis prüfen und schliessen.
3. Kopfzeile prüfen.
4. «Hinzufügen: Montag Mittag» antippen, «Spag» suchen, «Spaghetti Bolognese» antippen, «Gemischter Salat» suchen und antippen, «Fertig».
5. «Hinzufügen: Freitag Abend» → «Pizza» → «Fertig».
6. «Hinzufügen: Mittwoch Abend» → Suche «Kürbisrisotto» → «„Kürbisrisotto“ neu anlegen» → Kategorie Hauptgericht → bestätigen → «Fertig».
7. In Montag Mittag «Gemischter Salat nach oben» antippen (V2: vorher «Gemischter Salat verschieben», ergänzt durch Design).
8. In Freitag Abend «Pizza entfernen» antippen, dann «Rückgängig».
9. Seite neu laden.
10. «Nächste Woche», dann «Heute».

Erwartetes Ergebnis:
- Schritt 2: Hinweis sichtbar; nach Neuladen (Schritt 9) nicht mehr sichtbar.
- Schritt 3: «KW 50 · 7.–13. Dez. 2026»; Mittwoch 9. Dez. als heute markiert; 14 Felder vorhanden.
- Schritt 6: «Kürbisrisotto» in der Gerichteliste mit «Nr. 36».
- Schritt 7: Montag Mittag Reihenfolge [Gemischter Salat, Spaghetti Bolognese].
- Schritt 8: Pizza nach Rückgängig wieder in Freitag Abend.
- Schritt 9: alle Einträge unverändert vorhanden.
- Schritt 10: «KW 51 · 14.–20. Dez. 2026» mit leeren Feldern; danach wieder KW 50.
- V2: alle 14 Felder ohne Scrollen sichtbar; V1/V3: kein horizontales Scrollen (`scrollWidth ≤ clientWidth`).

### F2 Vorlage speichern und auf nächste Woche anwenden

Vorbedingung: Ende von F1 (KW 50: Mo M [Gemischter Salat, Spaghetti Bolognese], Mi A [Kürbisrisotto], Fr A [Pizza]). Testdaten: Vorlagenname «Testwoche A».

1. «Als Vorlage speichern», Name «Testwoche A», speichern.
2. «Nächste Woche».
3. «Hinzufügen: Dienstag Mittag» → «Tomatensuppe» → «Fertig».
4. «Vorlage anwenden» → «Testwoche A» → «Ergänzen».
5. «Rückgängig».
6. «Vorlage anwenden» → «Testwoche A» → «Ersetzen».
7. In «Vorlagen verwalten» «Testwoche A» umbenennen in «Testwoche B», dann «Beispielwoche» löschen (bestätigen).

Erwartetes Ergebnis:
- Schritt 4: KW 51 enthält Di M [Tomatensuppe] und die drei Felder der Vorlage.
- Schritt 5: KW 51 enthält nur Di M [Tomatensuppe].
- Schritt 6: KW 51 enthält genau Mo M [Gemischter Salat, Spaghetti Bolognese], Mi A [Kürbisrisotto], Fr A [Pizza]; Di M leer.
- Schritt 7: Vorlagenliste = [«Testwoche B»]; KW 50 und KW 51 unverändert.
- Variante F2b: Vorlage «Beispielwoche» auf leere KW 52 (S0) anwenden → kein Ersetzen/Ergänzen-Dialog, 14 belegte Felder, Mo M [Spaghetti Bolognese, Gemischter Salat].

### F3 Gerichte verwalten

Vorbedingung: S0, KW 50 Mo M [Spaghetti Bolognese], Vorlage «Beispielwoche» vorhanden. Testdaten: neues Gericht «Hirsotto» (Beilage); Umbenennung «Pizza» → «Pizza Margherita»; Löschkandidaten «Polenta» (unbenutzt) und «Spaghetti Bolognese» (1 Feld in Wochen, 1 Vorlage).

1. Bereich «Gerichte» öffnen; Liste prüfen.
2. «Hirsotto» mit Kategorie Beilage anlegen.
3. Versuch, «spaghetti bolognese» anzulegen.
4. «Pizza» öffnen, umbenennen in «Pizza Margherita», Kategorie auf Spezial ändern, speichern.
5. «Polenta» löschen.
6. «Spaghetti Bolognese» löschen: Warnung lesen, «Abbrechen»; dann erneut löschen und bestätigen.
7. Zur Woche wechseln; Vorlage «Beispielwoche» in Vorschau öffnen.

Erwartetes Ergebnis:
- Schritt 1: 36 Gerichte in 5 Kategorien; jeder Eintrag mit «Nr. X»; «Pizza» zeigt «Nr. 3».
- Schritt 2: «Hirsotto» unter Beilage mit «Nr. 36».
- Schritt 3: kein Duplikat; App verweist auf das bestehende Gericht.
- Schritt 4: «Pizza Margherita» unter Spezial, weiterhin «Nr. 3»; Hinweis zum gedruckten Kärtchen.
- Schritt 5: einfache Bestätigung (ohne Verwendungsangabe); Polenta weg.
- Schritt 6: Warnung enthält «1 Feld» und «1 Vorlage» sowie «Nr. 0»; nach Abbrechen noch vorhanden; nach Bestätigen entfernt.
- Schritt 7: Mo M der KW 50 leer; Vorlage enthält «Spaghetti Bolognese» nicht mehr.

### F4 Drucken: Raster, Kärtchen, leere Kärtchen, Wochenübersicht

Vorbedingung: S0, KW 50 mit Vorlage «Beispielwoche» belegt. Prüfung mit `page.emulateMedia({ media: 'print' })` und `page.pdf({ preferCSSPageSize: true })` (Chrome); `window.print` wird im Test abgefangen und der Aufruf gezählt. 1 mm = 3,7795 CSS-px.

0. Bereich «Drucken» erstmals öffnen: «Anleitung Drucken» prüfen, «Anleitung schliessen»; Seite neu laden, «Drucken» erneut öffnen; dann «Anleitung» antippen und wieder schliessen. (ergänzt: Druckanleitung)
1. «Wochenraster» → Vorschau → «Drucken».
2. «Kärtchen» → «Alle auf 0» → «Anzahl aus Woche oder Vorlage übernehmen» → Woche «KW 50 · 7.–13. Dez. 2026» → «Übernehmen»; danach «Reis mehr» → Vorschau. (geändert: Mehrfachdruck)
3. «Alle auf 1», zusätzlich «Leere Kärtchen» Anzahl 6 → Vorschau → «Drucken».
4. «Wochenübersicht» → Vorschau → «Drucken».
5. Bereich «Gerichte» öffnen.

Erwartetes Ergebnis:
- Schritt 0: Anleitung beim ersten Öffnen automatisch sichtbar (`dialog`/`region` «Anleitung Drucken»), nummerierte Schritte (≤ 8), Text enthält mindestens «100 %» oder «Tatsächliche Grösse», «g/m²», «matt», «gestrichelt»; nach Neuladen nicht automatisch sichtbar; über «Anleitung» wieder erreichbar; Fokus nach Schliessen auf «Anleitung». Inhaltliche Prüfung gegen US-40 AK4 (Sichtprüfung, im Testbericht). (ergänzt: Druckanleitung)
- Schritt 1: 1 Seite A4 quer (297×210 mm); 4 Marker-SVG je 16×16 mm (±0,2 mm im Layout) mit Mittelpunkten (20|20), (277|20), (20|182), (277|182) mm (geändert: Iteration 5); 7 Tagesspalten, 2 Zeilen; Text «Wochenbeginn: Montag Mittag» (ergänzt: Wochenbeginn); `window.print` 1× aufgerufen.
- Schritt 2 (geändert: Mehrfachdruck): nach «Alle auf 0» Anzeige «0 Kärtchen», «Drucken» deaktiviert. Nach Übernehmen: «Anzahl Reis» = 2, «Anzahl Gemischter Salat» = 2, «Anzahl Gurkensalat» = 2, «Anzahl Pizza» = 1, «Anzahl Lasagne» = 0; Anzeige «26 Kärtchen auf 1 Bogen» (Beispielwoche: 26 Einträge, 23 verschiedene Gerichte). Nach «Reis mehr»: «Anzahl Reis» = 3, Anzeige sofort «27 Kärtchen auf 1 Bogen»; Vorschau zeigt 3 Kärtchen «Reis» nebeneinander, alle mit «Nr. 16».
- Schritt 3: 36 + 6 = 42 Kärtchen auf 1 Bogen A4 quer (geändert: Iteration 5); Kärtchen 36,1×22 mm, Marker 13×13 mm (geändert: Iteration 5); Texte «Nr. 0» … «Nr. 35» je genau einmal; Anzeige «Reserviert: Nr. 36–41»; leere Kärtchen ohne Namen, mit Schreiblinie.
- Schritt 3b (V2 genügt, eigener Kontext S0 mit KW 50 = Beispielwoche): «Alle auf 1», «Reis» auf 20, «Leere Kärtchen» 60 → 35 + 20 + 60 = 115 Kärtchen → «115 Kärtchen auf 2 Bögen», Kopf «Seite 1» / «Seite 2»; alle 20 Reis-Kärtchen mit «Nr. 16». (geändert: Mehrfachdruck)
- Schritt 3c (V2 genügt): «Anzahl aus Woche oder Vorlage übernehmen» → Vorlage «Beispielwoche» ergibt dieselben Anzahlen wie Schritt 2 vor «Reis mehr» (26 Kärtchen). (ergänzt: Mehrfachdruck)
- Schritt 4: 1 Seite A4 quer, Titel «KW 50 · 7.–13. Dez. 2026», alle Namen der Woche enthalten, keine Marker.
- Schritt 5: Abschnitt «Leere Kärtchen» zeigt Nr. 36–41.
- Alle Druckseiten: nur Schwarz + Kategoriefarben; Bildschirm-Bedienelemente nicht im Druck.

### F5 Foto-Import Normalfall (schräg, mit leerem und unbekanntem Kärtchen)

Vorbedingung: S0, dann Leere Kärtchen Nr. 36–41 reserviert (wie F4 Schritt 3); KW 50 leer.
Testdaten `tests/fixtures/scan-schraeg.jpg`: 4000×3000 px (12 MP), Raster um 25° geneigt (Kamera-Neigung) und 10° in der Ebene gedreht, warmes Licht, leichtes Rauschen. Belegung:

| Feld | Kärtchen von oben nach unten |
|---|---|
| Mo Mittag | Nr. 0, Nr. 22 |
| Di Abend | Nr. 10, Nr. 21 |
| Mi Mittag | Nr. 7, Nr. 17, Nr. 23 |
| Do Mittag | Nr. 36 (leer, beschriftet) |
| Fr Abend | Nr. 3 |
| Sa Mittag | Nr. 200 (unbekannt) |
| So Abend | Nr. 32 |
| ausserhalb (Rand rechts) | Nr. 25 |

Zusatz-Fixture `scan-hochkant-exif.jpg`: dieselbe Szene als 3000×4000 mit EXIF-Orientation 6.

1. Bereich «Scannen» (geändert durch Design) → «Aus Fotos wählen» → `scan-schraeg.jpg`.
2. Fortschritt beobachten.
3. Prüfansicht kontrollieren.
4. Nr. 36: Name «Kürbissuppe», Kategorie Hauptgericht.
5. Nr. 200: «Bestehendem Gericht zuordnen» → «Lasagne».
6. Ziel-Woche «diese Woche», «Ersetzen», «Übernehmen».
7. «Rückgängig».
8. Schritte 1–6 wiederholen, jedoch Nr. 200 «Als neues Gericht anlegen» → «Gemüsestrudel», Kategorie Hauptgericht; Ziel «nächste Woche».
9. Mit `scan-hochkant-exif.jpg` Schritte 1–3.

Erwartetes Ergebnis:
- Schritt 1: Beim ersten Öffnen von «Scannen» ist «Anleitung Scannen» automatisch sichtbar (≤ 6 nummerierte Schritte; Text enthält mindestens «vier Ecken», «Blitz», «Schatten», «überlappen»); nach «Anleitung schliessen» weiter mit «Aus Fotos wählen». Bei Schritt 8 erscheint sie nicht erneut. (ergänzt: Druckanleitung)
- Schritt 2: Fortschrittsanzeige sichtbar; Prüfansicht in < 5 s (Desktop-Chrome im Test: < 3 s).
- Schritt 3: Overlay mit 4 Ecken und 12 umrandeten Kärtchen (11 in Feldern, 1 ausserhalb); Liste wie Tabelle (Mo M [Spaghetti Bolognese, Gemischter Salat], Di A [Tomatensuppe, Brot], Mi M [Ofenpoulet, Salzkartoffeln, Ofengemüse], Fr A [Pizza], So A [Resteessen]); «1 Kärtchen ausserhalb der Felder»; «Übernehmen» deaktiviert, «2 neu zu benennen»; Felder mit Datum beschriftet, z. B. «Montag 7. Dez. Mittag» (ergänzt: Wochenbeginn).
- Schritt 6: KW 50 enthält obige Felder plus Do M [Kürbissuppe], Sa M [Lasagne]; Gericht «Kürbissuppe» mit Nr. 36; Lasagne hat jetzt Nr. 200 und Nr. 12 ist frei; Nr. 36 nicht mehr in «Leere Kärtchen».
- Schritt 7: Datenstand exakt wie vor Schritt 6 (KW 50 leer, keine Kürbissuppe, Lasagne Nr. 12, Nr. 36–41 reserviert).
- Schritt 8: KW 51 belegt, App zeigt KW 51; «Gemüsestrudel» mit Nr. 200.
- Schritt 9: gleiche Feldzuordnung wie Schritt 3.
- Kein Feld enthält ein Gericht, das nicht in der Tabelle steht (keine Falschlesung).

### F6 Foto-Import Fehlerfälle

Vorbedingung: S0, KW 50 mit Mo M [Pizza]. Testdaten:
- `scan-ecke-fehlt.jpg`: wie F5, nur die Ecke unten links gedruckt (244, 245, 247 fehlen) (geändert: Iteration 5).
- `scan-zwei-ecken.jpg`: wie F5, die beiden unteren Ecken nicht gedruckt (246, 247 fehlen) (geändert: Iteration 5).
- `scan-ohne-raster.jpg`: nur Kärtchen auf Holztisch, kein Raster.
- `scan-leer.jpg`: Raster mit 4 Ecken, ohne Kärtchen.
- `kein-bild.txt`: Textdatei.

1. `scan-ecke-fehlt.jpg` wählen.
2. «Neues Foto» → `scan-zwei-ecken.jpg`.
3. «Neues Foto» → `scan-ohne-raster.jpg`.
4. «Neues Foto» → `scan-leer.jpg`.
5. «Neues Foto» → `kein-bild.txt`.
6. «Abbrechen», zur Woche.

Erwartetes Ergebnis:
- Schritt 1: Meldung enthält «Ecken oben links, oben rechts und unten rechts nicht gefunden» und «Ecken nicht abdecken»; Ecken-Skizze «1 von 4»; keine Prüfansicht (geändert: Iteration 5).
- Schritt 2: Prüfansicht mit «2 von 4 Ecken gefunden» und Hinweis «Nicht alle Ecken erkannt – bitte Zuordnung prüfen.»; Felder wie F5 (geändert: Iteration 5).
- Schritt 3: «Kein Wochenraster gefunden» und «Es wurden Kärtchen erkannt, aber kein Raster.»
- Schritt 4: «Keine Kärtchen im Raster erkannt.»
- Schritt 5: «Diese Datei ist kein Bild».
- Jede Meldung: Buttons «Neues Foto» und «Abbrechen» vorhanden; Meldung als `role=alert` angekündigt.
- Schritt 6: KW 50 unverändert Mo M [Pizza]; localStorage byte-gleich wie vor Schritt 1.

### F7 iCal-Export

Vorbedingung: S0; KW 50 Mo M [Spaghetti Bolognese, Gemischter Salat], Mo A [Brot & Käse], Fr A [Pizza]. Im Test ist `navigator.share` nicht vorhanden (Download-Weg); Variante F7b stubbt `navigator.share`/`canShare` und prüft, dass eine Datei `text/calendar` übergeben wird.

1. «In Kalender exportieren» → Download abwarten, Inhalt lesen (Merker «Nicht mehr anzeigen» gesetzt, 5.1; der Weg über den Dialog «In den Familienkalender» → «Kalenderdatei teilen» ergibt dieselbe Datei, F15 Schritt 6).
2. «Mehr» (geändert durch Design): Mittag 11:45, Abend 19:00, Dauer 60, «Name in der Datei (optional)» «Familie; Essen» (geändert: Iteration 3, vorher «Kalendername»).
3. Erneut exportieren.
4. Abend 25:00 eingeben.
5. KW 51 (leer) anzeigen.

Erwartetes Ergebnis:
- Schritt 1: Dateiname `wochentisch-KW50-2026.ics`; genau 3 VEVENT; enthält
  `UID:20261207-M@wochentisch`, `DTSTART;TZID=Europe/Zurich:20261207T120000`, `DTEND;TZID=Europe/Zurich:20261207T124500`,
  `SUMMARY:Mittag: Spaghetti Bolognese\, Gemischter Salat`, `UID:20261207-A@wochentisch` mit Start `T183000`, `UID:20261211-A@wochentisch`; `X-WR-CALNAME:Wochentisch`; `BEGIN:VTIMEZONE` mit `TZID:Europe/Zurich`; alle Zeilen enden mit CRLF, keine Zeile > 75 Oktette.
- Schritt 3: gleiche UIDs wie Schritt 1; Start `T114500`/Ende `T124500` (Mittag), `T190000`/`T200000` (Abend); `X-WR-CALNAME:Familie\; Essen`.
- Schritt 4: Fehlermeldung am Feld, gespeicherter Wert bleibt 19:00.
- Schritt 5: Export-Schaltfläche deaktiviert.
- Zusätzlich (Unit-Test): Datei ist mit einem RFC-5545-Parser fehlerfrei lesbar; manuell (einmalig, am Gerät): Import in iOS-Kalender zeigt 3 Termine, der Zielkalender (Familienkalender) ist beim Import wählbar. Verhalten beim erneuten Import (ersetzt, verdoppelt oder ohne Wirkung) wird festgestellt und dokumentiert, nicht vorausgesetzt (US-27 AK6, O-18, Journey M-01 … M-07). (geändert: Iteration 3)
- Variante F7c (V1, geändert: Iteration 3): Feld «Name in der Datei (optional)» leeren → kein Fehler; Export enthält `X-WR-CALNAME:Wochentisch`.

### F8 Daten sichern und auf anderem Gerät importieren

Vorbedingung: Gerät A = Browser-Kontext 1 nach F2 Schritt 6 (inkl. Kürbisrisotto, Vorlagen «Beispielwoche» und «Testwoche A»), zusätzlich Einstellung Mittag 11:45. Gerät B = neuer Kontext 2 im Zustand S0 mit KW 50 Mo M [Pizza].
Testdaten: zusätzlich `import-kaputt.json` (abgeschnittenes JSON), `import-fremd.json` (`{"hallo":1}`), `import-teilweise.json` (gültig, aber 2 Gerichte ohne Namen, 1 doppelte Kärtchen-Nummer, 1 Woche mit Schlüssel `2026-13-99`), `import-zukunft.json` (`schema: 99`).

1. Gerät A: «Mehr» (geändert durch Design) → «Daten exportieren» → Datei speichern.
2. Gerät B: «Daten importieren» → `import-kaputt.json`.
3. Gerät B: `import-fremd.json`, dann `import-zukunft.json`.
4. Gerät B: die exportierte Datei aus Schritt 1 wählen → Zusammenfassung lesen → «Importieren».
5. Gerät B: `import-teilweise.json` importieren.

Erwartetes Ergebnis:
- Schritt 1: Dateiname `wochentisch-daten-2026-12-09.json`; gültiges JSON mit `schema`, `dishes`, `meals`, `templates`, `blanks`, `settings` (geändert: Schema 2, Mahlzeiten pro Datum).
- Schritt 2: «Die Datei konnte nicht gelesen werden. Es wurde nichts geändert.»; Gerät B unverändert.
- Schritt 3: `import-fremd.json` → gleiche Meldung wie Schritt 2 (keine Gerichte enthalten); `import-zukunft.json` → «Bitte App aktualisieren»; Gerät B unverändert.
- Schritt 4: Zusammenfassung nennt «37 Gerichte»; nach Import zeigt Gerät B KW 50 und KW 51 wie Gerät A, Vorlage «Testwoche A», Mittag 11:45; Mo M [Pizza] von B ist ersetzt. `JSON.stringify` der Nutzdaten in A und B gleich.
- Schritt 5: Import erfolgreich; Meldung nennt «4 Einträge bereinigt» (2 Gerichte ohne Namen und 1 ungültige Woche verworfen, 1 doppelte Nummer entfernt → Gericht «ohne Nr.»); keine doppelte Nummer im Ergebnis.

### F9 Offline-Nutzung nach erstem Laden

Vorbedingung: S0, Kontext mit Service Workern erlaubt. Viewport V1 genügt (V2 als Stichprobe).

1. App öffnen, warten bis `navigator.serviceWorker.ready` erfüllt ist.
2. `context.setOffline(true)`.
3. Seite neu laden.
4. F1 Schritte 4–5 ausführen.
5. Foto-Import mit `scan-schraeg.jpg` bis zur Prüfansicht.
6. Wochenraster-Vorschau öffnen; iCal-Export auslösen.
7. `context.setOffline(false)`, neu laden.

Erwartetes Ergebnis:
- Schritt 3: App lädt vollständig (Kopfzeile, 14 Felder), keine fehlgeschlagenen Requests für eigene Ressourcen.
- Schritt 4–6: funktionieren wie online (inkl. js-aruco2 und Web Worker aus dem Cache).
- Schritt 7: Daten aus Schritt 4 vorhanden.
- Über den gesamten Flow: 0 Requests an andere Origins.

### F10 Woche kopieren und leeren

Vorbedingung: S0, KW 50 mit Vorlage «Beispielwoche», KW 51 Mo M [Pizza].

1. «Woche kopieren» → Ziel «nächste Woche» → «Ergänzen».
2. «Zur Woche wechseln».
3. «Woche leeren» → «Abbrechen»; dann «Woche leeren» → «Leeren».
4. «Rückgängig».
5. «Woche leeren» → «Leeren».

Erwartetes Ergebnis:
- Schritt 2: KW 51 Mo M [Pizza, Spaghetti Bolognese, Gemischter Salat]; übrige 13 Felder wie Beispielwoche.
- Schritt 3: nach Abbrechen unverändert; nach Leeren alle Felder leer.
- Schritt 4: Zustand von Schritt 2.
- Schritt 5: KW 51 leer; «Woche leeren» danach deaktiviert; KW 50 unverändert.

### F11 Erstinstallation, Datenschutz und Zurücksetzen

Vorbedingung: S0. Variante a: normaler Browser-Modus mit iOS-Safari-User-Agent. Variante b: `display-mode: standalone` emuliert.

1. App öffnen (a): Installationshinweis prüfen, schliessen, neu laden.
2. App öffnen (b): kein Installationshinweis.
3. «Mehr» (geändert durch Design) → «Datenschutz» öffnen.
4. Ein Gericht anlegen («Hirsotto»), dann «Alle Daten löschen» → erster Schritt → «Endgültig löschen».
5. Manifest unter dem verlinkten Pfad laden.

Erwartetes Ergebnis:
- Schritt 1: Hinweis enthält «Zum Home-Bildschirm»; nach Schliessen und Neuladen nicht mehr sichtbar.
- Schritt 3: Text enthält «nur auf diesem Gerät», «Fotos werden nicht gespeichert», «kein Tracking», Hinweis auf Export; Link zur Lizenz.
- Schritt 4: «Hirsotto» weg; 36 Beispielgerichte; Willkommenshinweis erscheint wieder.
- Schritt 5: `name` «Wochentisch», `display` «standalone», Icons 192 und 512 vorhanden und ladbar.

### F12 Wochenbeginn Freitag Abend einstellen und planen (ergänzt: Wochenbeginn)

Vorbedingung: S0, Uhr wie 5.1 (Mi 9.12.2026 10:00). Jeder Viewport V1–V3.
Testdaten (Kalender zur Kontrolle): KW 49 = Mo 30.11.–So 6.12., KW 50 = Mo 7.12.–So 13.12., KW 51 = Mo 14.12.–So 20.12.2026. Planwochen bei Wochenbeginn Fr Abend:

| Planwoche | Position 0 | Position 7 (bestimmt KW) | Position 13 | Bezeichnung |
|---|---|---|---|---|
| vorherige | Fr 27.11. Abend | Di 1.12. Mittag | Fr 4.12. Mittag | «KW 49 · 27. Nov.–4. Dez. 2026» |
| **aktuelle** (enthält Mi 9.12. Mittag) | Fr 4.12. Abend | Di 8.12. Mittag | Fr 11.12. Mittag | «KW 50 · 4.–11. Dez. 2026» |
| nächste | Fr 11.12. Abend | Di 15.12. Mittag | Fr 18.12. Mittag | «KW 51 · 11.–18. Dez. 2026» |

Positionen der aktuellen Planwoche: 0 Fr 4.12. A · 1 Sa 5.12. M · 2 Sa A · 3 So 6.12. M · 4 So A · 5 Mo 7.12. M · 6 Mo A · 7 Di 8.12. M · 8 Di A · 9 Mi 9.12. M · 10 Mi A · 11 Do 10.12. M · 12 Do A · 13 Fr 11.12. M.

Foto-Fixtures (synthetisch wie F5, aus dem Wochenraster-Druck der App erzeugt; Feldlage gemäss Druck-HTML, Belegung nach Feldbeschriftung):
- `scan-fr-abend.jpg`: Raster gedruckt mit Wochenbeginn Freitag Abend, leicht schräg (15°), Tageslicht. Belegung: «Freitag Abend» Nr. 3; «Montag Mittag» Nr. 0, Nr. 22; «Mittwoch Abend» Nr. 22 (zweites Exemplar, US-41); «Freitag Mittag» Nr. 10.
- `scan-raster-mo-mittag.jpg`: Raster gedruckt mit Wochenbeginn Montag Mittag (Standard). Belegung: «Montag Mittag» Nr. 7; «Sonntag Abend» Nr. 28.

1. App öffnen (Wochenbeginn Montag Mittag). «Hinzufügen: Montag Mittag» → Spaghetti Bolognese; «Hinzufügen: Freitag Abend» → Pizza. «Vorherige Woche»: «Hinzufügen: Freitag Mittag» → Tomatensuppe; «Hinzufügen: Freitag Abend» → Ofenpoulet; «Hinzufügen: Sonntag Abend» → Resteessen. «Heute».
2. «Mehr» → «Wochenbeginn»: Vorschau lesen; Wochentag «Freitag» wählen, Vorschau lesen; Mahlzeit «Abend» wählen. localStorage vorher/nachher vergleichen.
3. Bereich «Woche».
4. «Nächste Woche»; «Vorherige Woche» zweimal; «Heute».
5. «Hinzufügen: Freitag Mittag» → Brot & Käse → «Fertig». «In Kalender exportieren» → Download lesen.
6. «Als Vorlage speichern» (Vorschlag prüfen) → Name «Freitagswoche» → speichern. «Nächste Woche» → «Vorlage anwenden» → «Freitagswoche» → «Ergänzen»; dann «Rückgängig».
7. «Heute» → «Woche kopieren» → Ziel Vorgabe (nächste Woche) → «Ersetzen» → «Zur Woche wechseln».
8. «Heute» → Bereich «Drucken» → «Wochenübersicht» → Vorschau → «Drucken»; dann «Wochenraster» → Vorschau.
9. Bereich «Scannen» → «Aus Fotos wählen» → `scan-fr-abend.jpg` → Prüfansicht prüfen → Ziel «diese Woche», «Ersetzen», «Übernehmen»; Woche prüfen; dann «Rückgängig».
10. «Scannen» → «Aus Fotos wählen» → `scan-raster-mo-mittag.jpg` → Hinweis und Ziel-Vorgabe prüfen → «Ersetzen» → «Übernehmen»; Woche prüfen; dann «Rückgängig».
11. «Mehr» → «Wochenbeginn» → «Montag», «Mittag». Bereich «Woche» prüfen; «In Kalender exportieren»; «Mehr» → «Vorlagen» → «Freitagswoche» Vorschau.

Erwartetes Ergebnis:
- Schritt 1: Gespeichert: 4.12. M [Tomatensuppe], 4.12. A [Ofenpoulet], 6.12. A [Resteessen], 7.12. M [Spaghetti Bolognese], 11.12. A [Pizza]; Vorwoche heisst «KW 49 · 30. Nov.–6. Dez. 2026».
- Schritt 2: Vorschau zuerst «Deine Woche: Mo Mittag – So Abend», nach «Freitag» «Deine Woche: Fr Mittag – Do Abend», nach «Abend» «Deine Woche: Fr Abend – Fr Mittag». Hinweis enthält «bleiben an ihrem Datum» und «neues Wochenraster». Gespeicherte Mahlzeiten und Vorlagen byte-gleich wie vorher; nur der Wochenbeginn in den Einstellungen geändert.
- Schritt 3: Überschrift «KW 50 · 4.–11. Dez. 2026»; 14 Felder in Reihenfolge «Freitag Abend» (4. Dez.) … «Freitag Mittag» (11. Dez.), Datum je Feld sichtbar; Freitag Abend [Ofenpoulet], Sonntag Abend [Resteessen], Montag Mittag [Spaghetti Bolognese], übrige leer. Tomatensuppe (4.12. M) und Pizza (11.12. A) nicht sichtbar. Heute-Markierung genau auf «Mittwoch Mittag» und «Mittwoch Abend» (9. Dez.). «Heute»-Schaltfläche nicht aktiv.
- Schritt 4: «Nächste Woche» → «KW 51 · 11.–18. Dez. 2026», «Freitag Abend» (11. Dez.) [Pizza], übrige leer, keine Heute-Markierung. Zweimal zurück → «KW 49 · 27. Nov.–4. Dez. 2026», «Freitag Mittag» (4. Dez.) [Tomatensuppe] als letztes Feld. «Heute» → KW 50 wie Schritt 3.
- Schritt 5: Datei `wochentisch-KW50-2026.ics` mit genau 4 VEVENT:
  `UID:20261204-A@wochentisch`, `DTSTART;TZID=Europe/Zurich:20261204T183000`, `DTEND;TZID=Europe/Zurich:20261204T191500`, `SUMMARY:Abend: Ofenpoulet`;
  `UID:20261206-A@wochentisch`, Start `20261206T183000`, `SUMMARY:Abend: Resteessen`;
  `UID:20261207-M@wochentisch`, Start `20261207T120000`, Ende `20261207T124500`, `SUMMARY:Mittag: Spaghetti Bolognese`;
  `UID:20261211-M@wochentisch`, Start `20261211T120000`, `SUMMARY:Mittag: Brot & Käse`.
  Nicht enthalten: `20261204-M` (Tomatensuppe), `20261211-A` (Pizza).
- Schritt 6: Namensvorschlag «Vorlage KW 50». Nach «Ergänzen» KW 51: Fr 11.12. A [Pizza, Ofenpoulet], So 13.12. A [Resteessen], Mo 14.12. M [Spaghetti Bolognese], Fr 18.12. M [Brot & Käse]. Nach «Rückgängig» nur Fr 11.12. A [Pizza].
- Schritt 7: Ziel-Vorgabe als «KW 51 · 11.–18. Dez. 2026» angeboten; Frage Ersetzen/Ergänzen erscheint (Ziel nicht leer). KW 51: Fr 11.12. A [Ofenpoulet], So 13.12. A [Resteessen], Mo 14.12. M [Spaghetti Bolognese], Fr 18.12. M [Brot & Käse]; Pizza entfernt. KW 50 unverändert; 4.12. M [Tomatensuppe] unverändert.
  Datenstand «S12» danach: 4.12. M [Tomatensuppe], 4.12. A [Ofenpoulet], 6.12. A [Resteessen], 7.12. M [Spaghetti Bolognese], 11.12. M [Brot & Käse], 11.12. A [Ofenpoulet], 13.12. A [Resteessen], 14.12. M [Spaghetti Bolognese], 18.12. M [Brot & Käse].
- Schritt 8: Wochenübersicht 1 Seite A4 quer, Titel «KW 50 · 4.–11. Dez. 2026», enthält Ofenpoulet, Resteessen, Spaghetti Bolognese, Brot & Käse, jeweils beim richtigen Datum (DA-01); enthält nicht «Tomatensuppe». Wochenraster: 1 Seite, Marker wie F4 Schritt 1, Text «Wochenbeginn: Freitag Abend», 14 Feldbeschriftungen ohne Datum, erste Position «Freitag Abend», letzte «Freitag Mittag».
- Schritt 9: Prüfansicht: Ziel «KW 50 · Fr 4. Dez. Abend – Fr 11. Dez. Mittag»; «5 Kärtchen erkannt»; Felder «Freitag 4. Dez. Abend» [Pizza], «Montag 7. Dez. Mittag» [Spaghetti Bolognese, Gemischter Salat], «Mittwoch 9. Dez. Abend» [Gemischter Salat], «Freitag 11. Dez. Mittag» [Tomatensuppe]; keine Frage zu Nr. 22 (bekannt, zweimal). Nach «Übernehmen»: Meldung «Plan übernommen: 5 Gerichte»; KW 50 enthält genau diese 4 Felder (Resteessen 6.12. A und Brot & Käse 11.12. M ersetzt bzw. entfernt); ausserhalb unverändert: 4.12. M [Tomatensuppe], 11.12. A [Ofenpoulet], KW 51 wie S12. Nach «Rückgängig»: Datenstand = S12.
- Schritt 10: Prüfansicht zeigt den Hinweis «Dieses Raster wurde für den Wochenbeginn Montag Mittag gedruckt (eingestellt: Freitag Abend).»; Ziel-Vorgabe «Mo 7. Dez. Mittag – So 13. Dez. Abend» (teilt 9 Mahlzeiten mit der angezeigten Planwoche, die Alternative 30.11.–6.12. nur 5); Felder «Montag 7. Dez. Mittag» [Ofenpoulet], «Sonntag 13. Dez. Abend» [Brot & Käse]. Nach «Übernehmen»: 7.12. M [Ofenpoulet], 13.12. A [Brot & Käse]; entfernt (im Fenster 7.12. M – 13.12. A): Spaghetti Bolognese 7.12. M, Brot & Käse 11.12. M, Ofenpoulet 11.12. A, Resteessen 13.12. A; unverändert: 4.12. M, 4.12. A, 6.12. A, 14.12. M, 18.12. M. Die App zeigt «KW 50 · 4.–11. Dez. 2026» (enthält 7.12. M) mit Freitag Abend [Ofenpoulet], Sonntag Abend [Resteessen], Montag Mittag [Ofenpoulet], Freitag Mittag leer. Nach «Rückgängig»: Datenstand = S12.
- Schritt 11: Hinweis wie Schritt 2; Datenstand weiterhin S12. Woche «KW 50 · 7.–13. Dez. 2026»: Montag Mittag [Spaghetti Bolognese], Freitag Mittag [Brot & Käse], Freitag Abend [Ofenpoulet], Sonntag Abend [Resteessen]; heute Mittwoch 9. Dez. markiert. iCal `wochentisch-KW50-2026.ics` mit genau 4 VEVENT: `20261207-M`, `20261211-M` (gleiche UID wie Schritt 5 → Kalender ersetzt), `20261211-A` (Start `T183000`, `SUMMARY:Abend: Ofenpoulet`), `20261213-A`. Vorschau «Freitagswoche» (Positionen, jetzt ab Montag Mittag): Montag Mittag [Ofenpoulet], Mittwoch Mittag [Resteessen], Mittwoch Abend [Spaghetti Bolognese], Sonntag Abend [Brot & Käse].

Varianten (V2 genügt; Ausgangszustand S0, dann Wochenbeginn Freitag Abend):
- F12b Umbruchtag: Uhr `2026-12-11T10:00` → Start in «KW 50 · 4.–11. Dez. 2026», Heute-Markierung nur «Freitag Mittag» (11. Dez.). Uhr `2026-12-11T14:00` → Start in «KW 51 · 11.–18. Dez. 2026», Heute-Markierung nur «Freitag Abend» (11. Dez.).
- F12c Jahreswechsel: Uhr `2026-12-30T10:00` → «KW 53 · 25. Dez.–1. Jan. 2027»; «Hinzufügen: Freitag Mittag» → Pizza; Export-Datei `wochentisch-KW53-2026.ics` mit `UID:20270101-M@wochentisch`. «Nächste Woche» → «KW 1 · 1.–8. Jan. 2027».
- F12d Datenexport/-import: Nach Schritt 2 exportiert, in Kontext S0 importiert → Wochenbeginn Freitag Abend übernommen, Woche wie Schritt 3. «Alle Daten löschen» → Wochenbeginn wieder Montag Mittag, Vorschau «Deine Woche: Mo Mittag – So Abend».
- Unit-Tests (Fachlogik, alle 14 Wochenbeginne): Fenster enthält jede Kombination Wochentag × Mahlzeit genau einmal; Fenster aufeinanderfolgender Wochen überlappen nie und lassen keine Mahlzeit aus; Bezeichnung nach US-37 AK1 für jeden Wochenbeginn um den Jahreswechsel 2026/27.

### F13 Regression Iteration 1: Doppeltipp, Neuladen, Layout (ergänzt: Text-Export)

Zweck: verhindert, dass die Fehler T-01 … T-14 aus dem Test der Iteration 1 (Testbericht Kapitel 3) und die gleiche Fehlerklasse T-16 wieder auftreten; prüft NFR-34. Der Flow fasst die Regressionstests der Entwicklung (`tests/e2e/f13-regression.e2e.mjs`) und die Nachtests des Testers (`tests/qa/nachtest-it2.mjs`, Teile `tfix`, `doppelt`) als verbindliche Anforderung zusammen.

Vorbedingung: S0 (5.1), sofern nicht anders angegeben; jeder Teil in einem eigenen Browser-Kontext. Ausgangszustand «S13»: S0, Vorlage «Beispielwoche» auf KW 50 angewendet (Mo M [Spaghetti Bolognese, Gemischter Salat]), Leere Kärtchen Nr. 36–41 reserviert (wie F4 Schritt 3).
Testdaten Doppeltipp: **Touch-Doppeltipp** = zwei Tipps an derselben Stelle im Abstand von 90 ms und (zweiter Lauf) 150 ms; **Doppelklick** = `dblclick` der Maus (V2); **getrennte Tipps** = zwei Tipps im Abstand von 700 ms. Die Stelle des zweiten Tipps ist die des ersten, auch wenn dort inzwischen ein anderes Element liegt.

Teil A Doppeltipp (NFR-34; V1, V2, V3; Ausgangszustand S13):
1. Montag Mittag: Touch-Doppeltipp auf «Spaghetti Bolognese entfernen»; dann «Rückgängig». Danach getrennte Tipps auf «Spaghetti Bolognese entfernen» und «Gemischter Salat entfernen».
2. «Gerichte» → «Neues Gericht» → Name «Doppelgericht» → Touch-Doppeltipp auf «Speichern».
3. «Woche» → «Wochenaktionen» → «Vorlage anwenden» → Touch-Doppeltipp auf «Beispielwoche» (Woche nicht leer, die Frage «Ersetzen»/«Ergänzen» erscheint unter dem Finger); dann «Abbrechen».
4. «Mehr» → Touch-Doppeltipp auf «Alle Daten löschen»; dann «Abbrechen».
5. «Gerichte» → Abschnitt «Leere Kärtchen» → Touch-Doppeltipp auf «Nr. 36 freigeben».
6. «Woche» → «Wochenaktionen» → Touch-Doppeltipp auf «Woche leeren» → in der Bestätigung Touch-Doppeltipp auf «Leeren»; dann «Rückgängig».
7. Auswahl und Stepper (geändert: Iteration 3): «Hinzufügen: Dienstag Mittag» → Touch-Doppeltipp auf «Pizza» → «Fertig»; danach «Dienstag Mittag» erneut öffnen und zwei getrennte Tipps auf «Pizza» (Gegenprobe) → «Fertig». «Drucken» → «Kärtchen» → Touch-Doppeltipp auf «Reis mehr».
8. Text-Import (US-43, US-44): mit dem vollständigen Text aus F14 Schritt 1 «Text einfügen» → «Prüfen» → Touch-Doppeltipp auf «Importieren»; dann einmal «Rückgängig». Ebenso mit dem Text «TN» aus F14 Schritt 9 und Touch-Doppeltipp auf «Abgleichen».

Teil B Neuladen und zweiter Tab (V1, V3):
9. Wochenbeginn Freitag Abend, dann Bereich «Woche»; danach Wochenbeginn Dienstag Mittag, Bereich «Woche» (T-01).
10. Bei Wochenbeginn Freitag Abend und Sa 5.12. M [Pizza]: «Wochenaktionen» → «Woche leeren»; «Abbrechen». Wochenbeginn Montag Mittag mit Di 8.12. M [Pizza]: «Woche leeren»; «Abbrechen» (T-04).
11. «Gerichte» → «Neues Gericht», Name «Halb eingegeben» tippen, ohne zu speichern die Seite neu laden.
12. Text-Import nach F14 Schritt 6 ausführen, dann die Seite neu laden und «Wochenaktionen» öffnen (US-43 AK4).
13. Zwei Tabs derselben App (V2): in Tab 2 Wochenbeginn Freitag Abend wählen und einen Eintrag entfernen; in Tab 1 (Bereich «Drucken» → «Wochenübersicht» geöffnet) zur Woche wechseln (R-01).

Teil C Layout und Zugänglichkeit (V1, V2, V3, hell und dunkel; Ausgangszustand S13):
14. «Drucken» → «Kärtchen», bis ans Listenende scrollen (T-05). Text auf 200 % vergrössern, Bereiche «Woche», «Gerichte», «Mehr» öffnen (T-06).
15. «Gerichte» → «Neues Gericht» → Name mit 30 bzw. 31 Zeichen; «Woche» → «Hinzufügen: Dienstag Mittag» → Suche mit 46 Zeichen → «… neu anlegen» (T-08, T-17).
16. «Scannen»: «Anleitung Scannen» lesen, schliessen, Link «Noch kein Raster? Zum Drucken» messen (T-09, T-12); Foto `scan-schraeg.jpg` bis zur Prüfansicht (T-07, T-14).
17. «Mehr»: «Wochenbeginn» (Name und Beschreibung), Radiogruppen per Pfeiltasten (T-10, T-11); «Gerichte»: Überschriften der Kategorien (T-13).

Erwartetes Ergebnis:
- Schritt 1: Nach dem Doppeltipp ist nur Spaghetti Bolognese entfernt, Montag Mittag = [Gemischter Salat]; «Rückgängig» stellt [Spaghetti Bolognese, Gemischter Salat] her. Getrennte Tipps werden nicht blockiert: Montag Mittag danach leer.
- Schritt 2: genau 1 Gericht «Doppelgericht»; danach ist kein Dialog offen (`dialog[open]` = 0).
- Schritt 3: Nach dem Doppeltipp ist die Frage «Ersetzen»/«Ergänzen» offen; KW 50 unverändert (Mo M [Spaghetti Bolognese, Gemischter Salat]); nach «Abbrechen» localStorage byte-gleich wie vor dem Schritt.
- Schritt 4: Offen ist der erste Schritt «Alle Daten löschen?» mit «Zuerst exportieren» und «Weiter», nicht «Wirklich alles löschen?»; Daten unverändert.
- Schritt 5: genau Nr. 36 freigegeben (Nr. 37–41 weiter reserviert); kein Dialog «Gericht bearbeiten» offen; die Meldung mit «Rückgängig» ist sichtbar und nicht verdeckt.
- Schritt 6: Der erste Doppeltipp öffnet genau eine Bestätigung «Alle 14 Felder der KW 50 leeren?»; der zweite Doppeltipp leert die Woche genau einmal und öffnet nichts darunter. «Rückgängig» stellt S13 her.
- Schritt 7: Nach dem Touch-Doppeltipp auf «Pizza» ist Dienstag Mittag = [Pizza] (Doppeltipp auf dieselbe Zeile fügt einmal hinzu, US-03 AK4, E-D41); die zwei getrennten Tipps der Gegenprobe fügen je einmal hinzu, danach Dienstag Mittag = [Pizza, Pizza, Pizza] (zulässig nach US-03 AK4, Testbericht B-14). «Anzahl Reis» um 2 erhöht (Stepper: jeder Tipp zählt). (geändert: Iteration 3)
- Schritt 8: genau ein Import bzw. Abgleich; ein einziges «Rückgängig» stellt den Datenstand vor dem Import byte-gleich her (kein zweiter Import im Verlauf).
- Schritt 9: `window.scrollY` = 0, Kopfzeile sichtbar, Tab-Leiste am unteren Rand; zuletzt «KW 50 · 8.–14. Dez. 2026».
- Schritt 10: Titel «Alle 14 Felder der KW 50 (4.–11. Dez.) leeren?» bzw. bei Montag Mittag «Alle 14 Felder der KW 50 leeren?».
- Schritt 11: Nach dem Neuladen bleibt die App auf der aufgerufenen Route (Bereich «Gerichte», `#/gerichte`) ohne offenen Dialog und ohne Fehlermeldung; kein Gericht «Halb eingegeben»; localStorage byte-gleich wie vor Schritt 11 (ausser Merkern, die nicht zu den Nutzdaten gehören). Ein Neuladen in «Woche» zeigt weiterhin die aktuelle Planwoche, nicht die zuletzt angezeigte (US-02 AK4). (geändert: Iteration 3, E-D46)
- Schritt 12: «Import rückgängig» ist nach dem Neuladen vorhanden und stellt den Stand vor dem Import her.
- Schritt 13: Tab 1 zeigt die Planwoche nach dem neuen Wochenbeginn (Wochenübersicht mit Titel nach US-37 AK1); das «Rückgängig» aus Tab 1 ist verworfen; keine Konsolenfehler.
- Schritt 14: Die Druckleiste liegt direkt über der Tab-Leiste (Abstand ≤ 1 px), am Listenende darunter die Vorschau; bei 200 % kein horizontales Scrollen, Tab-Beschriftungen nicht abgeschnitten und nicht überlappend.
- Schritt 15: Hinweis «Langer Name …» erst ab 31 Zeichen, in «Neues Gericht» und beim Anlegen aus der Auswahl; das Namensfeld verweist per `aria-describedby` auf den Hinweis.
- Schritt 16: Anleitung enthält «Halte das Gerät über das Raster» (nicht «iPhone»); Link ≥ 44 × 44 px; Prüfansicht mit Zellen «Montag 7. Dez. Mittag» (`cell`) und Overlay-Beschreibung «Foto mit 4 erkannten Ecken und 12 Kärtchen, davon 1 ausserhalb der Felder».
- Schritt 17: genau ein button «Wochenbeginn», Wert («Montag Mittag») als Beschreibung; Knopf-Radiogruppen mit roving tabindex, Pfeiltasten wählen und speichern; 5 Kategorien als `h3`, Bereich mit `h1`.

### F14 Text-Export und Text-Import (ergänzt: Text-Export)

Vorbedingung: V1, V2, V3 (Varianten V2 genügt, sofern nicht anders angegeben), Uhr wie 5.1. Zwischenablage im Test erlaubt (`clipboard-read`, `clipboard-write`), sofern nicht anders angegeben.
- **Gerät A** (Kontext 1): S0; Wochenbeginn Freitag Abend; Vorlage «Beispielwoche» auf KW 50 (4.–11. Dez.) angewendet; neues Gericht «Kürbis «Spezial» & Co.» (Spezial, erhält Nr. 36) in «Mittwoch Abend» (9. Dez.); 2 leere Kärtchen reserviert (Nr. 37, 38); Mittag 11:45.
- **Gerät B** (Kontext 2): S0; KW 50 (Wochenbeginn Montag Mittag) Mo M [Pizza]; Mittag 12:15.
- **Gerät C** (Kontext 3): S0; neues Gericht «Hörnli mit Ghackets» (Hauptgericht, erhält Nr. 36); 4 leere Kärtchen reserviert (Nr. 37–40); Wochenbeginn Freitag Abend; Mahlzeiten Mo 7.12. M [Lasagne, Pizza], Mi 9.12. A [Hörnli mit Ghackets], Fr 11.12. M [Reis]; Mittag 11:45. Vorlage «Beispielwoche» vorhanden.
- **Text TN** («Nur Gerichte», wie nach Bearbeitung in einem Chat): Text aus Schritt 2 (Gerät A), von Hand geändert: «Pizza» (Nr. 3) heisst «Pizza Margherita»; «Reis» (Nr. 16) hat die Kategorie Hauptgericht statt Beilage; «Lasagne» hat Nr. 40 statt Nr. 12; zusätzlich «Hirsotto» (Beilage, Nr. 12, ohne `id`). TN enthält damit 38 Gerichte: 33 unveränderte Beispielgerichte, «Pizza Margherita», «Reis», «Lasagne», «Kürbis «Spezial» & Co.» (Spezial, Nr. 36) und «Hirsotto». Als Datei `tests/fixtures/text-nur-gerichte-konflikt.json` abzulegen.
- **Fremde Texte**: «Hallo, das ist kein Export»; `{"hallo":1}`; `{"dishes":[]}`; `[1,2,3]`; `{"app":"rezepte","schema":2,"dishes":[{"name":"Pizza","cat":"haupt","card":3}]}`; «Hier sind meine Daten:» + Zeilenumbruch + Text aus Schritt 1. Kaputter Text: Text aus Schritt 1 ohne die letzten 20 Zeichen. Zukunft: Text aus Schritt 1 mit `"schema": 99`.

1. Gerät A: «Mehr» → «Als Text kopieren»: Text im Feld lesen → «Kopieren» → Zwischenablage lesen.
2. Gerät A: Umfang «Nur Gerichte» → Text lesen → «Kopieren» → «Fertig».
3. Gerät B: «Mehr» → «Text einfügen» → ohne Text «Prüfen».
4. Gerät B: kaputten Text einfügen → «Prüfen»; nacheinander jeden fremden Text → «Prüfen»; dann den Zukunfts-Text → «Prüfen».
5. Gerät B: Text aus Schritt 1 einfügen, mit zwei Leerzeilen davor und danach → «Prüfen» → Bestätigung lesen → «Zuerst sichern» → «Importieren».
6. Gerät B: Daten und Woche prüfen.
7. Gerät B: «Rückgängig».
8. Gerät B: Schritte 5 und 6 wiederholen, Seite neu laden, «Wochenaktionen» → «Import rückgängig».
9. Gerät C: «Text einfügen» → TN → «Prüfen» → Bestätigung lesen → «Abgleichen».
10. Gerät C: Gerichteliste, Woche (KW 50 · 4.–11. Dez. 2026), Vorlage und Einstellungen prüfen; «Drucken» → «Kärtchen» → Vorschau.
11. Gerät C: «Rückgängig».
12. Gerät C: «Als Text kopieren» → «Nur Gerichte» → «Kopieren» → «Fertig» → «Text einfügen» → diesen Text → «Prüfen».

Erwartetes Ergebnis:
- Schritt 1: Text beginnt mit `{` und enthält `"app": "wochentisch"`, `"schema": 2`, `dishes` (37), `meals`, `templates`, `blanks` (37, 38), `settings` mit Wochenbeginn Freitag Abend und Mittag 11:45; kein Gerätename, keine Benutzerdaten. Hinweis «Der Text enthält alle Gerichte …». Nach «Kopieren»: Meldung «Text kopiert. Du kannst ihn jetzt einfügen, z. B. in einen Chat.» (`status`); Zwischenablage = Feldinhalt (zeichengleich). Daten von A byte-gleich.
- Schritt 2: Text enthält `"scope": "dishes"` und 37 Gerichte, aber keine `meals`, `templates`, `settings`; Hinweis enthält «ohne Planung» und «Planung bleibt erhalten». Nach «Fertig» Fokus auf «Als Text kopieren».
- Schritt 3: «Bitte zuerst einen Text einfügen.» als `alert`; Feld `aria-invalid="true"`.
- Schritt 4: Kaputter Text und jeder fremde Text: «Dieser Text ist keine Wochentisch-Sicherung. Es wurde nichts geändert.» (auch `{"dishes":[]}`, T-19); Zukunfts-Text: «… neueren Version. Bitte App aktualisieren …». Jeweils `alert`, Text bleibt im Feld, keine Bestätigung, localStorage von B byte-gleich, keine Konsolenfehler.
- Schritt 5: Bestätigung «Daten importieren?» mit «37 Gerichte», «Alle Daten auf diesem Gerät werden ersetzt.»; «Zuerst sichern» lädt `wochentisch-daten-2026-12-09.json` (Daten von B) herunter, die Bestätigung bleibt offen. Nach «Importieren»: Bereich «Woche», Meldung «Daten importiert» mit «Rückgängig».
- Schritt 6: Nutzdaten von B = Nutzdaten von A (`JSON.stringify` gleich); Überschrift «KW 50 · 4.–11. Dez. 2026»; «Mittwoch Abend» (9. Dez.) enthält «Kürbis «Spezial» & Co.» als Text; Mo M [Pizza] von B ist ersetzt; Mittag 11:45.
- Schritt 7: Datenstand von B byte-gleich wie vor Schritt 5 (Mo M [Pizza], Wochenbeginn Montag Mittag, Mittag 12:15); Meldung «Rückgängig gemacht».
- Schritt 8: Nach dem Neuladen ist «Import rückgängig» vorhanden; danach Datenstand wie Schritt 7.
- Schritt 9: Bestätigung «Gerichte abgleichen?» mit «3 neu, 4 geändert, 33 unverändert, Planung bleibt erhalten.» und «Vorlagen und Einstellungen bleiben ebenfalls unverändert.» (neu: Pizza Margherita, Kürbis «Spezial» & Co., Hirsotto; geändert: Reis, Lasagne aus dem Text sowie Pizza und Hörnli mit Ghackets wegen Nummernkonflikt). Liste «Konflikte» mit genau 4 Einträgen: «Nr. 3: Pizza bekommt Nr. 41, Nr. 3 wird Pizza Margherita.»; «Nr. 36: Hörnli mit Ghackets bekommt Nr. 42, Nr. 36 wird Kürbis «Spezial» & Co.»; «Lasagne: Nr. 12 wird Nr. 40 …»; «Nr. 40: Reservierung aufgehoben …». Keine Bestätigung «Daten importieren?», kein Text «werden ersetzt». Nach «Abgleichen» Meldung «Gerichte abgeglichen: 3 neu, 4 geändert» mit «Rückgängig».
- Schritt 10: 40 Gerichte; «Pizza Margherita» Nr. 3, «Pizza» Nr. 41, «Hörnli mit Ghackets» Nr. 42, «Reis» unter Hauptgericht Nr. 16, «Lasagne» Nr. 40, «Hirsotto» unter Beilage Nr. 12, «Kürbis «Spezial» & Co.» unter Spezial Nr. 36; keine doppelte Nummer, kein doppelter Name. Leere Kärtchen: Nr. 37–39. Mahlzeiten, Vorlagen und Einstellungen byte-gleich wie vorher: Woche «KW 50 · 4.–11. Dez. 2026» zeigt Montag Mittag [Lasagne, Pizza], Mittwoch Abend [Hörnli mit Ghackets], Freitag Mittag [Reis]; Wochenbeginn Freitag Abend, Mittag 11:45. Kärtchen-Vorschau: «Pizza» mit Nr. 41, «Hörnli mit Ghackets» mit Nr. 42, «Pizza Margherita» mit Nr. 3.
- Schritt 11: Datenstand von C byte-gleich wie vor Schritt 9 (Lasagne Nr. 12, Hörnli Nr. 36, Reservierung Nr. 37–40).
- Schritt 12: «Keine Änderungen nötig: alle 37 Gerichte sind schon gleich.» nur mit «Fertig»; Daten unverändert.

Varianten:
- F14b Zwischenablage verweigert (V1, V2, V3): Gerät A ohne Berechtigung (`NotAllowedError`) bzw. ohne `navigator.clipboard`: «Als Text kopieren» → «Kopieren» → «Kopieren nicht möglich. Markiere den Text im Feld und kopiere ihn von Hand.»; Fokus im Feld «Daten als Text», ganzer Text markiert (`selectionStart` 0, `selectionEnd` = Textlänge); keine Konsolenfehler; Daten unverändert. Auf dem Gerät (Safari iOS, Web-App): Markieren, Kopieren in eine Nachrichten-App und zurück einfügen ergibt einen gültigen Text (manuell, B-15).
- F14c Eigenes Gericht drucken und scannen (V1, V3): Gericht «Kürbisrisotto» (Hauptgericht) anlegen → «bekommt Nr. 36»; «Drucken» → «Kärtchen»: Kärtchen Nr. 36 im Bogen; synthetisches Foto (Raster und Kärtchen aus dem Druck-HTML, wie F5) mit Nr. 36 in «Mittwoch Mittag» → Prüfansicht «Mittwoch 9. Dez. Mittag» [Kürbisrisotto] → «Übernehmen». Ebenso nach Schritt 10 mit «Hörnli mit Ghackets» (Nr. 42) (US-44 AK8).
- F14d Grosse Texte (V2): 1 MB ungültiger Text → Meldung in < 2 s, keine Änderung, Oberfläche bleibt bedienbar; Text über 5 MB → «Der Text ist zu lang (über 5 MB). Es wurde nichts geändert.»
- F14e Sonderzeichen (V2): Gerichtnamen «Kürbis 🎃 Risotto» und `</textarea><img src=x onerror=alert(1)>` → Rundreise wie Schritte 1, 5, 6 ergibt identische Namen; kein Skript ausgeführt, kein `<img>` erzeugt (NFR-33).
- F14f Datei «Nur Gerichte» (V2): TN als Datei über «Daten importieren» → gleiche Bestätigung und gleiches Ergebnis wie Schritt 9/10 (US-30 AK6).

### F15 Bedienung iPhone/iPad (geändert: Iteration 3)

Zweck: prüft die Neuerungen der Iteration 3 mit den Vorgaben der App (ohne die Merker aus 5.1). Umsetzung: `tests/e2e/f15-usability.e2e.mjs`.

Vorbedingung: Uhr wie 5.1; S0 mit geschlossenem Willkommens- und Installationshinweis (ausser Schritt 12), sofern nicht anders angegeben; Viewport V1, sofern nicht anders angegeben. Testdaten:
- **G106**: die 36 Beispielgerichte plus 70 weitere erfundene Gerichte «Testgericht 01 Rösti» … «Testgericht 70 Curry» (Kategorien reihum) = 106 Gerichte.
- **H** (Historie): Vorlage «Beispielwoche» auf KW 48 (23.–29. Nov.) und KW 49 (30. Nov.–6. Dez.) angewendet; damit steht «Birchermüesli» in beiden Vorwochen in «Mittwoch Abend».

1. Ansicht (US-45): S0, KW 50 mit Vorlage «Beispielwoche», zusätzlich Mi 9.12. A [Pizza, Reis]. Ansicht prüfen; «Montag Mittag bearbeiten» antippen → «Fertig»; auf der Tabelle nach links wischen, dann nach rechts, dann steil (120 px waagrecht, 80 px senkrecht); «Tage» wählen, neu laden.
2. V3 und V2 (US-45 AK1, US-27 AK1): S0, App öffnen.
3. Auswahl (US-03, US-47; S0 + H, zusätzlich Mi 2.12. A [Lasagne]): «Hinzufügen: Mittwoch Abend» → Fokus prüfen; «Vorschläge» lesen; «alpler» tippen → «Älplermagronen» antippen; «gurken» tippen → Enter; «Gurkensalat entfernen» (im Abschnitt «Im Feld»); «Pizza» tippen → Doppeltipp auf «Pizza» → «Fertig».
4. Sheet (US-03 AK1): «Montag Mittag bearbeiten» → Grabber langsam 40 px nach unten ziehen, loslassen; dann schnell 160 px nach unten wischen.
5. Messung (NFR-35; G106, KW 50 leer, Ansicht «Übersicht»): 10 Mahlzeiten mit 14 Gerichten planen – Mo M [Spaghetti Bolognese, Gemischter Salat], Mo A [Brot & Käse], Di M [Gemüsecurry, Reis], Di A [Tomatensuppe], Mi M [Ofenpoulet, Salzkartoffeln], Mi A [Pizza], Do M [Älplermagronen], Do A [Omelette], Fr M [Fischfilet, Reis], Fr A [Resteessen]; je Feld: Feld antippen, je Gericht die ersten 5 Buchstaben tippen und den Treffer antippen, «Fertig». Gezählt werden Taps (Klicks) in der App, nicht Tastatureingaben.
6. Familienkalender (US-48; KW 50 mit «Beispielwoche»): «In Kalender exportieren» (unter der Übersicht) → Dialog lesen → «Kalenderdatei teilen». Erneut «In Kalender exportieren» → «Nicht mehr anzeigen» → «Fertig»; «Wochenaktionen» → «In Kalender exportieren». «Mehr» → Reihenfolge der Abschnitte, Hilfetext beim Feld «Name in der Datei (optional)» → «So kommt die Woche in den Familienkalender» → «Fertig»; «Woche» → «In Kalender exportieren».
7. Woche wählen (US-46): Wochenbezeichnung antippen → «Datum» 28.3.2027 → Bezeichnung lesen → «Zur Woche»; erneut antippen → «Heute».
8. Prüfansicht (US-23 AK6, US-25 AK4): Leere Kärtchen Nr. 36–41 reserviert; «Scannen» → «Aus Fotos wählen» → `scan-schraeg.jpg` → «Foto ansehen» → «Schliessen»; in der Aktionsleiste «Ändern» → «Nächste» → «Fertig».
9. Prüfansicht ohne offene Nummern (US-23 AK4): S0 mit zusätzlichem Gericht, `scan-fr-abend.jpg` bis zur Prüfansicht.
10. Performance (NFR-36; G106 + H): «Hinzufügen: Mittwoch Abend» öffnen, «rö» tippen, «Fertig», Bereich «Gerichte» öffnen; Zeiten messen.
11. Kleines iPhone 375×667 (US-03 AK7, US-45 AK3; G106, KW 50 mit «Beispielwoche»): Woche ansehen; «Sonntag Abend bearbeiten» → «sa» tippen.
12. Hinweise und Meldungen (V1, V2; Installationshinweis nicht geschlossen; KW 50 mit «Beispielwoche»): Woche ansehen; «Drucken» → «Kärtchen» → «Anzahl aus Woche oder Vorlage übernehmen» → «Übernehmen». Danach in «Woche» (Ansicht «Tage») einen Eintrag entfernen und zu «Drucken» wechseln.
13. iPad-Raster (V2; KW 50 mit «Beispielwoche», zusätzlich Gericht «Hackbraten» in Di 8.12. M).

Erwartetes Ergebnis:
- Schritt 1: radio «Übersicht» gewählt; Beschreibung von «Montag Mittag bearbeiten» = «7. Dez.: Spaghetti Bolognese, Gemischter Salat»; «Mittwoch Abend bearbeiten» enthält «+2 weitere»; Zeile mit «heute» vorhanden; ein Tap öffnet dialog «Montag Mittag»; Tabelle niedriger als 1100 px; «In Kalender exportieren» unter der Tabelle. Wischen links → KW 51, rechts → KW 50, steil → kein Wechsel. Nach «Tage» und Neuladen: radio «Tage» gewählt, `wochentisch:ui.weekView` = `tage`.
- Schritt 2: V3 radio «Tage» gewählt; V2 keine radiogroup «Ansicht», button «In Kalender exportieren» mit sichtbarem Text «In Kalender», bei leerer Woche deaktiviert.
- Schritt 3: Fokus im searchbox «Gericht suchen»; Überschrift «Vorschläge», erster Vorschlag «Birchermüesli» (in beiden Vorwochen im Feld), Hinweis «letzten Mi Abend» vorhanden; «Lasagne» unter den Vorschlägen. Mit «alpler»: Überschrift «Treffer», keine Filter, Trefferstelle «Älpler» markiert; nach dem Antippen Suchfeld leer und fokussiert. Enter bei «gurken» fügt «Gurkensalat» hinzu; list «Im Feld» = [Älplermagronen, Gurkensalat], nach dem Entfernen [Älplermagronen]. Nach Doppeltipp auf «Pizza» und «Fertig»: Mittwoch Abend hat genau 2 Einträge [Älplermagronen, Pizza].
- Schritt 4: unter der Schwelle bleibt das Sheet offen; nach dem Wischen ist es geschlossen (wie «Fertig»).
- Schritt 5: höchstens 40 Taps (Iteration 3 gemessen: 34); gespeichert genau 14 Einträge in 10 Mahlzeiten.
- Schritt 6: Dialog «In den Familienkalender» enthält «KW 50 · 7.–13. Dez. 2026 · 14 Termine», den Schritt «Kalenderdatei teilen» antippen, «In Dateien sichern», «Alle hinzufügen», «den Kalender wählen», «Familienkalender», «Woche schon einmal übernommen?», «Lösche darum zuerst die alten Termine dieser Woche». «Kalenderdatei teilen» lädt `wochentisch-KW50-2026.ics` (Inhalt wie F7), schliesst den Dialog, Meldung «Kalenderdatei erstellt: wochentisch-KW50-2026.ics. Beim Hinzufügen den Familienkalender wählen.». Nach «Nicht mehr anzeigen» exportiert «Wochenaktionen» → «In Kalender exportieren» direkt (Download). In «Mehr» steht «Daten» vor «Kalender»; Hilfetext enthält «Apple Kalender fragt beim Hinzufügen nach dem Kalender»; der Dialog aus «Mehr» hat kein «Kalenderdatei teilen»; danach öffnet «In Kalender exportieren» wieder zuerst den Dialog.
- Schritt 7: Dialog «Woche wählen» zeigt «KW 12 · 22.–28. März 2027»; nach «Zur Woche» Überschrift mit «KW 12»; nach «Heute» «KW 50».
- Schritt 8: img «Foto mit 4 erkannten Ecken und 12 Kärtchen, davon 1 ausserhalb der Felder»; Vorschaubild höchstens 100 × 76 px; dialog «Foto» mit Bild, schliesst mit «Schliessen». «Übernehmen» ohne Scrollen vollständig im Bildschirm (unterer Rand ≤ 844 px); Leiste zeigt «Ziel: KW 50 · diese Woche», nach «Nächste» → «Fertig» «Ziel: KW 51 · nächste Woche».
- Schritt 9: Zusammenfassung ohne «davon 0».
- Schritt 10: 106 Gerichte gespeichert; Auswahl öffnen < 300 ms, Treffer für «rö» (≥ 14 Zeilen) < 100 ms, Bereich «Gerichte» < 300 ms (Chrome im Test).
- Schritt 11: kein horizontales Scrollen (`scrollWidth ≤ 375`); mit Tastatur (291 px) mindestens 4 Trefferzeilen sichtbar.
- Schritt 12: Der Inhalt endet über dem Installationshinweis (nichts verdeckt, Journey J-02); die Meldung nach «Übernehmen» steht über «Drucken», «Drucken» ist sofort tippbar (Journey J-01); beim Wechsel zu «Drucken» ist die Meldung «Rückgängig» aus «Woche» geschlossen.
- Schritt 13: Gerichtnamen mit längstem Wort ≤ 13 Zeichen werden im Raster nicht getrennt (`hyphens: manual`).

---

### F17 Wochenbeginn Freitag Abend: Wochengrenze, Erklärblatt, Einkauf (ergänzt: visuelle Hilfen)

Uhr 9.12.2026 10:00 (Mittwoch), Wochenbeginn Freitag Abend, KW 50 mit «Beispielwoche», Vorgaben der App (5.1, wie F15). Test: `tests/e2e/f17-wochenbeginn-hilfen.e2e.mjs`.
1. iPhone «Übersicht»: region «KW 51 noch nicht geplant» mit «Beginnt Fr 11. Dez. Abend · Einkauf Fr Nachmittag (in 2 Tagen)»; img «Mittag gehört zur Vorwoche (KW 49)» zeigt «KW 49 / Vorwoche»; button «Abend gehört zur nächsten Woche (KW 51) – KW 51 öffnen» ≥ 44 px hoch; Schnitt in erster und letzter Zeile.
2. «Tage»: Schnittzeilen «Wochenwechsel · ab hier KW 50» und «… KW 51»; «Abend gehört zu KW 51». «KW 51 planen» im Hinweis → Überschrift «KW 51 · 11.–18. Dez. 2026», kein Hinweis.
3. iPad quer: Schnitt «Wochenwechsel», Feld «Freitag Mittag» mit Beschreibung «11. Dez., Ende, nächster Freitag», Hinweis einzeilig «Nächste Woche (KW 51) ist noch nicht geplant · beginnt Fr 11. Dez. Abend · Einkauf Fr Nachmittag, in 2 Tagen», kein Scrollen. Mit 7 geplanten Mahlzeiten in KW 51 kein Hinweis.
4. Drucken → Wochenraster → «Drucken»: Feld 0M getönt (rgb 235,235,235), Balken, «Einkauf für die nächste Woche: Freitag Nachmittag», «So lesen:» einzeilig; PDF 1 Seite A4 quer. «Erklärblatt drucken (A4 quer)»: «So liest du unseren Wochenplan», PDF 1 Seite A4 quer (geändert: Iteration 5).
5. Mehr → «Einkauf für die nächste Woche» → «Anderer Tag …» → Donnerstag, «Abend» → «Fertig»: Zeile «Einkauf: Do Abend»; Woche: «Einkauf Do Abend (morgen)». «Keine Erinnerung»: kein Hinweis, gespeichert `shopping: "off"`.
6. Regression V1–V3 mit Montag Mittag: keine neuen Elemente in Woche (beide Ansichten), Mehr und Druck; kein Knopf «Erklärblatt drucken (A4 quer)».
Ergänzend: Erkennung mit getöntem Ende-Feld `tests/e2e/scan-set.e2e.mjs` («Tönung Ende-Feld», 16 Bilder, je 3 Kärtchen im getönten Feld, Graustufen und Laserdruck).

## 6 Nicht-funktionale Anforderungen

| ID | Bereich | Anforderung (messbar) | Prüfung |
|---|---|---|---|
| NFR-01 | Plattform | Alle Flows funktionieren in Safari iOS 26 und iPadOS 26 (Browser und Web-App) auf iPhone und iPad, hoch und quer. | Manueller Abnahmetest auf Gerät |
| NFR-02 | Plattform | Aktuelles Chrome/Firefox/Safari auf dem Desktop: F1–F10 lauffähig (zweitrangig, keine Layout-Optimierung nötig). | Playwright Chrome |
| NFR-03 | Plattform | Layout korrekt in 390×844, 1180×820, 820×1180 und bei Drehung ohne Neuladen; kein horizontales Scrollen der Seite; Safe Areas (Notch, Home-Indikator) respektiert. | Playwright + Sichtprüfung |
| NFR-04 | Performance | Start bis bedienbar (Kopfzeile + Felder) < 2 s auf iPhone der aktuellen Generation, aus dem Cache < 1 s; im Test (Chrome, lokal) `DOMContentLoaded` bis Felder sichtbar < 1 s. | Playwright Timing |
| NFR-05 | Performance | Erkennung eines 12-MP-Fotos (Auswahl bis Prüfansicht) < 5 s auf aktuellem iPhone; 48-MP-Foto < 8 s. Hauptthread nie > 200 ms blockiert. | Messung auf Gerät, Long-Task-API |
| NFR-06 | Performance | Hinzufügen/Entfernen eines Gerichts reagiert < 100 ms; Gerichteliste mit 240 Einträgen scrollt flüssig. | Playwright Timing |
| NFR-07 | Erkennung | ≥ 98 % der Kärtchen werden erkannt bei Kamera-Neigung bis 30°, Drehung in der Ebene beliebig, Foto ≥ 8 MP, Raster ≥ 60 % der Bildbreite, normales Raumlicht. | Fixture-Satz ≥ 20 Fotos, ≥ 300 Kärtchen |
| NFR-08 | Erkennung | 0 falsch gelesene Nummern (lieber übersehen als falsch): Hamming-Distanz ≤ 5 gemäss Briefing; Nummern ausserhalb 0–243 werden verworfen. | Fixture-Satz, Prüfung jedes Ergebnisses |
| NFR-09 | Erkennung | 0 falsche Feldzuordnungen bei Kärtchen, deren Mittelpunkt ≥ 3 mm innerhalb eines Feldes liegt; Reihenfolge nach Höhe korrekt bei vertikalem Abstand ≥ 5 mm. | Fixture-Satz |
| NFR-10 | Erkennung | Fotos werden nur im Speicher verarbeitet, nie gespeichert oder übertragen; nach Abschluss/Abbruch werden Bilddaten freigegeben. | Code-Review, localStorage-Prüfung |
| NFR-11 | Offline | Nach dem ersten Laden alle Funktionen offline (F9); Service Worker cached alle App-Dateien inkl. `vendor/`, Icons, Worker. | F9 |
| NFR-12 | Offline | App-Update: neue Version wird erkannt, Hinweis zum Neuladen; kein Datenverlust beim Update; Cache-Name versioniert. | Manuell + Playwright |
| NFR-13 | Datenschutz | 0 Requests an fremde Origins zur Laufzeit (keine CDNs, Schriften, Analytics); CSP `default-src 'self'` ohne Ausnahmen für fremde Hosts. | Playwright Request-Log, Header/Meta-Prüfung |
| NFR-14 | Datenschutz | Keine personenbezogenen Daten im Repository, in Beispieldaten, Fixtures, Screenshots, Commit-Metadaten; Commits mit neutraler Identität. | Review vor Push, `git log --format='%an %ae'` |
| NFR-15 | Barrierefreiheit | WCAG 2.2 AA: Textkontrast ≥ 4,5:1, grosse Schrift und UI-Komponenten ≥ 3:1; Kategorie nie nur über Farbe unterscheidbar (Name/Symbol/Text). | axe-core (lokal eingebunden im Test) + Stichprobe |
| NFR-16 | Barrierefreiheit | Touch-Ziele ≥ 44 × 44 CSS-px (auch Entfernen/Verschieben). | Playwright Bounding-Box-Prüfung |
| NFR-17 | Barrierefreiheit | Alle Bedienelemente mit zugänglichem Namen (Tabelle 4.8); Dialoge mit Fokusführung und Schliessen per Escape; Statusmeldungen über `aria-live`; VoiceOver-Durchgang F1 und F5 ohne Blockade. | Playwright `getByRole`, manuell VoiceOver |
| NFR-18 | Barrierefreiheit | Text skaliert mit Dynamic Type/Browser-Zoom bis 200 % ohne Verlust von Inhalt oder Funktion; kein `user-scalable=no`, kein `maximum-scale`. | Playwright Zoom/Schriftgrösse, Meta-Prüfung |
| NFR-19 | Barrierefreiheit | `prefers-reduced-motion` reduziert Animationen; Bedienung ohne Ziehen möglich (WCAG 2.5.7). | Review |
| NFR-20 | Druckqualität | Masse exakt nach `js/layout.js`: im PDF-Export Abweichung ≤ 0,2 mm; auf Papier bei «Tatsächliche Grösse» ≤ 1 mm auf 100 mm. Jede Druckseite enthält eine 100-mm-Kontrolllinie oder Massangabe zur Prüfung. | `page.pdf`, Lineal auf Ausdruck |
| NFR-21 | Druckqualität | Format A4 (`@page size: A4 landscape/portrait`), Ränder so, dass nichts im nicht bedruckbaren Bereich (≥ 5 mm vom Rand) liegt; ein Raster = genau 1 Seite. | `page.pdf` Seitenzahl, Sichtprüfung |
| NFR-22 | Druckqualität | Schwarzweiss-Druck: Marker reines Schwarz auf Weiss, Kärtchen-Text und Nummer lesbar (Kontrast ≥ 4,5:1 auch in Graustufen); Erkennung funktioniert mit Schwarzweiss-Ausdruck (NFR-07). | Graustufen-Fixture |
| NFR-23 | Druckqualität | Kärtchen-Name ab 6 pt, Nummer ab 5 pt; Namen bis 30 Zeichen vollständig lesbar. | Druck-PDF, Messung |
| NFR-24 | Robustheit | Beschädigte oder fremde Importdatei, beschädigter localStorage, Datei > 5 MB: keine unbehandelte Ausnahme, verständliche Meldung, bestehende Daten unverändert (F8). | F8, Unit-Tests `normalize()` |
| NFR-25 | Robustheit | Speichern schlägt fehl (Speicher voll, privater Modus): Meldung «Speichern nicht möglich – bitte Daten exportieren»; App bleibt bedienbar. | Playwright mit gestubbtem `setItem` |
| NFR-26 | Robustheit | Datenmodell versioniert (`schema`); ältere Versionen werden beim Laden migriert, nie verworfen. | Unit-Test |
| NFR-27 | Kapazität | Funktioniert mit 240 Gerichten, 50 Vorlagen, 520 Wochen (10 Jahre) innerhalb 5 MB localStorage. | Unit-Test mit generierten Daten |
| NFR-28 | Wartbarkeit | Kein Build-Schritt, keine npm-Laufzeitabhängigkeiten; Vanilla JS als ES-Module; direkt über statischen Server lauffähig. Einzige Fremdbibliothek `vendor/js-aruco2` unverändert. | Review |
| NFR-29 | Wartbarkeit | Fachlogik (store, dates, ics, geometry, layout) ohne DOM, in Node 22 testbar (`node --test`); Druckgeometrie nur an einer Stelle (`js/layout.js`) definiert. | Unit-Tests |
| NFR-30 | Wartbarkeit | Plattformzugriffe (Speicher, Teilen, Kamera/Datei, Druck) hinter einer schmalen Schnittstelle, damit Phase 2 (Capacitor) sie ersetzen kann. | Architektur-Review |
| NFR-31 | Lizenz | Repository unter MIT (`LICENSE` im Wurzelverzeichnis); Lizenz und Herkunft von js-aruco2 erhalten (`vendor/js-aruco2/LICENSE.txt`, `SOURCE.txt`); Hinweis in App (US-35) und README. | Review |
| NFR-32 | Sprache | Alle Texte Deutsch (Schweiz), kein Eszett (U+00DF), Datumsformat «9. Dez. 2026», Zeit 24 h; Texte zentral gesammelt (spätere Übersetzung). | Suche nach U+00DF im Repo |
| NFR-33 | Sicherheit | Gerichtnamen werden überall escaped (HTML, Druck, iCal); Eingabe `<img src=x onerror=alert(1)>` als Gerichtname wird als Text angezeigt. | Playwright |
| NFR-34 | Robustheit | Doppeltipp-Schutz (ergänzt: Text-Export): Jede bestätigende oder auslösende Aktion löst bei einem Doppeltipp genau einmal aus. Gemeint sind Schaltflächen, die Daten ändern (z. B. «Entfernen», «Speichern», «Leeren», «Importieren», «Abgleichen», «Übernehmen», «freigeben», «Endgültig löschen»), einen Dialog öffnen oder schliessen oder dessen Inhalt austauschen (Folgefrage, nächster Schritt). Der zweite Tipp löst auch kein anderes Element aus, das nach dem ersten Tipp an dieselbe Stelle gelangt ist (Folgedialog, neuer Dialoginhalt, nachgerückter Listeneintrag). Doppeltipp = zweiter Tipp ≤ 300 ms (Touch) bzw. ≤ 500 ms (Doppelklick) nach dem ersten, ≤ 40 px entfernt. Nicht blockiert werden getrennte Tipps (≥ 500 ms), Tastatur und VoiceOver. Ausgenommen sind Aktionen, bei denen jeder getrennte Tipp zählt: Auswahl eines Gerichts im Dialog «Hinzufügen» (US-03 AK3/AK4, Testbericht B-14) und Stepper «mehr»/«weniger». In der Auswahl gilt dabei: Ein zweiter Tipp auf dieselbe Zeile innerhalb von 400 ms wird ignoriert (das Gericht kommt einmal hinzu); ein zweiter Tipp, der nach dem Neurendern eine andere Zeile trifft, löst ebenfalls nichts aus (geändert: Iteration 3, E-D41). | F13 Teil A (Touch-Doppeltipp 90 ms und 150 ms, Doppelklick), F15 Schritt 3, Unit-Test `tapguard` |
| NFR-35 | Effizienz | (geändert: Iteration 3) iPhone 390×844, Vorgaben der App (Ansicht «Übersicht»), 106 Gerichte: 10 Mahlzeiten mit zusammen 14 Gerichten planen braucht höchstens 40 Taps in der App (Feld, Treffer, «Fertig»; Tastatureingaben zählen nicht), ohne Scrollen der Woche. Referenz vorher: 62 Taps (Usability-Review). | F15 Schritt 5 |
| NFR-36 | Performance | (geändert: Iteration 3) Mit 100 und mehr Gerichten (Test: 106) bleibt die Auswahl flüssig: Öffnen bis sichtbar < 300 ms, Treffer nach jeder Eingabe < 100 ms, Bereich «Gerichte» < 300 ms (Chrome im Test; auf aktuellem iPhone ohne spürbare Verzögerung); die Liste scrollt ruckelfrei (wie NFR-06). | F15 Schritt 10, Sichtprüfung am Gerät |

---

## 7 Annahmen, offene Punkte, Risiken

### 7.1 Annahmen

- A-01: Die Familie nutzt ein gemeinsames Hauptgerät; mehrere Geräte werden per Export/Import abgeglichen (letzter Import gewinnt, kein Zusammenführen). Ausnahme: Ein Text oder eine Datei «Nur Gerichte» gleicht die Gerichteliste ab (US-44). (geändert: Text-Export)
- A-02: Gedruckt wird auf einem AirPrint- oder Desktop-Drucker mit A4; der Nutzer wählt «Tatsächliche Grösse» bzw. 100 %.
- A-03: Das Raster wird auf normales Papier (80–120 g/m²) gedruckt, die Kärtchen auf dickeres Papier oder dünnen Karton (160–250 g/m²); nicht laminiert oder matt laminiert. (geändert: Entscheid D-06)
- A-04: Fotos werden aus etwa 30–40 cm Abstand mit der Rückkamera gemacht (das A4-Raster füllt das Bild fast ganz); das Raster liegt flach. (geändert: Entscheid D-08)
- A-05: Safari liefert bei Dateiauswahl Fotos als JPEG (HEIC wird konvertiert); falls nicht, muss HEIC über `createImageBitmap` dekodierbar sein.
- A-06: Lokale Zeit des Geräts ist Europe/Zurich; iCal verwendet immer Europe/Zurich.
- A-07: Phase 1 hat nur ein Familienprofil (keine Profile pro Kind).
- A-08 (geändert: Iteration 3): Die Familie importiert die .ics-Datei in einen bestehenden, geteilten Apple-Familienkalender (iCloud) und wählt den Zielkalender beim Import selbst; die App kann den Zielkalender nicht festlegen (`X-WR-CALNAME` wirkt nur bei Abos).

### 7.2 Offene Punkte (Entscheid Auftraggeber/Architektur)

- O-01: Erkennung mit nur 3 Eckmarkern (Homographie aus den Marker-Ecken) zulassen? Phase 1 verlangt 4 (US-22); 3 wäre robuster gegen abgedeckte Ecken.
- O-02: Daten-Import nur «Ersetzen» (Phase 1) oder zusätzlich «Zusammenführen» (Gerichte nach Nummer/Name abgleichen)? Teilweise entschieden (Projektleitung, 7.12.2026): «Nur Gerichte» wird abgeglichen (US-44), vollständige Daten werden ersetzt (US-43). Offen bleibt das Zusammenführen von Planung und Vorlagen (Phase 2, B-05). (geändert: Text-Export)
- O-03: Wiederverwendung von Kärtchen-Nummern gelöschter Gerichte: sofort (heutiges `nextFreeCard`) oder erst, wenn alle anderen Nummern vergeben sind? Empfehlung: gelöschte Nummern zuletzt vergeben, damit alte Kärtchen nicht falsch zugeordnet werden.
- O-04: Nummernvergabe bei Kategorie: fortlaufend (heute) oder Nummernbereiche pro Kategorie?
- O-05: Soll die zuletzt angezeigte Woche beim Neustart erhalten bleiben (US-02 AK4 sagt nein)? Teilweise entschieden (Iteration 3, E-D46): Der aufgerufene Bereich (Route) bleibt nach Neuladen erhalten, die Woche nicht. (geändert: Iteration 3)
- O-06: Erinnerung an regelmässigen Export (z. B. nach 30 Tagen ohne Export)?
- O-07: Max. Gerichte pro Feld beim Import auf 4 begrenzen oder Warnung? (Physisch passen 4.)
- O-08: Zählung in `usageCount()` umfasst heute nur Wochen; US-15 verlangt Wochen und Vorlagen getrennt.
- O-09: Teilen der Wochenübersicht als Bild/PDF (statt Druck) gewünscht?
- O-10: Sollen leere Kärtchen nach dem Benennen im Scan automatisch zum Nachdruck vorgemerkt werden?
- O-11 (Architektur, ergänzt: Wochenbeginn): Maschinenlesbare Kodierung des Wochenbeginns auf dem Raster (US-39 AK1), z. B. über die im Wörterbuch ARUCO_MIP_36h12 noch freien Nummern 244–249 (14 Möglichkeiten → Kombination aus zwei Markern oder Position) oder über eine andere Kodierung. Muss mit NFR-07/08 verträglich sein; ohne Kodierung entfällt US-39 AK4 und die Prüfansicht muss stattdessen immer nach der Planwoche fragen.
- O-12 (Auftraggeber, ergänzt: Wochenbeginn): Bestätigt, dass Vorlagen positionsweise angewendet werden (US-38 AK2: eine unter Montag Mittag gespeicherte Vorlage beginnt bei Wochenbeginn Fr Abend am Freitag Abend)? Alternative wäre Zuordnung nach Wochentag + Mahlzeit; Projektleitung hat Positionen festgelegt.
- O-13 (Auftraggeber, ergänzt: Wochenbeginn): Umschaltzeit 14:00 für die «aktuelle Mahlzeit» am Umbruchtag (US-37 AK3) bestätigen; Alternative: Ende des Mittagstermins gemäss Kalender-Einstellungen (Vorgabe 12:45).
- O-14 (Design, ergänzt: Wochenbeginn): Darstellung der Planwoche bei Beginn mitten am Tag (DA-01).
- O-15 (Auftraggeber, ergänzt: Mehrfachdruck): Obergrenze 20 Exemplare pro Gericht ausreichend (US-41 AK1)?
- O-16 (Auftraggeber, ergänzt: Text-Export): Zuordnung bei «Nur Gerichte» nur über den Namen (US-44 AK2). Folge: Ein im Chat umbenanntes Gericht wird als neues Gericht angelegt, das bisherige bleibt. Alternative wäre eine Zuordnung über die interne ID (nur sicher, wenn beide Geräte aus derselben Sicherung stammen). Bestätigen?
- O-17 (Design, ergänzt: Text-Export): Chat-Programme setzen kopierten Text teils in einen Codeblock (drei Backticks) oder ersetzen Anführungszeichen durch typografische. Soll «Prüfen» einen umschliessenden Codeblock tolerieren? Heute (US-43 AK2) gilt jeder Text vor oder nach dem JSON als fremd.
- O-18 (Gerät, geändert: Iteration 3): Kalender-Import am echten iPhone/iPad prüfen (Journey-Bericht Kapitel 6, M-01 … M-07; Usability-Review Kapitel 4): Erscheint «Kalender» im Teilen-Menü (Safari-Tab und Web-App)? Exakte deutsche Bezeichnungen («Alle hinzufügen» usw., `T.ios`)? Ist der geteilte Familienkalender beim Import wählbar? Ersetzt ein erneuter Import gleiche UIDs, verdoppelt er oder bleibt er ohne Wirkung? Ergebnis entscheidet über Texte und Hinweis in US-48 AK2–AK4 und über US-27 AK6.
- O-19 (Design, geändert: Iteration 3): Umordnen im Abschnitt «Im Feld» der Auswahl per langem Drücken (design.md § 12.3) ist nicht umgesetzt (E-D45); heute nur in «Tage» und im Raster (US-06). Nachholen oder streichen?
- O-20 (Design, geändert: Iteration 3): Die «Erkannte Woche» der Prüfansicht bleibt auf dem iPhone die bisherige Tabelle statt der Übersicht nach US-45 (E-D43). Genügt das?

### 7.3 Risiken

| ID | Risiko | Auswirkung | Massnahme |
|---|---|---|---|
| R-01 | iOS löscht Website-Daten (ITP, 7 Tage ohne Nutzung im Browser-Modus; Speicherdruck). | Datenverlust | Installation als Web-App empfehlen (US-33), Export-Hinweis (US-35), `navigator.storage.persist()` anfragen. |
| R-02 | iOS-Druckdialog skaliert Seiten («An Seite anpassen»). | Kärtchen/Raster falsch gross | Homographie toleriert Skalierung des Rasters; Kontrolllinie (NFR-20); Hinweis in Druckvorschau. |
| R-03 | Erkennungsqualität bei Spiegelungen, Schatten, Glanzpapier, Kärtchen mit Klebeband. | Übersehene Kärtchen | Prüfansicht mit Overlay, Fixture-Satz mit schwierigen Fällen, Hinweis «matt, gleichmässig beleuchtet». |
| R-04 | 10-mm-Marker zu klein bei grossem Abstand/geringer Auflösung (Marker < ca. 20 px im Bild). | NFR-07 verfehlt | Mindestauflösung prüfen und Hinweis «Näher herangehen»; Bild für Erkennung nicht unter 3000 px Breite skalieren. |
| R-05 | Speicherlimit/Speicherdruck bei 48-MP-Fotos im Web Worker (iPhone). | Absturz des Tabs | Bild vorab skalieren (`createImageBitmap` mit resize), Speicher freigeben, Test auf Gerät. |
| R-06 | `navigator.share` mit Dateien verhält sich in Web-App und Browser unterschiedlich. | Export schlägt fehl | Fallback Download; manueller Test auf Gerät. |
| R-07 | Service-Worker-Cache liefert veraltete Version aus. | Fehler nach Update | Versionierter Cache, Update-Hinweis (NFR-12). |
| R-08 | Playwright (Chrome) bildet Safari-Verhalten (Kamera, Teilen, Druck, HEIC) nicht ab. | Lücken im automatisierten Test | Manuelle Abnahme auf iPhone/iPad gemäss NFR-01, im Testbericht dokumentiert. |
| R-09 | Nummernwiederverwendung (O-03). | Altes Kärtchen ergibt falsches Gericht | Entscheid O-03, Hinweis beim Löschen (US-15 AK4). |
| R-10 | Nach Änderung des Wochenbeginns wird ein altes Raster fotografiert (ergänzt: Wochenbeginn). | Gerichte landen auf falschen Tagen | Maschinenlesbarer Wochenbeginn (US-39 AK4/AK5, O-11), Datumsbeschriftung in der Prüfansicht, Hinweis «neues Wochenraster» (US-36 AK4), Rückgängig (US-26). |
| R-11 | Mehrere Exemplare derselben Nummer im Foto (ergänzt: Mehrfachdruck). | Erkennung verwirft Duplikate oder ordnet falsch zu | US-23 AK5, Fixture `scan-fr-abend.jpg` (F12) mit doppelter Nr. 22. |
| R-12 | Ein Text wird auf dem falschen Gerät oder mit falschem Umfang eingefügt; ein vollständiger Text ersetzt die Planung (ergänzt: Text-Export). | Datenverlust | Getrennte Bestätigungen «Daten importieren?» / «Gerichte abgleichen?» (US-43, US-44), interne Sicherung und «Rückgängig» auch nach Neuladen, «Zuerst sichern». |
| R-13 | Daten werden als Klartext in einen Chat kopiert und liegen damit bei einem fremden Dienst (ergänzt: Text-Export). | Datenschutz (Essensplan der Familie) | Bewusste Handlung der Nutzerin; der Text enthält keine Geräte- oder Personendaten (US-42 AK2); «Nur Gerichte» als sparsame Variante. |
| R-14 | Apple Kalender aktualisiert beim erneuten Import derselben Woche die Termine nicht oder legt sie doppelt an; Termine landen im Standardkalender statt im Familienkalender (geändert: Iteration 3). | Veraltete oder doppelte Termine bei der ganzen Familie | Dialog «In den Familienkalender» mit Schritten und Hinweis «Woche schon einmal übernommen?» (US-48), stabile UIDs (US-27 AK6), Geräteprüfung O-18; langfristig Kalender-Abo (ausserhalb Phase 1, 1.3). |

---

## 8 Rückverfolgbarkeit User Story → Flow

| Story | Titel | Flows |
|---|---|---|
| US-01 | Woche anzeigen | F1, F9, F12, F15 (Schritte 1, 2) |
| US-02 | Woche navigieren | F1, F2, F12, F13 (Schritt 11), F15 (Schritte 1, 7) |
| US-03 | Gericht hinzufügen | F1, F2, F9, F12, F13 (Schritt 7), F15 (Schritte 3–5, 10, 11) |
| US-04 | Neues Gericht direkt anlegen | F1 |
| US-05 | Gericht aus Feld entfernen | F1, F15 (Schritt 3) |
| US-06 | Reihenfolge ändern | F1 |
| US-07 | Woche leeren | F10 (Planwoche: Unit-Test, analog F12 Schritt 9 «Ersetzen») |
| US-08 | Woche kopieren | F10, F12 |
| US-09 | Vorlage speichern | F2, F12 |
| US-10 | Vorlage anwenden | F2, F4, F10, F12 |
| US-11 | Vorlagen verwalten | F2, F3, F12 |
| US-12 | Gerichteliste | F3, F4, F15 (Schritt 10) |
| US-13 | Gericht anlegen | F3, F11 |
| US-14 | Gericht bearbeiten | F3 |
| US-15 | Gericht löschen | F3 |
| US-16 | Wochenraster drucken | F4, F9, F12 |
| US-17 | Kärtchen drucken | F4 (geändert: Mehrfachdruck) |
| US-18 | Leere Kärtchen drucken | F4, F5 |
| US-19 | Wochenübersicht drucken | F4, F12 |
| US-20 | Foto aufnehmen/wählen | F5, F6 |
| US-21 | Erkennung mit Fortschritt | F5, F9 |
| US-22 | Fehlermeldungen Erkennung | F5 (ausserhalb), F6 |
| US-23 | Prüfansicht mit Overlay | F5, F12, F15 (Schritte 8, 9) |
| US-24 | Unbekannte/leere Kärtchen | F5 |
| US-25 | Übernehmen in Ziel-Woche | F5, F12, F15 (Schritt 8) |
| US-26 | Import rückgängig | F5, F12 |
| US-27 | iCal exportieren | F7, F9, F12, F15 (Schritte 2, 6) |
| US-28 | iCal-Einstellungen | F7, F7c, F8, F15 (Schritt 6) |
| US-29 | Daten exportieren | F8, F12d |
| US-30 | Daten importieren | F8, F12d |
| US-31 | Daten zurücksetzen | F11, F12d |
| US-32 | Erster Start | F1, F11 |
| US-33 | Installation als Web-App | F11 |
| US-34 | Offline | F9 |
| US-35 | Datenschutz-Info | F11 |
| US-36 | Wochenbeginn einstellen (ergänzt: Wochenbeginn) | F12 (Schritte 2, 11), F12d |
| US-37 | Planwoche anzeigen und navigieren (ergänzt: Wochenbeginn) | F12 (Schritte 3, 4), F12b, F12c, Unit-Tests |
| US-38 | Wochenfunktionen mit Planwoche (ergänzt: Wochenbeginn) | F12 (Schritte 5–8, 11), F12c |
| US-39 | Foto-Import mit Wochenbeginn (ergänzt: Wochenbeginn) | F12 (Schritte 8–10) |
| US-40 | Anleitung Drucken und Scannen (ergänzt: Druckanleitung) | F4 (Schritt 0), F5 (Schritt 1), alle Flows mit «Drucken»/«Scannen» (5.1) |
| US-41 | Anzahl Exemplare pro Gericht (ergänzt: Mehrfachdruck) | F4 (Schritte 2, 3, 3b, 3c), F12 (Schritt 9, doppelte Nr. 22) |
| US-42 | Daten als Text kopieren (ergänzt: Text-Export) | F14 (Schritte 1, 2, 12), F14b, F14e |
| US-43 | Text einfügen und prüfen, vollständiger Text (ergänzt: Text-Export) | F14 (Schritte 3–8), F14d, F14e, F13 (Schritte 8, 12) |
| US-44 | Text «Nur Gerichte» abgleichen (ergänzt: Text-Export) | F14 (Schritte 9–12), F14c, F14f, F13 (Schritt 8) |
| US-45 | Ansicht «Übersicht»/«Tage» (geändert: Iteration 3) | F15 (Schritte 1, 2, 5, 11); «Tage» in F1–F14 (5.1) |
| US-46 | Woche nach Datum wählen (geändert: Iteration 3) | F15 (Schritt 7) |
| US-47 | Vorschläge aus der Historie (geändert: Iteration 3) | F15 (Schritt 3), Unit-Test `suggestions` |
| US-48 | Weg in den Familienkalender (geändert: Iteration 3) | F15 (Schritt 6); Gerät: O-18 |
| US-49 | Wochengrenze sichtbar (ergänzt: visuelle Hilfen) | F17 (Schritte 1–4, 6), Erkennung «Tönung Ende-Feld» |
| US-50 | Leseanleitung und Erklärblatt (ergänzt: visuelle Hilfen) | F17 (Schritt 4), Unit-Test `print` |
| US-51 | Einkauf für die nächste Woche (ergänzt: visuelle Hilfen) | F17 (Schritte 1, 3, 5), Unit-Tests `planweek`, `store` |

Ergänzend (ergänzt: Text-Export): US-30 AK5/AK6 → F14f, F14 Schritt 4 (`{"dishes":[]}`); US-03, US-05, US-07, US-10, US-12, US-13, US-31 (Doppeltipp) → F13 Teil A; US-04 (Hinweis langer Name) → F13 Schritt 15; US-36/US-37 → F13 Schritte 9, 10, 13; US-13, US-17, US-23 für eigene Gerichte → F14c. Backlog B-07 → US-42 … US-44, F14.

NFR-Abdeckung durch Flows: NFR-03/16/17 in allen Flows (V1–V3, `getByRole`), NFR-05/07–09 in F5, NFR-11/13 in F9 und allen Flows (Request-Log), NFR-20–23 in F4, NFR-24 in F6/F8/F14 (Schritt 4, F14d), NFR-33 als Zusatzschritt in F3 und in F14e, NFR-34 in F13 Teil A und F15 Schritt 3, NFR-03/15/18 zusätzlich in F13 Teil C, NFR-35 in F15 Schritt 5, NFR-36 in F15 Schritt 10 (geändert: Iteration 3).

Ergänzend (geändert: Iteration 3): Usability-Review V-01q … V-14 und Journey J-01, J-02, U-05 … U-07, U-09, U-11, U-13 → US-03, US-23, US-25, US-27, US-28, US-45 … US-48, F15; die Suche nach US-03 AK2 zusätzlich als Unit-Test (`searchDishes`/`matchDish`).
