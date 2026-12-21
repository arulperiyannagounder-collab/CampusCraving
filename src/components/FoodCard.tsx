import { Plus, Minus, Star } from 'lucide-react';
import { MenuItem } from '../types/campus';
import { FoodImage } from './FoodImage';

interface FoodCardProps {
  item: MenuItem;
  quantityInCart?: number;
  onAdd: (item: MenuItem) => void;
  onUpdateQty?: (itemId: string, qty: number) => void;
  onSelect?: (item: MenuItem) => void;
}

export function FoodCard({
  item,
  quantityInCart = 0,
  onAdd,
  onUpdateQty,
  onSelect,
}: FoodCardProps) {
  return (
    <div className="group flex flex-col">
      {/* Large Edge-to-Edge Rounded Image */}
      <div
        onClick={() => onSelect?.(item)}
        className="relative aspect-[4/3] w-full cursor-pointer overflow-hidden rounded-2xl shadow-sm bg-gray-100 dark:bg-[#1a1a1d]"
      >
        <FoodImage
          imageKey={item.imageKey}
          alt={item.name}
          className="h-full w-full"
          imgClassName="transition-transform duration-300 group-hover:scale-105"
        />

        {/* Veg / Non-Veg Indicator */}
        <span
          className={`absolute left-3 top-3 flex h-4.5 w-4.5 items-center justify-center rounded border bg-white/95 shadow-sm ${
            item.isVeg ? 'border-emerald-600' : 'border-red-600'
          }`}
          title={item.isVeg ? 'Vegetarian' : 'Non-Vegetarian'}
        >
          <span
            className={`h-2 w-2 rounded-full ${
              item.isVeg ? 'bg-emerald-600' : 'bg-red-600'
            }`}
          />
        </span>

        {!item.isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/50">
            <span className="rounded-full bg-white px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-red-600 shadow">
              Sold Out
            </span>
          </div>
        )}
      </div>

      {/* Clean Text Directly Below Image (No Card Box/Border) */}
      <div className="flex flex-1 flex-col justify-between pt-3 px-1">
        <div onClick={() => onSelect?.(item)} className="cursor-pointer">
          <h3 className="truncate text-lg font-bold text-gray-900 group-hover:text-swiggy-orange transition-colors dark:text-gray-100">
            {item.name}
          </h3>

          <div className="mt-0.5 flex items-center gap-1.5 text-sm font-semibold text-gray-800 dark:text-gray-200">
            <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-600 text-white">
              <Star className="h-2.5 w-2.5 fill-white text-white" />
            </span>
            <span>{item.rating.toFixed(1)}</span>
            <span className="text-gray-400 dark:text-gray-600">•</span>
            <span>{item.prepTimeMins} mins</span>
            <span className="text-gray-400 dark:text-gray-600">•</span>
            <span className="text-gray-500 font-medium dark:text-gray-400">{item.category}</span>
          </div>

          <p className="mt-1 line-clamp-1 text-sm text-gray-500 dark:text-gray-400">
            {item.description}
          </p>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-base font-bold text-gray-900 dark:text-gray-100">₹{item.price}</span>

          {!item.isAvailable ? (
            <button
              disabled
              className="cursor-not-allowed rounded-xl bg-gray-100 px-3.5 py-1.5 text-xs font-semibold text-gray-400 dark:bg-gray-800 dark:text-gray-500"
            >
              Unavailable
            </button>
          ) : quantityInCart > 0 && onUpdateQty ? (
            <div className="flex items-center gap-2 rounded-xl border border-swiggy-orange bg-swiggy-orangeLight px-2 py-1 dark:bg-swiggy-orange/15">
              <button
                type="button"
                onClick={() => onUpdateQty(item.id, quantityInCart - 1)}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-swiggy-orange shadow-sm hover:bg-swiggy-orange hover:text-white transition dark:bg-[#1a1a1d]"
                aria-label="Decrease quantity"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="min-w-[1.25rem] text-center text-sm font-bold text-swiggy-orange">
                {quantityInCart}
              </span>
              <button
                type="button"
                onClick={() => onUpdateQty(item.id, quantityInCart + 1)}
                className="flex h-6 w-6 items-center justify-center rounded-lg bg-swiggy-orange text-white shadow-sm hover:bg-swiggy-orangeHover transition"
                aria-label="Increase quantity"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onAdd(item)}
              className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-4 py-1.5 text-sm font-bold text-emerald-600 shadow-sm transition hover:border-swiggy-orange hover:bg-swiggy-orange hover:text-white dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-emerald-400 dark:hover:border-swiggy-orange dark:hover:bg-swiggy-orange dark:hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              Add
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
