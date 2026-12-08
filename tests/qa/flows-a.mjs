// QA: F1 → F2 (1–6) → F8 → F2 (7), F2b, F3, F10, F7 – in V1/V2/V3, hell und dunkel.
// Aufruf: node tests/qa/flows-a.mjs [light|dark|both]
import fs from 'node:fs';
import * as L from './qa-lib.mjs';
const { B, D, G, check, eq, step, h1, weekContent, fieldNames, navTo } = L;

const schemes = (process.argv[2] || 'both') === 'both' ? ['light', 'dark'] : [process.argv[2]];
const server = await L.startServer();
const browser = await L.launch();

async function f1(a) {
  const p = a.page;
  L.begin('F1', a.vp + ' ' + a.scheme);
  const t0 = Date.now();
  await a.go();
  await G(p, 'Montag Mittag').waitFor();
  check(Date.now() - t0 < 1500, 'NFR-04 Start bis Felder < 1,5 s (lokal)', Date.now() - t0);
  // 2 Willkommen
  const welcome = p.getByRole('heading', { name: 'Willkommen bei Wochentisch' });
  check(await welcome.isVisible(), 'Schritt 2: Willkommenshinweis sichtbar');
  await a.shot('f01-willkommen');
  if (a.vp === 'V2') {
    // Dialog: Fokus im Dialog?
    const inDlg = await p.evaluate(() => !!document.activeElement?.closest('dialog,[role=dialog]'));
    check(inDlg, 'V2 Willkommen-Dialog: Fokus im Dialog');
  }
  await B(p, 'Willkommen schliessen').click();
  await welcome.waitFor({ state: 'detached' });
  // 3 Kopfzeile
  eq(await h1(p), 'KW 50 · 7.–13. Dez. 2026', 'Schritt 3: Kopfzeile');
  eq(await p.getByRole('group').filter({ has: p.getByRole('button', { name: /^Hinzufügen: / }) }).count(), 14, 'Schritt 3: 14 Felder');
  const todayMarked = await p.evaluate(() => {
    const t = [...document.querySelectorAll('.today')].map((e) => e.textContent.replace(/\s+/g, ' ').trim().slice(0, 40));
    return t;
  });
  check(todayMarked.length > 0 && todayMarked.every((t) => /9\. Dez|Heute|Mittwoch/.test(t)), 'Schritt 3: Mittwoch 9. Dez. als heute markiert', todayMarked);
  const todayText = await p.evaluate(() => [...document.querySelectorAll('.today')].map((e) => e.innerText).join(' '));
  check(/heute/i.test(todayText), 'Heute-Markierung auch als Text (nicht nur Farbe)', todayText.slice(0, 80));
  check((await B(p, 'Heute').count()) === 0, 'Schritt 3: «Heute» nicht sichtbar in aktueller Woche');
  // 4
  await step('Schritt 4', async () => {
    await B(p, 'Hinzufügen: Montag Mittag').click();
    const d = D(p, 'Montag Mittag');
    await d.waitFor();
    check(/7\. Dez\./.test(await d.innerText()), 'Schritt 4: Datum «7. Dez.» im Dialog sichtbar');
    const focusIn = await p.evaluate(() => !!document.activeElement?.closest('[role=dialog],dialog'));
    check(focusIn, 'Auswahldialog: Fokus im Dialog');
    await d.getByRole('searchbox').fill('Spag');
    await d.getByRole('button', { name: 'Spaghetti Bolognese', exact: true }).click();
    await d.getByRole('searchbox').fill('Gemischter Salat');
    await d.getByRole('button', { name: 'Gemischter Salat', exact: true }).click();
    await a.shot('f01-auswahl');
    await d.getByRole('button', { name: 'Fertig' }).click();
    await d.waitFor({ state: 'detached' });
    const fk = await p.evaluate(() => document.activeElement?.getAttribute('aria-label'));
    check(fk === 'Hinzufügen: Montag Mittag', 'Fokus nach Dialog zurück auf «Hinzufügen: Montag Mittag»', fk);
  });
  await step('Schritt 5', () => L.addViaPicker(p, 'Freitag Abend', ['Pizza']));
  await step('Schritt 6', async () => {
    await B(p, 'Hinzufügen: Mittwoch Abend').click();
    const d = D(p, 'Mittwoch Abend');
    await d.getByRole('searchbox').fill('Kürbisrisotto');
    await d.getByRole('button', { name: '„Kürbisrisotto“ neu anlegen' }).click();
    const r = d.getByRole('radio', { name: 'Hauptgericht' });
    check(await r.isChecked(), 'Schritt 6: Kategorie-Vorgabe Hauptgericht');
    await a.shot('f01-neu-anlegen');
    await d.getByRole('button', { name: /Anlegen/ }).click();
    await d.getByRole('button', { name: 'Fertig' }).click();
    await d.waitFor({ state: 'detached' });
  });
  eq(await fieldNames(p, 'Mittwoch Abend'), ['Kürbisrisotto'], 'Schritt 6: Mittwoch Abend [Kürbisrisotto]');
  // 7
  await step('Schritt 7', async () => {
    if (a.vp === 'V2') await B(p, 'Gemischter Salat verschieben').click();
    await B(p, 'Gemischter Salat nach oben').click();
  });
  eq(await fieldNames(p, 'Montag Mittag'), ['Gemischter Salat', 'Spaghetti Bolognese'], 'Schritt 7: Reihenfolge');
  if (a.vp === 'V2') await p.keyboard.press('Escape');
  // 8
  await step('Schritt 8', async () => {
    await B(p, 'Pizza entfernen').click();
    eq(await fieldNames(p, 'Freitag Abend'), [], 'Schritt 8: Pizza entfernt');
    const st = p.getByRole('status').filter({ hasText: 'Entfernt' });
    await st.waitFor();
    await a.shot('f01-toast');
    // AK2: mind. 5 s sichtbar
    await p.waitForTimeout(5000);
    check(await st.isVisible(), 'US-05 AK2: Meldung nach 5 s noch sichtbar');
    await B(p, 'Rückgängig').click();
  });
  eq(await fieldNames(p, 'Freitag Abend'), ['Pizza'], 'Schritt 8: Pizza nach Rückgängig zurück');
  await step('Gerichteliste Nr. 36', async () => {
    await navTo(p, 'Gerichte');
    const t = await p.getByRole('button', { name: /^Kürbisrisotto/ }).first().innerText();
    check(/Nr\. 36/.test(t), 'Schritt 6: Kürbisrisotto mit Nr. 36', t);
    await navTo(p, 'Woche');
  });
  // 9
  await a.reload();
  check((await p.getByRole('heading', { name: 'Willkommen bei Wochentisch' }).count()) === 0, 'Schritt 9: kein Willkommen nach Neuladen');
  eq(await weekContent(p), { 'Montag Mittag': ['Gemischter Salat', 'Spaghetti Bolognese'], 'Mittwoch Abend': ['Kürbisrisotto'], 'Freitag Abend': ['Pizza'] }, 'Schritt 9: Einträge unverändert');
  await a.shot('f01-woche');
  // 10
  await B(p, 'Nächste Woche').click();
  eq(await h1(p), 'KW 51 · 14.–20. Dez. 2026', 'Schritt 10: KW 51');
  eq(await weekContent(p), {}, 'Schritt 10: KW 51 leer');
  check(await B(p, 'Heute').isVisible(), '«Heute» sichtbar in KW 51');
  await B(p, 'Heute').click();
  eq(await h1(p), 'KW 50 · 7.–13. Dez. 2026', 'Schritt 10: zurück KW 50');
  if (a.vp === 'V2') {
    const r = await p.evaluate(() => [...document.querySelectorAll('[role=group][aria-label]')].filter((c) => c.getBoundingClientRect().bottom > innerHeight + 1 || c.getBoundingClientRect().top < 0).length);
    eq(r, 0, 'V2: alle 14 Felder ohne Scrollen sichtbar');
  } else await L.noHScroll(p);
  const small = await L.smallTargets(p);
  check(small.length === 0, 'NFR-16 Touch-Ziele ≥ 44 px (Woche)', small.slice(0, 8));
  const con = await L.contrastIssues(p);
  check(con.length === 0, 'NFR-15 Textkontrast (Woche)', con.slice(0, 6));
  const clip = await L.clippedTexts(p, '#main');
  check(clip.length === 0, 'keine abgeschnittenen Texte (Woche)', clip.slice(0, 5));
}

const F2T = { 'Montag Mittag': ['Gemischter Salat', 'Spaghetti Bolognese'], 'Mittwoch Abend': ['Kürbisrisotto'], 'Freitag Abend': ['Pizza'] };

async function f2a(a) {
  const p = a.page;
  L.begin('F2', a.vp + ' ' + a.scheme);
  await step('Schritt 1', async () => {
    await L.weekAction(p, 'Als Vorlage speichern');
    const d = D(p, 'Als Vorlage speichern');
    const tb = d.getByRole('textbox');
    eq(await tb.inputValue(), 'Vorlage KW 50', 'Schritt 1: Vorschlag «Vorlage KW 50»');
    await tb.fill('Testwoche A');
    await a.shot('f02-vorlage-speichern');
    await d.getByRole('button', { name: 'Speichern' }).click();
    await d.waitFor({ state: 'detached' });
  });
  await B(p, 'Nächste Woche').click();
  await step('Schritt 3', () => L.addViaPicker(p, 'Dienstag Mittag', ['Tomatensuppe']));
  await step('Schritt 4', async () => {
    await L.weekAction(p, 'Vorlage anwenden');
    const d = D(p, 'Vorlage anwenden');
    const rows = await d.innerText();
    check(/Testwoche A/.test(rows) && /Beispielwoche/.test(rows) && /\d+ (belegte )?Felder?/.test(rows), 'US-10 AK1: Vorlagen mit Anzahl belegter Felder', rows.slice(0, 200));
    await d.getByRole('button', { name: /Testwoche A/ }).click();
    await a.shot('f02-ersetzen-ergaenzen');
    await d.getByRole('button', { name: 'Ergänzen' }).click();
  });
  eq(await weekContent(p), { ...F2T, 'Dienstag Mittag': ['Tomatensuppe'] }, 'Schritt 4: Ergänzen');
  check(await p.getByRole('status').filter({ hasText: 'Vorlage „Testwoche A“ angewendet' }).count(), 'US-10 AK3: Meldung «Vorlage „Testwoche A“ angewendet»');
  await step('Schritt 5', () => B(p, 'Rückgängig').click());
  eq(await weekContent(p), { 'Dienstag Mittag': ['Tomatensuppe'] }, 'Schritt 5: Rückgängig');
  await step('Schritt 6', async () => {
    await L.weekAction(p, 'Vorlage anwenden');
    const d = D(p, 'Vorlage anwenden');
    await d.getByRole('button', { name: /Testwoche A/ }).click();
    await d.getByRole('button', { name: 'Ersetzen' }).click();
  });
  eq(await weekContent(p), F2T, 'Schritt 6: Ersetzen');
}

async function f2b(a) {
  const p = a.page;
  L.begin('F2', a.vp + ' ' + a.scheme + ' Schritt 7');
  await step('Schritt 7', async () => {
    await L.weekAction(p, 'Vorlagen verwalten');
    await p.getByRole('link', { name: /Testwoche A/ }).click();
    await a.shot('f02-vorlage-vorschau');
    await B(p, 'Umbenennen').click();
    const r = D(p, 'Vorlage umbenennen');
    await r.getByRole('textbox').fill('Testwoche B');
    await r.getByRole('button', { name: 'Speichern' }).click();
    await p.getByRole('link', { name: 'Vorlagen' }).first().click();
    await p.getByRole('link', { name: /Beispielwoche/ }).click();
    await B(p, 'Vorlage löschen').click();
    const c = D(p, 'Vorlage „Beispielwoche“ löschen?');
    await c.getByRole('button', { name: 'Löschen' }).click();
    await p.waitForTimeout(100);
    const names = await p.getByRole('link', { name: /Testwoche|Beispielwoche/ }).allInnerTexts();
    eq(names.map((n) => n.split('\n')[0].trim()), ['Testwoche B'], 'Schritt 7: Vorlagenliste');
    await a.shot('f02-vorlagen');
  });
  await navTo(p, 'Woche');
  eq(await h1(p), 'KW 51 · 14.–20. Dez. 2026', 'Schritt 7: Woche nach Vorlagen weiterhin KW 51 (angezeigte Woche bleibt)');
  eq(await weekContent(p), F2T, 'Schritt 7: KW 51 unverändert');
  await B(p, 'Vorherige Woche').click();
  eq(await weekContent(p), F2T, 'Schritt 7: KW 50 unverändert');
}

async function f8(a, browserCtxFactory) {
  const p = a.page;
  L.begin('F8', a.vp + ' ' + a.scheme);
  let file;
  await step('Mittag 11:45', async () => {
    await navTo(p, 'Mehr');
    const tb = p.getByRole('textbox', { name: 'Mittag' });
    await tb.fill('11:45');
    await tb.press('Tab');
    await p.waitForTimeout(100);
  });
  await step('Schritt 1', async () => {
    file = await L.download(p, () => B(p, 'Daten exportieren').click());
    eq(file.name, 'wochentisch-daten-2026-12-09.json', 'Schritt 1: Dateiname');
    const j = JSON.parse(file.text);
    check(['schema', 'dishes', 'templates', 'blanks', 'settings'].every((k) => k in j) && ('weeks' in j || 'meals' in j), 'Schritt 1: Schlüssel vorhanden', Object.keys(j));
    check(!/userAgent|Mozilla|iPhone/.test(file.text), 'US-29 AK2: keine Gerätedaten in Export');
  });
  const b = await browserCtxFactory();
  const q = b.page;
  await b.go();
  await L.seed(q, [['add', '2026-12-07', 'M', 'Pizza']]);
  const before = await L.stored(q);
  for (const [f, re, w] of [
    ['import-kaputt.json', /Die Datei konnte nicht gelesen werden\. Es wurde nichts geändert\./, 'Schritt 2'],
    ['import-fremd.json', /Die Datei konnte nicht gelesen werden\. Es wurde nichts geändert\./, 'Schritt 3 fremd'],
    ['import-zukunft.json', /Bitte App aktualisieren/, 'Schritt 3 zukunft'],
  ]) {
    await step(w, async () => {
      await navTo(q, 'Mehr');
      await L.chooseFile(q, 'Daten importieren', L.FIX(f));
      await q.waitForTimeout(250);
      const al = await q.getByRole('alert').allInnerTexts();
      const all = al.join(' ') + ' ' + (await q.getByRole('dialog').allInnerTexts()).join(' ');
      check(re.test(all), w + ': Meldung', all.slice(0, 200));
      if (w === 'Schritt 2') await b.shot('f08-import-kaputt');
      // Meldung schliessen, falls Dialog
      const dl = q.getByRole('dialog');
      if (await dl.count()) await dl.getByRole('button').last().click().catch(() => {});
      eq(await L.stored(q), before, w + ': Gerät B unverändert');
    });
  }
  await step('Schritt 4', async () => {
    await navTo(q, 'Mehr');
    await L.chooseFile(q, 'Daten importieren', file.path);
    const d = D(q, 'Daten importieren?');
    await d.waitFor();
    const t = await d.innerText();
    check(/37 Gerichte/.test(t), 'Schritt 4: Zusammenfassung «37 Gerichte»', t);
    check(/Alle Daten auf diesem Gerät werden ersetzt/.test(t), 'US-30 AK1: Hinweis «werden ersetzt»', t);
    await b.shot('f08-import-zusammenfassung');
    await d.getByRole('button', { name: 'Importieren' }).click();
    await q.waitForTimeout(200);
    const ja = JSON.parse(await L.stored(p));
    const jb = JSON.parse(await L.stored(q));
    eq(JSON.stringify(jb), JSON.stringify(ja), 'Schritt 4: Nutzdaten A und B gleich');
    await navTo(q, 'Woche');
    eq(await h1(q), 'KW 50 · 7.–13. Dez. 2026', 'Schritt 4: B zeigt KW 50');
    eq(await weekContent(q), F2T, 'Schritt 4: KW 50 wie A (Pizza von B ersetzt)');
  });
  await step('Schritt 5', async () => {
    await navTo(q, 'Mehr');
    await L.chooseFile(q, 'Daten importieren', L.FIX('import-teilweise.json'));
    const d = D(q, 'Daten importieren?');
    await d.waitFor();
    await d.getByRole('button', { name: 'Importieren' }).click();
    await q.waitForTimeout(200);
    const txt = (await q.getByRole('status').allInnerTexts()).join(' ') + (await q.getByRole('alert').allInnerTexts()).join(' ');
    check(/4 Einträge bereinigt/.test(txt), 'Schritt 5: «4 Einträge bereinigt»', txt.slice(0, 200));
    const j = JSON.parse(await L.stored(q));
    const nums = j.dishes.map((x) => x.card).filter((n) => n !== null && n !== undefined);
    eq(nums.length, new Set(nums).size, 'Schritt 5: keine doppelte Nummer');
  });
  await b.close();
  L.begin('F8', a.vp + ' ' + a.scheme + ' (Gerät A)');
  await navTo(p, 'Woche');
}

async function f3(a) {
  const p = a.page;
  L.begin('F3', a.vp + ' ' + a.scheme);
  await a.go();
  await L.seed(p, [['template', 'Beispielwoche', '2026-12-14'], ['add', '2026-12-07', 'M', 'Spaghetti Bolognese']]);
  // Vorbedingung: Beispielwoche-Vorlage, KW 50 Mo M [Spaghetti]. (KW 51 belegt durch Vorlage ist Zusatz? → nein, wieder leeren)
  await L.seed(p, [['add', '2026-12-07', 'M', 'Spaghetti Bolognese']]);
  await navTo(p, 'Gerichte');
  await a.shot('f03-gerichte');
  await step('Schritt 1', async () => {
    const rows = await p.locator('#main').getByRole('button').allInnerTexts();
    const dishRows = rows.filter((t) => /Nr\. \d+|ohne Nr\./.test(t));
    eq(dishRows.length, 36, 'Schritt 1: 36 Gerichte');
    check(/Nr\. 3\b/.test(await B(p, 'Pizza').innerText()), 'Schritt 1: Pizza Nr. 3');
    const heads = await p.locator('#main').innerText();
    check(['Hauptgericht', 'Beilage', 'Gemüse & Salat', 'Kalt & einfach', 'Spezial'].every((c) => new RegExp('^' + c + '\\s*\\d+$', 'm').test(heads)), 'Schritt 1: 5 Kategorien als Gruppen', heads.slice(0, 100));
    const hcount = await p.locator('#main').getByRole('heading').count();
    check(hcount >= 5, 'A11y: Kategorie-Abschnitte als Überschriften (Navigation mit VoiceOver-Rotor)', hcount);
  });
  await step('Schritt 2', async () => {
    await B(p, 'Neues Gericht').click();
    const d = D(p, 'Neues Gericht');
    await d.getByRole('textbox').fill('Hirsotto');
    await d.getByRole('radio', { name: 'Beilage' }).check();
    await d.getByRole('button', { name: /Speichern|Anlegen/ }).first().click();
    await d.waitFor({ state: 'detached' });
    check(/Nr\. 36/.test(await B(p, 'Hirsotto').innerText()), 'Schritt 2: Hirsotto Nr. 36');
  });
  await step('Schritt 3', async () => {
    await B(p, 'Neues Gericht').click();
    const d = D(p, 'Neues Gericht');
    await d.getByRole('textbox').fill('spaghetti bolognese');
    await p.waitForTimeout(100);
    const t1 = await d.innerText();
    await d.getByRole('button', { name: /Speichern|Anlegen/ }).first().click().catch(() => {});
    await p.waitForTimeout(150);
    const t2 = (await p.getByRole('dialog').allInnerTexts()).join(' ');
    await a.shot('f03-duplikat');
    check(/gibt es schon|bereits|existiert|Zum Gericht/i.test(t1 + t2), 'Schritt 3: Verweis auf bestehendes Gericht', (t1 + t2).slice(0, 200));
    const j = JSON.parse(await L.stored(p));
    eq(j.dishes.filter((x) => x.name.toLowerCase() === 'spaghetti bolognese').length, 1, 'Schritt 3: kein Duplikat');
    await p.keyboard.press('Escape');
    await p.waitForTimeout(100);
    if (await p.getByRole('dialog').count()) await p.keyboard.press('Escape');
  });
  await step('Schritt 4', async () => {
    await B(p, 'Pizza').click();
    const d = D(p, 'Gericht bearbeiten');
    check(/Nr\. 3\b/.test(await d.innerText()), 'US-14 AK2: Nummer im Dialog sichtbar');
    await d.getByRole('textbox').fill('Pizza Margherita');
    await d.getByRole('radio', { name: 'Spezial' }).check();
    await d.getByRole('button', { name: 'Speichern' }).first().click();
    await p.waitForTimeout(150);
    const msg = (await p.getByRole('status').allInnerTexts()).join(' ') + (await p.getByRole('dialog').allInnerTexts()).join(' ');
    check(/Gedrucktes Kärtchen Nr\. 3 zeigt noch den alten Namen/.test(msg), 'Schritt 4: Hinweis gedrucktes Kärtchen', msg.slice(0, 200));
    await a.shot('f03-umbenannt');
    const t = await B(p, 'Pizza Margherita').innerText().catch(() => '');
    check(/Nr\. 3\b/.test(t), 'Schritt 4: Pizza Margherita Nr. 3', t);
    const inSpezial = await p.evaluate(() => {
      const b = [...document.querySelectorAll('#main button')].find((x) => x.textContent.includes('Pizza Margherita'));
      return !!b && /Spezial/.test(b.textContent);
    });
    check(inSpezial, 'Schritt 4: unter Spezial');
  });
  await step('Schritt 5', async () => {
    await B(p, 'Polenta').click();
    await D(p, 'Gericht bearbeiten').getByRole('button', { name: 'Gericht löschen' }).click();
    const c = D(p, '„Polenta“ löschen?');
    await c.waitFor();
    const t = await c.innerText();
    check(!/Feld|Vorlage/.test(t), 'Schritt 5: einfache Bestätigung ohne Verwendung', t);
    await c.getByRole('button', { name: 'Löschen' }).click();
    await p.waitForTimeout(100);
    eq(await B(p, 'Polenta').count(), 0, 'Schritt 5: Polenta weg');
  });
  await step('Schritt 6', async () => {
    await B(p, 'Spaghetti Bolognese').click();
    await D(p, 'Gericht bearbeiten').getByRole('button', { name: 'Gericht löschen' }).click();
    const c = p.getByRole('dialog', { name: /Spaghetti Bolognese/ }).last();
    const t = await c.innerText();
    await a.shot('f03-loeschen-warnung');
    check(/1 Feld\b/.test(t) && /1 Vorlage/.test(t) && /Nr\. 0\b/.test(t), 'Schritt 6: Warnung mit «1 Feld», «1 Vorlage», «Nr. 0»', t);
    await c.getByRole('button', { name: 'Abbrechen' }).click();
    await p.waitForTimeout(100);
    if (await D(p, 'Gericht bearbeiten').count()) await D(p, 'Gericht bearbeiten').getByRole('button', { name: 'Abbrechen' }).click();
    eq(await B(p, 'Spaghetti Bolognese').count(), 1, 'Schritt 6: nach Abbrechen vorhanden');
    await B(p, 'Spaghetti Bolognese').click();
    await D(p, 'Gericht bearbeiten').getByRole('button', { name: 'Gericht löschen' }).click();
    await p.getByRole('dialog', { name: /Spaghetti Bolognese/ }).last().getByRole('button', { name: 'Löschen' }).click();
    await p.waitForTimeout(100);
    eq(await B(p, 'Spaghetti Bolognese').count(), 0, 'Schritt 6: entfernt');
  });
  await step('Schritt 7', async () => {
    await navTo(p, 'Woche');
    eq(await fieldNames(p, 'Montag Mittag'), [], 'Schritt 7: Mo M leer');
    await navTo(p, 'Mehr');
    await p.getByRole('link', { name: /Vorlagen/ }).first().click();
    await p.getByRole('link', { name: /Beispielwoche/ }).click();
    await p.waitForTimeout(100);
    const t = await p.locator('#main').innerText();
    check(!/Spaghetti Bolognese/.test(t), 'Schritt 7: Vorlage ohne Spaghetti Bolognese');
    await a.shot('f03-vorlage-vorschau');
  });
  const small = await L.smallTargets(p);
  check(small.length === 0, 'NFR-16 Touch-Ziele (Vorlage-Vorschau)', small.slice(0, 6));
  await navTo(p, 'Gerichte');
  const con = await L.contrastIssues(p);
  check(con.length === 0, 'NFR-15 Kontrast (Gerichte)', con.slice(0, 6));
  const small2 = await L.smallTargets(p);
  check(small2.length === 0, 'NFR-16 Touch-Ziele (Gerichte)', small2.slice(0, 6));
}

async function f10(a) {
  const p = a.page;
  L.begin('F10', a.vp + ' ' + a.scheme);
  await a.go();
  await L.seed(p, [['template', 'Beispielwoche', '2026-12-07'], ['add', '2026-12-14', 'M', 'Pizza']]);
  const kw50 = await weekContent(p);
  let after2;
  await step('Schritt 1–2', async () => {
    await L.weekAction(p, 'Woche kopieren');
    const d = D(p, 'Woche kopieren');
    const t = await d.innerText();
    check(/KW 51/.test(t), 'Schritt 1: Ziel nächste Woche (KW 51) vorgegeben', t.slice(0, 200));
    await d.getByRole('radio', { name: 'Ergänzen' }).click();
    await a.shot('f10-kopieren');
    await d.getByRole('button', { name: 'Kopieren' }).click();
    await B(p, 'Zur Woche wechseln').click();
    eq(await h1(p), 'KW 51 · 14.–20. Dez. 2026', 'Schritt 2: KW 51 angezeigt');
    after2 = await weekContent(p);
    eq(after2['Montag Mittag'], ['Pizza', 'Spaghetti Bolognese', 'Gemischter Salat'], 'Schritt 2: Mo M');
    const exp = { ...kw50, 'Montag Mittag': ['Pizza', 'Spaghetti Bolognese', 'Gemischter Salat'] };
    eq(after2, exp, 'Schritt 2: übrige 13 Felder wie Beispielwoche');
  });
  await step('Schritt 3', async () => {
    await L.weekAction(p, 'Woche leeren');
    const d = D(p, 'Alle 14 Felder der KW 51 leeren?');
    await d.waitFor();
    await a.shot('f10-leeren-frage');
    await d.getByRole('button', { name: 'Abbrechen' }).click();
    eq(await weekContent(p), after2, 'Schritt 3: nach Abbrechen unverändert');
    const fk = await p.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent);
    check(/Wochenaktionen/.test(fk || ''), 'Fokus nach Abbrechen zurück auf «Wochenaktionen»', fk);
    await L.weekAction(p, 'Woche leeren');
    await D(p, 'Alle 14 Felder der KW 51 leeren?').getByRole('button', { name: 'Leeren' }).click();
    eq(await weekContent(p), {}, 'Schritt 3: leer');
  });
  await step('Schritt 4', async () => {
    await B(p, 'Rückgängig').click();
    eq(await weekContent(p), after2, 'Schritt 4: Zustand von Schritt 2');
  });
  await step('Schritt 5', async () => {
    await L.weekAction(p, 'Woche leeren');
    await D(p, 'Alle 14 Felder der KW 51 leeren?').getByRole('button', { name: 'Leeren' }).click();
    eq(await weekContent(p), {}, 'Schritt 5: leer');
    await B(p, 'Wochenaktionen').click();
    const dis = await D(p, 'Wochenaktionen').getByRole('button', { name: 'Woche leeren' }).isDisabled();
    check(dis, 'Schritt 5: «Woche leeren» deaktiviert');
    await a.shot('f10-aktionen-leer');
    await p.keyboard.press('Escape');
    await B(p, 'Vorherige Woche').click();
    eq(await weekContent(p), kw50, 'Schritt 5: KW 50 unverändert');
  });
}

async function f7(a) {
  const p = a.page;
  L.begin('F7', a.vp + ' ' + a.scheme);
  await a.go();
  await L.seed(p, [
    ['add', '2026-12-07', 'M', 'Spaghetti Bolognese'],
    ['add', '2026-12-07', 'M', 'Gemischter Salat'],
    ['add', '2026-12-07', 'A', 'Brot & Käse'],
    ['add', '2026-12-11', 'A', 'Pizza'],
  ]);
  let f1;
  await step('Schritt 1', async () => {
    await B(p, 'Wochenaktionen').click();
    f1 = await L.download(p, () => D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click());
    eq(f1.name, 'wochentisch-KW50-2026.ics', 'Schritt 1: Dateiname');
    const t = f1.text;
    eq((t.match(/BEGIN:VEVENT/g) || []).length, 3, 'Schritt 1: 3 VEVENT');
    for (const s of ['UID:20261207-M@wochentisch', 'DTSTART;TZID=Europe/Zurich:20261207T120000', 'DTEND;TZID=Europe/Zurich:20261207T124500', 'SUMMARY:Mittag: Spaghetti Bolognese\\, Gemischter Salat', 'UID:20261207-A@wochentisch', 'DTSTART;TZID=Europe/Zurich:20261207T183000', 'UID:20261211-A@wochentisch', 'X-WR-CALNAME:Wochentisch', 'BEGIN:VTIMEZONE', 'TZID:Europe/Zurich', 'TRANSP:TRANSPARENT', 'SUMMARY:Abend: Brot & Käse'])
      check(t.includes(s), 'Schritt 1: enthält ' + s);
    const lines = t.split('\r\n');
    check(!/[^\r]\n/.test(t) && t.endsWith('\r\n'), 'Schritt 1: CRLF');
    check(lines.every((l) => Buffer.byteLength(l) <= 75), 'Schritt 1: Zeilen ≤ 75 Oktette', lines.filter((l) => Buffer.byteLength(l) > 75));
  });
  await step('Schritt 2', async () => {
    await navTo(p, 'Mehr');
    for (const [n, v] of [['Mittag', '11:45'], ['Abend', '19:00'], ['Dauer', '60'], ['Name in der Datei', 'Familie; Essen']]) { // (Entwicklung, Iteration 3: Feld «Name in der Datei (optional)», vorher «Kalendername», US-28 AK1 in Anforderungen 1.3; Präfix, weil der Name als RegExp dient)
      const el = p.getByRole(n === 'Dauer' ? 'spinbutton' : 'textbox', { name: new RegExp('^' + n) }).first();
      await el.fill(v);
      await el.press('Tab');
    }
    await p.waitForTimeout(100);
    await a.shot('f07-einstellungen');
  });
  await step('Schritt 3', async () => {
    await navTo(p, 'Woche');
    await B(p, 'Wochenaktionen').click();
    const f = await L.download(p, () => D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click());
    const t = f.text;
    const uids = (x) => (x.match(/UID:.*/g) || []).sort();
    eq(uids(t), uids(f1.text), 'Schritt 3: gleiche UIDs');
    for (const s of ['DTSTART;TZID=Europe/Zurich:20261207T114500', 'DTEND;TZID=Europe/Zurich:20261207T124500', 'DTSTART;TZID=Europe/Zurich:20261207T190000', 'DTEND;TZID=Europe/Zurich:20261207T200000', 'X-WR-CALNAME:Familie\\; Essen']) check(t.includes(s), 'Schritt 3: enthält ' + s);
  });
  await step('Schritt 4', async () => {
    await navTo(p, 'Mehr');
    const el = p.getByRole('textbox', { name: /^Abend/ }).first();
    await el.fill('25:00');
    await el.press('Tab');
    await p.waitForTimeout(100);
    const inv = await el.getAttribute('aria-invalid');
    const desc = await el.evaluate((e) => (e.getAttribute('aria-describedby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' '));
    check(inv === 'true' && desc.trim().length > 0, 'Schritt 4: Fehlermeldung am Feld', { inv, desc });
    await a.shot('f07-fehler-zeit');
    const j = JSON.parse(await L.stored(p));
    check(JSON.stringify(j.settings).includes('19:00'), 'Schritt 4: gespeicherter Wert bleibt 19:00', j.settings);
  });
  await step('Schritt 5', async () => {
    await navTo(p, 'Woche');
    await B(p, 'Nächste Woche').click();
    await B(p, 'Wochenaktionen').click();
    check(await D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).isDisabled(), 'Schritt 5: Export deaktiviert');
    await p.keyboard.press('Escape');
  });
  // F7b: navigator.share gestubbt
  L.begin('F7b', a.vp + ' ' + a.scheme);
  await step('F7b share', async () => {
    await B(p, 'Vorherige Woche').click();
    await p.evaluate(() => {
      window.__shared = null;
      navigator.canShare = (d) => !!d?.files;
      navigator.share = async (d) => {
        window.__shared = { n: d.files?.length, type: d.files?.[0]?.type, name: d.files?.[0]?.name };
      };
    });
    await B(p, 'Wochenaktionen').click();
    await D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click();
    await p.waitForTimeout(200);
    const s = await p.evaluate(() => window.__shared);
    check(s && s.type && s.type.startsWith('text/calendar'), 'F7b: Datei text/calendar an navigator.share', s);
  });
}

for (const scheme of schemes) {
  for (const vp of ['V1', 'V2', 'V3']) {
    console.log(`--- ${vp} ${scheme}`);
    const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
    const a = await L.openApp(browser, server, vp, { scheme });
    if (!only || only.includes('f1')) {
    await step('F1', () => f1(a));
    await step('F2', () => f2a(a));
    await step('F8', () => f8(a, async () => L.openApp(browser, server, vp, { scheme })));
    await step('F2-7', () => f2b(a));
    }
    await a.close();
    for (const fn of [f3, f10, f7].filter((f) => !only || only.includes(f.name))) {
      const x = await L.openApp(browser, server, vp, { scheme });
      await step(fn.name, () => fn(x));
      await x.close();
    }
  }
}
const bad = L.saveResults('flows-a-' + schemes.join('-'));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
