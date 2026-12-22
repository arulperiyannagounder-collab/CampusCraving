const express = require('express');
const cors = require('cors');
require('dotenv').config();
const supabase = require('./supabase');
const {
  getMcpStatus,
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
} = require('./swiggyMcp');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.send('Campus Craving Backend is running!');
});

// --- FOOD ITEMS ---
app.get('/api/food-items', async (req, res) => {
  const { data, error } = await supabase.from('food_items').select('*');
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// --- USERS ---
app.post('/api/users', async (req, res) => {
  const { full_name, email, student_id, phone, role } = req.body;
  const userRole = role === 'delivery' ? 'delivery' : 'student';
  const { data, error } = await supabase
    .from('users')
    .insert([{ full_name, email, student_id, phone, role: userRole }])
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json(data);
});

app.get('/api/users/:studentId', async (req, res) => {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('student_id', req.params.studentId)
    .single();
  if (error) return res.status(404).json({ error: 'Student not found' });
  res.json(data);
});

// --- ORDERS (CREATE + TRACKING) ---
app.post('/api/orders/full', async (req, res) => {
  const { created_by, is_group_order, member_ids, items, total_amount } = req.body;
  if (!items || items.length === 0) return res.status(400).json({ error: 'Cart is empty' });

  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert([{ created_by, is_group_order: !!is_group_order, total_amount: total_amount || 0, status: 'preparing' }])
    .select()
    .single();
  if (orderErr) return res.status(400).json({ error: orderErr.message });

  const uniqueMembers = [...new Set([created_by, ...(member_ids || [])].filter(Boolean))];
  if (uniqueMembers.length > 0) {
    await supabase.from('order_members').insert(uniqueMembers.map((uid) => ({ order_id: order.id, user_id: uid })));
  }

  const itemRows = items.map((item) => ({
    order_id: order.id,
    user_id: item.user_id || created_by,
    food_item_id: item.food_item_id,
    quantity: item.quantity,
    unit_price: item.unit_price
  }));
  const { error: itemsErr } = await supabase.from('order_items').insert(itemRows);
  if (itemsErr) return res.status(400).json({ error: itemsErr.message });

  res.status(201).json({ message: 'Order placed successfully!', order });
});

app.get('/api/orders/user/:userId', async (req, res) => {
  const { data, error } = await supabase
    .from('orders')
    .select('*, order_items(quantity, unit_price, food_items(name))')
    .eq('created_by', req.params.userId)
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.patch('/api/orders/:orderId/status', async (req, res) => {
  const { status } = req.body;
  const { data, error } = await supabase
    .from('orders')
    .update({ status })
    .eq('id', req.params.orderId)
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

// --- GROUP ORDER SPLIT APPROVALS (CROSS-DEVICE LIVE SYNC) ---
const splitRequestsStore = new Map();

app.post('/api/orders/split-requests', (req, res) => {
  const split = req.body;
  if (!split || !split.splitId || !Array.isArray(split.members)) {
    return res.status(400).json({ error: 'Invalid split request payload' });
  }
  splitRequestsStore.set(split.splitId, split);
  res.status(201).json(split);
});

app.get('/api/orders/split-requests/pending/:studentId', (req, res) => {
  const targetSid = String(req.params.studentId || '').trim().toUpperCase();
  const pending = [];
  for (const reqItem of splitRequestsStore.values()) {
    if (
      reqItem.status === 'pending_approvals' &&
      Array.isArray(reqItem.members) &&
      reqItem.members.some(
        (m) =>
          String(m.studentId || '').trim().toUpperCase() === targetSid &&
          m.approvalStatus === 'pending'
      )
    ) {
      pending.push(reqItem);
    }
  }
  res.json(pending);
});

app.get('/api/orders/split-requests/:splitId', (req, res) => {
  const found = splitRequestsStore.get(req.params.splitId);
  if (!found) return res.status(404).json({ error: 'Split request not found' });
  res.json(found);
});

app.patch('/api/orders/split-requests/:splitId/respond', async (req, res) => {
  const { studentId, decision } = req.body;
  const targetSid = String(studentId || '').trim().toUpperCase();
  const existing = splitRequestsStore.get(req.params.splitId);
  if (!existing) return res.status(404).json({ error: 'Split request not found' });

  const nextMembers = existing.members.map((m) =>
    String(m.studentId || '').trim().toUpperCase() === targetSid
      ? { ...m, approvalStatus: decision, respondedAt: new Date().toISOString() }
      : m
  );
  const allApproved = nextMembers.every((m) => m.approvalStatus === 'approved');
  const updated = {
    ...existing,
    members: nextMembers,
    status: allApproved ? 'confirmed' : 'pending_approvals',
  };
  splitRequestsStore.set(req.params.splitId, updated);

  if (existing.backendOrderId) {
    const memberObj = nextMembers.find(
      (m) => String(m.studentId || '').trim().toUpperCase() === targetSid
    );
    if (memberObj && memberObj.userId) {
      try {
        const { error } = await supabase
          .from('order_members')
          .update({ approval_status: decision })
          .eq('order_id', existing.backendOrderId)
          .eq('user_id', memberObj.userId);
        if (error) console.error(error);
      } catch (err) {
        console.error(err);
      }
    }
    if (allApproved) {
      try {
        const { error } = await supabase
          .from('orders')
          .update({ status: 'preparing' })
          .eq('id', existing.backendOrderId);
        if (error) console.error(error);
      } catch (err) {
        console.error(err);
      }
    }
  }

  res.json(updated);
});

app.patch('/api/orders/:orderId/members/:studentId/approval', async (req, res) => {
  const { approval_status } = req.body;
  const { orderId, studentId } = req.params;
  try {
    const { error } = await supabase
      .from('order_members')
      .update({ approval_status })
      .eq('order_id', orderId)
      .eq('user_id', studentId);
    if (error) console.error(error);
  } catch (err) {
    console.error(err);
  }
  res.json({ order_id: orderId, user_id: studentId, approval_status });
});

// --- REAL-TIME GROUP INVITE NOTIFICATIONS ---
const notificationsFallbackStore = new Map();
const orderMemberConfirmationsStore = new Map();

function recordMemberConfirmation(orderId, studentId, status = 'confirmed') {
  const oid = String(orderId || '').trim();
  const sid = String(studentId || '').trim().toUpperCase();
  if (!oid || !sid) return;
  if (!orderMemberConfirmationsStore.has(oid)) {
    orderMemberConfirmationsStore.set(oid, new Map());
  }
  orderMemberConfirmationsStore.get(oid).set(sid, status);
}

async function insertNotificationRecord(payload) {
  const recipientSid = String(payload.recipient_student_id || '').trim().toUpperCase();
  const senderSid = String(payload.sender_student_id || '').trim().toUpperCase();
  const record = {
    id: `NOTIF-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    recipient_student_id: recipientSid,
    sender_student_id: senderSid,
    type: payload.type || 'group_invite',
    title: payload.title || 'Group Order Invite',
    message: payload.message || '',
    metadata: payload.metadata || {},
    is_read: false,
    created_at: new Date().toISOString(),
  };

  try {
    const { data, error } = await supabase
      .from('notifications')
      .insert([
        {
          recipient_student_id: recipientSid,
          sender_student_id: senderSid,
          type: record.type,
          title: record.title,
          message: record.message,
          metadata: record.metadata,
          is_read: false,
        },
      ])
      .select()
      .single();
    if (!error && data) {
      return data;
    }
  } catch {
    // Fall back to in-memory store if notifications table is not yet created
  }

  const existing = notificationsFallbackStore.get(recipientSid) || [];
  notificationsFallbackStore.set(recipientSid, [record, ...existing]);
  return record;
}

app.post('/api/orders/:orderId/members', async (req, res) => {
  const { orderId } = req.params;
  const { user_id, student_id, coordinator_id, coordinator_name, batch_label } = req.body || {};

  if (user_id) {
    try {
      const { error } = await supabase
        .from('order_members')
        .insert([{ order_id: orderId, user_id }]);
      if (error) console.error(error);
    } catch (err) {
      console.error(err);
    }
  }

  const targetSid = String(student_id || '').trim().toUpperCase();
  let notification = null;
  if (targetSid) {
    const coordId = String(coordinator_id || 'COORDINATOR').trim().toUpperCase();
    const coordName = coordinator_name || coordId;
    const batch = batch_label || 'Campus Batch';
    notification = await insertNotificationRecord({
      recipient_student_id: targetSid,
      sender_student_id: coordId,
      type: 'group_invite',
      title: 'Group Order Invite',
      message: `${coordName} (${coordId}) invited you to join the ${batch} group order.`,
      metadata: {
        orderId,
        batchLabel: batch,
        coordinatorId: coordId,
        coordinatorName: coordName,
      },
    });
  }

  res.status(201).json({ order_id: orderId, user_id, student_id: targetSid, notification });
});

app.post('/api/notifications', async (req, res) => {
  const { recipient_student_id, sender_student_id, type, title, message, metadata } = req.body || {};
  if (!recipient_student_id || !message) {
    return res.status(400).json({ error: 'recipient_student_id and message are required' });
  }
  const created = await insertNotificationRecord({
    recipient_student_id,
    sender_student_id,
    type,
    title,
    message,
    metadata,
  });
  res.status(201).json(created);
});

app.get('/api/notifications/:studentId', async (req, res) => {
  const targetSid = String(req.params.studentId || '').trim().toUpperCase();
  try {
    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('recipient_student_id', targetSid)
      .order('created_at', { ascending: false })
      .limit(25);
    if (!error && Array.isArray(data)) {
      const unreadCount = data.filter((n) => !n.is_read).length;
      return res.json({ unreadCount, notifications: data });
    }
  } catch {
    // Fall back to in-memory store
  }

  const list = notificationsFallbackStore.get(targetSid) || [];
  const unreadCount = list.filter((n) => !n.is_read).length;
  res.json({ unreadCount, notifications: list });
});

app.patch('/api/notifications/:id/read', async (req, res) => {
  const { id } = req.params;
  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    if (error) console.error(error);
  } catch (err) {
    console.error(err);
  }

  for (const [sid, list] of notificationsFallbackStore.entries()) {
    const updated = list.map((n) => (String(n.id) === String(id) ? { ...n, is_read: true } : n));
    notificationsFallbackStore.set(sid, updated);
  }

  res.json({ id, is_read: true });
});

app.patch('/api/notifications/:id/accept', async (req, res) => {
  const { id } = req.params;
  const { studentId, orderId } = req.body || {};
  let existingRow = null;

  try {
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('id', id)
      .maybeSingle();
    if (data) existingRow = data;
  } catch {
    // ignore
  }

  if (!existingRow) {
    for (const list of notificationsFallbackStore.values()) {
      const found = list.find((n) => String(n.id) === String(id));
      if (found) {
        existingRow = found;
        break;
      }
    }
  }

  const nextMetadata = {
    ...(existingRow?.metadata || {}),
    status: 'confirmed',
    acceptedAt: new Date().toISOString(),
  };

  try {
    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true, metadata: nextMetadata })
      .eq('id', id);
    if (error) console.error(error);
  } catch (err) {
    console.error(err);
  }

  for (const [sid, list] of notificationsFallbackStore.entries()) {
    const updated = list.map((n) =>
      String(n.id) === String(id) ? { ...n, is_read: true, metadata: nextMetadata } : n
    );
    notificationsFallbackStore.set(sid, updated);
  }

  const targetOrderId = orderId || nextMetadata.orderId;
  const targetStudentId = String(studentId || existingRow?.recipient_student_id || '')
    .trim()
    .toUpperCase();

  if (targetOrderId && targetStudentId) {
    recordMemberConfirmation(targetOrderId, targetStudentId, 'confirmed');
    try {
      const { error } = await supabase
        .from('order_members')
        .update({ approval_status: 'confirmed' })
        .eq('order_id', targetOrderId)
        .eq('user_id', targetStudentId);
      if (error) console.error(error);
    } catch (err) {
      console.error(err);
    }
  }

  res.json({ id, is_read: true, metadata: nextMetadata, status: 'confirmed' });
});

app.get('/api/orders/:orderId/members', async (req, res) => {
  const { orderId } = req.params;
  const statusByStudent = new Map();

  const cachedMap = orderMemberConfirmationsStore.get(orderId);
  if (cachedMap) {
    for (const [sid, st] of cachedMap.entries()) {
      statusByStudent.set(sid, st);
    }
  }

  for (const [sid, list] of notificationsFallbackStore.entries()) {
    for (const n of list) {
      if (n.metadata?.orderId === orderId && n.metadata?.status) {
        statusByStudent.set(sid, n.metadata.status);
      }
    }
  }

  try {
    const { data } = await supabase
      .from('notifications')
      .select('recipient_student_id, metadata')
      .eq('type', 'group_invite')
      .order('created_at', { ascending: false })
      .limit(50);
    if (Array.isArray(data)) {
      for (const row of data) {
        if (row.metadata?.orderId === orderId && row.metadata?.status) {
          const sid = String(row.recipient_student_id || '').trim().toUpperCase();
          if (sid) statusByStudent.set(sid, row.metadata.status);
        }
      }
    }
  } catch {
    // ignore
  }

  const members = Array.from(statusByStudent.entries()).map(([student_id, status]) => ({
    student_id,
    status,
  }));
  res.json({ orderId, members });
});

// --- PAYMENTS ---
app.post('/api/payments', async (req, res) => {
  const { order_id, user_id, amount, status } = req.body;
  const payload = { amount, status: status || 'completed' };
  if (order_id) payload.order_id = order_id;
  if (user_id) payload.user_id = user_id;

  const { data, error } = await supabase
    .from('payments')
    .insert([payload])
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json(data);
});

// --- BREAKFAST SUBSCRIPTIONS ---
app.get('/api/subscriptions/:userId', async (req, res) => {
  const { data, error } = await supabase
    .from('subscriptions')
    .select('*')
    .eq('user_id', req.params.userId)
    .order('created_at', { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

app.post('/api/subscriptions', async (req, res) => {
  const { user_id, plan_type } = req.body;
  if (!user_id || !plan_type) return res.status(400).json({ error: 'user_id and plan_type are required' });

  const startDate = new Date();
  const endDate = new Date(startDate);
  if (plan_type === 'daily') endDate.setDate(endDate.getDate() + 1);
  else if (plan_type === 'weekly') endDate.setDate(endDate.getDate() + 7);
  else if (plan_type === 'monthly') endDate.setDate(endDate.getDate() + 30);

  const { data, error } = await supabase
    .from('subscriptions')
    .insert([{
      user_id,
      plan_type,
      status: 'active',
      start_date: startDate.toISOString().split('T')[0],
      end_date: endDate.toISOString().split('T')[0]
    }])
    .select()
    .single();
  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json(data);
});

// --- SWIGGY MCP INTEGRATION (WITH SUPABASE FALLBACK) ---
app.get('/api/mcp/status', async (req, res) => {
  const status = await getMcpStatus();
  res.json(status);
});

app.get('/api/mcp/menu', async (req, res) => {
  const query = String(req.query.q || '').trim();
  const mcpResult = await searchSwiggyMenu(query);

  if (mcpResult.connected && Array.isArray(mcpResult.items) && mcpResult.items.length > 0) {
    return res.json({
      connected: true,
      source: 'swiggy-mcp',
      query,
      items: mcpResult.items,
    });
  }

  let dbQuery = supabase.from('food_items').select('*');
  if (query) {
    dbQuery = dbQuery.ilike('name', `%${query}%`);
  }
  const { data, error } = await dbQuery;
  if (error) return res.status(500).json({ error: error.message });

  res.json({
    connected: false,
    source: 'supabase-fallback',
    query,
    items: data || [],
    ...(mcpResult.message ? { message: mcpResult.message } : {}),
  });
});

app.get('/api/mcp/addresses', async (req, res) => {
  const result = await get_addresses();
  res.json(result);
});

app.get('/api/mcp/restaurants', async (req, res) => {
  const addressId = String(req.query.addressId || '').trim();
  const query = String(req.query.q || req.query.query || '').trim();
  const result = await search_restaurants({ addressId, query });
  const openRestaurants = (result.restaurants || []).filter(
    (r) => String(r.availabilityStatus || '').toUpperCase() === 'OPEN'
  );
  res.json({ ...result, restaurants: openRestaurants });
});

app.get('/api/mcp/restaurants/:id/menu', async (req, res) => {
  const result = await get_restaurant_menu({ restaurantId: req.params.id });
  res.json(result);
});

app.post('/api/mcp/cart', async (req, res) => {
  const { restaurantId, items } = req.body || {};
  const result = await update_food_cart({ restaurantId, items });
  if (result.error) return res.status(400).json(result);
  res.json(result);
});

app.get('/api/mcp/cart', async (req, res) => {
  const result = await get_food_cart();
  res.json(result);
});

app.get('/api/mcp/coupons', async (req, res) => {
  const cartId = String(req.query.cartId || '').trim();
  const result = await fetch_food_coupons({ cartId });
  res.json(result);
});

app.post('/api/mcp/coupons/apply', async (req, res) => {
  const { couponCode } = req.body || {};
  const result = await apply_food_coupon({ couponCode });
  if (result.error) return res.status(400).json(result);
  res.json(result);
});

app.post('/api/mcp/orders', async (req, res) => {
  const { paymentMethod = 'Cash', confirmed = false } = req.body || {};
  const result = await place_food_order({ paymentMethod, confirmed });
  if (!result.success) return res.status(400).json(result);
  res.status(201).json(result);
});

app.get('/api/mcp/orders/:id/track', async (req, res) => {
  const result = await track_food_order({ orderId: req.params.id });
  if (result.throttled) return res.status(429).json(result);
  res.json(result);
});

// --- SWIGGY MESSPASS FLEX (SUPABASE mess_skips) ---
async function getMessPassSummary(studentId) {
  const sid = String(studentId || '').trim().toUpperCase();
  const { data, error } = await supabase
    .from('mess_skips')
    .select('*')
    .eq('student_id', sid)
    .order('created_at', { ascending: false });
  if (error) throw error;
  const skips = data || [];
  const totalCredit = skips.reduce((sum, r) => sum + Number(r.credit_amount || 0), 0);
  const totalWasteKg = Number(
    skips.reduce((sum, r) => sum + Number(r.waste_saved_kg || 0), 0).toFixed(2)
  );
  return { skips, totalCredit, totalWasteKg };
}

app.get('/api/mess-pass/:studentId', async (req, res) => {
  try {
    const summary = await getMessPassSummary(req.params.studentId);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch mess skips' });
  }
});

app.post('/api/mess-pass/skip', async (req, res) => {
  const { student_id, meal_day, meal_type, credit_amount, waste_saved_kg } = req.body || {};
  const sid = String(student_id || '').trim().toUpperCase();
  const day = String(meal_day || '').trim();
  const meal = String(meal_type || '').trim();

  if (!sid || !day || !meal) {
    return res.status(400).json({ error: 'student_id, meal_day, and meal_type are required' });
  }

  try {
    const { data: existing } = await supabase
      .from('mess_skips')
      .select('*')
      .eq('student_id', sid)
      .eq('meal_day', day)
      .eq('meal_type', meal)
      .maybeSingle();

    if (existing) {
      const summary = await getMessPassSummary(sid);
      return res.status(200).json({ alreadySkipped: true, skip: existing, ...summary });
    }

    const { data: inserted, error: insertErr } = await supabase
      .from('mess_skips')
      .insert([
        {
          student_id: sid,
          meal_day: day,
          meal_type: meal,
          credit_amount: Number(credit_amount ?? 50),
          waste_saved_kg: Number(waste_saved_kg ?? 0.45),
        },
      ])
      .select()
      .single();

    if (insertErr) {
      if (insertErr.code === '23505') {
        const summary = await getMessPassSummary(sid);
        return res.status(200).json({ alreadySkipped: true, ...summary });
      }
      return res.status(400).json({ error: insertErr.message });
    }

    const summary = await getMessPassSummary(sid);
    res.status(201).json({ skip: inserted, ...summary });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to skip mess meal' });
  }
});

app.delete('/api/mess-pass/skip', async (req, res) => {
  const source = req.body && Object.keys(req.body).length > 0 ? req.body : req.query;
  const sid = String(source?.student_id || '').trim().toUpperCase();
  const day = String(source?.meal_day || '').trim();
  const meal = String(source?.meal_type || '').trim();

  if (!sid || !day || !meal) {
    return res.status(400).json({ error: 'student_id, meal_day, and meal_type are required' });
  }

  try {
    const { error } = await supabase
      .from('mess_skips')
      .delete()
      .eq('student_id', sid)
      .eq('meal_day', day)
      .eq('meal_type', meal);

    if (error) return res.status(400).json({ error: error.message });
    const summary = await getMessPassSummary(sid);
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to undo mess skip' });
  }
});

// --- SWIGGY PARENTWALLET (SUPABASE parent_wallets & care_box_orders) ---
async function getOrCreateParentWallet(studentId) {
  const sid = String(studentId || '').trim().toUpperCase();
  const { data: existing, error: fetchErr } = await supabase
    .from('parent_wallets')
    .select('*')
    .eq('student_id', sid)
    .maybeSingle();

  if (fetchErr) throw fetchErr;
  if (existing) return existing;

  const { data: created, error: createErr } = await supabase
    .from('parent_wallets')
    .insert([
      {
        student_id: sid,
        monthly_allowance: 3000,
        remaining_balance: 1285,
        healthy_spent: 1120,
        regular_spent: 640,
        cashback_earned: 45,
      },
    ])
    .select()
    .single();

  if (createErr) throw createErr;
  return created;
}

app.get('/api/parent-wallet/:studentId', async (req, res) => {
  try {
    const sid = String(req.params.studentId || '').trim().toUpperCase();
    const wallet = await getOrCreateParentWallet(sid);
    const { data: careBoxes } = await supabase
      .from('care_box_orders')
      .select('*')
      .eq('student_id', sid)
      .order('created_at', { ascending: false });
    res.json({ wallet, careBoxes: careBoxes || [] });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch parent wallet' });
  }
});

app.post('/api/parent-wallet/care-box', async (req, res) => {
  const { student_id, box_type, price } = req.body || {};
  const sid = String(student_id || '').trim().toUpperCase();
  const boxPrice = Number(price || 0);

  if (!sid || !box_type || boxPrice <= 0) {
    return res.status(400).json({ error: 'student_id, box_type, and positive price are required' });
  }

  try {
    const wallet = await getOrCreateParentWallet(sid);
    const currentRemaining = Number(wallet.remaining_balance || 0);
    if (currentRemaining < boxPrice) {
      return res.status(400).json({ error: 'Insufficient ParentWallet balance' });
    }

    const { data: updatedWallet, error: updErr } = await supabase
      .from('parent_wallets')
      .update({
        remaining_balance: currentRemaining - boxPrice,
        healthy_spent: Number(wallet.healthy_spent || 0) + boxPrice,
      })
      .eq('student_id', sid)
      .select()
      .single();

    if (updErr) return res.status(400).json({ error: updErr.message });

    const { data: order, error: ordErr } = await supabase
      .from('care_box_orders')
      .insert([{ student_id: sid, box_type: String(box_type), price: boxPrice }])
      .select()
      .single();

    if (ordErr) return res.status(400).json({ error: ordErr.message });

    const { data: careBoxes } = await supabase
      .from('care_box_orders')
      .select('*')
      .eq('student_id', sid)
      .order('created_at', { ascending: false });

    res.status(201).json({ wallet: updatedWallet, order, careBoxes: careBoxes || [] });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to order care box' });
  }
});

// --- SWIGGY MESSRESCUE (SUPABASE rescue_bags & rescue_reservations) ---
app.get('/api/mess-rescue/bags', async (req, res) => {
  try {
    const { data, error } = await supabase.from('rescue_bags').select('*');
    if (error) return res.status(500).json({ error: error.message });
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch rescue bags' });
  }
});

app.get('/api/mess-rescue/reservations/:studentId', async (req, res) => {
  try {
    const sid = String(req.params.studentId || '').trim().toUpperCase();
    const { data, error } = await supabase
      .from('rescue_reservations')
      .select('*')
      .eq('student_id', sid)
      .order('created_at', { ascending: false });
    if (error) return res.status(500).json({ error: error.message });
    res.json(data || []);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch reservations' });
  }
});

app.post('/api/mess-rescue/reserve', async (req, res) => {
  const { student_id, bag_id, drop_point } = req.body || {};
  const sid = String(student_id || '').trim().toUpperCase();

  if (!sid || !bag_id || !drop_point) {
    return res.status(400).json({ error: 'student_id, bag_id, and drop_point are required' });
  }

  try {
    const { data: bag, error: bagErr } = await supabase
      .from('rescue_bags')
      .select('*')
      .eq('id', bag_id)
      .single();

    if (bagErr || !bag) {
      return res.status(404).json({ error: 'Rescue bag not found' });
    }
    if (Number(bag.remaining_count || 0) <= 0) {
      return res.status(400).json({ error: 'This rescue bag is sold out tonight' });
    }

    const { data: updatedBag, error: decErr } = await supabase
      .from('rescue_bags')
      .update({ remaining_count: Number(bag.remaining_count) - 1 })
      .eq('id', bag_id)
      .gt('remaining_count', 0)
      .select()
      .single();

    if (decErr || !updatedBag) {
      return res.status(400).json({ error: decErr?.message || 'Could not reserve rescue bag' });
    }

    const confirmationCode = `RES-${Math.floor(1000 + Math.random() * 9000)}`;
    const { data: reservation, error: resErr } = await supabase
      .from('rescue_reservations')
      .insert([
        {
          student_id: sid,
          bag_id,
          bag_title: bag.title || bag.name || 'Rescue Grab Bag',
          drop_point: String(drop_point),
          price: Number(bag.rescue_price ?? bag.discounted_price ?? bag.price ?? 99),
          reservation_code: confirmationCode,
        },
      ])
      .select()
      .single();

    if (resErr) return res.status(400).json({ error: resErr.message });

    res.status(201).json({ bag: updatedBag, reservation, confirmationCode });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to reserve rescue bag' });
  }
});

// --- SWIGGY FRESHERSGUIDE (SUPABASE senior_rewards) ---
async function getSeniorRewardsTotal() {
  const { data, error } = await supabase.from('senior_rewards').select('reward_amount');
  if (error) throw error;
  const rows = data || [];
  const totalRewards = rows.reduce((sum, r) => sum + Number(r.reward_amount || 0), 0);
  return { totalRewards, count: rows.length };
}

app.get('/api/freshers-guide/rewards', async (req, res) => {
  try {
    const summary = await getSeniorRewardsTotal();
    res.json(summary);
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to fetch senior rewards' });
  }
});

app.post('/api/freshers-guide/order', async (req, res) => {
  const { playlist_id, curator_name, item_name, ordered_by_student_id } = req.body || {};
  const sid = String(ordered_by_student_id || '').trim().toUpperCase();

  if (!playlist_id || !curator_name || !item_name || !sid) {
    return res.status(400).json({
      error: 'playlist_id, curator_name, item_name, and ordered_by_student_id are required',
    });
  }

  try {
    const { data: reward, error: insErr } = await supabase
      .from('senior_rewards')
      .insert([
        {
          playlist_id: String(playlist_id),
          curator_name: String(curator_name),
          item_name: String(item_name),
          ordered_by_student_id: sid,
          reward_amount: 10,
        },
      ])
      .select()
      .single();

    if (insErr) return res.status(400).json({ error: insErr.message });
    const summary = await getSeniorRewardsTotal();
    res.status(201).json({ reward, ...summary });
  } catch (err) {
    res.status(500).json({ error: err.message || 'Failed to record playlist order reward' });
  }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server running on http://localhost:' + PORT));
