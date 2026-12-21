interface PriceSummaryProps {
  subtotal: number;
  deliveryFee: number;
  packagingFee?: number;
  gstAmount: number;
  discount?: number;
  totalAmount: number;
  promoCode?: string | null;
  ctaLabel?: string;
  onCtaClick?: () => void;
  disabled?: boolean;
}

export function PriceSummary({
  subtotal,
  deliveryFee,
  packagingFee = 0,
  gstAmount,
  discount = 0,
  totalAmount,
  promoCode,
  ctaLabel,
  onCtaClick,
  disabled = false,
}: PriceSummaryProps) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
      <h3 className="text-base font-bold text-gray-900 dark:text-gray-100">Bill Summary</h3>
      <div className="mt-4 space-y-2.5 text-sm">
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Item Subtotal</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">₹{subtotal.toFixed(2)}</span>
        </div>
        {packagingFee > 0 && (
          <div className="flex justify-between text-gray-500 dark:text-gray-400">
            <span>Hostel Packaging</span>
            <span className="font-semibold text-gray-900 dark:text-gray-100">₹{packagingFee.toFixed(2)}</span>
          </div>
        )}
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>Campus Delivery Charge</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">₹{deliveryFee.toFixed(2)}</span>
        </div>
        <div className="flex justify-between text-gray-500 dark:text-gray-400">
          <span>GST (5%)</span>
          <span className="font-semibold text-gray-900 dark:text-gray-100">₹{gstAmount.toFixed(2)}</span>
        </div>
        {discount > 0 && (
          <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-semibold">
            <span>Discount {promoCode ? `(${promoCode})` : ''}</span>
            <span>-₹{discount.toFixed(2)}</span>
          </div>
        )}
        <div className="my-3 border-t border-dashed border-gray-200 pt-3 flex items-center justify-between dark:border-gray-700">
          <span className="text-base font-bold text-gray-900 dark:text-gray-100">To Pay</span>
          <span className="text-xl font-extrabold text-swiggy-orange">
            ₹{totalAmount.toFixed(2)}
          </span>
        </div>
      </div>

      {ctaLabel && onCtaClick && (
        <button
          type="button"
          onClick={onCtaClick}
          disabled={disabled}
          className="mt-4 w-full rounded-xl bg-swiggy-orange py-3 text-sm font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:cursor-not-allowed disabled:bg-gray-300 dark:disabled:bg-gray-700"
        >
          {ctaLabel}
        </button>
      )}
    </div>
  );
}
