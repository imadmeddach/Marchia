import { useEffect, useState } from 'react';

export type MarchiaTheme = 'dark' | 'light';

const STORAGE_KEY = 'marchia_theme';
const THEME_EVENT = 'marchia-theme-change';

export function getTheme(): MarchiaTheme {
  if (typeof window === 'undefined') return 'light';
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: MarchiaTheme) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
  root.classList.toggle('light', theme === 'light');
  root.classList.toggle('dark', theme === 'dark');
}

export function setTheme(theme: MarchiaTheme) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(STORAGE_KEY, theme);
  }
  applyTheme(theme);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<MarchiaTheme>(THEME_EVENT, { detail: theme }));
  }
}

export function initTheme(): MarchiaTheme {
  const theme = getTheme();
  applyTheme(theme);
  return theme;
}

export function toggleTheme(): MarchiaTheme {
  const next: MarchiaTheme = getTheme() === 'light' ? 'dark' : 'light';
  setTheme(next);
  return next;
}

export function useTheme(): [MarchiaTheme, (t: MarchiaTheme) => void, () => MarchiaTheme] {
  const [theme, setLocalTheme] = useState<MarchiaTheme>(getTheme);

  useEffect(() => {
    const sync = () => setLocalTheme(getTheme());
    window.addEventListener(THEME_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(THEME_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return [theme, setTheme, toggleTheme];
}
