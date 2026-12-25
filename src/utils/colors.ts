import type { AccentColor } from '../types/dashboard';

export interface ColorThemeConfig {
  id: AccentColor;
  label: string;
  swatch: string;
  iconBg: string;
  iconText: string;
  cardBg: string;
  cardBorder: string;
  cardHoverBorder: string;
  focusRing: string;
  subtleAccentText: string;
  topAccentBar: string;
}

export const COLOR_THEMES: Record<AccentColor, ColorThemeConfig> = {
  sky: {
    id: 'sky',
    label: 'Clinical Blue',
    swatch: 'bg-sky-500',
    iconBg: 'bg-gradient-to-br from-sky-500 to-blue-600 shadow-sm shadow-sky-500/30',
    iconText: 'text-white',
    cardBg:
      'bg-gradient-to-br from-white/95 via-white/92 to-sky-50/92 dark:from-slate-900/88 dark:via-slate-900/85 dark:to-sky-950/82 backdrop-blur-md',
    cardBorder: 'border-sky-200/90 dark:border-sky-500/40',
    cardHoverBorder:
      'hover:border-sky-400 dark:hover:border-sky-400 hover:shadow-lg hover:shadow-sky-500/20',
    focusRing: 'focus-visible:ring-sky-500',
    subtleAccentText: 'text-sky-700 dark:text-sky-300',
    topAccentBar: 'from-sky-400 to-blue-600',
  },
  teal: {
    id: 'teal',
    label: 'Cardiac Teal',
    swatch: 'bg-teal-500',
    iconBg: 'bg-gradient-to-br from-teal-500 to-cyan-600 shadow-sm shadow-teal-500/30',
    iconText: 'text-white',
    cardBg:
      'bg-gradient-to-br from-white/95 via-white/92 to-teal-50/92 dark:from-slate-900/88 dark:via-slate-900/85 dark:to-teal-950/82 backdrop-blur-md',
    cardBorder: 'border-teal-200/90 dark:border-teal-500/40',
    cardHoverBorder:
      'hover:border-teal-400 dark:hover:border-teal-400 hover:shadow-lg hover:shadow-teal-500/20',
    focusRing: 'focus-visible:ring-teal-500',
    subtleAccentText: 'text-teal-700 dark:text-teal-300',
    topAccentBar: 'from-teal-400 to-cyan-600',
  },
  emerald: {
    id: 'emerald',
    label: 'Vital Emerald',
    swatch: 'bg-emerald-500',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-green-600 shadow-sm shadow-emerald-500/30',
    iconText: 'text-white',
    cardBg:
      'bg-gradient-to-br from-white/95 via-white/92 to-emerald-50/92 dark:from-slate-900/88 dark:via-slate-900/85 dark:to-emerald-950/82 backdrop-blur-md',
    cardBorder: 'border-emerald-200/90 dark:border-emerald-500/40',
    cardHoverBorder:
      'hover:border-emerald-400 dark:hover:border-emerald-400 hover:shadow-lg hover:shadow-emerald-500/20',
    focusRing: 'focus-visible:ring-emerald-500',
    subtleAccentText: 'text-emerald-700 dark:text-emerald-300',
    topAccentBar: 'from-emerald-400 to-green-600',
  },
  amber: {
    id: 'amber',
    label: 'Warm Amber',
    swatch: 'bg-amber-500',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-600 shadow-sm shadow-amber-500/30',
    iconText: 'text-white',
    cardBg:
      'bg-gradient-to-br from-white/95 via-white/92 to-amber-50/92 dark:from-slate-900/88 dark:via-slate-900/85 dark:to-amber-950/78 backdrop-blur-md',
    cardBorder: 'border-amber-200/90 dark:border-amber-500/40',
    cardHoverBorder:
      'hover:border-amber-400 dark:hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/20',
    focusRing: 'focus-visible:ring-amber-500',
    subtleAccentText: 'text-amber-700 dark:text-amber-300',
    topAccentBar: 'from-amber-400 to-orange-500',
  },
  crimson: {
    id: 'crimson',
    label: 'Urgent Red',
    swatch: 'bg-rose-600',
    iconBg: 'bg-gradient-to-br from-rose-500 to-red-600 shadow-sm shadow-rose-500/30',
    iconText: 'text-white',
    cardBg:
      'bg-gradient-to-br from-white/95 via-white/92 to-rose-50/92 dark:from-slate-900/88 dark:via-slate-900/85 dark:to-rose-950/82 backdrop-blur-md',
    cardBorder: 'border-rose-200/90 dark:border-rose-500/40',
    cardHoverBorder:
      'hover:border-rose-400 dark:hover:border-rose-400 hover:shadow-lg hover:shadow-rose-500/20',
    focusRing: 'focus-visible:ring-rose-500',
    subtleAccentText: 'text-rose-700 dark:text-rose-300',
    topAccentBar: 'from-rose-400 to-red-600',
  },
  indigo: {
    id: 'indigo',
    label: 'Royal Indigo',
    swatch: 'bg-indigo-500',
    iconBg: 'bg-gradient-to-br from-indigo-500 to-blue-700 shadow-sm shadow-indigo-500/30',
    iconText: 'text-white',
    cardBg:
      'bg-gradient-to-br from-white/95 via-white/92 to-indigo-50/92 dark:from-slate-900/88 dark:via-slate-900/85 dark:to-indigo-950/82 backdrop-blur-md',
    cardBorder: 'border-indigo-200/90 dark:border-indigo-500/40',
    cardHoverBorder:
      'hover:border-indigo-400 dark:hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-500/20',
    focusRing: 'focus-visible:ring-indigo-500',
    subtleAccentText: 'text-indigo-700 dark:text-indigo-300',
    topAccentBar: 'from-indigo-400 to-blue-700',
  },
  violet: {
    id: 'violet',
    label: 'Violet',
    swatch: 'bg-violet-500',
    iconBg: 'bg-gradient-to-br from-violet-500 to-purple-600 shadow-sm shadow-violet-500/30',
    iconText: 'text-white',
    cardBg:
      'bg-gradient-to-br from-white/95 via-white/92 to-violet-50/92 dark:from-slate-900/88 dark:via-slate-900/85 dark:to-violet-950/82 backdrop-blur-md',
    cardBorder: 'border-violet-200/90 dark:border-violet-500/40',
    cardHoverBorder:
      'hover:border-violet-400 dark:hover:border-violet-400 hover:shadow-lg hover:shadow-violet-500/20',
    focusRing: 'focus-visible:ring-violet-500',
    subtleAccentText: 'text-violet-700 dark:text-violet-300',
    topAccentBar: 'from-violet-400 to-purple-600',
  },
  slate: {
    id: 'slate',
    label: 'Steel Slate',
    swatch: 'bg-slate-600',
    iconBg: 'bg-gradient-to-br from-slate-600 to-slate-800 shadow-sm shadow-slate-500/25',
    iconText: 'text-white',
    cardBg:
      'bg-gradient-to-br from-white/95 via-white/92 to-slate-100/92 dark:from-slate-900/88 dark:via-slate-900/85 dark:to-slate-800/82 backdrop-blur-md',
    cardBorder: 'border-slate-200/90 dark:border-slate-600/45',
    cardHoverBorder:
      'hover:border-slate-400 dark:hover:border-slate-400 hover:shadow-lg hover:shadow-slate-500/20',
    focusRing: 'focus-visible:ring-slate-500',
    subtleAccentText: 'text-slate-700 dark:text-slate-300',
    topAccentBar: 'from-slate-400 to-slate-600',
  },
};

export const COLOR_THEME_LIST: ColorThemeConfig[] = Object.values(COLOR_THEMES);
