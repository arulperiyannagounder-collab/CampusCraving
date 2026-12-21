import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Clock, Flame, Minus, Plus, ShoppingBag, Star, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { FoodImage } from '../components/FoodImage';
import { FoodCard } from '../components/FoodCard';

export function FoodDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { menuItems, addToCart, currentUser, addItemToGroupStudent, showToast } = useApp();
  const [qty, setQty] = useState(1);

  const item = menuItems.find((m) => m.id === id);

  if (!item) {
    return (
      <div className="rounded-2xl bg-white p-8 text-center shadow-sm">
        <h2 className="text-lg font-bold text-swiggy-dark">Dish not found</h2>
        <Link to="/menu" className="mt-3 inline-block text-sm font-bold text-swiggy-orange">
          ← Back to Food Menu
        </Link>
      </div>
    );
  }

  const related = menuItems.filter(
    (m) => m.category === item.category && m.id !== item.id && m.isAvailable
  ).slice(0, 3);

  const handleAddToMyGroup = () => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    for (let i = 0; i < qty; i++) {
      addItemToGroupStudent(currentUser.studentId, item);
    }
    showToast(`Added ${qty}× ${item.name} to your Group Order!`, 'success');
    navigate('/group-order');
  };

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-sm font-bold text-swiggy-muted hover:text-swiggy-orange transition"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Menu
      </button>

      <div className="grid gap-6 overflow-hidden rounded-3xl border border-gray-100 bg-white p-5 shadow-sm lg:grid-cols-12 lg:p-8">
        <div className="lg:col-span-6">
          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
            <FoodImage imageKey={item.imageKey} alt={item.name} eager className="h-full w-full" />
            {!item.isAvailable && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/55">
                <span className="rounded-full bg-white px-4 py-1.5 text-sm font-bold text-red-600">
                  Currently Sold Out
                </span>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                  item.isVeg
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-red-200 bg-red-50 text-red-700'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                  }`}
                />
                {item.isVeg ? 'Pure Veg' : 'Non-Veg'}
              </span>
              <span className="rounded-full bg-swiggy-orangeLight px-3 py-0.5 text-xs font-bold text-swiggy-orange">
                {item.category}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {item.rating} ({item.ratingCount} ratings)
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-extrabold text-swiggy-dark sm:text-3xl">
              {item.name}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-swiggy-muted">{item.description}</p>

            <div className="mt-5 grid grid-cols-3 gap-3">
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <Clock className="mx-auto h-4 w-4 text-swiggy-orange" />
                <p className="mt-1 text-xs font-bold text-swiggy-dark">{item.prepTimeMins} mins</p>
                <p className="text-[10px] text-swiggy-muted">Prep Time</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <Flame className="mx-auto h-4 w-4 text-swiggy-orange" />
                <p className="mt-1 text-xs font-bold text-swiggy-dark">{item.calories || '320 kcal'}</p>
                <p className="text-[10px] text-swiggy-muted">Energy</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3 text-center">
                <span className="block text-sm font-extrabold text-swiggy-orange">
                  {item.spiceLevel || 'Mild'}
                </span>
                <p className="mt-0.5 text-[10px] text-swiggy-muted">Spice Level</p>
              </div>
            </div>

            {item.servingInfo && (
              <p className="mt-4 text-xs font-semibold text-swiggy-dark">
                Portion: <span className="text-swiggy-muted font-normal">{item.servingInfo}</span>
              </p>
            )}
          </div>

          <div className="mt-6 border-t border-gray-100 pt-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-swiggy-muted">Price per serving</p>
                <p className="text-3xl font-extrabold text-swiggy-dark">₹{item.price}</p>
              </div>

              <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-2 py-1.5">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-white text-swiggy-dark shadow-sm hover:text-swiggy-orange"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[1.75rem] text-center text-base font-extrabold">{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-swiggy-orange text-white shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                disabled={!item.isAvailable}
                onClick={() => addToCart(item, qty)}
                className="flex items-center justify-center gap-2 rounded-xl bg-swiggy-orange py-3 text-sm font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:bg-gray-300"
              >
                <ShoppingBag className="h-4 w-4" />
                Add to Cart • ₹{item.price * qty}
              </button>

              <button
                type="button"
                disabled={!item.isAvailable}
                onClick={handleAddToMyGroup}
                className="flex items-center justify-center gap-2 rounded-xl border border-swiggy-orange bg-swiggy-orangeLight py-3 text-sm font-bold text-swiggy-orange transition hover:bg-swiggy-orange hover:text-white disabled:opacity-50"
              >
                <Users className="h-4 w-4" />
                Add to Group Order
              </button>
            </div>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section>
          <h2 className="mb-4 text-lg font-extrabold text-swiggy-dark">
            More from {item.category}
          </h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {related.map((r) => (
              <FoodCard
                key={r.id}
                item={r}
                onAdd={(it) => addToCart(it, 1)}
                onSelect={(it) => navigate(`/menu/${it.id}`)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
