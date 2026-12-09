# Definition of Done – Status (Entwicklung)

Grundlage: `docs/architektur.md` Kap. 9. Stand: Ende Iteration 2 (Fehler T-01–T-14 aus `docs/testbericht.md`, Befunde R-01–R-14 aus `docs/architektur.md` Kap. 10). Legende: ✅ erfüllt · ⚠️ teilweise / mit Einschränkung · ⏳ offen (Phase 2 oder manuelle Abnahme).

## 9.1 Definition of Done

| Nr. | Punkt | Status | Nachweis / Bemerkung |
|---|---|---|---|
| 1 | AK der Stories und Flows F1–F12 automatisiert grün in V1, V2, V3 | ✅ | `tests/e2e/f01…f12.e2e.mjs` (F9 in V1 + V2; Varianten F2b, F4 3b/3c, F7b, F12b–d), F9b Update, F13 Regressionstests (T-01 … T-14, R-01, R-05, R-07, R-08, R-13, R-14, B-04, B-06): 70/70 grün. Ausnahme: F12 Schritt 10 (US-39 AK4) ist Phase 2 (O-11/D-09). |
| 2 | Korrekturen aus Kap. 2 umgesetzt (L-, G-, D-, I-, M-, W-, P-, S-Befunde) | ✅ | Commits «Reine Logik überarbeitet …» und folgende; Tabelle unten. |
| 3 | Unit-Tests für jeden Fall aus 6.1, `node --test` in beiden Zeitzonen | ✅ | `tests/unit/*.test.mjs` (106 + 25 in America/New_York); neu: eingefrorene Schema-1-Datei `tests/fixtures/schema-1.json`, `_dropped`, Sicherung (R-05), `alignStart`/`overviewColumns` (R-01), Schreibstellen (R-06), `imageSize` (R-07). |
| 4 | Keine `pageerror`/`console.error`, keine fremden Requests | ✅ | `helpers.openApp().finish()` prüft in jedem Flow. |
| 5 | Rollen/Namen nach 4.8, Touch-Ziele ≥ 44 px, Dialoge mit Titel, Escape, Fokusrückgabe | ✅ | `getByRole` in allen Flows, `touchTargets()` in F1, F3, F4, F5; Fokus nach Alert/Anleitung in F4, F6, F10. |
| 6 | Nutzertexte über `html`/`esc`/`escapeText`, kein `raw()` mit Nutzerdaten | ✅ | `toMarkup()` für jedes `innerHTML` der Ansichten; `raw()` nur noch für feste Symbole (Werte escaped, Kategorie geprüft) und fertige Druckseiten aus `print.js` (R-09, Unit-Test). |
| 7 | Texte in `texts.js`, Deutsch (CH), kein Eszett, Datumsformate über `dates.js`/`planweek.js` | ✅ | `tests/unit/project.test.mjs` sucht U+00DF (ohne erzeugte Ausgaben in `tests/qa/out/`); eine Datumsschicht: `planweek.js` (Wochentage, KW), `dates.js` (Format, Prüfung über UTC); Texte aus Code nach `texts.js` (R-10). |
| 8 | Neue Dateien in `PRECACHE`, VERSION abgestimmt | ✅ | Unit-Test «PRECACHE vollständig», VERSION 1.0.0 in `sw.js` und `js/version.js`. |
| 9 | Druckgeometrie nur in `layout.js`, Fixtures nach Layout-Änderung neu | ✅ | Geometrie nur in `layout.js` (zentral austauschbar für die neue Druckvariante). Alle Fixtures mit der aktuellen Druckseite neu erzeugt (JPEG 0,5, R-04): Fixture-Satz 360/362 (99,4 %), 0 Falschlesungen. |
| 10 | Keine Laufzeitabhängigkeit, kein Build, `vendor/` unverändert | ✅ | SHA-256-Test; `package.json` nur mit devDependency `playwright`. |
| 11 | Keine personenbezogenen Daten, vorkonfigurierte Identität, nicht gepusht | ✅ | Nur Beispielgerichte, synthetische Fotos; Commits unter der vorhandenen Identität; kein Push. |
| 12 | Abweichungen von «soll» begründet | ✅ | `docs/entscheide-entwicklung.md`. |

## 9.2 Review-Checkliste (Architektur)

**Struktur**
- ✅ Verzeichnisbaum und Modulgrenzen wie 3.1/3.2 (zusätzlich `planweek.js`, `ui/picker.js`, `ui/guide.js`, `ui/icons.js`); reine Module ohne DOM-Zugriff (Unit-Test).
- ✅ Plattform-APIs nur in `platform.js` (`init`, `print({ html, orientation })`, `clearPrint`, `shareFile`, R-12). Ausnahmen wie im Review bestätigt: `@page`-Regel in `ui/print-run.js`, Service-Worker-Registrierung, `matchMedia` für das Layout.
- ✅ Druckgeometrie ausschliesslich in `layout.js`.

**Daten**
- ✅ `persist.loadState`: corrupt → Rohdaten gesichert; newer → kein Schreiben (Unit-Test, E2E US-32 AK3).
- ✅ `parseImport`: `{"hallo":1}` → foreign; `schema: 99` → newer; F8 teilweise → 4 bereinigt.
- ✅ Invarianten 4.1 nach jeder Store-Operation geprüft (`_invariants.mjs`).
- ✅ O-03 `retired` bei delete/assign/release; `nextFreeCard` gemäss E-03.
- ✅ O-08 `usage` → Felder und Vorlagen, Einzahl/Mehrzahl.
- ✅ Undo-Snapshot umfasst den ganzen Zustand (F5 Schritt 7 byte-gleich).
- ✅ Speicherfehler sichtbar (NFR-25-Test).
- ✅ Schema 2 (Mahlzeiten pro Datum) mit Migration 1 → 2 (PL-2); Rohdaten vor dem ersten Speichern gesichert (`wochentisch:backup-schema-1`), Migration/Bereinigung sofort gespeichert, `_dropped` aus Eingaben ignoriert (R-05, Unit + E2E).
- ✅ Gesperrter Speicher wird beim Start gemeldet (B-04, E2E).
- ✅ Eine Schreibstelle je Mahlzeit (`editMeal`/`setMeal`, R-06); Semantik «Schlüssel fehlt = erbt, `[]` = bewusst leer» für Schema 3 festgelegt.

**Scan**
- ✅ Klassischer Worker, cv.js → aruco.js, pro Scan neu, danach `terminate()`.
- ✅ Dekodierung im Worker mit `imageOrientation: 'from-image'` (EXIF-Fixture), Stufen 1600/2400 (+1100 bei fehlender Ecke).
- ✅ IDs > 243 verworfen; Ecken-Plausibilität; Markerkante ± 25 %.
- ✅ Kärtchen-Mittelpunkt, Toleranz 4 mm, Zeilensplit 110 mm.
- ✅ Fehlermeldungen nach US-22, `role="alert"`, «Neues Foto», «Abbrechen», «Tipps fürs Foto».
- ✅ Bitmaps und Stufen-Canvases freigegeben; Fotos > 4800 px direkt verkleinert dekodiert, Fallback über `<img>` (R-07, E2E mit 48-MP-Bild). ⏳ Auf dem iPhone mit echtem 48-MP-/HEIC-Foto noch nicht geprüft (manuelle Abnahme).
- ✅ Fixture-Satz (JPEG 0,5): 360/362 Kärtchen (99,4 %), 0 Falschlesungen, 0 falsche Felder; Long Tasks < 200 ms (F5).

**Druck**
- ✅ Ein `@page` je Auftrag; keine gemischte Ausrichtung.
- ✅ `print-color-adjust: exact`; Kontrolllinie auf jeder Seite.
- ✅ `page.pdf`-Masse ± 0,2 mm (F4: Eckmarker, 16 mm, Kärtchen 29 × 14, Marker 10, Kontrolllinie 100 mm).
- ✅ `nameFit` (mit längstem Wort, B-01)/`overviewFontPt` getestet; keine Namen ≤ 30 Zeichen mit Überlauf (F4, NFR-23); längere Namen mit Hinweis beim Anlegen (T-08).
- ✅ Vorschau erzeugt nur den sichtbaren Bogen; Druckbereich nach `afterprint` geleert (R-08).
- ✅ Wochenübersicht nach Wechsel des Wochenbeginns richtig (R-01, Unit + E2E inkl. `storage`-Ereignis).

**iCal / Teilen**
- ✅ F7 wörtlich; Faltung ≤ 75 Oktette; DST unabhängig von `TZ`; `SEQUENCE`; Dateiname mit ISO-Jahr der KW (US-37).
- ✅ `shareOrDownload` ohne `await` vor `share()`; `AbortError` still (F7b).

**Sicherheit**
- ✅ CSP-Meta wie 5.2; keine Inline-Skripte/-Handler; keine externen URLs (Ausnahme Quellcode-Link).
- ✅ `html`-Tag überall; XSS-Test in Woche, Liste, Dialog, Druckvorschau, iCal.
- ✅ Import-Grössenlimit, nur bekannte Felder werden übernommen.

**Offline / Update**
- ✅ `PRECACHE` vollständig; `cache: 'reload'`; alte Caches gelöscht.
- ✅ Update-Hinweis statt stillem Wechsel; genau ein Reload nach «Neu laden»; danach nur der neue Cache, Daten byte-gleich: automatisiert in `tests/e2e/f09b.e2e.mjs` (R-02), lokal in Chrome. ⚠️ Nicht geprüft: Safari/iOS (WebKit-Lauf in CI nur F1/F7) und der echte Deploy auf GitHub Pages (Workflows liefen noch nie, R-11).
- ✅ F9 grün; `BUILD` = Inhalts-Hash aus `tests/tools/build-site.mjs`, von `pages.yml` und F9b gemeinsam genutzt (R-03).

**Qualität**
- ✅ Rollen/Namen 4.8; Touch-Ziele; Fokusführung; `aria-live`; `prefers-reduced-motion`.
- ✅ Kein `maximum-scale`; kein horizontales Scrollen V1/V3; V2 ohne Scrollen (F1).
- ✅ Kein Eszett; Texte zentral; keine personenbezogenen Daten; `vendor/`-Hash.
- ✅ Pages-Artefakt ohne `tests/`, `docs/` (Prüfung in `build-site.mjs`).
- ⚠️ Workflows (`test.yml`: `workflow_dispatch`, Zeitlimits, Versionsausgabe, Artefakte nur bei Fehler, `concurrency`; R-11) sind ergänzt, aber noch nie auf GitHub gelaufen. Erster Lauf auf einem Branch durch die Projektleitung.
- ✅ NFR-06 mit Lastdaten NFR-27 gemessen (R-13): Hinzufügen/Entfernen ca. 15–35 ms, Gerichteliste ca. 20–40 ms bis zum nächsten Frame (Chrome, ungedrosselt).
- ⚠️ axe-core nicht automatisiert (lokal nicht verfügbar, E-D21).

## Befunde Kap. 2 (Code-Review)

| Datei | Befunde | Status |
|---|---|---|
| `layout.js` | L-01 … L-05 | ✅ |
| `geometry.js` | G-01 … G-07 | ✅ (G-03/G-04 in `scan-logic.js`) |
| `dates.js` | D-01 … D-04 | ✅ |
| `ics.js` | I-01 … I-05 | ✅ (I-04 als Hinweis in «Mehr») |
| `markers.js` | M-01 … M-03 | ✅ |
| `scan-worker.js` | W-01 … W-04 | ✅ |
| `print.js` | P-01 … P-09 | ✅ |
| `store.js` | S-01 … S-11 | ✅ (S-01/S-02/S-08/S-09 in `model.js`/`persist.js`) |

## Offen (manuelle Abnahme, Architektur 6.5 / R-08)

- ⏳ Installation und Offline-Start auf echtem iPhone/iPad, Rückkamera, HEIC, Fotos echter Ausdrucke, AirPrint mit Kontrolllinie, Import der .ics in den iOS-Kalender, Teilen-Menü, VoiceOver F1/F5, Dynamic Type 200 %.
- ⏳ Phase 2: maschinenlesbarer Wochenbeginn (US-39 AK4/AK5), Capacitor.

## Iteration 2: Fehler aus dem Testbericht

| Nr. | Status | Behebung | Regressionstest |
|---|---|---|---|
| T-01 | ✅ | Kein `scrollIntoView` mehr (nur `#main` wird gescrollt), Dokument-Scroll wird zurückgesetzt | F13 «T-01» (V1, V3) |
| T-02 | ✅ | `ui/tapguard.js` (E-D24) | F13 «T-02» (Doppelklick) |
| T-03 | ✅ | `ui/tapguard.js` nach dem Schliessen eines Dialogs | F13 «T-03» |
| T-04 | ✅ | Titel mit Bereich bei abweichendem Wochenbeginn | F13 «T-04» |
| T-05 | ✅ | `body[data-view="drucken"] .main { padding-bottom: 0 }` | F13 «T-05» (V1–V3) |
| T-06 | ✅ | Tab-Beschriftung begrenzt und schrumpfbar | F13 «T-06» (200 %, V1, V3) |
| T-07 | ✅ | «Montag 7. Dez. Mittag», Zellen mit eigenem Namen | F5 |
| T-08 | ✅ | Hinweis beim Anlegen ab 31 Zeichen (E-D26) | F13 «T-08» |
| T-09 | ✅ | Link ≥ 44 px | F13 «T-09» |
| T-10 | ✅ | Name «Wochenbeginn», Wert über `aria-describedby` | F12, F13 «T-10» |
| T-11 | ✅ | `ui/radios.js` (E-D25) | F13 «T-11» |
| T-12 | ✅ | «Halte das Gerät …» | F13 «T-12» |
| T-13 | ✅ | Kategorien als `h3` (Gerichte und Auswahl) | F13 «T-13», F3 |
| T-14 | ✅ | «Foto mit 4 erkannten Ecken und 12 Kärtchen, davon 1 ausserhalb der Felder» | F5 |

## Iteration 2: Befunde aus dem Architektur-Review

| Nr. | Status | Umsetzung | Nachweis |
|---|---|---|---|
| R-01 | ✅ | `alignStart`, `onWeekStartChanged`, `overviewColumns` aus `gridCells`; `storage`: Undo und Auswahl verworfen | Unit (14 × 14 Wochenbeginne), F13 (Drucken + zwei Tabs) |
| R-02 | ⚠️ | `build-site.mjs` + F9b grün in Chrome | Kein Lauf auf GitHub und in Safari (siehe oben) |
| R-03 | ✅ | `BUILD` = Inhalts-Hash | F9b «R-03» |
| R-04 | ✅ | JPEG 0,5, Fixtures und QA-Fixtures neu; Verlauf nach `d62d02f` neu geschrieben | Fixture-Satz 360/362; die bereits gepushten Commits bis `d62d02f` enthalten die alten Fixtures weiterhin |
| R-05 | ✅ | `upgrade`, `persistAfterLoad`, Sicherung, Zählung fremder Felder | Unit (eingefrorene Schema-1-Datei), F13 «R-05» |
| R-06 | ✅ | `editMeal`, `setMeal`, `forEachStoredList`, `setInheritedResolver`, `periodsBetween` | Unit mit geerbter Liste |
| R-07 | ✅ | Canvases freigeben, `imageSize`, verkleinert dekodieren, `<img>`-Fallback | Unit, F13 «R-07»; Gerät: offen |
| R-08 | ✅ | Vorschau nur sichtbarer Bogen, `afterprint` leert | Unit, F13 «R-08», F4 |
| R-09 | ✅ | `raw()` ohne Daten | Unit |
| R-10 | ✅ | Datumsschicht, `ui/components.js`, tote Pfade und ungenutzte Exporte entfernt, Texte zentral, `ICS_MIME` | Unit, alle E2E |
| R-11 | ⚠️ | `test.yml` ergänzt | Erster Lauf auf GitHub offen |
| R-12 | ✅ | `platform.init`, `print({ html, orientation })`, `shareFile` | alle E2E (Druck, Teilen) |
| R-13 | ✅ | Messung mit Lastdaten | F13 «R-13» |
| R-14 | ✅ | `resetData`/Import heben die Sperre auf | F13 «R-14» |

QA-Suite des Testers: `node tests/run-all.mjs --qa` (siehe README); Anpassungen an den Skripten sind dort mit «(Entwicklung, Iteration 2)» kommentiert (E-D34).

## Iteration 2: neue Anforderung B-07 (Auftraggeber)

| Punkt | Status | Nachweis |
|---|---|---|
| «Als Text kopieren» (Export-JSON, Einrückung 1, Zwischenablage + Textfeld, Auswahl «Nur Gerichte») | ✅ | Unit «B-07 Text-Export → Text-Import», F14 (V1, V2), F14b (Zwischenablage verweigert → Text markiert) |
| «Text einfügen» mit Prüfung, «Zuerst sichern», Ersetzen | ✅ | F14: Roundtrip nach «Alle Daten löschen» ergibt identische Daten |
| Eigenes Gericht: Kärtchen-Nummer, druckbar, beim Scan erkannt | ✅ | F14c: «Kürbisrisotto» bekommt Nr. 36, steht auf dem Bogen, synthetisches Foto (echtes Raster + Kärtchen aus `print.js`) → Mittwoch Mittag |

## Nachtest Iteration 2 (Testbericht Kap. 8, Anforderungen 1.2)

| Nr. | Status | Behebung | Regressionstest |
|---|---|---|---|
| T-08 Rest / T-17 | ✅ | Hinweis «Langer Name» auch beim Anlegen aus der Auswahl; Namensfeld und Knöpfe per `aria-describedby` verknüpft, Hinweis `aria-live` | F13 «T-17» |
| T-15 | ✅ | «Nur Gerichte» gleicht ab (US-44, E-D36), Datei ebenso (US-30 AK6); interne Sicherung und Rückgängig auch nach Neuladen (E-D37) | Unit `mergeDishes` (Beispiel F14), F14 Schritte 1–12 (V1–V3), F14f |
| T-16 | ✅ | zentraler Doppeltipp-Schutz (E-D38) | F13b Teil A (V1–V3, 90/150 ms, Doppelklick), F13b systematisch, Unit `isSecondTap` |
| T-18 | ✅ | «Der Text ist zu lang (über 5 MB) …» | F14d |
| T-19 | ✅ | ohne App-Kennung nur mit gültigem Gericht; `{"dishes":[]}` fremd | Unit, F14 Schritt 4 |
| T-20 | ✅ | ungültige Feld-/Mahlzeitschlüssel und unbekannte Verweise werden gezählt | Unit (schema-1 + 3 Fehler → 3) |

`tests/qa/nachtest-it2.mjs`: alle Prüfungen grün ausser 7, die den Anforderungen 1.2 widersprechen (E-D39). Offen: F13 Schritt 11 verlangt nach Neuladen den Bereich «Woche»; die App behält die aufgerufene Route (`#/gerichte`), ohne Dialog und ohne Datenänderung.

## Iteration 3: Usability iPhone/iPad (design.md § 12)

| Vorschlag | Status | Test |
|---|---|---|
| V-01q Fokus in der Suche, V-02q Suche leert sich, Enter bei genau einem Treffer | ✅ | F15 «V-12» |
| V-03q Suche ohne Akzente/Umlaute, Wortanfänge zuerst, Treffer markiert (Auswahl, Gerichte) | ✅ | Unit `searchDishes`/`matchDish`, F15 |
| V-04q Pillen beim Tippen ausgeblendet; 375×667 mit Tastatur ≥ 4 Trefferzeilen | ✅ | F15 «375×667» |
| V-05q Grabber und Wischen nach unten (alle iPhone-Sheets) | ✅ | F15 «V-05q» |
| V-06q keine Trennung kurzer Wörter im iPad-Raster (Schrift nach längstem Wort) | ✅ | F15 «V-06q» |
| V-07q Toasts an den Bereich gebunden, über fester Leiste | ✅ | F15 «V-05q/V-07q», F8 (Import-Toast bleibt) |
| V-08q Kalender-Texte, Mehr: Daten vor Kalender | ✅ | F15 «V-11», F7 |
| V-09q Doppeltipp in der Auswahl | ✅ (E-D41) | F15 «V-12», F13b |
| V-10 Übersicht iPhone mit Umschalter «Ansicht», gemerkt, Wischen | ✅ | F15 «V-10» |
| V-11 Dialog «In den Familienkalender» | ✅ (Gerät: ⏳ Review Kap. 4) | F15 «V-11» |
| V-12 «Im Feld»-Chips, Vorschläge aus der Historie | ✅ (ohne Langdruck-Umordnen, E-D45) | Unit `suggestions`, F15 «V-12» |
| V-13 iPad Popover, Knopf «In Kalender» | ✅ | F15 «V-10 iPad», Screenshots |
| V-14 Prüfansicht iPhone | ✅ (E-D43) | F15 «V-14» |
| Messung «10 Mahlzeiten planen» iPhone | ✅ 34 Taps (Ziel ≤ 40) | F15 «Messung» |
| Performance 106 Gerichte | ✅ Auswahl ≈ 25 ms, Tippen ≈ 15 ms, Gerichte ≈ 20 ms | F15 «Performance» |
| Journey J-01, J-02, U-04 … U-13 | ✅ (E-D48) | F15 «J-02/J-01», «U-09», «U-06/U-07»; Journey-Prüfkopie grün (E-D47) |
| Journey J-03, J-04, U-15 … U-18 | ✅ (E-D50) | F15 «V-10 Übersicht» (CDP-Touch), «J-04/U-15», «U-16/U-17/U-18» |
| Drucken iPhone/iPad (afterprint, Nutzeraktivierung, Ausweg) | ✅ (E-D51), Gerät offen | F16 (Chromium, WebKit-Smoke), F4, F13 «R-08/E-D51» |

## Iteration 4: visuelle Hilfen Wochenbeginn, Feinschliff

| Punkt | Status | Nachweis |
|---|---|---|
| A1 Wochengrenze (Druck, iPad quer, iPhone Übersicht/Tage, iPad hoch) | ✅ (E-D52) | F17, Unit `print`, Screenshots hell/dunkel |
| A1 Erkennung mit getöntem Ende-Feld | ✅ 192/192 vorher und nachher (E-D53) | `scan-set.e2e.mjs` «Tönung Ende-Feld» |
| A2 «So lesen», Erklärblatt | ✅ (E-D54) | F17 Schritt 4 (PDF), Unit `printJob guide` |
| A3 Einkauf (Einstellung, Hinweis, Druckkopf) | ✅ (E-D55) | F17 Schritte 1, 3, 5; Unit `planweek`, `store` |
| Montag Mittag unverändert | ✅ | F17 «Regression Montag Mittag» V1–V3, Unit `rasterPage()` |
| B-06, B-08, B-10, B-12, U-05 iPad, U-12 | ✅ (E-D56) | Backlog-Status, Sichtprüfung |
| Langdruck-Umordnen | Backlog B-20 | – |
| US-49 … US-51, F17 in anforderungen.md | ✅ (ergänzt: visuelle Hilfen), RE-Prüfung offen | – |
| J-05 Tipp auf Beschriftung, U-19 … U-21 | ✅ (E-D57); J-05 am Gerät prüfen (M-17) | F18 (Touch-Tipps), F17 «Freigabe Iteration 4», `tests/journey/freigabe-it4.mjs` |

## Iteration 5: Druckvariante B

| Punkt | Status | Nachweis |
|---|---|---|
| Geometrie B zentral, Eck-Nummern 244–247, altes Raster gemeldet | ✅ (E-D58) | Unit `layout`, `scan-logic` «altes Raster», F19 |
| Eine Seite auch mit Kopf-/Fusszeilen | ✅ Chrome; iOS am Gerät (M-20) | F19 (3 PDF-Varianten je Druckart) |
| Kärtchen 35 × 22 mm, Code 13 mm, Name ≥ 10 pt | ✅ (E-D59) | F19, F4 |
| Erkennung neu: 362/362, Tönung 192/192, Abstand bis 80 cm 42/42 | ✅ (E-D60) | `scan-set.e2e.mjs` |
| Alte Kärtchen auf neuem Raster | dokumentiert: 21/21 (vorher 17/21), 0 falsch, Codegrösse an der Toleranzgrenze → nicht verwenden | `scan-set.e2e.mjs` «Fotoabstand» |
| Ganze Breite: Spalte 39,2 mm, Kärtchen 36,4 × 22 mm, 56 pro Bogen, Marker in Kopf/Fuss | ✅ (E-D62) | Unit `layout`, F19, F4, `scan-set` |
| Sichere Ränder (Marker ≥ 12/20 mm), Scan ab 2 Eckmarkern (Homographie aus allen Eckpunkten) | ✅ (E-D63) | Unit `scan-logic` (2/3/4 Marker), `scan-set` «Fehlende Eckmarker», F6, F19 (5/15-mm-Rand) |
