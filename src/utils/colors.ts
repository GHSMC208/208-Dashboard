import type { AccentColor } from '../types/dashboard';

export interface ColorThemeConfig {
  id: AccentColor;
  label: string;
  swatch: string;
  iconBg: string;
  iconText: string;
  cardHoverBorder: string;
  focusRing: string;
  subtleAccentText: string;
}

export const COLOR_THEMES: Record<AccentColor, ColorThemeConfig> = {
  sky: {
    id: 'sky',
    label: 'Clinical Blue',
    swatch: 'bg-sky-600',
    iconBg: 'bg-sky-50 dark:bg-sky-950/60',
    iconText: 'text-sky-700 dark:text-sky-300',
    cardHoverBorder: 'hover:border-sky-300 dark:hover:border-sky-700',
    focusRing: 'focus-visible:ring-sky-500',
    subtleAccentText: 'text-sky-700 dark:text-sky-400',
  },
  teal: {
    id: 'teal',
    label: 'Teal',
    swatch: 'bg-teal-600',
    iconBg: 'bg-teal-50 dark:bg-teal-950/60',
    iconText: 'text-teal-700 dark:text-teal-300',
    cardHoverBorder: 'hover:border-teal-300 dark:hover:border-teal-700',
    focusRing: 'focus-visible:ring-teal-500',
    subtleAccentText: 'text-teal-700 dark:text-teal-400',
  },
  emerald: {
    id: 'emerald',
    label: 'Emerald',
    swatch: 'bg-emerald-600',
    iconBg: 'bg-emerald-50 dark:bg-emerald-950/60',
    iconText: 'text-emerald-700 dark:text-emerald-300',
    cardHoverBorder: 'hover:border-emerald-300 dark:hover:border-emerald-700',
    focusRing: 'focus-visible:ring-emerald-500',
    subtleAccentText: 'text-emerald-700 dark:text-emerald-400',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    swatch: 'bg-amber-600',
    iconBg: 'bg-amber-50 dark:bg-amber-950/60',
    iconText: 'text-amber-700 dark:text-amber-300',
    cardHoverBorder: 'hover:border-amber-300 dark:hover:border-amber-700',
    focusRing: 'focus-visible:ring-amber-500',
    subtleAccentText: 'text-amber-700 dark:text-amber-400',
  },
  crimson: {
    id: 'crimson',
    label: 'Urgent Red',
    swatch: 'bg-red-600',
    iconBg: 'bg-red-50 dark:bg-red-950/60',
    iconText: 'text-red-700 dark:text-red-300',
    cardHoverBorder: 'hover:border-red-300 dark:hover:border-red-700',
    focusRing: 'focus-visible:ring-red-500',
    subtleAccentText: 'text-red-700 dark:text-red-400',
  },
  indigo: {
    id: 'indigo',
    label: 'Indigo',
    swatch: 'bg-indigo-600',
    iconBg: 'bg-indigo-50 dark:bg-indigo-950/60',
    iconText: 'text-indigo-700 dark:text-indigo-300',
    cardHoverBorder: 'hover:border-indigo-300 dark:hover:border-indigo-700',
    focusRing: 'focus-visible:ring-indigo-500',
    subtleAccentText: 'text-indigo-700 dark:text-indigo-400',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    swatch: 'bg-violet-600',
    iconBg: 'bg-violet-50 dark:bg-violet-950/60',
    iconText: 'text-violet-700 dark:text-violet-300',
    cardHoverBorder: 'hover:border-violet-300 dark:hover:border-violet-700',
    focusRing: 'focus-visible:ring-violet-500',
    subtleAccentText: 'text-violet-700 dark:text-violet-400',
  },
  slate: {
    id: 'slate',
    label: 'Neutral Slate',
    swatch: 'bg-slate-600',
    iconBg: 'bg-slate-100 dark:bg-slate-800',
    iconText: 'text-slate-700 dark:text-slate-300',
    cardHoverBorder: 'hover:border-slate-300 dark:hover:border-slate-600',
    focusRing: 'focus-visible:ring-slate-500',
    subtleAccentText: 'text-slate-700 dark:text-slate-300',
  },
};

export const COLOR_THEME_LIST: ColorThemeConfig[] = Object.values(COLOR_THEMES);
