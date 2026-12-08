# Wochentisch

**Zur App:** https://goerks.github.io/wochentisch/

Auf iPhone/iPad in Safari öffnen → Teilen → «Zum Home-Bildschirm».

Wochentisch ist eine Web-App (PWA) für iPhone und iPad, mit der eine Familie Mittag- und Abendessen für die Woche plant – auf zwei Wegen:

- **Direkt in der App:** Bei einem Feld auf «Hinzufügen» tippen und Gerichte wählen.
- **Mit Kärtchen auf Papier:** Wochenraster und Gerichte-Kärtchen drucken, Kärtchen legen, das Raster fotografieren – die App erkennt die Kärtchen und übernimmt den Plan.

Die fertige Woche lässt sich als Kalenderdatei (.ics) in den Kalender übernehmen. Alles läuft auf dem Gerät: ohne Konto, ohne Server, ohne Tracking.

| Woche (iPhone) | Woche (iPad quer) | Erkannten Plan prüfen |
|---|---|---|
| ![Woche auf dem iPhone](docs/screenshots/woche-iphone.png) | ![Woche auf dem iPad](docs/screenshots/woche-ipad.png) | ![Prüfansicht nach dem Foto](docs/screenshots/scannen-pruefen-ipad.png) |

| Dunkel | Drucken | Gericht wählen |
|---|---|---|
| ![Woche dunkel](docs/screenshots/woche-iphone-dunkel.png) | ![Drucken](docs/screenshots/drucken-ipad.png) | ![Auswahl](docs/screenshots/auswahl-iphone.png) |

Alle Screenshots zeigen nur die mitgelieferten, frei erfundenen Beispielgerichte. Sie werden mit `node tests/tools/screenshots.mjs` erzeugt.

## Funktionen

- Woche mit 14 Feldern (Mittag/Abend), Wochenbeginn einstellbar (z. B. Freitag Abend), Vor/Zurück, «Heute»
- Gerichte mit Kategorie und Kärtchen-Nummer, Suche, Filter, Vorlagen, Woche kopieren und leeren, Rückgängig
- Druck: Wochenraster A4 quer, Kärtchen-Bögen A4 hoch (Anzahl pro Gericht, leere Kärtchen zum Selbstbeschriften), Wochenübersicht zum Aufhängen
- Foto-Import: Marker-Erkennung mit [js-aruco2](vendor/js-aruco2/SOURCE.txt) im Web Worker, Prüfansicht mit Overlay, unbekannte und leere Kärtchen direkt benennen
- Kalender-Export (.ics, Zeitzone Europe/Zurich), Teilen-Menü oder Download
- Datensicherung als JSON-Datei (Export/Import), offline nutzbar

## Installation auf iPhone und iPad

1. Die App-Adresse in **Safari** öffnen (GitHub Pages des Repositorys).
2. Unten (iPhone) bzw. oben (iPad) auf **Teilen** tippen.
3. **«Zum Home-Bildschirm»** wählen und **«Hinzufügen»** tippen.

Danach öffnet sich Wochentisch wie eine App, auch ohne Internet. Neue Versionen werden beim nächsten Start mit Internet geladen; die App meldet «Neue Version verfügbar» und lädt erst neu, wenn du es antippst.

## Drucken

- Im Druckdialog **«Tatsächliche Grösse» bzw. 100 %** wählen, nie «An Seite anpassen».
- Jede Druckseite hat eine **100-mm-Linie** – mit einem Lineal nachmessen.
- Raster und Kärtchen getrennt drucken (Raster quer, Kärtchen hoch). Raster auf normalem Papier (80–120 g/m²), Kärtchen auf dünnem, mattem Karton (160–250 g/m²).
- Schwarzweiss funktioniert für die Erkennung genauso; Farbe zeigt die Kategorien.
- Kärtchen genau auf der gestrichelten Linie ausschneiden, den weissen Rand um den Code stehen lassen.
- Nach einer Änderung des Wochenbeginns ein neues Wochenraster drucken.

Die vollständige Anleitung steht in der App unter «Drucken» → «Anleitung».

## Tipps für den Foto-Import

- Kärtchen ganz in die Felder legen, höchstens 4 pro Feld, nicht überlappen; die vier Ecken-Codes frei lassen.
- Raster flach hinlegen, hell und gleichmässig beleuchten, Blitz aus, keine Spiegelungen (keine glänzende Folie).
- Von oben fotografieren, etwa 30–40 cm Abstand, das Raster füllt das Bild fast ganz. Leicht schräg geht auch.
- In der Prüfansicht kontrollieren und übernehmen; «Rückgängig» stellt den alten Stand wieder her.

## Datenschutz

- Alle Daten bleiben **nur auf diesem Gerät** (localStorage). Es gibt kein Konto, keinen Server, kein Tracking und keine Werbung.
- Fotos werden nur kurz im Speicher ausgewertet, **nicht gespeichert und nicht übertragen**.
- Zur Laufzeit gehen keine Anfragen an fremde Server (Content Security Policy `default-src 'self'`).
- iOS kann Website-Daten löschen, wenn die App lange nicht benutzt wird – darum regelmässig unter «Mehr» → «Daten exportieren» sichern.

## Entwicklung und Tests

Kein Build-Schritt, keine Laufzeit-Abhängigkeiten: Vanilla JavaScript (ES-Module), HTML, CSS.

```sh
node tests/e2e/server.mjs 8080        # oder: python3 -m http.server 8080
# http://localhost:8080/  (auf localhost: ?today=2026-12-09 setzt das Datum)
```

Aufbau:

| Ordner | Inhalt |
|---|---|
| `js/` | reine Logik ohne DOM (`layout`, `geometry`, `planweek`, `dates`, `ics`, `model`, `store`, `persist`, `scan-logic`, `print`, …) |
| `js/ui/` | Oberfläche (Ansichten, Dialoge, Worker-Steuerung, Druck); `js/platform.js` kapselt Browser-Plattform-APIs |
| `js/scan-worker.js` | klassischer Web Worker für die Marker-Erkennung |
| `css/` | `tokens.css` (Design-Tokens), `app.css`, `print.css` |
| `tests/unit/` | Unit-Tests (`node --test`) |
| `tests/e2e/` | E2E-Flows F1–F12, Update-Test F9b, Regressionstests F13/F13b (Testbericht T-xx, Architektur R-xx, Doppeltipp), F14 Text-Export, F15 Usability iPhone/iPad und Erkennungs-Fixture-Satz (Playwright-Bibliothek, Chrome) |
| `tests/qa/` | QA-Suite des Testers mit eigenen Testfotos (`node tests/run-all.mjs --qa`) |
| `tests/fixtures/` | synthetische Testfotos (aus der echten Druckseite gerendert, ohne Personen oder Räume) und Importdateien |
| `tests/tools/` | Erzeugung von Szenen, Fixtures, Icons und Screenshots |
| `docs/` | Briefing, Anforderungen, Architektur, Design, Entscheide, DoD-Status |

Tests (Node 22, Playwright mit Chrome):

```sh
node tests/run-all.mjs            # alles: Unit (zwei Zeitzonen) + E2E
node tests/run-all.mjs --unit     # nur Unit-Tests
node tests/run-all.mjs --e2e      # nur E2E
node tests/run-all.mjs --qa       # zusätzlich: QA-Suite des Testers (tests/qa/, ca. 20 min, braucht python3)
```

Die QA-Suite (`tests/qa/flows-a.mjs`, `flows-b.mjs`, `flows-c.mjs`, `explorativ.mjs`) stammt aus dem Test und läuft unabhängig von den E2E-Hilfen über `python3 -m http.server`. Einzeln: `node tests/qa/flows-a.mjs [light|dark|both]`, `node tests/qa/explorativ.mjs [teil …]`. Ergebnisse (JSON, Screenshots, PDFs) landen in `tests/qa/out/` (nicht eingecheckt); ausgewählte Screenshots zum Testbericht liegen in `docs/qa/`.

Playwright wird gesucht als `require('playwright')` oder unter `PLAYWRIGHT_DIR` (Vorgabe `/opt/npm-tools/node_modules/`); Chrome über `CHROME_PATH` (Vorgabe `/usr/bin/google-chrome`). In CI (`.github/workflows/test.yml`) installiert `npm install` nur das Testwerkzeug `playwright` (devDependency). PDFs, Screenshots und Downloads der Tests landen in `test-results/`.

Testfotos neu erzeugen (nach Änderungen an `js/layout.js` oder `js/print.js`): `node tests/tools/make-scenes.mjs && node tests/tools/make-fixtures.mjs`. Icons: `python3 tests/tools/make-icons.py`.

Deploy: `.github/workflows/pages.yml` testet und veröffentlicht nur die App-Dateien auf GitHub Pages. `tests/tools/build-site.mjs` stellt sie zusammen und setzt als `BUILD` in `sw.js` einen Inhalts-Hash der App-Dateien ein: Nur wenn sich die App ändert, entsteht ein neuer Cache mit Update-Hinweis. Derselbe Ablauf wird im Update-Test `tests/e2e/f09b.e2e.mjs` geprüft.

## Phase 2: native App

Geplant ist dieselbe Codebasis mit [Capacitor](https://capacitorjs.com/) als App für TestFlight/App Store (braucht dann den Apple Developer Account). Vorbereitet ist das so: Plattformzugriffe (Speicher, Teilen, Datei, Druck) liegen nur in `js/platform.js`, alle Pfade sind relativ, die App läuft ohne Service Worker, die CSP enthält keine fremden Hosts, und das Datenformat ist zwischen Web-App und nativer App austauschbar. Ebenfalls für später: maschinenlesbarer Wochenbeginn auf dem Raster.

## Lizenz

MIT, siehe [LICENSE](LICENSE). Die Marker-Erkennung verwendet [js-aruco2](https://github.com/damianofalcioni/js-aruco2) (MIT, enthält Teile von ArUco und OpenCV unter BSD-Lizenz), unverändert unter `vendor/js-aruco2/` mit [Lizenz](vendor/js-aruco2/LICENSE.txt) und [Herkunft](vendor/js-aruco2/SOURCE.txt).
