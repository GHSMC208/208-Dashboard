import type {
  AccentColor,
  AppCategory,
  AppIconName,
  AppLinkItem,
  DashboardSettings,
  DashboardState,
  QuickLinkItem,
  TelephoneDepartment,
  TelephoneDirectory,
  TelephoneEntry,
} from '../types/dashboard.ts';
import { createDefaultDashboardState } from '../data/defaults.ts';

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

const ALLOWED_COLORS = new Set<AccentColor>([
  'sky',
  'teal',
  'emerald',
  'amber',
  'crimson',
  'indigo',
  'violet',
  'slate',
]);

const ALLOWED_ICONS = new Set<AppIconName>([
  'heart-pulse',
  'activity',
  'stethoscope',
  'monitor',
  'syringe',
  'pill',
  'flask',
  'scan',
  'file-text',
  'clipboard',
  'bed',
  'shield-alert',
  'phone-call',
  'calendar',
  'calculator',
  'microscope',
  'users',
  'book-open',
  'droplets',
  'thermometer',
  'gauge',
  'radio',
  'database',
  'folder',
  'bell',
  'brain',
  'wrench',
  'globe',
]);

const MAX_CATEGORIES = 40;
const MAX_BUTTONS = 200;
const MAX_DIRECTORY_DEPARTMENTS = 100;
const MAX_ENTRIES_PER_DEPARTMENT = 200;
const MAX_QUICK_LINKS = 40;

const ALLOWED_ICON_IMAGE_PROTOCOLS = new Set(['https:', 'http:']);
const SAFE_RASTER_DATA_ICON_RE =
  /^data:image\/(png|jpe?g|webp|gif|x-icon);base64,[A-Za-z0-9+/=]+$/;
const MAX_DATA_ICON_LENGTH = 80_000;

export function sanitizeIconImageUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('data:image/')) {
    if (trimmed.length <= MAX_DATA_ICON_LENGTH && SAFE_RASTER_DATA_ICON_RE.test(trimmed)) {
      return trimmed;
    }
    return '';
  }

  const bounded = trimmed.slice(0, 2048);
  if (bounded.startsWith('//')) return '';
  if (bounded.startsWith('/')) return bounded;
  try {
    const parsed = new URL(bounded);
    if (ALLOWED_ICON_IMAGE_PROTOCOLS.has(parsed.protocol)) {
      return bounded;
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeUrl(raw: string): string {
  const trimmed = raw.trim().slice(0, 2048);
  if (!trimmed) return '';

  // Block protocol-relative URLs like //evil.example
  if (trimmed.startsWith('//')) return '';

  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (ALLOWED_PROTOCOLS.has(parsed.protocol)) {
        return trimmed;
      }
      return '';
    } catch {
      return '';
    }
  }

  if (trimmed.startsWith('/')) {
    return trimmed;
  }

  try {
    const withScheme = `https://${trimmed}`;
    const parsed = new URL(withScheme);
    if (parsed.hostname && parsed.hostname.length > 0) {
      return withScheme;
    }
    return '';
  } catch {
    return '';
  }
}

export function sanitizeDashboardState(raw: unknown): DashboardState {
  const defaults = createDefaultDashboardState();
  if (!raw || typeof raw !== 'object') return defaults;

  const candidate = raw as Partial<DashboardState>;

  const settings: DashboardSettings = {
    wardName:
      typeof candidate.settings?.wardName === 'string' && candidate.settings.wardName.trim()
        ? candidate.settings.wardName.trim().slice(0, 60)
        : defaults.settings.wardName,
    stationSubtitle:
      typeof candidate.settings?.stationSubtitle === 'string'
        ? candidate.settings.stationSubtitle.trim().slice(0, 100)
        : defaults.settings.stationSubtitle,
    density:
      candidate.settings?.density === 'compact' ||
      candidate.settings?.density === 'comfortable' ||
      candidate.settings?.density === 'touch'
        ? candidate.settings.density
        : defaults.settings.density,
    theme:
      candidate.settings?.theme === 'light' ||
      candidate.settings?.theme === 'dark' ||
      candidate.settings?.theme === 'system'
        ? candidate.settings.theme
        : defaults.settings.theme,
    showUrls:
      typeof candidate.settings?.showUrls === 'boolean'
        ? candidate.settings.showUrls
        : defaults.settings.showUrls,
    openInNewTab:
      typeof candidate.settings?.openInNewTab === 'boolean'
        ? candidate.settings.openInNewTab
        : defaults.settings.openInNewTab,
  };

  const categories: AppCategory[] = Array.isArray(candidate.categories)
    ? candidate.categories
        .slice(0, MAX_CATEGORIES)
        .filter((c): c is AppCategory => Boolean(c && typeof c.id === 'string' && typeof c.name === 'string'))
        .map((c, idx): AppCategory => ({
          id: c.id.trim().slice(0, 64) || `cat-${idx}`,
          name: c.name.trim().slice(0, 48) || 'General',
          description: typeof c.description === 'string' ? c.description.trim().slice(0, 120) : '',
          order: typeof c.order === 'number' && Number.isFinite(c.order) ? c.order : idx,
        }))
    : defaults.categories;

  const safeCategories =
    categories.length > 0
      ? categories
          .sort((a, b) => a.order - b.order)
          .map((c, idx) => ({ ...c, order: idx }))
      : defaults.categories;

  const validCategoryIds = new Set(safeCategories.map((c) => c.id));
  const fallbackCategoryId = safeCategories[0].id;

  const buttons: AppLinkItem[] = Array.isArray(candidate.buttons)
    ? candidate.buttons
        .slice(0, MAX_BUTTONS)
        .filter((b): b is AppLinkItem => Boolean(b && typeof b.id === 'string' && typeof b.title === 'string'))
        .map((b, idx): AppLinkItem => {
          const safeUrl = sanitizeUrl(typeof b.url === 'string' ? b.url : '');
          const icon: AppIconName = ALLOWED_ICONS.has(b.icon) ? b.icon : 'globe';
          const color: AccentColor = ALLOWED_COLORS.has(b.color) ? b.color : 'sky';
          const safeCustomIcon =
            typeof b.customIconUrl === 'string' ? sanitizeIconImageUrl(b.customIconUrl) : '';
          return {
            id: b.id.trim().slice(0, 64) || `btn-${idx}`,
            title: b.title.trim().slice(0, 64) || 'Untitled App',
            url: safeUrl || 'https://example.local',
            description: typeof b.description === 'string' ? b.description.trim().slice(0, 600) : '',
            categoryId: validCategoryIds.has(b.categoryId) ? b.categoryId : fallbackCategoryId,
            icon,
            customIconUrl: safeCustomIcon,
            color,
            size: b.size === 'wide' ? 'wide' : 'standard',
            pinned: Boolean(b.pinned),
            hideOnMobile: Boolean(b.hideOnMobile),
            hideOnTablet: Boolean(b.hideOnTablet),
            accessNote: typeof b.accessNote === 'string' ? b.accessNote.trim().slice(0, 40) : '',
            order: typeof b.order === 'number' && Number.isFinite(b.order) ? b.order : idx,
            openCount: 0,
            createdAt:
              typeof b.createdAt === 'number' && Number.isFinite(b.createdAt)
                ? b.createdAt
                : Date.now(),
          };
        })
        .sort((a, b) => a.order - b.order)
        .map((b, idx) => ({ ...b, order: idx }))
    : defaults.buttons;

  const rawDir = candidate.telephoneDirectory;
  const telephoneDirectory: TelephoneDirectory =
    rawDir && typeof rawDir === 'object' && Array.isArray(rawDir.departments)
      ? {
          operatorLabel:
            typeof rawDir.operatorLabel === 'string'
              ? rawDir.operatorLabel.trim().slice(0, 120)
              : defaults.telephoneDirectory.operatorLabel,
          doctorsOperatorLabel:
            typeof rawDir.doctorsOperatorLabel === 'string'
              ? rawDir.doctorsOperatorLabel.trim().slice(0, 120)
              : defaults.telephoneDirectory.doctorsOperatorLabel,
          departments: rawDir.departments
            .slice(0, MAX_DIRECTORY_DEPARTMENTS)
            .filter(
              (d): d is TelephoneDepartment =>
                Boolean(d && typeof d.id === 'string' && typeof d.name === 'string')
            )
            .map((d, deptIdx): TelephoneDepartment => {
              const rawEntries = Array.isArray(d.entries) ? d.entries : [];
              const entries: TelephoneEntry[] = rawEntries
                .slice(0, MAX_ENTRIES_PER_DEPARTMENT)
                .filter(
                  (e): e is TelephoneEntry =>
                    Boolean(e && typeof e.id === 'string' && typeof e.name === 'string')
                )
                .map((e, entryIdx): TelephoneEntry => ({
                  id: e.id.trim().slice(0, 80) || `tel-entry-${deptIdx}-${entryIdx}`,
                  name: e.name.trim().slice(0, 80) || 'Unnamed Contact',
                  extension:
                    typeof e.extension === 'string' ? e.extension.trim().slice(0, 100) : '',
                  secondary:
                    typeof e.secondary === 'string' ? e.secondary.trim().slice(0, 100) : '',
                  order:
                    typeof e.order === 'number' && Number.isFinite(e.order) ? e.order : entryIdx,
                }))
                .sort((a, b) => a.order - b.order)
                .map((e, entryIdx) => ({ ...e, order: entryIdx }));

              return {
                id: d.id.trim().slice(0, 80) || `dept-${deptIdx}`,
                name: d.name.trim().slice(0, 80) || 'Department',
                order:
                  typeof d.order === 'number' && Number.isFinite(d.order) ? d.order : deptIdx,
                entries,
              };
            })
            .sort((a, b) => a.order - b.order)
            .map((d, deptIdx) => ({ ...d, order: deptIdx })),
        }
      : defaults.telephoneDirectory;

  const quickLinks: QuickLinkItem[] = Array.isArray(candidate.quickLinks)
    ? candidate.quickLinks
        .slice(0, MAX_QUICK_LINKS)
        .filter((q): q is QuickLinkItem =>
          Boolean(q && typeof q.id === 'string' && typeof q.title === 'string')
        )
        .map((q, idx): QuickLinkItem => {
          const safeUrl = sanitizeUrl(typeof q.url === 'string' ? q.url : '');
          const icon: AppIconName = ALLOWED_ICONS.has(q.icon) ? q.icon : 'globe';
          const color: AccentColor = ALLOWED_COLORS.has(q.color) ? q.color : 'sky';
          const safeCustomIcon =
            typeof q.customIconUrl === 'string' ? sanitizeIconImageUrl(q.customIconUrl) : '';
          return {
            id: q.id.trim().slice(0, 64) || `qlink-${idx}`,
            title: q.title.trim().slice(0, 48) || 'Quick Link',
            url: safeUrl || 'https://example.local',
            icon,
            color,
            customIconUrl: safeCustomIcon,
            order: typeof q.order === 'number' && Number.isFinite(q.order) ? q.order : idx,
          };
        })
        .sort((a, b) => a.order - b.order)
        .map((q, idx) => ({ ...q, order: idx }))
    : defaults.quickLinks;

  return {
    version: 1,
    settings,
    categories: safeCategories,
    buttons,
    telephoneDirectory,
    quickLinks,
  };
}
