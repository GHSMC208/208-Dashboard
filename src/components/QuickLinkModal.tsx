import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe, Image as ImageIcon, Search, Trash2, Upload, X } from 'lucide-react';
import type { AccentColor, AppIconName, QuickLinkItem } from '../types/dashboard';
import type { QuickLinkInput } from '../hooks/useDashboardStore';
import { COLOR_THEMES, COLOR_THEME_LIST } from '../utils/colors';
import {
  buildFaviconUrl,
  isUploadedDataIcon,
  processUploadedIconFile,
} from '../utils/customIcon';
import { APP_ICON_OPTIONS, AppIcon } from '../utils/icons';
import { isValidAppUrl, normalizeAppUrl } from '../utils/url';
import { sanitizeIconImageUrl } from '../shared/sanitizeDashboard';

interface QuickLinkModalProps {
  isOpen: boolean;
  editingLink: QuickLinkItem | null;
  onClose: () => void;
  onSave: (input: QuickLinkInput, editingId?: string) => void;
  onDelete?: (id: string) => void;
}

export const QuickLinkModal: React.FC<QuickLinkModalProps> = ({
  isOpen,
  editingLink,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [icon, setIcon] = useState<AppIconName>('globe');
  const [color, setColor] = useState<AccentColor>('sky');
  const [iconMode, setIconMode] = useState<'symbol' | 'image'>('symbol');
  const [customIconUrl, setCustomIconUrl] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [previewImgFailed, setPreviewImgFailed] = useState(false);

  const [iconSearch, setIconSearch] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingLink) {
      setTitle(editingLink.title);
      setUrl(editingLink.url);
      setIcon(editingLink.icon);
      setColor(editingLink.color);
      const existingCustom = editingLink.customIconUrl || '';
      setCustomIconUrl(existingCustom);
      setIconMode(existingCustom ? 'image' : 'symbol');
    } else {
      setTitle('');
      setUrl('');
      setIcon('globe');
      setColor('sky');
      setCustomIconUrl('');
      setIconMode('symbol');
    }
    setUploadingIcon(false);
    setPreviewImgFailed(false);
    setIconSearch('');
    setErrorMessage('');
    setConfirmDelete(false);
  }, [isOpen, editingLink]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredIcons = useMemo(() => {
    const q = iconSearch.trim().toLowerCase();
    if (!q) return APP_ICON_OPTIONS;
    return APP_ICON_OPTIONS.filter(
      (opt) => opt.label.toLowerCase().includes(q) || opt.name.toLowerCase().includes(q)
    );
  }, [iconSearch]);

  if (!isOpen) return null;

  const theme = COLOR_THEMES[color] || COLOR_THEMES.sky;
  const safePreviewImage =
    iconMode === 'image' ? sanitizeIconImageUrl(customIconUrl) : '';

  const handleIconFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingIcon(true);
    setErrorMessage('');
    try {
      const dataUrl = await processUploadedIconFile(file);
      setCustomIconUrl(dataUrl);
      setIconMode('image');
      setPreviewImgFailed(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not load that icon image.');
    } finally {
      setUploadingIcon(false);
    }
  };

  const handleAutoFavicon = () => {
    const favicon = buildFaviconUrl(url);
    if (!favicon) {
      setErrorMessage('Enter a valid website URL first (e.g., https://mdcalc.com) to load its site icon.');
      return;
    }
    setCustomIconUrl(favicon);
    setIconMode('image');
    setPreviewImgFailed(false);
    setErrorMessage('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('Enter a short label for this website quick link.');
      return;
    }
    if (!url.trim() || !isValidAppUrl(url)) {
      setErrorMessage('Enter a valid website URL (e.g., https://mdcalc.com or /portal).');
      return;
    }

    const resolvedCustomIcon =
      iconMode === 'image' ? sanitizeIconImageUrl(customIconUrl) : '';

    if (iconMode === 'image' && customIconUrl.trim() && !resolvedCustomIcon) {
      setErrorMessage(
        'Custom icon must be an uploaded image or a valid URL starting with https://, http://, or /.'
      );
      return;
    }

    onSave(
      {
        title: title.trim(),
        url: normalizeAppUrl(url),
        icon,
        color,
        customIconUrl: resolvedCustomIcon,
      },
      editingLink?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-link-modal-title"
    >
      <div
        className="w-full max-w-xl max-h-[92dvh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2
              id="quick-link-modal-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {editingLink ? 'Edit Quick Link' : 'Add Quick Link'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize a website icon for the right-side Quick Links dock.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form
          id="quick-link-form"
          onSubmit={handleSubmit}
          className="overflow-y-auto px-4 sm:px-6 py-5 space-y-5"
        >
          {/* Live Tile Preview */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Live Quick Link Preview
              </span>
              <p className="text-xs text-slate-400 dark:text-slate-500 truncate">
                {url.trim() || 'https://website.example'}
              </p>
            </div>
            <div className="w-24 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2.5 flex flex-col items-center gap-1.5 shadow-xs shrink-0">
              <div
                className={`w-11 h-11 rounded-xl flex items-center justify-center overflow-hidden ${
                  safePreviewImage && !previewImgFailed
                    ? 'bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
                    : `${theme.iconBg} ${theme.iconText}`
                }`}
              >
                {safePreviewImage && !previewImgFailed ? (
                  <img
                    src={safePreviewImage}
                    alt={title || 'Website icon preview'}
                    referrerPolicy="no-referrer"
                    onError={() => setPreviewImgFailed(true)}
                    className="w-7 h-7 object-contain"
                  />
                ) : (
                  <AppIcon name={icon} className="w-5 h-5" />
                )}
              </div>
              <span className="text-[11px] font-medium text-slate-800 dark:text-slate-100 text-center line-clamp-1 max-w-full">
                {title.trim() || 'Website'}
              </span>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              {errorMessage}
            </div>
          )}

          {/* Title & Website URL */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label
                htmlFor="qlink-title"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Website Label *
              </label>
              <input
                id="qlink-title"
                type="text"
                maxLength={48}
                required
                autoFocus
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="e.g., MDCalc, UpToDate, MOH Portal"
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label
                htmlFor="qlink-url"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Website URL *
              </label>
              <input
                id="qlink-url"
                type="text"
                required
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="https://mdcalc.com"
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Icon Style Selector */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              Icon Source
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setIconMode('symbol')}
                className={`min-h-[38px] px-3 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  iconMode === 'symbol'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Icon & Color</span>
              </button>
              <button
                type="button"
                onClick={() => setIconMode('image')}
                className={`min-h-[38px] px-3 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  iconMode === 'image'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Custom Icon / Upload</span>
              </button>
            </div>
          </div>

          {iconMode === 'image' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/60 p-3.5 space-y-3">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,.ico"
                onChange={handleIconFileChange}
                className="hidden"
              />

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={uploadingIcon}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[40px] px-3.5 rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-60 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{uploadingIcon ? 'Processing...' : 'Upload Icon Image'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleAutoFavicon}
                  className="min-h-[40px] px-3.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Globe className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
                  <span>Auto-fill Site Icon</span>
                </button>
              </div>

              {isUploadedDataIcon(customIconUrl) ? (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={customIconUrl}
                      alt="Uploaded custom website icon"
                      className="w-8 h-8 rounded-md object-contain bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 shrink-0"
                    />
                    <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                      Custom icon uploaded (saved offline-ready)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomIconUrl('');
                      setPreviewImgFailed(false);
                    }}
                    className="min-h-[32px] px-2.5 rounded-md text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50 whitespace-nowrap shrink-0"
                  >
                    Remove
                  </button>
                </div>
              ) : (
                <div>
                  <label
                    htmlFor="qlink-custom-icon"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                  >
                    Or paste Icon Image URL
                  </label>
                  <input
                    id="qlink-custom-icon"
                    type="text"
                    value={customIconUrl}
                    onChange={(e) => {
                      setCustomIconUrl(e.target.value);
                      setPreviewImgFailed(false);
                      if (errorMessage) setErrorMessage('');
                    }}
                    placeholder="https://example.com/favicon.png"
                    className="w-full min-h-[42px] sm:min-h-[38px] px-3 py-2 text-base sm:text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              )}

              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Supports PNG, JPG, WebP, SVG, or ICO. If an external logo cannot load offline, the fallback icon and color below are shown automatically.
              </p>
            </div>
          )}

          {/* Accent Color Picker */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              {iconMode === 'image' ? 'Fallback Icon Color' : 'Icon Accent Color'}
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {COLOR_THEME_LIST.map((item) => {
                const selected = color === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setColor(item.id)}
                    title={item.label}
                    aria-label={`Select ${item.label} color`}
                    aria-pressed={selected}
                    className={`min-h-[42px] sm:min-h-[38px] rounded-lg border flex items-center justify-center transition-colors ${
                      selected
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className={`w-5 h-5 sm:w-4 sm:h-4 rounded-full ${item.swatch}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon Symbol Picker */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {iconMode === 'image' ? 'Fallback Symbol' : 'Choose Website Icon'}
              </span>
              <div className="relative w-full sm:w-48">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={iconSearch}
                  onChange={(e) => setIconSearch(e.target.value)}
                  placeholder="Filter icons..."
                  aria-label="Filter quick link icons"
                  className="w-full min-h-[38px] sm:min-h-[32px] pl-8 pr-2.5 text-sm sm:text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 max-h-44 overflow-y-auto p-1.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/70 dark:bg-slate-950/60">
              {filteredIcons.map((opt) => {
                const isSelected = icon === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setIcon(opt.name)}
                    title={opt.label}
                    aria-pressed={isSelected}
                    className={`min-h-[50px] sm:min-h-[44px] px-1.5 py-1.5 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                      isSelected
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <AppIcon name={opt.name} className="w-4 h-4 shrink-0" />
                    <span className="truncate max-w-full leading-tight">
                      {opt.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </form>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 shrink-0">
          <div>
            {editingLink &&
              onDelete &&
              (confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(editingLink.id);
                      onClose();
                    }}
                    className="min-h-[40px] px-3.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 whitespace-nowrap"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[40px] px-3 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              ))}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] sm:min-h-[38px] px-4 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="quick-link-form"
              className="min-h-[42px] sm:min-h-[38px] px-4 rounded-lg text-sm font-medium bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white whitespace-nowrap"
            >
              {editingLink ? 'Save Changes' : 'Add Quick Link'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
