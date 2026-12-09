import test from 'node:test';
import assert from 'node:assert/strict';
import { AR } from './_aruco.mjs';
import { html, raw, esc } from '../../js/html.js';
import { markerSvg } from '../../js/markers.js';
import { rasterPage, cardPages, cardHtml, nameFit, overviewFontPt, weekOverviewPage, printJob, controlLine } from '../../js/print.js';

const XSS = '<img src=x onerror=alert(1)>';

test('html escaped alle Interpolationen, raw und verschachtelte nicht', () => {
  const inner = html`<b>${'a&b'}</b>`;
  const out = String(html`<p title="${'"x"'}">${XSS}${inner}${[html`<i>1</i>`, '<2>']}${raw('<svg/>')}${null}${false}${0}</p>`);
  assert.equal(out, '<p title="&quot;x&quot;">&lt;img src=x onerror=alert(1)&gt;<b>a&amp;b</b><i>1</i>&lt;2&gt;<svg/>0</p>');
  assert.equal(esc("'"), '&#39;');
});

/** Bits aus dem SVG-Pfad zurücklesen (weisse Felder = 1). */
function bitsFromSvg(svg) {
  const d = svg.match(/<path d="([^"]*)"/)[1];
  const bits = Array(36).fill('0');
  for (const m of d.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
    const x = Number(m[1]) - 2;
    const y = Number(m[2]) - 2;
    for (let i = 0; i < Number(m[3]); i++) bits[y * 6 + x + i] = '1';
  }
  return bits.join('');
}

test('markerSvg: Bits = Wörterbuch, Bereich 0–247 (M-03, Iteration 5)', () => {
  const codes = AR.DICTIONARIES.ARUCO_MIP_36h12.codeList;
  for (const id of [0, 1, 17, 36, 200, 239, 240, 243, 244, 247]) {
    assert.equal(bitsFromSvg(markerSvg(id, '10mm')), codes[id].toString(2).padStart(36, '0'), 'Marker ' + id);
  }
  assert.throws(() => markerSvg(248, '10mm'), RangeError);
  assert.throws(() => markerSvg(-1, '10mm'), RangeError);
});

test('rasterPage: 4 Eckmarker 244–247, 7 Tage, 14 Felder, Legende, Kontrolllinie', () => {
  const h = rasterPage();
  assert.equal((h.match(/class="mk"/g) || []).length, 4);
  assert.deepEqual([...h.matchAll(/data-marker="(\d+)"/g)].map((m) => Number(m[1])), [244, 245, 246, 247]);
  for (const d of ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag', 'Mittag', 'Abend']) assert.ok(h.includes(d), d);
  assert.equal((h.match(/class="ab r-cell"/g) || []).length, 14);
  assert.ok(h.includes('Kärtchen ins Feld legen · Foto in der App importieren'));
  assert.ok(h.includes('100 mm'));
  assert.ok(h.includes('left:15.1mm'), 'erstes Feld bei gridX 14,5 + 0,6');
  assert.ok(h.includes('Wochenbeginn: Montag Mittag'));
  assert.ok(!h.includes('Start der Woche'));
});

test('rasterPage mit Wochenbeginn Freitag Abend: Spalten ab Freitag, Hinweis Folgewoche', () => {
  const h = rasterPage({ day: 4, meal: 'A' });
  const days = [...h.matchAll(/class="ab r-day"[^>]*>([^<]+)</g)].map((m) => m[1]);
  assert.deepEqual(days, ['Freitag', 'Samstag', 'Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag']);
  assert.ok(h.includes('Wochenbeginn: Freitag Abend'));
  // visuelle-hilfen.md § 1.6 (Iteration 4): Start/Ende benannt, Ende-Feld getönt, Schnitt, «So lesen»
  assert.ok(h.includes('▶ Start · Freitag Abend'));
  assert.ok(h.includes('■ Ende · nächster Freitag'));
  assert.equal((h.match(/r-cell wrap-end" data-slot="0M"/g) || []).length, 1);
  assert.ok(h.includes('class="ab r-cut"') && h.includes('Wochenwechsel'));
  assert.ok(h.includes('So lesen:') && h.includes('<b>nächsten</b>'));
  assert.ok(!h.includes('r-shop'), 'ohne Einkauf keine Zeile');
  assert.ok(rasterPage({ day: 4, meal: 'A' }, { shop: 'Freitag Nachmittag' }).includes('Einkauf für die nächste Woche: <b>Freitag Nachmittag</b>'));
});

test('rasterPage: Montag Mittag unverändert (keine neuen Elemente), Mittwoch Mittag ohne Tönung/Schnitt', () => {
  const mo = rasterPage({ day: 0, meal: 'M' }, { shop: null });
  assert.equal(mo, rasterPage());
  for (const c of ['wrap-end', 'r-cut', 'r-read', 'r-shop', 'r-mark', 'So lesen']) assert.ok(!mo.includes(c), c);
  const mi = rasterPage({ day: 2, meal: 'M' });
  assert.ok(!mi.includes('wrap-end') && !mi.includes('r-cut'));
  assert.ok(mi.includes('▶ Start · Mittwoch Mittag') && mi.includes('■ Ende der Woche'));
  assert.ok(mi.includes('Ende unten rechts (Dienstag Abend)'));
});

test('printJob guide: Erklärblatt A4 quer (Iteration 5), eine Seite, Weg 1–14, Einkauf nur mit Erinnerung', () => {
  const j = printJob('guide', { weekStart: { day: 4, meal: 'A' }, shop: 'Freitag Nachmittag' });
  assert.equal(j.orientation, 'landscape');
  assert.equal(j.pages.length, 1);
  const h = j.pages[0];
  assert.ok(h.includes('So liest du unseren Wochenplan'));
  assert.ok(h.includes('Welcher Freitag ist welcher?'));
  assert.ok(h.includes('Einkaufen') && h.includes('<b>Freitag Nachmittag</b>'));
  assert.ok(h.includes('100 mm – mit Lineal prüfen'));
  assert.ok(!h.includes('data-marker'), 'keine Eckmarker');
  for (let n = 1; n <= 14; n++) assert.ok(h.includes(`>${n}</text>`), 'Zahl ' + n);
  const mi = printJob('guide', { weekStart: { day: 2, meal: 'M' } }).pages[0];
  assert.ok(mi.includes('Wann kommt das neue Blatt?') && !mi.includes('Einkaufen'));
});

test('nameFit (Iteration 5): längstes Wort ungetrennt, 11 → 9 pt, ≤ 3 Zeilen; sehr lange Namen 8 pt mit «…»; overviewFontPt', () => {
  // Schätzung ohne Canvas (Node); im Browser misst nameFit mit der echten Schrift (F19)
  for (const n of ['Pizza', 'Älplermagronen', 'Gschwellti mit Käse', 'Chili sin Carne', 'Spaghetti Bolognese', 'Salzkartoffeln']) {
    const f = nameFit(n);
    assert.ok(f.pt >= 9 && !f.hyphen && !f.cut && f.lines.length <= 3, n + ' ' + JSON.stringify(f));
    assert.equal(f.lines.join(' ').replace(/- /g, '-'), n, n + ': Wörter ganz');
  }
  assert.equal(nameFit('Pizza').pt, 11);
  const long = nameFit('Hörnli mit Ghackets und Apfelmus nach Grossmutters Rezept aus dem Emmental, extra lang und fein');
  assert.deepEqual([long.pt, long.cut, long.lines.length], [8, true, 4]);
  assert.ok(long.lines[3].endsWith('fein'), 'Rest in Zeile 4, Kürzung «…» per CSS');
  assert.ok(cardHtml({ card: 1, name: 'Hörnli mit Ghackets und Apfelmus nach Grossmutters Rezept aus dem Emmental, extra lang und fein', cat: 'haupt' }, 0, 0).includes('l s ell'));
  const comp = nameFit('Donaudampfschifffahrtsgesellschaftskapitän');
  assert.ok(comp.hyphen && comp.lines[0].endsWith('\u0000')); // harte Trennung, Strich per CSS
  assert.ok(cardHtml({ card: 1, name: 'Donaudampfschifffahrtsgesellschaftskapitän', cat: 'haupt' }, 0, 0).includes('l br'));
  assert.deepEqual([1, 4, 5, 6, 7, 8, 20].map(overviewFontPt), [10, 10, 9, 8, 7, 7, 7]);
});

test('cardPages: 49 pro Seite (Iteration 5, A4 quer, sichere Ränder), «Seite 2», leer → [] (P-07), XSS escaped', () => {
  const items = Array.from({ length: 55 }, (_, i) => (i < 49 ? { card: i % 36, name: 'G' + i, cat: 'haupt' } : { card: 36 + i - 49, blank: true }));
  const pages = cardPages(items);
  assert.equal(pages.length, 2);
  assert.equal((pages[0].match(/class="ab card/g) || []).length, 49);
  assert.ok(pages[0].startsWith('<section class="pg land sheet">'));
  assert.ok(pages[0].includes('Entlang der Linien ausschneiden'));
  assert.equal((pages[1].match(/class="ab card/g) || []).length, 6);
  assert.ok(pages[0].includes('Seite 1') && pages[1].includes('Seite 2'));
  assert.ok(pages[1].includes('c-line'));
  assert.deepEqual(cardPages([]), []);
  const x = cardHtml({ card: 3, name: XSS, cat: 'haupt' }, 0, 0);
  assert.ok(!x.includes('<img') && x.includes('&lt;img'));
  assert.ok(x.includes('Nr. 3'));
});

test('weekOverviewPage: Titel, Namen, keine Marker, XSS escaped', () => {
  const cols = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'].map((d, i) => ({ day: d, date: `${7 + i}. Dez.`, M: i ? [] : [{ name: XSS, cat: 'haupt' }], A: [{ name: 'Pizza', cat: 'haupt' }] }));
  const h = weekOverviewPage('KW 50 · 7.–13. Dez. 2026', cols);
  assert.ok(h.includes('KW 50 · 7.–13. Dez. 2026'));
  assert.ok(!h.includes('class="mk"'));
  assert.ok(!h.includes('<img'));
  assert.ok(h.includes('--ov-pt:10pt'));
});

test('printJob: Ausrichtung je Auftrag (P-01)', () => {
  assert.equal(printJob('raster').orientation, 'landscape');
  assert.equal(printJob('cards', { items: [{ card: 1, name: 'A', cat: 'haupt' }] }).orientation, 'landscape'); // Iteration 5: alle Druckarten quer
  assert.equal(printJob('overview', { title: 't', columns: [] }).orientation, 'landscape');
  assert.throws(() => printJob('x'));
  assert.ok(controlLine('port').includes('width:100mm'));
});

test('R-01 overviewColumns: Spalten nur aus gridCells (Fr Abend ab 4.12.2026)', async () => {
  const { overviewColumns } = await import('../../js/print.js');
  const lookup = (date, meal) => (date === '2026-12-04' && meal === 'A' ? [{ name: 'Pizza', cat: 'haupt' }] : date === '2026-12-07' && meal === 'M' ? [{ name: 'Reis', cat: 'beilage' }] : []);
  const o = overviewColumns('2026-12-04', { day: 4, meal: 'A' }, lookup);
  assert.equal(o.title, 'KW 50 · 4.–11. Dez. 2026');
  assert.deepEqual(o.columns.map((c) => `${c.day} ${c.date}`), ['Freitag 4. + 11. Dez.', 'Samstag 5. Dez.', 'Sonntag 6. Dez.', 'Montag 7. Dez.', 'Dienstag 8. Dez.', 'Mittwoch 9. Dez.', 'Donnerstag 10. Dez.']);
  assert.deepEqual(o.columns[0].A.map((d) => d.name), ['Pizza']);
  assert.deepEqual(o.columns[3].M.map((d) => d.name), ['Reis']);
  assert.ok(o.columns[0].noteA.includes('Fr 4. Dez.') && o.columns[0].noteM.includes('Fr 11. Dez.'));
  const std = overviewColumns('2026-12-07', { day: 0, meal: 'M' }, () => []);
  assert.equal(std.title, 'KW 50 · 7.–13. Dez. 2026');
  assert.equal(std.columns[0].date, '7. Dez.');
  assert.equal(std.columns[0].noteM, undefined);
});

test('R-08 cardPages({ only }): nur die sichtbare Seite wird erzeugt', async () => {
  // Iteration 5: 49 Kärtchen pro Bogen → 4800 Kärtchen = 98 Bögen
  const { cardPageCount } = await import('../../js/print.js');
  const items = Array.from({ length: 240 * 20 }, (_, i) => ({ card: i % 240, name: 'Gericht ' + (i % 240), cat: 'haupt' }));
  assert.equal(cardPageCount(items.length), 98);
  const t0 = performance.now();
  const one = printJob('cards', { items, only: 3 });
  const ms = performance.now() - t0;
  assert.equal(one.pages.length, 98);
  assert.equal(one.pages.filter(Boolean).length, 1);
  assert.ok(one.pages[3].includes('Seite 4'));
  assert.equal(one.count, 4800);
  assert.ok(ms < 40, 'Vorschau ' + ms + ' ms');
  assert.equal(printJob('cards', { items }).pages.filter(Boolean).length, 98);
});

test('R-09 Symbole: unbekannte Kategorie → «haupt», Werte escaped', async () => {
  const { ic, glyph } = await import('../../js/ui/icons.js');
  assert.ok(String(glyph('gemuese')).includes('#g-gemuese'));
  assert.ok(String(glyph('blank')).includes('#g-blank'));
  const bad = String(glyph('"><img src=x onerror=alert(1)>'));
  assert.ok(bad.includes('#g-haupt') && !bad.includes('<img'));
  assert.ok(!String(ic('x"><b>', 'a"b')).includes('"><b>'));
});
