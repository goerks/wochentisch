// Hash-Routen (design.md 4.2). Die angezeigte Woche ist nicht Teil der Route (US-02 AK4).

const ROUTES = ['woche', 'gerichte', 'vorlagen', 'scannen', 'drucken', 'mehr'];

/** → { name, parts: [] } */
export function parseRoute(hash = location.hash) {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const name = parts.shift() || 'woche';
  if (!ROUTES.includes(name)) return { name: 'woche', parts: [], unknown: true };
  return { name, parts };
}

export function navigate(path) {
  const h = path.startsWith('#') ? path : '#/' + path.replace(/^\//, '');
  if (location.hash === h) window.dispatchEvent(new HashChangeEvent('hashchange'));
  else location.hash = h;
}
