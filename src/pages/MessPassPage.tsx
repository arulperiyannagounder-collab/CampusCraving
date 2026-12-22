import { useEffect, useState } from 'react';
import { Clock, Leaf, Repeat, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface MessMealSlot {
  id: string;
  day: string;
  meal: 'Breakfast' | 'Lunch' | 'Dinner';
  timing: string;
  menuSummary: string;
  creditAmount: number;
  eligible: boolean;
}

const MESS_SCHEDULE: MessMealSlot[] = [
  {
    id: 'meal-today-lunch',
    day: 'Today',
    meal: 'Lunch',
    timing: '12:30 PM – 02:00 PM',
    menuSummary: 'Mini Meals, Sambar, Rasam, Poriyal & Curd',
    creditAmount: 55,
    eligible: true,
  },
  {
    id: 'meal-today-dinner',
    day: 'Today',
    meal: 'Dinner',
    timing: '07:30 PM – 09:00 PM',
    menuSummary: 'Chapati, Veg Kurma, Tomato Rice & Raita',
    creditAmount: 50,
    eligible: true,
  },
  {
    id: 'meal-tom-breakfast',
    day: 'Tomorrow',
    meal: 'Breakfast',
    timing: '07:45 AM – 09:00 AM',
    menuSummary: 'Idli, Medu Vada, Pongal & Filter Coffee',
    creditAmount: 45,
    eligible: true,
  },
  {
    id: 'meal-tom-lunch',
    day: 'Tomorrow',
    meal: 'Lunch',
    timing: '12:30 PM – 02:00 PM',
    menuSummary: 'Veg Pulao, Dal Tadka, Papad & Buttermilk',
    creditAmount: 60,
    eligible: true,
  },
  {
    id: 'meal-tom-dinner',
    day: 'Tomorrow',
    meal: 'Dinner',
    timing: '07:30 PM – 09:00 PM',
    menuSummary: 'Parotta, Veg Salna & Lemon Rice',
    creditAmount: 50,
    eligible: true,
  },
];

export function MessPassPage() {
  const { showToast } = useApp();

  const [skippedIds, setSkippedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('swiggy_mess_pass_skipped') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem('swiggy_mess_pass_skipped', JSON.stringify(skippedIds));
  }, [skippedIds]);

  const totalCredits = MESS_SCHEDULE.filter((m) => skippedIds.includes(m.id)).reduce(
    (sum, m) => sum + m.creditAmount,
    0
  );
  const wasteSavedKg = (skippedIds.length * 0.45).toFixed(2);

  const handleToggleSkip = (slot: MessMealSlot) => {
    const isSkipped = skippedIds.includes(slot.id);
    if (isSkipped) {
      setSkippedIds((prev) => prev.filter((id) => id !== slot.id));
      showToast(`Restored ${slot.day} ${slot.meal} in your mess schedule.`, 'info');
    } else {
      setSkippedIds((prev) => [...prev, slot.id]);
      showToast(
        `Swapped ${slot.day} ${slot.meal} for ₹${slot.creditAmount} Swiggy Money credit!`,
        'success'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-100 pb-5 dark:border-gray-800">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-swiggy-orangeLight px-3 py-1 text-xs font-bold text-swiggy-orange dark:bg-swiggy-orange/15">
          <Repeat className="h-3.5 w-3.5" />
          Swiggy MessPass Flex
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 sm:text-3xl">
          Skip-a-Meal Credit Swap
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Skipping hostel mess? Opt out at least 4 hours early to earn ₹45–₹60 Swiggy Money credit
          and prevent food waste.
        </p>
      </div>

      {/* Live Credit Wallet & Impact Cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Swiggy Money Credit Wallet
            </span>
            <Wallet className="h-4.5 w-4.5 text-swiggy-orange" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-swiggy-orange">₹{totalCredits}</p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {skippedIds.length} meal(s) swapped • Usable on any SwiggyCampus order
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5 shadow-sm dark:border-emerald-900/40 dark:bg-emerald-950/20">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
              Food Waste Saved
            </span>
            <Leaf className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
            {wasteSavedKg} kg
          </p>
          <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-300/80">
            {skippedIds.length} surplus plate(s) prevented in your hostel mess this week
          </p>
        </div>
      </div>

      {/* Hostel Mess Meal Schedule Grouped by Day */}
      <div className="space-y-6">
        {(['Today', 'Tomorrow'] as const).map((dayGroup) => {
          const daySlots = MESS_SCHEDULE.filter((s) => s.day === dayGroup);
          return (
            <section key={dayGroup} className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                {dayGroup.toUpperCase()}
              </h2>
              {daySlots.map((slot) => {
                const isSkipped = skippedIds.includes(slot.id);
                return (
                  <div
                    key={slot.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                          {slot.meal}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
                          <Clock className="h-3 w-3" />
                          Opt out ≥ 4 hrs in advance
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {slot.timing} • {slot.menuSummary}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleSkip(slot)}
                      className={`inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-xs font-bold transition sm:min-w-[220px] ${
                        isSkipped
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400'
                          : 'bg-swiggy-orange text-white shadow-sm hover:bg-swiggy-orangeHover'
                      }`}
                    >
                      {isSkipped
                        ? `Swapped (+₹${slot.creditAmount} Credit) ✓`
                        : `Skip & Swap for ₹${slot.creditAmount} Credit`}
                    </button>
                  </div>
                );
              })}
            </section>
          );
        })}
      </div>
    </div>
  );
}
