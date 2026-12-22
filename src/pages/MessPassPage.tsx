import { useEffect, useState } from 'react';
import { Clock, Leaf, Loader2, Repeat, RotateCcw, Wallet } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useDualStreaks } from '../hooks/useDualStreaks';
import { StreakCalendarCard } from '../components/StreakCalendarCard';
import {
  fetchMessPassSkips,
  MessPassSummaryResponse,
  skipMessMealInApi,
  undoMessMealSkipInApi,
} from '../services/apiService';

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
  const { currentUser, showToast } = useApp();
  const { zeroWaste, orderStreak, refreshStreaks } = useDualStreaks();
  const studentId = currentUser?.studentId || 'STU001';
  const storageKey = `swiggy_mess_pass_skipped_${studentId}`;

  const [skippedIds, setSkippedIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch {
      return [];
    }
  });
  const [totalCredit, setTotalCredit] = useState<number>(() =>
    MESS_SCHEDULE.filter((m) => skippedIds.includes(m.id)).reduce(
      (sum, m) => sum + m.creditAmount,
      0
    )
  );
  const [totalWasteKg, setTotalWasteKg] = useState<number>(() =>
    Number((skippedIds.length * 0.45).toFixed(2))
  );
  const [loadingSlotId, setLoadingSlotId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  const applySummaryFromApi = (res: MessPassSummaryResponse) => {
    const matchedIds = MESS_SCHEDULE.filter((slot) =>
      res.skips.some(
        (s) =>
          s.meal_day.toLowerCase() === slot.day.toLowerCase() &&
          s.meal_type.toLowerCase() === slot.meal.toLowerCase()
      )
    ).map((slot) => slot.id);

    setSkippedIds(matchedIds);
    setTotalCredit(Number(res.totalCredit || 0));
    setTotalWasteKg(Number(res.totalWasteKg || 0));
    localStorage.setItem(storageKey, JSON.stringify(matchedIds));
  };

  useEffect(() => {
    let active = true;
    setSyncing(true);
    fetchMessPassSkips(studentId)
      .then((res) => {
        if (!active) return;
        applySummaryFromApi(res);
      })
      .catch(() => {
        // Graceful localStorage fallback if Render backend is waking up
      })
      .finally(() => {
        if (active) setSyncing(false);
      });
    return () => {
      active = false;
    };
  }, [studentId]);

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(skippedIds));
  }, [skippedIds, storageKey]);

  const handleSkipMeal = async (slot: MessMealSlot) => {
    if (loadingSlotId || skippedIds.includes(slot.id)) return;
    setLoadingSlotId(slot.id);
    try {
      const res = await skipMessMealInApi({
        student_id: studentId,
        meal_day: slot.day,
        meal_type: slot.meal,
        credit_amount: slot.creditAmount,
        waste_saved_kg: 0.45,
      });
      applySummaryFromApi(res);
      window.dispatchEvent(new Event('messpass-updated'));
      refreshStreaks();
      showToast(
        `Swapped ${slot.day} ${slot.meal} for ₹${slot.creditAmount} Swiggy Money credit!`,
        'success'
      );
    } catch {
      // Fallback to localStorage if backend is unreachable/waking
      const nextIds = [...skippedIds, slot.id];
      setSkippedIds(nextIds);
      setTotalCredit((prev) => prev + slot.creditAmount);
      setTotalWasteKg((prev) => Number((prev + 0.45).toFixed(2)));
      window.dispatchEvent(new Event('messpass-updated'));
      showToast(
        `Swapped ${slot.day} ${slot.meal} for ₹${slot.creditAmount} credit (offline mode).`,
        'success'
      );
    } finally {
      setLoadingSlotId(null);
    }
  };

  const handleUndoSkip = async (slot: MessMealSlot) => {
    if (loadingSlotId || !skippedIds.includes(slot.id)) return;
    setLoadingSlotId(slot.id);
    try {
      const res = await undoMessMealSkipInApi({
        student_id: studentId,
        meal_day: slot.day,
        meal_type: slot.meal,
      });
      applySummaryFromApi(res);
      window.dispatchEvent(new Event('messpass-updated'));
      refreshStreaks();
      showToast(`Restored ${slot.day} ${slot.meal} in your mess schedule.`, 'info');
    } catch {
      const nextIds = skippedIds.filter((id) => id !== slot.id);
      setSkippedIds(nextIds);
      setTotalCredit((prev) => Math.max(0, prev - slot.creditAmount));
      setTotalWasteKg((prev) => Math.max(0, Number((prev - 0.45).toFixed(2))));
      window.dispatchEvent(new Event('messpass-updated'));
      showToast(`Restored ${slot.day} ${slot.meal} in your mess schedule.`, 'info');
    } finally {
      setLoadingSlotId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-100 pb-5 dark:border-gray-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-swiggy-orangeLight px-3 py-1 text-xs font-bold text-swiggy-orange dark:bg-swiggy-orange/15">
            <Repeat className="h-3.5 w-3.5" />
            Swiggy MessPass Flex
          </div>
          {syncing && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-swiggy-orange" />
              Syncing with Supabase...
            </span>
          )}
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
          <p className="mt-2 text-3xl font-extrabold text-swiggy-orange">₹{totalCredit}</p>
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
            {totalWasteKg.toFixed(2)} kg
          </p>
          <p className="mt-1 text-xs text-emerald-800/80 dark:text-emerald-300/80">
            {skippedIds.length} surplus plate(s) prevented in your hostel mess this week
          </p>
        </div>
      </div>

      {/* LeetCode-Style Dual Streak & 12-Week Activity Heatmap */}
      <StreakCalendarCard zeroWaste={zeroWaste} orderStreak={orderStreak} />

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
                const isLoading = loadingSlotId === slot.id;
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

                    <div className="flex items-center gap-2">
                      {isSkipped ? (
                        <>
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center justify-center rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-700 cursor-default dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400 sm:min-w-[220px]"
                          >
                            Swapped • +₹{slot.creditAmount} Credited
                          </button>
                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => handleUndoSkip(slot)}
                            title="Undo skip"
                            aria-label={`Undo ${slot.day} ${slot.meal}`}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-gray-200 bg-white text-gray-500 hover:border-red-200 hover:text-red-600 transition dark:border-gray-700 dark:bg-[#242428] dark:text-gray-400"
                          >
                            {isLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isLoading}
                          onClick={() => handleSkipMeal(slot)}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-swiggy-orange px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:opacity-70 sm:min-w-[220px]"
                        >
                          {isLoading ? (
                            <>
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              Saving...
                            </>
                          ) : (
                            `Skip & Swap for ₹${slot.creditAmount} Credit`
                          )}
                        </button>
                      )}
                    </div>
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
