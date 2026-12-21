import { useState } from 'react';
import {
  CalendarCheck,
  CheckCircle2,
  Clock,
  Loader2,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
} from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../data/subscriptions';
import { SubscriptionPlan } from '../types/campus';
import { useApp } from '../context/AppContext';
import { SubscriptionCard } from '../components/SubscriptionCard';
import { OrderStatusBadge } from '../components/OrderStatusBadge';
import { FoodImage } from '../components/FoodImage';

const BREAKFAST_SLOTS = ['07:30 AM – 07:45 AM', '08:15 AM – 08:30 AM', '08:45 AM – 09:00 AM'];
const MERCHANT_UPI_ID = 'arulperiyannagounder-1@oksbi';

export function SubscriptionPage() {
  const { menuItems, activeSubscription, subscribeToPlan, togglePauseSubscription } = useApp();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [dailySlot, setDailySlot] = useState(BREAKFAST_SLOTS[1]);
  const [preferredItems, setPreferredItems] = useState<string[]>([
    'Masala Dosa',
  ]);
  const [processingPayment, setProcessingPayment] = useState(false);

  const breakfastOptions = menuItems.filter((m) => m.category === 'Breakfast' && m.isAvailable);

  const togglePreferred = (name: string) => {
    setPreferredItems((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const handleConfirmSubscribe = async () => {
    if (!selectedPlan || processingPayment) return;
    setProcessingPayment(true);
    try {
      await subscribeToPlan(selectedPlan, dailySlot, preferredItems);
      setSelectedPlan(null);
    } finally {
      setProcessingPayment(false);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-swiggy-orange">
          Campus Breakfast Subscriptions
        </p>
        <h1 className="mt-1 text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
          Automated Morning Tiffin Plans
        </h1>
        <p className="mt-1.5 text-base text-gray-500 dark:text-gray-400">
          Wake up to hot South Indian breakfast at your hostel porch every morning without placing
          daily orders.
        </p>
      </div>

      {/* Active Subscription Card */}
      {activeSubscription && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-6 dark:border-emerald-900/60 dark:bg-emerald-950/20">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-extrabold text-gray-900 dark:text-gray-100">
                  {activeSubscription.planName}
                </h2>
                <OrderStatusBadge status={activeSubscription.status} />
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Student ID: <span className="font-bold">{activeSubscription.studentId}</span> •
                Daily Slot: <span className="font-bold">{activeSubscription.dailySlot}</span>
              </p>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                Valid from{' '}
                {new Date(activeSubscription.startDate).toLocaleDateString()} to{' '}
                {new Date(activeSubscription.endDate).toLocaleDateString()}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeSubscription.preferredItems.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-[#1a1a1d] dark:text-emerald-400"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={togglePauseSubscription}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-900 shadow-sm hover:border-swiggy-orange hover:text-swiggy-orange transition dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-100"
            >
              {activeSubscription.status === 'ACTIVE' ? (
                <>
                  <PauseCircle className="h-4 w-4 text-amber-500" />
                  Pause Subscription
                </>
              ) : (
                <>
                  <PlayCircle className="h-4 w-4 text-emerald-600" />
                  Resume Subscription
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid gap-6 md:grid-cols-3">
        {SUBSCRIPTION_PLANS.map((plan) => (
          <SubscriptionCard
            key={plan.id}
            plan={plan}
            isCurrentPlan={activeSubscription?.planId === plan.id}
            onSubscribe={(p) => setSelectedPlan(p)}
          />
        ))}
      </div>

      {/* Daily Breakfast Options Showcase */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-[#1a1a1d]">
        <div className="flex items-center gap-2">
          <CalendarCheck className="h-5 w-5 text-swiggy-orange" />
          <h2 className="text-lg font-extrabold text-gray-900 dark:text-gray-100">
            Daily Rotating Breakfast Options
          </h2>
        </div>
        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
          Subscribers can swap between any of these fresh morning dishes before 10:00 PM each night.
        </p>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {breakfastOptions.map((dish) => (
            <div
              key={dish.id}
              className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-gray-50/70 p-2.5 dark:border-gray-800 dark:bg-white/5"
            >
              <FoodImage
                imageKey={dish.imageKey}
                alt={dish.name}
                className="h-14 w-14 shrink-0 rounded-xl"
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-gray-900 dark:text-gray-100">{dish.name}</p>
                <p className="text-[11px] text-gray-500 dark:text-gray-400">{dish.calories || '300 kcal'}</p>
                <span className="inline-block mt-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  Included in Plan
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Subscribe & UPI QR Payment Modal */}
      {selectedPlan && (() => {
        const upiUri = `upi://pay?pa=${MERCHANT_UPI_ID}&pn=Swiggy%20Campus&am=${Number(selectedPlan.price).toFixed(2)}&cu=INR&tn=${encodeURIComponent(selectedPlan.name)}`;
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm">
            <div className="my-auto w-full max-w-lg rounded-3xl bg-white p-6 shadow-2xl dark:border dark:border-gray-800 dark:bg-[#1a1a1d]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl font-extrabold text-gray-900 dark:text-gray-100">
                    {selectedPlan.name}
                  </h3>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Choose your morning slot &amp; scan UPI QR to activate your plan.
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Payable Amount</p>
                  <p className="text-xl font-extrabold text-swiggy-orange">
                    ₹{Number(selectedPlan.price).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-bold text-gray-900 dark:text-gray-100">
                  <Clock className="h-3.5 w-3.5 text-swiggy-orange" />
                  Morning Drop Slot
                </label>
                <div className="grid gap-2 sm:grid-cols-3">
                  {BREAKFAST_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setDailySlot(slot)}
                      className={`rounded-xl border px-3 py-2 text-[11px] font-bold transition ${
                        dailySlot === slot
                          ? 'border-swiggy-orange bg-swiggy-orangeLight text-swiggy-orange dark:bg-swiggy-orange/15'
                          : 'border-gray-200 text-gray-800 dark:border-gray-800 dark:text-gray-200'
                      }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4">
                <label className="mb-2 block text-xs font-bold text-gray-900 dark:text-gray-100">
                  Preferred Breakfast Dishes
                </label>
                <div className="flex flex-wrap gap-2">
                  {breakfastOptions.map((dish) => {
                    const active = preferredItems.includes(dish.name);
                    return (
                      <button
                        key={dish.id}
                        type="button"
                        onClick={() => togglePreferred(dish.name)}
                        className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? 'border-swiggy-orange bg-swiggy-orange text-white'
                            : 'border-gray-200 bg-gray-50 text-gray-800 dark:border-gray-800 dark:bg-white/5 dark:text-gray-200'
                        }`}
                      >
                        {active && <CheckCircle2 className="h-3 w-3" />}
                        {dish.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* UPI QR Payment Section */}
              <div className="mt-5 rounded-2xl border border-orange-200 bg-swiggy-orangeLight/30 p-4 text-center dark:border-gray-700 dark:bg-[#141417]">
                <div className="mb-2 flex items-center justify-center gap-1.5 text-xs font-extrabold text-gray-900 dark:text-gray-100">
                  <ShieldCheck className="h-4 w-4 text-swiggy-orange" />
                  UPI (GPay / PhonePe / Paytm)
                </div>
                <div className="mx-auto inline-block rounded-xl border border-gray-100 bg-white p-3 shadow-sm">
                  <img
                    src={qrUrl}
                    alt={`UPI QR Code for ₹${Number(selectedPlan.price).toFixed(2)}`}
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
                    Amount: ₹{Number(selectedPlan.price).toFixed(2)}
                  </p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    Scan with GPay, PhonePe, or Paytm — amount auto-fills.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-end gap-2 border-t border-gray-100 pt-4 dark:border-gray-800">
                <button
                  type="button"
                  disabled={processingPayment}
                  onClick={() => setSelectedPlan(null)}
                  className="rounded-xl border border-gray-200 px-4 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={processingPayment}
                  onClick={handleConfirmSubscribe}
                  className="inline-flex items-center gap-2 rounded-xl bg-swiggy-orange px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-swiggy-orangeHover disabled:cursor-not-allowed disabled:bg-gray-300"
                >
                  {processingPayment ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Activating...
                    </>
                  ) : (
                    `Pay & Activate Plan (₹${selectedPlan.price})`
                  )}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
