import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  FolderPlus,
  HeartPulse,
  LayoutGrid,
  Moon,
  Pencil,
  Pin,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import type { ActiveView, AppCategory, AppLinkItem, DashboardSettings } from '../types/dashboard';

interface SidebarProps {
  settings: DashboardSettings;
  categories: AppCategory[];
  buttons: AppLinkItem[];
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
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      {/* Ward Brand Header */}
      <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-sky-700 dark:bg-sky-600 text-white flex items-center justify-center shrink-0">
            <HeartPulse className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-[15px] font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {settings.wardName}
            </div>
            {settings.stationSubtitle && (
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {settings.stationSubtitle}
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation List */}
      <nav aria-label="Dashboard sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => handleSelect({ type: 'all' })}
            className={`w-full min-h-[40px] px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
              activeView.type === 'all'
                ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 truncate">
              <LayoutGrid className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">All Applications</span>
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
              {buttons.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect({ type: 'pinned' })}
            className={`w-full min-h-[40px] px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
              activeView.type === 'pinned'
                ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 truncate">
              <Pin className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Pinned Quick Access</span>
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
              {pinnedCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleSelect({ type: 'recent' })}
            className={`w-full min-h-[40px] px-3 rounded-lg flex items-center justify-between gap-2 text-sm font-medium transition-colors ${
              activeView.type === 'recent'
                ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
            }`}
          >
            <span className="inline-flex items-center gap-2.5 truncate">
              <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Recently Opened</span>
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
              {recentCount}
            </span>
          </button>
        </div>

        {/* Categories */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Categories
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={onAddCategory}
                aria-label="Add new category"
                title="Add new category"
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 transition-colors whitespace-nowrap shrink-0"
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
                      ? 'bg-sky-50 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelect({ type: 'category', categoryId: cat.id })}
                    className="flex-1 min-h-[38px] px-3 flex items-center justify-between gap-2 text-left text-sm font-medium min-w-0"
                  >
                    <span className="truncate">{cat.name}</span>
                    {!(isAdmin && isCustomizing) && (
                      <span className="text-xs font-mono tabular-nums text-slate-400 dark:text-slate-500 shrink-0">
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
                        className="w-6 h-6 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-900 disabled:opacity-25 dark:hover:text-slate-100"
                      >
                        <ChevronUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveCategory(cat.id, 'down')}
                        disabled={index === categories.length - 1}
                        aria-label={`Move ${cat.name} down`}
                        className="w-6 h-6 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-900 disabled:opacity-25 dark:hover:text-slate-100"
                      >
                        <ChevronDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditCategory(cat)}
                        aria-label={`Edit ${cat.name}`}
                        className="w-6 h-6 inline-flex items-center justify-center rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : isAdmin ? (
                    <button
                      type="button"
                      onClick={() => onEditCategory(cat)}
                      aria-label={`Edit ${cat.name}`}
                      title="Edit category"
                      className="opacity-0 group-hover:opacity-100 focus:opacity-100 mr-1.5 w-7 h-7 inline-flex items-center justify-center rounded-md text-slate-400 hover:text-slate-900 hover:bg-slate-200/70 dark:hover:text-slate-100 dark:hover:bg-slate-700 transition-opacity shrink-0"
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

      {/* Bottom Utility Area: 24h Ward Clock & Quick Controls */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <div className="px-3 py-2 flex items-baseline justify-between gap-2 text-slate-600 dark:text-slate-400">
          <span className="font-mono text-base font-medium tabular-nums text-slate-900 dark:text-slate-100">
            {timeString}
          </span>
          <span className="text-xs truncate">{dateString}</span>
        </div>

        <div className={`grid gap-1.5 ${isAdmin ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
          >
            {isDarkActive ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Day Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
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
              className="min-h-[38px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 hover:bg-slate-100 dark:bg-slate-950 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Settings</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Static Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Dashboard navigation"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
