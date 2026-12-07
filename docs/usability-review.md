# Usability-Review iPhone und iPad

Status: 1.0 · 8.12.2026 · Rolle: Design (UX/UI) · Backlog B-18 · Grundlage: App-Stand `61534ff`, `docs/anforderungen.md` 1.2, `docs/design.md` 1.1, `docs/testbericht.md` (B-01 … B-17), `docs/entscheide-entwicklung.md`

Auftrag: Die Bedienung für iPhone und iPad optimieren. Der typische Ablauf ist: Woche planen (digital) **oder** Raster drucken → Kärtchen legen → Foto → scannen. Danach iCal exportieren und in den **bestehenden geteilten Apple-Familienkalender** importieren. Bald liegen 60–100 Gerichte in der Auswahl (B-19).

Bilder in `docs/design/`:

| Datei | Inhalt |
|---|---|
| `ux-ist-zustand.jpg` | Ist-Zustand, Kacheln **S1–S12** (unten in den Befunden zitiert) |
| `ux-woche-iphone.png` | Vorschlag: Wochen-Übersicht iPhone (UX-01, UX-02, UX-14) |
| `ux-auswahl-iphone.png` | Vorschlag: Gericht-Auswahl mit Tastatur und mit Vorschlägen (UX-03 … UX-07) |
| `ux-woche-ipad.png` | Vorschlag: iPad quer, Auswahl als Popover, keine Trennung kurzer Wörter (UX-08, UX-09, UX-12) |
| `ux-kalender-iphone.png` | Vorschlag: Weg in den Familienkalender (UX-10, UX-11) |
| `ux-scannen-iphone.png` | Vorschlag: Prüfansicht iPhone mit fester Aktionsleiste (UX-13, UX-15) |

---

## 1 Vorgehen

- **Geräte:** iPhone 390×844 (dSF 3, `isMobile`, `hasTouch`, iOS-UA), iPhone klein 375×667, iPad quer 1180×820, iPad hoch 820×1180 (iPad-UA «Macintosh» + `maxTouchPoints`), jeweils hell; iPhone 390 und iPad quer zusätzlich dunkel. Playwright mit Chrome, Uhr fest auf Mi 9.12.2026 10:00 (wie E2E).
- **Daten:** 36 Beispielgerichte + 70 weitere realistische Gerichte = **106 Gerichte** (56 Hauptgerichte), Woche leer. Die Bedienung lief nur über Rolle + Namen wie in den Flows.
- **Aufgaben:** A «Mittwoch Abend: Pizza» · A2 ein Gericht ohne Suche finden · B 10 Mahlzeiten planen (14 Gerichte) · C neues Gericht aus der Auswahl · D Ziehen im iPad-Raster · E Woche kopieren · F iCal-Export · G Als Vorlage speichern · H Drucken Raster und Kärtchen mit «Anzahl aus Woche» · I Scannen mit `tests/fixtures/scan-schraeg.jpg` bis «Übernehmen» · J Daten exportieren.
- **Gezählt:** Taps in der App, Scrolls (Bildschirmhöhen, die man wischen muss), getippte Zeichen. Schritte in iOS (Fotoauswahl, Teilen-Menü, Kalender) sind getrennt geschätzt.
- **Grenzen:** Chrome statt Safari. Bildschirmtastatur, Teilen-Menü, Druckdialog, Kalender-Vorschau und Haptik gibt es in der Simulation nicht. Die Tastatur ist mit 291 pt (iPhone, Deutsch) eingerechnet. Dynamic Type wurde nicht neu gemessen (T-06 ist behoben). Die Aussagen zu iOS-Kalender stammen aus Quellen im Web (Kapitel 4) und **müssen auf dem Gerät bestätigt werden** (Gerätecheckliste, Testbericht Kapitel 6).

## 2 Messwerte

| Aufgabe | iPhone 390 | iPhone 375 | iPad quer | iPad hoch | Ziel nach Vorschlägen (iPhone) |
|---|---|---|---|---|---|
| A Mi Abend: Pizza (Suche) | 4 Taps, 3 Zeichen, 0 Scrolls (heute = Mi, Liste startet dort) | 4 Taps | 4 Taps | 4 Taps | **2 Taps** (Feld, Vorschlag «Pizza») + Wischen/«Fertig» = 3 |
| A2 Gericht ohne Suche (Spaghetti Carbonara) | 3 Taps, **6 Scrolls** (Liste 9,3 Fensterhöhen, Zeile 4,4 tief) | **8 Scrolls** (13 Fensterhöhen) | 7 Scrolls | 7 Scrolls | Vorschläge oder 2 Zeichen tippen |
| B 10 Mahlzeiten, 14 Gerichte | **62 Taps**, 56 Zeichen, 6 Scrolls | 62 Taps, 7 Scrolls | 62 Taps, 0 Scrolls | 62 Taps, 3 Scrolls | **≈ 34 Taps**, 0 Scrolls (Übersicht, Fokus in Suche, Suche leert sich) |
| C neues Gericht aus Auswahl | 5 Taps, 13 Zeichen | 5 | 5 | 5 | 4 (Fokus in Suche) |
| D Ziehen im Raster | – | – | 1 Geste, funktioniert | 1 Geste | unverändert |
| E Woche kopieren | 3 Taps | 3 | 3 | 3 | unverändert |
| F iCal-Export | 2 Taps in der App + 3–5 in iOS, **kein Hinweis zum Familienkalender** | 2 | 2 | 2 | 1–2 Taps (Knopf in der Woche) + Anleitung |
| G Als Vorlage speichern | 3 Taps | 3 | 3 | 3 | unverändert |
| H Raster drucken | 2 Taps + iOS-Druckdialog | 2 | 2 | 2 | unverändert |
| H2 Kärtchen «Anzahl aus Woche» | 3 Taps | 3 | 3 | 3 | unverändert |
| I Scannen bis «Übernehmen» | 4 Taps + Fotoauswahl (1–2) | 4 | 4 | 4 | unverändert, aber ohne Scrollen bis «Übernehmen» |
| J Daten exportieren | 2 Taps | 2 Taps, **1 Scroll** | 2 | 2 | 2 (Abschnitt «Daten» nach oben) |

Weitere Messungen:
- **Woche iPhone, Beispielwoche geplant:** 3298 px Inhalt = **4,7 Bildschirmhöhen** (390×844) bzw. **6,2** (375×667); eine Tageskarte ist 402–460 px hoch. iPad hoch: 2,0 Bildschirmhöhen. iPad quer: 1,0 (ganze Woche ohne Scrollen, US-01 AK5 erfüllt).
- **Touch-Ziele:** In der Woche kein Bedienelement unter 44 × 44 px (alle Geräte).
- **Auswahl mit Tastatur** (iPhone 375×667): Kopf, Datum, Suchfeld und Filter-Pillen belegen ≈ 260 px, die Tastatur 291 px → für Treffer bleiben **≈ 100 px = knapp 2 Zeilen**.
- **Tab-Leiste:** 61 px + Safe Area (iPhone), 57 px (iPad), aktive Seite mit Fläche und fett – gut.

## 3 Befunde

Schweregrad: **4** kritisch (Aufgabe scheitert oder führt zu falschen Daten), **3** erheblich (deutlich langsamer, häufig), **2** mittel (stört, Umweg vorhanden), **1** gering (kosmetisch, selten).
Heuristiken nach Nielsen (H1 Sichtbarkeit des Systemstatus … H10 Hilfe) und iOS Human Interface Guidelines (HIG).

| ID | Grad | Gerät | Befund | Bild | Begründung |
|---|---|---|---|---|---|
| UX-01 | 3 | iPhone (beide) | **Kein Wochenüberblick.** 14 Felder brauchen 4,7 (390) bzw. 6,2 (375) Bildschirmhöhen. «Was gibt es am Donnerstag?» heisst scrollen. Kinder können nicht «mitschauen», und Lücken in der Woche sieht man nicht. | S1, S2 | H6 Wiedererkennen statt Erinnern, H8 minimalistisches Design. Der Papierplan zeigt die Woche auf einen Blick, die App auf dem iPhone nicht. Das ist der häufigste Screen. |
| UX-02 | 2 | iPhone, iPad hoch | **Bedienelemente überall:** Jeder Eintrag hat ↑, ↓ und × (3 Ziele à 44 px), jedes Feld «+ Hinzufügen». Das ist visuelles Rauschen, und Ändern der Reihenfolge ist selten. Ein × liegt neben dem nächsten Chip; Kinder treffen leicht «entfernen». | S2, S11 | H8. HIG: Sekundäre Aktionen gehören in Bearbeiten-Zustände oder Kontextmenüs, nicht dauerhaft an jede Zeile. |
| UX-03 | 3 | alle | **Suchfeld hat beim Öffnen der Auswahl keinen Fokus** (Fokus auf dem Titel). Jedes Feld kostet einen Tap mehr. Nach Antippen eines Treffers **bleibt der Suchtext stehen**; für das zweite Gericht muss man erst «Suche löschen» tippen. Aufgabe B: 62 Taps für 14 Gerichte. | S3 | H7 Flexibilität und Effizienz. Die Fokusregel (design.md 9.3, «Fokus auf h2») ist für VoiceOver gedacht, bremst aber alle anderen. |
| UX-04 | 3 | alle | **Keine Vorschläge (zuletzt/häufig) bei 100 Gerichten.** Ohne Tippen ist die Liste 9–13 Fensterhöhen lang; ein Gericht in der Mitte der Hauptgerichte liegt 4–6 Fensterhöhen tief. Familien planen zu 70–80 % aus denselben 15–20 Gerichten. | S3, S4 | H6, H7. Die Historie ist schon in `meals` gespeichert, ein neues Datenfeld braucht es nicht. |
| UX-05 | 2 | alle | **Suche ist nicht akzentfrei:** «alpler» findet «Älplermagronen» nicht, «rosti» findet «Rösti» nicht, «gemuse» findet nichts. Treffer sind nur alphabetisch sortiert; Treffer am Wortanfang stehen nicht vorne. | – | H5 Fehler vermeiden. Kinder und Eltern tippen auf dem iPhone ohne Umlaute (langes Drücken nötig). |
| UX-06 | 2 | iPhone | **Sheet ohne Grabber und ohne Wischen zum Schliessen.** «Fertig» liegt oben rechts (y ≈ 20) und ist einhändig auf 6,1″ schlecht erreichbar. | S3 | HIG Sheets: Grabber und Wischen nach unten sind erwartete Standards. Daumenzone. |
| UX-07 | 2 | iPhone 375 | **Mit Tastatur fast keine Treffer sichtbar** (≈ 2 Zeilen), weil die Filter-Pillen und die Zeile «Feld ist noch leer» auch beim Tippen stehen bleiben. | S4 | H8. Beim Tippen braucht niemand Kategorie-Filter. |
| UX-08 | 2 | iPad quer/hoch | **Auswahl als zentrierter, modaler Dialog** mit abgedunkeltem Raster. Den Nachbartag und die Woche sieht man beim Auswählen nicht mehr. | S10 | HIG iPad: Popover am auslösenden Element erhält den Kontext. Beim Planen schaut man «was gab es gestern?». |
| UX-09 | 2 | iPad quer | **Kurze Wörter werden getrennt:** «Hackbra-ten», «Restees-sen», «Kartoffel-stock», «Gemüse-curry» (B-12). Kinder lesen getrennte Wörter schlecht; das Raster wirkt unruhig. | S9 | Gleiche Regel wie auf den Kärtchen (E-D27): zuerst die Schrift verkleinern, dann trennen. |
| UX-10 | 3 | alle | **iCal-Export erklärt den Weg in den Familienkalender nicht.** Nach dem Teilen kommt nur der Toast «Kalenderdatei erstellt: …». Das Feld «Kalendername: Wochentisch» (Mehr) lässt vermuten, es entstehe ein eigener Kalender «Wochentisch». Bei Apple Kalender wählt man den Ziel-Kalender selbst beim Hinzufügen (Kapitel 4); wer das nicht weiss, landet im Standardkalender (oft privat, nicht geteilt). | S5, S8 | H10 Hilfe, H2 Übereinstimmung mit der realen Welt. Ziel des Auftraggebers ist ausdrücklich der geteilte Familienkalender. |
| UX-11 | 3 | alle (iOS) | **Erneuter Export derselben Woche:** US-27 AK6 geht davon aus, dass gleiche UIDs den Termin ersetzen. Für den Datei-Import in Apple Kalender ist das nicht gesichert. Ein Entwickler berichtet, dass «Alle hinzufügen» bei einer geänderten Datei mit gleichen UIDs **nichts tut**. Andere Wege können Duplikate erzeugen. Der Text «Geleerte Mahlzeiten bitte im Kalender von Hand löschen» deckt nur einen Teil ab. | S8 | H1, H5. Familie ändert die Woche oft (Planänderung, Scan). Ohne ehrlichen Hinweis entstehen doppelte oder veraltete Termine im Familienkalender. **Auf dem Gerät prüfen** (Kapitel 4). |
| UX-12 | 2 | alle | **iCal-Export ist versteckt:** 2 Taps über «Wochenaktionen» (oben rechts). Nach dem Planen oder Scannen ist es aber die häufigste nächste Aktion. | S2 | H7. Häufige Aktion sichtbar machen (HIG: primäre Aktion in der Toolbar). |
| UX-13 | 2 | iPhone | **Prüfansicht:** Das Foto belegt ≈ 330 px; die Namen im Overlay sind ≈ 7 px gross und gekürzt («Spaghetti Bol…», B-02). Offene Kärtchen, Ziel-Woche und «Übernehmen» (138×44 px, unten rechts) folgen erst danach. Die Ziel-Woche ist weit unten. | S7 | H1 (was passiert mit welcher Woche?), Daumenzone. |
| UX-14 | 2 | iPhone | **Einhand-Bedienung:** Wochenwechsel, «Wochenaktionen» und «Fertig» liegen alle in der oberen Bildschirmhälfte. Unten liegt nur die Tab-Leiste. | S1 | HIG: Wichtige, häufige Aktionen im unteren Drittel. Swipe links/rechts für Wochenwechsel fehlt (optional, nicht einziger Weg). |
| UX-15 | 2 | alle | **Toasts bleiben beim Bereichswechsel stehen** und überdecken die Druckleiste («107 Kärtchen auf …», «Drucken») bzw. die Aktionsleiste der Prüfansicht. Sichtbar 10 s; ein Toast aus «Drucken» erscheint in «Scannen». | S6, S12 | H1: Meldung im falschen Kontext. Deckt die primäre Aktion zu. |
| UX-16 | 1 | iPhone 375 | **Mehr:** Die vier Kalenderfelder stehen zuerst; «Daten exportieren» braucht auf 375×667 einen Scroll. Die Hilfe zum Familienkalender fehlt (siehe UX-10). | S8 | Häufigkeit: Sicherung und Text-Export sind häufiger als Zeitänderungen. |
| UX-17 | 2 | alle | **Doppeltipp in der Auswahl fügt das Gericht zweimal ein** (B-14). Das ist zulässig (NFR-34), sichtbar ist es aber nur in der Textzeile «Im Feld: Pizza, Pizza». | S3 | H5. Kinder tippen doppelt; mit «Im Feld»-Chips (Vorschlag V-03) sieht man es und entfernt es mit einem Tap. |
| UX-18 | 1 | iPhone/iPad | **Keine Haptik:** `navigator.vibrate` gibt es in Safari iOS nicht; beim Langdruck zum Ziehen fehlt die Rückmeldung. Der Chip hebt sich sichtbar an, das reicht als Ersatz. | – | HIG Haptik; visueller Ersatz vorhanden. |
| UX-19 | 1 | iPad hoch | Liste mit Mittag/Abend nebeneinander ist gut lesbar. Sie braucht aber 2 Bildschirmhöhen, obwohl das Raster (7 Spalten à ≈ 105 px) auf 820 px Breite knapp passen würde. | S11 | Kein Handlungsbedarf in Phase 1; Übersicht wie iPhone (V-01) ist auch hier wählbar. |

Positiv (beibehalten): Tab-Leiste unten mit klarer Markierung; Safe Areas; alle Touch-Ziele ≥ 44 px; Dunkelmodus kontrastreich (S9); «Rückgängig» statt Nachfragen; das iPad-Raster entspricht dem Papier (S9); «Anzahl aus Woche» beim Kärtchen-Druck (3 Taps); Ziehen auf dem iPad funktioniert (1 Geste); Fehler beim Scannen mit Ecken-Skizze.

## 4 iCal und Apple Kalender: was iOS tut (Recherche)

Geprüfte Aussage: «iOS fragt beim Hinzufügen nach dem Kalender.»

- **Bestätigt, mit Einschränkung:** Öffnet man eine .ics-Datei mit mehreren Terminen in Safari, zeigt iOS eine Vorschau mit «Add All» (dt. vermutlich «Alle hinzufügen»). Danach lässt sich der gewünschte Kalender wählen. Das berichtet ein Entwickler im Apple Developer Forum (Thread 772082, «After clicking "Add All," I can select the desired calendar»). Für Mail und Dateien beschreibt addcal.co: in der Vorschau «Kalender» antippen und das Ziel wählen; Vorgabe ist Einstellungen → Kalender → Standardkalender.
- **Nicht immer gefragt:** Bei einzelnen Terminen steht die Kalenderwahl als Zeile in der Vorschau. Wer sie übersieht, landet im **Standardkalender**. Darum soll die Anleitung den Familienkalender ausdrücklich nennen. Tipp: Den Familienkalender in Einstellungen → Kalender → Standardkalender wählen.
- **Teilen-Menü unsicher:** Seit iOS 17 fehlen Apps im Teilen-Menü der Web Share API (WebKit-Bug 261498, offen). Ob «Kalender» beim Teilen einer .ics aus einer Web-App erscheint, ist nicht gesichert. Laut Apple-Community-Beiträgen (iOS 26.2) gibt es zudem aus der App «Dateien» teils keine Import-Möglichkeit. **Zuverlässig** ist das Öffnen als Mail-Anhang («Hinzufügen»). Die Anleitung braucht deshalb einen Ausweichweg.
- **Ersetzen bei gleicher UID nicht gesichert:** Im selben Forum-Thread tut «Add All» bei einer geänderten Datei mit gleichen UIDs (höhere `SEQUENCE`) **nichts**. Es gibt dort keine Antwort. Folge für die App: Beim erneuten Export auf Duplikate bzw. fehlende Änderungen hinweisen. RE: US-27 AK6 («damit der Kalender ersetzt statt verdoppelt») als Annahme kennzeichnen und auf dem Gerät prüfen.
- **`X-WR-CALNAME`** wird nur bei Abos (abonnierte Kalender) verwendet; beim Datei-Import bestimmt der gewählte Kalender den Ort. Der Kalendername in «Mehr» hat für den Familienkalender keine Wirkung.

Schritte bis zur Datei im Familienkalender (heute, iPhone): App 2 Taps (Wochenaktionen, In Kalender exportieren) → Teilen-Menü: «Kalender» (1, falls vorhanden; sonst «In Dateien sichern» + Dateien öffnen + Datei = 3–4) → Vorschau «Alle hinzufügen» (1) → Kalender «Familie» wählen (1–2) → «Fertig» (1). **Total 6–10 Taps**, davon ohne Anleitung 2–3 Stellen, an denen man falsch abbiegt.

**Gerätecheckliste (ergänzen, Testbericht Kapitel 6):** (a) Teilen-Menü aus Safari und aus der installierten Web-App: Erscheint «Kalender»? (b) Exakte deutsche Bezeichnungen in der Vorschau («Alle hinzufügen»?). (c) Wird nach «Alle hinzufügen» nach dem Kalender gefragt, und ist der geteilte Familienkalender wählbar? (d) Gleiche Woche zweimal exportieren: Duplikate, Ersetzen oder nichts? (e) Weg über Mail-Anhang.

Quellen: Apple Developer Forums, «Issue with iOS Safari Handling Updates in .ics Files» (https://developer.apple.com/forums/thread/772082); addcal.co, «How to add an ICS file to iPhone Apple Calendar» (https://addcal.co/blog/how-to-add-an-ics-file-to-iphone-apple-calendar); WebKit Bugzilla 261498 «Web Share API – Missing apps in the share sheet» (https://bugs.webkit.org/show_bug.cgi?id=261498); Apple Community (de) «.ics Datei in iCloud Kalender importieren» (https://communities.apple.com/de/thread/256219685); giga.de, iPhone-Kalender iCal-Import (https://www.giga.de/tech/iphone-kalender-voll-ausschoepfen-die-ical-import-funktion-die-kaum-jemand-kennt--01KT10AM9VFQGYR4G75EZ8S6JP).

## 5 Verbesserungsvorschläge (priorisiert)

### 5.1 Quick Wins (je ≤ ½ Tag, keine neuen Namen nötig)

| Nr. | Behebt | Änderung | Spezifikation |
|---|---|---|---|
| **V-01q** | UX-03 | **Fokus in die Suche** beim Öffnen der Gericht-Auswahl (aus der Woche, aus der Vorlage und bei «Nr. 200 zuordnen» in der Prüfansicht). | `openDialog({ focus: 'input[type=search]' })`. VoiceOver sagt beim Öffnen trotzdem den Dialognamen (Feld, `aria-labelledby`) und dann «Gericht suchen, Suchfeld». Auf dem iPad mit Hardware-Tastatur kann man sofort tippen. Scrollt man die Liste, schliesst die Tastatur (`blur` des Suchfelds beim ersten `scroll` der Liste), damit man ohne Tippen blättern kann. |
| **V-02q** | UX-03 | **Suche leert sich nach Auswahl**, Fokus bleibt im Suchfeld (Tastatur bleibt offen). | Nach `pick` und nach «Anlegen und hinzufügen»: `query = ''`, `input.value = ''`, `input.focus()`. Nicht bei leerem Suchtext (Liste behält Scrollposition). Taste «Suchen» (`enterkeyhint=search`, Enter) fügt den ersten Treffer hinzu, **wenn genau ein Treffer** da ist; sonst nichts. |
| **V-03q** | UX-05 | **Akzent- und umlauttolerante Suche, Wortanfänge zuerst.** | Vergleich mit `normalize('NFD').replace(/\p{M}/gu, '')` + `toLocaleLowerCase('de-CH')`, zusätzlich «ae/oe/ue» ↔ «ä/ö/ü». Reihenfolge der Treffer: (1) Name beginnt mit Suchtext, (2) ein Wort beginnt damit, (3) enthält ihn; innerhalb alphabetisch. Bei Suchtext ≥ 1 Zeichen **nicht nach Kategorie gruppieren**, sondern eine Trefferliste mit Abschnittskopf «Treffer» und Anzahl; Kategorie über den Farbstreifen. Trefferstelle unterstrichen (2 px Akzent, `text-underline-offset: 3px`), kein Fettdruck des ganzen Namens. Gilt für Auswahl, Gerichte und Kärtchen-Druck (`store.searchDishes`). |
| **V-04q** | UX-07 | **Beim Tippen Platz für Treffer:** Filter-Pillen ausblenden, solange das Suchfeld Text hat; die Zeile «Feld ist noch leer» entfällt (steht in «Im Feld», V-03). | Pillen erscheinen wieder bei leerem Suchfeld. iPhone 375 mit Tastatur: ≥ 4 Trefferzeilen sichtbar. |
| **V-05q** | UX-06 | **Grabber und Wischen nach unten** schliessen das Sheet (wie «Fertig»). | Grabber 36 × 5 px, Radius 3, `--line-strong` 60 %, 6 px unter dem Sheet-Rand, `aria-hidden`. Wischen: Pointer-Geste auf Grabber und Sheet-Kopf (nicht auf der Liste, die scrollt), Schwelle 80 px oder Geschwindigkeit > 0,5 px/ms → schliessen; darunter zurückfedern (bei reduzierter Bewegung ohne Animation). «Fertig» bleibt (Tastatur, VoiceOver). Gilt für alle Sheets auf dem iPhone. |
| **V-06q** | UX-09 | **Keine Trennung kurzer Wörter im iPad-Raster.** | `.grid .chip .nm { hyphens: manual; overflow-wrap: normal; }`. Schriftgrösse nach längstem Wort wie E-D27: Wort ≤ 10 Zeichen 0,875 rem, ≤ 13 Zeichen 0,8125 rem, länger 0,75 rem mit `hyphens: auto`. Gleiche Regel in der Vorlagen-Vorschau und «Erkannte Woche». |
| **V-07q** | UX-15 | **Toasts an den Bereich binden.** | Beim Wechsel des Hauptbereichs schliessen alle Toasts, ausser dem Import-Toast nach «Übernehmen» (wechselt selbst zur Woche). Liegt eine feste Aktionsleiste vor (Drucken, Prüfansicht), sitzt der Toast **über** ihr (`bottom` = Leiste + 12 px), nie darauf. |
| **V-08q** | UX-10, UX-16 | **Mikrotexte Kalender.** | Toast nach Export: «Kalenderdatei erstellt. Beim Hinzufügen den Familienkalender wählen.» Mehr → Abschnitt «Kalender»: Hilfetext unter «Kalendername»: «Nur für Kalender-Apps, die ein Abo anlegen. Apple Kalender fragt beim Hinzufügen nach dem Kalender.» Neue Zeile (Link-Zeile mit `i-chev-r`) «So kommt die Woche in den Familienkalender» → öffnet das Sheet aus V-11. Abschnitt «Daten» in «Mehr» vor «Kalender» stellen. |
| **V-09q** | UX-17 | **Doppeltipp in der Auswahl:** zweiter Tipp auf dieselbe Zeile innerhalb von 400 ms wird ignoriert. | Ergänzung zu NFR-34 (Ausnahme `data-repeat` bleibt für getrennte Tipps > 400 ms). Text im Live-Bereich «Pizza hinzugefügt». |

### 5.2 Grössere Änderungen

**V-10 Wochen-Übersicht auf dem iPhone** (UX-01, UX-02, UX-14) – Bild `ux-woche-iphone.png`. Priorität 1.
- Unter dem Wochenkopf ein Segmented Control (Radiogruppe, Name **«Ansicht»**) mit **«Übersicht»** und **«Tage»**. Vorgabe im Layout «kompakt» (< 700 px): Übersicht; im Layout «regulär» (iPad hoch): Tage. Die Wahl wird in `wochentisch:ui.weekView` gespeichert. Im Raster-Layout (iPad quer) gibt es kein Segmented Control.
- **Übersicht** = Tabelle: Etikettspalte 54 px («Mo» + «7.», zugänglich «Montag 7. Dez.»), zwei Spalten «MITTAG» / «ABEND» (Kopf xs, Grossbuchstaben). Zeilen ≥ 64 px, Trennlinien `--line`, Karte Radius 14. Heute: Zeilenfläche `--accent-soft`, Tag in Akzent, Text «heute» unter dem Datum (nicht nur Farbe).
- **Jedes Feld ist ein einziger Knopf** (ganze Zelle, ≥ 64 × 150 px): belegt → Name **«Montag Mittag bearbeiten»**, Beschreibung (`aria-describedby`) = Gerichte und Datum; leer → «Hinzufügen: Montag Mittag» (Name wie bisher), gestrichelte Fläche mit «+ Hinzufügen». Antippen öffnet die Gericht-Auswahl dieses Felds.
- In der Zelle max. **2 Mini-Chips** (Kategorie-Tönung, Streifen 3 px oben, Symbol 14 px, Schrift 0,875 rem/500, Umbruch erlaubt, nie abgeschnitten); ab 3 Gerichten nach dem ersten «+2 weitere» (sm, `--text-2`). Bei Wochenbeginn ≠ Mo Mittag: Start/Ende-Pillen als 10-px-Marke oben rechts in der Zelle, Halbtage als «–» mit Beschreibung «gehört zur Vorwoche (KW 49)».
- Unter der Tabelle (nur wenn die Woche nicht leer ist): Knopf **«In Kalender exportieren»** (sekundär, volle Breite, 46 px, `i-kalender`), Name wie in «Wochenaktionen» (4.8 unverändert; nur sichtbar, wenn der Dialog geschlossen ist). Er startet V-11.
- Entfernen und Reihenfolge erledigt man in der Auswahl (V-12). Ziehen gibt es in der Übersicht nicht (in «Tage» weiter).
- **Wischen** links/rechts auf der Tabelle wechselt die Woche (zusätzlich zu den Pfeilen; Schwelle 60 px horizontal, vertikal < 30 px). Bei reduzierter Bewegung ohne Animation.
- Platz: 390×844 → Kopf 100 + Segmented 46 + Tabelle 7 × 64–90 + Kalenderknopf 56 = passt ohne Scrollen bei ≤ 2 Gerichten je Feld; 375×667 scrollt ≈ 0,5 Bildschirmhöhe.
- Messziel: Aufgabe B mit ≤ 36 Taps, 0 Scrolls.

**V-11 Sheet «In den Familienkalender»** (UX-10, UX-11, UX-12) – Bild `ux-kalender-iphone.png`. Priorität 1.
- «In Kalender exportieren» (Wochenaktionen, Knopf unter der Übersicht, iPad-Kopf) öffnet zuerst den Dialog **«In den Familienkalender»** (iPhone Sheet mit Grabber, iPad Dialog 480 px). Unter dem Titel: «KW 50 · 7.–13. Dez. 2026 · 13 Termine».
- Drei Schritte (Karten, Nummer 28 px in `--accent-soft`):
  1. «„Kalenderdatei teilen“ antippen und **Kalender** wählen.» Klein darunter: «Fehlt „Kalender“: **In Dateien sichern**, dann die Datei in „Dateien“ antippen – oder an dich selbst mailen und in Mail öffnen.»
  2. «In der Vorschau **Alle hinzufügen** antippen.»
  3. «Als Kalender euren **Familienkalender** wählen – nicht „Wochentisch“.» Klein: «So sehen alle in der Familienfreigabe die Termine.»
- Hinweis (`--warning-soft`, `i-warn`): «**Woche schon einmal übernommen?** Lösche zuerst die alten Termine dieser Woche im Kalender. Sonst kann es sie doppelt geben.» Er erscheint immer, solange UX-11 auf dem Gerät nicht widerlegt ist. Ist es widerlegt (Ersetzen funktioniert), entfällt er.
- Checkbox **«Nicht mehr anzeigen»** → danach öffnet «In Kalender exportieren» direkt das Teilen-Menü (heutiges Verhalten); Rücksetzen über Mehr → «So kommt die Woche in den Familienkalender».
- Primärknopf **«Kalenderdatei teilen»** (`i-teilen`) ruft `platform.shareFile` direkt im Klick auf (Nutzeraktivierung); danach schliesst das Sheet, Toast nach V-08q. «Fertig» schliesst ohne Export.
- Die Bezeichnungen in Anführungszeichen («Kalender», «In Dateien sichern», «Alle hinzufügen») stehen in `texts.js` an einer Stelle und werden nach der Geräteprüfung (Kapitel 4) angepasst.

**V-12 Gericht-Auswahl für 100 Gerichte** (UX-03 … UX-07, UX-17) – Bild `ux-auswahl-iphone.png`. Priorität 1.
- Quick Wins V-01q … V-05q, V-09q plus:
- **«Im Feld»** (Abschnittskopf xs) direkt unter dem Titel: Chips der Gerichte im Feld (40 px hoch, Tönung, Streifen, Symbol, Name, × als 44-px-Ziel, Name «<Gericht> entfernen»). Ab 2 Gerichten erscheinen beim **langen Drücken** bzw. über das Kontextmenü «nach vorne»/«nach hinten»; die Knöpfe «<Gericht> nach oben»/«<Gericht> nach unten» bleiben in «Tage» und im Raster. Die Textzeile «Im Feld: …» entfällt sichtbar; die Ansage bleibt als visuell versteckter `aria-live`-Text («Pizza hinzugefügt. Im Feld: Pizza, Salat»).
- **«Vorschläge»** (nur bei leerem Suchfeld, max. 6 Zeilen, gleiche Zeilen wie die Liste, 52 px): (1) Gerichte, die in den letzten 4 Planwochen im selben Feld (Wochentag + Mahlzeit) standen, neueste zuerst, Hinweis rechts «letzten Mi Abend» bzw. «vor 2 Wochen»; (2) aufgefüllt mit den häufigsten Gerichten der letzten 8 Wochen, Hinweis «oft»; (3) ohne Gerichte, die schon im Feld sind. Ohne Historie fehlt der Abschnitt. Quelle: `effectiveMeal` der vergangenen Daten (rein, ohne neues Datenfeld; Funktion `store.suggestions(s, date, meal, n)`).
- Danach Abschnitt «Alle Gerichte» mit Anzahl, Pillen und gruppierter Liste wie heute.
- Mit Text: «Treffer» (V-03q), danach «„…“ neu anlegen».
- Messziel: Aufgabe A mit 3 Taps (Feld, Vorschlag, Wischen), Aufgabe A2 ohne Scrollen, wenn das Gericht in den Vorschlägen steht.

**V-13 iPad: Auswahl als Popover** (UX-08, UX-12) – Bild `ux-woche-ipad.png`. Priorität 2.
- Im Raster und in «Tage» auf dem iPad öffnet die Auswahl als **Popover** (320 × max. 560 px) seitlich des Felds, Pfeil 9 px zum Feld, ohne Abdunkeln; das Feld trägt währenddessen 2 px Akzentrand und `--accent-soft`. Platz rechts zuerst, sonst links. Klick ausserhalb oder Escape = «Fertig». Technisch weiter `<dialog>` (modal, damit Fokus gefangen bleibt), aber mit transparentem `::backdrop` und berechneter Position.
- Im Kopf des Rasters neben «Aktionen» ein sichtbarer Knopf **«In Kalender»** mit `i-kalender` (zugänglicher Name «In Kalender exportieren»; Label in Name, WCAG 2.5.3). Er ist deaktiviert bei leerer Woche.

**V-14 Prüfansicht iPhone** (UX-13, UX-15, B-02) – Bild `ux-scannen-iphone.png`. Priorität 2.
- Oben eine Ergebnis-Karte: Foto als Vorschaubild 96 × 72 px (Overlay verkleinert), daneben «11 Kärtchen erkannt» (lg, 700) und «4 von 4 Ecken · 1 ausserhalb», Textknopf **«Foto ansehen»** → Vollbild-Dialog «Foto» mit Pinch- und Doppeltipp-Zoom und «Schliessen» (löst E-D20/B-06/B-02). Spart ≈ 330 px.
- Danach die offenen Kärtchen («Neu zu benennen»), dann «Erkannte Woche» als Übersichtstabelle wie V-10 (Mini-Chips mit ×).
- **Feste Aktionsleiste** über der Tab-Leiste: Zeile «Ziel: **KW 50 · diese Woche** · ersetzen» mit Textknopf «Ändern» (öffnet Sheet «Ziel-Woche» mit den bisherigen Segmented Controls), darunter «Übernehmen» primär in voller Breite (50 px); bei offenen Kärtchen deaktiviert mit Begründung darunter (sm, zentriert). iPad unverändert.
- Namen: «Übernehmen», «Neues Foto» unverändert; neu «Foto ansehen», «Ändern» (Ziel), dialog «Foto», «Ziel-Woche».

### 5.3 Reihenfolge für die Entwicklung

1. Quick Wins V-01q … V-09q (zusammen ≈ 2 Tage) – sofort spürbar, auch für den Auftraggeber beim Laden seiner 60–100 Gerichte.
2. V-12 (Vorschläge, «Im Feld») und V-11 (Familienkalender) – zusammen mit der Geräteprüfung aus Kapitel 4.
3. V-10 (Übersicht iPhone).
4. V-13, V-14.

Nicht empfohlen: Swipe-Aktionen (Wischen zum Löschen) an Chips – auf dem iPhone stehen Chips in Karten und kollidieren mit dem Wischen für den Wochenwechsel und dem Ziehen. Das × und Rückgängig genügen. Eine A–Z-Leiste an der Liste lohnt sich erst ab etwa 200 Gerichten; Suche und Vorschläge sind schneller.

## 6 Auswirkungen auf Anforderungen und Tests

- `anforderungen.md` 4.8: neue Elemente ergänzt (markiert «(ergänzt durch Design: Usability)»); **keine bestehenden Namen geändert**. «Hinzufügen: Montag Mittag», «<Gericht> entfernen», «In Kalender exportieren», «Übernehmen» bleiben.
- Flows: Bestehende Flows laufen auf dem iPhone in der Ansicht «Tage». Die E2E-Helfer setzen dafür `wochentisch:ui.weekView = 'tage'` (wie `installHintUntil`, E-D22). Ein neuer Flow für die Übersicht und die Vorschläge ist Aufgabe des RE.
- US-27 AK6: Annahme «Kalender ersetzt statt verdoppelt» auf dem Gerät prüfen (Kapitel 4) – RE.
- Fokusregel design.md 9.3 für die Auswahl geändert (Suche statt Titel).
