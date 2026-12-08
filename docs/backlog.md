# Backlog

Neue Anforderungen des Auftraggebers werden hier gesammelt und nach Abschluss der
laufenden Iteration durch das Team umgesetzt (Requirements → Architektur/Design →
Entwicklung → Test/Review).

| ID | Eingang | Anforderung | Status |
|---|---|---|---|
| B-01 | 7.12.2026 | Einstellbarer Wochenumbruch (Wochentag + Mahlzeit, z. B. Beginn Freitag Abend) | in Iteration 1 aufgenommen |
| B-02 | 7.12.2026 | Anleitung zum Drucken und Scannen in der App (Papier, Laminieren, Legen, Fotografieren) | in Iteration 1 aufgenommen |
| B-03 | 7.12.2026 | Mehrfachdruck einzelner Gerichte (Anzahl pro Gericht, aus Woche/Vorlage übernehmen) | in Iteration 1 aufgenommen |
| B-04 | 7.12.2026 | Standardwochen im Zyklus (z. B. 4 Wochen, wiederholend), feste Menüs über alle Wochen, Druck mit vorbelegten Menüs, Überschreiben auf Papier (abdecken) und elektronisch, «leerer» Plan = nur feste Menüs | in Klärung mit Auftraggeber |
| B-07 | 7.12.2026 | Eigene Daten als Text exportieren/einfügen (zum Übertragen per Chat), eigene Gerichte druck- und scanbar | in Iteration 2 umgesetzt (Mehr → Daten: «Als Text kopieren», «Text einfügen»; Tests F14, Unit) |
| B-18 | 8.12.2026 | Ziel-Kalender ist ein bestehender geteilter Apple-Familienkalender (iCal-Import); Gesamt-Durchlauf digital und Papier als Test, Usability-Optimierung für iPhone und iPad | in Arbeit (Iteration 3) |
| B-19 | 8.12.2026 | Menüs aus den vier eigenen Wochenplänen des Auftraggebers in die Auswahl übernehmen | wartet auf Unterlagen |
| B-05 | 7.12.2026 | Mehrgeräte-Abgleich ohne eigenen Server: geteilter iCloud-Kalender als «Pseudo-Sync» (nur nativ über EventKit möglich), Alternativen QR-Code/Link, Foto des Papierplans, CloudKit | Bewertung an Auftraggeber, Entscheid offen |
| B-06 | 7.12.2026 | Testbericht B-02: Gerichtnamen im Overlay der Prüfansicht auf dem iPhone sehr klein (ca. 7 CSS-px, gekürzt); Zoom oder grössere Beschriftung prüfen (E-D20). Die Tabelle darunter gleicht es heute aus. | umgesetzt in Iteration 4 (iPhone: Vorschau mit Nummern; im Dialog «Foto» grössere Nummern, Tipp auf ein Kärtchen zeigt «Nr. n: Name») |
| B-08 | 7.12.2026 | Testbericht B-03: Installationshinweis auf dem iPhone überdeckt die unteren Felder, bis er geschlossen wird; Platzierung mit Design klären. | umgesetzt (Iteration 3, E-D48/J-02: Hinweis im Seitenfluss über der Tab-Leiste, verdeckt keine Felder; F15 «J-02/J-01») |
| B-09 | 7.12.2026 | Testbericht B-05: CSP mit `style-src 'unsafe-inline'` (mm-Positionen im Druck-HTML); Umstellung auf Klassen oder CSS-Variablen über CSSOM prüfen. `frame-ancestors` ist mit GitHub Pages (nur Meta-Tag) nicht möglich. | offen |
| B-10 | 7.12.2026 | Testbericht B-07: Zwei Knöpfe «Speichern» in «Neues Gericht»/«Gericht bearbeiten» (oben und unten); eindeutige zugängliche Namen mit Design klären. | umgesetzt in Iteration 4 (unten «Gericht speichern», oben «Speichern») |
| B-11 | 7.12.2026 | Testbericht B-09: Hinweis «Bild unscharf», wenn deutlich weniger Kärtchen-Marker erkannt werden als Kandidaten im Bild (optional; braucht Schätzung der Kandidaten im Worker). | offen |
| B-12 | 7.12.2026 | Testbericht B-01 (Rest): Silbentrennung kurzer Namen im iPad-Raster der App («Gemisch-ter Salat»); auf den Kärtchen umgesetzt (längstes Wort bestimmt die Schriftgrösse), in der App-Ansicht mit Design klären. | umgesetzt in Iteration 4 (iPad-Raster: Schrift nach längstem Wort in 5 Stufen, Trennung erst ab 16 Zeichen) |
| B-20 | 9.12.2026 | «Im Feld»-Chips per Langdruck umordnen (design.md § 12.3, E-D45); in Iteration 4 nicht umgesetzt, weil in ≤ 1 h nicht robust machbar (Konflikt mit Wischen-Schliessen des Sheets und Doppeltipp-Schutz). Bis dahin «nach oben/unten» in «Tage» und im Raster. | offen |
