import { useEffect, useState } from 'react';
import { Award, ChevronDown, Compass, Loader2, Plus, Star } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MenuItem } from '../types/campus';
import { fetchSeniorRewards, recordFreshersGuideOrder } from '../services/apiService';
import { FoodImage } from '../components/FoodImage';

interface PlaylistSpot {
  name: string;
  vendor: string;
  price: number;
  note: string;
  isVeg: boolean;
}

interface CuratedPlaylist {
  id: string;
  title: string;
  curator: string;
  batchYear: string;
  rating: number;
  description: string;
  spots: PlaylistSpot[];
}

const CURATED_PLAYLISTS: CuratedPlaylist[] = [
  {
    id: 'guide-dosa',
    title: 'Top 5 Dosa Spots Under ₹80 Near Campus',
    curator: 'Arjun S',
    batchYear: 'Batch of 2024',
    rating: 4.9,
    description: 'Crispy ghee roasts and budget morning tiffin vetted by final-year hostellers.',
    spots: [
      { name: 'Masala Dosa', vendor: 'Tiffin Express', price: 50, note: 'Extra crispy with 2 chutneys', isVeg: true },
      { name: 'Plain Dosa', vendor: 'Sri Murugan Mess', price: 45, note: 'Quick 8 AM counter pickup', isVeg: true },
      { name: 'Onion Rava Dosa', vendor: 'Campus Corner Cafe', price: 75, note: 'Best paired with filter coffee', isVeg: true },
    ],
  },
  {
    id: 'guide-biryani',
    title: 'Best Late-Night Biryani',
    curator: 'Kavya M',
    batchYear: 'Batch of 2025',
    rating: 4.8,
    description: 'Aromatic Seeraga Samba & Hyderabadi biryani spots open during exam nights.',
    spots: [
      { name: 'Chicken Biryani', vendor: 'Madurai Spice Kitchen', price: 120, note: 'Top campus favorite', isVeg: false },
      { name: 'Veg Dum Biryani', vendor: 'Green Leaf Kitchen', price: 110, note: 'Includes onion raita & salna', isVeg: true },
    ],
  },
  {
    id: 'guide-hygienic',
    title: 'Safest Hygienic Tiffins for Freshers',
    curator: 'Rohan K',
    batchYear: 'Batch of 2024',
    rating: 4.9,
    description: 'FSSAI-verified, zero-oil-overload morning & evening meals ideal for first-years.',
    spots: [
      { name: '2 Idli', vendor: 'Tiffin Express', price: 45, note: 'Light, steamed & easy on stomach', isVeg: true },
      { name: 'Curd Rice', vendor: 'Annapoorna Campus Box', price: 65, note: 'Fresh homemade curd with pomegranate', isVeg: true },
      { name: 'Cold Coffee', vendor: 'Campus Brew Bar', price: 45, note: 'Sealed bottle delivery', isVeg: true },
    ],
  },
];

export function FreshersGuidePage() {
  const { currentUser, menuItems, addToCart, showToast } = useApp();
  const studentId = currentUser?.studentId || 'STU001';

  const [expandedId, setExpandedId] = useState<string | null>(CURATED_PLAYLISTS[0].id);
  const [totalRewards, setTotalRewards] = useState<number>(() => {
    const saved = localStorage.getItem('swiggy_freshers_total_rewards');
    return saved ? Number(saved) : 1420;
  });
  const [orderingKey, setOrderingKey] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchSeniorRewards()
      .then((res) => {
        if (!active) return;
        if (typeof res.totalRewards === 'number' && res.totalRewards > 0) {
          setTotalRewards(res.totalRewards);
          localStorage.setItem('swiggy_freshers_total_rewards', String(res.totalRewards));
        }
      })
      .catch(() => {
        // Fallback to localStorage if Render backend is waking
      });
    return () => {
      active = false;
    };
  }, []);

  const handleQuickAdd = async (playlist: CuratedPlaylist, spot: PlaylistSpot) => {
    const key = `${playlist.id}-${spot.name}`;
    if (orderingKey) return;
    setOrderingKey(key);

    const match = menuItems.find(
      (m) => m.name.toLowerCase() === spot.name.toLowerCase() && m.isAvailable
    );
    if (match) {
      addToCart(match, 1);
    } else {
      const fallbackItem: MenuItem = {
        id: `guide-${spot.name.toLowerCase().replace(/\s+/g, '-')}`,
        name: spot.name,
        description: `${spot.vendor} — ${spot.note}`,
        price: spot.price,
        category: 'Breakfast',
        isVeg: spot.isVeg,
        prepTimeMins: 12,
        imageKey: spot.name.toLowerCase().includes('biryani')
          ? 'veg-biryani'
          : spot.name.toLowerCase().includes('coffee')
            ? 'filter-coffee'
            : 'masala-dosa',
        rating: 4.8,
        ratingCount: 120,
        isAvailable: true,
      };
      addToCart(fallbackItem, 1);
    }

    try {
      const res = await recordFreshersGuideOrder({
        playlist_id: playlist.id,
        curator_name: playlist.curator,
        item_name: spot.name,
        ordered_by_student_id: studentId,
      });
      setTotalRewards(res.totalRewards);
      localStorage.setItem('swiggy_freshers_total_rewards', String(res.totalRewards));
      showToast(`Added ${spot.name} & credited ₹10 reward to ${playlist.curator}!`, 'success');
    } catch {
      const next = totalRewards + 10;
      setTotalRewards(next);
      localStorage.setItem('swiggy_freshers_total_rewards', String(next));
      showToast(`Added ${spot.name} to cart`, 'success');
    } finally {
      setOrderingKey(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-100 pb-5 dark:border-gray-800">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-swiggy-orangeLight px-3 py-1 text-xs font-bold text-swiggy-orange dark:bg-swiggy-orange/15">
          <Compass className="h-3.5 w-3.5" />
          Swiggy FreshersGuide
        </div>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100 sm:text-3xl">
          Senior-Curated Campus Food Playlists
        </h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Skip the trial-and-error — order from verified food lists curated by campus seniors.
        </p>
      </div>

      {/* Senior Rewards Earned Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d] sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-swiggy-orangeLight text-swiggy-orange dark:bg-swiggy-orange/15">
            <Award className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
              Senior Rewards Earned
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Verified curators earn ₹10 Swiggy Money whenever a fresher orders from their list.
            </p>
          </div>
        </div>
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-right dark:border-emerald-900/40 dark:bg-emerald-950/30">
          <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
            Community Rewards Pool
          </p>
          <p className="text-base font-extrabold text-emerald-700 dark:text-emerald-400">
            ₹{totalRewards.toLocaleString('en-IN')} Earned This Sem
          </p>
        </div>
      </div>

      {/* Curated Playlists */}
      <div className="space-y-4">
        {CURATED_PLAYLISTS.map((playlist) => {
          const isOpen = expandedId === playlist.id;
          return (
            <div
              key={playlist.id}
              className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
            >
              <button
                type="button"
                onClick={() => setExpandedId(isOpen ? null : playlist.id)}
                className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-gray-50/70 dark:hover:bg-white/[0.02]"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-bold text-gray-700 dark:bg-[#242428] dark:text-gray-300">
                      {playlist.curator} • {playlist.batchYear}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700 dark:bg-amber-950/40 dark:text-amber-400">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      {playlist.rating}
                    </span>
                  </div>
                  <h3 className="text-base font-extrabold text-gray-900 dark:text-gray-100">
                    {playlist.title}
                  </h3>
                  <p className="text-xs text-gray-500 dark:text-gray-400">{playlist.description}</p>
                </div>

                <ChevronDown
                  className={`h-5 w-5 shrink-0 text-gray-400 transition-transform ${
                    isOpen ? 'rotate-180 text-swiggy-orange' : ''
                  }`}
                />
              </button>

              {isOpen && (
                <div className="border-t border-gray-100 bg-gray-50/60 p-4 space-y-2.5 dark:border-gray-800 dark:bg-[#161618]">
                  {playlist.spots.map((spot) => {
                    const isAdding = orderingKey === `${playlist.id}-${spot.name}`;
                    const matchedDish = menuItems.find(
                      (m) => m.name.toLowerCase() === spot.name.toLowerCase()
                    );
                    const fallbackKey = spot.name.toLowerCase().includes('biryani')
                      ? spot.isVeg
                        ? 'veg-biryani'
                        : 'chicken-biryani'
                      : spot.name.toLowerCase().includes('coffee')
                        ? 'filter-coffee'
                        : spot.name.toLowerCase().includes('idli')
                          ? 'idli'
                          : spot.name.toLowerCase().includes('curd')
                            ? 'curd-rice'
                            : spot.name.toLowerCase().includes('rava')
                              ? 'rava-dosa'
                              : spot.name.toLowerCase().includes('plain')
                                ? 'plain-dosa'
                                : 'masala-dosa';

                    return (
                      <div
                        key={spot.name}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-[#1a1a1d]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FoodImage
                            imageKey={matchedDish?.imageKey || fallbackKey}
                            alt={spot.name}
                            className="h-14 w-14 shrink-0 rounded-xl border border-gray-100 dark:border-zinc-800"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border bg-white dark:bg-[#242428] ${
                                  spot.isVeg ? 'border-emerald-600' : 'border-red-600'
                                }`}
                                title={spot.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
                              >
                                <span
                                  className={`h-2 w-2 rounded-full ${
                                    spot.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                                  }`}
                                />
                              </span>
                              <p className="truncate text-sm font-bold text-gray-900 dark:text-gray-100">
                                {spot.name}{' '}
                                <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                                  • {spot.vendor}
                                </span>
                              </p>
                            </div>
                            <p className="mt-0.5 pl-6 text-xs text-gray-500 dark:text-gray-400">
                              {spot.note}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                            ₹{spot.price}
                          </span>
                          <button
                            type="button"
                            disabled={isAdding}
                            onClick={() => handleQuickAdd(playlist, spot)}
                            className="inline-flex items-center gap-1 rounded-xl bg-swiggy-orange px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:opacity-70"
                          >
                            {isAdding ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Plus className="h-3.5 w-3.5" />
                            )}
                            Add to Cart
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
