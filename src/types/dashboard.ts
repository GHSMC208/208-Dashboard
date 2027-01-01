export type AccentColor =
  | 'sky'
  | 'teal'
  | 'emerald'
  | 'amber'
  | 'crimson'
  | 'indigo'
  | 'violet'
  | 'slate';

export type ButtonSize = 'standard' | 'wide';

export type GridDensity = 'compact' | 'comfortable' | 'touch';

export type ThemeMode = 'light' | 'dark' | 'system';

export type AppIconName =
  | 'heart-pulse'
  | 'activity'
  | 'stethoscope'
  | 'monitor'
  | 'syringe'
  | 'pill'
  | 'flask'
  | 'scan'
  | 'file-text'
  | 'clipboard'
  | 'bed'
  | 'shield-alert'
  | 'phone-call'
  | 'calendar'
  | 'calculator'
  | 'microscope'
  | 'users'
  | 'book-open'
  | 'droplets'
  | 'thermometer'
  | 'gauge'
  | 'radio'
  | 'database'
  | 'folder'
  | 'bell'
  | 'brain'
  | 'wrench'
  | 'globe';

export interface AppCategory {
  id: string;
  name: string;
  description?: string;
  order: number;
}

export interface AppLinkItem {
  id: string;
  title: string;
  url: string;
  description: string;
  categoryId: string;
  icon: AppIconName;
  customIconUrl?: string;
  color: AccentColor;
  size: ButtonSize;
  pinned: boolean;
  hideOnMobile?: boolean;
  hideOnTablet?: boolean;
  accessNote?: string;
  order: number;
  lastOpenedAt?: number;
  openCount: number;
  createdAt: number;
}

export interface DashboardSettings {
  wardName: string;
  stationSubtitle: string;
  density: GridDensity;
  theme: ThemeMode;
  showUrls: boolean;
  openInNewTab: boolean;
}

export interface TelephoneEntry {
  id: string;
  name: string;
  extension: string;
  secondary?: string;
  order: number;
}

export interface TelephoneDepartment {
  id: string;
  name: string;
  order: number;
  entries: TelephoneEntry[];
}

export interface TelephoneDirectory {
  operatorLabel: string;
  doctorsOperatorLabel: string;
  departments: TelephoneDepartment[];
}

export interface QuickLinkItem {
  id: string;
  title: string;
  url: string;
  icon: AppIconName;
  color: AccentColor;
  customIconUrl?: string;
  order: number;
}

export interface DashboardState {
  version: number;
  settings: DashboardSettings;
  categories: AppCategory[];
  buttons: AppLinkItem[];
  telephoneDirectory: TelephoneDirectory;
  quickLinks: QuickLinkItem[];
}

export type ActiveView =
  | { type: 'all' }
  | { type: 'pinned' }
  | { type: 'recent' }
  | { type: 'directory' }
  | { type: 'category'; categoryId: string };
