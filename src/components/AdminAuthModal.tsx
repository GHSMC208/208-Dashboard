import React, { useEffect, useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';

interface AdminAuthModalProps {
  isOpen: boolean;
  needsSetup: boolean;
  onClose: () => void;
  onSetup: (password: string) => Promise<{ ok: boolean; error?: string }>;
  onLogin: (password: string) => Promise<{ ok: boolean; error?: string; needsSetup?: boolean }>;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  needsSetup,
  onClose,
  onSetup,
  onLogin,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setPassword('');
    setConfirmPassword('');
    setSubmitting(false);
    setError('');
  }, [isOpen, needsSetup]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (needsSetup) {
      if (password.length < 8) {
        setError('Choose a password with at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
      setSubmitting(true);
      const res = await onSetup(password);
      setSubmitting(false);
      if (res.ok) {
        onClose();
      } else {
        setError(res.error || 'Could not complete admin setup.');
      }
      return;
    }

    if (!password) {
      setError('Enter the dashboard admin password.');
      return;
    }

    setSubmitting(true);
    const res = await onLogin(password);
    setSubmitting(false);
    if (res.ok) {
      onClose();
    } else {
      setError(res.error || 'Incorrect admin password.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
    >
      <div
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative px-4 sm:px-6 pt-5 pb-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-b from-slate-50 to-white dark:from-slate-900 dark:to-slate-900">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="absolute top-3.5 right-3.5 w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="mx-auto mb-3.5 w-fit rounded-2xl bg-[#053343] p-1 shadow-md ring-1 ring-amber-300/40 overflow-hidden">
            <img
              src="/assets/aistudio/Gemini_Generated_Image2_fb13f958.jpeg"
              alt="Government Hospitals"
              className="h-24 w-24 object-cover rounded-xl block"
            />
          </div>

          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0 mt-0.5">
              {needsSetup ? (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              ) : (
                <Lock className="w-5 h-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2
                id="admin-auth-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                {needsSetup ? 'Set Dashboard Admin Password' : 'Dashboard Admin Sign In'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {needsSetup
                  ? 'First-time setup: create the ward admin password to control who can add or edit dashboard buttons.'
                  : 'Ward staff can view and open applications without signing in. Enter the admin password to edit the dashboard.'}
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="px-4 sm:px-6 py-5 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              {needsSetup ? 'New Admin Password' : 'Admin Password'}
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete={needsSetup ? 'new-password' : 'current-password'}
              autoFocus
              required
              minLength={needsSetup ? 8 : 1}
              maxLength={128}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder={needsSetup ? 'Minimum 8 characters' : 'Enter admin password'}
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {needsSetup && (
            <div>
              <label
                htmlFor="admin-password-confirm"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
              >
                Confirm Admin Password
              </label>
              <input
                id="admin-password-confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                maxLength={128}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Re-enter admin password"
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] sm:min-h-[40px] px-4 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] sm:min-h-[40px] px-5 rounded-lg text-sm font-medium bg-sky-700 hover:bg-sky-800 disabled:opacity-60 dark:bg-sky-600 dark:hover:bg-sky-500 text-white whitespace-nowrap"
            >
              {submitting
                ? needsSetup
                  ? 'Saving...'
                  : 'Signing In...'
                : needsSetup
                  ? 'Set Password & Unlock'
                  : 'Unlock Admin Editing'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
