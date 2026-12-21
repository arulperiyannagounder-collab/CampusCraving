import { motion } from 'framer-motion';
import { FoodImage } from './FoodImage';

interface CategoryCardProps {
  name: string;
  imageSrc: string;
  itemCount: number;
  isActive?: boolean;
  onClick: () => void;
}

export function CategoryCard({
  name,
  imageSrc,
  itemCount,
  isActive = false,
  onClick,
}: CategoryCardProps) {
  return (
    <motion.button
      type="button"
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.97 }}
      onClick={onClick}
      className={`group flex flex-col items-center rounded-2xl border p-3 text-center transition-all ${
        isActive
          ? 'border-swiggy-orange bg-swiggy-orangeLight shadow-sm ring-1 ring-swiggy-orange/30 dark:bg-swiggy-orange/15'
          : 'border-gray-200 bg-white text-gray-900 hover:border-orange-200 hover:shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d] dark:text-gray-100 dark:hover:border-swiggy-orange/40'
      }`}
    >
      <div className="h-16 w-16 overflow-hidden rounded-2xl border border-orange-100 shadow-sm dark:border-gray-700">
        <FoodImage
          src={imageSrc}
          alt={name}
          className="h-full w-full"
          imgClassName="group-hover:scale-110"
        />
      </div>
      <span
        className={`mt-2.5 text-sm font-bold ${
          isActive ? 'text-swiggy-orange' : 'text-gray-900 dark:text-gray-100'
        }`}
      >
        {name}
      </span>
      <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
        {itemCount} items
      </span>
    </motion.button>
  );
}
