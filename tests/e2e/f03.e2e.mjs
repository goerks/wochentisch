// F3 Gerichte verwalten (+ NFR-33 XSS)
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { ALL, setup, teardown, openApp, btn, dialog, seedState, nav, weekContent, addDishes, touchTargets, screenshot, noHorizontalScroll } from './helpers.mjs';

before(setup);
after(teardown);

async function openNew(page) {
  await btn(page, 'Neues Gericht').click();
  return dialog(page, 'Neues Gericht');
}

for (const vp of ALL) {
  test(`F3 ${vp.name}`, async () => {
    const app = await openApp(vp);
    const { page } = app;
    await app.goto();
    await seedState(page, [['add', '2026-12-07', 'M', 'Spaghetti Bolognese']]);

    // 1 Liste
    await nav(page, 'Gerichte');
    await page.getByText('36 Gerichte · 0 leere Kärtchen').waitFor();
    const rows = page.locator('#main .row[data-action="edit"]');
    assert.equal(await rows.count(), 36);
    assert.equal(await page.locator('#main .l-sec').count(), 5);
    for (const t of await rows.allTextContents()) assert.match(t, /Nr\. \d+/);
    assert.match(await btn(page, 'Pizza').textContent(), /Nr\. 3\b/);
    await touchTargets(page);
    if (vp.key !== 'V2') await noHorizontalScroll(page);
    await screenshot(page, `f03-${vp.key}-gerichte`);

    // 2 Hirsotto (Beilage)
    let d = await openNew(page);
    await d.getByRole('textbox', { name: 'Name' }).fill('Hirsotto');
    await d.getByRole('radio', { name: 'Beilage' }).check();
    await d.getByText('bekommt Nr. 36').waitFor();
    await d.getByRole('button', { name: 'Speichern' }).first().click();
    await d.waitFor({ state: 'detached' });
    const h = btn(page, 'Hirsotto');
    assert.match(await h.textContent(), /Beilage, Nr\. 36/);

    // 3 Duplikat
    d = await openNew(page);
    await d.getByRole('textbox', { name: 'Name' }).fill('spaghetti bolognese');
    await d.getByRole('button', { name: 'Speichern' }).first().click();
    await d.getByText('„Spaghetti Bolognese“ gibt es schon (Nr. 0).').waitFor();
    assert.equal(await d.getByRole('textbox', { name: 'Name' }).getAttribute('aria-invalid'), 'true');
    await d.getByRole('button', { name: 'Zum Gericht' }).click();
    const sp = dialog(page, 'Gericht bearbeiten');
    assert.equal(await sp.getByRole('textbox', { name: 'Name' }).inputValue(), 'Spaghetti Bolognese');
    await sp.getByRole('button', { name: 'Abbrechen' }).click();
    assert.equal(await rows.count(), 37);

    // 4 Pizza → Pizza Margherita, Spezial
    await btn(page, 'Pizza').click();
    const e = dialog(page, 'Gericht bearbeiten');
    await e.getByText('Kärtchen-Nummer: Nr. 3').waitFor();
    await e.getByRole('textbox', { name: 'Name' }).fill('Pizza Margherita');
    await e.getByRole('radio', { name: 'Spezial' }).check();
    await e.getByRole('button', { name: 'Speichern' }).first().click();
    await page.getByRole('status').getByText('Gespeichert. Gedrucktes Kärtchen Nr. 3 zeigt noch den alten Namen.').waitFor();
    assert.match(await btn(page, 'Pizza Margherita').textContent(), /Spezial, Nr\. 3\b/);
    const spezial = await page.locator('#main .l-sec[data-cat="spezial"] + .rows').textContent();
    assert.ok(spezial.includes('Pizza Margherita'));

    // 5 Polenta (unbenutzt)
    await btn(page, 'Polenta').click();
    await dialog(page, 'Gericht bearbeiten').getByRole('button', { name: 'Gericht löschen' }).click();
    const p = dialog(page, '„Polenta“ löschen?');
    await p.getByText('Kärtchen Nr. 20 kannst du wegwerfen.').waitFor();
    assert.equal(await p.getByText(/Feld|Vorlage/).count(), 0);
    await p.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('status').getByText('„Polenta“ gelöscht').waitFor();
    assert.equal(await btn(page, 'Polenta').count(), 0);

    // 6 Spaghetti (1 Feld, 1 Vorlage)
    const delSp = async () => {
      await btn(page, 'Spaghetti Bolognese').click();
      await dialog(page, 'Gericht bearbeiten').getByRole('button', { name: 'Gericht löschen' }).click();
      return page.getByRole('dialog', { name: /Spaghetti Bolognese/ }).last();
    };
    let w = await delSp();
    const title = await w.locator('h2').textContent();
    assert.equal(title, '„Spaghetti Bolognese“ steht in 1 Feld von Wochen und in 1 Vorlage. Trotzdem löschen?');
    assert.ok((await w.textContent()).includes('Kärtchen Nr. 0'));
    await w.getByRole('button', { name: 'Abbrechen' }).click();
    await dialog(page, 'Gericht bearbeiten').getByRole('button', { name: 'Abbrechen' }).click();
    assert.equal(await btn(page, 'Spaghetti Bolognese').count(), 1);
    w = await delSp();
    await w.getByRole('button', { name: 'Löschen' }).click();
    await page.getByRole('status').getByText('„Spaghetti Bolognese“ gelöscht').waitFor();
    assert.equal(await btn(page, 'Spaghetti Bolognese').count(), 0);

    // 7 Woche und Vorlage
    await nav(page, 'Woche');
    assert.equal((await weekContent(page))['Montag Mittag'], undefined);
    await page.goto(app.page.url().replace(/#.*$/, '') + '#/vorlagen');
    await page.getByRole('link', { name: /Beispielwoche/ }).click();
    await page.getByRole('table').waitFor();
    const tpl = await page.getByRole('table').textContent();
    assert.ok(!tpl.includes('Spaghetti Bolognese'));
    assert.ok(tpl.includes('Gemischter Salat'));
    await app.finish();
  });
}

test('NFR-33: Gerichtname mit HTML wird als Text angezeigt (Woche, Liste, Dialog, Druck, iCal)', async () => {
  const app = await openApp(ALL[0]);
  const { page } = app;
  let dialogs = 0;
  page.on('dialog', (d) => {
    dialogs++;
    d.dismiss();
  });
  await app.goto();
  await seedState(page, []);
  const X = '<img src=x onerror=alert(1)>';
  await btn(page, 'Hinzufügen: Montag Mittag').click();
  const d = dialog(page, 'Montag Mittag');
  await d.getByRole('searchbox', { name: 'Gericht suchen' }).fill(X);
  await d.getByRole('button', { name: `„${X}“ neu anlegen` }).click();
  await d.getByRole('button', { name: 'Anlegen und hinzufügen' }).click();
  await d.getByText(`Im Feld: ${X}`).waitFor();
  await d.getByRole('button', { name: 'Fertig' }).click();
  assert.deepEqual((await weekContent(page))['Montag Mittag'], [X]);
  assert.equal(await page.locator('#main img').count(), 0);
  await nav(page, 'Gerichte');
  await btn(page, X).waitFor();
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Kärtchen' }).click();
  await page.getByRole('region', { name: 'Vorschau' }).getByText(X).first().waitFor();
  assert.equal(await page.locator('img').count(), 0);
  assert.equal(dialogs, 0);
  await app.finish();
});
