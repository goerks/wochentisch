# Entscheide der Entwicklung

Status: 1.0 · Rolle: Entwicklung · Regel bei Widersprüchen: Anforderungen > Architektur (Technik) / Design (Gestaltung).
Jeder Eintrag nennt Quelle, Entscheid und Begründung. «PL» = Entscheid der Projektleitung.

## Vorgaben der Projektleitung (übernommen)

| Nr. | Thema | Entscheid |
|---|---|---|
| PL-1 | Raster-Spalten (L-01) | `gridX` 41 mm gilt (Architektur L-01). `docs/design.md` Kap. 7.1/7.2 angepasst und mit «(angepasst nach Architektur L-01)» markiert. |
| PL-2 | Wochenbeginn (Auftraggeber) | Mahlzeiten pro Kalenderdatum (`meals['2026-12-07'] = { M: [...], A: [...] }`), Planwoche = 14 Mahlzeiten ab Wochenbeginn, Vorlagen speichern Positionen 0–13. Schema 2 mit Migration 1 → 2 (`model.js`). Reine Funktionen in `js/planweek.js`. |
| PL-3 | Raster-Variante | Variante A (DA-01): 7 Spalten ab Wochentag des Beginns, Mittag oben / Abend unten, Start-/Ende-Marken; Geometrie unverändert. |
| PL-4 | D-05 | Zeile «Wochenbeginn: …» wird immer gedruckt, auch bei Montag Mittag. |
| PL-5 | D-06 | Kärtchenpapier 160–250 g/m² (Text der Anleitung Drucken aus design.md 8.9). Anpassung A-03 in `anforderungen.md` liegt beim RE. |
| PL-6 | D-08 | Fotoabstand «etwa 30–40 cm» (Anleitung Scannen). Angleichung A-04 / US-40 AK5 liegt beim RE. |
| PL-7 | O-11 / D-09 | Phase 1 ohne maschinenlesbaren Wochenbeginn auf dem Raster. Der Import verwendet den eingestellten Wochenbeginn und zeigt die Zuordnung mit Datum («KW 50 · Fr 4. Dez. Abend – Fr 11. Dez. Mittag», Datum je Feld). US-39 AK4/AK5 und F12 Schritt 10 sind Phase 2 und nicht getestet. |
| PL-8 | D-10 | E2E-Tests verwenden `exact: true` für Namen (Helfer `btn()` standardmässig exakt). |
| PL-9 | Ebenen (Vorausschau) | Ansichten lesen Mahlzeiten nur über `store.effectiveMeal(date, meal)`; heute = gespeicherte Liste. Für spätere Ebenen (feste Menüs, Standardwochen, Überschreibungen) muss `pruneEmpty()` dann «fehlt» (nicht überschrieben) von `[]` (explizit leer) unterscheiden; heute werden leere Listen entfernt. |
| PL-10 | Deploy | `pages.yml` der PL erweitert statt ersetzt: Job `test` (workflow_call auf `test.yml`) vor dem Deploy, Prüfung, dass `tests/`, `docs/`, `package.json` nicht ausgeliefert werden. Zeile `const BUILD = 'dev';` in `sw.js` bleibt unverändert. |

## Eigene Entscheide

| Nr. | Thema | Entscheid | Begründung |
|---|---|---|---|
| E-D1 | Routen | Design-Routen (`#/scannen`, `#/mehr`, `#/mehr/datenschutz`, `#/mehr/ueber`, `#/mehr/anleitung`, `#/vorlagen/<id>`) statt Architektur 3.4 (`#/foto`, `#/einstellungen`). Gericht-Formulare sind Dialoge ohne eigene Route (`#/gerichte/<id>` entfällt). | Anforderungen 4.8 nennen «Scannen»/«Mehr»; Architektur 3.6: Dialoge sind keine Routen. |
| E-D2 | Kalender-Zeiten | Felder «Mittag»/«Abend» als Textfeld mit `inputmode="numeric"` und Muster HH:MM statt `type="time"`. | US-28 AK2 / F7 Schritt 4 verlangen, dass ungültige Werte (25:00) eingegeben und am Feld erklärt werden; `type="time"` lässt das nicht zu. |
| E-D3 | Kärtchen-Namen | Schriftklassen nach Architektur P-05 (8/7/6 pt nach Länge, max. 3 Zeilen) statt Design 7 pt → 6,5 → 6 pt. | Technische Regel mit Test (30 Zeichen ohne Überlauf, NFR-23 ≥ 6 pt erfüllt). |
| E-D4 | Wochenübersicht | Schrift 10 pt bis 4 Einträge (Design 7.4), danach je Eintrag 1 pt kleiner bis 7 pt (`overviewFontPt`). | Design legt Gestaltung fest; US-19 AK2 (≥ 9 pt bis 4 Einträge) erfüllt. |
| E-D5 | Legehilfen und Kärtchenplätze | Legehilfen bei 18,5 / 35 / 51,5 mm (Design), Kärtchenplätze in Szenen ab 2,5 mm im Abstand 16,5 mm (`layout.cardSlotPosition`). Kategorie-Symbol auf Kärtchen und in der Legende umgesetzt (D-02). | Fixture-Satz bestätigt: 360/362 Kärtchen erkannt (99,4 %), 0 Falschlesungen. |
| E-D6 | Fixture-Satz | 24 Bilder in 8 MP (3264×2448, JPEG 0,8) statt 12 MP; Kärtchen mit ± 10° Drehung nur auf Plätzen 1 und 3 eines Feldes; Blattbreite bei diagonaler Drehung auf das Bild begrenzt (teils < 60 %). | Repository-Grösse (≈ 40 MB Fixtures statt 65 MB); gedrehte Nachbarkärtchen würden sich sonst überlappen (Anleitung verbietet Überlappen). NFR-07 verlangt ≥ 8 MP. |
| E-D7 | Fixtures nicht neu erzeugt | Nach Ergänzung der Textzeile «Wochenbeginn: …» und der Start-/Ende-Texte wurden die F5/F6-Fixtures und der Satz nicht neu erzeugt (nur `scan-fr-abend.jpg` ist neu). | Geometrie (`layout.js`) unverändert seit der Erzeugung; Texte beeinflussen die Erkennung nicht. Neu erzeugen: `npm run fixtures`. |
| E-D8 | Erkennungstoleranz | `maxHammingDistance: 5` (= ≤ 4 Bitfehler, E-08) beibehalten. | Fixture-Satz erreicht ≥ 98 % ohne Erhöhung. |
| E-D9 | Scan-Auflösungen | Leeres Kärtchen: Name wird bei Eingabe gültig; Knopf «Nr. 36 bestätigen» klappt die Karte zu. Kein automatisches Zuklappen beim Verlassen des Feldes. | Sonst kann nach dem Namen die Kategorie nicht mehr gewählt werden (F5 Schritt 4: erst Name, dann Kategorie). Name «Übernehmen» bleibt eindeutig für die Aktionsleiste. |
| E-D10 | Name-Duplikat beim Scan | Benennt man ein leeres oder unbekanntes Kärtchen mit dem Namen eines bestehenden Gerichts, wird das bestehende Gericht verwendet; Nummern bleiben unverändert. | US-04 AK4 (keine Duplikate) ohne zusätzlichen Dialog. |
| E-D11 | Wochenaktion «Import rückgängig» | Bleibt bis zur nächsten Änderung (jedes `commit`). Ein späteres Rückgängig ersetzt den ganzen Zustand durch den Snapshot vor dem Import. | Architektur 3.5. |
| E-D12 | Anzahl pro Gericht | Höchstwert 20 je Gericht (Design 5.6); Anzahlen werden nicht gespeichert, neue Gerichte erhalten 1. «Alle auf 1/0» und «Anzahl übernehmen» zeigen einen Toast mit «Rückgängig». | US-41 AK2, design.md 5.6. |
| E-D13 | Duplikate beim Scan | Mehrfach-Exemplare derselben Nummer an verschiedenen Orten werden getrennt gezählt; zusammengefasst wird nur bei Mittelpunktabstand < ½ Markerkante (≈ 4 mm), über die Skalierungsstufen hinweg. | Auftrag Mehrfachdruck, US-41 AK7. |
| E-D14 | Aktuelle Planwoche | Ab 14:00 Uhr gilt das Abendessen als aktuelle Mahlzeit (`planweek.EVENING_HOUR`). | US-37 AK3. |
| E-D15 | KW einer Planwoche | ISO-KW der Mahlzeit an Position 7; Dateiname `wochentisch-KW<n>-<ISO-Jahr>.ics` aus derselben KW. | US-37 AK1/AK2. |
| E-D16 | Exportformat | Schlüssel `meals` statt `weeks` (Schema 2). F8 Schritt 1 nennt noch `weeks`; Test prüft `meals`. Ältere Dateien (Schema 1) werden beim Import migriert; ungültige Wochen zählen weiter als «bereinigt» (F8: 4 Einträge). | PL-2. |
| E-D17 | F4 Kärtchen | Test nach geändertem F4 (Mehrfachdruck): «Anzahl aus Woche» → 26 Kärtchen, «Reis mehr» → 27; 3b mit Reis 20 und 60 leeren → 115 Kärtchen auf 2 Bögen. | anforderungen.md F4 (geändert: Mehrfachdruck). |
| E-D18 | Leere Kärtchen in der Liste | Ohne «reserviert seit …» (Datum der Reservierung wird nicht gespeichert). | Datenmodell kennt nur Nummern; Mehrwert gering. |
| E-D19 | Vorlagen auf iPad quer | Liste und Vorschau untereinander statt nebeneinander (Design 5.4). | Aufwand; Funktion vollständig. Offener Punkt für Phase 1.1. |
| E-D20 | Prüfansicht-Zoom | Kein Doppeltippen-/Pinch-Zoom und keine Vollbildansicht des Fotos; Canvas skaliert auf Breite. iPhone-Vorschau beim Drucken ohne «Vorschau vergrössern». | Aufwand; iOS-Systemzoom bleibt möglich. Offener Punkt. |
| E-D21 | Barrierefreiheit axe-core | axe-core ist lokal nicht vorhanden; kein automatischer axe-Lauf. Kontraste stammen aus den geprüften Design-Tokens; Touch-Ziele (NFR-16), Rollen/Namen (4.8), Fokus nach Dialogen werden in E2E geprüft. | Kein npm-Install möglich. |
| E-D22 | Installationshinweis in Tests | E2E-Helfer setzen `installHintUntil` in die Zukunft (ausser F11) und markieren Anleitungen als gesehen (ausser F4/F9/F12), damit schwebende Hinweise die Flows nicht verdecken. | Flows prüfen diese Hinweise gezielt in F4, F9, F11, F12. |
| E-D23 | Datum je Feld | Feldname bleibt «Freitag Mittag»; Datum (und «Start»/«Ende») als `aria-describedby` an jedem Feld. | anforderungen.md 4.8. |
