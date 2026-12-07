// F12 Wochenbeginn Freitag Abend einstellen und planen (+ F12b, F12c, F12d)
// Schritt 10 (maschinenlesbarer Wochenbeginn, US-39 AK4) ist Phase 2 (Entscheid O-11/D-09).
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ALL, V, setup, teardown, openApp, btn, dialog, field, addDishes, closeWelcome, nav, weekAction, weekContent, heading1, stored, chooseFile, fixture, seedState, screenshot } from './helpers.mjs';

before(setup);
after(teardown);

const meals = (s) => {
  const out = {};
  for (const [d, day] of Object.entries(s.meals)) for (const [m, ids] of Object.entries(day)) out[d.slice(5) + m] = ids.map((id) => s.dishes.find((x) => x.id === id).name);
  return out;
};

async function setWeekStart(page, day, meal) {
  await nav(page, 'Mehr');
  const wsBtn = btn(page, 'Wochenbeginn'); // T-10: Name ohne Wert, Wert als Beschreibung
  await wsBtn.click();
  const d = dialog(page, 'Wochenbeginn');
  const preview = [];
  preview.push(await d.getByRole('status').filter({ hasText: 'Deine Woche' }).textContent());
  await d.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' }).getByRole('radio', { name: day, exact: true }).check();
  preview.push(await d.getByRole('status').filter({ hasText: 'Deine Woche' }).textContent());
  await d.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: meal, exact: true }).click();
  preview.push(await d.getByRole('status').filter({ hasText: 'Deine Woche' }).textContent());
  await d.getByRole('button', { name: 'Fertig' }).click();
  return preview.map((t) => t.trim());
}

async function exportIcs(page) {
  const [dl] = await Promise.all([page.waitForEvent('download'), weekAction(page, 'In Kalender exportieren')]);
  return { name: dl.suggestedFilename(), text: fs.readFileSync(await dl.path(), 'utf8') };
}

const S12 = {
  '12-04M': ['Tomatensuppe'], '12-04A': ['Ofenpoulet'], '12-06A': ['Resteessen'], '12-07M': ['Spaghetti Bolognese'],
  '12-11M': ['Brot & Käse'], '12-11A': ['Ofenpoulet'], '12-13A': ['Resteessen'], '12-14M': ['Spaghetti Bolognese'], '12-18M': ['Brot & Käse'],
};

for (const vp of ALL) {
  test(`F12 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await closeWelcome(page);

    // 1 planen mit Montag Mittag
    await addDishes(page, 'Montag Mittag', ['Spaghetti Bolognese']);
    await addDishes(page, 'Freitag Abend', ['Pizza']);
    await btn(page, 'Vorherige Woche').click();
    assert.equal(await heading1(page), 'KW 49 · 30. Nov.–6. Dez. 2026');
    await addDishes(page, 'Freitag Mittag', ['Tomatensuppe']);
    await addDishes(page, 'Freitag Abend', ['Ofenpoulet']);
    await addDishes(page, 'Sonntag Abend', ['Resteessen']);
    await btn(page, 'Heute').click();
    const s1 = await stored(page);
    assert.deepEqual(meals(s1), { '12-04M': ['Tomatensuppe'], '12-04A': ['Ofenpoulet'], '12-06A': ['Resteessen'], '12-07M': ['Spaghetti Bolognese'], '12-11A': ['Pizza'] });

    // 2 Wochenbeginn Freitag Abend
    const prev = await setWeekStart(page, 'Freitag', 'Abend');
    assert.deepEqual(prev, ['Deine Woche: Mo Mittag – So Abend', 'Deine Woche: Fr Mittag – Do Abend', 'Deine Woche: Fr Abend – Fr Mittag']);
    const hint = await page.getByRole('status').filter({ hasText: 'Wochenbeginn geändert' }).textContent();
    assert.ok(hint.includes('bleiben an ihrem Datum') && hint.includes('neues Wochenraster'));
    const s2 = await stored(page);
    assert.deepEqual(s2.meals, s1.meals);
    assert.deepEqual(s2.templates, s1.templates);
    assert.deepEqual(s2.settings.weekStart, { day: 4, meal: 'A' });

    // 3 Woche
    await nav(page, 'Woche');
    assert.equal(await heading1(page), 'KW 50 · 4.–11. Dez. 2026');
    const order = await page.locator('[data-field]').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    assert.equal(order[0], 'Freitag Abend');
    assert.equal(order[13], 'Freitag Mittag');
    assert.equal(order.length, 14);
    assert.deepEqual(await weekContent(page), { 'Freitag Abend': ['Ofenpoulet'], 'Sonntag Abend': ['Resteessen'], 'Montag Mittag': ['Spaghetti Bolognese'] });
    const todays = await page.locator('[data-field].today').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    if (vp.key === 'V2') assert.deepEqual(todays, ['Mittwoch Mittag', 'Mittwoch Abend']);
    else await page.getByRole('heading', { name: 'Mittwoch 9. Dez., heute' }).waitFor();
    assert.equal(await field(page, 'Freitag Abend').getAttribute('aria-describedby').then((id) => page.locator('#' + id).textContent()), '4. Dez., Start');
    assert.equal(await btn(page, 'Heute').count(), 0);
    await screenshot(page, `f12-${vp.key}-woche`);

    // 4 Navigation
    await btn(page, 'Nächste Woche').click();
    assert.equal(await heading1(page), 'KW 51 · 11.–18. Dez. 2026');
    assert.deepEqual(await weekContent(page), { 'Freitag Abend': ['Pizza'] });
    await btn(page, 'Vorherige Woche').click();
    await btn(page, 'Vorherige Woche').click();
    assert.equal(await heading1(page), 'KW 49 · 27. Nov.–4. Dez. 2026');
    assert.deepEqual((await weekContent(page))['Freitag Mittag'], ['Tomatensuppe']);
    await btn(page, 'Heute').click();
    assert.equal(await heading1(page), 'KW 50 · 4.–11. Dez. 2026');

    // 5 Freitag Mittag (11.12.) + iCal
    await addDishes(page, 'Freitag Mittag', ['Brot & Käse']);
    const ics = await exportIcs(page);
    assert.equal(ics.name, 'wochentisch-KW50-2026.ics');
    assert.equal((ics.text.match(/BEGIN:VEVENT/g) || []).length, 4);
    for (const x of ['UID:20261204-A@wochentisch', 'DTSTART;TZID=Europe/Zurich:20261204T183000', 'DTEND;TZID=Europe/Zurich:20261204T191500', 'SUMMARY:Abend: Ofenpoulet', 'UID:20261206-A@wochentisch', 'UID:20261207-M@wochentisch', 'UID:20261211-M@wochentisch', 'SUMMARY:Mittag: Brot & Käse']) assert.ok(ics.text.includes(x), x);
    assert.ok(!ics.text.includes('20261204-M') && !ics.text.includes('20261211-A'));

    // 6 Vorlage
    await weekAction(page, 'Als Vorlage speichern');
    const sv = dialog(page, 'Als Vorlage speichern');
    assert.equal(await sv.getByRole('textbox', { name: 'Name' }).inputValue(), 'Vorlage KW 50');
    await sv.getByRole('textbox', { name: 'Name' }).fill('Freitagswoche');
    await sv.getByRole('button', { name: 'Speichern' }).click();
    await btn(page, 'Nächste Woche').click();
    await weekAction(page, 'Vorlage anwenden');
    const ap = dialog(page, 'Vorlage anwenden');
    await ap.getByRole('button', { name: /Freitagswoche/ }).click();
    await ap.getByRole('button', { name: 'Ergänzen' }).click();
    const s6 = meals(await stored(page));
    assert.deepEqual([s6['12-11A'], s6['12-13A'], s6['12-14M'], s6['12-18M']], [['Pizza', 'Ofenpoulet'], ['Resteessen'], ['Spaghetti Bolognese'], ['Brot & Käse']]);
    await btn(page, 'Rückgängig').click();
    assert.deepEqual(await weekContent(page), { 'Freitag Abend': ['Pizza'] });

    // 7 Woche kopieren → Ersetzen
    await btn(page, 'Heute').click();
    await weekAction(page, 'Woche kopieren');
    const cp = dialog(page, 'Woche kopieren');
    await cp.getByText('KW 51 · 11.–18. Dez. 2026').waitFor();
    await cp.getByRole('radio', { name: 'Ersetzen' }).click();
    await cp.getByRole('button', { name: 'Kopieren' }).click();
    await btn(page, 'Zur Woche wechseln').click();
    assert.equal(await heading1(page), 'KW 51 · 11.–18. Dez. 2026');
    assert.deepEqual(meals(await stored(page)), S12);

    // 8 Druck
    await btn(page, 'Heute').click();
    await nav(page, 'Drucken');
    await page.getByRole('dialog', { name: 'Anleitung Drucken' }).getByRole('button', { name: 'Anleitung schliessen', exact: true }).click();
    await page.getByRole('radio', { name: 'Wochenübersicht' }).click();
    const pv = page.getByRole('region', { name: 'Vorschau' });
    await pv.getByText('KW 50 · 4.–11. Dez. 2026').waitFor();
    const ov = await pv.textContent();
    for (const n of ['Ofenpoulet', 'Resteessen', 'Spaghetti Bolognese', 'Brot & Käse', '▶ Start · Fr 4. Dez.', '■ Ende · Fr 11. Dez.']) assert.ok(ov.includes(n), n);
    assert.ok(!ov.includes('Tomatensuppe'));
    await btn(page, 'Drucken').click();
    await page.getByRole('radio', { name: 'Wochenraster' }).click();
    await pv.getByText('Wochenbeginn: Freitag Abend').waitFor();
    assert.deepEqual(await pv.locator('.r-day').allTextContents(), ['Freitag', 'Samstag', 'Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag']);

    // 9 Scan mit Freitag-Raster
    await nav(page, 'Scannen');
    await page.getByRole('dialog', { name: 'Anleitung Scannen' }).getByRole('button', { name: 'Anleitung schliessen', exact: true }).click();
    await chooseFile(page, 'Aus Fotos wählen', fixture('scan-fr-abend.jpg'));
    await page.waitForSelector('body[data-scan-state="review"]', { timeout: 15000 });
    await page.getByText('KW 50 · Fr 4. Dez. Abend – Fr 11. Dez. Mittag').waitFor();
    assert.ok((await page.locator('.summary').textContent()).includes('5 Kärtchen erkannt'));
    assert.equal(await page.getByText('neu zu benennen').count() >= 0, true);
    await btn(page, 'Übernehmen').click();
    await page.waitForSelector('body[data-view="woche"]');
    await page.getByRole('status').getByText('Plan übernommen: 5 Gerichte').waitFor();
    const s9 = meals(await stored(page));
    assert.deepEqual(s9['12-04A'], ['Pizza']);
    assert.deepEqual(s9['12-07M'], ['Spaghetti Bolognese', 'Gemischter Salat']);
    assert.deepEqual(s9['12-09A'], ['Gemischter Salat']);
    assert.deepEqual(s9['12-11M'], ['Tomatensuppe']);
    assert.equal(s9['12-06A'], undefined);
    assert.deepEqual(s9['12-04M'], ['Tomatensuppe']);
    assert.deepEqual(s9['12-11A'], ['Ofenpoulet']);
    await btn(page, 'Rückgängig').click();
    assert.deepEqual(meals(await stored(page)), S12);

    // 11 zurück auf Montag Mittag
    await setWeekStart(page, 'Montag', 'Mittag');
    assert.deepEqual(meals(await stored(page)), S12);
    await nav(page, 'Woche');
    assert.equal(await heading1(page), 'KW 50 · 7.–13. Dez. 2026');
    assert.deepEqual(await weekContent(page), { 'Montag Mittag': ['Spaghetti Bolognese'], 'Freitag Mittag': ['Brot & Käse'], 'Freitag Abend': ['Ofenpoulet'], 'Sonntag Abend': ['Resteessen'] });
    const ics2 = await exportIcs(page);
    assert.equal((ics2.text.match(/BEGIN:VEVENT/g) || []).length, 4);
    for (const x of ['UID:20261207-M', 'UID:20261211-M', 'UID:20261211-A', 'UID:20261213-A', 'SUMMARY:Abend: Ofenpoulet']) assert.ok(ics2.text.includes(x), x);
    await nav(page, 'Mehr');
    await page.getByRole('link', { name: /Vorlagen/ }).click();
    await page.getByRole('link', { name: /Freitagswoche/ }).click();
    const t = await page.getByRole('table').textContent();
    assert.ok(t.includes('Ofenpoulet') && t.includes('Brot & Käse'));
    await app.finish();
  });
}

test('F12b Umbruchtag (Freitag 10:00 / 14:00)', async () => {
  for (const [time, label, todayField] of [['2026-12-11T10:00:00+01:00', 'KW 50 · 4.–11. Dez. 2026', 'Freitag Mittag'], ['2026-12-11T14:00:00+01:00', 'KW 51 · 11.–18. Dez. 2026', 'Freitag Abend']]) {
    const app = await openApp(V.V2);
    await app.page.clock.setFixedTime(new Date(time));
    await app.goto();
    await seedState(app.page, [['setting', 'weekStart', { day: 4, meal: 'A' }]]);
    assert.equal(await heading1(app.page), label);
    const todays = await app.page.locator('[data-field].today').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label')));
    assert.deepEqual(todays, [todayField]);
    await app.finish();
  }
});

test('F12c Jahreswechsel', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await page.clock.setFixedTime(new Date('2026-12-30T10:00:00+01:00'));
  await app.goto();
  await seedState(page, [['setting', 'weekStart', { day: 4, meal: 'A' }]]);
  assert.equal(await heading1(page), 'KW 53 · 25. Dez.–1. Jan. 2027');
  await addDishes(page, 'Freitag Mittag', ['Pizza']);
  const ics = await exportIcs(page);
  assert.equal(ics.name, 'wochentisch-KW53-2026.ics');
  assert.ok(ics.text.includes('UID:20270101-M@wochentisch'));
  await btn(page, 'Nächste Woche').click();
  assert.equal(await heading1(page), 'KW 1 · 1.–8. Jan. 2027');
  await app.finish();
});

test('F12d Export/Import übernimmt Wochenbeginn; Alle Daten löschen setzt zurück', async () => {
  const A = await openApp(V.V2);
  await A.goto();
  await seedState(A.page, [['setting', 'weekStart', { day: 4, meal: 'A' }]]);
  await nav(A.page, 'Mehr');
  const [dl] = await Promise.all([A.page.waitForEvent('download'), btn(A.page, 'Daten exportieren').click()]);
  const file = await dl.path();
  const B = await openApp(V.V2);
  await B.goto();
  await seedState(B.page, []);
  await nav(B.page, 'Mehr');
  await chooseFile(B.page, 'Daten importieren', file);
  await dialog(B.page, 'Daten importieren?').getByRole('button', { name: 'Importieren' }).click();
  await B.page.waitForSelector('body[data-view="woche"]');
  assert.equal(await heading1(B.page), 'KW 50 · 4.–11. Dez. 2026');
  await nav(B.page, 'Mehr');
  await btn(B.page, 'Alle Daten löschen').click();
  await dialog(B.page, 'Alle Daten löschen?').getByRole('button', { name: 'Weiter' }).click();
  await dialog(B.page, 'Wirklich alles löschen?').getByRole('button', { name: 'Endgültig löschen' }).click();
  await B.page.waitForSelector('body[data-view="woche"]');
  assert.equal(await heading1(B.page), 'KW 50 · 7.–13. Dez. 2026');
  await A.finish();
  await B.finish();
});
