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
