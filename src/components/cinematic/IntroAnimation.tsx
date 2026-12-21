import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { SkipForward, Sparkles, UtensilsCrossed } from 'lucide-react';
import { DeliveryBiker, RestaurantBuilding } from './DeliveryAssets';

interface IntroAnimationProps {
  onComplete: () => void;
}

type IntroScene = 'STREET_INTRO' | 'RESTAURANT_ARRIVAL' | 'LOGIN_REVEAL';

export function IntroAnimation({ onComplete }: IntroAnimationProps) {
  const [scene, setScene] = useState<IntroScene>('STREET_INTRO');
  const [bagCollected, setBagCollected] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const t = setTimeout(onComplete, 400);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setScene('RESTAURANT_ARRIVAL'), 2100);
    const t2 = setTimeout(() => setBagCollected(true), 3500);
    const t3 = setTimeout(() => setScene('LOGIN_REVEAL'), 4500);
    const t4 = setTimeout(onComplete, 5900);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.6, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 overflow-hidden bg-gradient-to-b from-[#FFF3E8] via-[#FFE0C2] to-[#FBD1A8] select-none"
    >
      {/* Top Brand Pill & Skip Intro */}
      <div className="absolute inset-x-0 top-0 z-30 mx-auto flex max-w-6xl items-center justify-between px-4 pt-4 sm:px-8 sm:pt-5">
        <div className="flex items-center gap-2.5 rounded-2xl bg-white/85 px-3.5 py-2 shadow-sm backdrop-blur-md">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-swiggy-orange text-white">
            <UtensilsCrossed className="h-4 w-4" />
          </div>
          <span className="text-sm font-extrabold text-swiggy-dark">
            Swiggy<span className="text-swiggy-orange">Campus</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#3D2616]/15 bg-white/85 px-4 py-2 text-xs font-bold text-[#3D2616] shadow-sm backdrop-blur-md transition hover:bg-swiggy-orange hover:text-white hover:border-swiggy-orange"
        >
          Skip Intro
          <SkipForward className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Camera Viewport */}
      <motion.div
        animate={
          scene === 'LOGIN_REVEAL'
            ? { scale: 1.18, opacity: 0 }
            : scene === 'RESTAURANT_ARRIVAL'
              ? { scale: 1.04, opacity: 1 }
              : { scale: 1, opacity: 1 }
        }
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        className="relative h-full w-full"
      >
        {/* Warm Morning Sun */}
        <motion.div
          animate={{ scale: [1, 1.06, 1] }}
          transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute right-[12%] top-[10%] h-28 w-28 rounded-full bg-gradient-to-br from-[#FFF9E6] to-[#FC8019]/40 blur-[2px] sm:h-40 sm:w-40"
        />

        {/* Drifting Morning Clouds */}
        <motion.div
          animate={{ x: [-40, 40] }}
          transition={{ duration: 10, repeat: Infinity, repeatType: 'reverse', ease: 'linear' }}
          className="absolute left-[10%] top-[14%] h-8 w-28 rounded-full bg-white/60 blur-[1px]"
        />
        <motion.div
          animate={{ x: [30, -30] }}
          transition={{ duration: 12, repeat: Infinity, repeatType: 'reverse', ease: 'linear' }}
          className="absolute right-[26%] top-[22%] h-7 w-24 rounded-full bg-white/50 blur-[1px]"
        />

        {/* Distant Indian City Street Silhouette (Parallax) */}
        <motion.div
          animate={
            scene === 'STREET_INTRO'
              ? { x: [0, -140] }
              : scene === 'RESTAURANT_ARRIVAL'
                ? { x: -180 }
                : { x: -240 }
          }
          transition={{ duration: 2.2, ease: 'easeOut' }}
          className="absolute bottom-[25%] left-0 right-0 flex items-end gap-8 px-6 opacity-35"
        >
          {[90, 130, 75, 145, 100, 120, 85, 135, 95, 115].map((h, i) => (
            <div
              key={i}
              style={{ height: `${h}px` }}
              className="w-16 shrink-0 rounded-t-xl bg-[#D98245]"
            />
          ))}
        </motion.div>

        {/* Palm & Street Trees */}
        <motion.div
          animate={scene === 'STREET_INTRO' ? { x: [40, -120] } : { x: -160 }}
          transition={{ duration: 2.2, ease: 'easeOut' }}
          className="absolute bottom-[25%] left-0 flex gap-32 px-10"
        >
          {[0, 1, 2, 3].map((t) => (
            <div key={t} className="flex flex-col items-center">
              <div className="h-16 w-16 rounded-full bg-[#60B246]/75 shadow-inner" />
              <div className="h-12 w-3 rounded-b bg-[#5C3A21]/70" />
            </div>
          ))}
        </motion.div>

        {/* Road & Curb */}
        <div className="absolute bottom-0 left-0 right-0 h-[26%] bg-[#3D2616]">
          <div className="h-3 w-full bg-[#E69A5C]" />
          {/* Dashed Road Markings */}
          <motion.div
            animate={scene === 'STREET_INTRO' ? { x: [0, -240] } : { x: -240 }}
            transition={{ duration: 2.1, ease: 'linear' }}
            className="mt-10 flex gap-12 px-4"
          >
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="h-2 w-16 shrink-0 rounded-full bg-[#FFF3E8]/55" />
            ))}
          </motion.div>
        </div>

        {/* Scene 2: Modern South Indian Restaurant */}
        <motion.div
          initial={{ x: '110vw', opacity: 0 }}
          animate={
            scene === 'STREET_INTRO'
              ? { x: '110vw', opacity: 0 }
              : { x: '0vw', opacity: 1 }
          }
          transition={{ duration: 1.0, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-[24%] right-[6%] sm:right-[14%] z-10 w-56 sm:w-72"
        >
          <RestaurantBuilding
            staffHandingOver={scene === 'RESTAURANT_ARRIVAL'}
            bagCollected={bagCollected}
          />
        </motion.div>

        {/* Central Character: Delivery Biker */}
        <motion.div
          initial={{ x: '-35vw' }}
          animate={
            scene === 'STREET_INTRO'
              ? { x: '18vw', scale: 1 }
              : scene === 'RESTAURANT_ARRIVAL'
                ? { x: '34vw', scale: 1 }
                : { x: '48vw', scale: 1.35 }
          }
          transition={{ duration: 1.6, ease: [0.22, 1, 0.36, 1] }}
          className="absolute bottom-[17%] left-0 z-20 w-44 sm:w-56"
        >
          <DeliveryBiker
            isMoving={scene !== 'RESTAURANT_ARRIVAL'}
            braking={scene === 'RESTAURANT_ARRIVAL' && !bagCollected}
            hasBag={bagCollected}
          />
        </motion.div>

        {/* Story Caption Pill moved outside scaling camera viewport below */}
      </motion.div>

      {/* Story Caption Pill */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4 sm:bottom-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={scene + String(bagCollected)}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.35 }}
            className="inline-flex max-w-md items-center gap-2 rounded-2xl bg-white/95 px-4 py-2.5 text-center text-xs font-bold text-[#3D2616] shadow-lg backdrop-blur-md sm:rounded-full sm:px-5 sm:text-sm"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-swiggy-orange" />
            <span className="leading-snug">
              {scene === 'STREET_INTRO' && 'Morning 6:45 AM • Your campus delivery rider is rolling out'}
              {scene === 'RESTAURANT_ARRIVAL' &&
                !bagCollected &&
                'Arriving at Tiffin Express • Hot South Indian breakfast ready'}
              {scene === 'RESTAURANT_ARRIVAL' &&
                bagCollected &&
                'Idli, Masala Dosa & Filter Coffee packed fresh!'}
              {scene === 'LOGIN_REVEAL' && 'Sign in to unlock your campus breakfast drop'}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
