import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Users } from 'lucide-react';
import { categoryImages } from '../data/foodImages';
import { SPECIAL_OFFERS, SUBSCRIPTION_PLANS } from '../data/subscriptions';
import { useApp } from '../context/AppContext';
import { FoodImage } from '../components/FoodImage';
import { CategoryCard } from '../components/CategoryCard';
import { FoodCard } from '../components/FoodCard';
import { SearchBar } from '../components/SearchBar';
import { SubscriptionCard } from '../components/SubscriptionCard';
import { OrderStatusBadge } from '../components/OrderStatusBadge';

const MAIN_CATEGORIES = ['Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Beverages'] as const;

export function HomePage() {
  const {
    currentUser,
    menuItems,
    individualCart,
    addToCart,
    updateCartQuantity,
    groupOrders,
    individualOrders,
    activeSubscription,
    showToast,
  } = useApp();
  const [mobileSearch, setMobileSearch] = useState('');
  const navigate = useNavigate();

  const getCartQty = (id: string) =>
    individualCart.find((c) => c.menuItem.id === id)?.quantity || 0;

  const isVegPref = currentUser?.foodPreference === 'Veg';
  const isNonVegPref = currentUser?.foodPreference === 'Non-Veg';

  const todaysMenu = menuItems.filter(
    (m) => m.isTodaySpecial && m.isAvailable && (!isVegPref || m.isVeg)
  ).slice(0, 4);
  const popularDishes = menuItems.filter(
    (m) => m.isPopular && m.isAvailable && (!isVegPref || m.isVeg)
  ).slice(0, 4);
  const recommendedMeals = menuItems.filter((m) => {
    if (!m.isAvailable) return false;
    if (isVegPref) return m.isRecommended && m.isVeg;
    if (isNonVegPref) return !m.isVeg || m.isRecommended;
    return m.isRecommended;
  })
    .sort((a, b) => (isNonVegPref ? Number(a.isVeg) - Number(b.isVeg) : 0))
    .slice(0, 4);

  return (
    <div className="space-y-12">
      {/* Mobile Search */}
      <div className="md:hidden">
        <SearchBar
          value={mobileSearch}
          onChange={setMobileSearch}
          onSubmit={() => navigate(`/menu?q=${encodeURIComponent(mobileSearch)}`)}
        />
      </div>

      {/* Clean Minimal Hero */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="grid gap-8 border-b border-gray-100 pb-10 dark:border-gray-800 lg:grid-cols-12 lg:items-center"
      >
        <div className="lg:col-span-7 space-y-4">
          <p className="text-xs font-bold uppercase tracking-wider text-swiggy-orange">
            Morning Hostel Batch • 08:30 AM Drop
          </p>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            Hey {currentUser?.name.split(' ')[0] || 'Scholar'}, what&apos;s on your plate today?
          </h1>
          <p className="max-w-xl text-base text-gray-500 dark:text-gray-400">
            Steaming idlis, ghee pongal, crispy masala dosas &amp; filter coffee. Order solo,
            subscribe monthly, or coordinate a group drop with one payment.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-xl bg-swiggy-orange px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover"
            >
              Browse Menu
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/group-order"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-bold text-gray-900 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-100 dark:hover:bg-white/5"
            >
              <Users className="h-4 w-4 text-swiggy-orange" />
              Start Group Order
            </Link>
            <Link
              to="/subscriptions"
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-6 py-3 text-sm font-bold text-gray-900 transition hover:bg-gray-50 dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-100 dark:hover:bg-white/5"
            >
              Breakfast Plans
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="aspect-[16/10] w-full overflow-hidden rounded-3xl shadow-sm">
            <FoodImage
              imageKey="breakfast-banner"
              alt="Authentic South Indian Breakfast Spread"
              eager
              className="h-full w-full"
            />
          </div>
        </div>
      </motion.section>

      {/* Food Categories */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-gray-100 sm:text-xl">
              Explore Categories
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">Freshly prepared campus kitchen favourites</p>
          </div>
          <Link to="/menu" className="text-xs font-bold text-swiggy-orange hover:underline">
            View Full Menu →
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
          {MAIN_CATEGORIES.map((cat) => (
            <CategoryCard
              key={cat}
              name={cat}
              imageSrc={categoryImages[cat]}
              itemCount={menuItems.filter((m) => m.category === cat).length}
              onClick={() => navigate(`/menu?category=${encodeURIComponent(cat)}`)}
            />
          ))}
        </div>
      </section>

      {/* Today's Menu */}
      <section>
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
              Today&apos;s Menu
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Chef&apos;s fresh campus specials today</p>
          </div>
          <Link to="/menu" className="text-sm font-bold text-swiggy-orange hover:underline">
            See all
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {todaysMenu.map((item) => (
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
      </section>

      {/* Special Offers */}
      <section>
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            Student Deals &amp; Offers
          </h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {SPECIAL_OFFERS.map((offer) => (
            <div
              key={offer.id}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-[#1a1a1d]"
            >
              <div>
                <span className="inline-block rounded-full bg-swiggy-orangeLight px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-swiggy-orange dark:bg-swiggy-orange/15">
                  {offer.badge}
                </span>
                <h3 className="mt-2.5 text-base font-extrabold text-gray-900 dark:text-gray-100">{offer.title}</h3>
                <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{offer.description}</p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 dark:border-gray-800">
                <span className="rounded-lg border border-dashed border-gray-300 bg-gray-50 px-2.5 py-1 text-xs font-extrabold tracking-wider text-gray-900 dark:border-gray-700 dark:bg-white/5 dark:text-gray-100">
                  {offer.code}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(offer.code);
                    showToast(`Copied code ${offer.code}!`, 'info');
                  }}
                  className="text-xs font-bold text-swiggy-orange hover:underline"
                >
                  Copy Code
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Popular Dishes */}
      <section>
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
              Popular on Campus
            </h2>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Most ordered by hostel students this week</p>
          </div>
          <Link to="/menu" className="text-sm font-bold text-swiggy-orange hover:underline">
            Explore more
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {popularDishes.map((item) => (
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
      </section>

      {/* Recommended Meals */}
      <section>
        <div className="mb-6">
          <h2 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            Recommended Meals
          </h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">Balanced, filling meals for study sessions</p>
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {recommendedMeals.map((item) => (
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
      </section>

      {/* Breakfast Subscription Plans Preview */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-gray-100 sm:text-xl">
              Breakfast Subscription Plans
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Never skip morning classes — automated hostel breakfast drops
            </p>
          </div>
          <Link to="/subscriptions" className="text-xs font-bold text-swiggy-orange hover:underline">
            Manage Plans →
          </Link>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {SUBSCRIPTION_PLANS.map((plan) => (
            <SubscriptionCard
              key={plan.id}
              plan={plan}
              isCurrentPlan={activeSubscription?.planId === plan.id}
              onSubscribe={() => navigate('/subscriptions')}
            />
          ))}
        </div>
      </section>

      {/* Recent Orders */}
      {(groupOrders.length > 0 || individualOrders.length > 0) && (
        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-gray-900 dark:text-gray-100 sm:text-xl">Recent Orders</h2>
            <Link to="/orders" className="text-xs font-bold text-swiggy-orange hover:underline">
              View All Orders →
            </Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {groupOrders.slice(0, 1).map((order) => (
              <div
                key={order.parentOrderId}
                className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                      {order.parentOrderId}
                    </span>
                    <OrderStatusBadge status={order.deliveryStatus} />
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    Group Order • {order.totalRecipients} students • ₹{order.totalAmount.toFixed(2)}
                  </p>
                </div>
                <Link
                  to="/orders"
                  className="rounded-xl bg-swiggy-orangeLight px-3.5 py-2 text-xs font-bold text-swiggy-orange hover:bg-swiggy-orange hover:text-white transition dark:bg-swiggy-orange/15"
                >
                  Details
                </Link>
              </div>
            ))}
            {individualOrders.slice(0, 1).map((order) => (
              <div
                key={order.orderId}
                className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                      {order.orderId}
                    </span>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {order.items.map((i) => `${i.name} ×${i.quantity}`).join(', ')} • ₹
                    {order.totalAmount.toFixed(2)}
                  </p>
                </div>
                <Link
                  to="/orders"
                  className="rounded-xl bg-swiggy-orangeLight px-3.5 py-2 text-xs font-bold text-swiggy-orange hover:bg-swiggy-orange hover:text-white transition dark:bg-swiggy-orange/15"
                >
                  Details
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
