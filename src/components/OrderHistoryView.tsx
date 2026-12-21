import React, { useMemo } from 'react';
import { Receipt, Users, QrCode, CheckCircle2, Clock } from 'lucide-react';
import { ParentOrder, StudentRecord } from '../types/campus';
import { getOrdersForStudent } from '../services/orderEngine';

interface OrderHistoryViewProps {
  orders: ParentOrder[];
  currentUser: StudentRecord;
  onOpenPickup: (parentOrderId: string) => void;
}

export const OrderHistoryView: React.FC<OrderHistoryViewProps> = ({
  orders,
  currentUser,
  onOpenPickup,
}) => {
  const { asRecipient, asCoordinator } = useMemo(
    () => getOrdersForStudent(orders, currentUser.studentId),
    [orders, currentUser.studentId]
  );

  return (
    <div className="space-y-8">
      {/* Section 1: Orders where logged-in student is a recipient */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-swiggy-dark">
              My Meal Orders ({currentUser.studentId} — {currentUser.name})
            </h2>
            <p className="text-xs text-swiggy-muted">
              Individual orders & allocations associated with your Student ID.
            </p>
          </div>
        </div>

        {asRecipient.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-swiggy-muted">
            No orders found for {currentUser.studentId}.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {asRecipient.map(({ parentOrder, suborder }) => (
              <div
                key={suborder.orderId}
                className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Receipt className="h-4 w-4 text-swiggy-orange" />
                      <span className="font-bold text-swiggy-dark text-sm">
                        {suborder.orderId}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-swiggy-muted">
                      Parent Order: {parentOrder.parentOrderId} • Coordinator:{' '}
                      {parentOrder.coordinatorStudentId}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      suborder.pickupStatus === 'COLLECTED'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {suborder.pickupStatus}
                  </span>
                </div>

                <div className="mt-3 rounded-xl bg-gray-50 p-3 text-xs">
                  <div className="font-semibold text-swiggy-dark">
                    {suborder.items
                      .map((i) => `${i.quantity}x ${i.name}`)
                      .join(' + ')}
                  </div>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-swiggy-muted">
                    <span>
                      Payment:{' '}
                      <strong className="text-blue-700">
                        {suborder.paymentStatus}
                      </strong>
                    </span>
                    <span>
                      Delivery: <strong>{parentOrder.deliveryStatus}</strong>
                    </span>
                    <span>
                      Share: <strong>₹{suborder.finalAmount.toFixed(2)}</strong>
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => onOpenPickup(parentOrder.parentOrderId)}
                    className="flex items-center gap-1.5 rounded-lg bg-swiggy-orangeLight px-3 py-1.5 text-xs font-bold text-swiggy-orange hover:bg-swiggy-orange hover:text-white"
                  >
                    <QrCode className="h-3.5 w-3.5" />
                    <span>Open Pickup Pass</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Multi-recipient orders coordinated by logged-in student */}
      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-bold text-swiggy-dark">
            Coordinated Multi-Recipient Batch Orders
          </h2>
          <p className="text-xs text-swiggy-muted">
            Full parent-child visibility for orders paid by {currentUser.studentId}.
          </p>
        </div>

        {asCoordinator.length === 0 ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center text-sm text-swiggy-muted">
            You have not coordinated any batch orders yet.
          </div>
        ) : (
          <div className="space-y-4">
            {asCoordinator.map((order) => {
              const collected = order.suborders.filter(
                (s) => s.pickupStatus === 'COLLECTED'
              ).length;
              return (
                <div
                  key={order.parentOrderId}
                  className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-swiggy-orange" />
                        <span className="font-bold text-swiggy-dark">
                          {order.parentOrderId}
                        </span>
                        <span className="rounded-full bg-green-100 px-2 py-0.5 text-[11px] font-bold text-green-800">
                          {order.paymentStatus}
                        </span>
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-swiggy-dark">
                          {order.deliveryStatus}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-swiggy-muted">
                        Payer: {order.payerStudentId} • {order.totalRecipients}{' '}
                        Recipients • Combined Total: ₹
                        {order.totalAmount.toFixed(2)}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-xs font-bold text-swiggy-orange">
                        {collected} / {order.totalRecipients} Collected
                      </span>
                      <button
                        type="button"
                        onClick={() => onOpenPickup(order.parentOrderId)}
                        className="rounded-xl bg-swiggy-dark px-3.5 py-2 text-xs font-bold text-white hover:opacity-90"
                      >
                        Manage Drop & Pickups
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                    {order.suborders.map((sub) => (
                      <div
                        key={sub.orderId}
                        className="rounded-xl border border-gray-100 bg-gray-50 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between font-bold text-swiggy-dark">
                          <span>{sub.recipientStudentId}</span>
                          {sub.pickupStatus === 'COLLECTED' ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-swiggy-green" />
                          ) : (
                            <Clock className="h-3.5 w-3.5 text-amber-500" />
                          )}
                        </div>
                        <div className="truncate text-swiggy-muted">
                          {sub.recipientName}
                        </div>
                        <div className="mt-1 truncate text-[11px] font-medium text-swiggy-dark">
                          {sub.items
                            .map((i) => `${i.quantity}x ${i.name}`)
                            .join(', ')}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
