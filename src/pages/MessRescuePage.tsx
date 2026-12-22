import { useEffect, useState } from 'react';
import { CheckCircle2, Clock, Leaf, MapPin, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FoodImage } from '../components/FoodImage';

interface GrabBag {
  id: string;
  title: string;
  vendor: string;
  rescuePrice: number;
  originalWorth: number;
  initialRemaining: number;
  contentsHint: string;
  imageKey: string;
}

const GRAB_BAGS: GrabBag[] = [
  {
    id: 'bag-bakery',
    title: 'Bakery Grab Bag',
    vendor: 'Campus Crust Bakery',
    rescuePrice: 99,
    originalWorth: 250,
    initialRemaining: 6,
    contentsHint: 'Assorted veg puffs, croissants & muffins',
    imageKey: 'puffs',
  },
  {
    id: 'bag-biryani',
    title: 'Late-Night Biryani Rescue',
    vendor: 'Madurai Spice Kitchen',
    rescuePrice: 120,
    originalWorth: 280,
    initialRemaining: 4,
    contentsHint: '1 full Dum Biryani + Raita + Salna',
    imageKey: 'chicken-biryani',
  },
  {
    id: 'bag-tiffin',
    title: 'Tiffin Combo Bag',
    vendor: 'Tiffin Express Counter',
    rescuePrice: 79,
    originalWorth: 180,
    initialRemaining: 7,
    contentsHint: 'Idli/Dosa surplus combo with fresh chutneys',
    imageKey: 'idli',
  },
  {
    id: 'bag-snacks',
    title: 'Evening Chai & Snacks Box',
    vendor: 'Nescafe Campus Kiosk',
    rescuePrice: 69,
    originalWorth: 160,
    initialRemaining: 5,
    contentsHint: 'Samosas, cutlets & sandwich pack',
    imageKey: 'samosa',
  },
];

interface Reservation {
  bagId: string;
  title: string;
  mode: 'Pickup' | 'Batch Hostel Drop';
  code: string;
  price: number;
}

export function MessRescuePage() {
  const { showToast } = useApp();

  const [secondsLeft, setSecondsLeft] = useState(3412); // ~56 mins demo countdown
  const [deliveryMode, setDeliveryMode] = useState<'Pickup' | 'Batch Hostel Drop'>(
    'Batch Hostel Drop'
  );
  const [reservations, setReservations] = useState<Reservation[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('swiggy_mess_rescue_reservations') || '[]');
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 3600));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    localStorage.setItem('swiggy_mess_rescue_reservations', JSON.stringify(reservations));
  }, [reservations]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  const getRemainingCount = (bag: GrabBag) => {
    const reservedCount = reservations.filter((r) => r.bagId === bag.id).length;
    return Math.max(0, bag.initialRemaining - reservedCount);
  };

  const handleReserve = (bag: GrabBag) => {
    if (getRemainingCount(bag) <= 0) return;
    const newRes: Reservation = {
      bagId: bag.id,
      title: bag.title,
      mode: deliveryMode,
      code: `RES-${Math.floor(1000 + Math.random() * 9000)}`,
      price: bag.rescuePrice,
    };
    setReservations((prev) => [newRes, ...prev]);
    showToast(`Reserved ${bag.title} (${deliveryMode}) • Code ${newRes.code}`, 'success');
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-100 pb-5 dark:border-gray-800">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400">
          <Leaf className="h-3.5 w-3.5" />
          Swiggy MessRescue • Zero-Waste Night Drops
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 sm:text-3xl">
          Hyperlocal Surplus Grab Bags
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Rescue fresh end-of-day food from campus cafes, bakeries &amp; tiffin centres at 50–60%
          off.
        </p>
      </div>

      {/* Active Window Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-orange-200 bg-swiggy-orangeLight/70 p-5 dark:border-swiggy-orange/30 dark:bg-swiggy-orange/10">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-swiggy-orange text-white shadow-sm">
            <Clock className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
              Night Drop Window Active • 9:30 PM – 10:30 PM
            </p>
            <p className="text-xs text-gray-600 dark:text-gray-300">
              Reserve before window closes in{' '}
              <span className="font-mono font-bold text-swiggy-orange">
                {String(mins).padStart(2, '0')}m : {String(secs).padStart(2, '0')}s
              </span>
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 dark:border-gray-700 dark:bg-[#1a1a1d]">
          {(['Batch Hostel Drop', 'Pickup'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setDeliveryMode(m)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                deliveryMode === m
                  ? 'bg-swiggy-orange text-white'
                  : 'text-gray-600 hover:text-gray-900 dark:text-gray-300'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Mystery Grab Bags Grid */}
      <div className="grid gap-4 md:grid-cols-2">
        {GRAB_BAGS.map((bag) => {
          const left = getRemainingCount(bag);
          const discountPct = Math.round(
            ((bag.originalWorth - bag.rescuePrice) / bag.originalWorth) * 100
          );
          return (
            <div
              key={bag.id}
              className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
            >
              <div className="relative h-32 w-full shrink-0">
                <FoodImage imageKey={bag.imageKey} alt={bag.title} className="h-full w-full" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />
                <span className="absolute left-3 top-3 inline-block rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow">
                  {discountPct}% OFF • {left} bags left
                </span>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-extrabold text-gray-900 dark:text-gray-100">
                      {bag.title}
                    </h3>
                    <p className="flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400">
                      <MapPin className="h-3.5 w-3.5 text-swiggy-orange" />
                      {bag.vendor}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xl font-extrabold text-swiggy-orange">
                      ₹{bag.rescuePrice}
                    </span>
                    <p className="text-xs text-gray-400 line-through">Worth ₹{bag.originalWorth}</p>
                  </div>
                </div>

                <p className="mt-3 rounded-xl bg-gray-50 px-3 py-2 text-xs text-gray-600 dark:bg-[#242428] dark:text-gray-300">
                  Mystery Bag Hint: {bag.contentsHint}
                </p>

                <div className="mt-auto pt-4">
                  <button
                    type="button"
                    disabled={left === 0}
                    onClick={() => handleReserve(bag)}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-swiggy-orange py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:cursor-not-allowed disabled:bg-gray-300 dark:disabled:bg-gray-700"
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {left === 0 ? 'Sold Out Tonight' : `Reserve Bag (${deliveryMode})`}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Active Reservations */}
      {reservations.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm dark:border-emerald-900/50 dark:bg-[#1a1a1d]">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-gray-900 dark:text-gray-100">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Your Reserved Rescue Bags ({reservations.length})
          </h2>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {reservations.map((r, idx) => (
              <div
                key={`${r.code}-${idx}`}
                className="flex items-center justify-between rounded-xl border border-gray-100 bg-gray-50 px-3.5 py-2.5 text-xs dark:border-gray-800 dark:bg-[#242428]"
              >
                <div>
                  <p className="font-bold text-gray-900 dark:text-gray-100">{r.title}</p>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {r.mode} • Code: <strong className="text-swiggy-orange">{r.code}</strong>
                  </p>
                </div>
                <span className="font-extrabold text-gray-900 dark:text-gray-100">₹{r.price}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
