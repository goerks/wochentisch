// Kleiner RFC-5545-Prüfer für Tests: Entfalten, BEGIN/END-Schachtelung, Pflichtfelder, TZID-Verweise.
export function parseIcal(text) {
  const errors = [];
  if (!text.endsWith('\r\n')) errors.push('Datei endet nicht mit CRLF');
  const physical = text.split('\r\n');
  physical.pop();
  for (const l of physical) {
    if (l.includes('\n') || l.includes('\r')) errors.push('nacktes LF/CR');
    if (Buffer.byteLength(l, 'utf8') > 75) errors.push('Zeile > 75 Oktette: ' + l);
  }
  const lines = [];
  for (const l of physical) {
    if (l.startsWith(' ') || l.startsWith('\t')) {
      if (!lines.length) errors.push('Fortsetzung ohne Zeile');
      else lines[lines.length - 1] += l.slice(1);
    } else lines.push(l);
  }
  const root = { name: 'ROOT', props: [], children: [] };
  const stack = [root];
  for (const l of lines) {
    const i = l.indexOf(':');
    if (i < 0) {
      errors.push('Zeile ohne Doppelpunkt: ' + l);
      continue;
    }
    const head = l.slice(0, i);
    const value = l.slice(i + 1);
    const [name, ...params] = head.split(';');
    if (name === 'BEGIN') {
      const c = { name: value, props: [], children: [] };
      stack[stack.length - 1].children.push(c);
      stack.push(c);
    } else if (name === 'END') {
      const top = stack.pop();
      if (!top || top.name !== value) errors.push('END passt nicht: ' + value);
    } else {
      const p = { name, value, params: Object.fromEntries(params.map((x) => x.split('='))) };
      stack[stack.length - 1].props.push(p);
    }
  }
  if (stack.length !== 1) errors.push('nicht geschlossene Komponente');
  const cal = root.children[0];
  if (!cal || cal.name !== 'VCALENDAR') errors.push('kein VCALENDAR');
  const get = (c, n) => c.props.filter((p) => p.name === n);
  if (cal) {
    for (const n of ['VERSION', 'PRODID']) if (get(cal, n).length !== 1) errors.push('VCALENDAR ohne ' + n);
    const tzids = cal.children.filter((c) => c.name === 'VTIMEZONE').map((c) => get(c, 'TZID')[0]?.value);
    for (const ev of cal.children.filter((c) => c.name === 'VEVENT')) {
      for (const n of ['UID', 'DTSTAMP', 'DTSTART']) if (get(ev, n).length !== 1) errors.push('VEVENT ohne ' + n);
      for (const p of ev.props) if (p.params.TZID && !tzids.includes(p.params.TZID)) errors.push('TZID ohne VTIMEZONE');
    }
  }
  const events = cal ? cal.children.filter((c) => c.name === 'VEVENT').map((c) => Object.fromEntries(c.props.map((p) => [p.name, p.value]))) : [];
  return { errors, events, calendar: cal ? Object.fromEntries(cal.props.map((p) => [p.name, p.value])) : {} };
}

export const unescapeText = (s) => s.replace(/\\([\;,nN])/g, (_, c) => (c === 'n' || c === 'N' ? '\n' : c));
