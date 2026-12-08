// Start, Router, Render-Schleife, Ereignis-Delegation (Architektur 3.3–3.5).
import { html, toMarkup } from './html.js';
import { importUndoState, loadState, loadUi, KEYS, persistAfterLoad } from './persist.js';
import { currentPeriodStart } from './planweek.js';
import { T } from './texts.js';
import { platform } from './platform.js';
import { today } from './clock.js';
import { isoDate } from './dates.js';
import { VERSION } from './version.js';
import { app, onWeekStartChanged, requestRender, renderNow, savePrefs, setRenderer, retrySave } from './ui/state.js';
import { parseRoute, navigate } from './ui/router.js';
import { closeAllDialogs, dispatchDialogEvent, openDialogs } from './ui/dialogs.js';
import { hideToast, onAreaChange, toast } from './ui/toast.js';
import { ic } from './ui/icons.js';
import { enableDrag } from './ui/dnd.js';
import { checkClick } from './ui/tapguard.js';
import { initRadios } from './ui/radios.js';
import * as week from './ui/views/week.js';
import * as dishes from './ui/views/dishes.js';
import * as templates from './ui/views/templates.js';
import * as scan from './ui/views/scan.js';
import * as print from './ui/views/print.js';
import * as more from './ui/views/more.js';

const VIEWS = { woche: week, gerichte: dishes, vorlagen: templates, scannen: scan, drucken: print, mehr: more };
const TAB_OF = { woche: 'woche', gerichte: 'gerichte', vorlagen: 'mehr', scannen: 'scannen', drucken: 'drucken', mehr: 'mehr' };

const $ = (id) => document.getElementById(id);
let lastRouteKey = null;

// ---------- Layout ----------

const mqRaster = matchMedia('(min-width: 1024px) and (min-height: 700px)');
const mqRegular = matchMedia('(min-width: 700px)');
function layoutNow() {
  return mqRaster.matches ? 'raster' : mqRegular.matches ? 'regular' : 'compact';
}

// ---------- Rendern ----------

function regionRefresher(view) {
  return (region) => {
    const node = document.querySelector(`#main [data-region="${region}"]`);
    if (!node || !view.regions?.[region]) return requestRender();
    const active = document.activeElement;
    const key = node.contains(active) ? active?.dataset?.focusKey : null;
    node.innerHTML = toMarkup(view.regions[region](app.ui.route));
    if (key) node.querySelector(`[data-focus-key="${CSS.escape(key)}"]`)?.focus();
  };
}

function bannersHtml() {
  const b = [];
  if (app.readOnly) {
    b.push(html`<div class="banner error" role="alert">${ic('i-warn')}<div><b>${T.newerData}</b><p>${T.newerDataText}</p>
      <div class="btn-row"><button type="button" class="btn secondary small" data-action="g-export-raw">${T.exportData}</button></div></div></div>`);
  }
  if (app.ui.saveFailed) {
    b.push(html`<div class="banner error" role="alert">${ic('i-warn')}<div><b>${T.saveFailed}</b><p>${T.saveFailedText}</p>
      <div class="btn-row"><button type="button" class="btn secondary small" data-action="g-export">${T.exportNow}</button></div></div></div>`);
  }
  for (const [i, m] of app.ui.banners.entries()) {
    b.push(html`<div class="banner ${m.kind || 'info'}" role="status">${ic(m.kind === 'warn' ? 'i-warn' : 'i-info')}<p>${m.text}</p>
      <button type="button" class="icon-btn" aria-label="${T.dismiss}" data-action="g-dismiss" data-i="${i}">${ic('i-x', 's')}</button></div>`);
  }
  if (app.ui.updateReady) {
    b.push(html`<div class="banner info" role="status">${ic('i-info')}<p><b>${T.updateAvailable}</b></p>
      <button type="button" class="btn primary small" data-action="g-update">${T.reload}</button></div>`);
  }
  return html`${b}`;
}

function installHint() {
  if (!platform.isIosSafari() || platform.isStandalone()) return '';
  if (!app.prefs.welcomeDone) return '';
  const until = app.prefs.installHintUntil;
  const iso = isoDate(today());
  if (until && until > iso) return '';
  const where = platform.isIpad() ? T.where.top : T.where.bottom;
  return html`<div class="install" role="region" aria-label="${T.installHintLabel}">${ic('i-home')}
    <span class="t">${T.installHint(where)} ${ic('i-teilen', 'xs')}</span>
    <button type="button" class="icon-btn" aria-label="${T.installHintClose}" data-action="g-install-close">${ic('i-x', 's')}</button></div>`;
}

function render() {
  const route = app.ui.route;
  const view = VIEWS[route.name] || week;
  const routeKey = route.name + '/' + route.parts.join('/');
  const routeChanged = routeKey !== lastRouteKey;
  const top = $('top');
  const main = $('main');
  const active = document.activeElement;
  const prevKey = app.ui.focusKey || ((top.contains(active) || main.contains(active)) && active?.dataset?.focusKey) || null;
  app.ui.focusKey = null;
  const scrollTop = main.scrollTop;

  app.ui.layout = layoutNow();
  document.body.dataset.view = route.name;
  document.body.dataset.layout = app.ui.layout;
  if (route.name !== 'scannen') delete document.body.dataset.scanState;
  const out = view.render(route);
  top.innerHTML = toMarkup(out.header);
  main.innerHTML = toMarkup(out.main);
  $('banners').innerHTML = toMarkup(bannersHtml());
  $('install-slot').innerHTML = toMarkup(installHint());
  for (const a of document.querySelectorAll('.tabbar a')) {
    if (a.dataset.tab === TAB_OF[route.name]) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = `${view.title(route)} – ${T.app}`;
  if (!routeChanged) main.scrollTop = scrollTop;
  else main.scrollTop = 0;
  view.afterRender?.({ routeChanged });
  liftToast();
  // T-01: Das Dokument selbst scrollt nie (nur #main); ein Versatz würde Kopf und Tab-Leiste verschieben.
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  if (document.documentElement.scrollTop) document.documentElement.scrollTop = 0;

  if (routeChanged) {
    lastRouteKey = routeKey;
    if (!openDialogs().length && document.readyState !== 'loading' && booted) top.querySelector('h1')?.focus({ preventScroll: true });
  } else if (prevKey && !openDialogs().length) {
    const el = document.querySelector(`#top [data-focus-key="${CSS.escape(prevKey)}"], #main [data-focus-key="${CSS.escape(prevKey)}"]`);
    el?.focus({ preventScroll: false });
  }
}

let booted = false;

// ---------- Ereignisse ----------

const GLOBAL = {
  'g-dismiss': (el) => {
    app.ui.banners.splice(Number(el.dataset.i), 1);
    requestRender();
  },
  'g-export': () => {
    retrySave();
    more.exportData();
  },
  'g-export-raw': () => {
    const raw = platform.storage.getItem(KEYS.data) || '';
    platform.shareFile({ name: T.rawExportName, type: 'application/json', text: raw });
  },
  'g-install-close': () => {
    const t = today();
    t.setDate(t.getDate() + 30);
    app.prefs.installHintUntil = isoDate(t);
    savePrefs();
    requestRender();
  },
  'g-update': () => {
    const w = swReg?.waiting;
    if (w) w.postMessage({ type: 'SKIP_WAITING' });
    else location.reload();
  },
};

function currentView() {
  return VIEWS[app.ui.route.name] || week;
}

/** T-02/T-03: ungewollten zweiten Tipp vor allen anderen Handlern abfangen (Capture-Phase). */
function guardClick(e) {
  if (checkClick(e)) {
    document.body.dataset.tapBlocked = String(Number(document.body.dataset.tapBlocked || 0) + 1); // für Tests sichtbar
    e.preventDefault();
    e.stopPropagation();
  }
}

function onClick(e) {
  if (dispatchDialogEvent('click', e.target, e)) return;
  const el = e.target.closest?.('[data-action]');
  // Auswahl im Raster aufheben bei Tipp anderswo
  if (app.ui.selected && !e.target.closest?.('li.chip.sel')) {
    app.ui.selected = null;
    if (!el) requestRender();
  }
  if (!el) return;
  if (el.getAttribute('aria-disabled') === 'true' && !el.hasAttribute('data-allow-disabled')) return;
  const name = el.dataset.action;
  const view = currentView();
  const fn = view.actions?.[name] || GLOBAL[name];
  if (fn) {
    e.preventDefault();
    fn(el, e, regionRefresher(view));
  }
}

function onInput(type) {
  return (e) => {
    if (dispatchDialogEvent(type, e.target, e)) return;
    const el = e.target.closest?.('[data-input]');
    if (!el) return;
    const view = currentView();
    view.inputs?.[el.dataset.input]?.(el, e, type, regionRefresher(view));
  };
}

/** V-07q: Liegt eine feste Aktionsleiste unten (Drucken, Prüfansicht), steht der Toast 12 px darüber. */
function liftToast() {
  const bar = document.querySelector('#main .print-bar, #main .review-bar');
  const hint = document.querySelector('#install-slot .install');
  const hh = hint ? hint.getBoundingClientRect().height : 0; // U-19: zurückgestellter Hinweis hat Höhe 0
  let lift = (bar ? bar.getBoundingClientRect().height + 12 : 0) + (hh ? hh + 12 : 0);
  document.body.style.setProperty('--toast-lift', lift + 'px');
  // U-15: Knopf «In Kalender exportieren» unter der Übersicht nicht verdecken
  const cal = document.querySelector('#main .ov-cal');
  const region = $('toast');
  if (cal && region) {
    const bottom = region.getBoundingClientRect().bottom;
    const c = cal.getBoundingClientRect();
    if (c.bottom > bottom - 64 && c.top < bottom) {
      lift += bottom - c.top + 12;
      document.body.style.setProperty('--toast-lift', lift + 'px');
    }
  }
}

function onRoute() {
  const r = parseRoute();
  if (r.unknown) {
    history.replaceState(null, '', '#/woche');
  }
  const prev = app.ui.route;
  if (prev.name === 'scannen' && r.name !== 'scannen') scan.leave();
  if (prev.name === 'drucken' && r.name !== 'drucken') platform.clearPrint(); // R-08 / E-D51
  if (prev.name !== r.name || prev.parts.join('/') !== r.parts.join('/')) closeAllDialogs();
  if (prev.name !== r.name) onAreaChange(); // V-07q
  app.ui.route = r;
  app.ui.selected = null;
  renderNow();
}

// ---------- Service Worker / Update-Hinweis (US-34 AK2) ----------

let swReg = null;
let lastUpdateCheck = 0;

function registerSw() {
  if (!platform.canUseServiceWorker()) return;
  navigator.serviceWorker
    .register('./sw.js')
    .then((reg) => {
      swReg = reg;
      const markReady = () => {
        app.ui.updateReady = true;
        requestRender();
      };
      if (reg.waiting && navigator.serviceWorker.controller) markReady();
      reg.addEventListener('updatefound', () => {
        const nw = reg.installing;
        nw?.addEventListener('statechange', () => {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) markReady();
        });
      });
      navigator.serviceWorker.controller?.postMessage({ type: 'GET_VERSION' });
    })
    .catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (reloaded || !app.ui.updateReady) return;
    reloaded = true;
    location.reload();
  });
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'VERSION') {
      app.ui.build = e.data.build;
      if (app.ui.route.name === 'mehr') requestRender();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && swReg && Date.now() - lastUpdateCheck > 3600_000) {
      lastUpdateCheck = Date.now();
      swReg.update().catch(() => {});
    }
  });
}

// ---------- Start ----------

function probeStorage(storage) {
  try {
    storage.setItem(KEYS.probe, '1');
    storage.removeItem(KEYS.probe);
    return true;
  } catch {
    return false;
  }
}

function loadAll() {
  const r = loadState(platform.storage);
  app.state = r.state;
  app.readOnly = r.status === 'newer';
  // B-04: gesperrten Speicher schon beim Start erkennen, nicht erst beim ersten Speichern
  app.ui.saveFailed = r.status === 'unavailable' || (!app.readOnly && !probeStorage(platform.storage));
  app.ui.banners = [];
  if (r.status === 'corrupt') app.ui.banners.push({ kind: 'warn', text: T.corrupt });
  if (r.cleaned > 0) app.ui.banners.push({ kind: 'info', text: T.cleanedOnLoad(r.cleaned) });
  persistAfterLoad(platform.storage, r); // R-05: Sicherung der Rohdaten, Migration/Bereinigung einmal speichern
  // US-43 AK4: «Import rückgängig» auch nach Neuladen, solange die Daten seit dem Import unverändert sind
  const before = r.status === 'ok' ? importUndoState(platform.storage) : null;
  app.ui.lastUndo = before ? { snap: before, isImport: true } : null;
  app.prefs = loadUi(platform.storage);
}

function boot() {
  loadAll();
  app.ui.start = currentPeriodStart(today(), app.state.settings.weekStart);
  app.ui.route = parseRoute();
  if (app.ui.route.unknown) history.replaceState(null, '', '#/woche');
  app.ui.build = 'dev';
  setRenderer(render);
  document.addEventListener('click', guardClick, true);
  document.addEventListener('click', onClick);
  initRadios();
  document.addEventListener('input', onInput('input'));
  document.addEventListener('change', onInput('change'));
  document.addEventListener('submit', onInput('submit'));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && app.ui.selected && !openDialogs().length) {
      const s = app.ui.selected;
      app.ui.selected = null;
      app.ui.focusKey = `sel-${s.date}${s.meal}-${s.index}`;
      requestRender();
    }
  });
  window.addEventListener('hashchange', onRoute);
  const relayout = () => {
    if (layoutNow() !== app.ui.layout) requestRender();
  };
  mqRaster.addEventListener('change', relayout);
  mqRegular.addEventListener('change', relayout);
  window.addEventListener('resize', () => app.ui.route.name === 'drucken' && print.afterRender());
  // Anderer Tab hat Daten geändert
  window.addEventListener('storage', (e) => {
    if (e.key !== KEYS.data && e.key !== null) return;
    loadAll();
    closeAllDialogs();
    app.ui.lastUndo = null; // R-01: Rückgängig darf Änderungen des anderen Tabs nicht überschreiben
    hideToast(); // samt «Rückgängig»-Knopf
    onWeekStartChanged();
    requestRender();
  });
  enableDrag($('main'), (from, to) => week.onDrop(from, to));
  $('main').addEventListener('scroll', liftToast, { passive: true }); // U-15: Lage der Meldung folgt dem Inhalt
  // T-01: Dokument-Versatz (z. B. durch focus() oder scrollIntoView) sofort zurücksetzen,
  // ausser während einer Texteingabe (iOS verschiebt dann den sichtbaren Bereich für die Tastatur).
  window.addEventListener('scroll', () => {
    const a = document.activeElement;
    if (a && a.matches?.('input, textarea, select')) return;
    if (window.scrollY || window.scrollX) window.scrollTo(0, 0);
  });
  renderNow();
  booted = true;
  registerSw();
  window.__wochentisch = { version: VERSION };
}

// R-12: Plattform zuerst vorbereiten (Web: sofort erfüllt; Phase 2: Speicher vorladen)
const start = () => platform.init().then(boot);
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();

export { navigate, hideToast, toast };
