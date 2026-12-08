// J-05 (Freigabetest Iteration 4): Ein Touch-Tipp auf die Beschriftung einer Auswahlzeile wählt die Option.
// Der Browser leitet den Tipp aufs <label> als zweiten Klick ans <input> weiter; der Doppeltipp-Schutz (tapguard.js)
// darf diesen nicht verwerfen. Geprüft wird systematisch jedes sichtbare label > input[type=radio|checkbox] in allen
// Ansichten und Dialogen mit solchen Zeilen – mit echten Touch-Tipps (page.touchscreen.tap), nicht mit click().
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { V, setup, teardown, openApp, btn, dialog, seedState, nav, chooseFile, fixture } from './helpers.mjs';

before(setup);
after(teardown);

const PREFS = { welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true, weekView: 'tage' };

/**
 * Tippt nacheinander jede sichtbare, noch nicht gewählte Radio-Zeile und jede Checkbox-Zeile im Bereich scope auf
 * ihrer Beschriftung an (Abstand 450 ms = getrennte Tipps) und prüft den Zustand. → Anzahl geprüfter Zeilen
 */
async function tapAllLabels(page, scope, done = new Set()) {
  let n = 0;
  await page.waitForTimeout(450); // getrennter Tipp nach dem Öffnen (sonst greift zu Recht der Doppeltipp-Schutz)
  for (let guard = 0; guard < 60; guard++) {
    const next = await scope.evaluate((root, done) => {
      const labs = [...root.querySelectorAll('label')].filter((l) => {
        const i = l.querySelector('input[type=radio], input[type=checkbox]');
        const r = l.getBoundingClientRect();
        return i && !i.disabled && r.width > 0 && r.height > 0 && !(i.type === 'radio' && i.checked);
      });
      const key = (l) => l.querySelector('input').name.replace(/^dlg\d+/, '') + '|' + l.querySelector('input').value + '|' + (l.querySelector('input').dataset.input || '');
      const l = labs.find((x) => !done.includes(key(x)));
      if (!l) return null;
      l.scrollIntoView({ block: 'center', behavior: 'instant' });
      const i = l.querySelector('input');
      return { key: key(l), type: i.type, was: i.checked };
    }, [...done]);
    if (!next) break;
    await page.waitForTimeout(150);
    Object.assign(next, await scope.evaluate((root, k) => {
      for (const l of root.querySelectorAll('label')) {
        const i = l.querySelector('input[type=radio], input[type=checkbox]');
        if (i && i.name.replace(/^dlg\d+/, '') + '|' + i.value + '|' + (i.dataset.input || '') === k) {
          const r = (l.querySelector('span') || l).getBoundingClientRect();
          return { x: r.left + Math.min(r.width / 2, 40), y: r.top + r.height / 2 };
        }
      }
      return {};
    }, next.key));
    done.add(next.key);
    await page.touchscreen.tap(next.x, next.y);
    await page.waitForTimeout(450);
    const now = await scope.evaluate((root, k) => {
      for (const l of root.querySelectorAll('label')) {
        const i = l.querySelector('input[type=radio], input[type=checkbox]');
        if (i && i.name.replace(/^dlg\d+/, '') + '|' + i.value + '|' + (i.dataset.input || '') === k) return i.checked;
      }
      return null;
    }, next.key);
    if (next.type === 'radio') assert.equal(now, true, `Tipp auf «${next.key}» wählt die Option`);
    else assert.equal(now, !next.was, `Tipp auf «${next.key}» schaltet um`);
    n++;
  }
  return n;
}

test('J-05 Touch-Tipp auf Beschriftungen: Wochenbeginn, Einkauf, Einkaufstag, Kategorie (Gericht, Auswahl), Druck, Kalender, Prüfansicht', async () => {
  const app = await openApp(V.V1, { appDefaults: true });
  const { page } = app;
  await app.goto();
  await seedState(page, [['setting', 'weekStart', { day: 4, meal: 'A' }], ['template', 'Beispielwoche', '2026-12-04'], ['saveTemplate', 'Zweite Vorlage', '2026-12-04']], PREFS);
  const counts = {};
  // Mehr → Wochenbeginn: Wochentage, Einkauf, nach «Anderer Tag …» auch Einkaufstag
  await nav(page, 'Mehr');
  await btn(page, 'Wochenbeginn').click();
  let d = page.locator('dialog[open]').last();
  const done = new Set();
  counts.wochenbeginn = await tapAllLabels(page, d, done);
  // «Keine Erinnerung» blendet die Einkaufstage wieder aus: «Anderer Tag …» erneut per Touch wählen, dann die Tage
  const other = await d.getByText('Anderer Tag …').boundingBox();
  await page.touchscreen.tap(other.x + 20, other.y + other.height / 2);
  await page.waitForTimeout(450);
  assert.ok(await d.getByRole('radio', { name: /Anderer Tag/ }).isChecked());
  counts.wochenbeginn += await tapAllLabels(page, d, done);
  assert.ok(counts.wochenbeginn >= 6 + 2 + 6, 'Wochentage, Einkauf, Einkaufstage: ' + counts.wochenbeginn);
  await dialog(page, 'Wochenbeginn').getByRole('button', { name: 'Fertig' }).click();
  // Gerichte → Neues Gericht: Kategorien
  await nav(page, 'Gerichte');
  await btn(page, 'Neues Gericht').click();
  counts.gericht = await tapAllLabels(page, page.locator('dialog[open]').last());
  assert.ok(counts.gericht >= 4, 'Kategorien');
  await dialog(page, 'Neues Gericht').getByRole('button', { name: 'Abbrechen' }).click();
  // Woche → Auswahl → neues Gericht anlegen: Kategorien
  await nav(page, 'Woche');
  await page.locator('#main [data-action="add"]').first().click();
  await page.getByRole('searchbox').fill('Zzz Testgericht');
  await page.getByRole('button', { name: /Zzz Testgericht.*neu anlegen/ }).click();
  counts.auswahl = await tapAllLabels(page, page.locator('dialog[open]').last());
  assert.ok(counts.auswahl >= 4);
  await page.keyboard.press('Escape');
  // Drucken → Kärtchen: «Leere Kärtchen», «Anzahl übernehmen» (Vorlagen)
  await nav(page, 'Drucken');
  await page.getByRole('radio', { name: 'Kärtchen' }).click();
  counts.druck = await tapAllLabels(page, page.locator('#main'));
  assert.ok(counts.druck >= 1);
  await btn(page, 'Anzahl aus Woche oder Vorlage übernehmen').click();
  const tc = page.locator('dialog[open]').last();
  await tc.locator('[data-action="src"][data-value="tpl"]').click();
  counts.vorlage = await tapAllLabels(page, tc);
  assert.ok(counts.vorlage >= 1);
  await page.keyboard.press('Escape');
  // Kalender: «Nicht mehr anzeigen»
  await nav(page, 'Woche');
  await page.getByRole('radio', { name: 'Übersicht' }).click();
  await page.locator('.ov-cal').click();
  await dialog(page, 'In den Familienkalender').waitFor();
  counts.kalender = await tapAllLabels(page, page.locator('dialog[open]').last());
  assert.equal(counts.kalender, 1);
  await page.keyboard.press('Escape');
  await app.finish();
  console.log('J-05 geprüfte Beschriftungen:', JSON.stringify(counts));
});

test('J-05 Touch-Tipp in der Prüfansicht: Kategorie beim neuen Gericht für ein unbekanntes Kärtchen', async () => {
  const app = await openApp(V.V2);
  const { page } = app;
  await app.goto();
  await seedState(page, []);
  await nav(page, 'Scannen');
  await chooseFile(page, 'Aus Fotos wählen', fixture('scan-schraeg.jpg'));
  await page.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
  await page.getByRole('button', { name: 'Als neues Gericht anlegen' }).first().click();
  const n = await tapAllLabels(page, page.locator('.minicats').first());
  assert.ok(n >= 4);
  await app.finish();
});
