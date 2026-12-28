import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Link2,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { QuickLinkItem } from '../types/dashboard';
import { COLOR_THEMES } from '../utils/colors';
import { AppIcon } from '../utils/icons';

interface QuickLinksPanelProps {
  quickLinks: QuickLinkItem[];
  openInNewTab: boolean;
  isAdmin: boolean;
  isCustomizing: boolean;
  onAdd: () => void;
  onEdit: (item: QuickLinkItem) => void;
  onMove: (id: string, direction: 'prev' | 'next') => void;
  onDelete: (id: string) => void;
}

const QuickLinkIconBadge: React.FC<{ item: QuickLinkItem }> = ({ item }) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [item.customIconUrl]);

  const theme = COLOR_THEMES[item.color] || COLOR_THEMES.sky;
  const hasCustomImage = Boolean(item.customIconUrl && item.customIconUrl.trim() && !imgFailed);

  return (
    <div
      className={`w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden shrink-0 transition-transform duration-150 group-hover:scale-105 shadow-sm ${
        hasCustomImage
          ? 'bg-white/92 border border-white/60'
          : `${theme.iconBg} ${theme.iconText} border border-white/20`
      }`}
    >
      {hasCustomImage ? (
        <img
          src={item.customIconUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-7 h-7 object-contain"
        />
      ) : (
        <AppIcon name={item.icon} className="w-5 h-5" />
      )}
    </div>
  );
};

export const QuickLinksPanel: React.FC<QuickLinksPanelProps> = ({
  quickLinks,
  openInNewTab,
  isAdmin,
  isCustomizing,
  onAdd,
  onEdit,
  onMove,
  onDelete,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isPinned, setIsPinned] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<QuickLinkItem | null>(null);
  const hideTimerRef = useRef<number | null>(null);
  const dockRef = useRef<HTMLDivElement | null>(null);

  const clearHideTimer = () => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearHideTimer();
  }, []);

  useEffect(() => {
    if (!isAdmin) setPendingDelete(null);
  }, [isAdmin]);

  const isVisible = isOpen || isPinned || Boolean(pendingDelete);

  useEffect(() => {
    if (!isVisible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (pendingDelete) {
        setPendingDelete(null);
      } else {
        setIsPinned(false);
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isVisible, pendingDelete]);

  const handleMouseEnter = () => {
    clearHideTimer();
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    if (isPinned || pendingDelete) return;
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
      hideTimerRef.current = null;
    }, 240);
  };

  const handleTabToggle = () => {
    clearHideTimer();
    if (isVisible) {
      setIsPinned(false);
      setIsOpen(false);
    } else {
      setIsOpen(true);
    }
  };

  const handleBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (isPinned || pendingDelete) return;
    const nextFocused = e.relatedTarget as Node | null;
    if (nextFocused && dockRef.current?.contains(nextFocused)) return;
    clearHideTimer();
    hideTimerRef.current = window.setTimeout(() => {
      setIsOpen(false);
      hideTimerRef.current = null;
    }, 180);
  };

  const orderedLinks = [...quickLinks].sort((a, b) => a.order - b.order);

  const linkTargetProps = openInNewTab
    ? { target: '_blank' as const, rel: 'noopener noreferrer' }
    : {};

  return (
    <>
      {/* Tap-outside dismissal layer on touch/mobile screens when drawer is open */}
      {isVisible && !pendingDelete && (
        <div
          aria-hidden="true"
          onClick={() => {
            setIsPinned(false);
            setIsOpen(false);
          }}
          className="fixed inset-0 top-28 sm:top-[120px] md:top-20 z-20 lg:hidden bg-transparent"
        />
      )}

      {/* Right-Edge Transparent Auto-Hide Quick Links Dock */}
      <div
        className="fixed right-0 top-28 sm:top-[120px] md:top-20 bottom-0 z-30 pointer-events-none flex items-center justify-end"
      >
        <div
          ref={dockRef}
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
          onFocus={handleMouseEnter}
          onBlur={handleBlur}
          className={`pointer-events-auto relative h-full flex items-center transition-transform duration-200 ease-out will-change-transform ${
            isVisible ? 'translate-x-0' : 'translate-x-[236px]'
          }`}
        >
          {/* Transparent Right-Edge Pull Tab (always flush on right edge when hidden) */}
          <button
            type="button"
            onClick={handleTabToggle}
            aria-expanded={isVisible}
            aria-controls="quick-links-drawer"
            aria-label={isVisible ? 'Hide Quick Links panel' : 'Show Quick Links panel'}
            title={isVisible ? 'Hide Quick Links' : 'Quick Links'}
            className="group/tab flex flex-col items-center justify-center gap-2 py-3.5 px-2 min-w-[36px] rounded-l-xl border border-r-0 border-white/25 bg-slate-950/32 hover:bg-slate-950/52 backdrop-blur-md text-white shadow-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <ChevronLeft
              className={`w-4 h-4 text-sky-300 transition-transform duration-200 ${
                isVisible ? 'rotate-180' : 'rotate-0'
              }`}
              aria-hidden="true"
            />
            <Link2 className="w-3.5 h-3.5 text-white/90" aria-hidden="true" />
            <span className="text-[11px] font-semibold tracking-wide text-white/95 drop-shadow-[0_1px_2px_rgba(2,6,23,0.9)] [writing-mode:vertical-rl] rotate-180 select-none">
              Quick Links
            </span>
            {orderedLinks.length > 0 && (
              <span className="text-[10px] font-mono tabular-nums font-semibold text-sky-200 bg-white/12 border border-white/20 rounded-md px-1 py-0.5 leading-none">
                {orderedLinks.length}
              </span>
            )}
          </button>

          {/* Transparent Sliding Panel */}
          <aside
            id="quick-links-drawer"
            aria-label="Quick links"
            className="w-[236px] h-full flex flex-col border-l border-white/20 bg-slate-950/28 backdrop-blur-md shadow-2xl text-white"
          >
            {/* Transparent Panel Header */}
            <div className="px-3 py-3 border-b border-white/15 bg-slate-950/20 flex items-center justify-between gap-1.5 shrink-0">
              <div className="flex items-baseline gap-1.5 min-w-0">
                <h2 className="font-display text-sm font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(2,6,23,0.9)] truncate">
                  Quick Links
                </h2>
                <span className="text-xs font-mono tabular-nums text-sky-200/90 shrink-0">
                  {orderedLinks.length}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const next = !isPinned;
                    setIsPinned(next);
                    if (next) setIsOpen(true);
                  }}
                  aria-pressed={isPinned}
                  aria-label={isPinned ? 'Enable auto-hide' : 'Pin panel open'}
                  title={isPinned ? 'Pinned open (click to auto-hide)' : 'Pin open'}
                  className={`w-7 h-7 rounded-lg inline-flex items-center justify-center transition-colors ${
                    isPinned
                      ? 'bg-sky-500/35 text-sky-200 border border-sky-300/50'
                      : 'text-white/75 hover:text-white hover:bg-white/15 border border-transparent'
                  }`}
                >
                  {isPinned ? <PinOff className="w-3.5 h-3.5" /> : <Pin className="w-3.5 h-3.5" />}
                </button>

                {isAdmin && (
                  <button
                    type="button"
                    onClick={onAdd}
                    aria-label="Add quick link"
                    title="Add quick link"
                    className="min-h-[28px] px-2 rounded-lg bg-sky-500/85 hover:bg-sky-400 text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 shadow-xs"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add</span>
                  </button>
                )}
              </div>
            </div>

            {/* Scrollable Website Icon Grid */}
            <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
              {orderedLinks.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center px-2 py-8 space-y-3">
                  <div className="w-11 h-11 rounded-xl border border-white/20 bg-white/10 inline-flex items-center justify-center text-sky-200">
                    <Link2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-white drop-shadow-[0_1px_2px_rgba(2,6,23,0.9)]">
                      No quick links yet
                    </p>
                    <p className="text-[11px] leading-relaxed text-white/80 drop-shadow-[0_1px_2px_rgba(2,6,23,0.9)]">
                      {isAdmin
                        ? 'Add frequently used websites with custom icons for 1-click access.'
                        : 'Shortcuts added by your dashboard admin will appear here.'}
                    </p>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={onAdd}
                      className="min-h-[38px] px-3.5 rounded-lg bg-sky-500/90 hover:bg-sky-400 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Website</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {orderedLinks.map((item, idx) => (
                    <div
                      key={item.id}
                      className="group relative rounded-xl border border-white/18 bg-slate-950/28 hover:bg-slate-950/48 hover:border-sky-300/60 transition-colors flex flex-col overflow-hidden"
                    >
                      <a
                        href={item.url}
                        {...linkTargetProps}
                        title={item.title}
                        className="flex-1 px-2 pt-3 pb-2.5 flex flex-col items-center justify-start gap-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
                      >
                        <QuickLinkIconBadge item={item} />
                        <span className="text-xs font-medium text-white drop-shadow-[0_1px_2px_rgba(2,6,23,0.95)] leading-tight line-clamp-2 break-words w-full">
                          {item.title}
                        </span>
                      </a>

                      {openInNewTab && !isAdmin && (
                        <ExternalLink
                          className="w-3 h-3 text-white/60 absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                          aria-hidden="true"
                        />
                      )}

                      {isAdmin && (
                        <div
                          className={`px-1 py-1 border-t border-white/15 bg-slate-950/45 flex items-center justify-between gap-0.5 transition-opacity ${
                            isCustomizing
                              ? 'opacity-100'
                              : 'opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100'
                          }`}
                        >
                          <div className="flex items-center">
                            <button
                              type="button"
                              onClick={() => onMove(item.id, 'prev')}
                              disabled={idx === 0}
                              aria-label={`Move ${item.title} earlier`}
                              title="Move earlier"
                              className="w-5 h-6 inline-flex items-center justify-center rounded text-white/75 hover:text-white hover:bg-white/15 disabled:opacity-25"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onMove(item.id, 'next')}
                              disabled={idx === orderedLinks.length - 1}
                              aria-label={`Move ${item.title} later`}
                              title="Move later"
                              className="w-5 h-6 inline-flex items-center justify-center rounded text-white/75 hover:text-white hover:bg-white/15 disabled:opacity-25"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="flex items-center">
                            <button
                              type="button"
                              onClick={() => onEdit(item)}
                              aria-label={`Edit ${item.title}`}
                              title="Edit icon & link"
                              className="w-6 h-6 inline-flex items-center justify-center rounded text-sky-300 hover:bg-sky-500/25"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(item)}
                              aria-label={`Delete ${item.title}`}
                              title="Delete quick link"
                              className="w-6 h-6 inline-flex items-center justify-center rounded text-rose-300 hover:bg-rose-500/25"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* Admin Delete Confirmation Modal */}
      {pendingDelete && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-[2px]"
          onClick={() => setPendingDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="quick-link-delete-title"
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/70 inline-flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3
                  id="quick-link-delete-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  Delete Quick Link?
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                aria-label="Cancel deletion"
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-4 text-sm text-slate-600 dark:text-slate-300">
              Remove{' '}
              <strong className="text-slate-900 dark:text-slate-100">
                {pendingDelete.title}
              </strong>{' '}
              from the Quick Links panel?
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[40px] px-4 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onDelete(pendingDelete.id);
                  setPendingDelete(null);
                }}
                className="min-h-[40px] px-4 rounded-lg text-sm font-semibold bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
