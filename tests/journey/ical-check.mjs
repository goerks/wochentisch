// Eigene iCalendar-Prüfung für den Import in Apple Kalender (RFC 5545), ohne Fremdpakete.
// checkIcs(bytes, { fileName, mime, expect: [{ date, meal, names }], settings: { lunch, dinner, duration, calName } })
// → { errors: [...], warnings: [...], events: [{ uid, start, end, summary, startUtc, endUtc }], info }
// Zeiten werden zweimal unabhängig gerechnet: aus der VTIMEZONE der Datei (eigene RRULE-Auswertung)
// und über Intl (Europe/Zurich der ICU-Datenbank); beide müssen übereinstimmen.

const CRLF = '\r\n';

/** Unfolding nach RFC 5545 3.1 */
export function unfold(text) {
  return text.replace(/\r\n[ \t]/g, '');
}

/** Inhaltszeile «NAME;P=V:Wert» zerlegen (Werte mit «:» in Parametern in Anführungszeichen beachten) */
export function parseLine(line) {
  let i = 0;
  let inQ = false;
  for (; i < line.length; i++) {
    const c = line[i];
    if (c === '"') inQ = !inQ;
    else if (c === ':' && !inQ) break;
  }
  const head = line.slice(0, i);
  const value = line.slice(i + 1);
  const [name, ...ps] = head.split(';');
  const params = {};
  for (const p of ps) {
    const [k, v] = p.split('=');
    params[k.toUpperCase()] = v;
  }
  return { name: name.toUpperCase(), params, value, raw: line };
}

/** TEXT-Wert entschlüsseln; meldet unzulässige Escapes und unmaskierte , ; */
export function unescapeText(v, errors, where) {
  let out = '';
  for (let i = 0; i < v.length; i++) {
    const c = v[i];
    if (c === '\\') {
      const n = v[++i];
      if (n === 'n' || n === 'N') out += '\n';
      else if (n === '\\' || n === ',' || n === ';') out += n;
      else errors.push(`${where}: unzulässiges Escape «\\${n ?? ''}»`);
    } else if (c === ',' || c === ';') {
      errors.push(`${where}: unmaskiertes «${c}» (muss «\\${c}» sein)`);
      out += c;
    } else out += c;
  }
  return out;
}

/** Komponentenbaum */
function tree(lines, errors) {
  const root = { name: 'ROOT', props: [], children: [] };
  const stack = [root];
  for (const l of lines) {
    if (l.name === 'BEGIN') {
      const c = { name: l.value.toUpperCase(), props: [], children: [] };
      stack.at(-1).children.push(c);
      stack.push(c);
    } else if (l.name === 'END') {
      const top = stack.pop();
      if (!top || top.name !== l.value.toUpperCase()) errors.push(`END:${l.value} passt nicht zu BEGIN:${top?.name}`);
    } else stack.at(-1).props.push(l);
  }
  if (stack.length !== 1) errors.push('Nicht geschlossene Komponente: ' + stack.at(-1).name);
  return root;
}

const prop = (comp, n) => comp.props.filter((p) => p.name === n);
const one = (comp, n) => prop(comp, n)[0];

const DT_LOCAL = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})$/;
const DT_UTC = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/;
const parseLocal = (s) => {
  const m = DT_LOCAL.exec(s);
  return m ? m.slice(1).map(Number) : null;
};

/** letzter Sonntag eines Monats (UTC-Datum) */
function lastSunday(y, m1) {
  const d = new Date(Date.UTC(y, m1, 0));
  d.setUTCDate(d.getUTCDate() - d.getUTCDay());
  return d.getUTCDate();
}

/** Offset (Minuten) einer lokalen Zeit gemäss der VTIMEZONE der Datei (nur RRULE FREQ=YEARLY;BYMONTH;BYDAY=-1SU) */
function offsetFromVtz(vtz, [y, mo, d, h, mi]) {
  const rules = [];
  for (const sub of vtz.children) {
    const dt = parseLocal(one(sub, 'DTSTART')?.value || '');
    const rr = one(sub, 'RRULE')?.value || '';
    const bm = /BYMONTH=(\d+)/.exec(rr);
    const bd = /BYDAY=-1SU/.test(rr);
    const off = (s) => {
      const m = /^([+-])(\d{2})(\d{2})$/.exec(s || '');
      return m ? (m[1] === '-' ? -1 : 1) * (Number(m[2]) * 60 + Number(m[3])) : NaN;
    };
    if (!dt || !bm || !bd) return null;
    rules.push({ month: Number(bm[1]), hour: dt[3], from: off(one(sub, 'TZOFFSETFROM')?.value), to: off(one(sub, 'TZOFFSETTO')?.value) });
  }
  // Übergänge im Jahr y sortieren, letzter Übergang vor der lokalen Zeit gilt
  const key = (M, D, H, MI) => ((M * 40 + D) * 24 + H) * 60 + MI;
  const t = key(mo, d, h, mi);
  const trans = rules.map((r) => ({ ...r, k: key(r.month, lastSunday(y, r.month), r.hour, 0) })).sort((a, b) => a.k - b.k);
  let cur = trans.at(-1).to; // vom Vorjahr
  for (const r of trans) if (t >= r.k) cur = r.to;
  return cur;
}

/** Offset (Minuten) über Intl/ICU: Kandidaten -12 h … +14 h, der erste, dessen Wandzeit stimmt */
function offsetIntl(tz, [y, mo, d, h, mi]) {
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
  const local = Date.UTC(y, mo - 1, d, h, mi);
  for (let off = -720; off <= 840; off += 15) {
    const p = Object.fromEntries(fmt.formatToParts(new Date(local - off * 60000)).map((x) => [x.type, x.value]));
    if (Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute) === local) return off;
  }
  return NaN; // nicht existierende Ortszeit (Lücke bei der Umstellung)
}

const iso = (ms) => new Date(ms).toISOString().replace('.000', '');

export function checkIcs(bytes, opts = {}) {
  const errors = [];
  const warnings = [];
  const info = {};
  const buf = Buffer.from(bytes);
  // Kodierung
  if (buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) errors.push('UTF-8-BOM vorhanden');
  let text;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch {
    errors.push('kein gültiges UTF-8');
    text = buf.toString('utf8');
  }
  if (text.normalize('NFC') !== text) warnings.push('Text nicht in Unicode-NFC (Umlaute zerlegt)');
  // Dateiname/MIME
  if (opts.fileName !== undefined && !/\.ics$/.test(opts.fileName)) errors.push('Dateiendung nicht .ics: ' + opts.fileName);
  if (opts.fileName !== undefined && /[^A-Za-z0-9._-]/.test(opts.fileName)) warnings.push('Dateiname mit Sonderzeichen: ' + opts.fileName);
  if (opts.mime !== undefined && !/^text\/calendar\b/i.test(opts.mime)) errors.push('MIME nicht text/calendar: ' + opts.mime);
  // Zeilenenden und Länge (in Oktetten, ohne CRLF)
  if (!text.endsWith(CRLF)) errors.push('Datei endet nicht mit CRLF');
  if (/\r(?!\n)/.test(text) || /(?<!\r)\n/.test(text)) errors.push('Zeilenende ohne CRLF (einzelnes CR oder LF)');
  const physical = text.split(CRLF);
  if (physical.at(-1) === '') physical.pop();
  physical.forEach((l, i) => {
    const n = Buffer.byteLength(l, 'utf8');
    if (n > 75) errors.push(`Zeile ${i + 1} hat ${n} Oktette (> 75)`);
    if (/[\x00-\x08\x0b-\x1f\x7f]/.test(l)) errors.push(`Zeile ${i + 1}: Steuerzeichen`);
  });
  // Faltung darf kein UTF-8-Zeichen zerschneiden (wäre bereits als ungültiges UTF-8 aufgefallen)
  info.physicalLines = physical.length;
  info.maxOctets = Math.max(...physical.map((l) => Buffer.byteLength(l, 'utf8')));
  info.foldedLines = physical.filter((l) => l.startsWith(' ')).length;

  const lines = unfold(text).split(CRLF).filter((l) => l !== '').map(parseLine);
  if (lines[0]?.raw !== 'BEGIN:VCALENDAR') errors.push('erste Zeile ist nicht BEGIN:VCALENDAR');
  if (lines.at(-1)?.raw !== 'END:VCALENDAR') errors.push('letzte Zeile ist nicht END:VCALENDAR');
  const root = tree(lines, errors);
  const cals = root.children.filter((c) => c.name === 'VCALENDAR');
  if (cals.length !== 1) {
    errors.push('genau ein VCALENDAR erwartet, gefunden ' + cals.length);
    return { errors, warnings, events: [], info };
  }
  const cal = cals[0];
  if (one(cal, 'VERSION')?.value !== '2.0') errors.push('VERSION:2.0 fehlt');
  if (!one(cal, 'PRODID')?.value) errors.push('PRODID fehlt');
  info.prodid = one(cal, 'PRODID')?.value;
  info.method = one(cal, 'METHOD')?.value ?? null;
  if (info.method && info.method !== 'PUBLISH') warnings.push('METHOD ist ' + info.method + ' (Apple behandelt REQUEST als Einladung)');
  const cn = one(cal, 'X-WR-CALNAME');
  info.calName = cn ? unescapeText(cn.value, errors, 'X-WR-CALNAME') : null;
  if (opts.settings?.calName !== undefined && info.calName !== opts.settings.calName) errors.push(`X-WR-CALNAME «${info.calName}» ≠ Einstellung «${opts.settings.calName}»`);
  for (const p of cal.props) if (!/^(VERSION|PRODID|CALSCALE|METHOD|X-[A-Z0-9-]+)$/.test(p.name)) warnings.push('unerwartete Kalender-Eigenschaft ' + p.name);

  // VTIMEZONE
  const vtzs = cal.children.filter((c) => c.name === 'VTIMEZONE');
  const tzById = Object.fromEntries(vtzs.map((v) => [one(v, 'TZID')?.value, v]));
  const zh = tzById['Europe/Zurich'];
  if (!zh) errors.push('VTIMEZONE Europe/Zurich fehlt');
  else {
    const std = zh.children.find((c) => c.name === 'STANDARD');
    const dst = zh.children.find((c) => c.name === 'DAYLIGHT');
    if (!std || !dst) errors.push('VTIMEZONE: STANDARD und DAYLIGHT nötig');
    else {
      const want = [
        [dst, '+0100', '+0200', /BYMONTH=3/, 2],
        [std, '+0200', '+0100', /BYMONTH=10/, 3],
      ];
      for (const [c, from, to, month, hour] of want) {
        const lab = c.name;
        if (one(c, 'TZOFFSETFROM')?.value !== from) errors.push(`${lab}: TZOFFSETFROM ≠ ${from}`);
        if (one(c, 'TZOFFSETTO')?.value !== to) errors.push(`${lab}: TZOFFSETTO ≠ ${to}`);
        const dt = parseLocal(one(c, 'DTSTART')?.value || '');
        if (!dt) errors.push(`${lab}: DTSTART fehlt/ungültig`);
        else if (dt[3] !== hour) errors.push(`${lab}: Umstellung um ${dt[3]} Uhr statt ${hour} Uhr`);
        const rr = one(c, 'RRULE')?.value || '';
        if (!/FREQ=YEARLY/.test(rr) || !month.test(rr) || !/BYDAY=-1SU/.test(rr)) errors.push(`${lab}: RRULE unvollständig (${rr})`);
        if (!one(c, 'TZNAME')) warnings.push(`${lab}: TZNAME fehlt`);
      }
    }
  }

  // VEVENTs
  const events = [];
  const uids = new Set();
  for (const ev of cal.children.filter((c) => c.name === 'VEVENT')) {
    const uid = one(ev, 'UID')?.value;
    const where = 'VEVENT ' + (uid || '?');
    if (!uid) errors.push(where + ': UID fehlt');
    else if (uids.has(uid)) errors.push('UID doppelt: ' + uid);
    uids.add(uid);
    for (const n of ['UID', 'DTSTAMP', 'DTSTART', 'DTEND', 'SUMMARY', 'SEQUENCE', 'LAST-MODIFIED', 'TRANSP']) if (prop(ev, n).length > 1) errors.push(`${where}: ${n} mehrfach`);
    if (!DT_UTC.test(one(ev, 'DTSTAMP')?.value || '')) errors.push(where + ': DTSTAMP fehlt oder nicht UTC');
    const s = one(ev, 'DTSTART');
    const e = one(ev, 'DTEND');
    const times = {};
    for (const [lab, p] of [['DTSTART', s], ['DTEND', e]]) {
      if (!p) {
        errors.push(`${where}: ${lab} fehlt`);
        continue;
      }
      const tz = p.params.TZID;
      if (!tz) errors.push(`${where}: ${lab} ohne TZID`);
      else if (!tzById[tz]) errors.push(`${where}: ${lab} TZID ${tz} ohne VTIMEZONE`);
      const lt = parseLocal(p.value);
      if (!lt) {
        errors.push(`${where}: ${lab} kein lokales Datum-Zeit «${p.value}»`);
        continue;
      }
      const a = tzById[tz] ? offsetFromVtz(tzById[tz], lt) : null;
      const b = offsetIntl(tz || 'Europe/Zurich', lt);
      if (a === null) warnings.push(`${where}: VTIMEZONE-Regel nicht auswertbar`);
      else if (a !== b) errors.push(`${where}: ${lab} ${p.value} Offset laut Datei ${a} min, laut Zeitzonen-Datenbank ${b} min`);
      times[lab] = { local: p.value, utc: iso(Date.UTC(lt[0], lt[1] - 1, lt[2], lt[3], lt[4], lt[5]) - b * 60000) };
    }
    const sumP = one(ev, 'SUMMARY');
    const summary = sumP ? unescapeText(sumP.value, errors, where + ' SUMMARY') : '';
    if (!summary.trim()) errors.push(where + ': SUMMARY leer');
    if (one(ev, 'TRANSP')?.value !== 'TRANSPARENT') warnings.push(where + ': nicht als «frei» markiert');
    if (times.DTSTART && times.DTEND && !(times.DTEND.utc > times.DTSTART.utc)) errors.push(where + ': DTEND nicht nach DTSTART');
    events.push({ uid, start: times.DTSTART?.local, end: times.DTEND?.local, startUtc: times.DTSTART?.utc, endUtc: times.DTEND?.utc, summary, sequence: one(ev, 'SEQUENCE')?.value });
  }
  if (!events.length) errors.push('keine VEVENT');
  for (const c of cal.children) if (!['VEVENT', 'VTIMEZONE'].includes(c.name)) warnings.push('unerwartete Komponente ' + c.name);

  // Erwartung
  if (opts.expect) {
    const st = opts.settings;
    const label = { M: 'Mittag', A: 'Abend' };
    if (events.length !== opts.expect.length) errors.push(`Anzahl Termine ${events.length} ≠ belegte Mahlzeiten ${opts.expect.length}`);
    for (const x of opts.expect) {
      const ymd = x.date.replaceAll('-', '');
      const uid = `${ymd}-${x.meal}@wochentisch`;
      const ev = events.find((e) => e.uid === uid);
      if (!ev) {
        errors.push('Termin fehlt: ' + uid);
        continue;
      }
      const [hh, mm] = (x.meal === 'M' ? st.lunch : st.dinner).split(':').map(Number);
      const startMin = hh * 60 + mm;
      const endMin = startMin + st.duration;
      const t = (min) => {
        const d = new Date(Date.UTC(+ymd.slice(0, 4), +ymd.slice(4, 6) - 1, +ymd.slice(6, 8), 0, min));
        return d.toISOString().slice(0, 16).replace(/[-:]/g, '') + '00';
      };
      if (ev.start !== t(startMin)) errors.push(`${uid}: Start ${ev.start} ≠ ${t(startMin)}`);
      if (ev.end !== t(endMin)) errors.push(`${uid}: Ende ${ev.end} ≠ ${t(endMin)}`);
      const want = `${label[x.meal]}: ${x.names.join(', ')}`;
      if (ev.summary !== want) errors.push(`${uid}: SUMMARY «${ev.summary}» ≠ «${want}»`);
      // Wand-Uhrzeit in Zürich muss die eingestellte sein (unabhängig über Intl)
      const wall = new Intl.DateTimeFormat('de-CH', { timeZone: 'Europe/Zurich', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ev.startUtc));
      if (wall !== (x.meal === 'M' ? st.lunch : st.dinner)) errors.push(`${uid}: Wanduhrzeit Zürich ${wall} ≠ Einstellung`);
    }
    for (const e of events) if (!opts.expect.some((x) => `${x.date.replaceAll('-', '')}-${x.meal}@wochentisch` === e.uid)) errors.push('unerwarteter Termin ' + e.uid);
  }
  // Lesbarkeit für Apple Kalender (Hinweise, keine Fehler)
  for (const e of events) {
    if ([...e.summary].length > 60) warnings.push(`SUMMARY ${e.uid} hat ${[...e.summary].length} Zeichen – in der Monats-/Wochenansicht abgeschnitten`);
    if (!/@/.test(e.uid || '')) warnings.push(`UID ${e.uid} ohne «@domain»`);
  }
  return { errors, warnings, events, info };
}

/** Vergleich zweier Exporte ohne DTSTAMP/LAST-MODIFIED/SEQUENCE (zeitabhängig) */
export function normalizeForCompare(text) {
  return unfold(text)
    .split(CRLF)
    .filter((l) => !/^(DTSTAMP|LAST-MODIFIED|SEQUENCE)[:;]/.test(l))
    .join(CRLF);
}
