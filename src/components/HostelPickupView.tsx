import React, { useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Truck,
  QrCode,
  CheckCircle2,
  AlertTriangle,
  KeyRound,
  Package,
  ShieldAlert,
} from 'lucide-react';
import { ParentOrder, StudentRecord } from '../types/campus';
import { buildPickupPass } from '../services/orderEngine';

interface HostelPickupViewProps {
  orders: ParentOrder[];
  selectedOrderId: string | null;
  currentUser: StudentRecord;
  onSelectOrder: (parentOrderId: string) => void;
  onConfirmHostelDelivery: (parentOrderId: string) => void;
  onVerifyPickup: (params: {
    parentOrderId: string;
    orderId: string;
    studentId: string;
    tokenOrOtp: string;
  }) => { success: boolean; message: string };
}

export const HostelPickupView: React.FC<HostelPickupViewProps> = ({
  orders,
  selectedOrderId,
  currentUser,
  onSelectOrder,
  onConfirmHostelDelivery,
  onVerifyPickup,
}) => {
  const paidOrders = useMemo(
    () => orders.filter((o) => o.paymentStatus === 'PAID'),
    [orders]
  );

  const activeOrder = useMemo(
    () =>
      paidOrders.find((o) => o.parentOrderId === selectedOrderId) ??
      paidOrders[0] ??
      null,
    [paidOrders, selectedOrderId]
  );

  const [selectedSuborderId, setSelectedSuborderId] = useState<string | null>(
    null
  );
  const [tokenOrOtpInput, setTokenOrOtpInput] = useState('');
  const [pickupFeedback, setPickupFeedback] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  const activeSuborder = useMemo(() => {
    if (!activeOrder) return null;
    return (
      activeOrder.suborders.find((s) => s.orderId === selectedSuborderId) ??
      activeOrder.suborders.find(
        (s) => s.recipientStudentId === currentUser.studentId
      ) ??
      activeOrder.suborders[0]
    );
  }, [activeOrder, selectedSuborderId, currentUser.studentId]);

  const pickupPass = useMemo(() => {
    if (!activeOrder || !activeSuborder) return null;
    return buildPickupPass(activeOrder, activeSuborder);
  }, [activeOrder, activeSuborder]);

  if (paidOrders.length === 0) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-sm">
        <Package className="mx-auto h-12 w-12 text-gray-300" />
        <h2 className="mt-3 text-lg font-bold text-swiggy-dark">
          No Paid Batch Orders Ready for Hostel Drop
        </h2>
        <p className="mt-1 text-sm text-swiggy-muted">
          Place and pay for a single or multi-recipient order in Group Cart first.
        </p>
      </div>
    );
  }

  const collectedCount = activeOrder
    ? activeOrder.suborders.filter((s) => s.pickupStatus === 'COLLECTED').length
    : 0;

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder || !activeSuborder) return;
    const res = onVerifyPickup({
      parentOrderId: activeOrder.parentOrderId,
      orderId: activeSuborder.orderId,
      studentId: activeSuborder.recipientStudentId,
      tokenOrOtp: tokenOrOtpInput,
    });
    setPickupFeedback(res);
  };

  return (
    <div className="space-y-6">
      {/* Order Selector + Hostel Batch Delivery Control */}
      {activeOrder && (
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Select Parent Batch Order"
                value={activeOrder.parentOrderId}
                onChange={(e) => {
                  onSelectOrder(e.target.value);
                  setPickupFeedback(null);
                  setTokenOrOtpInput('');
                }}
                className="rounded-xl border border-gray-300 bg-gray-50 px-3 py-1.5 text-sm font-bold text-swiggy-dark"
              >
                {paidOrders.map((o) => (
                  <option key={o.parentOrderId} value={o.parentOrderId}>
                    {o.parentOrderId} ({o.totalRecipients} recipients • ₹
                    {o.totalAmount.toFixed(2)})
                  </option>
                ))}
              </select>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                  activeOrder.deliveryStatus === 'DELIVERED_TO_HOSTEL'
                    ? 'bg-green-100 text-green-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {activeOrder.deliveryStatus}
              </span>
              <span className="rounded-full bg-swiggy-orangeLight px-2.5 py-0.5 text-xs font-bold text-swiggy-orange">
                {collectedCount} / {activeOrder.totalRecipients} Picked Up
              </span>
            </div>
            <p className="text-xs text-swiggy-muted">
              Coordinator/Payer: <strong>{activeOrder.payerStudentId}</strong> •{' '}
              {activeOrder.dropPointName}
            </p>
          </div>

          {activeOrder.deliveryStatus !== 'DELIVERED_TO_HOSTEL' ? (
            <button
              type="button"
              onClick={() => {
                onConfirmHostelDelivery(activeOrder.parentOrderId);
                setPickupFeedback(null);
              }}
              className="flex items-center justify-center gap-2 rounded-xl bg-swiggy-orange px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover"
            >
              <Truck className="h-4 w-4" />
              <span>Confirm Hostel Batch Delivery</span>
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-green-50 px-4 py-2 text-xs font-bold text-green-800">
              <CheckCircle2 className="h-4 w-4 text-swiggy-green" />
              <span>Delivered to {activeOrder.hostelBlock} Drop-Point</span>
            </div>
          )}
        </div>
      )}

      {activeOrder && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left: All Individual Recipient Suborders */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-7">
            <h2 className="text-base font-bold text-swiggy-dark">
              Recipient Suborders ({activeOrder.suborders.length})
            </h2>
            <p className="text-xs text-swiggy-muted">
              Select a student to view their independent Pickup Pass and verify collection.
            </p>

            <div className="mt-4 divide-y divide-gray-100">
              {activeOrder.suborders.map((sub) => {
                const isSelected = sub.orderId === activeSuborder?.orderId;
                return (
                  <div
                    key={sub.orderId}
                    onClick={() => {
                      setSelectedSuborderId(sub.orderId);
                      setTokenOrOtpInput('');
                      setPickupFeedback(null);
                    }}
                    className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 rounded-xl p-3 transition ${
                      isSelected
                        ? 'bg-swiggy-orangeLight/60 ring-1 ring-swiggy-orange'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-swiggy-dark text-sm">
                          {sub.recipientStudentId}
                        </span>
                        <span className="text-sm text-swiggy-dark">
                          — {sub.recipientName}
                        </span>
                        <span className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-semibold text-swiggy-muted">
                          {sub.orderId}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-swiggy-muted">
                        {sub.items
                          .map((i) => `${i.quantity}x ${i.name}`)
                          .join(' + ')}{' '}
                        • ₹{sub.finalAmount.toFixed(2)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                        {sub.paymentStatus}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          sub.pickupStatus === 'COLLECTED'
                            ? 'bg-green-100 text-green-800'
                            : sub.pickupStatus === 'READY_FOR_PICKUP'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {sub.pickupStatus}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Individual Pickup Pass + QR/OTP Verification */}
          <div className="lg:col-span-5">
            {pickupPass && (
              <div className="sticky top-20 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <div className="flex items-center gap-2">
                    <QrCode className="h-5 w-5 text-swiggy-orange" />
                    <h2 className="text-base font-bold text-swiggy-dark">
                      Individual Pickup Pass
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      pickupPass.pickupStatus === 'COLLECTED'
                        ? 'bg-green-100 text-green-800'
                        : pickupPass.pickupStatus === 'READY_FOR_PICKUP'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {pickupPass.pickupStatus}
                  </span>
                </div>

                <div className="mt-4 flex flex-col items-center rounded-xl bg-gray-50 p-4">
                  <div className="rounded-xl bg-white p-3 shadow-sm">
                    <QRCodeSVG value={pickupPass.pickupToken} size={136} />
                  </div>
                  <div className="mt-3 text-center">
                    <div className="text-sm font-extrabold text-swiggy-dark">
                      {pickupPass.recipientStudentId} — {pickupPass.recipientName}
                    </div>
                    <div className="text-xs text-swiggy-muted">
                      Order: {pickupPass.orderId} • Parent: {pickupPass.parentOrderId}
                    </div>
                    <div className="mt-1 text-xs font-medium text-swiggy-dark">
                      {pickupPass.itemsSummary}
                    </div>
                  </div>

                  <div className="mt-3 flex w-full items-center justify-between rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs">
                    <span className="flex items-center gap-1 text-swiggy-muted">
                      <KeyRound className="h-3.5 w-3.5 text-swiggy-orange" />
                      OTP Fallback:
                    </span>
                    <span className="font-mono text-sm font-bold tracking-widest text-swiggy-dark">
                      {pickupPass.pickupOtp}
                    </span>
                  </div>
                </div>

                {/* Verification Form */}
                <form onSubmit={handleVerify} className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-swiggy-dark">
                      Verify Pickup (Scan QR Token or Enter 6-Digit OTP)
                    </label>
                    <input
                      type="text"
                      value={tokenOrOtpInput}
                      onChange={(e) => setTokenOrOtpInput(e.target.value)}
                      placeholder="Paste QR token or enter 6-digit OTP"
                      className="mt-1 w-full rounded-xl border border-gray-300 px-3 py-2 text-xs font-mono focus:border-swiggy-orange focus:outline-none"
                    />
                    <div className="mt-1.5 flex gap-2">
                      <button
                        type="button"
                        onClick={() => setTokenOrOtpInput(pickupPass.pickupToken)}
                        className="rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-swiggy-dark hover:bg-gray-200"
                      >
                        Fill QR Token
                      </button>
                      <button
                        type="button"
                        onClick={() => setTokenOrOtpInput(pickupPass.pickupOtp)}
                        className="rounded-lg bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-swiggy-dark hover:bg-gray-200"
                      >
                        Fill OTP ({pickupPass.pickupOtp})
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={activeOrder.deliveryStatus !== 'DELIVERED_TO_HOSTEL'}
                    className="w-full rounded-xl bg-swiggy-green py-2.5 text-sm font-bold text-white transition hover:opacity-95 disabled:cursor-not-allowed disabled:bg-gray-300"
                  >
                    {pickupPass.pickupStatus === 'COLLECTED'
                      ? 'Test Duplicate Pickup Block'
                      : `Confirm Pickup for ${pickupPass.recipientStudentId}`}
                  </button>
                </form>

                {pickupFeedback && (
                  <div
                    className={`mt-3 flex items-start gap-2 rounded-xl border p-3 text-xs font-medium ${
                      pickupFeedback.success
                        ? 'border-green-200 bg-green-50 text-green-900'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    {pickupFeedback.success ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-swiggy-green" />
                    ) : (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                    )}
                    <span>{pickupFeedback.message}</span>
                  </div>
                )}

                {activeOrder.deliveryStatus !== 'DELIVERED_TO_HOSTEL' && (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-amber-50 p-2.5 text-xs text-amber-800">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>
                      Click "Confirm Hostel Batch Delivery" above to unlock pickup passes.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
