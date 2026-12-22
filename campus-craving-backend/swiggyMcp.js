const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const {
  StreamableHTTPClientTransport,
} = require('@modelcontextprotocol/sdk/client/streamableHttp.js');
const supabase = require('./supabase');

const MCP_TIMEOUT_MS = 5000;
const COD_MAX_TO_PAY_INR = 1000;
const TRACK_MIN_INTERVAL_MS = 10000;

function withTimeout(promise, ms = MCP_TIMEOUT_MS) {
  return Promise.race([
    promise,
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error(`MCP request timed out after ${ms}ms`)), ms)
    ),
  ]);
}

function getMcpConfig() {
  const url = (process.env.SWIGGY_MCP_URL || '').trim();
  const token = (process.env.SWIGGY_MCP_TOKEN || '').trim();
  return { url, token };
}

async function withMcpClient(fn) {
  const { url, token } = getMcpConfig();
  if (!url) {
    throw new Error('SWIGGY_MCP_URL is not configured');
  }

  const headers = {};
  if (token) {
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }

  const transport = new StreamableHTTPClientTransport(new URL(url), {
    requestInit: { headers },
  });

  const client = new Client(
    { name: 'campus-craving-backend', version: '1.0.0' },
    { capabilities: {} }
  );

  try {
    await withTimeout(client.connect(transport));
    return await withTimeout(fn(client));
  } finally {
    await client.close().catch(() => null);
  }
}

function parseMcpToolOutput(callResult) {
  const textContent = (callResult?.content || [])
    .filter((c) => c.type === 'text' && c.text)
    .map((c) => c.text)
    .join('\n');

  if (!textContent) return null;
  try {
    return JSON.parse(textContent);
  } catch {
    return { text: textContent };
  }
}

async function callSwiggyTool(toolName, args = {}) {
  const { url } = getMcpConfig();
  if (!url) {
    return { connected: false, data: null, message: 'SWIGGY_MCP_URL not set; using Supabase fallback.' };
  }
  try {
    const raw = await withMcpClient(async (client) => {
      return await client.callTool({
        name: toolName,
        arguments: args,
      });
    });
    return { connected: true, data: parseMcpToolOutput(raw), raw };
  } catch (err) {
    return {
      connected: false,
      data: null,
      message: err instanceof Error ? err.message : `Swiggy MCP tool ${toolName} failed.`,
    };
  }
}

// === FALLBACK STATE (when SWIGGY_MCP_URL is unset or unreachable) ===
const FALLBACK_ADDRESSES = [
  {
    addressId: 'addr-hostel-a',
    label: 'Hostel A Gate',
    category: 'Home',
    addressLine: 'Hostel Block A Drop Point, Campus',
    isDefault: true,
  },
  {
    addressId: 'addr-hostel-b',
    label: 'Hostel B Lobby',
    category: 'Hostel',
    addressLine: 'Hostel Block B Drop Point, Campus',
    isDefault: false,
  },
  {
    addressId: 'addr-main-gate',
    label: 'Campus Main Gate',
    category: 'Campus',
    addressLine: 'Main Gate Security Desk, Campus',
    isDefault: false,
  },
];

const FALLBACK_RESTAURANTS = [
  {
    restaurantId: 'rest-tiffin-express',
    name: 'Tiffin Express',
    cuisines: ['South Indian', 'Breakfast'],
    rating: 4.5,
    slaMinutes: 18,
    availabilityStatus: 'OPEN',
  },
  {
    restaurantId: 'rest-madurai-spice',
    name: 'Madurai Spice Kitchen',
    cuisines: ['Biryani', 'Meals'],
    rating: 4.6,
    slaMinutes: 25,
    availabilityStatus: 'OPEN',
  },
  {
    restaurantId: 'rest-campus-corner',
    name: 'Campus Corner Cafe',
    cuisines: ['Snacks', 'Beverages', 'Dosa'],
    rating: 4.4,
    slaMinutes: 15,
    availabilityStatus: 'OPEN',
  },
  {
    restaurantId: 'rest-midnight-oven',
    name: 'Midnight Oven (Closed)',
    cuisines: ['Bakery', 'Pizza'],
    rating: 4.2,
    slaMinutes: 30,
    availabilityStatus: 'CLOSED',
  },
];

const FALLBACK_MENUS = {
  'rest-tiffin-express': [
    { itemId: 'item-idli', name: '2 Idli + Vada', price: 45, category: 'Breakfast', isVeg: true, inStock: true },
    { itemId: 'item-masala-dosa', name: 'Masala Dosa', price: 65, category: 'Breakfast', isVeg: true, inStock: true },
    { itemId: 'item-pongal', name: 'Ven Pongal', price: 55, category: 'Breakfast', isVeg: true, inStock: true },
    { itemId: 'item-poori', name: 'Poori Masala', price: 60, category: 'Breakfast', isVeg: true, inStock: false },
  ],
  'rest-madurai-spice': [
    { itemId: 'item-chicken-biryani', name: 'Chicken Biryani', price: 150, category: 'Biryani', isVeg: false, inStock: true },
    { itemId: 'item-veg-biryani', name: 'Veg Dum Biryani', price: 120, category: 'Biryani', isVeg: true, inStock: true },
    { itemId: 'item-parotta', name: '2 Parotta + Salna', price: 70, category: 'Dinner', isVeg: true, inStock: true },
  ],
  'rest-campus-corner': [
    { itemId: 'item-rava-dosa', name: 'Onion Rava Dosa', price: 75, category: 'Breakfast', isVeg: true, inStock: true },
    { itemId: 'item-cold-coffee', name: 'Cold Coffee', price: 50, category: 'Beverages', isVeg: true, inStock: true },
    { itemId: 'item-samosa', name: 'Crispy Samosa (2 pcs)', price: 35, category: 'Snacks', isVeg: true, inStock: true },
  ],
};

const FALLBACK_COUPONS = [
  {
    couponCode: 'CAMPUS20',
    title: '20% off up to ₹60',
    description: 'Valid on campus food orders above ₹99 (COD compatible)',
    discountType: 'PERCENT',
    discountValue: 20,
    maxDiscount: 60,
    minOrderValue: 99,
    codCompatible: true,
  },
  {
    couponCode: 'HOSTELFREE',
    title: 'Flat ₹25 off',
    description: 'Flat ₹25 off on hostel drops (COD compatible)',
    discountType: 'FLAT',
    discountValue: 25,
    maxDiscount: 25,
    minOrderValue: 80,
    codCompatible: true,
  },
  {
    couponCode: 'PREPAID50',
    title: 'Flat ₹50 off (UPI only)',
    description: 'Not valid on Cash on Delivery',
    discountType: 'FLAT',
    discountValue: 50,
    maxDiscount: 50,
    minOrderValue: 199,
    codCompatible: false,
  },
];

let fallbackCartState = {
  cartId: 'CART-CAMPUS-01',
  restaurantId: null,
  restaurantName: null,
  items: [],
  appliedCoupon: null,
  itemTotal: 0,
  packagingFee: 0,
  gst: 0,
  deliveryFee: 0,
  discount: 0,
  to_pay: 0,
};

const fallbackOrdersMap = new Map();
const lastTrackedAtMap = new Map();

function recalculateFallbackCart() {
  const itemTotal = fallbackCartState.items.reduce(
    (sum, item) => sum + Number(item.price || 0) * Number(item.quantity || 1),
    0
  );
  if (fallbackCartState.items.length === 0) {
    fallbackCartState = {
      ...fallbackCartState,
      appliedCoupon: null,
      itemTotal: 0,
      packagingFee: 0,
      gst: 0,
      deliveryFee: 0,
      discount: 0,
      to_pay: 0,
    };
    return fallbackCartState;
  }

  const packagingFee = 10;
  const gst = Number((itemTotal * 0.05).toFixed(2));
  const deliveryFee = 15;
  let discount = 0;

  if (fallbackCartState.appliedCoupon) {
    const c = fallbackCartState.appliedCoupon;
    if (itemTotal >= (c.minOrderValue || 0)) {
      discount =
        c.discountType === 'PERCENT'
          ? Math.min(c.maxDiscount || 100, Math.round((itemTotal * c.discountValue) / 100))
          : c.discountValue;
    }
  }

  const to_pay = Math.max(0, Number((itemTotal + packagingFee + gst + deliveryFee - discount).toFixed(2)));
  fallbackCartState = {
    ...fallbackCartState,
    itemTotal,
    packagingFee,
    gst,
    deliveryFee,
    discount,
    to_pay,
  };
  return fallbackCartState;
}

async function fetchSupabaseFoodItems(query = '') {
  try {
    let q = supabase.from('food_items').select('*');
    if (query) q = q.ilike('name', `%${query}%`);
    const { data, error } = await q;
    if (!error && Array.isArray(data)) return data;
  } catch {
    // ignore
  }
  return [];
}

// === EXISTING HELPERS ===
async function listSwiggyMcpTools() {
  const { url } = getMcpConfig();
  if (!url) {
    return {
      connected: false,
      source: 'supabase-fallback',
      tools: [],
      message: 'SWIGGY_MCP_URL not set; using Supabase fallback.',
    };
  }

  try {
    const result = await withMcpClient(async (client) => {
      const listed = await client.listTools();
      return listed?.tools || [];
    });
    return {
      connected: true,
      source: 'swiggy-mcp',
      tools: result.map((t) => ({
        name: t.name,
        description: t.description || '',
      })),
    };
  } catch (err) {
    return {
      connected: false,
      source: 'supabase-fallback',
      tools: [],
      message: err instanceof Error ? err.message : 'Unable to reach Swiggy MCP server.',
    };
  }
}

async function getMcpStatus() {
  const { url } = getMcpConfig();
  const toolsResult = await listSwiggyMcpTools();
  return {
    connected: toolsResult.connected,
    configured: Boolean(url),
    source: toolsResult.source,
    tools: toolsResult.tools,
    ...(toolsResult.message ? { message: toolsResult.message } : {}),
  };
}

async function searchSwiggyMenu(query = '') {
  const { url } = getMcpConfig();
  if (!url) {
    return {
      connected: false,
      source: 'supabase-fallback',
      items: [],
      message: 'SWIGGY_MCP_URL not set; using Supabase fallback.',
    };
  }

  try {
    const data = await withMcpClient(async (client) => {
      const listed = await client.listTools();
      const tools = listed?.tools || [];
      const searchTool =
        tools.find((t) => /search.*menu|menu.*search|search_food|search_restaurants/i.test(t.name)) ||
        tools.find((t) => /search|menu/i.test(t.name));

      if (!searchTool) {
        throw new Error('No menu search tool exposed by Swiggy MCP server.');
      }

      const callResult = await client.callTool({
        name: searchTool.name,
        arguments: { query: String(query || '').trim() },
      });
      return callResult;
    });

    const textContent = (data?.content || [])
      .filter((c) => c.type === 'text' && c.text)
      .map((c) => c.text)
      .join('\n');

    let parsedItems = [];
    if (textContent) {
      try {
        const parsed = JSON.parse(textContent);
        if (Array.isArray(parsed)) parsedItems = parsed;
        else if (Array.isArray(parsed?.items)) parsedItems = parsed.items;
        else if (Array.isArray(parsed?.dishes)) parsedItems = parsed.dishes;
      } catch {
        parsedItems = [{ name: textContent, description: 'Swiggy MCP response' }];
      }
    }

    return {
      connected: true,
      source: 'swiggy-mcp',
      items: parsedItems,
      raw: data,
    };
  } catch (err) {
    return {
      connected: false,
      source: 'supabase-fallback',
      items: [],
      message: err instanceof Error ? err.message : 'Swiggy MCP query failed.',
    };
  }
}

// === 7-TOOL CANONICAL FOOD MCP RECIPE ===
async function get_addresses() {
  const mcp = await callSwiggyTool('get_addresses', {});
  if (mcp.connected && mcp.data) {
    const list = Array.isArray(mcp.data) ? mcp.data : mcp.data.addresses || [];
    const defaultAddress =
      list.find((a) => a.isDefault) ||
      list.find((a) => /home|hostel/i.test(String(a.category || a.label || ''))) ||
      list[0] ||
      null;
    return { connected: true, source: 'swiggy-mcp', defaultAddress, addresses: list };
  }

  const defaultAddress =
    FALLBACK_ADDRESSES.find((a) => a.isDefault) ||
    FALLBACK_ADDRESSES.find((a) => /home|hostel/i.test(a.category)) ||
    FALLBACK_ADDRESSES[0];

  return {
    connected: false,
    source: 'supabase-fallback',
    defaultAddress,
    addresses: FALLBACK_ADDRESSES,
    ...(mcp.message ? { message: mcp.message } : {}),
  };
}

async function search_restaurants({ addressId, query = '' } = {}) {
  const q = String(query || '').trim();
  const mcp = await callSwiggyTool('search_restaurants', {
    ...(addressId ? { addressId } : {}),
    query: q,
  });

  if (mcp.connected && mcp.data) {
    const rawList = Array.isArray(mcp.data) ? mcp.data : mcp.data.restaurants || [];
    const openOnly = rawList.filter(
      (r) => String(r.availabilityStatus || '').toUpperCase() === 'OPEN'
    );
    return { connected: true, source: 'swiggy-mcp', restaurants: openOnly };
  }

  const supabaseItems = await fetchSupabaseFoodItems(q);
  const openRestaurants = FALLBACK_RESTAURANTS.filter(
    (r) => r.availabilityStatus === 'OPEN'
  ).filter((r) => {
    if (!q) return true;
    const ql = q.toLowerCase();
    const matchMeta =
      r.name.toLowerCase().includes(ql) ||
      r.cuisines.some((c) => c.toLowerCase().includes(ql));
    const menu = FALLBACK_MENUS[r.restaurantId] || [];
    const matchMenu = menu.some((m) => m.name.toLowerCase().includes(ql));
    const matchSupabase = supabaseItems.some((s) =>
      String(s.vendor || s.restaurant_name || '')
        .toLowerCase()
        .includes(r.name.toLowerCase())
    );
    return matchMeta || matchMenu || matchSupabase;
  });

  return {
    connected: false,
    source: 'supabase-fallback',
    addressId: addressId || FALLBACK_ADDRESSES[0].addressId,
    restaurants: openRestaurants,
    ...(mcp.message ? { message: mcp.message } : {}),
  };
}

async function get_restaurant_menu({ restaurantId } = {}) {
  const rid = String(restaurantId || '').trim();
  if (!rid) {
    return { connected: false, source: 'supabase-fallback', error: 'restaurantId is required', items: [] };
  }

  const mcp = await callSwiggyTool('get_restaurant_menu', { restaurantId: rid });
  if (mcp.connected && mcp.data) {
    const rawItems = Array.isArray(mcp.data) ? mcp.data : mcp.data.items || mcp.data.menu || [];
    const inStockOnly = rawItems.filter((item) => item.inStock !== false);
    return { connected: true, source: 'swiggy-mcp', restaurantId: rid, items: inStockOnly };
  }

  const restaurant = FALLBACK_RESTAURANTS.find((r) => r.restaurantId === rid);
  let items = (FALLBACK_MENUS[rid] || []).filter((item) => item.inStock === true);

  if (items.length === 0) {
    const supabaseItems = await fetchSupabaseFoodItems('');
    items = supabaseItems
      .filter((s) => s.in_stock !== false && s.is_available !== false)
      .slice(0, 12)
      .map((s) => ({
        itemId: String(s.id),
        name: s.name,
        price: Number(s.price || 50),
        category: s.category || 'Campus Special',
        isVeg: s.is_veg !== false,
        inStock: true,
      }));
  }

  return {
    connected: false,
    source: 'supabase-fallback',
    restaurantId: rid,
    restaurantName: restaurant?.name || 'Campus Kitchen',
    items,
    ...(mcp.message ? { message: mcp.message } : {}),
  };
}

async function update_food_cart({ restaurantId, items = [] } = {}) {
  const rid = String(restaurantId || '').trim();
  if (!rid) {
    return { connected: false, source: 'supabase-fallback', error: 'restaurantId is required' };
  }

  const mcp = await callSwiggyTool('update_food_cart', { restaurantId: rid, items });
  if (mcp.connected && mcp.data) {
    return { connected: true, source: 'swiggy-mcp', cart: mcp.data };
  }

  const restaurant = FALLBACK_RESTAURANTS.find((r) => r.restaurantId === rid);
  const menuItems = FALLBACK_MENUS[rid] || [];
  const supabaseItems = menuItems.length === 0 ? await fetchSupabaseFoodItems('') : [];

  const normalizedItems = (Array.isArray(items) ? items : [])
    .filter((i) => Number(i.quantity || 1) > 0)
    .map((i) => {
      const menuMatch =
        menuItems.find((m) => m.itemId === i.itemId || m.name === i.name) ||
        supabaseItems.find((s) => String(s.id) === String(i.itemId) || s.name === i.name);
      return {
        itemId: String(i.itemId || menuMatch?.itemId || menuMatch?.id || i.name),
        name: i.name || menuMatch?.name || 'Campus Dish',
        price: Number(i.price ?? menuMatch?.price ?? 60),
        quantity: Number(i.quantity || 1),
      };
    });

  // Single-restaurant cart enforcement
  fallbackCartState = {
    ...fallbackCartState,
    restaurantId: rid,
    restaurantName: restaurant?.name || 'Campus Kitchen',
    items: normalizedItems,
    appliedCoupon:
      fallbackCartState.restaurantId === rid ? fallbackCartState.appliedCoupon : null,
  };
  const cart = recalculateFallbackCart();

  return {
    connected: false,
    source: 'supabase-fallback',
    cart,
    ...(mcp.message ? { message: mcp.message } : {}),
  };
}

async function get_food_cart() {
  const mcp = await callSwiggyTool('get_food_cart', {});
  if (mcp.connected && mcp.data) {
    return { connected: true, source: 'swiggy-mcp', cart: mcp.data };
  }

  return {
    connected: false,
    source: 'supabase-fallback',
    cart: recalculateFallbackCart(),
    ...(mcp.message ? { message: mcp.message } : {}),
  };
}

async function fetch_food_coupons({ cartId } = {}) {
  const mcp = await callSwiggyTool('fetch_food_coupons', {
    cartId: cartId || fallbackCartState.cartId,
  });
  if (mcp.connected && mcp.data) {
    const rawCoupons = Array.isArray(mcp.data) ? mcp.data : mcp.data.coupons || [];
    const codCoupons = rawCoupons.filter((c) => c.codCompatible !== false);
    return { connected: true, source: 'swiggy-mcp', coupons: codCoupons };
  }

  const codCoupons = FALLBACK_COUPONS.filter((c) => c.codCompatible === true);
  return {
    connected: false,
    source: 'supabase-fallback',
    cartId: cartId || fallbackCartState.cartId,
    coupons: codCoupons,
    ...(mcp.message ? { message: mcp.message } : {}),
  };
}

async function apply_food_coupon({ couponCode } = {}) {
  const code = String(couponCode || '').trim().toUpperCase();
  if (!code) {
    return { connected: false, source: 'supabase-fallback', error: 'couponCode is required' };
  }

  const mcp = await callSwiggyTool('apply_food_coupon', { couponCode: code });
  if (mcp.connected && mcp.data) {
    return { connected: true, source: 'swiggy-mcp', cart: mcp.data };
  }

  const coupon = FALLBACK_COUPONS.find((c) => c.couponCode === code);
  if (!coupon) {
    return { connected: false, source: 'supabase-fallback', error: `Coupon "${code}" not found.` };
  }
  if (!coupon.codCompatible) {
    return {
      connected: false,
      source: 'supabase-fallback',
      error: `Coupon "${code}" is not compatible with Cash on Delivery.`,
    };
  }
  if (fallbackCartState.itemTotal < coupon.minOrderValue) {
    return {
      connected: false,
      source: 'supabase-fallback',
      error: `Minimum order value of ₹${coupon.minOrderValue} required for ${code}.`,
    };
  }

  fallbackCartState.appliedCoupon = coupon;
  const cart = recalculateFallbackCart();
  return {
    connected: false,
    source: 'supabase-fallback',
    appliedCoupon: coupon.couponCode,
    cart,
    ...(mcp.message ? { message: mcp.message } : {}),
  };
}

async function place_food_order({ paymentMethod = 'Cash', confirmed = false } = {}) {
  if (confirmed !== true) {
    return {
      connected: false,
      source: 'guard',
      success: false,
      error: 'Explicit confirmed: true is required before placing a food order.',
    };
  }

  if (String(paymentMethod).toLowerCase() !== 'cash') {
    return {
      connected: false,
      source: 'guard',
      success: false,
      error: 'Only Cash (COD) paymentMethod is permitted by this safety recipe.',
    };
  }

  const cartRes = await get_food_cart();
  const cart = cartRes.cart || fallbackCartState;
  const toPay = Number(cart.to_pay ?? cart.toPay ?? 0);

  if (!cart.items || cart.items.length === 0) {
    return {
      connected: false,
      source: cartRes.source || 'supabase-fallback',
      success: false,
      error: 'Cannot place order with an empty cart. Call update_food_cart first.',
    };
  }

  if (toPay > COD_MAX_TO_PAY_INR) {
    return {
      connected: false,
      source: 'guard',
      success: false,
      error: `Hard COD safety cap exceeded: cart to_pay ₹${toPay} > ₹${COD_MAX_TO_PAY_INR} INR.`,
      to_pay: toPay,
      maxAllowedINR: COD_MAX_TO_PAY_INR,
    };
  }

  const mcp = await callSwiggyTool('place_food_order', {
    paymentMethod: 'Cash',
    confirmed: true,
  });
  if (mcp.connected && mcp.data) {
    return { connected: true, source: 'swiggy-mcp', success: true, order: mcp.data };
  }

  const orderId = `SWG-MCP-${Math.floor(100000 + Math.random() * 900000)}`;
  const order = {
    orderId,
    restaurantId: cart.restaurantId,
    restaurantName: cart.restaurantName,
    items: [...cart.items],
    paymentMethod: 'Cash',
    to_pay: toPay,
    status: 'CONFIRMED',
    etaMinutes: 22,
    pollCount: 0,
    createdAt: new Date().toISOString(),
  };

  fallbackOrdersMap.set(orderId, order);
  fallbackCartState = {
    cartId: 'CART-CAMPUS-01',
    restaurantId: null,
    restaurantName: null,
    items: [],
    appliedCoupon: null,
    itemTotal: 0,
    packagingFee: 0,
    gst: 0,
    deliveryFee: 0,
    discount: 0,
    to_pay: 0,
  };

  return {
    connected: false,
    source: 'supabase-fallback',
    success: true,
    order,
    ...(mcp.message ? { message: mcp.message } : {}),
  };
}

async function track_food_order({ orderId } = {}) {
  const oid = String(orderId || '').trim();
  if (!oid) {
    return { connected: false, source: 'guard', error: 'orderId is required' };
  }

  const now = Date.now();
  const lastAt = lastTrackedAtMap.get(oid) || 0;
  const elapsed = now - lastAt;
  if (lastAt > 0 && elapsed < TRACK_MIN_INTERVAL_MS) {
    const cachedOrder = fallbackOrdersMap.get(oid);
    return {
      connected: false,
      source: 'guard',
      throttled: true,
      retryAfterMs: TRACK_MIN_INTERVAL_MS - elapsed,
      message: `Polling interval guard: wait at least 10s between track_food_order calls (${Math.ceil((TRACK_MIN_INTERVAL_MS - elapsed) / 1000)}s remaining).`,
      orderId: oid,
      status: cachedOrder?.status || 'CONFIRMED',
      etaMinutes: cachedOrder?.etaMinutes ?? 20,
    };
  }
  lastTrackedAtMap.set(oid, now);

  const mcp = await callSwiggyTool('track_food_order', { orderId: oid });
  if (mcp.connected && mcp.data) {
    return { connected: true, source: 'swiggy-mcp', tracking: mcp.data };
  }

  const order = fallbackOrdersMap.get(oid);
  if (!order) {
    return {
      connected: false,
      source: 'supabase-fallback',
      orderId: oid,
      status: 'PREPARING',
      etaMinutes: 18,
      note: 'Live fallback tracking status.',
    };
  }

  order.pollCount += 1;
  const stages = ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  const stageIdx = Math.min(stages.length - 1, order.pollCount);
  order.status = stages[stageIdx];
  order.etaMinutes = Math.max(0, 22 - stageIdx * 7);

  return {
    connected: false,
    source: 'supabase-fallback',
    orderId: order.orderId,
    status: order.status,
    etaMinutes: order.etaMinutes,
    restaurantName: order.restaurantName,
    to_pay: order.to_pay,
    paymentMethod: order.paymentMethod,
  };
}

module.exports = {
  getMcpStatus,
  listSwiggyMcpTools,
  searchSwiggyMenu,
  get_addresses,
  search_restaurants,
  get_restaurant_menu,
  update_food_cart,
  fetch_food_coupons,
  apply_food_coupon,
  get_food_cart,
  place_food_order,
  track_food_order,
};
