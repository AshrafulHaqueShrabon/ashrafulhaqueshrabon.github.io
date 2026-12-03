// Light / dark mode.
// - Remembers your choice (localStorage); otherwise follows the system setting.
// - The new theme "rises from the bottom" using the View Transitions API.
//   Browsers without it get a soft cross-fade instead.
// - The toggle (sun and moon, top right) makes a soft switch click.

import { switchSound } from './sound.js';

const KEY = 'theme';
const root = document.documentElement;
const listeners = new Set();
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
const systemDark = matchMedia('(prefers-color-scheme: dark)');

export function currentTheme() {
  return root.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function onThemeChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function storedTheme() {
  try {
    const t = localStorage.getItem(KEY);
    return t === 'light' || t === 'dark' ? t : null;
  } catch {
    return null;
  }
}

function storeTheme(theme) {
  try {
    localStorage.setItem(KEY, theme);
  } catch {
    /* private mode etc., the toggle still works for this visit */
  }
}

function syncControls(theme) {
  const dark = theme === 'dark';
  document.querySelectorAll('[data-theme-switch]').forEach((btn) => {
    btn.setAttribute('aria-checked', String(dark));
    btn.title = dark ? 'Switch to light mode' : 'Switch to dark mode';
  });
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', dark ? '#0a0a0a' : '#fafafa');
}

function apply(theme) {
  root.dataset.theme = theme;
  syncControls(theme);
  listeners.forEach((fn) => fn(theme));
}

export function setTheme(theme, { animate = true, persist = true } = {}) {
  if (theme === currentTheme()) return;
  if (persist) storeTheme(theme);

  if (!animate || reduceMotion.matches) {
    apply(theme);
    return;
  }

  if (typeof document.startViewTransition === 'function') {
    root.classList.add('vt-theme');
    const transition = document.startViewTransition(() => apply(theme));
    transition.finished.finally(() => root.classList.remove('vt-theme'));
    return;
  }

  root.classList.add('theme-fade');
  apply(theme);
  setTimeout(() => root.classList.remove('theme-fade'), 650);
}

export function initTheme() {
  syncControls(currentTheme());

  document.querySelectorAll('[data-theme-switch]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchSound();
      setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    });
  });

  // Follow the operating system's setting until the visitor picks one.
  const onSystemChange = (e) => {
    if (!storedTheme()) setTheme(e.matches ? 'dark' : 'light', { persist: false });
  };
  if (systemDark.addEventListener) systemDark.addEventListener('change', onSystemChange);
  else if (systemDark.addListener) systemDark.addListener(onSystemChange); // older Safari
}
