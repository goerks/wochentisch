# Architektur: Wochentisch (Phase 1)

Status: 1.1 (Kap. 10: Review der Umsetzung, Iteration 1) · Rolle: Software-Architektur · Grundlagen: `docs/PROJEKT-BRIEF.md`, `docs/anforderungen.md` (Entwurf 1.0)

Verbindlichkeit: «muss» = Vorgabe für die Entwicklung, Abweichung nur nach Rücksprache mit der Architektur; «soll» = Empfehlung, Abweichung im Code-Kommentar oder Testbericht begründen.
Massangaben in mm, wenn nicht anders vermerkt.

---

## 0 Verbindliche Entscheide auf einen Blick

| Nr. | Entscheid | Quelle |
|---|---|---|
| E-01 | Foto-Import verlangt alle 4 Eckmarker; die Fehlermeldung nennt die fehlende(n) Ecke(n). Keine Homographie aus 3 Ecken in Phase 1. | O-01 (Projektleitung) |
| E-02 | Datenimport ersetzt alle Daten nach Bestätigung; im Bestätigungsdialog wird «Aktuelle Daten zuerst sichern» angeboten. Kein Zusammenführen. | O-02 (Projektleitung) |
| E-03 | Kärtchen-Nummern gelöschter Gerichte (und ersetzte bzw. freigegebene Nummern) kommen in die Liste `retired`; vergeben werden sie erst, wenn alle anderen Nummern belegt sind (älteste zuerst). | O-03 (Projektleitung) |
| E-04 | Löschwarnung zählt Felder in Wochen **und** Vorlagen getrennt (`usage()` liefert `{ fields, templates }`). | O-08 (Projektleitung) |
| E-05 | Zuordnung zum Feld über den **Kärtchen-Mittelpunkt** (aus Marker-Lage berechnet), nicht über den Marker-Mittelpunkt. | Code-Review G-01 |
| E-06 | Rasterspalten werden verbreitert: `gridX` 51 → 41 mm (Spaltenbreite 32,14 mm statt 30,71 mm). | Code-Review L-01 |
| E-07 | Erkennung mehrstufig im Worker (lange Bildseite 1600 / 2400 px, bei fehlender Ecke zusätzlich 1100 px), Ergebnisse werden zusammengeführt. | Code-Review W-02, Experiment X-3 |
| E-08 | Erkennungs-Toleranz: `maxHammingDistance: 5` bleibt, das bedeutet in js-aruco2 **effektiv ≤ 4 Bitfehler** (Vergleich mit `<`). Erhöhung auf 6 (= ≤ 5) nur, wenn der Fixture-Satz NFR-07 sonst verfehlt. | Code-Review W-01 |
| E-09 | Ein Druckauftrag = eine Ausrichtung; `@page` wird pro Auftrag gesetzt. | Auftrag, US-16/17/19 |
| E-10 | Kein Framework, kein Build. Rendering über Template-Funktionen mit automatisch escapendem `html`-Tag, Event-Delegation, `<dialog>`. | ADR-02 |
| E-11 | Persistenz in localStorage unter festen Schlüsseln mit `schema`-Feld und Migrationskette. | ADR-05 |
| E-12 | Klassischer Worker (kein Modul-Worker) für js-aruco2. | ADR-06 |

---

## 1 Architekturüberblick

### 1.1 Kontext

Wochentisch ist eine rein clientseitige PWA. Es gibt keinen Server ausser dem statischen Hosting (GitHub Pages), das nur die App-Dateien ausliefert. Zur Laufzeit gehen keine Requests an andere Origins.

```mermaid
flowchart LR
  subgraph Geraet["iPhone / iPad (Safari, Web-App)"]
    App["Wochentisch PWA<br/>(HTML, CSS, ES-Module)"]
    SW["Service Worker<br/>(Cache, offline)"]
    LS[("localStorage<br/>wochentisch:data / :ui")]
    WK["Scan-Worker<br/>(js-aruco2)"]
    App <--> LS
    App <--> WK
    App -. fetch .-> SW
  end
  Pages["GitHub Pages<br/>(statische Dateien, HTTPS)"] -- "erstes Laden / Update" --> SW
  Kamera["Kamera / Fotos"] -- "Datei (JPEG/HEIC)" --> App
  App -- "Systemdruckdialog" --> Drucker["Drucker (A4)"]
  App -- ".ics via Teilen/Download" --> Kalender["Kalender-App"]
  App -- ".json via Teilen/Download" --> Datei["Datei (Sicherung)"]
```

### 1.2 Bausteine

```mermaid
flowchart TB
  subgraph UI["UI-Schicht (DOM, nur Browser)"]
    app[app.js<br/>Start, Router, Render-Schleife]
    views[ui/views/*.js<br/>Woche, Gerichte, Vorlagen, Foto, Drucken, Einstellungen]
    dlg[ui/dialogs.js · ui/toast.js · ui/dnd.js]
    scanc[ui/scan-client.js · ui/overlay.js]
    printv[ui/print-run.js]
  end
  subgraph Plattform["Plattform-Adapter (Phase 2 ersetzbar)"]
    plat[platform.js<br/>Speicher, Teilen, Datei, Druck, persist]
  end
  subgraph Logik["Reine Logik (ohne DOM, node --test)"]
    model[model.js<br/>Schema, normalize, migrate, Import/Export]
    store[store.js<br/>Operationen]
    persist[persist.js]
    dates[dates.js] 
    ics[ics.js]
    layout[layout.js<br/>Druckgeometrie]
    geo[geometry.js]
    scanl[scan-logic.js]
    print[print.js · markers.js]
    html[html.js · texts.js · categories.js]
  end
  worker[scan-worker.js<br/>klassischer Worker] --> aruco[vendor/js-aruco2]
  app --> views --> store
  views --> dlg
  scanc --> worker
  scanc --> scanl --> geo --> layout
  printv --> print --> layout
  print --> aruco
  views --> ics --> dates
  app --> persist --> plat
  persist --> model
  views --> plat
```

Abhängigkeitsregel (muss): Module unter «Reine Logik» importieren nie aus `ui/`, `platform.js` oder `app.js` und greifen nie auf `window`, `document`, `navigator`, `localStorage` zu. Ausnahme: `markers.js` liest `globalThis.AR` (im Test per `vm` geladen, siehe 6.1).

### 1.3 Qualitätsziele (aus den NFRs)

| Priorität | Qualitätsziel | Messbar über | Architekturmittel |
|---|---|---|---|
| 1 | Datensicherheit / Robustheit | NFR-24/25/26, US-30/32 | Schema + Migration, `normalize()` mit Zählung, Sicherung beschädigter Rohdaten, Speicherfehler sichtbar, Undo über Snapshots |
| 2 | Erkennungsqualität | NFR-07/08/09 | Mehrstufige Erkennung, Kärtchen-Mittelpunkt, Plausibilitätsprüfungen, Fixture-Satz |
| 3 | Datenschutz / Offline | NFR-10/11/13 | Keine externen Requests, CSP, Service Worker mit vollständiger Precache-Liste, Fotos nur im Speicher |
| 4 | Bedienbarkeit / Barrierefreiheit | NFR-03/15–19, 4.8 | Semantisches HTML, `<dialog>`, Rollen + Namen gemäss 4.8, Buttons statt Gesten |
| 5 | Druckgenauigkeit | NFR-20–23 | Geometrie nur in `layout.js`, absolute mm-Positionen, Kontrolllinie, `print-color-adjust: exact` |
| 6 | Performance | NFR-04/05/06 | Kein Framework, Erkennung im Worker inkl. Dekodierung und Skalierung, Rendering nur der aktiven Ansicht |
| 7 | Wartbarkeit / Portierbarkeit | NFR-28/29/30 | Reine Logik in Node testbar, Plattform-Adapter, keine absoluten Pfade |

### 1.4 Randbedingungen

- Kein Build, keine Laufzeit-Abhängigkeiten. `package.json` (nur `"type": "module"`, `"private": true`, Skripte) ist erlaubt; Entwicklungswerkzeuge (Playwright) werden nur in Tests und CI verwendet.
- Alle URLs relativ (App läuft unter `https://<user>.github.io/wochentisch/` und lokal unter `/`).
- `vendor/js-aruco2/` bleibt byte-gleich (Prüfung im Unit-Test per SHA-256 gegen einen im Test hinterlegten Wert).

---

## 2 Code-Review des Startcodes

### 2.1 Methode

Gelesen und geprüft: alle Dateien in `js/` sowie `vendor/js-aruco2/aruco.js` und `cv.js`. Befunde wurden, wo möglich, mit Experimenten in `/tmp` belegt (Node 22, js-aruco2 über `vm.runInThisContext`, Bilder mit Pillow bzw. Playwright/Chrome erzeugt, mit `sharp` dekodiert):

| Exp. | Inhalt | Ergebnis |
|---|---|---|
| X-1 | Wörterbuch ARUCO_MIP_36h12: Mindestabstand aller Codes inkl. Drehungen; Verhalten von `Dictionary.find` | Mindestabstand 12 (auch für 0–243). `maxHammingDistance: 5` akzeptiert 4 Bitfehler, 5 nicht. |
| X-2 | Marker aus `markers.js`-Bitlogik gerendert, Seite um 0/90/180/270° gedreht, erkannt | Alle Marker erkannt; `corners[0]` ist immer die **gedruckte** linke obere Ecke, im Uhrzeigersinn. Bitreihenfolge stimmt. |
| X-3 | Synthetisches 12-MP-Foto (25° Neigung, 10° Drehung, Rauschen, Unschärfe), Erkennung bei 1100/1600/2400/3200/4000 px Breite | Gut: alle Stufen finden alles. Schwer (Raster 45 % Bildbreite, Unschärfe 2 px): 1100 → 3 von 12 Kärtchen, 1600 → 11, **2400 → 12**, 3200 → 12, **4000 → 10**. Volle Auflösung ist also nicht besser. Laufzeit Node: 110–280 ms (≤ 2400 px), 530–610 ms (≥ 3200 px). |
| X-4 | Homographie aus den 4 Eckmarker-Mittelpunkten | Fehler der projizierten Marker-Mittelpunkte ≤ 0,25 mm. Richtung Bild → mm und Eck-Zuordnung korrekt. |
| X-5 | `mapMarkers` mit konstruierten Markern | Kärtchen zu 76 % im Dienstag wird **Montag** zugeordnet; ID 246 landet in einem Feld. |
| X-6 | Prototyp der Pipeline gemäss Kap. 3.10 (Mehrstufig, Zusammenführung, Kärtchen-Mittelpunkt, Toleranz) auf 7 per Playwright erzeugten Fixtures (Skript Anhang A) | Alle Erwartungen von F5/F6 erfüllt, inkl. Kärtchen um 180° gedreht, Kärtchen ausserhalb, Graustufen, EXIF-Orientation 6. Gemessene Markerkante 7,3–8,0 mm (Soll 8 mm). |
| X-7 | `buildIcs` mit langen Namen, Emoji, Sonderzeichen, ungültiger Zeit, Gerät in `America/New_York` | Faltung/Escape korrekt; ungültige Zeit ergibt `NaNNaN…`; DST-Fehler in fremder Zeitzone (siehe I-02). |
| X-8 | `normalize()` mit F8-ähnlichen Daten | `2026-13-99` übernommen, `{"hallo":1}` → leerer gültiger Zustand, `schema: 99` → still auf 1, `25:00` akzeptiert. |
| X-9 | Speicherbedarf NFR-27 (240 Gerichte, 520 Wochen voll mit 4 Gerichten/Feld, 50 Vorlagen) | ca. 570 000 Zeichen (≈ 1,1 MB UTF-16) – passt in 5 MB. |
| X-10 | `createImageBitmap(blob, { imageOrientation: 'from-image' })` in Chrome, Hauptthread und Worker; `OffscreenCanvas` im Worker | EXIF 6 → 3000×4000 korrekt, auch im Worker. |

Schweregrade: **Kritisch** = Datenverlust oder Sicherheitslücke; **Hoch** = falsches Ergebnis in einem Pflicht-Flow; **Mittel** = Abweichung von Anforderung oder Robustheitsrisiko; **Niedrig** = Wartbarkeit, Klarheit.

### 2.2 Gesamturteil

Der Startcode ist eine brauchbare Grundlage: Homographie, ISO-Woche, Wochenlabel, iCal-Faltung und -Escape, Marker-Rendering und die Druckgeometrie sind im Kern korrekt. Zwei kritische Befunde betreffen die Datensicherheit (`normalize`/`load`). Die Scan-Zuordnung hat zwei hohe Befunde (Marker- statt Kärtchen-Mittelpunkt, ungültige IDs). Die Entscheide O-01/O-03/O-08 sind noch nicht umgesetzt. Alle Korrekturanweisungen unten sind verbindlich.

### 2.3 Befunde pro Datei

#### `js/layout.js`

| ID | Schwere | Befund | Korrektur (verbindlich) |
|---|---|---|---|
| L-01 | Hoch | Spaltenraster (266−51)/7 = 30,71 mm; gezeichnetes Feld = 30,71 − 1,5 = **29,21 mm** bei 29 mm Kärtchenbreite → 0,1 mm Luft pro Seite. Kärtchen liegen praktisch immer auf den Feldlinien; Kinder können sie nicht «ins Feld» legen. | `labelX: 31`, `gridX: 41`, `gridRight: 266` → `colW` = 32,14 mm, Feld 30,64 mm (0,8 mm Luft je Seite). Mahlzeit-Beschriftung in die Spalte 31–39 mm, vertikal gesetzt (`writing-mode: vertical-rl` und `rotate(180deg)` oder SVG-Text). Eckmarker bleiben unverändert (US-16 AK1, F4). Design-Dokument entsprechend abstimmen. |
| L-02 | Mittel | `cellAt()` hat harte Kanten: Lücke zwischen den Zeilen (109–111 mm) und Bereich knapp ausserhalb ergeben `null`, kein Toleranzbereich. | `cellAt(x, y, tol = RASTER.tol)` mit `tol = 4`: x in `[gridX − tol, gridRight + tol]`, Spalte = `clamp(floor((x − gridX)/colW), 0, 6)`; Zeilen trennen bei `RASTER.rowSplit = 110` (Mitte der Lücke); Mittag ab `rowTop[0] − tol`, Abend bis `rowTop[1] + rowH + tol`. Sonst `null`. |
| L-03 | Mittel | Kärtchen-Innengeometrie (Marker bei 0,7/2,3 mm, Namensfeld, Nr.-Feld, Schreiblinie) sowie Titel-, Wochenfeld- und Legendenpositionen stehen hart in `print.js`. Verstösst gegen NFR-29 («Druckgeometrie nur an einer Stelle»); die Scan-Logik braucht den Marker-Versatz. | Alle Werte nach `layout.js` verschieben (siehe 3.2). Abgeleitete Konstanten exportieren: `CARD_MARKER_CENTER = { x: 5.7, y: 7.3 }`, `CARD_CENTER_FROM_MARKER = { dx: 8.8, dy: -0.3 }`, `MARKER_BLACK = { card: 8, corner: 12.8 }`. |
| L-04 | Niedrig | Keine Eck-Bezeichnungen für Meldungen; gültiger ID-Bereich (0–243) nicht als Konstante. | `CORNER_LABELS = { 240: 'oben links', 241: 'oben rechts', 242: 'unten links', 243: 'unten rechts' }` (in `texts.js`), `VALID_ID_MAX = 243`. |
| L-05 | Niedrig | Kontrolllinie (NFR-20) hat keine Position. | `CONTROL = { land: { x: 41, y: 201 }, port: { x: 18, y: 281 } }`, Länge 100 mm. |

Geprüft und in Ordnung: Eckmarker (16 mm inkl. 1,6 mm weissem Rand, schwarzes Quadrat 12,8 mm) liegen bei x 12–28 / 269–285 und y 12–28 / 182–198. Keine Überlappung mit Titel (x ≥ 31, y 11–23), Wochenfeld (x 156–266), Tageskopf (y 31–37), Feldern (x 41/51–266, y 38–182) oder Legende (x 31–266, y 186–194). Die untere Feldkante (182 mm) berührt die Oberkante der unteren Eckmarker. Risiko gering: Ein Kärtchen müsste im Sonntag-Abendfeld mehr als 3 mm nach rechts **und** unten überstehen. Hinweis «Ecken frei lassen» in die Rasterlegende aufnehmen. Abstand aller Inhalte zum Papierrand ≥ 11 mm (NFR-21). Kärtchenbogen: 6 × 29 = 174 mm Breite, x0 = 18 mm; 18 Zeilen × 14 = 252 mm ab y 22 bis 274 mm → passt (108 pro Bogen).

#### `js/geometry.js`

| ID | Schwere | Befund | Korrektur (verbindlich) |
|---|---|---|---|
| G-01 | Hoch | `mapMarkers` ordnet nach **Marker**-Mittelpunkt zu. Der Kärtchen-Mittelpunkt liegt 8,8 mm daneben (in Leserichtung des Kärtchens). Ein Kärtchen, das zu drei Vierteln im Dienstag liegt, wird Montag zugeordnet (X-5). Ist das Kärtchen um 180° gedreht, kehrt sich der Fehler um. | Kärtchen-Mittelpunkt aus der Marker-Lage berechnen: Marker-Ecken `q0..q3` mit H nach mm projizieren; `ex = ((q1−q0)+(q2−q3))/2/8`, `ey = ((q3−q0)+(q2−q1))/2/8` (Einheitsvektoren je mm, Markerkante schwarz = 8 mm); `card = m + 8.8·ex − 0.3·ey`. In X-2/X-6 für 0/90/180/270° belegt (Fehler ≤ 0,24 mm). Sortierung im Feld nach `card.y`, bei Δy < 5 mm nach `card.x`. |
| G-02 | Hoch | IDs 244–249 existieren im Wörterbuch und werden nicht verworfen; sie landen in `slots` (X-5). Verstösst gegen NFR-08. | Vor jeder Weiterverarbeitung `id > VALID_ID_MAX` verwerfen. 240–243 nie als Kärtchen behandeln. |
| G-03 | Mittel | Keine Plausibilitätsprüfung: Eine falsch erkannte Ecke, ein gespiegeltes Bild oder ein zerknülltes Blatt ergeben eine beliebige Homographie und damit stille Falschzuordnungen. | (a) Die 4 Eck-Mittelpunkte müssen ein konvexes Viereck in der Reihenfolge TL→TR→BR→BL mit positivem Umlaufsinn bilden; Fläche ≥ 2 % der Bildfläche. (b) Jeder Eckmarker projiziert als Quadrat: Kante 12,8 mm ± 25 %, Innenwinkel 90° ± 15° (die Mittelpunkte selbst sind durch H exakt und taugen nicht als Prüfung). (c) Jedes Kärtchen: projizierte Markerkante 8 mm ± 25 % (gemessen 7,3–8,0), sonst verwerfen (zählt als «verworfen», nicht als «ausserhalb»). Bei Verstoss gegen (a)/(b): Fehler `degenerate`. |
| G-04 | Mittel | Doppelte Eck-ID: Der erste Treffer gewinnt. Die Doppelerkennung wird nur für `placed` und nur in mm entfernt; es gibt keine Zusammenführung über mehrere Skalierungsstufen. | Zusammenführung in `scan-logic.mergeDetections` (3.10). Bei mehreren Treffern derselben Eck-ID an verschiedenen Orten: kleinster `hammingDistance`, sonst Fehler `degenerate`. |
| G-05 | Niedrig | `center()` mittelt die Ecken. Unter Perspektive ist der Diagonalenschnitt exakt; der Unterschied ist bei 10-mm-Markern < 0,1 mm. | `quadCenter()` als Diagonalenschnitt implementieren (Fallback Mittelwert bei Parallelität). |
| G-06 | Niedrig | `solve()` arbeitet unnormiert mit Pixelkoordinaten bis 8000 px; die absolute Schranke 1e-12 ist skalenabhängig. In X-4 ist das unkritisch. | Beibehalten; Unit-Test mit 8000-px-Koordinaten (48 MP) und Rundungsprüfung ≤ 0,05 mm ergänzen. Bei Auffälligkeiten Hartley-Normierung. |
| G-07 | Niedrig | Für das Overlay fehlt die Rückprojektion mm → Bild; `ok:false` ohne Grund bei singulärer Matrix. | `invert(H)` ergänzen; Rückgabe mit `reason`. |

Geprüft und korrekt: Aufbau des 8×8-Gleichungssystems (DLT mit h33 = 1), `project()` und die Zuordnung `CORNER_IDS[i]` ↔ `RASTER.corners[i]` (TL, TR, BL, BR).

#### `js/dates.js`

| ID | Schwere | Befund | Korrektur |
|---|---|---|---|
| D-01 | Mittel | `parseIso('2026-13-99')` ergibt still den 9.4.2027; keine Validierung. Ursache für S-03. | `isValidIsoDate(s)` (Regex + Rundreise `isoDate(parseIso(s)) === s`), `isWeekKey(s)` (gültig **und** Montag). |
| D-02 | Mittel | ISO-Wochenjahr fehlt. Der Dateiname `wochentisch-KW<n>-<Jahr>.ics` braucht das Jahr der KW, nicht das Kalenderjahr des Montags (z. B. Montag 31.12.2029 = KW 1/2030). | `isoWeekYear(d)`; `icsFileName()` nutzt es. Test: 28.12.2026 → `KW53-2026`, 31.12.2029 → `KW1-2030`. |
| D-03 | Niedrig | `dayLabel` liefert «7. Dez.», US-01 verlangt «Montag 7. Dez.». | `dayTitle(d)` ergänzen. |
| D-04 | Niedrig | Ergebnisse hängen von der Prozess-Zeitzone ab (im Testcontainer ist Europe/Zurich gesetzt). | Unit-Tests laufen mit `TZ=Europe/Zurich` **und** zusätzlich `TZ=America/New_York` (dates, ics). |

Geprüft: `isoWeek`, `mondayOf`, `weekLabel` (inkl. «KW 53 · 28. Dez.–3. Jan. 2027», «KW 50 · 7.–13. Dez. 2026») korrekt.

#### `js/ics.js`

| ID | Schwere | Befund | Korrektur |
|---|---|---|---|
| I-01 | Mittel | Keine Validierung der Zeiten; `'oops'` oder `'25:00'` ergibt `DTSTART;TZID=Europe/Zurich:NaNNaN…` (X-7). | `buildIcs` validiert `HH:MM` (00:00–23:59) und `duration` (Ganzzahl 5–240) und wirft sonst `RangeError`. `normalize`/`validateSettings` verhindern ungültige Werte schon vorher. |
| I-02 | Mittel | DTEND entsteht über `Date`-Arithmetik in der **Geräte**-Zeitzone. Steht das Gerät nicht auf Europe/Zurich (Reise), sind Endzeiten an DST-Tagen um 1 h falsch (X-7: New York, 01:30 + 60 min → 03:30). | Rein arithmetisch rechnen: Startminuten + Dauer, Tagesübertrag über `Date.UTC`; keine lokale `Date`-Konstruktion mit Uhrzeit. Ergebnis unabhängig von `TZ` (Test mit zwei Zeitzonen). |
| I-03 | Niedrig | Kein `SEQUENCE`. Manche Kalender ersetzen ein Ereignis mit gleicher UID nur bei höherer SEQUENCE. | `SEQUENCE:<Minuten seit 2026-01-01T00:00Z>` (passt bis weit nach 2100 in 32 Bit) und `LAST-MODIFIED` = DTSTAMP. |
| I-04 | Niedrig | Erneuter Export entfernt keine Termine für inzwischen geleerte Felder (Folge von US-27 AK3). | Keine Code-Änderung; Hinweis im Export-Dialog: «Geleerte Mahlzeiten bitte im Kalender von Hand löschen.» Im Testbericht als bekannte Grenze. |
| I-05 | Niedrig | Dateiname und MIME-Typ werden nicht erzeugt. | `icsFileName(weekIso)`; Datei als `text/calendar;charset=utf-8`. |

Geprüft und korrekt: CRLF und abschliessendes CRLF; Faltung auf ≤ 75 Oktette ohne Zerschneiden von UTF-8-Zeichen (Emoji getestet); Escape `\\`, `\;`, `\,`, `\n` in richtiger Reihenfolge; `UID:<JJJJMMTT>-<M|A>@wochentisch` stabil; `DTSTAMP` in UTC; VTIMEZONE Europe/Zurich (RRULE −1SU März/Oktober) korrekt; `TRANSP:TRANSPARENT`; `X-WR-CALNAME` escaped (F7: `Familie\; Essen`).

#### `js/markers.js`

| ID | Schwere | Befund | Korrektur |
|---|---|---|---|
| M-01 | – | Bitreihenfolge (zeilenweise, `'1'` = weiss, 1 Einheit Rand + 1 Einheit schwarzer Rahmen + 6×6) stimmt mit `AR.Dictionary._hex2bin` und `getMarker` überein (X-2, alle Drehlagen). | keine |
| M-02 | Mittel | Abhängig von globalem `AR`; Ladereihenfolge ist nicht festgelegt. | `index.html` lädt `vendor/js-aruco2/cv.js` und dann `aruco.js` als klassische `<script defer>` **vor** dem Modul `js/app.js`. Node-Tests laden beide per `vm.runInThisContext` (6.1). |
| M-03 | Niedrig | Erlaubt IDs bis 249. | Nur 0–243 zulassen, sonst `RangeError`. |

#### `js/scan-worker.js`

| ID | Schwere | Befund | Korrektur |
|---|---|---|---|
| W-01 | Mittel | Kommentar und Briefing sagen «≤ 5»; `Dictionary.find` vergleicht `distance < tau`, also gilt bei `maxHammingDistance: 5` **≤ 4** (X-1). Weil der Mindestabstand 12 beträgt, wäre ≤ 5 noch eindeutig. Je Kandidat steigt aber die Falsch-Positiv-Rate für Zufallsmuster etwa um den Faktor 6,7. | Entscheid E-08: Wert 5 bleiben lassen (= ≤ 4), Kommentar korrigieren. `hammingDistance` je Marker an den Hauptthread geben. Erhöhung auf 6 nur mit Nachweis über den Fixture-Satz. |
| W-02 | Hoch | Nur eine Auflösung, keine Skalierung; der Hauptthread müsste das volle RGBA-Bild übergeben (48 MP = 192 MB) → Speicherabsturz auf dem iPhone (R-05), Hauptthread blockiert (NFR-05). Die volle Auflösung erkennt zudem schlechter: Das adaptive Schwellwertfenster von js-aruco2 ist fest 2 px gross (X-3). | Worker erhält die **Datei** (Blob), dekodiert mit `createImageBitmap(blob, { imageOrientation: 'from-image' })`, skaliert über `OffscreenCanvas` auf die Stufen gemäss 3.10 und erkennt je Stufe. Bitmaps danach mit `close()` freigeben. |
| W-03 | Mittel | Kein Fortschritt, kein Abbruch, keine Fehlercodes. | Protokoll gemäss 3.10 (progress/result/error). Abbruch = `worker.terminate()` im Hauptthread; pro Scan einen neuen Worker erzeugen (gibt den Speicher frei, NFR-10). |
| W-04 | – | Laden ist korrekt: `importScripts('../vendor/…')` wird relativ zur **Worker-URL** aufgelöst (`js/scan-worker.js` → `/vendor/…`, auch unter `/wochentisch/`). Im klassischen Worker ist das oberste `this` der `WorkerGlobalScope`, daher funktionieren `this.CV = CV` (cv.js) und `var CV = this.CV \|\| require(…)` (aruco.js) ohne `require`. | Muss so bleiben: Worker **ohne** `{ type: 'module' }` erzeugen (Modul-Worker haben kein `importScripts`, `this` ist dort `undefined`). Reihenfolge cv.js vor aruco.js zwingend, sonst `ReferenceError: require`. Erzeugung: `new Worker(new URL('./scan-worker.js', import.meta.url))`. |

#### `js/print.js`

| ID | Schwere | Befund | Korrektur |
|---|---|---|---|
| P-01 | Hoch | Seiten tragen `.land`/`.port`, aber es fehlt jede `@page`-Steuerung. Ein gemeinsamer Auftrag mit beiden Ausrichtungen ist auf iOS nicht zuverlässig druckbar. | Jede Druckfunktion liefert `{ orientation, pages }`; `ui/print-run.js` setzt pro Auftrag genau eine `@page { size: A4 landscape|portrait; margin: 0 }` (3.9). |
| P-02 | Hoch | Farbstreifen und Kärtchen-Hintergründe sind CSS-`background`; Browser lassen Hintergründe beim Drucken standardmässig weg → Kategoriefarben fehlen. | In `css/print.css`: `.pg, .pg * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }`. Marker sind SVG-`fill` und nicht betroffen. |
| P-03 | Mittel | 100-mm-Kontrolllinie (NFR-20) fehlt auf allen Seiten. | `controlLine(orientation)` auf jeder Seite (Position aus `layout.CONTROL`), Text «100 mm – zum Prüfen der Druckgrösse». |
| P-04 | Mittel | Geometrie hart codiert (siehe L-03). | Nur noch Werte aus `layout.js`. |
| P-05 | Mittel | Namensanpassung fehlt (US-17 AK4, NFR-23): Lange Namen laufen über. | `nameFit(name)` → Klasse `n1` (8 pt, ≤ 14 Zeichen), `n2` (7 pt, ≤ 24), `n3` (6 pt, sonst; max. 3 Zeilen). CSS `overflow-wrap: anywhere; hyphens: auto; lang="de-CH"`. Druck-Test: 30-Zeichen-Name passt ohne Überlauf (`scrollHeight ≤ clientHeight`). |
| P-06 | Mittel | Wochenübersicht ohne Schriftgrössenregel (US-19 AK2). | `overviewFontPt(maxEntriesPerField)` → 9 pt bis 4 Einträge, dann linear bis min. 7 pt; Seite bleibt einseitig (Test mit 8 Einträgen). |
| P-07 | Niedrig | `cardPages([])` erzeugt eine leere Seite. | UI sperrt «Drucken» bei 0 Kärtchen; Funktion gibt `[]` zurück. |
| P-08 | Niedrig | `print.js` importiert Kategorien aus `store.js`. | Kategorien nach `categories.js`. |
| P-09 | Niedrig | `cardHtml` ist privat, wird aber für Fixtures und Vorschau gebraucht. | Exportieren: `cardHtml(item, x, y)`. |

Geprüft: Nutzertexte werden mit `esc()` escaped (Namen, Kategorien, Titel); Farbwerte stammen aus Konstanten; Kartenmasse 29 × 14, Streifen 1,6, Marker 10 mm mit 1 mm weisser Ruhezone, Name/Nr. überlappen nicht (Name y 2,2–10,8, Nr. 10,9–13,5).

#### `js/store.js`

| ID | Schwere | Befund | Korrektur |
|---|---|---|---|
| S-01 | **Kritisch** | `normalize()` macht aus jeder Eingabe einen gültigen Zustand: `{"hallo":1}` → leere Daten, `schema: 99` → still Version 1 (X-8). Ein Import einer fremden Datei würde nach Bestätigung **alle Daten löschen**; neuere Daten würden verstümmelt. Es gibt keine App-Kennung und keine Zählung bereinigter Einträge (US-30 AK2–AK4). | Neues `model.parseImport(text)` gemäss 4.3: App-Kennung/`dishes`-Prüfung, Schema-Prüfung (neuer → `newer`), Migration, `normalize()` liefert `{ state, cleaned }`. |
| S-02 | **Kritisch** | `load()`: Bei beschädigten Daten startet die App mit Beispieldaten, und das nächste `save()` überschreibt die Rohdaten → endgültiger Verlust (US-32 AK3 verlangt nur «kein Absturz» und eine Meldung). Daten einer **neueren** Schema-Version (z. B. nach einem Update-Rollback) werden beim Laden herabgestuft und überschrieben. | `persist.loadState()` gemäss 3.7: Rohdaten bei Beschädigung unter `wochentisch:corrupt` sichern (falls Platz), `status: 'corrupt'` → Meldung «Gespeicherte Daten waren beschädigt». Bei `schema > SCHEMA`: Status `newer`, App zeigt nur einen Hinweis «Bitte App aktualisieren» und speichert **nicht**. |
| S-03 | Hoch | `normalize()` übernimmt ungültige Wochenschlüssel (`2026-13-99`) und Nicht-Montage, dedupliziert `blanks` nicht (`[36,36]`), akzeptiert Zeiten `25:00`/`99:99` und `duration: 45.7`, prüft IDs nicht (`<img src=x>` als ID gelangt in `data-`Attribute), prüft Template-IDs nicht auf Eindeutigkeit (X-8). | Regeln gemäss 4.2 umsetzen; jede Verwerfung zählt in `cleaned` (Zählregel 4.3). Ungültige IDs bekommen eine neue ID, Referenzen werden umgeschrieben. |
| S-04 | Hoch | O-03 nicht umgesetzt: `nextFreeCard` vergibt die Nummer eines gerade gelöschten Gerichts sofort wieder → ein altes Kärtchen wird beim Scan als neues Gericht gelesen (R-09). | `retired` gemäss E-03: `deleteDish`, `assignCard` (bisherige Nummer) und `releaseBlank` hängen die Nummer an `retired` an. `nextFreeCard`: kleinste Nummer, die weder Gericht noch `blanks` noch `retired` ist; sonst älteste aus `retired` (entfernen). `reserveBlanks` nutzt dieselbe Regel. |
| S-05 | Hoch | O-08: `usageCount` zählt nur Vorkommen in Wochen. | `usage(s, id) → { fields, templates }`: `fields` = Anzahl (Woche, Feld)-Paare mit dem Gericht, `templates` = Anzahl Vorlagen mit dem Gericht (F3: «1 Feld», «1 Vorlage»). |
| S-06 | Mittel | `addDish`: kein Schutz vor leerem Namen und Duplikaten (US-04 AK4); `slice(0, 80)` kann ein Surrogatpaar zerschneiden; bei belegter `card` stiller Rückfall auf «ohne Nr.». | `createDish()` gemäss 3.2 mit Rückgabe `{ dish } | { error: 'empty' | 'duplicate', existing }`; Kürzen nach Codepoints (`Array.from(name).slice(0, 80).join('')`). |
| S-07 | Mittel | `week()` legt beim **Lesen** leere Wochen an → jede angesehene Woche wird gespeichert. | Lesen über `getSlots()` (ohne Seiteneffekt). Leere Wochen beim Speichern entfernen (`pruneEmptyWeeks`). |
| S-08 | Mittel | `save()` verschluckt die Ursache. | `persist.saveState()` → `{ ok:false, reason:'quota'|'unavailable' }`; UI zeigt «Speichern nicht möglich – bitte Daten exportieren» (NFR-25), Zustand bleibt im Speicher, nächster Commit versucht es erneut. |
| S-09 | Niedrig | Speicherschlüssel `wochentisch.v1` und `schema` versionieren doppelt. | Fester Schlüssel `wochentisch:data`; Version nur im Feld `schema`. Da noch nichts ausgeliefert ist, gibt es keine Migration von `wochentisch.v1`. |
| S-10 | Niedrig | `assignCard` stürzt bei unbekannter `dishId` ab. | Prüfen und `false` zurückgeben. |
| S-11 | Niedrig | UI-Farben (`CATEGORIES`) im Datenmodul. | Nach `categories.js`; Kontrast der Textfarbe auf `tint` prüft das Design (NFR-15). |

Geprüft: Beispieldaten = 36 Gerichte, Nummern 0–35 in der Reihenfolge von §5.1 (0 Spaghetti Bolognese … 32 Resteessen); «Beispielwoche» mit 26 Einträgen und **23 verschiedenen** Gerichten (F4: 46 Kärtchen). `setWeekSlots` (replace/merge) und `deleteDish` (entfernt aus Wochen und Vorlagen, US-15 AK3) sind korrekt.

### 2.4 Antworten auf die Prüffragen

- **Homographie/Mapping**: Mathematik korrekt (X-4, ≤ 0,25 mm). Fehlerhaft sind der Bezugspunkt (G-01), der ID-Filter (G-02) und die fehlenden Plausibilitätsprüfungen (G-03).
- **ICS**: RFC 5545 bei Faltung, Escape, CRLF, VTIMEZONE und UID korrekt. Zu korrigieren: Validierung (I-01), DST-Unabhängigkeit vom Gerät (I-02), SEQUENCE (I-03), Wochenjahr im Dateinamen (D-02).
- **Datenmodell**: Kritische Lücken bei Import und Laden (S-01, S-02); Schema-Version ohne Migration und ohne Ablehnung neuerer Daten.
- **Marker-Bitreihenfolge**: stimmt (X-2); `corners[0]` ist die gedruckte linke obere Ecke. Das nutzt G-01.
- **Druckmasse**: Rechnerisch passen 29 mm in 30,71 mm, praktisch nicht (0,1 mm Luft) → E-06. Keine Überlappung mit den Eckmarkern.
- **Worker-Laden**: Pfade und `this`-Bindung korrekt für einen klassischen Worker; ein Modul-Worker ist ausgeschlossen (W-04).

---

## 3 Modulstruktur

### 3.1 Verzeichnisbaum (Ziel)

```
/                         (= GitHub-Pages-Wurzel, nur App-Dateien werden ausgeliefert)
├─ index.html             App-Hülle, CSP, Manifest-Link, Skript-Reihenfolge
├─ manifest.webmanifest
├─ sw.js                  Service Worker (klassisch), VERSION, Precache-Liste
├─ LICENSE                MIT
├─ css/
│  ├─ app.css             Bildschirm
│  └─ print.css           Druckseiten (.pg), @media print
├─ icons/                 apple-touch-icon-180.png, icon-192.png, icon-512.png, icon-maskable-512.png
├─ js/
│  ├─ app.js              Start, Router, Render-Schleife            [UI]
│  ├─ platform.js         Plattform-Adapter                         [UI/Plattform]
│  ├─ clock.js            today()                                   [UI]
│  ├─ version.js          VERSION (muss mit sw.js übereinstimmen)   [rein]
│  ├─ layout.js  geometry.js  dates.js  ics.js                      [rein]
│  ├─ model.js  store.js  persist.js  scan-logic.js                 [rein]
│  ├─ categories.js  texts.js  html.js  markers.js  print.js        [rein]
│  ├─ scan-worker.js      klassischer Worker
│  └─ ui/
│     ├─ state.js         Laufzeitzustand, commit(), Undo
│     ├─ router.js
│     ├─ dialogs.js  toast.js  dnd.js  overlay.js
│     ├─ scan-client.js   Worker-Steuerung
│     ├─ print-run.js     Druckauftrag ausführen
│     └─ views/ week.js dishes.js templates.js scan.js print.js settings.js privacy.js
├─ vendor/js-aruco2/      unverändert
├─ tests/                 (nicht ausgeliefert)
│  ├─ unit/*.test.mjs
│  ├─ e2e/*.e2e.mjs  e2e/helpers.mjs  e2e/server.mjs
│  ├─ tools/make-fixtures.mjs  tools/scenes.json
│  └─ fixtures/*.jpg *.truth.json *.json kein-bild.txt
├─ docs/                  (nicht ausgeliefert)
├─ package.json           {"type":"module","private":true,"scripts":{...}} – keine dependencies
└─ .github/workflows/test.yml pages.yml
```

### 3.2 Reine Logik – öffentliche API

Alle Funktionen sind synchron und ohne DOM. «Mutiert `s`» heisst: Sie ändern das übergebene Zustandsobjekt; das Speichern übernimmt `ui/state.commit()`.

**`layout.js`** – einzige Quelle der Druck- und Erkennungsgeometrie

```js
export const DAYS, DAYS_SHORT, MEALS;            // wie bisher
export const CARD_ID_MAX = 239, VALID_ID_MAX = 243, CORNER_IDS = [240, 241, 242, 243];
export const MARKER = { quiet: 0.1, border: 0.1, bits: 6 };  // Anteile der Markerkante
export const RASTER = { w: 297, h: 210, marker: 16, corners: [...],
  labelX: 31, gridX: 41, gridRight: 266, headTop: 31, rowTop: [38, 111], rowH: 71, gap: 1.5,
  rowSplit: 110, tol: 4, title: {x,y,w,h}, weekField: {x,y,w,h}, legend: {x: 31, y: 186, w: 235, h: 8},
  colW /* abgeleitet */ };
export const CARD = { w: 29, h: 14, band: 1.6, marker: 10, markerX: 0.7, markerY: 2.3,
  name: { x: 11.4, y: 2.2, w: 17, h: 8.6 }, no: { x: 11.4, y: 10.9, w: 16.8, h: 2.6 },
  line: { x: 11.6, y: 9.4, w: 16.4 } };
export const CARD_MARKER_CENTER, CARD_CENTER_FROM_MARKER, MARKER_BLACK; // abgeleitet
export const SHEET = { w: 210, h: 297, margin: 10, head: 12, cols: 6, rows /* 18 */ };
export const CONTROL = { land: { x: 41, y: 201 }, port: { x: 18, y: 281 }, len: 100 };
export function cellAt(x, y, tol = RASTER.tol)  // → { day: 0..6, meal: 'M'|'A' } | null
export function slotKey(day, meal)               // → '0M'
```

**`geometry.js`**

```js
export function solve(A, b)              // → number[] | null
export function homography(src, dst)     // 4 Punktpaare → H (9 Zahlen) | null
export function invert(H)                // → H⁻¹ | null
export function project(H, p)            // → {x, y}
export function quadCenter(q)            // Diagonalenschnitt
export function quadSide(q)              // mittlere Kantenlänge
export function isConvexClockwise(pts)   // TL, TR, BR, BL im Bildkoordinatensystem (y nach unten)
export function markerFrame(H, corners, blackSize) // → { center, ex, ey, side } in mm
export function cardCenter(frame)        // → {x, y} in mm (G-01)
```

**`scan-logic.js`**

```js
export const SCAN_LEVELS = [1600, 2400, 1100]; // lange Bildseite in px; 1100 nur bei fehlender Ecke
export const DISPLAY_MAX = 1600;
export function mergeDetections(levels)
  // levels: [{ level, markers: [{ id, corners (Originalpixel), hammingDistance }] }]
  // → Marker[] ohne Doppelte (gleiche ID, Mittelpunkte näher als ½ Kante: kleinster hammingDistance, dann grösste Stufe)
export function locateGrid(markers)
  // → { ok: true, H, Hinv, cornerQuads } | { ok: false, code: 'no-grid'|'missing-corners'|'degenerate', missing: number[], cardsSeen: number }
export function mapCards(markers, H)
  // → { placed: [{ id, slot: '0M', mm, quad }], outside: [{ id, mm, quad }], rejected: [{ id, reason }] }
export function slotsFromPlaced(placed)  // → { '0M': [id…] } sortiert nach Höhe (E-05)
export function analyze(markers)         // locateGrid + mapCards + Fehler 'no-cards' (US-22 AK3)
export function buildReview(analysis, state)
  // → { slots: { '0M': [{ card, dishId|null, kind: 'known'|'blank'|'unknown'|'retired' }] },
  //     toResolve: number[] (eindeutig, US-24 AK4), outsideCount, total }
export function applyReview(state, review, resolutions, { weekIso, mode })
  // resolutions: { [card]: { type: 'name', name, cat } | { type: 'assign', dishId } | { type: 'new', name, cat } | { type: 'ignore' } }
  // mutiert state; → { added: number }  (Aufrufer hat vorher einen Snapshot erstellt)
export function errorMessage(analysisError) // → Text nach US-22 aus texts.js
```

**`model.js`**

```js
export const APP_ID = 'wochentisch', SCHEMA = 1, MAX_IMPORT_BYTES = 5 * 1024 * 1024;
export const MIGRATIONS = {};            // { [von]: raw => raw(von+1) }, leer in 1.0
export function emptyState()
export function sampleState()            // 36 Gerichte, Vorlage «Beispielwoche»
export function migrate(raw, migrations = MIGRATIONS)   // → raw auf SCHEMA | wirft bei Lücke
export function normalize(raw)           // → { state, cleaned }
export function parseImport(text)        // → { ok: true, state, cleaned, summary: { dishes, weeks, templates } }
                                         //  | { ok: false, code: 'unreadable'|'foreign'|'newer' }
export function serializeExport(state, { now, appVersion }) // → { filename, text }
```

**`store.js`** (Operationen, alle mutieren `s`)

```js
// Gerichte
export function dishById(s, id), dishByCard(s, card), findDishByName(s, name)
export function createDish(s, { name, cat, card })  // → { dish } | { error: 'empty'|'duplicate', existing }
export function renameDish(s, id, name)             // → { ok: true } | { error, existing }
export function setDishCategory(s, id, cat)
export function deleteDish(s, id)                   // Nummer → retired; aus Wochen + Vorlagen entfernen
export function usage(s, id)                        // → { fields, templates }
export function nextFreeCard(s)                     // E-03
export function assignCard(s, dishId, card)         // bisherige Nummer → retired
export function reserveBlanks(s, n)                 // → number[]
export function releaseBlank(s, card)               // → retired
export function nameBlank(s, card, { name, cat })   // → { dish } | { error }
export function sortedDishes(s)                     // Kategorie-Reihenfolge, dann Intl.Collator('de-CH')
export function searchDishes(s, query)              // Teilstring, case-insensitive, Umlaute exakt
// Wochen
export function getSlots(s, iso)                    // nur lesen, liefert {} für unbekannte Woche
export function isWeekEmpty(s, iso)
export function addToSlot(s, iso, key, dishId)
export function removeFromSlot(s, iso, key, index)
export function moveInSlot(s, iso, key, from, to)
export function moveBetweenSlots(s, iso, fromKey, fromIndex, toKey, toIndex)
export function clearWeek(s, iso)
export function setWeekSlots(s, iso, slots, mode)   // mode: 'replace' | 'append'
export function copyWeek(s, fromIso, toIso, mode)
export function pruneEmptyWeeks(s)
// Vorlagen
export function saveTemplate(s, name, slots, { overwrite = false } = {}) // → { template } | { error: 'empty'|'exists' }
export function renameTemplate(s, id, name, { overwrite })
export function deleteTemplate(s, id)
export function applyTemplate(s, templateId, iso, mode)   // gelöschte Gerichte sind schon entfernt (US-10 AK4)
export function filledFieldCount(slots)
// Einstellungen
export function validateSettings(input)   // → { ok: true, value } | { ok: false, errors: { field: text } }
export function updateSettings(s, input)  // nur gültige Werte
export const clone = (o) => structuredClone(o);
```

**`persist.js`** (Speicher wird übergeben, daher in Node mit Fake-Storage testbar)

```js
export const KEYS = { data: 'wochentisch:data', ui: 'wochentisch:ui', corrupt: 'wochentisch:corrupt' };
export function loadState(storage)        // → { state, status: 'ok'|'fresh'|'corrupt'|'newer' }
export function saveState(storage, state) // → { ok: true } | { ok: false, reason: 'quota'|'unavailable' }
export function loadUi(storage), saveUi(storage, ui)
export function resetAll(storage)         // löscht alle Schlüssel mit Präfix 'wochentisch:'
```

**`dates.js`**: `pad, isoDate, parseIso, isValidIsoDate, isWeekKey, mondayOf, addDays, addWeeks(iso, n), isoWeek, isoWeekYear, weekLabel, dayLabel, dayTitle`.

**`ics.js`**: `escapeText, fold, buildIcs(weekIso, slotNames, settings, now) → { text, count }, icsFileName(weekIso)`.

**`categories.js`**: `CATEGORIES` (key, label, color, tint, symbol), `cat(key)`.

**`html.js`**: `esc(s)`, `html` (Tagged Template: alle `${}` werden escaped, ausser `raw(...)`, verschachtelte `html`-Ergebnisse und Arrays davon), `raw(s)` (nur für vertrauenswürdige, intern erzeugte Strings wie Marker-SVG).

**`texts.js`**: alle sichtbaren Texte als Objekt `T` (NFR-32), Hilfen `plural(n, 'Feld', 'Feldern')`, `cornerList(ids)` («oben links und oben rechts»).

**`markers.js`**: `markerSvg(id, size)`.

**`print.js`**

```js
export function rasterPage()                      // → string (eine Seite)
export function cardHtml(item, x, y)              // item: { card, name, cat } | { card, blank: true }
export function cardPages(items)                  // → string[]
export function weekOverviewPage(title, columns)  // → string
export function nameFit(name)                     // → 'n1'|'n2'|'n3'
export function overviewFontPt(maxPerField)       // → 9…7
export function controlLine(orientation)
export function printJob(kind, data)              // → { orientation: 'landscape'|'portrait', pages: string[], count? }
// kind: 'raster' | 'cards' | 'overview'
```

### 3.3 UI-Module (Browser)

| Datei | Verantwortung | API |
|---|---|---|
| `app.js` | Start: `persist.loadState`, Statusmeldung (corrupt/newer), Router, Service Worker registrieren, `storage`-Ereignis anderer Tabs, Willkommens- und Installationshinweis | `boot()` |
| `ui/state.js` | Laufzeitzustand `{ state, ui }`, `commit()`, Undo, Render-Auslösung | `getApp()`, `commit(mutator, { undoLabel, undoMs })`, `undo()`, `onChange(fn)` |
| `ui/router.js` | Hash-Routen | `currentRoute()`, `navigate(path)`, `onRoute(fn)` |
| `ui/views/*.js` | je Ansicht `render(app) → html` und `actions` (Map `data-action` → Handler) | `{ render, actions, afterRender? }` |
| `ui/dialogs.js` | `<dialog>`-Verwaltung | `openDialog({ title, body, actions, onAction }) → Promise<string>`, `confirmDialog(text, { ok, cancel, danger })` |
| `ui/toast.js` | Meldungen mit optionaler Aktion | `toast(text, { action, onAction, ms })` |
| `ui/dnd.js` | Ziehen per Pointer Events (Touch) innerhalb/zwischen Feldern | `enableDrag(root, onDrop)` |
| `ui/scan-client.js` | Worker starten, Fortschritt, Abbruch | `scanFile(file, { onProgress, signal }) → Promise<{ width, height, levels, display }>` |
| `ui/overlay.js` | Canvas-Overlay | `drawOverlay(canvas, display, analysis, labels)` |
| `ui/print-run.js` | Druckbereich füllen, `@page` setzen, drucken, aufräumen | `runPrint(job)` |
| `platform.js` | siehe 3.12 | `platform` |
| `clock.js` | heutiges Datum | `today() → Date` |

### 3.4 Routing

Hash-Routen, damit GitHub Pages keine Server-Umleitung braucht und der Service Worker immer `index.html` ausliefert:

| Route | Ansicht | Navigationseintrag (4.8) |
|---|---|---|
| `#/woche` (Vorgabe, auch leerer Hash) | Woche | «Woche» |
| `#/gerichte` | Gerichteliste | «Gerichte» |
| `#/vorlagen` | Vorlagen verwalten (aus Wochenmenü) | – |
| `#/foto` | Foto-Import (Auswahl, Fortschritt, Prüfansicht, Fehler als Zustände) | «Foto» |
| `#/drucken`, `#/drucken/raster`, `#/drucken/kaertchen`, `#/drucken/uebersicht` | Auswahl bzw. Vorschau | «Drucken» |
| `#/einstellungen`, `#/einstellungen/datenschutz` | Einstellungen, Datenschutz | «Einstellungen» |

- Die angezeigte Woche ist **nicht** Teil der Route (US-02 AK4); sie liegt in `ui.weekIso` und wird beim Start auf `mondayOf(today())` gesetzt.
- Navigation als `<nav aria-label="Hauptbereiche">` mit `<a href="#/…">` und `aria-current="page"` (Rolle `link`, Namen gemäss 4.8).
- Dialoge sind keine Routen. Beim Routenwechsel werden offene Dialoge geschlossen; ein laufender Scan wird abgebrochen (`signal`).
- Unbekannte Route → `#/woche` (mit `history.replaceState`).

### 3.5 Zustand und Rendering

- **Zwei Zustandsteile**: `app.state` (persistiert, Schema 4.1) und `app.ui` (flüchtig: `weekIso`, `route`, `scan`-Sitzung, `lastUndo`, `saveFailed`).
- **Änderungen nur über `commit(mutator, opts)`**: (1) bei `undoLabel` Snapshot `structuredClone(state)`; (2) `mutator(state)`; (3) `pruneEmptyWeeks`; (4) `saveState` → bei Fehler `ui.saveFailed = true` und Meldung (NFR-25); (5) `render()`; (6) bei `undoLabel` Toast mit «Rückgängig» (`undoMs` 5000, beim Foto-Import 10000). `lastUndo` bleibt bis zum nächsten `commit` erhalten und ist im Wochenmenü erreichbar (US-26 AK1).
- **Rendering**: `render()` erzeugt mit `html` den Inhalt von `<main>` der aktiven Ansicht vollständig neu (14 Felder bzw. ≤ 240 Gerichte sind billig, NFR-06). Kopf und Navigation bleiben stehen. Vor dem Ersetzen merkt sich `render()` das fokussierte Element über `data-focus-key` und setzt den Fokus danach wieder (sonst springt VoiceOver an den Anfang). Mehrere `commit` in einem Ereignis werden über `queueMicrotask` zu einem Rendering zusammengefasst.
- **Event-Delegation**: Je ein `click`-, `input`-, `change`- und `submit`-Listener auf `document`. Elemente tragen `data-action="add-dish"` und Parameter `data-slot="0M"`, `data-index="1"`, `data-id="…"`. Die Ansicht schlägt den Handler in ihrem `actions`-Objekt nach. Keine Inline-Handler (CSP).
- **Keine IDs aus Nutzerdaten im HTML ohne Escape**; IDs sind zusätzlich durch das Muster in 4.2 eingeschränkt.

### 3.6 Dialoge

- Ausschliesslich `<dialog>` mit `showModal()`; ein Container `<div id="dialogs">`.
- Titel als `<h2 id=…>`, Dialog mit `aria-labelledby` (Rolle `dialog`, Name = Titel, 4.8).
- Escape schliesst (natives `cancel`-Ereignis → Ergebnis `'cancel'`); Fokus beim Öffnen auf das erste Eingabefeld bzw. die sichere Aktion, beim Schliessen zurück auf das auslösende Element.
- Gestapelte Dialoge sind erlaubt (z. B. Auswahldialog → «neu anlegen»); maximal zwei Ebenen.
- Zerstörende Aktionen («Leeren», «Löschen», «Endgültig löschen», «Importieren») sind als `danger` gekennzeichnet; die Vorgabe-Schaltfläche ist «Abbrechen».
- Hintergrund-Scroll ist gesperrt, solange ein Dialog offen ist (iOS: `overflow: hidden` auf `html`).

### 3.7 Persistenz

| Schlüssel | Inhalt | Export | Zurücksetzen |
|---|---|---|---|
| `wochentisch:data` | Zustand gemäss 4.1 | ja | ja |
| `wochentisch:ui` | `{ welcomeDone, installHintUntil, persistRequested, lastExportAt }` | nein | ja (Willkommen erscheint wieder, F11) |
| `wochentisch:corrupt` | Rohtext beschädigter Daten (nur der letzte) | nein | ja |

`loadState(storage)`:
1. `getItem` wirft (Speicher gesperrt) → Beispieldaten, `status: 'ok'`, `ui.saveFailed = true`.
2. Kein Eintrag → `sampleState()`, `status: 'fresh'`.
3. `JSON.parse` scheitert oder kein Objekt → Rohtext nach `wochentisch:corrupt` kopieren (Fehler ignorieren), Beispieldaten, `status: 'corrupt'`.
4. `schema > SCHEMA` → `status: 'newer'`; App zeigt eine Sperrseite «Diese Daten stammen aus einer neueren App-Version. Bitte App aktualisieren.» mit «Daten exportieren» (Rohtext) und speichert nicht.
5. Sonst `migrate` → `normalize`; ist `cleaned > 0`, Meldung «n Einträge bereinigt».

`saveState`: `setItem` in `try`; `QuotaExceededError` (Name oder Code 22) → `quota`, alles andere → `unavailable`. Vor dem Speichern wird nichts gelöscht (kein «erst entfernen, dann schreiben»).

Weitere Regeln:
- `navigator.storage?.persist?.()` einmal nach dem ersten erfolgreichen `commit` aufrufen und das Ergebnis in `wochentisch:ui` merken (R-01); Fehler ignorieren.
- `window.addEventListener('storage', …)`: Ändert ein anderer Tab `wochentisch:data`, wird neu geladen und gerendert; ein offener Dialog wird geschlossen, eine laufende Prüfansicht bleibt bestehen.
- Speicherbedarf (X-9): Worst Case NFR-27 ca. 1,1 MB.

### 3.8 Service Worker

- Datei `sw.js` im Wurzelverzeichnis (Scope = App-Ordner), klassisches Skript, registriert mit `navigator.serviceWorker.register('./sw.js')` nur bei `'serviceWorker' in navigator` und sicherem Kontext.
- Kopf von `sw.js`:
  ```js
  const VERSION = '1.0.0';      // SemVer, gleich wie js/version.js (Unit-Test)
  const BUILD = 'dev';          // wird beim Pages-Deploy durch den Commit-Hash ersetzt
  const CACHE = `wochentisch-${VERSION}-${BUILD}`;
  const PRECACHE = ['./', './index.html', './manifest.webmanifest', './css/app.css', './css/print.css',
    './js/app.js', /* … jede Datei unter js/ und js/ui/ … */, './js/scan-worker.js',
    './vendor/js-aruco2/cv.js', './vendor/js-aruco2/aruco.js', './icons/…'];
  ```
  Ein Unit-Test vergleicht `PRECACHE` mit allen Dateien unter `js/`, `css/`, `vendor/js-aruco2/*.js`, `icons/` (NFR-11).
- **install**: `cache.addAll(PRECACHE.map(u => new Request(u, { cache: 'reload' })))` (umgeht den HTTP-Cache von GitHub Pages, max-age 600). Kein automatisches `skipWaiting()`.
- **activate**: alle Caches mit Präfix `wochentisch-` ausser `CACHE` löschen; `clients.claim()`.
- **fetch**: nur `GET` und gleiche Origin; Navigationen → `index.html` aus dem Cache (`ignoreSearch: true`); sonst Cache-first (`caches.match(req, { ignoreSearch: true })`), Fallback Netz. Fremde Origins werden nicht behandelt (es gibt keine).
- **Update-Hinweis** (US-34 AK2, NFR-12): `app.js` prüft `registration.waiting` beim Start und reagiert auf `updatefound` → `installing.state === 'installed'` und `navigator.serviceWorker.controller` → Banner «Neue Version verfügbar – neu laden». Klick sendet `{ type: 'SKIP_WAITING' }`; nach `controllerchange` genau ein `location.reload()`. Vorher `commit`-Warteschlange leeren (alles ist bereits gespeichert). `registration.update()` bei `visibilitychange` → sichtbar, höchstens einmal pro Stunde.
- Datenformat und Service Worker sind entkoppelt: Ein Update ändert nie Daten, ausser über die Migration beim nächsten Laden.

### 3.9 Druck

- **Vorschau** in der App: Seiten in einem Container, per CSS skaliert (`transform: scale(...)`) mit Hinweis «Beim Drucken „Tatsächliche Grösse“ bzw. 100 % wählen» (R-02).
- **Druckbereich**: `<div id="print-root" hidden>` als direktes Kind von `<body>`. `css/print.css`:
  ```css
  @media print {
    body > :not(#print-root) { display: none !important; }
    #print-root { display: block !important; }
    .pg { break-after: page; } .pg:last-child { break-after: auto; }
  }
  .pg, .pg * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pg { position: relative; overflow: hidden; } .pg.land { width: 297mm; height: 210mm; } .pg.port { width: 210mm; height: 297mm; }
  ```
- **`@page` pro Auftrag** (`ui/print-run.js`): Ein konstruiertes Stylesheet `const pageSheet = new CSSStyleSheet()`; vor dem Druck `pageSheet.replaceSync('@page { size: A4 ' + job.orientation + '; margin: 0 }')` und `document.adoptedStyleSheets = [...andere, pageSheet]`. Danach `#print-root` füllen, zwei `requestAnimationFrame` warten, `platform.print()`. Bei `afterprint` den Bereich leeren. Ein Auftrag mischt nie Ausrichtungen: Raster und Wochenübersicht quer, Kärtchenbögen hoch (leere Kärtchen gemeinsam mit Gerichte-Kärtchen, US-18 AK5).
- Seitenränder 0, alle Positionen absolut in mm ab Papierrand; nichts liegt näher als 5 mm am Rand (Prüfung im Unit-Test über die Layout-Konstanten).
- Safari: Unterstützung von `@page size` und die Skalierung im iOS-Druckdialog bei der manuellen Abnahme prüfen (R-02). Die Homographie verträgt eine gleichmässige Skalierung des Rasters; die Kontrolllinie macht Skalierung sichtbar.
- Test (F4): `page.emulateMedia({ media: 'print' })`, `page.pdf({ preferCSSPageSize: true })`, Seitenzahl/-grösse aus dem PDF, Positionen per `getBoundingClientRect()` / 3,7795.

### 3.10 Scan-Pipeline

```mermaid
sequenceDiagram
  participant U as Nutzer
  participant V as views/scan.js
  participant C as scan-client.js
  participant W as scan-worker.js
  participant L as scan-logic.js
  U->>V: Datei gewählt (input type=file)
  V->>V: Typprüfung (image/* oder .heic/.heif), sonst «Diese Datei ist kein Bild»
  V->>C: scanFile(file, {onProgress, signal})
  C->>W: new Worker(...) · postMessage({type:'scan', job, file, levels, displayMax})
  W-->>C: progress 'prepare'
  W->>W: createImageBitmap(file, {imageOrientation:'from-image'})
  loop Stufe 1600, 2400 (1100 nur bei fehlender Ecke)
    W->>W: OffscreenCanvas skalieren · getImageData · detector.detect
    W-->>C: progress 'detect' (Stufe)
  end
  W-->>C: result {width, height, levels[], display: ImageBitmap (transferiert)}
  C->>W: terminate()
  C-->>V: Ergebnis
  V->>L: mergeDetections → analyze → buildReview
  V-->>U: Prüfansicht mit Overlay oder Fehlermeldung (role=alert)
```

**1. Bild laden.** `<input type="file" accept="image/*">`. «Foto aufnehmen» mit `capture="environment"`, «Aus Fotos wählen» ohne `capture`. Grössenlimit 80 MB. Erkennt der Worker die Datei nicht (`decode`), versucht der Hauptthread `createImageBitmap(file, { imageOrientation: 'from-image' })` und übergibt das Bitmap (transferiert). Scheitert auch das: «Diese Datei ist kein Bild».
EXIF: `from-image` dreht korrekt (X-10). Hinweis: Die Markererkennung ist drehinvariant; die EXIF-Ausrichtung ist für das Overlay und die Hoch/Quer-Anzeige wichtig. Gespiegelte Orientierungen (2, 4, 5, 7) würden die Erkennung verhindern; sie kommen bei der Rückkamera nicht vor.

**2. Skalierungsstufen** (Konstante `SCAN_LEVELS`, lange Bildseite, nie hochskalieren):
- 1600 px: schnell, findet meist alles (X-3).
- 2400 px: kleine oder unscharfe Kärtchen-Marker (X-3 «schwer»: erst hier 12/12).
- 1100 px: nur wenn nach 1600 + 2400 eine Ecke fehlt (grosse, unscharfe Eckmarker; adaptiver Schwellwert von js-aruco2 hat ein festes 2-px-Fenster).
- Keine Stufe über 2400 px: Die volle Auflösung erkannte im Test schlechter und ist 2–3× langsamer (X-3). R-04 («nicht unter 3000 px») ist damit durch Messung ersetzt. Ändert der Fixture-Satz das Bild, wird nur `SCAN_LEVELS` angepasst.
- js-aruco2-Parameter bleiben unverändert (`findCandidates` minSize = 1 % der Bildbreite, warpSize 49 → 6 px je Bitzelle).

**3. Worker-Protokoll** (`job` = fortlaufende Nummer):

| Richtung | Nachricht |
|---|---|
| → W | `{ type: 'scan', job, file?: Blob, bitmap?: ImageBitmap, levels: [1600, 2400, 1100], displayMax: 1600 }` |
| ← W | `{ type: 'progress', job, phase: 'prepare' \| 'detect' \| 'analyze', level? }` |
| ← W | `{ type: 'result', job, width, height, levels: [{ level, scale, markers: [{ id, corners: [{x,y}×4], hammingDistance }] }], display: ImageBitmap }` – Ecken bereits in Originalpixeln (`/scale`), `display` = Bild mit max. 1600 px (transferiert) |
| ← W | `{ type: 'error', job, code: 'decode' \| 'internal', message }` |

Der Worker verwirft IDs > 243 sofort. Er gibt alle Zwischen-Bitmaps mit `close()` frei. Der Hauptthread beendet den Worker nach jedem Ergebnis, Fehler oder Abbruch (`signal` → `terminate()`). «Abbrechen» ändert keine Daten (US-21 AK2).

**4. Zusammenführen und Auswerten** (Hauptthread, `scan-logic.js`, < 5 ms):
1. `mergeDetections`: gleiche ID und Mittelpunktabstand < ½ Markerkante → ein Marker (kleinster `hammingDistance`, dann höhere Stufe). Gleiche ID an verschiedenen Orten bleibt mehrfach (Kopien, US-17 AK2).
2. `locateGrid`: Ecken 240–243 vorhanden? Fehlen alle: `no-grid` (+ `cardsSeen`); fehlen 1–3: `missing-corners` mit Liste (E-01). Plausibilität gemäss G-03 → sonst `degenerate`. `H` aus den 4 Eck-Mittelpunkten (`quadCenter`) auf `RASTER.corners`.
3. `mapCards`: je Kärtchen-Marker `markerFrame` → Kantenprüfung 8 mm ± 25 % → `cardCenter` (G-01) → `cellAt(…, tol 4)` → `placed` oder `outside`.
4. Keine `placed` → `no-cards` («Keine Kärtchen im Raster erkannt.»).
5. `buildReview`: Nummer → Gericht (`known`), reserviert (`blank`, US-24 AK1), in `retired` (`retired`: wie `unknown`, mit Zusatz «Nummer eines gelöschten Gerichts»), sonst `unknown` (US-24 AK2). `toResolve` enthält jede Nummer nur einmal (AK4).

**Fehlermeldungen** (US-22, Texte in `texts.js`, Container `role="alert"`, Buttons «Neues Foto» und «Abbrechen»):

| Code | Text |
|---|---|
| keine Bilddatei / `decode` | «Diese Datei ist kein Bild.» |
| `no-grid` | «Kein Wochenraster gefunden. Bitte das ganze Raster von oben fotografieren, gut beleuchtet.» + bei `cardsSeen > 0`: «Es wurden Kärtchen erkannt, aber kein Raster.» |
| `missing-corners` | «Ecke unten rechts nicht gefunden. Ganzes Blatt ins Bild nehmen und die Ecken nicht abdecken.» bzw. «Ecken oben links und oben rechts nicht gefunden. …» |
| `degenerate` | «Das Raster konnte nicht sauber ausgewertet werden. Bitte das Blatt flach hinlegen und neu fotografieren.» |
| `no-cards` | «Keine Kärtchen im Raster erkannt.» |

**5. Overlay** (`ui/overlay.js`): `<canvas>` in Grösse des `display`-Bitmaps (CSS skaliert auf Breite), gezeichnet werden: Eckmarker-Umrisse, Feldgrenzen (Rechtecke aus `layout` mit `Hinv` projiziert), jedes Kärtchen als projiziertes 29×14-mm-Rechteck (aus Kärtchen-Mittelpunkt und `ex`/`ey`), Beschriftung mit `fillText` (kein HTML, daher keine Injektion). Unbekannt: andere Farbe **und** Symbol «?» (US-23 AK1). Ausserhalb: grau gestrichelt. Das Canvas hat `role="img"` und `aria-label` mit der Zusammenfassung; die zugängliche Wahrheit ist die Liste der 14 Felder darunter.

**6. Übernehmen** (US-25/26): Snapshot → `applyReview` (Auflösungen zuerst: `nameBlank`, `assignCard`, `createDish` mit Nummer; dann `setWeekSlots(weekIso, slots, mode)`) → `commit` mit `undoLabel` «Plan übernommen: n Gerichte», `undoMs: 10000` → Wechsel zur Ziel-Woche. «Rückgängig» stellt den Snapshot vollständig wieder her (Woche, Gerichte, Nummern, `blanks`, `retired`).

**7. Datenschutz** (NFR-10): Bitmaps werden nach dem Schliessen der Prüfansicht mit `close()` freigegeben; das Canvas wird auf 0×0 gesetzt; nichts landet in localStorage, Cache oder IndexedDB.

### 3.11 Dateien teilen (iCal, Datenexport)

```js
// platform.shareOrDownload(file: File) → Promise<'shared' | 'downloaded' | 'cancelled'>
if (navigator.canShare?.({ files: [file] })) {
  try { await navigator.share({ files: [file], title: file.name }); return 'shared'; }
  catch (e) { if (e.name === 'AbortError') return 'cancelled'; /* sonst Download */ }
}
const url = URL.createObjectURL(file);
const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
document.body.append(a); a.click(); a.remove();
setTimeout(() => URL.revokeObjectURL(url), 60_000);
return 'downloaded';
```
- Aufruf direkt im Klick-Handler (Nutzeraktivierung); die Datei wird synchron erzeugt, kein `await` vor `share()`.
- iCal: `new File([text], icsFileName(iso), { type: 'text/calendar' })`. Export: `new File([text], filename, { type: 'application/json' })`.
- `cancelled` erzeugt keine Fehlermeldung. Nach dem Datenexport `lastExportAt` in `wochentisch:ui` setzen.

### 3.12 Plattform-Adapter (NFR-30)

`platform.js` ist die einzige Stelle mit `localStorage`, `navigator.share`, `window.print`, `navigator.storage`, `matchMedia('(display-mode: standalone)')` und dem Erzeugen von Datei-Inputs:

```js
export const platform = {
  storage,                              // { getItem, setItem, removeItem, keys() }
  shareOrDownload(file),                // 3.11
  pickFile({ accept, capture }),        // → Promise<File | null>
  print(),                              // window.print()
  requestPersist(),                     // navigator.storage.persist()
  isStandalone(), isIosSafari(),
};
```
Phase 2 (Capacitor) ersetzt nur dieses Modul (siehe 7.4).

### 3.13 Texte, Sprache, Zeit

- Alle sichtbaren Texte in `texts.js` (NFR-32); Unit-Test sucht im ganzen Repo nach U+00DF.
- Datum/Zeit nur über `dates.js` (eigene Monatskürzel, nicht `toLocaleDateString`, damit Node und Safari gleich formatieren); Sortierung mit `new Intl.Collator('de-CH', { sensitivity: 'base' })`.
- `clock.js`: `today()` liefert `new Date()`. Nur wenn `location.hostname` `localhost` oder `127.0.0.1` ist **und** `?today=YYYY-MM-DD` gültig ist, wird dieses Datum (12:00 lokal) verwendet – für manuelle Tests. Automatisierte Tests nutzen Playwright `page.clock` (6.2).

---

## 4 Datenmodell

### 4.1 Zustand (`wochentisch:data`) – Schema 1

```jsonc
{
  "app": "wochentisch",                        // const
  "schema": 1,                                 // integer ≥ 1
  "dishes": [                                  // 0..n, Reihenfolge = Anlage
    {
      "id": "d_k3j9x0a1b2",                    // ^[A-Za-z0-9_-]{1,40}$, eindeutig
      "name": "Spaghetti Bolognese",           // getrimmt, 1..80 Codepoints, keine Steuerzeichen
      "cat": "haupt",                          // enum: haupt | beilage | gemuese | kalt | spezial
      "card": 0                                // integer 0..239 | null («ohne Nr.»)
    }
  ],
  "weeks": {
    "2026-12-07": {                            // Schlüssel: gültiges ISO-Datum UND Montag
      "slots": { "0M": ["d_…", "d_…"] }        // Schlüssel ^[0-6][MA]$, Werte: nicht leere Liste existierender dish-IDs
    }                                          // leere Wochen werden nicht gespeichert
  },
  "templates": [
    { "id": "t_…", "name": "Beispielwoche", "slots": { "0M": ["d_…"] } }   // name 1..60, id eindeutig
  ],
  "blanks": [36, 37],                          // reservierte leere Kärtchen, eindeutig, aufsteigend
  "retired": [12],                             // stillgelegte Nummern, eindeutig, älteste zuerst (E-03)
  "settings": {
    "lunch": "12:00",                          // ^([01]\d|2[0-3]):[0-5]\d$
    "dinner": "18:30",
    "duration": 45,                            // integer 5..240
    "calName": "Wochentisch"                   // 1..40 Codepoints
  }
}
```

**Invarianten** (von `normalize` hergestellt, von allen `store`-Operationen erhalten, im Unit-Test nach jeder Operation geprüft):
1. Jede Nummer 0–239 steht höchstens einmal in der Vereinigung von `dishes[].card`, `blanks` und `retired`.
2. Alle IDs in `weeks[*].slots` und `templates[*].slots` existieren in `dishes`.
3. Gerichtnamen sind beim Anlegen/Umbenennen ohne Gross-/Kleinschreibung eindeutig (US-04 AK4). Ein Import darf Duplikate enthalten (keine Datenvernichtung); die Gerichteliste zeigt sie normal.
4. Vorlagennamen sind beim Speichern/Umbenennen eindeutig (US-09 AK2).

### 4.2 Normalisierungsregeln (`normalize`)

| Element | Regel | zählt in `cleaned` |
|---|---|---|
| `dishes[i]` kein Objekt oder Name leer nach Trim | verwerfen | ja (je Eintrag) |
| `id` fehlt/ungültig/doppelt | neue ID; Referenzen mit der alten ID zeigen bei Doppelten auf das erste Gericht | nein |
| `cat` unbekannt | `haupt` | nein |
| `card` ungültig (kein Integer 0–239) | `null` | ja |
| `card` doppelt | späteres Gericht erhält `null` | ja |
| `weeks`-Schlüssel ungültig oder kein Montag | Woche verwerfen | ja (je Woche) |
| Slot-Schlüssel ungültig, Slot-Eintrag mit unbekannter ID | verwerfen | nein (Folgefehler) |
| `templates[i]` ohne Namen | verwerfen | ja |
| Template-ID doppelt | neue ID | nein |
| `blanks`/`retired`: ungültig, doppelt oder Nummer bereits vergeben | verwerfen | ja (je Nummer) |
| `settings.*` ungültig | Vorgabewert | ja (je Feld) |
| unbekannte Felder | verwerfen | nein |

Beispiel F8 `import-teilweise.json`: 2 Gerichte ohne Namen + 1 ungültige Woche + 1 doppelte Nummer = **4 bereinigt**. Der Tester legt die Fixture so an, dass keine weiteren gezählten Fehler enthalten sind.

### 4.3 Import (`parseImport`) und Migration

1. UI prüft `file.size ≤ 5 MB` (sonst `unreadable`) und liest mit `file.text()`.
2. `JSON.parse` scheitert oder Ergebnis ist kein Objekt → `unreadable`.
3. `app` vorhanden und ≠ `"wochentisch"` → `foreign`; `app` fehlt **und** `dishes` ist kein Array → `foreign`.
4. `schema` fehlt → 1. Kein Integer ≥ 1 → `foreign`. `schema > SCHEMA` → `newer`.
5. `migrate(raw)`: wendet `MIGRATIONS[n]` für n = schema … SCHEMA−1 der Reihe nach an (reine Funktionen, nie verwerfen, NFR-26).
6. `normalize` → `{ state, cleaned }`; `summary` = Anzahl Gerichte, nicht leerer Wochen und Vorlagen.

Meldungen: `unreadable`/`foreign` → «Die Datei konnte nicht gelesen werden. Es wurde nichts geändert.»; `newer` → «… Bitte App aktualisieren.»
Bestätigungsdialog (E-02): «37 Gerichte, 2 Wochen, 2 Vorlagen. Alle Daten auf diesem Gerät werden ersetzt.» mit den Schaltflächen «Aktuelle Daten zuerst sichern» (Export, Dialog bleibt offen), «Importieren» (danger) und «Abbrechen». Nach dem Import: Meldung, bei `cleaned > 0` mit «n Einträge bereinigt».

Neue Schema-Version (Regel für später): `SCHEMA` erhöhen, `MIGRATIONS[alt]` hinzufügen, Unit-Test mit einer eingefrorenen Datei der alten Version unter `tests/fixtures/schema-<n>.json`.

### 4.4 Export-Dateiformat

Datei `wochentisch-daten-JJJJ-MM-TT.json` (lokales Datum), UTF-8, eingerückt mit 2 Leerzeichen:

```jsonc
{
  "app": "wochentisch",
  "schema": 1,
  "appVersion": "1.0.0",
  "exportedAt": "2026-12-09T09:00:00.000Z",
  "dishes": [...], "weeks": {...}, "templates": [...], "blanks": [...], "retired": [...], "settings": {...}
}
```
Keine Geräte-, Browser- oder Personendaten (US-29 AK2). `appVersion` und `exportedAt` werden beim Import ignoriert. «Nutzdaten» im Sinne von F8 = alle Felder ausser `appVersion` und `exportedAt`.

### 4.5 UI-Daten (`wochentisch:ui`)

```jsonc
{ "welcomeDone": true, "installHintUntil": "2027-01-08", "persistRequested": true, "lastExportAt": "2026-12-09" }
```

---

## 5 Sicherheit und Datenschutz

### 5.1 Escaping (NFR-33)

- **HTML**: Alle Ansichten bauen Markup ausschliesslich mit dem `html`-Tag (`html.js`), das jede Interpolation escaped (`& < > " '`). `raw()` ist nur für intern erzeugte Strings erlaubt (Marker-SVG, Ergebnisse von `html`); ein Review-Kriterium ist «kein `raw()` mit Nutzerdaten». `innerHTML` wird nur mit Ergebnissen von `html` bzw. `print.js` gesetzt; Nutzertexte in Attributen ebenfalls über `html`.
- **Druck**: `print.js` nutzt `esc()` für alle Namen und Titel (bereits so).
- **Canvas**: Beschriftungen über `fillText` (kein Markup).
- **iCal**: `escapeText` für SUMMARY und X-WR-CALNAME; Steuerzeichen (U+0000–U+001F ausser `\n`) werden schon bei der Eingabe entfernt.
- **Dateinamen**: nur aus Datum und KW gebildet, nie aus Nutzertext.
- Test: Gericht `<img src=x onerror=alert(1)>` in Woche, Liste, Dialog, Prüfansicht, Druck, iCal → als Text sichtbar, kein `dialog`-Ereignis, kein `pageerror`.

### 5.2 Content Security Policy (in `index.html`, als erstes Element in `<head>`)

```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; worker-src 'self'; connect-src 'self'; font-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'none'; form-action 'none'">
```
- `script-src 'self'` ohne `unsafe-inline`/`unsafe-eval`: keine Inline-Skripte, keine Inline-Handler. js-aruco2 verwendet kein `eval`/`new Function` (geprüft).
- `style-src 'unsafe-inline'` ist nötig, weil die Druckgeometrie als `style="left:…mm"` aus `layout.js` erzeugt wird (NFR-29). Das Risiko ist begrenzt: Skripte bleiben strikt, und alle Nutzertexte werden escaped. Keine fremden Hosts (NFR-13).
- `frame-ancestors` wirkt im `<meta>` nicht; GitHub Pages erlaubt keine eigenen Header. Das ist akzeptiert, weil es keine sensiblen Aktionen ohne Bestätigung gibt.
- Der Worker unterliegt der CSP seiner eigenen Antwort (GitHub Pages: keine). Er lädt nur `self`-Skripte.

### 5.3 Import-Validierung

Siehe 4.3: Grössenlimit, Parse-Fehler, App-Kennung, Schema-Grenze, Normalisierung mit Längen-/Muster-/Bereichsprüfung, kein `eval`, kein Prototype-Pollution-Risiko (`JSON.parse`, danach nur bekannte Felder kopieren; Schlüssel `__proto__` in `weeks`/`slots` werden durch die Muster ausgeschlossen).

### 5.4 Keine externen Requests, keine Spuren

- Keine CDNs, Webfonts, Analytics, Fehlerdienste. Systemschrift (`system-ui, -apple-system, sans-serif`).
- Manifest und Icons lokal.
- E2E prüft in jedem Flow, dass jeder Request zur Test-Origin gehört (`page.on('request')`).
- Fotos werden nie gespeichert (3.10 Schritt 7). Keine Konsolen-Ausgaben mit Nutzerdaten.
- Repository: Beispieldaten und Fixtures sind synthetisch (Anhang A); `git log --format='%an %ae'` wird vor jedem Push geprüft (NFR-14).

---

## 6 Teststrategie

### 6.1 Unit-Tests (`node --test`, Node 22, ohne Abhängigkeiten)

Aufruf: `TZ=Europe/Zurich node --test "tests/unit/**/*.test.mjs"` und zusätzlich für `dates`/`ics` mit `TZ=America/New_York`.
Laden von js-aruco2 in Node (für `markers`, `print`, Erkennungstests):
```js
import fs from 'node:fs'; import vm from 'node:vm';
for (const f of ['cv.js', 'aruco.js']) vm.runInThisContext(fs.readFileSync(new URL(`../../vendor/js-aruco2/${f}`, import.meta.url), 'utf8'), { filename: f });
```
(`vm` setzt das oberste `this` auf `globalThis`, wie im Browser; ein normales `import` der Vendor-Dateien ist nicht möglich.)

| Modul | Fälle (mindestens) |
|---|---|
| `layout` | Masse aus US-16/17 (Eckmittelpunkte, 16 mm, 29×14, 108/Bogen); `colW − gap − CARD.w ≥ 1.5`; kein Element < 5 mm vom Rand; keine Überlappung Eckmarker ↔ Felder/Legende/Titel; `cellAt` an Spalten-/Zeilengrenzen, Toleranz 4 mm, Zeilensplit 110 |
| `geometry` | `solve` singulär → `null`; Homographie identisch/affin/perspektivisch (Rundreise < 1e-6); 8000-px-Koordinaten; `invert`; `quadCenter` vs. Mittelwert; `cardCenter` für 0/90/180/270° und 30° Neigung; `isConvexClockwise` gespiegelt → false |
| `scan-logic` | `mergeDetections` (Doppelte über Stufen, Kopien an anderer Stelle bleiben); IDs 244–249 verworfen; fehlende Ecken einzeln/zwei/alle (+ `cardsSeen`); `degenerate` bei vertauschten Ecken; Kärtchen-Überhang (X-5-Fall → Dienstag); Reihenfolge nach Höhe; `outside`; Markerkante ausserhalb ± 25 % → `rejected`; `buildReview` known/blank/unknown/retired, Nummer doppelt im Foto → einmal in `toResolve`; `applyReview` alle vier Auflösungsarten inkl. F5-Erwartung (Lasagne → 200, 12 in `retired`) |
| Erkennung mit echten Bildern | Nicht in Node: Ohne Abhängigkeit gibt es keinen JPEG-Decoder. Die Erkennung auf `tests/fixtures/*.jpg` wird in E2E (Chrome) geprüft (6.2); Node prüft die Auswertung mit konstruierten Markern. |
| `dates` | KW 50/2026, KW 53/2026 über Jahreswechsel, `isoWeekYear` (31.12.2029 → 2030), `isWeekKey('2026-13-99')` false, `isWeekKey('2026-12-08')` false (Dienstag), `dayTitle`, Monate «März», «Juni», «Sept.» |
| `ics` | F7-Erwartungen wörtlich (UIDs, DTSTART/DTEND, SUMMARY mit `\,`, `X-WR-CALNAME:Familie\; Essen`); jede Zeile ≤ 75 Oktette und CRLF; Faltung mit Emoji/Umlauten (Rundreise: Entfalten ergibt Original); Escape `\\ ; , \n`; leere Woche → 0 VEVENT; ungültige Zeit → `RangeError`; DST-Tage 28.3./31.10.2027 in zwei Zeitzonen identisch; Endzeit über Mitternacht; `icsFileName`. **RFC-Prüfung**: eigener kleiner Parser in `tests/unit/ical-parse.mjs` (Entfalten, `BEGIN`/`END`-Schachtelung, Pflichtfelder VCALENDAR: VERSION, PRODID; VEVENT: UID, DTSTAMP, DTSTART; TZID verweist auf vorhandene VTIMEZONE) |
| `model` | `sampleState` (36 Gerichte, Nr. 0–35 wie §5.1, Beispielwoche 23 verschiedene / 26 Einträge); `normalize` jede Regel aus 4.2 inkl. Zählung, F8-Fall = 4; `parseImport` unreadable/foreign (`{"hallo":1}`)/newer (`schema: 99`)/ok; Grösse; `migrate` mit Test-Migrationen (0→1→2) und Lücke → Fehler; Export → Import Rundreise gleich (Nutzdaten); `__proto__`-Schlüssel |
| `store` | jede Operation + Invarianten 4.1 nach jedem Schritt; `createDish` Duplikat case-insensitive, Länge 80 Codepoints, leer; `nextFreeCard` mit `retired` (E-03: Lücke vor retired, danach älteste retired); `reserveBlanks` F4 (36–41); `usage` F3 («1 Feld», «1 Vorlage»); `deleteDish` → Nummer in `retired`; `setWeekSlots` replace/append; `copyWeek`; `applyTemplate` nach Löschen; Kapazität NFR-27 (generierte Daten < 5 MB als JSON) |
| `persist` | Fake-Storage: fresh, ok, corrupt (Rohdaten gesichert, `status`), newer (kein Schreiben!), Quota-Fehler → `reason: 'quota'`, `getItem` wirft |
| `html`/`print`/`markers` | `html` escaped alle Interpolationen, `raw` nicht; `print` enthält 4 Marker 240–243, 7 Tage, `nameFit`-Grenzen, `cardPages` 108/Seite und «Seite 2», XSS-Name escaped; `markerSvg` → in Node gerendert (siehe X-2: Bits aus SVG-Pfad zurücklesen = Code) |
| Projekt | `sw.js` `VERSION` == `js/version.js`; `PRECACHE` vollständig; kein Eszett (U+00DF) in App-Dateien, `tests/` und `docs/` (Ausnahme `docs/PROJEKT-BRIEF.md`, das die Regel selbst mit dem Zeichen nennt); `vendor/` SHA-256 unverändert; kein `http://`/`https://` in `js/`, `css/`, `index.html` ausser Kommentaren und dem Quellcode-Link auf der Datenschutzseite; CSP-Meta vorhanden und ohne fremde Hosts |

### 6.2 E2E (Playwright, Chrome)

- Playwright 1.63 ist lokal unter `/opt/npm-tools/node_modules/playwright` vorhanden; `@playwright/test` **nicht**. Daher: E2E als `node --test`-Dateien mit der Playwright-Bibliothek. Auflösung in `tests/e2e/helpers.mjs`:
  ```js
  import { createRequire } from 'node:module';
  const req = createRequire(import.meta.url);
  export const { chromium, webkit } = (() => { try { return req('playwright'); } catch { return createRequire(process.env.PLAYWRIGHT_DIR || '/opt/npm-tools/node_modules/')('playwright'); } })();
  export const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome';
  ```
- **Browser**: Google Chrome `/usr/bin/google-chrome` (lokal 158; auf `ubuntu-latest` vorinstalliert). **WebKit ist lokal nicht installiert** (`~/.cache/ms-playwright` fehlt; `PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers` enthält nur Chromium). In CI läuft ein WebKit-Rauchtest als optionaler Job (7.1). Er ersetzt die manuelle Abnahme auf iOS nicht (R-08).
- **Server**: `tests/e2e/server.mjs` – statischer Node-Server ohne Abhängigkeiten (MIME `.js`, `.mjs`, `.webmanifest`, `.json`, `.png`, `.svg`), Start auf `127.0.0.1:8080` bzw. `PORT`; entspricht `python3 -m http.server 8080` aus §5.1. Ein Server pro Testlauf (`--test-concurrency=1`).
- **Kontexte** (§5.1): V1 `{ viewport: {width: 390, height: 844}, deviceScaleFactor: 3, isMobile: true, hasTouch: true, userAgent: <iOS-26-Safari-UA> }`, V2 `{ 1180×820, DPR 2, hasTouch }`, V3 `{ 820×1180, DPR 2, hasTouch }`; immer `locale: 'de-CH'`, `timezoneId: 'Europe/Zurich'`, `serviceWorkers: 'block'` (ausser F9: `'allow'`), `acceptDownloads: true`.
- **Uhr**: `await page.clock.setFixedTime(new Date('2026-12-09T10:00:00+01:00'))` vor `goto`. Timer laufen weiter (Toasts). Alternative für manuelle Prüfungen: `?today=2026-12-09` (nur localhost, 3.13).
- **Globale Prüfungen** in `helpers.mjs` für jeden Flow: `pageerror` und `console.error` sammeln → Test scheitert; jeder Request muss mit der Test-Origin beginnen.
- **Locator** ausschliesslich `getByRole(rolle, { name })` gemäss Tabelle 4.8.
- **Flows**: F1–F11 je in V1, V2, V3 (F9 V1 + V2-Stichprobe, F4-3b nur V2). F5/F6 nutzen `setInputFiles` mit den Fixtures. F7: Download lesen; F7b: `page.addInitScript` stubbt `navigator.canShare`/`share` und zeichnet `files[0].type`/`name` auf. F4: `window.print` per `addInitScript` durch Zähler ersetzt; `page.pdf()` → Seitenzahl/-format mit einem kleinen PDF-Parser (Zählen von `/Type /Page`, `MediaBox`). F11b: `page.emulateMedia` kann `display-mode` nicht; die App fragt `platform.isStandalone()`, der Test stubbt `matchMedia` für `(display-mode: standalone)` per Init-Script.
- **Zusätzliche Prüfungen**: NFR-16 Touch-Ziele (alle `button`, `a`, `[role=button]` sichtbar ≥ 44×44 CSS-px); NFR-03 `scrollWidth ≤ clientWidth`; NFR-18 Meta-Viewport ohne `maximum-scale`/`user-scalable=no`; NFR-04 Zeit `DOMContentLoaded` → 14 Felder sichtbar < 1 s; NFR-05 Long Tasks während F5 per `PerformanceObserver({ type: 'longtask' })` < 200 ms; NFR-25 `Storage.prototype.setItem` per Init-Script werfen lassen; NFR-33 XSS-Name; NFR-15 axe-core ist lokal **nicht** vorhanden → in CI `npm install --no-save axe-core` und als Datei per `page.addScriptTag({ path })` einbinden (nur Test, keine Laufzeitabhängigkeit); lokal wird der Schritt übersprungen und im Testbericht vermerkt.
- **Erkennungs-Fixture-Satz** (NFR-07–09): `tests/e2e/scan-set.e2e.mjs` lädt alle `tests/fixtures/set/*.jpg` über die App-Oberfläche (oder direkt über `scanFile` in einer Testseite) und vergleicht mit `*.truth.json`: Erkennungsrate ≥ 98 %, 0 falsche Nummern, 0 falsche Felder, Reihenfolge korrekt.

### 6.3 Synthetische Testfotos

Ziel: reproduzierbare Fotos ohne Personen und Wohnräume (§5.1), erzeugt aus **der echten Druckseite**, damit Änderungen an `layout.js`/`print.js` in die Tests einfliessen.

Verfahren (Skript `tests/tools/make-fixtures.mjs`, vollständig in Anhang A; als Prototyp in `/tmp` mit dem Startcode erprobt, X-6):
1. **Szene** (`tests/tools/scenes.json`): Liste von Szenen mit `name`, `cards` (`{ id, x, y, rot?, blank?, name?, cat? }` in mm auf der Rasterseite), `expect` (Felder → Nummern von oben nach unten), `outsideCount`, `missingCorners` und Aufnahmeparametern `tilt` (Neigung °), `rotate` (Drehung °), `width` (Blattbreite in % der Bildbreite), `perspective`, `blur`, `noise`, `light` (RGB-Faktoren), `gray`, `crop`, `occlude` (Kreis über Ecke), `noRaster`, `size`, `exifOrientation`, `seed`.
2. **Flache Seite**: Ein eingebauter Node-Server liefert den Projektordner und eine Hilfsseite. Diese lädt `css/print.css`, js-aruco2 und `js/print.js`, rendert `rasterPage()` und setzt die Kärtchen mit `cardHtml()` an die mm-Positionen (Drehung per CSS). Playwright fotografiert `#scene` mit `deviceScaleFactor 3.2` (≈ 12 px/mm, 3594×2541 px).
3. **Perspektive**: Zweite Hilfsseite zeigt das PNG auf einem CSS-Holzverlauf mit `perspective` und `transform: rotateX(tilt) rotateZ(rotate)`; Screenshot in Zielgrösse (Viewport W/4 × H/4, DPR 4 → 4000×3000).
4. **Nachbearbeitung im Browser** (Canvas): Unschärfe (`ctx.filter = blur()`), warmes Licht und Helligkeitsverlauf, Gauss-ähnliches Rauschen mit festem Seed, optional Graustufen (NFR-22) und Zuschnitt (F6 «zwei Ecken»), JPEG-Qualität 0,85.
5. **EXIF**: Für `scan-hochkant-exif.jpg` werden die Pixel um 90° gegen den Uhrzeigersinn gedreht gespeichert und ein minimales EXIF-APP1-Segment mit `Orientation = 6` eingefügt (reines JS, ohne Pillow). Geprüft: `sharp` meldet Orientation 6; Chrome zeigt 3000×4000 an.
6. **Wahrheit**: `<name>.truth.json` mit `expect`, `outside`, `missingCorners`.
7. **Fixture-Satz NFR-07**: `scenes.json` erzeugt zusätzlich `set/set-01 … set-24` mit Zufallsparametern aus festem Seed (Neigung 0–30°, Drehung 0–360°, Blattbreite 60–90 %, Unschärfe 0,5–2 px, Rauschen 3–10, 12–16 Kärtchen je Bild, Kärtchen-Versatz ± 2 mm, Drehung ± 10°, 20 % um 180° gedreht, 2 Bilder in Graustufen) → ≥ 300 Kärtchen.
8. Die erzeugten Dateien werden **eingecheckt** (Determinismus, CI braucht keinen Generator). Neu erzeugen nur nach Änderungen an Layout/Druck: `node tests/tools/make-fixtures.mjs`. Dauer ca. 3 s pro Bild.

Fixtures für F5/F6 (alle im Prototyp mit der Pipeline aus 3.10 verifiziert):

| Datei | Szene | Ergebnis im Prototyp |
|---|---|---|
| `scan-schraeg.jpg` | Tabelle F5, Neigung 25°, Drehung 10°, 4000×3000, Nr. 32 um 180° gedreht | alle Felder korrekt, Nr. 25 ausserhalb |
| `scan-hochkant-exif.jpg` | dieselbe Szene, 3000×4000 Anzeige, EXIF 6 | wie oben |
| `scan-ecke-fehlt.jpg` | Kreis («Teller») über Ecke 243 | fehlend: 243 |
| `scan-zwei-ecken.jpg` | obere Hälfte abgeschnitten | fehlend: 240, 241 |
| `scan-ohne-raster.jpg` | nur Kärtchen auf Holz | keine Ecke, 6 Kärtchen gesehen |
| `scan-leer.jpg` | Raster ohne Kärtchen | 4 Ecken, keine Kärtchen |
| `scan-grau.jpg` | wie schräg, Graustufen (NFR-22) | alle Felder korrekt |
| `kein-bild.txt` | Text «Dies ist kein Bild.» | – |
| `import-*.json` | F8, von Hand (Tester) | – |

### 6.4 Testbarkeit im Code (Vorgaben)

- Uhr nur über `clock.today()`.
- Keine Zufallswerte in angezeigten Texten; IDs dürfen zufällig sein (Tests vergleichen Namen).
- Jede Ansicht setzt nach dem Rendern `document.body.dataset.view = '<name>'`; Scan-Zustand `data-scan-state="idle|working|review|error"` (stabile Warte-Bedingung für Tests, keine Sleeps).
- Rollen und Namen exakt nach 4.8; jede Abweichung braucht eine Anpassung der Anforderungen.

### 6.5 Manuelle Abnahme (NFR-01, R-08)

Checkliste im Testbericht: Installation als Web-App auf iPhone und iPad, Offline-Start, Kamera (Rückkamera), echte Fotos eines Ausdrucks (Raster + 20 Kärtchen) bei Küchenlicht, HEIC aus der Mediathek, Druck über AirPrint mit Kontrolllinie, iCal-Import in den iOS-Kalender (3 Termine, erneuter Import ersetzt), Teilen-Menü für .ics und .json, VoiceOver-Durchgang F1/F5, Dynamic Type 200 %.

---

## 7 CI/CD

### 7.1 `.github/workflows/test.yml`

```yaml
name: Tests
on:
  push: { branches-ignore: [main] }   # main wird über pages.yml getestet (workflow_call)
  pull_request:
  workflow_call:
permissions: { contents: read }
jobs:
  unit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: TZ=Europe/Zurich node --test "tests/unit/**/*.test.mjs"
      - run: TZ=America/New_York node --test tests/unit/dates.test.mjs tests/unit/ics.test.mjs
  e2e:
    runs-on: ubuntu-latest
    needs: unit
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm install --no-save --no-package-lock playwright@1.63.0 axe-core
      - run: test -x /usr/bin/google-chrome || npx playwright install --with-deps chromium
      - run: node --test --test-concurrency=1 "tests/e2e/**/*.e2e.mjs"
        env: { TZ: Europe/Zurich, CHROME_PATH: /usr/bin/google-chrome }
      - if: failure()
        uses: actions/upload-artifact@v4
        with: { name: e2e-artefakte, path: test-results/, retention-days: 7 }
  webkit-smoke:
    runs-on: ubuntu-latest
    needs: unit
    continue-on-error: true      # Hinweis, kein Gate (WebKit ≠ iOS Safari)
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      - run: npm install --no-save --no-package-lock playwright@1.63.0
      - run: npx playwright install --with-deps webkit
      - run: node --test --test-concurrency=1 tests/e2e/f01.e2e.mjs tests/e2e/f07.e2e.mjs
        env: { BROWSER: webkit, TZ: Europe/Zurich }
```
(Hauptversionen der Actions beim Umsetzen auf den aktuellen Stand prüfen.)

### 7.2 `.github/workflows/pages.yml`

```yaml
name: Pages
on:
  push: { branches: [main] }
  workflow_dispatch:
permissions: { contents: read, pages: write, id-token: write }
concurrency: { group: pages, cancel-in-progress: false }
jobs:
  test:
    uses: ./.github/workflows/test.yml
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Nur App-Dateien zusammenstellen
        run: |
          mkdir _site
          cp -r index.html manifest.webmanifest sw.js LICENSE css js icons _site/
          mkdir -p _site/vendor/js-aruco2 && cp vendor/js-aruco2/*.js vendor/js-aruco2/LICENSE.txt vendor/js-aruco2/SOURCE.txt _site/vendor/js-aruco2/
          sed -i "s/const BUILD = 'dev';/const BUILD = '${GITHUB_SHA::7}';/" _site/sw.js
          grep -q "const BUILD = '${GITHUB_SHA::7}';" _site/sw.js
          test ! -e _site/tests && test ! -e _site/docs
      - uses: actions/upload-pages-artifact@v3
        with: { path: _site }
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: { name: github-pages, url: '${{ steps.d.outputs.page_url }}' }
    steps:
      - id: d
        uses: actions/deploy-pages@v4
```
Einmalig im Repository: Settings → Pages → Source «GitHub Actions» (Projektleitung).

### 7.3 Versionierung

- SemVer in `sw.js` (`VERSION`) und `js/version.js` (gleich, Unit-Test). Patch = Fehlerbehebung, Minor = Funktion, Major = inkompatible Datenänderung (dann auch `SCHEMA` + Migration).
- `BUILD` = Commit-Kurzhash beim Deploy → jeder Deploy erzeugt einen neuen Cache-Namen und damit den Update-Hinweis; lokal `dev`.
- Version und Build stehen in «Einstellungen» (Anzeige über `version.js` und `postMessage({ type: 'GET_VERSION' })` an den Service Worker).
- Git-Tags `v1.0.0` setzt die Projektleitung beim Push.

### 7.4 Vorbereitung Phase 2 (Capacitor) – jetzt beachten

1. **Plattform-Adapter** `platform.js` ist die einzige Stelle mit Browser-Plattform-APIs (3.12). Capacitor-Ersatz später: Speicher → `@capacitor/preferences` oder Filesystem (WKWebView-localStorage kann iOS löschen), Teilen → `@capacitor/share` + `@capacitor/filesystem` (Downloads per `<a download>` gehen in WKWebView nicht), Druck → Druck-Plugin (`window.print()` funktioniert in WKWebView nicht), Kamera → Datei-Input funktioniert, optional `@capacitor/camera`.
2. **Adapter-Speicher asynchron vorbereiten**: `persist.js` ruft `storage` synchron auf; damit Phase 2 nicht alles umbauen muss, wird `loadState` beim Start einmal aufgerufen, und Schreibvorgänge laufen nur über `commit()` → später leicht auf `async` umstellbar.
3. **Service Worker optional**: Registrierung nur bei `'serviceWorker' in navigator && isSecureContext && location.protocol.startsWith('http')` (unter `capacitor://` kein Service Worker). Die App muss ohne Service Worker voll funktionieren.
4. **Nur relative Pfade** (`./`, `new URL(…, import.meta.url)`), keine Annahme über die Origin; kein `location.origin` in Logik.
5. **CSP** ohne Hosts bleibt mit `capacitor://localhost` kompatibel; keine Inline-Skripte.
6. **Safe Areas** über `env(safe-area-inset-*)` und `viewport-fit=cover` schon jetzt.
7. **Keine Web-only-Texte in der Logik**: Installationshinweis (US-33) nur zeigen, wenn `platform.isIosSafari() && !platform.isStandalone()`; in Capacitor liefert der Adapter `false`.
8. **Datenformat** ist plattformneutral (Export/Import zwischen Web-App und nativer App möglich).

---

## 8 Architekturentscheidungen (ADRs, Kurzform)

**ADR-01 PWA statt nativer App (Phase 1).** Kontext: keine Kosten, kein Developer Account, iOS/iPadOS 26 öffnet Home-Bildschirm-Websites als Web-App. Entscheid: PWA über GitHub Pages. Folgen: Einschränkungen bei Speicher (ITP, R-01), Teilen, Druck; dafür sofort verfügbar. Capacitor in Phase 2 über Adapter (7.4).

**ADR-02 Vanilla JS ohne Build und ohne Framework.** Kontext: Vorgabe «kein Build», kleine App (6 Ansichten), Langlebigkeit. Entscheid: ES-Module, Template-Strings mit escapendem `html`-Tag, vollständiges Neurendern der aktiven Ansicht, Event-Delegation. Folgen: kein Virtual DOM; Fokus wird über `data-focus-key` erhalten; Performance reicht (≤ 240 Einträge). Verworfen: Lit/Preact über CDN (externe Requests, Abhängigkeit).

**ADR-03 js-aruco2 statt OpenCV.js.** Kontext: Markererkennung im Browser, offline, klein. Entscheid: js-aruco2 (43 KB, MIT, reines JS, ARUCO_MIP_36h12 enthalten). Folgen: kein Subpixel-Eckenverfeinern, feste Schwellwertparameter → mehrstufige Skalierung (E-07). Verworfen: OpenCV.js (≈ 8 MB WASM, langsamer Start, Speicher auf dem iPhone).

**ADR-04 Wörterbuch ARUCO_MIP_36h12.** Kontext: ≥ 244 IDs nötig, Fehlerrobustheit. Entscheid: 36h12 (250 Codes, Mindestabstand 12 inkl. Drehungen, gemessen X-1). Folgen: bis 5 Bitfehler eindeutig korrigierbar; 6×6 Bits verlangen ca. 4 px je Bit → Kärtchen-Marker 10 mm (8 mm schwarz). Verworfen: 4×4-Wörterbücher (zu wenig Abstand bei 250 IDs), AprilTag 36h11 (nicht in js-aruco2).

**ADR-05 localStorage statt IndexedDB.** Kontext: < 1,2 MB Daten (X-9), einfache Struktur, synchrones Laden für schnellen Start (NFR-04). Entscheid: ein JSON-Dokument in localStorage, Schema-Feld, Migration. Folgen: Schreiben serialisiert alles (≈ 1 ms bei typischen Daten); Fotos werden ohnehin nicht gespeichert. Verworfen: IndexedDB (asynchron, komplexer, keine bessere Löschsicherheit unter iOS).

**ADR-06 Erkennung im klassischen Web Worker.** Kontext: Hauptthread nie > 200 ms blockiert (NFR-05), Abbruch (US-21). Entscheid: klassischer Worker mit `importScripts` der unveränderten Vendor-Dateien; Dekodierung und Skalierung im Worker (`createImageBitmap`, `OffscreenCanvas`); Auswertung im Hauptthread (reines ES-Modul, testbar). Folgen: Worker kann keine ES-Module importieren (darum liefert er Rohdaten); Abbruch per `terminate()`.

**ADR-07 Homographie aus 4 Eckmarkern, Zuordnung über Kärtchen-Mittelpunkt.** Entscheid E-01/E-05. Folgen: robuste Feldzuordnung bei Überhang und gedrehten Kärtchen; 3-Ecken-Modus bleibt für Phase 2 offen (O-01).

**ADR-08 Ein Druckauftrag je Ausrichtung.** Entscheid E-09. Folgen: Raster/Übersicht und Kärtchen werden getrennt gedruckt; zuverlässig auf iOS.

---

## 9 Definition of Done und Review-Checkliste

### 9.1 Definition of Done (Entwicklung)

Eine Story/Aufgabe ist fertig, wenn:
1. Alle Akzeptanzkriterien der Story und die betroffenen Flows (F1–F11) automatisiert grün sind, in V1, V2 und V3.
2. Alle Korrekturanweisungen aus Kap. 2 für die berührten Dateien umgesetzt sind (Befund-ID im Commit-Text, z. B. «S-04»).
3. Reine Logik hat Unit-Tests für jeden Fall aus 6.1; `node --test` läuft ohne Warnungen in beiden Zeitzonen.
4. Keine `pageerror`-/`console.error`-Meldungen, keine Requests an fremde Origins.
5. Bedienelemente haben Rolle und Namen gemäss 4.8; Touch-Ziele ≥ 44×44 px; Dialoge mit Titel, Escape und Fokusrückgabe.
6. Alle Nutzertexte laufen durch `html`/`esc`/`escapeText`; kein `raw()` mit Nutzerdaten.
7. Texte in `texts.js`, Deutsch (Schweiz), kein Eszett (U+00DF); Datumsformate über `dates.js`.
8. Neue Dateien stehen in `PRECACHE` von `sw.js`; bei Änderungen an ausgelieferten Dateien ist `VERSION` angepasst, sobald ein Release ansteht.
9. Druckgeometrie nur in `layout.js`; bei Layout-Änderungen sind die Fixtures neu erzeugt und eingecheckt.
10. Keine neue Laufzeitabhängigkeit, kein Build-Schritt, `vendor/` unverändert.
11. Keine personenbezogenen Daten in Code, Fixtures, Screenshots oder Commits; Commit mit der vorkonfigurierten Identität; nicht pushen.
12. Abweichungen von «soll»-Anforderungen sind im Testbericht begründet.

### 9.2 Review-Checkliste (Architektur, für die Prüfung der Umsetzung)

**Struktur**
- [ ] Verzeichnisbaum und Modulgrenzen wie 3.1/3.2; reine Module ohne DOM-/`window`-Zugriff (grep nach `document`, `window`, `navigator`, `localStorage` in reinen Modulen).
- [ ] Plattform-APIs nur in `platform.js`.
- [ ] Druckgeometrie ausschliesslich in `layout.js` (grep nach mm-Zahlen in `print.js`).

**Daten**
- [ ] `persist.loadState`: corrupt → Rohdaten gesichert; newer → kein Schreiben (Test vorhanden).
- [ ] `parseImport`: `{"hallo":1}` → foreign; `schema: 99` → newer; F8 teilweise → `cleaned = 4`.
- [ ] Invarianten 4.1 werden in Tests nach jeder Store-Operation geprüft.
- [ ] O-03: `retired` gepflegt bei delete/assign/release; `nextFreeCard` gemäss E-03.
- [ ] O-08: `usage` → Felder und Vorlagen; Text mit Einzahl/Mehrzahl.
- [ ] Undo-Snapshot umfasst den ganzen Zustand (Foto-Import, Leeren, Vorlage anwenden, Entfernen).
- [ ] Speicherfehler sichtbar (NFR-25), App bleibt bedienbar.

**Scan**
- [ ] Klassischer Worker, Reihenfolge cv.js → aruco.js, Worker pro Scan neu und danach `terminate()`.
- [ ] Dekodierung im Worker mit `imageOrientation: 'from-image'`; Stufen aus `SCAN_LEVELS`; keine Stufe > 2400 px.
- [ ] IDs > 243 verworfen; Ecken-Plausibilität; Markerkante ± 25 %.
- [ ] Zuordnung über Kärtchen-Mittelpunkt (`cardCenter`), Toleranz 4 mm, Zeilensplit 110 mm.
- [ ] Fehlermeldungen exakt nach US-22 mit `role="alert"`, «Neues Foto», «Abbrechen».
- [ ] Bitmaps freigegeben, keine Fotodaten persistiert (NFR-10).
- [ ] Fixture-Satz: ≥ 98 % erkannt, 0 Falschlesungen, 0 falsche Felder; Long Tasks < 200 ms.

**Druck**
- [ ] Ein `@page` je Auftrag; nie gemischte Ausrichtung.
- [ ] `print-color-adjust: exact`; Kontrolllinie auf jeder Seite.
- [ ] `page.pdf`-Masse ±0,2 mm (Eckmarker-Mittelpunkte, 16 mm, Kärtchen 29×14, Marker 10).
- [ ] `nameFit` und `overviewFontPt` getestet; 30-Zeichen-Name ohne Überlauf.

**iCal / Teilen**
- [ ] F7 wörtlich erfüllt; Faltung ≤ 75 Oktette; DST-Rechnung unabhängig von `TZ`; `SEQUENCE` vorhanden; Dateiname mit ISO-Wochenjahr.
- [ ] `shareOrDownload` ohne `await` vor `share()`, `AbortError` still.

**Sicherheit**
- [ ] CSP-Meta exakt wie 5.2; keine Inline-Skripte/-Handler; keine externen URLs.
- [ ] `html`-Tag überall; XSS-Test (NFR-33) grün in Woche, Liste, Dialog, Prüfansicht, Druck, iCal.
- [ ] Import-Grössenlimit, keine Übernahme unbekannter Felder.

**Offline / Update**
- [ ] `PRECACHE` vollständig (Test); `cache: 'reload'` beim Install; alte Caches gelöscht.
- [ ] Update-Hinweis statt stillem Wechsel; genau ein Reload nach `controllerchange`.
- [ ] F9 grün; `BUILD` wird im Deploy ersetzt.

**Qualität**
- [ ] Rollen/Namen 4.8; Touch-Ziele; Fokusführung in Dialogen; `aria-live` für Meldungen; `prefers-reduced-motion`.
- [ ] Kein `maximum-scale`; kein horizontales Scrollen in V1/V3; V2 ohne Scrollen.
- [ ] Kein Eszett (U+00DF); Texte zentral; keine personenbezogenen Daten; `vendor/` Hash unverändert.
- [ ] Workflows: Pages-Artefakt enthält weder `tests/` noch `docs/`.

---

## 10 Review der Umsetzung (Iteration 1)

Geprüfter Stand: Commit `d62d02f` (alle Commits seit `90d3d69`). Grundlagen: Checkliste 9.2, Definition of Done 9.1, `docs/entscheide-entwicklung.md` (PL-1 … PL-10, E-D1 … E-D23), `docs/dod-status.md`, `docs/anforderungen.md` 1.1.
Gelesen: `index.html`, `sw.js`, `manifest.webmanifest`, alle Dateien unter `js/` und `js/ui/`, `css/*.css`, `.github/workflows/*.yml`, `tests/run-all.mjs`, `tests/unit/*`, `tests/e2e/*` (vollständig `helpers.mjs`, `server.mjs`, F9, F12-Einstieg, Fixture-Satz), `tests/tools/*` (Parameter).
Schweregrade wie 2.1. Die Korrekturanweisungen sind verbindlich (Abweichung nur nach Rücksprache). Die Entwicklung trägt den Status je Befund in `docs/dod-status.md` nach.

### 10.1 Experimente (in `/tmp`, nicht eingecheckt)

| Exp. | Inhalt | Ergebnis |
|---|---|---|
| Y-1 | Unit-Tests in 7 Zeitzonen (Europe/Zurich, America/New_York, Pacific/Auckland, America/Sao_Paulo, Asia/Kolkata, Pacific/Kiritimati, America/St_Johns) | 96/96 grün in jeder Zone |
| Y-2 | E2E vollständig in einer Kopie des Repos (Chrome 158, Playwright 1.63) | 45/45 grün in 2 min 7 s; Fixture-Satz 360/362 (99,4 %) |
| Y-3 | `planweek` gegen eine unabhängige Referenz: alle 14 Wochenbeginne × 5720 aufeinanderfolgende Fenster ab Dez. 1999 (80 080 Fenster), in Europe/Zurich, America/New_York, Pacific/Apia, Australia/Lord_Howe. Geprüft: KW = ISO-KW mit den meisten Mahlzeiten (Gleichstand: spätere), `periodStart` jeder Mahlzeit = Fensterbeginn, Format der Bezeichnung | 0 Abweichungen (Jahreswechsel, Sommerzeit, 53-Wochen-Jahre) |
| Y-4 | E2E-Skript: «Drucken» öffnen, dann Wochenbeginn Freitag Abend, dann «Wochenübersicht» | Titel «KW 50 · 7.–14. Dez. 2026»; Spalten «Freitag 7. Dez.», «Montag 7. + 14. Dez.», «Dienstag 11. Dez.»; Pizza (Fr 11.12. Abend) steht unter «Dienstag», Reis (Mo 7.12. Mittag) fehlt. Die Woche zeigt korrekt «KW 50 · 4.–11. Dez. 2026» (R-01) |
| Y-5 | Zwei Tabs; Tab B stellt den Wochenbeginn auf Freitag Abend | Tab B «KW 50 · 4.–11. Dez. 2026»; Tab A nach dem `storage`-Ereignis «KW 50 · 7.–14. Dez. 2026», erstes Feld «Montag Abend 7.12.» (R-01) |
| Y-6 | Update-Pfad mit nachgebautem `_site` (BUILD `v1` → `v2`, geänderte `js/version.js`), Kontext mit Service Worker | Hinweis «Neue Version verfügbar.» erscheint; «Neu laden» → genau 1 Reload; danach nur Cache `wochentisch-1.0.0-v2`, neue Datei aus dem Cache, localStorage unverändert. Zweiter Deploy nur mit neuem `BUILD` (keine App-Änderung) → Hinweis erscheint ebenfalls (R-02, R-03) |
| Y-7 | Schritt «App-Dateien zusammenstellen» aus `pages.yml` lokal ausgeführt | `sed`/`grep` greifen; `_site` 540 KB, 51 Dateien, ohne `tests/`, `docs/`, `package.json` |
| Y-8 | Randfälle `parseImport`/`loadState` (Node) | Import mit `"_dropped": 1000000` → `cleaned` = 1 000 000; Schema-1-Datei mit `meals` bzw. Schema-2-Datei mit `weeks` → Inhalt still verworfen, `cleaned` 0; nach Laden von Schema 1 und erstem Speichern existiert nur noch `wochentisch:data` (Schema 2), keine Sicherung; eine Bereinigung beim Laden wird nicht gespeichert → Meldung bei jedem Start (R-05) |
| Y-9 | Fixtures neu kodiert: Chrome `OffscreenCanvas.convertToBlob` JPEG 0,5 (EXIF-Fixture unverändert) bzw. Pillow q 60/45/35; Erkennung über `scanFile` + `analyze` wie `scan-set.e2e.mjs` (24 Satzbilder + grau, schräg, hochkant, Fr Abend = 367 Kärtchen) | Original: 44,0 MB, 365/367. Chrome 0,5: **13,0 MB, 366/367 (99,7 %)**, 0 Falschlesungen; Fehlerfälle (Ecke fehlt → 243, zwei Ecken → 240/241, ohne Raster, leer, 1 ausserhalb) unverändert. Pillow q60: 24 MB / 99,2 %; q45: 13,1 MB / 99,5 %; q35: 10,5 MB / 99,2 % (R-04) |
| Y-10 | Lastdaten NFR-27 (240 Gerichte, 520 volle Wochen, 50 Vorlagen; 571 000 Zeichen), «Gericht hinzufügen» per `commit` bis zum nächsten Frame | CPU 1×: 39–82 ms; CPU 4× (CDP-Drosselung): 104–227 ms; davon `render` 17–94 ms, `saveState` 5–32 ms, `structuredClone` (Undo-Snapshot) 8–43 ms; Gerichteliste öffnen 82–255 ms (R-13) |
| Y-11 | `cardPages` mit 240 Gerichten × 20 Exemplaren (Node) | 4800 Kärtchen, 45 Seiten, 49 ms, 4,9 MB HTML; wird bei jedem Rendern der Druckansicht vollständig erzeugt (R-08) |
| Y-12 | Git-Objekte (`git rev-list --objects --all`) | 58,5 MB Blobs, davon Fixtures 44,0 MB, Bilder in `docs/` 13,0 MB; noch nichts gepusht |

### 10.2 Gesamturteil

Die Umsetzung ist gut. Die reine Logik ist korrekt und gut getestet: `planweek` hält einer erschöpfenden Prüfung über 110 Jahre und alle 14 Wochenbeginne stand (Y-3), iCal ist zeitzonenunabhängig (Y-1), Migration 1 → 2 und `parseImport` liefern die geforderten Codes. Modulgrenzen, CSP (wörtlich wie 5.2), Escaping über `html`/`toMarkup`, Precache und Update-Pfad (Y-6) entsprechen der Architektur. Alle 96 Unit- und 45 E2E-Tests sind grün (Y-1, Y-2).
Es gibt **keinen kritischen** Befund. **Ein hoher** Befund betrifft die Wochenübersicht nach einem Wechsel des Wochenbeginns (R-01, falscher Ausdruck). Die mittleren Befunde betreffen fehlende Tests für den Update-Pfad, die Repository-Grösse (vor dem ersten Push zu lösen), die Datensicherung bei Migrationen, die Vorbereitung der geplanten Ebenen, den Speicherbedarf der Erkennung auf dem iPhone und die bisher nie ausgeführten CI-Workflows.

Zählung: kritisch 0 · hoch 1 · mittel 6 · niedrig 7.

### 10.3 Befunde

**R-01 · hoch · Gespeicherte Wochenanfänge werden nach einem Wechsel des Wochenbeginns nicht neu ausgerichtet**
- Ort: `js/ui/views/print.js:34` (`overviewStart` wird einmal gesetzt und nie neu ausgerichtet), `js/ui/views/print.js:52–58` (`overviewData` bildet Tag und Datum der Spalten arithmetisch: `addDaysIso(start, col)`, `WEEKDAYS[(ws().day + col) % 7]`), `js/ui/views/more.js:260–265` (`setWeekStart` setzt nur `app.ui.start`), `js/app.js:284–289` (`storage`-Ereignis lädt Daten, lässt `app.ui.start`, `app.ui.print`, `app.ui.lastUndo` stehen); ebenso `app.ui.scan.other` (`scan.js:114`).
- Befund: Wer «Drucken» schon einmal geöffnet hat und danach den Wochenbeginn ändert, druckt eine Wochenübersicht mit falschem Fenster und falschen Spaltenköpfen (Wochentag ≠ Datum), Mahlzeiten stehen unter falschen Tagen oder fehlen (US-38 AK5, DA-01). Ein zweiter Tab zeigt nach der Änderung ein Fenster, das kein gültiger Planwochen-Beginn ist; «Vorherige/Nächste Woche» behält den Versatz. Das `storage`-Ereignis lässt zudem den Undo-Snapshot des eigenen Tabs stehen: «Rückgängig» würde die Änderungen des anderen Tabs überschreiben.
- Beleg: Y-4, Y-5.
- Korrektur:
  1. `planweek.alignStart(iso, setting)` = Beginn der Planwoche, die an diesem Datum die Mahlzeit des Wochenbeginns enthält (`periodStart(iso, setting, setting.meal)`; ein bereits gültiger Beginn bleibt unverändert, ein Montag bei Fr Abend wird zum vorangehenden Freitag), mit Unit-Test für alle 14 Wochenbeginne (Idempotenz und Altwert aus jedem anderen Wochenbeginn).
  2. Jeder gespeicherte Fensterbeginn (`app.ui.start`, `app.ui.print.overviewStart`, `app.ui.scan.other`, `data`-Felder offener Wochenwähler) wird beim Lesen über `alignStart` geführt; zusätzlich setzt eine zentrale Funktion `onWeekStartChanged()` (aufgerufen von `setWeekStart`, Import, «Alle Daten löschen» und dem `storage`-Ereignis) `app.ui.start` auf die aktuelle Planwoche und `app.ui.print.overviewStart` auf `null`.
  3. `storage`-Ereignis: zusätzlich `app.ui.lastUndo = null`, `app.ui.selected = null`.
  4. `overviewData` bildet Tag und Datum jeder Spalte ausschliesslich aus `gridCells()` (Wochentag und Daten der Zellen), nicht arithmetisch. Die Funktion wird als reine Funktion `overviewColumns(start, setting, lookup)` nach `print.js` (oder `planweek.js`) verschoben und unit-getestet (Fr Abend ab 4.12.2026: erste Spalte «Freitag», «4. + 11. Dez.»).
  5. E2E (F12-Variante): «Drucken» öffnen → Wochenbeginn Freitag Abend → «Wochenübersicht»: Titel «KW 50 · 4.–11. Dez. 2026», Pizza unter «Freitag … Abend». Zweiter Test mit zwei Seiten im selben Kontext (Y-5): Tab A zeigt danach «KW 50 · 4.–11. Dez. 2026».

**R-02 · mittel · Update-Pfad des Service Workers ist nicht automatisiert getestet**
- Ort: `tests/e2e/f09.e2e.mjs` (prüft nur Offline), `docs/dod-status.md` 9.2 «Offline / Update» (✅).
- Befund: NFR-12 verlangt «Manuell + Playwright», US-34 AK2 den Hinweis statt stillem Wechsel. Das Verhalten ist heute korrekt (Y-6), aber ohne Regressionstest; der DoD-Status ✅ ist nicht belegt.
- Korrektur:
  1. Den Zusammenbau von `_site` aus `pages.yml` in ein Skript `tests/tools/build-site.mjs` (Node, ohne Abhängigkeiten; Argumente Zielordner und BUILD) auslagern; `pages.yml` ruft dieses Skript auf (eine Quelle für Deploy und Test).
  2. Neuer Test `tests/e2e/f09b.e2e.mjs` (V1): `_site` mit BUILD `v1` in ein Temp-Verzeichnis bauen, mit `startServer({ root })` ausliefern, Service Worker erlauben, `controller` abwarten; dann BUILD `v2` und eine geänderte Datei schreiben, `registration.update()`; erwartet: Status «Neue Version verfügbar.», nach «Neu laden» genau ein `load`, `caches.keys()` = `['wochentisch-1.0.0-v2']`, `wochentisch:data` byte-gleich. Zusätzlich: ohne Klick bleibt die alte Version aktiv (kein stiller Wechsel nach 3 s).
  3. `docs/dod-status.md` bis dahin auf ⚠️.

**R-03 · niedrig · Jeder Commit auf `main` erzeugt einen Update-Hinweis, auch ohne App-Änderung**
- Ort: `.github/workflows/pages.yml:33–35`.
- Befund: `BUILD` = Commit-Hash. Ein Commit, der nur `docs/` oder `tests/` ändert, erzeugt einen neuen Cache-Namen, lädt alle Dateien neu und zeigt «Neue Version verfügbar» (Y-6, zweiter Teil).
- Korrektur: `BUILD` = erste 10 Hex-Zeichen eines SHA-256 über alle Dateien in `_site` **vor** der Ersetzung (Pfad + Inhalt, sortiert), im Skript aus R-02 berechnet, z. B. `find . -type f -print0 | sort -z | xargs -0 sha256sum | sha256sum | cut -c1-10` im Ordner `_site`. Gleicher Inhalt → gleicher `BUILD` → kein Hinweis. 7.3 gilt sinngemäss (Build = Inhalts-Hash statt Commit-Hash).

**R-04 · mittel · Repository-Grösse: Fixtures 44 MB im Verlauf (vor dem ersten Push lösen)**
- Ort: `tests/fixtures/*.jpg`, `tests/fixtures/set/*.jpg`; `tests/tools/make-fixtures.mjs:100` (`quality: sc.quality ?? 0.85`); Commits `590aafb` … `d62d02f`.
- Befund: Die Testfotos belegen 44 MB (Y-12), weil sie mit JPEG 0,85 bzw. 0,8 und künstlichem Rauschen gespeichert sind. Jeder CI-Lauf klont sie zweimal (unit, e2e); nach dem ersten Push bleiben sie dauerhaft im Verlauf. Die Erkennung braucht diese Qualität nicht: Mit JPEG 0,5 sinkt die Grösse auf 13 MB bei gleicher oder besserer Erkennungsrate und unveränderten Fehlerfällen (Y-9).
- Korrektur:
  1. `make-fixtures.mjs`: Vorgabe `quality: 0.5` (Chrome-Canvas). Auflösung bleibt (F5/F6 12 MP gemäss F5-Testdaten, Satz 8 MP gemäss NFR-07 «Foto ≥ 8 MP»); Anzahl bleibt 24 (NFR-07: ≥ 20 Fotos, ≥ 300 Kärtchen). Rauschen bleibt (Realismus).
  2. Alle Fixtures neu erzeugen (`npm run fixtures`); damit ist auch E-D7 erledigt (Texte «Wochenbeginn: …», Start/Ende auf den Fotos aktuell). Danach `scan-set.e2e.mjs`, F5, F6, F12: Rate ≥ 98 %, 0 Falschlesungen. Erreicht ein Bild das nicht, nur dieses mit `quality: 0.6` in `scenes.json`.
  3. **Vor dem ersten Push** den Verlauf bereinigen, sonst bleiben die 44 MB für immer im Repository: Fixture-Dateien in den Commits `590aafb` … HEAD durch die neuen ersetzen (z. B. `git filter-branch --tree-filter '<Skript ausserhalb des Repos, das tests/fixtures ersetzt>' 90d3d69..HEAD`, danach `git count-objects -vH` nach `git gc --prune=now` prüfen). Entscheid und Ausführung: Projektleitung (Verlauf umschreiben), Vorbereitung: Entwicklung. Ziel: Blobs gesamt ≤ 30 MB.
  4. Nicht gewählt: Erzeugung in CI (Pixel hängen von der Chrome-Version ab → Erkennungsrate und damit Testergebnis nicht mehr reproduzierbar, + ca. 2 min je Lauf) und Git LFS (Bandbreitenkontingent bei jedem CI-Checkout, zusätzliches Werkzeug). Hinweis an das Design: Die Bilder in `docs/design/` und `docs/screenshots/` (13 MB, einzelne PNG 3–7 MB) verlustfrei optimieren oder verkleinern.

**R-05 · mittel · Migration ohne Sicherung, Bereinigung nicht gespeichert, `_dropped` von aussen steuerbar**
- Ort: `js/persist.js:37–39`, `js/model.js:23` und `:202` (`_dropped` wird aus den Rohdaten übernommen), `js/app.js:246–255` (`loadAll` speichert nicht).
- Befund: (a) Nach einem Update mit Schema-Wechsel überschreibt der erste `commit` die alten Rohdaten; gibt es einen Fehler in einer Migration, ist der Originalzustand weg (NFR-26 «nie verworfen»). (b) Ein beim Laden bereinigter oder migrierter Zustand wird erst beim nächsten `commit` gespeichert; bis dahin erscheint «n Einträge bereinigt» bei jedem Start. (c) Eine Importdatei kann `_dropped` setzen und damit eine beliebige Zahl «bereinigter» Einträge melden. (d) Ein Schema-1-Feld `meals` bzw. ein Schema-2-Feld `weeks` wird still verworfen und nicht gezählt.
- Beleg: Y-8.
- Korrektur:
  1. `migrate()` liefert die Zahl verworfener Einträge getrennt (`{ raw, dropped }` oder `migrate(raw, …, counter)`); `_dropped` wird aus Eingabedaten nie gelesen (vor `migrate` löschen). Test: Import mit `_dropped: 1000000` → `cleaned` 0.
  2. `loadState` liefert zusätzlich `migratedFrom` (Schema der Rohdaten, wenn < `SCHEMA`) und `raw`. `app.js`: vor dem ersten Speichern eines migrierten Zustands Rohtext unter `wochentisch:backup-schema-<n>` sichern (Fehler ignorieren; `resetAll` löscht ihn über das Präfix). Danach einmal speichern (ohne Undo), ebenso nach `cleaned > 0`; die Meldung erscheint dann genau einmal.
  3. `normalize` zählt bekannte, aber im Schema nicht vorgesehene Datenfelder (`weeks` in Schema 2, `meals` in Schema 1 vor der Migration) als je 1 bereinigt.
  4. Eingefrorene Datei `tests/fixtures/schema-1.json` (gültiger Export im Format 1.0 mit 2 Wochen, 1 Vorlage, `blanks`, `retired`, Einstellungen) mit erwartetem Zustand nach Migration als Unit-Test (Regel 4.3). Bisher wird die Migration nur mit handgebauten Objekten und fehlerhaften F8-Dateien geprüft.

**R-06 · mittel · Vorbereitung der Ebenen (feste Menüs, Standardwochen im Zyklus, Überschreibungen) ist erst lesend umgesetzt**
- Ort: `js/store.js:224–262` (Schreiboperationen arbeiten mit Indizes der **gespeicherten** Liste), `:265–268` (`clearPeriod` löscht Schlüssel), `:285–290` (`pruneEmpty`), `:97–114` (`deleteDish`, `usage` kennen nur `meals`); `js/model.js:197` (`normalize` verwirft leere Listen).
- Befund: Alle Ansichten lesen korrekt über `effectiveMeal` (PL-9 erfüllt, geprüft per `grep`). Sobald effektive und gespeicherte Liste auseinanderfallen, sind aber alle Schreibwege falsch: Indizes aus der Anzeige treffen die falsche Liste; «Woche leeren» und «Ersetzen» (Kopieren, Vorlage, Foto-Import) würden durch Löschen der Überschreibung die Standardwoche **sichtbar machen** statt zu leeren; `usage`/`deleteDish` übersehen Ebenen.
- Korrektur (jetzt, ohne Verhaltensänderung, damit die Ebenen später nur `effectiveMeal` und eine Schreibfunktion ändern):
  1. Eine einzige Schreibstelle `editMeal(s, date, meal) → Array` (heute = bisheriges `list()`; später: Kopie der effektiven Liste als Überschreibung anlegen, «copy on write»). Alle Mutatoren (`addToMeal`, `removeFromMeal`, `moveInMeal`, `moveBetweenMeals`, `setPeriodItems`) holen ihre Liste nur darüber; Indizes sind immer Indizes der effektiven Liste.
  2. `setMeal(s, date, meal, ids)` als zweite Schreibstelle; `clearPeriod` ruft `setMeal(…, [])`. Heute entfernt `setMeal` bei `[]` den Schlüssel; später speichert es `[]` als «bewusst leer».
  3. Hilfsfunktion `forEachStoredList(s, fn)` für `usage`, `deleteDish` und künftige Ebenen.
  4. Festlegung für Schema 3 (hier verbindlich, Umsetzung mit den Ebenen): Schlüssel fehlt = erbt aus der Ebene darunter, `[]` = bewusst leer. `pruneEmpty` und `normalize` behalten dann `[]` in der Überschreibungs-Ebene. Ob Kopieren, Vorlage und Foto-Import die effektiven Listen als Überschreibung schreiben (heute: ja, über `getPeriodItems`), bestätigt das RE.
  5. `planweek.periodsBetween(aStart, bStart)` (ganze Planwochen, UTC) als Grundlage für «Standardwoche n im Zyklus ab Ankerdatum».
  6. Unit-Test mit einem Test-`effectiveMeal`, das eine feste Liste liefert: Entfernen/Verschieben über Anzeige-Indizes ergibt die erwartete Überschreibung.

**R-07 · mittel · Speicherbedarf der Erkennung auf dem iPhone nicht begrenzt; Dekodier-Fallback ohne Nutzen**
- Ort: `js/scan-worker.js:54` (Dekodierung in voller Auflösung), `:14–27` (OffscreenCanvas je Stufe, nicht freigegeben), `js/ui/scan-client.js:61` (Fallback ruft dieselbe API im Hauptthread).
- Befund: Ein 48-MP-Foto belegt dekodiert 192 MB (RGBA), dazu die Stufen-Canvases (2400 px: 17 MB) und `ImageData`. Safari begrenzt den Canvas-Speicher je Seite; OffscreenCanvas werden erst bei der Speicherbereinigung frei. Risiko R-05 der Anforderungen (Absturz/Neuladen) ist damit nur auf dem Gerät prüfbar. Der Fallback bei `decode` nutzt `createImageBitmap(file)` wie der Worker und hilft bei HEIC aus «Dateien» nicht.
- Korrektur:
  1. Nach jeder Stufe `cv.c.width = cv.c.height = 0` und Referenzen auf `ImageData` lösen.
  2. Bildgrösse vor dem Dekodieren aus dem Dateikopf lesen (reine Funktion `imageSize(bytes)` für JPEG-SOF und PNG-IHDR in `scan-logic.js`, mit Unit-Test; EXIF-Orientierung 5–8 vertauscht Breite/Höhe). Ist die lange Seite > 2 × 2400 px, mit `createImageBitmap(file, { imageOrientation: 'from-image', resizeWidth, resizeHeight, resizeQuality: 'high' })` direkt auf lange Seite 2400 px dekodieren; sonst wie bisher. Die Stufen arbeiten danach auf diesem Bitmap (`scale` relativ zum Original weiterhin korrekt melden).
  3. Fallback im Hauptthread über `<img>` + `img.decode()` + `createImageBitmap(img)` (nutzt den Bilddecoder der Seite, auch für HEIC), Bitmap transferieren; bei Abbruch Bitmap schliessen.
  4. Manuelle Abnahme 6.5 ergänzen: 48-MP-Foto (iPhone Pro, Einstellung «48 MP») und HEIC aus «Dateien»: Prüfansicht < 8 s (NFR-05), kein Neuladen der Seite.

**R-08 · niedrig · Druckansicht erzeugt alle Seiten bei jedem Rendern; Druckbereich wird nicht geleert**
- Ort: `js/ui/views/print.js:230` (`currentJob` bei jedem `render`), `js/ui/print-run.js:31` (kein `afterprint`).
- Befund: Bei 240 Gerichten × 20 Exemplaren werden pro Tipp auf «mehr» 45 Seiten (4,9 MB HTML, 49 ms in Node, Y-11) erzeugt, angezeigt wird eine. Nach dem Druck bleiben alle Seiten im DOM; ein späterer Druck über das Safari-Menü druckt den letzten Auftrag (3.9 verlangt Leeren nach `afterprint`).
- Korrektur: Für die Vorschau nur `items.length` und die sichtbare Seite erzeugen (`cardPages(items, { only: sheet })` oder Seitenzahl aus `Math.ceil(n / SHEET.perPage)`); alle Seiten erst in der Aktion «Drucken». In `runPrint` einmalig `addEventListener('afterprint', …)` → `root.innerHTML = ''`.

**R-09 · niedrig · `raw()` mit Daten aus dem Zustand**
- Ort: `js/ui/views/print.js:129` (`raw(\`data-id="${d.id}"\`)`), `js/ui/icons.js:4–5` (`ic`/`glyph` setzen `id` und Kategorie ungeprüft in `raw`).
- Befund: Heute ungefährlich, weil `normalize` IDs (`ID_RE`) und Kategorien (Enum) erzwingt, verstösst aber gegen 5.1 / DoD 6 («kein `raw()` mit Nutzerdaten») und hängt an einer entfernten Prüfung.
- Korrektur: Attribut über `html\`data-id="${d.id}"\``; `glyph` nimmt nur Schlüssel aus `CATEGORY_KEYS`/`'blank'` an (sonst `'haupt'`), `ic` escaped `id` und `cls` mit `esc`.

**R-10 · niedrig · Wartbarkeit: Duplikate, tote Pfade, Kopplung, Texte ausserhalb `texts.js`**
- Ort und Befund:
  - Datum als lokales ISO viermal von Hand: `js/app.js:75`, `js/app.js:142`, `js/ui/views/week.js:51`, `js/ui/views/more.js:34` → `dates.isoDate`.
  - Zwei Datumsmodule mit überlappender Aufgabe: `dates.js` (lokale `Date`) und `planweek.js` (UTC); ISO-Woche doppelt (`dates.isoWeek`, `planweek.isoWeekOf`), Wochentage doppelt (`layout.DAYS`/`dates.WEEKDAYS`, `layout.DAYS_SHORT`/`planweek.WEEKDAYS_SHORT`, `layout.MEALS`/`planweek.MEAL_LABEL`). `isValidIsoDate` hängt von der Zeitzone ab (lokale `Date`), `planweek` nicht.
  - Ungenutzte Exporte (nur Tests oder gar nicht): `dates.weekLabel`, `weekLabelParts`, `weekShort`, `mondayOf`, `addWeeks`, `dayTitle`, `isoWeekYear`, `layout.DAYS_SHORT`, `MM_PER_INCH`, `planweek.isPeriodStart`, `mealIndex`, `ics.ICS_MIME`.
  - Toter Code: `week.js:64` und `:81` (`common`, `void common`), `week.js:264` (Ternär mit zwei gleichen Zweigen), `overlay.js:47` (`void CORNER_IDS[i]`).
  - Ansichten importieren Bausteine aus einer anderen Ansicht: `scan.js` und `print.js` holen `seg`, `weekPicker`, `weekPickerActions` aus `views/week.js`; `nameDialog` ebenso.
  - Sichtbare Texte im Code (NFR-32): `overlay.js:85` («ausserhalb»), `week.js:162` («, heute»), Dateiname `app.js:137`.
- Korrektur: Eine Datumsschicht: `planweek.js` (UTC) wird die Quelle für Wochentage, Mahlzeit-Namen und ISO-Woche; `dates.js` behält nur Formatierung und `isoDate`/`parseIso`; `isValidIsoDate` über `Date.UTC`. Ungenutzte Exporte und Tests dazu entfernen (bzw. Tests auf `planweek` umstellen). Gemeinsame Bausteine nach `js/ui/components.js`. Texte nach `texts.js`. `ICS_MIME` in `week.js:393` verwenden (I-05).

**R-11 · mittel · CI-Workflows wurden nie auf GitHub ausgeführt**
- Ort: `.github/workflows/test.yml`, `.github/workflows/pages.yml`.
- Befund: Lokal ist alles grün (Y-1, Y-2, Y-7), auf GitHub lief noch kein Workflow. Offene Risiken: anderer Chrome-Stand auf `ubuntu-latest` mit `executablePath` (Playwright 1.63), andere Systemschriften (Schriftmasse beeinflussen die Überlauf-Prüfung der Kärtchen-Namen und PDF-Positionen), keine Zeitlimits, kein manueller Start, Artefakte werden bei jedem Lauf hochgeladen (7.1: nur bei Fehler), Push + Pull Request auf denselben Branch laufen doppelt.
- Korrektur:
  1. `test.yml`: `workflow_dispatch:` ergänzen; `timeout-minutes` (unit 10, e2e 20, webkit 20); vor E2E `google-chrome --version` und die Playwright-Version ausgeben; Upload nur `if: failure()`; `concurrency: { group: tests-${{ github.ref }}, cancel-in-progress: true }`.
  2. Erster Lauf auf einem Branch (nicht `main`), bevor `pages.yml` deployt (Projektleitung beim ersten Push). Scheitern Prüfungen nur wegen Schriftmassen, Toleranz begründet anpassen, nicht die Prüfung entfernen.
  3. Zeitzone ist korrekt gelöst (Node über `TZ`, Browser über `timezoneId`); bleibt so.

**R-12 · niedrig · Phase 2 (Capacitor): Adapter noch nicht asynchron, Druck über das DOM**
- Ort: `js/platform.js:4–31` (synchroner Speicher), `js/ui/print-run.js` (füllt `#print-root`, dann `platform.print()`), `new File(…)` in `app.js:137`, `views/week.js:393`, `views/more.js:41`; `platform.canPrint()` ist in WKWebView `true`, obwohl `window.print()` dort nicht druckt.
- Befund: 7.4 ist weitgehend eingehalten (relative Pfade, Service Worker optional, CSP ohne Hosts, Plattformzugriffe überwiegend gekapselt). Capacitor Preferences ist asynchron, ein Druck-Plugin braucht HTML statt DOM.
- Korrektur: `await platform.init()` am Anfang von `boot()` (Web: sofort erfüllt; Capacitor: Speicher in eine Map vorladen, Schreiben im Hintergrund). Signatur `platform.print({ html, orientation })`; `print-run.js` übergibt die Seiten statt selbst zu drucken (Web-Adapter füllt `#print-root` wie heute). `platform.shareFile({ name, type, text })` ersetzt die drei `new File(…)`-Stellen.

**R-13 · niedrig · NFR-06 nicht gemessen**
- Ort: `tests/e2e/*` (keine Messung «Hinzufügen/Entfernen < 100 ms», «Liste mit 240 Einträgen»).
- Befund: Mit Lastdaten NFR-27 liegt ein `commit` ungedrosselt bei 39–82 ms, bei 4-facher CPU-Drosselung bei 104–227 ms; Hauptkosten sind Rendern der ganzen Ansicht und der Undo-Snapshot (Y-10). Auf aktuellen iPhones voraussichtlich ausreichend, aber ungeprüft.
- Korrektur: E2E-Messung in F2 oder F3 mit Lastdaten NFR-27 (ungedrosselt, Chrome): Hinzufügen und Entfernen < 100 ms bis zum nächsten Frame, Gerichteliste öffnen < 300 ms. Undo-Snapshots nur bei Aktionen mit `undoLabel` (ist so) – keine weitere Optimierung, solange die Messung grün ist.

**R-14 · niedrig · Sperrzustand «neuere Daten» bleibt nach «Alle Daten löschen» bestehen**
- Ort: `js/ui/views/more.js:104–127` (`resetData` setzt `app.readOnly` nicht zurück).
- Befund: Nach dem Löschen im Zustand `newer` verweigert jeder `commit` das Speichern bis zum nächsten Neuladen.
- Korrektur: `resetData` setzt `app.readOnly = false` und ruft `onWeekStartChanged()` (R-01). Import im Zustand `newer` ist erlaubt und hebt die Sperre ebenfalls auf (Ersetzen der Daten ist genau der Ausweg).

Geprüft und in Ordnung (keine Befunde): `planweek` inkl. Sommerzeit und Jahreswechsel (Y-3), `ics.js` (Faltung, Escape, DST in 7 Zonen, UID je Datum, Dateiname mit ISO-Jahr), Migration 1 → 2 (Wochen → Daten, Vorlagen → Positionen, `weekStart` Vorgabe), `parseImport`-Codes, `__proto__`-Schlüssel, Scan-Logik (G-01 … G-07 umgesetzt, Zusammenführung über Stufen, Kopien bleiben), klassischer Worker mit `terminate()` und Abbruch, Fehlermeldungen US-22, `persist` (corrupt/newer/quota), Speicherfehler sichtbar (F8), CSP wörtlich wie 5.2 und als erstes Element, keine Inline-Handler, `toMarkup` für jedes `innerHTML`, `PRECACHE` vollständig (Test), `cache: 'reload'`, alte Caches gelöscht, Update-Hinweis mit genau einem Reload (Y-6), BUILD-Ersetzung im Deploy (Y-7), reine Module ohne DOM (Test), Identität der Commits.

### 10.4 Abgleich Definition of Done (9.1)

| Nr. | Punkt | Status Entwicklung | Review |
|---|---|---|---|
| 1 | AK und Flows automatisiert grün (V1–V3) | ✅ | ✅ 45/45 (Y-2); Lücke: Wochenübersicht nach Wechsel des Wochenbeginns (R-01) |
| 2 | Korrekturen Kap. 2 umgesetzt | ✅ | ✅ stichprobenartig geprüft (G-01, G-02, G-03, I-02, S-01, S-02, S-04, P-01, W-02) |
| 3 | Unit-Tests je Fall aus 6.1, zwei Zeitzonen | ✅ | ⚠️ grün in 7 Zonen; fehlend: eingefrorene Schema-1-Datei, `_dropped` (R-05) |
| 4 | Keine Konsolenfehler, keine fremden Requests | ✅ | ✅ |
| 5 | Rollen/Namen, Touch-Ziele, Dialoge | ✅ | ✅ (E2E; nicht vertieft geprüft) |
| 6 | Escaping, kein `raw()` mit Nutzerdaten | ✅ | ⚠️ R-09 |
| 7 | Texte zentral, kein Eszett, Datumsformate | ✅ | ⚠️ einzelne Texte im Code, doppelte Datumslogik (R-10) |
| 8 | `PRECACHE`, `VERSION` | ✅ | ✅ |
| 9 | Geometrie nur in `layout.js`, Fixtures aktuell | ⚠️ | ⚠️ Neu-Erzeugung mit R-04 erledigen |
| 10 | Keine Laufzeitabhängigkeit, `vendor/` unverändert | ✅ | ✅ |
| 11 | Keine Personendaten, Identität, nicht gepusht | ✅ | ✅ |
| 12 | Abweichungen begründet | ✅ | ✅ (`entscheide-entwicklung.md`); E-D1 (Routen) und E-D2 (Zeitfelder) aus Architektursicht angenommen |

Checkliste 9.2 – Abweichungen vom Status der Entwicklung: «Offline / Update» ⚠️ (R-02, Test fehlt); «Daten: Speicherfehler, Migration» ⚠️ (R-05); «Struktur: Plattform-APIs nur in `platform.js`» ✅ mit den begründeten Ausnahmen Service-Worker-Registrierung, `matchMedia` für das Layout und Router in der UI-Schicht, für Phase 2 R-12; «Scan: Bitmaps freigegeben» ⚠️ (R-07, Canvases); «Workflows» ⚠️ (R-11, nie auf GitHub gelaufen). Alle übrigen Punkte bestätigt.

### 10.5 Reihenfolge und Nachprüfung

1. Vor dem ersten Push: R-04 (Fixtures neu, Verlauf bereinigen), R-01.
2. Vor dem Deploy der Testversion: R-02, R-03, R-05, R-11.
3. Vor der manuellen Abnahme auf dem Gerät: R-07.
4. Vor Beginn der Ebenen (Standardwochen): R-06.
5. Laufend, spätestens Release 1.0: R-08, R-09, R-10, R-12, R-13, R-14.

Die Architektur prüft R-01, R-02, R-04, R-05 und R-06 nach (Iteration 2); die übrigen über `docs/dod-status.md` und die Tests.

---

## Anhang A: `tests/tools/make-fixtures.mjs`

Voraussetzungen: `print.js` exportiert `cardHtml(item, x, y)` und `rasterPage()`; `css/print.css` enthält die Regeln für `.pg`, `.ab`, `.card`. Der Prototyp wurde mit dem Startcode (zusätzlich exportiertem `cardHtml` und einem minimalen `print.css`) in Chrome 158 ausgeführt; alle 7 Fixtures erfüllten die Erwartungen (X-6).

```js
// Erzeugt synthetische Scan-Fotos aus der echten Druckseite (js/print.js + css/print.css).
// Aufruf: node tests/tools/make-fixtures.mjs [szenen.json] [--only name]
// Ausgabe: tests/fixtures/<name>.jpg + <name>.truth.json (erwartete Felder).
// Keine echten Fotos, keine Personen, keine Wohnräume: Hintergrund ist ein CSS-Verlauf.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'tests/fixtures');
const require = createRequire(import.meta.url);
let pw;
try { pw = require('playwright'); } catch { pw = createRequire(process.env.PLAYWRIGHT_DIR || '/opt/npm-tools/node_modules/')('playwright'); }

const args = process.argv.slice(2);
const scenesFile = args.find((a) => a.endsWith('.json')) || path.join(ROOT, 'tests/tools/scenes.json');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const SCENES = JSON.parse(fs.readFileSync(scenesFile, 'utf8')).filter((s) => !only || s.name === only);
fs.mkdirSync(OUT, { recursive: true });

// ---------- kleiner statischer Server (nur Projektordner + zwei Hilfsseiten) ----------
const TYPES = { '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.css': 'text/css', '.png': 'image/png' };
const PAGES = { '/__scene.html': sceneHtml(), '/__warp.html': warpHtml() };
const flat = new Map();
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');
  if (PAGES[u.pathname]) { res.writeHead(200, { 'content-type': 'text/html' }); return res.end(PAGES[u.pathname]); }
  if (u.pathname.startsWith('/__flat/')) { res.writeHead(200, { 'content-type': 'image/png' }); return res.end(flat.get(path.basename(u.pathname))); }
  const f = path.join(ROOT, path.normalize(decodeURIComponent(u.pathname)));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
  res.end(fs.readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const chrome = process.env.CHROME_PATH || (fs.existsSync('/usr/bin/google-chrome') ? '/usr/bin/google-chrome' : undefined);
const browser = await pw.chromium.launch({ executablePath: chrome });

for (const sc of SCENES) {
  // 1) Flache Seite (A4 quer) mit platzierten Kärtchen, ca. 12 px/mm
  const p1 = await browser.newPage({ viewport: { width: 1123, height: 794 }, deviceScaleFactor: 3.2 });
  await p1.goto(`${base}/__scene.html#${encodeURIComponent(JSON.stringify(sc))}`);
  await p1.waitForFunction(() => window.__ready === true);
  flat.set(sc.name + '.png', await p1.locator('#scene').screenshot({ omitBackground: !!sc.noRaster }));
  await p1.close();

  // 2) Perspektive per CSS-3D-Transform auf Holztisch-Verlauf, Ausgabe W×H Pixel
  const [W, H] = sc.size || [4000, 3000];
  const p2 = await browser.newPage({ viewport: { width: W / 4, height: H / 4 }, deviceScaleFactor: 4 });
  await p2.goto(`${base}/__warp.html#${encodeURIComponent(JSON.stringify({ ...sc, img: `/__flat/${sc.name}.png` }))}`);
  await p2.waitForFunction(() => window.__ready === true);
  const shot = await p2.screenshot({ type: 'png' });

  // 3) Licht, Rauschen, Unschärfe, Zuschnitt, Graustufen, JPEG (Canvas im Browser)
  const b64 = await p2.evaluate(postProcess, { png: shot.toString('base64'), sc });
  await p2.close();
  let jpeg = Buffer.from(b64, 'base64');
  if (sc.exifOrientation) jpeg = withExifOrientation(jpeg, sc.exifOrientation);
  fs.mkdirSync(path.dirname(path.join(OUT, sc.name)), { recursive: true });
  fs.writeFileSync(path.join(OUT, sc.name + '.jpg'), jpeg);
  fs.writeFileSync(path.join(OUT, sc.name + '.truth.json'), JSON.stringify({ expect: sc.expect ?? null, outside: sc.outsideCount ?? 0, missingCorners: sc.missingCorners ?? [] }, null, 2) + '\n');
  console.log('erzeugt', sc.name);
}
await browser.close();
server.close();

// ---------- im Browser ausgeführt ----------
async function postProcess({ png, sc }) {
  const bytes = Uint8Array.from(atob(png), (c) => c.charCodeAt(0));
  const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
  const cr = sc.crop || [0, 0, bmp.width, bmp.height]; // [x, y, w, h] in Pixeln
  const c = new OffscreenCanvas(cr[2], cr[3]);
  const x = c.getContext('2d');
  x.filter = `blur(${sc.blur ?? 1.2}px)`;
  x.drawImage(bmp, -cr[0], -cr[1]);
  x.filter = 'none';
  const id = x.getImageData(0, 0, c.width, c.height);
  const d = id.data;
  const [lr, lg, lb] = sc.light || [1, 0.93, 0.8]; // warmes Licht
  const n = sc.noise ?? 6;
  let seed = sc.seed ?? 42;
  const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < d.length; i += 4) {
    const px = (i / 4) % c.width;
    const shade = 0.8 + 0.2 * (px / c.width); // Helligkeitsverlauf
    const e = (rnd() + rnd() + rnd() - 1.5) * 2 * n;
    let r = d[i] * lr * shade + e, g = d[i + 1] * lg * shade + e, b = d[i + 2] * lb * shade + e;
    if (sc.gray) r = g = b = 0.299 * r + 0.587 * g + 0.114 * b;
    d[i] = r; d[i + 1] = g; d[i + 2] = b;
  }
  x.putImageData(id, 0, 0);
  let out = c;
  if (sc.exifOrientation === 6) { // gespeicherte Pixel = Anzeige 90° gegen den Uhrzeigersinn
    out = new OffscreenCanvas(c.height, c.width);
    const o = out.getContext('2d');
    o.translate(0, c.width); o.rotate(-Math.PI / 2); o.drawImage(c, 0, 0);
  }
  const blob = await out.convertToBlob({ type: 'image/jpeg', quality: sc.quality ?? 0.85 });
  const buf = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}

// ---------- Hilfsseiten ----------
function sceneHtml() {
  return `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="/css/print.css">
<style>html,body{margin:0;background:#fff} #scene{position:relative;width:297mm;height:210mm;background:#fff;overflow:hidden}</style>
<script src="/vendor/js-aruco2/cv.js"></script><script src="/vendor/js-aruco2/aruco.js"></script>
<div id="scene"></div><script type="module">
import { rasterPage, cardHtml } from '/js/print.js';
const sc = JSON.parse(decodeURIComponent(location.hash.slice(1)));
const scene = document.getElementById('scene');
if (!sc.noRaster) scene.innerHTML = rasterPage();
else { scene.style.background = 'transparent'; document.documentElement.style.background = document.body.style.background = 'transparent'; }
const host = scene.querySelector('section') || scene;
for (const c of sc.cards || []) {
  const t = document.createElement('div');
  t.innerHTML = cardHtml({ card: c.id, name: c.name || 'Gericht ' + c.id, cat: c.cat || 'haupt', blank: !!c.blank }, c.x, c.y);
  const el = t.firstElementChild;
  if (c.rot) { el.style.transformOrigin = 'center'; el.style.transform = 'rotate(' + c.rot + 'deg)'; }
  host.appendChild(el);
}
for (const o of sc.occlude || []) { // z. B. Teller über einer Ecke
  const d = document.createElement('div');
  Object.assign(d.style, { position: 'absolute', left: o.x + 'mm', top: o.y + 'mm', width: o.w + 'mm', height: o.h + 'mm', background: o.color || '#e8e4dc', borderRadius: '50%' });
  host.appendChild(d);
}
window.__ready = true;
</script>`;
}

function warpHtml() {
  return `<!doctype html><meta charset="utf-8"><style>
html,body{margin:0;height:100%;overflow:hidden}
body{background:linear-gradient(100deg,#8a5a32,#a0703f 40%,#7b4f2b);perspective:var(--p,1400px)}
img{position:absolute;left:50%;top:50%;width:var(--w,70vw);translate:-50% -50%;transform:var(--t);box-shadow:0 .5vw 1.5vw rgba(0,0,0,.35)}
</style><body><script type="module">
const sc = JSON.parse(decodeURIComponent(location.hash.slice(1)));
const img = new Image(); img.src = sc.img; document.body.append(img);
document.body.style.setProperty('--w', (sc.width ?? 70) + 'vw');
document.body.style.setProperty('--p', (sc.perspective ?? 1400) + 'px');
img.style.setProperty('--t', 'rotateX(' + (sc.tilt ?? 25) + 'deg) rotateZ(' + (sc.rotate ?? 10) + 'deg) translate(' + ((sc.shift || [])[0] ?? 0) + 'vw,' + ((sc.shift || [])[1] ?? 0) + 'vh)');
if (sc.noRaster) img.style.boxShadow = 'none';
await img.decode();
window.__ready = true;
</script>`;
}

/** Fügt nach dem SOI-Marker ein minimales EXIF-APP1-Segment mit Orientation ein. */
function withExifOrientation(jpeg, orientation) {
  const tiff = Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, orientation, 0, 0, 0, 0, 0, 0]);
  const payload = Buffer.concat([Buffer.from('Exif\0\0', 'binary'), tiff]);
  const len = payload.length + 2;
  return Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xe1, len >> 8, len & 255]), payload, jpeg.subarray(2)]);
}
```

Beispiel `tests/tools/scenes.json` (Ausschnitt; x/y = linke obere Kärtchenecke in mm auf der Rasterseite, Werte für das **neue** Raster mit `gridX = 41` neu berechnen: `x = gridX + Tag·colW + (colW − 29)/2`, `y = rowTop[Mahlzeit] + 2 + Position·15`):

```json
[
  { "name": "scan-schraeg", "tilt": 25, "rotate": 10, "width": 70, "outsideCount": 1,
    "cards": [ { "id": 0, "x": 42.57, "y": 40 }, { "id": 22, "x": 42.57, "y": 55 },
               { "id": 32, "x": 235.43, "y": 113, "rot": 180 }, { "id": 36, "x": 139.0, "y": 40, "blank": true },
               { "id": 25, "x": 268, "y": 60 } ],
    "expect": { "0M": [0, 22], "3M": [36], "6A": [32] } },
  { "name": "scan-ecke-fehlt", "tilt": 20, "rotate": -5, "missingCorners": [243],
    "occlude": [ { "x": 262, "y": 175, "w": 32, "h": 32 } ], "cards": [] },
  { "name": "scan-zwei-ecken", "crop": [0, 1500, 4000, 1500], "missingCorners": [240, 241], "cards": [] },
  { "name": "scan-hochkant-exif", "size": [3000, 4000], "width": 92, "rotate": 100, "exifOrientation": 6, "cards": [] }
]
```

## Anhang B: Hinweise zu js-aruco2 (für Entwicklung und Test)

- `Detector.detect(image)`: Graustufen → `adaptiveThreshold(grey, thres, 2, 7)` (Fenster fest, unabhängig von der Bildgrösse) → Konturen → `findCandidates(contours, image.width * 0.01, 0.05, 10)` (Mindest-Konturlänge 1 % der **Bildbreite**, Mindestkante 10 px) → Uhrzeigersinn → `notTooNear(10)` → `findMarkers(grey, candidates, 49)` (Entzerrung auf 49×49, 8 Zellen à 6 px, Otsu-Schwelle).
- `getMarker`: Randzellen müssen schwarz sein; Bits `1` = weiss; vier Drehungen werden geprüft; zurückgegebene `corners` sind so rotiert, dass `corners[0]` die Marker-Ecke oben links ist.
- `Dictionary.find`: exakter Treffer oder kleinste Distanz **< tau** (`tau = maxHammingDistance`).
- Laden: Browser-Hauptthread und klassischer Worker über globales `this`; Node nur über `vm.runInThisContext` (oder CommonJS `require`, nicht als ES-Modul).
