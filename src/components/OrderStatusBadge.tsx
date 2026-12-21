import { CheckCircle2, Clock, PackageCheck, Truck, XCircle } from 'lucide-react';

interface OrderStatusBadgeProps {
  status: string;
}

const STATUS_CONFIG: Record<string, { label: string; className: string; icon: typeof Clock }> = {
  PLACED: {
    label: 'Order Placed',
    className:
      'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800',
    icon: Clock,
  },
  PREPARING: {
    label: 'Preparing',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800',
    icon: Clock,
  },
  OUT_FOR_DELIVERY: {
    label: 'Out for Delivery',
    className:
      'bg-orange-50 text-swiggy-orange border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800',
    icon: Truck,
  },
  DELIVERED: {
    label: 'Delivered',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800',
    icon: CheckCircle2,
  },
  DELIVERED_TO_HOSTEL: {
    label: 'Delivered to Hostel',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800',
    icon: PackageCheck,
  },
  READY_FOR_PICKUP: {
    label: 'Ready for Pickup',
    className:
      'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800',
    icon: PackageCheck,
  },
  COLLECTED: {
    label: 'Collected',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800',
    icon: CheckCircle2,
  },
  ACTIVE: {
    label: 'Active',
    className:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800',
    icon: CheckCircle2,
  },
  PAUSED: {
    label: 'Paused',
    className:
      'bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/10 dark:text-gray-300 dark:border-gray-700',
    icon: Clock,
  },
  CANCELLED: {
    label: 'Cancelled',
    className:
      'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800',
    icon: XCircle,
  },
};

export function OrderStatusBadge({ status }: OrderStatusBadgeProps) {
  const config = STATUS_CONFIG[status] || {
    label: status.replace(/_/g, ' '),
    className:
      'bg-gray-100 text-gray-700 border-gray-200 dark:bg-white/10 dark:text-gray-300 dark:border-gray-700',
    icon: Clock,
  };
  const Icon = config.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${config.className}`}
    >
      <Icon className="h-3.5 w-3.5" />
      {config.label}
    </span>
  );
}
