# Definition of Done – Status (Entwicklung)

Grundlage: `docs/architektur.md` Kap. 9. Stand: Ende Phase 1 Entwicklung. Legende: ✅ erfüllt · ⚠️ teilweise / mit Einschränkung · ⏳ offen (Phase 2 oder manuelle Abnahme).

## 9.1 Definition of Done

| Nr. | Punkt | Status | Nachweis / Bemerkung |
|---|---|---|---|
| 1 | AK der Stories und Flows F1–F12 automatisiert grün in V1, V2, V3 | ✅ | `tests/e2e/f01…f12.e2e.mjs` (F9 in V1 + V2 gemäss Flow; Varianten F2b, F4 3b/3c, F7b, F12b–d). Ausnahme: F12 Schritt 10 (US-39 AK4) ist Phase 2 (PL-7). |
| 2 | Korrekturen aus Kap. 2 umgesetzt (L-, G-, D-, I-, M-, W-, P-, S-Befunde) | ✅ | Commits «Reine Logik überarbeitet …» und folgende; Tabelle unten. |
| 3 | Unit-Tests für jeden Fall aus 6.1, `node --test` in beiden Zeitzonen | ✅ | `tests/unit/*.test.mjs`; `node tests/run-all.mjs --unit` (Europe/Zurich und America/New_York). |
| 4 | Keine `pageerror`/`console.error`, keine fremden Requests | ✅ | `helpers.openApp().finish()` prüft in jedem Flow. |
| 5 | Rollen/Namen nach 4.8, Touch-Ziele ≥ 44 px, Dialoge mit Titel, Escape, Fokusrückgabe | ✅ | `getByRole` in allen Flows, `touchTargets()` in F1, F3, F4, F5; Fokus nach Alert/Anleitung in F4, F6, F10. |
| 6 | Nutzertexte über `html`/`esc`/`escapeText`, kein `raw()` mit Nutzerdaten | ✅ | `toMarkup()` für jedes `innerHTML`; NFR-33-Test in F3 (fand und behob einen Fehler im Auswahldialog). |
| 7 | Texte in `texts.js`, Deutsch (CH), kein Eszett, Datumsformate über `dates.js`/`planweek.js` | ✅ | `tests/unit/project.test.mjs` sucht U+00DF. |
| 8 | Neue Dateien in `PRECACHE`, VERSION abgestimmt | ✅ | Unit-Test «PRECACHE vollständig», VERSION 1.0.0 in `sw.js` und `js/version.js`. |
| 9 | Druckgeometrie nur in `layout.js`, Fixtures nach Layout-Änderung neu | ⚠️ | Geometrie nur in `layout.js`. Fixtures mit der aktuellen Geometrie erzeugt; spätere reine Textänderungen am Raster ohne Neuerzeugung (E-D7). |
| 10 | Keine Laufzeitabhängigkeit, kein Build, `vendor/` unverändert | ✅ | SHA-256-Test; `package.json` nur mit devDependency `playwright`. |
| 11 | Keine personenbezogenen Daten, vorkonfigurierte Identität, nicht gepusht | ✅ | Nur Beispielgerichte, synthetische Fotos; Commits unter der vorhandenen Identität; kein Push. |
| 12 | Abweichungen von «soll» begründet | ✅ | `docs/entscheide-entwicklung.md`. |

## 9.2 Review-Checkliste (Architektur)

**Struktur**
- ✅ Verzeichnisbaum und Modulgrenzen wie 3.1/3.2 (zusätzlich `planweek.js`, `ui/picker.js`, `ui/guide.js`, `ui/icons.js`); reine Module ohne DOM-Zugriff (Unit-Test).
- ✅ Plattform-APIs nur in `platform.js` (Ausnahme: `ui/print-run.js` setzt die `@page`-Regel per Stylesheet, ruft aber `platform.print()`).
- ✅ Druckgeometrie ausschliesslich in `layout.js`.

**Daten**
- ✅ `persist.loadState`: corrupt → Rohdaten gesichert; newer → kein Schreiben (Unit-Test, E2E US-32 AK3).
- ✅ `parseImport`: `{"hallo":1}` → foreign; `schema: 99` → newer; F8 teilweise → 4 bereinigt.
- ✅ Invarianten 4.1 nach jeder Store-Operation geprüft (`_invariants.mjs`).
- ✅ O-03 `retired` bei delete/assign/release; `nextFreeCard` gemäss E-03.
- ✅ O-08 `usage` → Felder und Vorlagen, Einzahl/Mehrzahl.
- ✅ Undo-Snapshot umfasst den ganzen Zustand (F5 Schritt 7 byte-gleich).
- ✅ Speicherfehler sichtbar (NFR-25-Test).
- ✅ Schema 2 (Mahlzeiten pro Datum) mit Migration 1 → 2 (PL-2).

**Scan**
- ✅ Klassischer Worker, cv.js → aruco.js, pro Scan neu, danach `terminate()`.
- ✅ Dekodierung im Worker mit `imageOrientation: 'from-image'` (EXIF-Fixture), Stufen 1600/2400 (+1100 bei fehlender Ecke).
- ✅ IDs > 243 verworfen; Ecken-Plausibilität; Markerkante ± 25 %.
- ✅ Kärtchen-Mittelpunkt, Toleranz 4 mm, Zeilensplit 110 mm.
- ✅ Fehlermeldungen nach US-22, `role="alert"`, «Neues Foto», «Abbrechen», «Tipps fürs Foto».
- ✅ Bitmaps freigegeben, keine Fotodaten persistiert.
- ✅ Fixture-Satz: 360/362 Kärtchen (99,4 %), 0 Falschlesungen, 0 falsche Felder; Long Tasks < 200 ms (F5).

**Druck**
- ✅ Ein `@page` je Auftrag; keine gemischte Ausrichtung.
- ✅ `print-color-adjust: exact`; Kontrolllinie auf jeder Seite.
- ✅ `page.pdf`-Masse ± 0,2 mm (F4: Eckmarker, 16 mm, Kärtchen 29 × 14, Marker 10, Kontrolllinie 100 mm).
- ✅ `nameFit`/`overviewFontPt` getestet; keine Namen mit Überlauf (F4).

**iCal / Teilen**
- ✅ F7 wörtlich; Faltung ≤ 75 Oktette; DST unabhängig von `TZ`; `SEQUENCE`; Dateiname mit ISO-Jahr der KW (US-37).
- ✅ `shareOrDownload` ohne `await` vor `share()`; `AbortError` still (F7b).

**Sicherheit**
- ✅ CSP-Meta wie 5.2; keine Inline-Skripte/-Handler; keine externen URLs (Ausnahme Quellcode-Link).
- ✅ `html`-Tag überall; XSS-Test in Woche, Liste, Dialog, Druckvorschau, iCal.
- ✅ Import-Grössenlimit, nur bekannte Felder werden übernommen.

**Offline / Update**
- ✅ `PRECACHE` vollständig; `cache: 'reload'`; alte Caches gelöscht.
- ✅ Update-Hinweis statt stillem Wechsel; ein Reload nach `controllerchange`.
- ✅ F9 grün; `BUILD` wird im Deploy ersetzt (`pages.yml`).

**Qualität**
- ✅ Rollen/Namen 4.8; Touch-Ziele; Fokusführung; `aria-live`; `prefers-reduced-motion`.
- ✅ Kein `maximum-scale`; kein horizontales Scrollen V1/V3; V2 ohne Scrollen (F1).
- ✅ Kein Eszett; Texte zentral; keine personenbezogenen Daten; `vendor/`-Hash.
- ✅ Pages-Artefakt ohne `tests/`, `docs/`.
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
