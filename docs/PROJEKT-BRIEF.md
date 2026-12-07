# Projekt-Briefing: Wochentisch

Dieses Briefing ist die gemeinsame Grundlage für alle Rollen im Team
(Requirements Engineering, Architektur, Design, Entwicklung, Test).

## Ziel

Eine Web-App (PWA) «Wochentisch» für iPhone und iPad, mit der eine Familie einen
Wochenplan für **Mittag- und Abendessen** erstellt und verwaltet. Zwei Wege sind
gleichwertig:

1. **Rein digital** am iPhone/iPad planen.
2. **Physisch**: Ausgedrucktes Wochenraster (A4 quer) und ausgeschnittene
   Gerichte-Kärtchen. Der gelegte Plan wird per Foto in die App importiert
   (automatische Erkennung, ohne KI, ohne Server).

Danach kann die Woche als **iCal (.ics)** in einen Kalender exportiert werden.

## Rahmenbedingungen (verbindlich)

- **Öffentliches Repository** `goerks/wochentisch` auf GitHub, Lizenz MIT.
- **Keine persönlichen Daten** im Repo, in Beispieldaten, Screenshots oder Commits.
  Beispielgerichte und -pläne sind frei erfunden und allgemein.
  Commits laufen unter der vorkonfigurierten neutralen Git-Identität.
- **Keine Kosten in Phase 1**: kein Apple Developer Account. Auslieferung als
  PWA über **GitHub Pages** (HTTPS). Unter iOS/iPadOS 26 öffnet sich eine
  zum Home-Bildschirm hinzugefügte Website als Web-App.
- **Phase 2 (später)**: dieselbe Codebasis mit Capacitor als native App
  (TestFlight/App Store, braucht dann den Developer Account). Architektur soll das
  nicht verbauen.
- **Ziel-Plattform**: Safari auf iOS 26 / iPadOS 26 (iPhone und iPad, hoch und quer).
  Desktop-Browser sollen funktionieren, sind aber zweitrangig.
- **Sprache**: Deutsch (Schweiz, ohne Eszett). Englisch später möglich.
- **Alle Daten bleiben auf dem Gerät** (localStorage). Kein Tracking, keine
  externen Requests zur Laufzeit. Übertragung zwischen Geräten per
  Export/Import-Datei.
- **Offline-fähig** (Service Worker).
- **Kein Build-Schritt, keine npm-Abhängigkeiten** zur Laufzeit: Vanilla JS
  (ES-Module), HTML, CSS. Einzige Fremdbibliothek: `vendor/js-aruco2`
  (MIT, Marker-Erkennung), bereits eingebunden.

## Fachliches Konzept (bereits mit dem Auftraggeber abgestimmt)

- **Gerichte** haben Name, Kategorie und eine **Kärtchen-Nummer** (0–239).
  Kategorien: Hauptgericht, Beilage, Gemüse & Salat, Kalt & einfach, Spezial
  (je eine Farbe).
- **Woche**: 7 Tage × {Mittag, Abend}, pro Feld beliebig viele Gerichte
  (gedruckt passen 4 Kärtchen pro Feld).
- **Vorlagen**: eine Woche als Vorlage speichern und auf andere Wochen anwenden.
- **Druck**:
  - Wochenraster A4 quer mit vier **Eckmarkern** (ArUco-Nummern 240–243).
  - Kärtchen-Bögen A4 hoch, Kärtchen 29 × 14 mm, Farbstreifen, Marker 10 mm,
    Name, «Nr. X», gestrichelte Schnittlinien.
  - **Leere Kärtchen** mit reservierten Nummern zum Selbstbeschriften; die App
    fragt beim ersten Scan nach dem Namen.
  - Ausgefüllte Woche als Übersicht zum Aufhängen.
- **Foto-Import**: Foto aufnehmen/wählen → Marker finden (js-aruco2,
  Wörterbuch ARUCO_MIP_36h12, Hamming-Distanz ≤ 5) → Homographie aus den vier
  Eckmarkern → Kärtchen-Mittelpunkt in Raster-Millimeter → Feld (Tag, Mahlzeit)
  → Reihenfolge nach Höhe. Prüfansicht vor dem Übernehmen (ersetzen oder
  ergänzen), unbekannte Nummern zuordnen.
- **iCal**: pro belegter Mahlzeit ein Termin, Zeitzone Europe/Zurich, Zeiten und
  Dauer einstellbar, stabile UID pro Tag+Mahlzeit (erneuter Import ersetzt).
  Teilen über das iOS-Teilen-Menü, sonst Download.

## Vorhandener Code (Startpunkt, darf überarbeitet werden)

| Datei | Inhalt |
|---|---|
| `js/layout.js` | Druckgeometrie in mm, Marker-Nummern, `cellAt()` |
| `js/geometry.js` | Gleichungslöser, Homographie, `mapMarkers()` |
| `js/dates.js` | Datumshilfen (Montag, KW, Labels) |
| `js/ics.js` | iCal-Erzeugung inkl. Zeilenfaltung |
| `js/store.js` | Datenmodell, Beispieldaten, Normalisierung, Operationen |
| `js/markers.js` | Marker als SVG aus dem js-aruco2-Wörterbuch |
| `js/print.js` | Druckseiten (Raster, Kärtchen, Wochenübersicht) als HTML |
| `js/scan-worker.js` | Web Worker für die Marker-Erkennung |
| `vendor/js-aruco2/` | Bibliothek (unverändert) mit Lizenz und Herkunft |

Noch offen: `index.html`, CSS, App-Oberfläche, Scan-Ablauf im Hauptthread,
Service Worker, Manifest, Icons, Tests, README, Lizenz, GitHub-Workflows.

## Arbeitsumgebung

- Projektordner: `/home/claude/wochentisch` (Git-Repo, Branch `main`).
  **Nicht pushen** – das macht die Projektleitung.
- Node 22, Python 3 mit Pillow, Playwright mit Google Chrome (`/usr/bin/google-chrome`)
  sind installiert. **Kein npm-Install** (kein Netz für Paketquellen).
- Lokaler Server zum Testen: `python3 -m http.server 8080` im Projektordner.

## Dokumente des Teams

| Rolle | Dokument |
|---|---|
| Requirements Engineer | `docs/anforderungen.md` (inkl. definierter Flows F1–Fn) |
| Architekt | `docs/architektur.md` |
| Designer | `docs/design.md` |
| Tester | `docs/testbericht.md` |
