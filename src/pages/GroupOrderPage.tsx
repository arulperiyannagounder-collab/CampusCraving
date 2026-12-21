import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Check, CheckCircle2, Copy, Link2, Plus, QrCode, UserPlus, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { CAMPUS_BATCHES } from '../data/batches';
import { useApp } from '../context/AppContext';
import { normalizeStudentId } from '../services/orderEngine';
import { StudentOrderCard } from '../components/StudentOrderCard';
import { GroupOrderSummary } from '../components/GroupOrderSummary';
import { StudentSelectorDropdown } from '../components/StudentSelectorDropdown';
import { FoodImage } from '../components/FoodImage';
import { SearchBar } from '../components/SearchBar';

export function GroupOrderPage() {
  const {
    currentUser,
    menuItems,
    groupDrafts,
    groupOrders,
    selectedBatchId,
    setSelectedBatchId,
    groupSummary,
    lookupAndAddGroupStudent,
    removeGroupStudent,
    addItemToGroupStudent,
    updateGroupStudentItemQty,
    getOrCreateGroupInvite,
    showToast,
  } = useApp();
  const navigate = useNavigate();

  const [studentIdInput, setStudentIdInput] = useState('');
  const [validationError, setValidationError] = useState('');
  const [inviteCopied, setInviteCopied] = useState(false);
  const [qrInviteModal, setQrInviteModal] = useState<{
    groupId: string;
    url: string;
  } | null>(null);
  const [activeRecipientId, setActiveRecipientId] = useState<string>(
    currentUser?.studentId || 'STU001'
  );
  const [menuSearch, setMenuSearch] = useState('');

  // Keep activeRecipientId valid
  const selectedRecipient = useMemo(
    () =>
      groupDrafts.find(
        (d) => normalizeStudentId(d.student.studentId) === normalizeStudentId(activeRecipientId)
      ) || groupDrafts[0],
    [groupDrafts, activeRecipientId]
  );

  const filteredMenu = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    return menuItems.filter(
      (m) => m.isAvailable && (!q || `${m.name} ${m.category}`.toLowerCase().includes(q))
    );
  }, [menuSearch, menuItems]);

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError('');
    const res = await lookupAndAddGroupStudent(studentIdInput);
    if (!res.ok) {
      setValidationError(res.message);
      return;
    }
    setActiveRecipientId(normalizeStudentId(studentIdInput));
    setStudentIdInput('');
  };

  return (
    <div className="space-y-8">
      {/* Clean Header */}
      <div className="border-b border-gray-100 pb-6 dark:border-gray-800">
        <p className="text-xs font-bold uppercase tracking-wider text-swiggy-orange">
          Multi-Student Group Ordering • {currentUser?.college || 'Campus'}
        </p>
        <h1 className="mt-1 text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
          Order Together for Your Hostel Squad
        </h1>
        <p className="mt-1.5 text-base text-gray-500 max-w-2xl dark:text-gray-400">
          Add up to 25 registered students by Student ID, assign each student&apos;s individual
          dishes, and pay once as coordinator.
        </p>
      </div>

      {/* Delivery Batch Selector */}
      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
        <label className="mb-3 block text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          Select Campus Drop Batch
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPUS_BATCHES.map((b) => {
            const orderedCount = groupOrders
              .filter((o) => o.batchId === b.batchId)
              .reduce((sum, o) => sum + o.totalRecipients, 0);
            const isFull = orderedCount >= b.maxRecipients;
            const isSelected = selectedBatchId === b.batchId && !isFull;

            return (
              <button
                key={b.batchId}
                type="button"
                disabled={isFull}
                onClick={() => setSelectedBatchId(b.batchId)}
                className={`flex flex-col items-start justify-between gap-2.5 rounded-xl border p-3.5 text-left transition ${
                  isFull
                    ? 'cursor-not-allowed border-gray-200 bg-gray-50 opacity-60 dark:border-gray-800 dark:bg-[#1a1a1d]'
                    : isSelected
                      ? 'border-[#fc8019] bg-orange-50/40 dark:bg-orange-500/10'
                      : 'border-gray-200 bg-white hover:border-orange-200 dark:border-gray-800 dark:bg-[#1a1a1d] dark:hover:border-swiggy-orange/50'
                }`}
              >
                <div className="space-y-1">
                  <p className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                    {b.label}
                  </p>
                  <p className="text-xs font-medium text-gray-600 dark:text-gray-300">
                    {b.dropPointName}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    {orderedCount} / {b.maxRecipients} students
                  </p>
                </div>

                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    isFull
                      ? 'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300'
                      : 'bg-emerald-50 text-emerald-700 dark:bg-green-900/30 dark:text-green-300'
                  }`}
                >
                  {isFull ? 'Batch Full' : 'Batch Available'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Add Student + Student Cards */}
        <div className="space-y-5 lg:col-span-7">
          {/* Add Student ID Form */}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
            <h2 className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
              1. Add Students by Student ID
            </h2>
            <form onSubmit={handleAddStudent} className="mt-3 flex gap-2">
              <input
                type="text"
                value={studentIdInput}
                onChange={(e) => {
                  setStudentIdInput(e.target.value);
                  setValidationError('');
                }}
                placeholder="Student ID (e.g. 24AD...)"
                className="flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm uppercase text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none focus:ring-2 focus:ring-swiggy-orange/15 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-swiggy-orange px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-swiggy-orangeHover transition"
              >
                <UserPlus className="h-4 w-4" />
                Add Student
              </button>
            </form>

            {validationError && (
              <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 dark:bg-red-950/50 dark:text-red-400">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{validationError}</span>
              </div>
            )}

            {/* Shareable Invite Link & QR Code */}
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
              <button
                type="button"
                onClick={async () => {
                  const inv = getOrCreateGroupInvite();
                  if (!inv) return;
                  const url = `${window.location.origin}/group-order/join/${inv.groupId}`;
                  await navigator.clipboard?.writeText(url).catch(() => null);
                  setInviteCopied(true);
                  showToast('Copied!', 'success');
                  setTimeout(() => setInviteCopied(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-bold text-gray-800 transition hover:border-swiggy-orange hover:text-swiggy-orange dark:border-gray-700 dark:bg-[#242428] dark:text-gray-200"
              >
                {inviteCopied ? (
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <Link2 className="h-3.5 w-3.5 text-swiggy-orange" />
                )}
                {inviteCopied ? 'Copied!' : 'Copy Invite Link'}
              </button>

              <button
                type="button"
                onClick={() => {
                  const inv = getOrCreateGroupInvite();
                  if (!inv) return;
                  const url = `${window.location.origin}/group-order/join/${inv.groupId}`;
                  setQrInviteModal({ groupId: inv.groupId, url });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3.5 py-2 text-xs font-bold text-gray-800 transition hover:border-swiggy-orange hover:text-swiggy-orange dark:border-gray-700 dark:bg-[#242428] dark:text-gray-200"
              >
                <QrCode className="h-3.5 w-3.5 text-swiggy-orange" />
                Show QR Code
              </button>
            </div>
          </div>

          {/* Student Order Cards */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                2. Group Members ({groupDrafts.length})
              </h2>
              <span className="text-xs text-gray-500 dark:text-gray-400">
                Click &quot;+ Add Dishes&quot; on any student to assign food
              </span>
            </div>

            {groupDrafts.map((draft) => {
              const isCoord =
                Boolean(currentUser) &&
                normalizeStudentId(draft.student.studentId) ===
                  normalizeStudentId(currentUser!.studentId);
              return (
                <StudentOrderCard
                  key={draft.student.studentId}
                  draft={draft}
                  isCoordinator={isCoord}
                  onRemoveStudent={removeGroupStudent}
                  onUpdateQty={updateGroupStudentItemQty}
                  onOpenMenuForStudent={(sid) => setActiveRecipientId(sid)}
                />
              );
            })}
          </div>
        </div>

        {/* Right: Dish Picker + Combined Summary */}
        <div className="space-y-5 lg:col-span-5">
          {/* Assign Dishes to Selected Student */}
          <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                3. Assign Dishes to Student
              </h2>
              {selectedRecipient && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-green-900/30 dark:text-green-300">
                  <CheckCircle2 className="h-3 w-3" />
                  {selectedRecipient.student.studentId}
                </span>
              )}
            </div>

            {groupDrafts.length > 0 && (
              <StudentSelectorDropdown
                drafts={groupDrafts}
                selectedStudentId={selectedRecipient?.student.studentId || ''}
                onSelect={setActiveRecipientId}
              />
            )}

            <div className="mt-3">
              <SearchBar
                value={menuSearch}
                onChange={setMenuSearch}
                placeholder="Filter dishes to assign..."
              />
            </div>

            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto pr-1">
              {filteredMenu.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2.5 rounded-xl border border-gray-200 p-2 hover:border-orange-200 transition dark:border-gray-800 dark:bg-[#242428]/50 dark:hover:border-swiggy-orange/40"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FoodImage
                      imageKey={item.imageKey}
                      alt={item.name}
                      className="h-11 w-11 shrink-0 rounded-lg"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-gray-900 dark:text-gray-100">
                        {item.name}
                      </p>
                      <p className="text-[11px] font-semibold text-swiggy-orange">₹{item.price}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={!selectedRecipient}
                    onClick={() => {
                      if (!selectedRecipient) return;
                      addItemToGroupStudent(selectedRecipient.student.studentId, item);
                      showToast(
                        `Added ${item.name} for ${selectedRecipient.student.studentId}`,
                        'success'
                      );
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-swiggy-orange hover:bg-swiggy-orange hover:text-white transition dark:bg-orange-500/15 dark:hover:bg-swiggy-orange dark:hover:text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Combined Summary */}
          <GroupOrderSummary
            summary={groupSummary}
            drafts={groupDrafts}
            onProceedToCheckout={() => navigate('/checkout?mode=group')}
          />
        </div>
      </div>

      {/* Shareable Group Invite QR Modal */}
      {qrInviteModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm rounded-3xl border border-gray-200 bg-white p-6 text-center shadow-2xl dark:border-gray-800 dark:bg-[#1a1a1d]">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-gray-900 dark:text-gray-100">
                Scan to Join Group Order
              </h3>
              <button
                type="button"
                onClick={() => setQrInviteModal(null)}
                aria-label="Close QR Modal"
                className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-white/10 dark:hover:text-gray-200"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
              Friends can scan this QR code to join your group order and pick their own dishes.
            </p>

            <div className="mt-4 inline-block rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">
              <QRCodeSVG value={qrInviteModal.url} size={184} level="M" />
            </div>

            <div className="mt-3">
              <span className="inline-block rounded-full bg-swiggy-orangeLight px-3 py-1 font-mono text-xs font-extrabold text-swiggy-orange dark:bg-swiggy-orange/15">
                Code: {qrInviteModal.groupId}
              </span>
            </div>

            <div className="mt-5 flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(qrInviteModal.url).catch(() => null);
                  showToast('Copied!', 'success');
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-swiggy-orange py-2.5 text-xs font-bold text-white shadow-sm hover:bg-swiggy-orangeHover"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy Link
              </button>
              <button
                type="button"
                onClick={() => setQrInviteModal(null)}
                className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-white/5"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
