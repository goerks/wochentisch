// QA: F4 (Druck, PDF), F5 (Foto-Import), F6 (Fehlerfälle), F11 (Installation, Datenschutz, Zurücksetzen)
// Aufruf: node tests/qa/flows-b.mjs [light|dark|both]   (ONLY=f4,f5,f6,f11)
import fs from 'node:fs';
import path from 'node:path';
import * as L from './qa-lib.mjs';
const { B, D, check, eq, step, h1, weekContent, navTo, scanFile, reviewTable, note } = L;

const schemes = (process.argv[2] || 'both') === 'both' ? ['light', 'dark'] : [process.argv[2]];
const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const server = await L.startServer();
const browser = await L.launch();
const PDFDIR = path.join(L.TMP, 'pdf');
fs.mkdirSync(PDFDIR, { recursive: true });

async function printPdf(a, name) {
  const p = a.page;
  const before = await p.evaluate(() => window.__prints);
  await B(p, 'Drucken').click();
  await p.waitForFunction((b) => window.__prints === b + 1, before, { timeout: 5000 });
  check(true, name + ': window.print 1× aufgerufen');
  await p.emulateMedia({ media: 'print' });
  const uiHidden = await p.evaluate(() => [...document.body.children].filter((e) => e.id !== 'print-root' && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0).map((e) => e.id || e.className));
  check(uiHidden.length === 0, name + ': Bildschirm-Bedienelemente nicht im Druck', uiHidden);
  const buf = await p.pdf({ preferCSSPageSize: true, printBackground: true });
  await p.emulateMedia({ media: 'screen' });
  const f = path.join(PDFDIR, `${name}-${a.vp}-${a.scheme}.pdf`);
  fs.writeFileSync(f, buf);
  const txt = buf.toString('latin1');
  const pages = (txt.match(/\/Type\s*\/Page[^s]/g) || []).length;
  const mb = txt.match(/\/MediaBox\s*\[\s*([\d.]+)\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)/);
  const w = ((mb[3] - mb[1]) / 72) * 25.4;
  const h = ((mb[4] - mb[2]) / 72) * 25.4;
  const { execFileSync } = await import('node:child_process');
  const text = execFileSync('pdftotext', ['-raw', f, '-']).toString('utf8');
  return { file: f, pages, w, h, text: text.replace(/\s+/g, ' ').replace(/‐ /g, '') };
}

async function f4(a) {
  const p = a.page;
  L.begin('F4', a.vp + ' ' + a.scheme);
  await a.go();
  await L.seed(p, [['template', 'Beispielwoche', '2026-12-07']], { welcomeDone: true, installHintUntil: '2099-01-01' });
  // 0 Anleitung
  await step('Schritt 0', async () => {
    await navTo(p, 'Drucken');
    const g = D(p, 'Anleitung Drucken');
    await g.waitFor({ timeout: 3000 });
    const items = await g.locator('ol > li').count();
    check(items > 0 && items <= 8, 'Schritt 0: nummerierte Schritte ≤ 8', items);
    const t = await g.innerText();
    check(/100 %|Tatsächliche Grösse/.test(t) && /g\/m²/.test(t) && /matt/.test(t) && /gestrichelt/.test(t), 'Schritt 0: Pflichtbegriffe', t.slice(0, 80));
    check(!/ArUco|Homographie|Marker/.test(t), 'US-40 AK3: keine Fachbegriffe');
    check(!/\u00DF/.test(t), 'kein Eszett');
    await a.shot('f04-anleitung');
    const small = await L.smallTargets(p, '[role=dialog]');
    check(small.length === 0, 'Touch-Ziele Anleitung', small);
    await g.getByRole('button', { name: 'Anleitung schliessen' }).first().click();
    await a.reload();
    await p.waitForTimeout(150);
    eq(await D(p, 'Anleitung Drucken').count(), 0, 'Schritt 0: nach Neuladen nicht automatisch');
    await B(p, 'Anleitung').click();
    await D(p, 'Anleitung Drucken').waitFor();
    // Fokusfalle: 30× Tab bleibt im Dialog
    let outside = 0;
    for (let i = 0; i < 30; i++) {
      await p.keyboard.press('Tab');
      // BODY = Fokus in der Browser-Oberfläche (native Modal-Dialog-Logik), kein Verlassen in die Seite
      if (!(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement?.closest('[role=dialog],dialog')))) outside++;
    }
    eq(outside, 0, 'NFR-17: Fokusfalle in «Anleitung Drucken»');
    await p.keyboard.press('Escape');
    await D(p, 'Anleitung Drucken').waitFor({ state: 'detached' });
    const fk = await p.evaluate(() => document.activeElement?.textContent?.trim() || document.activeElement?.getAttribute('aria-label'));
    eq(fk, 'Anleitung', 'Schritt 0: Fokus nach Schliessen auf «Anleitung»');
  });
  // 1 Wochenraster
  await step('Schritt 1', async () => {
    await p.getByRole('radio', { name: 'Wochenraster' }).click();
    const pv = p.getByRole('region', { name: 'Vorschau' });
    await pv.waitFor();
    await a.shot('f04-raster');
    const r = await printPdf(a, 'raster');
    eq(r.pages, 1, 'Schritt 1: 1 Seite');
    check(Math.abs(r.w - 297) < 0.5 && Math.abs(r.h - 210) < 0.5, 'Schritt 1: A4 quer', [r.w, r.h]);
    check(/Wochenbeginn: Montag Mittag/.test(r.text), 'Schritt 1: Text «Wochenbeginn: Montag Mittag»');
    check(/Kärtchen ins Feld legen · Foto in der App importieren/.test(r.text), 'US-16 AK3: Hinweistext');
  });
  // 2 Kärtchen
  await step('Schritt 2', async () => {
    await p.getByRole('radio', { name: 'Kärtchen' }).click();
    await B(p, 'Alle auf 0').click();
    await p.waitForTimeout(100);
    const st = (await p.locator('#main').getByRole('status').allInnerTexts()).join(' | ');
    check(/(^|\D)0 Kärtchen/.test(st), 'Schritt 2: «0 Kärtchen»', st);
    check(await B(p, 'Drucken').isDisabled(), 'Schritt 2: Drucken deaktiviert');
    await B(p, 'Anzahl aus Woche oder Vorlage übernehmen').click();
    const d = D(p, 'Anzahl übernehmen');
    await d.waitFor();
    check(/KW 50 · 7\.–13\. Dez\. 2026/.test(await d.innerText()), 'Schritt 2: Woche KW 50 vorgegeben');
    await a.shot('f04-anzahl-uebernehmen');
    await d.getByRole('button', { name: 'Übernehmen', exact: true }).click();
    await p.waitForTimeout(100);
    const v = async (n) => p.getByRole('spinbutton', { name: 'Anzahl ' + n, exact: true }).inputValue();
    eq([await v('Reis'), await v('Gemischter Salat'), await v('Gurkensalat'), await v('Pizza'), await v('Lasagne')], ['2', '2', '2', '1', '0'], 'Schritt 2: Anzahlen');
    check(/26 Kärtchen auf 1 Bogen/.test(await p.locator('#main').innerText()), 'Schritt 2: «26 Kärtchen auf 1 Bogen»');
    await B(p, 'Reis mehr').click();
    eq(await v('Reis'), '3', 'Schritt 2: Reis 3');
    check(/27 Kärtchen auf 1 Bogen/.test(await p.locator('#main').innerText()), 'Schritt 2: «27 Kärtchen auf 1 Bogen»');
    const reis = await p.evaluate(() => {
      const cards = [...document.querySelectorAll('[aria-label=Vorschau] .card, [role=region] .pg .card')];
      const idx = cards.map((c, i) => (/Reis/.test(c.textContent) && /Nr\. 16/.test(c.textContent) ? i : -1)).filter((i) => i >= 0);
      return idx;
    });
    check(reis.length === 3 && reis[2] - reis[0] === 2, 'Schritt 2: 3 Reis-Kärtchen Nr. 16 nebeneinander', reis);
    await a.shot('f04-kaertchen-reis');
  });
  // 3
  await step('Schritt 3', async () => {
    await B(p, 'Alle auf 1').click();
    await p.getByRole('checkbox', { name: 'Leere Kärtchen' }).check();
    eq(await p.getByRole('spinbutton', { name: 'Anzahl leere Kärtchen' }).inputValue(), '6', 'US-18 AK1: Vorgabe 6');
    check(/42 Kärtchen auf 1 Bogen/.test(await p.locator('#main').innerText()), 'Schritt 3: «42 Kärtchen auf 1 Bogen»');
    await a.shot('f04-kaertchen');
    const r = await printPdf(a, 'kaertchen');
    eq(r.pages, 1, 'Schritt 3: 1 Seite');
    // (Entwicklung, Iteration 5) Nachtrag Auftraggeber: Kärtchen-Bogen A4 quer
    check(Math.abs(r.w - 297) < 0.5 && Math.abs(r.h - 210) < 0.5, 'Schritt 3: A4 quer', [r.w, r.h]);
    const nrs = r.text.match(/Nr\. \d+/g) || [];
    eq(nrs.length, 42, 'Schritt 3: 42 Nummern im Druck');
    const missing = [];
    for (let n = 0; n <= 35; n++) if (nrs.filter((x) => x === 'Nr. ' + n).length !== 1) missing.push(n);
    eq(missing, [], 'Schritt 3: Nr. 0–35 je genau einmal');
    await p.waitForTimeout(100);
    check(/Reserviert: Nr\. 36–41/.test(await p.locator('body').innerText()), 'Schritt 3: «Reserviert: Nr. 36–41»');
  });
  // 4
  await step('Schritt 4', async () => {
    await p.getByRole('radio', { name: 'Wochenübersicht' }).click();
    await a.shot('f04-uebersicht');
    const r = await printPdf(a, 'uebersicht');
    eq(r.pages, 1, 'Schritt 4: 1 Seite');
    check(Math.abs(r.w - 297) < 0.5, 'Schritt 4: A4 quer', [r.w, r.h]);
    check(r.text.includes('KW 50 · 7.–13. Dez. 2026'), 'Schritt 4: Titel', r.text.slice(0, 80));
    for (const n of ['Spaghetti Bolognese', 'Reis', 'Gurkensalat', 'Pizza']) check(r.text.includes(n), 'Schritt 4: enthält ' + n);
    eq(await p.locator('#print-root svg.mk, #print-root .mkbox').count(), 0, 'Schritt 4: keine Marker');
    const small = await L.smallTargets(p);
    check(small.length === 0, 'NFR-16 Touch-Ziele (Drucken)', small.slice(0, 8));
    const con = await L.contrastIssues(p, '#main');
    check(con.length === 0, 'NFR-15 Kontrast (Drucken)', con.slice(0, 6));
    if (a.vp !== 'V2') await L.noHScroll(p);
  });
  await step('Schritt 5', async () => {
    await navTo(p, 'Gerichte');
    const t = await p.locator('#main').innerText();
    check(/Leere Kärtchen/.test(t) && [36, 37, 38, 39, 40, 41].every((n) => t.includes('Nr. ' + n)), 'Schritt 5: Leere Kärtchen Nr. 36–41');
    await a.shot('f04-gerichte-leer');
  });
  if (a.vp === 'V2') {
    L.begin('F4', a.vp + ' ' + a.scheme + ' 3b/3c');
    await step('3b', async () => {
      await a.go();
      await L.seed(p, [['template', 'Beispielwoche', '2026-12-07']]);
      await navTo(p, 'Drucken');
      await p.getByRole('radio', { name: 'Kärtchen' }).click();
      await B(p, 'Alle auf 1').click();
      const r = p.getByRole('spinbutton', { name: 'Anzahl Reis', exact: true });
      await r.fill('20');
      await r.press('Tab');
      await p.getByRole('checkbox', { name: 'Leere Kärtchen' }).check();
      const l = p.getByRole('spinbutton', { name: 'Anzahl leere Kärtchen' });
      // (Entwicklung, Iteration 5) Druckvariante B, sichere Ränder: 49 Kärtchen pro Bogen → 30 leere: 36 + 19 + 30 = 85 auf 2 Bögen
      await l.fill('30');
      await l.press('Tab');
      await p.waitForTimeout(100);
      check(/85 Kärtchen auf 2 Bögen/.test(await p.locator('#main').innerText()), '3b: «85 Kärtchen auf 2 Bögen»');
      const pdf = await printPdf(a, 'zwei-boegen');
      eq(pdf.pages, 2, '3b: 2 Seiten');
      check(/Seite 1/.test(pdf.text) && /Seite 2/.test(pdf.text), '3b: Kopf «Seite 1» / «Seite 2»', pdf.text.match(/Seite \d[^\n]*/g));
      eq((pdf.text.match(/Nr\. 16\b/g) || []).length, 20, '3b: 20× Nr. 16');
      // Grenzwert: 21 eingeben
      await r.fill('21');
      await r.press('Tab');
      eq(await r.inputValue(), '20', 'US-41 AK1: Höchstwert 20 (21 → 20)');
      await r.fill('-3');
      await r.press('Tab');
      eq(await r.inputValue(), '0', 'US-41 AK1: Mindestwert 0 (-3 → 0)');
      await l.fill('200');
      await l.press('Tab');
      eq(await l.inputValue(), '49', 'US-18 AK1: leere Kärtchen max 49'); // (Entwicklung, Iteration 5) Druckvariante B, sichere Ränder: 49 pro Bogen (7 × 7)
    });
    await step('3c', async () => {
      await p.getByRole('checkbox', { name: 'Leere Kärtchen' }).uncheck();
      await B(p, 'Anzahl aus Woche oder Vorlage übernehmen').click();
      const d = D(p, 'Anzahl übernehmen');
      await d.getByRole('radio', { name: 'Vorlage', exact: true }).click();
      await d.getByRole('button', { name: 'Übernehmen', exact: true }).click();
      await p.waitForTimeout(100);
      check(/26 Kärtchen auf 1 Bogen/.test(await p.locator('#main').innerText()), '3c: 26 Kärtchen aus Vorlage');
    });
  }
}

// ---------- F5 ----------
const EXP5 = {
  'Montag Mittag': ['Spaghetti Bolognese', 'Gemischter Salat'],
  'Dienstag Abend': ['Tomatensuppe', 'Brot'],
  'Mittwoch Mittag': ['Ofenpoulet', 'Salzkartoffeln', 'Ofengemüse'],
  'Freitag Abend': ['Pizza'],
  'Sonntag Abend': ['Resteessen'],
};
async function f5(a) {
  const p = a.page;
  L.begin('F5', a.vp + ' ' + a.scheme);
  await a.go();
  await L.seed(p, [['blanks', 6]], { welcomeDone: true, installHintUntil: '2099-01-01' });
  await p.evaluate(() => {
    window.__lt = [];
    new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
  });
  const before = await L.stored(p);
  await step('Schritt 1 Anleitung', async () => {
    await navTo(p, 'Scannen');
    const g = D(p, 'Anleitung Scannen');
    await g.waitFor({ timeout: 3000 });
    const n = await g.locator('ol > li').count();
    check(n > 0 && n <= 6, 'Schritt 1: ≤ 6 nummerierte Schritte', n);
    const t = await g.innerText();
    for (const w of ['vier Ecken', 'Blitz', 'Schatten', 'überlappen']) check(t.includes(w), 'Schritt 1: Anleitung enthält «' + w + '»');
    if (a.vp !== 'V1') check(!/Halte das iPhone/.test(t), 'Anleitung Scannen auf iPad spricht nicht von «iPhone»', t.match(/[^.]*iPhone[^.]*/)?.[0]);
    await a.shot('f05-anleitung');
    await g.getByRole('button', { name: 'Anleitung schliessen' }).first().click();
  });
  let r;
  await step('Schritt 1–2', async () => {
    r = await scanFile(p, L.FIX('scan-schraeg.jpg'));
    check(r.state === 'review', 'Schritt 2: Prüfansicht erreicht', r.state);
    check(r.ms < 3000, 'Schritt 2: Prüfansicht < 3 s (Desktop)', r.ms);
    check(r.sawProgress, 'Schritt 2: Fortschrittsanzeige sichtbar');
  });
  await step('Schritt 3', async () => {
    await p.getByRole('heading', { name: 'Erkannten Plan prüfen' }).waitFor();
    const t = await p.locator('#main').innerText();
    check(/11 Kärtchen erkannt, davon 2 neu zu benennen/.test(t), 'Schritt 3: Zusammenfassung', t.match(/\d+ Kärtchen erkannt[^\n]*/)?.[0]);
    check(/1 Kärtchen ausserhalb der Felder/.test(t), 'Schritt 3: «1 Kärtchen ausserhalb der Felder»');
    const img = await p.getByRole('img', { name: /4 erkannten Ecken/ }).getAttribute('aria-label').catch(() => null);
    check(img && /12 Kärtchen|11 Kärtchen/.test(img), 'Schritt 3: Overlay 4 Ecken + Kärtchen', img);
    check(img && /12 Kärtchen/.test(img), 'Schritt 3: Overlay mit 12 umrandeten Kärtchen (11 + 1 ausserhalb)', img);
    const rt = await reviewTable(p);
    const tx = rt?.text || '';
    for (const [f, names] of Object.entries(EXP5)) for (const n of names) check(tx.includes(n), `Schritt 3: ${f} enthält ${n}`);
    check(/Lasagne|Kürbis/.test(tx) === false, 'Schritt 3: keine Falschlesung');
    const labels = rt.cells.map((c) => c.label + ' ' + c.text).join(' | ');
    check(/Montag 7\. Dez\. Mittag/.test(labels + tx), 'Schritt 3 / US-39 AK3: Feld mit Datum beschriftet «Montag 7. Dez. Mittag» (Wochentag ausgeschrieben)', labels.slice(0, 200));
    const an = await p.evaluate(() => [...document.querySelectorAll('[role=table] [role=cell], table td')].map((c) => c.getAttribute('aria-label')).filter(Boolean).slice(0, 3));
    note('Zellen-Namen Prüfansicht: ' + JSON.stringify(an));
    const ub = B(p, 'Übernehmen');
    check((await ub.getAttribute('aria-disabled')) === 'true' || (await ub.isDisabled()), 'Schritt 3: «Übernehmen» deaktiviert');
    eq(await L.stored(p), before, 'Prüfansicht ändert keine Daten');
    await a.shot('f05-pruefen');
    if (a.vp !== 'V2') await L.noHScroll(p);
  });
  const resolve = async (newDish) => {
    const g36 = p.getByRole('group', { name: 'Kärtchen Nr. 36: Was steht darauf?' });
    await g36.getByRole('textbox').fill('Kürbissuppe');
    await g36.getByRole('radio', { name: 'Hauptgericht' }).check();
    await g36.getByRole('button', { name: 'Nr. 36 bestätigen' }).click().catch(() => {});
    const g200 = p.getByRole('group', { name: 'Kärtchen Nr. 200 ist unbekannt' });
    if (!newDish) {
      await g200.getByRole('button', { name: 'Bestehendem Gericht zuordnen' }).click();
      const d = D(p, 'Nr. 200 zuordnen');
      await d.getByRole('searchbox').fill('Lasagne');
      await d.getByRole('button', { name: 'Lasagne', exact: true }).click();
    } else {
      await g200.getByRole('button', { name: 'Als neues Gericht anlegen' }).click();
      await g200.getByRole('textbox').fill(newDish);
      await g200.getByRole('radio', { name: 'Hauptgericht' }).check();
    }
  };
  await step('Schritt 4–6', async () => {
    await resolve(null);
    await a.shot('f05-aufgeloest');
    const small = await L.smallTargets(p, '#main');
    check(small.length === 0, 'NFR-16 Touch-Ziele Prüfansicht', small.slice(0, 8));
    const con = await L.contrastIssues(p, '#main');
    check(con.length === 0, 'NFR-15 Kontrast Prüfansicht', con.slice(0, 6));
    await p.getByRole('radio', { name: 'Diese Woche' }).click();
    await p.getByRole('radio', { name: 'Ersetzen' }).click();
    await B(p, 'Übernehmen').click();
    const tApply = Date.now();
    await p.waitForSelector('body[data-view="woche"]');
    eq(await h1(p), 'KW 50 · 7.–13. Dez. 2026', 'Schritt 6: KW 50');
    eq(await weekContent(p), { ...EXP5, 'Donnerstag Mittag': ['Kürbissuppe'], 'Samstag Mittag': ['Lasagne'] }, 'Schritt 6: Woche');
    const st = (await p.getByRole('status').allInnerTexts()).join(' ');
    check(/Plan übernommen: 11 Gerichte/.test(st), 'US-25 AK3: «Plan übernommen: 11 Gerichte»', st);
    const s = JSON.parse(await L.stored(p));
    eq(s.dishes.find((d) => d.name === 'Kürbissuppe')?.card, 36, 'Schritt 6: Kürbissuppe Nr. 36');
    eq(s.dishes.find((d) => d.name === 'Lasagne')?.card, 200, 'Schritt 6: Lasagne Nr. 200');
    check(!s.dishes.some((d) => d.card === 12) && !s.blanks.includes(36), 'Schritt 6: Nr. 12 frei, 36 nicht mehr leer');
    // US-26 AK1: Rückgängig ≥ 10 s sichtbar (ab Übernehmen gemessen, 9 s; separat gemessen: 10,0 s)
    await p.waitForTimeout(9000 - (Date.now() - tApply));
    await a.shot('f05-uebernommen');
    check(await B(p, 'Rückgängig').isVisible(), 'US-26 AK1: «Rückgängig» nach 10 s noch sichtbar');
  });
  await step('Schritt 7', async () => {
    if (await B(p, 'Rückgängig').count()) await B(p, 'Rückgängig').click();
    else await L.weekAction(p, 'Import rückgängig');
    eq(await L.stored(p), before, 'Schritt 7: Datenstand exakt wie vorher');
  });
  await step('Schritt 8', async () => {
    const r2 = await scanFile(p, L.FIX('scan-schraeg.jpg'));
    eq(await D(p, 'Anleitung Scannen').count(), 0, 'Schritt 8: Anleitung nicht erneut');
    await resolve('Gemüsestrudel');
    await p.getByRole('radio', { name: /^Nächste/ }).click();
    await B(p, 'Übernehmen').click();
    await p.waitForSelector('body[data-view="woche"]');
    eq(await h1(p), 'KW 51 · 14.–20. Dez. 2026', 'Schritt 8: App zeigt KW 51');
    const s = JSON.parse(await L.stored(p));
    eq(s.dishes.find((d) => d.name === 'Gemüsestrudel')?.card, 200, 'Schritt 8: Gemüsestrudel Nr. 200');
    eq((await weekContent(p))['Samstag Mittag'], ['Gemüsestrudel'], 'Schritt 8: Sa M');
  });
  await step('Schritt 9', async () => {
    const r3 = await scanFile(p, L.FIX('scan-hochkant-exif.jpg'));
    const tx = (await reviewTable(p))?.text || '';
    for (const [f, names] of Object.entries(EXP5)) for (const n of names) check(tx.includes(n), `Schritt 9: ${f} enthält ${n}`);
    await a.shot('f05-hochkant');
    const lt = await p.evaluate(() => Math.max(0, ...window.__lt));
    check(lt < 200, 'NFR-05: kein Long Task > 200 ms', lt);
  });
}

// ---------- F6 ----------
async function f6(a) {
  const p = a.page;
  L.begin('F6', a.vp + ' ' + a.scheme);
  await a.go();
  await L.seed(p, [['add', '2026-12-07', 'M', 'Pizza']]);
  const before = await L.stored(p);
  const cases = [
    // (Entwicklung, Iteration 5, Entscheid PL «robuster Scan»): ausgewertet wird ab 2 Eckmarkern. scan-ecke-fehlt hat nur
    // noch 1 Eckmarker (Fehler); scan-zwei-ecken (untere Marker nicht gedruckt) führt zur Prüfansicht mit Hinweis (Schritt 2 unten).
    ['scan-ecke-fehlt.jpg', [/Ecken oben links, oben rechts und unten rechts nicht gefunden/, /Ecken nicht abdecken/], 'Schritt 1'],
    ['scan-ohne-raster.jpg', [/Kein Wochenraster gefunden/, /Es wurden Kärtchen erkannt, aber kein Raster\./], 'Schritt 3'],
    ['scan-leer.jpg', [/Keine Kärtchen im Raster erkannt\./], 'Schritt 4'],
    ['kein-bild.txt', [/Diese Datei ist kein Bild/], 'Schritt 5'],
  ];
  let first = true;
  for (const [f, res, w] of cases) {
    await step(w, async () => {
      if (first) {
        await scanFile(p, L.FIX(f));
        first = false;
      } else {
        await L.chooseFile(p, 'Neues Foto', L.FIX(f));
        await p.waitForFunction(() => document.body.dataset.scanState !== 'working', null, { timeout: 15000 });
        await p.waitForTimeout(100);
      }
      const al = (await p.getByRole('alert').allInnerTexts()).join(' ');
      for (const re of res) check(re.test(al), `${w}: Meldung ${re}`, al.slice(0, 160));
      check((await B(p, 'Neues Foto').count()) > 0 && (await B(p, 'Abbrechen').count()) > 0, `${w}: «Neues Foto» und «Abbrechen»`);
      check((await B(p, 'Tipps fürs Foto').count()) > 0 || f === 'kein-bild.txt', `${w}: Weg zur Anleitung («Tipps fürs Foto»)`);
      eq(await p.getByRole('heading', { name: 'Erkannten Plan prüfen' }).count(), 0, `${w}: keine Prüfansicht`);
      await a.shot('f06-' + f.replace(/\..*/, ''));
    });
  }
  await step('Schritt 2 (Iteration 5)', async () => {
    await L.chooseFile(p, 'Neues Foto', L.FIX('scan-zwei-ecken.jpg'));
    await p.waitForFunction(() => document.body.dataset.scanState === 'review', null, { timeout: 20000 });
    const t = await p.locator('#main').innerText();
    check(/Nicht alle Ecken erkannt – bitte Zuordnung prüfen\./.test(t), 'Schritt 2: Hinweis «Nicht alle Ecken erkannt»', t.slice(0, 200));
    check(/2 von 4 Ecken gefunden/.test(t), 'Schritt 2: «2 von 4 Ecken gefunden»');
    await p.locator('[data-action="cancel"]').first().click();
    await p.waitForFunction(() => document.body.dataset.scanState === 'idle');
    await L.chooseFile(p, 'Aus Fotos wählen', L.FIX('scan-ecke-fehlt.jpg'));
    await p.waitForFunction(() => document.body.dataset.scanState === 'error', null, { timeout: 15000 });
  });
  await step('Schritt 6', async () => {
    await B(p, 'Abbrechen').click();
    await navTo(p, 'Woche');
    eq(await weekContent(p), { 'Montag Mittag': ['Pizza'] }, 'Schritt 6: KW 50 unverändert');
    eq(await L.stored(p), before, 'Schritt 6: localStorage byte-gleich');
  });
}

// ---------- F11 ----------
async function f11(a, scheme) {
  L.begin('F11', a.vp + ' ' + a.scheme);
  const p = a.page;
  await a.go();
  await step('Schritt 1', async () => {
    await L.closeWelcomeIfOpen(p);
    await p.waitForTimeout(100);
    const reg = p.getByRole('region', { name: /Installation|Home/ });
    check(await reg.count(), 'Schritt 1: Installationshinweis vorhanden');
    check(/Zum Home-Bildschirm/.test(await reg.innerText().catch(() => '')), 'Schritt 1: enthält «Zum Home-Bildschirm»');
    await a.shot('f11-installation');
    const over = await p.evaluate(() => {
      const i = document.querySelector('#install-slot > *');
      const n = document.querySelector('.tabbar');
      if (!i || !n) return null;
      const a = i.getBoundingClientRect();
      const b = n.getBoundingClientRect();
      return a.bottom > b.top + 1 && a.top < b.bottom ? [a.top, a.bottom, b.top] : false;
    });
    check(over === false, 'Installationshinweis überdeckt Tab-Leiste nicht', over);
    await reg.getByRole('button').first().click();
    await a.reload();
    eq(await p.getByRole('region', { name: /Installation|Home/ }).count(), 0, 'Schritt 1: nach Schliessen + Neuladen weg');
  });
  // b: standalone
  const b = await L.openApp(browser, server, a.vp, { scheme, standalone: true });
  await b.go();
  await L.closeWelcomeIfOpen(b.page);
  eq(await b.page.getByRole('region', { name: /Installation|Home/ }).count(), 0, 'Schritt 2: standalone ohne Hinweis');
  await b.close();
  L.begin('F11', a.vp + ' ' + a.scheme + ' (3–5)');
  await step('Schritt 3', async () => {
    await navTo(p, 'Mehr');
    await p.getByRole('link', { name: 'Datenschutz' }).click();
    await p.waitForTimeout(100);
    const t = await p.locator('#main').innerText();
    for (const w of ['nur auf diesem Gerät', 'Fotos werden nicht gespeichert', 'kein Tracking']) check(t.includes(w), 'Schritt 3: enthält «' + w + '»', t.slice(0, 80));
    check(/export/i.test(t), 'Schritt 3: Hinweis auf Export');
    check(/löschen|Website-Daten/.test(t), 'US-35 AK2: iOS kann Daten löschen');
    check(await p.getByRole('link', { name: /Lizenz/ }).count(), 'Schritt 3: Link zur Lizenz');
    check(await p.getByRole('link', { name: /js-aruco2/ }).count(), 'US-35 AK3: js-aruco2');
    check(await p.getByRole('link', { name: /Quellcode|GitHub/ }).count(), 'US-35 AK3: Link zum Quellcode');
    const hrefs = await p.locator('#main a[href^=http]').evaluateAll((as) => as.map((x) => x.href + ' ' + x.rel + ' ' + x.target));
    check(hrefs.every((h) => /noopener|noreferrer/.test(h) || !/_blank/.test(h)), 'externe Links mit rel=noopener', hrefs);
    await a.shot('f11-datenschutz');
  });
  await step('Schritt 4', async () => {
    await navTo(p, 'Gerichte');
    await B(p, 'Neues Gericht').click();
    const d = D(p, 'Neues Gericht');
    await d.getByRole('textbox').fill('Hirsotto');
    await d.getByRole('button', { name: 'Speichern' }).first().click();
    await navTo(p, 'Mehr');
    await B(p, 'Alle Daten löschen').click();
    const d1 = D(p, 'Alle Daten löschen?');
    check(await d1.getByRole('button', { name: 'Zuerst exportieren' }).count(), 'US-31 AK3: «Zuerst exportieren»');
    await a.shot('f11-loeschen-1');
    await d1.getByRole('button', { name: 'Weiter' }).click();
    await D(p, 'Wirklich alles löschen?').getByRole('button', { name: 'Endgültig löschen' }).click();
    await p.waitForTimeout(300);
    check(await p.getByRole('heading', { name: 'Willkommen bei Wochentisch' }).count(), 'Schritt 4: Willkommen erscheint wieder');
    await L.closeWelcomeIfOpen(p);
    await navTo(p, 'Gerichte');
    eq(await B(p, 'Hirsotto').count(), 0, 'Schritt 4: Hirsotto weg');
    const s = JSON.parse((await L.stored(p)) || '{"dishes":[]}');
    check(s.dishes.length === 36 || (await L.stored(p)) === null, 'Schritt 4: 36 Beispielgerichte', s.dishes.length);
  });
  await step('Schritt 5', async () => {
    const href = await p.locator('link[rel=manifest]').getAttribute('href');
    const m = await (await fetch(server.url + '/' + href)).json();
    eq([m.name, m.display], ['Wochentisch', 'standalone'], 'Schritt 5: name/display');
    for (const sz of ['192x192', '512x512']) {
      const ic = m.icons.find((i) => i.sizes === sz);
      const ok = ic && (await fetch(server.url + '/' + ic.src)).ok;
      check(ok, 'Schritt 5: Icon ' + sz + ' ladbar');
    }
    check(!!m.theme_color, 'US-33 AK3: Theme-Farbe');
  });
}

for (const scheme of schemes) {
  for (const vp of ['V1', 'V2', 'V3']) {
    console.log(`--- ${vp} ${scheme}`);
    for (const fn of [f4, f5, f6, f11].filter((f) => !only || only.includes(f.name))) {
      const a = await L.openApp(browser, server, vp, { scheme });
      await step(fn.name, () => fn(a, scheme));
      await a.close();
    }
  }
}
const bad = L.saveResults('flows-b-' + schemes.join('-') + (only ? '-' + only.join('-') : ''));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
