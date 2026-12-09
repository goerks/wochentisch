// QA explorativ: Grenzfälle, Robustheit, Sicherheit, Barrierefreiheit, Foto-Varianten.
// Aufruf: node tests/qa/explorativ.mjs [Teil …]  (Teile: namen, leer, voll, dst, doppelt, zurueck, speicher, import, foto, a11y, sicherheit, bewegung)
import fs from 'node:fs';
import path from 'node:path';
import * as L from './qa-lib.mjs';
const { B, D, check, eq, step, h1, weekContent, navTo, scanFile, reviewTable, note } = L;

const parts = process.argv.slice(2);
const want = (n) => !parts.length || parts.includes(n);
const server = await L.startServer();
const browser = await L.launch();
const open = (vp = 'V1', o = {}) => L.openApp(browser, server, vp, o);

const LONG = 'Grossmutters ausgezeichneter Kartoffelgratin mit Rahm, Käse und frischem Rosmarin'.slice(0, 80);
const XSS = '<img src=x onerror="window.__xss=1">"\'&;\\,🍝 Ç';

async function createDish(p, name, cat = 'Hauptgericht') {
  await navTo(p, 'Gerichte');
  await B(p, 'Neues Gericht').click();
  const d = D(p, 'Neues Gericht');
  await d.getByRole('textbox').fill(name);
  await d.getByRole('radio', { name: cat }).check();
  await d.getByRole('button', { name: 'Speichern' }).first().click();
  await p.waitForTimeout(100);
}

// ---------- Namen: 80 Zeichen, Sonderzeichen, HTML, Emoji ----------
if (want('namen'))
  for (const vp of ['V1', 'V2', 'V3']) {
    L.begin('X-Namen', vp);
    const a = await open(vp);
    const p = a.page;
    await a.go();
    await L.seed(p, []);
    let dialogs = 0;
    p.on('dialog', (d) => {
      dialogs++;
      d.dismiss();
    });
    eq(LONG.length, 80, 'Testname hat 80 Zeichen');
    await step('80 Zeichen', async () => {
      // (Tester, Iteration 2, Nachtest E-D34): Der Hinweis beim Anlegen ersetzt die Vollständigkeit (E-D26) und wird darum hier geprüft.
      await navTo(p, 'Gerichte');
      await B(p, 'Neues Gericht').click();
      const nd = D(p, 'Neues Gericht');
      await nd.getByRole('textbox').fill(LONG.slice(0, 30));
      check(!/Langer Name/.test(await nd.innerText()), 'T-08: bei 30 Zeichen kein Hinweis «Langer Name»');
      await nd.getByRole('textbox').fill(LONG);
      check(/Langer Name/.test(await nd.innerText()) && /gekürzt/.test(await nd.innerText()), 'T-08 (E-D26): Hinweis «Langer Name … gekürzt» bei 80 Zeichen');
      await p.keyboard.press('Escape');
      await nd.waitFor({ state: 'detached' });
      await createDish(p, LONG + 'XYZ');
      const j = JSON.parse(await L.stored(p));
      const d = j.dishes.find((x) => x.name.startsWith('Grossmutters'));
      check(d && d.name.length <= 80, 'US-04 AK3: max. 80 Zeichen (Eingabe 83 → ≤ 80)', d?.name.length);
    });
    await step('XSS-Name', async () => {
      await createDish(p, XSS, 'Spezial');
      const j = JSON.parse(await L.stored(p));
      check(j.dishes.some((x) => x.name === XSS.trim()), 'Sonderzeichen-Name unverändert gespeichert');
    });
    await step('Woche mit langen Namen', async () => {
      await navTo(p, 'Woche');
      await L.addViaPicker(p, 'Montag Mittag', [LONG], 'Grossmutters');
      await B(p, 'Hinzufügen: Montag Mittag').click();
      const d = D(p, 'Montag Mittag');
      await d.getByRole('searchbox').fill('onerror');
      await d.getByRole('button', { name: XSS.trim(), exact: true }).first().click();
      await d.getByRole('button', { name: 'Fertig' }).click();
      // (Entwicklung, Iteration 5) Druckvariante B: 3 statt 4 Kärtchen pro Feld → Hinweis ab dem 4. Gericht
      for (const n of ['Pizza', 'Reis', 'Brot']) await L.addViaPicker(p, 'Montag Abend', [n]);
      await p.waitForTimeout(150);
      eq(await p.evaluate(() => window.__xss), undefined, 'NFR-33: kein Skript aus Namen ausgeführt (Woche)');
      eq(dialogs, 0, 'kein alert/Dialog ausgelöst');
      const shown = await L.fieldNames(p, 'Montag Mittag');
      eq(shown, [LONG, XSS.trim()], 'Namen als Text angezeigt');
      const ov = await p.evaluate(() => [...document.querySelectorAll('[role=group]')].filter((g) => g.scrollWidth > g.clientWidth + 1).map((g) => g.getAttribute('aria-label')));
      eq(ov, [], 'kein horizontaler Überlauf in Feldern mit 80-Zeichen-Namen');
      const hint = await L.G(p, 'Montag Abend').innerText();
      eq(/Passt gedruckt nicht mehr ins Raster/.test(hint), false, '3 Gerichte: noch kein Hinweis');
      await L.addViaPicker(p, 'Montag Abend', ['Gurkensalat']);
      check(/Passt gedruckt nicht mehr ins Raster/.test(await L.G(p, 'Montag Abend').innerText()), 'US-03 AK5: ab 4. Gericht Hinweis');
      if (vp !== 'V2') await L.noHScroll(p);
      await a.shot('x-lange-namen-woche');
    });
    await step('Druck mit langen Namen', async () => {
      await navTo(p, 'Drucken');
      await L.closeGuideIfOpen(p, 'Anleitung Drucken');
      await p.getByRole('radio', { name: 'Kärtchen' }).click();
      await p.waitForTimeout(100);
      const ov = await p.evaluate(() => [...document.querySelectorAll('.c-name')].filter((n) => n.firstElementChild && n.firstElementChild.scrollHeight > n.clientHeight + 1).map((n) => n.textContent.trim()));
      // (Entwicklung, Iteration 2, T-08): Namen bis 30 Zeichen passen garantiert (NFR-23); längere Namen können auf dem
      // Kärtchen gekürzt werden, darauf weist der Dialog beim Anlegen hin. Geprüft wird darum NFR-23 und der Hinweis.
      check(ov.filter((n) => Array.from(n).length <= 30).length === 0, 'NFR-23: Kärtchen-Name bis 30 Zeichen nie abgeschnitten', ov);
      note('Gekürzte lange Namen (> 30 Zeichen, T-08 Hinweis beim Anlegen): ' + JSON.stringify(ov));
      const clamp = await p.evaluate((LONG) => {
        const n = [...document.querySelectorAll('.c-name span')].find((s) => s.textContent.startsWith('Grossmutters'));
        if (!n) return null;
        const r = document.createRange();
        r.selectNodeContents(n);
        const lines = new Set([...r.getClientRects()].map((x) => Math.round(x.top))).size;
        return { lines, fontPt: parseFloat(getComputedStyle(n).fontSize) * 0.75, clipped: n.scrollHeight > n.clientHeight + 1 };
      }, LONG);
      note('80-Zeichen-Kärtchen: ' + JSON.stringify(clamp));
      // (Entwicklung, Iteration 5) Druckvariante B: Kärtchen 35 × 22 mm, kleinste Stufe jetzt 8 pt (vorher 6 pt)
      check(clamp && clamp.fontPt <= 8.01, 'Kärtchen mit 80 Zeichen in kleinster Schrift (T-08: Hinweis beim Anlegen statt Vollständigkeit)', clamp);
      await p.locator('.c-name', { hasText: 'Grossmutters' }).first().scrollIntoViewIfNeeded();
      await a.shot('x-lange-namen-kaertchen');
      await p.getByRole('radio', { name: 'Wochenübersicht' }).click();
      await p.waitForTimeout(150);
      const pv = await p.getByRole('region', { name: 'Vorschau' }).textContent();
      check(pv.includes(XSS.trim()), 'Wochenübersicht zeigt Sonderzeichen-Namen als Text');
      eq(await p.evaluate(() => window.__xss), undefined, 'NFR-33: kein Skript (Druck)');
      await a.shot('x-lange-namen-uebersicht');
    });
    await step('iCal mit Sonderzeichen', async () => {
      await navTo(p, 'Woche');
      await B(p, 'Wochenaktionen').click();
      const f = await L.download(p, () => D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click());
      const lines = f.text.split('\r\n');
      check(lines.every((l) => Buffer.byteLength(l) <= 75), 'iCal: Zeilen ≤ 75 Oktette (Emoji, lange Namen)', lines.filter((l) => Buffer.byteLength(l) > 75));
      const unfolded = f.text.replace(/\r\n[ \t]/g, '');
      check(unfolded.includes('\\;') && unfolded.includes('\\,') && unfolded.includes('\\\\'), 'iCal: ; , \\ maskiert');
      check(unfolded.includes('🍝'), 'iCal: Emoji erhalten (Faltung zerreisst keine UTF-8-Zeichen)');
      check(!f.text.includes('\uFFFD'), 'iCal: gültiges UTF-8 (keine Ersatzzeichen nach Faltung)');
    });
    await a.close();
  }

// ---------- 0 Gerichte ----------
if (want('leer')) {
  for (const vp of ['V1', 'V2']) {
    L.begin('X-0-Gerichte', vp);
    const a = await open(vp);
    const p = a.page;
    await a.go();
    await p.evaluate(async () => {
      const m = await import('/js/model.js');
      const s = m.sampleState();
      s.dishes = [];
      s.templates = [];
      localStorage.setItem('wochentisch:data', JSON.stringify(s));
      localStorage.setItem('wochentisch:ui', JSON.stringify({ welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true }));
    });
    await a.reload();
    await step('0 Gerichte', async () => {
      await navTo(p, 'Gerichte');
      const t = await p.locator('#main').innerText();
      check(t.trim().length > 0, 'Gerichte: leerer Zustand mit Text', t.slice(0, 100));
      await a.shot('x-0-gerichte');
      await navTo(p, 'Woche');
      await B(p, 'Hinzufügen: Montag Mittag').click();
      const d = D(p, 'Montag Mittag');
      await a.shot('x-0-gerichte-auswahl');
      check((await d.innerText()).trim().length > 20, 'Auswahl: leerer Zustand erklärt', (await d.innerText()).slice(0, 120));
      await d.getByRole('button', { name: 'Fertig' }).click();
      await navTo(p, 'Drucken');
      await p.getByRole('radio', { name: 'Kärtchen' }).click();
      await a.shot('x-0-gerichte-druck');
      check(await B(p, 'Drucken').isDisabled(), 'Kärtchendruck: Drucken deaktiviert bei 0 Gerichten');
      await navTo(p, 'Mehr');
      await p.getByRole('link', { name: /Vorlagen/ }).first().click();
      await a.shot('x-0-vorlagen');
    });
    await a.close();
  }
}

// ---------- 240 Gerichte ----------
if (want('voll')) {
  L.begin('X-240-Gerichte', 'V1');
  const a = await open('V1');
  const p = a.page;
  await a.go();
  await p.evaluate(async () => {
    const m = await import('/js/model.js');
    const St = await import('/js/store.js');
    const s = m.sampleState();
    for (let i = s.dishes.length; i < 240; i++) St.createDish(s, { name: 'Testgericht ' + String(i).padStart(3, '0'), cat: ['haupt', 'beilage', 'gemuese', 'kalt', 'spezial'][i % 5] });
    localStorage.setItem('wochentisch:data', JSON.stringify(s));
    localStorage.setItem('wochentisch:ui', JSON.stringify({ welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true }));
  });
  await a.reload();
  await step('240', async () => {
    const j = JSON.parse(await L.stored(p));
    eq(j.dishes.length, 240, '240 Gerichte gesetzt');
    eq(new Set(j.dishes.map((d) => d.card)).size, 240, 'Nummern 0–239 vergeben');
    const t0 = Date.now();
    await navTo(p, 'Gerichte');
    check(Date.now() - t0 < 1500, 'NFR-06: Gerichteliste 240 rendert < 1,5 s', Date.now() - t0);
    await B(p, 'Neues Gericht').click();
    const d = D(p, 'Neues Gericht');
    const txt = await d.innerText();
    await d.getByRole('textbox').fill('Gericht 241');
    await p.waitForTimeout(100);
    await a.shot('x-240-neu');
    const txt2 = await d.innerText();
    check(/Keine Kärtchen-Nummer frei/.test(txt + txt2), 'US-13 AK2: Hinweis «Keine Kärtchen-Nummer frei …» schon im Dialog', (txt2.match(/Kärtchen-Nummer[^\n]*/) || [])[0]);
    await d.getByRole('button', { name: 'Speichern' }).first().click();
    await p.waitForTimeout(150);
    const all = (await p.locator('body').innerText()) + (await p.getByRole('status').allInnerTexts()).join(' ');
    check(/Keine Kärtchen-Nummer frei – dieses Gericht kann nicht gedruckt und gescannt werden/.test(all), 'US-13 AK2: Meldungstext nach Anlegen');
    const j2 = JSON.parse(await L.stored(p));
    const nd = j2.dishes.find((x) => x.name === 'Gericht 241');
    check(nd && (nd.card === null || nd.card === undefined), 'Gericht 241 «ohne Nr.»', nd);
    check(/ohne Nr\./.test(await B(p, 'Gericht 241').innerText()), 'Liste zeigt «ohne Nr.»');
    // Drucken: deaktiviert mit Hinweis
    await navTo(p, 'Drucken');
    await p.getByRole('radio', { name: 'Kärtchen' }).click();
    await p.getByRole('searchbox').fill('Gericht 241');
    await p.waitForTimeout(150);
    const row = await p.locator('#main').innerText();
    note('Druckliste «ohne Nr.»: ' + row.slice(row.indexOf('Gericht 241'), row.indexOf('Gericht 241') + 120).replace(/\n/g, ' | '));
    const sb = p.getByRole('spinbutton', { name: 'Anzahl Gericht 241' });
    check((await sb.count()) === 0 || (await sb.isDisabled()), 'US-17 AK5 / US-41 AK1: «ohne Nr.» nicht wählbar');
    await a.shot('x-240-druck');
    // leere Kärtchen: keine Nummer frei
    await p.getByRole('searchbox').fill('');
    await p.getByRole('checkbox', { name: 'Leere Kärtchen' }).check().catch((e) => note('Leere Kärtchen bei 0 freien Nummern: ' + e.message.split('\n')[0]));
    await p.waitForTimeout(100);
    await a.shot('x-240-leere');
    const t3 = await p.locator('#main').innerText();
    note('Leere Kärtchen bei vollen Nummern: ' + (t3.match(/[^\n]*(frei|Nummer)[^\n]*/g) || []).slice(0, 4).join(' | '));
    const before = await p.evaluate(() => window.__prints);
    if (await B(p, 'Drucken').isEnabled()) {
      await B(p, 'Drucken').click();
      await p.waitForTimeout(150);
      const j3 = JSON.parse(await L.stored(p));
      check(j3.blanks.every((n) => !j3.dishes.some((d) => d.card === n)), 'Reservierte Nummern kollidieren nicht mit Gerichten', j3.blanks);
    }
    // NFR-06: Scroll/Hinzufügen-Zeit
    await navTo(p, 'Woche');
    const t1 = Date.now();
    await L.addViaPicker(p, 'Montag Mittag', ['Testgericht 239']);
    note('Hinzufügen bei 240 Gerichten inkl. Dialog: ' + (Date.now() - t1) + ' ms');
    const lat = await p.evaluate(async () => {
      const b = document.querySelector('[aria-label="Testgericht 239 entfernen"]');
      const t = performance.now();
      b.click();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
      return performance.now() - t;
    });
    check(lat < 100, 'NFR-06: Entfernen reagiert < 100 ms', Math.round(lat));
  });
  await a.close();
}

// ---------- Datum: Jahreswechsel, Sommerzeit ----------
if (want('dst')) {
  L.begin('X-Datum', 'V2');
  for (const [now, title, next] of [
    ['2026-12-28T09:00:00+01:00', 'KW 53 · 28. Dez.–3. Jan. 2027', 'KW 1 · 4.–10. Jan. 2027'],
    ['2026-03-27T09:00:00+01:00', 'KW 13 · 23.–29. März 2026', 'KW 14 · 30. März–5. Apr. 2026'],
    ['2026-10-24T09:00:00+02:00', 'KW 43 · 19.–25. Okt. 2026', 'KW 44 · 26. Okt.–1. Nov. 2026'],
    ['2026-03-29T23:30:00+02:00', 'KW 13 · 23.–29. März 2026', null],
    ['2026-10-25T00:30:00+02:00', 'KW 43 · 19.–25. Okt. 2026', null],
  ]) {
    const a = await open('V2', { now });
    const p = a.page;
    await a.go();
    await L.seed(p, [['add', now.slice(0, 10), 'A', 'Pizza'], ['add', now.slice(0, 10), 'M', 'Reis']]);
    eq(await h1(p), title, `${now}: Bezeichnung`);
    await step('ics ' + now, async () => {
      await B(p, 'Wochenaktionen').click();
      const f = await L.download(p, () => D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click());
      const d = now.slice(0, 10).replace(/-/g, '');
      check(f.text.includes(`DTSTART;TZID=Europe/Zurich:${d}T183000`) && f.text.includes(`DTSTART;TZID=Europe/Zurich:${d}T120000`), `${now}: iCal-Zeiten lokal (DST-Tag)`, f.text.match(/DTSTART[^\r]*/g));
      check(/BEGIN:DAYLIGHT[\s\S]*TZOFFSETTO:\+0200[\s\S]*BEGIN:STANDARD[\s\S]*TZOFFSETTO:\+0100|BEGIN:STANDARD[\s\S]*TZOFFSETTO:\+0100[\s\S]*BEGIN:DAYLIGHT[\s\S]*TZOFFSETTO:\+0200/.test(f.text), `${now}: VTIMEZONE mit Sommer-/Winterzeit`);
      check(/DTSTAMP:\d{8}T\d{6}Z/.test(f.text), `${now}: DTSTAMP in UTC`);
      eq(f.name, `wochentisch-${title.split(' · ')[0].replace(' ', '')}-${title.endsWith('2027') && title.startsWith('KW 1 ') ? 2027 : now.slice(0, 4)}.ics`, `${now}: Dateiname`);
      const t = await weekContent(p);
      check(Object.keys(t).length === 2, `${now}: beide Einträge am richtigen Tag sichtbar`, t);
    });
    if (next) {
      await B(p, 'Nächste Woche').click();
      eq(await h1(p), next, `${now}: nächste Woche`);
      await B(p, 'Vorherige Woche').click();
      eq(await h1(p), title, `${now}: zurück`);
    }
    await a.shot('x-datum-' + now.slice(0, 10));
    await a.close();
  }
  // 52 Wochen vor/zurück navigieren: keine Lücke/Überlappung (Wochenbeginn So Abend)
  const a = await open('V2');
  const p = a.page;
  await a.go();
  await L.seed(p, [['setting', 'weekStart', { day: 6, meal: 'A' }]]);
  const titles = [];
  for (let i = 0; i < 60; i++) {
    titles.push(await h1(p));
    await B(p, 'Nächste Woche').click();
  }
  const kws = titles.map((t) => Number(t.match(/KW (\d+)/)[1]));
  const bad = kws.filter((k, i) => i && !(k === kws[i - 1] + 1 || (k === 1 && kws[i - 1] >= 52)));
  eq(bad, [], 'Wochenbeginn So Abend: 60 Wochen fortlaufende KW');
  note('So-Abend-Wochen um Jahreswechsel: ' + titles.filter((t) => /KW (52|53|1) /.test(t)).join(' | '));
  await a.close();
}

// ---------- Doppelklick, schnelles Tippen ----------
if (want('doppelt')) {
  L.begin('X-Doppelklick', 'V1');
  const a = await open('V1');
  const p = a.page;
  await a.go();
  await L.seed(p, [['template', 'Beispielwoche', '2026-12-07']]);
  await step('Neues Gericht doppelt speichern', async () => {
    await navTo(p, 'Gerichte');
    await B(p, 'Neues Gericht').click();
    const d = D(p, 'Neues Gericht');
    await d.getByRole('textbox').fill('Doppelgericht');
    await d.getByRole('button', { name: 'Speichern' }).last().dblclick();
    await p.waitForTimeout(200);
    const j = JSON.parse(await L.stored(p));
    eq(j.dishes.filter((x) => x.name === 'Doppelgericht').length, 1, 'Doppeltipp «Speichern»: nur 1 Gericht');
    const open = await p.getByRole('dialog').evaluateAll((ds) => ds.map((x) => x.querySelector('h2')?.textContent));
    eq(open, [], 'Doppeltipp «Speichern»: danach kein weiterer Dialog offen (kein «Durchklicken» auf darunterliegendes Element)');
    await a.shot('x-doppeltipp-speichern');
    while (await p.getByRole('dialog').count()) {
      await p.keyboard.press('Escape');
      await p.waitForTimeout(100);
    }
  });
  await step('Hinzufügen doppelt', async () => {
    await L.seed(p, [['template', 'Beispielwoche', '2026-12-07']]);
    await navTo(p, 'Woche');
    await navTo(p, 'Woche');
    await B(p, 'Hinzufügen: Dienstag Mittag').dblclick();
    await p.waitForTimeout(200);
    eq(await p.getByRole('dialog').count(), 1, 'Doppeltipp «Hinzufügen»: genau 1 Dialog');
    await p.getByRole('dialog').first().getByRole('button', { name: 'Fertig' }).click();
    await p.waitForTimeout(100);
    eq(await p.getByRole('dialog').count(), 0, 'danach kein Dialog mehr');
  });
  await step('Woche leeren doppelt', async () => {
    await L.seed(p, [['template', 'Beispielwoche', '2026-12-07']]);
    await navTo(p, 'Woche');
    await L.weekAction(p, 'Woche leeren');
    const d = p.getByRole('dialog').last();
    await d.getByRole('button', { name: 'Leeren' }).dblclick();
    await p.waitForTimeout(200);
    eq(await weekContent(p), {}, 'leer');
    await B(p, 'Rückgängig').click();
    await p.waitForTimeout(100);
    eq(Object.keys(await weekContent(p)).length, 14, 'Rückgängig nach Doppeltipp stellt Woche her');
  });
  await step('Entfernen schnell', async () => {
    await L.seed(p, [['template', 'Beispielwoche', '2026-12-07']]);
    await navTo(p, 'Woche');
    const n = (await weekContent(p))['Montag Mittag'].length;
    const b = p.getByRole('button', { name: 'Spaghetti Bolognese entfernen' }).first();
    await b.dblclick();
    await p.waitForTimeout(150);
    const after = (await weekContent(p))['Montag Mittag'] || [];
    note(`Doppeltipp auf «Spaghetti Bolognese entfernen»: ${n} → ${after.length} Einträge (${after.join(', ')})`);
    check(after.length === n - 1, 'Doppeltipp auf Entfernen entfernt nur einen Eintrag', after);
  });
  await step('Scan Übernehmen doppelt', async () => {
    await L.seed(p, [['template', 'Beispielwoche', '2026-12-07']]);
    await navTo(p, 'Woche');
    await L.seed(p, [['blanks', 0]]);
    const r = await scanFile(p, L.FIX('scan-grau.jpg'));
    const tx = await p.locator('#main').innerText();
    note('scan-grau Zusammenfassung: ' + (tx.match(/\d+ Kärtchen erkannt[^\n]*/) || [''])[0]);
    // Unbekannte ignorieren, falls vorhanden
    // (Entwicklung, Iteration 2: Liste schrumpft nach jedem «Ignorieren», darum immer den ersten Knopf)
    while (await p.getByRole('button', { name: 'Ignorieren' }).count()) await p.getByRole('button', { name: 'Ignorieren' }).first().click();
    await p.getByRole('radio', { name: 'Ergänzen' }).click();
    await B(p, 'Übernehmen').dblclick();
    await p.waitForTimeout(300);
    const w = await weekContent(p);
    const dup = Object.entries(w).filter(([, v]) => v.length !== new Set(v).size);
    eq(dup, [], 'Doppeltipp «Übernehmen» (Ergänzen) übernimmt nur einmal');
  });
  await a.close();
}

// ---------- Zurück-Navigation, Neuladen ----------
if (want('zurueck')) {
  for (const vp of ['V1', 'V2']) {
    L.begin('X-Zurück/Neuladen', vp);
    const a = await open(vp);
    const p = a.page;
    await a.go();
    await L.seed(p, []);
    await step('Zurück', async () => {
      await navTo(p, 'Gerichte');
      await navTo(p, 'Mehr');
      await p.goBack();
      await p.waitForTimeout(150);
      eq(await p.evaluate(() => document.body.dataset.view), 'gerichte', 'Zurück: vorheriger Bereich');
      await navTo(p, 'Woche');
      await B(p, 'Hinzufügen: Montag Mittag').click();
      await p.goBack();
      await p.waitForTimeout(200);
      note('Zurück bei offenem Auswahldialog: Ansicht ' + (await p.evaluate(() => document.body.dataset.view)) + ', Dialoge ' + (await p.getByRole('dialog').count()));
      check((await p.getByRole('dialog').count()) === 0, 'Zurück-Geste bei offenem Dialog schliesst den Dialog (kein Dialog über fremder Ansicht)');
    });
    await step('Neuladen in Prüfansicht', async () => {
      await navTo(p, 'Woche');
      await scanFile(p, L.FIX('scan-schraeg.jpg'));
      const before = await L.stored(p);
      await a.reload();
      eq(await L.stored(p), before, 'Neuladen in der Prüfansicht ändert nichts');
      const v = await p.evaluate(() => document.body.dataset.view + '/' + (document.body.dataset.scanState || ''));
      note('Nach Neuladen in Prüfansicht: ' + v);
      await a.shot('x-neuladen-pruefansicht');
      check(!/review/.test(v), 'kein halber Prüfzustand nach Neuladen');
    });
    await step('Neuladen mit offenem Dialog', async () => {
      await navTo(p, 'Gerichte');
      await B(p, 'Neues Gericht').click();
      await D(p, 'Neues Gericht').getByRole('textbox').fill('Halbfertig');
      await a.reload();
      const j = JSON.parse(await L.stored(p));
      eq(j.dishes.some((d) => d.name === 'Halbfertig'), false, 'abgebrochene Eingabe nicht gespeichert');
      eq(await p.getByRole('dialog').count(), 0, 'kein Dialog nach Neuladen');
    });
    await step('Unbekannte Route', async () => {
      await p.goto(server.url + '/#/gibtsnicht/xyz');
      await p.waitForTimeout(150);
      eq(await p.evaluate(() => location.hash + ' ' + document.body.dataset.view), '#/woche woche', 'unbekannte Route → Woche');
      await p.goto(server.url + '/#/vorlagen/unbekannt');
      await p.waitForTimeout(150);
      const t = await p.locator('#main').innerText();
      note('#/vorlagen/unbekannt → ' + (await p.evaluate(() => location.hash)) + ' «' + t.slice(0, 80).replace(/\n/g, ' ') + '»');
      check(a.log.errors.length === 0, 'unbekannte Vorlage: kein Fehler', a.log.errors);
    });
    await a.close();
  }
}

// ---------- localStorage voll / gesperrt ----------
if (want('speicher')) {
  L.begin('X-Speicher', 'V1');
  {
    const a = await open('V1');
    const p = a.page;
    await a.go();
    await L.seed(p, []);
    await p.evaluate(() => {
      const orig = Storage.prototype.setItem;
      window.__full = true;
      Storage.prototype.setItem = function (k, v) {
        if (window.__full) throw new DOMException('voll', 'QuotaExceededError');
        return orig.call(this, k, v);
      };
    });
    await step('voll', async () => {
      await L.addViaPicker(p, 'Montag Mittag', ['Pizza']);
      const al = (await p.getByRole('alert').allInnerTexts()).join(' ');
      check(/Speichern nicht möglich – bitte Daten exportieren/.test(al), 'NFR-25: Meldung bei vollem Speicher', al);
      eq(await L.fieldNames(p, 'Montag Mittag'), ['Pizza'], 'App bleibt bedienbar (Eintrag sichtbar)');
      await a.shot('x-speicher-voll');
      // Export trotzdem möglich?
      const f = await L.download(p, () => p.getByRole('alert').getByRole('button').first().click()).catch((e) => null);
      check(f && JSON.parse(f.text).meals?.['2026-12-07'], 'Export aus der Fehlermeldung enthält ungespeicherte Änderung');
      await p.evaluate(() => (window.__full = false));
      await L.addViaPicker(p, 'Montag Abend', ['Reis']);
      await p.waitForTimeout(100);
      eq(await p.getByRole('alert').count(), 0, 'Meldung verschwindet, wenn Speichern wieder geht');
      await a.reload();
      eq(await weekContent(p), { 'Montag Mittag': ['Pizza'], 'Montag Abend': ['Reis'] }, 'nach Wiederherstellung alles gespeichert');
    });
    await a.close();
  }
  {
    L.begin('X-Speicher gesperrt', 'V1');
    const a = await open('V1');
    const p = a.page;
    await a.ctx.addInitScript(() => {
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new DOMException('gesperrt', 'SecurityError');
        },
      });
    });
    await a.go();
    await step('gesperrt', async () => {
      eq(await p.getByRole('group').filter({ has: p.getByRole('button', { name: /^Hinzufügen: / }) }).count(), 14, 'App startet trotz gesperrtem localStorage');
      const al = (await p.getByRole('alert').allInnerTexts()).join(' ');
      note('Gesperrter Speicher, Hinweis beim Start: «' + al + '»');
      await L.addViaPicker(p, 'Montag Mittag', ['Pizza']);
      const al2 = (await p.getByRole('alert').allInnerTexts()).join(' ');
      check(/Speichern nicht möglich/.test(al2), 'Gesperrter Speicher: Meldung spätestens beim ersten Speichern', al2);
      await a.shot('x-speicher-gesperrt');
    });
    await a.close();
  }
  {
    L.begin('X-Speicher kaputt', 'V1');
    const a = await open('V1', { init: { 'wochentisch:data': '{"schema":2,"dishes":[{"id":"x","name":123}],"meals":"kaputt"', 'wochentisch:ui': '{"welcomeDone":true}' } });
    const p = a.page;
    await a.go();
    const t = (await p.locator('#banners').innerText()) + (await p.getByRole('status').allInnerTexts()).join(' ');
    check(/Gespeicherte Daten waren beschädigt/.test(t), 'US-32 AK3: Meldung «Gespeicherte Daten waren beschädigt»', t.slice(0, 120));
    eq(await p.getByRole('button', { name: /^Hinzufügen: / }).count(), 14, 'App startet mit Beispieldaten');
    const keys = await p.evaluate(() => Object.keys(localStorage));
    note('Schlüssel nach beschädigtem Start: ' + keys.join(', '));
    await a.close();
  }
  {
    L.begin('X-Speicher neuere Version', 'V1');
    const a = await open('V1', { init: { 'wochentisch:data': '{"schema":99,"dishes":[],"meals":{}}', 'wochentisch:ui': '{"welcomeDone":true}' } });
    const p = a.page;
    await a.go();
    await L.addViaPicker(p, 'Montag Mittag', ['Pizza']).catch(() => {});
    eq(JSON.parse(await L.stored(p)).schema, 99, 'Daten einer neueren Version werden nicht überschrieben');
    await a.shot('x-neuere-version');
    await a.close();
  }
}

// ---------- Import fremder/kaputter Dateien ----------
if (want('import')) {
  L.begin('X-Import', 'V1');
  const a = await open('V1');
  const p = a.page;
  await a.go();
  await L.seed(p, [['add', '2026-12-07', 'M', 'Pizza']]);
  const dir = path.join(L.TMP, 'imp');
  fs.mkdirSync(dir, { recursive: true });
  const base = JSON.parse(await L.stored(p));
  const files = {
    'array.json': '[1,2,3]',
    'null.json': 'null',
    'leer.json': '',
    'bom.json': '\uFEFF' + JSON.stringify(base),
    'bild.json': fs.readFileSync(L.FIX('scan-leer.jpg')),
    'gross.json': JSON.stringify({ ...base, pad: 'x'.repeat(6 * 1024 * 1024) }),
    'xss.json': JSON.stringify({ ...base, dishes: [...base.dishes, { id: 'evil', name: '<img src=x onerror="window.__xss=2">', cat: 'haupt', card: 100 }], templates: [{ id: 't1', name: '<script>window.__xss=3</script>', meals: [] }] }),
    'proto.json': JSON.stringify(base).replace('{', '{"__proto__":{"polluted":1},'),
    'karten.json': JSON.stringify({ ...base, dishes: base.dishes.map((d, i) => ({ ...d, card: i === 0 ? 500 : i === 1 ? -1 : i === 2 ? 3.5 : d.card })) }),
    'kategorie.json': JSON.stringify({ ...base, dishes: base.dishes.map((d, i) => (i === 0 ? { ...d, cat: 'gibtsnicht' } : d)), settings: { ...base.settings, lunch: '99:99', duration: -5, calName: '', weekStart: { day: 9, meal: 'X' } } }),
  };
  for (const [n, c] of Object.entries(files)) {
    fs.writeFileSync(path.join(dir, n), c);
    await step('Import ' + n, async () => {
      await navTo(p, 'Mehr');
      const before = await L.stored(p);
      await L.chooseFile(p, 'Daten importieren', path.join(dir, n));
      await p.waitForTimeout(300);
      const dlg = D(p, 'Daten importieren?');
      let txt = (await p.getByRole('alert').allInnerTexts()).join(' ');
      if (await dlg.count()) {
        txt += ' [Dialog] ' + (await dlg.innerText()).replace(/\n/g, ' ');
        await dlg.getByRole('button', { name: 'Importieren' }).click();
        await p.waitForTimeout(200);
        txt += ' [danach] ' + (await p.getByRole('status').allInnerTexts()).join(' ');
      }
      note(`Import ${n}: ${txt.slice(0, 260)}`);
      eq(await p.evaluate(() => window.__xss), undefined, `Import ${n}: kein Skript ausgeführt`);
      eq(await p.evaluate(() => ({}).polluted), undefined, `Import ${n}: kein Prototype-Pollution`);
      const after = JSON.parse(await L.stored(p));
      const cards = after.dishes.map((d) => d.card).filter((x) => x !== null && x !== undefined);
      check(cards.every((c) => Number.isInteger(c) && c >= 0 && c <= 239), `Import ${n}: nur gültige Nummern 0–239`, cards.filter((c) => !(Number.isInteger(c) && c >= 0 && c <= 239)));
      check(after.dishes.every((d) => typeof d.name === 'string' && d.name.trim() && d.name.length <= 80), `Import ${n}: nur gültige Namen`);
      if (['array.json', 'null.json', 'leer.json', 'bild.json'].includes(n)) eq(await L.stored(p), before, `Import ${n}: abgelehnt, nichts geändert`);
      if (n === 'gross.json') check(/gross|5 MB|zu gross|konnte nicht/i.test(txt), 'NFR-24: Datei > 5 MB mit verständlicher Meldung', txt.slice(0, 120));
      if (n === 'kategorie.json') {
        const s = after.settings;
        check(/^\d\d:\d\d$/.test(s.lunch) && Number(s.lunch.slice(0, 2)) < 24, 'ungültige Mittagszeit bereinigt', s.lunch);
        check(s.duration >= 5 && s.duration <= 240, 'ungültige Dauer bereinigt', s.duration);
        check(s.calName && s.calName.length >= 1, 'leerer Kalendername bereinigt', s.calName);
        check(s.weekStart.day >= 0 && s.weekStart.day <= 6 && /^[MA]$/.test(s.weekStart.meal), 'ungültiger Wochenbeginn bereinigt', s.weekStart);
      }
      if (n === 'xss.json') {
        await navTo(p, 'Gerichte');
        await p.waitForTimeout(100);
        await navTo(p, 'Mehr');
        await p.getByRole('link', { name: /Vorlagen/ }).first().click();
        await p.waitForTimeout(100);
        eq(await p.evaluate(() => window.__xss), undefined, 'XSS über Import: Namen in Listen escaped');
        await a.shot('x-import-xss');
      }
      // Zustand zurück
      await L.seed(p, [['add', '2026-12-07', 'M', 'Pizza']]);
    });
  }
  await a.close();
}

// ---------- Foto-Varianten ----------
if (want('foto')) {
  const EXP = { 'Montag Mittag': ['Spaghetti Bolognese', 'Gemischter Salat'], 'Dienstag Abend': ['Tomatensuppe', 'Brot'], 'Mittwoch Mittag': ['Ofenpoulet', 'Salzkartoffeln', 'Ofengemüse'], 'Freitag Abend': ['Pizza'], 'Sonntag Abend': ['Resteessen'] };
  for (const f of ['qa-neigung35', 'qa-rot90', 'qa-rot180', 'qa-unscharf', 'qa-licht', 'qa-ecke-teilweise', 'qa-feldgrenze']) {
    L.begin('X-Foto', f);
    const a = await open('V2');
    const p = a.page;
    await a.go();
    await L.seed(p, []);
    await step(f, async () => {
      const r = await scanFile(p, L.QFIX(f + '.jpg'));
      const t = await p.locator('#main').innerText();
      const al = (await p.getByRole('alert').allInnerTexts()).join(' ');
      note(`${f}: Zustand ${r.state}, ${r.ms} ms, «${(t.match(/\d+ Kärtchen erkannt[^\n]*/) || [al.slice(0, 120)])[0]}»`);
      await a.shot('x-foto-' + f);
      if (r.state !== 'review') {
        check(f === 'qa-ecke-teilweise', `${f}: Prüfansicht erreicht`, al.slice(0, 160));
        if (f === 'qa-ecke-teilweise') check(/oben rechts/.test(al), 'teilweise verdeckte Ecke: Meldung nennt «oben rechts»', al);
        return;
      }
      await p.getByRole('radio', { name: 'Diese Woche' }).click();
      const ub = B(p, 'Übernehmen');
      if ((await ub.getAttribute('aria-disabled')) === 'true') for (const g of await p.getByRole('button', { name: 'Ignorieren' }).all()) await g.click();
      await ub.click();
      await p.waitForSelector('body[data-view="woche"]');
      const w = await weekContent(p);
      // keine Falschlesung / falsche Feldzuordnung
      const allExp = { ...EXP };
      if (f === 'qa-feldgrenze') allExp['Dienstag Abend'] = ['Tomatensuppe', 'Brot', 'Brot & Käse'];
      const wrong = [];
      for (const [field, names] of Object.entries(w)) for (const n of names) if (!(allExp[field] || []).includes(n) && !(f === 'qa-feldgrenze' && n === 'Lasagne' && /^(Montag|Dienstag) Mittag$/.test(field))) wrong.push(field + ':' + n);
      eq(wrong, [], `${f}: keine Falschlesung / falsche Feldzuordnung (NFR-08/09)`);
      let found = 0;
      let total = 0;
      for (const [field, names] of Object.entries(allExp)) {
        total += names.length;
        found += names.filter((n) => (w[field] || []).includes(n)).length;
      }
      // (Entwicklung, Iteration 2) qa-unscharf: 1 übersehenes Kärtchen ist die Beobachtung B-09 des Testberichts
      // (kein Fehler, Backlog B-11); geprüft wird dort «höchstens 1 übersehen», bei allen anderen Bildern «alle».
      if (f === 'qa-unscharf') {
        check(found >= total - 1, `${f}: höchstens 1 Kärtchen übersehen (${found}/${total}, B-09)`);
        note(`${f}: ${found}/${total} erkannt`);
      } else check(found === total, `${f}: alle Kärtchen erkannt (${found}/${total})`);
      for (const [field, names] of Object.entries(allExp)) if (w[field] && w[field].length === names.length) eq(w[field], names, `${f}: Reihenfolge ${field}`);
      if (f === 'qa-feldgrenze') note('Kärtchen genau auf Feldgrenze (Lasagne): ' + JSON.stringify(Object.entries(w).filter(([, v]) => v.includes('Lasagne')).map(([k]) => k)));
    });
    await a.close();
  }
}

// ---------- Barrierefreiheit ----------
if (want('a11y')) {
  for (const vp of ['V1', 'V2']) {
    for (const scheme of ['light', 'dark']) {
      L.begin('X-A11y', vp + ' ' + scheme);
      const a = await open(vp, { scheme });
      const p = a.page;
      await a.go();
      await L.seed(p, [['template', 'Beispielwoche', '2026-12-07'], ['blanks', 3]]);
      // Kontrast und Touch-Ziele in allen Bereichen
      for (const area of ['Woche', 'Gerichte', 'Scannen', 'Drucken', 'Mehr']) {
        await navTo(p, area);
        await L.closeGuideIfOpen(p, 'Anleitung Drucken');
        await L.closeGuideIfOpen(p, 'Anleitung Scannen');
        await p.waitForTimeout(100);
        // Ganze Seite durchscrollen und Kontrast prüfen
        const issues = [];
        const hmax = await p.evaluate(() => document.getElementById('main').scrollHeight);
        for (let y = 0; y < hmax; y += 600) {
          await p.evaluate((y) => (document.getElementById('main').scrollTop = y), y);
          await p.waitForTimeout(30);
          issues.push(...(await L.contrastIssues(p)));
        }
        const uniq = [...new Map(issues.map((i) => [i.text + i.fg, i])).values()];
        check(uniq.length === 0, `NFR-15 Kontrast ${area}`, uniq.slice(0, 6));
        const small = await L.smallTargets(p);
        check(small.length === 0, `NFR-16 Touch-Ziele ${area}`, small.slice(0, 6));
        // Bedienelemente ohne Namen
        const unnamed = await p.evaluate(() => [...document.querySelectorAll('button, a[href], input, [role=button], [role=radio], [role=checkbox]')].filter((e) => !e.closest('[hidden],.vh') && e.getClientRects().length && !(e.getAttribute('aria-label') || e.textContent.trim() || e.labels?.length || e.getAttribute('aria-labelledby') || e.title)).map((e) => e.outerHTML.slice(0, 80)));
        eq(unnamed, [], `NFR-17 Bedienelemente mit Namen ${area}`);
        const dupIds = await p.evaluate(() => {
          const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
          return [...new Set(ids.filter((x, i) => ids.indexOf(x) !== i))];
        });
        eq(dupIds, [], `doppelte IDs ${area}`);
        const langs = await p.evaluate(() => document.documentElement.lang);
        eq(langs, 'de-CH', 'lang=de-CH');
      }
      // Tab-Reihenfolge Woche
      await navTo(p, 'Woche');
      await p.evaluate(() => document.activeElement?.blur());
      await p.locator('body').focus().catch(() => {});
      const order = [];
      for (let i = 0; i < 14; i++) {
        await p.keyboard.press('Tab');
        order.push(await p.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent?.trim().slice(0, 30)));
      }
      note('Tab-Reihenfolge Woche: ' + order.join(' → '));
      const iPrev = order.indexOf('Vorherige Woche');
      const iAdd = order.findIndex((x) => /^Hinzufügen|entfernen|nach /.test(x || ''));
      check(iPrev >= 0 && (iAdd < 0 || iPrev < iAdd), 'Tab-Reihenfolge: Kopfzeile vor Feldern', order);
      // Fokus sichtbar
      const ring = await p.evaluate(() => {
        const e = document.activeElement;
        const s = getComputedStyle(e);
        return { outline: s.outlineStyle + ' ' + s.outlineWidth, shadow: s.boxShadow };
      });
      check(ring.outline !== 'none 0px' || ring.shadow !== 'none', 'Fokus sichtbar (Tastatur)', ring);
      // Dialog: Fokusfalle, Escape, Rückgabe
      await B(p, 'Wochenaktionen').click();
      const d = D(p, 'Wochenaktionen');
      await d.waitFor();
      let out = 0;
      for (let i = 0; i < 20; i++) {
        await p.keyboard.press('Tab');
        if (!(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('dialog,[role=dialog]')))) out++;
      }
      eq(out, 0, 'Fokusfalle «Wochenaktionen»');
      await p.keyboard.press('Escape');
      await d.waitFor({ state: 'detached' });
      eq(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Wochenaktionen', 'Fokus zurück auf «Wochenaktionen»');
      // Picker: Escape
      await B(p, 'Hinzufügen: Dienstag Mittag').click();
      await p.keyboard.press('Escape');
      await p.waitForTimeout(100);
      eq(await p.getByRole('dialog').count(), 0, 'Auswahldialog mit Escape schliessbar');
      eq(await p.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Hinzufügen: Dienstag Mittag', 'Fokus zurück auf Hinzufügen');
      // Entfernen per Tastatur: Fokus danach
      const rm = B(p, 'Spaghetti Bolognese entfernen').first();
      await rm.focus();
      await p.keyboard.press('Enter');
      await p.waitForTimeout(100);
      const fk = await p.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.tagName);
      check(fk && fk !== 'BODY', 'Fokus nach Entfernen bleibt im Feld', fk);
      // Zoom 200 % (Textgrösse): kein horizontales Scrollen bei V1
      if (vp === 'V1') {
        await p.evaluate(() => (document.documentElement.style.fontSize = '200%'));
        await p.waitForTimeout(150);
        await L.noHScroll(p);
        const clip = await L.clippedTexts(p, '#main');
        check(clip.length === 0, 'NFR-18: Text 200 % ohne abgeschnittene Texte (Woche)', clip.slice(0, 5));
        await a.shot('x-a11y-text200');
        await p.evaluate(() => (document.documentElement.style.fontSize = ''));
      }
      await a.close();
    }
  }
  // Wochenbeginn-Steuerung: Namen gemäss 4.8
  L.begin('X-A11y 4.8', 'V1');
  const a = await open('V1');
  const p = a.page;
  await a.go();
  await L.seed(p, []);
  await navTo(p, 'Mehr');
  eq(await p.getByRole('button', { name: 'Wochenbeginn', exact: true }).count() + (await p.getByRole('link', { name: 'Wochenbeginn', exact: true }).count()), 1, '4.8: «Wochenbeginn» (link/button) mit exaktem Namen');
  note('Name des Wochenbeginn-Knopfs: ' + (await p.getByRole('button', { name: /^Wochenbeginn/ }).first().evaluate((e) => e.textContent.replace(/\s+/g, ' ').trim())));
  await p.getByRole('button', { name: /^Wochenbeginn/ }).first().click();
  const wd = p.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' });
  eq(await wd.getByRole('radio').count(), 7, '4.8: 7 Optionen Wochentag');
  eq(await p.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio').count(), 2, '4.8: 2 Optionen Mahlzeit');
  // Pfeiltasten in radiogroup Mahlzeit
  await p.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: 'Mittag' }).focus();
  await p.keyboard.press('ArrowRight');
  await p.waitForTimeout(100);
  const sel = await p.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: 'Abend' }).getAttribute('aria-checked');
  check(sel === 'true', 'ARIA-Radiogruppe «Mahlzeit» per Pfeiltaste bedienbar', sel);
  const tabs = await p.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio').evaluateAll((r) => r.map((x) => x.tabIndex));
  note('tabIndex der Mahlzeit-Radios: ' + JSON.stringify(tabs));
  await a.close();
}

// ---------- Reduzierte Bewegung ----------
if (want('bewegung')) {
  L.begin('X-Bewegung', 'V1');
  for (const reduced of ['reduce', 'no-preference']) {
    const a = await open('V1', { reduced });
    const p = a.page;
    await a.go();
    await L.seed(p, []);
    await B(p, 'Hinzufügen: Montag Mittag').click();
    const anim = await p.evaluate(() => {
      const out = [];
      for (const e of document.querySelectorAll('*')) {
        const s = getComputedStyle(e);
        const d = parseFloat(s.animationDuration) + parseFloat(s.transitionDuration);
        if (d > 0.01 && (s.animationName !== 'none' || s.transitionProperty !== 'none')) out.push(e.tagName + '.' + e.className + ' ' + s.animationName + ' ' + s.animationDuration + '/' + s.transitionDuration);
      }
      return out.slice(0, 8);
    });
    if (reduced === 'reduce') check(anim.length === 0, 'NFR-19: keine Animationen bei prefers-reduced-motion', anim);
    else note('Animationen ohne reduce: ' + anim.length + ' (' + anim.slice(0, 3).join('; ') + ')');
    await a.close();
  }
}

// ---------- Sicherheit / Datenschutz ----------
if (want('sicherheit')) {
  L.begin('X-Sicherheit', 'V2');
  const a = await open('V2', { sw: true });
  const p = a.page;
  await a.go();
  await L.seed(p, [['template', 'Beispielwoche', '2026-12-07']]);
  for (const area of ['Gerichte', 'Scannen', 'Drucken', 'Mehr', 'Woche']) {
    await navTo(p, area);
    await L.closeGuideIfOpen(p, 'Anleitung Drucken');
    await L.closeGuideIfOpen(p, 'Anleitung Scannen');
  }
  await navTo(p, 'Mehr');
  await p.getByRole('link', { name: 'Datenschutz' }).click();
  await scanFile(p, L.FIX('scan-schraeg.jpg'));
  const origins = [...new Set(a.log.requests.map((u) => (/^(blob|data):/.test(u) ? u.split(':')[0] : new URL(u).origin)))];
  note('Request-Origins: ' + origins.join(', ') + ' (' + a.log.requests.length + ' Requests)');
  eq(a.log.foreign, [], 'NFR-13: keine fremden Origins');
  const csp = await p.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content);
  check(/default-src 'self'/.test(csp || ''), 'CSP default-src self vorhanden', csp);
  check(!/https?:\/\//.test(csp), 'CSP ohne fremde Hosts');
  note('CSP: ' + csp);
  // Wirksamkeit: Inline-Skript, fremdes Bild, fremder fetch
  const errBeforeCsp = a.log.errors.length; // (Tester, Iteration 2): nur Meldungen der CSP-Probe ausnehmen
  const r = await p.evaluate(async () => {
    const out = {};
    const s = document.createElement('script');
    s.textContent = 'window.__inline = 1';
    document.body.append(s);
    out.inline = window.__inline === 1;
    try {
      await fetch('https://example.org/x', { mode: 'no-cors' });
      out.fetch = true;
    } catch {
      out.fetch = false;
    }
    const div = document.createElement('div');
    div.innerHTML = '<img src=x onerror="window.__onerr=1">';
    document.body.append(div);
    await new Promise((r) => setTimeout(r, 300));
    out.onerror = window.__onerr === 1;
    try {
      new Function('return 1')();
      out.eval = true;
    } catch {
      out.eval = false;
    }
    return out;
  });
  eq(r, { inline: false, fetch: false, onerror: false, eval: false }, 'CSP wirksam: Inline-Skript, Event-Handler, eval, fremder fetch blockiert');
  // Foto nicht gespeichert
  const keys = await p.evaluate(async () => ({ ls: Object.keys(localStorage), size: JSON.stringify(localStorage).length, idb: (await indexedDB.databases?.())?.map((d) => d.name) || [], caches: await caches.keys() }));
  note('Speicher nach Scan: ' + JSON.stringify(keys));
  check(keys.size < 50000, 'NFR-10: kein Foto in localStorage', keys.size);
  eq(keys.idb, [], 'NFR-10: keine IndexedDB');
  const cached = await p.evaluate(async () => {
    const out = [];
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(r.url);
    return out.filter((u) => /blob:|\.jpg|scan/.test(u));
  });
  eq(cached.filter((u) => !/scan-worker\.js|scan-logic\.js|scan-client\.js|scan\.js/.test(u)), [], 'NFR-10: kein Foto im Cache');
  // Externe Links
  const links = await p.evaluate(() => [...document.querySelectorAll('a[href^="http"]')].map((a) => a.href));
  note('Externe Links (nur bei Antippen): ' + links.join(', '));
  // Viewport-Meta
  const vpm = await p.evaluate(() => document.querySelector('meta[name=viewport]').content);
  check(!/maximum-scale|user-scalable/.test(vpm), 'NFR-18: Zoom nicht gesperrt', vpm);
  // (Entwicklung, Iteration 2) Erwartete Meldungen der absichtlichen CSP-Prüfung oben nicht als Konsolenfehler zählen:
  // blockiertes Inline-Skript/-Handler, blockierter fremder fetch, 404 für das Testbild «x».
  // (Tester, Iteration 2, Nachtest E-D34): Filter auf die Meldungen ab der CSP-Probe beschränkt; vorher auftretende
  // CSP-Verstösse oder 404 (z. B. fehlende App-Dateien) zählen weiter als Fehler.
  const expected = /Content Security Policy|Refused to connect|example\.org|status of 404/;
  a.log.errors.splice(errBeforeCsp, a.log.errors.length - errBeforeCsp, ...a.log.errors.slice(errBeforeCsp).filter((e) => !expected.test(e)));
  await a.close();
}

const bad = L.saveResults('explorativ' + (parts.length ? '-' + parts.join('-') : ''));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
