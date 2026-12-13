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
    description: 'Native Adobe React Spectrum S2 components, surfaces, and precision typography.'
  },
  {
    id: 'material',
    label: 'Material',
    badge: 'Monokai · MUI',
    description: 'Material UI (@mui/material) components with Monokai Obsidian palette & tonal pills.'
  },
  {
    id: 'fluent',
    label: 'Fluent',
    badge: 'Microsoft Fluent UI',
    description: 'Real Microsoft Fluent UI v9 (@fluentui) components, Mica backdrop & 8px bevels.'
  }
];

export function normalizeUiTheme(uiTheme) {
  const validIds = UI_THEMES.map((t) => t.id);
  return validIds.includes(uiTheme) ? uiTheme : 'stock';
}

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
  const current = normalizeUiTheme(uiTheme);
  const order = UI_THEMES.map((t) => t.id);
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}

export function applyDocumentTheme(uiTheme = 'stock', isDark = true) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.uiTheme = normalizeUiTheme(uiTheme);
  root.dataset.colorMode = isDark ? 'dark' : 'light';
  root.dataset.colorScheme = isDark ? 'dark' : 'light';
}
