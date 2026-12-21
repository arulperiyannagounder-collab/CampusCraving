import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bike,
  CheckCircle2,
  Clock,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  Truck,
  User,
  Users,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

type DeliveryStatusKey = 'preparing' | 'out_for_delivery' | 'completed';

interface DeliveryOrderCardModel {
  orderId: string;
  isGroup: boolean;
  recipientCount: number;
  studentName: string;
  studentPhone: string;
  hostelBlock: string;
  roomNumber: string;
  itemsSummary: string;
  totalAmount: number;
  status: DeliveryStatusKey;
  createdAt: string;
}

function mapRawStatus(raw?: string): DeliveryStatusKey {
  const s = (raw || '').toLowerCase();
  if (s === 'completed' || s === 'delivered' || s === 'delivered_to_hostel') {
    return 'completed';
  }
  if (s === 'out_for_delivery') {
    return 'out_for_delivery';
  }
  return 'preparing';
}

export function DeliveryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = (searchParams.get('tab') as 'queue' | 'completed' | 'profile') || 'queue';

  const {
    deliveryPartner,
    students,
    backendOrders,
    fetchAllDeliveryOrders,
    updateBackendOrderStatus,
  } = useApp();

  const [refreshing, setRefreshing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  useEffect(() => {
    fetchAllDeliveryOrders();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAllDeliveryOrders();
    setRefreshing(false);
  };

  const allDeliveryOrders = useMemo<DeliveryOrderCardModel[]>(() => {
    return backendOrders.map((bo) => {
      const organizer = students.find(
        (s) => s.studentId.toLowerCase() === (bo.created_by || '').toLowerCase()
      );
      const itemsText =
        bo.order_items && bo.order_items.length > 0
          ? bo.order_items
              .map((it) => `${it.food_items?.name || 'Campus Dish'} ×${it.quantity}`)
              .join(', ')
          : 'Campus Meal Combo';
      return {
        orderId: bo.id,
        isGroup: Boolean(bo.is_group_order),
        recipientCount: bo.order_members?.length || 1,
        studentName: organizer?.name || bo.order_members?.[0]?.users?.full_name || 'Campus Student',
        studentPhone: organizer?.phone || 'N/A',
        hostelBlock: organizer?.hostelBlock || 'Hostel A',
        roomNumber: organizer?.roomNumber || 'Main Porch',
        itemsSummary: itemsText,
        totalAmount: Number(bo.total_amount || 0),
        status: mapRawStatus(bo.status),
        createdAt: bo.created_at,
      };
    });
  }, [backendOrders, students]);

  const pendingCount = allDeliveryOrders.filter((o) => o.status === 'preparing').length;
  const outCount = allDeliveryOrders.filter((o) => o.status === 'out_for_delivery').length;
  const completedCount = allDeliveryOrders.filter((o) => o.status === 'completed').length;

  const visibleOrders =
    activeTab === 'completed'
      ? allDeliveryOrders.filter((o) => o.status === 'completed')
      : allDeliveryOrders.filter((o) => o.status !== 'completed');

  const handleAdvanceStatus = async (orderId: string, nextStatus: 'out_for_delivery' | 'completed') => {
    setUpdatingId(orderId);
    await updateBackendOrderStatus(orderId, nextStatus);
    setUpdatingId(null);
  };

  if (activeTab === 'profile' && deliveryPartner) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            Delivery Partner Profile
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Campus runner identity &amp; assigned hostel drop zone
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-5 dark:border-gray-800">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-swiggy-orangeLight text-swiggy-orange dark:bg-swiggy-orange/15">
                <Bike className="h-8 w-8" />
              </div>
              <div>
                <h2 className="text-xl font-extrabold text-gray-900 dark:text-gray-100">
                  {deliveryPartner.name}
                </h2>
                <p className="text-sm font-semibold text-swiggy-orange">
                  {deliveryPartner.partnerId} • {deliveryPartner.vehicleType}
                </p>
              </div>
            </div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700 border border-emerald-200 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400">
              {deliveryPartner.status}
            </span>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3 text-sm">
            <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/5">
              <p className="text-xs text-gray-500 dark:text-gray-400">Assigned Zone</p>
              <p className="mt-1 font-bold text-gray-900 dark:text-gray-100">{deliveryPartner.zone}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/5">
              <p className="text-xs text-gray-500 dark:text-gray-400">Phone</p>
              <p className="mt-1 font-bold text-gray-900 dark:text-gray-100">{deliveryPartner.phone}</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/5">
              <p className="text-xs text-gray-500 dark:text-gray-400">Email</p>
              <p className="mt-1 font-bold text-gray-900 dark:text-gray-100">{deliveryPartner.email}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-swiggy-orange">
            Campus Delivery Runner • {deliveryPartner?.partnerId || 'DEL001'}
          </p>
          <h1 className="mt-1 text-3xl md:text-4xl font-extrabold tracking-tight text-gray-900 dark:text-gray-100">
            Delivery Partner Dashboard
          </h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Pick up prepared campus orders and update live hostel delivery status.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-800 shadow-sm transition hover:border-swiggy-orange hover:text-swiggy-orange dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-100"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Refresh Queue
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Pending Pickups
            </span>
            <Clock className="h-4.5 w-4.5 text-amber-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-gray-900 dark:text-gray-100">{pendingCount}</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Out for Delivery
            </span>
            <Truck className="h-4.5 w-4.5 text-swiggy-orange" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-swiggy-orange">{outCount}</p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Completed Today
            </span>
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600 dark:text-emerald-400">{completedCount}</p>
        </div>
      </div>

      {/* Queue / Completed Tabs */}
      <div className="inline-flex rounded-xl border border-gray-200 bg-white p-1 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'queue' })}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'queue'
              ? 'bg-swiggy-orange text-white'
              : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
          }`}
        >
          Delivery Queue ({pendingCount + outCount})
        </button>
        <button
          type="button"
          onClick={() => setSearchParams({ tab: 'completed' })}
          className={`rounded-lg px-4 py-2 text-xs font-bold transition ${
            activeTab === 'completed'
              ? 'bg-swiggy-orange text-white'
              : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
          }`}
        >
          Completed Orders ({completedCount})
        </button>
      </div>

      {/* Order Cards */}
      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center dark:border-gray-800 dark:bg-[#1a1a1d]">
          <Package className="mx-auto h-8 w-8 text-gray-400" />
          <p className="mt-2 text-sm font-bold text-gray-900 dark:text-gray-100">
            {activeTab === 'completed' ? 'No completed deliveries yet' : 'No pending pickups right now'}
          </p>
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            New student &amp; group orders will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visibleOrders.map((order) => (
            <div
              key={order.orderId}
              className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                      {order.orderId}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        order.isGroup
                          ? 'bg-swiggy-orangeLight text-swiggy-orange dark:bg-swiggy-orange/15'
                          : 'bg-gray-100 text-gray-700 dark:bg-white/10 dark:text-gray-300'
                      }`}
                    >
                      {order.isGroup ? <Users className="h-3 w-3" /> : <User className="h-3 w-3" />}
                      {order.isGroup ? `Group Order (${order.recipientCount})` : 'Individual'}
                    </span>
                  </div>

                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                      order.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                        : order.status === 'out_for_delivery'
                        ? 'bg-orange-50 text-swiggy-orange dark:bg-swiggy-orange/15'
                        : 'bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400'
                    }`}
                  >
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>

                <div className="mt-4 space-y-2 rounded-xl bg-gray-50 p-3.5 text-xs dark:bg-white/5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-gray-900 dark:text-gray-100">
                      {order.studentName}
                    </span>
                    <span className="inline-flex items-center gap-1 text-gray-600 dark:text-gray-400">
                      <Phone className="h-3 w-3 text-swiggy-orange" />
                      {order.studentPhone}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-gray-600 dark:text-gray-400">
                    <MapPin className="h-3.5 w-3.5 text-swiggy-orange shrink-0" />
                    <span>
                      {order.hostelBlock} • Room/Drop: <strong>{order.roomNumber}</strong>
                    </span>
                  </div>
                  <div className="border-t border-gray-200 pt-2 text-gray-700 dark:border-gray-700 dark:text-gray-300">
                    <span className="font-semibold">Items:</span> {order.itemsSummary}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3 dark:border-gray-800">
                <span className="text-base font-extrabold text-gray-900 dark:text-gray-100">
                  ₹{order.totalAmount.toFixed(2)}
                </span>

                {order.status !== 'completed' && (
                  <div className="flex flex-wrap gap-2">
                    {order.status === 'preparing' && (
                      <button
                        type="button"
                        disabled={updatingId === order.orderId}
                        onClick={() => handleAdvanceStatus(order.orderId, 'out_for_delivery')}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-swiggy-orange px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:opacity-60"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        Mark Out for Delivery
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={updatingId === order.orderId}
                      onClick={() => handleAdvanceStatus(order.orderId, 'completed')}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Mark Delivered
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
