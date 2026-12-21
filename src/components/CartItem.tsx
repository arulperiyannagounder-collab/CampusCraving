import { Minus, Plus, Trash2 } from 'lucide-react';
import { IndividualCartItem } from '../types/campus';
import { FoodImage } from './FoodImage';

interface CartItemProps {
  item: IndividualCartItem;
  onUpdateQty: (id: string, qty: number) => void;
  onRemove: (id: string) => void;
}

export function CartItem({ item, onUpdateQty, onRemove }: CartItemProps) {
  const { menuItem, quantity } = item;
  return (
    <div className="flex items-center gap-3.5 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
      <FoodImage
        imageKey={menuItem.imageKey}
        alt={menuItem.name}
        className="h-20 w-20 shrink-0 rounded-xl"
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5">
              <span
                className={`inline-block h-2.5 w-2.5 rounded-full ${
                  menuItem.isVeg ? 'bg-emerald-600' : 'bg-red-600'
                }`}
              />
              <h4 className="truncate text-sm font-bold text-gray-900 dark:text-gray-100">
                {menuItem.name}
              </h4>
            </div>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">
              ₹{menuItem.price} each
            </p>
          </div>
          <button
            type="button"
            onClick={() => onRemove(menuItem.id)}
            aria-label={`Remove ${menuItem.name}`}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600 transition dark:hover:bg-red-950/40 dark:hover:text-red-400"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-1.5 py-1 dark:border-gray-700 dark:bg-[#242428]">
            <button
              type="button"
              onClick={() => onUpdateQty(menuItem.id, quantity - 1)}
              className="flex h-6 w-6 items-center justify-center rounded-lg bg-white text-gray-900 shadow-sm hover:text-swiggy-orange dark:bg-[#1a1a1d] dark:text-gray-100"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[1.5rem] text-center text-sm font-bold text-gray-900 dark:text-gray-100">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => onUpdateQty(menuItem.id, quantity + 1)}
              className="flex h-6 w-6 items-center justify-center rounded-lg bg-swiggy-orange text-white shadow-sm hover:bg-swiggy-orangeHover"
              aria-label="Increase quantity"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
            ₹{(menuItem.price * quantity).toFixed(2)}
          </span>
        </div>
      </div>
    </div>
  );
}
