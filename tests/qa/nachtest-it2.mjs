// QA Nachtest Iteration 2: T-01–T-14 mit den ursprünglichen Reproduktionsschritten, F14 (Text-Export/-Import, B-07)
// und explorative Tests der geänderten Bereiche (Migration, Update-Hinweis, Doppeltipp, grosse Texte, eigenes Gericht → Scan).
// Aufruf: node tests/qa/nachtest-it2.mjs [Teil …]
// Teile: tfix, f14, f14tn, migration, update, doppelt, gross, eigen
// Ergebnis: tests/qa/out/nachtest-it2[-teile].json, Screenshots in tests/qa/out/shots/ (nicht eingecheckt).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import * as L from './qa-lib.mjs';
const { B, D, check, eq, step, h1, weekContent, navTo, scanFile, reviewTable, note } = L;

const parts = process.argv.slice(2);
const want = (n) => !parts.length || parts.includes(n);
const server = await L.startServer();
const browser = await L.launch();
const open = (vp = 'V1', o = {}) => L.openApp(browser, server, vp, o);
const VPS = ['V1', 'V2', 'V3'];
const SCHEMES = ['light', 'dark'];
const BW = ['template', 'Beispielwoche', '2026-12-07'];

const stored = async (p) => JSON.parse(await L.stored(p));
const payloadOf = (j) => ({ dishes: j.dishes, meals: j.meals, templates: j.templates, blanks: j.blanks, retired: j.retired, settings: j.settings });
async function startPage(a, ops = []) {
  await a.go();
  await L.seed(a.page, ops);
}
async function openWeekStart(p) {
  await navTo(p, 'Mehr');
  await p.getByRole('button', { name: /^Wochenbeginn/ }).first().click();
  await D(p, 'Wochenbeginn').waitFor();
}
async function closeAllDialogs(p) {
  for (let i = 0; i < 6 && (await p.getByRole('dialog').count()); i++) {
    await p.keyboard.press('Escape');
    await p.waitForTimeout(80);
  }
}
async function centerOf(loc) {
  const b = await loc.boundingBox();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
}
/** Doppeltipp mit dem Finger: zwei Touch-Tipps an derselben Stelle im Abstand ms. */
async function touchDouble(p, loc, ms = 90) {
  await loc.scrollIntoViewIfNeeded();
  await p.waitForTimeout(100);
  const c = await centerOf(loc);
  await p.touchscreen.tap(c.x, c.y);
  await p.waitForTimeout(ms);
  await p.touchscreen.tap(c.x, c.y);
  await p.waitForTimeout(250);
}
const dialogTitles = (p) => p.getByRole('dialog').evaluateAll((ds) => ds.map((x) => (x.querySelector('h2')?.textContent || '').trim()));

// =====================================================================================
// T-01 … T-14: ursprüngliche Reproduktionsschritte (Testbericht Kapitel 3)
// =====================================================================================
if (want('tfix')) {
  for (const vp of VPS)
    for (const scheme of SCHEMES) {
      L.begin('T-01', `${vp} ${scheme}`);
      const a = await open(vp, { scheme });
      const p = a.page;
      await startPage(a);
      for (const [day, meal] of [['Freitag', 'Abend'], ['Dienstag', null], ['Sonntag', 'Abend'], ['Montag', 'Mittag']]) {
        await step(`Wochenbeginn ${day} ${meal || ''}`, async () => {
          await openWeekStart(p);
          const d = D(p, 'Wochenbeginn');
          await d.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' }).getByRole('radio', { name: day, exact: true }).click();
          if (meal) await d.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: meal, exact: true }).click();
          await p.keyboard.press('Escape');
          await d.waitFor({ state: 'detached' });
          await navTo(p, 'Woche');
          await p.waitForTimeout(400);
          const lay = await p.evaluate(() => ({ scrollY, h1: Math.round(document.querySelector('h1').getBoundingClientRect().top), tabBottom: Math.round(document.querySelector('.tabbar').getBoundingClientRect().bottom), ih: innerHeight }));
          check(lay.scrollY === 0 && lay.h1 >= 0 && lay.tabBottom === lay.ih, `T-01 ${day} ${meal || ''}: Kopfzeile sichtbar, Tab-Leiste unten, kein Dokument-Scroll`, lay);
          check(await B(p, 'Nächste Woche').isVisible(), `T-01 ${day}: «Nächste Woche» sichtbar`);
          if (day === 'Freitag') await a.shot('n2-t01-woche-fr-abend');
        });
      }
      await a.close();
    }

  for (const vp of VPS) {
    L.begin('T-02', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a, [BW]);
    for (const mode of ['dblclick', 'touch', 'touch-langsam-150ms', 'zwei-getrennte-tipps']) {
      await step(`Entfernen ${mode}`, async () => {
        await L.seed(p, [BW]);
        await navTo(p, 'Woche');
        const before = (await weekContent(p))['Montag Mittag'];
        const b = p.getByRole('button', { name: 'Spaghetti Bolognese entfernen' }).first();
        if (mode === 'dblclick') await b.dblclick();
        else if (mode === 'touch') await touchDouble(p, b, 90);
        else if (mode === 'touch-langsam-150ms') await touchDouble(p, b, 150);
        else {
          await b.scrollIntoViewIfNeeded();
          await p.waitForTimeout(100);
          const c = await centerOf(b);
          await p.touchscreen.tap(c.x, c.y);
          await p.waitForTimeout(700);
          await p.touchscreen.tap(c.x, c.y);
          await p.waitForTimeout(250);
        }
        const after = (await weekContent(p))['Montag Mittag'] || [];
        if (mode === 'zwei-getrennte-tipps') {
          check(after.length === before.length - 2, 'getrennte Tipps (700 ms) werden nicht blockiert: 2 Einträge entfernt', after);
          return;
        }
        eq(after, before.slice(1), `T-02 ${mode}: nur Spaghetti Bolognese entfernt`);
        await B(p, 'Rückgängig').first().click();
        await p.waitForTimeout(150);
        eq((await weekContent(p))['Montag Mittag'], before, `T-02 ${mode}: «Rückgängig» stellt den Ausgangszustand her`);
      });
    }
    await a.close();
  }

  for (const vp of VPS) {
    L.begin('T-03', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a, [BW]);
    for (const mode of ['dblclick', 'touch']) {
      await step(`Speichern ${mode}`, async () => {
        await navTo(p, 'Gerichte');
        await B(p, 'Neues Gericht').click();
        const d = D(p, 'Neues Gericht');
        await d.getByRole('textbox').fill('Doppelgericht ' + mode);
        const sv = d.getByRole('button', { name: 'Speichern' }).last();
        if (mode === 'dblclick') await sv.dblclick();
        else await touchDouble(p, sv);
        await p.waitForTimeout(200);
        eq((await stored(p)).dishes.filter((x) => x.name === 'Doppelgericht ' + mode).length, 1, `T-03 ${mode}: genau 1 Gericht`);
        eq(await dialogTitles(p), [], `T-03 ${mode}: danach kein Dialog offen`);
        await closeAllDialogs(p);
      });
    }
    await a.close();
  }

  for (const vp of VPS) {
    L.begin('T-04', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a, [['setting', 'weekStart', { day: 4, meal: 'A' }], ['add', '2026-12-05', 'M', 'Pizza']]);
    await step('Woche leeren Fr Abend', async () => {
      eq(await h1(p), 'KW 50 · 4.–11. Dez. 2026', 'Vorbedingung KW 50 Fr Abend');
      await L.weekAction(p, 'Woche leeren');
      const t = await p.getByRole('dialog').last().locator('h2').innerText();
      eq(t.trim(), 'Alle 14 Felder der KW 50 (4.–11. Dez.) leeren?', 'T-04: Frage mit Datumsbereich');
      if (vp === 'V1') await a.shot('n2-t04-leeren');
      await closeAllDialogs(p);
    });
    await step('Woche leeren Montag Mittag (Gegenprobe)', async () => {
      await L.seed(p, [BW]);
      await L.weekAction(p, 'Woche leeren');
      eq((await p.getByRole('dialog').last().locator('h2').innerText()).trim(), 'Alle 14 Felder der KW 50 leeren?', 'US-07 AK1 Vorgabe ohne Bereich');
      await closeAllDialogs(p);
    });
    await a.close();
  }

  for (const vp of VPS)
    for (const scheme of SCHEMES) {
      L.begin('T-05', `${vp} ${scheme}`);
      const a = await open(vp, { scheme });
      const p = a.page;
      await startPage(a, [['blanks', 0]]);
      await step('Druckleiste gescrollt', async () => {
        await navTo(p, 'Drucken');
        await L.closeGuideIfOpen(p, 'Anleitung Drucken');
        await p.getByRole('radio', { name: 'Kärtchen' }).click();
        await p.waitForTimeout(150);
        for (const y of [0, 400, 100000]) {
          await p.evaluate((y) => {
            const m = document.querySelector('#main');
            m.scrollTop = y;
            window.scrollTo(0, y);
          }, y);
          await p.waitForTimeout(150);
          const r = await p.evaluate(() => {
            const btn = [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Drucken' && b.offsetParent);
            let bar = btn;
            while (bar && bar.parentElement && !/Kärtchen auf|Bogen|Bögen/.test(bar.textContent)) bar = bar.parentElement;
            const br = bar.getBoundingClientRect();
            const tb = document.querySelector('.tabbar').getBoundingClientRect();
            const pt = br.bottom + 4 < tb.top ? document.elementFromPoint(innerWidth / 2, Math.min(br.bottom + 12, tb.top - 2)) : null;
            const below = pt && pt.closest('.print-list li, li.dish, li, .row') ? pt : null;
            return { barBottom: Math.round(br.bottom), tabTop: Math.round(tb.top), gap: Math.round(tb.top - br.bottom), pos: getComputedStyle(bar).position, under: below ? (below.closest('li, .row, .opt')?.textContent || below.className || '').trim().slice(0, 40) : null };
          });
          note(`T-05 scroll ${y}: ` + JSON.stringify(r));
          check(!r.under, `T-05 scroll ${y}: keine Listeneinträge zwischen Druckleiste und Tab-Leiste`, r);
        }
        await a.shot('n2-t05-druck-kaertchen-unten');
      });
      await a.close();
    }

  {
    L.begin('T-06', 'V1 Text 200 %');
    const a = await open('V1');
    const p = a.page;
    await startPage(a, [BW]);
    await step('200 %', async () => {
      await p.addStyleTag({ content: 'html{font-size:200% !important}' });
      await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const links = [...document.querySelectorAll('.tabbar a, nav[aria-label="Hauptbereiche"] a')];
        const rects = links.map((l) => {
          const lab = [...l.querySelectorAll('*')].reverse().find((e) => e.textContent.trim() === l.textContent.trim() && e.children.length === 0) || l;
          const b = lab.getBoundingClientRect();
          return { t: l.textContent.trim(), l: b.left, r: b.right, clipped: lab.scrollWidth > lab.clientWidth + 1 };
        });
        const overlap = rects.slice(1).filter((x, i) => x.l < rects[i].r - 1).map((x) => x.t);
        return { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, overlap, clipped: rects.filter((x) => x.clipped).map((x) => x.t), off: rects.filter((x) => x.r > innerWidth + 1 || x.l < -1).map((x) => x.t) };
      });
      check(r.sw <= r.cw, 'T-06: kein horizontales Scrollen bei 200 %', r);
      eq(r.overlap, [], 'T-06: Tab-Beschriftungen überlappen nicht');
      eq(r.off, [], 'T-06: alle Tab-Beschriftungen im Bildschirm');
      note('T-06 abgeschnittene Tab-Beschriftungen (Ellipse): ' + JSON.stringify(r.clipped));
      await a.shot('n2-t06-text200');
    });
    await a.close();
  }

  for (const vp of VPS) {
    L.begin('T-07/T-14', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a, [['blanks', 1]]);
    await step('scan-schraeg', async () => {
      const r = await scanFile(p, L.FIX('scan-schraeg.jpg'));
      eq(r.state, 'review', 'Prüfansicht');
      const rt = await reviewTable(p);
      const all = rt.cells.map((c) => c.label + ' ' + c.text).join(' | ');
      check(/Montag 7\. Dez\. Mittag/.test(all), 'T-07: «Montag 7. Dez. Mittag» ausgeschrieben', all.slice(0, 160));
      check(!/\bMo 7\. Dez/.test(all), 'T-07: keine Abkürzung «Mo»', all.slice(0, 160));
      check((await p.getByRole('cell', { name: 'Montag 7. Dez. Mittag', exact: true }).count()) === 1, 'T-07: Zelle mit zugänglichem Namen «Montag 7. Dez. Mittag»');
      const img = await p.getByRole('img', { name: /erkannten Ecken/ }).getAttribute('aria-label');
      check(/12 Kärtchen|ausserhalb/.test(img), 'T-14: Overlay-Beschreibung nennt alle 12 Kärtchen bzw. das Kärtchen ausserhalb', img);
      note('T-14 Overlay-Name: ' + img);
      await a.shot('n2-t07-pruefen');
    });
    await step('scan-fr-abend', async () => {
      await L.seed(p, [['setting', 'weekStart', { day: 4, meal: 'A' }]]);
      const r = await scanFile(p, L.FIX('scan-fr-abend.jpg'));
      eq(r.state, 'review', 'Prüfansicht Fr Abend');
      const rt = await reviewTable(p);
      const all = rt.cells.map((c) => c.label + ' ' + c.text).join(' | ');
      check(/Freitag 4\. Dez\. Abend/.test(all), 'T-07: «Freitag 4. Dez. Abend»', all.slice(0, 160));
    });
    await a.close();
  }

  for (const vp of ['V1', 'V2']) {
    L.begin('T-08', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a);
    const N30 = 'Kartoffelgratin mit Rosmarin12'; // 30 Zeichen
    await step('Hinweis Neues Gericht', async () => {
      eq(Array.from(N30).length, 30, 'Testname 30 Zeichen');
      await navTo(p, 'Gerichte');
      await B(p, 'Neues Gericht').click();
      const d = D(p, 'Neues Gericht');
      await d.getByRole('textbox').fill(N30);
      await p.waitForTimeout(100);
      check(!/Langer Name/.test(await d.innerText()), 'T-08: bei 30 Zeichen kein Hinweis');
      await d.getByRole('textbox').fill(N30 + 'X');
      await p.waitForTimeout(100);
      const t = await d.innerText();
      check(/Langer Name/.test(t) && /gekürzt/.test(t), 'T-08: ab 31 Zeichen Hinweis «Langer Name … gekürzt»', t.slice(0, 200));
      const live = await d.evaluate((el) => [...el.querySelectorAll('*')].find((e) => /Langer Name/.test(e.textContent) && e.children.length < 3)?.closest('[aria-live],[role=status],[role=alert]')?.getAttribute('role') || null);
      note('T-08 Hinweis angekündigt (role): ' + live);
      const desc = await d.getByRole('textbox').evaluate((el) => (el.getAttribute('aria-describedby') || '').split(/\s+/).map((i) => document.getElementById(i)?.textContent || '').join(' '));
      check(/Langer Name/.test(desc), 'T-17: Namensfeld verweist per aria-describedby auf den Hinweis', desc);
      if (vp === 'V1') await a.shot('n2-t08-hinweis');
      await d.getByRole('button', { name: 'Speichern' }).last().click();
    });
    await step('Hinweis Gericht bearbeiten / Picker «neu anlegen»', async () => {
      await p.getByRole('button', { name: new RegExp('^' + N30 + 'X') }).first().click();
      const d = D(p, 'Gericht bearbeiten');
      await d.waitFor();
      check(/Langer Name/.test(await d.innerText()), 'T-08: Hinweis auch in «Gericht bearbeiten»');
      await closeAllDialogs(p);
      await navTo(p, 'Woche');
      await B(p, 'Hinzufügen: Dienstag Mittag').click();
      const pd = D(p, 'Dienstag Mittag');
      await pd.getByRole('searchbox').fill('Ein sehr langer Gerichtname mit vielen Wörtern');
      await pd.getByRole('button', { name: /neu anlegen/ }).first().click();
      await p.waitForTimeout(150);
      const txt = (await p.getByRole('dialog').allInnerTexts()).join(' ');
      check(/Langer Name/.test(txt), 'T-08/T-17: Hinweis auch beim Anlegen aus der Auswahl (US-04)', txt.slice(0, 300));
      // In der Auswahl gibt es kein eigenes Namensfeld (der Name ist der Suchtext); der Hinweis ist mit der Schaltfläche
      // «Hinzufügen» der Neuanlage verknüpft. Geprüft wird darum: ein Bedienelement des Dialogs verweist auf den Hinweis.
      const pdesc = await p.evaluate(() =>
        [...document.querySelectorAll('dialog[open] [aria-describedby]')]
          .map((el) => el.textContent.trim().slice(0, 30) + ' → ' + el.getAttribute('aria-describedby').split(/\s+/).map((i) => document.getElementById(i)?.textContent || '').join(' '))
          .filter((t) => /Langer Name/.test(t))
          .join(' | '),
      );
      check(/Langer Name/.test(pdesc), 'T-17: Hinweis in der Auswahl per aria-describedby mit der Anlege-Schaltfläche verknüpft', pdesc.slice(0, 200));
      note('T-17 Verknüpfung in der Auswahl: ' + pdesc.slice(0, 200));
      await closeAllDialogs(p);
    });
    await a.close();
  }

  // F13 Schritt 11 (Anforderungen 1.2, geändert: PL): Neuladen mit offenem, halb ausgefülltem Dialog
  for (const vp of ['V1', 'V3']) {
    L.begin('F13 Schritt 11', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a, [BW]);
    await step('Neuladen mit halb eingegebenem Gericht', async () => {
      const before = await L.stored(p);
      await navTo(p, 'Gerichte');
      await B(p, 'Neues Gericht').click();
      await D(p, 'Neues Gericht').getByRole('textbox').fill('Halb eingegeben');
      await a.reload();
      await p.waitForTimeout(200);
      eq(await p.evaluate(() => location.hash), '#/gerichte', 'F13-11: App bleibt auf der aufgerufenen Route');
      eq(await h1(p), 'Gerichte', 'F13-11: Bereich «Gerichte» sichtbar');
      eq(await p.locator('dialog[open]').count(), 0, 'F13-11: kein offener Dialog');
      eq(await p.getByRole('alert').count(), 0, 'F13-11: keine Fehlermeldung');
      eq(await L.stored(p), before, 'F13-11: Nutzdaten byte-gleich, kein «Halb eingegeben»');
    });
    await a.close();
  }

  for (const vp of VPS) {
    L.begin('T-09/T-10/T-11/T-12/T-13', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a, [BW]);
    await step('T-09', async () => {
      await navTo(p, 'Scannen');
      await L.closeGuideIfOpen(p, 'Anleitung Scannen');
      const l = p.getByRole('link', { name: /Zum Drucken/ }).first();
      const b = await l.boundingBox();
      check(b && b.width >= 44 && b.height >= 44, 'T-09: «Noch kein Raster? Zum Drucken» ≥ 44 × 44 px', b);
    });
    await step('T-12', async () => {
      await B(p, 'Anleitung').first().click();
      const g = p.getByRole('dialog', { name: 'Anleitung Scannen' }).or(p.getByRole('region', { name: 'Anleitung Scannen' }));
      const t = await g.first().innerText();
      if (vp !== 'V1') check(!/iPhone/.test(t), 'T-12: Anleitung Scannen auf dem iPad ohne «iPhone»', t.match(/[^.]*iPhone[^.]*/)?.[0]);
      note('T-12 Schritt mit Gerät: ' + (t.match(/[^.\n]*Halte[^.\n]*/)?.[0] || '-'));
      await closeAllDialogs(p);
    });
    await step('T-10', async () => {
      await navTo(p, 'Mehr');
      const b = p.getByRole('button', { name: 'Wochenbeginn', exact: true });
      eq(await b.count(), 1, 'T-10: getByRole(button, «Wochenbeginn», exact) findet genau 1');
      const desc = await b.evaluate((el) => (el.getAttribute('aria-describedby') || '').split(' ').map((i) => document.getElementById(i)?.textContent).join(' '));
      check(/Montag Mittag/.test(desc), 'T-10: Wert «Montag Mittag» als Beschreibung', desc);
    });
    await step('T-11', async () => {
      await B(p, 'Wochenbeginn').click();
      const d = D(p, 'Wochenbeginn');
      const rg = d.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' });
      const tabs = await rg.getByRole('radio').evaluateAll((rs) => rs.map((r) => r.tabIndex));
      eq(tabs.filter((t) => t === 0).length, 1, 'T-11: nur die gewählte Option in der Tab-Reihenfolge (Mahlzeit)', tabs);
      await rg.getByRole('radio', { name: 'Mittag' }).focus();
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(100);
      eq(await rg.getByRole('radio', { name: 'Abend' }).getAttribute('aria-checked'), 'true', 'T-11: Pfeil rechts wählt «Abend»');
      eq(await p.evaluate(() => document.activeElement?.textContent?.trim()), 'Abend', 'T-11: Fokus auf «Abend»');
      await p.keyboard.press('ArrowLeft');
      await p.waitForTimeout(100);
      eq(await rg.getByRole('radio', { name: 'Mittag' }).getAttribute('aria-checked'), 'true', 'T-11: Pfeil links zurück auf «Mittag»');
      const wd = d.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' });
      await wd.getByRole('radio', { name: 'Montag', exact: true }).focus();
      await p.keyboard.press('ArrowLeft'); // native Radios: Pfeil links am Anfang springt ans Ende (Pos1/Ende sind bei nativen Radios kein Browser-Verhalten)
      await p.waitForTimeout(100);
      const on = async (loc) => (await loc.getAttribute('aria-checked')) === 'true' || (await loc.isChecked().catch(() => false));
      note('Wochentag-Optionen: ' + (await wd.getByRole('radio').first().evaluate((e) => e.tagName + ' ' + (e.type || ''))));
      check(await on(wd.getByRole('radio', { name: 'Sonntag' })), 'T-11: Pfeil links auf «Montag» wählt «Sonntag» (Umlauf)');
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(100);
      check(await on(wd.getByRole('radio', { name: 'Montag', exact: true })), 'T-11: Pfeil rechts am Ende springt zu «Montag» (Umlauf)');
      await closeAllDialogs(p);
      // «Was drucken?»
      await navTo(p, 'Drucken');
      await L.closeGuideIfOpen(p, 'Anleitung Drucken');
      const wg = p.getByRole('radiogroup').filter({ has: p.getByRole('radio', { name: 'Kärtchen' }) }).first();
      const checkedName = await wg.locator('[aria-checked=true]').first().innerText();
      await wg.locator('[aria-checked=true]').first().focus();
      await p.keyboard.press('ArrowRight');
      await p.waitForTimeout(150);
      const now = await p.getByRole('radio', { checked: true }).first().innerText().catch(() => '');
      check(now.trim() !== checkedName.trim(), 'T-11: «Was drucken?» mit Pfeiltaste wechselbar', { vorher: checkedName, nachher: now });
      // Woche kopieren: Ziel-Auswahl
      await navTo(p, 'Woche');
      await L.weekAction(p, 'Woche kopieren');
      const cd = p.getByRole('dialog').last();
      const rgs = cd.getByRole('radiogroup');
      const n = await rgs.count();
      let ok = n > 0;
      for (let i = 0; i < n; i++) {
        const t = await rgs.nth(i).getByRole('radio').evaluateAll((rs) => rs.map((r) => r.tabIndex));
        if (t.length > 1 && t.filter((x) => x === 0).length !== 1) ok = false;
      }
      check(ok, `T-11: Radiogruppen in «Woche kopieren» (${n}) mit roving tabindex`);
      await closeAllDialogs(p);
    });
    await step('T-13', async () => {
      await navTo(p, 'Gerichte');
      for (const c of ['Hauptgericht', 'Beilage', 'Gemüse & Salat', 'Kalt & einfach', 'Spezial'])
        check((await p.getByRole('heading', { name: new RegExp('^' + c.replace('&', '&')), level: 3 }).count()) >= 1, `T-13: Überschrift h3 «${c}» in Gerichte`);
      check((await p.getByRole('heading', { level: 1 }).count()) === 1, 'T-13: Bereich «Gerichte» hat eine h1');
    });
    await a.close();
  }
}

// =====================================================================================
// F14 Text-Export/-Import (B-07)
// =====================================================================================
async function openCopy(p) {
  await navTo(p, 'Mehr');
  await B(p, 'Als Text kopieren').click();
  const d = D(p, 'Als Text kopieren');
  await d.waitFor();
  return d;
}
async function openPaste(p) {
  await navTo(p, 'Mehr');
  await B(p, 'Text einfügen').click();
  const d = D(p, 'Text einfügen');
  await d.waitFor();
  return d;
}
async function pasteAndCheck(p, text) {
  const d = await openPaste(p);
  await d.getByRole('textbox', { name: 'Text der Sicherung' }).fill(text);
  await d.getByRole('button', { name: 'Prüfen' }).click();
  await p.waitForTimeout(150);
  return d;
}

if (want('f14'))
  for (const vp of VPS)
    for (const scheme of SCHEMES) {
      L.begin('F14', `${vp} ${scheme}`);
      const a = await open(vp, { scheme });
      const p = a.page;
      await a.ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(server.url).origin });
      await startPage(a, [BW, ['dish', 'Kürbisrisotto', 'haupt'], ['blanks', 2], ['setting', 'lunch', '12:15'], ['add', '2026-12-16', 'A', 'Kürbisrisotto']]);
      let full = '';
      let dishesText = '';
      const orig = await stored(p);
      await step('Schritt 1: Als Text kopieren (Alle Daten)', async () => {
        const d = await openCopy(p);
        const ta = d.getByRole('textbox', { name: 'Daten als Text' });
        full = await ta.inputValue();
        const j = JSON.parse(full);
        eq(payloadOf(j), payloadOf(orig), 'Text enthält alle Daten (Gerichte, Mahlzeiten, Vorlagen, leere/stillgelegte Nummern, Einstellungen)');
        eq([j.app, j.schema], ['wochentisch', 2], 'Kopf app/schema');
        check(!/Mozilla|iPhone|userAgent/.test(full), 'keine Gerätedaten im Text');
        check(full.length < 20000, 'Text kompakt genug für einen Chat', full.length);
        note(`Textlänge alle Daten: ${full.length} Zeichen`);
        eq(await ta.getAttribute('readonly'), '', 'Textfeld nur lesbar');
        await d.getByRole('button', { name: 'Kopieren' }).click();
        await p.waitForTimeout(150);
        check(/Text kopiert/.test(await d.innerText()), 'Bestätigung «Text kopiert»');
        eq(await p.evaluate(() => navigator.clipboard.readText()), full, 'Zwischenablage = angezeigter Text');
        const small = await L.smallTargets(p, '[role=dialog]');
        check(small.length === 0, 'Touch-Ziele im Dialog ≥ 44 px', small);
        const ci = await L.contrastIssues(p, '[role=dialog]');
        check(ci.length === 0, 'Kontrast im Dialog', ci.slice(0, 3));
        if (vp !== 'V2') await L.noHScroll(p);
        await a.shot('n2-f14-kopieren');
        await d.getByRole('radio', { name: 'Nur Gerichte' }).click();
        await p.waitForTimeout(100);
        dishesText = await ta.inputValue();
        const k = JSON.parse(dishesText);
        eq([k.scope, !!k.meals, !!k.templates, !!k.settings], ['dishes', false, false, false], '«Nur Gerichte»: nur Gerichte, ohne Planung/Vorlagen/Einstellungen');
        eq(k.dishes, orig.dishes, '«Nur Gerichte»: alle Gerichte mit Nummer');
        eq([k.blanks, k.retired], [orig.blanks, orig.retired], '«Nur Gerichte»: leere und stillgelegte Nummern');
        check(/ohne Planung/.test(await d.innerText()) && /Planung bleibt erhalten/.test(await d.innerText()), 'US-42 AK3: Hinweis «ohne Planung» und «Planung bleibt erhalten»');
        await d.getByRole('button', { name: 'Fertig' }).click();
        await d.waitFor({ state: 'detached' });
        eq(await p.evaluate(() => document.activeElement?.textContent?.trim()), 'Als Text kopieren', 'Fokus zurück auf «Als Text kopieren»');
      });
      await step('Schritt 2: Fehlerfälle beim Einfügen (nichts geändert)', async () => {
        const before = await L.stored(p);
        const cases = [
          ['leer', '   ', /Bitte zuerst einen Text einfügen/],
          ['kaputt (abgeschnitten)', full.slice(0, Math.floor(full.length / 2)), /keine Wochentisch-Sicherung/],
          ['Prosa', 'Hallo zusammen, hier ist unser Wochenplan: Montag Pizza.', /keine Wochentisch-Sicherung/],
          ['fremdes JSON', '{"hallo":1}', /keine Wochentisch-Sicherung/],
          ['fremde App', '{"app":"rezepte","schema":1,"dishes":[]}', /keine Wochentisch-Sicherung/],
          ['JSON-Array', '[1,2,3]', /keine Wochentisch-Sicherung/],
          ['neuere Version', full.replace('"schema": 2', '"schema": 99'), /neueren Version/],
          ['Text mit Chat-Vorspann', 'Hier meine Daten:\n' + full, /keine Wochentisch-Sicherung/],
        ];
        for (const [n, t, re] of cases) {
          const d = await pasteAndCheck(p, t);
          const al = await d.getByRole('alert').innerText().catch(() => '');
          check(re.test(al), `Einfügen «${n}»: Meldung als alert`, al);
          eq(await d.getByRole('textbox').getAttribute('aria-invalid'), 'true', `Einfügen «${n}»: Feld aria-invalid`);
          eq(await d.getByRole('textbox').inputValue(), t, `Einfügen «${n}»: eingegebener Text bleibt stehen`);
          if (n === 'kaputt (abgeschnitten)') await a.shot('n2-f14-kaputt');
          await d.getByRole('button', { name: 'Abbrechen' }).click();
          await d.waitFor({ state: 'detached' });
        }
        eq(await L.stored(p), before, 'Fehlerfälle: Daten byte-gleich');
        // Text, der nur aus { dishes: [] } besteht (ohne app/schema): wird angenommen?
        // (Nachtest 2, T-19 / US-43 AK2): {"dishes":[]} ohne App-Kennung ist ein fremder Text
        const d = await pasteAndCheck(p, '{"dishes":[]}');
        const al = await d.getByRole('alert').innerText().catch(() => '');
        check(/keine Wochentisch-Sicherung/.test(al), 'T-19: «{"dishes":[]}» → «keine Wochentisch-Sicherung»', al);
        eq(await D(p, 'Daten importieren?').count(), 0, 'T-19: keine Bestätigung «Daten importieren?»');
        await closeAllDialogs(p);
        eq(await L.stored(p), before, 'T-19: Daten byte-gleich');
      });
      await step('Schritt 3: Text einfügen ersetzt alle Daten (Rundreise)', async () => {
        // Gerät B simulieren: Daten ändern
        await L.seed(p, [['add', '2026-12-08', 'M', 'Pizza'], ['setting', 'weekStart', { day: 4, meal: 'A' }]]);
        await pasteAndCheck(p, '\n  ' + full + '\n');
        const c = D(p, 'Daten importieren?');
        await c.waitFor();
        const t = await c.innerText();
        check(/37 Gerichte, \d+ Wochen?, 1 Vorlage\. Alle Daten auf diesem Gerät werden ersetzt\./.test(t.replace(/\s+/g, ' ')), 'Zusammenfassung wie US-30 AK1', t.replace(/\s+/g, ' ').slice(0, 160));
        check(await c.getByRole('button', { name: 'Zuerst sichern' }).isVisible(), '«Zuerst sichern» angeboten');
        await a.shot('n2-f14-bestaetigung');
        const dl = await L.download(p, () => c.getByRole('button', { name: 'Zuerst sichern' }).click()).catch((e) => ({ err: String(e).slice(0, 80) }));
        check(dl.name && /^wochentisch-daten-2026-12-09\.json$/.test(dl.name), '«Zuerst sichern» lädt Sicherung', dl.name || dl.err);
        await c.getByRole('button', { name: 'Importieren' }).click();
        await p.waitForTimeout(300);
        eq(payloadOf(await stored(p)), payloadOf(orig), 'nach Einfügen: Daten identisch zum Ausgangszustand');
        check(/Daten importiert/.test((await p.getByRole('status').allInnerTexts()).join(' ')), 'Meldung «Daten importiert»');
        eq(await h1(p), 'KW 50 · 7.–13. Dez. 2026', 'Woche nach Import (Wochenbeginn wieder Montag Mittag)');
      });
      // (Nachtest 2) Angepasst an Anforderungen 1.2 (US-44, Entscheid PL zu T-15): «Nur Gerichte» gleicht die Gerichteliste ab
      // statt alles zu ersetzen. Vorher erwartete dieser Schritt «Daten importieren?» / «werden ersetzt» (E-D39).
      await step('Schritt 4: «Nur Gerichte» einfügen gleicht die Gerichteliste ab (US-44)', async () => {
        await L.seed(p, [BW, ['setting', 'weekStart', { day: 4, meal: 'A' }], ['setting', 'lunch', '11:45']]);
        const pre = await stored(p);
        const preRaw = await L.stored(p);
        await pasteAndCheck(p, dishesText);
        eq(await D(p, 'Daten importieren?').count(), 0, 'US-44 AK1: keine Bestätigung «Daten importieren?»');
        const c = D(p, 'Gerichte abgleichen?');
        await c.waitFor();
        const t = (await c.innerText()).replace(/\s+/g, ' ');
        note('Bestätigung «Nur Gerichte»: ' + t);
        check(/1 neu, 0 geändert, 36 unverändert, Planung bleibt erhalten\./.test(t), 'US-44 AK5: «1 neu, 0 geändert, 36 unverändert, Planung bleibt erhalten.»', t);
        check(/Vorlagen und Einstellungen bleiben ebenfalls unverändert\./.test(t), 'US-44 AK5: «Vorlagen und Einstellungen bleiben ebenfalls unverändert.»', t);
        check(!/werden ersetzt/.test(t), 'US-44 AK1: kein «werden ersetzt»', t);
        await a.shot('n2-f14-nur-gerichte-abgleich');
        await c.getByRole('button', { name: 'Abbrechen' }).click();
        await p.waitForTimeout(200);
        eq(await L.stored(p), preRaw, 'US-44 AK5: «Abbrechen» ändert nichts');
        await pasteAndCheck(p, dishesText);
        await D(p, 'Gerichte abgleichen?').getByRole('button', { name: 'Abgleichen' }).click();
        await p.waitForTimeout(300);
        const post = await stored(p);
        eq([post.meals, post.templates, post.settings], [pre.meals, pre.templates, pre.settings], 'US-44 AK6: Mahlzeiten, Vorlagen, Einstellungen byte-gleich');
        eq(post.blanks, pre.blanks, 'US-44 AK6: Reservierungen aus dem Text nicht übernommen');
        const k = post.dishes.find((x) => x.name === 'Kürbisrisotto');
        check(k && k.card === 36 && k.cat === 'haupt', 'US-44 AK3: «Kürbisrisotto» neu mit Nr. 36', k);
        eq(post.dishes.length, 37, '37 Gerichte, keine Duplikate');
        const msg = (await p.getByRole('status').allInnerTexts()).join(' | ');
        check(/Gerichte abgeglichen: 1 neu, 0 geändert/.test(msg), 'US-44 AK7: Meldung «Gerichte abgeglichen: 1 neu, 0 geändert»', msg);
        await p.getByRole('button', { name: 'Rückgängig' }).first().click();
        await p.waitForTimeout(300);
        eq(await L.stored(p), preRaw, 'US-44 AK7: «Rückgängig» stellt den Stand byte-gleich her');
        // Gleicher Text noch einmal nach dem Abgleich: keine Änderungen nötig
        await pasteAndCheck(p, dishesText);
        await D(p, 'Gerichte abgleichen?').getByRole('button', { name: 'Abgleichen' }).click();
        await p.waitForTimeout(300);
        await pasteAndCheck(p, dishesText);
        const c2 = p.getByRole('dialog').last();
        const t2 = (await c2.innerText()).replace(/\s+/g, ' ');
        check(/Keine Änderungen nötig: alle 37 Gerichte sind schon gleich\./.test(t2) && (await c2.getByRole('button', { name: 'Fertig' }).count()) === 1, 'US-44 AK5: «Keine Änderungen nötig …» nur mit «Fertig»', t2.slice(0, 200));
        await closeAllDialogs(p);
      });
      await a.close();

      // Zwischenablage verweigert
      L.begin('F14b', `${vp} ${scheme} Zwischenablage verweigert`);
      const b = await open(vp, { scheme });
      const q = b.page;
      await b.ctx.addInitScript(() => {
        if (navigator.clipboard) navigator.clipboard.writeText = () => Promise.reject(new DOMException('denied', 'NotAllowedError'));
      });
      await startPage(b, [BW]);
      await step('Kopieren verweigert', async () => {
        const d = await openCopy(q);
        await d.getByRole('button', { name: 'Kopieren' }).click();
        await q.waitForTimeout(200);
        const t = await d.innerText();
        check(/Kopieren nicht möglich/.test(t), 'Hinweis «Kopieren nicht möglich … von Hand»', t.slice(0, 120));
        const sel = await q.evaluate(() => {
          const ta = document.activeElement;
          return { tag: ta?.tagName, s: ta?.selectionStart, e: ta?.selectionEnd, len: ta?.value?.length };
        });
        check(sel.tag === 'TEXTAREA' && sel.s === 0 && sel.e === sel.len, 'Text im Feld fokussiert und ganz markiert', sel);
        const live = await d.getByRole('status').filter({ hasText: 'Kopieren nicht möglich' }).count();
        check(live === 1, 'Hinweis in role=status angekündigt');
        await b.shot('n2-f14b-verweigert');
      });
      await step('Zwischenablage fehlt ganz (unsicherer Kontext)', async () => {
        await closeAllDialogs(q);
        await q.evaluate(() => Object.defineProperty(navigator, 'clipboard', { get: () => undefined, configurable: true }));
        const d = await openCopy(q);
        await d.getByRole('button', { name: 'Kopieren' }).click();
        await q.waitForTimeout(200);
        check(/Kopieren nicht möglich/.test(await d.innerText()), 'ohne navigator.clipboard: Hinweis statt Fehler');
      });
      await b.close();
    }

// =====================================================================================
// F14 Schritte 9–11 (Text TN mit Konflikten, US-44) und F13 Schritt 8 (Doppeltipp «Importieren»/«Abgleichen»)
// =====================================================================================
if (want('f14tn'))
  for (const vp of VPS) {
    L.begin('F14 Schritt 9–11 / F13 Schritt 8', vp);
    const a = await open(vp);
    const p = a.page;
    const TN = fs.readFileSync(L.FIX('text-nur-gerichte-konflikt.json'), 'utf8');
    const C = [['dish', 'Hörnli mit Ghackets', 'haupt'], ['blanks', 4], ['setting', 'weekStart', { day: 4, meal: 'A' }], ['setting', 'lunch', '11:45'], ['add', '2026-12-07', 'M', 'Lasagne'], ['add', '2026-12-07', 'M', 'Pizza'], ['add', '2026-12-09', 'A', 'Hörnli mit Ghackets'], ['add', '2026-12-11', 'M', 'Reis']];
    await startPage(a, C);
    await step('Schritt 9–11', async () => {
      const pre = await stored(p);
      const preRaw = await L.stored(p);
      eq([pre.dishes.find((d) => d.name === 'Hörnli mit Ghackets')?.card, pre.blanks], [36, [37, 38, 39, 40]], 'Vorbedingung Gerät C');
      await pasteAndCheck(p, TN);
      const c = D(p, 'Gerichte abgleichen?');
      await c.waitFor();
      const t = (await c.innerText()).replace(/\s+/g, ' ');
      note('Bestätigung TN: ' + t.slice(0, 600));
      check(/3 neu, 4 geändert, 33 unverändert, Planung bleibt erhalten\./.test(t), 'Schritt 9: «3 neu, 4 geändert, 33 unverändert …»', t.slice(0, 200));
      check(/Nr\. 3: Pizza bekommt Nr\. 41, Nr\. 3 wird Pizza Margherita\./.test(t), 'Schritt 9: Konflikt Nr. 3');
      check(/Nr\. 36: Hörnli mit Ghackets bekommt Nr\. 42, Nr\. 36 wird Kürbis «Spezial» & Co\./.test(t), 'Schritt 9: Konflikt Nr. 36');
      check(/Lasagne: Nr\. 12 wird Nr\. 40/.test(t) && /Nr\. 40: Reservierung aufgehoben/.test(t), 'Schritt 9: Konflikte Lasagne / Reservierung Nr. 40');
      check(!/werden ersetzt/.test(t), 'Schritt 9: kein «werden ersetzt»');
      if (vp === 'V1') await a.shot('n2-f14-tn-konflikte');
      // F13 Schritt 8: Doppeltipp auf «Abgleichen»
      await touchDouble(p, c.getByRole('button', { name: 'Abgleichen' }));
      eq(await p.locator('dialog[open]').count(), 0, 'F13-8: nach Doppeltipp «Abgleichen» kein Dialog offen');
      const post = await stored(p);
      const by = (n) => post.dishes.find((d) => d.name === n);
      eq(post.dishes.length, 40, 'Schritt 10: 40 Gerichte');
      eq(['Pizza Margherita', 'Pizza', 'Hörnli mit Ghackets', 'Lasagne', 'Hirsotto', 'Kürbis «Spezial» & Co.'].map((n) => by(n)?.card), [3, 41, 42, 40, 12, 36], 'Schritt 10: Nummern');
      eq([by('Reis')?.cat, by('Reis')?.card, by('Hirsotto')?.cat], ['haupt', 16, 'beilage'], 'Schritt 10: Reis Hauptgericht Nr. 16, Hirsotto Beilage');
      eq(new Set(post.dishes.map((d) => d.card).filter((x) => x !== null)).size, post.dishes.filter((d) => d.card !== null).length, 'Schritt 10: keine doppelte Nummer');
      eq(post.blanks, [37, 38, 39], 'Schritt 10: leere Kärtchen 37–39');
      eq([post.meals, post.templates, post.settings], [pre.meals, pre.templates, pre.settings], 'Schritt 10: Mahlzeiten, Vorlagen, Einstellungen byte-gleich');
      await navTo(p, 'Woche');
      eq(await h1(p), 'KW 50 · 4.–11. Dez. 2026', 'Schritt 10: Woche');
      eq(await weekContent(p), { 'Montag Mittag': ['Lasagne', 'Pizza'], 'Mittwoch Abend': ['Hörnli mit Ghackets'], 'Freitag Mittag': ['Reis'] }, 'Schritt 10: Inhalt');
      await L.weekAction(p, 'Import rückgängig');
      await p.waitForTimeout(300);
      await closeAllDialogs(p);
      eq(await L.stored(p), preRaw, 'Schritt 11 / F13-8: ein «Import rückgängig» stellt den Stand vor dem Abgleich byte-gleich her');
    });
    await step('F13 Schritt 8: Doppeltipp «Importieren» (voller Text)', async () => {
      const d0 = await openCopy(p);
      const full = await d0.getByRole('textbox').inputValue();
      await closeAllDialogs(p);
      await L.seed(p, [BW]);
      const preRaw = await L.stored(p);
      await pasteAndCheck(p, full);
      const c = D(p, 'Daten importieren?');
      await c.waitFor();
      await touchDouble(p, c.getByRole('button', { name: 'Importieren' }));
      eq(await p.locator('dialog[open]').count(), 0, 'F13-8: nach Doppeltipp «Importieren» kein Dialog offen');
      const u = p.getByRole('button', { name: 'Rückgängig' }).first();
      await u.click();
      await p.waitForTimeout(300);
      eq(await L.stored(p), preRaw, 'F13-8: ein «Rückgängig» stellt den Stand vor dem Import byte-gleich her');
      check(/Rückgängig gemacht/.test((await p.getByRole('status').allInnerTexts()).join(' ')), 'US-43 AK5: Meldung «Rückgängig gemacht»');
    });
    await a.close();
  }

// =====================================================================================
// Migration Schema 1 → 2
// =====================================================================================
if (want('migration')) {
  const raw1 = fs.readFileSync(L.FIX('schema-1.json'), 'utf8');
  const EXP_MEALS = {
    '2026-11-30': { M: ['d-spag', 'd-salat'] },
    '2026-12-04': { A: ['d-pizza'] },
    '2026-12-06': { A: ['d-suppe'] },
    '2026-12-08': { M: ['d-reis'] },
    '2026-12-09': { A: ['d-spag'] },
  };
  const checkState = (j, what) => {
    eq(j.schema, 2, what + ': Schema 2');
    eq(j.meals, EXP_MEALS, what + ': Mahlzeiten pro Datum');
    eq(j.dishes.map((d) => [d.id, d.card]), [['d-spag', 0], ['d-salat', 22], ['d-pizza', 3], ['d-reis', 16], ['d-suppe', null]], what + ': Gerichte mit Nummern');
    eq(j.templates[0]?.name, 'Standardwoche', what + ': Vorlage');
    note(what + ': Vorlage slots ' + JSON.stringify(j.templates[0]?.slots || j.templates[0]));
    eq([j.blanks, j.retired], [[40, 41], [7]], what + ': leere/stillgelegte Nummern');
    eq([j.settings.lunch, j.settings.dinner, j.settings.duration, j.settings.calName, j.settings.weekStart], ['12:15', '19:00', 60, 'Familie', { day: 0, meal: 'M' }], what + ': Einstellungen + Wochenbeginn Vorgabe');
  };
  for (const vp of ['V1', 'V2']) {
    L.begin('X-Migration', vp + ' localStorage');
    const a = await open(vp, { init: { 'wochentisch:data': raw1, 'wochentisch:ui': JSON.stringify({ welcomeDone: true, installHintUntil: '2099-01-01', guidePrintSeen: true, guideScanSeen: true }) } });
    const p = a.page;
    await step('Start mit Schema-1-Daten', async () => {
      await a.go();
      const j = await stored(p);
      checkState(j, 'gespeichert nach Start');
      const bk = await p.evaluate(() => localStorage.getItem('wochentisch:backup-schema-1'));
      eq(bk, raw1, 'Rohdaten unter wochentisch:backup-schema-1 gesichert');
      const msgs = (await p.getByRole('status').allInnerTexts()).concat(await p.getByRole('alert').allInnerTexts()).join(' | ');
      note('Meldungen beim Start: ' + (msgs || '–'));
      check(!/beschädigt/.test(msgs), 'keine Meldung «beschädigt» bei gültigen Schema-1-Daten', msgs);
      eq(await h1(p), 'KW 50 · 7.–13. Dez. 2026', 'KW 50');
      eq(await weekContent(p), { 'Dienstag Mittag': ['Reis'], 'Mittwoch Abend': ['Spaghetti Bolognese'] }, 'KW 50 aus Schema 1');
      await B(p, 'Vorherige Woche').click();
      await p.waitForTimeout(100);
      eq(await weekContent(p), { 'Montag Mittag': ['Spaghetti Bolognese', 'Gemischter Salat'], 'Freitag Abend': ['Pizza'], 'Sonntag Abend': ['Tomatensuppe'] }, 'KW 49 aus Schema 1');
      await a.shot('n2-migration-kw49');
      await navTo(p, 'Gerichte');
      check(/ohne Nr\./.test(await p.locator('#main').innerText()), 'Tomatensuppe «ohne Nr.»');
      check(/Leere Kärtchen/.test(await p.locator('#main').innerText()) && /40/.test(await p.locator('#main').innerText()), 'leere Kärtchen 40/41 sichtbar');
    });
    await step('Neuladen: keine zweite Migration, Sicherung bleibt', async () => {
      await L.addViaPicker(p, 'Montag Mittag', ['Pizza']).catch(async () => {
        await navTo(p, 'Woche');
        await L.addViaPicker(p, 'Montag Mittag', ['Pizza']);
      });
      const s1 = await L.stored(p);
      await a.reload();
      eq(await L.stored(p), s1, 'Neuladen ändert gespeicherte Daten nicht');
      eq(await p.evaluate(() => localStorage.getItem('wochentisch:backup-schema-1')), raw1, 'Sicherung unverändert');
    });
    await step('Wochenbeginn Fr Abend nach Migration', async () => {
      const s1 = await stored(p);
      await openWeekStart(p);
      const d = D(p, 'Wochenbeginn');
      await d.getByRole('radiogroup', { name: 'Wochenbeginn Wochentag' }).getByRole('radio', { name: 'Freitag', exact: true }).click();
      await d.getByRole('radiogroup', { name: 'Wochenbeginn Mahlzeit' }).getByRole('radio', { name: 'Abend', exact: true }).click();
      await closeAllDialogs(p);
      eq((await stored(p)).meals, s1.meals, 'Mahlzeiten nach Wochenbeginn-Wechsel gleich');
      await navTo(p, 'Woche');
      eq(await h1(p), 'KW 50 · 4.–11. Dez. 2026', 'KW 50 Fr Abend');
      eq((await weekContent(p))['Freitag Abend'], ['Pizza'], 'Pizza 4.12. Abend in Planwoche Fr Abend');
    });
    await a.close();
  }
  for (const via of ['Datei', 'Text']) {
    L.begin('X-Migration', 'V1 Import ' + via);
    const a = await open('V1');
    const p = a.page;
    await startPage(a, [BW]);
    await step('Import Schema 1 über ' + via, async () => {
      if (via === 'Datei') {
        await navTo(p, 'Mehr');
        await L.chooseFile(p, 'Daten importieren', L.FIX('schema-1.json'));
      } else await pasteAndCheck(p, raw1);
      const c = D(p, 'Daten importieren?');
      await c.waitFor();
      const t = (await c.innerText()).replace(/\s+/g, ' ');
      check(/5 Gerichte, 2 Wochen, 1 Vorlage/.test(t), 'Zusammenfassung 5/2/1', t.slice(0, 120));
      await c.getByRole('button', { name: 'Importieren' }).click();
      await p.waitForTimeout(300);
      checkState(await stored(p), 'nach Import ' + via);
    });
    await a.close();
  }
  {
    L.begin('X-Migration', 'V1 Sonderfälle');
    const a = await open('V1');
    const p = a.page;
    await startPage(a);
    await step('Schema 1 mit _dropped / ungültigen Einträgen / ohne schema', async () => {
      const j = JSON.parse(raw1);
      j._dropped = 99;
      j.weeks['2026-12-07'].slots['9X'] = ['d-spag'];
      j.weeks['kein-datum'] = { slots: { '0M': ['d-spag'] } };
      j.weeks['2026-12-07'].slots['3M'] = ['gibt-es-nicht'];
      delete j.schema;
      await pasteAndCheck(p, JSON.stringify(j));
      const c = D(p, 'Daten importieren?');
      await c.waitFor();
      await c.getByRole('button', { name: 'Importieren' }).click();
      await p.waitForTimeout(300);
      const msg = (await p.getByRole('status').allInnerTexts()).join(' | ');
      note('Meldung nach bereinigtem Import: ' + msg);
      check(/3 Einträge bereinigt/.test(msg), 'T-20 / US-30 AK3: Meldung nennt alle 3 bereinigten Einträge (Slot 9X, Woche ohne Datum, unbekanntes Gericht)', msg);
      const s = await stored(p);
      eq(s.meals, EXP_MEALS, 'ungültige Einträge verworfen, gültige erhalten');
      check(!('_dropped' in s), '_dropped nicht gespeichert');
    });
    await step('Schema-1-Daten im Speicher mit Lücke im Kontingent (Sicherung passt nicht)', async () => {
      // Speicher fast voll: Sicherung kann fehlen, Migration muss trotzdem gespeichert werden
      await p.evaluate((raw) => {
        localStorage.clear();
        localStorage.setItem('wochentisch:data', raw);
        localStorage.setItem('wochentisch:ui', JSON.stringify({ welcomeDone: true, installHintUntil: '2099-01-01' }));
        const orig = Storage.prototype.setItem;
        sessionStorage.setItem('qaQuota', '1');
        void orig;
      }, raw1);
      await p.addInitScript(() => {
        if (sessionStorage.getItem('qaQuota') !== '1') return;
        const orig = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k, v) {
          if (String(k).startsWith('wochentisch:backup')) throw new DOMException('voll', 'QuotaExceededError');
          return orig.call(this, k, v);
        };
      });
      await a.reload();
      const s = await stored(p);
      eq(s.schema, 2, 'Migration trotz voller Sicherung gespeichert');
      eq(s.meals, EXP_MEALS, 'Mahlzeiten migriert');
      await p.evaluate(() => sessionStorage.removeItem('qaQuota'));
    });
    await a.close();
  }
}

// =====================================================================================
// Update-Hinweis (US-34 AK2, NFR-12)
// =====================================================================================
async function siteServer(root) {
  const port = await new Promise((res) => {
    const s = require_net().createServer();
    s.listen(0, () => {
      const pt = s.address().port;
      s.close(() => res(pt));
    });
  });
  const proc = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${port}/index.html`)).ok) break;
    } catch {
      /* */
    }
    await L.sleep(100);
  }
  return { url: `http://localhost:${port}`, close: () => proc.kill() };
}
import net from 'node:net';
const require_net = () => net;

if (want('update')) {
  const { buildSite, SITE_FILES } = await import('../tools/build-site.mjs');
  for (const vp of ['V1', 'V3']) {
    L.begin('X-Update', vp);
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qa-upd-'));
    const site = path.join(dir, 'site');
    const b1 = buildSite(site);
    const srv = await siteServer(site);
    const a = await L.openApp(browser, srv, vp, { sw: true });
    const p = a.page;
    let loads = 0;
    let b2 = null;
    p.on('load', () => loads++);
    await step('Gleicher Inhalt → kein Hinweis', async () => {
      await a.go();
      await L.seed(p, [BW]);
      await p.waitForFunction(() => !!navigator.serviceWorker.controller, null, { timeout: 15000 });
      const b1b = buildSite(site);
      eq(b1b, b1, 'gleicher Inhalt → gleicher BUILD');
      await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
      await p.waitForTimeout(3000);
      eq(await p.getByText('Neue Version verfügbar').count(), 0, 'kein Update-Hinweis bei gleichem Inhalt');
    });
    await step('Update mitten in der Bearbeitung', async () => {
      await navTo(p, 'Gerichte');
      await B(p, 'Neues Gericht').click();
      const d = D(p, 'Neues Gericht');
      await d.getByRole('textbox').fill('Halbfertig');
      const data = await L.stored(p);
      const before = loads;
      // neue Version: Kopie der Quelle mit geänderter CSS-Datei, BUILD = Inhalts-Hash (wie beim Deploy)
      const src2 = path.join(dir, 'src2');
      fs.mkdirSync(src2);
      // (Entwicklung, E-D64) Dateiliste der Seite aus build-site.mjs (neu: print-frame.html, print.html)
      for (const f of SITE_FILES) fs.cpSync(path.join(L.ROOT, f), path.join(src2, f), { recursive: true });
      fs.appendFileSync(path.join(src2, 'css', 'tokens.css'), '\n/* QA neue Version */\n');
      b2 = buildSite(site, null, src2);
      check(b2 !== b1, 'geänderter Inhalt → neuer BUILD', [b1, b2]);
      await p.evaluate(() => navigator.serviceWorker.getRegistration().then((r) => r.update()));
      await p.getByText('Neue Version verfügbar').first().waitFor({ timeout: 20000 });
      await p.waitForTimeout(2000);
      eq(loads, before, 'kein stiller Neustart');
      check(await d.isVisible(), 'Dialog «Neues Gericht» bleibt offen');
      eq(await d.getByRole('textbox').inputValue(), 'Halbfertig', 'Eingabe bleibt erhalten');
      const hint = p.getByText('Neue Version verfügbar').first();
      const r = await hint.evaluate((el) => {
        const box = el.closest('[role=status], .banner, .update') || el;
        const b = box.getBoundingClientRect();
        const tb = document.querySelector('.tabbar')?.getBoundingClientRect();
        return { top: Math.round(b.top), bottom: Math.round(b.bottom), ih: innerHeight, tabTop: tb && Math.round(tb.top), role: box.getAttribute('role') };
      });
      note('Update-Hinweis Lage: ' + JSON.stringify(r));
      await a.shot('n2-update-hinweis-dialog');
      await closeAllDialogs(p);
      await p.waitForTimeout(200);
      const vis = await p.getByRole('button', { name: 'Neu laden' }).isVisible();
      check(vis, '«Neu laden» sichtbar nach Schliessen des Dialogs');
      const r2 = await p.getByRole('button', { name: 'Neu laden' }).evaluate((el) => {
        const b = el.getBoundingClientRect();
        const tb = document.querySelector('.tabbar').getBoundingClientRect();
        return { top: Math.round(b.top), bottom: Math.round(b.bottom), tabTop: Math.round(tb.top), ih: innerHeight, covered: document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) !== el && !el.contains(document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)) };
      });
      check(!r2.covered && r2.bottom <= r2.ih, '«Neu laden» nicht verdeckt und im Bildschirm', r2);
      const small = await L.smallTargets(p, '.update, [role=status]');
      note('Touch-Ziele Update-Hinweis < 44: ' + JSON.stringify(small));
      await a.shot('n2-update-hinweis');
      await Promise.all([p.waitForEvent('load', { timeout: 20000 }), B(p, 'Neu laden').click()]);
      await p.waitForSelector('body[data-view]');
      await p.waitForTimeout(1500);
      eq(loads, before + 1, 'genau ein Neuladen');
      eq(await L.stored(p), data, 'Daten unverändert nach Update');
      eq(await p.evaluate(() => caches.keys()), ['wochentisch-1.0.0-' + b2], 'nur neuer Cache');
      eq(await p.getByText('Neue Version verfügbar').count(), 0, 'Hinweis weg nach Neuladen');
    });
    a.log.foreign.splice(0, a.log.foreign.length, ...a.log.foreign.filter((u) => !u.startsWith(srv.url)));
    await a.close();
    srv.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

// =====================================================================================
// Doppeltipp-Schutz überall
// =====================================================================================
if (want('doppelt'))
  for (const vp of ['V1', 'V2']) {
    L.begin('X-Doppeltipp', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a, [BW, ['blanks', 3]]);
    await step('Leere Kärtchen freigeben (Doppeltipp)', async () => {
      await navTo(p, 'Gerichte');
      const before = (await stored(p)).blanks;
      const rel = p.getByRole('button', { name: new RegExp('freigeben', 'i') }).first();
      note('Freigeben-Knopf: ' + (await rel.innerText()));
      await touchDouble(p, rel);
      const after = (await stored(p)).blanks;
      eq(after, before.slice(1), 'Doppeltipp «Freigeben» gibt nur eine Nummer frei');
      eq(await dialogTitles(p), [], 'Doppeltipp «Freigeben»: zweiter Tipp öffnet kein Gericht darunter');
      await closeAllDialogs(p);
      const ub = p.getByRole('button', { name: 'Rückgängig' }).first();
      if (await ub.count()) {
        await ub.click();
        await p.waitForTimeout(150);
        eq((await stored(p)).blanks, before, '«Rückgängig» stellt alle leeren Kärtchen wieder her');
      }
    });
    await step('Gericht löschen (Doppeltipp auf «Gericht löschen»)', async () => {
      await a.go();
      await L.seed(p, [BW]);
      await navTo(p, 'Gerichte');
      await p.getByRole('button', { name: /^Pizza/ }).first().click();
      const d = D(p, 'Gericht bearbeiten');
      await d.waitFor();
      const del = d.getByRole('button', { name: 'Gericht löschen' });
      await touchDouble(p, del);
      const titles = await dialogTitles(p);
      note('nach Doppeltipp «Gericht löschen» offene Dialoge: ' + JSON.stringify(titles));
      check((await stored(p)).dishes.some((x) => x.name === 'Pizza'), 'Doppeltipp «Gericht löschen» löscht nicht ohne Bestätigung');
      await closeAllDialogs(p);
    });
    await step('Alle Daten löschen (Doppeltipp)', async () => {
      await navTo(p, 'Mehr');
      await touchDouble(p, B(p, 'Alle Daten löschen'));
      const titles = await dialogTitles(p);
      note('nach Doppeltipp «Alle Daten löschen»: ' + JSON.stringify(titles));
      eq(titles, ['Alle Daten löschen?'], 'Doppeltipp «Alle Daten löschen»: erster Bestätigungsschritt (mit «Zuerst exportieren») bleibt offen');
      await closeAllDialogs(p);
    });
    await step('Wochenaktionen → Woche leeren (Doppeltipp)', async () => {
      await a.go();
      await L.seed(p, [BW]);
      await B(p, 'Wochenaktionen').click();
      await touchDouble(p, D(p, 'Wochenaktionen').getByRole('button', { name: 'Woche leeren', exact: true }));
      const titles = await dialogTitles(p);
      eq(Object.keys(await weekContent(p)).length, 14, 'Woche nicht ohne Bestätigung geleert');
      note('nach Doppeltipp «Woche leeren»: ' + JSON.stringify(titles));
      await closeAllDialogs(p);
    });
    await step('Vorlage anwenden → Vorlage wählen (Doppeltipp)', async () => {
      await a.go();
      await L.seed(p, [['add', '2026-12-07', 'M', 'Pizza']]);
      await L.weekAction(p, 'Vorlage anwenden');
      const d = p.getByRole('dialog').last();
      const item = d.getByRole('button', { name: /Beispielwoche/ }).first();
      await touchDouble(p, item);
      const titles = await dialogTitles(p);
      note('nach Doppeltipp «Beispielwoche»: ' + JSON.stringify(titles) + ' Montag Mittag: ' + JSON.stringify((await weekContent(p))['Montag Mittag']));
      eq((await weekContent(p))['Montag Mittag'], ['Pizza'], 'Doppeltipp auf Vorlage wählt nicht ungefragt «Ersetzen»/«Ergänzen» (Frage bleibt offen)');
      await closeAllDialogs(p);
    });
    await step('Auswahl: Gericht doppelt angetippt', async () => {
      await a.go();
      await L.seed(p, []);
      await B(p, 'Hinzufügen: Montag Mittag').click();
      const d = D(p, 'Montag Mittag');
      await touchDouble(p, d.getByRole('button', { name: 'Pizza', exact: true }).first());
      await d.getByRole('button', { name: 'Fertig' }).click();
      note('Doppeltipp auf «Pizza» in der Auswahl → Montag Mittag: ' + JSON.stringify((await weekContent(p))['Montag Mittag']));
    });
    await step('Prüfansicht: Doppeltipp «Ignorieren»', async () => {
      await a.go();
      await L.seed(p, [['blanks', 1]]);
      const r = await scanFile(p, L.FIX('scan-schraeg.jpg'));
      eq(r.state, 'review', 'Prüfansicht');
      const n0 = await p.getByRole('button', { name: 'Ignorieren' }).count();
      const ig = p.getByRole('button', { name: 'Ignorieren' }).first();
      await ig.scrollIntoViewIfNeeded();
      await touchDouble(p, ig);
      const n1 = await p.getByRole('button', { name: 'Ignorieren' }).count();
      const titles = await dialogTitles(p);
      note(`Ignorieren: vorher ${n0}, nachher ${n1}, Dialoge ${JSON.stringify(titles)}`);
      check(n1 === n0 - 1 && titles.length === 0, 'Doppeltipp «Ignorieren» löst nur eine Karte und öffnet nichts', { n0, n1, titles });
      await closeAllDialogs(p);
    });
    await step('Woche: Nach unten (Doppeltipp)', async () => {
      await a.go();
      await L.seed(p, [BW]);
      await navTo(p, 'Woche');
      if (vp === 'V2') await B(p, 'Spaghetti Bolognese verschieben').first().click();
      const before = (await weekContent(p))['Montag Mittag'];
      await touchDouble(p, B(p, 'Spaghetti Bolognese nach unten').first());
      note('Doppeltipp «nach unten»: ' + JSON.stringify(before) + ' → ' + JSON.stringify((await weekContent(p))['Montag Mittag']));
    });
    await a.close();
  }

// =====================================================================================
// Grosse Texte, Emoji/HTML im Text
// =====================================================================================
const EMOJI = 'Kürbis 🎃 Risotto 👨‍👩‍👧';
const HTMLN = '</textarea><img src=x onerror="window.__xss=1">&amp; "Zitat" \\n';
if (want('gross')) {
  L.begin('X-Text gross', 'V1');
  const a = await open('V1');
  const p = a.page;
  await startPage(a, [BW]);
  await step('1 MB Unsinn', async () => {
    const before = await L.stored(p);
    const junk = 'Wochentisch '.repeat(Math.ceil(1048576 / 12)).slice(0, 1048576);
    const d = await openPaste(p);
    const t0 = Date.now();
    await d.getByRole('textbox').fill(junk);
    const t1 = Date.now();
    await d.getByRole('button', { name: 'Prüfen' }).click();
    await d.getByRole('alert').waitFor();
    const t2 = Date.now();
    note(`1 MB Unsinn: Einfügen ${t1 - t0} ms, Prüfen bis Meldung ${t2 - t1} ms`);
    check(t2 - t1 < 2000, '1 MB Unsinn: Meldung < 2 s', t2 - t1);
    check(/keine Wochentisch-Sicherung/.test(await d.getByRole('alert').innerText()), '1 MB Unsinn: «keine Wochentisch-Sicherung»');
    eq(await L.stored(p), before, 'nichts geändert');
    await closeAllDialogs(p);
  });
  await step('1 MB gültige Sicherung (Füllfeld)', async () => {
    const d0 = await openCopy(p);
    const j = JSON.parse(await d0.getByRole('textbox').inputValue());
    await closeAllDialogs(p);
    j.notiz = 'x'.repeat(1048576);
    const big = JSON.stringify(j, null, 1);
    const t0 = Date.now();
    await pasteAndCheck(p, big);
    const c = D(p, 'Daten importieren?');
    await c.waitFor({ timeout: 10000 });
    note(`1 MB gültig: bis Bestätigung ${Date.now() - t0} ms`);
    await c.getByRole('button', { name: 'Importieren' }).click();
    await p.waitForTimeout(300);
    const s = await L.stored(p);
    check(!s.includes('xxxxxxxxxx'), 'unbekanntes Feld nicht gespeichert', s.length);
  });
  await step('über 5 MB', async () => {
    const d = await pasteAndCheck(p, '{"app":"wochentisch","dishes":[],"x":"' + 'y'.repeat(5 * 1024 * 1024 + 10) + '"}');
    const al = await d.getByRole('alert').innerText();
    // (Nachtest 2) Wortlaut nach US-43 AK2 (T-18); vorher «zu gross» (E-D39)
    check(/^Der Text ist zu lang \(über 5 MB\)\. Es wurde nichts geändert\./.test(al.trim()), '> 5 MB: «Der Text ist zu lang (über 5 MB). Es wurde nichts geändert.»', al);
    note('Meldung > 5 MB beim Text: ' + al);
    check(!/Datei/.test(al), 'Meldung beim Text spricht nicht von «Datei»', al);
    await closeAllDialogs(p);
  });
  await a.close();

  L.begin('X-Text Emoji/HTML', 'V1');
  const b = await open('V1');
  const q = b.page;
  await startPage(b, [BW]);
  await step('Emoji/HTML-Namen Rundreise', async () => {
    for (const n of [EMOJI, HTMLN]) {
      await navTo(q, 'Gerichte');
      await B(q, 'Neues Gericht').click();
      const d = D(q, 'Neues Gericht');
      await d.getByRole('textbox').fill(n);
      await d.getByRole('button', { name: 'Speichern' }).last().click();
      await q.waitForTimeout(150);
    }
    const orig = await stored(q);
    check(orig.dishes.some((x) => x.name === EMOJI) && orig.dishes.some((x) => x.name === HTMLN.trim()), 'Namen unverändert gespeichert');
    const d = await openCopy(q);
    const txt = await d.getByRole('textbox').inputValue();
    let parsed = null;
    try {
      parsed = JSON.parse(txt);
    } catch {
      /* */
    }
    check(parsed && payloadOf(parsed).dishes.length === orig.dishes.length, 'Textfeld enthält gültiges JSON (kein Ausbruch aus <textarea>)', txt.slice(0, 80));
    eq(await q.evaluate(() => window.__xss), undefined, 'kein Skript ausgeführt (Kopieren)');
    eq(await q.locator('[role=dialog] img').count(), 0, 'kein eingeschleustes <img> im Dialog');
    await b.shot('n2-text-emoji-html');
    await closeAllDialogs(q);
    await L.seed(q, []);
    await pasteAndCheck(q, txt);
    await D(q, 'Daten importieren?').getByRole('button', { name: 'Importieren' }).click();
    await q.waitForTimeout(300);
    eq(payloadOf(await stored(q)).dishes, orig.dishes, 'Rundreise: Emoji/HTML-Namen identisch');
    eq(await q.evaluate(() => window.__xss), undefined, 'kein Skript ausgeführt (Einfügen)');
    // Fehlerfall mit HTML im Text: Text bleibt im Feld stehen und wird nicht interpretiert
    const pd = await pasteAndCheck(q, HTMLN);
    eq(await pd.getByRole('textbox').inputValue(), HTMLN, 'HTML-Text bleibt nach Fehlermeldung unverändert im Feld');
    eq(await q.locator('[role=dialog] img').count(), 0, 'kein <img> aus eingefügtem Text');
    await closeAllDialogs(q);
  });
  await b.close();
}

// =====================================================================================
// Eigenes Gericht drucken → synthetisches Foto → Scan
// =====================================================================================
if (want('eigen'))
  for (const vp of ['V1', 'V3']) {
    L.begin('X-Eigenes Gericht → Scan', vp);
    const a = await open(vp);
    const p = a.page;
    await startPage(a);
    const mine = [EMOJI, 'Älplermagronen nach Grosis Art', HTMLN.trim()];
    const cards = {};
    await step('Anlegen, Nummern, Druck', async () => {
      for (const n of mine) {
        await navTo(p, 'Gerichte');
        await B(p, 'Neues Gericht').click();
        const d = D(p, 'Neues Gericht');
        await d.getByRole('textbox').fill(n);
        const hint = (await d.innerText()).match(/bekommt Nr\. \d+/)?.[0];
        await d.getByRole('button', { name: 'Speichern' }).last().click();
        await p.waitForTimeout(150);
        const dish = (await stored(p)).dishes.find((x) => x.name === n);
        cards[n] = dish?.card;
        note(`${n}: ${hint} → Nr. ${dish?.card}`);
      }
      eq(Object.values(cards), [36, 37, 38], 'kleinste freie Nummern 36–38');
      await navTo(p, 'Drucken');
      await L.closeGuideIfOpen(p, 'Anleitung Drucken');
      await p.getByRole('radio', { name: 'Kärtchen' }).click();
      await B(p, 'Alle auf 0').click();
      for (const n of mine) await B(p, n + ' mehr').click();
      await p.waitForTimeout(150);
      const pv = p.getByRole('region', { name: 'Vorschau' });
      const t = await pv.innerText();
      for (const n of mine) check(t.includes(n) || t.replace(/­/g, '').includes(n), `Vorschau enthält «${n.slice(0, 20)}»`);
      check(/3 Kärtchen auf 1 Bogen/.test(await p.locator('#main').innerText()), '«3 Kärtchen auf 1 Bogen»');
      eq(await p.evaluate(() => window.__xss), undefined, 'kein Skript im Druck');
      const pdfPath = path.join(L.TMP, `nachtest-eigen-${vp}.pdf`);
      await B(p, 'Drucken').last().click();
      await p.waitForTimeout(300);
      check((await p.evaluate(() => window.__prints)) === 1, 'Druck ausgelöst');
      await p.emulateMedia({ media: 'print' });
      await p.pdf({ path: pdfPath, preferCSSPageSize: true, printBackground: true });
      await p.emulateMedia({ media: 'screen' });
      const r = spawnSync('python3', ['-I', path.join(L.ROOT, 'tests/qa/pdf_messen.py'), pdfPath], { encoding: 'utf8' });
      note('PDF-Messung: ' + (r.stdout || r.stderr).replace(/\s+/g, ' ').slice(0, 400));
      check(/36/.test(r.stdout) && /37/.test(r.stdout) && /38/.test(r.stdout), 'PDF: Marker 36, 37, 38 mit OpenCV gelesen', (r.stdout || r.stderr).slice(0, 200));
    });
    await step('Synthetisches Foto (schräg) und Scan', async () => {
      const Ly = await import('../../js/layout.js');
      const place = [
        [mine[0], 2, 'M', 0],
        [mine[1], 2, 'M', 1],
        [mine[2], 4, 'A', 0],
        ['Pizza', 4, 'A', 1],
      ];
      const scene = {
        name: `../qa/out/nachtest/eigen-scan-${vp}`,
        tilt: 22,
        rotate: -8,
        width: 78,
        seed: 777,
        cards: place.map(([n, d, m, i]) => ({ id: n === 'Pizza' ? 3 : cards[n], ...Ly.cardSlotPosition(d, m, i), name: n, cat: 'haupt' })),
      };
      const sf = path.join(L.TMP, 'nachtest', `szene-${vp}.json`);
      fs.writeFileSync(sf, JSON.stringify([scene]));
      const g = spawnSync(process.execPath, [path.join(L.ROOT, 'tests/tools/make-fixtures.mjs'), sf], { encoding: 'utf8', cwd: L.ROOT });
      const jpg = path.join(L.TMP, 'nachtest', `eigen-scan-${vp}.jpg`);
      check(fs.existsSync(jpg), 'Foto erzeugt', (g.stderr || g.stdout).slice(-300));
      const r = await scanFile(p, jpg);
      eq(r.state, 'review', 'Prüfansicht');
      const tx = await p.locator('#main').innerText();
      // E-D48 (Iteration 3): bei 0 offenen Nummern entfällt «davon 0 neu zu benennen»; der Zusatz erscheint nur bei > 0 (flows-b Schritt 3: «davon 2 …»)
      const sumLine = tx.match(/\d+ Kärtchen erkannt[^\n]*/)?.[0] || '';
      check(/^4 Kärtchen erkannt\b/.test(sumLine) && !/davon|neu zu benennen/.test(sumLine), 'Zusammenfassung «4 Kärtchen erkannt» ohne «davon 0 neu zu benennen»', sumLine);
      eq(await p.evaluate(() => window.__xss), undefined, 'kein Skript in Prüfansicht/Overlay');
      const mi = (await p.getByRole('cell', { name: 'Mittwoch 9. Dez. Mittag', exact: true }).innerText()).replace(/­/g, '');
      check(mi.includes(mine[0]) && mi.includes(mine[1]) && mi.indexOf(mine[0]) < mi.indexOf(mine[1]), 'Mittwoch Mittag: Emoji-Gericht vor Älplermagronen', mi);
      const fr = (await p.getByRole('cell', { name: 'Freitag 11. Dez. Abend', exact: true }).innerText()).replace(/­/g, '');
      check(fr.includes(mine[2]) && fr.includes('Pizza'), 'Freitag Abend: HTML-Name als Text + Pizza', fr);
      await a.shot('n2-eigen-pruefen');
      await B(p, 'Übernehmen').click();
      await p.waitForTimeout(300);
      const w = await weekContent(p);
      eq(w, { 'Mittwoch Mittag': [mine[0], mine[1]], 'Freitag Abend': [mine[2], 'Pizza'] }, 'Woche nach Übernehmen');
      await a.shot('n2-eigen-woche');
    });
    await a.close();
  }

const bad = L.saveResults('nachtest-it2' + (parts.length ? '-' + parts.join('-') : ''));
await browser.close();
server.close();
process.exit(bad ? 1 : 0);
