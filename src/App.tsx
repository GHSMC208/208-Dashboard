import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FolderPlus,
  Lock,
  LogOut,
  Menu,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AppButtonCard } from './components/AppButtonCard';
import { ButtonEditorModal } from './components/ButtonEditorModal';
import { CategoryModal } from './components/CategoryModal';
import { FullFrameCardiacVideo } from './components/FullFrameCardiacVideo';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { QuickLinkModal } from './components/QuickLinkModal';
import { QuickLinksPanel } from './components/QuickLinksPanel';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { TelephoneDepartmentModal } from './components/TelephoneDepartmentModal';
import { TelephoneDirectoryView } from './components/TelephoneDirectoryView';
import { TelephoneEntryModal } from './components/TelephoneEntryModal';
import {
  useDashboardStore,
  type ButtonInput,
  type QuickLinkInput,
  type TelephoneEntryInput,
} from './hooks/useDashboardStore';
import type {
  ActiveView,
  AppCategory,
  AppLinkItem,
  QuickLinkItem,
  TelephoneDepartment,
  TelephoneEntry,
} from './types/dashboard';
import { isButtonHiddenOnDevice, useDeviceCategory } from './utils/device';

const APP_DISPLAY_TITLE = '208 CCU Nursing Dashboard';
const HOSPITAL_LOGO_SRC = '/assets/aistudio/Gemini_Generated_Image2_fb13f958.jpeg';

export default function App() {
  const {
    state,
    auth,
    loading,
    loadError,
    isSaving,
    toast,
    dismissToast,
    showToast,
    retryLoad,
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
  } = useDashboardStore();

  const isAdmin = auth.isAdmin;
  const deviceCategory = useDeviceCategory();

  const [activeView, setActiveView] = useState<ActiveView>({ type: 'all' });
  const [searchQuery, setSearchQuery] = useState('');
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [videoMuted, setVideoMuted] = useState(true);

  // Modal states
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [buttonModalOpen, setButtonModalOpen] = useState(false);
  const [editingButton, setEditingButton] = useState<AppLinkItem | null>(null);
  const [buttonModalDefaultCat, setButtonModalDefaultCat] = useState<string | undefined>(undefined);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AppCategory | null>(null);

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Telephone Directory Admin modal states
  const [telEntryModalOpen, setTelEntryModalOpen] = useState(false);
  const [editingTelEntry, setEditingTelEntry] = useState<{
    departmentId: string;
    entry: TelephoneEntry;
  } | null>(null);
  const [telEntryDefaultDeptId, setTelEntryDefaultDeptId] = useState<string | undefined>(undefined);
  const [telDeptModalOpen, setTelDeptModalOpen] = useState(false);
  const [editingTelDept, setEditingTelDept] = useState<TelephoneDepartment | null>(null);

  // Quick Links Admin modal state
  const [quickLinkModalOpen, setQuickLinkModalOpen] = useState(false);
  const [editingQuickLink, setEditingQuickLink] = useState<QuickLinkItem | null>(null);

  // Drag and drop state
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  // Exit editing mode & close admin modals automatically if admin signs out or session expires
  useEffect(() => {
    if (!isAdmin) {
      setIsCustomizing(false);
      setButtonModalOpen(false);
      setCategoryModalOpen(false);
      setSettingsModalOpen(false);
      setTelEntryModalOpen(false);
      setTelDeptModalOpen(false);
      setQuickLinkModalOpen(false);
    }
  }, [isAdmin]);

  // Press "/" to quickly search clinical applications
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA' &&
        document.activeElement?.tagName !== 'SELECT'
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // If the currently viewed category was deleted, return to All Applications
  useEffect(() => {
    if (
      activeView.type === 'category' &&
      !state.categories.some((c) => c.id === activeView.categoryId)
    ) {
      setActiveView({ type: 'all' });
    }
  }, [activeView, state.categories]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, AppCategory>();
    for (const c of state.categories) {
      map.set(c.id, c);
    }
    return map;
  }, [state.categories]);

  const orderedButtons = useMemo(
    () => [...state.buttons].sort((a, b) => a.order - b.order),
    [state.buttons]
  );

  const hiddenOnCurrentDeviceCount = useMemo(
    () => orderedButtons.filter((b) => isButtonHiddenOnDevice(b, deviceCategory)).length,
    [orderedButtons, deviceCategory]
  );

  const visibleButtons = useMemo(() => {
    if (isAdmin && isCustomizing) return orderedButtons;
    return orderedButtons.filter((b) => !isButtonHiddenOnDevice(b, deviceCategory));
  }, [orderedButtons, isAdmin, isCustomizing, deviceCategory]);

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const matchingButtons = useMemo(() => {
    if (!normalizedSearch) return visibleButtons;
    return visibleButtons.filter((b) => {
      const catName = categoryMap.get(b.categoryId)?.name || '';
      return (
        b.title.toLowerCase().includes(normalizedSearch) ||
        b.description.toLowerCase().includes(normalizedSearch) ||
        b.url.toLowerCase().includes(normalizedSearch) ||
        (b.accessNote || '').toLowerCase().includes(normalizedSearch) ||
        catName.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [visibleButtons, normalizedSearch, categoryMap]);

  const pinnedButtons = useMemo(
    () => matchingButtons.filter((b) => b.pinned),
    [matchingButtons]
  );

  const recentButtons = useMemo(
    () =>
      matchingButtons
        .filter((b) => Boolean(b.lastOpenedAt))
        .sort((a, b) => (b.lastOpenedAt || 0) - (a.lastOpenedAt || 0)),
    [matchingButtons]
  );

  const openAddButtonModal = (categoryId?: string) => {
    if (!isAdmin) return;
    setEditingButton(null);
    setButtonModalDefaultCat(
      categoryId || (activeView.type === 'category' ? activeView.categoryId : state.categories[0]?.id)
    );
    setButtonModalOpen(true);
  };

  const openEditButtonModal = (item: AppLinkItem) => {
    if (!isAdmin) return;
    setEditingButton(item);
    setButtonModalDefaultCat(item.categoryId);
    setButtonModalOpen(true);
  };

  const handleSaveButton = (input: ButtonInput, editingId?: string) => {
    if (!isAdmin) return;
    if (editingId) {
      updateButton(editingId, input);
    } else {
      addButton(input);
    }
  };

  const openNewCategoryModal = () => {
    if (!isAdmin) return;
    setEditingCategory(null);
    setCategoryModalOpen(true);
  };

  const openEditCategoryModal = (cat: AppCategory) => {
    if (!isAdmin) return;
    setEditingCategory(cat);
    setCategoryModalOpen(true);
  };

  const handleSaveCategory = (name: string, description: string, editingId?: string) => {
    if (!isAdmin) return;
    if (editingId) {
      updateCategory(editingId, name, description);
    } else {
      addCategory(name, description);
    }
  };

  const handleCopyUrl = (url: string, title: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => showToast(`Copied link for "${title}"`))
        .catch(() => showToast('Could not copy link automatically'));
    } else {
      showToast('Clipboard access unavailable in this browser');
    }
  };

  const handleCopyTelephoneNumber = (value: string, label: string) => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(value)
        .then(() => showToast(`Copied ${value} (${label})`))
        .catch(() => showToast('Could not copy number automatically'));
    } else {
      showToast('Clipboard access unavailable in this browser');
    }
  };

  // Telephone Directory Admin modal handlers
  const openAddTelEntryModal = (departmentId?: string) => {
    if (!isAdmin) return;
    setEditingTelEntry(null);
    setTelEntryDefaultDeptId(departmentId || state.telephoneDirectory.departments[0]?.id);
    setTelEntryModalOpen(true);
  };

  const openEditTelEntryModal = (departmentId: string, entry: TelephoneEntry) => {
    if (!isAdmin) return;
    setEditingTelEntry({ departmentId, entry });
    setTelEntryDefaultDeptId(departmentId);
    setTelEntryModalOpen(true);
  };

  const handleSaveTelEntry = (
    departmentId: string,
    input: TelephoneEntryInput,
    editing?: { fromDepartmentId: string; entryId: string }
  ) => {
    if (!isAdmin) return;
    if (editing) {
      updateDirectoryEntry(editing.fromDepartmentId, editing.entryId, departmentId, input);
    } else {
      addDirectoryEntry(departmentId, input);
    }
  };

  const openAddTelDeptModal = () => {
    if (!isAdmin) return;
    setEditingTelDept(null);
    setTelDeptModalOpen(true);
  };

  const openEditTelDeptModal = (dept: TelephoneDepartment) => {
    if (!isAdmin) return;
    setEditingTelDept(dept);
    setTelDeptModalOpen(true);
  };

  const handleSaveTelDept = (name: string, editingId?: string) => {
    if (!isAdmin) return;
    if (editingId) {
      updateDirectoryDepartment(editingId, name);
    } else {
      addDirectoryDepartment(name);
    }
  };

  // Quick Links Admin modal handlers
  const openAddQuickLinkModal = () => {
    if (!isAdmin) return;
    setEditingQuickLink(null);
    setQuickLinkModalOpen(true);
  };

  const openEditQuickLinkModal = (item: QuickLinkItem) => {
    if (!isAdmin) return;
    setEditingQuickLink(item);
    setQuickLinkModalOpen(true);
  };

  const handleSaveQuickLink = (input: QuickLinkInput, editingId?: string) => {
    if (!isAdmin) return;
    if (editingId) {
      updateQuickLink(editingId, input);
    } else {
      addQuickLink(input);
    }
  };

  const directoryEntryCount = useMemo(
    () =>
      state.telephoneDirectory.departments.reduce(
        (sum, dept) => sum + dept.entries.length,
        0
      ),
    [state.telephoneDirectory.departments]
  );

  const handleToggleTheme = () => {
    const isDark = document.documentElement.classList.contains('dark');
    setLocalTheme(isDark ? 'light' : 'dark');
  };

  const handleDropOnCard = (targetId: string, targetCategoryId?: string) => {
    if (isAdmin && draggingId && draggingId !== targetId) {
      reorderButton(draggingId, targetId, targetCategoryId);
    }
    setDraggingId(null);
    setDragOverId(null);
  };

  const activeViewLabel = useMemo(() => {
    if (activeView.type === 'all') return 'All Applications';
    if (activeView.type === 'pinned') return 'Pinned Quick Access';
    if (activeView.type === 'recent') return 'Recently Opened';
    if (activeView.type === 'directory') return 'Telephone Directory';
    return categoryMap.get(activeView.categoryId)?.name || 'Category';
  }, [activeView, categoryMap]);

  const activeCategoryObj =
    activeView.type === 'category' ? categoryMap.get(activeView.categoryId) : undefined;

  const gridColsClass =
    state.settings.density === 'compact'
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3'
      : state.settings.density === 'touch'
        ? 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4'
        : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3.5';

  const renderButtonGrid = (
    items: AppLinkItem[],
    options?: { showCategoryMeta?: boolean; sectionCategoryId?: string }
  ) => {
    const scopeIds = items.map((i) => i.id);
    return (
      <div className={`grid ${gridColsClass}`}>
        {items.map((item, idx) => (
          <AppButtonCard
            key={item.id}
            item={item}
            categoryName={
              options?.showCategoryMeta ? categoryMap.get(item.categoryId)?.name : undefined
            }
            density={state.settings.density}
            showUrls={isAdmin && state.settings.showUrls}
            openInNewTab={state.settings.openInNewTab}
            isAdmin={isAdmin}
            isCustomizing={isAdmin && isCustomizing}
            hiddenOnCurrentDevice={isButtonHiddenOnDevice(item, deviceCategory)}
            canMovePrev={idx > 0}
            canMoveNext={idx < items.length - 1}
            isDragging={draggingId === item.id}
            isDragOver={dragOverId === item.id && draggingId !== item.id}
            onLaunch={recordLaunch}
            onEdit={openEditButtonModal}
            onDelete={deleteButton}
            onDuplicate={duplicateButton}
            onTogglePin={togglePin}
            onToggleDeviceVisibility={toggleButtonDeviceVisibility}
            onMovePrev={() => moveButtonInList(item.id, 'prev', scopeIds)}
            onMoveNext={() => moveButtonInList(item.id, 'next', scopeIds)}
            onCopyUrl={handleCopyUrl}
            onDragStart={(id) => setDraggingId(id)}
            onDragOver={(_e, id) => {
              if (dragOverId !== id) setDragOverId(id);
            }}
            onDrop={(targetId) => handleDropOnCard(targetId, options?.sectionCategoryId)}
            onDragEnd={() => {
              setDraggingId(null);
              setDragOverId(null);
            }}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-transparent text-slate-900 dark:text-slate-100">
      {/* Full-Frame Animated Cardiac Monitor Background Video */}
      <FullFrameCardiacVideo isPlaying={videoPlaying} isMuted={videoMuted} />

      {/* Full-Width Sticky Clinical Header */}
      <div className="sticky top-0 z-40 shadow-lg shadow-slate-950/35">
        <header className="px-3 sm:px-6 lg:px-8 py-2 md:py-0 h-28 sm:h-[120px] md:h-20 bg-gradient-to-r from-slate-950/90 via-sky-950/85 to-teal-950/90 backdrop-blur-md border-b border-white/15 grid grid-cols-[1fr_auto] md:grid-cols-[1fr_auto_1fr] items-center gap-x-2 gap-y-1.5 md:gap-3">
          {/* Left Zone: Mobile Menu Toggle + Prominent Hospital Logo + Video Controls */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 order-1">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen((open) => !open)}
              aria-expanded={mobileSidebarOpen}
              aria-label={mobileSidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className={`lg:hidden w-11 h-11 -ml-1 inline-flex items-center justify-center rounded-xl border text-white transition-colors shrink-0 ${
                mobileSidebarOpen
                  ? 'bg-sky-500/35 border-sky-300/60 hover:bg-sky-500/45'
                  : 'bg-white/10 hover:bg-white/20 border-white/15'
              }`}
            >
              {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => setActiveView({ type: 'all' })}
              aria-label="Government Hospitals — return to all applications"
              className="rounded-xl bg-[#053343] p-0.5 shadow-md ring-1 ring-amber-300/45 hover:ring-amber-300/80 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 overflow-hidden"
            >
              <img
                src={HOSPITAL_LOGO_SRC}
                alt="Government Hospitals"
                className="h-12 w-12 sm:h-14 sm:w-14 md:h-16 md:w-16 object-cover rounded-[10px] block"
              />
            </button>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setVideoPlaying((p) => !p)}
                aria-label={videoPlaying ? 'Pause background video' : 'Play background video'}
                title={videoPlaying ? 'Pause background video' : 'Play background video'}
                className="w-9 h-9 md:w-8 md:h-8 inline-flex items-center justify-center rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-sky-100 hover:text-white transition-colors shrink-0"
              >
                {videoPlaying ? <Pause className="w-4 h-4 md:w-3.5 md:h-3.5" /> : <Play className="w-4 h-4 md:w-3.5 md:h-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setVideoMuted((m) => !m)}
                aria-label={videoMuted ? 'Unmute background video' : 'Mute background video'}
                title={videoMuted ? 'Unmute background video' : 'Mute background video'}
                className="w-9 h-9 md:w-8 md:h-8 inline-flex items-center justify-center rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-sky-100 hover:text-white transition-colors shrink-0"
              >
                {videoMuted ? (
                  <VolumeX className="w-4 h-4 md:w-3.5 md:h-3.5" />
                ) : (
                  <Volume2 className="w-4 h-4 md:w-3.5 md:h-3.5" />
                )}
              </button>
            </div>
          </div>

          {/* Center Zone: ALWAYS Large Centered Application Title (Full-width centered row on mobile, center column on md+) */}
          <div className="col-span-2 md:col-span-1 order-3 md:order-2 text-center px-1 min-w-0 pt-0.5 md:pt-0 border-t border-white/10 md:border-t-0">
            <button
              type="button"
              onClick={() => setActiveView({ type: 'all' })}
              className="font-display text-xl sm:text-2xl lg:text-[30px] font-bold tracking-tight text-white drop-shadow-sm hover:text-sky-100 transition-colors leading-tight whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 rounded-md px-1 py-0.5"
            >
              {APP_DISPLAY_TITLE}
            </button>
          </div>

          {/* Right Zone: Mobile/PWA Install + Admin Sign-In or Admin Editing Controls */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0 order-2 md:order-3">
            <div className={isAdmin ? 'hidden md:block' : 'block'}>
              <PWAInstallButton variant="header" />
            </div>
            {isAdmin ? (
              <>
                {isSaving && (
                  <span className="hidden xl:inline text-xs text-sky-200 mr-1 whitespace-nowrap">
                    Saving…
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setIsCustomizing((v) => !v)}
                  aria-pressed={isCustomizing}
                  aria-label={isCustomizing ? 'Finish customizing' : 'Customize layout'}
                  className={`min-h-[40px] md:min-h-[38px] px-2.5 sm:px-3 rounded-lg text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    isCustomizing
                      ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                      : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                  }`}
                >
                  {isCustomizing ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span className="hidden sm:inline">Done</span>
                    </>
                  ) : (
                    <>
                      <SlidersHorizontal className="w-4 h-4" />
                      <span className="hidden md:inline">Customize</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openAddButtonModal()}
                  aria-label="Add application"
                  className="min-h-[40px] md:min-h-[38px] px-3 sm:px-3.5 rounded-lg text-xs sm:text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add App</span>
                </button>

                <button
                  type="button"
                  onClick={() => void logoutAdmin()}
                  title="Sign out of Admin mode"
                  aria-label="Sign out of Admin mode"
                  className="min-h-[40px] md:min-h-[38px] px-2.5 rounded-lg bg-white/12 hover:bg-white/20 border border-white/20 text-xs font-medium text-sky-100 hover:text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden xl:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAdminModalOpen(true)}
                className="min-h-[40px] md:min-h-[38px] px-3 sm:px-3.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/25 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-sky-200" />
                <span className="hidden sm:inline">
                  {auth.needsSetup ? 'Admin Setup' : 'Admin Sign In'}
                </span>
                <span className="sm:hidden">Admin</span>
              </button>
            )}
          </div>
        </header>
      </div>

      {/* Workspace Body: Sidebar + Main Content */}
      <div className="relative flex-1 flex min-w-0">
        <Sidebar
          settings={state.settings}
          categories={state.categories}
          buttons={visibleButtons}
          directoryCount={directoryEntryCount}
          activeView={activeView}
          isAdmin={isAdmin}
          isCustomizing={isAdmin && isCustomizing}
          mobileOpen={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
          onSelectView={setActiveView}
          onAddCategory={openNewCategoryModal}
          onEditCategory={openEditCategoryModal}
          onMoveCategory={moveCategory}
          onOpenSettings={() => {
            if (isAdmin) setSettingsModalOpen(true);
          }}
          onToggleTheme={handleToggleTheme}
        />

        {/* Main Scroll Viewport */}
        <main className="relative z-10 flex-1 flex flex-col w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-7 gap-7 min-w-0">
          {/* Admin Customize Mode Banner */}
          {isAdmin && isCustomizing && (
            <div className="rounded-xl border border-sky-400/40 bg-slate-950/75 backdrop-blur-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-lg">
              <div className="text-sm text-white">
                <span className="font-semibold text-amber-300">Admin layout editor active.</span>{' '}
                <span className="text-sky-100/90">
                  Drag buttons to reorder, use arrow controls to reposition, or edit links and colors. Changes publish to all ward workstations.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openNewCategoryModal}
                  className="min-h-[36px] px-3 rounded-lg border border-sky-400/40 bg-sky-500/20 hover:bg-sky-500/30 text-xs font-medium text-white inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>New Category</span>
                </button>
              </div>
            </div>
          )}

          {/* Admin Notice when viewing on Mobile/Tablet while some apps are hidden for this device */}
          {isAdmin &&
            !isCustomizing &&
            activeView.type !== 'directory' &&
            hiddenOnCurrentDeviceCount > 0 && (
              <div className="rounded-xl border border-amber-300/35 bg-slate-950/70 backdrop-blur-md px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-md">
                <span className="text-xs sm:text-sm text-amber-100">
                  <strong className="font-semibold text-amber-300 font-mono tabular-nums">
                    {hiddenOnCurrentDeviceCount}
                  </strong>{' '}
                  application{hiddenOnCurrentDeviceCount === 1 ? ' is' : 's are'} hidden on{' '}
                  {deviceCategory === 'mobile' ? 'Mobile' : 'Tablet'} (always visible on Desktop).
                </span>
                <button
                  type="button"
                  onClick={() => setIsCustomizing(true)}
                  className="min-h-[34px] px-3 rounded-lg border border-amber-300/40 bg-amber-500/20 hover:bg-amber-500/30 text-xs font-semibold text-amber-100 inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Show in Edit Layout</span>
                </button>
              </div>
            )}

          {/* Load Error Banner */}
          {loadError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-400/40 bg-rose-950/80 backdrop-blur-md px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <span className="text-sm text-rose-100">{loadError}</span>
              <button
                type="button"
                onClick={() => void retryLoad()}
                className="min-h-[36px] px-3.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-medium text-white inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Workspace Toolbar: Section Heading + Search + Local Workstation Density Switcher */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-[26px] font-bold tracking-tight text-white drop-shadow-[0_1px_6px_rgba(2,6,23,0.85)] [text-wrap:balance]">
                {activeViewLabel}
              </h1>
              <p className="mt-1 text-sm text-sky-100/90 drop-shadow-[0_1px_4px_rgba(2,6,23,0.8)]">
                {activeView.type === 'directory'
                  ? `${directoryEntryCount} contact${directoryEntryCount === 1 ? '' : 's'} across ${state.telephoneDirectory.departments.length} hospital department${state.telephoneDirectory.departments.length === 1 ? '' : 's'}.`
                  : activeCategoryObj?.description
                    ? activeCategoryObj.description
                    : activeView.type === 'pinned'
                      ? 'High-priority clinical tools pinned for immediate one-click access.'
                      : activeView.type === 'recent'
                        ? 'Applications launched most recently from this workstation.'
                        : `${visibleButtons.length} linked application${visibleButtons.length === 1 ? '' : 's'} across ${state.categories.length} ward categor${state.categories.length === 1 ? 'y' : 'ies'}.`}
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
              {/* Live Search */}
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-emerald-300/90 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    activeView.type === 'directory'
                      ? 'Search extensions, departments...'
                      : 'Search ward applications...'
                  }
                  aria-label={
                    activeView.type === 'directory'
                      ? 'Search Telephone Directory'
                      : 'Search CCU Ward applications'
                  }
                  className="w-full min-h-[44px] sm:min-h-[40px] pl-10 pr-9 text-base sm:text-sm rounded-lg border border-white/25 bg-slate-950/68 backdrop-blur-md text-white placeholder:text-sky-200/75 focus:outline-none focus:ring-2 focus:ring-emerald-400/70 shadow-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 inline-flex items-center justify-center rounded text-sky-200 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Local Workstation Density Segmented Control (for Application Grid views) */}
              {activeView.type !== 'directory' && (
                <div
                  role="group"
                  aria-label="Button size density"
                  className="flex w-full sm:w-auto items-center gap-0.5 p-1 rounded-lg bg-slate-950/68 backdrop-blur-md border border-white/25"
                >
                  {(
                    [
                      { id: 'compact', label: 'Compact' },
                      { id: 'comfortable', label: 'Standard' },
                      { id: 'touch', label: 'Touch' },
                    ] as const
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => setLocalDensity(d.id)}
                      className={`flex-1 sm:flex-initial min-h-[36px] sm:min-h-[32px] px-3 sm:px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        state.settings.density === d.id
                          ? 'bg-sky-500 text-white shadow-xs'
                          : 'text-sky-100/85 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Loading Skeleton */}
          {loading ? (
            <div className={`grid ${gridColsClass}`} aria-label="Loading applications">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-32 rounded-xl border border-white/15 bg-slate-950/55 backdrop-blur-md p-4 flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-white/10 shrink-0" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-4 w-2/3 rounded bg-white/10" />
                      <div className="h-3 w-full rounded bg-white/10" />
                    </div>
                  </div>
                  <div className="h-3 w-1/2 rounded bg-white/10" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Main Application Views */}
              {activeView.type === 'all' && (
                <div className="flex-1 flex flex-col gap-10">
                  {/* Pinned Quick Access Strip */}
                  {!normalizedSearch && pinnedButtons.length > 0 && (
                    <section aria-labelledby="pinned-heading" className="space-y-3.5">
                      <div className="flex items-baseline justify-between gap-4 pb-2 border-b border-amber-300/35">
                        <div className="flex items-baseline gap-2.5">
                          <h2
                            id="pinned-heading"
                            className="font-display text-base font-semibold text-white drop-shadow-[0_1px_4px_rgba(2,6,23,0.8)]"
                          >
                            Pinned Quick Access
                          </h2>
                          <span className="text-xs font-mono tabular-nums text-amber-300">
                            {pinnedButtons.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveView({ type: 'pinned' })}
                          className="text-xs font-semibold text-amber-300 hover:text-amber-200 whitespace-nowrap"
                        >
                          View pinned only
                        </button>
                      </div>
                      {renderButtonGrid(pinnedButtons, { showCategoryMeta: true })}
                    </section>
                  )}

                  {/* Empty Dashboard State anchored cleanly near bottom so full-frame ECG monitor stays unobstructed */}
                  {!normalizedSearch && state.buttons.length === 0 && (
                    <div className="mt-auto rounded-2xl border border-white/20 bg-slate-950/68 backdrop-blur-md px-6 py-5 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="rounded-xl bg-[#053343] p-0.5 shadow-sm ring-1 ring-amber-300/45 shrink-0 overflow-hidden">
                          <img
                            src={HOSPITAL_LOGO_SRC}
                            alt="Government Hospitals"
                            className="h-16 w-16 sm:h-18 sm:w-18 object-cover rounded-[10px] block"
                          />
                        </div>
                        <div className="min-w-0">
                          <h2 className="font-display text-base sm:text-lg font-bold text-white">
                            Welcome to {APP_DISPLAY_TITLE}
                          </h2>
                          <p className="text-xs sm:text-sm text-sky-100/85 mt-0.5 max-w-2xl">
                            {isAdmin
                              ? 'Add your first linked ward application button (EHR, Telemetry, PACS, Dosing Calculators, or Protocols) so CCU nurses can open them in one click.'
                              : 'No clinical application links have been published yet. A dashboard administrator can sign in to add ward links.'}
                          </p>
                        </div>
                      </div>
                      <div className="shrink-0">
                        {isAdmin ? (
                          <button
                            type="button"
                            onClick={() => openAddButtonModal()}
                            className="min-h-[42px] px-5 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-sm font-semibold text-slate-950 inline-flex items-center gap-2 shadow-sm whitespace-nowrap"
                          >
                            <Plus className="w-4 h-4" />
                            <span>Add First Application</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setAdminModalOpen(true)}
                            className="min-h-[42px] px-5 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-sm font-semibold text-white inline-flex items-center gap-2 shadow-sm whitespace-nowrap"
                          >
                            <Lock className="w-4 h-4" />
                            <span>{auth.needsSetup ? 'Set Up Admin Access' : 'Admin Sign In'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* All existing apps are restricted to Desktop on this Mobile/Tablet device */}
                  {!normalizedSearch &&
                    state.buttons.length > 0 &&
                    visibleButtons.length === 0 && (
                      <div className="mt-auto rounded-2xl border border-white/20 bg-slate-950/68 backdrop-blur-md px-6 py-6 text-center space-y-2.5 shadow-xl">
                        <p className="text-base font-semibold text-white">
                          No applications configured for{' '}
                          {deviceCategory === 'mobile' ? 'mobile' : 'tablet'} view
                        </p>
                        <p className="text-sm text-sky-100/80 max-w-lg mx-auto">
                          {hiddenOnCurrentDeviceCount} desktop-only application
                          {hiddenOnCurrentDeviceCount === 1 ? ' is' : 's are'} available on ward
                          desktop workstations.
                        </p>
                        {isAdmin && (
                          <div className="pt-1">
                            <button
                              type="button"
                              onClick={() => setIsCustomizing(true)}
                              className="min-h-[40px] px-4 rounded-lg bg-sky-500 hover:bg-sky-400 text-sm font-semibold text-white inline-flex items-center gap-2 whitespace-nowrap"
                            >
                              <SlidersHorizontal className="w-4 h-4" />
                              <span>Manage Device Visibility</span>
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                  {/* Grouped Category Sections */}
                  {visibleButtons.length > 0 &&
                    state.categories.map((cat) => {
                      const catButtons = matchingButtons.filter((b) => b.categoryId === cat.id);
                      if (normalizedSearch && catButtons.length === 0) return null;
                      if (!isAdmin && catButtons.length === 0) return null;

                      return (
                        <section
                          key={cat.id}
                          aria-labelledby={`cat-heading-${cat.id}`}
                          className="space-y-3.5"
                        >
                          <div className="flex items-baseline justify-between gap-4 pb-2 border-b border-white/20">
                            <div className="min-w-0">
                              <div className="flex items-baseline gap-2.5">
                                <h2
                                  id={`cat-heading-${cat.id}`}
                                  className="font-display text-base font-semibold text-white drop-shadow-[0_1px_4px_rgba(2,6,23,0.8)] truncate"
                                >
                                  {cat.name}
                                </h2>
                                <span className="text-xs font-mono tabular-nums text-emerald-300 shrink-0">
                                  {catButtons.length}
                                </span>
                              </div>
                              {cat.description && (
                                <p className="text-xs text-sky-100/80 mt-0.5 drop-shadow-[0_1px_3px_rgba(2,6,23,0.8)]">
                                  {cat.description}
                                </p>
                              )}
                            </div>

                            {isAdmin && (
                              <button
                                type="button"
                                onClick={() => openAddButtonModal(cat.id)}
                                className="text-xs font-semibold text-sky-200 hover:text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add here</span>
                              </button>
                            )}
                          </div>

                          {catButtons.length > 0 ? (
                            renderButtonGrid(catButtons, { sectionCategoryId: cat.id })
                          ) : (
                            <div className="rounded-xl border border-dashed border-white/25 bg-slate-950/55 backdrop-blur-md px-5 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <p className="text-sm text-sky-100/85">
                                No linked applications in {cat.name} yet.
                              </p>
                              <button
                                type="button"
                                onClick={() => openAddButtonModal(cat.id)}
                                className="min-h-[38px] px-3.5 rounded-lg border border-white/25 bg-white/10 hover:bg-white/20 text-xs font-medium text-white inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>Add Button to {cat.name}</span>
                              </button>
                            </div>
                          )}
                        </section>
                      );
                    })}

                  {/* Search produced zero results */}
                  {normalizedSearch && matchingButtons.length === 0 && (
                    <div className="mt-auto rounded-2xl border border-white/20 bg-slate-950/68 backdrop-blur-md px-6 py-8 text-center space-y-3">
                      <p className="text-base font-semibold text-white">
                        No applications matched "{searchQuery}"
                      </p>
                      <p className="text-sm text-sky-100/80">
                        {isAdmin
                          ? 'Try a different keyword, clear your search, or add a new linked button.'
                          : 'Try a different keyword or clear your search to view all ward applications.'}
                      </p>
                      <div className="pt-2 flex items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="min-h-[40px] px-4 rounded-lg border border-white/25 text-sm font-medium text-white hover:bg-white/10"
                        >
                          Clear Search
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openAddButtonModal()}
                            className="min-h-[40px] px-4 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-sm font-semibold text-slate-950"
                          >
                            Add Application
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Pinned Only View */}
              {activeView.type === 'pinned' && (
                <section className="flex-1 flex flex-col">
                  {pinnedButtons.length > 0 ? (
                    renderButtonGrid(pinnedButtons, { showCategoryMeta: true })
                  ) : (
                    <div className="mt-auto rounded-2xl border border-white/20 bg-slate-950/68 backdrop-blur-md px-6 py-8 text-center space-y-3">
                      <p className="text-base font-semibold text-white">
                        {normalizedSearch
                          ? `No pinned buttons match "${searchQuery}"`
                          : 'No pinned applications yet'}
                      </p>
                      <p className="text-sm text-sky-100/80 max-w-md mx-auto">
                        High-frequency CCU tools pinned by the dashboard admin appear here for quick access.
                      </p>
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveView({ type: 'all' })}
                          className="min-h-[40px] px-4 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-sm font-medium text-white"
                        >
                          Browse All Applications
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Recently Opened View */}
              {activeView.type === 'recent' && (
                <section className="flex-1 flex flex-col">
                  {recentButtons.length > 0 ? (
                    renderButtonGrid(recentButtons, { showCategoryMeta: true })
                  ) : (
                    <div className="mt-auto rounded-2xl border border-white/20 bg-slate-950/68 backdrop-blur-md px-6 py-8 text-center space-y-3">
                      <p className="text-base font-semibold text-white">
                        No applications opened yet
                      </p>
                      <p className="text-sm text-sky-100/80 max-w-md mx-auto">
                        Whenever you open an application from this workstation, it will appear here in chronological order for fast re-entry.
                      </p>
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveView({ type: 'all' })}
                          className="min-h-[40px] px-4 rounded-lg bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-sm font-medium text-white"
                        >
                          Go to All Applications
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Telephone Directory View */}
              {activeView.type === 'directory' && (
                <TelephoneDirectoryView
                  directory={state.telephoneDirectory}
                  searchQuery={searchQuery}
                  isAdmin={isAdmin}
                  onCopyText={handleCopyTelephoneNumber}
                  onUpdateOperators={updateDirectoryOperators}
                  onAddDepartment={openAddTelDeptModal}
                  onEditDepartment={openEditTelDeptModal}
                  onDeleteDepartment={deleteDirectoryDepartment}
                  onMoveDepartment={moveDirectoryDepartment}
                  onAddEntry={openAddTelEntryModal}
                  onEditEntry={openEditTelEntryModal}
                  onMoveEntry={moveDirectoryEntry}
                  onReorderEntry={reorderDirectoryEntry}
                  onDeleteEntry={deleteDirectoryEntry}
                />
              )}

              {/* Single Category View */}
              {activeView.type === 'category' && (
                <section className="flex-1 flex flex-col space-y-4">
                  {(() => {
                    const items = matchingButtons.filter(
                      (b) => b.categoryId === activeView.categoryId
                    );
                    if (items.length > 0) {
                      return renderButtonGrid(items, { sectionCategoryId: activeView.categoryId });
                    }
                    return (
                      <div className="mt-auto rounded-2xl border border-white/20 bg-slate-950/68 backdrop-blur-md px-6 py-8 text-center space-y-3">
                        <p className="text-base font-semibold text-white">
                          {normalizedSearch
                            ? `No matches in ${activeViewLabel}`
                            : `${activeViewLabel} has no buttons yet`}
                        </p>
                        <p className="text-sm text-sky-100/80">
                          {isAdmin
                            ? 'Add a linked application button directly to this category.'
                            : 'No clinical applications have been added to this category yet.'}
                        </p>
                        {isAdmin && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => openAddButtonModal(activeView.categoryId)}
                              className="min-h-[40px] px-4 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-sm font-semibold text-slate-950 inline-flex items-center gap-2"
                            >
                              <Plus className="w-4 h-4" />
                              <span>Add Button</span>
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </section>
              )}
            </>
          )}
        </main>

        {/* Right-Edge Transparent Auto-Hide Quick Links Dock */}
        <QuickLinksPanel
          quickLinks={state.quickLinks}
          openInNewTab={state.settings.openInNewTab}
          isAdmin={isAdmin}
          isCustomizing={isAdmin && isCustomizing}
          onAdd={openAddQuickLinkModal}
          onEdit={openEditQuickLinkModal}
          onMove={moveQuickLink}
          onDelete={deleteQuickLink}
        />
      </div>

      {/* Admin Sign-In / First-Run Setup Modal */}
      <AdminAuthModal
        isOpen={adminModalOpen}
        needsSetup={auth.needsSetup}
        onClose={() => setAdminModalOpen(false)}
        onSetup={setupAdmin}
        onLogin={loginAdmin}
      />

      {/* Admin-Only Modals */}
      {isAdmin && (
        <>
          <ButtonEditorModal
            isOpen={buttonModalOpen}
            editingButton={editingButton}
            categories={state.categories}
            defaultCategoryId={buttonModalDefaultCat}
            onClose={() => {
              setButtonModalOpen(false);
              setEditingButton(null);
            }}
            onSave={handleSaveButton}
            onDelete={deleteButton}
            onQuickAddCategory={(name) => addCategory(name)}
          />

          <CategoryModal
            isOpen={categoryModalOpen}
            editingCategory={editingCategory}
            categories={state.categories}
            buttonCountInCategory={
              editingCategory
                ? state.buttons.filter((b) => b.categoryId === editingCategory.id).length
                : 0
            }
            onClose={() => {
              setCategoryModalOpen(false);
              setEditingCategory(null);
            }}
            onSave={handleSaveCategory}
            onDelete={deleteCategory}
          />

          <SettingsModal
            isOpen={settingsModalOpen}
            settings={state.settings}
            storageMode={auth.storageMode}
            onClose={() => setSettingsModalOpen(false)}
            onUpdateSettings={updateSettings}
            onExportJson={exportConfigJson}
            onImportJson={importConfigJson}
            onResetDefaults={resetToDefaults}
          />

          <TelephoneEntryModal
            isOpen={telEntryModalOpen}
            departments={state.telephoneDirectory.departments}
            defaultDepartmentId={telEntryDefaultDeptId}
            editingEntry={editingTelEntry}
            onClose={() => {
              setTelEntryModalOpen(false);
              setEditingTelEntry(null);
            }}
            onSave={handleSaveTelEntry}
            onDelete={deleteDirectoryEntry}
            onQuickAddDepartment={(name) => addDirectoryDepartment(name)}
          />

          <TelephoneDepartmentModal
            isOpen={telDeptModalOpen}
            editingDepartment={editingTelDept}
            onClose={() => {
              setTelDeptModalOpen(false);
              setEditingTelDept(null);
            }}
            onSave={handleSaveTelDept}
            onDelete={deleteDirectoryDepartment}
          />

          <QuickLinkModal
            isOpen={quickLinkModalOpen}
            editingLink={editingQuickLink}
            onClose={() => {
              setQuickLinkModalOpen(false);
              setEditingQuickLink(null);
            }}
            onSave={handleSaveQuickLink}
            onDelete={deleteQuickLink}
          />
        </>
      )}

      {/* Action / Undo Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:bottom-5 z-50 sm:max-w-sm rounded-xl border border-sky-500/40 bg-slate-900/95 dark:bg-slate-800/95 backdrop-blur-md text-white px-4 py-3 shadow-xl flex items-center justify-between gap-3"
        >
          <span className="text-sm leading-snug">{toast.message}</span>
          {toast.undoAction && isAdmin && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                dismissToast();
              }}
              className="min-h-[32px] px-2.5 rounded-md bg-white/15 hover:bg-white/25 text-xs font-semibold text-white inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Undo</span>
            </button>
          )}
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {/* Offline Connectivity Banner */}
      <OfflineIndicator />
    </div>
  );
}
