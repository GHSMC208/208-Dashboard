import React, { useEffect, useRef, useState } from 'react';
import { Download, RotateCcw, Upload, X } from 'lucide-react';
import type { DashboardSettings, GridDensity, ThemeMode } from '../types/dashboard';

interface SettingsModalProps {
  isOpen: boolean;
  settings: DashboardSettings;
  storageMode?: 'redis' | 'local-file' | 'vercel-tmp';
  onClose: () => void;
  onUpdateSettings: (partial: Partial<DashboardSettings>) => void;
  onExportJson: () => string;
  onImportJson: (json: string) => { ok: boolean; error?: string };
  onResetDefaults: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  settings,
  storageMode = 'local-file',
  onClose,
  onUpdateSettings,
  onExportJson,
  onImportJson,
  onResetDefaults,
}) => {
  const [wardName, setWardName] = useState(settings.wardName);
  const [stationSubtitle, setStationSubtitle] = useState(settings.stationSubtitle);
  const [importError, setImportError] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setWardName(settings.wardName);
    setStationSubtitle(settings.stationSubtitle);
    setImportError('');
    setConfirmReset(false);
  }, [isOpen, settings]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveIdentity = () => {
    onUpdateSettings({
      wardName: wardName.trim() || 'CCU Ward',
      stationSubtitle: stationSubtitle.trim(),
    });
  };

  const handleDownloadBackup = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const slug = (settings.wardName || 'ccu-ward')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    link.href = url;
    link.download = `${slug || 'ccu-ward'}-dashboard-backup.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = onImportJson(text);
      if (!result.ok) {
        setImportError(result.error || 'Import failed.');
      } else {
        setImportError('');
        onClose();
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const densities: { id: GridDensity; label: string }[] = [
    { id: 'compact', label: 'Compact' },
    { id: 'comfortable', label: 'Comfortable' },
    { id: 'touch', label: 'Large Touch' },
  ];

  const themes: { id: ThemeMode; label: string }[] = [
    { id: 'light', label: 'Daylight' },
    { id: 'dark', label: 'Night Shift' },
    { id: 'system', label: 'System' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div
        className="w-full max-w-xl max-h-[92dvh] flex flex-col rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2
              id="settings-modal-title"
              className="text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Dashboard Settings & Backup
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Customize ward branding, button layout, and export configuration to other workstations.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-4 sm:px-6 py-5 space-y-6">
          {/* Ward Identity */}
          <section className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Ward Station Identity
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="ward-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Ward Name
                </label>
                <input
                  id="ward-name"
                  type="text"
                  maxLength={60}
                  value={wardName}
                  onChange={(e) => setWardName(e.target.value)}
                  onBlur={handleSaveIdentity}
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
              <div>
                <label
                  htmlFor="station-subtitle"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                >
                  Unit / Station Subtitle
                </label>
                <input
                  id="station-subtitle"
                  type="text"
                  maxLength={100}
                  value={stationSubtitle}
                  onChange={(e) => setStationSubtitle(e.target.value)}
                  onBlur={handleSaveIdentity}
                  placeholder="e.g., Coronary Care Unit · Bay 1–12"
                  className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
              </div>
            </div>
          </section>

          {/* Layout & Appearance */}
          <section className="space-y-4 pt-5 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Display & Launch Behavior
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Button Density
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {densities.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onUpdateSettings({ density: d.id })}
                      className={`min-h-[36px] px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        settings.density === d.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Shift Appearance
                </span>
                <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                  {themes.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: t.id })}
                      className={`min-h-[36px] px-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                        settings.theme === t.id
                          ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Open linked applications in a new tab
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Keeps your CCU Ward launcher open while working in clinical portals.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.openInNewTab}
                  onChange={(e) => onUpdateSettings({ openInNewTab: e.target.checked })}
                  className="w-4 h-4 accent-sky-700 rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-4 py-1 cursor-pointer">
                <div>
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Show destination hostname on buttons
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Displays clean domain addresses so staff can verify intranet vs external links.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.showUrls}
                  onChange={(e) => onUpdateSettings({ showUrls: e.target.checked })}
                  className="w-4 h-4 accent-sky-700 rounded cursor-pointer"
                />
              </label>
            </div>
          </section>

          {/* Workstation Backup & Restore */}
          <section className="space-y-3 pt-5 border-t border-slate-200 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Workstation Backup & Share
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Admin changes publish automatically to all ward workstations. Export a JSON file to keep a backup or clone this layout to another unit.
              </p>
            </div>

            {storageMode === 'vercel-tmp' && (
              <div className="rounded-lg border border-amber-200 dark:border-amber-900/70 bg-amber-50/70 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 leading-relaxed">
                Running on Vercel temporary storage. To keep edits permanently across redeployments and cold starts, connect an Upstash Redis database in Vercel (sets <code className="font-mono">UPSTASH_REDIS_REST_URL</code> and <code className="font-mono">UPSTASH_REDIS_REST_TOKEN</code>) and export a JSON backup below.
              </div>
            )}

            {importError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
              >
                {importError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="min-h-[40px] px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Download className="w-4 h-4" />
                <span>Export JSON Backup</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[40px] px-4 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <Upload className="w-4 h-4" />
                <span>Import Backup File</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </section>

          {/* Reset Section */}
          <section className="pt-5 border-t border-slate-200 dark:border-slate-800">
            {confirmReset ? (
              <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-red-800 dark:text-red-200">
                  Replace all custom buttons and categories with the default CCU starter set?
                </p>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onResetDefaults();
                      onClose();
                    }}
                    className="min-h-[36px] px-3.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 whitespace-nowrap"
                  >
                    Yes, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    Restore starter CCU presets
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Resets buttons and categories back to initial CCU Ward examples.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="min-h-[38px] px-3.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-600 hover:text-red-700 hover:border-red-200 dark:text-slate-400 dark:hover:text-red-400 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset Defaults</span>
                </button>
              </div>
            )}
          </section>
        </div>

        <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 flex justify-end shrink-0">
          <button
            type="button"
            onClick={() => {
              handleSaveIdentity();
              onClose();
            }}
            className="min-h-[44px] sm:min-h-[40px] px-5 rounded-lg text-sm font-medium bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white transition-colors whitespace-nowrap"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
