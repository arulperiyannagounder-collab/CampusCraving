import { useState } from 'react';
import { CheckCircle2, Loader2, Users, Wallet, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { normalizeStudentId } from '../services/orderEngine';

interface SplitApprovalModalProps {
  open: boolean;
  onClose: () => void;
}

export function SplitApprovalModal({ open, onClose }: SplitApprovalModalProps) {
  const {
    currentUser,
    walletBalance,
    pendingSplitForCurrentUser,
    respondToSplitRequest,
    pendingMemberInviteForCurrentUser,
    respondToMemberInvite,
  } = useApp();
  const [submitting, setSubmitting] = useState<'approved' | 'declined' | null>(null);

  if (!open || !currentUser) return null;

  // Priority 1: Campus Wallet Split Payment Request
  if (pendingSplitForCurrentUser) {
    const myShare = pendingSplitForCurrentUser.members.find(
      (m) =>
        normalizeStudentId(m.studentId) === normalizeStudentId(currentUser.studentId)
    );
    if (!myShare) return null;

    const handleDecision = async (decision: 'approved' | 'declined') => {
      setSubmitting(decision);
      await respondToSplitRequest(pendingSplitForCurrentUser.splitId, decision);
      setSubmitting(null);
      onClose();
    };

    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      >
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-[#1a1a1d]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-swiggy-orangeLight text-swiggy-orange dark:bg-swiggy-orange/15">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-swiggy-orange">
                Group Order Split Request
              </p>
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-gray-100">
                {pendingSplitForCurrentUser.coordinatorName} (
                {pendingSplitForCurrentUser.coordinatorStudentId}) added you to a Group Order!
              </h3>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-white/5">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">Your Share</p>
            <p className="mt-1 text-2xl font-extrabold text-swiggy-orange">
              ₹{myShare.shareAmount.toFixed(2)}
            </p>
            <p className="mt-1.5 text-xs font-medium text-gray-800 dark:text-gray-200">
              {myShare.itemsSummary}
            </p>
          </div>

          <div className="mt-3 flex items-center justify-between rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs dark:border-gray-800">
            <span className="flex items-center gap-1.5 font-semibold text-gray-600 dark:text-gray-400">
              <Wallet className="h-4 w-4 text-swiggy-orange" />
              Campus Wallet Balance
            </span>
            <span className="font-extrabold text-gray-900 dark:text-gray-100">
              ₹{walletBalance.toFixed(2)}
            </span>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => handleDecision('declined')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 disabled:opacity-60 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
            >
              {submitting === 'declined' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              Decline (No)
            </button>

            <button
              type="button"
              disabled={submitting !== null}
              onClick={() => handleDecision('approved')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {submitting === 'approved' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              Approve &amp; Pay ₹{myShare.shareAmount.toFixed(2)} (Yes)
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Priority 2: Manual Group Order Member Confirmation Request
  if (pendingMemberInviteForCurrentUser) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      >
        <div className="w-full max-w-md rounded-3xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-800 dark:bg-[#1a1a1d]">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-swiggy-orangeLight text-swiggy-orange dark:bg-swiggy-orange/15">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-swiggy-orange">
                Group Order Confirmation
              </p>
              <h3 className="text-lg font-extrabold text-gray-900 dark:text-gray-100">
                {pendingMemberInviteForCurrentUser.coordinatorName} (
                {pendingMemberInviteForCurrentUser.coordinatorStudentId}) added you to a Group
                Order!
              </h3>
            </div>
          </div>

          <p className="mt-4 text-sm font-medium text-gray-600 dark:text-gray-300">
            Confirm your dishes &amp; share?
          </p>

          <div className="mt-3 rounded-2xl border border-gray-100 bg-gray-50 p-4 dark:border-gray-800 dark:bg-white/5">
            <p className="text-xs font-medium text-gray-800 dark:text-gray-200">
              {pendingMemberInviteForCurrentUser.itemsSummary}
            </p>
            {pendingMemberInviteForCurrentUser.shareAmount > 0 && (
              <p className="mt-1 text-lg font-extrabold text-swiggy-orange">
                Share: ₹{pendingMemberInviteForCurrentUser.shareAmount.toFixed(2)}
              </p>
            )}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                respondToMemberInvite(pendingMemberInviteForCurrentUser.inviteId, 'declined');
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-red-50 py-2.5 text-xs font-bold text-red-600 transition hover:bg-red-100 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400"
            >
              <XCircle className="h-4 w-4" />
              Decline (No)
            </button>

            <button
              type="button"
              onClick={() => {
                respondToMemberInvite(pendingMemberInviteForCurrentUser.inviteId, 'confirmed');
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700"
            >
              <CheckCircle2 className="h-4 w-4" />
              Confirm My Order (Yes)
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
