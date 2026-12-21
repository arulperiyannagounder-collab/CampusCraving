import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingBag, Tag, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CartItem } from '../components/CartItem';
import { PriceSummary } from '../components/PriceSummary';
import { GroupOrderSummary } from '../components/GroupOrderSummary';
import { EmptyState } from '../components/EmptyState';

export function CartPage() {
  const navigate = useNavigate();
  const {
    individualCart,
    updateCartQuantity,
    removeFromCart,
    groupDrafts,
    groupSummary,
    appliedPromoCode,
    applyPromoCode,
    clearPromoCode,
    calculateDiscount,
  } = useApp();

  const [activeMode, setActiveMode] = useState<'individual' | 'group'>(
    individualCart.length > 0 ? 'individual' : groupSummary.totalItemsCount > 0 ? 'group' : 'individual'
  );
  const [promoInput, setPromoInput] = useState('');
  const [promoMessage, setPromoMessage] = useState('');

  const subtotal = individualCart.reduce((s, c) => s + c.menuItem.price * c.quantity, 0);
  const deliveryFee = subtotal > 0 ? 15 : 0;
  const gstAmount = Math.round(subtotal * 0.05 * 100) / 100;
  const discount = calculateDiscount(subtotal);
  const finalTotal = Math.max(0, Math.round((subtotal + deliveryFee + gstAmount - discount) * 100) / 100);

  const handleApplyPromo = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyPromoCode(promoInput, subtotal);
    setPromoMessage(res.message);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">Your Cart</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Switch between your individual cart and combined hostel group order
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
          <button
            type="button"
            onClick={() => setActiveMode('individual')}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
              activeMode === 'individual'
                ? 'bg-swiggy-orange text-white'
                : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            Individual ({individualCart.reduce((s, c) => s + c.quantity, 0)})
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('group')}
            className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
              activeMode === 'group'
                ? 'bg-swiggy-orange text-white'
                : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            Group Order ({groupSummary.totalItemsCount})
          </button>
        </div>
      </div>

      {activeMode === 'individual' ? (
        individualCart.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="h-6 w-6" />}
            title="Your individual cart is empty"
            description="Explore South Indian breakfast, biryani, snacks, and filter coffee to get started."
            action={
              <Link
                to="/menu"
                className="rounded-xl bg-swiggy-orange px-5 py-2.5 text-xs font-bold text-white"
              >
                Browse Food Menu
              </Link>
            }
          />
        ) : (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              {individualCart.map((item) => (
                <CartItem
                  key={item.menuItem.id}
                  item={item}
                  onUpdateQty={updateCartQuantity}
                  onRemove={removeFromCart}
                />
              ))}
            </div>

            <div className="space-y-4 lg:col-span-5">
              {/* Promo Code */}
              <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-gray-100">
                  <Tag className="h-4 w-4 text-swiggy-orange" />
                  Apply Promo Code
                </div>
                <form onSubmit={handleApplyPromo} className="mt-2.5 flex gap-2">
                  <input
                    type="text"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                    placeholder="CAMPUS20 or MORNING15"
                    className="flex-1 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs uppercase text-gray-900 placeholder:text-gray-400 focus:border-swiggy-orange focus:outline-none dark:border-gray-700 dark:bg-[#242428] dark:text-gray-100"
                  />
                  <button
                    type="submit"
                    className="rounded-xl bg-gray-900 px-4 py-2 text-xs font-bold text-white hover:bg-swiggy-orange transition dark:bg-swiggy-orange dark:hover:bg-swiggy-orangeHover"
                  >
                    Apply
                  </button>
                </form>
                {promoMessage && (
                  <p className="mt-2 text-xs font-semibold text-swiggy-orange">{promoMessage}</p>
                )}
                {appliedPromoCode && (
                  <div className="mt-2 flex items-center justify-between rounded-lg bg-emerald-50 px-3 py-1.5 text-xs text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                    <span className="font-bold">{appliedPromoCode} active</span>
                    <button type="button" onClick={clearPromoCode} className="underline">
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <PriceSummary
                subtotal={subtotal}
                deliveryFee={deliveryFee}
                gstAmount={gstAmount}
                discount={discount}
                totalAmount={finalTotal}
                promoCode={appliedPromoCode}
                ctaLabel="Proceed to Checkout"
                onCtaClick={() => navigate('/checkout?mode=individual')}
              />
            </div>
          </div>
        )
      ) : groupSummary.totalItemsCount === 0 ? (
        <EmptyState
          icon={<Users className="h-6 w-6" />}
          title="No items in your Group Order yet"
          description="Add your hostel friends by Student ID and assign dishes for a single combined checkout."
          action={
            <Link
              to="/group-order"
              className="rounded-xl bg-swiggy-orange px-5 py-2.5 text-xs font-bold text-white"
            >
              Open Group Ordering
            </Link>
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="space-y-3 lg:col-span-7">
            {groupDrafts
              .filter((d) => d.items.length > 0)
              .map((d) => (
                <div
                  key={d.student.studentId}
                  className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
                >
                  <div className="flex items-center justify-between border-b border-gray-200 pb-2 dark:border-gray-800">
                    <div>
                      <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                        {d.student.name}
                      </span>
                      <span className="ml-2 rounded bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-800 dark:bg-[#242428] dark:text-gray-200">
                        {d.student.studentId}
                      </span>
                    </div>
                    <span className="text-sm font-extrabold text-swiggy-orange">
                      ₹
                      {d.items
                        .reduce((s, i) => s + i.unitPrice * i.quantity, 0)
                        .toFixed(2)}
                    </span>
                  </div>
                  <ul className="mt-2 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                    {d.items.map((i) => (
                      <li key={i.menuItemId} className="flex justify-between">
                        <span>
                          {i.name} × {i.quantity}
                        </span>
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          ₹{(i.unitPrice * i.quantity).toFixed(2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
          </div>

          <div className="lg:col-span-5">
            <GroupOrderSummary
              summary={groupSummary}
              ctaLabel="Proceed to Combined Checkout"
              onProceedToCheckout={() => navigate('/checkout?mode=group')}
            />
          </div>
        </div>
      )}
    </div>
  );
}
