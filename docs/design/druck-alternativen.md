# Druck-Alternativen: Wochenraster + Kärtchen (Entwurf zur Auswahl)

Stand: 7. Dez. 2026 · Rolle: Design · Status: **zur Auswahl durch den Auftraggeber** (keine Änderung an `js/` oder `docs/design.md`)

**Auslöser (Auftraggeber):** «Wieso ist in der Druckansicht aktuell so viel Platz für Menüs und wieso sind die Kärtchen so klein? Generiere Alternativen zum Reviewen und Auswählen, wo der Platz besser genutzt werden kann.»

**Dateien**
- Entwurf (mm-genau, echte ArUco-Codes aus dem js-aruco2-Wörterbuch, Beispielwoche aus `js/model.js`): `docs/design/druck-alternativen.html` – im Projektordner `python3 -m http.server 8080`, dann `/docs/design/druck-alternativen.html` (alle Seiten) oder `?page=B-raster`, `?page=uebersicht` usw.
- Übersicht, alle Raster in gleicher Skalierung: `druck-alternativen-uebersicht.png`
- Pro Alternative: `druck-alt-a-raster.png`, `druck-alt-a-kaertchen.png`, `druck-alt-a-wochenbeginn.png` (Wochenbeginn Freitag Abend), `druck-alt-b-…`, `druck-alt-c-…`, `druck-alt-d-…`

---

## 1 Warum das heutige Raster leer wirkt

| | Heute |
|---|---|
| Feld | 30,6 × 71 mm (2170 mm²) |
| Kärtchen | 29 × 14 mm (406 mm²), Code 10 mm, Name 6–8 pt, «Nr.» 5,5 pt |
| Belegung | Beispielwoche: im Schnitt **1,9 Kärtchen pro Feld**, max. 3 → ein Feld ist im Schnitt zu **35 %** bedeckt, oft nur zu 19 % |
| Ungenutzter Rand | Eckmarker sitzen 12 mm vom Papierrand, das Raster hält zusätzlich 3 mm Abstand **in beiden Richtungen** – dabei liegen die Marker nur in den Ecken. Links und rechts der Felder bleiben so 41 bzw. 31 mm bis zum Papierrand ungenutzt. |

Die Ursache ist also zweifach: (1) das Feld ist für **4** schmale Kärtchen ausgelegt, die Beispielwoche braucht höchstens **3**; (2) die Kärtchen sind so schmal wie die Spalte und darum flach – Name und Code müssen nebeneinander auf 14 mm Höhe passen.

## 2 Gemeinsame Regeln aller Alternativen

- **Raster bis an die Eckmarker:** Die Ruhezone (≥ 3 mm) gilt nur rund um die vier Eckmarker. Zwischen den Markern (in deren Zeilen- bzw. Spaltenbereich) darf das Raster bis 7–9 mm an den Papierrand. Eckmarker 16 mm (unverändert, ≥ 14 mm), Mittelpunkte 16 mm vom Rand (heute 20 mm) → Box 8–24 mm, Abstand zum Papierrand 8 mm (≥ 5 mm, NFR-21).
- **Neue Eck-Nummern 244–247** für das neue Raster (heute verworfen, G-02). So erkennt die App ein altes Raster (240–243) sicher und kann «Altes Raster – bitte neu drucken» melden, statt Kärtchen falsch zuzuordnen. In allen Alternativen ändern sich die Kärtchenmasse, d. h. **Raster und Kärtchen müssen einmal neu gedruckt werden**.
- Kärtchen-Code mit eigenem weissem Rand (1 Codefeld = 1/10 der Kantenlänge, wie heute im SVG) und zusätzlich ≥ 0,8 mm Abstand zur Schnittkante.
- Kärtchen ≥ 0,8 mm Luft je Seite im Feld; Legehilfen gepunktet (0,15 mm `#9A9A9A`) zwischen den Kärtchenplätzen.
- Wochenbeginn **Variante A (DA-01)** bleibt: Spalten bzw. Zeilen ab dem Beginntag, Start-Feld mit 0,8-mm-Rahmen und «▶ Start der Woche», Ende-Feld mit «■ Ende · Freitag danach».
- Kontrolllinie 100 mm, Legende mit Symbolen, Titel, «Wochenbeginn: …», «Woche vom ____» wie bisher.
- Namen: Schrift nach Länge in Stufen (Entwurf: automatisch eingepasst, siehe Tabellen), `hyphens: auto` mit `lang="de-CH"` (Safari/iOS trennt Deutsch; Chrome unter Linux nicht – im Entwurf darum Trennstellen für zusammengesetzte Wörter wie «Tomaten-suppe»).

## 3 Die Alternativen

### A – A4 hoch, Tage als Zeilen (`druck-alt-a-raster.png`, `-wochenbeginn.png`, `-kaertchen.png`)

7 Zeilen (Tage) × 2 Spalten (Mittag | Abend). Kärtchen liegen **nebeneinander**, Reihenfolge im Feld von links nach rechts.

| Mass | Wert |
|---|---|
| Seite | A4 hoch 210 × 297 mm, Eckmarker 16 mm bei (16\|16), (194\|16), (16\|281), (194\|281) |
| Raster | Tagesnamen x 7–30 mm (10,5 pt, rechtsbündig), Felder x 31–203 mm, y 34–270 mm; Spaltenkopf «Mittag»/«Abend» 11 pt |
| Feld | **84,5 × 32,2 mm** (Spalte 86 mm, Zeile 33,7 mm, Lücke 1,5 mm) |
| Kärtchen | **27 × 27 mm** (729 mm², 1,8 × heute), Streifen 1,8 mm |
| Code | **13 mm** (Codefeld 1,3 mm) oben links |
| Schrift | Name **10–11 pt** (min. 8 pt), 2–3 Zeilen über die ganze Breite (24 mm) unter dem Code; «Nr.» 7 pt und Symbol 5 mm rechts neben dem Code |
| Pro Feld | **3** nebeneinander (Luft 0,95 mm am Rand, 0,8 mm dazwischen; oben 1,1 mm, unten 4 mm für Start/Ende) |
| Pro Bogen | **63** (7 × 9) |
| Mittelpunkt → Feldgrenze | ≥ 15,2 mm (heute 10,5 mm zur Zeilengrenze, 16 mm zur Spaltengrenze) |
| Wochenbeginn | Funktioniert besonders gut: In der Zeile des Beginntags steht links Mittag = **Ende**, rechts Abend = **Start**; Zeile für Zeile gelesen ist alles chronologisch. Start/Ende zusätzlich klein unter dem Tagesnamen («▶ Start: Abend», «■ Ende: Mittag»), weil die Marke unten im Feld von einem dritten Kärtchen verdeckt werden kann. |

Hinweis zur Vorgabe «Felder ~120 mm breit, 3 Kärtchen à 38 mm»: Bei zwei Spalten auf 210 mm bleiben nach Tagesnamen und Rändern 172 mm, also **84,5 mm pro Feld**. 3 × 38 mm passen nicht; möglich wären 2 × 38 × 26 mm (nur 2 pro Feld – zu wenig, die Beispielwoche hat 3) oder eben **3 × 27 × 27 mm**.

| Vorteile | Nachteile |
|---|---|
| Grösste Schrift bei 3 pro Feld (10–11 pt), kompakte quadratische Kärtchen, Name über die volle Breite | Raster wird **hochformatig**: Druckauftrag, `cellAt()` (Achsen getauscht), Reihenfolge im Feld nach x statt y, Overlay, Vorschau, Anleitungen – alles anfassen |
| Liest sich wie eine Liste (Tag für Tag, links Mittag, rechts Abend); Wochenbeginn chronologisch | Nur noch 3 Kärtchen pro Feld (Anforderung US-01 AK5 / US-16 AK2: 4 → 3) |
| Passt gut an Kühlschrank/Pinnwand (hoch) | Bisherige Gewohnheit «Tage als Spalten» (App-Raster iPad quer) weicht vom Papier ab |
| Magnet (10 mm) findet Platz neben dem Code auf «Nr./Symbol» | 63 statt 108 pro Bogen (für 36 Gerichte + Leere trotzdem 1 Bogen) |

### B – A4 quer, Raster bis an die Ecken (`druck-alt-b-raster.png`, `-kaertchen.png`) – **empfohlen**

Gleiche Anordnung wie heute (Tage als Spalten), aber das Raster nutzt die ganze Seite zwischen den Eckmarkern, und die Kärtchen werden doppelt so gross.

| Mass | Wert |
|---|---|
| Seite | A4 quer 297 × 210 mm, Eckmarker 16 mm bei (16\|16), (281\|16), (16\|194), (281\|194) |
| Raster | «Mittag»/«Abend» gedreht in x 8–17,5 mm; Felder x 19–288 mm, y 34–183 mm; Tagesköpfe y 27–33 mm |
| Feld | **36,9 × 73 mm** (Spalte 38,4 mm; heute 30,6 × 71) |
| Kärtchen | **35 × 22 mm** (770 mm², 1,9 × heute), Streifen 1,8 mm |
| Code | **13 mm** links, vertikal mittig |
| Schrift | Name **9–11 pt** (min. 8 pt), bis 3 Zeilen auf 18,6 mm rechts vom Code; «Nr.» 7 pt, Symbol 3 mm |
| Pro Feld | **3** untereinander (Luft 1 mm seitlich, Abstand 1 mm, unten 4 mm für Start/Ende) |
| Pro Bogen | **60** (5 × 12) |
| Mittelpunkt → Feldgrenze | seitlich 19,2 mm, zur Zeilengrenze ≥ 12,8 mm |
| Wochenbeginn | unverändert wie heute (Variante A), Marke unten im Feld (4-mm-Streifen) bleibt frei |

| Vorteile | Nachteile |
|---|---|
| Kärtchen fast doppelt so gross, Code 13 mm (robuster, siehe 4), Name 9–11 pt statt 6–8 pt | Name-Spalte nur 18,6 mm breit → lange Wörter 9–10 pt oder getrennt |
| Gleiches Bild wie heute und wie die App auf dem iPad (Tage als Spalten); Wochenbeginn-Logik, `cellAt()`-Formel und Reihenfolge nach Höhe bleiben | 3 statt 4 Kärtchen pro Feld (US-01 AK5, US-16 AK2, Druckanleitung) |
| **Kleinster Umsetzungsaufwand:** im Wesentlichen neue Konstanten in `layout.js`, Kärtchen-Innengeometrie, CSS-Schriftgrössen, Fixtures neu | Wenig Platz für einen Magneten (nur über dem Symbol) |
| 1 Bogen für 36 Gerichte + 24 leere Kärtchen | |

**Variante B′ (nicht gerendert), falls 4 pro Feld Pflicht bleiben:** Kärtchen 35 × 17 mm, Code 13 mm, Name 9–10 pt in 2 Zeilen; 4 × 17 + 3 × 1 + 1 = 72 mm im 73-mm-Feld (kein Platz mehr für die Start/Ende-Marke im Feld → Marke in den Tageskopf), 80 pro Bogen.

### C – 2 × A4 quer, Mittag und Abend je eine Seite (`druck-alt-c-raster.png`, `-kaertchen.png`)

Je eine Seite pro Mahlzeit, 7 Spalten × 1 Zeile. Die beiden Blätter hängen untereinander (wie heute Mittag oben, Abend unten).

| Mass | Wert |
|---|---|
| Seite | 2 × A4 quer; grosse Seitenbeschriftung «MITTAG» / «ABEND» 20 pt neben «Woche vom» |
| Raster | Felder x 12–285 mm, y 34–183 mm |
| Feld | **37,5 × 147,5 mm** |
| Kärtchen | **35 × 33 mm** (1155 mm², 2,8 × heute) |
| Code | **16 mm** oben links |
| Schrift | Name **12–13 pt** (min. 9 pt), 2 Zeilen über 31,8 mm; «Nr.» 8,5 pt, Symbol 6,5 mm |
| Pro Feld | **4** untereinander (wie heute) |
| Pro Bogen | **40** (5 × 8) → 36 Gerichte + Leere = **2 Bögen** |
| Eck-Nummern | 8 nötig: Mittag 240–243 (oder 244–247), Abend 248, 249 + **zwei aus dem Kärtchenbereich** (z. B. 238, 239 → `CARD_ID_MAX` 237) |
| Wochenbeginn | wie heute: Start/Ende-Marke in Spalte 0 auf der Mittag- bzw. Abend-Seite |

| Vorteile | Nachteile |
|---|---|
| Grösste Kärtchen und Codes, 4 pro Feld bleiben, sehr gut für Kinder (greifen, lesen, legen) | **2 Rasterseiten + 2 Kärtchenbögen** (heute 1 + 1); Platzbedarf auf dem Tisch/Kühlschrank 30 × 42 cm |
| Code 16 mm: auch aus 50–60 cm sicher | Zwei Fotos (oder beide Blätter in einem Foto aus ~40 cm, siehe 4); Scan-Ablauf und Prüfansicht müssen 2 Seiten zusammenführen |
| Platz für Magnet rechts neben dem Code | Eck-Nummern reichen nicht ohne Eingriff in den Kärtchenbereich; höchster Umsetzungsaufwand |
| | Wieder viel Leerraum im Feld bei 1–2 Gerichten (147 mm hoch) – das Grundproblem kehrt in anderer Form zurück |

### D – wie B, aber Name gross, Code klein in der Ecke (`druck-alt-d-raster.png`, `-kaertchen.png`)

Raster identisch mit B. Nur das Kärtchen ist anders aufgebaut: Name oben über die volle Breite, Code mit Mindestmass unten rechts.

| Mass | Wert |
|---|---|
| Seite, Raster, Feld | wie B (36,9 × 73 mm) |
| Kärtchen | **35 × 23 mm** (805 mm²) |
| Code | **10 mm** (Minimum) unten rechts, 1 mm zur Schnittkante |
| Schrift | Name **12–14 pt** (min. 10 pt), 1–2 Zeilen über 32 mm; Kategorie in Worten 6,5 pt mit Symbol; «Nr.» 8 pt |
| Pro Feld | **3** (unten nur 2 mm frei → Start/Ende-Marke wird vom 3. Kärtchen verdeckt; das Start-Feld bleibt am dicken Rahmen erkennbar) |
| Pro Bogen | **55** (5 × 11) |

| Vorteile | Nachteile |
|---|---|
| **Beste Lesbarkeit** – Name auch von weitem und für Leseanfänger; Kategorie steht in Worten | Code bleibt **10 mm** → Fotoabstand und Robustheit wie heute, keine Reserve |
| Gleicher Umsetzungsaufwand wie B (andere Kärtchen-Innengeometrie, `CARD_CENTER_FROM_MARKER` = (−11,5 \| −5,5)) | Alte und neue Kärtchen haben gleich grosse Codes → die App kann sie nicht an der Grösse unterscheiden; alte Kärtchen auf dem neuen Raster würden ~20 mm daneben gemappt |
| Freie Fläche links unten (Kategorie) für einen Magneten | Kärtchen-Code näher an der Schnittkante → sorgfältig schneiden |

### Geprüft und verworfen

| Idee | Grund |
|---|---|
| **A3 quer** (heutiges Raster × 1,41: Kärtchen 41 × 20 mm, Code 14 mm) | Fast niemand druckt zu Hause A3 (Copyshop, Kosten); «Poster» über 2 × A4 verschiebt die Eckmarker gegeneinander → Homographie falsch. Foto: Raster 386 × 263 mm braucht ≥ 35–40 cm Abstand. Kühlschrank zu klein. |
| **2 × A4 nach Wochenhälften** (Mo–Do, Fr–So) | 4 + 3 Spalten ungleich, Wochenbeginn mitten in der Woche zerfällt auf zwei Blätter, gleicher Mehraufwand wie C ohne dessen Vorteil «4 pro Feld». |
| A4 hoch mit 2 Kärtchen 38 × 26 mm pro Feld | 2 pro Feld reicht für die Beispielwoche nicht (bis 3 Gerichte). |
| Code < 10 mm | Ausserhalb des Rahmens der Architektur. |

## 4 Erkennung und Fotoabstand

**Raster im Bild.** Bildfeld der Hauptkamera (iPhone, ≈ 26 mm KB, 4:3) etwa 1,33·d × 1,0·d, also bei 30 cm ≈ 400 × 300 mm, bei 40 cm ≈ 533 × 400 mm. Massgebend ist die Ausdehnung der Eckmarker-Boxen:

| | Ausdehnung | Anteil am Bild bei 30 cm (Handy passend gedreht) | Bemerkung |
|---|---|---|---|
| Heute | 273 × 186 mm | 68 % × 62 % | |
| A (hoch) | 194 × 281 mm | 65 % × 70 % (Handy hoch) | Handy quer über A4 hoch: 281/300 = **94 %** → zu knapp; Anleitung: «Handy hochkant halten» |
| B, D | 281 × 194 mm | 70 % × 65 % | praktisch wie heute |
| C | je Seite wie B; beide Seiten untereinander 281 × 404 mm | 94 % × 101 % bei 30 cm → beide in einem Foto erst ab **~40 cm** (Handy hoch) | sonst zwei Fotos |
| A3 | 386 × 263 mm | 97 % × 88 % | erst ab ~40 cm |

A4 hoch und A4 quer sind gleichwertig, **sofern das Handy wie das Blatt gedreht wird**. Hochformat braucht diesen Hinweis in der Scan-Anleitung; quer ist intuitiver, weil man das Handy für ein breites Motiv ohnehin quer hält.

**Auflösung pro Codefeld** (Skalierungsstufe 2400 px; die schnelle Stufe 1600 px liefert ⅔ davon):

| Code | 30 cm | 40 cm | 50 cm | 1600 px bei 40 cm |
|---|---|---|---|---|
| 10 mm (heute, D) | 6,0 px | 4,5 px | 3,6 px | 3,0 px |
| 13 mm (A, B) | 7,8 px | 5,9 px | 4,7 px | 3,9 px |
| 16 mm (C) | 9,6 px | 7,2 px | 5,8 px | 4,8 px |

Faustregel: mit Unschärfe und Schräglage braucht js-aruco2 etwa ≥ 4 px pro Codefeld. Code 13 mm bringt damit rund 30 % mehr Reichweite (oder Reserve bei Unschärfe) und wird häufiger schon in der schnellen 1600-px-Stufe gefunden.

**Kontrollmessung mit den gerenderten Bildern** (Idealbild, flach, leicht weichgezeichnet, js-aruco2 mit den App-Parametern; nur zum Vergleich der Alternativen, kein Ersatz für echte Fotos): Alle Codes werden in allen Alternativen bis 90 cm Abstand gefunden. Danach: **D (Code 10 mm)** bricht ab ~110 cm ein (9 von 23 Kärtchen), **A/B (13 mm)** verlieren ab 100 cm einzelne Kärtchen (20–22 von 23) und brechen erst bei 140 cm ein (15 von 23), **C (16 mm)** ist bis 110 cm vollständig. Die Reihenfolge entspricht der Tabelle oben; echte Fotos liegen deutlich darunter (Fixtures von `tests/tools/make-fixtures.mjs` mit den neuen Massen neu erzeugen).

**Zuordnung zum Feld.** Alle Alternativen halten ≥ 12,8 mm zwischen Kärtchen-Mittelpunkt und Feldgrenze (heute 10,5 mm) – ein um 5 mm verrutschtes Kärtchen landet weiter im richtigen Feld. Zu beachten bei der Umsetzung:
- `SIZE_TOL` (± 25 %) prüft die Code-Grösse. Sollen alte (8 mm schwarz) und neue Kärtchen (10,4 mm schwarz bei Code 13) unterschieden werden, Toleranz auf ± 12 % senken oder pro Raster-Generation (Eck-Nummern) die erwartete Grösse wählen.
- A: Reihenfolge im Feld nach **x** (links zuerst) statt nach y.

## 5 Vergleich

| | Heute | **A** A4 hoch | **B** A4 quer | **C** 2 × A4 | **D** wie B, Name gross |
|---|---|---|---|---|---|
| Feld (mm) | 30,6 × 71 | 84,5 × 32,2 | 36,9 × 73 | 37,5 × 147,5 | 36,9 × 73 |
| Kärtchen (mm) | 29 × 14 | 27 × 27 | 35 × 22 | 35 × 33 | 35 × 23 |
| Fläche ggü. heute | 1,0 × | 1,8 × | 1,9 × | 2,8 × | 2,0 × |
| Code | 10 mm | 13 mm | 13 mm | 16 mm | 10 mm |
| Name | 6–8 pt | 10–11 pt | 9–11 pt | 12–13 pt | 12–14 pt |
| «Nr.» | 5,5 pt | 7 pt | 7 pt | 8,5 pt | 8 pt |
| Pro Feld | 4 | 3 | 3 | 4 | 3 |
| Pro Bogen | 108 | 63 | 60 | 40 | 55 |
| Blätter (Raster + Bögen für 36 Gerichte + Leere) | 1 + 1 | 1 + 1 | 1 + 1 | 2 + 2 | 1 + 1 |
| Lesbarkeit | – – | + + | + | + + | + + + |
| Platznutzung | – – | + + | + | o | + |
| Kinder (schneiden, legen, lesen) | – | + | + | + + | + + |
| Kühlschrank / Magnet | – | + + (hoch, Magnetfläche) | o | – (2 Blätter) / + (Magnetfläche) | + (Magnetfläche) |
| Erkennung / Fotoabstand | o | + (Handy hoch halten) | + | + + (aber 2 Fotos) | o |
| Wochenbeginn (Variante A) | ✓ | ✓ besonders klar | ✓ unverändert | ✓ | ✓ (Marke evtl. verdeckt) |
| Umsetzungsaufwand | – | mittel (2–4 Tage) | **klein (1–2 Tage)** | gross (4–6 Tage) | klein (1–2 Tage) |

**Aufwand im Detail**
- **B / D:** `layout.js` (RASTER: Ecken, `gridX` 19, `gridRight` 288, `rowTop` [34, 108,5], `rowH` 74,5, Legehilfen; CARD: Masse und Innengeometrie; `MARKER_BLACK.card`; `CARD_CENTER_FROM_MARKER`; SHEET 5 × 12 bzw. 5 × 11; `CORNER_IDS` 244–247), `print.js` (2 statt 3 Legehilfen, Positionen), `print.css` (Schriftgrössen), `scan-worker.js` (`CORNERS`, `VALID_ID_MAX` 247, Meldung «altes Raster»), Fixtures und Tests neu, Anforderungen «4 → 3 pro Feld» (US-01 AK5, US-16 AK2, Druckanleitung, O-07), `design.md` Kap. 7, Screenshots/Anleitungsbilder.
- **A:** wie B, zusätzlich `rasterPage()` neu (Zeilen = Tage), `printJob('raster')` hochformatig, `cellAt()` mit getauschten Achsen, `slotsFromPlaced()` nach x, Overlay der Prüfansicht, Druckvorschau, Anleitungsbilder.
- **C:** wie B, zusätzlich zwei Seiten pro Druckauftrag, Seitenerkennung über Eck-Nummern (zwei Homographien, wenn beide Seiten im Bild), Scan-Ablauf «Seite 2 fotografieren» bzw. Zusammenführen, ID-Plan (`CARD_ID_MAX` 237, Migration falls 238/239 vergeben).

## 6 Empfehlung

**B – A4 quer, Raster bis an die Ecken, Kärtchen 35 × 22 mm mit 13-mm-Code, 3 pro Feld.**

Begründung: B beantwortet das Feedback direkt – das Raster füllt das Blatt, die Kärtchen sind fast doppelt so gross, der Name ist 9–11 pt statt 6–8 pt –, ohne das gewohnte Bild (Tage als Spalten, wie die App auf dem iPad) und den Wochenbeginn anzutasten. Der grössere Code macht den Foto-Import robuster statt knapper, es bleibt bei einem Rasterblatt und einem Kärtchenbogen, und der Umbau ist der kleinste.

- Wer **Lesbarkeit über alles** stellt (kleine Kinder, Liste am Kühlschrank aus Distanz): **D** auf demselben Raster – gleicher Aufwand, aber ohne Erkennungsreserve. B und D lassen sich auch später noch tauschen, das Raster bleibt gleich.
- Wer das Blatt **hochkant am Kühlschrank** will und Tag-für-Tag lesen möchte: **A** – die schönste Lösung für den Wochenbeginn, aber deutlich mehr Umbau und «Handy hochkant» beim Foto.
- **C** nur, wenn 4 Kärtchen pro Feld zwingend sind und zwei Blätter nicht stören.

**Vom Auftraggeber zu entscheiden:** (1) Alternative; (2) ob 3 Kärtchen pro Feld genügen (sonst B′ oder C); (3) Umgang mit alten Ausdrucken (Empfehlung: neue Eck-Nummern 244–247 und Meldung «Altes Raster – bitte neu drucken»).
