import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Gift,
  HeartPulse,
  Loader2,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FoodImage } from '../components/FoodImage';
import { fetchParentWallet, orderCareBoxInApi } from '../services/apiService';

interface CareBox {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  items: string[];
  tag: string;
  imageKey: string;
}

const CARE_BOXES: CareBox[] = [
  {
    id: 'care-exam',
    title: 'Exam Week Brain Fuel',
    subtitle: 'Almonds, dark chocolate, filter coffee & protein bars',
    price: 299,
    items: ['Badam Milk (2x)', 'Roasted Cashews & Almonds', 'Filter Coffee Concentrate'],
    tag: 'Most Requested',
    imageKey: 'badam-milk',
  },
  {
    id: 'care-immunity',
    title: 'Hostel Immunity Kit',
    subtitle: 'Warm herbal kadha, fresh seasonal fruits & honey',
    price: 249,
    items: ['Fresh Fruit Bowl', 'Ginger Cardamom Tea Pack', 'Vitamin-C Citrus Juice'],
    tag: 'Healthy Choice',
    imageKey: 'fruit-juice',
  },
  {
    id: 'care-birthday',
    title: 'Birthday Treat Box',
    subtitle: 'Mini celebration pack to share with hostel wingmates',
    price: 399,
    items: ['Gulab Jamun (6 pcs)', 'Masala Samosa Box', 'Badam Milk Bottles (4x)'],
    tag: 'Celebration',
    imageKey: 'samosa',
  },
];

const INITIAL_NUDGES = [
  { id: 'nudge-1', title: '5 Healthy Breakfasts This Week', progress: 5, target: 5, reward: 25 },
  { id: 'nudge-2', title: 'Fresh Fruit / Juice Add-on (3x)', progress: 2, target: 3, reward: 20 },
  { id: 'nudge-3', title: 'Zero-Sugar Immunity Streak', progress: 3, target: 3, reward: 30 },
];

export function ParentWalletPage() {
  const { currentUser, showToast } = useApp();
  const studentId = currentUser?.studentId || 'STU001';

  const [monthlyLimit, setMonthlyLimit] = useState(3000);
  const [healthySpent, setHealthySpent] = useState<number>(() => {
    const saved = localStorage.getItem('swiggy_parent_healthy_spent');
    return saved ? Number(saved) : 1120;
  });
  const [regularSpent, setRegularSpent] = useState<number>(() => {
    const saved = localStorage.getItem('swiggy_parent_regular_spent');
    return saved ? Number(saved) : 640;
  });
  const [remainingBalance, setRemainingBalance] = useState<number | null>(null);
  const [cashbackEarned, setCashbackEarned] = useState<number>(() => {
    const saved = localStorage.getItem('swiggy_parent_cashback');
    return saved ? Number(saved) : 45;
  });
  const [claimedNudges, setClaimedNudges] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('swiggy_parent_claimed_nudges') || '[]');
    } catch {
      return [];
    }
  });
  const [requestedBoxes, setRequestedBoxes] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('swiggy_parent_care_boxes') || '[]');
    } catch {
      return [];
    }
  });
  const [sendingBoxId, setSendingBoxId] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    let active = true;
    setSyncing(true);
    fetchParentWallet(studentId)
      .then((res) => {
        if (!active || !res.wallet) return;
        setMonthlyLimit(Number(res.wallet.monthly_allowance ?? 3000));
        setRemainingBalance(Number(res.wallet.remaining_balance ?? 1285));
        setHealthySpent(Number(res.wallet.healthy_spent ?? 1120));
        setRegularSpent(Number(res.wallet.regular_spent ?? 640));
        setCashbackEarned(Number(res.wallet.cashback_earned ?? 45));
        const orderedTitles = (res.careBoxes || []).map((c) => c.box_type);
        const orderedIds = CARE_BOXES.filter((b) => orderedTitles.includes(b.title)).map(
          (b) => b.id
        );
        if (orderedIds.length > 0) setRequestedBoxes(orderedIds);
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
    localStorage.setItem('swiggy_parent_healthy_spent', String(healthySpent));
    localStorage.setItem('swiggy_parent_regular_spent', String(regularSpent));
    localStorage.setItem('swiggy_parent_cashback', String(cashbackEarned));
    localStorage.setItem('swiggy_parent_claimed_nudges', JSON.stringify(claimedNudges));
    localStorage.setItem('swiggy_parent_care_boxes', JSON.stringify(requestedBoxes));
  }, [healthySpent, regularSpent, cashbackEarned, claimedNudges, requestedBoxes]);

  const totalSpent = healthySpent + regularSpent;
  const remaining =
    remainingBalance !== null
      ? remainingBalance
      : Math.max(0, monthlyLimit + cashbackEarned - totalSpent);
  const healthyPct = totalSpent > 0 ? Math.round((healthySpent / totalSpent) * 100) : 50;
  const regularPct = 100 - healthyPct;

  const handleClaimNudge = (id: string, reward: number) => {
    if (claimedNudges.includes(id)) return;
    setClaimedNudges((prev) => [...prev, id]);
    setCashbackEarned((prev) => prev + reward);
    if (remainingBalance !== null) {
      setRemainingBalance((prev) => (prev !== null ? prev + reward : prev));
    }
    showToast(`Unlocked ₹${reward} Healthy Nudge cashback!`, 'success');
  };

  const handleSendCareBox = async (box: CareBox) => {
    if (sendingBoxId) return;
    setSendingBoxId(box.id);
    try {
      const res = await orderCareBoxInApi({
        student_id: studentId,
        box_type: box.title,
        price: box.price,
      });
      setRemainingBalance(Number(res.wallet.remaining_balance));
      setHealthySpent(Number(res.wallet.healthy_spent));
      setRequestedBoxes((prev) => (prev.includes(box.id) ? prev : [...prev, box.id]));
      showToast(`${box.title} sent & funded via ParentWallet!`, 'success');
    } catch {
      // Fallback to localStorage if backend is waking/offline
      if (!requestedBoxes.includes(box.id)) {
        setRequestedBoxes((prev) => [...prev, box.id]);
        setHealthySpent((prev) => prev + box.price);
        if (remainingBalance !== null) {
          setRemainingBalance((prev) => Math.max(0, (prev ?? 0) - box.price));
        }
      }
      showToast(`${box.title} sent & funded via ParentWallet!`, 'success');
    } finally {
      setSendingBoxId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-100 pb-5 dark:border-gray-800">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-swiggy-orangeLight px-3 py-1 text-xs font-bold text-swiggy-orange dark:bg-swiggy-orange/15">
            <Wallet className="h-3.5 w-3.5" />
            Swiggy ParentWallet
          </div>
          {syncing && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-400">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-swiggy-orange" />
              Syncing with Supabase...
            </span>
          )}
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 sm:text-3xl">
          Allowance-Linked Nutrition &amp; Care Packs
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Shared monthly allowance for {currentUser?.name || 'Student'} with healthy meal nudges
          and 1-tap care boxes from home.
        </p>
      </div>

      {/* Allowance Overview Card */}
      <div className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d] lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-gray-400">
                  Monthly Allowance Balance
                </p>
                <div className="mt-1 flex items-baseline gap-2.5">
                  <span className="text-3xl font-extrabold text-gray-900 dark:text-gray-100">
                    ₹{remaining.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">
                    of ₹{monthlyLimit.toLocaleString('en-IN')} loaded
                  </span>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                Parent Linked
              </span>
            </div>

            {/* Healthy vs Regular Breakdown Bar */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                <span className="text-emerald-600 dark:text-emerald-400">
                  Healthy Meals &amp; Care ({healthyPct}% • ₹{healthySpent})
                </span>
                <span className="text-swiggy-orange">
                  Regular Cravings ({regularPct}% • ₹{regularSpent})
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  style={{ width: `${healthyPct}%` }}
                  className="bg-emerald-500 transition-all duration-300"
                />
                <div
                  style={{ width: `${regularPct}%` }}
                  className="bg-swiggy-orange transition-all duration-300"
                />
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 dark:border-gray-800">
            <div className="rounded-xl bg-gray-50/80 px-3.5 py-2.5 dark:bg-[#242428]">
              <p className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                Spent This Month
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-gray-900 dark:text-gray-100">
                ₹{totalSpent.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="rounded-xl bg-emerald-50/70 px-3.5 py-2.5 dark:bg-emerald-950/30">
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Bonus Cashback Unlocked
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
                ₹{cashbackEarned.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        </div>

        {/* Healthy Nudges & Cashback */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d] lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-gray-100">
              <HeartPulse className="h-4 w-4 text-emerald-600" />
              Healthy Nudges &amp; Cashback
            </h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
              +₹{cashbackEarned} Earned
            </span>
          </div>

          <div className="mt-4 space-y-3">
            {INITIAL_NUDGES.map((nudge) => {
              const ready = nudge.progress >= nudge.target;
              const claimed = claimedNudges.includes(nudge.id);
              return (
                <div
                  key={nudge.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/70 p-3 dark:border-gray-800 dark:bg-[#242428]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold leading-snug text-gray-900 dark:text-gray-100">
                      {nudge.title}
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      {nudge.progress}/{nudge.target} completed
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!ready || claimed}
                    onClick={() => handleClaimNudge(nudge.id, nudge.reward)}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-[11px] font-bold transition ${
                      claimed
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400'
                        : ready
                          ? 'bg-swiggy-orange text-white hover:bg-swiggy-orangeHover'
                          : 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    {claimed ? 'Claimed ✓' : ready ? `Claim ₹${nudge.reward}` : 'In Progress'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 1-Tap Send a Care Box */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Gift className="h-5 w-5 text-swiggy-orange" />
          <div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-gray-100">
              1-Tap Send a Care Box
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Request or trigger instant campus care packs billed directly to ParentWallet
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {CARE_BOXES.map((box) => {
            const isSent = requestedBoxes.includes(box.id);
            const isSending = sendingBoxId === box.id;
            return (
              <div
                key={box.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
              >
                <div className="relative h-28 w-full">
                  <FoodImage imageKey={box.imageKey} alt={box.title} className="h-full w-full" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                  <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-swiggy-orange px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white shadow">
                    <Sparkles className="h-3 w-3" />
                    {box.tag}
                  </span>
                  <span className="absolute bottom-2.5 right-3 rounded-lg bg-white/95 px-2.5 py-0.5 text-sm font-extrabold text-gray-900 shadow-sm">
                    ₹{box.price}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <h3 className="text-base font-extrabold text-gray-900 dark:text-gray-100">
                      {box.title}
                    </h3>
                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{box.subtitle}</p>
                    <ul className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-xs text-gray-700 dark:border-gray-800 dark:text-gray-300">
                      {box.items.map((item) => (
                        <li key={item} className="flex items-center gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => handleSendCareBox(box)}
                    className={`mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition ${
                      isSent
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'bg-swiggy-orange text-white shadow-sm hover:bg-swiggy-orangeHover disabled:opacity-70'
                    }`}
                  >
                    {isSending ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Sending...
                      </>
                    ) : isSent ? (
                      'Care Box Sent ✓ (Send Another)'
                    ) : (
                      '1-Tap Send / Request Box'
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
