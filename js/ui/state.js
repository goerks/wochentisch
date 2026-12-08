// Laufzeitzustand, commit() und Rückgängig (Architektur 3.5).
import { platform } from '../platform.js';
import { saveState, saveUi } from '../persist.js';
import { pruneEmpty } from '../store.js';
import { T } from '../texts.js';
import { currentPeriodStart } from '../planweek.js';
import { today } from '../clock.js';
import { toast } from './toast.js';

export const app = {
  state: null, // persistiert (Schema model.js)
  prefs: {}, // wochentisch:ui
  readOnly: false, // Daten einer neueren Version: nie speichern
  ui: {
    start: null, // Beginn der angezeigten Planwoche (ISO)
    route: { name: 'woche', parts: [] },
    layout: 'compact',
    selected: null, // { date, meal, index } im Raster
    lastUndo: null, // { snap, isImport }
    saveFailed: false,
    banners: [],
    scan: null,
    print: null,
    more: null,
    updateReady: false,
  },
};

let renderer = () => {};
let scheduled = false;

export function setRenderer(fn) {
  renderer = fn;
}

/** Rendern in einer Mikrotask zusammenfassen. */
export function requestRender() {
  if (scheduled) return;
  scheduled = true;
  queueMicrotask(() => {
    scheduled = false;
    renderer();
  });
}

export function renderNow() {
  scheduled = false;
  renderer();
}

function persist() {
  if (app.readOnly) return false;
  const r = saveState(platform.storage, app.state);
  const failed = !r.ok;
  if (failed !== app.ui.saveFailed) {
    app.ui.saveFailed = failed;
  }
  if (r.ok && !app.prefs.persistRequested) {
    app.prefs.persistRequested = true;
    savePrefs();
    platform.requestPersist();
  }
  return r.ok;
}

export function savePrefs() {
  saveUi(platform.storage, app.prefs);
}

/**
 * Änderung am Zustand. opts: { undoLabel, undoMs, isImport, toastText, focusKey }
 * Mit undoLabel: Snapshot vorher, Toast mit «Rückgängig». Jede Änderung beendet das vorherige Rückgängig.
 */
export function commit(mutator, opts = {}) {
  if (app.readOnly) {
    toast(T.newerData, { kind: 'warn' });
    return false;
  }
  const snap = opts.undoLabel ? structuredClone(app.state) : null;
  const result = mutator(app.state);
  pruneEmpty(app.state);
  app.ui.lastUndo = snap ? { snap, isImport: !!opts.isImport } : null;
  persist();
  if (opts.focusKey) app.ui.focusKey = opts.focusKey;
  requestRender();
  if (opts.undoLabel) toast(opts.undoLabel, { action: T.undo, onAction: undo, ms: opts.undoMs || 6000, keepOnRoute: !!opts.keepToast });
  else if (opts.toastText) toast(opts.toastText, opts.toastOpts || {});
  return result === undefined ? true : result;
}

/** Ganzen Zustand ersetzen (Datenimport). */
export function replaceState(next, opts = {}) {
  return commit((s) => {
    for (const k of Object.keys(s)) delete s[k];
    Object.assign(s, structuredClone(next));
  }, opts);
}

export function undo() {
  const u = app.ui.lastUndo;
  if (!u) return;
  const wsBefore = JSON.stringify(app.state.settings.weekStart);
  app.state = u.snap;
  app.ui.lastUndo = null;
  if (JSON.stringify(app.state.settings.weekStart) !== wsBefore) onWeekStartChanged(); // z. B. Import rückgängig
  app.ui.selected = null;
  persist();
  requestRender();
  toast(T.undone, { ms: 2500 });
}

export function retrySave() {
  return persist();
}

/**
 * Nach jedem Wechsel des Wochenbeginns (Einstellung, Import, Zurücksetzen, anderer Tab):
 * alle gespeicherten Fensterbeginne neu ausrichten (R-01).
 */
export function onWeekStartChanged() {
  const ws = app.state.settings.weekStart;
  app.ui.start = currentPeriodStart(today(), ws);
  if (app.ui.print) app.ui.print.overviewStart = null;
  if (app.ui.scan && app.ui.scan.other) app.ui.scan.other = null;
  app.ui.selected = null;
}
