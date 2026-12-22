import { motion, useReducedMotion } from 'framer-motion';
import { DeliveryBiker, RestaurantBuilding } from './DeliveryAssets';

export function AmbientDeliveryBackground() {
  const prefersReduced = useReducedMotion();

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none bg-gradient-to-b from-[#FFF3E8] via-[#FFE0C2] to-[#FBD1A8] dark:from-[#120e0b] dark:via-[#1b1410] dark:to-[#241912]"
    >
      {/* Warm Morning Sun / Ambient Glow */}
      <div className="absolute right-[10%] top-[8%] h-36 w-36 rounded-full bg-gradient-to-br from-[#FFF9E6] to-[#FC8019]/40 blur-sm dark:from-[#FC8019]/25 dark:to-[#FC8019]/5 sm:h-48 sm:w-48" />

      {/* Drifting Clouds */}
      {!prefersReduced && (
        <>
          <motion.div
            animate={{ x: [-40, 60] }}
            transition={{ duration: 16, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
            className="absolute left-[8%] top-[14%] h-9 w-32 rounded-full bg-white/60 blur-[2px] dark:bg-white/10"
          />
          <motion.div
            animate={{ x: [40, -50] }}
            transition={{ duration: 20, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }}
            className="absolute right-[22%] top-[22%] h-7 w-28 rounded-full bg-white/50 blur-[2px] dark:bg-white/10"
          />
        </>
      )}

      {/* Distant Campus & City Skyline */}
      <div className="absolute bottom-[22%] left-0 right-0 flex items-end justify-around gap-6 px-6 opacity-30 dark:opacity-20">
        {[90, 130, 75, 145, 100, 120, 85, 135, 95, 115].map((h, i) => (
          <div
            key={i}
            style={{ height: `${h}px` }}
            className="w-14 shrink-0 rounded-t-xl bg-[#D98245] dark:bg-[#8c4e24]"
          />
        ))}
      </div>

      {/* Campus Trees */}
      <div className="absolute bottom-[22%] left-0 right-0 flex justify-around px-10 opacity-70 dark:opacity-35">
        {[0, 1, 2, 3].map((t) => (
          <div key={t} className="flex flex-col items-center">
            <div className="h-16 w-16 rounded-full bg-[#60B246]/70 shadow-inner" />
            <div className="h-12 w-3 rounded-b bg-[#5C3A21]/70" />
          </div>
        ))}
      </div>

      {/* Modern Tiffin Express Restaurant on Right */}
      <div className="absolute bottom-[21%] right-[4%] hidden w-56 opacity-90 sm:block lg:right-[8%] lg:w-64 dark:opacity-65">
        <RestaurantBuilding staffHandingOver={false} bagCollected />
      </div>

      {/* Road & Curb */}
      <div className="absolute bottom-0 left-0 right-0 h-[23%] bg-[#3D2616] dark:bg-[#16100c]">
        <div className="h-2.5 w-full bg-[#E69A5C] dark:bg-[#8f552a]" />
        <div className="mt-10 flex gap-14 overflow-hidden px-4 opacity-50">
          {Array.from({ length: 18 }).map((_, i) => (
            <div key={i} className="h-2 w-16 shrink-0 rounded-full bg-[#FFF3E8]/55" />
          ))}
        </div>
      </div>

      {/* Continuous Delivery Biker Animation */}
      {!prefersReduced && (
        <motion.div
          initial={{ x: '-25vw' }}
          animate={{ x: '115vw' }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          className="absolute bottom-[14%] left-0 w-40 sm:w-52"
        >
          <DeliveryBiker isMoving hasBag />
        </motion.div>
      )}

      {/* Soft translucent overlay for high card legibility */}
      <div className="absolute inset-0 bg-white/40 backdrop-blur-[2px] dark:bg-black/55" />
    </div>
  );
}
