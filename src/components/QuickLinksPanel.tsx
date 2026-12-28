import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Link2,
  Pencil,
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

const QuickLinkIconBadge: React.FC<{ item: QuickLinkItem; size?: 'sm' | 'md' }> = ({
  item,
  size = 'md',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [item.customIconUrl]);

  const theme = COLOR_THEMES[item.color] || COLOR_THEMES.sky;
  const hasCustomImage = Boolean(item.customIconUrl && item.customIconUrl.trim() && !imgFailed);
  const boxClass = size === 'sm' ? 'w-10 h-10 rounded-xl' : 'w-11 h-11 rounded-xl';
  const imgClass = size === 'sm' ? 'w-6 h-6 object-contain' : 'w-7 h-7 object-contain';
  const iconClass = size === 'sm' ? 'w-5 h-5' : 'w-5 h-5';

  return (
    <div
      className={`${boxClass} flex items-center justify-center overflow-hidden shrink-0 transition-transform duration-150 group-hover:scale-105 ${
        hasCustomImage
          ? 'bg-white dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700 shadow-xs'
          : `${theme.iconBg} ${theme.iconText}`
      }`}
    >
      {hasCustomImage ? (
        <img
          src={item.customIconUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className={imgClass}
        />
      ) : (
        <AppIcon name={item.icon} className={iconClass} />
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
  const [pendingDelete, setPendingDelete] = useState<QuickLinkItem | null>(null);

  useEffect(() => {
    if (!isAdmin) setPendingDelete(null);
  }, [isAdmin]);

  useEffect(() => {
    if (!pendingDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingDelete(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDelete]);

  const orderedLinks = [...quickLinks].sort((a, b) => a.order - b.order);

  const linkTargetProps = openInNewTab
    ? { target: '_blank' as const, rel: 'noopener noreferrer' }
    : {};

  return (
    <>
      {/* Desktop Right-Side Sticky Quick Links Panel */}
      <aside
        aria-label="Quick links"
        className="hidden lg:flex flex-col relative z-10 w-[212px] xl:w-[228px] shrink-0 h-[calc(100vh-5rem)] sticky top-20 border-l border-white/25 dark:border-white/10 bg-white/88 dark:bg-slate-950/72 backdrop-blur-md"
      >
        {/* Panel Header */}
        <div className="px-3.5 py-3 border-b border-sky-100/80 dark:border-white/10 flex items-center justify-between gap-2 shrink-0 bg-gradient-to-r from-sky-50/70 via-white/50 to-teal-50/60 dark:from-slate-900/70 dark:via-slate-900/50 dark:to-sky-950/40">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              Quick Links
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
              {orderedLinks.length}
            </span>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onAdd}
              aria-label="Add quick link"
              title="Add quick link"
              className="min-h-[30px] px-2 rounded-lg bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          )}
        </div>

        {/* Scrollable Website Icon Grid */}
        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3">
          {orderedLinks.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-2 py-8 space-y-3">
              <div className="w-11 h-11 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/80 inline-flex items-center justify-center text-slate-400 dark:text-slate-500">
                <Link2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  No quick links yet
                </p>
                <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                  {isAdmin
                    ? 'Add frequently used websites with custom icons for 1-click access.'
                    : 'Shortcuts added by your dashboard admin will appear here.'}
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onAdd}
                  className="min-h-[38px] px-3.5 rounded-lg bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-xs font-semibold text-white dark:text-slate-950 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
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
                  className="group relative rounded-xl border border-slate-200/85 dark:border-slate-800 bg-white/95 dark:bg-slate-900/85 hover:border-sky-300 dark:hover:border-sky-500/60 hover:shadow-sm transition-all flex flex-col overflow-hidden"
                >
                  <a
                    href={item.url}
                    {...linkTargetProps}
                    title={item.title}
                    className="flex-1 px-2 pt-3 pb-2.5 flex flex-col items-center justify-start gap-2 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-500"
                  >
                    <QuickLinkIconBadge item={item} />
                    <span className="text-xs font-medium text-slate-800 dark:text-slate-100 leading-tight line-clamp-2 break-words w-full">
                      {item.title}
                    </span>
                  </a>

                  {openInNewTab && !isAdmin && (
                    <ExternalLink
                      className="w-3 h-3 text-slate-300 dark:text-slate-600 absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                      aria-hidden="true"
                    />
                  )}

                  {isAdmin && (
                    <div
                      className={`px-1 py-1 border-t border-slate-100 dark:border-slate-800/90 bg-slate-50/90 dark:bg-slate-950/70 flex items-center justify-between gap-0.5 transition-opacity ${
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
                          className="w-5 h-6 inline-flex items-center justify-center rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-25 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onMove(item.id, 'next')}
                          disabled={idx === orderedLinks.length - 1}
                          aria-label={`Move ${item.title} later`}
                          title="Move later"
                          className="w-5 h-6 inline-flex items-center justify-center rounded text-slate-500 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-25 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800"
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
                          className="w-6 h-6 inline-flex items-center justify-center rounded text-sky-700 hover:bg-sky-100/80 dark:text-sky-400 dark:hover:bg-sky-950/70"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingDelete(item)}
                          aria-label={`Delete ${item.title}`}
                          title="Delete quick link"
                          className="w-6 h-6 inline-flex items-center justify-center rounded text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/70"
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

interface QuickLinksMobileStripProps {
  quickLinks: QuickLinkItem[];
  openInNewTab: boolean;
  isAdmin: boolean;
  onAdd: () => void;
  onEdit: (item: QuickLinkItem) => void;
}

export const QuickLinksMobileStrip: React.FC<QuickLinksMobileStripProps> = ({
  quickLinks,
  openInNewTab,
  isAdmin,
  onAdd,
  onEdit,
}) => {
  const orderedLinks = [...quickLinks].sort((a, b) => a.order - b.order);

  if (orderedLinks.length === 0 && !isAdmin) return null;

  const linkTargetProps = openInNewTab
    ? { target: '_blank' as const, rel: 'noopener noreferrer' }
    : {};

  return (
    <section
      aria-label="Quick links"
      className="lg:hidden rounded-xl border border-white/20 bg-slate-950/68 backdrop-blur-md px-3.5 py-3 space-y-2.5"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="font-display text-xs font-bold text-white tracking-tight">
            Quick Links
          </h2>
          <span className="text-[11px] font-mono tabular-nums text-sky-200/80">
            {orderedLinks.length}
          </span>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={onAdd}
            className="min-h-[32px] px-2.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-xs font-semibold text-white inline-flex items-center gap-1 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Link</span>
          </button>
        )}
      </div>

      {orderedLinks.length === 0 ? (
        <p className="text-xs text-sky-100/75">
          Tap &ldquo;Add Link&rdquo; to pin website icons here and in the desktop right-side dock.
        </p>
      ) : (
        <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
          {orderedLinks.map((item) => (
            <div
              key={item.id}
              className="group relative w-[78px] shrink-0 rounded-xl border border-white/15 bg-white/95 dark:bg-slate-900/90 flex flex-col items-center overflow-hidden"
            >
              <a
                href={item.url}
                {...linkTargetProps}
                title={item.title}
                className="w-full px-1.5 pt-2.5 pb-2 flex flex-col items-center gap-1.5 text-center"
              >
                <QuickLinkIconBadge item={item} size="sm" />
                <span className="text-[11px] font-medium text-slate-800 dark:text-slate-100 leading-tight line-clamp-1 w-full">
                  {item.title}
                </span>
              </a>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  aria-label={`Edit ${item.title}`}
                  className="w-full py-1 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 text-[10px] font-medium text-sky-700 dark:text-sky-400 inline-flex items-center justify-center gap-1"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
