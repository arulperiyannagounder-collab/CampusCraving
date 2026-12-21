import { AlertTriangle, CheckCircle2, Clock, Receipt, Users, XCircle } from 'lucide-react';
import { CombinedOrderSummary, RecipientDraft } from '../types/campus';
import { normalizeStudentId } from '../services/orderEngine';

interface GroupOrderSummaryProps {
  summary: CombinedOrderSummary;
  drafts?: RecipientDraft[];
  onProceedToCheckout?: () => void;
  ctaLabel?: string;
  disabled?: boolean;
}

export function GroupOrderSummary({
  summary,
  drafts = [],
  onProceedToCheckout,
  ctaLabel = 'Proceed to Combined Checkout',
  disabled = false,
}: GroupOrderSummaryProps) {
  const pendingCount = drafts.filter((d) => d.confirmationStatus === 'pending').length;
  const hasPending = pendingCount > 0;
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
      <div className="flex items-center justify-between border-b border-gray-200 pb-3 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-50 text-swiggy-orange dark:bg-orange-500/15">
            <Users className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
              Group Order Summary
            </h3>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">
              {summary.totalRecipients} {summary.totalRecipients === 1 ? 'student' : 'students'} •{' '}
              {summary.totalItemsCount} items
            </p>
          </div>
        </div>
        <Receipt className="h-4 w-4 text-gray-400" />
      </div>

      {/* Student-wise breakdown */}
      <div className="mt-4 max-h-60 space-y-2.5 overflow-y-auto pr-1">
        {summary.recipientBreakdowns.map((rb) => {
          const matchingDraft = drafts.find(
            (d) => normalizeStudentId(d.student.studentId) === normalizeStudentId(rb.studentId)
          );
          const status = matchingDraft?.confirmationStatus ?? 'confirmed';
          return (
            <div
              key={rb.studentId}
              className="rounded-xl border border-gray-200 bg-gray-50/70 p-2.5 text-xs dark:border-gray-700 dark:bg-[#242428]"
            >
              <div className="flex items-center justify-between gap-2 font-bold text-gray-900 dark:text-gray-100">
                <span className="truncate">
                  {rb.studentId} • {rb.studentName}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {status === 'confirmed' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
                      <CheckCircle2 className="h-2.5 w-2.5" />
                      Confirmed
                    </span>
                  )}
                  {status === 'pending' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
                      <Clock className="h-2.5 w-2.5" />
                      Pending
                    </span>
                  )}
                  {status === 'declined' && (
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-red-700 dark:bg-red-950/60 dark:text-red-400">
                      <XCircle className="h-2.5 w-2.5" />
                      Declined
                    </span>
                  )}
                  <span className="text-swiggy-orange">₹{rb.finalAmount.toFixed(2)}</span>
                </div>
              </div>
              <p className="mt-1 text-[11px] text-gray-500 dark:text-gray-400">
                {rb.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
              </p>
            </div>
          );
        })}
        {summary.recipientBreakdowns.length === 0 && (
          <p className="py-4 text-center text-xs text-gray-500 dark:text-gray-400">
            Add food items to at least one student to see the combined breakdown.
          </p>
        )}
      </div>

      {/* Totals */}
      <div className="mt-4 space-y-2 border-t border-gray-200 pt-3 text-xs dark:border-gray-800">
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Combined Food Subtotal</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            ₹{summary.foodSubtotal.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Packaging (₹5/student)</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            ₹{summary.packagingAmount.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Batch Hostel Delivery</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            ₹{summary.deliveryFee.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>GST (5%)</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">
            ₹{summary.gstAmount.toFixed(2)}
          </span>
        </div>
        <div className="flex items-center justify-between border-t border-dashed border-gray-200 pt-2.5 text-sm font-extrabold text-gray-900 dark:border-gray-700 dark:text-gray-100">
          <span>Combined Total</span>
          <span className="text-lg text-swiggy-orange">₹{summary.totalAmount.toFixed(2)}</span>
        </div>
      </div>

      {hasPending && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Waiting for {pendingCount} {pendingCount === 1 ? 'member' : 'members'} to confirm
            before proceeding to checkout.
          </span>
        </div>
      )}

      {onProceedToCheckout && (
        <button
          type="button"
          onClick={onProceedToCheckout}
          disabled={disabled || hasPending || summary.totalItemsCount === 0}
          className="mt-4 w-full rounded-xl bg-swiggy-orange py-3 text-sm font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:cursor-not-allowed disabled:bg-gray-300 dark:disabled:bg-gray-700"
        >
          {ctaLabel}
        </button>
      )}
    </div>
  );
}
