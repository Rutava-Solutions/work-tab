export const THEME_MODES = [
  { id: 'system', label: 'System Auto' },
  { id: 'light', label: 'Spectrum Light' },
  { id: 'dark', label: 'Spectrum Dark' }
];

export function getS2ColorScheme(themeMode) {
  if (themeMode === 'light' || themeMode === 'dark') return themeMode;
  return undefined; // Let S2 Provider track OS preference automatically
}

export function nextThemeMode(mode) {
  const order = ['system', 'light', 'dark'];
  const idx = order.indexOf(mode);
  return order[(idx + 1) % order.length];
}
