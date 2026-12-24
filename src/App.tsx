import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  FolderPlus,
  Lock,
  LogOut,
  Menu,
  Plus,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Undo2,
  X,
} from 'lucide-react';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AppButtonCard } from './components/AppButtonCard';
import { ButtonEditorModal } from './components/ButtonEditorModal';
import { CategoryModal } from './components/CategoryModal';
import { SettingsModal } from './components/SettingsModal';
import { Sidebar } from './components/Sidebar';
import { useDashboardStore, type ButtonInput } from './hooks/useDashboardStore';
import type { ActiveView, AppCategory, AppLinkItem } from './types/dashboard';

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
  } = useDashboardStore();

  const isAdmin = auth.isAdmin;

  const [activeView, setActiveView] = useState<ActiveView>({ type: 'all' });
  const [searchQuery, setSearchQuery] = useState('');
  const [isCustomizing, setIsCustomizing] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Modal states
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [buttonModalOpen, setButtonModalOpen] = useState(false);
  const [editingButton, setEditingButton] = useState<AppLinkItem | null>(null);
  const [buttonModalDefaultCat, setButtonModalDefaultCat] = useState<string | undefined>(undefined);

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AppCategory | null>(null);

  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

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

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const matchingButtons = useMemo(() => {
    if (!normalizedSearch) return orderedButtons;
    return orderedButtons.filter((b) => {
      const catName = categoryMap.get(b.categoryId)?.name || '';
      return (
        b.title.toLowerCase().includes(normalizedSearch) ||
        b.description.toLowerCase().includes(normalizedSearch) ||
        b.url.toLowerCase().includes(normalizedSearch) ||
        (b.accessNote || '').toLowerCase().includes(normalizedSearch) ||
        catName.toLowerCase().includes(normalizedSearch)
      );
    });
  }, [orderedButtons, normalizedSearch, categoryMap]);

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

  // Breadcrumb label
  const activeViewLabel = useMemo(() => {
    if (activeView.type === 'all') return 'All Applications';
    if (activeView.type === 'pinned') return 'Pinned Quick Access';
    if (activeView.type === 'recent') return 'Recently Opened';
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
            showUrls={state.settings.showUrls}
            openInNewTab={state.settings.openInNewTab}
            isAdmin={isAdmin}
            isCustomizing={isAdmin && isCustomizing}
            canMovePrev={idx > 0}
            canMoveNext={idx < items.length - 1}
            isDragging={draggingId === item.id}
            isDragOver={dragOverId === item.id && draggingId !== item.id}
            onLaunch={recordLaunch}
            onEdit={openEditButtonModal}
            onDelete={deleteButton}
            onDuplicate={duplicateButton}
            onTogglePin={togglePin}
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
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Left Sidebar Navigation */}
      <Sidebar
        settings={state.settings}
        categories={state.categories}
        buttons={state.buttons}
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

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden w-10 h-10 -ml-2 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800 shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>

            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-2 text-sm min-w-0 truncate"
            >
              <button
                type="button"
                onClick={() => setActiveView({ type: 'all' })}
                className="font-display font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                {state.settings.wardName}
              </button>
              <span className="text-slate-300 dark:text-slate-600 shrink-0" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {activeViewLabel}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isAdmin ? (
              <>
                {isSaving && (
                  <span className="hidden md:inline text-xs text-slate-500 dark:text-slate-400 mr-1 whitespace-nowrap">
                    Saving…
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => setIsCustomizing((v) => !v)}
                  aria-pressed={isCustomizing}
                  className={`min-h-[40px] px-3.5 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                    isCustomizing
                      ? 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white'
                      : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {isCustomizing ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Done Editing</span>
                    </>
                  ) : (
                    <>
                      <SlidersHorizontal className="w-4 h-4" />
                      <span className="hidden sm:inline">Customize</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openAddButtonModal()}
                  className="min-h-[40px] px-4 rounded-lg text-sm font-medium bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span className="hidden sm:inline">Add Application</span>
                  <span className="sm:hidden">Add</span>
                </button>

                <button
                  type="button"
                  onClick={() => void logoutAdmin()}
                  title="Sign out of Admin mode"
                  aria-label="Sign out of Admin mode"
                  className="min-h-[40px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-300 dark:hover:text-white dark:hover:bg-slate-800 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-4 h-4" />
                  <span className="hidden md:inline">Sign Out</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setAdminModalOpen(true)}
                className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Lock className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                <span>{auth.needsSetup ? 'Admin Setup' : 'Admin Sign In'}</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Scroll Viewport */}
        <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
          {/* Admin Customize Mode Banner */}
          {isAdmin && isCustomizing && (
            <div className="rounded-xl border border-sky-200 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="text-sm text-sky-950 dark:text-sky-100">
                <span className="font-semibold">Admin layout editor active.</span>{' '}
                <span className="text-sky-800 dark:text-sky-200">
                  Drag buttons to reorder, use arrow controls to reposition, or edit links and colors. Changes publish to all ward workstations.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openNewCategoryModal}
                  className="min-h-[36px] px-3 rounded-lg border border-sky-300 dark:border-sky-700 bg-white dark:bg-slate-900 text-xs font-medium text-sky-900 dark:text-sky-200 hover:bg-sky-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>New Category</span>
                </button>
              </div>
            </div>
          )}

          {/* Load Error Banner */}
          {loadError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <span className="text-sm text-red-800 dark:text-red-200">{loadError}</span>
              <button
                type="button"
                onClick={() => void retryLoad()}
                className="min-h-[36px] px-3.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-medium text-white inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {/* Workspace Toolbar: Heading + Search + Local Workstation Density Switcher */}
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-slate-100 [text-wrap:balance]">
                {activeViewLabel}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                {activeCategoryObj?.description
                  ? activeCategoryObj.description
                  : activeView.type === 'pinned'
                    ? 'High-priority clinical tools pinned for immediate one-click access.'
                    : activeView.type === 'recent'
                      ? 'Applications launched most recently from this workstation.'
                      : `${state.buttons.length} linked application${state.buttons.length === 1 ? '' : 's'} across ${state.categories.length} ward categor${state.categories.length === 1 ? 'y' : 'ies'}.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              {/* Live Search */}
              <div className="relative w-full sm:w-64">
                <Search
                  className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search apps or URLs..."
                  aria-label="Search CCU Ward applications"
                  className="w-full min-h-[40px] pl-9 pr-8 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Local Workstation Density Segmented Control */}
              <div
                role="group"
                aria-label="Button size density"
                className="hidden sm:flex items-center gap-0.5 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800"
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
                    className={`min-h-[32px] px-2.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      state.settings.density === d.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Loading Skeleton */}
          {loading ? (
            <div className={`grid ${gridColsClass}`} aria-label="Loading applications">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col justify-between"
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0" />
                    <div className="flex-1 space-y-2 pt-1">
                      <div className="h-4 w-2/3 rounded bg-slate-100 dark:bg-slate-800" />
                      <div className="h-3 w-full rounded bg-slate-100 dark:bg-slate-800" />
                    </div>
                  </div>
                  <div className="h-3 w-1/2 rounded bg-slate-100 dark:bg-slate-800" />
                </div>
              ))}
            </div>
          ) : (
            <>
              {/* Main Application Views */}
              {activeView.type === 'all' && (
                <div className="space-y-10">
                  {/* Pinned Quick Access Strip */}
                  {!normalizedSearch && pinnedButtons.length > 0 && (
                    <section aria-labelledby="pinned-heading" className="space-y-3.5">
                      <div className="flex items-baseline justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                        <div className="flex items-baseline gap-2.5">
                          <h2
                            id="pinned-heading"
                            className="font-display text-base font-semibold text-slate-900 dark:text-slate-100"
                          >
                            Pinned Quick Access
                          </h2>
                          <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500">
                            {pinnedButtons.length}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveView({ type: 'pinned' })}
                          className="text-xs font-medium text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 whitespace-nowrap"
                        >
                          View pinned only
                        </button>
                      </div>
                      {renderButtonGrid(pinnedButtons, { showCategoryMeta: true })}
                    </section>
                  )}

                  {/* Grouped Category Sections */}
                  {state.categories.map((cat) => {
                    const catButtons = matchingButtons.filter((b) => b.categoryId === cat.id);
                    if (normalizedSearch && catButtons.length === 0) return null;
                    if (!isAdmin && catButtons.length === 0) return null;

                    return (
                      <section
                        key={cat.id}
                        aria-labelledby={`cat-heading-${cat.id}`}
                        className="space-y-3.5"
                      >
                        <div className="flex items-baseline justify-between gap-4 pb-2 border-b border-slate-200 dark:border-slate-800">
                          <div className="min-w-0">
                            <div className="flex items-baseline gap-2.5">
                              <h2
                                id={`cat-heading-${cat.id}`}
                                className="font-display text-base font-semibold text-slate-900 dark:text-slate-100 truncate"
                              >
                                {cat.name}
                              </h2>
                              <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
                                {catButtons.length}
                              </span>
                            </div>
                            {cat.description && (
                              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {cat.description}
                              </p>
                            )}
                          </div>

                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => openAddButtonModal(cat.id)}
                              className="text-xs font-medium text-slate-600 hover:text-sky-700 dark:text-slate-400 dark:hover:text-sky-400 inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Add here</span>
                            </button>
                          )}
                        </div>

                        {catButtons.length > 0 ? (
                          renderButtonGrid(catButtons, { sectionCategoryId: cat.id })
                        ) : (
                          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-800 px-5 py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <p className="text-sm text-slate-500 dark:text-slate-400">
                              No linked applications in {cat.name} yet.
                            </p>
                            <button
                              type="button"
                              onClick={() => openAddButtonModal(cat.id)}
                              className="min-h-[38px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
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
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center space-y-3">
                      <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        No applications matched "{searchQuery}"
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {isAdmin
                          ? 'Try a different keyword, clear your search, or add a new linked button.'
                          : 'Try a different keyword or clear your search to view all ward applications.'}
                      </p>
                      <div className="pt-2 flex items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="min-h-[40px] px-4 rounded-lg border border-slate-300 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                        >
                          Clear Search
                        </button>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openAddButtonModal()}
                            className="min-h-[40px] px-4 rounded-lg bg-sky-700 hover:bg-sky-800 text-sm font-medium text-white"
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
                <section>
                  {pinnedButtons.length > 0 ? (
                    renderButtonGrid(pinnedButtons, { showCategoryMeta: true })
                  ) : (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center space-y-3">
                      <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        {normalizedSearch
                          ? `No pinned buttons match "${searchQuery}"`
                          : 'No pinned applications yet'}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        High-frequency CCU tools pinned by the dashboard admin appear here for quick access.
                      </p>
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveView({ type: 'all' })}
                          className="min-h-[40px] px-4 rounded-lg bg-sky-700 hover:bg-sky-800 text-sm font-medium text-white"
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
                <section>
                  {recentButtons.length > 0 ? (
                    renderButtonGrid(recentButtons, { showCategoryMeta: true })
                  ) : (
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center space-y-3">
                      <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        No applications opened yet
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
                        Whenever you open an application from this workstation, it will appear here in chronological order for fast re-entry.
                      </p>
                      <div className="pt-2">
                        <button
                          type="button"
                          onClick={() => setActiveView({ type: 'all' })}
                          className="min-h-[40px] px-4 rounded-lg bg-sky-700 hover:bg-sky-800 text-sm font-medium text-white"
                        >
                          Go to All Applications
                        </button>
                      </div>
                    </div>
                  )}
                </section>
              )}

              {/* Single Category View */}
              {activeView.type === 'category' && (
                <section className="space-y-4">
                  {(() => {
                    const items = matchingButtons.filter(
                      (b) => b.categoryId === activeView.categoryId
                    );
                    if (items.length > 0) {
                      return renderButtonGrid(items, { sectionCategoryId: activeView.categoryId });
                    }
                    return (
                      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 py-12 text-center space-y-3">
                        <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                          {normalizedSearch
                            ? `No matches in ${activeViewLabel}`
                            : `${activeViewLabel} has no buttons yet`}
                        </p>
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          {isAdmin
                            ? 'Add a linked application button directly to this category.'
                            : 'No clinical applications have been added to this category yet.'}
                        </p>
                        {isAdmin && (
                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => openAddButtonModal(activeView.categoryId)}
                              className="min-h-[40px] px-4 rounded-lg bg-sky-700 hover:bg-sky-800 text-sm font-medium text-white inline-flex items-center gap-2"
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
        </>
      )}

      {/* Action / Undo Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 max-w-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 text-white px-4 py-3 shadow-xl flex items-center gap-3"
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
    </div>
  );
}
