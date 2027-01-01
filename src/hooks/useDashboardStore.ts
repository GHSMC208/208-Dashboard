import { useCallback, useEffect, useRef, useState } from 'react';
import { createDefaultDashboardState } from '../data/defaults';
import { sanitizeDashboardState, sanitizeIconImageUrl } from '../shared/sanitizeDashboard';
import type {
  AppCategory,
  AppLinkItem,
  DashboardSettings,
  DashboardState,
  GridDensity,
  QuickLinkItem,
  TelephoneDepartment,
  TelephoneEntry,
  ThemeMode,
} from '../types/dashboard';
import { normalizeAppUrl } from '../utils/url';

const LOCAL_PREFS_KEY = 'ccu_ward_local_prefs_v1';
const LOCAL_HISTORY_KEY = 'ccu_ward_local_history_v1';

interface LocalWorkstationPrefs {
  theme?: ThemeMode;
  density?: GridDensity;
}

interface LocalLaunchRecord {
  lastOpenedAt: number;
  openCount: number;
}

type LocalLaunchHistory = Record<string, LocalLaunchRecord>;

function generateId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadLocalPrefs(): LocalWorkstationPrefs {
  try {
    const raw = localStorage.getItem(LOCAL_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<LocalWorkstationPrefs>;
    const prefs: LocalWorkstationPrefs = {};
    if (parsed.theme === 'light' || parsed.theme === 'dark' || parsed.theme === 'system') {
      prefs.theme = parsed.theme;
    }
    if (
      parsed.density === 'compact' ||
      parsed.density === 'comfortable' ||
      parsed.density === 'touch'
    ) {
      prefs.density = parsed.density;
    }
    return prefs;
  } catch {
    return {};
  }
}

function loadLocalHistory(): LocalLaunchHistory {
  try {
    const raw = localStorage.getItem(LOCAL_HISTORY_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Partial<LocalLaunchRecord>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const clean: LocalLaunchHistory = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (entry && typeof entry.lastOpenedAt === 'number') {
        clean[id] = {
          lastOpenedAt: entry.lastOpenedAt,
          openCount: typeof entry.openCount === 'number' ? entry.openCount : 1,
        };
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export interface ButtonInput {
  title: string;
  url: string;
  description: string;
  categoryId: string;
  icon: AppLinkItem['icon'];
  customIconUrl?: string;
  color: AppLinkItem['color'];
  size: AppLinkItem['size'];
  pinned: boolean;
  hideOnMobile?: boolean;
  hideOnTablet?: boolean;
  accessNote?: string;
}

export interface TelephoneEntryInput {
  name: string;
  extension: string;
  secondary?: string;
}

export interface QuickLinkInput {
  title: string;
  url: string;
  icon: QuickLinkItem['icon'];
  color: QuickLinkItem['color'];
  customIconUrl?: string;
}

export interface ToastNotice {
  id: string;
  message: string;
  undoAction?: () => void;
}

export interface AdminAuthState {
  isAdmin: boolean;
  needsSetup: boolean;
  configuredViaEnv: boolean;
  storageMode: 'redis' | 'local-file' | 'vercel-tmp';
  checking: boolean;
}

export function useDashboardStore() {
  const [serverState, setServerState] = useState<DashboardState>(createDefaultDashboardState);
  const serverStateRef = useRef<DashboardState>(serverState);
  serverStateRef.current = serverState;
  const [localPrefs, setLocalPrefs] = useState<LocalWorkstationPrefs>(loadLocalPrefs);
  const [localHistory, setLocalHistory] = useState<LocalLaunchHistory>(loadLocalHistory);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Admin session token strictly held in React memory (never persisted to localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const adminTokenRef = useRef<string | null>(null);
  adminTokenRef.current = adminToken;

  // Sequence counter & serialized promise queue so rapid up/down moves never overwrite newer edits
  const saveSeqRef = useRef(0);
  const saveQueueRef = useRef<Promise<boolean>>(Promise.resolve(true));

  const [auth, setAuth] = useState<AdminAuthState>({
    isAdmin: false,
    needsSetup: false,
    configuredViaEnv: false,
    storageMode: 'local-file',
    checking: true,
  });

  const [toast, setToast] = useState<ToastNotice | null>(null);

  const showToast = useCallback((message: string, undoAction?: () => void) => {
    const id = generateId('toast');
    setToast({ id, message, undoAction });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => {
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const dismissToast = useCallback(() => setToast(null), []);

  // Load shared dashboard & admin setup status from server
  const fetchInitialData = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const [dashRes, authRes] = await Promise.all([
        fetch('/api/dashboard', { cache: 'no-store' }),
        fetch('/api/auth/status', { cache: 'no-store' }),
      ]);

      if (!dashRes.ok) {
        throw new Error('Could not load dashboard configuration from server.');
      }

      const dashJson = (await dashRes.json()) as { dashboard?: DashboardState };
      if (dashJson.dashboard) {
        setServerState(sanitizeDashboardState(dashJson.dashboard));
      }

      if (authRes.ok) {
        const authJson = (await authRes.json()) as {
          isAdmin?: boolean;
          needsSetup?: boolean;
          configuredViaEnv?: boolean;
          storageMode?: 'redis' | 'local-file' | 'vercel-tmp';
        };
        setAuth({
          isAdmin: Boolean(authJson.isAdmin),
          needsSetup: Boolean(authJson.needsSetup),
          configuredViaEnv: Boolean(authJson.configuredViaEnv),
          storageMode: authJson.storageMode || 'local-file',
          checking: false,
        });
      } else {
        setAuth((prev) => ({ ...prev, checking: false }));
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to connect to ward server.');
      setAuth((prev) => ({ ...prev, checking: false }));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInitialData();
  }, [fetchInitialData]);

  // Persist local-only workstation preferences & launch history
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_PREFS_KEY, JSON.stringify(localPrefs));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [localPrefs]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_HISTORY_KEY, JSON.stringify(localHistory));
    } catch {
      // Ignore storage quota restrictions
    }
  }, [localHistory]);

  // Effective settings merge shared defaults with local workstation display preferences
  const effectiveTheme: ThemeMode = localPrefs.theme ?? serverState.settings.theme;
  const effectiveDensity: GridDensity = localPrefs.density ?? serverState.settings.density;

  const state: DashboardState = {
    ...serverState,
    settings: {
      ...serverState.settings,
      theme: effectiveTheme,
      density: effectiveDensity,
    },
    buttons: serverState.buttons.map((b) => {
      const rec = localHistory[b.id];
      return rec
        ? { ...b, lastOpenedAt: rec.lastOpenedAt, openCount: rec.openCount }
        : b;
    }),
  };

  // Apply light/dark theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = () => {
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const shouldBeDark =
        effectiveTheme === 'dark' || (effectiveTheme === 'system' && prefersDark);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();

    if (effectiveTheme === 'system' && typeof window !== 'undefined') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = () => applyTheme();
      mediaQuery.addEventListener('change', handler);
      return () => mediaQuery.removeEventListener('change', handler);
    }
  }, [effectiveTheme]);

  // Persist admin mutations to the server (serialized so rapid clicks never race or snap back)
  const persistAdminChange = useCallback(
    (
      nextState: DashboardState,
      rollbackState: DashboardState,
      successMessage?: string,
      undoAction?: () => void
    ): Promise<boolean> => {
      const token = adminTokenRef.current;
      if (!token) {
        showToast('Sign in as dashboard admin to save changes.');
        return Promise.resolve(false);
      }

      const seq = ++saveSeqRef.current;
      serverStateRef.current = nextState;
      setServerState(nextState);
      setIsSaving(true);

      const task = saveQueueRef.current
        .catch(() => false)
        .then(async (): Promise<boolean> => {
          const activeToken = adminTokenRef.current;
          if (!activeToken) return false;

          // Skip superseded intermediate requests when a newer mutation is already queued
          if (seq !== saveSeqRef.current) {
            return true;
          }

          try {
            const res = await fetch('/api/dashboard', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${activeToken}`,
              },
              body: JSON.stringify({ dashboard: nextState }),
            });

            if (res.status === 401) {
              if (seq === saveSeqRef.current) {
                serverStateRef.current = rollbackState;
                setServerState(rollbackState);
              }
              setAdminToken(null);
              setAuth((prev) => ({ ...prev, isAdmin: false }));
              showToast('Admin session expired. Please sign in again to edit.');
              return false;
            }

            if (!res.ok) {
              const data = (await res.json().catch(() => ({}))) as { error?: string };
              if (seq === saveSeqRef.current) {
                serverStateRef.current = rollbackState;
                setServerState(rollbackState);
              }
              showToast(data.error || 'Could not save changes to server.');
              return false;
            }

            const data = (await res.json()) as { dashboard?: DashboardState };
            if (data.dashboard && seq === saveSeqRef.current) {
              const clean = sanitizeDashboardState(data.dashboard);
              serverStateRef.current = clean;
              setServerState(clean);
            }
            if (successMessage) {
              showToast(successMessage, undoAction);
            }
            return true;
          } catch {
            if (seq === saveSeqRef.current) {
              serverStateRef.current = rollbackState;
              setServerState(rollbackState);
            }
            showToast('Network error while saving changes.');
            return false;
          } finally {
            if (seq === saveSeqRef.current) {
              setIsSaving(false);
            }
          }
        });

      saveQueueRef.current = task;
      return task;
    },
    [showToast]
  );

  // Admin auth actions
  const setupAdmin = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          error?: string;
        };
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'Could not complete admin setup.' };
        }
        setAdminToken(data.token);
        setAuth((prev) => ({
          ...prev,
          isAdmin: true,
          needsSetup: false,
          configuredViaEnv: false,
          checking: false,
        }));
        showToast('Admin password configured. Editing unlocked.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach server. Please try again.' };
      }
    },
    [showToast]
  );

  const loginAdmin = useCallback(
    async (password: string): Promise<{ ok: boolean; error?: string; needsSetup?: boolean }> => {
      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ password }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          token?: string;
          error?: string;
          needsSetup?: boolean;
        };
        if (!res.ok || !data.token) {
          if (data.needsSetup) {
            setAuth((prev) => ({ ...prev, needsSetup: true }));
          }
          return {
            ok: false,
            error: data.error || 'Incorrect admin password.',
            needsSetup: Boolean(data.needsSetup),
          };
        }
        setAdminToken(data.token);
        setAuth((prev) => ({ ...prev, isAdmin: true, needsSetup: false }));
        showToast('Signed in as Dashboard Admin.');
        return { ok: true };
      } catch {
        return { ok: false, error: 'Unable to reach server. Please try again.' };
      }
    },
    [showToast]
  );

  const logoutAdmin = useCallback(async () => {
    const token = adminTokenRef.current;
    setAdminToken(null);
    setAuth((prev) => ({ ...prev, isAdmin: false }));
    if (token) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Session already cleared client-side
      }
    }
    showToast('Signed out of Admin mode. Dashboard is now read-only.');
  }, [showToast]);

  // Local workstation display preference updates (available to all ward viewers)
  const setLocalTheme = useCallback((theme: ThemeMode) => {
    setLocalPrefs((prev) => ({ ...prev, theme }));
  }, []);

  const setLocalDensity = useCallback((density: GridDensity) => {
    setLocalPrefs((prev) => ({ ...prev, density }));
  }, []);

  // Local launch history (available to all ward viewers)
  const recordLaunch = useCallback((id: string) => {
    setLocalHistory((prev) => {
      const existing = prev[id];
      return {
        ...prev,
        [id]: {
          lastOpenedAt: Date.now(),
          openCount: (existing?.openCount || 0) + 1,
        },
      };
    });
  }, []);

  // Admin-only mutations
  const addButton = useCallback(
    (input: ButtonInput) => {
      const normalizedUrl = normalizeAppUrl(input.url);
      if (!normalizedUrl) return;

      const prev = serverState;
      const newButton: AppLinkItem = {
        id: generateId('btn'),
        title: input.title.trim(),
        url: normalizedUrl,
        description: input.description.trim(),
        categoryId: input.categoryId,
        icon: input.icon,
        customIconUrl: sanitizeIconImageUrl(input.customIconUrl || ''),
        color: input.color,
        size: input.size,
        pinned: input.pinned,
        hideOnMobile: Boolean(input.hideOnMobile),
        hideOnTablet: Boolean(input.hideOnTablet),
        accessNote: input.accessNote?.trim() || '',
        order: prev.buttons.length,
        openCount: 0,
        createdAt: Date.now(),
      };

      const next: DashboardState = {
        ...prev,
        buttons: [...prev.buttons, newButton],
      };

      void persistAdminChange(next, prev, `Added "${newButton.title}" to dashboard`);
    },
    [serverState, persistAdminChange]
  );

  const updateButton = useCallback(
    (id: string, input: ButtonInput) => {
      const normalizedUrl = normalizeAppUrl(input.url);
      if (!normalizedUrl) return;

      const prev = serverState;
      const next: DashboardState = {
        ...prev,
        buttons: prev.buttons.map((btn) =>
          btn.id === id
            ? {
                ...btn,
                title: input.title.trim(),
                url: normalizedUrl,
                description: input.description.trim(),
                categoryId: input.categoryId,
                icon: input.icon,
                customIconUrl: sanitizeIconImageUrl(input.customIconUrl || ''),
                color: input.color,
                size: input.size,
                pinned: input.pinned,
                hideOnMobile: Boolean(input.hideOnMobile),
                hideOnTablet: Boolean(input.hideOnTablet),
                accessNote: input.accessNote?.trim() || '',
              }
            : btn
        ),
      };

      void persistAdminChange(next, prev, `Saved changes to "${input.title.trim()}"`);
    },
    [serverState, persistAdminChange]
  );

  const deleteButton = useCallback(
    (id: string) => {
      const prev = serverState;
      const target = prev.buttons.find((b) => b.id === id);
      if (!target) return;

      const next: DashboardState = {
        ...prev,
        buttons: prev.buttons
          .filter((b) => b.id !== id)
          .map((b, idx) => ({ ...b, order: idx })),
      };

      void persistAdminChange(next, prev, `Removed "${target.title}"`, () => {
        void persistAdminChange(prev, next, `Restored "${target.title}"`);
      });
    },
    [serverState, persistAdminChange]
  );

  const duplicateButton = useCallback(
    (id: string) => {
      const prev = serverState;
      const source = prev.buttons.find((b) => b.id === id);
      if (!source) return;

      const copy: AppLinkItem = {
        ...source,
        id: generateId('btn'),
        title: `${source.title} (Copy)`,
        openCount: 0,
        lastOpenedAt: undefined,
        createdAt: Date.now(),
      };

      const index = prev.buttons.findIndex((b) => b.id === id);
      const nextButtons = [...prev.buttons];
      nextButtons.splice(index + 1, 0, copy);

      const next: DashboardState = {
        ...prev,
        buttons: nextButtons.map((b, idx) => ({ ...b, order: idx })),
      };

      void persistAdminChange(next, prev, `Duplicated "${source.title}"`);
    },
    [serverState, persistAdminChange]
  );

  const togglePin = useCallback(
    (id: string) => {
      const prev = serverState;
      const next: DashboardState = {
        ...prev,
        buttons: prev.buttons.map((b) => (b.id === id ? { ...b, pinned: !b.pinned } : b)),
      };
      void persistAdminChange(next, prev);
    },
    [serverState, persistAdminChange]
  );

  const toggleButtonDeviceVisibility = useCallback(
    (id: string, target: 'mobile' | 'tablet') => {
      const prev = serverState;
      const item = prev.buttons.find((b) => b.id === id);
      if (!item) return;

      const field = target === 'mobile' ? 'hideOnMobile' : 'hideOnTablet';
      const nextHidden = !Boolean(item[field]);
      const deviceLabel = target === 'mobile' ? 'Mobile' : 'Tablet';

      const next: DashboardState = {
        ...prev,
        buttons: prev.buttons.map((b) =>
          b.id === id ? { ...b, [field]: nextHidden } : b
        ),
      };
      void persistAdminChange(
        next,
        prev,
        nextHidden
          ? `Hidden "${item.title}" on ${deviceLabel} (visible on Desktop)`
          : `Shown "${item.title}" on ${deviceLabel}`
      );
    },
    [serverState, persistAdminChange]
  );

  const reorderButton = useCallback(
    (sourceId: string, targetId: string, targetCategoryId?: string) => {
      if (sourceId === targetId && !targetCategoryId) return;

      const prev = serverState;
      const ordered = [...prev.buttons].sort((a, b) => a.order - b.order);
      const sourceIndex = ordered.findIndex((b) => b.id === sourceId);
      const targetIndex = ordered.findIndex((b) => b.id === targetId);
      if (sourceIndex === -1 || targetIndex === -1) return;

      const [moved] = ordered.splice(sourceIndex, 1);
      const updatedMoved: AppLinkItem = {
        ...moved,
        categoryId: targetCategoryId || ordered[targetIndex]?.categoryId || moved.categoryId,
      };
      ordered.splice(targetIndex, 0, updatedMoved);

      const next: DashboardState = {
        ...prev,
        buttons: ordered.map((b, idx) => ({ ...b, order: idx })),
      };

      void persistAdminChange(next, prev);
    },
    [serverState, persistAdminChange]
  );

  const moveButtonInList = useCallback(
    (id: string, direction: 'prev' | 'next', scopeIds: string[]) => {
      const pos = scopeIds.indexOf(id);
      if (pos === -1) return;
      const swapPos = direction === 'prev' ? pos - 1 : pos + 1;
      if (swapPos < 0 || swapPos >= scopeIds.length) return;
      const neighborId = scopeIds[swapPos];

      const prev = serverState;
      const ordered = [...prev.buttons].sort((a, b) => a.order - b.order);
      const idxA = ordered.findIndex((b) => b.id === id);
      const idxB = ordered.findIndex((b) => b.id === neighborId);
      if (idxA === -1 || idxB === -1) return;

      const temp = ordered[idxA];
      ordered[idxA] = ordered[idxB];
      ordered[idxB] = temp;

      const next: DashboardState = {
        ...prev,
        buttons: ordered.map((b, idx) => ({ ...b, order: idx })),
      };

      void persistAdminChange(next, prev);
    },
    [serverState, persistAdminChange]
  );

  const addCategory = useCallback(
    (name: string, description = ''): AppCategory => {
      const prev = serverState;
      const newCategory: AppCategory = {
        id: generateId('cat'),
        name: name.trim().slice(0, 48),
        description: description.trim().slice(0, 120),
        order: prev.categories.length,
      };
      const next: DashboardState = {
        ...prev,
        categories: [...prev.categories, newCategory],
      };
      void persistAdminChange(next, prev, `Created category "${newCategory.name}"`);
      return newCategory;
    },
    [serverState, persistAdminChange]
  );

  const updateCategory = useCallback(
    (id: string, name: string, description = '') => {
      const prev = serverState;
      const next: DashboardState = {
        ...prev,
        categories: prev.categories.map((c) =>
          c.id === id
            ? {
                ...c,
                name: name.trim().slice(0, 48),
                description: description.trim().slice(0, 120),
              }
            : c
        ),
      };
      void persistAdminChange(next, prev, `Updated category "${name.trim()}"`);
    },
    [serverState, persistAdminChange]
  );

  const moveCategory = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const prev = serverState;
      const ordered = [...prev.categories].sort((a, b) => a.order - b.order);
      const idx = ordered.findIndex((c) => c.id === id);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= ordered.length) return;

      const temp = ordered[idx];
      ordered[idx] = ordered[targetIdx];
      ordered[targetIdx] = temp;

      const next: DashboardState = {
        ...prev,
        categories: ordered.map((c, i) => ({ ...c, order: i })),
      };
      void persistAdminChange(next, prev);
    },
    [serverState, persistAdminChange]
  );

  const deleteCategory = useCallback(
    (id: string, fallbackCategoryId?: string) => {
      const prev = serverState;
      if (prev.categories.length <= 1) {
        showToast('At least one category is required');
        return;
      }
      const target = prev.categories.find((c) => c.id === id);
      if (!target) return;

      const remaining = prev.categories.filter((c) => c.id !== id);
      const reassignTo =
        fallbackCategoryId && remaining.some((c) => c.id === fallbackCategoryId)
          ? fallbackCategoryId
          : remaining[0].id;

      const next: DashboardState = {
        ...prev,
        categories: remaining.map((c, idx) => ({ ...c, order: idx })),
        buttons: prev.buttons.map((b) =>
          b.categoryId === id ? { ...b, categoryId: reassignTo } : b
        ),
      };

      void persistAdminChange(next, prev, `Deleted "${target.name}" and reassigned its apps`);
    },
    [serverState, persistAdminChange, showToast]
  );

  const updateSettings = useCallback(
    (partial: Partial<DashboardSettings>) => {
      // Keep local workstation override in sync if admin updates theme or density
      if (partial.theme) setLocalPrefs((p) => ({ ...p, theme: partial.theme }));
      if (partial.density) setLocalPrefs((p) => ({ ...p, density: partial.density }));

      const prev = serverState;
      const next: DashboardState = {
        ...prev,
        settings: {
          ...prev.settings,
          ...partial,
        },
      };
      void persistAdminChange(next, prev);
    },
    [serverState, persistAdminChange]
  );

  const exportConfigJson = useCallback((): string => {
    return JSON.stringify(serverState, null, 2);
  }, [serverState]);

  const importConfigJson = useCallback(
    (jsonText: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(jsonText);
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.buttons)) {
          return {
            ok: false,
            error: 'File does not contain a valid CCU Ward dashboard configuration.',
          };
        }
        const sanitized = sanitizeDashboardState(parsed);
        const prev = serverState;
        void persistAdminChange(
          sanitized,
          prev,
          `Imported ${sanitized.buttons.length} application buttons`
        );
        return { ok: true };
      } catch {
        return { ok: false, error: 'Could not parse JSON file. Please select a valid backup.' };
      }
    },
    [serverState, persistAdminChange]
  );

  const resetToDefaults = useCallback(() => {
    const prev = serverState;
    const fresh = createDefaultDashboardState();
    void persistAdminChange(fresh, prev, 'Dashboard restored to CCU Ward defaults');
  }, [serverState, persistAdminChange]);

  // Admin-only Telephone Directory mutations
  const updateDirectoryOperators = useCallback(
    (operatorLabel: string, doctorsOperatorLabel: string) => {
      const prev = serverState;
      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          operatorLabel: operatorLabel.trim().slice(0, 120),
          doctorsOperatorLabel: doctorsOperatorLabel.trim().slice(0, 120),
        },
      };
      void persistAdminChange(next, prev, 'Updated hospital operator numbers');
    },
    [serverState, persistAdminChange]
  );

  const addDirectoryDepartment = useCallback(
    (name: string): TelephoneDepartment => {
      const prev = serverState;
      const trimmed = name.trim().slice(0, 80);
      const newDept: TelephoneDepartment = {
        id: generateId('dept'),
        name: trimmed || 'New Department',
        order: prev.telephoneDirectory.departments.length,
        entries: [],
      };
      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: [...prev.telephoneDirectory.departments, newDept],
        },
      };
      void persistAdminChange(next, prev, `Added department "${newDept.name}"`);
      return newDept;
    },
    [serverState, persistAdminChange]
  );

  const updateDirectoryDepartment = useCallback(
    (id: string, name: string) => {
      const trimmed = name.trim().slice(0, 80);
      if (!trimmed) return;
      const prev = serverState;
      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: prev.telephoneDirectory.departments.map((d) =>
            d.id === id ? { ...d, name: trimmed } : d
          ),
        },
      };
      void persistAdminChange(next, prev, `Renamed department to "${trimmed}"`);
    },
    [serverState, persistAdminChange]
  );

  const moveDirectoryDepartment = useCallback(
    (id: string, direction: 'up' | 'down') => {
      const prev = serverState;
      const ordered = [...prev.telephoneDirectory.departments].sort((a, b) => a.order - b.order);
      const idx = ordered.findIndex((d) => d.id === id);
      if (idx === -1) return;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= ordered.length) return;

      const temp = ordered[idx];
      ordered[idx] = ordered[targetIdx];
      ordered[targetIdx] = temp;

      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: ordered.map((d, i) => ({ ...d, order: i })),
        },
      };
      void persistAdminChange(next, prev);
    },
    [serverState, persistAdminChange]
  );

  const deleteDirectoryDepartment = useCallback(
    (id: string) => {
      const prev = serverState;
      const target = prev.telephoneDirectory.departments.find((d) => d.id === id);
      if (!target) return;

      const remaining = prev.telephoneDirectory.departments
        .filter((d) => d.id !== id)
        .map((d, idx) => ({ ...d, order: idx }));

      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: remaining,
        },
      };
      void persistAdminChange(next, prev, `Deleted department "${target.name}"`, () => {
        void persistAdminChange(prev, next, `Restored department "${target.name}"`);
      });
    },
    [serverState, persistAdminChange]
  );

  const addDirectoryEntry = useCallback(
    (departmentId: string, input: TelephoneEntryInput) => {
      const trimmedName = input.name.trim().slice(0, 80);
      if (!trimmedName) return;
      const prev = serverState;
      const targetDept = prev.telephoneDirectory.departments.find((d) => d.id === departmentId);
      if (!targetDept) return;

      const newEntry: TelephoneEntry = {
        id: generateId('tel'),
        name: trimmedName,
        extension: input.extension.trim().slice(0, 100),
        secondary: (input.secondary || '').trim().slice(0, 100),
        order: targetDept.entries.length,
      };

      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: prev.telephoneDirectory.departments.map((d) =>
            d.id === departmentId ? { ...d, entries: [...d.entries, newEntry] } : d
          ),
        },
      };
      void persistAdminChange(
        next,
        prev,
        `Added "${newEntry.name}" to ${targetDept.name}`
      );
    },
    [serverState, persistAdminChange]
  );

  const updateDirectoryEntry = useCallback(
    (
      fromDepartmentId: string,
      entryId: string,
      targetDepartmentId: string,
      input: TelephoneEntryInput
    ) => {
      const trimmedName = input.name.trim().slice(0, 80);
      if (!trimmedName) return;
      const prev = serverState;
      const sourceDept = prev.telephoneDirectory.departments.find((d) => d.id === fromDepartmentId);
      const existingEntry = sourceDept?.entries.find((e) => e.id === entryId);
      if (!sourceDept || !existingEntry) return;

      const updatedFields: Pick<TelephoneEntry, 'name' | 'extension' | 'secondary'> = {
        name: trimmedName,
        extension: input.extension.trim().slice(0, 100),
        secondary: (input.secondary || '').trim().slice(0, 100),
      };

      let nextDepartments: TelephoneDepartment[];
      if (fromDepartmentId === targetDepartmentId) {
        nextDepartments = prev.telephoneDirectory.departments.map((d) =>
          d.id === fromDepartmentId
            ? {
                ...d,
                entries: d.entries.map((e) =>
                  e.id === entryId ? { ...e, ...updatedFields } : e
                ),
              }
            : d
        );
      } else {
        const destExists = prev.telephoneDirectory.departments.some(
          (d) => d.id === targetDepartmentId
        );
        if (!destExists) return;
        nextDepartments = prev.telephoneDirectory.departments.map((d) => {
          if (d.id === fromDepartmentId) {
            return {
              ...d,
              entries: d.entries
                .filter((e) => e.id !== entryId)
                .map((e, idx) => ({ ...e, order: idx })),
            };
          }
          if (d.id === targetDepartmentId) {
            return {
              ...d,
              entries: [
                ...d.entries,
                {
                  ...existingEntry,
                  ...updatedFields,
                  order: d.entries.length,
                },
              ],
            };
          }
          return d;
        });
      }

      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: nextDepartments,
        },
      };
      void persistAdminChange(next, prev, `Saved changes to "${trimmedName}"`);
    },
    [serverState, persistAdminChange]
  );

  const moveDirectoryEntry = useCallback(
    (
      departmentId: string,
      entryId: string,
      direction: 'up' | 'down',
      scopeIds?: string[]
    ) => {
      const prev = serverStateRef.current;
      const dept = prev.telephoneDirectory.departments.find((d) => d.id === departmentId);
      if (!dept) return;

      const ordered = [...dept.entries].sort((a, b) => a.order - b.order);
      let idxA = -1;
      let idxB = -1;

      if (scopeIds && scopeIds.length > 0) {
        const pos = scopeIds.indexOf(entryId);
        if (pos === -1) return;
        const swapPos = direction === 'up' ? pos - 1 : pos + 1;
        if (swapPos < 0 || swapPos >= scopeIds.length) return;
        const neighborId = scopeIds[swapPos];
        idxA = ordered.findIndex((e) => e.id === entryId);
        idxB = ordered.findIndex((e) => e.id === neighborId);
      } else {
        idxA = ordered.findIndex((e) => e.id === entryId);
        if (idxA === -1) return;
        idxB = direction === 'up' ? idxA - 1 : idxA + 1;
      }

      if (idxA === -1 || idxB < 0 || idxB >= ordered.length || idxA === idxB) return;

      const temp = ordered[idxA];
      ordered[idxA] = ordered[idxB];
      ordered[idxB] = temp;

      const reindexed = ordered.map((e, i) => ({ ...e, order: i }));
      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: prev.telephoneDirectory.departments.map((d) =>
            d.id === departmentId ? { ...d, entries: reindexed } : d
          ),
        },
      };
      void persistAdminChange(next, prev);
    },
    [persistAdminChange]
  );

  const reorderDirectoryEntry = useCallback(
    (departmentId: string, sourceEntryId: string, targetEntryId: string) => {
      if (sourceEntryId === targetEntryId) return;
      const prev = serverStateRef.current;
      const dept = prev.telephoneDirectory.departments.find((d) => d.id === departmentId);
      if (!dept) return;

      const ordered = [...dept.entries].sort((a, b) => a.order - b.order);
      const sourceIdx = ordered.findIndex((e) => e.id === sourceEntryId);
      const targetIdx = ordered.findIndex((e) => e.id === targetEntryId);
      if (sourceIdx === -1 || targetIdx === -1) return;

      const [moved] = ordered.splice(sourceIdx, 1);
      ordered.splice(targetIdx, 0, moved);

      const reindexed = ordered.map((e, i) => ({ ...e, order: i }));
      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: prev.telephoneDirectory.departments.map((d) =>
            d.id === departmentId ? { ...d, entries: reindexed } : d
          ),
        },
      };
      void persistAdminChange(next, prev);
    },
    [persistAdminChange]
  );

  const deleteDirectoryEntry = useCallback(
    (departmentId: string, entryId: string) => {
      const prev = serverState;
      const dept = prev.telephoneDirectory.departments.find((d) => d.id === departmentId);
      const target = dept?.entries.find((e) => e.id === entryId);
      if (!dept || !target) return;

      const next: DashboardState = {
        ...prev,
        telephoneDirectory: {
          ...prev.telephoneDirectory,
          departments: prev.telephoneDirectory.departments.map((d) =>
            d.id === departmentId
              ? {
                  ...d,
                  entries: d.entries
                    .filter((e) => e.id !== entryId)
                    .map((e, idx) => ({ ...e, order: idx })),
                }
              : d
          ),
        },
      };
      void persistAdminChange(next, prev, `Deleted "${target.name}"`, () => {
        void persistAdminChange(prev, next, `Restored "${target.name}"`);
      });
    },
    [serverState, persistAdminChange]
  );

  // Admin-only Right-Side Quick Links mutations
  const addQuickLink = useCallback(
    (input: QuickLinkInput) => {
      const normalizedUrl = normalizeAppUrl(input.url);
      const trimmedTitle = input.title.trim().slice(0, 48);
      if (!normalizedUrl || !trimmedTitle) return;

      const prev = serverState;
      const newLink: QuickLinkItem = {
        id: generateId('qlink'),
        title: trimmedTitle,
        url: normalizedUrl,
        icon: input.icon,
        color: input.color,
        customIconUrl: sanitizeIconImageUrl(input.customIconUrl || ''),
        order: prev.quickLinks.length,
      };
      const next: DashboardState = {
        ...prev,
        quickLinks: [...prev.quickLinks, newLink],
      };
      void persistAdminChange(next, prev, `Added quick link "${newLink.title}"`);
    },
    [serverState, persistAdminChange]
  );

  const updateQuickLink = useCallback(
    (id: string, input: QuickLinkInput) => {
      const normalizedUrl = normalizeAppUrl(input.url);
      const trimmedTitle = input.title.trim().slice(0, 48);
      if (!normalizedUrl || !trimmedTitle) return;

      const prev = serverState;
      const next: DashboardState = {
        ...prev,
        quickLinks: prev.quickLinks.map((q) =>
          q.id === id
            ? {
                ...q,
                title: trimmedTitle,
                url: normalizedUrl,
                icon: input.icon,
                color: input.color,
                customIconUrl: sanitizeIconImageUrl(input.customIconUrl || ''),
              }
            : q
        ),
      };
      void persistAdminChange(next, prev, `Updated quick link "${trimmedTitle}"`);
    },
    [serverState, persistAdminChange]
  );

  const moveQuickLink = useCallback(
    (id: string, direction: 'prev' | 'next') => {
      const prev = serverState;
      const ordered = [...prev.quickLinks].sort((a, b) => a.order - b.order);
      const idx = ordered.findIndex((q) => q.id === id);
      if (idx === -1) return;
      const targetIdx = direction === 'prev' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= ordered.length) return;

      const temp = ordered[idx];
      ordered[idx] = ordered[targetIdx];
      ordered[targetIdx] = temp;

      const next: DashboardState = {
        ...prev,
        quickLinks: ordered.map((q, i) => ({ ...q, order: i })),
      };
      void persistAdminChange(next, prev);
    },
    [serverState, persistAdminChange]
  );

  const deleteQuickLink = useCallback(
    (id: string) => {
      const prev = serverState;
      const target = prev.quickLinks.find((q) => q.id === id);
      if (!target) return;

      const next: DashboardState = {
        ...prev,
        quickLinks: prev.quickLinks
          .filter((q) => q.id !== id)
          .map((q, idx) => ({ ...q, order: idx })),
      };
      void persistAdminChange(next, prev, `Removed quick link "${target.title}"`, () => {
        void persistAdminChange(prev, next, `Restored quick link "${target.title}"`);
      });
    },
    [serverState, persistAdminChange]
  );

  return {
    state,
    auth,
    loading,
    loadError,
    isSaving,
    toast,
    dismissToast,
    showToast,
    retryLoad: fetchInitialData,
    setupAdmin,
    loginAdmin,
    logoutAdmin,
    setLocalTheme,
    setLocalDensity,
    addButton,
    updateButton,
    deleteButton,
    duplicateButton,
    togglePin,
    toggleButtonDeviceVisibility,
    recordLaunch,
    reorderButton,
    moveButtonInList,
    addCategory,
    updateCategory,
    moveCategory,
    deleteCategory,
    updateSettings,
    exportConfigJson,
    importConfigJson,
    resetToDefaults,
    updateDirectoryOperators,
    addDirectoryDepartment,
    updateDirectoryDepartment,
    moveDirectoryDepartment,
    deleteDirectoryDepartment,
    addDirectoryEntry,
    updateDirectoryEntry,
    moveDirectoryEntry,
    reorderDirectoryEntry,
    deleteDirectoryEntry,
    addQuickLink,
    updateQuickLink,
    moveQuickLink,
    deleteQuickLink,
  };
}
