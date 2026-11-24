import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { applyTheme, isTheme, readStoredTheme, storeTheme, DEFAULT_THEME, THEME_STORAGE_KEY } from './theme.js';
import { ThemeContext } from './useTheme.js';

const SWITCH_DURATION_MS = 240;

export default function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readStoredTheme);
  const switchTimer = useRef(null);

  useLayoutEffect(() => applyTheme(theme), [theme]);

  const animateSwitch = useCallback(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    window.clearTimeout(switchTimer.current);
    switchTimer.current = window.setTimeout(() => root.classList.remove('theme-switching'), SWITCH_DURATION_MS);
  }, []);

  const setTheme = useCallback((nextTheme) => {
    if (!isTheme(nextTheme)) return;
    animateSwitch();
    storeTheme(nextTheme);
    setThemeState(nextTheme);
  }, [animateSwitch]);

  // Keep other open tabs in step with the saved preference.
  useEffect(() => {
    const onStorage = (event) => {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      animateSwitch();
      setThemeState(isTheme(event.newValue) ? event.newValue : DEFAULT_THEME);
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
      window.clearTimeout(switchTimer.current);
    };
  }, [animateSwitch]);

  const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
