import { Check } from 'lucide-react';
import { motion } from 'framer-motion';
import { SubscriptionPlan } from '../types/campus';
import { FoodImage } from './FoodImage';

interface SubscriptionCardProps {
  plan: SubscriptionPlan;
  isCurrentPlan?: boolean;
  onSubscribe: (plan: SubscriptionPlan) => void;
}

export function SubscriptionCard({
  plan,
  isCurrentPlan = false,
  onSubscribe,
}: SubscriptionCardProps) {
  const savings = plan.originalPrice - plan.price;

  return (
    <motion.div
      whileHover={{ y: -4 }}
      className={`relative flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-shadow hover:shadow-md dark:bg-[#1a1a1d] ${
        plan.badge === 'Best Value'
          ? 'border-swiggy-orange ring-2 ring-swiggy-orange/20'
          : 'border-gray-100 dark:border-gray-800'
      }`}
    >
      {plan.badge && (
        <div className="absolute right-3 top-3 z-10 rounded-full bg-swiggy-orange px-3 py-1 text-[11px] font-bold text-white shadow">
          {plan.badge}
        </div>
      )}

      <div className="relative h-40 w-full">
        <FoodImage imageKey={plan.imageKey} alt={plan.name} className="h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="absolute bottom-3 left-4 right-4 text-white">
          <span className="inline-block rounded-md bg-white/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-sm">
            {plan.durationLabel} Plan • {plan.durationDays} {plan.durationDays === 1 ? 'Day' : 'Days'}
          </span>
          <h3 className="mt-1 text-lg font-extrabold">{plan.name}</h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <p className="text-xs text-gray-500 dark:text-gray-400">{plan.tagline}</p>

          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-gray-900 dark:text-gray-100">₹{plan.price}</span>
            <span className="text-sm text-gray-400 line-through">₹{plan.originalPrice}</span>
            <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400">
              Save ₹{savings}
            </span>
          </div>

          <div className="mt-4 space-y-2">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Meals & Benefits
            </p>
            {[...plan.mealsIncluded, ...plan.benefits].map((line, i) => (
              <div key={i} className="flex items-start gap-2 text-xs text-gray-800 dark:text-gray-200">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <span>{line}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSubscribe(plan)}
          disabled={isCurrentPlan}
          className={`mt-6 w-full rounded-xl py-2.5 text-sm font-bold transition ${
            isCurrentPlan
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default dark:bg-emerald-950/50 dark:text-emerald-400 dark:border-emerald-800'
              : 'bg-swiggy-orange text-white shadow-sm hover:bg-swiggy-orangeHover active:scale-[0.98]'
          }`}
        >
          {isCurrentPlan ? 'Active Subscription' : 'Subscribe Now'}
        </button>
      </div>
    </motion.div>
  );
}
