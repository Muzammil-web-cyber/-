import { useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';
export type AccentTheme = 'parchment' | 'emerald' | 'gold';
export type AppFont = 'nastaliq' | 'amiri' | 'naskh' | 'cairo' | 'system';

const THEME_STORAGE_KEY = 'maktab-sarf-theme';
const ACCENT_STORAGE_KEY = 'maktab-sarf-accent';
const FONT_STORAGE_KEY = 'maktab-sarf-font';

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

function getInitialAccent(): AccentTheme {
  if (typeof window === 'undefined') return 'parchment';
  try {
    const saved = window.localStorage.getItem(ACCENT_STORAGE_KEY) as AccentTheme;
    if (saved === 'parchment' || saved === 'emerald' || saved === 'gold') {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'parchment';
}

function getInitialFont(): AppFont {
  if (typeof window === 'undefined') return 'nastaliq';
  try {
    const saved = window.localStorage.getItem(FONT_STORAGE_KEY) as AppFont;
    if (['nastaliq', 'amiri', 'naskh', 'cairo', 'system'].includes(saved)) {
      return saved;
    }
  } catch {
    // Ignore storage errors
  }
  return 'nastaliq';
}

export function useTheme() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [accent, setAccent] = useState<AccentTheme>(getInitialAccent);
  const [fontFamily, setFontFamily] = useState<AppFont>(getInitialFont);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', accent);
    root.setAttribute('data-font', fontFamily);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
      window.localStorage.setItem(ACCENT_STORAGE_KEY, accent);
      window.localStorage.setItem(FONT_STORAGE_KEY, fontFamily);
    } catch {
      // Ignore storage errors
    }
  }, [theme, accent, fontFamily]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return { theme, setTheme, toggleTheme, accent, setAccent, fontFamily, setFontFamily };
}
