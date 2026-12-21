import { motion } from 'framer-motion';

interface BikerProps {
  isMoving?: boolean;
  hasBag?: boolean;
  braking?: boolean;
  className?: string;
}

export function DeliveryBiker({
  isMoving = true,
  hasBag = false,
  braking = false,
  className = '',
}: BikerProps) {
  return (
    <motion.div
      animate={
        isMoving
          ? { y: [0, -2.5, 0, -1.5, 0], rotate: braking ? -3 : 0 }
          : { y: 0, rotate: braking ? -2 : 0 }
      }
      transition={
        isMoving
          ? { duration: 0.45, repeat: Infinity, ease: 'easeInOut' }
          : { duration: 0.3 }
      }
      className={`relative select-none ${className}`}
    >
      {/* Ground shadow */}
      <div className="absolute -bottom-1.5 left-4 right-4 h-3 rounded-full bg-[#3D2616]/20 blur-[3px]" />

      {/* Exhaust puffs when moving */}
      {isMoving && (
        <div className="absolute bottom-4 -left-5 flex gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              initial={{ opacity: 0.6, x: 0, scale: 0.5 }}
              animate={{ opacity: 0, x: -24, y: -6, scale: 1.4 }}
              transition={{
                duration: 0.7,
                repeat: Infinity,
                delay: i * 0.22,
                ease: 'easeOut',
              }}
              className="h-2.5 w-2.5 rounded-full bg-white/70 blur-[1px]"
            />
          ))}
        </div>
      )}

      <svg
        viewBox="0 0 220 155"
        className="h-full w-full drop-shadow-md"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Headlight glow */}
        <path
          d="M192 84 L220 72 L220 102 Z"
          fill="url(#headlightGrad)"
          opacity={isMoving ? 0.75 : 0.35}
        />

        {/* Rear Wheel */}
        <g transform="translate(48, 120)">
          <motion.g
            animate={isMoving ? { rotate: 360 } : { rotate: 0 }}
            transition={
              isMoving ? { duration: 0.45, repeat: Infinity, ease: 'linear' } : undefined
            }
          >
            <circle cx="0" cy="0" r="22" fill="#2A1C14" />
            <circle cx="0" cy="0" r="14" fill="#4A3628" />
            <circle cx="0" cy="0" r="6" fill="#FC8019" />
            <line x1="-14" y1="0" x2="14" y2="0" stroke="#FFF3E8" strokeWidth="1.5" opacity="0.6" />
            <line x1="0" y1="-14" x2="0" y2="14" stroke="#FFF3E8" strokeWidth="1.5" opacity="0.6" />
          </motion.g>
        </g>

        {/* Front Wheel */}
        <g transform="translate(168, 120)">
          <motion.g
            animate={isMoving ? { rotate: 360 } : { rotate: 0 }}
            transition={
              isMoving ? { duration: 0.45, repeat: Infinity, ease: 'linear' } : undefined
            }
          >
            <circle cx="0" cy="0" r="22" fill="#2A1C14" />
            <circle cx="0" cy="0" r="14" fill="#4A3628" />
            <circle cx="0" cy="0" r="6" fill="#FC8019" />
            <line x1="-14" y1="0" x2="14" y2="0" stroke="#FFF3E8" strokeWidth="1.5" opacity="0.6" />
            <line x1="0" y1="-14" x2="0" y2="14" stroke="#FFF3E8" strokeWidth="1.5" opacity="0.6" />
          </motion.g>
        </g>

        {/* Scooter Body & Frame */}
        <path
          d="M35 106 C35 90, 56 85, 82 92 L126 96 L146 66 L166 68 L156 105 L168 118 L154 118 L144 106 L74 112 L48 118 Z"
          fill="#FC8019"
        />
        {/* Scooter Accent Stripe */}
        <path d="M54 98 L124 100 L120 106 L52 104 Z" fill="#FFF3E8" opacity="0.9" />
        {/* Seat */}
        <path d="M62 82 C75 76, 102 76, 110 86 L64 88 Z" fill="#2A1C14" />
        {/* Front Fork & Handlebar */}
        <path d="M150 58 L168 120" stroke="#3D2616" strokeWidth="6" strokeLinecap="round" />
        <path d="M142 56 L160 54" stroke="#2A1C14" strokeWidth="6" strokeLinecap="round" />
        {/* Headlight */}
        <circle cx="170" cy="82" r="8" fill="#FFE0B2" stroke="#3D2616" strokeWidth="2" />

        {/* Delivery Backpack (on rear rack / rider's back) */}
        <g>
          <rect
            x="32"
            y="42"
            width="42"
            height="42"
            rx="9"
            fill="#E66E0C"
            stroke="#FFF3E8"
            strokeWidth="2.5"
          />
          <rect x="38" y="49" width="30" height="12" rx="4" fill="#FFF3E8" opacity="0.95" />
          <text
            x="53"
            y="58"
            textAnchor="middle"
            fontSize="7.5"
            fontWeight="800"
            fill="#FC8019"
          >
            SWIGGY
          </text>
          {hasBag && (
            <motion.circle
              cx="68"
              cy="46"
              r="5.5"
              fill="#60B246"
              stroke="#FFFFFF"
              strokeWidth="1.5"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
            />
          )}
        </g>

        {/* Rider Legs */}
        <path
          d="M92 84 L112 104 L106 118"
          stroke="#2A1C14"
          strokeWidth="11"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Shoe */}
        <ellipse cx="110" cy="120" rx="9" ry="4.5" fill="#FFF3E8" />

        {/* Rider Torso (Orange Jacket) */}
        <path
          d="M82 50 C86 40, 108 42, 112 58 L106 86 L82 84 Z"
          fill="#FC8019"
          stroke="#D96200"
          strokeWidth="1.5"
        />
        {/* Jacket Collar / Stripe */}
        <path d="M96 48 L96 84" stroke="#FFF3E8" strokeWidth="2.5" opacity="0.85" />

        {/* Rider Arm reaching to handlebar */}
        <path
          d="M104 56 L128 66 L146 58"
          stroke="#FC8019"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="147" cy="57" r="4.5" fill="#D99B72" />

        {/* Rider Head & Helmet */}
        <circle cx="102" cy="30" r="16" fill="#FC8019" stroke="#D96200" strokeWidth="1.5" />
        {/* Helmet Visor */}
        <path
          d="M103 23 C114 23, 119 29, 117 36 L102 36 Z"
          fill="#1C1E26"
        />
        <path d="M105 26 L114 28" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" opacity="0.6" />

        <defs>
          <linearGradient id="headlightGrad" x1="192" y1="84" x2="220" y2="84" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFE082" stopOpacity="0.9" />
            <stop offset="1" stopColor="#FFE082" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>
    </motion.div>
  );
}

export function SouthIndianTiffinBag({ className = '' }: { className?: string }) {
  return (
    <div className={`relative select-none ${className}`}>
      {/* Rising Steam */}
      {[0, 1, 2].map((i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 2 }}
          animate={{ opacity: [0, 0.8, 0], y: -18, x: i % 2 === 0 ? 3 : -3 }}
          transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.45 }}
          className="absolute -top-3 left-1/2 h-3 w-1.5 -translate-x-1/2 rounded-full bg-white/80 blur-[1px]"
          style={{ marginLeft: (i - 1) * 7 }}
        />
      ))}

      <svg viewBox="0 0 64 64" className="h-full w-full drop-shadow-md" fill="none">
        {/* Bag Handle */}
        <path
          d="M22 18 C22 10, 42 10, 42 18"
          stroke="#5C3A21"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Kraft Bag Body */}
        <rect x="12" y="18" width="40" height="40" rx="7" fill="#F4C08A" stroke="#5C3A21" strokeWidth="2" />
        {/* Orange Brand Band */}
        <rect x="12" y="31" width="40" height="14" fill="#FC8019" />
        {/* Banana Leaf / Idli Icon */}
        <circle cx="32" cy="38" r="5" fill="#60B246" stroke="#FFFFFF" strokeWidth="1.5" />
      </svg>
    </div>
  );
}

export function RestaurantBuilding({
  staffHandingOver = false,
  bagCollected = false,
  className = '',
}: {
  staffHandingOver?: boolean;
  bagCollected?: boolean;
  className?: string;
}) {
  return (
    <div className={`relative select-none ${className}`}>
      <svg viewBox="0 0 260 210" className="h-full w-full drop-shadow-lg" fill="none">
        {/* Building Base */}
        <rect x="24" y="42" width="212" height="156" rx="14" fill="#FFF8F1" stroke="#E8C5A5" strokeWidth="3" />
        {/* Roof Signboard */}
        <rect x="44" y="16" width="172" height="32" rx="10" fill="#3D2616" />
        <text x="130" y="36" textAnchor="middle" fontSize="13" fontWeight="800" fill="#FFE0B2">
          TIFFIN EXPRESS
        </text>

        {/* Striped Terracotta-Orange Awning */}
        <path d="M16 54 L244 54 L252 80 L8 80 Z" fill="#FC8019" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <rect
            key={i}
            x={24 + i * 38}
            y="54"
            width="18"
            height="26"
            fill="#FFF3E8"
            opacity="0.9"
          />
        ))}

        {/* Warm Lit Window */}
        <rect x="42" y="96" width="84" height="58" rx="8" fill="#FFE5C4" stroke="#C88D5E" strokeWidth="3" />
        {/* Hanging Lamps inside */}
        <circle cx="66" cy="112" r="5" fill="#FC8019" />
        <circle cx="102" cy="112" r="5" fill="#FC8019" />

        {/* Pickup Counter Window */}
        <rect x="144" y="96" width="76" height="68" rx="8" fill="#3D2616" />
        <rect x="138" y="156" width="88" height="10" rx="4" fill="#C88D5E" />

        {/* Restaurant Staff inside Pickup Window */}
        <g>
          {/* Staff Body */}
          <path d="M164 156 C164 134, 200 134, 200 156 Z" fill="#FFFFFF" />
          {/* Orange Apron */}
          <rect x="172" y="140" width="20" height="16" rx="3" fill="#FC8019" />
          {/* Staff Head */}
          <circle cx="182" cy="122" r="11" fill="#D99B72" />
          {/* Chef Cap */}
          <path d="M170 116 C170 104, 194 104, 194 116 Z" fill="#FFFFFF" />
        </g>

        {/* Ground Base */}
        <rect x="12" y="194" width="236" height="8" rx="4" fill="#D9B391" />
      </svg>

      {/* Animated Bag on Counter / Handing Over */}
      {!bagCollected && (
        <motion.div
          initial={{ opacity: 0, scale: 0.7, x: 0 }}
          animate={
            staffHandingOver
              ? { opacity: 1, scale: 1, x: -24, y: 4 }
              : { opacity: 1, scale: 0.9, x: 0, y: 0 }
          }
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="absolute bottom-[22%] right-[16%] h-12 w-12"
        >
          <SouthIndianTiffinBag />
        </motion.div>
      )}
    </div>
  );
}

export function HappyStudent({
  receivedBag = false,
  className = '',
}: {
  receivedBag?: boolean;
  className?: string;
}) {
  return (
    <motion.div
      animate={receivedBag ? { y: [0, -6, 0] } : { y: 0 }}
      transition={{ duration: 0.5, repeat: receivedBag ? 2 : 0 }}
      className={`relative select-none ${className}`}
    >
      <svg viewBox="0 0 110 165" className="h-full w-full drop-shadow-md" fill="none">
        {/* Ground shadow */}
        <ellipse cx="55" cy="158" rx="26" ry="5" fill="#3D2616" opacity="0.2" />

        {/* Legs */}
        <rect x="40" y="106" width="11" height="46" rx="5" fill="#2A1C14" />
        <rect x="59" y="106" width="11" height="46" rx="5" fill="#2A1C14" />
        <ellipse cx="45" cy="153" rx="8" ry="4" fill="#FC8019" />
        <ellipse cx="65" cy="153" rx="8" ry="4" fill="#FC8019" />

        {/* Backpack */}
        <rect x="64" y="60" width="18" height="36" rx="7" fill="#E66E0C" />

        {/* Hoodie / Shirt */}
        <rect x="34" y="56" width="42" height="54" rx="14" fill="#3D2616" />
        <path d="M46 56 L55 70 L64 56" stroke="#FC8019" strokeWidth="3" strokeLinecap="round" />

        {/* Head */}
        <circle cx="55" cy="36" r="16" fill="#D99B72" />
        {/* Hair */}
        <path d="M39 34 C39 18, 71 18, 71 34 C65 26, 45 26, 39 34 Z" fill="#2A1C14" />
        {/* Smile */}
        <path d="M48 40 Q55 46 62 40" stroke="#3D2616" strokeWidth="2.2" strokeLinecap="round" />
        {/* Eyes */}
        <circle cx="49" cy="34" r="1.8" fill="#2A1C14" />
        <circle cx="61" cy="34" r="1.8" fill="#2A1C14" />

        {/* Waving / Receiving Arm */}
        <motion.path
          d={receivedBag ? 'M36 66 L18 76' : 'M36 66 L20 46'}
          stroke="#3D2616"
          strokeWidth="9"
          strokeLinecap="round"
        />
      </svg>

      {receivedBag && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
          className="absolute bottom-[36%] -left-2 h-11 w-11"
        >
          <SouthIndianTiffinBag />
        </motion.div>
      )}
    </motion.div>
  );
}
