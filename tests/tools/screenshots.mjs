// Erzeugt die README-Screenshots (nur Beispieldaten) unter docs/screenshots/.
// Aufruf: node tests/tools/screenshots.mjs
import fs from 'node:fs';
import path from 'node:path';
import { V, setup, teardown, openApp, seedState, nav, chooseFile, fixture, btn } from '../e2e/helpers.mjs';
import { ROOT } from '../e2e/server.mjs';

const OUT = path.join(ROOT, 'docs/screenshots');
fs.mkdirSync(OUT, { recursive: true });
await setup();
const SEED = [['template', 'Beispielwoche', '2026-12-07']];

async function shot(vp, scheme, name, go) {
  const app = await openApp(vp, { colorScheme: scheme });
  await app.goto();
  await seedState(app.page, SEED);
  await go?.(app.page);
  await app.page.waitForTimeout(300);
  await app.page.screenshot({ path: path.join(OUT, name + '.png') });
  await app.ctx.close();
  console.log('erstellt', name);
}

const iphone = { ...V.V1, deviceScaleFactor: 2 };
await shot(iphone, 'light', 'woche-iphone');
await shot(iphone, 'dark', 'woche-iphone-dunkel');
await shot(V.V2, 'light', 'woche-ipad');
await shot(V.V2, 'dark', 'woche-ipad-dunkel');
await shot(V.V3, 'light', 'woche-ipad-hoch');
await shot(V.V2, 'light', 'drucken-ipad', async (p) => {
  await nav(p, 'Drucken');
  await p.getByRole('radio', { name: 'Kärtchen' }).click();
});
await shot(V.V2, 'light', 'scannen-pruefen-ipad', async (p) => {
  await nav(p, 'Scannen');
  await chooseFile(p, 'Aus Fotos wählen', fixture('scan-schraeg.jpg'));
  await p.waitForSelector('body[data-scan-state="review"]', { timeout: 20000 });
});
await shot(iphone, 'light', 'auswahl-iphone', async (p) => {
  await btn(p, 'Hinzufügen: Montag Mittag').click();
  await p.getByRole('dialog', { name: 'Montag Mittag' }).getByRole('searchbox', { name: 'Gericht suchen' }).fill('sal');
});
await shot(iphone, 'dark', 'mehr-iphone-dunkel', async (p) => nav(p, 'Mehr'));
await teardown();
