import React, { useEffect, useState } from 'react';
import { FolderPlus, Trash2, X } from 'lucide-react';
import type { TelephoneDepartment, TelephoneEntry } from '../types/dashboard';
import type { TelephoneEntryInput } from '../hooks/useDashboardStore';

interface TelephoneEntryModalProps {
  isOpen: boolean;
  departments: TelephoneDepartment[];
  defaultDepartmentId?: string;
  editingEntry: { departmentId: string; entry: TelephoneEntry } | null;
  onClose: () => void;
  onSave: (
    departmentId: string,
    input: TelephoneEntryInput,
    editing?: { fromDepartmentId: string; entryId: string }
  ) => void;
  onDelete?: (departmentId: string, entryId: string) => void;
  onQuickAddDepartment: (name: string) => TelephoneDepartment;
}

export const TelephoneEntryModal: React.FC<TelephoneEntryModalProps> = ({
  isOpen,
  departments,
  defaultDepartmentId,
  editingEntry,
  onClose,
  onSave,
  onDelete,
  onQuickAddDepartment,
}) => {
  const [departmentId, setDepartmentId] = useState('');
  const [name, setName] = useState('');
  const [extension, setExtension] = useState('');
  const [secondary, setSecondary] = useState('');
  const [addingDept, setAddingDept] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingEntry) {
      setDepartmentId(editingEntry.departmentId);
      setName(editingEntry.entry.name);
      setExtension(editingEntry.entry.extension);
      setSecondary(editingEntry.entry.secondary || '');
    } else {
      const initialDept =
        defaultDepartmentId && departments.some((d) => d.id === defaultDepartmentId)
          ? defaultDepartmentId
          : departments[0]?.id || '';
      setDepartmentId(initialDept);
      setName('');
      setExtension('');
      setSecondary('');
    }
    setAddingDept(false);
    setNewDeptName('');
    setConfirmDelete(false);
    setError('');
  }, [isOpen, editingEntry, defaultDepartmentId, departments]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleQuickCreateDepartment = () => {
    const trimmed = newDeptName.trim();
    if (!trimmed) return;
    const created = onQuickAddDepartment(trimmed);
    setDepartmentId(created.id);
    setNewDeptName('');
    setAddingDept(false);
    if (error) setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!departmentId) {
      setError('Select or create a department first.');
      return;
    }
    if (!name.trim()) {
      setError('Enter a contact, office, or room name.');
      return;
    }

    onSave(
      departmentId,
      {
        name: name.trim(),
        extension: extension.trim(),
        secondary: secondary.trim(),
      },
      editingEntry
        ? {
            fromDepartmentId: editingEntry.departmentId,
            entryId: editingEntry.entry.id,
          }
        : undefined
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="telephone-entry-modal-title"
    >
      <div
        className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2
            id="telephone-entry-modal-title"
            className="text-base font-semibold text-slate-900 dark:text-slate-100"
          >
            {editingEntry ? 'Edit Telephone Contact' : 'Add Telephone Contact'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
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
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <label
                htmlFor="tel-department"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Department / Section *
              </label>
              <button
                type="button"
                onClick={() => setAddingDept((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 whitespace-nowrap"
              >
                <FolderPlus className="w-3.5 h-3.5" />
                <span>{addingDept ? 'Cancel' : 'New Department'}</span>
              </button>
            </div>

            {addingDept ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={80}
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleQuickCreateDepartment();
                    }
                  }}
                  placeholder="e.g., Cath Lab"
                  className="flex-1 min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={handleQuickCreateDepartment}
                  disabled={!newDeptName.trim()}
                  className="min-h-[44px] sm:min-h-[40px] px-3.5 rounded-lg text-xs font-semibold bg-sky-700 hover:bg-sky-800 disabled:opacity-50 text-white whitespace-nowrap shrink-0"
                >
                  Create
                </button>
              </div>
            ) : (
              <select
                id="tel-department"
                value={departmentId}
                onChange={(e) => {
                  setDepartmentId(e.target.value);
                  if (error) setError('');
                }}
                className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {departments.length === 0 ? (
                  <option value="">No departments — create one above</option>
                ) : (
                  departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))
                )}
              </select>
            )}
          </div>

          <div>
            <label
              htmlFor="tel-name"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Name / Office / Room *
            </label>
            <input
              id="tel-name"
              type="text"
              maxLength={80}
              required
              autoFocus
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (error) setError('');
              }}
              placeholder="e.g., Supervisor Office, Blood Bank, Shift Supervisor"
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label
              htmlFor="tel-extension"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Tel / Extension
            </label>
            <input
              id="tel-extension"
              type="text"
              maxLength={100}
              value={extension}
              onChange={(e) => setExtension(e.target.value)}
              placeholder="e.g., 4365 or 4208 - 5208"
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 font-mono text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div>
            <label
              htmlFor="tel-secondary"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5"
            >
              Other / Alternate Numbers (Optional)
            </label>
            <input
              id="tel-secondary"
              type="text"
              maxLength={100}
              value={secondary}
              onChange={(e) => setSecondary(e.target.value)}
              placeholder="e.g., Other 4388 or 32224201 - 32224199"
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 font-mono text-base sm:text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {editingEntry && onDelete && confirmDelete && (
            <div className="rounded-xl border border-red-200 dark:border-red-900/70 bg-red-50/70 dark:bg-red-950/30 p-3.5 space-y-3">
              <p className="text-xs text-red-800 dark:text-red-200">
                Delete <strong>{editingEntry.entry.name}</strong> from the Telephone Directory?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(editingEntry.departmentId, editingEntry.entry.id);
                    onClose();
                  }}
                  className="min-h-[36px] px-3.5 rounded-lg text-xs font-medium bg-red-600 text-white hover:bg-red-700 whitespace-nowrap"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
            <div>
              {editingEntry && onDelete && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="min-h-[40px] px-3 inline-flex items-center gap-1.5 rounded-lg text-xs font-medium text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40 whitespace-nowrap"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] sm:min-h-[40px] px-4 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] sm:min-h-[40px] px-4 rounded-lg text-sm font-medium bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white whitespace-nowrap"
              >
                {editingEntry ? 'Save Changes' : 'Add Contact'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
