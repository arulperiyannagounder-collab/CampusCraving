import { FoodCategory, MenuItem } from '../types/campus';

const API_BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000')
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

export interface BackendFoodItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string | null;
  is_available: boolean;
  created_at?: string;
}

export interface BackendOrderRow {
  id: string;
  created_by: string;
  is_group_order: boolean;
  total_amount: number;
  status?: string;
  created_at: string;
  order_members?: Array<{
    id?: string;
    user_id: string;
    users?: { full_name: string; student_id: string } | null;
  }>;
  order_items?: Array<{
    id?: string;
    food_item_id: string;
    user_id: string;
    quantity: number;
    unit_price: number;
    food_items?: { name: string; price: number } | null;
  }>;
}

export interface BackendSubscriptionRow {
  id: string;
  user_id: string;
  plan_type: 'daily' | 'weekly' | 'monthly';
  status?: string;
  created_at: string;
}

function inferImageKey(name: string, category: string): string {
  const n = name.toLowerCase();
  if (n.includes('chicken') && n.includes('biryani')) return 'chicken-biryani';
  if (n.includes('biryani')) return 'veg-biryani';
  if (n.includes('masala dosa')) return 'masala-dosa';
  if (n.includes('rava dosa')) return 'rava-dosa';
  if (n.includes('dosa')) return 'plain-dosa';
  if (n.includes('idli')) return 'idli';
  if (n.includes('pongal')) return 'pongal';
  if (n.includes('poori')) return 'poori-masala';
  if (n.includes('upma')) return 'upma';
  if (n.includes('vada')) return 'vada';
  if (n.includes('puttu')) return 'puttu';
  if (n.includes('chapati') && n.includes('paneer')) return 'paneer-chapati';
  if (n.includes('chapati')) return 'chapati-kurma';
  if (n.includes('parotta')) return 'parotta';
  if (n.includes('meals')) return 'south-indian-meals';
  if (n.includes('lemon rice')) return 'lemon-rice';
  if (n.includes('curd rice')) return 'curd-rice';
  if (n.includes('tomato rice')) return 'tomato-rice';
  if (n.includes('sambar rice')) return 'sambar-rice';
  if (n.includes('samosa')) return 'samosa';
  if (n.includes('pakoda')) return 'pakoda';
  if (n.includes('bajji')) return 'bajji';
  if (n.includes('sandwich')) return 'sandwich';
  if (n.includes('fries')) return 'fries';
  if (n.includes('puff')) return 'puffs';
  if (n.includes('cutlet')) return 'cutlet';
  if (n.includes('cold coffee') || n.includes('filter coffee') || n.includes('coffee')) {
    return 'filter-coffee';
  }
  if (n.includes('tea') || n.includes('chai')) return 'masala-tea';
  if (n.includes('lime')) return 'lime-juice';
  if (n.includes('badam')) return 'badam-milk';
  if (n.includes('juice')) return 'fruit-juice';

  const c = category.toLowerCase();
  if (c === 'breakfast') return 'masala-dosa';
  if (c === 'lunch') return 'south-indian-meals';
  if (c === 'dinner') return 'parotta';
  if (c === 'snacks') return 'samosa';
  if (c === 'beverages') return 'filter-coffee';
  return 'breakfast-banner';
}

function normalizeCategory(cat: string | null): FoodCategory {
  const valid: FoodCategory[] = [
    'Breakfast',
    'Lunch',
    'Dinner',
    'Snacks',
    'Beverages',
    'Combos',
    'Rice Bowls',
  ];
  const match = valid.find((v) => v.toLowerCase() === (cat || '').trim().toLowerCase());
  return match || 'Breakfast';
}

export function mapBackendFoodItem(row: BackendFoodItem): MenuItem {
  const category = normalizeCategory(row.category);
  const lower = row.name.toLowerCase();
  const isVeg = !lower.includes('chicken') && !lower.includes('mutton') && !lower.includes('egg');
  return {
    id: row.id,
    name: row.name,
    description: row.description || 'Freshly prepared campus kitchen dish',
    price: Number(row.price),
    category,
    isVeg,
    prepTimeMins: 12,
    imageKey: inferImageKey(row.name, category),
    rating: 4.8,
    ratingCount: 180,
    isAvailable: row.is_available !== false,
    isPopular: true,
    isRecommended: true,
    isTodaySpecial: true,
    servingInfo: 'Fresh Campus Serving',
  };
}

export async function fetchFoodItemsFromApi(): Promise<MenuItem[]> {
  const res = await fetch(`${API_BASE}/api/food-items`);
  if (!res.ok) throw new Error('Failed to fetch food items');
  const data = (await res.json()) as BackendFoodItem[];
  return data.map(mapBackendFoodItem);
}

export async function createFullOrderInApi(payload: {
  created_by: string;
  is_group_order: boolean;
  member_ids: string[];
  total_amount: number;
  items: Array<{
    food_item_id: string;
    user_id: string;
    quantity: number;
    unit_price: number;
  }>;
}): Promise<BackendOrderRow> {
  const res = await fetch(`${API_BASE}/api/orders/full`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to create order');
  }
  return (await res.json()) as BackendOrderRow;
}

export async function fetchUserOrdersFromApi(userId: string): Promise<BackendOrderRow[]> {
  const res = await fetch(`${API_BASE}/api/orders/user/${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error('Failed to fetch orders');
  return (await res.json()) as BackendOrderRow[];
}

export async function fetchAllOrdersFromApi(): Promise<BackendOrderRow[]> {
  const res = await fetch(`${API_BASE}/api/orders`);
  if (!res.ok) throw new Error('Failed to fetch all orders');
  return (await res.json()) as BackendOrderRow[];
}

export async function updateOrderStatusInApi(
  orderId: string,
  status: 'preparing' | 'out_for_delivery' | 'completed'
): Promise<BackendOrderRow> {
  const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to update order status');
  }
  return (await res.json()) as BackendOrderRow;
}

export async function createPaymentInApi(payload: {
  order_id?: string;
  user_id: string;
  amount: number;
  status: 'completed';
}) {
  const res = await fetch(`${API_BASE}/api/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to record payment');
  }
  return await res.json();
}

export async function fetchSubscriptionsFromApi(
  userId: string
): Promise<BackendSubscriptionRow[]> {
  const res = await fetch(`${API_BASE}/api/subscriptions/${encodeURIComponent(userId)}`);
  if (!res.ok) throw new Error('Failed to fetch subscriptions');
  return (await res.json()) as BackendSubscriptionRow[];
}

export async function addMemberToGroupOrderInApi(orderId: string, userId: string) {
  const res = await fetch(`${API_BASE}/api/orders/${encodeURIComponent(orderId)}/members`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ user_id: userId }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to add member to group order');
  }
  return await res.json();
}

export async function updateOrderMemberApprovalInApi(
  orderId: string,
  studentId: string,
  approvalStatus: 'approved' | 'pending' | 'declined'
) {
  const res = await fetch(
    `${API_BASE}/api/orders/${encodeURIComponent(orderId)}/members/${encodeURIComponent(studentId)}/approval`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ approval_status: approvalStatus }),
    }
  );
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to update member approval');
  }
  return await res.json();
}

export async function createSplitRequestInApi<T>(splitRequest: T): Promise<T> {
  const res = await fetch(`${API_BASE}/api/orders/split-requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(splitRequest),
  });
  if (!res.ok) throw new Error('Failed to create split request');
  return (await res.json()) as T;
}

export async function fetchPendingSplitRequestsInApi<T>(studentId: string): Promise<T[]> {
  const res = await fetch(
    `${API_BASE}/api/orders/split-requests/pending/${encodeURIComponent(studentId)}`
  );
  if (!res.ok) return [];
  return (await res.json()) as T[];
}

export async function fetchSplitRequestByIdInApi<T>(splitId: string): Promise<T | null> {
  const res = await fetch(
    `${API_BASE}/api/orders/split-requests/${encodeURIComponent(splitId)}`
  );
  if (!res.ok) return null;
  return (await res.json()) as T;
}

export async function respondToSplitRequestInApi<T>(
  splitId: string,
  studentId: string,
  decision: 'approved' | 'declined'
): Promise<T | null> {
  const res = await fetch(
    `${API_BASE}/api/orders/split-requests/${encodeURIComponent(splitId)}/respond`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ studentId, decision }),
    }
  );
  if (!res.ok) return null;
  return (await res.json()) as T;
}

export interface BackendNotificationRow {
  id: string;
  recipient_student_id: string;
  sender_student_id?: string | null;
  type: 'group_invite' | 'order' | 'offer' | 'subscription';
  title: string;
  message: string;
  metadata?: {
    orderId?: string;
    batchLabel?: string;
    coordinatorId?: string;
    coordinatorName?: string;
    status?: 'pending' | 'confirmed' | 'declined';
  } | null;
  is_read: boolean;
  created_at: string;
}

export async function createNotificationInApi(payload: {
  recipient_student_id: string;
  sender_student_id: string;
  type: 'group_invite';
  title: string;
  message: string;
  metadata?: {
    orderId?: string;
    batchLabel?: string;
    coordinatorId?: string;
    coordinatorName?: string;
  };
}): Promise<BackendNotificationRow | null> {
  const res = await fetch(`${API_BASE}/api/notifications`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  return (await res.json()) as BackendNotificationRow;
}

export async function fetchNotificationsFromApi(
  studentId: string
): Promise<{ unreadCount: number; notifications: BackendNotificationRow[] }> {
  const res = await fetch(
    `${API_BASE}/api/notifications/${encodeURIComponent(studentId)}`
  );
  if (!res.ok) return { unreadCount: 0, notifications: [] };
  return (await res.json()) as {
    unreadCount: number;
    notifications: BackendNotificationRow[];
  };
}

export async function markNotificationReadInApi(id: string): Promise<void> {
  await fetch(`${API_BASE}/api/notifications/${encodeURIComponent(id)}/read`, {
    method: 'PATCH',
  }).catch(() => null);
}

export async function acceptNotificationInApi(
  id: string,
  payload: { studentId?: string; orderId?: string }
): Promise<{ id: string; is_read: boolean; status?: string; metadata?: BackendNotificationRow['metadata'] } | null> {
  const res = await fetch(
    `${API_BASE}/api/notifications/${encodeURIComponent(id)}/accept`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }
  );
  if (!res.ok) return null;
  return (await res.json()) as {
    id: string;
    is_read: boolean;
    status?: string;
    metadata?: BackendNotificationRow['metadata'];
  };
}

export async function fetchOrderMemberStatusesFromApi(
  orderId: string
): Promise<Array<{ student_id: string; status: 'pending' | 'confirmed' | 'declined' }>> {
  const res = await fetch(
    `${API_BASE}/api/orders/${encodeURIComponent(orderId)}/members`
  );
  if (!res.ok) return [];
  const data = (await res.json()) as {
    members?: Array<{ student_id: string; status: 'pending' | 'confirmed' | 'declined' }>;
  };
  return Array.isArray(data.members) ? data.members : [];
}

export async function createSubscriptionInApi(payload: {
  user_id: string;
  plan_type: 'daily' | 'weekly' | 'monthly';
}): Promise<BackendSubscriptionRow> {
  const res = await fetch(`${API_BASE}/api/subscriptions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to create subscription');
  }
  return (await res.json()) as BackendSubscriptionRow;
}

export interface BackendMessSkipRow {
  id?: string;
  student_id: string;
  meal_day: string;
  meal_type: string;
  credit_amount: number;
  waste_saved_kg: number;
  created_at?: string;
}

export interface MessPassSummaryResponse {
  skips: BackendMessSkipRow[];
  totalCredit: number;
  totalWasteKg: number;
}

export async function fetchMessPassSkips(studentId: string): Promise<MessPassSummaryResponse> {
  const res = await fetch(`${API_BASE}/api/mess-pass/${encodeURIComponent(studentId)}`);
  if (!res.ok) {
    throw new Error('Failed to fetch mess pass skips');
  }
  return (await res.json()) as MessPassSummaryResponse;
}

export async function skipMessMealInApi(payload: {
  student_id: string;
  meal_day: string;
  meal_type: string;
  credit_amount: number;
  waste_saved_kg: number;
}): Promise<MessPassSummaryResponse> {
  const res = await fetch(`${API_BASE}/api/mess-pass/skip`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to skip mess meal');
  }
  return (await res.json()) as MessPassSummaryResponse;
}

export async function undoMessMealSkipInApi(payload: {
  student_id: string;
  meal_day: string;
  meal_type: string;
}): Promise<MessPassSummaryResponse> {
  const res = await fetch(`${API_BASE}/api/mess-pass/skip`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to undo mess skip');
  }
  return (await res.json()) as MessPassSummaryResponse;
}

// === PARENTWALLET ===
export interface BackendParentWalletRow {
  student_id: string;
  monthly_allowance: number;
  remaining_balance: number;
  healthy_spent: number;
  regular_spent: number;
  cashback_earned: number;
}

export interface BackendCareBoxOrder {
  id?: string;
  student_id: string;
  box_type: string;
  price: number;
  created_at?: string;
}

export interface ParentWalletResponse {
  wallet: BackendParentWalletRow;
  careBoxes: BackendCareBoxOrder[];
}

export async function fetchParentWallet(studentId: string): Promise<ParentWalletResponse> {
  const res = await fetch(`${API_BASE}/api/parent-wallet/${encodeURIComponent(studentId)}`);
  if (!res.ok) throw new Error('Failed to fetch parent wallet');
  return (await res.json()) as ParentWalletResponse;
}

export async function orderCareBoxInApi(payload: {
  student_id: string;
  box_type: string;
  price: number;
}): Promise<ParentWalletResponse> {
  const res = await fetch(`${API_BASE}/api/parent-wallet/care-box`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to send care box');
  }
  return (await res.json()) as ParentWalletResponse;
}

// === MESSRESCUE ===
export interface BackendRescueBagRow {
  id: string;
  title?: string;
  name?: string;
  vendor?: string;
  rescue_price?: number;
  discounted_price?: number;
  price?: number;
  original_worth?: number;
  remaining_count: number;
  contents_hint?: string;
  hint?: string;
  image_key?: string;
}

export interface BackendRescueReservation {
  id?: string;
  student_id: string;
  bag_id: string;
  bag_title: string;
  drop_point: string;
  price: number;
  reservation_code: string;
  created_at?: string;
}

export async function fetchRescueBags(): Promise<BackendRescueBagRow[]> {
  const res = await fetch(`${API_BASE}/api/mess-rescue/bags`);
  if (!res.ok) throw new Error('Failed to fetch rescue bags');
  return (await res.json()) as BackendRescueBagRow[];
}

export async function fetchRescueReservations(
  studentId: string
): Promise<BackendRescueReservation[]> {
  const res = await fetch(
    `${API_BASE}/api/mess-rescue/reservations/${encodeURIComponent(studentId)}`
  );
  if (!res.ok) throw new Error('Failed to fetch rescue reservations');
  return (await res.json()) as BackendRescueReservation[];
}

export async function reserveRescueBagInApi(payload: {
  student_id: string;
  bag_id: string;
  drop_point: string;
}): Promise<{
  bag: BackendRescueBagRow;
  reservation: BackendRescueReservation;
  confirmationCode: string;
}> {
  const res = await fetch(`${API_BASE}/api/mess-rescue/reserve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to reserve rescue bag');
  }
  return await res.json();
}

// === FRESHERSGUIDE ===
export interface SeniorRewardsResponse {
  totalRewards: number;
  count: number;
}

export async function fetchSeniorRewards(): Promise<SeniorRewardsResponse> {
  const res = await fetch(`${API_BASE}/api/freshers-guide/rewards`);
  if (!res.ok) throw new Error('Failed to fetch senior rewards');
  return (await res.json()) as SeniorRewardsResponse;
}

export async function recordFreshersGuideOrder(payload: {
  playlist_id: string;
  curator_name: string;
  item_name: string;
  ordered_by_student_id: string;
}): Promise<SeniorRewardsResponse> {
  const res = await fetch(`${API_BASE}/api/freshers-guide/order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err?.error || 'Failed to record playlist order');
  }
  return (await res.json()) as SeniorRewardsResponse;
}
