import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, UtensilsCrossed } from 'lucide-react';
import { FoodCategory } from '../types/campus';
import { useApp } from '../context/AppContext';
import { SearchBar } from '../components/SearchBar';
import { FoodCard } from '../components/FoodCard';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';

const CATEGORIES: Array<'All' | FoodCategory> = [
  'All',
  'Breakfast',
  'Lunch',
  'Dinner',
  'Snacks',
  'Beverages',
  'Combos',
  'Rice Bowls',
];

type SortOption = 'recommended' | 'price-asc' | 'price-desc' | 'rating';

export function FoodMenuPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { currentUser, menuItems, menuLoading, individualCart, addToCart, updateCartQuantity } = useApp();

  const initialCategory = (searchParams.get('category') as 'All' | FoodCategory) || 'All';
  const initialQuery = searchParams.get('q') || '';

  const [query, setQuery] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<'All' | FoodCategory>(initialCategory);
  const [vegOnly, setVegOnly] = useState(currentUser?.foodPreference === 'Veg');
  const [sortBy, setSortBy] = useState<SortOption>('recommended');

  const filteredMenu = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = menuItems.filter((item) => {
      if (selectedCategory !== 'All' && item.category !== selectedCategory) return false;
      if (vegOnly && !item.isVeg) return false;
      if (q && !`${item.name} ${item.description} ${item.category}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [query, selectedCategory, vegOnly, sortBy]);

  const handleCategorySelect = (cat: 'All' | FoodCategory) => {
    setSelectedCategory(cat);
    const next = new URLSearchParams(searchParams);
    if (cat === 'All') next.delete('category');
    else next.set('category', cat);
    setSearchParams(next);
  };

  const getCartQty = (id: string) =>
    individualCart.find((c) => c.menuItem.id === id)?.quantity || 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            Campus Food Menu
          </h1>
          <p className="mt-1.5 text-base text-gray-500 dark:text-gray-400">
            Freshly prepared South Indian meals, tiffin &amp; snacks delivered to your hostel.
          </p>
        </div>
        <SearchBar value={query} onChange={setQuery} className="w-full sm:w-80" />
      </div>

      {/* Single Horizontal Row of Minimal Pill Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => setVegOnly((v) => !v)}
          className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition ${
            vegOnly
              ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
              : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-200 dark:hover:bg-white/5'
          }`}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-600" />
          Pure Veg
        </button>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-4 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-200 dark:hover:bg-white/5">
          <SlidersHorizontal className="h-3.5 w-3.5 text-gray-500 dark:text-gray-400" />
          <select
            aria-label="Sort menu items"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="bg-transparent font-medium text-gray-700 focus:outline-none cursor-pointer dark:text-gray-200 dark:bg-[#1a1a1d]"
          >
            <option value="recommended">Sort By: Recommended</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Top Rated</option>
          </select>
        </div>

        <span className="hidden h-5 w-px bg-gray-200 dark:bg-gray-800 sm:inline-block" />

        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => handleCategorySelect(cat)}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-medium transition ${
              selectedCategory === cat
                ? 'border border-gray-900 bg-gray-900 text-white dark:border-swiggy-orange dark:bg-swiggy-orange'
                : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-200 dark:hover:bg-white/5'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Results */}
      {menuLoading ? (
        <LoadingSpinner label="Loading campus menu..." />
      ) : filteredMenu.length === 0 ? (
        <EmptyState
          icon={<UtensilsCrossed className="h-6 w-6" />}
          title="No dishes match your filter"
          description="Try clearing your search or switching back to All categories."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                handleCategorySelect('All');
                setVegOnly(false);
              }}
              className="rounded-xl bg-swiggy-orange px-4 py-2 text-xs font-bold text-white"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {filteredMenu.map((item) => (
            <FoodCard
              key={item.id}
              item={item}
              quantityInCart={getCartQty(item.id)}
              onAdd={(it) => addToCart(it, 1)}
              onUpdateQty={updateCartQuantity}
              onSelect={(it) => navigate(`/menu/${it.id}`)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
