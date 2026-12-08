// F7 iCal-Export (+ F7b Teilen-Menü)
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALL, V, setup, teardown, openApp, btn, dialog, seedState, nav, weekAction, stored } from './helpers.mjs';
import { parseIcal } from '../unit/ical-parse.mjs';

before(setup);
after(teardown);

const F7 = [
  ['add', '2026-12-07', 'M', 'Spaghetti Bolognese'],
  ['add', '2026-12-07', 'M', 'Gemischter Salat'],
  ['add', '2026-12-07', 'A', 'Brot & Käse'],
  ['add', '2026-12-11', 'A', 'Pizza'],
];

async function exportIcs(page) {
  const [dl] = await Promise.all([page.waitForEvent('download'), weekAction(page, 'In Kalender exportieren')]);
  const text = fs.readFileSync(await dl.path(), 'utf8');
  return { name: dl.suggestedFilename(), text };
}

async function setField(page, label, value) {
  const f = page.getByRole('textbox', { name: label, exact: true }).or(page.getByRole('spinbutton', { name: label, exact: true }));
  await f.fill(String(value));
  await f.press('Tab');
}

for (const vp of ALL) {
  test(`F7 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, F7);

    // 1
    const a = await exportIcs(page);
    assert.equal(a.name, 'wochentisch-KW50-2026.ics');
    assert.equal((a.text.match(/BEGIN:VEVENT/g) || []).length, 3);
    for (const s of ['UID:20261207-M@wochentisch', 'DTSTART;TZID=Europe/Zurich:20261207T120000', 'DTEND;TZID=Europe/Zurich:20261207T124500', 'SUMMARY:Mittag: Spaghetti Bolognese\\, Gemischter Salat', 'UID:20261207-A@wochentisch', 'DTSTART;TZID=Europe/Zurich:20261207T183000', 'UID:20261211-A@wochentisch', 'X-WR-CALNAME:Wochentisch', 'BEGIN:VTIMEZONE', 'TZID:Europe/Zurich']) assert.ok(a.text.includes(s), s);
    assert.deepEqual(parseIcal(a.text).errors, []);
    await page.getByRole('status').getByText('Kalenderdatei erstellt: wochentisch-KW50-2026.ics. Beim Hinzufügen den Familienkalender wählen.').waitFor();

    // 2 Einstellungen
    await nav(page, 'Mehr');
    await setField(page, 'Mittag', '11:45');
    await setField(page, 'Abend', '19:00');
    await setField(page, 'Dauer', 60);
    await setField(page, 'Name in der Datei (optional)', 'Familie; Essen');
    await page.getByRole('status').getByText('Gespeichert').waitFor();

    // 3
    await nav(page, 'Woche');
    const b = await exportIcs(page);
    const uids = (t) => t.match(/UID:.*/g);
    assert.deepEqual(uids(b.text), uids(a.text));
    for (const s of ['DTSTART;TZID=Europe/Zurich:20261207T114500', 'DTEND;TZID=Europe/Zurich:20261207T124500', 'DTSTART;TZID=Europe/Zurich:20261207T190000', 'DTEND;TZID=Europe/Zurich:20261207T200000', 'X-WR-CALNAME:Familie\\; Essen']) assert.ok(b.text.includes(s), s);

    // 4 ungültig
    await nav(page, 'Mehr');
    await setField(page, 'Abend', '25:00');
    await page.getByText('Bitte eine Uhrzeit zwischen 00:00 und 23:59 eingeben.').waitFor();
    assert.equal(await page.getByRole('textbox', { name: 'Abend', exact: true }).getAttribute('aria-invalid'), 'true');
    const st = await page.evaluate(() => JSON.parse(localStorage.getItem('wochentisch:data')).settings.dinner);
    assert.equal(st, '19:00');
    await setField(page, 'Dauer', 300);
    await page.getByText('Bitte 5 bis 240 Minuten eingeben.').waitFor();

    // 5 leere Woche → Export deaktiviert
    await nav(page, 'Woche');
    await btn(page, 'Nächste Woche').click();
    await btn(page, 'Wochenaktionen').click();
    const d = dialog(page, 'Wochenaktionen');
    assert.equal(await d.getByRole('button', { name: 'In Kalender exportieren' }).isDisabled(), true);
    await d.getByText('Diese Woche ist noch leer.').waitFor();
    await app.finish();
  });
}

test('F7c Feld «Name in der Datei (optional)» leer → kein Fehler, Datei mit X-WR-CALNAME:Wochentisch (US-28 AK2)', async () => {
  const app = await openApp(V.V1);
  const { page } = app;
  await app.goto();
  await seedState(page, [...F7, ['setting', 'calName', 'Familie Essen']]);
  await nav(page, 'Mehr');
  const f = page.getByRole('textbox', { name: 'Name in der Datei (optional)', exact: true });
  await f.fill('');
  await f.press('Tab');
  assert.equal(await f.getAttribute('aria-invalid'), null, 'kein Fehler');
  assert.equal(await page.getByText('Bitte höchstens 40 Zeichen eingeben.').count(), 0);
  assert.equal((await stored(page)).settings.calName, 'Wochentisch');
  await nav(page, 'Woche');
  const ics = await exportIcs(page);
  assert.ok(ics.text.includes('X-WR-CALNAME:Wochentisch'), ics.text.slice(0, 300));
  await app.finish();
});

test('F7b Teilen-Menü erhält eine Datei text/calendar', async () => {
  const app = await openApp(ALL[0]);
  const { page } = app;
  await app.ctx.addInitScript(() => {
    window.__shared = [];
    navigator.canShare = (d) => !!(d && d.files && d.files.length);
    navigator.share = async (d) => {
      window.__shared.push({ name: d.files[0].name, type: d.files[0].type });
    };
  });
  await app.goto();
  await seedState(page, F7);
  await weekAction(page, 'In Kalender exportieren');
  await page.waitForFunction(() => window.__shared.length === 1);
  const s = await page.evaluate(() => window.__shared[0]);
  assert.equal(s.name, 'wochentisch-KW50-2026.ics');
  assert.equal(s.type, 'text/calendar;charset=utf-8'); // I-05: ICS_MIME
  await app.finish();
});
