import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, MapPin, SkipForward, Sparkles } from 'lucide-react';
import { DeliveryBiker, HappyStudent, RestaurantBuilding } from './DeliveryAssets';

interface LoginSuccessAnimationProps {
  studentName: string;
  hostelBlock: string;
  onComplete: () => void;
}

type DeliveryScene =
  | 'CARD_EXIT'
  | 'FOOD_PICKUP'
  | 'CAMPUS_JOURNEY'
  | 'FOOD_DELIVERY'
  | 'HOME_REVEAL';

export function LoginSuccessAnimation({
  studentName,
  hostelBlock,
  onComplete,
}: LoginSuccessAnimationProps) {
  const [scene, setScene] = useState<DeliveryScene>('CARD_EXIT');
  const [bagPickedUp, setBagPickedUp] = useState(false);
  const [deliveredToStudent, setDeliveredToStudent] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const t = setTimeout(onComplete, 400);
      return () => clearTimeout(t);
    }

    const t1 = setTimeout(() => setScene('FOOD_PICKUP'), 550);
    const t2 = setTimeout(() => setBagPickedUp(true), 1650);
    const t3 = setTimeout(() => setScene('CAMPUS_JOURNEY'), 2350);
    const t4 = setTimeout(() => setScene('FOOD_DELIVERY'), 4350);
    const t5 = setTimeout(() => setDeliveredToStudent(true), 5000);
    const t6 = setTimeout(() => setScene('HOME_REVEAL'), 6150);
    const t7 = setTimeout(onComplete, 6750);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
      clearTimeout(t5);
      clearTimeout(t6);
      clearTimeout(t7);
    };
  }, [onComplete]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: scene === 'HOME_REVEAL' ? 0 : 1 }}
      transition={{ duration: 0.55, ease: 'easeInOut' }}
      className="fixed inset-0 z-50 overflow-hidden bg-gradient-to-b from-[#FFF3E8] via-[#FFE2C6] to-[#FBD1A8] select-none"
    >
      {/* Top Progress + Skip */}
      <div className="relative z-30 mx-auto flex max-w-6xl items-center justify-between px-5 pt-5 sm:px-8">
        <div className="flex items-center gap-2 rounded-full bg-white/85 px-4 py-2 text-xs font-bold text-[#3D2616] shadow-sm backdrop-blur-md">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#60B246]" />
          <span>Delivering to {studentName} • {hostelBlock}</span>
        </div>

        <button
          type="button"
          onClick={onComplete}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#3D2616]/15 bg-white/85 px-4 py-2 text-xs font-bold text-[#3D2616] shadow-sm backdrop-blur-md transition hover:bg-swiggy-orange hover:text-white"
        >
          Skip
          <SkipForward className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Warm Daylight Sun */}
      <div className="absolute left-[14%] top-[10%] h-28 w-28 rounded-full bg-gradient-to-br from-[#FFFBE6] to-[#FC8019]/35 sm:h-36 sm:w-36" />

      {/* Parallax Campus Skyline (College Buildings + Clocktower + Gate) */}
      <motion.div
        animate={{
          x:
            scene === 'CARD_EXIT' || scene === 'FOOD_PICKUP'
              ? '12vw'
              : scene === 'CAMPUS_JOURNEY'
                ? '-25vw'
                : '-48vw',
        }}
        transition={{ duration: 2.0, ease: [0.22, 1, 0.36, 1] }}
        className="absolute bottom-[25%] left-0 flex items-end gap-16 px-8"
      >
        {/* Academic Block 1 */}
        <div className="hidden sm:flex flex-col items-center opacity-55">
          <div className="h-28 w-36 rounded-t-xl bg-[#D98245] p-3 grid grid-cols-3 gap-2">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="rounded bg-[#FFF3E8]/70" />
            ))}
          </div>
        </div>

        {/* College Clocktower */}
        <div className="flex flex-col items-center opacity-65">
          <div className="h-0 w-0 border-l-[24px] border-r-[24px] border-b-[28px] border-l-transparent border-r-transparent border-b-[#5C3A21]" />
          <div className="flex h-40 w-14 flex-col items-center bg-[#C97338] pt-3">
            <div className="h-7 w-7 rounded-full border-2 border-[#3D2616] bg-[#FFF3E8]" />
          </div>
        </div>

        {/* Lush Campus Trees */}
        {[0, 1, 2].map((t) => (
          <div key={t} className="flex flex-col items-center">
            <div className="h-20 w-20 rounded-full bg-[#60B246]/80 shadow-inner" />
            <div className="h-14 w-3.5 bg-[#5C3A21]/75" />
          </div>
        ))}

        {/* KCE Campus Entrance Arch */}
        <div className="flex flex-col items-center">
          <div className="rounded-xl bg-[#3D2616] px-4 py-1.5 text-[11px] font-extrabold tracking-widest text-[#FFE0B2] shadow">
            KCE CAMPUS GATE
          </div>
          <div className="flex w-44 justify-between">
            <div className="h-24 w-4 bg-[#C97338]" />
            <div className="h-24 w-4 bg-[#C97338]" />
          </div>
        </div>

        {/* Walking Students Silhouette */}
        <div className="hidden md:flex items-end gap-4 opacity-70 pb-1">
          <div className="h-16 w-6 rounded-t-full bg-[#3D2616]" />
          <div className="h-14 w-6 rounded-t-full bg-[#E66E0C]" />
        </div>
      </motion.div>

      {/* Road & Campus Pathway */}
      <div className="absolute bottom-0 left-0 right-0 h-[26%] bg-[#3D2616]">
        <div className="h-3 w-full bg-[#E69A5C]" />
        <motion.div
          animate={scene === 'CAMPUS_JOURNEY' ? { x: [0, -320] } : { x: 0 }}
          transition={
            scene === 'CAMPUS_JOURNEY'
              ? { duration: 1.8, repeat: Infinity, ease: 'linear' }
              : undefined
          }
          className="mt-10 flex gap-12 px-4"
        >
          {Array.from({ length: 20 }).map((_, i) => (
            <div key={i} className="h-2 w-16 shrink-0 rounded-full bg-[#FFF3E8]/55" />
          ))}
        </motion.div>
      </div>

      {/* Scene 2: Restaurant Pickup Counter */}
      <motion.div
        animate={
          scene === 'CARD_EXIT' || scene === 'FOOD_PICKUP'
            ? { x: '0vw', opacity: 1 }
            : { x: '-65vw', opacity: 0 }
        }
        transition={{ duration: 0.9, ease: 'easeInOut' }}
        className="absolute bottom-[24%] right-[8%] sm:right-[16%] z-10 w-52 sm:w-68"
      >
        <RestaurantBuilding
          staffHandingOver={scene === 'FOOD_PICKUP'}
          bagCollected={bagPickedUp}
        />
      </motion.div>

      {/* Scene 4: Hostel Drop Point & Happy Student */}
      <motion.div
        initial={{ x: '110vw', opacity: 0 }}
        animate={
          scene === 'FOOD_DELIVERY' || scene === 'HOME_REVEAL'
            ? { x: '0vw', opacity: 1 }
            : { x: '110vw', opacity: 0 }
        }
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="absolute bottom-[22%] right-[10%] sm:right-[18%] z-10 flex items-end gap-4"
      >
        <div className="hidden sm:flex flex-col items-center">
          <div className="flex items-center gap-1 rounded-xl bg-swiggy-orange px-3 py-1.5 text-[11px] font-extrabold text-white shadow">
            <MapPin className="h-3.5 w-3.5" />
            {hostelBlock} Drop
          </div>
          <div className="h-20 w-1.5 bg-[#3D2616]" />
        </div>
        <HappyStudent receivedBag={deliveredToStudent} className="w-24 sm:w-28" />
      </motion.div>

      {/* Central Character: Delivery Biker */}
      <motion.div
        initial={{ x: '-25vw' }}
        animate={
          scene === 'CARD_EXIT'
            ? { x: '14vw' }
            : scene === 'FOOD_PICKUP'
              ? { x: '28vw' }
              : scene === 'CAMPUS_JOURNEY'
                ? { x: '36vw' }
                : { x: '34vw' }
        }
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        className="absolute bottom-[17%] left-0 z-20 w-44 sm:w-56"
      >
        <DeliveryBiker
          isMoving={scene === 'CARD_EXIT' || scene === 'CAMPUS_JOURNEY'}
          braking={scene === 'FOOD_PICKUP' && !bagPickedUp}
          hasBag={bagPickedUp && !deliveredToStudent}
        />
      </motion.div>

      {/* Celebratory Delivery Message */}
      <AnimatePresence>
        {deliveredToStudent && (
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="absolute left-1/2 top-[24%] z-30 w-[90%] max-w-md -translate-x-1/2 rounded-3xl border border-emerald-200 bg-white/95 p-5 text-center shadow-2xl backdrop-blur-md"
          >
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-emerald-100 text-[#60B246]">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <h2 className="mt-2.5 text-xl font-extrabold text-[#3D2616]">
              Fresh Food. Happy Mornings.
            </h2>
            <p className="mt-1 text-xs font-medium text-swiggy-muted">
              Welcome to SwiggyCampus, {studentName}! Opening your dashboard...
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Story Caption */}
      <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4 sm:bottom-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={scene + String(bagPickedUp) + String(deliveredToStudent)}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className="inline-flex max-w-md items-center gap-2 rounded-2xl bg-white/95 px-4 py-2.5 text-center text-xs font-bold text-[#3D2616] shadow-lg backdrop-blur-md sm:rounded-full sm:px-5 sm:text-sm"
          >
            <Sparkles className="h-4 w-4 text-swiggy-orange shrink-0" />
            <span className="leading-snug">
              {scene === 'CARD_EXIT' && 'Authenticated! Dispatching your morning rider...'}
              {scene === 'FOOD_PICKUP' &&
                !bagPickedUp &&
                'Arriving at restaurant counter • Collecting your breakfast'}
              {scene === 'FOOD_PICKUP' &&
                bagPickedUp &&
                'Breakfast secured in thermal backpack!'}
              {scene === 'CAMPUS_JOURNEY' && 'Cruising past KCE Campus Gate in morning daylight'}
              {scene === 'FOOD_DELIVERY' &&
                !deliveredToStudent &&
                `Arriving at ${hostelBlock} Drop Point...`}
              {(scene === 'FOOD_DELIVERY' || scene === 'HOME_REVEAL') &&
                deliveredToStudent &&
                'Delivered! Loading your SwiggyCampus dashboard'}
            </span>
          </motion.div>
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
