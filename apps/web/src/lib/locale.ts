import { defaultLocale, type Locale } from '@ttg/core';

const KEY = 'ttg-locale';
export function getLocale(): Locale {
  try {
    const v = localStorage.getItem(KEY);
    if (v === 'en' || v === 'th') return v;
  } catch {
    /* storage blocked */
  }
  return defaultLocale(navigator.language);
}
export function setLocale(l: Locale) {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* storage blocked */
  }
  document.documentElement.lang = l;
  window.dispatchEvent(new CustomEvent('ttg:locale', { detail: l }));
}
export function onLocale(cb: (l: Locale) => void): () => void {
  const fn = (e: Event) => cb((e as CustomEvent<Locale>).detail);
  window.addEventListener('ttg:locale', fn);
  return () => window.removeEventListener('ttg:locale', fn);
}
