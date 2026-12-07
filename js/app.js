// Start, Router, Render-Schleife, Ereignis-Delegation (Architektur 3.3–3.5).
import { html } from './html.js';
import { loadState, loadUi, KEYS } from './persist.js';
import { currentPeriodStart } from './planweek.js';
import { T } from './texts.js';
import { platform } from './platform.js';
import { today } from './clock.js';
import { VERSION } from './version.js';
import { app, requestRender, renderNow, savePrefs, setRenderer, retrySave } from './ui/state.js';
import { parseRoute, navigate } from './ui/router.js';
import { closeAllDialogs, dispatchDialogEvent, openDialogs } from './ui/dialogs.js';
import { hideToast, toast } from './ui/toast.js';
import { ic } from './ui/icons.js';
import { enableDrag } from './ui/dnd.js';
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
    node.innerHTML = String(view.regions[region](app.ui.route));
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
  const t = today();
  const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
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
  top.innerHTML = String(out.header);
  main.innerHTML = String(out.main);
  $('banners').innerHTML = String(bannersHtml());
  $('install-slot').innerHTML = String(installHint());
  for (const a of document.querySelectorAll('.tabbar a')) {
    if (a.dataset.tab === TAB_OF[route.name]) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  document.title = `${view.title(route)} – ${T.app}`;
  if (!routeChanged) main.scrollTop = scrollTop;
  else main.scrollTop = 0;
  view.afterRender?.({ routeChanged });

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
    platform.shareOrDownload(new File([raw], 'wochentisch-daten-neuere-version.json', { type: 'application/json' }));
  },
  'g-install-close': () => {
    const t = today();
    t.setDate(t.getDate() + 30);
    app.prefs.installHintUntil = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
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

function onRoute() {
  const r = parseRoute();
  if (r.unknown) {
    history.replaceState(null, '', '#/woche');
  }
  const prev = app.ui.route;
  if (prev.name === 'scannen' && r.name !== 'scannen') scan.leave();
  if (prev.name !== r.name || prev.parts.join('/') !== r.parts.join('/')) closeAllDialogs();
  if (r.name === 'mehr' && r.parts[0] === 'anleitung' && !app.prefs.guideSeen) {
    app.prefs.guideSeen = true;
    savePrefs();
  }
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

function loadAll() {
  const r = loadState(platform.storage);
  app.state = r.state;
  app.readOnly = r.status === 'newer';
  app.ui.saveFailed = r.status === 'unavailable';
  app.ui.banners = [];
  if (r.status === 'corrupt') app.ui.banners.push({ kind: 'warn', text: T.corrupt });
  if (r.cleaned > 0) app.ui.banners.push({ kind: 'info', text: T.cleanedOnLoad(r.cleaned) });
  app.prefs = loadUi(platform.storage);
}

function boot() {
  loadAll();
  app.ui.start = currentPeriodStart(today(), app.state.settings.weekStart);
  app.ui.route = parseRoute();
  if (app.ui.route.unknown) history.replaceState(null, '', '#/woche');
  app.ui.build = 'dev';
  setRenderer(render);
  document.addEventListener('click', onClick);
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
    requestRender();
  });
  enableDrag($('main'), (from, to) => week.onDrop(from, to));
  renderNow();
  booted = true;
  registerSw();
  window.__wochentisch = { version: VERSION };
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();

export { navigate, hideToast, toast };
