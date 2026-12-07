# Testbericht Wochentisch (Phase 1)

Status: 1.0 · Rolle: Test · Stand: 7. Dez. 2026 · Grundlage: `docs/anforderungen.md` 1.1 (Flows F1–F12, NFR), `docs/design.md`, `docs/entscheide-entwicklung.md` (bewusste Abweichungen PL-1 … E-D23)

Alle Testdaten sind frei erfunden (Beispielgerichte der App, synthetische Fotos).

---

## 1 Zusammenfassung

Die App erfüllt die definierten Flows weitgehend. In 2320 eigenen automatisierten Prüfungen (F1–F12 in drei Viewports, hell und dunkel) sind 28 Prüfungen fehlgeschlagen. Sie gehen auf 6 Fehler zurück (T-01, T-07, T-12, T-13, T-14). Dazu kommen die Funde aus den explorativen Tests. Es gibt keinen kritischen Fehler und keinen Datenschutz- oder Sicherheitsbefund. Externe Requests, XSS-Versuche über Namen und Importdateien sowie Prototype-Pollution wurden alle abgewehrt.

| Schweregrad | Anzahl | IDs |
|---|---|---|
| kritisch | 0 | – |
| hoch | 1 | T-01 |
| mittel | 5 | T-02 … T-06 |
| niedrig | 8 | T-07 … T-14 |

Wichtigster Fehler: Auf dem iPhone und dem iPad hoch ist die ganze Seite nach einer Änderung des Wochenbeginns verschoben (T-01). Dann sind die Kopfzeile mit Woche und Navigation nicht mehr sichtbar, und unter der Tab-Leiste bleibt ein leerer Streifen.

### 1.1 Ergebnis pro Flow und Viewport

Legende: ✔ bestanden · ◐ bestanden mit Abweichung (niedrig) · ✘ fehlgeschlagen. Hell und dunkel ergaben dasselbe Ergebnis; ein Feld gilt für beide Farbschemata.

| Flow | V1 iPhone 390×844 | V2 iPad quer 1180×820 | V3 iPad hoch 820×1180 | Bemerkung |
|---|---|---|---|---|
| F1 Erster Start, digital planen | ✔ | ✔ | ✔ | 27–28 Prüfungen je Lauf |
| F2 Vorlage speichern/anwenden (+F2b) | ✔ | ✔ | ✔ | F2b im Entwickler-Test, hier über F2-Kette und F10 abgedeckt |
| F3 Gerichte verwalten | ◐ | ◐ | ◐ | T-13 (Kategorien keine Überschriften) |
| F4 Drucken (+3b/3c, PDF-Messung) | ✔ | ✔ | ✔ | Masse nachgemessen, siehe 3.4 |
| F5 Foto-Import Normalfall | ◐ | ◐ | ◐ | T-07, T-12 (nur iPad), T-14 |
| F6 Foto-Import Fehlerfälle | ✔ | ✔ | ✔ | |
| F7 iCal (+F7b Teilen) | ✔ | ✔ | ✔ | |
| F8 Daten sichern/importieren | ✔ | ✔ | ✔ | Schlüssel `meals` statt `weeks` (E-D16, akzeptiert) |
| F9 Offline (Service Worker) | ✔ | ✔ | ✔ | Spezifikation: V1 genügt; alle drei getestet |
| F10 Woche kopieren/leeren | ✔ | ✔ | ✔ | |
| F11 Installation, Datenschutz, Zurücksetzen | ✔ | ✔ | ✔ | iPad mit echtem iPadOS-User-Agent («Macintosh») geprüft |
| F12 Wochenbeginn Freitag Abend | ✘ | ◐ | ✘ | T-01 (V1, V3), T-07; Schritt 10 nicht getestet (PL-7, Phase 2) |
| F12b/c/d | ✔ | ✔ | ✔ | Spezifikation: V2 genügt; alle drei getestet |

### 1.2 Entwickler-Testsuite

`node tests/run-all.mjs` (1 min 52 s): **alle bestanden.** Unit-Tests in TZ Europe/Zurich: 96/96, Unit-Tests in TZ America/New_York: 25/25, E2E: 45/45.

Hinweis: Die Entwickler-Tests haben T-01 bis T-06 nicht gefunden. Gründe: Der Seiten-Versatz wird nicht gemessen, es gibt keine Doppeltipp-Tests, und der Text der Leeren-Frage wird nur beim Wochenbeginn Montag Mittag geprüft.

---

## 2 Testumgebung

| Punkt | Wert |
|---|---|
| Code | Branch `main`, Commit `d62d02f` (Stand vor diesem Bericht) |
| Server | `python3 -m http.server` (Python 3.13), wie in Anforderungen 5.1 |
| Browser | Google Chrome (`/usr/bin/google-chrome`), Playwright 1.63 (`/opt/npm-tools/node_modules/playwright`), Node 22.23 |
| Viewports | V1 390×844, DPR 3, `isMobile`, `hasTouch`, iOS-26-Safari-User-Agent · V2 1180×820 und V3 820×1180, DPR 2, Touch, iPadOS-26-User-Agent (`Macintosh`, `maxTouchPoints` 5, wie ein echtes iPad) |
| Farbschema | `light` und `dark` (alle Flows) |
| Uhr | `page.clock.setFixedTime` 2026-12-09T10:00 Europe/Zurich; Varianten siehe F12b/c und Abschnitt 3.3 |
| Locale/Zeitzone | `de-CH`, `Europe/Zurich` |
| PDF-Prüfung | `page.pdf({ preferCSSPageSize: true })`, Text mit `pdftotext`, Masse mit `pdftoppm` (600 dpi) und OpenCV `cv2.aruco` (Wörterbuch ARUCO_MIP_36h12), unabhängig von js-aruco2 |
| Foto-Varianten | 7 eigene Fotos (`tests/qa/fixtures/`), erzeugt mit `tests/tools/make-fixtures.mjs` (Architektur Anhang A) und `tests/qa/fixtures/qa-scenes.json`; ungleichmässiges Licht mit Pillow nachbearbeitet |

Testskripte des Testers (unabhängig von `tests/e2e/`):

| Datei | Inhalt |
|---|---|
| `tests/qa/qa-lib.mjs` | Server, Kontexte, Request-/Fehlerprotokoll, weiche Prüfungen, Kontrast-, Touch-Ziel- und Überlaufmessung |
| `tests/qa/flows-a.mjs` | F1 → F2 → F8 → F2 Schritt 7 (verkettet wie in der Spezifikation), F3, F10, F7/F7b |
| `tests/qa/flows-b.mjs` | F4 (inkl. PDF), F5, F6, F11 |
| `tests/qa/flows-c.mjs` | F9, F12, F12b/c/d |
| `tests/qa/explorativ.mjs` | Grenzfälle, Robustheit, Sicherheit, Barrierefreiheit, Foto-Varianten |
| `tests/qa/pdf_messen.py` | Druck-PDF rendern und Marker, Abstände und 100-mm-Linie nachmessen |

Aufruf: `node tests/qa/flows-a.mjs both`, `node tests/qa/flows-b.mjs both`, `node tests/qa/flows-c.mjs both`, `node tests/qa/explorativ.mjs [teil …]`, `python3 -I tests/qa/pdf_messen.py tests/qa/out/pdf/*.pdf`. Die Ergebnisse (JSON, PDFs, Downloads) landen in `tests/qa/out/`; dieser Ordner wird nicht eingecheckt. Die Skripte legen ihre Screenshots in `tests/qa/out/shots/` ab (`-dunkel` = dunkles Farbschema). In `docs/qa/` liegen nur 15 ausgewählte Bilder zu den Fehlern und Beobachtungen, als JPEG verkleinert (Entscheid Projektleitung, Iteration 2).

---

## 3 Fehlerliste

### T-01 · hoch · Seite nach Änderung des Wochenbeginns verschoben (iPhone, iPad hoch)

- **Flow/Anforderung:** F12 Schritt 3; US-01 AK5, US-36 AK5, NFR-03
- **Reproduktion:** S0 in V1 (oder V3) → «Mehr» → «Wochenbeginn» → Wochentag «Freitag» (oder «Dienstag»), optional Mahlzeit «Abend» → Dialog schliessen → Tab «Woche».
- **Erwartet:** Die Woche wird normal angezeigt, mit Kopfzeile «KW 50 · 4.–11. Dez. 2026», «Vorherige/Nächste Woche» und «Wochenaktionen». Die Tab-Leiste liegt am unteren Rand.
- **Tatsächlich:** Das ganze Dokument ist nach oben gescrollt (`window.scrollY` 74–164 px in V1, 159 px in V3). Die Kopfzeile mit Wochenbezeichnung und Navigation ist ausserhalb des Bildschirms. Die Tab-Leiste ist nach oben gerutscht, darunter liegt ein leerer Streifen. Wahrscheinliche Ursache: `scrollIntoView` auf den heutigen Tag in `week.afterRender` scrollt bei kurzem Restinhalt zusätzlich das Dokument und nicht nur `#main`.
- **Screenshots:** `docs/qa/explorativ-verschoben-nach-wochenbeginn-V1.jpg`, `docs/qa/f12-woche-V1.jpg`

### T-02 · mittel · Doppeltipp auf «Entfernen» löscht zwei Gerichte, «Rückgängig» stellt nur eines wieder her

- **Flow/Anforderung:** US-05 AK1 («wirkt nur auf diesen einen Eintrag»), AK2
- **Reproduktion:** V1, KW 50 mit Vorlage «Beispielwoche» → Doppeltipp auf «Spaghetti Bolognese entfernen» (Montag Mittag) → «Rückgängig».
- **Erwartet:** Nur Spaghetti Bolognese wird entfernt, «Rückgängig» stellt sie wieder her.
- **Tatsächlich:** Beim zweiten Tipp rückt «Gemischter Salat entfernen» an dieselbe Stelle nach, und beide Einträge werden entfernt. «Rückgängig» stellt nur «Gemischter Salat» wieder her; Spaghetti Bolognese bleibt verloren. Kinder (P3) und ungeduldige Nutzer tippen oft doppelt.
- **Screenshot:** – (nur per Skript nachgewiesen, `explorativ.mjs doppelt`)

### T-03 · mittel · Doppeltipp auf «Speichern» öffnet das darunterliegende Gericht

- **Flow/Anforderung:** US-13; Robustheit
- **Reproduktion:** V1 → «Gerichte» → «Neues Gericht» → Name «Doppelgericht» → Doppeltipp auf den unteren Knopf «Speichern».
- **Erwartet:** Das Gericht wird einmal angelegt, danach ist kein Dialog offen.
- **Tatsächlich:** Das Gericht wird korrekt nur einmal angelegt. Der zweite Tipp trifft aber das Gericht in der Liste darunter und öffnet «Gericht bearbeiten». Danach liegt «Gericht löschen» genau unter dem Finger; ein dritter Tipp würde die Löschbestätigung öffnen.
- **Screenshot:** `docs/qa/x-doppeltipp-speichern-V1.jpg`

### T-04 · mittel · Frage «Woche leeren» ohne Datumsbereich bei abweichendem Wochenbeginn

- **Flow/Anforderung:** US-07 AK1
- **Reproduktion:** Wochenbeginn Freitag Abend, KW 50 mit einem Eintrag → «Wochenaktionen» → «Woche leeren».
- **Erwartet:** «Alle 14 Felder der KW 50 (4.–11. Dez.) leeren?»
- **Tatsächlich:** «Alle 14 Felder der KW 50 leeren?» (`T.clearTitle` erhält nur die KW). Bei diesem Wochenbeginn ist dann unklar, welche Tage geleert werden.
- **Screenshot:** `docs/qa/x-leeren-fr-abend-V1.jpg`

### T-05 · mittel · Druckleiste «n Kärtchen auf m Bögen» schwebt über der Liste

- **Flow/Anforderung:** F4 Schritt 2/3; US-41 AK5, NFR-03
- **Reproduktion:** «Drucken» → «Kärtchen» → in der Gerichteliste nach unten scrollen (alle Viewports).
- **Erwartet:** Die Leiste mit Kärtchenzahl und «Drucken» liegt am unteren Rand über der Tab-Leiste, oder sie scrollt mit.
- **Tatsächlich:** Die Leiste klebt etwa 96 px über der Tab-Leiste. Darunter sind weitere Listeneinträge sichtbar, darüber werden Einträge abgedeckt (z. B. «Fischfilet Nr. 6» halb verdeckt). Es entsteht der Eindruck, die Liste sei zu Ende.
- **Screenshots:** `docs/qa/x-druck-kaertchen-gescrollt-V1.jpg` (V2/V3 gleich), `docs/qa/x-lange-namen-kaertchen-V2.jpg`

### T-06 · mittel · Textgrösse 200 %: Tab-Leiste unlesbar, horizontales Scrollen

- **Flow/Anforderung:** NFR-18, NFR-03
- **Reproduktion:** V1, Woche, Schriftgrösse der Seite auf 200 % (`html { font-size: 200% }`, entspricht grosser dynamischer Schrift).
- **Erwartet:** Kein Verlust von Inhalt oder Funktion, kein horizontales Scrollen.
- **Tatsächlich:** Die Beschriftungen der Tab-Leiste laufen ineinander («WocheGerichteScannenDruckenMehr»), «Mehr» ist abgeschnitten. Die Seite ist 393 px breit bei 390 px Viewport, und der Fokusrahmen von «Entfernen» ragt über den Rand.
- **Screenshot:** `docs/qa/x-a11y-text200-V1.jpg`

### T-07 · niedrig · Prüfansicht beschriftet Felder mit abgekürztem Wochentag

- **Flow/Anforderung:** US-39 AK3, US-23 AK2; F5 Schritt 3, F12 Schritt 9
- **Reproduktion:** Foto `scan-schraeg.jpg` bzw. `scan-fr-abend.jpg` importieren und die Tabelle «Erkannte Woche» ansehen.
- **Erwartet:** «Montag 7. Dez. Mittag» bzw. «Freitag 4. Dez. Abend» (Beispiele der Anforderung).
- **Tatsächlich:** «Mo 7. Dez. Mittag», «Fr 4. Dez. Abend · Start». Das Datum ist korrekt und eindeutig. VoiceOver liest aber «Mo» bzw. «Fr», und die Zellen haben keinen eigenen zugänglichen Namen.
- **Screenshots:** `docs/qa/f05-pruefen-V1.jpg`, `docs/qa/f12-pruefen-V2.jpg`

### T-08 · niedrig · Kärtchen-Name mit 80 Zeichen wird abgeschnitten

- **Flow/Anforderung:** US-17 AK4 («nie abgeschnitten über 2 Zeilen hinaus»), US-04 AK3 (80 Zeichen erlaubt)
- **Reproduktion:** Gericht mit 80 Zeichen anlegen (z. B. «Grossmutters ausgezeichneter Kartoffelgratin mit Rahm, Käse und frischem Rosmarin»), dann «Drucken» → «Kärtchen».
- **Erwartet:** Der Name ist vollständig lesbar (verkleinert/umbrochen).
- **Tatsächlich:** Bei 6 pt nach 3 Zeilen mit «…» abgeschnitten («Grossmutters ausgezeichne-ter Kartoffelgr…»). Ein langer Name ohne Leerzeichen wird ebenfalls abgeschnitten. NFR-23 (30 Zeichen) ist erfüllt. Klären, ob 80 Zeichen auf 29 × 14 mm überhaupt verlangt sind; sonst Hinweis beim Anlegen («wird auf dem Kärtchen gekürzt»).
- **Screenshots:** `docs/qa/x-lange-namen-kaertchen-V2.jpg`

### T-09 · niedrig · Touch-Ziel «Noch kein Raster? Zum Drucken» zu klein

- **Flow/Anforderung:** NFR-16
- **Reproduktion:** Bereich «Scannen» öffnen und die Grösse des Links messen.
- **Erwartet:** ≥ 44 × 44 CSS-px. Der Link steht allein in einer Zeile, ist also kein Fliesstext-Link.
- **Tatsächlich:** 197 × 18 px (alle Viewports).
- **Screenshot:** `docs/qa/f06-scan-leer-V1.jpg` (unterer Bereich vor dem Foto)

### T-10 · niedrig · Zugänglicher Name des Knopfs «Wochenbeginn»

- **Flow/Anforderung:** 4.8 («Wochenbeginn öffnen (Mehr) | link oder button | «Wochenbeginn»»)
- **Tatsächlich:** Der Name lautet «Wochenbeginn Montag Mittag» (Wert im Namen). `getByRole('button', { name: 'Wochenbeginn', exact: true })` findet nichts; die Entwickler-Tests verwenden einen regulären Ausdruck. Funktional unkritisch; entweder Name anpassen (Wert per `aria-describedby`) oder 4.8 ergänzen.

### T-11 · niedrig · Radiogruppen aus Knöpfen ohne Pfeiltasten-Bedienung

- **Flow/Anforderung:** NFR-17 (WAI-ARIA-Muster `radiogroup`)
- **Reproduktion:** «Mehr» → «Wochenbeginn» → Radiogruppe «Wochenbeginn Mahlzeit» mit Tab fokussieren, Pfeiltaste rechts.
- **Erwartet:** Die Auswahl wechselt auf «Abend»; in der Tab-Reihenfolge ist nur die gewählte Option.
- **Tatsächlich:** Pfeiltasten ohne Wirkung; beide Optionen haben `tabIndex 0`. Gleiches Muster bei Ersetzen/Ergänzen, Ziel-Woche und «Was drucken?». Mit VoiceOver auf iOS bedienbar (Doppeltipp); betrifft Tastatur auf iPad.

### T-12 · niedrig · «Anleitung Scannen» spricht auf dem iPad vom iPhone

- **Flow/Anforderung:** US-40 AK5/AK6
- **Tatsächlich:** Schritt 5 lautet «Halte das iPhone über das Raster …», auch auf dem iPad (V2/V3). Vorschlag: «Halte das Gerät …» oder je nach Gerät.
- **Screenshot:** `docs/qa/f05-anleitung-V2.jpg`

### T-13 · niedrig · Gerichteliste: Kategorien sind keine Überschriften

- **Flow/Anforderung:** F3 Schritt 1; NFR-17
- **Tatsächlich:** «Hauptgericht 16», «Beilage 6» usw. sind reiner Text; im Bereich «Gerichte» gibt es keine Überschrift. In «Drucken» → «Kärtchen» sind die Kategorien dagegen `h3`. Mit VoiceOver ist die Navigation per Rotor über 36–240 Gerichte mühsam.
- **Screenshot:** `docs/qa/f03-gerichte-V1.jpg`

### T-14 · niedrig · Overlay-Beschreibung zählt das Kärtchen ausserhalb nicht

- **Flow/Anforderung:** F5 Schritt 3 («Overlay mit 4 Ecken und 12 umrandeten Kärtchen»), US-22 AK5
- **Tatsächlich:** Visuell ist das Kärtchen ausserhalb gestrichelt umrandet und mit «ausserhalb» beschriftet (korrekt). Der zugängliche Name des Bildes lautet aber «Foto mit 4 erkannten Ecken und 11 Kärtchen». Die Zusammenfassung darunter nennt «1 Kärtchen ausserhalb der Felder»; für VoiceOver ist die Information damit vorhanden.
- **Screenshot:** `docs/qa/f05-pruefen-V2.jpg`

---

## 4 Ergebnisse im Detail (bestandene Prüfungen, Messwerte)

### 4.1 Flows

- **F1–F3, F7, F8, F10:** Alle erwarteten Ergebnisse der Spezifikation stimmen. Dazu kommen eigene Zusatzprüfungen, die ebenfalls bestanden sind: Fokus zurück auf «Hinzufügen: Montag Mittag» nach «Fertig», Fokus zurück auf «Wochenaktionen» nach «Abbrechen», «Entfernt» nach 5 s noch sichtbar (US-05 AK2), Vorlagenliste mit Feldzahl (US-10 AK1), keine Gerätedaten im Export (US-29 AK2), Fehlermeldung am Feld mit `aria-invalid` (F7 Schritt 4).
- **F4:** Die Anleitung erscheint beim ersten Öffnen automatisch, hat 8 nummerierte Schritte und alle Pflichtbegriffe, keine Fachbegriffe, und Escape/Fokus funktionieren. Die Anzahlen 26 → 27 Kärtchen, 42 Kärtchen mit Nr. 0–35 je einmal und «Reserviert: Nr. 36–41» stimmen. Ebenso: 115 Kärtchen auf 2 Seiten mit 20× Nr. 16, Grenzwerte (21 → 20, −3 → 0, 200 leere → 108), Übersicht ohne Marker und Bedienelemente nicht im Druck.
- **F5:** 11 Kärtchen, davon 2 neu zu benennen, 1 ausserhalb, keine Falschlesung, Prüfansicht in 0,6–1,2 s (Desktop), kein Long Task > 200 ms. Rückgängig ergibt einen byte-gleichen Datenstand. Die Meldung «Plan übernommen» mit «Rückgängig» bleibt 10,0 s sichtbar (US-26 AK1 knapp erfüllt). EXIF-Orientation 6 wird korrekt erkannt.
- **F6:** Alle Meldungen sind als `role=alert` angekündigt, mit «Neues Foto», «Abbrechen» und «Tipps fürs Foto». localStorage bleibt byte-gleich.
- **F9:** Offline-Neuladen, Picker, Foto-Import (Worker und js-aruco2 aus dem Cache), Raster-Vorschau und iCal funktionieren. Es gab keine fehlgeschlagenen eigenen Requests. Im Cache `wochentisch-1.0.0-dev` liegen alle App-Dateien inkl. `vendor/`, Icons und Worker.
- **F11:** Der Installationshinweis erscheint auch beim echten iPadOS-User-Agent (`Macintosh` + Touch) und überdeckt die Tab-Leiste nicht. In standalone erscheint kein Hinweis. Die Datenschutzseite enthält alle Pflichtaussagen; der Link zum Quellcode ist mit `rel=noopener`. Nach dem Zurücksetzen erscheinen die Beispieldaten und der Willkommenshinweis. Manifest und Icons sind ladbar.
- **F12 (ohne T-01/T-07):** Getestet wurden alle Vorschautexte, die byte-gleichen Mahlzeiten und Vorlagen beim Wechsel, die Planwochen KW 49/50/51 und die Heute-Markierung. iCal hat 4 VEVENT ohne 4.12. M und 11.12. A. Vorlage, Ergänzen und Rückgängig, Kopieren mit Ersetzen (Datenstand S12), Übersicht und Raster «Wochenbeginn: Freitag Abend» ohne Datum, Scan mit doppelter Nr. 22 (5 Kärtchen, keine Frage) und das Zurückstellen auf Montag Mittag stimmen ebenfalls. **Schritt 10 wurde nicht getestet**: Ein maschinenlesbarer Wochenbeginn ist gemäss PL-7 Phase 2.
- **F12b/c/d:** Umbruchtag 10:00/14:00, «KW 53 · 25. Dez.–1. Jan. 2027» mit Datei `wochentisch-KW53-2026.ics` und `UID:20270101-M`, «KW 1 · 1.–8. Jan. 2027», Export und Import des Wochenbeginns sowie Zurücksetzen stimmen.

### 4.2 Explorative Tests (ohne Fehler, soweit nicht in 3 genannt)

| Bereich | Ergebnis |
|---|---|
| Namen mit 80 Zeichen, `<img onerror>`, `" ' & ; \ ,`, Emoji | Eingabe auf 80 Zeichen begrenzt. Überall als Text angezeigt (Woche, Auswahl, Druck, Übersicht, Vorlagen); kein Skript ausgeführt. In iCal sind `\;`, `\,` und `\\` maskiert, Zeilen ≤ 75 Oktette, Emoji wird beim Falten nicht zerrissen. |
| Hinweis ab 5. Gericht | «Passt gedruckt nicht mehr ins Raster» erscheint erst ab dem 5. Eintrag (US-03 AK5). |
| 0 Gerichte | Leere Zustände in Gerichte, Auswahl, Druck und Vorlagen mit Text; «Drucken» deaktiviert. Screenshots `x-0-*`. |
| 240 Gerichte | Gericht 241 «ohne Nr.» mit Hinweis «Keine Kärtchen-Nummer frei – …» schon im Dialog. Im Druck «ohne Nr. – nicht druckbar». Liste rendert in < 1,5 s, Entfernen < 100 ms (NFR-06). |
| Jahreswechsel (Montag Mittag) | «KW 53 · 28. Dez.–3. Jan. 2027» → «KW 1 · 4.–10. Jan. 2027» (US-02 AK3). Bei Wochenbeginn Sonntag Abend sind 60 Wochen fortlaufend ohne Lücke und ohne doppelte KW. |
| Sommerzeit 29.3.2026 / 25.10.2026 | Wochenbezeichnungen stimmen. iCal-Zeiten bleiben lokal 12:00/18:30, `VTIMEZONE` hat DAYLIGHT +0200 und STANDARD +0100, `DTSTAMP` in UTC. Auch um 23:30 bzw. 00:30 der Umstellungsnacht ist die Woche richtig. |
| Wochenbeginn wechseln mit Daten | Mahlzeiten und Vorlagen bleiben byte-gleich (F12). Visuell siehe T-01. |
| Doppeltipp | «Hinzufügen» öffnet nur einen Dialog. «Leeren» doppelt: Rückgängig stellt her. «Übernehmen» (Ergänzen) doppelt übernimmt nur einmal. Fehler: T-02, T-03. |
| Zurück-Navigation | Die Zurück-Geste wechselt den Bereich und schliesst offene Dialoge. Eine unbekannte Route führt zu «Woche», eine unbekannte Vorlage zu «Vorlagen». |
| Neuladen mitten im Ablauf | Neuladen in der Prüfansicht oder bei offenem Dialog ändert nichts; die App startet sauber im Ausgangszustand. |
| localStorage voll | Meldung «Speichern nicht möglich – bitte Daten exportieren» (`role=alert`). Der Export daraus enthält die ungespeicherte Änderung, die Meldung verschwindet nach Erholung, und danach ist alles gespeichert (NFR-25). |
| localStorage gesperrt | Die App startet mit Beispieldaten. Die Meldung erscheint erst beim ersten Speichern (siehe Beobachtung B-04). |
| Gespeicherte Daten beschädigt / neuere Version | Meldung «Gespeicherte Daten waren beschädigt», Kopie unter `wochentisch:corrupt`. Daten mit `schema 99` werden nie überschrieben. |
| Import | `[]`, `null`, leere Datei und JPEG mit .json-Endung führen zu «konnte nicht gelesen werden» ohne Änderung. Datei > 5 MB: «Die Datei ist zu gross (über 5 MB). Es wurde nichts geändert.» Eine Datei mit BOM wird akzeptiert. Nummern 500/−1/3.5, ungültige Kategorie, Zeiten, Dauer, Kalendername und Wochenbeginn werden bereinigt. Kein XSS über Namen oder Vorlagen, kein Prototype-Pollution über `__proto__`. |
| Foto-Varianten | Siehe 4.3. |

### 4.3 Foto-Import mit eigenen Testbildern (`tests/qa/fixtures/`)

Basis jeweils 9 Kärtchen in 5 Feldern (wie F5 ohne Nr. 36/200/25), 4000 × 3000 px. Erkannt wurden immer 0 falsche Nummern und 0 falsche Feldzuordnungen (NFR-08/09).

| Bild | Merkmal | Ergebnis |
|---|---|---|
| `qa-neigung35.jpg` | 35° Kamera-Neigung (über NFR-07), 30° gedreht | 9/9, Reihenfolge richtig |
| `qa-rot90.jpg` | Raster 90° gedreht (hochkant im Querformat-Foto) | 9/9 |
| `qa-rot180.jpg` | Raster auf dem Kopf | 9/9 |
| `qa-unscharf.jpg` | starke Unschärfe (3,2 px) und Rauschen | 8/9 (ein Kärtchen übersehen, keine Falschlesung; akzeptabel nach NFR-08 «lieber übersehen») |
| `qa-licht.jpg` | links 30 % Helligkeit, heller Lampenfleck oben rechts | 9/9 |
| `qa-ecke-teilweise.jpg` | Eckmarker oben rechts zur Hälfte verdeckt | Meldung «Ecke oben rechts nicht gefunden. Ganzes Blatt ins Bild nehmen und die Ecken nicht abdecken.» (richtig) |
| `qa-feldgrenze.jpg` | Lasagne mit Mitte genau auf der Grenze Mo/Di; Brot & Käse 3 mm innerhalb Di Abend | Lasagne → Montag Mittag (zulässig, unter 3 mm); Brot & Käse richtig in Dienstag Abend an 3. Stelle (NFR-09) |

### 4.4 Druckmasse (PDF aus Chrome, nachgemessen mit OpenCV bei 600 dpi)

| Messung | Soll | Ist (V2) | Ergebnis |
|---|---|---|---|
| Seite Raster / Kärtchen / Übersicht | 297×210 / 210×297 / 297×210 mm | 297,0×209,9 / 209,9×297,0 / 297,0×209,9 | ✔ |
| Eckmarker 240–243, schwarzes Quadrat | 12,8 mm (16 mm inkl. Rand) | 12,74 mm | ✔ (Δ 0,06) |
| Mittelpunkte der Eckmarker | (20\|20), (277\|20), (20\|190), (277\|190) | (19,88\|19,88), (277,05\|19,88), (19,88\|190,01), (277,05\|190,01) | ✔ (≤ 0,12) |
| Kärtchen-Marker, schwarzes Quadrat | 8 mm (10 mm inkl. Rand) | 7,96 mm | ✔ |
| Kärtchen-Raster horizontal / vertikal | 29 / 14 mm | 28,8–29,1 / 14,0 mm | ✔ |
| Kontrolllinie | 100 mm | 99,99 mm | ✔ |
| Abstand zum Papierrand | ≥ 5 mm | Raster 6,1 mm, Kärtchen 10,5 mm, Übersicht 8,5 mm | ✔ |
| IDs Kärtchenbogen F4 Schritt 3 | 0–41 | 42 Marker, IDs 0–41 | ✔ |
| 115 Kärtchen (3b) | 2 Bögen | 108 + 7 Marker erkannt | ✔ |

Die Werte sind in V1, V2 und V3 sowie hell und dunkel gleich. Das dunkle Farbschema hat keinen Einfluss auf den Druck.

### 4.5 Barrierefreiheit

- **Zugängliche Namen 4.8:** Alle Namen der Tabelle wurden per `getByRole` mit exaktem Namen gefunden, ausser «Wochenbeginn» (T-10). Kein Bedienelement ohne Namen, keine doppelten IDs, `lang="de-CH"`.
- **Kontrast (berechnet, WCAG-Formel mit Hintergrund-Ermittlung über die Vorfahren):** In allen fünf Bereichen, beim Durchscrollen, hell und dunkel, in V1 und V2 gab es **keine Unterschreitung** von 4,5:1 (bzw. 3:1 bei grosser Schrift). Deaktivierte Elemente sind ausgenommen.
- **Touch-Ziele:** Alle ≥ 44 × 44 px (inkl. Entfernen/Verschieben, Stepper, Anleitungen, Prüfansicht), ausser T-09.
- **Tab-Reihenfolge Woche:** Vorherige Woche → Nächste Woche → Wochenaktionen → Felder in Positionsreihenfolge (V2: «… verschieben», «… entfernen», «Hinzufügen»). Logisch. Bei Wochenbeginn Freitag Abend chronologisch Fr Abend (4.) … Fr Mittag (11.).
- **Dialoge:** Fokusfalle (natives `dialog`, Tab bleibt im Dialog bzw. geht in die Browser-Oberfläche), Escape schliesst, Fokus kehrt zum auslösenden Element zurück: «Wochenaktionen», «Hinzufügen: …», «Anleitung». Der Fokus nach «Entfernen» bleibt im Feld.
- **Reduzierte Bewegung:** Mit `prefers-reduced-motion: reduce` sind keine Animationen oder Übergänge aktiv; ohne diese Einstellung gibt es ein Sheet-Einblenden (0,28 s) und Knopf-Übergänge.
- **Zoom:** `meta viewport` ohne `maximum-scale`/`user-scalable`. 200 % Textgrösse siehe T-06.

### 4.6 Datenschutz und Sicherheit

- **Requests:** Alle Requests aller Läufe wurden protokolliert, insgesamt über 2000 in allen Flows. Es ging **0 Requests an fremde Origins**; alle gingen an `localhost` oder waren `blob:`/`data:`.
- **CSP** (Meta-Tag): `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; worker-src 'self'; connect-src 'self'; … object-src 'none'; base-uri 'none'; form-action 'none'`. Keine fremden Hosts. **Wirksamkeit geprüft:** Ein eingeschleustes Inline-Skript, ein `onerror`-Attribut, `new Function` und `fetch('https://example.org')` wurden alle blockiert.
- **Fotos:** Nach dem Scan gibt es kein Bild in localStorage (4,4 kB Daten), keine IndexedDB und kein Foto im Cache (NFR-10).
- **XSS:** Über Gerichtnamen, Vorlagennamen und Importdatei ohne Erfolg (siehe 4.2).
- **Repository (`git grep`, `git log`):** Keine E-Mail-Adressen ausser neutralen Platzhaltern, keine Telefonnummern, keine Orts- oder Strassennamen (nur `Europe/Zurich`). Commit-Identität `Claude <noreply@anthropic.com>` (neutral), kein Eszett. EXIF der Fixtures enthält nur die Orientation, die Screenshots keine Metadaten.

---

## 5 Beobachtungen und Verbesserungsvorschläge (keine Fehler)

- **B-01 Silbentrennung bei kurzen Namen:** Auf Kärtchen werden kurze Namen getrennt («Älplerma-gronen», «Pfannku-chen», `docs/qa/x-pdf-kaertchen-ausschnitt.jpg`), ebenso im iPad-Raster («Gemisch-ter Salat», «Kürbisri-sotto»). Für Kinder (P3) ist ein ungetrenntes Wort leichter lesbar. Vorschlag: zuerst die Schrift verkleinern, erst dann trennen.
- **B-02 Overlay-Beschriftung auf dem iPhone:** Die Gerichtnamen im Foto sind sehr klein (ca. 7 CSS-px) und gekürzt («Spaghetti Bol…»). Ohne Zoom (E-D20) sind sie kaum lesbar; die Tabelle darunter gleicht das aus (`docs/qa/f05-pruefen-V1.jpg`).
- **B-03 Installationshinweis auf dem iPhone** überdeckt die unteren Felder, bis er geschlossen wird (`docs/qa/f01-woche-V1.jpg`). Er ist schliessbar und funktioniert wie spezifiziert.
- **B-04 Gesperrter Speicher** (z. B. private Fenster älterer Systeme): Die App startet ohne Hinweis. Die Meldung kommt erst beim ersten Speichern. Ein Hinweis beim Start würde verhindern, dass jemand länger plant und dann alles verliert.
- **B-05 CSP** erlaubt `style-src 'unsafe-inline'` (nötig für die mm-Positionen im Druck-HTML). Unkritisch, weil Skripte strikt sind. Die CSP steht als Meta-Tag; GitHub Pages erlaubt keine Header, darum ist `frame-ancestors` nicht möglich.
- **B-06 Links auf `LICENSE`/`LICENSE.txt`** öffnen eine Textdatei im App-Fenster. In der installierten Web-App (ohne Browserleiste) gibt es dort keinen sichtbaren Zurück-Knopf. Auf dem Gerät prüfen (Abschnitt 6).
- **B-07 Zwei Knöpfe «Speichern»** in «Neues Gericht» und «Gericht bearbeiten» (oben und unten). Für VoiceOver doppelt; eindeutige Namen wären schöner.
- **B-08 Anleitung Scannen:** «etwa 30–40 cm Abstand» widerspricht A-04 und US-40 AK5 («40–80 cm»). Das ist ein Entscheid der PL (PL-6); die Anpassung der Anforderungen beim RE ist noch offen. «Untereinander mit etwas Abstand» (US-40 AK5.1) fehlt im Text.
- **B-09 Unscharfes Foto:** 1 von 9 Kärtchen wurde übersehen, ohne Hinweis «Bild unscharf». Ein Hinweis bei deutlich weniger Kärtchen-Markern als erwarteten Kandidaten wäre hilfreich (optional).
- **B-10 Grösse der Testdaten:** Die eigenen Fixtures (`tests/qa/fixtures/`, 7 Bilder) brauchen 16 MB und die Screenshots in `docs/qa/` 21 MB. Vor dem Push entscheiden, ob alle Screenshots ins öffentliche Repo sollen.
- **B-11 Entwickler-E2E** prüfen das iPad mit einem «iPad»-User-Agent. Echte iPads senden «Macintosh». Die App erkennt das korrekt (`maxTouchPoints`); der Test deckt diesen Weg aber nicht ab.

---

## 6 Abnahme-Checkliste auf echtem iPhone/iPad (manuell)

Mit iOS 26 / iPadOS 26, Safari und installierter Web-App. Je Punkt: iPhone hoch, iPad hoch und quer.

1. **Installation:** In Safari erscheint der Hinweis (iPhone unten, iPad oben, mit Teilen-Symbol). «Zum Home-Bildschirm» → App öffnet ohne Browserleiste; dort kein Hinweis (US-33).
2. **T-01 auf dem Gerät nachstellen:** Wochenbeginn ändern → Woche. Ist die Kopfzeile sichtbar, und liegt die Tab-Leiste unten? Safe Areas (Notch, Dynamic Island, Home-Indikator) bei hoch und quer prüfen (NFR-03).
3. **Drehen** iPad hoch ↔ quer ohne Neuladen: Liste ↔ 7×2-Raster, keine Daten weg, Dialoge bleiben bedienbar.
4. **Doppeltipp** (T-02/T-03) mit dem Finger: «Entfernen», «Speichern», «Hinzufügen»; prüfen, ob iOS einen Doppeltipp-Zoom auslöst.
5. **Ziehen** (Drag & Drop) innerhalb eines Feldes und in ein anderes Feld; Scrollen der Liste darf nicht ungewollt ziehen (US-06).
6. **Kamera:** «Foto aufnehmen» öffnet die Rückkamera; Foto eines echten Ausdrucks bei Küchenlicht, schräg aus etwa 30–80 cm. Dauer bis zur Prüfansicht < 5 s (NFR-05); mit einem 48-MP-Foto (ProRAW aus) < 8 s, kein Absturz (R-05).
7. **«Aus Fotos wählen»** mit HEIC aus der Mediathek, ein Hochformat-Foto (EXIF) und ein Screenshot (PNG).
8. **Drucken über AirPrint:** «Tatsächliche Grösse»/100 %. 100-mm-Linie mit dem Lineal messen (≤ 1 mm Abweichung), Raster genau 1 Blatt, Kärtchen 29 × 14 mm, Eckmarker 16 mm. Schwarzweiss-Druck und Scan davon (NFR-20–22).
9. **Ausgeschnittene Kärtchen** auf das gedruckte Raster legen (Kind legt selbst): Lassen sie sich gut ins Feld legen? Erkennung auch bei Kärtchen am Feldrand und mit glänzender/matter Hülle (Anleitung).
10. **iCal:** «In Kalender exportieren» öffnet das Teilen-Menü (Web-App und Safari). Import in den iOS-Kalender ergibt 3 Termine (F7). Erneuter Export nach Zeitänderung ersetzt die Termine statt sie zu verdoppeln; Zeitzone Europe/Zurich, Termine «frei».
11. **Datensicherung:** «Daten exportieren» → Dateien-App/AirDrop. Auf dem zweiten Gerät «Daten importieren» und Zusammenfassung prüfen (F8).
12. **Offline:** Flugmodus → App aus dem Home-Bildschirm starten, planen, Foto importieren, drucken, exportieren (F9). Nach dem Update der Seite erscheint der Hinweis «Neue Version verfügbar» ohne Datenverlust (NFR-12).
13. **VoiceOver:** Durchgang F1 und F5 (NFR-17), inkl. Vorlesen der Felder mit Datum (Beschreibung), «Heute», Prüfansicht (T-07, T-14), Rotor-Navigation in «Gerichte» (T-13). Schaltersteuerung bzw. Tastatur am iPad (T-11).
14. **Dynamic Type / Textgrösse** auf grösste Stufe (T-06) und Bedienungshilfen «Bewegung reduzieren» (NFR-19).
15. **Dunkelmodus** am Gerät: Kontraste der Kategoriefarben im Sonnenlicht, Statusleiste (theme-color).
16. **Links** «Lizenz (MIT)» und «js-aruco2» in der installierten Web-App antippen: Kommt man zurück in die App (B-06)?
17. **Speicherverhalten:** App 8 Tage nicht benutzen (Safari, nicht installiert), Daten noch da? `navigator.storage.persist()` (R-01).
18. **Neue App-Version** über GitHub Pages ausliefern: Update-Hinweis, erst nach Antippen neu laden.

---

## 7 Nicht getestet / Grenzen

- F12 Schritt 10 und US-39 AK4/AK5 (maschinenlesbarer Wochenbeginn): bewusst Phase 2 (PL-7).
- Safari/WebKit wurde nicht automatisiert getestet (nur Chrome). Kamera, HEIC, AirPrint, Teilen-Menü und VoiceOver siehe Abschnitt 6 (R-08).
- NFR-07 (≥ 98 % bei ≥ 300 Kärtchen) hat der Tester nicht mit einem eigenen Satz wiederholt; Stichprobe mit 7 eigenen Bildern siehe 4.3. Der Fixture-Satz der Entwicklung (`scan-set.e2e.mjs`) ist bestanden.
- axe-core ist lokal nicht verfügbar (E-D21). Kontrast, Namen, Rollen und Touch-Ziele wurden mit eigenen Skripten gemessen (`tests/qa/qa-lib.mjs`).

---

## 8 Nachtest Iteration 2

Stand: 7. Dez. 2026 · Code: `main`, Commit `f07858a` · Grundlage: `docs/anforderungen.md` 1.1.1, `docs/entscheide-entwicklung.md` (E-D24 … E-D35), Backlog B-07. Umgebung wie Kapitel 2 (Chrome, Playwright, V1/V2/V3, hell und dunkel, Uhr 9.12.2026 10:00).

Neues Skript des Testers: `tests/qa/nachtest-it2.mjs` (Teile `tfix`, `f14`, `migration`, `update`, `doppelt`, `gross`, `eigen`; 780 Prüfungen, davon 19 fehlgeschlagen; alle gehören zu T-15 … T-20). Das Skript beendet sich mit Code 1, solange diese Fehler offen sind. Darum ist es nicht Teil von `run-all.mjs --qa`.

### 8.1 Ergebnis in Kürze

- **T-01 … T-14:** 13 behoben, 1 teilweise behoben (T-08).
- **Neue Fehler:** 0 kritisch, 0 hoch, 2 mittel (T-15, T-16), 4 niedrig (T-17 … T-20).
- **Testsuiten:** `node tests/run-all.mjs` grün (Unit 108/108, Unit New York 25/25, E2E 74/74). `node tests/run-all.mjs --qa` grün; die QA-Skripte haben 2774 Prüfungen ohne Fehler bestanden (11 min). Nach den Korrekturen in 8.6 wurde der Lauf wiederholt (Ergebnis in 8.7).
- **Freigabe-Empfehlung für den Push auf `main`: nein.** Zuerst T-15 und T-16 beheben und nachtesten. Beide Korrekturen sind klein. T-17 … T-20 können ins Backlog.

### 8.2 Nachtest T-01 … T-14

Ausgeführt mit den ursprünglichen Reproduktionsschritten aus Kapitel 3 (`nachtest-it2.mjs tfix`), nicht mit den Tests der Entwicklung.

| ID | Schwere | Viewports nachgetestet | Status | Befund im Nachtest |
|---|---|---|---|---|
| T-01 | hoch | V1, V2, V3 × hell/dunkel | behoben | Wochenbeginn Fr Abend, Di, So Abend, Mo Mittag → Woche: `scrollY` 0, Kopfzeile sichtbar, Tab-Leiste am unteren Rand. |
| T-02 | mittel | V1, V2, V3 | behoben | Doppelklick, Touch-Doppeltipp (90 ms und 150 ms): nur Spaghetti Bolognese entfernt, «Rückgängig» stellt den Ausgangszustand her. Zwei getrennte Tipps (700 ms) werden nicht blockiert. |
| T-03 | mittel | V1, V2, V3 | behoben | Doppelklick und Touch-Doppeltipp auf «Speichern»: 1 Gericht, danach kein Dialog offen. (Gleiches Muster an anderen Stellen: T-16.) |
| T-04 | mittel | V1, V2, V3 | behoben | «Alle 14 Felder der KW 50 (4.–11. Dez.) leeren?». Bei Montag Mittag weiterhin ohne Bereich. |
| T-05 | mittel | V1, V2, V3 × hell/dunkel | behoben | Die Druckleiste liegt beim Scrollen direkt über der Tab-Leiste (Abstand 0 px), und dazwischen sind keine Listeneinträge. Am Listenende bleibt sie unter der Liste stehen (sticky), und darunter folgt die Vorschau. |
| T-06 | mittel | V1 | behoben | 200 %: kein horizontales Scrollen, Tab-Beschriftungen ohne Überlappung und im Bildschirm. |
| T-07 | niedrig | V1, V2, V3 | behoben | «Montag 7. Dez. Mittag» bzw. «Freitag 4. Dez. Abend»; Zellen haben einen zugänglichen Namen (`cell`). |
| T-08 | niedrig | V1, V2 | **teilweise** | «Neues Gericht» und «Gericht bearbeiten»: Der Hinweis «Langer Name …» erscheint ab 31 Zeichen und bei 30 Zeichen noch nicht (E-D26, akzeptiert). Beim Anlegen aus der Auswahl (US-04, häufigster Weg in F1) fehlt der Hinweis. Das Eingabefeld ist zudem nicht mit dem Hinweis verknüpft. Siehe T-17. |
| T-09 | niedrig | V1, V2, V3 | behoben | «Zum Drucken» ≥ 44 × 44 px. |
| T-10 | niedrig | V1, V2, V3 | behoben | `getByRole('button', { name: 'Wochenbeginn', exact: true })` findet genau 1; der Wert steht als Beschreibung. |
| T-11 | niedrig | V1, V2, V3 | behoben | Knopf-Radiogruppen (Mahlzeit, «Was drucken?», «Woche kopieren») mit roving tabindex und Pfeiltasten. Der Wochentag nutzt native Radios mit Pfeiltasten und Umlauf (E-D25). |
| T-12 | niedrig | V2, V3 (V1) | behoben | «Halte das Gerät über das Raster …» (in allen Viewports). |
| T-13 | niedrig | V1, V2, V3 | behoben | 5 Kategorien als `h3`, Bereich mit `h1`. |
| T-14 | niedrig | V1, V2, V3 | behoben | «Foto mit 4 erkannten Ecken und 12 Kärtchen, davon 1 ausserhalb der Felder». |

### 8.3 Neue Fehler

#### T-15 · mittel · Text «Nur Gerichte» löscht Planung, Vorlagen und Einstellungen, ohne dass die Bestätigung das sagt

- **Flow/Anforderung:** F14 (B-07), US-30 AK1, E-D35
- **Reproduktion:** Gerät A: «Mehr» → «Als Text kopieren» → «Nur Gerichte» → «Kopieren». Gerät B mit geplanter Woche, Vorlage «Beispielwoche», Wochenbeginn Freitag Abend und Mittag 11:45: «Mehr» → «Text einfügen» → Text einfügen → «Prüfen».
- **Erwartet:** Ersetzen ist nach E-D35 zulässig, verlangt aber eine klare Bestätigung. Gerade bei «Nur Gerichte» muss sie sagen, dass die Planung, die Vorlagen und die Einstellungen (Wochenbeginn, Zeiten) **dieses Geräts** gelöscht bzw. zurückgesetzt werden. Der Text beim Kopieren («ohne Planung») soll ebenfalls darauf hinweisen.
- **Tatsächlich:** Die Bestätigung gleicht der einer Vollsicherung: «37 Gerichte, 0 Wochen, 0 Vorlagen. Alle Daten auf diesem Gerät werden ersetzt.» Die Angabe «0 Wochen, 0 Vorlagen» lässt sich als «es werden keine Wochen übernommen» lesen. Nach «Importieren» sind 7 Mahlzeiten und 1 Vorlage weg, der Wochenbeginn steht auf Montag Mittag und Mittag auf 12:00. Es gibt keine Meldung und kein «Rückgängig». Wer nur die Gerichteliste weitergeben will (Hauptzweck von «Nur Gerichte»), verliert auf dem Zielgerät die Planung. «Zuerst sichern» und der Tipp mildern das ab; darum mittel und nicht hoch.
- **Vorschlag:** Für `scope: "dishes"` einen eigenen Bestätigungstext verwenden, z. B. «Nur Gerichte: Die geplanten Mahlzeiten (n Wochen), Vorlagen (v) und Einstellungen auf diesem Gerät werden gelöscht.». Alternativ die Gerichte zusammenführen; das wäre ein Entscheid der PL.
- **Screenshot:** `docs/qa/t15-nur-gerichte-bestaetigung-V1.jpg`

#### T-16 · mittel · Doppeltipp-Schutz unvollständig: zweiter Tipp trifft einen Knopf im Folgedialog bzw. das nachgerückte Element

- **Flow/Anforderung:** US-10 AK2, US-31 AK1/AK3, US-12 AK4; gleiche Fehlerklasse wie T-02/T-03 (E-D24 schützt nur «Entfernen» und das Schliessen eines Dialogs)
- **Reproduktion (Touch-Doppeltipp, 90 ms, `nachtest-it2.mjs doppelt`):**
  1. V1, KW 50 mit Pizza am Montag Mittag → «Wochenaktionen» → «Vorlage anwenden» → Doppeltipp auf «Beispielwoche». Nach dem ersten Tipp erscheint im selben Dialog die Frage «KW 50 ist nicht leer» mit «Ersetzen» genau unter dem Finger (y 401–445, Tipp bei y 407). Der zweite Tipp wählt «Ersetzen». Pizza ist weg; «Rückgängig» stellt sie wieder her.
  2. V1, «Mehr» → Doppeltipp auf «Alle Daten löschen»: Der zweite Tipp trifft «Weiter». Der erste Schritt mit der Empfehlung «Zuerst exportieren» (US-31 AK3) wird übersprungen, und offen ist direkt «Wirklich alles löschen?». Ein dritter Tipp wird blockiert, und «Endgültig löschen» liegt nicht unter dem Finger. Daten gehen also nicht verloren.
  3. V1 und V2, «Gerichte» → Abschnitt «Leere Kärtchen» → Doppeltipp auf «Nr. 36 freigeben»: Es wird nur eine Nummer freigegeben, aber der zweite Tipp öffnet «Gericht bearbeiten» (Gschwellti mit Käse); «Gericht löschen» liegt darin weiter unten. Die Meldung «Rückgängig» ist darunter verdeckt.
- **Erwartet:** Der zweite Tipp eines Doppeltipps löst keine weitere Aktion aus («Doppeltipp-Schutz überall»).
- **Tatsächlich:** wie oben. Nicht betroffen sind «Woche leeren» (Wochenaktionen), «Gericht löschen» (die Bestätigung bleibt offen), «Hinzufügen», «Übernehmen», «Ignorieren» in der Prüfansicht und «nach unten».
- **Vorschlag:** Den Schutz auch nach Aktionen aktivieren, die den Inhalt unter dem Finger austauschen: «release», neue Dialoginhalte ohne Schliessen (Vorlage → Ersetzen/Ergänzen) und das Öffnen eines Bestätigungsdialogs.
- **Screenshots:** `docs/qa/t16-vorlage-ersetzen-unter-finger-V1.jpg` (nach dem ersten Tipp), `docs/qa/t16-freigeben-oeffnet-gericht-V1.jpg`

#### T-17 · niedrig · Hinweis «Langer Name» fehlt beim Anlegen aus der Auswahl und ist für VoiceOver nicht verknüpft

- **Flow/Anforderung:** T-08/E-D26, US-04, NFR-17
- **Reproduktion:** «Woche» → «Hinzufügen: Dienstag Mittag» → Suche «Ein sehr langer Gerichtname mit vielen Wörtern» (46 Zeichen) → «… neu anlegen».
- **Erwartet:** derselbe Hinweis wie in «Neues Gericht». Das Namensfeld verweist per `aria-describedby` auf den Hinweis.
- **Tatsächlich:** Es gibt keinen Hinweis, sondern nur «Wähle die Kategorie. Das Gericht bekommt die Kärtchen-Nummer 37.» In «Neues Gericht» hat der Hinweis (`…-lh`) weder eine Verknüpfung noch `aria-live`. VoiceOver liest ihn darum nur beim Durchwischen vor.

#### T-18 · niedrig · Zu langer Text: Meldung spricht von «Datei»

- **Flow/Anforderung:** F14, US-30 AK2 sinngemäss
- **Reproduktion:** «Text einfügen» mit über 5 MB Text → «Prüfen».
- **Erwartet:** «Der Text ist zu lang (über 5 MB). Es wurde nichts geändert.»
- **Tatsächlich:** «Die Datei ist zu gross (über 5 MB). …» (`T.importTooBig` wird wiederverwendet).

#### T-19 · niedrig · Text oder Datei ohne App-Kennung mit leerer Gerichteliste gilt als Sicherung

- **Flow/Anforderung:** US-30 AK2 («fremde Datei … nichts geändert»), F14 «fremder Text»
- **Reproduktion:** «Text einfügen» → `{"dishes":[]}` → «Prüfen» (der Datei-Import verhält sich gleich).
- **Erwartet:** «Dieser Text ist keine Wochentisch-Sicherung.»
- **Tatsächlich:** Es erscheint die Bestätigung «0 Gerichte, 0 Wochen, 0 Vorlagen. Alle Daten auf diesem Gerät werden ersetzt.» Mit «Importieren» ist danach alles leer. `parseImport` akzeptiert jedes Objekt mit `dishes`-Array ohne `app` als Schema 1. Andere fremde Texte (`{"hallo":1}`, `{"app":"rezepte",…}`, Array, Prosa, Chat-Vorspann) werden richtig abgelehnt. Vorschlag: Ohne `app` nur annehmen, wenn mindestens `weeks` bzw. `meals` vorhanden ist oder die Gerichte gültig sind; eine leere Liste ablehnen.

#### T-20 · niedrig · Bereinigungszähler zählt nicht alle verworfenen Einträge

- **Flow/Anforderung:** US-30 AK3 («Meldung nennt die Anzahl bereinigter Einträge»), E-D29
- **Reproduktion:** `schema-1.json` mit zusätzlichem Slot `"9X"`, einem Verweis auf das unbekannte Gericht `"gibt-es-nicht"` und einer Woche `"kein-datum"` importieren (Text oder Datei).
- **Erwartet:** «… 3 Einträge bereinigt».
- **Tatsächlich:** «Daten importiert – 1 Eintrag bereinigt.» Ungültige Slot- bzw. Mahlzeitschlüssel (Schema 1 `9X`, Schema 2 `X`) und Verweise auf unbekannte Gerichte (in Mahlzeiten und Vorlagen) werden still verworfen. Die gültigen Daten bleiben vollständig erhalten.

### 8.4 Flow-Ergebnis pro Viewport (hell und dunkel)

Legende wie 1.1. Die Flows F1–F12 laufen mit `tests/qa/flows-a/b/c.mjs` (Lauf `run-all.mjs --qa`); F14 läuft mit `nachtest-it2.mjs f14`. Hell und dunkel ergaben dasselbe Ergebnis.

| Flow | V1 iPhone 390×844 | V2 iPad quer 1180×820 | V3 iPad hoch 820×1180 | Bemerkung |
|---|---|---|---|---|
| F1 Erster Start, digital planen | ✔ | ✔ | ✔ | T-17 betrifft «neu anlegen» (ausserhalb der Flow-Schritte) |
| F2 Vorlage speichern/anwenden | ✔ | ✔ | ✔ | T-16 nur bei Doppeltipp (V1) |
| F3 Gerichte verwalten | ✔ | ✔ | ✔ | T-13 behoben |
| F4 Drucken | ✔ | ✔ | ✔ | Masse unverändert (eigene PDF-Messung: Marker 7,96 mm, Linie 99,99 mm) |
| F5 Foto-Import Normalfall | ✔ | ✔ | ✔ | T-07, T-12, T-14 behoben |
| F6 Foto-Import Fehlerfälle | ✔ | ✔ | ✔ | |
| F7 iCal (+F7b) | ✔ | ✔ | ✔ | |
| F8 Daten sichern/importieren | ✔ | ✔ | ✔ | T-19 betrifft auch den Datei-Import (Sonderfall) |
| F9 Offline | ✔ | ✔ | ✔ | Update-Hinweis siehe 8.5 |
| F10 Woche kopieren/leeren | ✔ | ✔ | ✔ | T-04 behoben |
| F11 Installation, Datenschutz, Zurücksetzen | ◐ | ✔ | ✔ | T-16 (Doppeltipp überspringt den ersten Löschschritt, V1) |
| F12 Wochenbeginn Freitag Abend (+b/c/d) | ✔ | ✔ | ✔ | T-01 behoben; Schritt 10 weiter Phase 2 |
| F13 | – | – | – | **nicht in `anforderungen.md`**. «F13» ist nur der Name der Regressionstests der Entwicklung (`f13-regression.e2e.mjs`). Ihren Inhalt deckt 8.2 ab. |
| F14 Text-Export/-Import (B-07) | ◐ | ◐ | ◐ | Rundreise identisch, Zwischenablage verweigert/fehlend ✔, kaputter und fremder Text ✔, neuere Version ✔; T-15 (mittel), T-18, T-19 |

**F14 im Detail (je Viewport und Farbschema 54 bzw. 53 Prüfungen + 6 für F14b):** Der Text enthält alle Nutzdaten byte-gleich: Gerichte, Mahlzeiten, Vorlagen, leere und stillgelegte Nummern sowie Einstellungen. Er ist 5,4 kB lang und ohne Gerätedaten. «Kopieren» füllt die Zwischenablage mit genau dem angezeigten Text und meldet das per `status`. Der Fokus kehrt danach auf «Als Text kopieren» zurück. Touch-Ziele und Kontrast im Dialog sind in Ordnung, und es gibt kein horizontales Scrollen. Bei verweigerter oder fehlender Zwischenablage (`NotAllowedError` bzw. kein `navigator.clipboard`) erscheint «Kopieren nicht möglich …», und der Text im Feld ist fokussiert und ganz markiert. Bei leerem, abgeschnittenem oder fremdem Text, Prosa, Array oder Chat-Vorspann erscheint die passende Meldung als `alert`, mit `aria-invalid`; der Text bleibt stehen, und die Daten bleiben byte-gleich. Bei `schema 99` erscheint «neueren Version». Wird ein vollständiger Text nach einer Änderung auf «Gerät B» eingefügt, zeigt die Bestätigung 37/…/1. «Zuerst sichern» lädt `wochentisch-daten-2026-12-09.json` herunter, und nach «Importieren» sind die Daten identisch. Leerzeichen und Zeilenumbrüche vor und nach dem Text stören nicht.

### 8.5 Explorative Tests der neuen und geänderten Bereiche

| Bereich | Ergebnis |
|---|---|
| Migration Schema 1 → 2 (`tests/fixtures/schema-1.json`) | Getestet im localStorage (V1, V2) sowie über den Import per Datei und per Text. Ergebnisse: Mahlzeiten pro Datum richtig (KW 49: Mo M Spaghetti + Salat, Fr A Pizza, So A Tomatensuppe; KW 50: Di M Reis, Mi A Spaghetti), Vorlage nach Positionen (0, 1, 13), Tomatensuppe «ohne Nr.», leere Nr. 40/41, stillgelegte Nr. 7, Einstellungen 12:15/19:00/60/«Familie», Wochenbeginn Vorgabe. Die Rohdaten liegen byte-gleich unter `wochentisch:backup-schema-1`; ein Neuladen ändert nichts, und die Sicherung wird nicht überschrieben. Beim Start erscheint keine Meldung «beschädigt». Danach Wochenbeginn Fr Abend: Die Daten bleiben gleich, und Pizza steht am 4.12. Abend in KW 50. Kann die Sicherung nicht gespeichert werden (Quota), wird die Migration trotzdem gespeichert. `_dropped` aus den Eingabedaten wird ignoriert. Zähler: T-20. |
| Update-Hinweis (US-34 AK2, NFR-12), V1 und V3 | Die Seite wird mit `tests/tools/build-site.mjs` gebaut. Gleicher Inhalt ergibt denselben BUILD und keinen Hinweis. Für eine neue Version (geänderte CSS-Datei, neuer Inhalts-Hash) wurde ein Update ausgelöst, während der Dialog «Neues Gericht» mit halber Eingabe offen war: Der Hinweis erscheint (`status`, oben), es gibt keinen Neustart, und Dialog und Eingabe bleiben erhalten. «Neu laden» ist sichtbar und nicht verdeckt und hat Touch-Ziele ≥ 44 px. Es lädt genau einmal neu; danach ist nur der neue Cache vorhanden, die Daten sind byte-gleich und der Hinweis ist weg. |
| Doppeltipp überall | Fehler siehe T-16. In Ordnung: «Entfernen», «Speichern», «Hinzufügen», «Woche leeren» (Wochenaktionen und Bestätigung), «Gericht löschen», «Übernehmen», «Ignorieren», «nach unten». Beobachtung: Ein Doppeltipp auf ein Gericht in der Auswahl fügt es zweimal ein. Das ist nach US-03 AK3/AK4 zulässig und sichtbar, siehe B-14. |
| Text-Import 1 MB | 1 MB Unsinn: Einfügen 0,2 s, Meldung nach 0,6 s, keine Änderung. 1 MB gültige Sicherung (Füllfeld): Bestätigung nach 0,9 s, Import ok, unbekanntes Feld nicht gespeichert. Über 5 MB wird abgelehnt (Wortlaut T-18). Kein Hängen der Oberfläche. |
| Emoji/HTML im Text | Namen «Kürbis 🎃 Risotto 👨‍👩‍👧» und `</textarea><img src=x onerror=…>&amp; "Zitat" \n`: Das Textfeld enthält gültiges JSON, `</textarea>` bricht nicht aus (escaped), und es wird kein Skript und kein `<img>` erzeugt. Die Rundreise ergibt identische Namen. Bei einem Fehler bleibt der HTML-Text unverändert im Feld. |
| Eigenes Gericht drucken → synthetisches Foto → Scan (V1, V3) | Drei eigene Gerichte (Emoji, «Älplermagronen nach Grosis Art», HTML-Name) bekommen Nr. 36, 37, 38 (Hinweis «bekommt Nr. …» stimmt). Druck: «3 Kärtchen auf 1 Bogen»; das PDF mit OpenCV gelesen ergibt Marker 36/37/38 mit 7,96 mm und die Linie 99,99 mm. Das Foto wurde mit `make-fixtures.mjs` aus dem echten Druck-HTML erzeugt (22° geneigt, −8° gedreht, Rauschen, JPEG) und enthält 4 Kärtchen inkl. Pizza. Scan: «4 Kärtchen erkannt, davon 0 neu zu benennen». Mittwoch 9. Dez. Mittag enthält Emoji-Gericht und Älplermagronen in der richtigen Reihenfolge, Freitag 11. Dez. Abend den HTML-Namen als Text und Pizza. Nach «Übernehmen» stimmt die Woche. |

### 8.6 Prüfung von E-D34 (Änderungen der Entwicklung an den QA-Skripten)

| Änderung | Urteil | Begründung / Massnahme |
|---|---|---|
| Screenshots nach `tests/qa/out/shots/` (`qa-lib.mjs`) | berechtigt | Entspricht der Vorgabe (Screenshots nicht im Repo). |
| Eszett-Prüfung über die Unicode-Schreibweise (U+00DF) statt des Zeichens (`flows-b.mjs`) | berechtigt | Gleichwertig, die Prüfung bleibt so streng wie vorher; nötig, weil der Unit-Test «kein Eszett» auch die Testskripte prüft. |
| «Ignorieren»-Schleife (`explorativ.mjs doppelt`) | berechtigt | Echter Skriptfehler (veraltete Locators). Die Aussage bleibt gleich. |
| `qa-unscharf`: «höchstens 1 übersehen» | berechtigt | Deckt sich mit B-09 (Kapitel 4.3, «akzeptabel nach NFR-08»). Die Prüfung «keine Falschlesung» bleibt unverändert streng. |
| T-08: «nie abgeschnitten» → NFR-23 (30 Zeichen) + «kleinste Schrift» | **teilweise unberechtigt** | Die neue Grenze (E-D26) ist akzeptiert. Der Kommentar behauptete aber «Geprüft wird … der Hinweis», und diese Prüfung fehlte. Der Tester hat sie in `explorativ.mjs` (Teil `namen`) ergänzt: kein Hinweis bei 30 Zeichen, Hinweis bei 80. Sie ist grün. US-17 AK4 in `anforderungen.md` sagt weiter «nie abgeschnitten» (B-13). |
| Erwartete CSP-Meldungen aus dem Fehlerprotokoll entfernen (`explorativ.mjs sicherheit`) | **zu breit** | Der Filter entfernte *alle* CSP- und 404-Meldungen des ganzen Teils, also auch echte Fehler vor der Probe (z. B. eine fehlende App-Datei). Der Tester hat ihn auf die Meldungen ab der CSP-Probe beschränkt; der Teil ist grün. |

Sonst wurden keine Aussagen des Testers geändert. Mit `git diff 71bd877 HEAD -- tests/qa` geprüft: Betroffen sind nur die 3 Dateien und 6 Stellen oben.

### 8.7 Testsuiten

| Lauf | Ergebnis |
|---|---|
| `node tests/run-all.mjs` (vor den Korrekturen in 8.6) | grün: Unit 108/108, Unit New York 25/25, E2E 74/74 |
| `node tests/run-all.mjs --qa` (vor den Korrekturen in 8.6) | grün, 11 min 14 s; QA 2774 Prüfungen, 0 Fehler (flows-a 728, flows-b 932, flows-c 666, explorativ 448) |
| `node tests/run-all.mjs` nach den Korrekturen in 8.6 | grün: Unit 108/108, Unit New York 25/25, E2E 74/74 |
| `node tests/run-all.mjs --qa` nach den Korrekturen in 8.6 | grün; QA 2780 Prüfungen, 0 Fehler (+6 durch 8.6). Dieser Lauf zeigte zuerst ein Eszett in diesem Kapitel an (Unit-Test «kein Eszett»); es ist behoben, danach waren die Unit-Tests wieder 108/108 und 25/25. |

Hinweis: In `--qa` laufen die QA-Skripte ohne Argument, also F1–F12 in V1–V3 und hell/dunkel. Die Prüfungen sind weich, aber jedes Skript endet mit Code 1, sobald eine Prüfung fehlschlägt. «Grün» bedeutet darum 0 fehlgeschlagene Prüfungen.

### 8.8 Beobachtungen (keine Fehler)

- **B-12 Anforderungen fehlen für B-07:** `docs/anforderungen.md` hat weder eine User Story noch einen Flow F14 für den Text-Export/-Import, und F13 gibt es dort nicht. Getestet wurde gegen Backlog B-07, E-D35 und `dod-status.md`. Das RE sollte US/AK und F14 nachtragen (inkl. Verhalten «Nur Gerichte», T-15).
- **B-13 US-17 AK4** («nie abgeschnitten über 2 Zeilen hinaus») widerspricht E-D26. Die Anforderung sollte angepasst werden (Vollständigkeit bis 30 Zeichen, Hinweis darüber).
- **B-14 Doppeltipp in der Auswahl** fügt ein Gericht zweimal ein. Das ist zulässig (US-03 AK4), für Kinder aber eine häufige Ursache für Duplikate. Optional könnte man einen Doppeltipp innerhalb von 300 ms auf dasselbe Gericht ignorieren.
- **B-15 Text kopieren auf iOS:** `textarea.select()` auf ein `readonly`-Feld markiert in Safari iOS unter Umständen nicht den ganzen Text. Auf dem Gerät prüfen (Checkliste Kapitel 6, neuer Punkt 19: «Als Text kopieren» in Safari und in der Web-App, Einfügen in eine Nachrichten-App und zurück).
- **B-16 Kommentar in `sw.js`:** «wird beim Pages-Deploy durch den Commit-Hash ersetzt» ist seit E-D30 veraltet (es ist ein Inhalts-Hash). Das ist bewusst so belassen (E-D30), kann aber in die Irre führen.

### 8.9 Freigabe-Empfehlung

**Nein**: Der Push auf `main` wird jetzt nicht empfohlen. Alle 14 alten Fehler sind behoben bzw. teilweise behoben, und es gibt keinen kritischen oder hohen Fehler. Die neue Funktion B-07 hat aber mit T-15 einen Datenverlust-Pfad, dessen Bestätigung nicht klar genug ist. Der Doppeltipp-Schutz, der mit T-02/T-03 eingeführt wurde, greift zudem an drei weiteren Stellen nicht (T-16). Beide Korrekturen sind klein. Nach der Behebung und einem Nachtest (`node tests/qa/nachtest-it2.mjs f14 doppelt`) ist die Freigabe zu erwarten. T-17 … T-20 und B-12 … B-16 können ins Backlog.

Neue Bilder in `docs/qa/` (JPEG, Qualität 60): `t15-nur-gerichte-bestaetigung-V1.jpg`, `t16-vorlage-ersetzen-unter-finger-V1.jpg`, `t16-freigeben-oeffnet-gericht-V1.jpg`.

---

## 9 Nachtest 2 (Iteration 2)

Stand: 7. Dez. 2026 · Code: `main`, Commit `6465eaa` (Behebung `6465eaa`, Anforderungen 1.2 `db427e5`) · Grundlage: `docs/anforderungen.md` 1.2 (US-42 … US-44, NFR-34, F13, F14), E-D36 … E-D39, Entscheid PL zu F13 Schritt 11.

### 9.1 Anpassungen des Testers

| Stelle | Änderung | Begründung |
|---|---|---|
| `nachtest-it2.mjs` F14 Schritt 4 (6 Prüfungen, je Viewport/Farbschema) | Erwartet jetzt «Gerichte abgleichen?» mit «1 neu, 0 geändert, 36 unverändert, Planung bleibt erhalten.» und «Vorlagen und Einstellungen bleiben ebenfalls unverändert.», kein «werden ersetzt», «Abbrechen» ändert nichts, nach «Abgleichen» Mahlzeiten/Vorlagen/Einstellungen/Reservierungen byte-gleich, «Gerichte abgeglichen: 1 neu, 0 geändert», «Rückgängig» byte-gleich, zweiter Abgleich «Keine Änderungen nötig …» nur mit «Fertig». | US-44 AK1, AK3, AK5–AK7 (E-D39 Punkt 1). Vorher erwartete die Prüfung «Daten importieren?» und «werden ersetzt». |
| `nachtest-it2.mjs` F14d (1 Prüfung) | Erwartet jetzt «Der Text ist zu lang (über 5 MB). Es wurde nichts geändert.» statt «zu gross». | US-43 AK2 (E-D39 Punkt 2). |
| F13 Schritt 11 in `anforderungen.md` | Erwartet jetzt: App bleibt auf der aufgerufenen Route (`#/gerichte`), ohne Dialog, ohne Fehlermeldung, Nutzdaten byte-gleich; markiert «(geändert: PL)». | Entscheid PL. Neue Prüfung «F13 Schritt 11» (V1, V3) im Teil `tfix`. Der E2E-Test der Entwicklung prüft die Route nicht und widerspricht dem Entscheid nicht. |
| `nachtest-it2.mjs` (neu) | Nachtest T-17 (`aria-describedby`), T-19 (`{"dishes":[]}` fremd), T-20 (genau «3 Einträge bereinigt»), F14 Hinweis «Planung bleibt erhalten», neuer Teil `f14tn`: F14 Schritte 9–11 mit `text-nur-gerichte-konflikt.json` und F13 Schritt 8 (Doppeltipp «Abgleichen»/«Importieren», ein Rückgängig). | Eigene Reproduktionen bzw. Abdeckung von F13/F14 nach 1.2. |
| T-17 in der Auswahl | Die Prüfung verlangt nicht mehr, dass «das Namensfeld» verknüpft ist, sondern ein Bedienelement des Dialogs. | Beim Anlegen aus der Auswahl gibt es kein eigenes Namensfeld (der Name ist der Suchtext). Der Hinweis ist mit «Anlegen und hinzufügen» und «… neu anlegen» verknüpft; in «Neues Gericht» mit dem Namensfeld (geprüft). Die Formulierung in F13 Schritt 15 sollte das RE präzisieren (B-17). |

Andere Prüfungen wurden nicht geändert.

### 9.2 Nachtest der Fehler (eigene Reproduktionen aus 3 und 8.3)

| ID | Schwere | Viewports | Status | Befund |
|---|---|---|---|---|
| T-08 | niedrig | V1, V2 | behoben | Hinweis ab 31 Zeichen in «Neues Gericht», «Gericht bearbeiten» und beim Anlegen aus der Auswahl. |
| T-15 | mittel | V1, V2, V3 × hell/dunkel | behoben | «Nur Gerichte» gleicht ab (siehe 9.1); Planung, Vorlagen und Einstellungen bleiben byte-gleich. Konfliktfall TN (F14 Schritte 9–11): «3 neu, 4 geändert, 33 unverändert», die 4 Konflikte wörtlich wie spezifiziert, Nummern 3/41/42/40/12/36, leere Kärtchen 37–39, Woche KW 50 unverändert. «Import rückgängig» ist byte-gleich. |
| T-16 | mittel | V1, V2 (`doppelt`), V1–V3 (F13 Schritt 8) | behoben | Vorlage: Die Frage bleibt offen, Pizza bleibt. «Alle Daten löschen»: Der erste Schritt «Alle Daten löschen?» bleibt offen. «Nr. 36 freigeben»: Nur eine Nummer wird frei, es öffnet sich kein Dialog, und «Rückgängig» ist bedienbar. «Importieren»/«Abgleichen» doppelt: genau ein Import bzw. Abgleich; ein Rückgängig stellt den Stand her. T-02/T-03 und die getrennten Tipps (700 ms) sind unverändert in Ordnung. |
| T-17 | niedrig | V1, V2 | behoben | «Neues Gericht»: Namensfeld `aria-describedby` → Hinweis; Auswahl: Anlege-Schaltflächen → Hinweis (9.1). |
| T-18 | niedrig | V1 | behoben | «Der Text ist zu lang (über 5 MB). Es wurde nichts geändert.» |
| T-19 | niedrig | V1, V2, V3 × hell/dunkel | behoben | `{"dishes":[]}` → «Dieser Text ist keine Wochentisch-Sicherung …», keine Bestätigung, Daten byte-gleich. |
| T-20 | niedrig | V1 | behoben | Slot `9X` + Woche ohne Datum + unbekanntes Gericht → «Daten importiert – 3 Einträge bereinigt.»; gültige Daten vollständig. |

Neue Fehler: **keine**.

### 9.3 Regressionslauf F1–F14 (hell und dunkel)

| Flow | V1 | V2 | V3 | Quelle |
|---|---|---|---|---|
| F1–F12 (+Varianten) | ✔ | ✔ | ✔ | `flows-a/b/c.mjs` im Lauf `--qa` |
| F13 Teil A (Doppeltipp) | ✔ | ✔ | ✔ | `tfix` (T-02/T-03), `doppelt` (V1, V2), `f14tn` (Schritt 8) |
| F13 Teil B (Schritte 9–12) | ✔ | ✔ | ✔ | `tfix` (T-01, T-04, Schritt 11 V1/V3), `f14tn` (Import rückgängig) |
| F13 Teil C (Layout, Zugänglichkeit) | ✔ | ✔ | ✔ | `tfix` (T-05 … T-14, T-17) |
| F14 Schritte 1–8, F14b | ✔ | ✔ | ✔ | `f14` |
| F14 Schritte 9–11 | ✔ | ✔ | ✔ | `f14tn` (hell) |
| F14c/d/e | ✔ | – | ✔ | `eigen` (V1, V3), `gross` (V1), Emoji/HTML (V1) |

Explorativ unverändert grün: Migration Schema 1 → 2, Update-Hinweis, 1 MB Text, eigenes Gericht → synthetisches Foto → Scan.

### 9.4 Testsuiten

| Lauf | Ergebnis |
|---|---|
| `node tests/run-all.mjs` | grün: Unit 113/113, Unit New York 25/25, E2E 91/91 |
| `node tests/run-all.mjs --qa` | grün: zusätzlich QA 2780 Prüfungen, 0 Fehler |
| `node tests/qa/nachtest-it2.mjs` (alle Teile) | grün: 915 Prüfungen, 0 Fehler (Exit-Code 0) |

### 9.5 Beobachtungen

- **B-17:** F13 Schritt 15 spricht beim Anlegen aus der Auswahl vom «Namensfeld». Dort gibt es keines, sinngemäss ist die Anlege-Schaltfläche gemeint (9.1).
- **B-13** bleibt offen: US-17 AK4 sagt weiter «nie abgeschnitten über 2 Zeilen hinaus» (Widerspruch zu E-D26).
- Die manuelle Gerätecheckliste (Kapitel 6, dazu B-15) ist weiterhin offen. Sie ist Teil der Abnahme, nicht dieser Freigabe.

### 9.6 Freigabe-Empfehlung

**Ja: Der Push auf `main` wird empfohlen.** Alle Fehler T-01 … T-20 sind behoben, es gibt keine neuen Fehler, und alle drei Testläufe sind grün. Für das Backlog bleiben B-13, B-17 und die Gerätecheckliste.
