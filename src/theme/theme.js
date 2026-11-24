export const THEME_STORAGE_KEY = 'nvector-theme';
export const DEFAULT_THEME = 'dark';

// Browser UI colour for each theme. Keep in sync with --bg-page and index.html.
const THEME_COLORS = { dark: '#040d2d', light: '#f4f7fc' };

export const isTheme = (value) => Object.hasOwn(THEME_COLORS, value ?? '');

export function readStoredTheme() {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(stored) ? stored : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
}

export function storeTheme(theme) {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Storage can be unavailable; the theme still applies for this session.
  }
}

export function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme]);
}
