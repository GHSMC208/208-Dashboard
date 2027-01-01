import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  CopyPlus,
  GripVertical,
  Pencil,
  Pin,
  Smartphone,
  Tablet,
  Trash2,
} from 'lucide-react';
import type { AppLinkItem, GridDensity } from '../types/dashboard';
import { COLOR_THEMES } from '../utils/colors';
import { getDeviceVisibilityLabel } from '../utils/device';
import { AppIcon } from '../utils/icons';
import { getDisplayHost, normalizeAppUrl } from '../utils/url';

interface AppButtonCardProps {
  item: AppLinkItem;
  categoryName?: string;
  density: GridDensity;
  showUrls: boolean;
  openInNewTab: boolean;
  isAdmin: boolean;
  isCustomizing: boolean;
  hiddenOnCurrentDevice?: boolean;
  canMovePrev: boolean;
  canMoveNext: boolean;
  isDragging?: boolean;
  isDragOver?: boolean;
  onLaunch: (id: string) => void;
  onEdit: (item: AppLinkItem) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
  onTogglePin: (id: string) => void;
  onToggleDeviceVisibility?: (id: string, target: 'mobile' | 'tablet') => void;
  onMovePrev: () => void;
  onMoveNext: () => void;
  onCopyUrl: (url: string, title: string) => void;
  onDragStart?: (id: string) => void;
  onDragOver?: (e: React.DragEvent, id: string) => void;
  onDrop?: (id: string) => void;
  onDragEnd?: () => void;
}

interface AppCardIconProps {
  icon: AppLinkItem['icon'];
  customIconUrl?: string;
  color: AppLinkItem['color'];
  boxClass: string;
  iconSizeClass: string;
  hoverScale?: boolean;
}

const AppCardIcon: React.FC<AppCardIconProps> = ({
  icon,
  customIconUrl,
  color,
  boxClass,
  iconSizeClass,
  hoverScale = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [customIconUrl]);

  const theme = COLOR_THEMES[color] || COLOR_THEMES.sky;
  const hasCustomImage = Boolean(customIconUrl && customIconUrl.trim() && !imgFailed);

  return (
    <div
      className={`${boxClass} flex items-center justify-center overflow-hidden shrink-0 ${
        hoverScale ? 'transition-transform duration-150 group-hover:scale-[1.03]' : ''
      } ${
        hasCustomImage
          ? 'bg-white/95 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-xs'
          : `${theme.iconBg} ${theme.iconText}`
      }`}
    >
      {hasCustomImage ? (
        <img
          src={customIconUrl}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain p-1.5"
        />
      ) : (
        <AppIcon name={icon} className={iconSizeClass} />
      )}
    </div>
  );
};

export const AppButtonCard: React.FC<AppButtonCardProps> = ({
  item,
  categoryName,
  density,
  showUrls,
  openInNewTab,
  isAdmin,
  isCustomizing,
  hiddenOnCurrentDevice = false,
  canMovePrev,
  canMoveNext,
  isDragging = false,
  isDragOver = false,
  onLaunch,
  onEdit,
  onDelete,
  onDuplicate,
  onTogglePin,
  onToggleDeviceVisibility,
  onMovePrev,
  onMoveNext,
  onCopyUrl,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
}) => {
  const [copied, setCopied] = useState(false);
  const theme = COLOR_THEMES[item.color] || COLOR_THEMES.sky;
  const safeHref = normalizeAppUrl(item.url) || '#';
  const displayHost = getDisplayHost(item.url);

  const paddingClass =
    density === 'compact' ? 'p-3.5' : density === 'touch' ? 'p-5' : 'p-4';
  const iconBoxClass =
    density === 'compact'
      ? 'w-10 h-10 sm:w-9 sm:h-9 rounded-lg'
      : density === 'touch'
        ? 'w-12 h-12 rounded-xl'
        : 'w-11 h-11 sm:w-10 sm:h-10 rounded-xl sm:rounded-lg';
  const iconSizeClass =
    density === 'compact'
      ? 'w-5 h-5 sm:w-4 sm:h-4'
      : density === 'touch'
        ? 'w-6 h-6'
        : 'w-5 h-5';
  const titleClass =
    density === 'compact'
      ? 'text-[15px] sm:text-sm font-semibold'
      : density === 'touch'
        ? 'text-base font-semibold'
        : 'text-[15px] font-semibold';

  const spanClass = item.size === 'wide' ? 'sm:col-span-2' : 'col-span-1';

  const visibilityLabel = getDeviceVisibilityLabel(item);

  const metadataParts: string[] = [];
  if (categoryName) metadataParts.push(categoryName);
  if (showUrls && displayHost) metadataParts.push(displayHost);
  if (item.accessNote) metadataParts.push(item.accessNote);
  if (isAdmin && visibilityLabel) metadataParts.push(visibilityLabel);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    onCopyUrl(safeHref, item.title);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const canEditLayout = isAdmin && isCustomizing;

  return (
    <div
      draggable={canEditLayout}
      onDragStart={() => {
        if (!canEditLayout) return;
        onDragStart?.(item.id);
      }}
      onDragOver={(e) => {
        if (!canEditLayout) return;
        e.preventDefault();
        onDragOver?.(e, item.id);
      }}
      onDrop={(e) => {
        if (!canEditLayout) return;
        e.preventDefault();
        onDrop?.(item.id);
      }}
      onDragEnd={() => onDragEnd?.()}
      className={[
        'group relative flex flex-col justify-between rounded-xl border overflow-hidden',
        theme.cardBg,
        'transition-[transform,border-color,opacity,box-shadow] duration-150 ease-out',
        spanClass,
        canEditLayout
          ? `cursor-grab active:cursor-grabbing ${
              hiddenOnCurrentDevice
                ? 'border-dashed border-amber-400 dark:border-amber-600'
                : 'border-slate-300 dark:border-slate-700'
            }`
          : `${theme.cardBorder} ${theme.cardHoverBorder} hover:-translate-y-0.5`,
        isDragging ? 'opacity-40 scale-[0.98]' : hiddenOnCurrentDevice && canEditLayout ? 'opacity-80' : 'opacity-100',
        isDragOver ? 'ring-2 ring-sky-500 border-sky-500 dark:border-sky-400' : '',
      ].join(' ')}
    >
      <div
        className={`h-1 w-full bg-gradient-to-r ${theme.topAccentBar} shrink-0`}
        aria-hidden="true"
      />
      {canEditLayout ? (
        <div className={`${paddingClass} flex flex-col gap-3 flex-1`}>
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <AppCardIcon
                icon={item.icon}
                customIconUrl={item.customIconUrl}
                color={item.color}
                boxClass={iconBoxClass}
                iconSizeClass={iconSizeClass}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <h3 className={`${titleClass} text-slate-900 dark:text-slate-100 truncate`}>
                    {item.title}
                  </h3>
                  {item.pinned && (
                    <Pin
                      className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0"
                      aria-label="Pinned"
                    />
                  )}
                </div>
                {item.description && (
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line break-words">
                    {item.description}
                  </p>
                )}
              </div>
            </div>
            <div
              className="text-slate-400 dark:text-slate-500 p-1 shrink-0"
              title="Drag to reorder"
              aria-hidden="true"
            >
              <GripVertical className="w-4 h-4" />
            </div>
          </div>

          {metadataParts.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 font-mono">
              {metadataParts.map((part, index) => (
                <React.Fragment key={`${part}-${index}`}>
                  {index > 0 && <span aria-hidden="true">·</span>}
                  <span className="truncate max-w-[200px]">{part}</span>
                </React.Fragment>
              ))}
            </div>
          )}

          {/* Quick Device Visibility Toggles in Customize Mode */}
          {onToggleDeviceVisibility && (
            <div className="flex items-center gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => onToggleDeviceVisibility(item.id, 'mobile')}
                aria-pressed={Boolean(item.hideOnMobile)}
                title={
                  item.hideOnMobile
                    ? 'Hidden on Mobile (click to show on Mobile)'
                    : 'Visible on Mobile (click to hide on Mobile)'
                }
                className={`flex-1 min-h-[34px] px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  item.hideOnMobile
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200'
                    : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{item.hideOnMobile ? 'Mobile: Hidden' : 'Mobile: On'}</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleDeviceVisibility(item.id, 'tablet')}
                aria-pressed={Boolean(item.hideOnTablet)}
                title={
                  item.hideOnTablet
                    ? 'Hidden on Tablet (click to show on Tablet)'
                    : 'Visible on Tablet (click to hide on Tablet)'
                }
                className={`flex-1 min-h-[34px] px-2.5 rounded-lg border text-[11px] font-medium inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  item.hideOnTablet
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200'
                    : 'border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Tablet className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{item.hideOnTablet ? 'Tablet: Hidden' : 'Tablet: On'}</span>
              </button>
            </div>
          )}

          {/* Customize Mode Action Footer */}
          <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onMovePrev}
                disabled={!canMovePrev}
                aria-label={`Move ${item.title} earlier`}
                title="Move left"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onMoveNext}
                disabled={!canMoveNext}
                aria-label={`Move ${item.title} later`}
                title="Move right"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onTogglePin(item.id)}
                aria-label={item.pinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
                title={item.pinned ? 'Unpin' : 'Pin to Quick Access'}
                className={`min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg transition-colors ${
                  item.pinned
                    ? 'text-sky-700 bg-sky-50 dark:text-sky-300 dark:bg-sky-950/70'
                    : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Pin className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicate(item.id)}
                aria-label={`Duplicate ${item.title}`}
                title="Duplicate button"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                <CopyPlus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onEdit(item)}
                aria-label={`Edit ${item.title}`}
                title="Edit button"
                className="min-h-[36px] px-2.5 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 dark:text-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label={`Delete ${item.title}`}
                title="Remove button"
                className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-red-700 hover:bg-red-50 dark:text-slate-400 dark:hover:text-red-400 dark:hover:bg-red-950/50 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <>
          <a
            href={safeHref}
            target={openInNewTab ? '_blank' : '_self'}
            rel={openInNewTab ? 'noopener noreferrer' : undefined}
            onClick={() => onLaunch(item.id)}
            className={[
              `${paddingClass} flex flex-col justify-between gap-3 flex-1 rounded-xl`,
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-slate-950',
              theme.focusRing,
            ].join(' ')}
          >
            <div className="flex flex-col gap-2">
              <div className={`flex items-center gap-3.5 ${isAdmin ? 'pr-28 sm:pr-24' : 'pr-6'}`}>
                <AppCardIcon
                  icon={item.icon}
                  customIconUrl={item.customIconUrl}
                  color={item.color}
                  boxClass={iconBoxClass}
                  iconSizeClass={iconSizeClass}
                  hoverScale
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className={`${titleClass} text-slate-900 dark:text-white truncate`}>
                      {item.title}
                    </h3>
                    <ArrowUpRight
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${theme.subtleAccentText} opacity-80 group-hover:opacity-100`}
                      aria-hidden="true"
                    />
                  </div>
                </div>
              </div>
              {item.description && (
                <p className="text-[13px] sm:text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line break-words">
                  {item.description}
                </p>
              )}
            </div>

            {metadataParts.length > 0 && (
              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/70 text-[12px] text-slate-600 dark:text-slate-300">
                <div className="flex items-center gap-1.5 min-w-0 truncate">
                  {metadataParts.map((part, index) => (
                    <React.Fragment key={`${part}-${index}`}>
                      {index > 0 && <span aria-hidden="true">·</span>}
                      <span
                        className={`truncate ${
                          showUrls && part === displayHost ? 'font-mono text-[11px]' : ''
                        }`}
                      >
                        {part}
                      </span>
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}
          </a>

          {/* Admin-only Sibling Quick Controls (always clear & tappable on mobile touchscreens; hover-reveal on desktop) */}
          {isAdmin && (
            <div className="absolute top-3 right-2.5 sm:top-3.5 sm:right-3 z-10 flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100 transition-opacity duration-150">
              <button
                type="button"
                onClick={handleCopy}
                aria-label={`Copy URL for ${item.title}`}
                title="Copy link URL"
                className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-lg bg-white/95 dark:bg-slate-800/95 border border-slate-200/80 dark:border-slate-700 shadow-xs text-slate-600 dark:text-slate-200 hover:text-slate-900 hover:bg-white dark:hover:text-white dark:hover:bg-slate-700 transition-colors"
              >
                {copied ? <Check className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-emerald-600 dark:text-emerald-400" /> : <Copy className="w-4 h-4 sm:w-3.5 sm:h-3.5" />}
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTogglePin(item.id);
                }}
                aria-label={item.pinned ? `Unpin ${item.title}` : `Pin ${item.title}`}
                title={item.pinned ? 'Unpin' : 'Pin to Quick Access'}
                className={`w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-lg border shadow-xs transition-colors ${
                  item.pinned
                    ? 'border-sky-300 dark:border-sky-600 text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/90'
                    : 'border-slate-200/80 dark:border-slate-700 bg-white/95 dark:bg-slate-800/95 text-slate-600 dark:text-slate-200 hover:text-slate-900 hover:bg-white dark:hover:text-white dark:hover:bg-slate-700'
                }`}
              >
                <Pin className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(item);
                }}
                aria-label={`Edit ${item.title}`}
                title="Edit button"
                className="w-9 h-9 sm:w-8 sm:h-8 inline-flex items-center justify-center rounded-lg bg-white/95 dark:bg-slate-800/95 border border-slate-200/80 dark:border-slate-700 shadow-xs text-slate-600 dark:text-slate-200 hover:text-slate-900 hover:bg-white dark:hover:text-white dark:hover:bg-slate-700 transition-colors"
              >
                <Pencil className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              </button>
            </div>
          )}

          {item.pinned && (
            <div
              className={`pointer-events-none absolute top-4 right-3.5 ${
                isAdmin ? 'hidden sm:block sm:group-hover:opacity-0 sm:group-focus-within:opacity-0' : ''
              } ${theme.subtleAccentText} opacity-85 transition-opacity duration-150`}
              aria-hidden="true"
            >
              <Pin className="w-3.5 h-3.5" />
            </div>
          )}
        </>
      )}
    </div>
  );
};

interface AppButtonPreviewProps {
  title: string;
  url: string;
  description: string;
  icon: AppLinkItem['icon'];
  customIconUrl?: string;
  color: AppLinkItem['color'];
  accessNote: string;
  categoryName: string;
  pinned: boolean;
  hideOnMobile?: boolean;
  hideOnTablet?: boolean;
}

export const AppButtonPreview: React.FC<AppButtonPreviewProps> = ({
  title,
  url,
  description,
  icon,
  customIconUrl,
  color,
  accessNote,
  categoryName,
  pinned,
  hideOnMobile = false,
  hideOnTablet = false,
}) => {
  const theme = COLOR_THEMES[color] || COLOR_THEMES.sky;
  const host = getDisplayHost(url);
  const visibilityLabel = getDeviceVisibilityLabel({ hideOnMobile, hideOnTablet });
  const meta = [categoryName, host, accessNote.trim(), visibilityLabel].filter(Boolean) as string[];

  return (
    <div
      className={`rounded-xl border ${theme.cardBorder} ${theme.cardBg} overflow-hidden flex flex-col`}
    >
      <div
        className={`h-1 w-full bg-gradient-to-r ${theme.topAccentBar} shrink-0`}
        aria-hidden="true"
      />
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5 min-w-0">
            <AppCardIcon
              icon={icon}
              customIconUrl={customIconUrl}
              color={color}
              boxClass="w-10 h-10 rounded-lg"
              iconSizeClass="w-5 h-5"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {title.trim() || 'Application Name'}
                </span>
                <ArrowUpRight className={`w-4 h-4 shrink-0 ${theme.subtleAccentText}`} aria-hidden="true" />
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 leading-relaxed whitespace-pre-line break-words">
                {description.trim() || 'Full description of what this clinical tool opens'}
              </p>
            </div>
          </div>
          {pinned && <Pin className={`w-3.5 h-3.5 ${theme.subtleAccentText} shrink-0`} />}
        </div>
        {meta.length > 0 && (
          <div className="pt-2.5 border-t border-slate-200/60 dark:border-slate-800 flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400 truncate">
            {meta.map((part, index) => (
              <React.Fragment key={`${part}-${index}`}>
                {index > 0 && <span aria-hidden="true">·</span>}
                <span className={part === host ? 'font-mono text-[11px] truncate' : 'truncate'}>
                  {part}
                </span>
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
