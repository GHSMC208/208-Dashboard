import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  FolderPlus,
  GripVertical,
  Pencil,
  Phone,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type {
  TelephoneDepartment,
  TelephoneDirectory,
  TelephoneEntry,
} from '../types/dashboard';

interface TelephoneDirectoryViewProps {
  directory: TelephoneDirectory;
  searchQuery: string;
  isAdmin: boolean;
  onCopyText: (value: string, label: string) => void;
  onUpdateOperators: (operatorLabel: string, doctorsOperatorLabel: string) => void;
  onAddDepartment: () => void;
  onEditDepartment: (department: TelephoneDepartment) => void;
  onDeleteDepartment: (departmentId: string) => void;
  onMoveDepartment: (departmentId: string, direction: 'up' | 'down') => void;
  onAddEntry: (departmentId?: string) => void;
  onEditEntry: (departmentId: string, entry: TelephoneEntry) => void;
  onMoveEntry: (
    departmentId: string,
    entryId: string,
    direction: 'up' | 'down',
    scopeIds?: string[]
  ) => void;
  onReorderEntry: (
    departmentId: string,
    sourceEntryId: string,
    targetEntryId: string
  ) => void;
  onDeleteEntry: (departmentId: string, entryId: string) => void;
}

type PendingDelete =
  | { type: 'entry'; departmentId: string; departmentName: string; entry: TelephoneEntry }
  | { type: 'department'; department: TelephoneDepartment };

function extractFirstDialableNumber(text: string): string | null {
  const match = text.match(/\+?\d[\d\s]{2,}/);
  if (!match) return null;
  const digits = match[0].replace(/\s+/g, '');
  return digits.length >= 3 ? digits : null;
}

export const TelephoneDirectoryView: React.FC<TelephoneDirectoryViewProps> = ({
  directory,
  searchQuery,
  isAdmin,
  onCopyText,
  onUpdateOperators,
  onAddDepartment,
  onEditDepartment,
  onDeleteDepartment,
  onMoveDepartment,
  onAddEntry,
  onEditEntry,
  onMoveEntry,
  onReorderEntry,
  onDeleteEntry,
}) => {
  const [selectedDeptId, setSelectedDeptId] = useState<string>('all');
  const [numbersOnly, setNumbersOnly] = useState<boolean>(false);

  // Inline Admin Operator Editor
  const [editingOperators, setEditingOperators] = useState(false);
  const [operatorDraft, setOperatorDraft] = useState('');
  const [doctorsOperatorDraft, setDoctorsOperatorDraft] = useState('');

  // Admin Delete Confirmation Prompt
  const [pendingDelete, setPendingDelete] = useState<PendingDelete | null>(null);

  // Admin Drag-and-Drop row reordering state (strictly scoped within the same department)
  const [draggingEntry, setDraggingEntry] = useState<{
    departmentId: string;
    entryId: string;
  } | null>(null);
  const [dragOverEntryId, setDragOverEntryId] = useState<string | null>(null);

  useEffect(() => {
    if (!isAdmin) {
      setPendingDelete(null);
      setEditingOperators(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (!pendingDelete) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPendingDelete(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDelete]);

  const handleConfirmDelete = () => {
    if (!pendingDelete || !isAdmin) return;
    if (pendingDelete.type === 'entry') {
      onDeleteEntry(pendingDelete.departmentId, pendingDelete.entry.id);
    } else {
      onDeleteDepartment(pendingDelete.department.id);
      if (selectedDeptId === pendingDelete.department.id) {
        setSelectedDeptId('all');
      }
    }
    setPendingDelete(null);
  };

  const orderedDepartments = useMemo(
    () => [...directory.departments].sort((a, b) => a.order - b.order),
    [directory.departments]
  );

  const normalizedSearch = searchQuery.trim().toLowerCase();

  const filteredDepartments = useMemo(() => {
    const scope =
      selectedDeptId === 'all'
        ? orderedDepartments
        : orderedDepartments.filter((d) => d.id === selectedDeptId);

    return scope
      .map((dept) => {
        const deptNameMatches =
          normalizedSearch.length > 0 && dept.name.toLowerCase().includes(normalizedSearch);

        const sortedEntries = [...dept.entries].sort((a, b) => a.order - b.order);
        const filteredEntries = sortedEntries.filter((entry) => {
          const hasNumber = Boolean(entry.extension.trim() || (entry.secondary || '').trim());
          if (numbersOnly && !hasNumber) return false;
          if (!normalizedSearch || deptNameMatches) return true;
          return (
            entry.name.toLowerCase().includes(normalizedSearch) ||
            entry.extension.toLowerCase().includes(normalizedSearch) ||
            (entry.secondary || '').toLowerCase().includes(normalizedSearch)
          );
        });

        return {
          department: dept,
          entries: filteredEntries,
          deptNameMatches,
        };
      })
      .filter(({ entries, deptNameMatches }) => {
        if (normalizedSearch) {
          return deptNameMatches || entries.length > 0;
        }
        if (numbersOnly) {
          return entries.length > 0;
        }
        return true;
      });
  }, [orderedDepartments, selectedDeptId, normalizedSearch, numbersOnly]);

  const totalMatchesCount = useMemo(
    () => filteredDepartments.reduce((sum, item) => sum + item.entries.length, 0),
    [filteredDepartments]
  );

  const startEditingOperators = () => {
    setOperatorDraft(directory.operatorLabel);
    setDoctorsOperatorDraft(directory.doctorsOperatorLabel);
    setEditingOperators(true);
  };

  const handleSaveOperators = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateOperators(operatorDraft, doctorsOperatorDraft);
    setEditingOperators(false);
  };

  return (
    <div className="flex-1 flex flex-col gap-5">
      {/* Hospital Operator Quick-Reference Bar */}
      <section
        aria-label="Hospital operator numbers"
        className="rounded-xl border border-white/20 bg-slate-950/78 backdrop-blur-md px-4 sm:px-5 py-3.5 shadow-md"
      >
        {editingOperators && isAdmin ? (
          <form onSubmit={handleSaveOperators} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="op-main"
                  className="block text-xs font-medium text-sky-200 mb-1"
                >
                  Main Hospital Operator
                </label>
                <input
                  id="op-main"
                  type="text"
                  maxLength={120}
                  value={operatorDraft}
                  onChange={(e) => setOperatorDraft(e.target.value)}
                  placeholder="SMC Operator: 0"
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-white/25 bg-slate-900/90 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
              <div>
                <label
                  htmlFor="op-drs"
                  className="block text-xs font-medium text-sky-200 mb-1"
                >
                  Doctors Contacts Operator
                </label>
                <input
                  id="op-drs"
                  type="text"
                  maxLength={120}
                  value={doctorsOperatorDraft}
                  onChange={(e) => setDoctorsOperatorDraft(e.target.value)}
                  placeholder="For Drs Contacts Operator: 7799"
                  className="w-full min-h-[40px] px-3 py-1.5 text-sm rounded-lg border border-white/25 bg-slate-900/90 text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400"
                />
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingOperators(false)}
                className="min-h-[36px] px-3 rounded-lg text-xs font-medium text-sky-100 hover:bg-white/10 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
              <button
                type="submit"
                className="min-h-[36px] px-3.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Save Operators</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white">
              <div className="inline-flex items-center gap-2 font-medium">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                <span className="font-mono tabular-nums font-semibold tracking-wide">
                  {directory.operatorLabel || 'SMC Operator: 0'}
                </span>
              </div>
              <span className="hidden sm:inline text-white/30" aria-hidden="true">
                ·
              </span>
              <div className="font-mono tabular-nums font-semibold text-sky-200 tracking-wide">
                {directory.doctorsOperatorLabel || 'For Drs Contacts Operator: 7799'}
              </div>
            </div>

            {isAdmin && (
              <button
                type="button"
                onClick={startEditingOperators}
                className="min-h-[36px] px-3 rounded-lg border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-medium text-sky-100 hover:text-white inline-flex items-center gap-1.5 self-start md:self-auto whitespace-nowrap shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit Operators</span>
              </button>
            )}
          </div>
        )}
      </section>

      {/* Filter & Admin Controls Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
          <div className="sm:w-72">
            <label htmlFor="directory-dept-filter" className="sr-only">
              Filter by department
            </label>
            <select
              id="directory-dept-filter"
              value={selectedDeptId}
              onChange={(e) => setSelectedDeptId(e.target.value)}
              className="w-full min-h-[44px] sm:min-h-[40px] px-3 py-2 text-sm rounded-lg border border-white/25 bg-slate-950/72 backdrop-blur-md text-white focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
            >
              <option value="all">
                All Departments ({orderedDepartments.length})
              </option>
              {orderedDepartments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.entries.length})
                </option>
              ))}
            </select>
          </div>

          <div
            role="group"
            aria-label="Filter contacts"
            className="inline-flex items-center gap-0.5 p-1 rounded-lg bg-slate-950/72 backdrop-blur-md border border-white/25 self-start"
          >
            <button
              type="button"
              onClick={() => setNumbersOnly(false)}
              className={`min-h-[36px] sm:min-h-[32px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                !numbersOnly
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'text-sky-100/85 hover:text-white'
              }`}
            >
              All Listed
            </button>
            <button
              type="button"
              onClick={() => setNumbersOnly(true)}
              className={`min-h-[36px] sm:min-h-[32px] px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                numbersOnly
                  ? 'bg-sky-500 text-white shadow-xs'
                  : 'text-sky-100/85 hover:text-white'
              }`}
            >
              With Numbers Only
            </button>
          </div>
        </div>

        {/* Admin-Only Directory Management Actions */}
        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onAddDepartment}
              className="min-h-[40px] px-3.5 rounded-lg border border-white/25 bg-slate-950/75 hover:bg-slate-900/90 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4 text-sky-300" />
              <span>Add Department</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onAddEntry(selectedDeptId !== 'all' ? selectedDeptId : undefined)
              }
              className="min-h-[40px] px-3.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-xs sm:text-sm font-semibold text-slate-950 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 shadow-sm"
            >
              <Plus className="w-4 h-4" />
              <span>Add Contact</span>
            </button>
          </div>
        )}
      </div>

      {/* Results Summary Line */}
      <div className="flex items-center justify-between gap-3 text-xs text-sky-100/85 drop-shadow-[0_1px_3px_rgba(2,6,23,0.85)]">
        <span className="font-mono tabular-nums">
          {filteredDepartments.length} department
          {filteredDepartments.length === 1 ? '' : 's'} · {totalMatchesCount} contact
          {totalMatchesCount === 1 ? '' : 's'}
        </span>
        {selectedDeptId !== 'all' && (
          <button
            type="button"
            onClick={() => setSelectedDeptId('all')}
            className="text-xs font-medium text-sky-200 hover:text-white underline underline-offset-2 whitespace-nowrap"
          >
            Show all departments
          </button>
        )}
      </div>

      {/* Department Tables */}
      {filteredDepartments.length === 0 ? (
        <div className="rounded-2xl border border-white/20 bg-slate-950/72 backdrop-blur-md px-6 py-10 text-center space-y-3">
          <p className="text-base font-semibold text-white">
            {normalizedSearch
              ? `No directory contacts matched "${searchQuery}"`
              : 'No telephone directory entries to display'}
          </p>
          <p className="text-sm text-sky-100/80 max-w-md mx-auto">
            {normalizedSearch
              ? 'Try searching by department name, room name, or extension digits.'
              : isAdmin
                ? 'Add a department or contact entry to populate the ward telephone directory.'
                : 'Try switching to "All Listed" or clearing your filter.'}
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-2">
            {numbersOnly && (
              <button
                type="button"
                onClick={() => setNumbersOnly(false)}
                className="min-h-[40px] px-4 rounded-lg border border-white/25 text-sm font-medium text-white hover:bg-white/10 whitespace-nowrap"
              >
                Show All Listed
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => onAddEntry()}
                className="min-h-[40px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-sm font-semibold text-slate-950 inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Contact</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredDepartments.map(({ department, entries }) => {
            const deptIndex = orderedDepartments.findIndex((d) => d.id === department.id);
            return (
              <section
                key={department.id}
                aria-labelledby={`tel-dept-${department.id}`}
                className="rounded-xl border border-slate-200/85 dark:border-white/15 bg-white/95 dark:bg-slate-900/92 backdrop-blur-md shadow-sm overflow-hidden"
              >
                {/* Department Header */}
                <div className="px-4 sm:px-5 py-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-slate-950/75 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2.5 min-w-0">
                    <h2
                      id={`tel-dept-${department.id}`}
                      className="font-display text-base font-bold text-slate-900 dark:text-slate-100 truncate"
                    >
                      {department.name}
                    </h2>
                    <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0">
                      {entries.length}
                    </span>
                  </div>

                  {isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAddEntry(department.id)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/70 dark:hover:bg-sky-900/70 text-xs font-semibold text-sky-700 dark:text-sky-300 inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveDepartment(department.id, 'up')}
                        disabled={deptIndex <= 0}
                        aria-label={`Move ${department.name} up`}
                        title="Move department up"
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <ChevronUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveDepartment(department.id, 'down')}
                        disabled={deptIndex === orderedDepartments.length - 1}
                        aria-label={`Move ${department.name} down`}
                        title="Move department down"
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 disabled:opacity-30 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditDepartment(department)}
                        aria-label={`Rename ${department.name}`}
                        title="Rename department"
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setPendingDelete({ type: 'department', department })
                        }
                        aria-label={`Delete department ${department.name}`}
                        title="Delete department"
                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/60"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Entries Table */}
                {entries.length === 0 ? (
                  <div className="px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>No extensions added for {department.name} yet.</span>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => onAddEntry(department.id)}
                        className="text-xs font-semibold text-sky-700 hover:text-sky-800 dark:text-sky-400 dark:hover:text-sky-300 inline-flex items-center gap-1 self-start sm:self-auto whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add first extension</span>
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200/80 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/40 dark:bg-slate-950/30">
                          <th className="py-2.5 pl-4 sm:pl-5 pr-3 font-medium">
                            Name / Location
                          </th>
                          <th className="py-2.5 px-3 font-medium">Tel - Extension</th>
                          <th className="py-2.5 px-3 font-medium hidden sm:table-cell">
                            Other / Alternate
                          </th>
                          <th
                            className={`py-2.5 pl-2 pr-4 sm:pr-5 font-medium text-right whitespace-nowrap ${
                              isAdmin ? 'w-48' : 'w-24'
                            }`}
                          >
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                        {(() => {
                          const entryScopeIds = entries.map((e) => e.id);
                          return entries.map((entry, entryIdx) => {
                            const primaryExt = entry.extension.trim();
                            const secondaryExt = (entry.secondary || '').trim();
                            const copyValue =
                              primaryExt && secondaryExt
                                ? `${primaryExt} (${secondaryExt})`
                                : primaryExt || secondaryExt;
                            const dialTarget = extractFirstDialableNumber(
                              primaryExt || secondaryExt
                            );

                            const isDraggingRow =
                              draggingEntry?.departmentId === department.id &&
                              draggingEntry.entryId === entry.id;
                            const isDropTargetRow =
                              draggingEntry?.departmentId === department.id &&
                              draggingEntry.entryId !== entry.id &&
                              dragOverEntryId === entry.id;

                            return (
                              <tr
                                key={entry.id}
                                draggable={isAdmin && entries.length > 1}
                                onDragStart={(e) => {
                                  if (!isAdmin || entries.length <= 1) return;
                                  e.dataTransfer.effectAllowed = 'move';
                                  setDraggingEntry({
                                    departmentId: department.id,
                                    entryId: entry.id,
                                  });
                                }}
                                onDragOver={(e) => {
                                  if (
                                    !isAdmin ||
                                    !draggingEntry ||
                                    draggingEntry.departmentId !== department.id
                                  ) {
                                    return;
                                  }
                                  e.preventDefault();
                                  e.dataTransfer.dropEffect = 'move';
                                  if (dragOverEntryId !== entry.id) {
                                    setDragOverEntryId(entry.id);
                                  }
                                }}
                                onDrop={(e) => {
                                  if (
                                    !isAdmin ||
                                    !draggingEntry ||
                                    draggingEntry.departmentId !== department.id
                                  ) {
                                    return;
                                  }
                                  e.preventDefault();
                                  if (draggingEntry.entryId !== entry.id) {
                                    onReorderEntry(
                                      department.id,
                                      draggingEntry.entryId,
                                      entry.id
                                    );
                                  }
                                  setDraggingEntry(null);
                                  setDragOverEntryId(null);
                                }}
                                onDragEnd={() => {
                                  setDraggingEntry(null);
                                  setDragOverEntryId(null);
                                }}
                                className={`transition-colors ${
                                  isDraggingRow
                                    ? 'opacity-45 bg-sky-50/70 dark:bg-sky-950/40'
                                    : isDropTargetRow
                                      ? 'bg-sky-100/80 dark:bg-sky-900/50 ring-1 ring-inset ring-sky-400'
                                      : 'hover:bg-sky-50/55 dark:hover:bg-slate-800/45'
                                }`}
                              >
                                <td className="py-2.5 pl-4 sm:pl-5 pr-3 font-medium text-slate-900 dark:text-slate-100 align-middle">
                                  <div className="flex items-center gap-2">
                                    {isAdmin && entries.length > 1 && (
                                      <span
                                        title={`Drag to reorder within ${department.name}`}
                                        aria-hidden="true"
                                        className="text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 cursor-grab active:cursor-grabbing shrink-0"
                                      >
                                        <GripVertical className="w-4 h-4" />
                                      </span>
                                    )}
                                    <div className="min-w-0">
                                      <div>{entry.name}</div>
                                      {secondaryExt && (
                                        <div className="sm:hidden mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                          {secondaryExt}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                </td>

                                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-800 dark:text-sky-200 align-middle">
                                  {primaryExt ? (
                                    <span className="font-medium">{primaryExt}</span>
                                  ) : (
                                    <span className="text-slate-400 dark:text-slate-600">—</span>
                                  )}
                                </td>

                                <td className="py-2.5 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 hidden sm:table-cell align-middle">
                                  {secondaryExt ? (
                                    <span>{secondaryExt}</span>
                                  ) : (
                                    <span className="text-slate-300 dark:text-slate-700">—</span>
                                  )}
                                </td>

                                <td className="py-2 pl-2 pr-4 sm:pr-5 text-right align-middle">
                                  <div className="inline-flex items-center justify-end gap-0.5 sm:gap-1">
                                    {dialTarget && (
                                      <a
                                        href={`tel:${dialTarget}`}
                                        aria-label={`Dial ${entry.name} (${dialTarget})`}
                                        title={`Dial ${dialTarget}`}
                                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/60 transition-colors"
                                      >
                                        <Phone className="w-3.5 h-3.5" />
                                      </a>
                                    )}

                                    {copyValue && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onCopyText(copyValue, `${department.name} — ${entry.name}`)
                                        }
                                        aria-label={`Copy number for ${entry.name}`}
                                        title="Copy extension"
                                        className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 transition-colors"
                                      >
                                        <Copy className="w-3.5 h-3.5" />
                                      </button>
                                    )}

                                    {isAdmin && (
                                      <>
                                        <div
                                          className="inline-flex items-center gap-0.5 pl-1 ml-0.5 border-l border-slate-200 dark:border-slate-700/80"
                                          role="group"
                                          aria-label={`Reorder ${entry.name} within ${department.name}`}
                                        >
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onMoveEntry(
                                                department.id,
                                                entry.id,
                                                'up',
                                                entryScopeIds
                                              )
                                            }
                                            disabled={entryIdx <= 0}
                                            aria-label={`Move ${entry.name} up in ${department.name}`}
                                            title="Move row up"
                                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/75 hover:text-slate-900 disabled:opacity-25 disabled:pointer-events-none dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
                                          >
                                            <ChevronUp className="w-4 h-4" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              onMoveEntry(
                                                department.id,
                                                entry.id,
                                                'down',
                                                entryScopeIds
                                              )
                                            }
                                            disabled={entryIdx === entries.length - 1}
                                            aria-label={`Move ${entry.name} down in ${department.name}`}
                                            title="Move row down"
                                            className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200/75 hover:text-slate-900 disabled:opacity-25 disabled:pointer-events-none dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white transition-colors"
                                          >
                                            <ChevronDown className="w-4 h-4" />
                                          </button>
                                        </div>
                                        <button
                                          type="button"
                                          onClick={() => onEditEntry(department.id, entry)}
                                          aria-label={`Edit ${entry.name}`}
                                          title="Edit contact"
                                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-sky-700 hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-950/60 transition-colors"
                                        >
                                          <Pencil className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            setPendingDelete({
                                              type: 'entry',
                                              departmentId: department.id,
                                              departmentName: department.name,
                                              entry,
                                            })
                                          }
                                          aria-label={`Delete ${entry.name}`}
                                          title="Delete contact"
                                          className="w-8 h-8 inline-flex items-center justify-center rounded-lg text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/60 transition-colors"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Admin Delete Confirmation Modal */}
      {pendingDelete && isAdmin && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-[2px]"
          onClick={() => setPendingDelete(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="tel-delete-confirm-title"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/70 inline-flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3
                  id="tel-delete-confirm-title"
                  className="text-base font-semibold text-slate-900 dark:text-slate-100"
                >
                  {pendingDelete.type === 'entry'
                    ? 'Delete Directory Contact?'
                    : 'Delete Department?'}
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

            <div className="px-5 py-4 space-y-3 text-sm text-slate-600 dark:text-slate-300">
              {pendingDelete.type === 'entry' ? (
                <>
                  <p>
                    Are you sure you want to delete{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {pendingDelete.entry.name}
                    </strong>{' '}
                    from{' '}
                    <strong className="text-slate-900 dark:text-slate-100">
                      {pendingDelete.departmentName}
                    </strong>
                    ?
                  </p>
                  {(pendingDelete.entry.extension.trim() ||
                    (pendingDelete.entry.secondary || '').trim()) && (
                    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/70 px-3.5 py-2 font-mono tabular-nums text-xs text-slate-700 dark:text-sky-200">
                      {pendingDelete.entry.extension.trim() || '—'}
                      {pendingDelete.entry.secondary?.trim()
                        ? ` · ${pendingDelete.entry.secondary.trim()}`
                        : ''}
                    </div>
                  )}
                </>
              ) : (
                <p>
                  Are you sure you want to delete the{' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {pendingDelete.department.name}
                  </strong>{' '}
                  department
                  {pendingDelete.department.entries.length > 0
                    ? ` along with its ${pendingDelete.department.entries.length} contact${pendingDelete.department.entries.length === 1 ? '' : 's'}`
                    : ''}
                  ? This will update the directory for all CCU workstations.
                </p>
              )}
            </div>

            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="min-h-[42px] sm:min-h-[38px] px-4 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                className="min-h-[42px] sm:min-h-[38px] px-4 rounded-lg text-sm font-semibold bg-red-600 hover:bg-red-700 text-white inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Trash2 className="w-4 h-4" />
                <span>
                  {pendingDelete.type === 'entry' ? 'Delete Contact' : 'Delete Department'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
