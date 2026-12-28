import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  FolderPlus,
  LayoutGrid,
  Moon,
  Pencil,
  Phone,
  Pin,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { ActiveView, AppCategory, AppLinkItem, DashboardSettings } from '../types/dashboard';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  settings: DashboardSettings;
  categories: AppCategory[];
  buttons: AppLinkItem[];
  directoryCount: number;
  activeView: ActiveView;
  isAdmin: boolean;
  isCustomizing: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectView: (view: ActiveView) => void;
  onAddCategory: () => void;
  onEditCategory: (category: AppCategory) => void;
  onMoveCategory: (id: string, direction: 'up' | 'down') => void;
  onOpenSettings: () => void;
  onToggleTheme: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  settings,
  categories,
  buttons,
  directoryCount,
  activeView,
  isAdmin,
  isCustomizing,
  mobileOpen,
  onCloseMobile,
  onSelectView,
  onAddCategory,
  onEditCategory,
  onMoveCategory,
  onOpenSettings,
  onToggleTheme,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const interval = window.setInterval(() => setNow(new Date()), 15000);
    return () => window.clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const pinnedCount = buttons.filter((b) => b.pinned).length;
  const recentCount = buttons.filter((b) => Boolean(b.lastOpenedAt)).length;

  const timeString = now.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
  const dateString = now.toLocaleDateString([], {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  const handleSelect = (view: ActiveView) => {
    onSelectView(view);
    onCloseMobile();
  };

  const isDarkActive =
    settings.theme === 'dark' ||
    (settings.theme === 'system' &&
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'));

  const sidebarContent = (
    <div className="flex flex-col h-full max-h-full overflow-hidden bg-white/96 dark:bg-slate-950/95 lg:bg-white/88 lg:dark:bg-slate-950/72 border-r border-white/25 dark:border-white/10 backdrop-blur-md">
      {/* Unit Station Summary */}
      <div className="px-4 py-3 border-b border-sky-100/80 dark:border-white/10 flex items-center justify-between gap-2 shrink-0 bg-gradient-to-r from-sky-50/70 via-white/50 to-teal-50/60 dark:from-slate-900/70 dark:via-slate-900/50 dark:to-sky-950/40">
        <div className="min-w-0">
          <div className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
            Ward 208 Station
          </div>
          {settings.stationSubtitle && (
            <div className="text-xs lg:text-[11px] font-medium text-sky-700 dark:text-sky-300 truncate mt-0.5">
              {settings.stationSubtitle}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation List */}
      <nav aria-label="Dashboard sections" className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3 py-3.5 space-y-5">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => handleSelect({ type: 'all' })}
            className={`w-full min-h-[44px] lg:min-h-[40px] px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
              activeView.type === 'all'
                ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white shadow-sm shadow-sky-600/20'
                : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900 dark:text-slate-200 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 truncate">
              <LayoutGrid
                className={`w-4 h-4 shrink-0 ${
                  activeView.type === 'all' ? 'text-white' : 'text-sky-600 dark:text-sky-400'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">All Applications</span>
            </span>
            <span
              className={`text-xs font-mono tabular-nums shrink-0 ${
                activeView.type === 'all'
                  ? 'text-sky-100'
                  : 'text-slate-400 dark:text-slate-400'
              }`}
            >
              {buttons.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect({ type: 'pinned' })}
            className={`w-full min-h-[44px] lg:min-h-[40px] px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
              activeView.type === 'pinned'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm shadow-amber-500/20'
                : 'text-slate-700 hover:bg-amber-50/80 hover:text-amber-900 dark:text-slate-200 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 truncate">
              <Pin
                className={`w-4 h-4 shrink-0 ${
                  activeView.type === 'pinned' ? 'text-white' : 'text-amber-600 dark:text-amber-400'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">Pinned Quick Access</span>
            </span>
            <span
              className={`text-xs font-mono tabular-nums shrink-0 ${
                activeView.type === 'pinned'
                  ? 'text-amber-50'
                  : 'text-slate-400 dark:text-slate-400'
              }`}
            >
              {pinnedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect({ type: 'recent' })}
            className={`w-full min-h-[44px] lg:min-h-[40px] px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
              activeView.type === 'recent'
                ? 'bg-gradient-to-r from-teal-600 to-emerald-600 text-white shadow-sm shadow-teal-600/20'
                : 'text-slate-700 hover:bg-teal-50/80 hover:text-teal-900 dark:text-slate-200 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 truncate">
              <Clock
                className={`w-4 h-4 shrink-0 ${
                  activeView.type === 'recent' ? 'text-white' : 'text-teal-600 dark:text-teal-400'
                }`}
                aria-hidden="true"
              />
              <span className="truncate">Recently Opened</span>
            </span>
            <span
              className={`text-xs font-mono tabular-nums shrink-0 ${
                activeView.type === 'recent'
                  ? 'text-teal-50'
                  : 'text-slate-400 dark:text-slate-500'
              }`}
            >
              {recentCount}
            </span>
          </button>
        </div>

        {/* Categories */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              Clinical Categories
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={onAddCategory}
                aria-label="Add new category"
                title="Add new category"
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            )}
          </div>

          <div className="space-y-0.5">
            {categories.map((cat, index) => {
              const count = buttons.filter((b) => b.categoryId === cat.id).length;
              const isSelected =
                activeView.type === 'category' && activeView.categoryId === cat.id;

              return (
                <div
                  key={cat.id}
                  className={`group flex items-center gap-1 rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-sky-100/90 text-sky-900 dark:bg-sky-950/80 dark:text-sky-200'
                      : 'text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelect({ type: 'category', categoryId: cat.id })}
                    className="flex-1 min-h-[44px] lg:min-h-[38px] px-3 flex items-center justify-between gap-2 text-left text-sm font-medium min-w-0"
                  >
                    <span className="truncate">{cat.name}</span>
                    {!(isAdmin && isCustomizing) && (
                      <span
                        className={`text-xs font-mono tabular-nums shrink-0 ${
                          isSelected
                            ? 'text-sky-700 dark:text-sky-300'
                            : 'text-slate-400 dark:text-slate-400'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>

                  {isAdmin && isCustomizing ? (
                    <div className="flex items-center pr-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveCategory(cat.id, 'up')}
                        disabled={index === 0}
                        aria-label={`Move ${cat.name} up`}
                        className="w-8 h-8 lg:w-6 lg:h-6 inline-flex items-center justify-center rounded text-slate-500 hover:text-slate-900 disabled:opacity-25 dark:text-slate-300 dark:hover:text-slate-100"
                      >
                        <ChevronUp className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveCategory(cat.id, 'down')}
                        disabled={index === categories.length - 1}
                        aria-label={`Move ${cat.name} down`}
                        className="w-8 h-8 lg:w-6 lg:h-6 inline-flex items-center justify-center rounded text-slate-500 hover:text-slate-900 disabled:opacity-25 dark:text-slate-300 dark:hover:text-slate-100"
                      >
                        <ChevronDown className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditCategory(cat)}
                        aria-label={`Edit ${cat.name}`}
                        className="w-8 h-8 lg:w-6 lg:h-6 inline-flex items-center justify-center rounded text-slate-500 hover:text-slate-900 dark:text-slate-300 dark:hover:text-slate-100"
                      >
                        <Pencil className="w-4 h-4 lg:w-3.5 lg:h-3.5" />
                      </button>
                    </div>
                  ) : isAdmin ? (
                    <button
                      type="button"
                      onClick={() => onEditCategory(cat)}
                      aria-label={`Edit ${cat.name}`}
                      title="Edit category"
                      className="opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus:opacity-100 mr-1.5 w-8 h-8 lg:w-7 lg:h-7 inline-flex items-center justify-center rounded-md text-slate-500 dark:text-slate-300 hover:text-slate-900 hover:bg-slate-200/70 dark:hover:text-slate-100 dark:hover:bg-slate-700 transition-opacity shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </nav>

      {/* Bottom Utility Area: Telephone Directory, 24h Ward Clock & Quick Controls */}
      <div className="shrink-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-sky-100/80 dark:border-white/10 space-y-2.5 bg-slate-50/65 dark:bg-slate-950/60">
        <button
          type="button"
          onClick={() => handleSelect({ type: 'directory' })}
          className={`w-full min-h-[44px] lg:min-h-[40px] px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
            activeView.type === 'directory'
              ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-sm shadow-indigo-600/20'
              : 'border border-indigo-200/80 dark:border-indigo-900/70 bg-white hover:bg-indigo-50/80 text-slate-800 hover:text-indigo-950 dark:bg-slate-900/90 dark:text-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <span className="inline-flex items-center gap-2.5 truncate">
            <Phone
              className={`w-4 h-4 shrink-0 ${
                activeView.type === 'directory'
                  ? 'text-white'
                  : 'text-indigo-600 dark:text-indigo-400'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">Telephone Directory</span>
          </span>
          <span
            className={`text-xs font-mono tabular-nums shrink-0 ${
              activeView.type === 'directory'
                ? 'text-indigo-100'
                : 'text-slate-400 dark:text-slate-400'
            }`}
          >
            {directoryCount}
          </span>
        </button>

        <div className="rounded-lg bg-slate-900/90 dark:bg-slate-950/90 border border-slate-700/60 px-3.5 py-2.5 flex items-baseline justify-between gap-2">
          <span className="font-mono text-lg font-medium tabular-nums text-emerald-400">
            {timeString}
          </span>
          <span className="text-xs font-medium text-sky-200/80 truncate">{dateString}</span>
        </div>

        <PWAInstallButton variant="sidebar" onAfterClick={onCloseMobile} />

        <div className={`grid gap-1.5 ${isAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[44px] lg:min-h-[38px] px-2.5 rounded-lg border border-sky-200/80 dark:border-slate-700 bg-white hover:bg-sky-50 dark:bg-slate-950 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {isDarkActive ? (
              <>
                <Sun className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-amber-500" />
                <span>Day Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-indigo-600" />
                <span>Night Shift</span>
              </>
            )}
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={() => {
                onOpenSettings();
                onCloseMobile();
              }}
              className="min-h-[44px] lg:min-h-[38px] px-2.5 rounded-lg border border-sky-200/80 dark:border-slate-700 bg-white hover:bg-sky-50 dark:bg-slate-950 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Settings className="w-4 h-4 lg:w-3.5 lg:h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Settings</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar positioned cleanly below top header */}
      <aside className="hidden lg:block relative z-10 w-64 shrink-0 h-[calc(100vh-5rem)] sticky top-20">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer anchored cleanly below the sticky header so all items stay 100% visible */}
      {mobileOpen && (
        <div
          className="fixed inset-x-0 top-28 sm:top-[120px] md:top-20 bottom-0 z-30 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <div
            className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
