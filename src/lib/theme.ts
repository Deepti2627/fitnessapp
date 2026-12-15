/**
 * Theme engine. Neutral surfaces live in CSS (keyed by `data-mode` on <html>);
 * accent colours are defined here and applied as CSS custom properties, so every
 * component that uses the accent tokens follows the selected theme.
 */
export type ThemeMode = 'light' | 'dark' | 'system';
export type AccentId = 'volt' | 'ocean' | 'royal' | 'rose' | 'ember' | 'violet';

interface AccentTokens {
  /** Fill colour for buttons, active states, progress */
  accent: string;
  accentHover: string;
  /** Readable accent for text and icons on cards */
  accentInk: string;
  /** Text on top of an accent fill */
  onAccent: string;
  /** Accent used for chart marks (needs ≥3:1 against the card) */
  chart: string;
}

export interface AccentTheme {
  id: AccentId;
  name: string;
  description: string;
  swatch: [string, string, string];
  light: AccentTokens;
  dark: AccentTokens;
}

export const ACCENTS: AccentTheme[] = [
  {
    id: 'volt', name: 'Volt Lime', description: 'Signature energy green', swatch: ['#B9F432', '#8CC21C', '#20251D'],
    light: { accent: '#B9F432', accentHover: '#A8E21F', accentInk: '#4A6B00', onAccent: '#20251D', chart: '#6F9F0C' },
    dark: { accent: '#C6F432', accentHover: '#D6FF5C', accentInk: '#C6F432', onAccent: '#11140E', chart: '#C6F432' },
  },
  {
    id: 'ocean', name: 'Ocean Teal', description: 'Deep teal and cyan', swatch: ['#14B8A6', '#0E9384', '#0B4F4A'],
    light: { accent: '#14B8A6', accentHover: '#0FA595', accentInk: '#0B766B', onAccent: '#FFFFFF', chart: '#0E9384' },
    dark: { accent: '#2DD4BF', accentHover: '#5EEAD4', accentInk: '#2DD4BF', onAccent: '#062B27', chart: '#2DD4BF' },
  },
  {
    id: 'royal', name: 'Royal Blue', description: 'Elegant indigo and sapphire', swatch: ['#4F5BD5', '#6D78E8', '#2B3290'],
    light: { accent: '#4F5BD5', accentHover: '#434ec4', accentInk: '#3640B0', onAccent: '#FFFFFF', chart: '#4F5BD5' },
    dark: { accent: '#818CF8', accentHover: '#A5ADFB', accentInk: '#A5ADFB', onAccent: '#0F1240', chart: '#818CF8' },
  },
  {
    id: 'rose', name: 'Rose Gold', description: 'Soft rose and blush pink', swatch: ['#E0457B', '#F178A3', '#A52A57'],
    light: { accent: '#E0457B', accentHover: '#CF3A6E', accentInk: '#B42B5E', onAccent: '#FFFFFF', chart: '#D93D74' },
    dark: { accent: '#F472B6', accentHover: '#F799C9', accentInk: '#F799C9', onAccent: '#3B0A22', chart: '#F472B6' },
  },
  {
    id: 'ember', name: 'Ember', description: 'Burnt orange and fire red', swatch: ['#EA5B1F', '#F28A35', '#9A3412'],
    light: { accent: '#EA5B1F', accentHover: '#D74F15', accentInk: '#B5420E', onAccent: '#FFFFFF', chart: '#E05519' },
    dark: { accent: '#FB8B4B', accentHover: '#FDA46F', accentInk: '#FDA46F', onAccent: '#3A1405', chart: '#FB8B4B' },
  },
  {
    id: 'violet', name: 'Cyber Violet', description: 'Vibrant violet and fuchsia', swatch: ['#8B5CF6', '#A855F7', '#5B21B6'],
    light: { accent: '#7C4DEB', accentHover: '#6D3FDB', accentInk: '#5B2FC4', onAccent: '#FFFFFF', chart: '#7C4DEB' },
    dark: { accent: '#A78BFA', accentHover: '#C4B5FD', accentInk: '#C4B5FD', onAccent: '#1E0B4B', chart: '#A78BFA' },
  },
];

export const getAccent = (id: AccentId | undefined) => ACCENTS.find((a) => a.id === id) ?? ACCENTS[0];

export function resolveMode(mode: ThemeMode): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(mode: ThemeMode, accentId: AccentId) {
  const resolved = resolveMode(mode);
  const root = document.documentElement;
  root.dataset.mode = resolved;
  root.style.colorScheme = resolved;
  const t = getAccent(accentId)[resolved];
  root.style.setProperty('--color-lime-400', t.accent);
  root.style.setProperty('--color-lime-500', t.accentHover);
  root.style.setProperty('--color-accent-ink', t.accentInk);
  root.style.setProperty('--color-on-accent', t.onAccent);
  root.style.setProperty('--color-chart-accent', t.chart);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', resolved === 'dark' ? '#0b0b0a' : '#F5F7F1');
}
