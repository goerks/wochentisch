// QA: F9 (offline, Service Worker) und F12 (Wochenbeginn Freitag Abend) inkl. F12b/c/d
// Aufruf: node tests/qa/flows-c.mjs [light|dark|both]   (ONLY=f9,f12,f12x)
import * as L from './qa-lib.mjs';
const { B, D, check, eq, step, h1, weekContent, navTo, scanFile, reviewTable, note } = L;

const schemes = (process.argv[2] || 'both') === 'both' ? ['light', 'dark'] : [process.argv[2]];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const server = await L.startServer();
const browser = await L.launch();

async function f9(a) {
  const p = a.page;
  L.begin('F9', a.vp + ' ' + a.scheme);
  await a.go();
  await L.seed(p, [], { welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true });
  await p.evaluate(() => Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise((r) => setTimeout(() => r(false), 8000))])).then((ok) => check(ok, 'Schritt 1: serviceWorker.ready'));
  await p.waitForTimeout(500);
  const controlled = await p.evaluate(async () => {
    if (!navigator.serviceWorker.controller) await new Promise((r) => setTimeout(r, 1000));
    return !!navigator.serviceWorker.controller;
  });
  // Erste Seite ist evtl. noch nicht kontrolliert: einmal neu laden (online)
  if (!controlled) await a.reload();
  await a.ctx.setOffline(true);
  const failedBefore = a.log.failed.length;
  await step('Schritt 3', async () => {
    await a.reload();
    eq(await h1(p), 'KW 50 · 7.–13. Dez. 2026', 'Schritt 3: Kopfzeile offline');
    eq(await p.getByRole('group').filter({ has: p.getByRole('button', { name: /^Hinzufügen: / }) }).count(), 14, 'Schritt 3: 14 Felder offline');
    await a.shot('f09-offline');
  });
  await step('Schritt 4', async () => {
    await L.addViaPicker(p, 'Montag Mittag', ['Spaghetti Bolognese', 'Gemischter Salat']);
    await L.addViaPicker(p, 'Freitag Abend', ['Pizza']);
  });
  await step('Schritt 5', async () => {
    const r = await scanFile(p, L.FIX('scan-schraeg.jpg'));
    eq(r.state, 'review', 'Schritt 5: Prüfansicht offline (Worker + js-aruco2 aus Cache)');
  });
  await step('Schritt 6', async () => {
    await navTo(p, 'Drucken');
    await p.getByRole('radio', { name: 'Wochenraster' }).click();
    check(await p.getByRole('region', { name: 'Vorschau' }).locator('svg').count(), 'Schritt 6: Raster-Vorschau mit Markern offline');
    await navTo(p, 'Woche');
    await B(p, 'Wochenaktionen').click();
    const f = await L.download(p, () => D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click());
    eq(f.name, 'wochentisch-KW50-2026.ics', 'Schritt 6: iCal offline');
  });
  const ownFailed = a.log.failed.slice(failedBefore).filter((u) => !/^blob:/.test(u));
  eq(ownFailed, [], 'Schritt 3–6: keine fehlgeschlagenen Requests für eigene Ressourcen');
  await a.ctx.setOffline(false);
  await step('Schritt 7', async () => {
    await a.reload();
    eq(await weekContent(p), { 'Montag Mittag': ['Spaghetti Bolognese', 'Gemischter Salat'], 'Freitag Abend': ['Pizza'] }, 'Schritt 7: Daten vorhanden');
  });
  // Cache-Inhalt
  const cached = await p.evaluate(async () => {
    const out = [];
    for (const k of await caches.keys()) for (const r of await (await caches.open(k)).keys()) out.push(new URL(r.url).pathname);
    return { keys: await caches.keys(), files: out };
  });
  for (const need of ['/vendor/js-aruco2/aruco.js', '/vendor/js-aruco2/cv.js', '/js/scan-worker.js', '/icons/icon-192.png', '/manifest.webmanifest', '/css/print.css'])
    check(cached.files.includes(need), 'NFR-11: im Cache ' + need);
  check(cached.keys.every((k) => /\d|dev|v/.test(k)), 'NFR-12: Cache-Name versioniert', cached.keys);
}

// ---------- F12 ----------
const ws = async (p, day, meal) => {
  const d = D(p, 'Wochenbeginn');
  if (!(await d.count())) {
    await navTo(p, 'Mehr');
    await p.getByRole('button', { name: /^Wochenbeginn/ }).first().click();
    await d.waitFor();
  }
  if (day) await d.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' }).getByRole('radio', { name: day, exact: true }).check();
  if (meal) await d.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: meal, exact: true }).click();
  await p.waitForTimeout(80);
  return (await d.getByRole('status').filter({ hasText: 'Deine Woche' }).innerText()).trim();
};
const mealsOf = (s) => JSON.stringify(JSON.parse(s).meals);
const S12 = {
  '2026-12-04': { M: ['Tomatensuppe'], A: ['Ofenpoulet'] },
  '2026-12-06': { A: ['Resteessen'] },
  '2026-12-07': { M: ['Spaghetti Bolognese'] },
  '2026-12-11': { M: ['Brot & Käse'], A: ['Ofenpoulet'] },
  '2026-12-13': { A: ['Resteessen'] },
  '2026-12-14': { M: ['Spaghetti Bolognese'] },
  '2026-12-18': { M: ['Brot & Käse'] },
};
async function mealsByName(p) {
  return p.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('wochentisch:data'));
    const nm = Object.fromEntries(s.dishes.map((d) => [d.id, d.name]));
    const out = {};
    for (const [date, m] of Object.entries(s.meals)) for (const [k, ids] of Object.entries(m)) if (ids.length) (out[date] ||= {})[k] = ids.map((i) => nm[i]);
    return out;
  });
}

async function f12(a) {
  const p = a.page;
  L.begin('F12', a.vp + ' ' + a.scheme);
  await a.go();
  await L.seed(p, [], { welcomeDone: true, installHintUntil: '2099-01-01' });
  await step('Schritt 1', async () => {
    await L.addViaPicker(p, 'Montag Mittag', ['Spaghetti Bolognese']);
    await L.addViaPicker(p, 'Freitag Abend', ['Pizza']);
    await B(p, 'Vorherige Woche').click();
    eq(await h1(p), 'KW 49 · 30. Nov.–6. Dez. 2026', 'Schritt 1: Vorwoche');
    await L.addViaPicker(p, 'Freitag Mittag', ['Tomatensuppe']);
    await L.addViaPicker(p, 'Freitag Abend', ['Ofenpoulet']);
    await L.addViaPicker(p, 'Sonntag Abend', ['Resteessen']);
    await B(p, 'Heute').click();
    eq(await mealsByName(p), { '2026-12-04': { M: ['Tomatensuppe'], A: ['Ofenpoulet'] }, '2026-12-06': { A: ['Resteessen'] }, '2026-12-07': { M: ['Spaghetti Bolognese'] }, '2026-12-11': { A: ['Pizza'] } }, 'Schritt 1: gespeichert');
  });
  await step('Schritt 2', async () => {
    const before = await L.stored(p);
    const tplBefore = JSON.stringify(JSON.parse(before).templates);
    eq(await ws(p), 'Deine Woche: Mo Mittag – So Abend', 'Schritt 2: Vorschau Vorgabe');
    await a.shot('f12-wochenbeginn');
    eq(await ws(p, 'Freitag'), 'Deine Woche: Fr Mittag – Do Abend', 'Schritt 2: Vorschau Freitag');
    eq(await ws(p, null, 'Abend'), 'Deine Woche: Fr Abend – Fr Mittag', 'Schritt 2: Vorschau Fr Abend');
    const live = await D(p, 'Wochenbeginn').getByRole('status').filter({ hasText: 'Deine Woche' }).getAttribute('aria-live');
    check(live === 'polite' || live === null, 'US-36 AK2: aria-live/status für Vorschau', live);
    const all = (await p.locator('body').innerText()) + (await p.getByRole('status').allInnerTexts()).join(' ');
    check(/bleiben an ihrem Datum/.test(all) && /neues Wochenraster/.test(all), 'Schritt 2: Hinweis «bleiben an ihrem Datum» / «neues Wochenraster»');
    check(/Gespeichert/.test(all), 'US-36 AK3: Bestätigung «Gespeichert»');
    await a.shot('f12-wochenbeginn-fr-abend');
    const after = await L.stored(p);
    eq(mealsOf(after), mealsOf(before), 'Schritt 2: Mahlzeiten byte-gleich');
    eq(JSON.stringify(JSON.parse(after).templates), tplBefore, 'Schritt 2: Vorlagen byte-gleich');
    eq(JSON.parse(after).settings.weekStart, { day: 4, meal: 'A' }, 'Schritt 2: Einstellung');
    await p.keyboard.press('Escape');
  });
  const EXP3 = { 'Freitag Abend': ['Ofenpoulet'], 'Sonntag Abend': ['Resteessen'], 'Montag Mittag': ['Spaghetti Bolognese'] };
  await step('Schritt 3', async () => {
    await navTo(p, 'Woche');
    eq(await h1(p), 'KW 50 · 4.–11. Dez. 2026', 'Schritt 3: Überschrift');
    const lay = await p.evaluate(() => ({ scrollY, h1: Math.round(document.querySelector('h1').getBoundingClientRect().top), tabBottom: Math.round(document.querySelector('.tabbar').getBoundingClientRect().bottom), ih: innerHeight }));
    check(lay.scrollY === 0 && lay.h1 >= 0 && lay.tabBottom === lay.ih, 'Schritt 3: Seite nicht verschoben (Kopfzeile sichtbar, Tab-Leiste unten)', lay);
    const order = await p.evaluate(() => [...document.querySelectorAll('[role=group][aria-label]')].filter((g) => g.querySelector('[aria-label^="Hinzufügen"]')).map((g) => g.getAttribute('aria-label') + '|' + (document.getElementById(g.getAttribute('aria-describedby'))?.textContent || '')));
    eq(order.length, 14, 'Schritt 3: 14 Felder');
    check(/^Freitag Abend\|4\. Dez/.test(order[0]) && /^Freitag Mittag\|11\. Dez/.test(order[13]), 'Schritt 3: Reihenfolge Fr Abend (4.) … Fr Mittag (11.) (DOM/VoiceOver)', [order[0], order[13]]);
    eq(await weekContent(p), EXP3, 'Schritt 3: Inhalt');
    const td = await p.evaluate(() => [...document.querySelectorAll('[role=group].today, [role=group][class*=today]')].map((g) => g.getAttribute('aria-label')));
    if (a.vp === 'V2') eq(td, ['Mittwoch Mittag', 'Mittwoch Abend'], 'Schritt 3: Heute-Markierung');
    else {
      const days = await p.evaluate(() => [...document.querySelectorAll('.day.today, [data-day].today')].map((d) => d.getAttribute('data-day')));
      eq(days, ['2026-12-09'], 'Schritt 3: Heute-Markierung (Tag 9. Dez.)');
    }
    eq(await B(p, 'Heute').count(), 0, 'Schritt 3: «Heute» nicht aktiv');
    await a.shot('f12-woche');
    if (a.vp !== 'V2') await L.noHScroll(p);
    else {
      const r = await p.evaluate(() => [...document.querySelectorAll('[role=group][aria-label]')].filter((c) => c.getBoundingClientRect().bottom > innerHeight - 60).length);
      eq(r, 0, 'V2: 14 Felder ohne Scrollen (Fr-Abend-Raster)');
    }
    const clip = await L.clippedTexts(p, '#main');
    check(clip.length === 0, 'keine abgeschnittenen Texte (Fr-Abend-Woche)', clip.slice(0, 5));
  });
  await step('Schritt 4', async () => {
    await B(p, 'Nächste Woche').click();
    eq(await h1(p), 'KW 51 · 11.–18. Dez. 2026', 'Schritt 4: KW 51');
    eq(await weekContent(p), { 'Freitag Abend': ['Pizza'] }, 'Schritt 4: KW 51 Inhalt');
    eq(await p.locator('[role=group].today, .day.today').count(), 0, 'Schritt 4: keine Heute-Markierung');
    await B(p, 'Vorherige Woche').click();
    await B(p, 'Vorherige Woche').click();
    eq(await h1(p), 'KW 49 · 27. Nov.–4. Dez. 2026', 'Schritt 4: KW 49');
    eq(await weekContent(p), { 'Freitag Mittag': ['Tomatensuppe'] }, 'Schritt 4: KW 49 Inhalt');
    await B(p, 'Heute').click();
    eq(await h1(p), 'KW 50 · 4.–11. Dez. 2026', 'Schritt 4: Heute');
  });
  await step('Schritt 5', async () => {
    await L.addViaPicker(p, 'Freitag Mittag', ['Brot & Käse']);
    await B(p, 'Wochenaktionen').click();
    const f = await L.download(p, () => D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click());
    eq(f.name, 'wochentisch-KW50-2026.ics', 'Schritt 5: Dateiname');
    eq((f.text.match(/BEGIN:VEVENT/g) || []).length, 4, 'Schritt 5: 4 VEVENT');
    for (const s of ['UID:20261204-A@wochentisch', 'DTSTART;TZID=Europe/Zurich:20261204T183000', 'DTEND;TZID=Europe/Zurich:20261204T191500', 'SUMMARY:Abend: Ofenpoulet', 'UID:20261206-A@wochentisch', 'UID:20261207-M@wochentisch', 'DTEND;TZID=Europe/Zurich:20261207T124500', 'UID:20261211-M@wochentisch', 'SUMMARY:Mittag: Brot & Käse'])
      check(f.text.includes(s), 'Schritt 5: enthält ' + s);
    check(!f.text.includes('20261204-M') && !f.text.includes('20261211-A'), 'Schritt 5: ohne 4.12. M und 11.12. A');
  });
  await step('Schritt 6', async () => {
    await L.weekAction(p, 'Als Vorlage speichern');
    const d = D(p, 'Als Vorlage speichern');
    eq(await d.getByRole('textbox').inputValue(), 'Vorlage KW 50', 'Schritt 6: Vorschlag');
    await d.getByRole('textbox').fill('Freitagswoche');
    await d.getByRole('button', { name: 'Speichern' }).click();
    await B(p, 'Nächste Woche').click();
    await L.weekAction(p, 'Vorlage anwenden');
    const v = D(p, 'Vorlage anwenden');
    await v.getByRole('button', { name: /Freitagswoche/ }).click();
    await v.getByRole('button', { name: 'Ergänzen' }).click();
    const m = await mealsByName(p);
    eq([m['2026-12-11']?.A, m['2026-12-13']?.A, m['2026-12-14']?.M, m['2026-12-18']?.M], [['Pizza', 'Ofenpoulet'], ['Resteessen'], ['Spaghetti Bolognese'], ['Brot & Käse']], 'Schritt 6: Ergänzen KW 51');
    await B(p, 'Rückgängig').click();
    await p.waitForTimeout(100);
    eq(await weekContent(p), { 'Freitag Abend': ['Pizza'] }, 'Schritt 6: nach Rückgängig');
  });
  await step('Schritt 7', async () => {
    await B(p, 'Heute').click();
    await L.weekAction(p, 'Woche kopieren');
    const d = D(p, 'Woche kopieren');
    check((await d.innerText()).includes('KW 51 · 11.–18. Dez. 2026'), 'Schritt 7: Ziel-Vorgabe «KW 51 · 11.–18. Dez. 2026»');
    check(await d.getByRole('radio', { name: 'Ersetzen' }).count(), 'Schritt 7: Frage Ersetzen/Ergänzen');
    await d.getByRole('radio', { name: 'Ersetzen' }).click();
    await d.getByRole('button', { name: 'Kopieren' }).click();
    await B(p, 'Zur Woche wechseln').click();
    eq(await h1(p), 'KW 51 · 11.–18. Dez. 2026', 'Schritt 7: KW 51');
    eq(await mealsByName(p), S12, 'Schritt 7: Datenstand S12');
  });
  await step('Schritt 8', async () => {
    await B(p, 'Heute').click();
    await navTo(p, 'Drucken');
    await L.closeGuideIfOpen(p, 'Anleitung Drucken');
    await p.getByRole('radio', { name: 'Wochenübersicht' }).click();
    await p.waitForTimeout(150);
    const pv = p.getByRole('region', { name: 'Vorschau' });
    const t = await pv.textContent();
    check(t.includes('KW 50 · 4.–11. Dez. 2026'), 'Schritt 8: Titel Übersicht', t.replace(/\s+/g, ' ').slice(0, 200));
    for (const n of ['Ofenpoulet', 'Resteessen', 'Spaghetti Bolognese', 'Brot & Käse']) check(t.includes(n), 'Schritt 8: Übersicht enthält ' + n);
    check(!t.includes('Tomatensuppe'), 'Schritt 8: ohne Tomatensuppe');
    await a.shot('f12-uebersicht');
    await B(p, 'Drucken').click();
    await p.getByRole('radio', { name: 'Wochenraster' }).click();
    await p.waitForTimeout(150);
    const r = await pv.textContent();
    check(/Wochenbeginn: Freitag Abend/.test(r), 'Schritt 8: Raster «Wochenbeginn: Freitag Abend»');
    const days = r.replace(/Wochenbeginn: Freitag Abend/, '').match(/Freitag|Samstag|Sonntag|Montag|Dienstag|Mittwoch|Donnerstag/g) || [];
    eq(days.slice(0, 7), ['Freitag', 'Samstag', 'Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag'], 'Schritt 8: erste Spalte Freitag');
    check(!/\d+\. Dez/.test(r), 'Schritt 8: Raster ohne Datum', r.replace(/\s+/g, ' ').slice(0, 300));
    await a.shot('f12-raster');
  });
  await step('Schritt 9', async () => {
    const r = await scanFile(p, L.FIX('scan-fr-abend.jpg'));
    eq(r.state, 'review', 'Schritt 9: Prüfansicht');
    await p.getByRole('radio', { name: 'Diese Woche' }).click();
    const t = await p.locator('#main').innerText();
    check(t.includes('KW 50 · Fr 4. Dez. Abend – Fr 11. Dez. Mittag'), 'Schritt 9: Ziel-Spanne', t.match(/KW \d+ ·[^\n]*/g));
    check(/5 Kärtchen erkannt/.test(t), 'Schritt 9: «5 Kärtchen erkannt»', t.match(/\d+ Kärtchen erkannt[^\n]*/)?.[0]);
    check(!/Nr\. 22.*(unbekannt|Was steht)/.test(t), 'Schritt 9: keine Frage zu Nr. 22');
    const rt = (await reviewTable(p)).text;
    check(/Fr 4\. Dez\. Abend[\s\S]*Pizza/.test(rt) || /Freitag 4\. Dez\. Abend/.test(rt), 'Schritt 9: Feld Fr 4. Dez. Abend mit Pizza');
    check(/Freitag 4\. Dez\. Abend/.test(rt), 'Schritt 9 / US-39 AK3: Beschriftung «Freitag 4. Dez. Abend» (ausgeschrieben)');
    await a.shot('f12-pruefen');
    await p.getByRole('radio', { name: 'Ersetzen' }).click();
    await B(p, 'Übernehmen').click();
    await p.waitForSelector('body[data-view="woche"]');
    const st = (await p.getByRole('status').allInnerTexts()).join(' ');
    check(/Plan übernommen: 5 Gerichte/.test(st), 'Schritt 9: «Plan übernommen: 5 Gerichte»', st);
    eq(await weekContent(p), { 'Freitag Abend': ['Pizza'], 'Montag Mittag': ['Spaghetti Bolognese', 'Gemischter Salat'], 'Mittwoch Abend': ['Gemischter Salat'], 'Freitag Mittag': ['Tomatensuppe'] }, 'Schritt 9: KW 50 nach Übernehmen');
    const m = await mealsByName(p);
    eq([m['2026-12-04']?.M, m['2026-12-11']?.A, m['2026-12-14']?.M], [['Tomatensuppe'], ['Ofenpoulet'], ['Spaghetti Bolognese']], 'Schritt 9: ausserhalb unverändert');
    await B(p, 'Rückgängig').click();
    eq(await mealsByName(p), S12, 'Schritt 9: Rückgängig = S12');
  });
  await step('Schritt 11', async () => {
    eq(await ws(p, 'Montag', 'Mittag'), 'Deine Woche: Mo Mittag – So Abend', 'Schritt 11: Vorschau');
    await p.keyboard.press('Escape');
    eq(await mealsByName(p), S12, 'Schritt 11: S12');
    await navTo(p, 'Woche');
    eq(await h1(p), 'KW 50 · 7.–13. Dez. 2026', 'Schritt 11: Woche');
    eq(await weekContent(p), { 'Montag Mittag': ['Spaghetti Bolognese'], 'Freitag Mittag': ['Brot & Käse'], 'Freitag Abend': ['Ofenpoulet'], 'Sonntag Abend': ['Resteessen'] }, 'Schritt 11: Inhalt');
    await B(p, 'Wochenaktionen').click();
    const f = await L.download(p, () => D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click());
    eq((f.text.match(/UID:[^\r]*/g) || []).sort(), ['UID:20261207-M@wochentisch', 'UID:20261211-A@wochentisch', 'UID:20261211-M@wochentisch', 'UID:20261213-A@wochentisch'], 'Schritt 11: UIDs');
    check(f.text.includes('DTSTART;TZID=Europe/Zurich:20261211T183000') && f.text.includes('SUMMARY:Abend: Ofenpoulet'), 'Schritt 11: 11.12. Abend');
    await navTo(p, 'Mehr');
    await p.getByRole('link', { name: /Vorlagen/ }).first().click();
    await p.getByRole('link', { name: /Freitagswoche/ }).click();
    await p.waitForTimeout(100);
    const t = await p.locator('#main').innerText();
    note('Vorschau Freitagswoche: ' + t.replace(/\s+/g, ' ').slice(0, 300));
    check(/MITTAG\s+ABEND\s+Mo\s+Ofenpoulet/.test(t) && /Mi\s+Resteessen\s+Spaghetti Bolognese/.test(t) && /So\s+–\s+Brot & Käse/.test(t), 'Schritt 11: Vorschau Freitagswoche ab Montag Mittag', t.slice(0, 200));
    await a.shot('f12-vorlage-vorschau');
  });
}

async function f12x(vp, scheme) {
  // F12b Umbruchtag
  for (const [now, title, today] of [
    ['2026-12-11T10:00:00+01:00', 'KW 50 · 4.–11. Dez. 2026', ['Freitag Mittag']],
    ['2026-12-11T14:00:00+01:00', 'KW 51 · 11.–18. Dez. 2026', ['Freitag Abend']],
  ]) {
    L.begin('F12b', vp + ' ' + scheme + ' ' + now.slice(11, 16));
    const a = await L.openApp(browser, server, vp, { scheme, now });
    await a.go();
    await L.seed(a.page, [['setting', 'weekStart', { day: 4, meal: 'A' }]]);
    eq(await h1(a.page), title, 'F12b: Startwoche');
    eq(await a.page.evaluate(() => [...document.querySelectorAll('[role=group].today, .day.today [role=group]')].map((g) => g.getAttribute('aria-label'))), today, 'F12b: Heute-Markierung (Felder mit heutigem Datum)');
    await a.shot('f12b-' + now.slice(11, 13));
    await a.close();
  }
  // F12c Jahreswechsel
  L.begin('F12c', vp + ' ' + scheme);
  {
    const a = await L.openApp(browser, server, vp, { scheme, now: '2026-12-30T10:00:00+01:00' });
    const p = a.page;
    await a.go();
    await L.seed(p, [['setting', 'weekStart', { day: 4, meal: 'A' }]]);
    eq(await h1(p), 'KW 53 · 25. Dez.–1. Jan. 2027', 'F12c: Bezeichnung');
    await step('F12c', async () => {
      await L.addViaPicker(p, 'Freitag Mittag', ['Pizza']);
      await B(p, 'Wochenaktionen').click();
      const f = await L.download(p, () => D(p, 'Wochenaktionen').getByRole('button', { name: 'In Kalender exportieren' }).click());
      eq(f.name, 'wochentisch-KW53-2026.ics', 'F12c: Dateiname');
      check(f.text.includes('UID:20270101-M@wochentisch'), 'F12c: UID 20270101-M');
      await B(p, 'Nächste Woche').click();
      eq(await h1(p), 'KW 1 · 1.–8. Jan. 2027', 'F12c: nächste Woche');
      await a.shot('f12c-jahreswechsel');
    });
    await a.close();
  }
  // F12d Export/Import und Zurücksetzen
  L.begin('F12d', vp + ' ' + scheme);
  {
    const a = await L.openApp(browser, server, vp, { scheme });
    const p = a.page;
    await a.go();
    await L.seed(p, [['add', '2026-12-04', 'A', 'Ofenpoulet'], ['add', '2026-12-07', 'M', 'Spaghetti Bolognese']]);
    await ws(p, 'Freitag', 'Abend');
    await p.keyboard.press('Escape');
    await navTo(p, 'Mehr');
    const f = await L.download(p, () => B(p, 'Daten exportieren').click());
    const b = await L.openApp(browser, server, vp, { scheme });
    await b.go();
    await L.seed(b.page, []);
    await navTo(b.page, 'Mehr');
    await L.chooseFile(b.page, 'Daten importieren', f.path);
    await D(b.page, 'Daten importieren?').getByRole('button', { name: 'Importieren' }).click();
    await navTo(b.page, 'Woche');
    eq(await h1(b.page), 'KW 50 · 4.–11. Dez. 2026', 'F12d: Wochenbeginn übernommen');
    eq(await weekContent(b.page), { 'Freitag Abend': ['Ofenpoulet'], 'Montag Mittag': ['Spaghetti Bolognese'] }, 'F12d: Woche');
    await navTo(b.page, 'Mehr');
    await B(b.page, 'Alle Daten löschen').click();
    await D(b.page, 'Alle Daten löschen?').getByRole('button', { name: 'Weiter' }).click();
    await D(b.page, 'Wirklich alles löschen?').getByRole('button', { name: 'Endgültig löschen' }).click();
    await b.page.waitForTimeout(200);
    await L.closeWelcomeIfOpen(b.page);
    eq(await ws(b.page), 'Deine Woche: Mo Mittag – So Abend', 'F12d: nach Löschen Montag Mittag');
    await b.close();
    await a.close();
  }
}

for (const scheme of schemes) {
  for (const vp of ['V1', 'V2', 'V3']) {
    console.log(`--- ${vp} ${scheme}`);
    if (!only || only.includes('f9')) {
      const a = await L.openApp(browser, server, vp, { scheme, sw: true });
      await step('f9', () => f9(a));
      await a.close();
    }
    if (!only || only.includes('f12')) {
      const a = await L.openApp(browser, server, vp, { scheme });
      await step('f12', () => f12(a));
      await a.close();
    }
    if (!only || only.includes('f12x')) await step('f12x', () => f12x(vp, scheme));
  }
}
const bad = L.saveResults('flows-c-' + schemes.join('-') + (only ? '-' + only.join('-') : ''));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
