import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FolderPlus,
  Globe,
  Image as ImageIcon,
  Monitor,
  Pin,
  Search,
  Smartphone,
  Tablet,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  AccentColor,
  AppCategory,
  AppIconName,
  AppLinkItem,
  ButtonSize,
} from '../types/dashboard';
import type { ButtonInput } from '../hooks/useDashboardStore';
import { sanitizeIconImageUrl } from '../shared/sanitizeDashboard';
import { COLOR_THEME_LIST } from '../utils/colors';
import {
  buildFaviconUrl,
  isUploadedDataIcon,
  processUploadedIconFile,
} from '../utils/customIcon';
import { APP_ICON_OPTIONS, AppIcon } from '../utils/icons';
import { isValidAppUrl, normalizeAppUrl } from '../utils/url';
import { AppButtonPreview } from './AppButtonCard';

interface ButtonEditorModalProps {
  isOpen: boolean;
  editingButton: AppLinkItem | null;
  categories: AppCategory[];
  defaultCategoryId?: string;
  onClose: () => void;
  onSave: (input: ButtonInput, editingId?: string) => void;
  onDelete?: (id: string) => void;
  onQuickAddCategory: (name: string) => AppCategory;
}

export const ButtonEditorModal: React.FC<ButtonEditorModalProps> = ({
  isOpen,
  editingButton,
  categories,
  defaultCategoryId,
  onClose,
  onSave,
  onDelete,
  onQuickAddCategory,
}) => {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [icon, setIcon] = useState<AppIconName>('heart-pulse');
  const [iconMode, setIconMode] = useState<'symbol' | 'custom'>('symbol');
  const [customIconUrl, setCustomIconUrl] = useState('');
  const [uploadingIcon, setUploadingIcon] = useState(false);
  const [color, setColor] = useState<AccentColor>('sky');
  const [size, setSize] = useState<ButtonSize>('standard');
  const [pinned, setPinned] = useState(false);
  const [hideOnMobile, setHideOnMobile] = useState(false);
  const [hideOnTablet, setHideOnTablet] = useState(false);
  const [accessNote, setAccessNote] = useState('');

  const [iconSearch, setIconSearch] = useState('');
  const [showNewCategoryInput, setShowNewCategoryInput] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingButton) {
      setTitle(editingButton.title);
      setUrl(editingButton.url);
      setDescription(editingButton.description);
      setCategoryId(editingButton.categoryId);
      setIcon(editingButton.icon);
      const existingCustom = editingButton.customIconUrl || '';
      setCustomIconUrl(existingCustom);
      setIconMode(existingCustom ? 'custom' : 'symbol');
      setColor(editingButton.color);
      setSize(editingButton.size);
      setPinned(editingButton.pinned);
      setHideOnMobile(Boolean(editingButton.hideOnMobile));
      setHideOnTablet(Boolean(editingButton.hideOnTablet));
      setAccessNote(editingButton.accessNote || '');
    } else {
      setTitle('');
      setUrl('');
      setDescription('');
      setCategoryId(defaultCategoryId || categories[0]?.id || '');
      setIcon('heart-pulse');
      setCustomIconUrl('');
      setIconMode('symbol');
      setColor('sky');
      setSize('standard');
      setPinned(false);
      setHideOnMobile(false);
      setHideOnTablet(false);
      setAccessNote('');
    }
    setUploadingIcon(false);
    setIconSearch('');
    setShowNewCategoryInput(false);
    setNewCategoryName('');
    setErrorMessage('');
    setConfirmDelete(false);
  }, [isOpen, editingButton, defaultCategoryId, categories]);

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

  const currentCategoryName =
    categories.find((c) => c.id === categoryId)?.name || categories[0]?.name || 'General';

  const handleCreateInlineCategory = () => {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const created = onQuickAddCategory(trimmed);
    setCategoryId(created.id);
    setNewCategoryName('');
    setShowNewCategoryInput(false);
  };

  const safePreviewCustomIcon =
    iconMode === 'custom' ? sanitizeIconImageUrl(customIconUrl) : '';

  const handleIconFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingIcon(true);
    setErrorMessage('');
    try {
      const dataUrl = await processUploadedIconFile(file);
      setCustomIconUrl(dataUrl);
      setIconMode('custom');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Could not load that icon image.');
    } finally {
      setUploadingIcon(false);
    }
  };

  const handleAutoFavicon = () => {
    const favicon = buildFaviconUrl(url);
    if (!favicon) {
      setErrorMessage(
        'Enter a valid application URL first (e.g., https://mdcalc.com) to load its site icon.'
      );
      return;
    }
    setCustomIconUrl(favicon);
    setIconMode('custom');
    setErrorMessage('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('Enter a button title so staff can recognize this application.');
      return;
    }
    if (!url.trim() || !isValidAppUrl(url)) {
      setErrorMessage(
        'Enter a valid application link (e.g., https://ehr.hospital.local, mdcalc.com, or /portal).'
      );
      return;
    }
    const resolvedCategory = categoryId || categories[0]?.id;
    if (!resolvedCategory) {
      setErrorMessage('Select or create a category for this button.');
      return;
    }

    const resolvedCustomIcon =
      iconMode === 'custom' ? sanitizeIconImageUrl(customIconUrl) : '';

    if (iconMode === 'custom' && customIconUrl.trim() && !resolvedCustomIcon) {
      setErrorMessage(
        'Custom icon must be an uploaded image or a valid URL starting with https://, http://, or /.'
      );
      return;
    }

    onSave(
      {
        title: title.trim(),
        url: normalizeAppUrl(url),
        description: description.trim(),
        categoryId: resolvedCategory,
        icon,
        customIconUrl: resolvedCustomIcon,
        color,
        size,
        pinned,
        hideOnMobile,
        hideOnTablet,
        accessNote: accessNote.trim(),
      },
      editingButton?.id
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="button-editor-title"
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2
              id="button-editor-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              {editingButton ? 'Customize Application Button' : 'Add Linked Application Button'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Configure the link, icon, color, and placement on your CCU Ward dashboard.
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
        <form id="button-editor-form" onSubmit={handleSubmit} className="overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
          {/* Live Preview Stage */}
          <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4 border border-slate-200/80 dark:border-slate-800">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Live button preview
              </span>
              <span className="text-xs text-slate-400 dark:text-slate-500">
                {size === 'wide' ? 'Wide (2 columns)' : 'Standard (1 column)'}
              </span>
            </div>
            <div className={size === 'wide' ? 'max-w-lg' : 'max-w-sm'}>
              <AppButtonPreview
                title={title}
                url={url || 'https://app.hospital.local'}
                description={description}
                icon={icon}
                customIconUrl={safePreviewCustomIcon}
                color={color}
                accessNote={accessNote}
                categoryName={currentCategoryName}
                pinned={pinned}
                hideOnMobile={hideOnMobile}
                hideOnTablet={hideOnTablet}
              />
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              {errorMessage}
            </div>
          )}

          {/* Core Link Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="btn-title"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Button Title *
              </label>
              <input
                id="btn-title"
                type="text"
                maxLength={64}
                required
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="e.g., Central Telemetry Viewer"
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div>
              <label
                htmlFor="btn-url"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Application URL *
              </label>
              <input
                id="btn-url"
                type="text"
                required
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (errorMessage) setErrorMessage('');
                }}
                placeholder="https://ehr.hospital.local or mdcalc.com"
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="btn-desc"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="btn-desc"
              rows={3}
              maxLength={600}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Full description or instructions shown on the application card (e.g., 12-lead ECG archive, waveforms, and bedside guidelines)"
              className="w-full px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
            />
          </div>

          {/* Category + Access Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="btn-category"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Category
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewCategoryInput((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300"
                >
                  <FolderPlus className="w-3.5 h-3.5" />
                  <span>{showNewCategoryInput ? 'Cancel' : 'New category'}</span>
                </button>
              </div>

              {showNewCategoryInput ? (
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={48}
                    value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleCreateInlineCategory();
                      }
                    }}
                    placeholder="Category name..."
                    className="flex-1 min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={handleCreateInlineCategory}
                    className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-lg text-xs font-medium bg-slate-900 text-white hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 whitespace-nowrap shrink-0"
                  >
                    Create
                  </button>
                </div>
              ) : (
                <select
                  id="btn-category"
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label
                htmlFor="btn-note"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Access Note (Optional)
              </label>
              <input
                id="btn-note"
                type="text"
                maxLength={40}
                value={accessNote}
                onChange={(e) => setAccessNote(e.target.value)}
                placeholder="e.g., Intranet, VPN, SSO, Bedside PC"
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          {/* Width + Pinning */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Button Width
              </span>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setSize('standard')}
                  className={`min-h-[36px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    size === 'standard'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Standard
                </button>
                <button
                  type="button"
                  onClick={() => setSize('wide')}
                  className={`min-h-[36px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    size === 'wide'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  Wide (2 Columns)
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPinned((p) => !p)}
              aria-pressed={pinned}
              className={`min-h-[44px] px-4 rounded-lg border text-sm font-medium inline-flex items-center justify-between transition-colors ${
                pinned
                  ? 'border-sky-300 dark:border-sky-700 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-200'
                  : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Pin className="w-4 h-4" />
                <span>Pin to Quick Access</span>
              </span>
              <span className="text-xs font-mono">{pinned ? 'Pinned' : 'Off'}</span>
            </button>
          </div>

          {/* Device Visibility (Desktop always visible; optional hide on Mobile / Tablet) */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Device Visibility
              </span>
              <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                <Monitor className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" aria-hidden="true" />
                <span>Always visible on Desktop</span>
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setHideOnMobile((v) => !v)}
                aria-pressed={hideOnMobile}
                className={`min-h-[44px] px-4 rounded-lg border text-sm font-medium inline-flex items-center justify-between gap-2 transition-colors ${
                  hideOnMobile
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/45 text-amber-900 dark:text-amber-200'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Smartphone className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Hide on Mobile</span>
                </span>
                <span className="text-xs font-mono whitespace-nowrap">
                  {hideOnMobile ? 'Hidden' : 'Visible'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setHideOnTablet((v) => !v)}
                aria-pressed={hideOnTablet}
                className={`min-h-[44px] px-4 rounded-lg border text-sm font-medium inline-flex items-center justify-between gap-2 transition-colors ${
                  hideOnTablet
                    ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/45 text-amber-900 dark:text-amber-200'
                    : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-900'
                }`}
              >
                <span className="inline-flex items-center gap-2 whitespace-nowrap">
                  <Tablet className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Hide on Tablet</span>
                </span>
                <span className="text-xs font-mono whitespace-nowrap">
                  {hideOnTablet ? 'Hidden' : 'Visible'}
                </span>
              </button>
            </div>
          </div>

          {/* Icon Source Selector (Built-in vs Custom Upload / URL) */}
          <div className="space-y-3">
            <div>
              <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
                Application Icon Source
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
                  <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Built-in Icon</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIconMode('custom')}
                  className={`min-h-[38px] px-3 text-xs font-medium rounded-md inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    iconMode === 'custom'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>Custom Icon / Upload</span>
                </button>
              </div>
            </div>

            {iconMode === 'custom' && (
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
                        alt="Uploaded custom app icon"
                        className="w-8 h-8 rounded-md object-contain bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-0.5 shrink-0"
                      />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-200 truncate">
                        Custom icon uploaded (saved offline-ready)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCustomIconUrl('')}
                      className="min-h-[32px] px-2.5 rounded-md text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/50 whitespace-nowrap shrink-0"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div>
                    <label
                      htmlFor="btn-custom-icon-url"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                    >
                      Or paste Icon Image URL
                    </label>
                    <input
                      id="btn-custom-icon-url"
                      type="text"
                      value={customIconUrl}
                      onChange={(e) => {
                        setCustomIconUrl(e.target.value);
                        if (errorMessage) setErrorMessage('');
                      }}
                      placeholder="https://example.com/app-icon.png"
                      className="w-full min-h-[42px] sm:min-h-[38px] px-3 py-2 text-base sm:text-sm font-mono rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                  </div>
                )}

                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Supports PNG, JPG, WebP, SVG, or ICO. If an external URL cannot load, the fallback icon below is used automatically.
                </p>
              </div>
            )}
          </div>

          {/* Color Picker */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-2">
              {iconMode === 'custom' ? 'Card Accent & Fallback Color' : 'Button Accent Color'}
            </span>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
              {COLOR_THEME_LIST.map((theme) => {
                const selected = color === theme.id;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => setColor(theme.id)}
                    title={theme.label}
                    aria-label={`Select ${theme.label} color`}
                    aria-pressed={selected}
                    className={`min-h-[44px] sm:min-h-[40px] rounded-lg border flex flex-col items-center justify-center gap-1 transition-colors ${
                      selected
                        ? 'border-slate-900 dark:border-white bg-slate-100 dark:bg-slate-800'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <span className={`w-5 h-5 sm:w-4 sm:h-4 rounded-full ${theme.swatch}`} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Icon Picker */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                {iconMode === 'custom' ? 'Fallback Clinical & Utility Icon' : 'Clinical & Utility Icon'}
              </span>
              <div className="relative w-full sm:w-52">
                <Search
                  className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={iconSearch}
                  onChange={(e) => setIconSearch(e.target.value)}
                  placeholder="Filter icons..."
                  aria-label="Filter icons"
                  className="w-full min-h-[40px] sm:min-h-[32px] pl-8 pr-2.5 text-base sm:text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5 max-h-48 overflow-y-auto p-1.5 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/70 dark:bg-slate-950/60">
              {filteredIcons.map((opt) => {
                const isSelected = icon === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setIcon(opt.name)}
                    title={opt.label}
                    aria-pressed={isSelected}
                    className={`min-h-[54px] sm:min-h-[48px] px-1.5 py-2 rounded-lg flex flex-col items-center justify-center gap-1 text-[11px] transition-colors ${
                      isSelected
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
                    }`}
                  >
                    <AppIcon name={opt.name} className="w-5 h-5 sm:w-4 sm:h-4 shrink-0" />
                    <span className="truncate max-w-full leading-tight">
                      {opt.label.split(' ')[0]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </form>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 shrink-0">
          <div>
            {editingButton && onDelete && (
              confirmDelete ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onDelete(editingButton.id);
                      onClose();
                    }}
                    className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 transition-colors whitespace-nowrap"
                  >
                    Confirm Delete
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="min-h-[44px] sm:min-h-[40px] px-3 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 whitespace-nowrap"
                  >
                    Keep
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[44px] sm:min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 transition-colors whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              )
            )}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[40px] px-4 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="button-editor-form"
              className="min-h-[44px] sm:min-h-[40px] px-5 rounded-lg text-sm font-medium bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
            >
              {editingButton ? 'Save Changes' : 'Add Button'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
