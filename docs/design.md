# Design: Wochentisch (Phase 1)

Status: Entwurf 1.2 · Rolle: Design (UI/UX und Druck) · Grundlage: `docs/PROJEKT-BRIEF.md`, `docs/anforderungen.md` (Version 1.2), `docs/usability-review.md`

Änderungen 1.2 (markiert «(ergänzt: Usability iPhone/iPad)» bzw. «(geändert: Usability iPhone/iPad)»): beschlossene Änderungen aus dem Usability-Review iPhone/iPad (B-18), § 12; Fokusregel der Gericht-Auswahl (§ 9.3); Verweise in § 5.1, 5.2, 5.5. Mockups `ux-*.png`.

Änderungen 1.1 (markiert «(ergänzt: …)»): Darstellung bei Wochenbeginn mitten am Tag, Entscheid DA-01 (§ 5.1.1, 7.2, 7.4); Anleitung Drucken und Scannen, US-40 (§ 5.9, 8.9); Anzahl Kärtchen pro Gericht, US-41 (§ 5.6, 8.6). Mockups dazu in `mockup-wochenbeginn.html`.

Begleitdateien in `docs/design/`:

| Datei | Inhalt |
|---|---|
| `tokens.css` | Alle Design-Tokens als CSS Custom Properties (hell + dunkel). **Unverändert nach `css/tokens.css` übernehmen.** |
| `mockup.html` | Statische Mockups (eigenständig, nutzt `tokens.css`). `mockup.html#woche-iphone` zeigt einen Screen allein. Die Komponenten-CSS darin ist als Vorlage für `css/app.css` gedacht. |
| `woche-iphone.png`, `woche-iphone-dunkel.png`, `woche-iphone-toast.png` | Woche iPhone 390×844 (hell, dunkel, mit «Rückgängig»-Meldung nach Import, andere Woche mit «Heute») |
| `woche-ipad.png`, `woche-ipad-dunkel.png` | Woche iPad quer 1180×820, ein Eintrag ausgewählt (Verschieben) |
| `auswahl-iphone.png`, `auswahl-neu-iphone.png` | Gericht-Auswahl (Suche, Filter, «im Feld») und «neu anlegen» |
| `scannen-pruefen-ipad.png` | Prüfansicht mit Overlay, unbekanntes Kärtchen, Ziel-Woche |
| `drucken-ipad.png` | Drucken: Kärtchen + leere Kärtchen mit Vorschau |
| `erststart-iphone.png` | Willkommenshinweis und Installationshinweis |
| `druck-raster.png`, `druck-kaertchen.png`, `druck-uebersicht.png` | Druckgestaltung Raster A4 quer, Kärtchen (4-fach vergrössert), Wochenübersicht |
| `mockup-wochenbeginn.html` | Mockups 1.1 (ergänzt: Wochenbeginn, Druckanleitung, Mehrfachdruck). Über HTTP öffnen (`python3 -m http.server` im Projektordner, dann `/docs/design/mockup-wochenbeginn.html`); übernimmt Stile und Icons aus `mockup.html`, Druckseiten direkt aus `js/print.js` + `css/print.css`. |
| `wochenbeginn-ipad-a.png` | DA-01, empfohlene Variante A: iPad-Raster, Wochenbeginn Freitag Abend, KW 50 · 4.–11. Dez. 2026 |
| `wochenbeginn-ipad-varianten.png` | DA-01, verworfene Varianten B (8 Tagesspalten) und C (2 × 7 in Zeitfolge) |
| `wochenbeginn-iphone-varianten.png` | DA-01, Listen: L1 (empfohlen, Anfang und Ende), L2, L3 |
| `wochenbeginn-druck-a.png` | DA-01, Wochenraster A4 quer für Freitag Abend (Variante A, echte Geometrie aus `layout.js`) |
| `wochenbeginn-druck-b.png`, `wochenbeginn-druck-c.png` | DA-01, verworfene Druckvarianten B und C mit Begründung im Bild |
| `wochenbeginn-druck-uebersicht.png` | DA-01, Wochenübersicht A4 quer mit Datum, Start und Ende |
| `drucken-mehrfach-ipad.png`, `drucken-mehrfach-iphone.png` | US-41: Kärtchen mit Anzahl pro Gericht (iPad; iPhone oben, Liste, Dialog «Anzahl übernehmen») |
| `anleitung-drucken-iphone.png`, `anleitung-scannen-ipad.png` | US-40: Anleitungen als Sheet (iPhone) bzw. Dialog (iPad) |
| `ux-woche-iphone.png`, `ux-auswahl-iphone.png`, `ux-woche-ipad.png`, `ux-kalender-iphone.png`, `ux-scannen-iphone.png` | Usability iPhone/iPad, § 12 (ergänzt: Usability iPhone/iPad) |
| `ux-ist-zustand.jpg` | Ist-Zustand vor dem Review, Kacheln S1–S12 (`docs/usability-review.md`) |

Marker in den Mockups sind Platzhaltermuster; die echten Codes liefert `js/markers.js`.
Alle Beispieldaten stammen aus `js/store.js`.

---

## 1 Designprinzipien

1. **Kärtchen sind das Bindeglied.** Ein Gericht sieht überall gleich aus: Fläche in der Kategorie-Tönung, farbiger Streifen oben, Kategorie-Symbol, Name. In der App, in der Prüfansicht, im Kärtchen-Druck und auf der Wochenübersicht. Wer das Kärtchen in der Hand hält, erkennt es auf dem Bildschirm wieder.
2. **Ruhig und klar.** Warmes Papierweiss statt reinem Weiss, wenige Flächen, keine Verläufe, keine Glas-Effekte, keine farbigen Seitenbalken an Karten. Farbe gehört den Kategorien; die App selbst hat nur einen Akzent (Aubergine).
3. **Nie nur Farbe.** Jede Kategorie hat ein eigenes Strichsymbol (Teller, Schale, Blatt, Schneeflocke, Stern). «Heute» ist mit Text markiert, unbekannte Kärtchen mit «?», Fehler mit Symbol und Text.
4. **Grosse, ehrliche Ziele.** Alles, was man antippen kann, ist mindestens 44 × 44 px gross. Keine versteckten Wischgesten; Ziehen ist immer optional.
5. **Rückgängig statt Nachfragen.** Kleine Änderungen (Entfernen, Vorlage anwenden, Import) passieren sofort und lassen sich zurücknehmen. Nachgefragt wird nur, wenn viel auf einmal verloren gehen kann (Woche leeren, Gericht löschen, Datenimport, Alles löschen).
6. **Fehlermeldungen sagen, was zu tun ist.** Immer: was ist passiert, was hilft, und ein nächster Knopf.
7. **Das System machen lassen.** Systemschrift (Dynamic Type), Systemdruck, Teilen-Menü, Datei- und Kamera-Auswahl von iOS. Keine nachgebauten iOS-Elemente, die sich dann anders verhalten.

---

## 2 Plattform-Grundlagen

- **Schrift:** `html { font: -apple-system-body; font-family: var(--font-sans); }` – damit folgt die Grundgrösse in Safari der iOS-Einstellung «Textgrösse». Auf dem Desktop greift die Browser-Grundgrösse (16 px). Alle Schriftgrössen in `rem`, Abstände in `px`.
- **Viewport-Meta:** `width=device-width, initial-scale=1, viewport-fit=cover` – **ohne** `maximum-scale` und `user-scalable` (NFR-18).
- **Safe Areas:** Kopfbereich `padding-top: env(safe-area-inset-top)`, Tab-Leiste `padding-bottom: env(safe-area-inset-bottom)`, seitlich `max(var(--page-pad), env(safe-area-inset-left/right))` (iPhone quer).
- **Theme-Farbe:** `<meta name="theme-color" content="#FAF8F5" media="(prefers-color-scheme: light)">` und `#1A1816` für dunkel; Manifest `theme_color` / `background_color` `#FAF8F5`.
- **Hell/Dunkel:** ausschliesslich über `prefers-color-scheme` (in `tokens.css`). Keine eigene Umschaltung in Phase 1. Der Druck ist immer hell.
- **Touch:** `touch-action: manipulation` auf Bedienelementen (kein Doppeltipp-Zoom-Verzug), `-webkit-tap-highlight-color: transparent` plus eigener `:active`-Zustand.
- **Breakpoints:**

| Name | Bedingung | Geräte | Woche-Layout |
|---|---|---|---|
| kompakt | Breite < 700 px | iPhone hoch/quer, iPad Slide Over | Tagesliste, ein Tag pro Karte, Mittag über Abend |
| regulär | Breite ≥ 700 px | iPad hoch (820×1180), Split View | Tagesliste, Mittag und Abend nebeneinander |
| raster | Breite ≥ 1024 px **und** Höhe ≥ 700 px | iPad quer (1180×820), Desktop | 7 × 2-Raster wie der Ausdruck |

---

## 3 Design-Tokens

Vollständig in `docs/design/tokens.css`. Hier die Übersicht mit Begründung.

### 3.1 Farben

Kontrast nach WCAG 2.x, gemessen mit der relativen Leuchtdichte (Script im Designprozess, Werte im Kommentar von `tokens.css`).

**Flächen und Text**

| Token | Hell | Dunkel | Verwendung | Kontrast |
|---|---|---|---|---|
| `--bg` | `#FAF8F5` | `#1A1816` | Seitenhintergrund | – |
| `--surface` | `#FFFFFF` | `#24211E` | Karten, Felder, Sheets | – |
| `--surface-2` | `#F3F0EB` | `#2E2A26` | Suchfeld, Tab-Leiste, Segmented Control | – |
| `--surface-sunken` | `#EEEAE3` | `#201D1A` | leeres Feld, Druckvorschau-Grund | – |
| `--line` | `#E3DED6` | `#3D3833` | dekorative Trennlinien | nicht bedeutungstragend |
| `--line-strong` | `#8C857A` | `#8A8278` | Rahmen von Eingaben, Radio, Checkbox | 3,65:1 / 4,23:1 (≥ 3:1 UI) |
| `--text` | `#1F1D1A` | `#F2EEE8` | Haupttext | 16,8:1 / 15,3:1 |
| `--text-2` | `#5E5850` | `#B5ADA2` | Sekundärtext | 7,0:1 / 8,0:1 |
| `--text-3` | `#6E6860` | `#A39B90` | Platzhalter, deaktiviert (nur mit zusätzlichem Hinweis) | ≥ 4,85:1 / 5,2:1 |
| `--accent` | `#6B3F6E` | `#D9B3DB` | Primärknopf, aktive Tabs, «Hinzufügen», Heute | 8,2:1 / 9,6:1 |
| `--text-on-accent` | `#FFFFFF` | `#2A1A2B` | Text auf Akzent | 8,2:1 / 8,9:1 |
| `--accent-soft` | `#F6EEF6` | `#3A2C3B` | ausgewählter Tab, Symbol-Hintergründe | Akzent darauf 7,2:1 |
| `--danger` | `#B42318` | `#FF8A80` | Löschen, Fehler | 6,6:1 / 7,0:1 |
| `--success` | `#1E6B34` | `#7FD49A` | «im Feld», erledigt | 6,6:1 / 9,0:1 |
| `--warning-text` / `--warning-soft` | `#7A5A00` / `#FBF1CF` | `#EBC867` / `#362F1A` | Hinweise (Druckgrösse, > 4 Kärtchen) | 5,7:1 / 8,2:1 |
| `--toast-bg` / `--toast-text` / `--toast-action` | `#2B2824` / `#F2EEE8` / `#E7C6E9` | invertiert | Meldung mit «Rückgängig» | 12,7:1 / 9,5:1 |
| `--focus` | = Akzent | = Akzent | Fokusring 2 px, Abstand 2 px | ≥ 3:1 gegen alle Flächen |

Akzent **Aubergine** wurde gewählt, weil er mit keiner Kategoriefarbe verwechselt werden kann (Orange, Braun, Grün, Gelb, Blau) und auf Papierweiss ruhig wirkt.

**Kategorien**

`color` und `tint` (hell) sind identisch mit `CATEGORIES` in `js/store.js` und werden so gedruckt. Die Grundfarben Orange, Grün und Gelb erreichen auf Weiss keine 3:1 – deshalb gilt:

- Der Farbstreifen ist **dekorativ**; die Kategorie wird zusätzlich über Symbol und (in Listen) Text vermittelt (NFR-15).
- Text in Kategoriefarbe verwendet immer die dunklere **Textvariante** `--cat-*-text`.
- Gerichtnamen auf Kärtchen-Tönung stehen immer in `--text` (≥ 14:1).
- Im Dunkelmodus werden Streifen und Text heller (`--cat-*-color` = `--cat-*-text`, alle ≥ 7:1 auf `--surface`), die Tönung wird zu einer dunklen, leicht gefärbten Fläche.

| Kategorie | Symbol | Streifen hell | Tönung hell | Text hell (auf Weiss / Tönung) | Streifen = Text dunkel | Tönung dunkel |
|---|---|---|---|---|---|---|
| Hauptgericht | Teller (Doppelkreis) | `#E8774F` (2,9:1, dekorativ) | `#FCE6DD` | `#A3431D` (6,2 / 5,2) | `#F29C7A` (7,5:1) | `#3A2820` |
| Beilage | Schale mit Dampf | `#9A6A45` (4,6:1) | `#F0E5DC` | `#7A5232` (6,8 / 5,5) | `#D2A684` (7,3:1) | `#33291F` |
| Gemüse & Salat | Blatt | `#6FA84A` (2,9:1, dekorativ) | `#E5F0DD` | `#3D6B22` (6,3 / 5,4) | `#9CCB7A` (8,6:1) | `#26301F` |
| Kalt & einfach | Schneeflocke | `#E2B53A` (1,9:1, dekorativ) | `#FBF1CF` | `#7A5A00` (6,4 / 5,7) | `#EBC867` (9,9:1) | `#362F1A` |
| Spezial | Stern | `#4A7DB5` (4,3:1) | `#DFE8F3` | `#2D5F95` (6,6 / 5,3) | `#8DB4E0` (7,4:1) | `#1F2A38` |
| Leeres Kärtchen | gestricheltes Kärtchen | `#9A948B` | `#FFFFFF` | `#5E5850` | `#8A8278` | `#24211E` |

Anwendung im HTML: `data-cat="haupt"` am Element setzt `--cat-color`, `--cat-tint`, `--cat-text` (Regeln am Ende von `tokens.css`).

### 3.2 Typografie

Systemschrift (`-apple-system, system-ui, …`), keine Web-Fonts. Zahlen in Nummern und Zeiten mit `font-variant-numeric: tabular-nums`.

| Token | rem | px bei 17 px Grundgrösse | Gewicht | Verwendung |
|---|---|---|---|---|
| `--text-2xl` | 1,75 | 30 | 700 | Seitentitel («KW 50», «Drucken») |
| `--text-xl` | 1,375 | 23 | 700 | Dialogtitel, Wochentitel iPad |
| `--text-lg` | 1,125 | 19 | 700 | Tagesname iPhone, Sheet-Titel |
| `--text-base` | 1 | 17 | 400/600 | Fliesstext, Listen, Knöpfe (600) |
| `--text-md` | 0,9375 | 16 | 500 | Gericht-Chips (iPhone), Datum |
| (Raster-Chip) | 0,875 | 15 | 500 | Gericht-Chips im iPad-Raster |
| `--text-sm` | 0,8125 | 14 | 400–600 | Hilfetexte, Filter-Pillen, Tab-Beschriftung iPad |
| `--text-xs` | 0,75 | 13 | 500–700 | «Nr. X», Badges, Abschnittsetiketten (Grossbuchstaben, Sperrung 0,06 em) |
| Tab-Beschriftung iPhone | 0,65 | 11 | 500/600 | wie iOS-Tab-Leisten |

Zeilenhöhe 1,2 (Titel) bzw. 1,4 (Text); Gerichtnamen 1,25. Gerichtnamen werden **nie abgeschnitten**: `overflow-wrap: anywhere; hyphens: auto` (`lang="de-CH"` am `<html>`).

### 3.3 Abstände, Radien, Grössen

- Abstands-Raster 4 px: `--space-1` 4 … `--space-12` 48. Seitenrand 16 px (kompakt), 24 px (regulär/raster).
- Touch-Ziel `--touch` 44 px. Tab-Leiste 56 px + Safe Area. Kopfzeile ca. 52 px + Safe Area.
- Radien: 4 (Badge), **8 (Gericht-Chip = Kärtchen)**, 12 (Felder, Karten, Knöpfe), 16 (Sheets/Dialoge oben), Pille (Segmented Control, Filter).
- Kärtchen-Streifen im Chip: 4 px (`--chip-band`).
- Lesbare Breite für Formulare und Listen auf dem iPad: `--content-max` 720 px, zentriert.

### 3.4 Schatten und Ebenen

| Token | Hell | Dunkel | Verwendung |
|---|---|---|---|
| `--shadow-1` | 0 1 2 / 8 % | keiner | Tageskarten, Felder |
| `--shadow-2` | 0 2 8 / 10 % | 0 2 8 / 50 % | gezogener Chip, Popover, gewähltes Segment |
| `--shadow-sheet` | 0 −2 24 / 16 % | 0 −2 24 / 60 % | Sheet, Toast |
| `--scrim` | 32 % | 55 % | Abdunklung hinter Sheet/Dialog |

Ebenen (`z-index`): Inhalt 0 · Hinweisbanner 10 · Scrim 20 · Sheet/Dialog 30 · Toast 40.

### 3.5 Bewegung

`--dur-fast` 120 ms (Drücken), `--dur-base` 200 ms (Einblenden), `--dur-sheet` 280 ms (Sheet), Kurve `cubic-bezier(.2,0,0,1)`. Bei `prefers-reduced-motion: reduce` werden alle Dauern 0 (in `tokens.css`); Sheets erscheinen dann ohne Gleiten, Listen springen ohne Animation.

### 3.6 Icons

Inline-SVG, `viewBox 0 0 24 24`, Strich 1,75 px, runde Enden, `stroke="currentColor"`, `fill="none"`, immer `aria-hidden="true"` (Name kommt vom Knopf). Als `<symbol>`-Sprite in `index.html` oder als JS-Konstanten. Die Pfade stehen fertig in `mockup.html` (`<defs>`).

| ID | Motiv | Bedeutung / Einsatz |
|---|---|---|
| `i-woche` | Kalenderblatt mit Raster | Tab «Woche», Willkommen |
| `i-gerichte` | zwei gestapelte Kärtchen | Tab «Gerichte», «Bestehendem Gericht zuordnen» |
| `i-scannen` | Sucher-Ecken mit Kärtchen | Tab «Scannen» |
| `i-drucken` | Drucker | Tab «Drucken», Knopf «Drucken» |
| `i-mehr` | drei Punkte | Tab «Mehr», «Wochenaktionen» |
| `i-plus` | Plus | Hinzufügen, Neu anlegen |
| `i-x` | Kreuz | Entfernen, Schliessen, Ignorieren, Suche löschen |
| `i-up` / `i-down` | Pfeil hoch/runter | nach oben / nach unten |
| `i-chev-l` / `i-chev-r` / `i-chev-d` | Winkel | Vorherige/Nächste Woche, Zurück, Weiter in Listen, Aufklappen |
| `i-suche` | Lupe | Suchfeld |
| `i-kalender` | Kalender mit Pfeil nach oben | In Kalender exportieren |
| `i-teilen` | iOS-Teilen (Kasten mit Pfeil) | Installationshinweis |
| `i-home` | abgerundetes Quadrat mit Plus | «Zum Home-Bildschirm» |
| `i-kamera` | Kamera | Foto aufnehmen, Neues Foto |
| `i-fotos` | Bild mit Berg | Aus Fotos wählen |
| `i-undo` | Bogenpfeil zurück | Rückgängig (im Menü «Import rückgängig») |
| `i-warn` | Dreieck mit ! | Warnung, Fehlerbanner |
| `i-info` | Kreis mit i | Hinweis |
| `i-check` | Haken | erledigt, «im Feld», Ecke gefunden |
| `i-leeren` | Papierkorb | Woche leeren, Gericht löschen |
| `i-kopieren` | zwei Blätter | Woche kopieren |
| `i-vorlage` / `i-vorlage-plus` | Blatt mit Zeilen (+ Plus) | Vorlage anwenden / Als Vorlage speichern, Vorlagen |
| `i-export` / `i-import` | Pfeil aus/in Schale | Daten exportieren / importieren |
| `i-schloss` | Schloss | Datenschutz |
| `i-frage` | Kreis mit ? | Über / Hilfe |
| `i-uhr` | Uhr | Zeiten (Kalender-Einstellungen) |
| `i-griff` | 2 × 3 Punkte | Ziehgriff (nur Hilfsgrafik, kein Bedienelement) |
| `g-haupt` | Teller | Kategorie Hauptgericht |
| `g-beilage` | Schale mit Dampf | Kategorie Beilage |
| `g-gemuese` | Blatt | Kategorie Gemüse & Salat |
| `g-kalt` | Schneeflocke | Kategorie Kalt & einfach |
| `g-spezial` | Stern | Kategorie Spezial |
| `g-blank` | gestricheltes Kärtchen mit Linie | leeres Kärtchen |

---

## 4 Navigation

### 4.1 Entscheid: Tab-Leiste unten auf allen Geräten

**iPhone und iPad verwenden dieselbe Tab-Leiste unten** mit fünf Bereichen: **Woche · Gerichte · Scannen · Drucken · Mehr**. Auf dem iPhone Symbol über Beschriftung (wie iOS), auf dem iPad Symbol neben Beschriftung, als zentrierte Gruppe.

Begründung:
- **Platz für das 7 × 2-Raster.** Auf dem iPad quer muss die ganze Woche ohne Scrollen sichtbar sein (US-01 AK5). Eine Seitenleiste (≈ 240 px) nimmt jeder der sieben Spalten ≈ 35 px weg; Gerichtnamen würden dreizeilig, das Raster gerät über die Höhe. Die Tab-Leiste kostet nur ≈ 76 px Höhe, die verfügbar sind.
- **Nur fünf Bereiche, flache Hierarchie.** Eine Seitenleiste lohnt sich bei vielen Bereichen oder tiefen Listen – beides fehlt.
- **Ein Bedienmodell für die ganze Familie.** Wer am iPhone gelernt hat, findet sich am iPad sofort zurecht; Daumen erreichen die Leiste auch am gehaltenen iPad.
- **Weniger Code und Testfälle** (ein Navigationsbaustein, eine Rolle `link` pro Bereich).

Die Bereichsnamen weichen von der ersten Fassung in `anforderungen.md` ab: «Foto» heisst **«Scannen»** (beschreibt die Tätigkeit, nicht das Medium; das Foto ist nur Mittel), «Einstellungen» heisst **«Mehr»** (enthält auch Daten, Vorlagen, Datenschutz, Lizenzen). In `anforderungen.md` 4.8 und den Flows mit «(geändert durch Design)» nachgeführt.

Technik: `<nav aria-label="Hauptbereiche">` mit fünf `<a href="#/…">`; der aktive Bereich hat `aria-current="page"` und wird zusätzlich zur Farbe durch eine Pillenfläche hinter dem Symbol und fette Beschriftung markiert.

### 4.2 Hash-Routen

| Route | Screen | Bemerkung |
|---|---|---|
| `#/woche` | Woche | Start. Die angezeigte Woche ist **nicht** Teil der Route (US-02 AK4: Neuladen startet in der aktuellen Woche). Leere/unbekannte Route → `#/woche`. |
| `#/gerichte` | Gerichte-Verwaltung | |
| `#/gerichte/neu` | Sheet «Neues Gericht» über der Liste | |
| `#/gerichte/<id>` | Sheet «Gericht bearbeiten» | unbekannte ID → `#/gerichte` |
| `#/vorlagen` | Vorlagen-Liste | erreichbar über «Mehr» und «Wochenaktionen» → «Vorlagen verwalten» |
| `#/vorlagen/<id>` | Vorlage-Vorschau | |
| `#/scannen` | Scannen (Anleitung, Fortschritt, Fehler, Prüfansicht) | Zustand nur im Speicher. Nach Neuladen immer Anleitung (das Foto wird nie gespeichert). |
| `#/drucken`, `#/drucken/raster`, `#/drucken/kaertchen`, `#/drucken/uebersicht` | Drucken mit gewählter Art | `#/drucken` = zuletzt gewählte Art, Vorgabe Wochenraster |
| `#/mehr` | Mehr | |
| `#/mehr/datenschutz` | Datenschutz | |
| `#/mehr/ueber` | Über & Lizenzen | |

Dialoge und Sheets (Gericht-Auswahl, Wochenaktionen, Bestätigungen) haben **keine** eigene Route; «Zurück» des Browsers bzw. Wischen schliesst sie nicht unerwartet. Unterseiten (`/datenschutz`, `/<id>`) haben links oben einen Zurück-Knopf «Zurück» mit `i-chev-l` und dem Namen der Elternseite als sichtbarem Text («Mehr», «Gerichte», «Vorlagen»).

Seitentitel (`document.title`): «Woche – Wochentisch», «Gerichte – Wochentisch» usw.; beim Wechsel wird der Fokus auf die `h1` gesetzt (`tabindex="-1"`).

---

## 5 Screens

Für jeden Screen: Aufbau, Zustände, Verhalten auf **iPhone 390×844**, **iPad hoch 820×1180**, **iPad quer 1180×820**.

### 5.1 Woche (`#/woche`)

> (ergänzt: Usability iPhone/iPad) Auf dem iPhone ist die Vorgabe die Ansicht «Übersicht» (§ 12.2); die folgende Tagesliste ist die Ansicht «Tage». Auf dem iPad öffnet die Auswahl als Popover (§ 12.5); «In Kalender exportieren» öffnet zuerst «In den Familienkalender» (§ 12.4).

Mockups: `woche-iphone.png`, `woche-iphone-dunkel.png`, `woche-iphone-toast.png`, `woche-ipad.png`, `woche-ipad-dunkel.png`, `erststart-iphone.png`.

**Kopf**
- `h1` mit Text «KW 50 · 7.–13. Dez. 2026» (exakt so im Textinhalt). iPhone/iPad hoch: zweizeilig dargestellt – «KW 50» gross (2xl, 700), darunter «7.–13. Dez. 2026» (md, `--text-2`); der Trenner « · » ist visuell versteckt, bleibt aber im Text (Test und VoiceOver lesen die ganze Bezeichnung). iPad quer: einzeilig in xl.
- Wochenwechsel: Pillengruppe mit «Vorherige Woche» (`i-chev-l`) und «Nächste Woche» (`i-chev-r`), je 44 × 44, nur Symbol + `aria-label`.
- «Heute»: umrandete Pille links der Pfeile, **nur sichtbar**, wenn nicht die aktuelle Woche angezeigt wird (nicht bloss deaktiviert).
- «Wochenaktionen»: iPhone runder Knopf `i-mehr` (44 × 44, Fläche `--surface-2`); iPad sichtbare Beschriftung «Aktionen» mit Symbol (Name bleibt «Wochenaktionen»; die sichtbare Beschriftung ist Teil davon nicht, daher `aria-label` – zulässig, weil «Aktionen» im Namen «Wochenaktionen» enthalten ist, WCAG 2.5.3).

**Wochenaktionen** (Dialog «Wochenaktionen»; iPhone als Sheet von unten, iPad als Popover unter dem Knopf, 320 px breit). Ein `<dialog>` mit gewöhnlichen Knöpfen (nicht `role=menu`), jeweils Symbol + Text, Reihenfolge:
1. «In Kalender exportieren» (`i-kalender`)
2. «Woche kopieren» (`i-kopieren`)
3. «Als Vorlage speichern» (`i-vorlage-plus`)
4. «Vorlage anwenden» (`i-vorlage`)
5. «Vorlagen verwalten» (`i-vorlage`, mit `i-chev-r`)
6. «Import rückgängig» (`i-undo`) – nur solange ein Import zurückgenommen werden kann (US-26 AK1)
7. Trennlinie, «Woche leeren» (`i-leeren`, Textfarbe `--danger`)

Bei leerer Woche sind «In Kalender exportieren», «Als Vorlage speichern» und «Woche leeren» deaktiviert (`disabled`) und zeigen darunter den Hinweis «Diese Woche ist noch leer.» (einmal, unter dem Titel des Dialogs). Nach Auswahl einer Aktion schliesst der Dialog und die Folgeaktion (Bestätigung, Teilen-Menü) startet.

**iPhone (kompakt) – Tagesliste**
- Vertikal scrollende Liste von sieben **Tageskarten** (`--surface`, Radius 12, Rand `--line`).
- Kartenkopf: `h2` «Montag» (lg, 700) + Datum «7. Dez.» (`--text-2`). Heute: Rand 2 px Akzent **und** Badge «Heute» (Akzent-Pille, weisser Text). Zugänglicher Text der `h2`: «Mittwoch 9. Dez., heute».
- Darin zwei Felder untereinander, je mit Etikett «MITTAG» / «ABEND» (xs, Grossbuchstaben, `--text-2`), getrennt durch eine Linie.
- Feld = `<section role="group" aria-label="Montag Mittag">` mit `<ul>` der Einträge und dem Knopf «Hinzufügen» (sichtbar «+ Hinzufügen», Name «Hinzufügen: Montag Mittag»).
- Eintrag = **Gericht-Chip** (siehe 6.1) in voller Breite: Symbol, Name, rechts die Aktionen. «nach oben» / «nach unten» erscheinen nur, wenn das Feld ≥ 2 Einträge hat; beim ersten bzw. letzten Eintrag ist der jeweilige Pfeil `aria-disabled="true"` (bleibt fokussierbar, 35 % Deckkraft). «entfernen» ist immer da.
- Leeres Feld: «Hinzufügen» als gestrichelte Fläche in voller Breite (`--surface-sunken`, 1,5 px gestrichelt `--line-strong`).
- Ab dem 5. Eintrag erscheint unter den Chips der Hinweis «Passt gedruckt nicht mehr ins Raster» (`i-warn`, `--warning-soft`).
- Beim Start scrollt die Liste so, dass der heutige Tag oben steht (nur in der aktuellen Woche; ohne Animation bei reduzierter Bewegung).

**iPad hoch (regulär, 820×1180)** – wie iPhone, aber in jeder Tageskarte **Mittag und Abend nebeneinander** (zwei Spalten à ≈ 370 px, Etikett über jeder Spalte). Chip-Aktionen immer sichtbar. Seitenrand 24 px. Eine Tageskarte ist so ≈ 160–260 px hoch; die Woche passt in ≈ 1,5 Bildschirmhöhen.

**iPad quer (raster, 1180×820) – 7 × 2-Raster wie der Ausdruck**
- CSS-Grid: Etikettspalte 52 px + 7 gleich breite Spalten (≈ 146 px), Abstand 8 px; Zeilen: Tageskopf + 2 Feldzeilen (`1fr` jeweils).
- Tageskopf: «Montag» (md, 700) / «7. Dez.» (sm). Heute: ganze Kopfzelle in Akzent mit «Heute, 9. Dez.»; beide Felder des Tages mit 2 px Akzentrand.
- Feld = Karte (`--surface`, Rand, Radius 12, Innenabstand 6). Chips kompakt (Schrift 0,875 rem): Symbol links, Name umbrechend, «entfernen» als 44 × 44-Fläche oben rechts, die über den Chip-Rand in den Feldabstand ragt (Symbol 18 px sichtbar).
- **Verschieben im Raster:** Antippen des Chips (Knopf «<Gericht> verschieben», `aria-expanded`) wählt ihn aus: schwarzer 2-px-Rahmen, darunter zwei 44 px hohe Knöpfe «nach oben» / «nach unten». Erneutes Antippen, Escape oder Antippen anderswo hebt die Auswahl auf. Begründung: Drei 44-px-Knöpfe pro Chip passen nicht in 146 px Spaltenbreite, ohne dass Namen in Einzelbuchstaben zerfallen. (In `anforderungen.md` ergänzt.)
- «Hinzufügen» als Textknopf unter den Chips; leeres Feld: gestrichelte Fläche, die das ganze Feld füllt.
- Platz: Kopf 88 px, Tageskopf 48, Tab-Leiste 76 → zwei Feldzeilen à ≈ 300 px = 4 einzeilige oder 3–4 zweizeilige Chips plus «Hinzufügen». Mehr Einträge oder grosse Schrift: Das Feld wächst, die Seite scrollt vertikal (AK5 gilt bei Standard-Textgrösse).

**Ziehen (US-06 AK1/AK4, alle Layouts)**: Langes Drücken (300 ms) auf die Chip-Fläche (nicht auf die Knöpfe) hebt den Chip an (`--shadow-2`, 2 % grösser), andere Chips weichen aus; Loslassen in einem anderen Feld verschiebt ihn dorthin (Zielfeld mit 2-px-Akzentrand markiert). Während des Ziehens scrollt die Liste am oberen/unteren Rand. Abbruch: zurück an den Ausgangsort ziehen. Ziehen ist nie der einzige Weg (WCAG 2.5.7).

**Zustände**
- *Normal*: wie oben.
- *Leer* (ganze Woche): alle Felder mit gestrichelter Hinzufügen-Fläche; kein zusätzlicher Leerzustand, damit die Struktur sichtbar bleibt.
- *Erststart*: Willkommenskarte über der Tagesliste (siehe 5.9).
- *Laden*: kein Spinner – Daten kommen synchron aus localStorage; die Seite rendert sofort.
- *Fehler*: «Speichern nicht möglich» als Banner oben (6.8). Beschädigte Daten beim Start: Banner «Gespeicherte Daten waren beschädigt …».
- *Rückmeldungen*: Entfernen, Leeren, Vorlage anwenden, Import, Kopieren → Toast (6.6).

**Dialoge aus der Woche**
- **Woche leeren**: Bestätigung (6.4, Variante Alert) Titel «Alle 14 Felder der KW 50 leeren?», Text «Die Gerichte bleiben in der Gerichteliste.», Knöpfe «Abbrechen» / «Leeren» (danger). Danach Toast «KW 50 geleert» + «Rückgängig».
- **Woche kopieren**: Dialog «Woche kopieren». Ziel als Segmented Control «Nächste Woche» (Vorgabe) / «Andere Woche …»; bei «Andere Woche …» erscheint ein Wochenwähler (‹ «KW 52 · 21.–27. Dez. 2026» ›, ±52 Wochen). Ist das Ziel nicht leer: Text «KW 51 hat schon 3 belegte Felder.» und Segmented Control «Ersetzen» / «Ergänzen» (Vorgabe: keine Auswahl – Pflichtwahl, «Kopieren» bis dahin deaktiviert). Knopf «Kopieren». Danach Toast «In KW 51 kopiert» mit «Zur Woche wechseln».
- **Als Vorlage speichern**: Dialog mit Feld «Name» (Vorschlag «Vorlage KW 50», vorausgewählt), «Speichern». Gibt es den Namen: zweiter Schritt «Vorlage „Testwoche A“ überschreiben?» – «Abbrechen» / «Überschreiben». Toast «Vorlage „Testwoche A“ gespeichert».
- **Vorlage anwenden**: Dialog «Vorlage anwenden», Liste der Vorlagen (Name, darunter «14 Felder belegt»); Antippen → bei nicht leerer Woche Frage im selben Dialog «KW 51 ist nicht leer.» mit «Ersetzen» / «Ergänzen» (und «Abbrechen»); bei leerer Woche sofort anwenden. Toast «Vorlage „Testwoche A“ angewendet» + «Rückgängig».
- **In Kalender exportieren**: kein eigener Dialog; iOS-Teilen-Menü bzw. Download. Danach Toast «Kalenderdatei erstellt: wochentisch-KW50-2026.ics».

### 5.1.1 Wochenbeginn mitten am Tag – Entscheid DA-01 (ergänzt: Wochenbeginn)

Mockups: `wochenbeginn-ipad-a.png`, `wochenbeginn-ipad-varianten.png`, `wochenbeginn-iphone-varianten.png`, `wochenbeginn-druck-a.png`, `wochenbeginn-druck-b.png`, `wochenbeginn-druck-c.png`, `wochenbeginn-druck-uebersicht.png`. Beispiel überall: Wochenbeginn **Freitag Abend**, Planwoche KW 50 = Fr 4. Dez. Abend (Position 0) … Fr 11. Dez. Mittag (Position 13), Vorlage «Beispielwoche» angewendet, heute Mi 9. Dez.

**Problem.** Beginnt die Woche mit dem Abendessen, liegen 8 Kalendertage im Fenster; der erste und der letzte Tag haben nur je eine Mahlzeit, und derselbe Wochentag (Freitag) kommt zweimal vor (Abend am Anfang, Mittag am Ende). Beginnt sie mit dem Mittagessen an einem anderen Tag als Montag, ist es nur eine Drehung der Spalten (7 volle Tage) – das ist unkritisch.

**Geprüfte Varianten**

| | Idee | Raster (iPad quer, Druck) | Ergebnis |
|---|---|---|---|
| **A** | 7 Spalten = Wochentage ab dem Beginntag (Fr … Do), Zeilen wie bisher Mittag oben, Abend unten. Die Spalte des Beginntags enthält unten den **Start** (Fr 4. Dez. Abend) und oben das **Ende** (Fr 11. Dez. Mittag, «Umlauf»). | Geometrie identisch mit dem Standard-Raster | **empfohlen** |
| A′ | Wie A, aber Zeilen getauscht («Abend» oben, «Mittag» unten), damit die Lesereihenfolge spaltenweise stimmt. | Geht nur auf, wenn eine Spalte Abend von Tag d **und** Mittag von Tag d+1 enthält (Fr Abend / Sa Mittag, Sa Abend / So Mittag …). Dann gehört keine Spalte mehr zu einem Wochentag; Kopf «Fr/Sa» o. ä.; Mittag unten widerspricht dem Standard-Raster. | verworfen: Kinder finden «Samstag» in zwei Spalten |
| B | 8 Tagesspalten (Fr 4. … Fr 11.), erste Spalte nur Abend, letzte nur Mittag, Rest-Halbfelder schraffiert. | Druck: 8 × 32,14 mm = 257 mm nötig, zwischen den Ruhezonen der Eckmarker stehen 235 mm (x 31–266) zur Verfügung → Feld 26,6 mm < Kärtchen 29 mm. Nach links/rechts ausweichen geht nicht (Ruhezonen, Abend-Zeile reicht bis y 182). App: Spalten 127 statt 146 px. | verworfen (passt nicht aufs Papier) |
| C | Zeile 1 = Positionen 0–6, Zeile 2 = 7–13, jedes Feld beschriftet. | Mittag/Abend wechseln innerhalb der Zeilen; für Zeile 2 gibt es auf dem Papier keinen Platz für Köpfe (Lücke 2 mm) → nur 6-pt-Beschriftung im Feld; der Standard (Mo Mittag) sähe anders aus als bisher, ausser mit Sonderfall. | verworfen |

**Bewertung** (++ sehr gut … −− schlecht)

| Kriterium | A | A′ | B | C |
|---|---|---|---|---|
| Eindeutig: welches Datum / welche Mahlzeit | + (Start/Ende-Marken, Datum je Feld in der Umlauf-Spalte) | o | ++ | + |
| Für Kinder erkennbar (gedrucktes Raster ohne Datum) | ++ (Spalte = Wochentag, Zeile = Mahlzeit, wie immer) | −− | – (gibt es nicht) | −− |
| Platz (Kärtchenbreite, iPad ohne Scrollen) | ++ (unverändert 30,64 mm Feld, 0,8 mm Luft je Seite) | ++ | −− | ++ |
| Scan-Robustheit | ++ (`cellAt()` und Feldgeometrie unverändert, nur Spalte → Wochentag verschoben) | ++ | −− | ++ |
| Zeitliche Reihenfolge sichtbar | o (Start/Ende markiert; sonst Tag für Tag) | ++ | ++ | ++ |
| Standard Mo Mittag wie bisher | ++ (identisch) | + | ++ | – |

**Entscheid:** Variante **A** für alle Raster-Darstellungen (iPad quer, gedrucktes Wochenraster, Wochenübersicht, «Erkannte Woche» in der Prüfansicht, Vorlagen-Vorschau). Für die **Listen** (iPhone, iPad hoch) die zeitliche Darstellung **L1** (Tageskarten nach Kalenderdatum), weil eine Liste von oben nach unten gelesen wird und dort die Halbtage ohne Platzproblem darstellbar sind. Begründung: Für das Legen der Kärtchen zählt nur «Wochentag × Mahlzeit», und diese Kombination kommt pro Planwoche genau einmal vor – darum stimmt in A das Feld «Freitag Mittag» immer, egal ob man es als «diesen» oder «nächsten» Freitag versteht. Die Geometrie bleibt exakt die des bisherigen Rasters (NFR-09), und bei Montag Mittag ist A identisch mit dem Bisherigen. Die Daten liefert schon `gridCells()` / `periodDays()` aus `js/planweek.js`.

**Regeln für Variante A (alle Raster)**
- Spalten beginnen beim Wochentag des Wochenbeginns (`columnWeekdays()`); Zeilen immer Mittag oben, Abend unten.
- Nur wenn der Wochenbeginn ein **Abend** ist, gibt es die **Umlauf-Spalte** (Spalte 0): unten das erste Feld (Position 0), oben das letzte (Position 13).
- **Start-Marke** am Feld Position 0, **Ende-Marke** am Feld Position 13 – bei *jedem* Wochenbeginn ausser Montag Mittag (dort bleibt alles wie bisher, ohne Marken). Bildschirm: Pille oben im Feld – Start: Fläche `--text`, Schrift `--surface`, gefülltes Dreieck ▶, «Start · 4. Dez.»; Ende: Kontur 1,5 px `--text`, gefülltes Quadrat ■, «Ende · 11. Dez.». Keine Akzentfarbe (die gehört «Heute»).
- Kopf der Umlauf-Spalte: «Freitag» und darunter «4. + 11. Dez.»; die Kopfzelle wird nie als Ganzes «Heute» eingefärbt, auch wenn eines der beiden Daten heute ist – dann trägt nur das betroffene Feld den Heute-Rand und in der Pille «Heute · 11. Dez.» statt des Datums (US-37 AK4).
- Feld-Namen unverändert («Freitag Mittag», «Hinzufügen: Freitag Abend»); das Datum der Pille ist per `aria-describedby` am Feld zugänglich (4.8). DOM-Reihenfolge im Raster = **Positionsreihenfolge 0–13** (Fr Abend, Sa Mittag, … Do Abend, Fr Mittag), damit VoiceOver chronologisch liest; die Darstellung legt `grid-column`/`grid-row` fest. (Bei Montag Mittag ergibt das die bisherige tagweise Reihenfolge.)

**Liste L1 (iPhone, iPad hoch)**
- Tageskarten nach Kalenderdatum, 7 oder 8 Karten (`periodDays()`).
- Erste Karte bei Beginn Abend: Kopf «Freitag 4. Dez.» mit Start-Pille rechts; statt eines Mittag-Feldes eine Hinweiszeile ohne Rahmen und ohne «Hinzufügen» (`i-info`, sm, `--text-2`): «Mittag gehört zur Vorwoche (KW 49)». Letzte Karte: Ende-Pille, Hinweis «Abend gehört zur nächsten Woche (KW 51)». So wirkt die fehlende Mahlzeit nicht wie ein leeres Feld (US-37 AK5).
- Bei Beginn Mittag an einem anderen Tag: 7 Karten ab diesem Tag, Start-Pille auf der ersten, Ende-Pille auf der letzten Karte; keine Hinweiszeilen.
- Heute: wie bisher (Rand + Badge); am Umbruchtag trägt die Karte des heutigen Tages Badge «Heute» und die Start- bzw. Ende-Pille.
- iPad hoch (zwei Spalten Mittag | Abend): Bei Halbtagen steht die Hinweiszeile in der fehlenden Spalte, gleiche Höhe wie ein Etikett, damit Abend immer rechts bleibt.

**Verworfene Listen-Varianten** (`wochenbeginn-iphone-varianten.png`): L2 (Karten wie Rasterspalten – Freitag-Karte mit zwei Daten, Mittag 11. vor Abend 4.; widerspricht der Leserichtung einer Liste), L3 (14 nummerierte Mahlzeiten ohne Tagesgruppen – eindeutig, aber doppelt so lang und anders als der Standard).

**Weitere Orte**
- *Kopfzeile:* unverändert «KW 50 · 4.–11. Dez. 2026» (US-37).
- *Gericht-Auswahl:* Titel «Freitag Mittag», darunter das Datum «11. Dez.» (US-03 AK1) und bei Position 0/13 zusätzlich «· Start» bzw. «· Ende».
- *Vorlagen-Vorschau:* Variante A ohne Datum; Pillen nur «Start» / «Ende».
- *Prüfansicht «Erkannte Woche»:* Tabelle wie bisher Zeilen = Rasterspalten (wie das fotografierte Blatt), Zeilenkopf Wochentag; jedes Feld hat oben eine Zeile mit Datum und Mahlzeit der Ziel-Planwoche («Fr 4. Dez. Abend», US-39 AK3), die Umlauf-Zeile zusätzlich Start/Ende. Über der Tabelle die Spanne «KW 50 · Fr 4. Dez. Abend – Fr 11. Dez. Mittag». Hinweis bei abweichend gedrucktem Raster (US-39 AK4) als Hinweisbanner (Info) über der Ziel-Auswahl.
- *Druck:* siehe 7.2 (Raster) und 7.4 (Wochenübersicht).

### 5.2 Gericht-Auswahl (Sheet)

> (ergänzt: Usability iPhone/iPad) Erweitert durch § 12.3: Grabber und Wischen, Fokus in der Suche, «Im Feld» als Chips, «Vorschläge», akzentfreie Suche, Suche leert sich nach Auswahl.

Mockups: `auswahl-iphone.png`, `auswahl-neu-iphone.png`.

- **Form:** iPhone Sheet von unten bis knapp unter die Statusleiste (Radius 16 oben, Griff); iPad zentrierter Dialog 560 × max. 720 px. `<dialog>` mit `aria-labelledby` auf den Titel.
- **Kopf:** Titel = Feldname «Montag Mittag» (lg, 700, zentriert), rechts «Fertig» (Textknopf Akzent). Darunter Zusammenfassung «Im Feld: Spaghetti Bolognese, Gemischter Salat» bzw. «Feld ist noch leer» (`aria-live="polite"`, damit VoiceOver jede Hinzufügung ansagt).
- **Suchfeld** (`type="search"`, Name «Gericht suchen», Platzhalter «Gericht suchen»), mit Löschknopf «Suche löschen». Sucht Teilstring ohne Gross-/Kleinschreibung.
- **Kategorien-Filter:** horizontal scrollende Pillen «Alle», «Hauptgericht», … (je mit Symbol); Einfachauswahl, `aria-pressed`. Gewählt = dunkle Pille (`--text` als Fläche).
- **Liste:** nach Kategorie gruppiert, Abschnittskopf mit Symbol, Name in `--cat-text`, Anzahl rechts. Zeilen ≥ 52 px: Farbstreifen 6 px links **innerhalb** der Zeile (Kärtchen-Farbe als Marke, kein Karten-Akzentbalken), Name, rechts «Nr. 17» bzw. «ohne Nr.». Ist das Gericht schon im Feld: Badge «im Feld» mit Haken (bei mehrfach: «2× im Feld»). Antippen fügt an und lässt das Sheet offen; kurze Bestätigung durch die Zusammenfassung und einen 120-ms-Hintergrundblitz der Zeile (entfällt bei reduzierter Bewegung).
- **Neu anlegen:** Hat die Suche keinen exakten Treffer, steht unter der Liste die Zeile «„sal“ neu anlegen» (Plus, Akzent). Antippen ersetzt die Zeile durch das Feld «„Kürbisrisotto“ neu anlegen» (Gruppe): Satz «Wähle die Kategorie. Das Gericht bekommt die Kärtchen-Nummer 36.», Kategorie als Radiogruppe (5 Zeilen à 44 px, Symbol + Name, gewählte Zeile in Kategorie-Tönung, Vorgabe Hauptgericht), Knopf «Anlegen und hinzufügen» (primär). Ohne freie Nummer: Satz lautet «Keine Kärtchen-Nummer frei – dieses Gericht kann nicht gedruckt und gescannt werden.».
- **Duplikat (US-04 AK4):** Bei exaktem Treffer (ohne Gross-/Kleinschreibung) erscheint statt «neu anlegen» nichts; der Treffer steht zuoberst mit Hinweis «Gibt es schon».
- **Zustände:** *leer* (Suche ohne Treffer) «Kein Gericht gefunden.» + Neu-anlegen; *Filter ohne Treffer* «Keine Gerichte in dieser Kategorie.»; *keine Gerichte überhaupt* «Noch keine Gerichte. Tippe einen Namen ein, um das erste anzulegen.»
- **iPad quer/hoch:** identisch im Dialog; die Liste scrollt im Dialog, Kopf und Suchfeld bleiben stehen.

### 5.3 Gerichte-Verwaltung (`#/gerichte`)

- **Kopf:** `h1` «Gerichte», darunter «36 Gerichte · 6 leere Kärtchen» (`--text-2`); rechts Knopf «Neues Gericht» (primär, Plus; iPhone nur Symbol + Name).
- Suchfeld und Kategorie-Filter wie 5.2.
- **Liste** wie in 5.2, aber Antippen öffnet «Gericht bearbeiten». Sortierung alphabetisch mit `Intl.Collator('de-CH')`.
- **Abschnitt «Leere Kärtchen»** am Ende (Symbol `g-blank`): Zeilen «Nr. 36 · reserviert seit 9. Dez.» mit Knopf «Nr. 36 freigeben» (Textknopf). Freigeben ohne Nachfrage, Toast «Nr. 36 freigegeben» + «Rückgängig». Abschnitt fehlt, wenn keine leeren Kärtchen reserviert sind.
- **Gericht bearbeiten / Neues Gericht** (Sheet bzw. iPad-Dialog 560 px): Feld «Name» (max. 80, Zähler ab 60 Zeichen), Kategorie-Radiogruppe wie 5.2, Zeile «Kärtchen-Nummer: Nr. 3» (nur lesen; bei «Neues Gericht»: «Bekommt Nr. 36»). Knöpfe «Speichern» (primär) und – nur beim Bearbeiten – «Gericht löschen» (danger, Textknopf ganz unten). «Abbrechen» oben links.
- **Validierung am Feld:** leer → «Bitte einen Namen eingeben.»; Duplikat → «„Spaghetti Bolognese“ gibt es schon (Nr. 0).» mit Knopf «Zum Gericht».
- **Nach Umbenennen:** Toast «Gespeichert. Gedrucktes Kärtchen Nr. 3 zeigt noch den alten Namen.»
- **Löschen:** Alert (6.4) – Texte in 8.4.
- **Zustände:** *leer* (nach Suche) wie 5.2; *keine Gerichte* (nach Import einer leeren Sicherung) Leerzustand «Noch keine Gerichte» + «Neues Gericht». Lange Listen (240) scrollen nativ; keine Virtualisierung nötig.
- **iPhone:** volle Breite. **iPad hoch/quer:** Liste zentriert, max. 720 px; Bearbeiten als zentrierter Dialog.

### 5.4 Vorlagen (`#/vorlagen`, `#/vorlagen/<id>`)

- **Liste:** `h1` «Vorlagen», Zeilen mit Name (base, 600), darunter «12 Felder belegt», rechts `i-chev-r`. Erreichbar über «Mehr» und «Wochenaktionen» → «Vorlagen verwalten».
- **Vorschau** (`#/vorlagen/<id>`): Titel = Vorlagenname; darunter 14-Felder-Übersicht nur lesend – kompakte Tabelle Tag × Mittag/Abend mit Mini-Chips (wie «Erkannte Woche» in der Prüfansicht). Aktionen: «Umbenennen» (Dialog wie Speichern), «Auf KW 50 anwenden» (angezeigte Woche; gleicher Ablauf wie 5.1), «Vorlage löschen» (danger, Bestätigung «Vorlage „Beispielwoche“ löschen?» – «Abbrechen» / «Löschen»).
- **Leer:** Symbol `i-vorlage`, «Noch keine Vorlagen», «Speichere eine geplante Woche über Wochenaktionen → Als Vorlage speichern.»
- **iPad:** Liste max. 720 px; auf iPad quer Liste links (360 px) und Vorschau rechts nebeneinander.

### 5.5 Scannen (`#/scannen`)

> (ergänzt: Usability iPhone/iPad) Prüfansicht iPhone neu nach § 12.6 (Vorschaubild, feste Aktionsleiste).

Mockup Prüfansicht: `scannen-pruefen-ipad.png`. Ablauf: **Anleitung → Fortschritt → (Fehler | Prüfansicht) → Übernehmen → Woche mit Rückgängig.**

**A Anleitung (Start)**
- `h1` «Scannen», Satz «Fotografiere das gelegte Wochenraster. Die App erkennt die Kärtchen.»
- Drei nummerierte Schritte mit kleinen Strichillustrationen: 1 «Raster flach hinlegen, gut beleuchtet, ohne Spiegelungen.» 2 «Von oben fotografieren – alle vier Ecken-Codes müssen sichtbar sein.» 3 «Ergebnis prüfen und übernehmen.» Diese Kurzfassung bleibt; die vollständige «Anleitung Scannen» öffnet sich beim ersten Besuch automatisch und danach über den Knopf «Anleitung» rechts im Seitenkopf (§ 5.9). (ergänzt: Druckanleitung)
- Knöpfe: «Foto aufnehmen» (primär, `i-kamera`; `<input type="file" accept="image/*" capture="environment">`), «Aus Fotos wählen» (sekundär, `i-fotos`; ohne `capture`). Beide in voller Breite auf dem iPhone, nebeneinander (max. 720 px) auf dem iPad.
- Fussnote: «Das Foto bleibt auf diesem Gerät und wird nicht gespeichert.» Link «Noch kein Raster? Zum Drucken» → `#/drucken/raster`.

**B Fortschritt**
- Karte mit drei Phasen als Liste: «Bild wird vorbereitet», «Marker werden gesucht», «Plan wird ausgewertet». Erledigte Phase mit Haken, aktuelle fett mit kleiner Leiste (`role="progressbar"`, `aria-valuetext` = Phasenname), künftige in `--text-3`.
- Vorschau des Fotos verkleinert und gedimmt darüber (gibt Gewissheit, dass das richtige Bild verarbeitet wird).
- Knopf «Abbrechen» (sekundär). Abbrechen → zurück zu A, Toast «Abgebrochen – nichts geändert.»

**C Fehler** (US-22)
- Fehlerbanner (6.8) `role="alert"`, Titel = erster Satz der Meldung (8.5), Text = Lösungshinweis.
- Bei fehlenden Ecken zusätzlich eine **Ecken-Skizze**: Rechteck mit den vier Ecken; gefundene mit Haken (`--success`), fehlende mit Kreuz (`--danger`) und Beschriftung «fehlt». Damit ist ohne Lesen klar, wo das Problem liegt.
- Knöpfe «Neues Foto» (primär, öffnet direkt die Auswahl wie zuletzt benutzt: Kamera oder Fotos) und «Abbrechen».
- Zusätzlich Textknopf «Tipps fürs Foto» (`i-info`) unter den Knöpfen: öffnet die «Anleitung Scannen» (US-40 AK2). Bewusst nicht «Anleitung» genannt, damit der Name nicht mit dem Kopfknopf «Anleitung» kollidiert. (ergänzt: Druckanleitung)

**D Prüfansicht** (US-23–25)
- *iPad quer:* zwei Spalten – links das **Foto mit Overlay** (Fläche `#2B2824`, Bild eingepasst, Doppeltippen/Zwei-Finger-Zoom), unten eine Legende; rechts ein 440 px breites Panel, das scrollt, mit fester Aktionsleiste unten.
- *iPad hoch:* Foto oben (≈ 45 % Höhe), Panel darunter, Aktionsleiste am unteren Rand fixiert.
- *iPhone:* Foto oben in voller Breite (4:3, antippen → Vollbild mit Zoom und «Schliessen»), darunter Panel, Aktionsleiste über der Tab-Leiste fixiert.
- **Overlay** (SVG über dem Bild, Liniendicken in Bildschirm-px unabhängig vom Zoom): Eckmarker grün umrandet mit Haken-Plakette; projizierte Feldgrenzen blau gestrichelt; jedes Kärtchen umrandet (erkannt: grün, unbekannt/neu: orange `--scan-unknown` **plus** runde «?»-Plakette), mit Gerichtname bzw. «Nr. 200» beschriftet (Text mit weisser Kontur, damit er auf jedem Untergrund lesbar ist); Kärtchen ausserhalb der Felder grau gestrichelt mit «ausserhalb». Alle Linien mit weisser Unterkontur. Legende: «erkannt», «neu zu benennen», «ausserhalb (ignoriert)».
- **Panel, von oben:**
  1. Zusammenfassung (`role="status"`): «12 Kärtchen erkannt, davon 2 neu zu benennen» / «1 Kärtchen ausserhalb der Felder · 4 von 4 Ecken gefunden».
  2. Abschnitt «Neu zu benennen» (nur wenn nötig), je Nummer eine Karte, offene Karten mit 2-px-Orange-Rand:
     - Reserviertes leeres Kärtchen: «Kärtchen Nr. 36: Was steht darauf?», Feld «Name», Kategorie als Pillen-Radiogruppe (Vorgabe Hauptgericht), «Übernehmen» übernimmt automatisch beim Verlassen des Feldes, sobald ein Name da ist.
     - Unbekannte Nummer: «Kärtchen Nr. 200 ist unbekannt», drei Knöpfe untereinander: «Bestehendem Gericht zuordnen» (öffnet Gericht-Auswahl mit Titel «Nr. 200 zuordnen», ohne Neu-anlegen; danach Satz «Lasagne bekommt Nr. 200. Nr. 12 wird frei.»), «Als neues Gericht anlegen» (Name + Kategorie wie oben), «Ignorieren».
     - Erledigte Karten klappen zu einer Zeile zusammen: Haken, «Nr. 36 → Kürbissuppe», «Neues Gericht · Hauptgericht», Knopf «Ändern». Ignoriert: «Nr. 200 wird ignoriert» + «Ändern».
  3. Abschnitt «Erkannte Woche»: Tabelle 7 Zeilen × Mittag/Abend mit Mini-Chips (Kategorie-Tönung, Streifen oben, Symbol). Unaufgelöste Nummern als orange Mini-Chips mit «?». Jeder Mini-Chip hat ein «×» (44-px-Ziel, Name «<Gericht> entfernen»), US-23 AK3. Mehr als 4 Kärtchen in einem Feld: Hinweis im Feld «5 Kärtchen – mehr als gedruckt Platz haben».
  4. Ziel-Woche: Segmented Control «Diese Woche» (Vorgabe = angezeigte Woche) / «Nächste» / «Andere …» (Wochenwähler wie 5.1). Darunter die gewählte Woche ausgeschrieben, z. B. «KW 51 · 14.–20. Dez. 2026 · 1 Feld belegt».
  5. Bestehendes: Segmented Control «Ersetzen» (Vorgabe) / «Ergänzen».
- **Aktionsleiste:** «Übernehmen» (primär). Solange Nummern offen sind: deaktiviert (`aria-disabled="true"`, bleibt fokussierbar) mit Begründung links «Zuerst noch 1 Kärtchen zuordnen oder ignorieren.»; Antippen springt zur ersten offenen Karte.
- Kopf: Zurück-Knopf «Zurück zur Fotoauswahl» (verwirft das Ergebnis ohne Nachfrage, da nichts gespeichert ist) und «Neues Foto».
- **Nach «Übernehmen»:** Wechsel zu `#/woche` mit der Ziel-Woche; Toast «Plan übernommen: 13 Gerichte» mit «Rückgängig», 10 s sichtbar; zusätzlich «Import rückgängig» in «Wochenaktionen» bis zur nächsten Änderung. Die betroffenen Felder blinken einmal kurz in `--accent-soft` (entfällt bei reduzierter Bewegung).
- **Leere Erkennung** (4 Ecken, keine Kärtchen) ist ein Fehler (C), keine leere Prüfansicht.

### 5.6 Drucken (`#/drucken`)

Mockup: `drucken-ipad.png`; Druckseiten: `druck-raster.png`, `druck-kaertchen.png`, `druck-uebersicht.png`.

- **Wahl der Art:** Segmented Control (Radiogruppe «Was drucken?») mit **«Wochenraster» · «Kärtchen» · «Wochenübersicht»**. Leere Kärtchen gehören zu «Kärtchen», weil sie auf denselben Bögen gedruckt werden (US-18 AK5); wer nur leere Kärtchen will, wählt «Alle auf 0» und hakt «Leere Kärtchen» an (geändert: Mehrfachdruck).
- **Wochenraster:** Text «Ein Blatt A4 quer. Darauf legt ihr die Kärtchen und fotografiert es danach.» Keine Optionen. Zusammenfassung «1 Blatt A4 quer».
- **Kärtchen – Anzahl pro Gericht** (geändert: Mehrfachdruck; ersetzt die Radiogruppe «Gerichte», das Sheet «Selbst auswählen …» und den globalen Stepper «Kopien pro Gericht»). Mockups `drucken-mehrfach-ipad.png`, `drucken-mehrfach-iphone.png`.
  - **Komfortleiste** oben: zwei gleich breite sekundäre Knöpfe «Alle auf 1» · «Alle auf 0», darunter in voller Breite «Anzahl aus Woche oder Vorlage übernehmen» (`i-vorlage`). Alle drei wirken auf **alle druckbaren Gerichte**, auch wenn Suche oder Filter einen Teil ausblenden; ist ein Filter aktiv, steht darunter «Gilt für alle Gerichte, auch ausgeblendete.» (xs, `--text-2`). Jede der drei Aktionen zeigt danach einen Toast mit «Rückgängig» (die Anzahlen sind Handarbeit): «Alle auf 1 gesetzt» / «Alle auf 0 gesetzt» / «Anzahl aus KW 50 übernommen: 26 Kärtchen» bzw. «… aus „Beispielwoche“ …».
  - **Leere Kärtchen** (eine Zeile, Karte): Checkbox «Leere Kärtchen» + Stepper (1–108, Vorgabe 6; «Weniger leere Kärtchen» / «Mehr leere Kärtchen», Zahlenfeld «Anzahl leere Kärtchen»); Stepper deaktiviert, solange die Checkbox aus ist. Reservierungs-Hinweis wie bisher darunter, nur wenn angehakt. Steht vor der Gerichteliste, weil die Liste lang ist.
  - **Suche und Filter:** Suchfeld «Gericht suchen» (wie US-12) und Kategorie-Pillen «Alle», «Hauptgericht», … (Einfachauswahl, `aria-pressed`, wie 5.2). Sie blenden nur Zeilen aus, ändern keine Anzahl.
  - **Liste** (gruppiert wie 5.3, innerhalb alphabetisch): Abschnittskopf mit Symbol, Kategoriename in `--cat-text`, rechts «16 Gerichte · 10 Kärtchen» (live). Zeile ≥ 52 px: Farbstreifen 6 px · Name (base, umbrechend) mit «Nr. 16» darunter (xs) · **Stepper** rechts: «−» (44 × 40, Name «Reis weniger») · Zahlenfeld 40 × 36 (`<input type="number" inputmode="numeric" min="0" max="20">`, Rolle `spinbutton`, Name «Anzahl Reis») · «+» («Reis mehr»). Bei 0 ist «−» deaktiviert, bei 20 «+». Zustände ohne nur Farbe: Anzahl 0 → Name und Zahl in `--text-2`, Streifen 35 % Deckkraft; Anzahl ≥ 2 → Zahlenfeld mit 2-px-Akzentrand (die Zahl selbst sagt es). Direkteingabe: Werte ausserhalb 0–20 werden beim Verlassen auf die Grenze gesetzt, leer → 0; Pfeiltasten hoch/runter ändern um 1 (native `spinbutton`).
  - **Gerichte «ohne Nr.»:** Zeile deaktiviert (`aria-disabled`), statt Stepper Text «ohne Nr. – nicht druckbar» (US-17 AK5).
  - **Vorgabe beim Öffnen** des Bereichs: alle druckbaren Gerichte 1, leere Kärtchen aus. Die Anzahlen bleiben erhalten, solange die App offen ist (Wechsel zwischen Druckarten und Bereichen), werden aber nicht gespeichert (US-41 AK2).
  - **Zusammenfassung** (live, `role="status"`, Ansage für VoiceOver 600 ms nach der letzten Änderung, damit schnelles Tippen auf «+» nicht jede Zahl vorliest): Zeile 1 fett «27 Kärtchen auf 1 Bogen» (Plural «Bögen»; exakt diese Form, Tests), Zeile 2 `--text-2` «23 Gerichte · 0 leere». Bei 0: «0 Kärtchen», «Drucken» deaktiviert (`aria-disabled`, Begründung «Stelle bei mindestens einem Gericht eine Anzahl ein.»). Ab 4 Bögen zusätzlich Warnhinweis «Das sind 5 Bögen. Prüfe die Anzahlen vor dem Drucken.»
  - **Druckreihenfolge:** Gerichte nach Kärtchen-Nummer, alle Exemplare eines Gerichts direkt hintereinander (nebeneinander auf dem Bogen, US-41 AK6), danach die leeren Kärtchen.
  - **Dialog «Anzahl übernehmen»** (iPhone Sheet, iPad Dialog 480 px; `drucken-mehrfach-iphone.png` rechts): Kopf «Abbrechen» | Titel «Anzahl übernehmen». Satz «Jedes Gericht bekommt so viele Kärtchen, wie es dort vorkommt. Alle anderen Gerichte kommen auf 0.» Segmented Control «Woche» (Vorgabe) / «Vorlage». *Woche:* Planwochen-Wähler ‹ «KW 50 · 7.–13. Dez. 2026» › (Vorgabe angezeigte Woche, ±52 Wochen, Namen «Vorherige Woche»/«Nächste Woche» wie in der Woche), darunter «14 Felder belegt · 26 Einträge». *Vorlage:* Radioliste der Vorlagen mit «14 Felder belegt · 26 Einträge». Ergebniszeile (fett, live) «Ergibt 26 Kärtchen für 23 Gerichte.»; Fussnote «Deine bisherigen Anzahlen werden ersetzt. Leere Kärtchen bleiben, wie sie sind.» Enthält die Auswahl Gerichte «ohne Nr.»: «1 Gericht ohne Nr. wird nicht gedruckt.» Knopf «Übernehmen» (primär, unten volle Breite); deaktiviert bei 0 Einträgen mit «Diese Woche ist noch leer.» bzw. «Diese Vorlage ist leer.» Gezählt wird jeder Eintrag in allen 14 Feldern (US-41 AK3).
  - *iPad quer:* linke Spalte 470 px (Art, Komfortleiste, Suche, Pillen, Liste scrollt in einer Karte, Leere Kärtchen, Zusammenfassung + «Drucken» unten fest), rechts Vorschau und darunter der Druckgrössen-Hinweis. *iPad hoch:* eine Spalte max. 720 px, Vorschau unter der Liste, Leiste mit Zusammenfassung + «Drucken» unten fixiert. *iPhone:* eine Spalte, die Seite scrollt; Leiste mit Zusammenfassung + «Drucken» über der Tab-Leiste fixiert; Vorschau (280 px, «Vorschau vergrössern») am Ende der Seite.
- **Wochenübersicht:** Zeile mit Wochenwähler (‹ KW 50 · 7.–13. Dez. 2026 ›, Vorgabe angezeigte Woche; Planwochen nach Wochenbeginn, ergänzt: Wochenbeginn). Leere Woche: Hinweis «Diese Woche ist noch leer.» und «Drucken» deaktiviert.
- **Wochenraster bei abweichendem Wochenbeginn** (ergänzt: Wochenbeginn): Text unter der Art «Ein Blatt A4 quer für den Wochenbeginn Freitag Abend.» und Info «Druck ein neues Raster, wenn du den Wochenbeginn änderst.» (immer sichtbar, nicht nur nach einer Änderung).
- **Seitenkopf:** rechts Textknopf «Anleitung» (`i-frage`), öffnet «Anleitung Drucken» (§ 5.9). (ergänzt: Druckanleitung)
- **Druckgrössen-Hinweis** (immer sichtbar bei Raster und Kärtchen, Warnstil): «**Druckgrösse 100 %, nicht anpassen.** Im Druckdialog «Tatsächliche Grösse» wählen. Danach die 100-mm-Linie mit einem Lineal prüfen.» Bei Wochenübersicht nicht nötig.
- **Vorschau:** `<section aria-label="Vorschau">`, immer sichtbar, zeigt die echte Druckseite (dasselbe HTML aus `js/print.js`), mit `transform: scale()` eingepasst, Grund `--surface-sunken`, Blatt mit leichtem Schatten. Bei mehreren Bögen oben rechts «Bogen 1 von 2» mit Pfeilen («Vorheriger Bogen», «Nächster Bogen»).
- **«Drucken»** (primär, `i-drucken`): reserviert ggf. die leeren Nummern, rendert die Druckseiten in `#print-root` und ruft `window.print()` auf. Danach Toast «Reserviert: Nr. 36–41» (nur bei leeren Kärtchen).
- **iPad quer:** Optionen links (420 px), Vorschau rechts (Rest). **iPad hoch:** Optionen oben (max. 720 px), Vorschau darunter (Höhe ≈ 600 px), «Drucken»-Leiste unten fixiert. **iPhone:** Optionen, darunter Vorschau als Vorschaubild (Höhe 280 px, Knopf «Vorschau vergrössern» → Vollbild-Sheet mit Pinch-Zoom), Aktionsleiste mit Zusammenfassung und «Drucken» über der Tab-Leiste fixiert.
- **Zustände:** *Laden* – Vorschau zeigt bis zum Rendern eine leere Seite gleicher Grösse (kein Spinner, < 100 ms); *Fehler* – `window.print` nicht verfügbar: Banner «Drucken ist in diesem Browser nicht möglich.»

### 5.7 Mehr (`#/mehr`)

Gruppierte Liste (iOS-Stil, Abschnittsetiketten in Grossbuchstaben), iPad max. 720 px zentriert.

1. **KALENDER**: Felder «Mittag» (`type="time"`, Vorgabe 12:00), «Abend» (18:30), «Dauer» (Zahl, Einheit «Minuten», 5–240), «Kalendername» (1–40 Zeichen). Gespeichert wird bei `change`, wenn gültig; kurz «Gespeichert» (`aria-live`) neben dem Feld. Ungültig: Feld mit 2-px-`--danger`-Rand, Fehlertext darunter mit `i-warn`, `aria-invalid`, `aria-describedby`; der gespeicherte Wert bleibt.
2. **PLANUNG**: Zeile «Vorlagen» (→ `#/vorlagen`, rechts Anzahl). Zeile «Wochenbeginn» (Knopf, rechts aktueller Wert «Freitag Abend», `i-chev-r`; ergänzt: Wochenbeginn) öffnet Sheet/Dialog «Wochenbeginn»: Radiogruppe «Wochenbeginn Wochentag» (7 Zeilen Montag … Sonntag, 44 px) und Segmented Control «Wochenbeginn Mahlzeit» (Mittag | Abend), darunter die Vorschau als `role="status"`-Karte «Deine Woche: Fr Abend – Fr Mittag» mit einer Mini-Zeile aus 14 Punkten (erster Punkt ▶, letzter ■) als Bild der Spanne (dekorativ). Gespeichert wird bei jeder Wahl; «Gespeichert» kurz neben dem Titel; nach einer Änderung Hinweisbanner (Info) mit dem Text aus US-36 AK4 und Textknopf «Neues Wochenraster drucken» (→ `#/drucken/raster`).
3. **DATEN**: «Daten exportieren» (`i-export`), «Daten importieren» (`i-import`), «Alle Daten löschen» (`i-leeren`, `--danger`). Darunter Fussnote: «Sichere regelmässig – iOS kann Website-Daten löschen, wenn die App länger nicht benutzt wird.» und «Zuletzt exportiert: 2. Dez. 2026» bzw. «Noch nie exportiert».
4. **APP**: «Zum Home-Bildschirm» (`i-home`; nur wenn nicht installiert; öffnet Sheet mit 3 Schritten: «1 Unten in Safari auf Teilen [Symbol] tippen. 2 «Zum Home-Bildschirm» wählen. 3 «Hinzufügen» tippen.»), «Datenschutz» (`i-schloss`), «Über Wochentisch & Lizenzen» (`i-frage`). Fusszeile «Version 1.0.0».

**Datenimport** (Entscheid Projektleitung: ersetzt nach Bestätigung, vorher Sicherung anbieten):
1. Dateiauswahl (`accept="application/json,.json"`).
2. Lesen/Prüfen (Knopf zeigt kurz «Wird gelesen …», `aria-busy`).
3. Ungültig → Banner/Alert mit Text aus 8.6, nichts geändert.
4. Gültig → Dialog «Daten importieren?»: «37 Gerichte, 2 Wochen, 2 Vorlagen. Alle Daten auf diesem Gerät werden ersetzt.» + «Tipp: Sichere vorher die Daten dieses Geräts.» Knöpfe: «Zuerst sichern» (sekundär; startet den Export, der Dialog bleibt offen und zeigt danach «Gesichert ✓» am Knopf), «Importieren» (danger), «Abbrechen».
5. Erfolg → Toast «Daten importiert» bzw. «Daten importiert – 4 Einträge bereinigt.»; Wechsel zu `#/woche` (aktuelle Woche).

**Alle Daten löschen** (zweistufig):
1. Dialog «Alle Daten löschen?» – «Gerichte, Wochen, Vorlagen und Einstellungen werden gelöscht. Danach startet die App mit den Beispieldaten.» Knöpfe «Zuerst exportieren», «Weiter» (danger), «Abbrechen».
2. Dialog «Wirklich alles löschen?» – «Das kann nicht rückgängig gemacht werden.» Knöpfe «Endgültig löschen» (danger), «Abbrechen».
3. Danach `#/woche` im Erststart-Zustand.

**Datenschutz** (`#/mehr/datenschutz`): Fliesstext, max. 640 px, Abschnitte (Texte in 8.8). **Über & Lizenzen** (`#/mehr/ueber`): App-Name, Version, Zweck in einem Satz, Lizenz MIT mit Link auf `LICENSE`, Quellcode-Link (GitHub), Fremdbibliothek js-aruco2 mit Lizenz-Link `vendor/js-aruco2/LICENSE.txt`.

### 5.8 Erststart-Hinweis und Installationshinweis

Mockup: `erststart-iphone.png`.

- **Willkommenskarte** (US-32 AK2) über der Tagesliste bzw. über dem Raster (iPad quer: als Dialog 480 px zentriert, damit das Raster nicht verschoben wird): `h2` «Willkommen bei Wochentisch», Satz, zwei Wege mit Symbol (`i-woche`: «Direkt hier in der App», `i-scannen`: «Mit Kärtchen auf Papier»), Satz zu Beispieldaten, Knopf «Los geht’s» (primär) und Schliessknopf «Willkommen schliessen». Beide schliessen dauerhaft.
- **Installationshinweis** (US-33): schwebende Karte über der Tab-Leiste, nur in Safari ohne `display-mode: standalone`: `i-home`, Text «Als App installieren: unten auf Teilen [i-teilen] tippen, dann «Zum Home-Bildschirm».», Schliessknopf «Installationshinweis schliessen» (30 Tage Ruhe). iPad: Teilen-Knopf ist oben – Text dort «oben auf Teilen». Erscheint erst, wenn der Willkommenshinweis geschlossen ist (nie zwei Hinweise gleichzeitig).
- **Update-Hinweis** (US-34 AK2): Banner oben unter der Kopfzeile, Infostil: «Neue Version verfügbar.» Knopf «Neu laden».

### 5.9 Anleitung Drucken und Anleitung Scannen (ergänzt: Druckanleitung)

Mockups: `anleitung-drucken-iphone.png`, `anleitung-scannen-ipad.png`. Texte: § 8.9.

- **Form:** `<dialog>` mit `showModal()`, Name = sichtbarer Titel «Anleitung Drucken» bzw. «Anleitung Scannen». iPhone: Sheet (6.4), iPad: zentrierter Dialog 560 px, Inhalt scrollt, Kopf fest.
- **Aufbau:** Titel · Schliessknopf oben rechts (Symbol `i-x`, Name «Anleitung schliessen») · ein Einleitungssatz · nummerierte Schritte als `<ol>` (Nummer im 30-px-Kreis `--accent-soft`, fetter Kurztitel, darunter 1–2 Sätze in `--text-2`) · abgesetzter Kasten «… (freiwillig)» (`--surface-2`, `<section>` mit eigenem Titel) für Tipps · Fussleiste mit primärem Knopf «Alles klar» (schliesst ebenfalls; anderer Name, damit «Anleitung schliessen» eindeutig bleibt).
- **Erstes Mal:** Beim ersten Öffnen des Bereichs «Drucken» bzw. «Scannen» öffnet sich die Anleitung nach dem Rendern automatisch (ohne Animation bei reduzierter Bewegung). Schliessen (Knopf, «Alles klar», Escape) setzt den Merker des Bereichs (`prefs`, nicht im Datenexport; «Alle Daten löschen» setzt zurück). Erscheint gleichzeitig der Willkommens- oder Installationshinweis, hat die Anleitung Vorrang; die anderen warten.
- **Danach:** Knopf «Anleitung» (Textknopf, `i-frage`) rechts im Seitenkopf beider Bereiche, auf allen Geräten sichtbar beschriftet. In Fehlermeldungen der Erkennung zusätzlich «Tipps fürs Foto» (5.5 C).
- **Fokus:** beim Öffnen auf den Titel; beim Schliessen auf den Knopf «Anleitung» – auch beim automatischen Öffnen (dann gibt es kein auslösendes Element; F4 erwartet den Fokus dort). Aus «Tipps fürs Foto» geöffnet: zurück auf «Tipps fürs Foto».
- **Offline:** reine Texte und Inline-SVG, keine Bilder aus dem Netz. Optionale Strichillustrationen (wie 5.5 A) mit `alt`/`aria-label`, z. B. «Kärtchen liegen untereinander in einem Feld».

---

## 6 Komponenten-Katalog

Gemeinsame Zustände für alle Bedienelemente:

| Zustand | Darstellung |
|---|---|
| hover (nur Zeigegerät, `@media (hover: hover)`) | Fläche 4 % dunkler (`color-mix(in srgb, currentColor 6%, transparent)` als Overlay) |
| focus-visible | `outline: 2px solid var(--focus); outline-offset: 2px;` – nie entfernen; bei Chips innerhalb der Fläche (`outline-offset: -2px`) |
| pressed (`:active`) | Fläche 8 % dunkler, Skalierung 0,98 (120 ms; entfällt bei reduzierter Bewegung) |
| disabled | Fläche `--surface-2`, Text `--text-3`, `cursor: not-allowed`; wenn eine Begründung nötig ist: `aria-disabled="true"` statt `disabled`, damit der Knopf fokussierbar bleibt und die Begründung per `aria-describedby` gelesen wird |
| busy | Text «Wird … » + `aria-busy="true"`, Knopf deaktiviert |

### 6.1 Gericht-Chip (Kärtchen)

- Fläche `--cat-tint`, Streifen oben 4 px `--cat-color` (als `box-shadow: inset 0 4px 0` oder `::before`), Radius 8, min. 44 px hoch.
- Inhalt: Kategorie-Symbol 18 px in `--cat-text` · Name (`--text`, md, 500, umbrechend) · Aktionen.
- Aktionen (iPhone/iPad hoch): «<Gericht> nach oben», «<Gericht> nach unten» (je 40 × 44, Symbol 18 px, `--text-2`), «<Gericht> entfernen» (44 × 44). Pfeile nur bei ≥ 2 Einträgen.
- Variante **Raster** (iPad quer): Schrift 0,875 rem, «entfernen» oben rechts, Chip als Knopf «<Gericht> verschieben»; ausgewählt: 2-px-Rahmen `--text` + Knopfreihe.
- Variante **Mini** (Prüfansicht, Vorlagen-Vorschau): Radius 4, Streifen 2 px, xs-Schrift, nicht interaktiv (ausser «×» in der Prüfansicht).
- Variante **unbekannt**: Fläche `--danger-soft`, Streifen `--scan-unknown`, «?»-Plakette, Text «Nr. 200».
- Variante **leeres Kärtchen** (Listen): Fläche `--surface`, gestrichelter Rand, Symbol `g-blank`.
- Zustände: gezogen (`--shadow-2`, Skalierung 1,02), Ziel beim Ziehen (Platzhalter gestrichelt in Chip-Höhe), focus-visible (Ring innen).

### 6.2 Feld / Slot

- Container `role="group"` mit Name «Montag Mittag». Liste der Chips (`<ul>`, Abstand 6 px), dann «Hinzufügen».
- Zustände: *leer* (gestrichelte Hinzufügen-Fläche), *normal*, *voll* (≥ 5: Warnhinweis), *heute* (Akzentrand, nur im Raster; in der Liste trägt die Tageskarte den Rand), *Ziel beim Ziehen* (2 px Akzentrand + `--accent-soft`), *gerade geändert* (einmaliges Aufleuchten nach Import/Vorlage).

### 6.3 Knöpfe

| Variante | Fläche / Text | Einsatz |
|---|---|---|
| primär | `--accent` / `--text-on-accent` | eine Hauptaktion pro Ansicht (Übernehmen, Drucken, Speichern, Anlegen und hinzufügen) |
| sekundär | `--surface` + 1 px `--line-strong` | Alternativen (Neues Foto, Aus Fotos wählen, Zuerst sichern) |
| tonal | `--surface-2` | Abbrechen in Dialogen, Symbolknöpfe im Kopf |
| Text (ghost) | transparent / `--accent` | Fertig, Ändern, Hinzufügen, Freigeben |
| gefährlich | `--danger` / weiss | Leeren, Löschen, Endgültig löschen, Importieren |
| Symbolknopf | 44 × 44, rund | Wochenwechsel, Schliessen |

Höhe min. 44 px, Radius 12, Schrift base/600, Innenabstand 0 18 px, Symbol 18–20 px mit 8 px Abstand.

### 6.4 Sheet und Dialog

- Technik: `<dialog>` mit `showModal()` (Hintergrund automatisch `inert`, Escape schliesst), `aria-labelledby` auf den sichtbaren Titel; Scrim `--scrim`.
- **Sheet** (iPhone): von unten, Radius 16 oben, Griff (dekorativ), Kopf mit Abbrechen links/Titel Mitte/Fertig rechts, Inhalt scrollt, Kopf fix. Schliessen: «Fertig»/«Abbrechen», Escape, Tippen auf Scrim (nur wenn nichts verloren geht), Wischen nach unten am Griff (optional).
- **Dialog** (iPad): zentriert, 560 px breit (Formulare) bzw. 400 px (Bestätigungen), Radius 16, `--shadow-sheet`.
- **Alert/Bestätigung** (alle Geräte zentriert, 320–400 px): Titel (lg, 700), Text, Knöpfe rechtsbündig nebeneinander (iPhone gestapelt bei > 2 Knöpfen). Sichere Aktion links/oben («Abbrechen»), gefährliche rechts/unten. **Fokus startet auf «Abbrechen»**.
- **Popover** (iPad, Wochenaktionen): am Auslöser verankert, 320 px, gleiche Regeln wie Dialog.

### 6.5 Segmented Control

`role="radiogroup"` mit Namen, Segmente `role="radio"` + `aria-checked`, Pfeiltasten wechseln. Fläche `--surface-2`, Pille; gewähltes Segment `--surface` + `--shadow-2` + 1 px `--line` + fett (nicht nur Farbe). Höhe 44 px (Segmente 38 px + 3 px Rand). Max. 3 Segmente auf dem iPhone, Beschriftung nie umbrechen (sonst als Radioliste darstellen).

### 6.6 Toast mit «Rückgängig»

- Dunkle Karte (`--toast-bg`), über der Tab-Leiste, 12 px seitlicher Rand (iPad: max. 480 px, zentriert). Haken-Symbol, Text, rechts Textknopf «Rückgängig» bzw. «Zur Woche wechseln» in `--toast-action`.
- `role="status"` (`aria-live="polite"`); der Knopf ist per VoiceOver erreichbar (Toast steht im DOM direkt nach `main`).
- Dauer: 6 s (Standard, ≥ 5 s nach US-05), 10 s nach Import (US-26). Timer pausiert, solange der Toast Fokus hat oder berührt wird; bei `prefers-reduced-motion` erscheint er ohne Gleiten.
- Nur ein Toast gleichzeitig; ein neuer ersetzt den alten (der alte «Rückgängig» verfällt – Ausnahme Import, der im Menü «Import rückgängig» bleibt).
- Nach «Rückgängig»: Toast «Rückgängig gemacht» (2 s, ohne Knopf).

### 6.7 Liste

- Gruppierte Liste: Abschnittsetikett (xs, Grossbuchstaben, `--text-2`) über einer Karte (`--surface`, Rand `--line`, Radius 12); Zeilen ≥ 48 px (Gerichtzeilen 52 px), Trennlinie `--line` ab der zweiten Zeile.
- Zeilentypen: Navigation (Text + `i-chev-r`, ganze Zeile ist Link), Aktion (Symbol + Text, ganze Zeile ist Knopf), Eingabe (Label links, Feld rechts; iPhone bei langen Labels untereinander), Gericht (Streifen 6 px, Name, «Nr. X», optional Badge).
- Gedrückt: ganze Zeile `--surface-2`.

### 6.8 Leerzustand und Fehlerbanner

- **Leerzustand:** zentriert, Symbol 32 px in Kreis 64 px `--accent-soft`, Titel (lg, 700), ein Satz (`--text-2`), optional ein Knopf. Nie ein Bild/Illustration aus fremden Quellen.
- **Fehlerbanner:** Fläche `--danger-soft`, Radius 12, Symbol `i-warn` in `--danger`, Titel (base, 700), Text, Knöpfe darunter. `role="alert"`. Kein Schliessen ohne Aktion bei blockierenden Fehlern (Speichern unmöglich).
- **Hinweisbanner:** `--info-soft` (Info) bzw. `--warning-soft` (Warnung), `role="status"`.

### 6.9 Formularfelder, Stepper, Checkbox, Radio

- Feld: 44 px hoch, Radius 8, Rand 1 px `--line-strong`, Fläche `--surface`; Fokus: Rand 2 px Akzent. Label immer sichtbar über dem Feld (sm, 600, `--text-2`). Fehler: Rand `--danger`, Text darunter.
- Stepper: Pille `--surface-2`, «−» und «+» je 44 × 40, Wert dazwischen fett; am Minimum/Maximum ist der jeweilige Knopf deaktiviert. Zusätzlich direkte Eingabe per Antippen des Werts (Zahlenfeld).
- Checkbox 24 px (Radius 6), Radio 22 px; Ziel ist jeweils die ganze Zeile (≥ 44 px).

---

## 7 Druck-Design

Grundsätze:
- **Masse ausschliesslich aus `js/layout.js`**; CSS legt nur Typografie, Linien und Farben fest. Alles in `mm` und `pt`.
- `@media print`: App-Oberfläche (`.app`, Toasts, Dialoge) `display: none`; nur `#print-root` sichtbar. `@page { size: A4 landscape; margin: 0 }` bzw. `portrait` (je Druckart wird ein eigenes `<style>` mit der passenden `@page`-Regel gesetzt). `-webkit-print-color-adjust: exact; print-color-adjust: exact;` damit Tönungen und Streifen gedruckt werden.
- Schrift: `--print-font` (Systemschrift). Text immer `#000`.
- **Schwarzweiss:** Marker reines Schwarz auf reinem Weiss; Texte schwarz auf hellen Tönungen (in Graustufen alle ≥ 85 % Helligkeit → Kontrast > 10:1). Kategorien bleiben über das **Symbol** unterscheidbar (Legende, Wochenübersicht, Kärtchen). Keine Information nur in Farbe.
- **100-mm-Kontrolllinie** (NFR-20) auf **jeder** Seite: Linie 100 mm, 0,3 mm schwarz, mit 2 mm hohen Endstrichen (unten offenes «⊔»-Profil), daneben 7–8 pt «100 mm – mit Lineal prüfen».
- **Ruhezone der Marker:** Der Marker hat seinen weissen Rand bereits im SVG (1/10 der Kantenlänge: Eckmarker 1,6 mm, Kärtchen 1,0 mm). Zusätzlich gilt um jeden **Eckmarker** eine druckfreie Zone von **≥ 3 mm** ausserhalb der 16-mm-Box. Kein Text, keine Linie, keine Tönung darf hineinragen.
- Druckbarer Bereich: nichts näher als 5 mm am Papierrand (NFR-21).

### 7.1 Prüfung der Masse in `js/layout.js` und `js/print.js`

| Prüfpunkt | Wert | Ergebnis |
|---|---|---|
| Eckmarker 16 mm, Mittelpunkte (20\|20), (277\|20), (20\|190), (277\|190) → Boxen x 12–28 / 269–285, y 12–28 / 182–198 | Abstand zum Papierrand 12 mm | ✓ ≥ 5 mm |
| Titel «Wochentisch» ab x 31, Beschriftungsspalte ab x 31, Legende ab x 31 | 3 mm rechts der linken Marker | ✓ = 3 mm Ruhezone (Minimum, nicht weiter nach links schieben) |
| Raster rechts bis x 266, «Woche vom» bis x 266 | 3 mm links der rechten Marker | ✓ = 3 mm |
| Legende y 186–194, untere Marker y 182–198 | horizontal getrennt (x 31–266) | ✓ |
| Tagesköpfe y 31–37, Felder y 38–109 und 111–182 | Feldhöhe 71 mm, 4 Kärtchen à 14 mm + Luft | ✓ (4 × 14 = 56 mm; empfohlene Legehilfe alle 16,5 mm) |
| Spaltenbreite (266 − 41) / 7 = 32,14 mm, Feld = 32,14 − 1,5 = 30,64 mm (angepasst nach Architektur L-01; vorher gridX 51 → 29,21 mm) | Kärtchen 29 mm | ✓ – 0,8 mm Luft je Seite, Kärtchen passen sicher ins Feld. **Nicht verkleinern.** |
| Kärtchen-Bogen: Rand 10, Kopf 12, 18 Zeilen × 14 mm → y 22–274 | 6 × 29 = 174 mm, x0 = 18 mm | ✓, unten 23 mm frei für die Kontrolllinie |
| Kärtchen: Streifen 1,6 mm; Marker 10 mm bei (0,7\|2,3) → Schwarz ab 1,7/3,3 mm | Marker-Weissrand 1 mm, darüber Streifen | ✓ Marker berührt Streifen nicht (0,7 mm Abstand) |
| Name-Box 17 × 8,6 mm bei (11,4\|2,2); Nr.-Box bei y 10,9 | rechter Rand 28,4 mm | ✓ 0,6 mm zum Schnitt – Text nicht bis an den Rand setzen (`padding-right: 0.4mm`) |
| Kontrolllinie | fehlt bisher in `print.js` | **zu ergänzen** (Positionen unten) |
| `.ov-d` in Wochenübersicht nutzt `border-color` | | als **Streifen oben** (`border-top: 1.2mm solid`) umsetzen, nicht links (Kärtchen-Metapher) |
| Kategorie-Symbol auf Kärtchen und Übersicht | fehlt bisher | **soll** ergänzt werden (Schwarzweiss-Tauglichkeit) |

### 7.2 Wochenraster A4 quer (`druck-raster.png`)

| Element | Gestaltung |
|---|---|
| Titel «Wochentisch» | 18 pt, 700, Box (31\|11) 120 × 12 mm, vertikal zentriert |
| «Woche vom ______________» | 10 pt, rechtsbündig in Box bis x 266, Grundlinie bei y ≈ 22 |
| Tagesnamen | 11 pt, 700, zentriert über der Spalte |
| «Mittag» / «Abend» | 11 pt, 700, um 90° gedreht (von unten nach oben lesbar), zentriert in der Beschriftungsspalte x 31–39 (angepasst nach Architektur L-01; Felder beginnen bei x 41) |
| Felder | Rahmen 0,3 mm schwarz, Radius 1,5 mm, keine Füllung |
| Legehilfen (soll) | im Feld 3 gepunktete Linien 0,15 mm `#9A9A9A` bei 18,5 / 35 / 51,5 mm ab Feldoberkante, 2 mm eingerückt – zeigen die 4 Kärtchenplätze; für die Erkennung unschädlich |
| Legende | 8 pt; pro Kategorie Mini-Kärtchen 6 × 3 mm (Tönung + 1 mm Streifen oben) + Symbol 3 mm + Name; rechts fett «Kärtchen ins Feld legen · Foto in der App importieren» |
| Kontrolllinie | Box (41\|201) – Linie x 41–141, 2 mm hoch (angepasst nach Architektur L-01/L-05, `CONTROL.land`); Text 8 pt «100 mm – mit Lineal prüfen (Druckgrösse 100 %)»; endet bei y 203 (≥ 5 mm Rand, NFR-21) |

**Raster für einen anderen Wochenbeginn (Variante A, DA-01; `wochenbeginn-druck-a.png`)** (ergänzt: Wochenbeginn) – Masse, Felder, Legehilfen, Marker und Legende unverändert; nur:

| Element | Gestaltung |
|---|---|
| Tagesnamen | ab dem Wochentag des Beginns (`columnWeekdays()`), z. B. Freitag … Donnerstag; ohne Datum (wiederverwendbar, US-39 AK1) |
| «Wochenbeginn: Freitag Abend» | 9 pt, 400, Box (31\|23) 120 × 4 mm unter dem Titel; wird **immer** gedruckt, auch «Wochenbeginn: Montag Mittag» (Entscheid D-05, Projektleitung) |
| Start-Feld (Position 0) | Rahmen 0,8 mm statt 0,3 mm; unten im Feld (Streifen 4 mm ab 4,6 mm über der Feldunterkante, unterhalb des 4. Kärtchenplatzes, der bei 66 mm endet) «▶ Start der Woche», 6,5 pt 700, zentriert |
| Ende-Feld (Position 13) | normaler Rahmen; unten im Feld «■ Ende · Freitag danach» (bei Beginn Abend: der Freitag eine Woche später) bzw. «■ Ende der Woche» (bei Beginn Mittag, wo Position 13 einfach der letzte Abend ist), 6,5 pt 700 |
| bisheriger Text `pNextWeek` «Mittag der Folgewoche» | ersetzt durch die Ende-Marke (eine Aussage statt zwei) |
| Maschinenlesbarer Wochenbeginn (O-11) | entfällt in Phase 1 (Entscheid O-11/D-09, Projektleitung); keine Reserve-Box im Kopf. |

Text im Feld stört die Erkennung nicht (es wird nur nach Markern gesucht, `cellAt()` nutzt Koordinaten); ein Kärtchen, das den Text verdeckt, ist ebenfalls unkritisch.

### 7.3 Kärtchen-Bogen A4 hoch (`druck-kaertchen.png`)

| Element | Gestaltung |
|---|---|
| Kopf | Box (18\|10) 174 × 8 mm: links «Wochentisch · Kärtchen» 9 pt 700, rechts «Entlang der Linien ausschneiden · Seite 1» 9 pt |
| Kärtchen | 29 × 14 mm, Fläche = Kategorie-Tönung, Streifen 1,6 mm Kategoriefarbe |
| Schnittlinien | 0,2 mm gestrichelt `#8C8C8C` (Strich 1 mm, Lücke 0,8 mm). Damit Linien zwischen zwei Kärtchen nicht doppelt liegen: jedes Kärtchen zeichnet `border-right` und `border-bottom`; die erste Spalte zusätzlich `border-left`, die erste Zeile `border-top` (`box-sizing: border-box`, Masse bleiben 29 × 14). |
| Marker | 10 mm, unverändert aus `markers.js` (eigener 1-mm-Weissrand) |
| Name | 7 pt, 600, Zeilenhöhe 1,12, max. 3 Zeilen, vertikal zentriert in der Name-Box; bei Überlänge schrittweise 6,5 → 6 pt (NFR-23: nie unter 6 pt); `hyphens: auto`, `overflow-wrap: anywhere`. Bis 30 Zeichen passen bei 6 pt in 3 Zeilen. |
| «Nr. X» | 5,5 pt (min. 5 pt), links in der Nr.-Box |
| Kategorie-Symbol (soll) | 2,2 mm, Strich schwarz, rechts in der Nr.-Box |
| Leeres Kärtchen | Streifen `#9A948B`, Fläche weiss, Schreiblinie 0,15 mm schwarz bei y 9,4 mm, «Nr. 36», kein Symbol |
| Kontrolllinie | Box (18\|279), Text 7 pt «100 mm – mit Lineal prüfen» |

### 7.4 Wochenübersicht A4 quer (`druck-uebersicht.png`)

| Element | Gestaltung |
|---|---|
| Ränder | 12 mm oben, 14 mm seitlich |
| Titel | «KW 50 · 7.–13. Dez. 2026» 20 pt 700, daneben «Wochentisch» 10 pt `#444` |
| Tabelle | 0,3 mm schwarze Linien, feste Spaltenbreiten; Kopfzeile Tag 11 pt 700 + Datum 9 pt; Zeilenkopf «Mittag»/«Abend» 10 pt 700, gedreht |
| Gericht | Mini-Kärtchen: Fläche Tönung, **Streifen oben 1,2 mm**, Radius 0,8 mm, Innenabstand 1,4/1,6 mm, Symbol 3,2 mm, Name 10 pt 600; Abstand 1,8 mm |
| Mehr als 4 Gerichte | Schrift pro Feld schrittweise 9 → 8 → 7 pt (min. 7 pt), Innenabstände halbiert; Blatt bleibt einseitig (Zeilenhöhe fix ≈ 70 mm) |
| Kontrolllinie | (14\|197), nur «100 mm» |
| Keine Marker | ✓ |
| Abweichender Wochenbeginn (ergänzt: Wochenbeginn; `wochenbeginn-druck-uebersicht.png`) | Variante A wie das Raster: Spalten ab dem Beginntag, Kopf mit Datum; Umlauf-Spalte «Freitag» / «4. + 11. Dez.». In den Feldern Position 0 und 13 oben eine Zeile 8 pt 700 «▶ Start · Fr 4. Dez.» bzw. «■ Ende · Fr 11. Dez.» (vor den Gerichten, `noteM`/`noteA` von `weekOverviewPage()` an den Anfang des Feldes stellen). Titel = Wochenbezeichnung nach US-37. |

---

## 8 Mikrotexte

Ton: Du-Form, kurz, freundlich, konkret. Kein Eszett (U+00DF), Anführungszeichen für Werte der Nutzerin „…“ (wie in den Anforderungen), für UI-Begriffe «…». Datum «9. Dez. 2026», Zeiten 24 h. Alle Texte zentral (z. B. `js/texte.js`), Plural über eine kleine Hilfsfunktion.

### 8.1 Navigation und Kopf

| Ort | Text |
|---|---|
| Tabs | Woche · Gerichte · Scannen · Drucken · Mehr |
| Wochenkopf | KW 50 · 7.–13. Dez. 2026 |
| Wochenwechsel | Vorherige Woche · Nächste Woche · Heute |
| Wochenaktionen | Wochenaktionen (iPad sichtbar: Aktionen) |
| Tag | Montag 7. Dez. · Badge «Heute» |
| Mahlzeiten | Mittag · Abend |
| Zurück | Zurück (sichtbar: Name der Elternseite) |

### 8.2 Woche

| Situation | Text |
|---|---|
| Hinzufügen | Hinzufügen (Name: Hinzufügen: Montag Mittag) |
| Chip-Aktionen | Spaghetti Bolognese nach oben · … nach unten · … entfernen · … verschieben (Raster) |
| Mehr als 4 | Passt gedruckt nicht mehr ins Raster |
| Entfernt | Entfernt · [Rückgängig] |
| Verschoben (live) | Gemischter Salat an Position 1 von 2 |
| Leere Woche im Aktionsdialog | Diese Woche ist noch leer. |
| Woche leeren | Alle 14 Felder der KW 50 leeren? · Die Gerichte bleiben in der Gerichteliste. · [Abbrechen] [Leeren] · Toast: KW 50 geleert · [Rückgängig] |
| Woche kopieren | Titel: Woche kopieren · Ziel: Nächste Woche / Andere Woche … · KW 51 hat schon 3 belegte Felder. · Ersetzen / Ergänzen · [Kopieren] · Toast: In KW 51 kopiert · [Zur Woche wechseln] |
| Als Vorlage speichern | Titel: Als Vorlage speichern · Name · Vorschlag: Vorlage KW 50 · [Speichern] · Vorlage „Testwoche A“ überschreiben? · [Abbrechen] [Überschreiben] · Toast: Vorlage „Testwoche A“ gespeichert |
| Vorlage anwenden | Titel: Vorlage anwenden · 14 Felder belegt · KW 51 ist nicht leer. · [Ersetzen] [Ergänzen] · Toast: Vorlage „Testwoche A“ angewendet · [Rückgängig] |
| Kalender | Kalenderdatei erstellt: wochentisch-KW50-2026.ics · Fehler: Die Kalenderdatei konnte nicht geteilt werden. Sie wurde stattdessen heruntergeladen. |
| Rückgängig erledigt | Rückgängig gemacht |
| Wochenbeginn (ergänzt: Wochenbeginn) | Start · 4. Dez. · Ende · 11. Dez. · Heute · 11. Dez. · Kopf Umlauf-Spalte: Freitag 4. + 11. Dez. · Liste: Mittag gehört zur Vorwoche (KW 49) · Abend gehört zur nächsten Woche (KW 51) |

### 8.3 Gericht-Auswahl

| Situation | Text |
|---|---|
| Titel | Montag Mittag |
| Inhalt | Im Feld: Spaghetti Bolognese, Gemischter Salat · Feld ist noch leer |
| Suche | Gericht suchen · Suche löschen |
| Filter | Alle · Hauptgericht · Beilage · Gemüse & Salat · Kalt & einfach · Spezial |
| Badge | im Feld · 2× im Feld · Gibt es schon |
| Neu | „Kürbisrisotto“ neu anlegen · Wähle die Kategorie. Das Gericht bekommt die Kärtchen-Nummer 36. · [Anlegen und hinzufügen] |
| Keine Nummer frei | Keine Kärtchen-Nummer frei – dieses Gericht kann nicht gedruckt und gescannt werden. |
| Leer | Kein Gericht gefunden. · Keine Gerichte in dieser Kategorie. · Noch keine Gerichte. Tippe einen Namen ein, um das erste anzulegen. |
| Hilfe | Tippe ein Gericht an, um es hinzuzufügen. Mehrere nacheinander sind möglich. |
| Schliessen | Fertig |

### 8.4 Gerichte

| Situation | Text |
|---|---|
| Kopf | Gerichte · 36 Gerichte · 6 leere Kärtchen · [Neues Gericht] |
| Zeile | Nr. 3 · ohne Nr. |
| Leere Kärtchen | Leere Kärtchen · Nr. 36 · reserviert seit 9. Dez. · [Nr. 36 freigeben] · Toast: Nr. 36 freigegeben · [Rückgängig] |
| Formular | Neues Gericht / Gericht bearbeiten · Name · Kategorie · Kärtchen-Nummer: Nr. 3 · Bekommt Nr. 36 · [Speichern] [Abbrechen] · [Gericht löschen] |
| Validierung | Bitte einen Namen eingeben. · „Spaghetti Bolognese“ gibt es schon (Nr. 0). [Zum Gericht] · Höchstens 80 Zeichen. |
| Umbenannt | Gespeichert. Gedrucktes Kärtchen Nr. 3 zeigt noch den alten Namen. |
| Löschen, unbenutzt | „Polenta“ löschen? · Kärtchen Nr. 20 kannst du wegwerfen. · [Abbrechen] [Löschen] |
| Löschen, benutzt | „Spaghetti Bolognese“ steht in 1 Feld von Wochen und in 1 Vorlage. Trotzdem löschen? · Es wird überall entfernt. Kärtchen Nr. 0 kannst du wegwerfen. · [Abbrechen] [Löschen] |
| Plural | 1 Feld / 3 Feldern · 1 Vorlage / 2 Vorlagen; nur Vorlagen: „X“ steht in 2 Vorlagen. Trotzdem löschen? |
| Nummer (Entscheid PL) | Hinweis in «Über»/Hilfe: Nummern gelöschter Gerichte werden erst wieder vergeben, wenn alle anderen Nummern belegt sind – so wird ein altes Kärtchen nicht plötzlich als anderes Gericht erkannt. |
| Gelöscht | „Polenta“ gelöscht |

### 8.5 Scannen

| Situation | Text |
|---|---|
| Titel / Einleitung | Scannen · Fotografiere das gelegte Wochenraster. Die App erkennt die Kärtchen. |
| Schritte | Raster flach hinlegen, gut beleuchtet, ohne Spiegelungen. · Von oben fotografieren – alle vier Ecken-Codes müssen sichtbar sein. · Ergebnis prüfen und übernehmen. |
| Knöpfe | Foto aufnehmen · Aus Fotos wählen · Neues Foto · Abbrechen · Übernehmen |
| Datenschutz | Das Foto bleibt auf diesem Gerät und wird nicht gespeichert. |
| Link | Noch kein Raster? Zum Drucken |
| Fortschritt | Bild wird vorbereitet · Marker werden gesucht · Plan wird ausgewertet |
| Abgebrochen | Abgebrochen – nichts geändert. |
| Kein Bild | Diese Datei ist kein Bild. Bitte ein Foto wählen. |
| Bild unlesbar | Das Bild konnte nicht geöffnet werden. Versuche es mit einem anderen Foto. |
| Ecke fehlt (1) | Ecke unten rechts nicht gefunden. Ganzes Blatt ins Bild nehmen und die Ecken nicht abdecken. |
| Ecken fehlen (2–3) | Ecken oben links und oben rechts nicht gefunden. Ganzes Blatt ins Bild nehmen und die Ecken nicht abdecken. |
| Keine Ecke | Kein Wochenraster gefunden. Bitte das ganze Raster von oben fotografieren, gut beleuchtet. |
| … nur Kärtchen | Es wurden Kärtchen erkannt, aber kein Raster. |
| Keine Kärtchen | Keine Kärtchen im Raster erkannt. Liegen die Kärtchen mit dem Code nach oben in den Feldern? |
| Zu klein (R-04) | Die Codes sind zu klein im Bild. Geh näher heran, sodass das Raster fast das ganze Foto füllt. |
| Ecken-Skizze | gefunden · fehlt |
| Hilfe (ergänzt: Druckanleitung) | [Anleitung] im Kopf · [Tipps fürs Foto] in jeder Fehlermeldung |
| Prüfansicht | Erkannten Plan prüfen · 12 Kärtchen erkannt, davon 2 neu zu benennen · 1 Kärtchen ausserhalb der Felder · 4 von 4 Ecken gefunden |
| Legende | erkannt · neu zu benennen · ausserhalb (ignoriert) · Zum Vergrössern zweimal tippen |
| Leeres Kärtchen | Kärtchen Nr. 36: Was steht darauf? · Name · Kategorie |
| Unbekannt | Kärtchen Nr. 200 ist unbekannt · Bestehendem Gericht zuordnen · Als neues Gericht anlegen · Ignorieren |
| Zuordnen | Titel: Nr. 200 zuordnen · Lasagne bekommt Nr. 200. Nr. 12 wird frei. |
| Erledigt | Nr. 36 → Kürbissuppe · Neues Gericht · Hauptgericht · Nr. 200 wird ignoriert · [Ändern] |
| Woche | Erkannte Woche · 5 Kärtchen – mehr als gedruckt Platz haben |
| Ziel | Ziel-Woche: Diese Woche · Nächste · Andere … · KW 51 · 14.–20. Dez. 2026 · 1 Feld belegt |
| Modus | Bestehendes: Ersetzen · Ergänzen |
| Gesperrt | Zuerst noch 1 Kärtchen zuordnen oder ignorieren. / Zuerst noch 2 Kärtchen … |
| Ergebnis | Plan übernommen: 13 Gerichte · [Rückgängig] · Menü: Import rückgängig |

### 8.6 Drucken

| Situation | Text |
|---|---|
| Arten | Wochenraster · Kärtchen · Wochenübersicht |
| Raster | Ein Blatt A4 quer. Darauf legt ihr die Kärtchen und fotografiert es danach. · 1 Blatt A4 quer |
| Anzahl pro Gericht (geändert: Mehrfachdruck; ersetzt «Alle Gerichte · Gerichte der angezeigten Woche · Selbst auswählen … · Keine (nur leere Kärtchen)», das Auswahl-Sheet und «Kopien pro Gericht») | [Alle auf 1] · [Alle auf 0] · [Anzahl aus Woche oder Vorlage übernehmen] · Gilt für alle Gerichte, auch ausgeblendete. · Gericht suchen · Abschnitt: 16 Gerichte · 10 Kärtchen · Zeile: Reis · Nr. 16 · Namen: Reis weniger / Anzahl Reis / Reis mehr · ohne Nr. – nicht druckbar |
| Komfort-Toasts | Alle auf 1 gesetzt · Alle auf 0 gesetzt · Anzahl aus KW 50 übernommen: 26 Kärtchen · Anzahl aus „Beispielwoche“ übernommen: 26 Kärtchen · [Rückgängig] |
| Dialog Anzahl übernehmen | Titel: Anzahl übernehmen · Jedes Gericht bekommt so viele Kärtchen, wie es dort vorkommt. Alle anderen Gerichte kommen auf 0. · Woche / Vorlage · KW 50 · 7.–13. Dez. 2026 · 14 Felder belegt · 26 Einträge · Ergibt 26 Kärtchen für 23 Gerichte. · Deine bisherigen Anzahlen werden ersetzt. Leere Kärtchen bleiben, wie sie sind. · 1 Gericht ohne Nr. wird nicht gedruckt. · Diese Woche ist noch leer. · Diese Vorlage ist leer. · [Abbrechen] [Übernehmen] |
| Leere Kärtchen | Leere Kärtchen · Weniger leere Kärtchen / Anzahl leere Kärtchen / Mehr leere Kärtchen |
| Zusammenfassung Zeile 2 | 23 Gerichte · 6 leere · bei 0: Stelle bei mindestens einem Gericht eine Anzahl ein. · ab 4 Bögen: Das sind 5 Bögen. Prüfe die Anzahlen vor dem Drucken. |
| Raster, Wochenbeginn (ergänzt: Wochenbeginn) | Ein Blatt A4 quer für den Wochenbeginn Freitag Abend. · Druck ein neues Raster, wenn du den Wochenbeginn änderst. · Papier: Wochenbeginn: Freitag Abend · ▶ Start der Woche · ■ Ende · Freitag danach · ■ Ende der Woche |
| Anleitung (ergänzt: Druckanleitung) | [Anleitung] · Texte § 8.9 |
| Reservierung | Für die leeren Kärtchen werden beim Drucken die Nummern 36–41 reserviert. Beim ersten Scan fragt die App nach dem Namen. · danach: Reserviert: Nr. 36–41 · Nur noch 3 Nummern frei. |
| Zusammenfassung | 42 Kärtchen auf 1 Bogen · 114 Kärtchen auf 2 Bögen |
| Druckgrösse | Druckgrösse 100 %, nicht anpassen. Im Druckdialog «Tatsächliche Grösse» wählen. Danach die 100-mm-Linie mit einem Lineal prüfen. |
| Übersicht leer | Diese Woche ist noch leer. |
| Vorschau | Vorschau · A4 hoch · Bogen 1 von 2 · Vorheriger Bogen · Nächster Bogen · Vorschau vergrössern |
| Knopf | Drucken |
| Fehler | Drucken ist in diesem Browser nicht möglich. |
| Auf dem Papier | Wochentisch · Woche vom ______________ · Kärtchen ins Feld legen · Foto in der App importieren · Wochentisch · Kärtchen · Entlang der Linien ausschneiden · Seite 1 · Nr. 12 · 100 mm – mit Lineal prüfen (Druckgrösse 100 %) |

### 8.7 Mehr, Daten, App

| Situation | Text |
|---|---|
| Abschnitte | Kalender · Planung · Daten · App |
| Kalender | Mittag · Abend · Dauer · Minuten · Kalendername · Gespeichert |
| Fehler Zeit | Bitte eine Uhrzeit zwischen 00:00 und 23:59 eingeben. |
| Fehler Dauer | Bitte 5 bis 240 Minuten eingeben. |
| Fehler Name | Bitte 1 bis 40 Zeichen eingeben. |
| Daten | Daten exportieren · Daten importieren · Alle Daten löschen · Sichere regelmässig – iOS kann Website-Daten löschen, wenn die App länger nicht benutzt wird. · Zuletzt exportiert: 2. Dez. 2026 · Noch nie exportiert |
| Export | Sicherung erstellt: wochentisch-daten-2026-12-09.json |
| Import prüfen | Daten importieren? · 37 Gerichte, 2 Wochen, 2 Vorlagen. Alle Daten auf diesem Gerät werden ersetzt. · Tipp: Sichere vorher die Daten dieses Geräts. · [Zuerst sichern] [Abbrechen] [Importieren] · Gesichert |
| Import Fehler | Die Datei konnte nicht gelesen werden. Es wurde nichts geändert. |
| Import neuer | Diese Sicherung stammt von einer neueren Version. Bitte App aktualisieren. Es wurde nichts geändert. |
| Import zu gross | Die Datei ist zu gross (über 5 MB). Es wurde nichts geändert. |
| Import ok | Daten importiert · Daten importiert – 4 Einträge bereinigt. |
| Löschen 1 | Alle Daten löschen? · Gerichte, Wochen, Vorlagen und Einstellungen werden gelöscht. Danach startet die App mit den Beispieldaten. · [Zuerst exportieren] [Abbrechen] [Weiter] |
| Löschen 2 | Wirklich alles löschen? · Das kann nicht rückgängig gemacht werden. · [Abbrechen] [Endgültig löschen] |
| App | Zum Home-Bildschirm · Datenschutz · Über Wochentisch & Lizenzen · Version 1.0.0 |
| Installationsschritte | Unten in Safari auf Teilen tippen. · «Zum Home-Bildschirm» wählen. · «Hinzufügen» tippen. |

### 8.8 Erststart, System, Fehler

| Situation | Text |
|---|---|
| Willkommen | Willkommen bei Wochentisch · Plane Mittag- und Abendessen für die ganze Woche – auf zwei Wegen: · **Direkt hier in der App** – Bei einem Feld auf «Hinzufügen» tippen und Gerichte wählen. · **Mit Kärtchen auf Papier** – Raster und Kärtchen drucken, Kärtchen legen, Foto machen – die App übernimmt den Plan. · 36 Beispielgerichte und die Vorlage «Beispielwoche» sind schon da. Alles bleibt auf diesem Gerät. · [Los geht’s] · Willkommen schliessen |
| Installieren | Als App installieren: unten auf Teilen [Symbol] tippen, dann «Zum Home-Bildschirm». · Installationshinweis schliessen |
| Update | Neue Version verfügbar. · [Neu laden] |
| Speichern unmöglich | Speichern nicht möglich – bitte Daten exportieren. · Der Speicher ist voll oder gesperrt (z. B. privates Surfen). · [Jetzt exportieren] |
| Daten beschädigt | Gespeicherte Daten waren beschädigt. Die App startet mit den Beispieldaten. |
| Unbekannter Fehler | Da ist etwas schiefgelaufen. Deine Daten sind unverändert. · [Neu laden] |
| Datenschutz (Seite) | Titel: Datenschutz · «Deine Daten bleiben nur auf diesem Gerät. Wochentisch speichert Gerichte, Wochen, Vorlagen und Einstellungen im Speicher des Browsers (localStorage).» · «Fotos werden nicht gespeichert und nicht übertragen. Sie werden nur kurz im Speicher ausgewertet und danach verworfen.» · «Es gibt kein Tracking, keine Werbung, keine Konten und keine Verbindung zu einem Server.» · «Löschen: über Mehr → Alle Daten löschen oder indem du die Web-App vom Home-Bildschirm entfernst.» · «iOS kann Website-Daten löschen, wenn die App länger nicht benutzt wird. Exportiere deshalb regelmässig (Mehr → Daten exportieren).» · «Quellcode und Lizenz (MIT): [Link]. Marker-Erkennung: js-aruco2 (MIT) [Link].» |

### 8.9 Anleitungen – vollständige Texte (ergänzt: Druckanleitung)

Darstellung § 5.9. Fett = Kurztitel des Schritts. Je Schritt eine Handlung, höchstens 2 Sätze (US-40 AK3). Für Nutzer heisst der Marker «Code».

**Anleitung Drucken** (8 Schritte)

Einleitung: So druckst du Raster und Kärtchen, damit die App sie sicher erkennt.

1. **Papier fürs Raster** – Normales Papier mit 80–100 g/m² reicht. Dickeres mit 120–160 g/m² liegt flacher und hält länger.
2. **Papier für die Kärtchen** – Nimm dünnen Karton mit 160–250 g/m², matt und nicht glänzend. Schau nach, wie dick dein Drucker schafft.
3. **Grösse 100 %, eine Seite** – Wähle im Druckdialog «Tatsächliche Grösse» bzw. 100 %, nie «An Seite anpassen». Schalte Spar- und Entwurfsmodus aus. Mac: «Kopf- und Fusszeilen» abschalten (Safari: «Details einblenden»). Auf iPhone/iPad lässt sich die Fusszeile nicht abschalten – sie fällt in den freien Rand, alles bleibt auf einer Seite. (geändert: Iteration 5, Entwicklung)
4. **Nachmessen und Ecken prüfen** (geändert: Iteration 5) – Miss die Linie «100 mm» … Alle vier Ecken-Codes müssen ganz auf dem Blatt sein; fehlt einer, nicht «An Seite anpassen», sondern Rand «Minimal»/«Ohne» oder anderer Drucker. Die App liest das Raster auch mit zwei Ecken-Codes (Hinweis in der Prüfansicht). Bisher: **Nachmessen** – Miss die Linie «100 mm» auf dem Blatt mit einem Lineal. Ist sie nicht genau 10 cm lang, druck nochmals mit 100 %.
5. **Farbe oder Schwarzweiss** – Farbe zeigt die Kategorien. Schwarzweiss funktioniert für die Erkennung genauso gut.
6. **Ausschneiden** – Schneide die Kärtchen genau auf der gestrichelten Linie aus. Lass den weissen Rand um den Code stehen.
7. **Codes schonen** – Code nicht knicken, nicht bemalen, nicht überkleben. Leere Kärtchen beschriftest du nur auf der Linie neben dem Code.
8. **Neues Raster bei neuem Wochenbeginn** – Hast du den Wochenbeginn geändert, druck ein neues Wochenraster. Raster und Kärtchen von vor Dezember 2026 (kleinere Kärtchen) nicht mehr verwenden – beides neu drucken. Pro Feld haben 3 Kärtchen Platz. (geändert: Iteration 5, Entwicklung)

Kasten «Schützen und aufhängen (freiwillig)»:
- Laminieren: Glänzende Folie spiegelt und kann die Codes unlesbar machen. Wenn überhaupt, dann matte Folie.
- Kärtchen erst ausschneiden, dann laminieren. Den Folienrand danach auf etwa 1 mm zurückschneiden – sonst passt das Kärtchen nicht mehr ins Feld.
- Statt laminieren: Kärtchen auf matte Magnetfolie kleben – dann halten sie auf dem Raster am Kühlschrank.
- Raster mit Magneten aufhängen, aber nie auf die vier Ecken-Codes.

**Anleitung Scannen** (6 Schritte)

Einleitung: So klappt die Erkennung schon beim ersten Foto.

1. **Kärtchen legen** – Leg jedes Kärtchen ganz in ein Feld, Code nach oben. Höchstens 3 untereinander – die Reihenfolge von oben nach unten wird übernommen. (geändert: Iteration 5)
2. **Nicht überlappen** – Kärtchen dürfen sich nicht überlappen und nicht über die Feldlinien ragen. Jeder Code muss ganz zu sehen sein.
3. **Raster flach** – Leg das Raster flach auf den Tisch oder häng es glatt an den Kühlschrank. Die vier Ecken-Codes bleiben frei.
4. **Gutes Licht** – Hell und gleichmässig, am besten Tageslicht. Blitz aus, keine Schatten und keine Spiegelungen auf dem Blatt.
5. **Foto von oben** – Halte das iPhone über das Raster: alle vier Ecken im Bild, das Raster füllt das Bild fast ganz (etwa 30–40 cm Abstand). Tippe aufs Raster zum Scharfstellen und halte still.
6. **Prüfen** – Kontrolliere in der Prüfansicht, ob alles stimmt. Fehlt etwas, trag es nach oder mach ein neues Foto.

Kasten «Wenn es nicht klappt (freiwillig)»:
- Fällt dein Schatten aufs Blatt, geh etwas zur Seite und fotografiere leicht schräg – das klappt auch.
- Glänzt eine Folie, kipp das iPhone leicht, bis der helle Fleck weg ist – oder nimm das Raster aus der Hülle.

Pflichtwörter für F4/F5 enthalten: «100 %», «Tatsächliche Grösse», «g/m²», «matt», «gestrichelt»; «vier Ecken», «Blitz», «Schatten», «überlappen».

**Plausibilitätsprüfung der Aussagen**

| Aussage | Prüfung |
|---|---|
| Raster 80–100 g/m² reicht, 120–160 g/m² besser | Das Raster wird nur fotografiert; Stärke beeinflusst die Erkennung nicht. Schwereres Papier wellt sich weniger (Feuchte, Tinte) → flacher, was der Homographie hilft. 120–160 g/m² verarbeiten praktisch alle Bürodrucker. ✓ (US-40 AK4 nennt 80–120 g/m² – kein Widerspruch). |
| Kärtchen 160–250 g/m² | Mit Haushaltsschere gut schneidbar; formstabil. Viele Drucker sind laut Datenblatt nur bis ca. 200–220 g/m² freigegeben – deshalb der Satz «Schau nach, wie dick dein Drucker schafft». Abweichung: A-03 nennt 80–160 g/m² (offener Punkt D-06). |
| Nicht glänzend / glänzende Folie spiegelt | Glanzlichter löschen Teile des Codes (weiss überstrahlt) → Code nicht lesbar. Matte Folie streut, ist aber nicht getestet → bewusst nur «wenn überhaupt, dann matt», kein Erkennungsversprechen (AK6). ✓ |
| Erst ausschneiden, dann laminieren mit Rand | Ausgeschnittenes Papier rundum eingeschweisst bleibt dicht (Feuchte am Kühlschrank). **Aber:** Mit üblichem 3-mm-Rand wird das Kärtchen 35 × 20 mm breit, das Feld ist nur 30,6 mm (0,8 mm Luft je Seite) → ragt über die Feldlinien und widerspricht Schritt 2 der Anleitung Scannen. Darum Rand auf ≈ 1 mm zurückschneiden (31 × 16 mm): Mittelpunkt sicher im Feld, zwischen Nachbarspalten bleibt ≈ 1 mm. Nicht getestet → offener Punkt D-07. |
| Magnetfolie | Matte Magnetfolie (0,3–0,8 mm) ändert die Code-Ebene kaum; Kärtchen halten nur, wenn das Raster am Kühlschrank (Metall) hängt – so formuliert. ✓ |
| Weisser Rand um den Code | Der Code braucht seine weisse Ruhezone (1 mm im Kärtchen + 0,7 mm bis zur Schnittlinie). Innen schneiden kann sie entfernen. ✓ |
| Nicht beschriften/knicken | Striche im Code ändern Bits (bis 5 Bitfehler korrigierbar, ADR-04), ein Knick verzerrt das Quadrat. ✓ |
| 100 % / Kontrolllinie | NFR-20: Abweichung ≤ 1 mm auf 100 mm. «nicht genau 10 cm» ist bewusst streng formuliert; Toleranz 1 mm erwähnen wir nicht (Lineal-Ablesen ist ungenauer). ✓ |
| Schwarzweiss funktioniert | NFR-22 verlangt es und wird mit Graustufen-Fixture getestet. ✓ |
| Spar-/Entwurfsmodus aus | Blasse Codes = weniger Kontrast. ✓ (US-40 AK4) |
| Tageslicht, Blitz aus, keine Schatten | Blitz erzeugt einen hellen Fleck in der Bildmitte; harte Schatten über einem Code können ihn teilen. ✓ |
| Leicht schräg geht | NFR-07: bis 30° Kamera-Neigung. ✓ |
| **30–40 cm Abstand** (statt 40–80 cm aus US-40 AK5 / A-04) | iPhone-Hauptkamera (26 mm KB, 4:3): horizontaler Bildwinkel ≈ 67°. Bei 40 cm erfasst das Bild ≈ 53 cm Breite → das 29,7 cm breite Raster füllt nur ≈ 56 %; bei 80 cm ≈ 28 %. NFR-07 verlangt ≥ 60 % der Bildbreite, R-04 ≈ 4 px je Code-Bit (bei 12 MP und 80 cm nur ≈ 3,7 px). Für ≥ 60 % braucht es ≤ 37 cm, bei 30 cm ≈ 74 %. Darum «etwa 30–40 cm» und vor allem die Regel «Raster füllt das Bild fast ganz». **Abweichung von US-40 AK5 / A-04 → offener Punkt D-08.** |
| Kärtchen nicht überlappen, max. 4 | Überdeckter Code = nicht erkannt; 4 × 14 mm in 71 mm Feld mit Legehilfen; Reihenfolge nach Höhe ab 5 mm Abstand (NFR-09). ✓ |

---

## 9 Barrierefreiheit

### 9.1 Struktur und VoiceOver-Reihenfolge

Landmarken pro Seite: `header` (Kopf) → `main` → Toast-Region → `nav` «Hauptbereiche». Die Tab-Leiste steht im DOM **nach** `main`, damit VoiceOver zuerst den Inhalt liest (visuell unten fixiert, Reihenfolge stimmt mit der Leserichtung überein).

**Woche (Liste):** `h1` Wochenbezeichnung → «Heute» (falls da) → «Vorherige Woche» → «Nächste Woche» → «Wochenaktionen» → je Tag: `h2` «Montag 7. Dez.» → Gruppe «Montag Mittag»: Einträge (Name → nach oben → nach unten → entfernen) → «Hinzufügen: Montag Mittag» → Gruppe «Montag Abend» …
**Woche (Raster):** DOM-Reihenfolge **tagweise** (Montag Mittag, Montag Abend, Dienstag Mittag …), Darstellung per CSS-Grid (`grid-row`/`grid-column` explizit). So ist die Reihenfolge in Liste und Raster gleich. Die Tagesköpfe sind `h2`, die Mahlzeit-Etiketten `aria-hidden` (der Gruppenname enthält sie).
**Prüfansicht:** Zusammenfassung → Neu zu benennen → Erkannte Woche → Ziel → Modus → Begründung → «Übernehmen». Das Overlay-Bild ist `role="img"` mit Name «Foto mit 4 erkannten Ecken und 12 Kärtchen»; die Information steht vollständig in der Liste.
**Woche bei abweichendem Wochenbeginn (ergänzt: Wochenbeginn):** Liste und Raster in Positionsreihenfolge 0–13; Start/Ende-Pillen sind Text im Feld und werden mitgelesen («Freitag Abend, Start, 4. Dez.»); die Hinweiszeilen der Halbtage sind normaler Text in der Tageskarte.
**Drucken (geändert: Mehrfachdruck):** Kopf («Anleitung») → Art → Komfortleiste → Leere Kärtchen → Suche → Filter → Liste (je Abschnittskopf `h3`, je Zeile Name → «weniger» → «Anzahl» → «mehr») → Hinweise → Zusammenfassung → «Drucken» → Vorschau. Bisher: Art → Optionen → Hinweise → Zusammenfassung → «Drucken» → Vorschau (`region`, als Bild der Seite: `role="img"` mit Name «Vorschau: 42 Kärtchen auf 1 Bogen A4 hoch»).

### 9.2 Namen und Beschreibungen

- Alle Namen gemäss `anforderungen.md` 4.8 (inkl. Design-Ergänzungen). Sichtbarer Text ist immer im zugänglichen Namen enthalten (WCAG 2.5.3): «Hinzufügen» ⊂ «Hinzufügen: Montag Mittag», «Aktionen» ⊂ «Wochenaktionen».
- Symbolknöpfe nur mit `aria-label`; SVGs `aria-hidden="true"`, `focusable="false"`.
- Gericht-Chips: Name + Kategorie für VoiceOver: Listeneintrag mit `aria-label`-freiem Text, Kategorie als visuell versteckter Text «, Hauptgericht» nach dem Namen.
- Deaktivierte Aktionen mit Grund: `aria-disabled="true"` + `aria-describedby` auf den Grundtext.
- Formularfehler: `aria-invalid="true"`, `aria-describedby` auf den Fehlertext; beim Absenden Fokus auf das erste fehlerhafte Feld.
- Statusmeldungen: Toast `role="status"`, Fehler `role="alert"`, Scan-Fortschritt `role="progressbar"` mit `aria-valuetext`, Sheet-Zusammenfassung «Im Feld: …» `aria-live="polite"`.
- Sprache `lang="de-CH"`; Kategorie «Gemüse & Salat» wird korrekt «und» gelesen.

### 9.3 Fokus-Management

| Situation | Fokus |
|---|---|
| Bereichswechsel (Route) | `h1` der neuen Seite (`tabindex="-1"`) |
| Wochenwechsel | bleibt auf dem gedrückten Pfeil; `h1` ist `aria-live="polite"` und sagt die neue Woche an |
| Sheet/Dialog öffnen | auf den Titel (`tabindex="-1"`); Formulardialoge («Als Vorlage speichern») ins erste Feld. **Gericht-Auswahl: ins Suchfeld** (Tastatur offen); Scrollen der Liste blendet die Tastatur aus (`blur` beim ersten `scroll` der Liste), siehe § 12 (geändert: Usability iPhone/iPad) |
| Alert öffnen | auf «Abbrechen» |
| Dialog schliessen | zurück auf das auslösende Element; existiert es nicht mehr, auf das nächstliegende sinnvolle Element (z. B. «Hinzufügen» des Feldes) |
| Fokusfalle | `<dialog>` + `showModal()` (Rest `inert`); Escape schliesst (ausser in Schritt 2 von «Alle Daten löschen», dort = Abbrechen) |
| Eintrag entfernen | auf den «entfernen»-Knopf des nächsten Eintrags, sonst des vorherigen, sonst «Hinzufügen» |
| nach oben/unten | bleibt auf demselben Knopf des verschobenen Eintrags; Ansage «Gemischter Salat an Position 1 von 2» |
| Toast | erhält keinen Fokus (Ansage per Live-Region); erreichbar per VoiceOver-Wischen; Timer pausiert bei Fokus |
| Rückgängig ausgeführt | Fokus auf das wiederhergestellte Element bzw. das Feld |
| Scan-Fehler | auf den Titel des Fehlerbanners |
| Prüfansicht erscheint | auf den Titel «Erkannten Plan prüfen» |
| Anleitung schliessen (ergänzt: Druckanleitung) | auf «Anleitung» im Seitenkopf (auch nach automatischem Öffnen); aus «Tipps fürs Foto» geöffnet: zurück dorthin |
| «Alle auf 1/0», «Anzahl übernehmen» (ergänzt: Mehrfachdruck) | bleibt auf dem Knopf bzw. nach dem Dialog auf «Anzahl aus Woche oder Vorlage übernehmen»; Zusammenfassung wird angesagt |
| Übernehmen | nach Wechsel zur Woche auf `h1`, Toast angesagt |

### 9.4 Grösse, Zoom, Bewegung, Kontrast

- Alle Ziele ≥ 44 × 44 (NFR-16), auch Entfernen/Verschieben; Abstand zwischen benachbarten Zielen ≥ 0 bei 44 px.
- Dynamic Type / Zoom bis 200 %: Texte umbrechen, Chips wachsen in der Höhe, Kopfzeile bricht um; im Raster wächst die Seite vertikal. Kein Text in fester Höhe, keine abgeschnittenen Namen.
- `prefers-reduced-motion`: keine Gleit-/Skalier-Animationen, kein Aufleuchten, Scrollen ohne `smooth`.
- `prefers-contrast: more` (soll): `--line` → `--line-strong`, Chip-Streifen 6 px, Fokusring 3 px.
- Ziehen nie erforderlich; jede Ziehaktion hat Knöpfe.
- Farbe nie allein: Kategorie (Symbol), Heute (Text-Badge), unbekannt («?»), Fehler (Symbol + Text), aktiver Tab (Pille + fett), gewähltes Segment (Fläche + fett), Ziel beim Ziehen (Rand).

---

## 10 Hinweise für Entwicklung und Test

- `tokens.css` übernehmen; Komponenten-CSS aus `mockup.html` als Ausgangspunkt (Klassen `.chip`, `.field`, `.cell`, `.sheet`, `.seg`, `.toast`, `.note`, `.btn`).
- Kategorie-Symbole auch im Druck verwenden (gleiches SVG, Strich schwarz).
- `print.js`: Kontrolllinie je Seite ergänzen (Positionen 7.2–7.4), `.ov-d` mit Streifen oben, optional Symbol auf Kärtchen; Masse in `layout.js` bleiben unverändert.
- Für die Flows gilt: Wochenaktionen über «Wochenaktionen» öffnen; im Raster (V2) Verschieben über «<Gericht> verschieben»; Bereiche heissen «Scannen» und «Mehr» (siehe `anforderungen.md` 5.1).
- Wochenbeginn (ergänzt: Wochenbeginn): `week.js` setzt Variante A schon fast um; noch nötig: Start/Ende-Pillen (statt der Notiz «Fr 11. Dez.» im Umlauf-Feld), Kopf «4. + 11. Dez.» der Umlauf-Spalte, DOM-Reihenfolge des Rasters nach Position, Hinweiszeilen der Halbtage in der Liste. `print.js`: `pNextWeek` durch die Start-/Ende-Marken aus § 7.2 ersetzen; Wochenübersicht nach § 7.4.
- Mockups 1.1 neu rendern: Server im Projektordner starten, `docs/design/mockup-wochenbeginn.html` laden, auf `window.READY` warten, Brett-Elemente (`#wb-ipad`, `#wb-ipad-var`, `#wb-iphone`, `#wb-druck-a|b|c|ov`, `#mf-ipad-b`, `#mf-iphone-b`, `#anl-b`, `#anl-scan-b`) einzeln als Screenshot speichern (DPR 2).
- Mockups neu rendern: `node` mit Playwright, `mockup.html#<screen-id>` bei der jeweiligen Viewport-Grösse (IDs: `woche-iphone`, `woche-iphone-toast`, `woche-ipad`, `auswahl-iphone`, `auswahl-neu-iphone`, `scan-ipad`, `drucken-ipad`, `erststart-iphone`, `druck-raster`, `druck-kaertchen`, `druck-uebersicht`).

## 11 Offene Punkte (Design)

- D-01: Ziehen zwischen Feldern (US-06 AK4, «soll») ist gestaltet; ob es in Phase 1 umgesetzt wird, entscheidet die Entwicklung nach Aufwand.
- D-02: Legehilfen (gepunktete Linien) im Raster und Kategorie-Symbol auf Kärtchen sind «soll» – vor der Umsetzung kurz mit der Erkennung (Fixture-Satz) gegenprüfen.
- D-03: Mit Dynamic Type > 120 % passt das iPad-Raster nicht mehr ohne Scrollen; AK5 gilt bei Standardgrösse. Alternativ könnte ab dieser Grösse automatisch die Tagesliste verwendet werden – bitte im Test beurteilen.
- D-04: App-Icon (180/192/512 px) ist noch nicht gestaltet: Vorschlag Aubergine-Fläche mit drei weissen Kärtchen-Umrissen in einem 7-Spalten-Raster; folgt mit der Umsetzung des Manifests.
- D-05 (ergänzt: Wochenbeginn): F4 Schritt 1 erwartet auch beim Standard den Text «Wochenbeginn: Montag Mittag» auf dem Raster, DA-01 verlangt, dass der Standard aussieht wie bisher. Vorschlag Design: Zeile immer drucken (sie stört nicht, unter dem Titel ist Platz) – dann ist F4 erfüllt; `print.js` druckt sie heute nur bei abweichendem Beginn. Entscheid RE/Entwicklung.
- D-06 (ergänzt: Druckanleitung): A-03 nennt Kärtchenpapier 80–160 g/m², die Anleitung empfiehlt 160–250 g/m² (Auftrag). Für die Erkennung von oben ist die Stärke unerheblich; A-03 sollte auf «80–250 g/m², matt» erweitert und eine Fixture mit dickem Karton (Schattenkante) ergänzt werden.
- D-07 (ergänzt: Druckanleitung): Laminierte Kärtchen (matt, Rand ≈ 1 mm) und Magnetfolie sind nicht getestet; die Anleitung verspricht daher nichts, sondern rät nur von Glanz ab. Bitte im Test mit je einem Foto prüfen.
- D-08 (ergänzt: Druckanleitung): US-40 AK5 Punkt 4 und A-04 nennen 40–80 cm Abstand; mit der 1×-Kamera füllt das Raster dann nur 28–56 % der Bildbreite, NFR-07 verlangt ≥ 60 %. Die Anleitung sagt deshalb «etwa 30–40 cm» und «füllt das Bild fast ganz» (§ 8.9). RE bitte A-04 und US-40 AK5 angleichen.
- D-09 (ergänzt: Wochenbeginn): Platz für den maschinenlesbaren Wochenbeginn (O-11) ist im Kopf knapp (Reserve x 206–266, y 24–29, § 7.2). Für 10-mm-Codes müsste der Titel kleiner werden; Entscheid Architektur.
- D-10 (ergänzt: Mehrfachdruck): Namen wie «Anzahl Brot» sind Teilstrings von «Anzahl Brot & Käse», «Alle» (Filter) von «Alle auf 1». Tests müssen `getByRole(…, { exact: true })` verwenden.

## 12 Usability iPhone/iPad (ergänzt: Usability iPhone/iPad)

Grundlage: `docs/usability-review.md` (Befunde UX-01 … UX-19, Messwerte, Recherche iOS-Kalender). Hier stehen die **beschlossenen** Änderungen; die Begründungen und Messwerte stehen im Review. Mockups: `ux-woche-iphone.png`, `ux-auswahl-iphone.png`, `ux-woche-ipad.png`, `ux-kalender-iphone.png`, `ux-scannen-iphone.png`.

### 12.1 Grundsätze für iPhone und iPad

- **Häufiges nach unten:** Was nach dem Planen oder Scannen als Nächstes kommt («In Kalender exportieren», «Übernehmen»), steht im unteren Drittel bzw. in einer festen Leiste über der Tab-Leiste.
- **Ein Tap pro Feld:** Ein Feld öffnet man mit einem Tap. Gerichte wählt man in der Auswahl, auch zum Entfernen.
- **Tippen ist die Hauptsuche:** Bei 60–100 Gerichten kommt man mit dem Suchfeld und den Vorschlägen schneller ans Ziel als mit der Liste.
- **iOS-Standards:** Sheets haben einen Grabber und schliessen beim Wischen nach unten; auf dem iPad öffnen Popovers am Element. Haptik gibt es im Web nicht (`navigator.vibrate` fehlt in Safari), darum zeigt die App jede Rückmeldung sichtbar an.

### 12.2 Woche iPhone: Ansicht «Übersicht» (V-10)

- Radiogruppe **«Ansicht»** (Segmented Control, volle Breite minus 32 px, 40 px hoch) unter dem Wochenkopf mit «Übersicht» | «Tage». Vorgabe: «Übersicht» bei Breite < 700 px, «Tage» bei 700–1023 px. Gespeichert in `wochentisch:ui.weekView`. Im Raster (≥ 1024 × 700) gibt es kein Segmented Control.
- Tabelle (Karte `--surface`, Rand `--line`, Radius 14, Rand aussen 12 px): Kopfzeile «MITTAG» / «ABEND» (xs, 700, Sperrung 0,06 em, `--text-2`); Etikettspalte 54 px mit Kurzname «Mo» (md, 700) und Datum «7.» (xs, `--text-2`), zugänglich als Zeilenkopf «Montag 7. Dez.»; zwei gleich breite Feldspalten, Trennlinien 1 px `--line`; Zeilenhöhe ≥ 64 px.
- Heute: Zeile `--accent-soft`, Kurzname in `--accent`, unter dem Datum das Wort «heute» (xs). Beim Öffnen wird nicht gescrollt (die Woche ist ganz sichtbar).
- Feld = **ein Knopf** über die ganze Zelle (Innenabstand 6 px). Belegt: Name **«Montag Mittag bearbeiten»**, `aria-describedby` = Datum + Gerichte («9. Dez.: Hackbraten, Kartoffelstock»). Leer: Name **«Hinzufügen: Montag Mittag»**, gestrichelte Fläche (`--surface-sunken`, 1,5 px gestrichelt `--line-strong`, Radius 8) mit «+ Hinzufügen» (sm, 600, Akzent).
- Inhalt: max. 2 Mini-Chips (Tönung, Streifen 3 px oben in Kategoriefarbe, Symbol 14 px, Name 0,875 rem/500, Zeilenhöhe 1,2, Umbruch erlaubt, nie abgeschnitten); ab 3 Gerichten: erster Chip + «+2 weitere» (xs, `--text-2`).
- Wochenbeginn ≠ Mo Mittag: Zeilen nach `periodDays()` (Liste L1, § 5.1.1); Halbtage als Zelle ohne Knopf mit «–» und Beschreibung «Mittag gehört zur Vorwoche (KW 49)»; Start/Ende als kleine Pille (xs) oben rechts in der Zelle («Start», «Ende»).
- Unter der Tabelle, nur bei nicht leerer Woche: Knopf **«In Kalender exportieren»** (sekundär, volle Breite, 46 px, `i-kalender`) → § 12.4.
- Wischen horizontal auf der Tabelle (≥ 60 px, vertikal < 30 px) = «Nächste/Vorherige Woche». Das ist eine zusätzliche Bedienung, kein Ersatz für die Pfeile.
- Kein Ziehen in der Übersicht. In «Tage» bleibt alles wie in § 5.1.

### 12.3 Gericht-Auswahl (V-12, V-01q … V-05q, V-09q)

- **Grabber** 36 × 5 px, Radius 3, `--line-strong` mit 60 % Deckkraft, 6 px unter der Oberkante, `aria-hidden`. **Wischen nach unten** auf Grabber/Kopf schliesst wie «Fertig» (Schwelle 80 px oder > 0,5 px/ms; darunter zurückfedern; reduzierte Bewegung ohne Animation). Gilt für alle iPhone-Sheets.
- Kopf: Titel = Feldname, darunter Datum (sm). Die sichtbare Zeile «Im Feld: …» / «Feld ist noch leer» entfällt; die Ansage bleibt als visuell versteckte Live-Region («Pizza hinzugefügt. Im Feld: Pizza, Gemischter Salat»).
- **«Im Feld»** (Abschnittskopf xs, nur wenn belegt): Chips 40 px hoch (Tönung, Streifen 3 px, Symbol, Name, × als 44-px-Ziel mit Name «<Gericht> entfernen»), umbrechend. Nach dem Entfernen bekommt der nächste Chip den Fokus, sonst das Suchfeld. Toast «Pizza entfernt» mit «Rückgängig» wie in der Woche.
- **Suchfeld hat beim Öffnen den Fokus** (§ 9.3). Nach Antippen eines Gerichts oder «Anlegen und hinzufügen» wird es geleert und behält den Fokus. Taste «Suchen» fügt den Treffer hinzu, wenn es genau einen gibt.
- **Suche:** ohne Gross/Klein, ohne diakritische Zeichen (NFD, Kombinationszeichen entfernen), «ae/oe/ue» = «ä/ö/ü». Reihenfolge: Name beginnt mit Suchtext → ein Wort beginnt damit → enthält ihn; innerhalb alphabetisch (`Intl.Collator('de-CH')`). Mit Suchtext: **eine** Liste «Treffer» mit Anzahl (nicht nach Kategorie gruppiert), Trefferstelle mit 2-px-Unterstrich in Akzent. Filter-Pillen sind ausgeblendet, solange Text im Feld steht. Gleiche Suche in «Gerichte» und im Kärtchen-Druck.
- **«Vorschläge»** (nur bei leerem Suchfeld, max. 6): zuerst Gerichte, die in den letzten 4 Planwochen im selben Feld (Wochentag + Mahlzeit) standen, neueste zuerst, rechts (xs, `--text-2`) «letzten Mi Abend» bzw. «vor 2 Wochen»; aufgefüllt mit den häufigsten Gerichten der letzten 8 Wochen («oft»); ohne Gerichte, die schon im Feld sind. Ohne Historie fehlt der Abschnitt. Zeilen wie die Liste (52 px).
- Danach «Alle Gerichte» (Anzahl rechts), Pillen, gruppierte Liste wie § 5.2.
- Scrollen der Liste schliesst die Tastatur (`blur`).
- Doppeltipp: Ein zweiter Tipp auf **dieselbe** Zeile innerhalb von 400 ms wird ignoriert; getrennte Tipps fügen weiter mehrfach hinzu (US-03 AK4, NFR-34).
- iPhone 375×667 mit Tastatur: mindestens 4 Trefferzeilen sichtbar.

### 12.4 Kalender: «In den Familienkalender» (V-11, V-08q)

- «In Kalender exportieren» (Wochenaktionen, Übersicht, iPad-Kopf) öffnet den Dialog **«In den Familienkalender»** (iPhone Sheet mit Grabber, Höhe nach Inhalt; iPad Dialog 480 px). Unter dem Titel: «KW 50 · 7.–13. Dez. 2026 · 13 Termine».
- Drei Schritt-Karten (Nummer 28 px rund, `--accent-soft`/Akzent; Text base, Zusatz sm `--text-2`; iOS-Bezeichnungen als Marke `--surface-2`, 600):
  1. «„Kalenderdatei teilen“ antippen und **Kalender** wählen.» – Zusatz: «Fehlt „Kalender“: **In Dateien sichern**, dann die Datei in „Dateien“ antippen – oder an dich selbst mailen und in Mail öffnen.»
  2. «In der Vorschau **Alle hinzufügen** antippen.»
  3. «Als Kalender euren **Familienkalender** wählen – nicht „Wochentisch“.» – Zusatz: «So sehen alle in der Familienfreigabe die Termine.»
- Hinweis (`--warning-soft`, `i-warn`): «**Woche schon einmal übernommen?** Lösche zuerst die alten Termine dieser Woche im Kalender. Sonst kann es sie doppelt geben.» Er bleibt, bis die Geräteprüfung zeigt, dass iOS gleiche UIDs ersetzt (Review Kapitel 4).
- Checkbox **«Nicht mehr anzeigen»**; ist sie gesetzt, öffnet «In Kalender exportieren» direkt das Teilen-Menü.
- Primärknopf **«Kalenderdatei teilen»** (`i-teilen`, volle Breite) teilt direkt im Klick (Nutzeraktivierung), schliesst das Sheet; Toast «Kalenderdatei erstellt. Beim Hinzufügen den Familienkalender wählen.»
- Mehr → Kalender: Hilfetext unter «Kalendername»: «Nur für Kalender-Apps, die ein Abo anlegen. Apple Kalender fragt beim Hinzufügen nach dem Kalender.» Neue Zeile «So kommt die Woche in den Familienkalender» (`i-info`, `i-chev-r`) öffnet den Dialog ohne Export-Knopf (nur «Fertig») und setzt «Nicht mehr anzeigen» zurück. Abschnitt «Daten» steht in «Mehr» vor «Kalender».
- iOS-Bezeichnungen stehen in `texts.js` an einer Stelle und werden nach der Geräteprüfung angepasst.

### 12.5 iPad (V-13, V-06q)

- Gericht-Auswahl im Raster und in «Tage» als **Popover**: 320 × max. 560 px, Radius 14, Schatten `--shadow-sheet`, Pfeil 9 px auf Höhe des Feldkopfs; Platz rechts zuerst, sonst links; kein Abdunkeln (`::backdrop` transparent), das Feld ist währenddessen mit 2 px Akzent und `--accent-soft` markiert. Inhalt wie § 12.3 (ohne Grabber). Klick ausserhalb, Escape oder «Fertig» schliessen.
- Kopf des Rasters: Knopf **«In Kalender»** (sekundär, `i-kalender`, Name «In Kalender exportieren») links von «Aktionen»; deaktiviert bei leerer Woche.
- Chips im Raster: `hyphens: manual; overflow-wrap: normal`. Schrift nach dem längsten Wort: ≤ 10 Zeichen 0,875 rem, ≤ 13 Zeichen 0,8125 rem, länger 0,75 rem mit `hyphens: auto`. Gleiche Regel in Vorlagen-Vorschau und «Erkannte Woche» (B-12).

### 12.6 Prüfansicht iPhone (V-14)

- Ergebnis-Karte oben: Vorschaubild 96 × 72 px (Foto mit Overlay, Radius 8), rechts «11 Kärtchen erkannt» (lg, 700), «4 von 4 Ecken · 1 ausserhalb» (sm), Textknopf **«Foto ansehen»** → Dialog **«Foto»** im Vollbild mit Zwei-Finger- und Doppeltipp-Zoom, Knopf «Schliessen».
- Reihenfolge darunter: «Neu zu benennen» → «Erkannte Woche» (Tabelle wie § 12.2, Mini-Chips mit ×).
- Feste Aktionsleiste über der Tab-Leiste (`--surface`, Linie oben, Schatten nach oben): Zeile «Ziel: **KW 50 · diese Woche** · ersetzen» (sm) mit Textknopf **«Ändern»** (öffnet Sheet **«Ziel-Woche»** mit Ziel und Ersetzen/Ergänzen aus § 5.5); darunter «Übernehmen» primär, volle Breite, 50 px. Offene Nummern: deaktiviert, Begründung zentriert darunter (sm).
- iPad: unverändert (§ 5.5).

### 12.7 Toasts (V-07q)

- Beim Wechsel des Hauptbereichs schliessen offene Toasts. Ausnahme: Der Toast nach «Übernehmen» (Import) wechselt selbst zur Woche und bleibt.
- Gibt es eine feste Aktionsleiste (Drucken, Prüfansicht), steht der Toast 12 px über ihr.

### 12.8 Nicht übernommen

- Wischen zum Löschen an Chips (kollidiert mit Wochenwechsel per Wischen und mit Ziehen; × und «Rückgängig» genügen).
- A–Z-Leiste in der Auswahl (lohnt sich erst bei etwa 200 Gerichten).
- Ziehen aus dem Popover in andere Felder (Phase 2).
