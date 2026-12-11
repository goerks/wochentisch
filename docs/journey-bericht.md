# Journey-Bericht: Gesamt-Durchlauf wie ein echter Nutzer

Stand: 8. Dez. 2026 · Tester · Geprüfter Code: `main`, Commit `789689c`. Gestartet wurde er aus einem sauberen Export (`git archive HEAD`), siehe 2.3. Grundlage: `docs/anforderungen.md` 1.2, neuer Kontext des Auftraggebers: Die .ics-Datei wird in einen **bestehenden, geteilten Apple-Familienkalender (iCloud)** importiert. Hauptgeräte sind iPhone und iPad.

## 1 Ergebnis in Kürze

| Lauf | Gerät | Wochenbeginn | Prüfungen | Taps (A / B / C) | Erkennung | Ergebnis |
|---|---|---|---|---|---|---|
| `V1-mo` | iPhone 390×844, dSF 3, isMobile, Touch | Montag Mittag | 66/66 | 76 / 18 / 28 | 2,0 s | **grün** |
| `V1-fr` | iPhone 390×844 | Freitag Abend | 68/68 | 82 / 18 / 29 | 1,9 s | **grün** |
| `V2-mo` | iPad quer 1180×820, Touch | Montag Mittag | 66/66 | 75 / 19 / 28 | 1,9 s | **grün** |
| `V2-fr` | iPad quer 1180×820 | Freitag Abend | 68/68 | 81 / 19 / 29 | 1,4 s | **grün** |

- Der digitale Weg (Teil A) und der Papierweg (Teil B) liefern **in allen vier Läufen dieselbe Woche**: 12 Mahlzeiten, 18 Einträge, 13 Gerichte, darunter das eigene Gericht «Omas Gemüse-Gratin» (Nr. 36) sowie «Älplermagronen» und «Brot & Käse».
- Die beiden iCal-Exporte sind **inhaltlich identisch**. Abweichen dürften nur DTSTAMP, LAST-MODIFIED und SEQUENCE; mit fixierter Uhr sind sogar diese gleich. Die UIDs sind stabil.
- Die eigene iCal-Prüfung findet **keine Fehler und keine Warnungen**. Auch die Woche mit dem Sommerzeitwechsel (28.3.2027) hat korrekte Zeiten.
- Fehler: **2** (J-01, J-02), beide aus Nutzersicht, keiner blockiert die Funktion. Dazu kommen **14 Reibungspunkte** (U-01 … U-14) als Input für das Design.
- Am echten Gerät offen: der Import in den geteilten iCloud-Kalender (Kapitel 6). Die Recherche zeigt, dass der Weg «Datei aus der Web-App → Kalender» auf iOS der unsicherste Schritt ist.

## 2 Ablauf

### 2.1 Test

`tests/journey/journey.mjs` (eigene Datei). Hilfsdateien:

- `tests/journey/foto.py`: erzeugt das Foto aus den PDFs.
- `tests/journey/ical-check.mjs`: eigene iCal-Prüfung in Node, ohne Fremdpakete.

```sh
node tests/run-all.mjs --journey                 # alle 4 Läufe, ca. 7 min
node tests/journey/journey.mjs V1-mo V2-fr       # einzelne Läufe
# gegen einen sauberen Commit-Stand (empfohlen, siehe 2.3):
mkdir /tmp/wt && git archive HEAD | tar -x -C /tmp/wt && JOURNEY_APP_ROOT=/tmp/wt node tests/run-all.mjs --journey
```

Voraussetzungen wie bei den E2E-Tests: Playwright und Chrome. Zusätzlich braucht der Test `python3` mit OpenCV (`cv2.aruco`) und numpy, `pdftoppm` und für MP4-Videos `ffmpeg`. Die Uhr ist auf Mi 9.12.2026 10:00 (Europe/Zurich) fixiert, die Locale ist de-CH. Der Erststart läuft ohne vorbereiteten Speicher, Willkommen und Installationshinweis erscheinen also wie bei einem echten Nutzer.

Die Ausgabe landet in `tests/journey/out/<lauf>/` (in `.gitignore`):

- Screenshots zu jedem Schritt (`NN-schritt.png`)
- `video-<lauf>.webm` und `.mp4`
- `raster.pdf`, `kaertchen.pdf`, `foto-gelegt.jpg`, `foto-bericht.json`
- `wochentisch-digital.ics`, `wochentisch-scan.ics`, `wochentisch-sommerzeit.ics`
- `ergebnis.json` mit allen Prüfungen, jedem Tap (Grösse, gescrollt, verdeckt) und den Zeiten

### 2.2 Schritte

Der Test tippt wie ein Nutzer (`locator.tap()`), mit mindestens 450 ms zwischen zwei Taps. Vor jedem Tap misst er, ob das Ziel im Bild ist, ob es verdeckt ist und ob es mindestens 44 px gross ist. Ist das Ziel verdeckt, wartet er wie ein Nutzer und zählt die Wartezeit.

| Teil | Schritt | Inhalt |
|---|---|---|
| A | A1 | Erststart: KW 50, Willkommen «Los geht’s» |
| A | A1b | nur `fr`: «Mehr» → «Wochenbeginn» → Freitag, Abend (Vorschau «Fr Abend – Fr Mittag») → Woche zeigt «KW 50 · 4.–11. Dez. 2026» |
| A | A2 | «Gerichte» → «Neues Gericht» → «Omas Gemüse-Gratin», Hauptgericht (Vorgabe) → bekommt Nr. 36 |
| A | A3 | «Woche» → «Nächste Woche» (KW 51: `mo` 14.–20. Dez., `fr` 11.–18. Dez.) → 12 Felder in Bildschirmreihenfolge über «Hinzufügen», Suche (5 Buchstaben) und Antippen füllen. Datum jedes Feldes wird unabhängig nachgerechnet |
| A | A4 | «Mehr» → Kalender: Mittag 12:00, Abend 18:30, Dauer 50, Kalendername «Familie Essen» → «Gespeichert» |
| A | A5 | «Woche» → «Aktionen» → «In Kalender exportieren» → Download abfangen und speichern (`wochentisch-KW51-2026.ics`) → iCal-Prüfung (Kapitel 4) |
| B | B1 | «Drucken» (Anleitung erscheint automatisch) → «Wochenraster» → «Drucken» → `page.pdf` (1 Seite, «Wochenbeginn: …») |
| B | B2 | «Kärtchen» → «Anzahl aus Woche oder Vorlage übernehmen» (schlägt KW 51 vor) → «Ergibt 18 Kärtchen für 13 Gerichte.» → «Drucken» → PDF mit 18 Kärtchen, je 2 Exemplare von Reis, Gemischter Salat, Älplermagronen, Brot & Käse und Omas Gemüse-Gratin |
| B | B3 | Foto aus den **echten PDFs** (2.4) |
| B | B4 | «Woche» → «Aktionen» → «Woche leeren» → «Alle 14 Felder der KW 51 … leeren?» → «Leeren» |
| B | B5 | «Scannen» (Anleitung erscheint automatisch) → «Aus Fotos wählen» → Foto → Prüfansicht («18 Kärtchen erkannt», jede Zelle mit Datum, Ziel «KW 51 · …») → «Übernehmen» → «Plan übernommen: 18 Gerichte» → Woche **identisch zu Teil A** |
| B | B6 | iCal erneut herunterladen → Prüfung → identisch zu A5, gleiche UIDs |
| C | C1 | Zusatz: «Nächste Woche» bis zur Woche mit dem 28.3.2027 (14 bzw. 15 Taps) → Sa Abend, So Mittag und So Abend belegen → Export → UTC-Zeiten prüfen |

### 2.3 Hinweis zum Prüfstand

Während der Journey lagen im Arbeitsverzeichnis **nicht eingecheckte Änderungen eines anderen Beteiligten** an Produktcode und Tests (`js/app.js`, `js/texts.js`, `js/ui/views/week.js`, neue `js/ui/calendar.js`, `tests/e2e/helpers.mjs` u. a.). Ein Lauf gegen diesen Zwischenstand brach mit `pageerror: T.overviewLabel is not a function` ab: leere Seite beim Start, iPhone mit Freitag Abend.

Das ist kein Fehler des Commits `789689c`. Darum lief die Journey gegen einen sauberen Export von `HEAD` (Option `JOURNEY_APP_ROOT`). Sobald diese Änderungen eingecheckt sind, sollte die Journey erneut laufen.

### 2.4 Das Foto

Das Foto erzeugt `tests/journey/foto.py` aus den beiden PDFs, die die App über die Oberfläche erzeugt hat:

1. Beide PDFs mit `pdftoppm` in 300 dpi rendern.
2. Die Eckmarker im Raster-Bild mit OpenCV-ArUco nachmessen. Alle vier lagen innerhalb von ±0,1 mm an ihrer Sollposition (Toleranz 0,6 mm).
3. Jedes Exemplar aus dem Bogen-Bild auf der Schnittlinie ausschneiden. Die Position kommt aus dem Druck-DOM. Danach wird geprüft, dass im Ausschnitt genau die eigene Nummer erkannt wird. Alle 18 Exemplare werden gelegt, keines bleibt übrig.
4. Jedes Kärtchen in sein Feld legen: verschoben (±0,6 mm quer, ±1,2 mm längs), um ±3° verdreht, mit Schatten.
5. Das Blatt auf einen Holztisch legen und mit einer Lochkamera aufnehmen: 400 mm Abstand, um 22° (iPhone) bzw. 24° (iPad) geneigt und um 5° bzw. −7° gedreht.
6. Warmes Seitenlicht, Vignette, Unschärfe σ 1,3 px, Rauschen, JPEG 4032×3024 (12 MP) mit Qualität 82.

Die Erkennung der App fand alle 4 Ecken und alle 18 Kärtchen, ohne Falschlesung und ohne Kärtchen ausserhalb der Felder.

## 3 Gefundene Fehler

| ID | Schwere | Geräte | Befund | Repro |
|---|---|---|---|---|
| **J-01** | mittel | iPhone, iPad (alle 4 Läufe) | Nach «Anzahl übernehmen» verdeckt die Meldung «Anzahl aus KW 51 übernommen: 18 Kärtchen · Rückgängig» die Schaltfläche **«Drucken»** (iPad: Mitte bis rechts, iPhone: ganz). «Drucken» ist erst nach dem Ausblenden tippbar: gemessen 5,2–5,7 s Wartezeit. Wer trotzdem tippt, trifft die Meldung. Liegt der Finger dort, wo «Rückgängig» steht, werden die eben übernommenen Anzahlen verworfen. Screenshot: `fuer-auftraggeber/screenshot-3-ipad-kaertchen-meldung-verdeckt-drucken.png`. | «Drucken» → «Kärtchen» → «Anzahl aus Woche oder Vorlage übernehmen» → «Übernehmen» → sofort auf «Drucken» tippen. |
| **J-02** | niedrig | iPhone, iPad (im Safari-Tab, nicht als Home-Bildschirm-App) | Der Installationshinweis («Als App installieren: … Teilen …») liegt über dem Inhalt und verdeckt Bedienelemente. Auf dem iPhone verdeckt er beim Planen ein unteres «Hinzufügen» (`mo`: Dienstag Abend, `fr`: Sonntag Mittag), auf dem iPad nach dem Ausblenden einer Meldung «Drucken» in «Kärtchen». Ursache: `.toast-region:not(:empty) ~ #install-slot { display: none }` blendet den Hinweis ein, sobald die Meldung verschwindet. Dann steht er genau dort, wo vorher die Meldung «Drucken» verdeckt hat. Der Nutzer muss ihn zuerst schliessen. | Erststart im Browser (Hinweis nicht geschlossen) → nächste Woche planen und nach unten scrollen; iPad: wie J-01, dann 6 s warten. |

Keine Konsolenfehler und keine Requests an fremde Origins, in allen vier Läufen.

## 4 iCal-Prüfung

Eigene Prüfung `tests/journey/ical-check.mjs`. Die Zeiten werden doppelt gerechnet: einmal aus der VTIMEZONE der Datei mit eigener RRULE-Auswertung, einmal über die Zeitzonen-Datenbank (Intl). Beide Ergebnisse müssen übereinstimmen.

| Prüfung | Ergebnis |
|---|---|
| UTF-8 gültig, ohne BOM, Unicode-NFC (Ä als ein Zeichen) | ✔ |
| CRLF überall, Datei endet mit CRLF, keine Steuerzeichen | ✔ |
| Zeilen ≤ 75 Oktette (längste 54), Faltung zerschneidet kein UTF-8-Zeichen | ✔ |
| `BEGIN/END:VCALENDAR`, `VERSION:2.0`, `PRODID:-//Wochentisch//Wochenplan//DE`, `CALSCALE:GREGORIAN`, `METHOD:PUBLISH` | ✔ |
| `X-WR-CALNAME` = Einstellung («Familie Essen»), `X-WR-TIMEZONE:Europe/Zurich` | ✔ |
| VTIMEZONE Europe/Zurich vollständig: DAYLIGHT +0100→+0200 letzter So im März 02:00, STANDARD +0200→+0100 letzter So im Oktober 03:00, TZNAME | ✔ |
| DTSTART/DTEND je mit `TZID=Europe/Zurich`, TZID definiert, Ende nach Start, Dauer = Einstellung (50 min) | ✔ |
| Zeiten = Einstellung (12:00/18:30), Wanduhrzeit in Zürich nachgerechnet | ✔ |
| Sommerzeitwechsel: Sa 27.3.2027 18:30 → 17:30 UTC, So 28.3. 12:00 → 10:00 UTC, So 28.3. 18:30 → 16:30 UTC | ✔ |
| UID eindeutig (`<JJJJMMTT>-<M\|A>@wochentisch`), DTSTAMP in UTC, keine doppelten Eigenschaften | ✔ |
| UIDs zwischen Export A (digital) und B (Scan) gleich, Inhalt ohne DTSTAMP/LAST-MODIFIED/SEQUENCE identisch | ✔ |
| Escapes: `\,` zwischen Gerichten. `&` und Umlaute bleiben unverändert (richtig, kein Escape nötig) | ✔ |
| Anzahl VEVENT = belegte Mahlzeiten (12), keine weiteren Mahlzeiten derselben Tage (auch nicht bei Freitag Abend) | ✔ |
| SUMMARY «Mittag: Älplermagronen, Gemischter Salat» in Feldreihenfolge, alle ≤ 60 Zeichen | ✔ |
| Dateiname `wochentisch-KW51-2026.ics`, MIME des Blobs `text/calendar;charset=utf-8` | ✔ |
| `TRANSP:TRANSPARENT` (als «frei» markiert) | ✔ |

Hinweise zum Familienkalender, die nicht Teil der Prüfung sind:

- **UID ohne echte Domain** (`@wochentisch`): RFC 5545 verlangt global eindeutige UIDs. Für den Familienkalender ist die feste UID gewollt, denn derselbe Termin soll ersetzt werden. Die Kehrseite: Wer dieselbe Woche zuerst in einen privaten Kalender und danach in den Familienkalender importiert, hat zwei Termine mit gleicher UID in einem iCloud-Konto. Ob iCloud das zurückweist oder verschiebt, muss am Gerät geprüft werden (M-07).
- `SEQUENCE` zählt die Minuten seit 2026 und steigt deshalb bei jedem späteren Export. Das ist gut für eine Aktualisierung, sofern Apple sie beim Datei-Import überhaupt beachtet (siehe 5).
- **Gelöschte Mahlzeiten** verschwinden beim erneuten Import nicht aus dem Kalender. Die Datei enthält keine Absage (`STATUS:CANCELLED`). Die App weist in «Mehr» darauf hin; im geteilten Kalender sieht die ganze Familie den alten Termin (U-12).

## 5 Apple Kalender: Recherche

Ziel der Recherche war, was Apple Kalender beim Import einer .ics-Datei in einen bestehenden, geteilten Kalender verlangt oder anders macht. Ergebnis mit Quellen:

| Thema | Befund | Quelle |
|---|---|---|
| Kalenderauswahl (Mac) | Ablage → Importieren oder Datei in den Kalender ziehen. Danach «den Kalender wählen, zu dem die Ereignisse hinzugefügt werden» (oder einen neuen anlegen). Ein geteilter Kalender sollte dort auswählbar sein, wenn man Schreibrecht hat. Das ist nicht ausdrücklich dokumentiert und darum M-02. Beim Import geht die eigene Farbe eines Ereignisses verloren. | [Apple: Kalender importieren/exportieren (Mac)](https://support.apple.com/guide/calendar/icl1023) |
| Kalenderauswahl (iPhone/iPad) | Über Mail oder das Teilen-Menü «Zum Kalender hinzufügen», dann den Kalender wählen. Ohne Wahl landet der Termin im Standardkalender (Einstellungen → Kalender → Standardkalender). | [giga.de: iCal-Import am iPhone](https://www.giga.de/tech/iphone-kalender-voll-ausschoepfen-die-ical-import-funktion-die-kaum-jemand-kennt--01KT10AM9VFQGYR4G75EZ8S6JP), [addcal: .ics auf dem iPhone](https://addcal.co/blog/how-to-add-an-ics-file-to-iphone-apple-calendar) |
| Download in Safari / Dateien | Ein Tipp auf eine heruntergeladene .ics öffnet laut addcal die Kalender-Vorschau. Mehrere Nutzer berichten aber, dass beim Öffnen aus «Dateien» oder aus dem Download **kein «Alle hinzufügen»** erscheint, nur «In Dateien sichern». Funktioniert hat dann der Umweg über einen Mail-Anhang. Wird die Datei als `application/octet-stream` ausgeliefert, gibt Safari sie nicht an Kalender weiter. Die App liefert `text/calendar`. | [Apple Community DE 255913288](https://communities.apple.com/de/thread/255913288), [Apple Community DE 256219685](https://communities.apple.com/de/thread/256219685), [Apple Community 255997328](https://discussions-jp-prz.apple.com/thread/255997328), [addcal](https://addcal.co/blog/how-to-add-an-ics-file-to-iphone-apple-calendar) |
| Erneuter Import derselben UID | Widersprüchlich. addcal schreibt, Apple dedupliziere über die UID, ein erneuter Import aktualisiere also. In Apples Entwicklerforum berichten Entwickler dagegen: Datei mit gleicher UID und höherer SEQUENCE → Termin wird nur angezeigt, nicht aktualisiert (Kalender bzw. Safari «Add All» ohne Wirkung). Es gibt keine Apple-Antwort. Die Anforderung F7 verlangt «ersetzt statt verdoppelt». Das ist **am Gerät unbestätigt** (M-04, M-05). | [addcal](https://addcal.co/blog/how-to-add-an-ics-file-to-iphone-apple-calendar), [Apple Developer Forums 734647](https://developer.apple.com/forums/thread/734647), [Apple Developer Forums 772082](https://developer.apple.com/forums/thread/772082) |
| iCloud.com | Kein Import über iCloud.com gefunden: «I cannot think of a way to do this using just iCloud.» Empfohlen werden der Mac oder ein Abo. | [Apple Community 253508970](https://discussions-cn-prz.apple.com/thread/253508970), [Apple Community 256174688](https://discussions-jp-prz.apple.com/thread/256174688) |
| X-WR-CALNAME | Apples Hilfe erwähnt es beim Import nicht. Beim Import in einen **bestehenden** Kalender bestimmt die Auswahl im Dialog das Ziel, nicht der Name in der Datei. Der Name dient höchstens als Vorschlag für einen neuen Kalender bzw. als Titel beim Abonnieren. Im Szenario Familienkalender hat die Einstellung «Kalendername» deshalb keine erkennbare Wirkung (U-11). | Apple-Hilfe oben, eigene Ableitung (M-03) |
| METHOD:PUBLISH | Richtig für eine veröffentlichte Terminliste ohne Einladungslogik. Mit `REQUEST` würde Kalender die Datei als Einladung behandeln. Keine Apple-Quelle gefunden, es gilt RFC 5546 (iTIP). | Ableitung, M-06 |
| Download/Teilen aus der Home-Bildschirm-App | Web Share ab iOS 12.1, Web Share 2.0 (Dateien) ab iOS 15. Ein Sonderverhalten für Home-Bildschirm-Apps ist dort nicht vermerkt. Die App nutzt `navigator.share` mit einer Datei `text/calendar`, wenn verfügbar (F7b). Ob «Kalender» im Teilen-Menü erscheint, ist nicht dokumentiert (giga.de: bei Dateien aus Messengern «möglicherweise nicht»). | [firt.dev: iOS PWA Compatibility](https://firt.dev/notes/pwa-ios/), [giga.de](https://www.giga.de/tech/iphone-kalender-voll-ausschoepfen-die-ical-import-funktion-die-kaum-jemand-kennt--01KT10AM9VFQGYR4G75EZ8S6JP) |

Nicht abrufbar war der Apple-Community-Thread zu «rejected by iCloud because it already exists in Calendar» (`discussions.apple.com/thread/5755567`, Zugriff verweigert bzw. Umleitung).

**Folgerung:** Die Datei selbst ist für Apple korrekt. Unsicher ist der **Weg der Datei in den Kalender** (Teilen-Menü bzw. Download auf iOS) und das **Verhalten beim zweiten Import**. Beides lässt sich nur am echten Gerät klären. Falls «Alle hinzufügen» auf dem iPhone fehlt, sind die Rückfallwege: als Mail-Anhang an sich selbst senden, oder am Mac per Ablage → Importieren in den Familienkalender. Langfristig wäre ein Kalender-Abo (webcal) der robuste Weg für Aktualisierungen. Das widerspricht aber «ohne Server» und betrifft die Anforderungen.

## 6 Manuelle Prüfungen am echten Gerät (Familienkalender)

Zum Ausprobieren dienen die Dateien in `tests/journey/out/fuer-auftraggeber/`. **Achtung:** Sie enthalten echte Termine vom 14.–20. Dez. 2026. Zuerst in einen **neuen Testkalender** importieren und erst danach in den Familienkalender. Die Termine erscheinen sonst bei der ganzen Familie.

| Nr. | Gerät | Prüfung | Erwartet |
|---|---|---|---|
| M-01 | iPhone (Safari-Tab) und als Home-Bildschirm-App | Woche → «In Kalender exportieren»: Öffnet sich das Teilen-Menü? Ist «Kalender» darin? Falls Download: Datei in «Dateien»/Downloads antippen. | Vorschau mit 12 Terminen und «Alle hinzufügen» bzw. «Zum Kalender hinzufügen». Fehlt das: Weg notieren, Mail-Umweg testen. |
| M-02 | iPhone, iPad, Mac | Beim Hinzufügen den **geteilten Familienkalender** wählen (Mitglied mit Schreibrecht und Besitzer getrennt prüfen). | Familienkalender ist wählbar, Termine erscheinen auf den Geräten der anderen Familienmitglieder. |
| M-03 | Mac | Ablage → Importieren `wochentisch-digital.ics`. | Auswahl des Zielkalenders. «Familie Essen» (X-WR-CALNAME) erzeugt keinen neuen Kalender, wenn ein bestehender gewählt wird. |
| M-04 | iPhone, Mac | Dieselbe Datei ein zweites Mal importieren. | Keine doppelten Termine (F7: «ersetzt statt verdoppelt»). Falls doch doppelt: Fehler an Entwicklung und RE. |
| M-05 | iPhone, Mac | Nach M-04: in der App ein Gericht ändern (z. B. Montag Mittag), erneut exportieren und importieren. | Termin zeigt den neuen Text (Aktualisierung über UID/SEQUENCE). Laut Recherche fraglich. |
| M-06 | iPhone | Datei aus der Mail öffnen. | Erscheint als Terminliste, nicht als Einladung (METHOD:PUBLISH). Keine Antwort-Knöpfe. |
| M-07 | iPhone/Mac | Dieselbe Woche zuerst in einen privaten Kalender, danach in den Familienkalender importieren. | Verhalten notieren: zweimal vorhanden, verschoben oder Meldung «existiert bereits» (gleiche UID). |
| M-08 | alle | Termine ansehen: Zeiten 12:00–12:50 und 18:30–19:20, Umlaute («Älplermagronen», «Omas Gemüse-Gratin»), «Brot & Käse», Kommas zwischen Gerichten, als «frei» angezeigt. | Wie in der Datei, keine Zeitverschiebung, auch auf einem Gerät mit anderer Zeitzone. |
| M-09 | iPhone | Gerät in eine andere Zeitzone stellen (z. B. New York) und Termine ansehen. | Termine erscheinen umgerechnet (6:00 New York = 12:00 Zürich). |
| M-10 | iPhone | Woche mit Sommerzeitwechsel exportieren (siehe `out/<lauf>/wochentisch-sommerzeit.ics`). | So 28.3.2027 12:00 und 18:30 Ortszeit. |
| M-11 | iPhone, iPad | Mahlzeit in der App entfernen und erneut exportieren und importieren. | Alter Termin bleibt im Familienkalender (bekannt, U-12). Prüfen, ob der Hinweis in «Mehr» verstanden wird. |
| M-12 | iPhone | `foto-gelegt.jpg` am Bildschirm anzeigen und mit einem zweiten Gerät über «Scannen» → «Foto aufnehmen» abfotografieren. Ausserdem das echte, gedruckte Raster mit ausgeschnittenen Kärtchen ausprobieren. | Erkennung wie im Test (18 Kärtchen). |

## 7 Reibungspunkte (Input für den Designer)

Gemessen wurden Taps, Scrollen, Verdeckung, Grösse und Wartezeit an jedem Tap. Alle Ziele sind mindestens 44 px gross.

| ID | Wo | Beobachtung | Messwert |
|---|---|---|---|
| U-01 | Planen (A3) | Eine Woche mit 12 Mahlzeiten und 18 Einträgen braucht **60–61 Taps plus 18 Suchen**, im Schnitt 3,4 Taps pro Eintrag: «Hinzufügen», Suchfeld, Gericht, «Fertig». Im Auswahldialog geht es nicht zum nächsten Feld weiter, der Dialog wird pro Feld neu geöffnet. Teil A gesamt: 75–82 Taps. | `ergebnis.json` → `timings.planTaps` |
| U-02 | Drucken → Kärtchen | Die Meldung nach «Anzahl übernehmen» verdeckt «Drucken» 5–6 s lang (J-01). | 5,2–5,7 s |
| U-03 | ganze App im Safari-Tab | Der Installationshinweis überlagert Inhalt und erscheint wieder, sobald eine Meldung verschwindet (J-02). | iPhone: ein «Hinzufügen» verdeckt; iPad: «Drucken» |
| U-04 | Scannen → Prüfansicht | Die Meldung «KW 51 geleert · Rückgängig» aus der Woche steht noch über der Prüfansicht und verdeckt die erkannte Woche. Ein Tipp auf «Rückgängig» würde die geleerte Woche zurückholen, während man einen Scan prüft. Das ist verwirrend. | Screenshot `screenshot-2-iphone-pruefansicht.png` |
| U-05 | Prüfansicht | Bis «Übernehmen» muss der Nutzer scrollen: iPhone **1,8 Bildschirmhöhen** (1493 px bei 844 px), iPad 1,1. Bei einem fehlerfreien Scan gibt es keine Abkürzung. | `reviewScroll` |
| U-06 | Prüfansicht | «18 Kärtchen erkannt, davon 0 neu zu benennen»: Der Zusatz «davon 0 …» ist überflüssig. | Text |
| U-07 | Prüfansicht (iPhone) | Im Foto-Overlay überlappen sich die eingeblendeten Gerichtnamen («Omas Gemüse-G…», «Spaghetti Bol…»). Auf dem iPhone ist das kaum lesbar. Die Tabelle darunter ist klar. | Screenshot |
| U-08 | Drucken / Scannen | Beide Anleitungen öffnen sich beim ersten Besuch automatisch. «Anleitung Drucken»: 8 Schritte plus 4 freiwillige Tipps, etwa eine volle Bildschirmhöhe (834 px iPhone, 760 px iPad). Sie ist ausführlich und stört nicht, verzögert aber den ersten Druck. | 1 Tap |
| U-09 | Woche | Weit voraus gibt es keinen Datumssprung: Bis zur Woche des 28. März 2027 brauchte es **14–15×** «Nächste Woche». | C1 |
| U-10 | Auswahl → Wochenaktionen | Doppeltipp-Schutz: In einem frühen Lauf mit 220 ms Abstand zwischen den Taps wurde «Aktionen» direkt nach «Fertig» verworfen. Beide liegen oben rechts, innerhalb von 40 px. Das ist so gewollt (NFR-34), bei normalem Tempo (≥ 450 ms) aber unauffällig. | Beobachtung |
| U-11 | Mehr → Kalender | Die Einstellung «Kalendername» suggeriert, dass sie den Zielkalender bestimmt. Beim Import in den bestehenden Familienkalender wählt man den Kalender in Apple Kalender (siehe 5). Ein kurzer Hinweis wie «Beim Import wählst du den Kalender, z. B. euren Familienkalender» würde helfen. | Text |
| U-12 | Mehr → Kalender | «Geleerte Mahlzeiten bitte im Kalender von Hand löschen.» Im geteilten Kalender trifft das die ganze Familie. Der Hinweis erscheint nur in «Mehr», nicht beim Export oder beim Leeren. | Text |
| U-13 | Export | Nach dem Export meldet die App nur «Kalenderdatei erstellt: wochentisch-KW51-2026.ics». Auf iOS bleibt offen, wo die Datei liegt und wie sie in den Familienkalender kommt (siehe Recherche). | Text |
| U-14 | Positiv | Der Wochenbezug ist durchgehend richtig: «Anzahl übernehmen» und das Scan-Ziel schlagen jeweils die zuletzt angezeigte KW 51 vor, auch bei Freitag Abend. Die Erkennung dauerte 1,4–2,0 s. Das Ergebnis war identisch, ohne Nacharbeit. | – |

## 8 Dateien für den Auftraggeber

`tests/journey/out/fuer-auftraggeber/` (nicht eingecheckt, wird nach jedem Lauf von Hand neu befüllt):

| Datei | Inhalt |
|---|---|
| `wochentisch-digital.ics` | Export nach Teil A (iPhone, Montag Mittag, KW 51 · 14.–20. Dez. 2026, 12 Termine) |
| `wochentisch-scan.ics` | Export nach Scan (Teil B), inhaltlich identisch |
| `zusatz-wochentisch-freitag-abend.ics` | dieselbe Woche mit Wochenbeginn Freitag Abend (11.–18. Dez.) |
| `raster.pdf`, `kaertchen.pdf` | Druck-PDFs aus der App (A4 quer bzw. hoch, 18 Kärtchen) |
| `foto-gelegt.jpg` | daraus erzeugtes Foto (12 MP, 22° geneigt) |
| `video-iphone-montag.mp4`, `video-ipad-freitag-abend.mp4` | Playwright-Aufnahmen der ganzen Journey |
| `screenshot-1` … `screenshot-4` | Woche geplant (iPhone), Prüfansicht (iPhone), Kärtchen mit verdeckter Schaltfläche «Drucken» (iPad), Woche nach Scan (iPad, Freitag Abend) |

## 9 Durchlauf Iteration 3

Stand: 8. Dez. 2026 · Code: `main`, Commit `c2c41fc`. Darin enthalten: Iteration 3 `8003189`, Doku `028f005`, Anforderungen 1.3 `68a7e29` und `c97d272` («Name in der Datei»). Grundlage: E-D40 … E-D48, `docs/design.md` § 12, `docs/usability-review.md`. Die PL hat die Verhaltensänderungen als gewollt bestätigt.

### 9.1 Anpassung der Journey

Die Journey bedient die App jetzt mit ihren **Vorgaben**, so wie ein neuer Nutzer. Es werden keine UI-Merker gesetzt wie in den Helfern der Flows (E-D40).

- **iPhone plant in der «Übersicht».** Felder sind Knöpfe «Hinzufügen: …» bzw. «… bearbeiten». Gelesen wird die Übersicht über die Beschreibung der Felder und zusätzlich der gespeicherte Stand. Die Halbtage bei Freitag Abend sind keine Felder.
- **Auswahl:** Die Suche hat beim Öffnen und nach jeder Auswahl den Fokus. Es gibt keinen Tap mehr ins Suchfeld; geprüft wird das bei allen 18 bzw. 21 Suchen.
- **Kalender:** Der Export startet über den sichtbaren Knopf «In Kalender exportieren» (iPhone unter der Übersicht, iPad «In Kalender» im Kopf). Danach öffnet sich der Dialog «In den Familienkalender»; geprüft werden Woche, «12 Termine», «Alle hinzufügen» und «Familienkalender», dann folgt «Kalenderdatei teilen» und der Download. Beim zweiten Export setzt die Journey «Nicht mehr anzeigen». Der dritte Export (Sommerzeit-Woche) muss deshalb direkt herunterladen.
- **Weit voraus:** Titel antippen → «Woche wählen» → Datum → «Zur Woche» (statt 14–15× «Nächste Woche»).
- **Prüfansicht iPhone:** «Übernehmen» muss ohne Scrollen sichtbar sein (feste Leiste).
- Neu: `tests/journey/explorativ-it3.mjs` prüft die Neuerungen explorativ auf 4 Geräten (9.4).
- `tests/qa/nachtest-it2.mjs`: Die 2 Prüfungen (V1, V3) verlangen jetzt «4 Kärtchen erkannt» **ohne** «davon …/neu zu benennen» (E-D48). Den Fall > 0 prüft weiterhin `flows-b.mjs` Schritt 3 («11 Kärtchen erkannt, davon 2 neu zu benennen»).

### 9.2 Ergebnis Journey

| Lauf | Prüfungen | Taps gesamt (A/B/C) | Planen (18 Einträge) | Erkennung |
|---|---|---|---|---|
| iPhone Montag | 76/76 | 89 (57/19/13), vorher 122 (76/18/28) | **42** (vorher 61) | 1,4 s |
| iPhone Freitag Abend | 78/78 | 95 (63/19/13), vorher 129 | **42** (vorher 61) | 1,4 s |
| iPad quer Montag | 75/75 | 89 (57/19/13), vorher 122 | **42** (vorher 60) | 1,9 s |
| iPad quer Freitag Abend | 77/77 | 95 (63/19/13), vorher 129 | **42** (vorher 60) | 1,9 s |

- Fürs Planen braucht es **2,3 statt 3,4 Taps pro Eintrag**: 1× «Nächste Woche», je Feld «Hinzufügen» + «Fertig», je Gericht 1 Tap, dazu 18 Sucheingaben ohne Tap. Teil A wird damit um 25 % kürzer.
- Der Datumssprung zur Sommerzeit-Woche braucht 3 Taps statt 14–15.
- Teil B (Papier) bleibt identisch zu Teil A, die iCal-Dateien bleiben inhaltlich identisch. Die iCal-Prüfung ist ohne Fehler, auch über den Sommerzeitwechsel.
- Keine Konsolenfehler, keine fremden Requests.

### 9.3 Nachtest J-01, J-02 und Reibungspunkte

| ID | Status | Befund |
|---|---|---|
| J-01 | **behoben** | Die Meldung steht über der Druckleiste, «Drucken» ist sofort tippbar. Geprüft in allen 4 Journey-Läufen (keine verdeckten Taps in B2) und explorativ auf 390/375/iPad quer/iPad hoch. |
| J-02 | **behoben** | Der Installationshinweis steht im Seitenfluss. Nach dem Scrollen verdeckt er auf keinem der 4 Geräte ein Bedienelement; Meldungen überlappen ihn nicht. |
| U-01 | verbessert | 42 statt 61 Taps (9.2). |
| U-04 | behoben | Ein Wechsel des Bereichs schliesst die offene Meldung. In der Prüfansicht steht keine «… geleert»-Meldung mehr. |
| U-05 | iPhone behoben, iPad offen | iPhone: feste Leiste mit «Ziel» und «Übernehmen». iPad: «Übernehmen» liegt weiterhin 1,1 (quer) bzw. 1,6 (hoch) Bildschirmhöhen tief; das ist laut § 12.6 bewusst unverändert. |
| U-06 | behoben | Die Prüfansicht zeigt «18 Kärtchen erkannt» ohne «davon 0 …». |
| U-07 | behoben | Das Vorschaubild zeigt nur das Foto, «Foto ansehen» öffnet den Vollbild-Dialog. Doppeltipp zoomt dort im Chrome-Test auf etwa 2×. |
| U-08 | offen (akzeptiert) | «Anleitung Drucken» öffnet sich unverändert automatisch, etwa eine Bildschirmhöhe Text. |
| U-09 | behoben | «Woche wählen» über den Titel, 3 Taps. |
| U-10 | geändert | E-D41: Ein Doppeltipp auf dieselbe Zeile fügt einmal hinzu, getrennte Tipps mehrfach. Explorativ auf 4 Geräten bestätigt, die Auswahl bzw. das Popover bleibt offen. |
| U-11 | behoben | Das Feld heisst «Name in der Datei (optional)», mit Hilfetext zum Familienkalender. |
| U-12 | teilweise | Der Dialog «In den Familienkalender» weist darauf hin, vor einem erneuten Import die alten Termine zu löschen. Gelöschte Mahlzeiten bleiben weiterhin im Kalender, da die Datei keine Absage enthält. |
| U-13 | behoben | Die Meldung nach dem Teilen nennt den Familienkalender, der Dialog erklärt den Weg auf iOS. |

### 9.4 Explorative Prüfung der Neuerungen

Mit `node tests/journey/explorativ-it3.mjs` auf iPhone 390×844, iPhone SE 375×667, iPad quer 1180×820 und iPad hoch 820×1180. Gewischt wird mit **echten Touch-Gesten** (CDP `Input.dispatchTouchEvent`), nicht mit synthetischen PointerEvents. Ergebnis: iPhone 50/51, SE 50/52, iPad quer 40/40, iPad hoch 41/41. Die Abweichungen stehen in 9.5.

In Ordnung waren:

- **Suche** ohne Umlaute und Gross-/Kleinschreibung: «alpler», «aelpler», «ÄLPL» → Älplermagronen; «rueb», «rüebli» → Rüebli; «muesli» → Birchermüesli; «kase» → Brot & Käse. Rang «sal»: Salzkartoffeln vor Gemischter Salat. Die Filter-Pillen sind beim Tippen ausgeblendet. «Enter» bei genau einem Treffer fügt hinzu; danach ist die Suche leer und hat den Fokus.
- **Vorschläge:** In der Folgewoche zeigt «Montag Mittag» die Einträge Omelette und Pizza mit «letzten Mo Mittag».
- **Auswahl:** «Pizza entfernen» im Feld wirkt. SE 375×667 mit angenommener iOS-Tastatur von 260 px: genau 4 Trefferzeilen ganz sichtbar (Grenzwert erreicht).
- **Grabber:** Wischen um 30 px (langsam) schliesst nicht, um 150 px schliesst es. Das iPad zeigt ein Popover (≤ 340 px).
- **Woche wählen:** 1.1.2027 → «KW 53 · 28. Dez.–3. Jan. 2027», «Heute» führt zurück.
- **Kalender-Dialog:** Alle Texte da, Download mit Dateinamen, die Meldung nennt den Familienkalender.
- **Meldungen** liegen über der Tab-Leiste und nicht über dem Installationshinweis; ein Wechsel des Bereichs schliesst sie.
- **Prüfansicht iPhone:** «Übernehmen» in der festen Leiste, Ziel-Zeile, «Ändern» → «Ziel-Woche» mit Ersetzen/Ergänzen, «Foto ansehen» mit Doppeltipp-Zoom.
- Kein horizontales Scrollen.

### 9.5 Neue Fehler und Reibungspunkte

| ID | Schwere | Geräte | Befund | Repro / Vorschlag |
|---|---|---|---|---|
| **J-03** | mittel | iPhone 390, 375 | **Wischen auf der Übersicht wechselt die Woche nicht.** Bei einer echten Touch-Geste übernimmt der Browser das Schwenken und sendet `pointercancel`; `pointerup` kommt nie an (`.ov-wrap` hat `touch-action: auto`). Ereignisse im Test: `pointerdown, pointercancel`. Der E2E-Test F15 schickt synthetische PointerEvents und bemerkt das nicht. Auf iOS Safari ist dasselbe Verhalten zu erwarten (Pointer-Events-Spezifikation); das muss am Gerät bestätigt werden. Die Pfeile funktionieren weiterhin. | Übersicht → waagrecht über die Tabelle wischen. Vorschlag: `.ov-wrap { touch-action: pan-y; }` und F15 mit echten Touch-Gesten (CDP) prüfen. |
| **J-04** | niedrig | iPhone SE 375×667 | Im Sheet «In den Familienkalender» liegt «Kalenderdatei teilen» unterhalb des Bildschirms (Unterkante 715 px bei 667 px). Man muss im Sheet scrollen, um die Hauptaktion zu finden. | Woche mit Gericht → «In Kalender exportieren». Vorschlag: Knopf fest am unteren Rand des Sheets. |
| U-15 | niedrig | iPhone | Die Meldung «Kalenderdatei erstellt …» liegt über dem Knopf «In Kalender exportieren» unter der Übersicht, bis sie verschwindet. Die Woche hat keine Aktionsleiste, die Meldung wird darum nicht angehoben. In der Journey gab es einmal 0,3 s Wartezeit. | Export → sofort in eine andere Woche springen → erneut exportieren. |
| U-16 | niedrig | iPhone mit Installationshinweis | Prüfansicht: Zwischen der festen Leiste und dem Installationshinweis bleibt ein Streifen, in dem die Tabelle durchscheint. Leiste, Hinweis und Tab-Leiste belegen zusammen etwa 40 % der Höhe. | `fuer-auftraggeber/screenshot-3-iphone-pruefansicht.png` |
| U-17 | niedrig | iPhone | In der Leiste der Prüfansicht steht «Ziel: KW 51 · **diese Woche** · ersetzen», obwohl KW 51 die *nächste* Woche ist (heute KW 50). Gemeint ist «die angezeigte Woche». | Nächste Woche anzeigen → Scannen. Vorschlag: «Ziel: KW 51 · 14.–20. Dez. · ersetzen». |
| U-18 | niedrig | iPad hoch («Tage») | Es gibt keinen eigenen Knopf «In Kalender exportieren» (nur im iPad-Raster und in der iPhone-Übersicht); der Export geht nur über «Aktionen». | – |

Zusätzlich am echten Gerät zu prüfen (zur Liste in Kapitel 6):

- **M-13:** Wischen auf der Übersicht in Safari und als Home-Bildschirm-App (J-03).
- **M-14:** Doppeltipp-Zoom im Dialog «Foto». iOS löst `dblclick` bei Touch nicht in jedem Fall aus.
- **M-15:** Grabber-Wischen mit dem Finger.
- **M-16:** Erscheint im Teilen-Menü der Eintrag «Kalender», wie der Dialog es beschreibt (siehe M-01)?

### 9.6 Läufe

| Lauf | Ergebnis |
|---|---|
| `node tests/run-all.mjs` | grün: Unit 115/115, Unit New York 25/25, E2E 105/105 |
| `node tests/run-all.mjs --qa` | grün: flows-a/b/c und explorativ, 3695 Prüfungen, 0 Fehler (hell und dunkel) |
| `node tests/qa/nachtest-it2.mjs` | grün: 915/915 |
| `node tests/run-all.mjs --journey` | grün: 4/4 Läufe, 306/306 Prüfungen |
| `node tests/journey/explorativ-it3.mjs` | 3 Abweichungen: J-03 (×2), J-04. Läuft nicht in `run-all` und ist darum nicht Teil der Freigabe-Läufe. |

Die Dateien für den Auftraggeber in `tests/journey/out/fuer-auftraggeber/` sind neu erzeugt, mit der neuen Bedienung:

- Videos: `video-iphone-montag.mp4`, `video-ipad-freitag-abend.mp4`
- Screenshots: `screenshot-1-iphone-uebersicht-geplant.png`, `screenshot-2-iphone-in-den-familienkalender.png`, `screenshot-3-iphone-pruefansicht.png`, `screenshot-4-ipad-auswahl-popover.png`
- Wie bisher: `.ics`-Dateien (inhaltlich identisch), PDFs und Foto

### 9.7 Freigabe-Empfehlung

**Ja: Der Push auf `main` wird empfohlen.** Alle vier Testläufe sind grün, J-01 und J-02 sind behoben, das Planen braucht 31 % weniger Taps, und Papier- und Digitalweg liefern weiterhin dieselbe Woche und dieselbe Kalenderdatei.

J-03 blockiert nicht, weil Wischen eine Zusatzbedienung ist und die Pfeile funktionieren. Es sollte aber in der nächsten Iteration behoben werden, zusammen mit einem F15-Test mit echten Touch-Gesten. J-04 und U-15 … U-18 gehören ins Backlog. Für den Familienkalender bleibt die Geräteprüfung (Kapitel 6, M-01 … M-16) Teil der Abnahme.

## 10 Freigabetest Iteration 4

Stand: 8. Dez. 2026 · Code: `main`, Commit `c95c402` (Iteration 4: F17 visuelle Hilfen, Einkauf, Erklärblatt, Feinschliff E-D52 … E-D56). Der Arbeitsbaum war beim Test sauber. Eigene Schritte, unabhängig von F17-E2E: `tests/journey/freigabe-it4.mjs`. Die Ausgabe (Screenshots, PDFs, Fotos, `ergebnis.json`) liegt in `tests/journey/out/freigabe-it4/`.

### 10.1 Ergebnis

| Prüfung | Ergebnis |
|---|---|
| `node tests/run-all.mjs` | grün: Unit 119/119, Unit New York 26/26, E2E 118/118 |
| `node tests/run-all.mjs --qa` | grün: flows-a/b/c und explorativ, 2780 Prüfungen, 0 Fehler (hell und dunkel) |
| `node tests/qa/nachtest-it2.mjs` | grün: 915/915 |
| `node tests/run-all.mjs --journey` | grün: 4/4 Läufe (306/306) |
| F17 eigene Schritte, 8 Kombinationen (iPhone 390, iPhone 375, iPad quer, iPad hoch × hell/dunkel) | **alles in Ordnung ausser J-05**, je 2 Fehler pro Kombination |
| Druck, Erklärblatt, Gegenprobe Erkennung, B-06 | 26/26 |

### 10.2 F17 im Einzelnen

Die Uhr stand auf Mi 9.12.2026 10:00, der Wochenbeginn wurde über die UI auf Freitag Abend gestellt. Alle Screenshots habe ich als Kontaktbogen pro Gerät angesehen, hell und dunkel.

- **Wochengrenze:**
  - iPhone «Übersicht»: «KW 49 / Vorwoche» schraffiert, Start-Marke, Schnitt.
  - «Tage»: zwei Schnittzeilen «Wochenwechsel · ab hier KW 50/51».
  - iPad quer: Ende-Feld «Ende · 11. Dez. – nächster Freitag · letzte Mahlzeit», Balken «Wochenwechsel», Start umrandet, Hinweis einzeilig, kein Scrollen.
  - iPad hoch: Freitag 11. Dez. mit «Abend gehört zu KW 51 · KW 51 planen».
  - Im Dunkelmodus sind Schraffur, Schnittlinie, Marken und Hinweisband gut sichtbar. Ich habe keine Kontrast- oder Überlappungsfehler gesehen. Kein horizontales Scrollen.
- **KW-Knöpfe** (echte Touch-Tipps):
  - iPhone: «Abend gehört zur nächsten Woche (KW 51) – KW 51 öffnen» ist frei und ≥ 44 px und führt zu «KW 51 · 11.–18. Dez. 2026».
  - iPad: «KW 51 planen» führt zu KW 51, dort steht kein Hinweis mehr.
- **Wischen mit echter Touch-Geste** (CDP, iPhone 390/375): links → KW 51, rechts → KW 50. **J-03 ist behoben.**
- **Einkaufshinweis:**
  - 9.12.: «Einkauf Fr Nachmittag (in 2 Tagen)», auf dem iPad «…, in 2 Tagen».
  - 12.12. 10:00: Die aktuelle Woche ist KW 51, es erscheint **kein Hinweis** (Einkauf für KW 52 erst Fr 18.12.).
- **Einstellung Einkauf:** «Mehr» → «Einkauf für die nächste Woche» → «Anderer Tag …» → Donnerstag → Abend → «Fertig». Ergebnis: «Einkauf: Do Abend» und in der Woche «Einkauf Do Abend (morgen)». Der Ablauf funktioniert, aber nur mit Tipp auf das Eingabeelement selbst; ein Tipp auf die Beschriftung wählt nichts (J-05).
- **Druck Raster Fr Abend** (PDF angesehen):
  - 1 Seite, A4 quer.
  - Ende-Feld Freitag Mittag getönt (rgb 235,235,235) mit «Ende · nächster Freitag».
  - Balken mit «Wochenwechsel», Start dick umrandet mit «Start · Freitag Abend».
  - Kopfzeile «Einkauf für die nächste Woche: Freitag Nachmittag», «So lesen: …» einzeilig.
- **Erklärblatt** (PDF angesehen): 1 Seite, A4 hoch, «So liest du unseren Wochenplan». Enthält das Schema 1 → 14 mit Pfeilen, «Welcher Freitag ist welcher?», Kärtchen-Regeln und den Einkaufstag. Klar und gut lesbar.
- **Wochenbeginn Montag Mittag unverändert** (alle 8 Kombinationen):
  - Woche ohne Hinweis und ohne Schnitt.
  - «Mehr» ohne Zeile «Einkauf».
  - Drucken ohne Knopf «Erklärblatt drucken (A4 hoch)».

### 10.3 Prüfansicht B-06 und Erkennungs-Gegenprobe

- **B-06:** Im Dialog «Foto» auf dem iPhone meldet ein echter Tipp auf ein Kärtchen «Nr. 24: Rüebli». Die tippbare Fläche pro Kärtchen ist ein Kreis von 31–50 px Durchmesser (gemessen mit `scan-fr-abend.jpg`, 390 px breit), also knapp an 44 px.
- **Gegenprobe:** 3 eigene Fotos aus den **echten PDFs** dieser Version, erzeugt mit `foto.py` (neu: Graustufen und Unschärfe). Jedes Foto: 12 Kärtchen, davon **3 im getönten Ende-Feld** Freitag Mittag, der Rest verteilt. Alle drei: 12/12 Kärtchen im richtigen Feld, die 3 im Ende-Feld richtig dem 11. Dez. zugeordnet, keine Falschlesung.

| Foto | Neigung / Drehung | Farbe | Unschärfe σ | Ergebnis |
|---|---|---|---|---|
| `gegenprobe-1-farbe-22grad.jpg` | 22° / 8° | Farbe | 1,3 | 12/12 |
| `gegenprobe-2-schraeg-28grad.jpg` | 28° / −25° | Farbe | 1,6 | 12/12 |
| `gegenprobe-3-graustufen.jpg` | 20° / 3° | Graustufen | 1,4 | 12/12 |

### 10.4 Fehler und Reibungspunkte

| ID | Schwere | Geräte | Befund | Repro / Vorschlag |
|---|---|---|---|---|
| **J-05** | **hoch** | alle (Chrome mit Touch-Emulation; auf iOS **am Gerät prüfen**) | **Ein Tipp auf die Beschriftung einer Auswahlzeile wählt die Option nicht.** Betroffen sind alle Zeilen, deren Eingabeelement unsichtbar (1 px) am Rand liegt: «Wochenbeginn» Wochentag (z. B. «Freitag»), «Einkauf» («Anderer Tag …», «Keine Erinnerung»), «Einkaufstag» und Kategorie in «Neues Gericht» (z. B. «Beilage»). Segment-Schalter (Mittag/Abend, Übersicht/Tage, Wochenraster/Kärtchen) sind nicht betroffen. Ursache: Das Label leitet den Tipp als zweiten Klick an das `input` weiter. Der Doppeltipp-Schutz (`js/ui/tapguard.js`) sieht ein *anderes* Bedienelement innerhalb von 40 px und 300 ms mit `pointerType` «touch» und verwirft diesen Klick. Ereignisse: `click` (Label), `click` mit `defaultPrevented` (input). Mit der Maus funktioniert es, darum melden E2E- und QA-Tests (`click()`) nichts. Wahrscheinlich besteht der Fehler seit Iteration 2 (Doppeltipp-Schutz). Ob WebKit den weitergeleiteten Klick gleich auszeichnet, ist offen. Falls ja, kann der Auftraggeber morgen auf dem iPhone den Wochenbeginn nicht über den Tagesnamen umstellen. | Mehr → Wochenbeginn → auf den Text «Freitag» tippen → bleibt Montag. Vorschlag: In `controlSignature` ein Label auf sein Steuerelement abbilden (`label.control`), oder weitergeleitete Label-Klicks (Ziel ist das `control` des vorigen Labels) nie verwerfen. Dazu ein Test mit echtem Touch-Tipp auf die Beschriftung (`page.touchscreen.tap` auf den Text, nicht `click()`). |
| U-19 | niedrig | iPhone 390/375 | Mit Planungshinweis («KW 51 noch nicht geplant», 3 Zeilen) und Installationshinweis passt die Übersicht nicht mehr ganz auf den Bildschirm. Do und das Ende-Feld Fr 11. Dez. liegen unter dem Installationshinweis (hell und dunkel). | `out/freigabe-it4/V1-light-woche-fr-abend.png` |
| U-20 | niedrig | iPhone | «Mehr» → «Einkauf für die nächste Woche» öffnet das Sheet «Wochenbeginn» oben. Der Abschnitt «Einkauf» beginnt erst unten am Bildschirm, man muss scrollen. | Vorschlag: Sheet beim Einkauf-Abschnitt öffnen. |
| U-21 | sehr niedrig | Druck | Das Beispielkärtchen auf dem Erklärblatt zeigt «Spaghetti Bolognese · Nr. 4». Das Beispielgericht hat in den Daten eine andere Nummer. Das ist ein Muster und ohne Wirkung auf die Erkennung, nur zur Kenntnis. | – |

### 10.5 Freigabe-Empfehlung

**Nein, für den Gerätetest morgen nicht ohne Weiteres.** Alle automatischen Läufe sind grün, F17 funktioniert hell und dunkel auf allen vier Grössen, J-03 ist behoben und die Erkennung mit getöntem Ende-Feld besteht die Gegenprobe. **J-05 trifft aber genau die Einstellungen, die der Auftraggeber morgen ausprobiert** (Wochenbeginn Freitag, Einkaufstag, Kategorie).

Zwei Wege:

1. Der Entwickler behebt J-05 vor dem Termin. Die Änderung ist klein und betrifft nur `tapguard.js`. Danach genügt ein kurzer Nachtest (`freigabe-it4.mjs`, etwa 5 min). **Dann Freigabe ja.**
2. Der Auftraggeber prüft auf dem iPhone zuerst M-17: «Mehr → Wochenbeginn → auf den Text ‹Freitag› tippen». Wählt das korrekt, betrifft J-05 nur Chrome bzw. Android und blockiert die Freigabe nicht.

Zusätzlich am Gerät zu prüfen:

- **M-17:** J-05, Tipp auf Beschriftungen in «Wochenbeginn», «Einkauf» und «Neues Gericht».
- **M-18:** Druck Raster Fr Abend auf echtem Drucker: Ist die Tönung sichtbar und der «Wochenwechsel»-Text lesbar? Danach scannen.
- **M-19:** B-06: Ist ein Kärtchen im Foto-Vollbild mit dem Finger sicher zu treffen?
- **M-20 (ergänzt: Entwicklung, E-D58/E-D63):** iPhone/iPad: Raster drucken – Fusszeile aktiv, alle vier Ecken-Codes vollständig auf dem Blatt? Wird die Seite verkleinert (100-mm-Linie messen)?
- **M-21 (ergänzt: Entwicklung, E-D64):** Edge und Chrome unter Windows: Raster, Kärtchen, Erklärblatt drucken – öffnet sich der Druckdialog ohne Absturz, Vorschau 1 Seite, nur die Druckseite (keine App-Oberfläche)? Danach «Probleme beim Ausdruck?» → «Druckseite in neuem Tab öffnen» → Strg+P.
