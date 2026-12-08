# Visuelle Hilfen bei Wochenbeginn mitten am Tag (Design)

Ergänzung zu `docs/design.md` § 5.1.1 (DA-01, Variante A), § 7.2 und § 12. Beispiel überall: Wochenbeginn **Freitag Abend**, Planwoche KW 50 = Fr 4. Dez. Abend … Fr 11. Dez. Mittag, Vorlage «Beispielwoche», heute Mi 9. Dez. 2026.

Mockups (`docs/design/`):

| Datei | Inhalt |
|---|---|
| `hilfe-iphone-uebersicht.png` | iPhone, Variante A: «Übersicht» oben/unten, «Tage» Anfang/Ende, Planungshinweis |
| `hilfe-iphone-varianten.png` | iPhone, Variante B (Nummern, verworfen) und neue Einstellung «Einkauf für die nächste Woche» |
| `hilfe-ipad-raster.png` | iPad quer, Raster Variante A mit Planungshinweis |
| `hilfe-druck-raster.png` | Wochenraster A4 quer, Variante A (mit Beispielkärtchen, um die Tönung unter Kärtchen zu zeigen) |
| `hilfe-druck-raster-b.png` | Wochenraster A4 quer, Variante B (verworfen) |
| `hilfe-druck-montag.png` | Wochenraster bei Montag Mittag: unverändert |
| `hilfe-erklaerblatt.png` | Erklärblatt «So liest du unseren Wochenplan», A4 hoch |

Die App-Mockups sind Bildschirmfotos der laufenden App (iPhone 390 × 844, iPad 1180 × 820), in die die neuen Elemente nur zur Darstellung eingesetzt wurden. Die Druckmockups kommen aus `rasterPage()` in `js/print.js`. Alle Zusätze sind in mm auf die Masse aus `js/layout.js` gesetzt.

## 0 Ist-Zustand und Problem

Heute gibt es Start- und Ende-Pillen (App) bzw. «▶ Start der Woche» / «■ Ende · Freitag danach» (Druck). In der Freitag-Spalte des Rasters gehören die beiden Felder zu **zwei verschiedenen Freitagen**: Oben steht das Mittagessen eine Woche später (Ende), unten das Abendessen am ersten Tag (Start). Beide Felder sehen gleich aus. Wer am Freitag 4. Dez. mittags auf das Blatt schaut, findet oben links ein Gericht, das erst für den 11. Dez. gedacht ist. Kinder lesen eine Spalte als einen Tag, und im Schwarzweissdruck hilft nur die 6,5-pt-Zeile ganz unten im Feld. Es fehlt auch ein Hinweis, bis wann die nächste Woche geplant und eingekauft sein muss.

## 1 Wochengrenze im Raster

### Varianten

| | Idee | App | Druck |
|---|---|---|---|
| **A – Schnitt + Tönung** | Das Ende-Feld («nächster Freitag») wird getönt bzw. schraffiert. Ein dicker schwarzer **Schnitt** zwischen Mittag und Abend der Umlauf-Spalte heisst «Wochenwechsel». Das Start-Feld bekommt einen dicken Rahmen. Start und Ende sind beschriftet. | Ende-Feld schraffiert, Balken mit «Wochenwechsel», Start mit 2 px Rahmen. iPhone: Halbtage schraffiert mit «KW 49» / «KW 51 ›», senkrechter Schnitt zwischen Mittag und Abend. | Ende-Feld hellgrau (92 %), Balken 1,2 mm in der Zeilenlücke, «Wochenwechsel» in der Beschriftungsspalte, Leseanleitung im Fuss |
| B – Nummern 1–14 | Jedes Feld trägt seine Position in der Zeitfolge als Zahl im Kreis. Start ❶ und Ende ⓮ sind gefüllt. Es gibt keine Tönung. | Zahl oben links in jedem Feld | Zahl unten im Feld, «So lesen: 1 → 2 → … → 14» |

**Bewertung** (++ … −−)

| Kriterium | A | B |
|---|---|---|
| Wochenwechsel auf einen Blick | ++ (Balken + Grau) | o (man muss 13 und 14 suchen) |
| Für Kinder: «welcher Freitag?» | ++ (grau = später, steht auch so im Feld) | + (14 = zuletzt, aber 14 Zahlen) |
| Schwarzweiss | ++ (Grau, Balkenstärke, Text, Rahmenstärke) | ++ |
| Ruhe im Raster | + (nur Spalte 1 ändert sich) | − (14 Kreise, wirkt wie ein Formular) |
| Risiko für die Erkennung | + (nur helle Fläche und Balken ausserhalb der Kärtchen-Codes, Test nötig) | ++ |
| Montag Mittag unverändert | ++ | ++ |

**Empfehlung: Variante A.** Die Zahlen aus B kommen nur auf das Erklärblatt (§ 2). Dort zeigen sie den Weg, im Raster würden sie stören.

### 1.1 Wann gilt was

| Wochenbeginn | Tönung + Schnitt | Start/Ende-Marke | Leseanleitung (Druck) | Einkauf (Vorgabe) |
|---|---|---|---|---|
| **Montag Mittag** (Vorgabe) | – | – | – | **Keine Erinnerung** → nichts sichtbar |
| anderer Tag, **Mittag** (z. B. Mi Mittag) | – (keine Umlauf-Spalte) | ja, wie bisher | ja, Text «Mittag-Beginn» | automatisch |
| beliebiger Tag, **Abend** (z. B. Fr Abend, auch Mo Abend) | **ja**, Umlauf-Spalte 0 | ja | ja, Text «Abend-Beginn» | automatisch |

Bei Montag Mittag sind App und Druck pixelgleich mit heute (`hilfe-druck-montag.png`). Die Zeile «Wochenbeginn: Montag Mittag» bleibt nach D-05. Die neuen Klassen und Elemente dürfen dann **nicht** im DOM sein, denn bestehende Tests vergleichen den Text.

### 1.2 App – Tokens

| Token | Hell | Dunkel | Verwendung |
|---|---|---|---|
| `--hatch-a` | `--surface` (#FFFFFF) | `--surface` (#24211E) | Grund der Schraffur |
| `--hatch-b` | `#ECE7DF` | `#34302B` | Streifen der Schraffur |
| `--cut` | `--text` (#1F1D1A) | `--text` (#F2EEE8) | Schnittbalken, senkrechter Schnitt |

Schraffur: `repeating-linear-gradient(135deg, var(--hatch-a) 0 7px, var(--hatch-b) 7px 9px)`. Sie ist dekorativ. Dieselbe Aussage steht immer auch als Text daneben (NFR-15). Text auf der Schraffur bekommt einen eigenen Grund (`--surface`, Radius 6, Innenabstand 2/4 px) oder ist `--text` / `--text-2`. Gegen den dunkelsten Streifen ergibt das ≥ 6,2:1 (`--text-2` auf #ECE7DF) bzw. ≥ 14:1 (`--text`). Der Schnitt in `--cut` erreicht gegen `--bg`/`--surface` ≥ 15:1 (Nicht-Text-Kontrast ≥ 3:1 erfüllt). Bei `prefers-contrast: more` werden die Streifen zu `--line-strong`.

### 1.3 iPad quer (Raster) – `hilfe-ipad-raster.png`

- **Zeilen**: Gibt es eine Umlauf-Spalte, bekommt `.grid` die Klasse `wrap`. Dann gilt `grid-template-rows: auto minmax(0,1fr) 26px minmax(0,1fr)`, und die Abend-Felder und das Etikett «Abend» stehen in Zeile 4. Der Abstand Tageskopf → Mittag bleibt 6 px. Ohne Umlauf-Spalte bleibt das Raster unverändert.
- **Schnitt**: `<div class="wb-cut" aria-hidden="true" style="grid-column:2;grid-row:3"><span>Wochenwechsel</span></div>`. Die Linie ist 4 px hoch, `--cut`, Radius 2, ragt je 6 px über die Feldbreite hinaus und steht senkrecht in der Mitte. Die Beschriftung ist eine Pille xs/700 mit Grund `--bg`, 1,5 px Kontur `--text`, Innenabstand 4/8 px, mittig auf der Linie.
- **Ende-Feld** (Position 13, `.cell.mark-end.wrap-end`): Fläche mit Schraffur. Unter der Ende-Pille steht die Zeile **«nächster Freitag · letzte Mahlzeit»** (xs, 600, `--text-2`, mit eigenem Grund `--surface`). Der Wochentag kommt aus `WEEKDAYS[setting.day]`.
- **Start-Feld** (Position 0): 2 px Rahmen `--text` (Innenabstand 5 px statt 6). Ist das Feld heute, hat «Heute» Vorrang: 2 px Akzent und die Pille «Heute · 4. Dez.».
- Die Pillen bleiben wie in § 5.1.1: Start mit gefülltem Grund und «▶ Start · 4. Dez.», Ende mit Kontur und «■ Ende · 11. Dez.».
- Kopf der Umlauf-Spalte unverändert («Freitag» / «4. + 11. Dez.»).
- Platz: Eine Feldzeile wird ≈ 10 px niedriger als heute. US-01 AK5 (iPad quer ohne Scrollen) bleibt erfüllt, auch mit dem Planungshinweis (§ 3, 48 px).

### 1.4 iPhone «Übersicht» – `hilfe-iphone-uebersicht.png` (Bild 1 und 2)

- **Halbtag am Anfang** (Fr 4. Mittag, gehört zu KW 49): Statt «–» kommt eine Zelle mit Schraffur und zwei Zeilen, mittig: «**KW 49**» (sm, 700, `--text`) und «Vorwoche» (xs, 600, `--text-2`). Das ist kein Knopf. Der zugängliche Name bleibt `T.lunchPrevWeek` («Mittag gehört zur Vorwoche (KW 49)»).
- **Halbtag am Ende** (Fr 11. Abend, gehört zu KW 51): Schraffur, «**KW 51 ›**» (sm, 700, `--accent`) und «nächste Woche». Die ganze Zelle ist ein **Knopf** (≥ 44 px), der zur nächsten Woche wechselt (wie «Nächste Woche»). Name: **«Abend gehört zur nächsten Woche (KW 51) – KW 51 öffnen»**.
- **Schnitt**: In der ersten und der letzten Zeile hat die Abend-Zelle `border-left: 4px solid var(--cut)` (statt 1 px `--line`). Der Strich trennt dort genau die beiden Wochen.
- Pillen «▶ Start» / «■ Ende» (bisher nur «Start»/«Ende»): Das Symbol kommt dazu, damit es zu Druck und iPad passt.

### 1.5 iPhone «Tage» (und iPad hoch) – Bild 3 und 4

- Die Hinweiszeile zum Halbtag (`.half-hint`) bekommt die Schraffur, Radius 10 und Innenabstand 10/12 px. Der Text ist `--text`, 500.
- Zwischen Hinweis und erstem Feld (Anfang) bzw. zwischen letztem Feld und Hinweis (Ende) steht eine **Schnittzeile**: zwei 4-px-Linien `--cut` links und rechts einer Pille «Wochenwechsel · ab hier KW 50» bzw. «… ab hier KW 51» (xs/700, Kontur 1,5 px). Sie ist `aria-hidden`, denn die Aussage steht schon im Hinweis.
- Am Ende steht im Hinweis rechts ein Textknopf **«KW 51 planen ›»** (Akzent, 700, Tippfläche 44 px hoch) mit dem Namen «KW 51 planen». Der Text der Zeile heisst kurz «Abend gehört zu KW 51».
- iPad hoch: Hinweis und Schnittzeile stehen in der fehlenden Spalte (wie § 5.1.1). Die Schnittzeile reicht dann nur über diese Spalte.

### 1.6 Druck – Wochenraster A4 quer – `hilfe-druck-raster.png`

Feldgeometrie, Eckmarker, Legehilfen, Kärtchenplätze und `cellAt()` bleiben **unverändert**. Neu sind nur Fläche, Balken und Text innerhalb vorhandener Ränder. Alle Masse in mm, abgeleitet aus `RASTER`:

| Element | Lage (x \| y, B × H) | Gestaltung | Nur bei |
|---|---|---|---|
| Tönung Ende-Feld | = Feld `0M`: (41,75 \| 38) 30,64 × 71 | `background: #EBEBEB` auf `.r-cell` (Graustufe 92 %, Text darauf 17,6:1). Keine Schraffur: Linienmuster erzeugt im Foto Kanten, eine Fläche nicht. | Beginn Abend |
| Schnittbalken | (gridX + gap/2 \| 109,4) = (41,75 \| 109,4), Breite colW − gap = 30,64, Höhe 1,2 | `#000`, Radius 0,3. Liegt in der 2-mm-Lücke zwischen `rowTop[0] + rowH` = 109 und `rowTop[1]` = 111 und berührt keinen Feldrahmen. | Beginn Abend |
| Pfeil auf den Schnitt | (38,9 \| 108,6) 2 × 2,8 | gefülltes Dreieck ▶, `#000` | Beginn Abend |
| «Wochenwechsel» | Box (31 \| 95) 7,6 × 30 | 6,5 pt, 700, gedreht wie `.r-meal` (zentriert y 110). Belegt y ≈ 101–119; «Mittag» endet bei ≈ 81, «Abend» beginnt bei ≈ 139. | Beginn Abend |
| Start-Feld | wie bisher Rahmen 0,8 mm | Streifen-Text neu: **«▶ Start · Freitag Abend»** (`T.pStartAt(tag, mahlzeit)`) | ≠ Mo Mittag |
| Ende-Feld | Streifen wie bisher (4,6 mm über der Unterkante) | **«■ Ende · nächster Freitag»** bei Beginn Abend (ersetzt «Freitag danach»), sonst «■ Ende der Woche» | ≠ Mo Mittag |
| Einkauf | Box (151 \| 24) 115 × 4,2, rechtsbündig bis x 266 | Symbol `i-einkauf` 3,4 mm + 8 pt «Einkauf für die nächste Woche: **Freitag Nachmittag**». Endet bei x 266, also 3 mm vor der Marker-Box (269) = Ruhezone eingehalten. | Erinnerung an (§ 3) |
| Leseanleitung | Box (31 \| 195,2) 235 × 4,6 | 7,5 pt, Piktogramm 15 × 4,5 mm (7 × 2 Mini-Felder, Spalte 0 oben grau, unten dick, Balken dazwischen), dann der Text aus § 2.1. Zwischen den unteren Markern (Ruhezone bis x 31 / ab x 266), über der Kontrolllinie (y 201; 1,2 mm Abstand), ≥ 10 mm vom Papierrand. | ≠ Mo Mittag |

**Erkennung und Kärtchen:** Die Kärtchen sind eigenes Papier. Ihr Marker hat den 1-mm-Weissrand auf dem Kärtchen, darum liegt die Tönung nie im Code (siehe Beispielkärtchen im Mockup). Der Balken liegt ausserhalb jedes Feldes und der Kärtchen-Luft (0,8 mm je Seite) und weit weg von den Eckmarkern. Text im Feld ist nach § 7.2 unschädlich. **Prüfauftrag Test:** Das Scan-Set (`tests/e2e/scan-set.e2e.mjs` bzw. die Fixtures) einmal mit getöntem Raster und Kärtchen im Ende-Feld laufen lassen, auch als Graustufen-Laserdruck (Raster bei 92 % Grau). Werden dort Kandidaten verworfen, wird die Tönung auf `#F0F0F0` aufgehellt. Die Masse bleiben.

## 2 Leseanleitung für die Familie

### Varianten

| | Idee | Bewertung |
|---|---|---|
| **2A – Fusszeile «So lesen»** auf dem Raster | eine Zeile mit Piktogramm, immer bei ≠ Mo Mittag | ++ immer da, kein Zusatzblatt; − nur kurz, 7,5 pt |
| **2B – Erklärblatt A4 hoch** | grosse Schrift, Weg 1 → 14, «Welcher Freitag ist welcher?», Kärtchen-Regeln, Einkaufstag | ++ für Kinder und Gäste; − ein Blatt mehr am Kühlschrank |
| 2C – Kopfzeile mit langer Anleitung | Text unter «Wochenbeginn» | verworfen: Kopf ist bis y 31 voll (Titel, Woche vom, Einkauf); dort wäre nur 1 Zeile mit 6 pt möglich |

**Empfehlung: 2A immer + 2B optional.** Die Fusszeile genügt Erwachsenen. Das Erklärblatt druckt man einmal neu, wenn man den Wochenbeginn ändert, und hängt es daneben.

### 2.1 Texte der Fusszeile (`T.pReadHint`)

- Beginn Abend: «**So lesen:** ▶ Start unten links (Freitag Abend) · dann Tag für Tag nach rechts, oben Mittag, unten Abend · ■ Ende oben links, grau = Mittag am **nächsten** Freitag»
- Beginn Mittag (≠ Mo): «**So lesen:** ▶ Start oben links (Mittwoch Mittag) · dann Tag für Tag nach rechts, oben Mittag, unten Abend · ■ Ende unten rechts (Dienstag Abend)»
- Die Fassung für Freitag Abend braucht bei 7,5 pt ≈ 205 mm von 235 mm (Mockup). Längere Tagesnamen (Donnerstag, Mittwoch) im Entwicklertest messen. Passt es nicht, 7 pt (Minimum).

### 2.2 Erklärblatt «So liest du unseren Wochenplan» – `hilfe-erklaerblatt.png`

- **Aufruf:** Drucken → Abschnitt Wochenraster → Textknopf **«Erklärblatt drucken (A4 hoch)»** (`i-drucken`), nur bei Wochenbeginn ≠ Montag Mittag. Eigener Druckauftrag `printJob('guide', { weekStart, shopping })`, `orientation: 'portrait'`, 1 Seite (P-01: eine Ausrichtung pro Auftrag). Vorschau wie die anderen Druckarten.
- **Masse:** A4 hoch, Ränder 14 mm oben, 16 mm seitlich. Keine Marker. Kontrolllinie `CONTROL.port` (18 \| 281) mit «100 mm – mit Lineal prüfen», weil sie auf jeder Seite steht (NFR-20). Text `#000`, Grau nur `#EBEBEB` (wie Raster).
- **Aufbau** (von oben):
  1. Titel 23 pt/700 «So liest du unseren Wochenplan»; darunter 12 pt «Unsere Woche beginnt am **Freitag Abend** und hört am **nächsten Freitag Mittag** auf. Das sind 14 Mahlzeiten.»
  2. Schema 178 mm breit, 7 × 2 Felder (26 mm hoch), Tagesnamen ab Beginntag. Zahlen 1–14 im Kreis (3,4 mm, Start/Ende 4,2 mm schwarz gefüllt). Graue Pfeile zeigen die Zeitfolge, ein gestrichelter Pfeil führt von 13 unter dem Raster zurück zu 14. Darunter «Nach Donnerstag Abend zurück nach links: Freitag Mittag, eine Woche später». Ende-Feld grau, Start dick, Schnitt wie im Raster.
  3. Drei Kästen (Rahmen 0,4 mm, Radius 2,5): «① Start ▶ – Unten links, dick umrandet: **Freitag Abend**. Hier fängt die Woche an.» · «② Weiter – Tag für Tag nach rechts. In jeder Spalte zuerst **oben Mittag**, dann **unten Abend**.» · «⑭ Ende ■ – Oben links, grau: **Mittag am nächsten Freitag**. Danach kommt das neue Blatt.»
  4. «Welcher Freitag ist welcher?» – Zeitstreifen mit 9 Kästchen: Fr «nur Abend ▶» (dick) · Sa … Do «Mittag + Abend» · Fr «nur Mittag ■» (grau) · Fr «Abend: neues Blatt» (gestrichelt). Text: «Der **graue** Freitag oben ist immer der **spätere** Freitag. Am Freitag Mittag schauen wir oben, am Freitag Abend schon aufs neue Blatt.»
  5. «Wo kommen die Kärtchen hin?» – ein echtes Kärtchen (`cardHtml`, 29 × 14 mm) und drei Punkte: «Jedes Kärtchen **ganz in ein Feld**, nicht über die Linie.» · «Bis zu **4 Kärtchen** untereinander, auf die gepunkteten Linien.» · «Das schwarze Muster nicht zudecken. Die vier Ecken des Blatts frei lassen.» (gleiche Aussagen wie Anleitung Scannen AK5.1, kein neues Versprechen).
  6. «Einkaufen» (nur wenn die Erinnerung an ist) – Symbol 9 mm: «**Freitag Nachmittag** kaufen wir für die nächste Woche ein. Vorher die Kärtchen fürs neue Blatt legen.»
  7. Fuss 8 pt: links «Wochentisch · Wochenbeginn: Freitag Abend», rechts «Aufhängen neben dem Wochenraster».
- **Beginn Mittag (≠ Mo):** Schema ohne Grau, ohne Schnitt und ohne Rückpfeil (Weg 1 oben links … 14 unten rechts). Abschnitt 4 heisst dann «Wann kommt das neue Blatt?»: «Nach dem Abendessen am Dienstag. Ab Mittwoch Mittag gilt das neue Blatt.»
- Schriften: Fliesstext 11 pt (≥ 10 pt für Leseanfänger), Schema-Beschriftung ≥ 9 pt.

## 3 Einkauf und Planung

### Varianten

| | Idee | Bewertung |
|---|---|---|
| 3A – nur abgeleitet | Einkauf = Halbtag vor der ersten Mahlzeit, ohne Einstellung | + null Aufwand; − passt nicht zu jeder Familie (Grosseinkauf Donnerstag) |
| **3B – Einstellung «Einkauf für die nächste Woche»** mit abgeleiteter Vorgabe | Automatisch / Anderer Tag … / Keine Erinnerung | ++ passt immer, ohne Einstellen schon richtig |

**Empfehlung: 3B.** Anzeige in der Woche ab 3 Tagen vor dem Einkauf und auf dem Druck (Kopfzeile, Erklärblatt).

### 3.1 Ableitung «Automatisch»

- Beginn **Abend** → am Beginntag **Nachmittag** (Fr Abend → «Freitag Nachmittag»).
- Beginn **Mittag** → am Vortag **Nachmittag** (Mi Mittag → «Dienstag Nachmittag»).
- Fällt das auf einen **Sonntag**, gilt **Samstag Nachmittag** (Läden in der Schweiz zu).
- Planen-bis = Einkaufszeitpunkt (eine Frist, keine zweite).
- Zeitpunkte für die Berechnung: Vormittag = 08:00, Nachmittag = 14:00, Abend = 18:00 (lokal, wie die 14-Uhr-Regel US-37 AK3).

### 3.2 Einstellung – `hilfe-iphone-varianten.png` (rechts)

- Ort: Mehr → Wochenbeginn (Sheet), unter Vorschau und Hilfetext. Abschnittstitel «Einkauf für die nächste Woche» (sm, 700, `--text-2`). Radiogruppe mit gleichnamigem `aria-labelledby`:
  - «Automatisch: Freitag Nachmittag», Zusatz «vor dem ersten Abendessen der neuen Woche» (bei Mittag-Beginn: «am Tag vor dem ersten Mittagessen»)
  - «Anderer Tag …», Zusatz zeigt die Wahl («Donnerstag Abend»). Öffnet im Sheet eine Liste Mo–So und ein Segmented Control «Vormittag | Nachmittag | Abend».
  - «Keine Erinnerung»
- Hilfetext: «Ab 3 Tagen vorher erinnert die Woche daran, die nächste Woche zu planen. Der Einkaufstag steht auch auf dem gedruckten Raster.»
- Zeile in «Mehr» unter «Wochenbeginn»: Wert rechts «Einkauf: Fr Nachmittag» bzw. «Einkauf: aus».
- Speicherung: `settings.shopping` = `'auto' | 'off' | { day: 0–6, part: 'V'|'N'|'A' }`. **Vorgabe** (fehlender Wert): `'auto'`, ausser bei Wochenbeginn Montag Mittag → `'off'`. Ändert jemand den Wochenbeginn auf etwas anderes als Mo Mittag und der Wert fehlt noch, gilt `'auto'`. Gehört in Export/Import (US-29/30) und wird bei «Alle Daten löschen» entfernt.

### 3.3 Planungshinweis in der Woche

- **Wann:** Erinnerung nicht `'off'`, angezeigt wird die **aktuelle** Planwoche, und es ist jetzt ≥ Einkauf − 72 h und < Beginn der nächsten Planwoche, und die nächste Planwoche hat **weniger als 7** belegte Mahlzeiten.
- **Wo:** iPhone «Übersicht» und «Tage»: Karte zwischen Segmented Control und Inhalt, Rand 12 px. iPad quer: schmale Leiste (48 px) zwischen Kopf und Raster, volle Breite. iPad hoch: wie iPhone.
- **Aussehen:** Fläche `--warning-soft`, Radius 12, Symbol `i-einkauf` 22 px in `--warning-text`, Text `--text`. Rechts Knopf **«Planen ›»** (iPhone) bzw. **«KW 51 planen ›»** (iPad), Grund `--surface`, Akzentschrift 700, Pille, 44 px. Kontrast `--text` auf `--warning-soft` 14,5:1, `--accent` auf `--surface` 8,2:1.
- **Texte** (`T.planHint…`):
  - 0 belegt: Titel «KW 51 noch nicht geplant», Zeile «Beginnt Fr 11. Dez. Abend · Einkauf Fr Nachmittag (in 2 Tagen)»
  - 1–6 belegt: Titel «KW 51: erst 3 von 14 Mahlzeiten geplant», gleiche Zeile
  - Relativ: «(heute)», «(morgen)», «(in 2 Tagen)», «(in 3 Tagen)»; nach dem Einkaufszeitpunkt: «Einkauf war heute Nachmittag».
  - iPad einzeilig: «**Nächste Woche (KW 51) ist noch nicht geplant** · beginnt Fr 11. Dez. Abend · Einkauf Fr Nachmittag, in 2 Tagen»
- **Bedienung:** «Planen ›» wechselt zur nächsten Woche (wie «Nächste Woche», Fokus auf die Wochenbezeichnung). Es gibt kein Schliessen-×. Der Hinweis verschwindet, sobald 7 Mahlzeiten geplant sind oder die Woche beginnt. In anderen Wochen als der aktuellen erscheint er nicht.
- **Zugänglich:** `<section class="plan-hint" aria-labelledby="ph-t">` mit `h2#ph-t` = Titel (als Überschrift, nicht live). Name des Knopfs «KW 51 planen». Das Symbol ist `aria-hidden`.
- **Neues Symbol** `i-einkauf` (Tasche, 24er-Raster, Strich 2): `<path d="M5 8h14l-1.2 12H6.2z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/>`.

## 4 Zugängliche Namen (Zusammenfassung)

| Element | Name / Beschreibung |
|---|---|
| Ende-Feld Raster | Name unverändert «Freitag Mittag». `aria-describedby`-Text: «11. Dez., Ende, nächster Freitag» |
| Start-Feld | unverändert, Beschreibung «4. Dez., Start» |
| Schnitt «Wochenwechsel» (iPad, Tage) | `aria-hidden="true"` (Aussage steckt in Start/Ende bzw. Hinweiszeile) |
| Halbtag Anfang (Übersicht) | `aria-label` «Mittag gehört zur Vorwoche (KW 49)», kein Knopf |
| Halbtag Ende (Übersicht) | Knopf «Abend gehört zur nächsten Woche (KW 51) – KW 51 öffnen» |
| «KW 51 planen ›» (Tage) | Knopf «KW 51 planen» |
| Planungshinweis | Region über `h2` «KW 51 noch nicht geplant», Knopf «KW 51 planen» |
| Einstellung | Radiogruppe «Einkauf für die nächste Woche» |
| Erklärblatt-Knopf | «Erklärblatt drucken (A4 hoch)» |

VoiceOver-Reihenfolge im Raster bleibt Position 0–13. Der Planungshinweis steht in der DOM-Reihenfolge vor dem Raster bzw. der Tabelle.

## 5 Neue Texte (`js/texts.js`)

`wbCut: 'Wochenwechsel'`, `wbCutFrom: (kw) => \`Wochenwechsel · ab hier ${kw}\``, `endNext: (tag) => \`nächster ${tag} · letzte Mahlzeit\``, `halfPrev: 'Vorwoche'`, `halfNext: 'nächste Woche'`, `planNext: (kw) => \`${kw} planen\``, `pStartAt: (tag, mz) => \`▶ Start · ${tag} ${mz}\``, `pEndNext: (tag) => \`■ Ende · nächster ${tag}\``, `pShop: (zeit) => \`Einkauf für die nächste Woche: ${zeit}\``, `pReadHint…` (§ 2.1), `guide…` (§ 2.2), `planHint…` (§ 3.3), `shop…` (§ 3.2). «nächster» passt zu allen Wochentagen, weil alle männlich sind.

## 6 Offene Punkte für Projektleitung / Anforderungen

- Die Einkaufserinnerung (§ 3) ist eine neue Funktion. Vorschlag: neue User Story (nächste freie Nummer, US-48 ist schon vergeben) «Einkauf für die nächste Woche» mit AK aus § 3.1–3.3 und Ergänzung von US-29/30 (Export enthält `shopping`).
- Das Erklärblatt ist eine neue Druckart (US-16 ergänzen oder eigene Story).
- Testauftrag Erkennung mit getöntem Ende-Feld (§ 1.6), bevor die Tönung freigegeben wird.
