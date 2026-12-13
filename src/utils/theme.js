export const THEME_MODES = [
  { id: 'system', label: 'System Auto' },
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' }
];

export const UI_THEMES = [
  {
    id: 'stock',
    label: 'Stock',
    badge: 'Spectrum S2',
    description: 'Clean Adobe React Spectrum S2 defaults with crisp surfaces and precision contrast.'
  },
  {
    id: 'material',
    label: 'Material',
    badge: 'Material You',
    description: 'Warm tonal containers, generous pill geometry, and layered Material 3 elevation.'
  },
  {
    id: 'glassmorphism',
    label: 'Glassmorphism',
    badge: 'Frosted Blur',
    description: 'Translucent frosted glass cards over an ambient glow mesh with specular edges.'
  },
  {
    id: 'fluent',
    label: 'Fluent',
    badge: 'Microsoft Fluent 2',
    description: 'Windows 11 Mica backdrop, Acrylic blurred toolbars, bevelled 8px frames, and Segoe rhythm.'
  }
];

export function getS2ColorScheme(themeMode) {
  if (themeMode === 'light' || themeMode === 'dark') return themeMode;
  return undefined; // Let S2 Provider track OS preference automatically
}

export function resolveIsDark(themeMode) {
  if (themeMode === 'dark') return true;
  if (themeMode === 'light') return false;
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return true;
}

export function nextThemeMode(mode) {
  const order = ['system', 'light', 'dark'];
  const idx = order.indexOf(mode);
  return order[(idx + 1) % order.length];
}

export function nextUiTheme(uiTheme) {
  const order = UI_THEMES.map((t) => t.id);
  const idx = order.indexOf(uiTheme);
  return order[(idx + 1) % order.length];
}

export function applyDocumentTheme(uiTheme = 'stock', isDark = true) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const validIds = UI_THEMES.map((t) => t.id);
  root.dataset.uiTheme = validIds.includes(uiTheme) ? uiTheme : 'stock';
  root.dataset.colorMode = isDark ? 'dark' : 'light';
}
