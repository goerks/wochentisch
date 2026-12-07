// Kategorien: Farben für Druck (identisch mit css/tokens.css), Symbol als SVG-Inhalt (viewBox 0 0 24 24).

export const CATEGORIES = [
  {
    key: 'haupt',
    label: 'Hauptgericht',
    color: '#E8774F',
    tint: '#FCE6DD',
    symbol: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
  },
  {
    key: 'beilage',
    label: 'Beilage',
    color: '#9A6A45',
    tint: '#F0E5DC',
    symbol: '<path d="M3.5 11.5h17a8.5 8 0 0 1-17 0z"/><path d="M9.5 8c0-1.4 1.2-1.8 1.2-3.3M14 8c0-1.4 1.2-1.8 1.2-3.3"/>',
  },
  {
    key: 'gemuese',
    label: 'Gemüse & Salat',
    color: '#6FA84A',
    tint: '#E5F0DD',
    symbol: '<path d="M5 19C5 10.5 10.5 5 19 5c0 8.5-5.5 14-14 14z"/><path d="M5 19l8.5-8.5"/>',
  },
  {
    key: 'kalt',
    label: 'Kalt & einfach',
    color: '#E2B53A',
    tint: '#FBF1CF',
    symbol: '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 6.5l2.5-2M9.5 19.5l2.5-2 2.5 2"/>',
  },
  {
    key: 'spezial',
    label: 'Spezial',
    color: '#4A7DB5',
    tint: '#DFE8F3',
    symbol: '<path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.8L12 16.85l-5.25 2.75 1-5.8L3.5 9.7l5.9-.9z"/>',
  },
];

export const BLANK = {
  key: 'blank',
  label: 'Leeres Kärtchen',
  color: '#9A948B',
  tint: '#FFFFFF',
  symbol: '<rect x="4" y="5" width="16" height="14" rx="2" stroke-dasharray="3 2.5"/><path d="M8 14.5h8"/>',
};

export const CATEGORY_KEYS = CATEGORIES.map((c) => c.key);
export const isCategory = (key) => CATEGORY_KEYS.includes(key);
export const cat = (key) => CATEGORIES.find((c) => c.key === key) || CATEGORIES[0];
