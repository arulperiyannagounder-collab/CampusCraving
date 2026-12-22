import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CAMPUS_BATCHES } from '../data/batches';
import { IndividualOrder, ParentOrder } from '../types/campus';

const MERCHANT_UPI_ID = 'arulperiyannagounder-1@oksbi';

const PAYMENT_METHODS = [
  { id: 'UPI (GPay / PhonePe)', label: 'UPI (GPay / PhonePe / Paytm)', icon: Smartphone },
  { id: 'Campus Wallet', label: 'Campus Wallet', icon: Wallet },
  { id: 'Debit / Credit Card', label: 'Debit / Credit Card', icon: CreditCard },
];

export function CheckoutPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const mode = searchParams.get('mode') === 'group' ? 'group' : 'individual';

  const {
    currentUser,
    individualCart,
    groupSummary,
    selectedBatchId,
    calculateDiscount,
    appliedPromoCode,
    placeIndividualOrder,
    placeGroupOrder,
    walletBalance,
    splitRequests,
    sendSplitApprovalRequest,
    removeDeclinedSplitMember,
    coverDeclinedSplitShare,
    refreshSplitRequestById,
  } = useApp();

  const selectedBatch =
    CAMPUS_BATCHES.find((b) => b.batchId === selectedBatchId) || CAMPUS_BATCHES[0];

  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS[0].id);
  const [splitViaWallet, setSplitViaWallet] = useState(false);
  const [activeSplitId, setActiveSplitId] = useState<string | null>(null);
  const [dropPoint, setDropPoint] = useState(selectedBatch.dropPointName);
  const [processing, setProcessing] = useState(false);
  const [confirmedIndividual, setConfirmedIndividual] = useState<IndividualOrder | null>(null);
  const [confirmedGroup, setConfirmedGroup] = useState<ParentOrder | null>(null);

  const activeSplitRequest = activeSplitId
    ? splitRequests.find((r) => r.splitId === activeSplitId) || null
    : null;

  useEffect(() => {
    if (!activeSplitId || activeSplitRequest?.status !== 'pending_approvals') return;
    const id = window.setInterval(() => {
      refreshSplitRequestById(activeSplitId);
    }, 5000);
    return () => window.clearInterval(id);
  }, [activeSplitId, activeSplitRequest?.status]);

  const indSubtotal = individualCart.reduce((s, c) => s + c.menuItem.price * c.quantity, 0);
  const indDelivery = indSubtotal > 0 ? 15 : 0;
  const indGst = Math.round(indSubtotal * 0.05 * 100) / 100;
  const indDiscount = calculateDiscount(indSubtotal);
  const indTotal = Math.max(0, Math.round((indSubtotal + indDelivery + indGst - indDiscount) * 100) / 100);
  const payableAmount = mode === 'group' ? groupSummary.totalAmount : indTotal;
  const upiUri = `upi://pay?pa=${MERCHANT_UPI_ID}&pn=Swiggy%20Campus&am=${payableAmount.toFixed(2)}&cu=INR&tn=${encodeURIComponent(mode === 'group' ? 'Campus Group Order' : 'Campus Order')}`;
  const upiQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;

  const handleConfirm = async () => {
    setProcessing(true);
    try {
      if (mode === 'group' && paymentMethod === 'Campus Wallet' && splitViaWallet) {
        const res = await sendSplitApprovalRequest(dropPoint);
        if (res.ok && res.request) {
          setActiveSplitId(res.request.splitId);
        }
        return;
      }

      if (mode === 'group') {
        const res = await placeGroupOrder(paymentMethod);
        if (res.ok && res.order) {
          setConfirmedGroup(res.order);
        }
      } else {
        const order = await placeIndividualOrder(paymentMethod, dropPoint);
        setConfirmedIndividual(order);
      }
    } finally {
      setProcessing(false);
    }
  };

  // Pending Approvals / Confirmed Split View
  if (activeSplitRequest) {
    const isConfirmed = activeSplitRequest.status === 'confirmed';
    const approvedCount = activeSplitRequest.members.filter(
      (m) => m.approvalStatus === 'approved'
    ).length;

    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-2xl rounded-3xl border border-gray-200 bg-white p-6 shadow-lg dark:border-gray-800 dark:bg-[#1a1a1d] sm:p-8"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-swiggy-orange">
              Split via Campus Wallet
            </p>
            <h1 className="mt-1 text-2xl font-extrabold text-gray-900 dark:text-gray-100">
              {isConfirmed ? 'Group Order Confirmed!' : 'Pending Approvals'}
            </h1>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              {isConfirmed
                ? 'All students have approved their shares. Kitchen is preparing your group order.'
                : `${approvedCount} of ${activeSplitRequest.members.length} students approved • Order confirms once everyone approves`}
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
              isConfirmed
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800'
                : 'bg-amber-50 text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800'
            }`}
          >
            {isConfirmed ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
            {isConfirmed ? 'Confirmed' : 'Pending Approvals'}
          </span>
        </div>

        <div className="mt-5 space-y-2.5">
          {activeSplitRequest.members.map((member) => (
            <div
              key={member.studentId}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 p-3.5 dark:border-gray-800 dark:bg-white/5"
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-900 dark:text-gray-100">
                    {member.studentId} — {member.studentName}
                  </span>
                  {member.studentId === activeSplitRequest.coordinatorStudentId && (
                    <span className="rounded bg-gray-900 px-1.5 py-0.5 text-[10px] font-bold text-white dark:bg-swiggy-orange">
                      COORDINATOR
                    </span>
                  )}
                </div>
                <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
                  {member.itemsSummary} •{' '}
                  <strong className="text-gray-900 dark:text-gray-100">
                    ₹{member.shareAmount.toFixed(2)}
                  </strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {member.approvalStatus === 'approved' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800">
                    <CheckCircle2 className="h-3 w-3" />
                    Approved
                  </span>
                )}
                {member.approvalStatus === 'pending' && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700 border border-amber-200 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800">
                    <Clock className="h-3 w-3" />
                    Waiting for Approval...
                  </span>
                )}
                {member.approvalStatus === 'declined' && (
                  <>
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-bold text-red-700 border border-red-200 dark:bg-red-950/60 dark:text-red-400 dark:border-red-800">
                      <XCircle className="h-3 w-3" />
                      Declined
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        removeDeclinedSplitMember(activeSplitRequest.splitId, member.studentId)
                      }
                      className="rounded-lg border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-700 hover:border-red-300 hover:text-red-600 dark:border-gray-700 dark:bg-[#1a1a1d] dark:text-gray-200"
                    >
                      Remove
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        coverDeclinedSplitShare(activeSplitRequest.splitId, member.studentId)
                      }
                      className="rounded-lg bg-swiggy-orange px-2.5 py-1 text-[11px] font-bold text-white hover:bg-swiggy-orangeHover"
                    >
                      Cover ₹{member.shareAmount.toFixed(2)}
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
          <div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400">Combined Total</p>
            <p className="text-xl font-extrabold text-swiggy-orange">
              ₹{activeSplitRequest.totalAmount.toFixed(2)}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="rounded-xl bg-swiggy-orange px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-swiggy-orangeHover"
            >
              Track in My Orders
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  // Confirmation Screen
  if (confirmedGroup || confirmedIndividual) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="mx-auto max-w-2xl rounded-3xl border border-emerald-100 bg-white p-6 text-center shadow-lg sm:p-10"
      >
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-swiggy-dark">
          Order Confirmed!
        </h1>
        <p className="mt-1 text-sm text-swiggy-muted">
          Mock payment via <span className="font-bold text-swiggy-dark">{paymentMethod}</span>{' '}
          succeeded. Your campus kitchen has started preparing your order.
        </p>

        {confirmedGroup && (
          <div className="mt-6 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-left">
            <div className="flex items-center justify-between border-b border-gray-200 pb-2">
              <span className="text-xs font-bold text-swiggy-muted">Combined Order ID</span>
              <span className="text-sm font-extrabold text-swiggy-orange">
                {confirmedGroup.parentOrderId}
              </span>
            </div>
            <p className="mt-2 text-xs font-bold text-swiggy-dark">
              Paid Once by {confirmedGroup.payerStudentId} • {confirmedGroup.totalRecipients}{' '}
              Students Preserved:
            </p>
            <div className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
              {confirmedGroup.suborders.map((sub) => (
                <div
                  key={sub.orderId}
                  className="flex items-center justify-between rounded-lg bg-white px-3 py-2 text-xs shadow-sm"
                >
                  <div>
                    <span className="font-bold text-swiggy-dark">
                      {sub.recipientStudentId} ({sub.recipientName})
                    </span>
                    <p className="text-[11px] text-swiggy-muted">
                      {sub.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                    </p>
                  </div>
                  <span className="rounded bg-swiggy-orangeLight px-2 py-0.5 text-[11px] font-bold text-swiggy-orange">
                    OTP: {sub.pickupOtp}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {confirmedIndividual && (
          <div className="mt-6 rounded-2xl border border-gray-100 bg-gray-50 p-4 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-swiggy-muted">Order ID</span>
              <span className="font-extrabold text-swiggy-orange">{confirmedIndividual.orderId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-swiggy-muted">Drop Point</span>
              <span className="font-bold text-swiggy-dark">{confirmedIndividual.dropPointName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-swiggy-muted">Total Paid</span>
              <span className="font-extrabold text-swiggy-dark">
                ₹{confirmedIndividual.totalAmount.toFixed(2)}
              </span>
            </div>
          </div>
        )}

        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/orders')}
            className="rounded-xl bg-swiggy-orange px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-swiggy-orangeHover"
          >
            Track in My Orders
          </button>
          <Link
            to="/"
            className="rounded-xl border border-gray-200 bg-white px-6 py-2.5 text-sm font-bold text-swiggy-dark hover:bg-gray-50"
          >
            Back to Home
          </Link>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
          {mode === 'group' ? 'Combined Group Checkout' : 'Checkout'}
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          {mode === 'group'
            ? 'One combined payment covers all students while preserving individual Student IDs'
            : 'Complete your campus order'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-7">
          {/* Student & Delivery Info */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-gray-100">
              <MapPin className="h-4 w-4 text-swiggy-orange" />
              Student &amp; Hostel Drop Information
            </h2>
            <div className="mt-3 grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-white/5">
                <p className="text-gray-500 dark:text-gray-400">Payer / Coordinator</p>
                <p className="font-bold text-gray-900 dark:text-gray-100">
                  {currentUser?.name} ({currentUser?.studentId})
                </p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-white/5">
                <p className="text-gray-500 dark:text-gray-400">Hostel &amp; Room</p>
                <p className="font-bold text-gray-900 dark:text-gray-100">
                  {currentUser?.hostelBlock} • {currentUser?.roomNumber}
                </p>
              </div>
            </div>
            <div className="mt-3">
              <label className="mb-1 block text-xs font-bold text-gray-900 dark:text-gray-100">
                Campus Drop Point
              </label>
              <select
                value={dropPoint}
                onChange={(e) => setDropPoint(e.target.value)}
                className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-gray-900 focus:border-swiggy-orange focus:outline-none dark:border-gray-800 dark:bg-[#0f0f10] dark:text-gray-100"
              >
                {CAMPUS_BATCHES.map((b) => (
                  <option key={b.batchId} value={b.dropPointName}>
                    {b.dropPointName} ({b.etaWindow})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Group Student-wise breakdown */}
          {mode === 'group' && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-gray-100">
                <Users className="h-4 w-4 text-swiggy-orange" />
                Student-Wise Order Allocation ({groupSummary.totalRecipients} Students)
              </h2>
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto pr-1">
                {groupSummary.recipientBreakdowns.map((rb) => (
                  <div
                    key={rb.studentId}
                    className="flex items-center justify-between rounded-xl bg-gray-50 px-3.5 py-2.5 text-xs dark:bg-white/5"
                  >
                    <div>
                      <span className="font-bold text-gray-900 dark:text-gray-100">
                        {rb.studentId} • {rb.studentName}
                      </span>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400">
                        {rb.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')}
                      </p>
                    </div>
                    <span className="font-bold text-swiggy-orange">
                      ₹{rb.finalAmount.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Payment Method */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-gray-100">
              <ShieldCheck className="h-4 w-4 text-swiggy-orange" />
              Payment Method (Demo Mock Payment)
            </h2>
            <div className="mt-3 space-y-2.5">
              {PAYMENT_METHODS.map((pm) => {
                const Icon = pm.icon;
                const isUpi = pm.id === 'UPI (GPay / PhonePe)';
                const isWallet = pm.id === 'Campus Wallet';
                const isSelected = paymentMethod === pm.id;
                return (
                  <div key={pm.id} className="space-y-2.5">
                    <label
                      className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 transition ${
                        isSelected
                          ? 'border-swiggy-orange bg-swiggy-orangeLight/60 dark:bg-swiggy-orange/15'
                          : 'border-gray-200 hover:border-orange-200 dark:border-gray-800 dark:hover:border-swiggy-orange/50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className="h-4.5 w-4.5 text-swiggy-orange" />
                        <span className="text-xs font-bold text-gray-900 dark:text-gray-100">{pm.label}</span>
                      </div>
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={isSelected}
                        onChange={() => setPaymentMethod(pm.id)}
                        className="h-4 w-4 text-swiggy-orange focus:ring-swiggy-orange"
                      />
                    </label>

                    {isWallet && isSelected && (
                      <div className="rounded-xl border border-gray-200 bg-gray-50 p-3.5 text-xs dark:border-gray-700 dark:bg-[#141417]">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-gray-600 dark:text-gray-400">
                            Available Campus Wallet Balance
                          </span>
                          <span className="font-extrabold text-gray-900 dark:text-gray-100">
                            ₹{walletBalance.toFixed(2)}
                          </span>
                        </div>
                        {mode === 'group' && (
                          <label className="mt-3 flex cursor-pointer items-start gap-2.5 border-t border-gray-200 pt-3 dark:border-gray-800">
                            <input
                              type="checkbox"
                              checked={splitViaWallet}
                              onChange={(e) => setSplitViaWallet(e.target.checked)}
                              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-swiggy-orange focus:ring-swiggy-orange"
                            />
                            <div>
                              <span className="font-bold text-gray-900 dark:text-gray-100">
                                Split Payment (Ask each student to approve their share)
                              </span>
                              <p className="mt-0.5 text-[11px] text-gray-500 dark:text-gray-400">
                                Only your share is approved now. Other students receive an approval
                                request in their account.
                              </p>
                            </div>
                          </label>
                        )}
                      </div>
                    )}

                    {isUpi && isSelected && payableAmount > 0 && (
                      <div className="rounded-xl border border-orange-200 bg-white p-4 text-center shadow-sm dark:border-gray-700 dark:bg-[#141417]">
                        <div className="mx-auto inline-block rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                          <img
                            src={upiQrUrl}
                            alt={`UPI QR Code for ₹${payableAmount.toFixed(2)}`}
                            width={200}
                            height={200}
                            className="h-[200px] w-[200px]"
                          />
                        </div>
                        <div className="mt-3 space-y-1">
                          <p className="text-xs font-semibold text-gray-900 dark:text-gray-100">
                            Merchant UPI ID:{' '}
                            <span className="font-mono font-bold">{MERCHANT_UPI_ID}</span>
                          </p>
                          <p className="text-sm font-extrabold text-swiggy-orange">
                            Amount: ₹{payableAmount.toFixed(2)}
                          </p>
                          <p className="text-[11px] text-gray-500 dark:text-gray-400">
                            Scan with GPay, PhonePe, or Paytm — amount auto-fills.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Billing Summary */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
            <h2 className="text-base font-extrabold text-gray-900 dark:text-gray-100">Final Billing Summary</h2>
            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between text-gray-500 dark:text-gray-400">
                <span>Food Subtotal</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  ₹{(mode === 'group' ? groupSummary.foodSubtotal : indSubtotal).toFixed(2)}
                </span>
              </div>
              {mode === 'group' && (
                <div className="flex justify-between text-gray-500 dark:text-gray-400">
                  <span>Hostel Packaging</span>
                  <span className="font-semibold text-gray-900 dark:text-gray-100">
                    ₹{groupSummary.packagingAmount.toFixed(2)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-gray-500 dark:text-gray-400">
                <span>Delivery Fee</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  ₹{(mode === 'group' ? groupSummary.deliveryFee : indDelivery).toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-gray-500 dark:text-gray-400">
                <span>GST (5%)</span>
                <span className="font-semibold text-gray-900 dark:text-gray-100">
                  ₹{(mode === 'group' ? groupSummary.gstAmount : indGst).toFixed(2)}
                </span>
              </div>
              {mode === 'individual' && indDiscount > 0 && (
                <div className="flex justify-between font-semibold text-emerald-600 dark:text-emerald-400">
                  <span>Discount ({appliedPromoCode})</span>
                  <span>-₹{indDiscount.toFixed(2)}</span>
                </div>
              )}
              <div className="border-t border-dashed border-gray-200 pt-3 flex items-center justify-between dark:border-gray-700">
                <span className="text-base font-extrabold text-gray-900 dark:text-gray-100">Payable Amount</span>
                <span className="text-2xl font-extrabold text-swiggy-orange">
                  ₹{(mode === 'group' ? groupSummary.totalAmount : indTotal).toFixed(2)}
                </span>
              </div>
            </div>

            <button
              type="button"
              disabled={
                processing ||
                (mode === 'group' ? groupSummary.totalItemsCount === 0 : individualCart.length === 0)
              }
              onClick={handleConfirm}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-swiggy-orange py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-swiggy-orangeHover disabled:cursor-not-allowed disabled:bg-gray-300"
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {mode === 'group' && paymentMethod === 'Campus Wallet' && splitViaWallet
                    ? 'Sending Approval Requests...'
                    : 'Processing Mock Payment...'}
                </>
              ) : mode === 'group' && paymentMethod === 'Campus Wallet' && splitViaWallet ? (
                'Send Split Approval Request'
              ) : (
                `Confirm & Pay ₹${(mode === 'group' ? groupSummary.totalAmount : indTotal).toFixed(2)}`
              )}
            </button>
            <p className="mt-2.5 text-center text-[11px] text-swiggy-muted">
              Demo simulation only — no real money or card credentials are processed.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
