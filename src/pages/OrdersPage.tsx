import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, RefreshCw, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { OrderStatusBadge } from '../components/OrderStatusBadge';
import { FoodImage } from '../components/FoodImage';
import { EmptyState } from '../components/EmptyState';
import { LoadingSpinner } from '../components/LoadingSpinner';

export function OrdersPage() {
  const {
    menuItems,
    backendOrders,
    ordersLoading,
    refreshUserOrders,
    updateBackendOrderStatus,
  } = useApp();

  const [tab, setTab] = useState<'all' | 'group' | 'individual'>('all');

  useEffect(() => {
    refreshUserOrders();
  }, []);

  const filteredOrders = useMemo(() => {
    if (tab === 'group') return backendOrders.filter((o) => o.is_group_order);
    if (tab === 'individual') return backendOrders.filter((o) => !o.is_group_order);
    return backendOrders;
  }, [backendOrders, tab]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            My Orders
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Track your individual meals and combined hostel group orders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
            {(['all', 'group', 'individual'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                className={`rounded-lg px-4 py-1.5 text-xs font-bold capitalize transition ${
                  tab === t
                    ? 'bg-swiggy-orange text-white'
                    : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
                }`}
              >
                {t === 'all' ? 'All Orders' : t === 'group' ? 'Group Orders' : 'Individual'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={refreshUserOrders}
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 shadow-sm hover:border-swiggy-orange hover:text-swiggy-orange transition dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-200"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
        </div>
      </div>

      {ordersLoading && <LoadingSpinner label="Loading your orders..." />}

      {!ordersLoading && filteredOrders.length === 0 ? (
        <EmptyState
          icon={<ClipboardList className="h-6 w-6" />}
          title="No orders yet — explore the Food Menu to place your first order!"
          description="Your individual and group orders will appear here once placed."
          action={
            <Link
              to="/menu"
              className="rounded-xl bg-swiggy-orange px-5 py-2.5 text-xs font-bold text-white hover:bg-swiggy-orangeHover transition"
            >
              Explore Food Menu
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((bo) => (
            <div
              key={bo.id}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-swiggy-orangeLight px-2.5 py-0.5 text-[11px] font-bold text-swiggy-orange dark:bg-swiggy-orange/15">
                      {bo.is_group_order && <Users className="h-3 w-3" />}
                      {bo.is_group_order
                        ? `Group Order (${bo.order_members?.length || 1})`
                        : 'Individual Order'}
                    </span>
                    <span
                      title={bo.id}
                      className="text-xs font-extrabold text-gray-900 dark:text-gray-100"
                    >
                      #{bo.id.slice(0, 8).toUpperCase()}
                    </span>
                    <OrderStatusBadge status={(bo.status || 'placed').toUpperCase()} />
                  </div>
                  <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {new Date(bo.created_at).toLocaleString()} •{' '}
                    {bo.order_members?.length || 1} member(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="mr-2 text-lg font-extrabold text-swiggy-orange">
                    ₹{Number(bo.total_amount).toFixed(2)}
                  </span>
                  {(['preparing', 'out_for_delivery', 'completed'] as const).map((nextStatus) => (
                    <button
                      key={nextStatus}
                      type="button"
                      disabled={bo.status === nextStatus}
                      onClick={() => updateBackendOrderStatus(bo.id, nextStatus)}
                      className={`rounded-xl border px-2.5 py-1.5 text-[11px] font-bold capitalize transition ${
                        bo.status === nextStatus
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 cursor-default dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : 'border-gray-200 bg-gray-50 text-gray-800 hover:border-swiggy-orange hover:text-swiggy-orange dark:border-gray-700 dark:bg-[#242428] dark:text-gray-200'
                      }`}
                    >
                      {nextStatus.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              {bo.order_items && bo.order_items.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2 border-t border-gray-100 pt-3 dark:border-gray-800">
                  {bo.order_items.map((it, idx) => {
                    const m = menuItems.find(
                      (x) => x.id === it.food_item_id || x.name === it.food_items?.name
                    );
                    return (
                      <div
                        key={it.id || idx}
                        className="flex items-center gap-2 rounded-xl bg-gray-50 px-3 py-1.5 text-xs dark:bg-white/5"
                      >
                        <FoodImage
                          imageKey={m?.imageKey}
                          alt={it.food_items?.name || 'Dish'}
                          className="h-7 w-7 rounded-md"
                        />
                        <span className="font-semibold text-gray-900 dark:text-gray-100">
                          {it.food_items?.name || 'Item'} × {it.quantity}
                        </span>
                        <span className="text-gray-500 dark:text-gray-400">₹{it.unit_price}</span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
