#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

const CAMPUS_API_URL = (process.env.CAMPUS_API_URL || 'http://localhost:5000').replace(/\/+$/, '');

async function tryBackendApi(path, options = {}) {
  try {
    const res = await fetch(`${CAMPUS_API_URL}${path}`, {
      ...options,
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) return { ok: false, status: res.status };
    const data = await res.json();
    return { ok: true, data };
  } catch {
    return { ok: false };
  }
}

function textResult(payload) {
  return {
    content: [{ type: 'text', text: JSON.stringify(payload, null, 2) }],
  };
}

// === IN-MEMORY DEMO STATE (fallback + stateful hackathon demo support) ===
const CARE_BOX_PRICES = {
  'Exam Week Brain Fuel': 299,
  'Hostel Immunity Kit': 249,
  'Birthday Treat Box': 399,
};

const parentWalletState = {
  monthlyLoaded: 3000,
  healthySpent: 1120,
  regularSpent: 640,
  remainingBalance: 1285,
  cashbackEarned: 45,
  claimableNudges: [
    { id: 'nudge-breakfast', title: '5 Healthy Breakfasts This Week', reward: 25, status: 'claimable' },
    { id: 'nudge-immunity', title: 'Zero-Sugar Immunity Streak', reward: 30, status: 'claimable' },
  ],
  sentCareBoxes: [],
};

const rescueBagsState = [
  {
    bagId: 'bag-bakery',
    title: 'Bakery Grab Bag',
    vendor: 'Campus Crust Bakery',
    discountedPrice: 99,
    originalWorth: 250,
    dietaryTag: 'Veg',
    remainingCount: 6,
    window: '9:30 PM – 10:30 PM',
  },
  {
    bagId: 'bag-biryani',
    title: 'Late-Night Biryani Rescue',
    vendor: 'Madurai Spice Kitchen',
    discountedPrice: 120,
    originalWorth: 280,
    dietaryTag: 'Non-Veg',
    remainingCount: 4,
    window: '9:30 PM – 10:30 PM',
  },
  {
    bagId: 'bag-tiffin',
    title: 'Tiffin Combo Bag',
    vendor: 'Tiffin Express Counter',
    discountedPrice: 79,
    originalWorth: 180,
    dietaryTag: 'Veg',
    remainingCount: 7,
    window: '9:30 PM – 10:30 PM',
  },
  {
    bagId: 'bag-snacks',
    title: 'Evening Chai & Snacks Box',
    vendor: 'Nescafe Campus Kiosk',
    discountedPrice: 69,
    originalWorth: 160,
    dietaryTag: 'Veg',
    remainingCount: 5,
    window: '9:30 PM – 10:30 PM',
  },
];

const messPassState = {
  creditBalance: 0,
  foodWasteSavedKg: 0,
  skippedMeals: [],
};

const playlistsState = [
  {
    playlistId: 'guide-dosa',
    title: 'Top 5 Dosa Spots Under ₹80 Near Campus',
    curator: 'Arjun S',
    batchYear: 'Batch of 2024',
    rating: 4.9,
    curatorRewardsEarned: 520,
    items: [
      { name: 'Masala Dosa', vendor: 'Tiffin Express', price: 50 },
      { name: 'Plain Dosa', vendor: 'Sri Murugan Mess', price: 45 },
      { name: 'Onion Rava Dosa', vendor: 'Campus Corner Cafe', price: 75 },
    ],
  },
  {
    playlistId: 'guide-biryani',
    title: 'Best Late-Night Biryani',
    curator: 'Kavya M',
    batchYear: 'Batch of 2025',
    rating: 4.8,
    curatorRewardsEarned: 480,
    items: [
      { name: 'Chicken Biryani', vendor: 'Madurai Spice Kitchen', price: 120 },
      { name: 'Veg Dum Biryani', vendor: 'Green Leaf Kitchen', price: 110 },
    ],
  },
  {
    playlistId: 'guide-hygienic',
    title: 'Safest Hygienic Tiffins for Freshers',
    curator: 'Rohan K',
    batchYear: 'Batch of 2024',
    rating: 4.9,
    curatorRewardsEarned: 420,
    items: [
      { name: '2 Idli', vendor: 'Tiffin Express', price: 45 },
      { name: 'Curd Rice', vendor: 'Annapoorna Campus Box', price: 65 },
      { name: 'Cold Coffee', vendor: 'Campus Brew Bar', price: 45 },
    ],
  },
];

const simulatedCart = [];

const server = new McpServer({
  name: 'campus-craving-mcp',
  version: '1.0.0',
});

// 1. ParentWallet Tools
server.tool(
  'check_parent_wallet_balance',
  'Check a student ParentWallet monthly allowance balance, healthy vs. regular spending breakdown, and claimable cashback nudges.',
  {
    studentId: z.string().optional().describe('Optional Student ID (e.g. 24AD001 or STU001)'),
  },
  async ({ studentId }) => {
    let studentName = 'Student';
    let resolvedId = studentId || 'STU001';
    if (studentId) {
      const apiUser = await tryBackendApi(`/api/users/${encodeURIComponent(studentId.trim().toUpperCase())}`);
      if (apiUser.ok && apiUser.data) {
        studentName = apiUser.data.full_name || studentName;
        resolvedId = apiUser.data.student_id || resolvedId;
      }
    }

    const totalSpent = parentWalletState.healthySpent + parentWalletState.regularSpent;
    const healthyPct = Math.round((parentWalletState.healthySpent / totalSpent) * 100);
    const regularPct = 100 - healthyPct;

    return textResult({
      module: 'Swiggy ParentWallet',
      studentId: resolvedId,
      studentName,
      allowance: {
        monthlyLoadedINR: parentWalletState.monthlyLoaded,
        remainingBalanceINR: parentWalletState.remainingBalance,
        cashbackEarnedINR: parentWalletState.cashbackEarned,
      },
      spendingBreakdown: {
        healthyPct: `${healthyPct}%`,
        regularPct: `${regularPct}%`,
        healthySpentINR: parentWalletState.healthySpent,
        regularSpentINR: parentWalletState.regularSpent,
      },
      claimableNudges: parentWalletState.claimableNudges,
    });
  }
);

server.tool(
  'send_care_box',
  'Send or request a 1-tap Care Box funded by ParentWallet if the remaining allowance covers the box price.',
  {
    boxType: z.enum(['Exam Week Brain Fuel', 'Hostel Immunity Kit', 'Birthday Treat Box']),
    studentId: z.string().describe('Target Student ID (e.g. 24AD001 or STU001)'),
  },
  async ({ boxType, studentId }) => {
    const price = CARE_BOX_PRICES[boxType];
    if (parentWalletState.remainingBalance < price) {
      return textResult({
        success: false,
        error: `Insufficient ParentWallet balance (₹${parentWalletState.remainingBalance}) for ${boxType} (₹${price}).`,
      });
    }

    const apiUser = await tryBackendApi(`/api/users/${encodeURIComponent(studentId.trim().toUpperCase())}`);
    const recipientName = apiUser.ok && apiUser.data ? apiUser.data.full_name : studentId;

    parentWalletState.remainingBalance -= price;
    parentWalletState.healthySpent += price;
    const confirmationId = `CARE-${Math.floor(1000 + Math.random() * 9000)}`;
    const record = {
      confirmationId,
      boxType,
      priceINR: price,
      studentId: studentId.trim().toUpperCase(),
      recipientName,
      status: 'CONFIRMED',
      createdAt: new Date().toISOString(),
    };
    parentWalletState.sentCareBoxes.push(record);

    return textResult({
      success: true,
      message: `${boxType} confirmed for ${recipientName}!`,
      order: record,
      updatedBalanceINR: parentWalletState.remainingBalance,
    });
  }
);

// 2. MessRescue Tools
server.tool(
  'list_rescue_bags',
  'List available End-of-Day Surplus Grab Bags for the 9:30 PM – 10:30 PM MessRescue night drop window.',
  {},
  async () => {
    return textResult({
      module: 'Swiggy MessRescue',
      dropWindow: '9:30 PM – 10:30 PM',
      availableBags: rescueBagsState,
    });
  }
);

server.tool(
  'reserve_rescue_bag',
  'Reserve a MessRescue End-of-Day Grab Bag for Hostel A Gate batch drop or direct Pickup.',
  {
    bagId: z.string().describe('ID of the rescue bag (e.g. bag-bakery, bag-biryani, bag-tiffin)'),
    dropPoint: z.enum(['Hostel A Gate', 'Pickup']),
  },
  async ({ bagId, dropPoint }) => {
    const bag = rescueBagsState.find((b) => b.bagId === bagId);
    if (!bag) {
      return textResult({ success: false, error: `Rescue bag "${bagId}" not found.` });
    }
    if (bag.remainingCount <= 0) {
      return textResult({ success: false, error: `${bag.title} is sold out for tonight.` });
    }

    bag.remainingCount -= 1;
    const reservationCode = `RES-${Math.floor(1000 + Math.random() * 9000)}`;
    return textResult({
      success: true,
      reservationCode,
      bagTitle: bag.title,
      vendor: bag.vendor,
      dropPoint,
      pricePaidINR: bag.discountedPrice,
      originalWorthINR: bag.originalWorth,
      remainingBagsForVendor: bag.remainingCount,
      note: `Show code ${reservationCode} at ${dropPoint} between ${bag.window}.`,
    });
  }
);

// 3. MessPass Flex Tools
server.tool(
  'get_mess_credit_balance',
  'Get the student Swiggy Money credit balance earned from skipped mess meals and total food waste saved.',
  {},
  async () => {
    return textResult({
      module: 'Swiggy MessPass Flex',
      swiggyMoneyCreditINR: messPassState.creditBalance,
      foodWasteSavedKg: Number(messPassState.foodWasteSavedKg.toFixed(2)),
      skippedMealsCount: messPassState.skippedMeals.length,
      skippedMeals: messPassState.skippedMeals,
    });
  }
);

server.tool(
  'skip_mess_meal',
  'Skip an upcoming hostel mess meal (Breakfast, Lunch, or Dinner) at least 4 hours in advance to earn ₹50 Swiggy Money credit.',
  {
    meal: z.enum(['Breakfast', 'Lunch', 'Dinner']),
    date: z.string().describe('Target meal date in YYYY-MM-DD format (or "Today" / "Tomorrow")'),
  },
  async ({ meal, date }) => {
    const key = `${date.trim()}-${meal}`;
    if (messPassState.skippedMeals.some((m) => m.key === key)) {
      return textResult({
        success: false,
        error: `${meal} on ${date} has already been skipped.`,
      });
    }

    // Validate 4-hour advance opt-out rule for concrete YYYY-MM-DD dates on today's date
    const now = new Date();
    const mealStartHour = meal === 'Breakfast' ? 8 : meal === 'Lunch' ? 12 : 19;
    if (/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      const target = new Date(`${date.trim()}T${String(mealStartHour).padStart(2, '0')}:00:00`);
      const hoursUntilMeal = (target.getTime() - now.getTime()) / 3600000;
      if (hoursUntilMeal < 4 && hoursUntilMeal > -24) {
        return textResult({
          success: false,
          error: `Opt-out requires at least 4 hours advance notice before ${meal} (${mealStartHour}:00).`,
        });
      }
    }

    const creditEarned = 50;
    messPassState.creditBalance += creditEarned;
    messPassState.foodWasteSavedKg += 0.45;
    messPassState.skippedMeals.push({ key, date, meal, creditEarnedINR: creditEarned });

    return textResult({
      success: true,
      message: `Skipped ${meal} (${date}) and credited ₹${creditEarned} Swiggy Money!`,
      creditEarnedINR: creditEarned,
      updatedCreditBalanceINR: messPassState.creditBalance,
      totalFoodWasteSavedKg: Number(messPassState.foodWasteSavedKg.toFixed(2)),
    });
  }
);

// 4. FreshersGuide Tools
server.tool(
  'get_senior_playlists',
  'Return verified senior-curated campus food playlists with curator details, batch year, and student ratings.',
  {},
  async () => {
    return textResult({
      module: 'Swiggy FreshersGuide',
      playlists: playlistsState,
    });
  }
);

server.tool(
  'order_from_playlist',
  'Add a dish from a senior-curated FreshersGuide playlist to the cart/order simulation and credit a ₹10 reward to the senior curator.',
  {
    playlistId: z.string().describe('Playlist ID (e.g. guide-dosa, guide-biryani, guide-hygienic)'),
    itemName: z.string().describe('Dish name from the playlist (e.g. Masala Dosa, Chicken Biryani)'),
  },
  async ({ playlistId, itemName }) => {
    const playlist = playlistsState.find((p) => p.playlistId === playlistId);
    if (!playlist) {
      return textResult({ success: false, error: `Playlist "${playlistId}" not found.` });
    }
    const item = playlist.items.find(
      (i) => i.name.toLowerCase() === itemName.trim().toLowerCase()
    );
    if (!item) {
      return textResult({
        success: false,
        error: `"${itemName}" was not found in playlist "${playlist.title}".`,
      });
    }

    // Check live backend food_items if available
    const apiFoods = await tryBackendApi('/api/food-items');
    const backendMatch =
      apiFoods.ok && Array.isArray(apiFoods.data)
        ? apiFoods.data.find((f) => f.name?.toLowerCase() === item.name.toLowerCase())
        : null;

    const curatorReward = 10;
    playlist.curatorRewardsEarned += curatorReward;
    const cartEntry = {
      foodItemId: backendMatch?.id || `sim-${item.name.toLowerCase().replace(/\s+/g, '-')}`,
      name: item.name,
      vendor: item.vendor,
      priceINR: backendMatch?.price ?? item.price,
      quantity: 1,
      playlistId: playlist.playlistId,
    };
    simulatedCart.push(cartEntry);

    return textResult({
      success: true,
      message: `Added ${item.name} from "${playlist.title}" and credited ₹${curatorReward} Swiggy Money to ${playlist.curator}!`,
      addedItem: cartEntry,
      curatorRewardCreditedINR: curatorReward,
      curatorTotalRewardsINR: playlist.curatorRewardsEarned,
      cartCount: simulatedCart.length,
    });
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
