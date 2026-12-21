import { useEffect, useState } from 'react';
import './App.css';

const API_BASE = 'http://localhost:5000/api';
const MERCHANT_UPI_ID = 'arulperiyannagounder-1@oksbi'; // Replace with your UPI ID for live demo

const BREAKFAST_PLANS = [
  { id: 'daily', name: 'Daily Breakfast', price: 60, duration: '1 Day', desc: 'Masala Dosa / Idli + Coffee delivered at 8:00 AM' },
  { id: 'weekly', name: 'Weekly Saver', price: 350, duration: '7 Days', desc: 'Save ₹70! Fresh morning breakfast all week' },
  { id: 'monthly', name: 'Monthly Campus Pass', price: 1300, duration: '30 Days', desc: 'Best value! Priority 8:00 AM hostel delivery' },
];

const ORDER_STEPS = [
  { key: 'preparing', label: 'Breakfast Preparation' },
  { key: 'out_for_delivery', label: 'Delivery / Pickup' },
  { key: 'completed', label: 'Order Completed' },
];

function getStepIndex(status) {
  if (status === 'completed') return 2;
  if (status === 'out_for_delivery') return 1;
  return 0; // 'preparing' or 'confirmed'
}

function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('campus_craving_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [activeTab, setActiveTab] = useState('menu');
  const [isSignup, setIsSignup] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [form, setForm] = useState({ full_name: '', email: '', student_id: '', phone: '' });

  const [foodItems, setFoodItems] = useState([]);
  const [menuLoading, setMenuLoading] = useState(true);
  const [menuError, setMenuError] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Group Order + Per-Member Cart
  const [isGroupOrder, setIsGroupOrder] = useState(false);
  const [friendIdInput, setFriendIdInput] = useState('');
  const [groupMembers, setGroupMembers] = useState([]);
  const [activeMemberId, setActiveMemberId] = useState('');
  const [cart, setCart] = useState([]);
  const [groupError, setGroupError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);

  // Subscription states
  const [subscriptions, setSubscriptions] = useState([]);
  const [subMessage, setSubMessage] = useState('');

  // Orders Tracking states
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Payment Modal states
  const [paymentModal, setPaymentModal] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('upi');
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState('');

  useEffect(() => {
    if (user && !activeMemberId) setActiveMemberId(user.id);
  }, [user, activeMemberId]);

  useEffect(() => {
    fetch(`${API_BASE}/food-items`)
      .then((res) => { if (!res.ok) throw new Error('Failed to fetch menu'); return res.json(); })
      .then((data) => { setFoodItems(data); setMenuLoading(false); })
      .catch((err) => { setMenuError(err.message); setMenuLoading(false); });
  }, []);

  useEffect(() => {
    if (user && activeTab === 'subscriptions') {
      fetch(`${API_BASE}/subscriptions/${user.id}`)
        .then((res) => res.json())
        .then((data) => { if (Array.isArray(data)) setSubscriptions(data); })
        .catch(() => {});
    }
    if (user && activeTab === 'orders') {
      setOrdersLoading(true);
      fetch(`${API_BASE}/orders/user/${user.id}`)
        .then((res) => res.json())
        .then((data) => { if (Array.isArray(data)) setOrders(data); setOrdersLoading(false); })
        .catch(() => setOrdersLoading(false));
    }
  }, [user, activeTab]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!form.student_id.trim()) return setAuthError('Please enter your Student ID.');
    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/users/${encodeURIComponent(form.student_id.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Student not found. Please sign up first.');
      setUser(data); setActiveMemberId(data.id);
      localStorage.setItem('campus_craving_user', JSON.stringify(data));
    } catch (err) { setAuthError(err.message); } finally { setAuthLoading(false); }
  };

  const handleSignup = async (e) => {
    e.preventDefault();
    setAuthError('');
    if (!form.full_name.trim() || !form.email.trim() || !form.student_id.trim()) return setAuthError('Full Name, Email, and Student ID are required.');
    setAuthLoading(true);
    try {
      const res = await fetch(`${API_BASE}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: form.full_name.trim(), email: form.email.trim(), student_id: form.student_id.trim(), phone: form.phone.trim() || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Signup failed.');
      setUser(data); setActiveMemberId(data.id);
      localStorage.setItem('campus_craving_user', JSON.stringify(data));
    } catch (err) { setAuthError(err.message); } finally { setAuthLoading(false); }
  };

  const handleLogout = () => {
    setUser(null); setCart([]); setGroupMembers([]); setOrderSuccess(null); setSubscriptions([]); setOrders([]); setActiveMemberId(''); setPaymentModal(null);
    localStorage.removeItem('campus_craving_user');
    setForm({ full_name: '', email: '', student_id: '', phone: '' });
  };

  const allMembers = user ? [user, ...groupMembers] : [];
  const currentMember = allMembers.find((m) => m.id === (isGroupOrder ? activeMemberId : user?.id)) || user;

  const addToCart = (item) => {
    if (!currentMember) return;
    setOrderSuccess(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id && c.memberId === currentMember.id);
      if (existing) return prev.map((c) => c.id === item.id && c.memberId === currentMember.id ? { ...c, quantity: c.quantity + 1 } : c);
      return [...prev, { ...item, quantity: 1, memberId: currentMember.id, memberName: currentMember.full_name, studentId: currentMember.student_id }];
    });
  };

  const updateQty = (itemId, memberId, delta) => {
    setCart((prev) => prev.map((c) => (c.id === itemId && c.memberId === memberId ? { ...c, quantity: c.quantity + delta } : c)).filter((c) => c.quantity > 0));
  };

  const getItemQtyForActiveMember = (itemId) => (!currentMember ? 0 : cart.find((c) => c.id === itemId && c.memberId === currentMember.id)?.quantity || 0);
  const totalItems = cart.reduce((sum, c) => sum + c.quantity, 0);
  const totalAmount = cart.reduce((sum, c) => sum + Number(c.price) * c.quantity, 0);

  const handleAddFriend = async () => {
    setGroupError('');
    const sid = friendIdInput.trim();
    if (!sid) return setGroupError('Enter a friend Student ID.');
    if (sid.toLowerCase() === user.student_id.toLowerCase()) return setGroupError('You are already the organizer.');
    if (groupMembers.some((m) => m.student_id.toLowerCase() === sid.toLowerCase())) return setGroupError('Friend already added.');
    try {
      const res = await fetch(`${API_BASE}/users/${encodeURIComponent(sid)}`);
      const data = await res.json();
      if (!res.ok) throw new Error('Student ID not found. Ask them to sign up first!');
      setGroupMembers((prev) => [...prev, data]);
      setActiveMemberId(data.id);
      setFriendIdInput('');
    } catch (err) { setGroupError(err.message); }
  };

  const removeFriend = (id) => {
    setGroupMembers((prev) => prev.filter((m) => m.id !== id));
    setCart((prev) => prev.filter((c) => c.memberId !== id));
    if (activeMemberId === id) setActiveMemberId(user.id);
  };

  const openOrderPayment = () => {
    if (cart.length === 0) return;
    setPaymentError('');
    setPaymentModal({
      type: 'order',
      title: isGroupOrder && groupMembers.length > 0 ? `Organizer Payment (${allMembers.length} students)` : 'Individual Order Checkout',
      amount: totalAmount,
    });
  };

  const openSubPayment = (plan) => {
    setPaymentError(''); setSubMessage('');
    setPaymentModal({ type: 'subscription', title: `${plan.name} (${plan.duration})`, amount: plan.price, planId: plan.id });
  };

  const handleConfirmPayment = async () => {
    setProcessingPayment(true); setPaymentError('');
    try {
      if (paymentModal.type === 'order') {
        const res = await fetch(`${API_BASE}/orders/full`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            created_by: user.id,
            is_group_order: isGroupOrder && groupMembers.length > 0,
            member_ids: isGroupOrder ? groupMembers.map((m) => m.id) : [],
            total_amount: totalAmount,
            items: cart.map((c) => ({ food_item_id: c.id, user_id: c.memberId, quantity: c.quantity, unit_price: Number(c.price) })),
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to place order');

        await fetch(`${API_BASE}/payments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ order_id: data.order.id, user_id: user.id, amount: totalAmount, status: 'completed' }),
        }).catch(() => {});

        setOrderSuccess({
          orderId: data.order.id, total: totalAmount, people: isGroupOrder ? allMembers.length : 1,
          isGroup: isGroupOrder && groupMembers.length > 0, method: paymentMethod.toUpperCase(),
        });
        setCart([]); setGroupMembers([]); setIsGroupOrder(false); setActiveMemberId(user.id);
      } else {
        const res = await fetch(`${API_BASE}/subscriptions`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: user.id, plan_type: paymentModal.planId }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to activate subscription');

        await fetch(`${API_BASE}/payments`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ user_id: user.id, amount: paymentModal.amount, status: 'completed' }),
        }).catch(() => {});

        setSubscriptions((prev) => [data, ...prev]);
        setSubMessage(`✓ ${paymentModal.planId.toUpperCase()} Breakfast Pass activated! Paid ₹${paymentModal.amount} via ${paymentMethod.toUpperCase()}.`);
      }
      setPaymentModal(null);
    } catch (err) { setPaymentError(err.message); } finally { setProcessingPayment(false); }
  };

  const handleAdvanceStatus = async (order) => {
    const idx = getStepIndex(order.status);
    if (idx >= ORDER_STEPS.length - 1) return;
    const nextStatus = ORDER_STEPS[idx + 1].key;
    try {
      const res = await fetch(`${API_BASE}/orders/${order.id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) return;
      const updated = await res.json();
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: updated.status } : o)));
    } catch {}
  };

  const categories = ['All', ...new Set(foodItems.map((item) => item.category).filter(Boolean))];
  const filteredItems = foodItems.filter((item) => {
    const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
    const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) || (item.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: '8px', border: '1px solid #3f3f46', background: '#18181b', color: '#fff', boxSizing: 'border-box', fontSize: '14px' };

  const upiUri = paymentModal
    ? `upi://pay?pa=${MERCHANT_UPI_ID}&pn=Campus%20Craving&am=${Number(paymentModal.amount).toFixed(2)}&cu=INR&tn=${encodeURIComponent(paymentModal.title)}`
    : '';
  const qrUrl = upiUri
    ? `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiUri)}`
    : '';

  if (!user) {
    return (
      <div style={{ maxWidth: '400px', margin: '60px auto', padding: '24px', border: '1px solid #27272a', borderRadius: '12px', background: '#18181b', color: '#fff', fontFamily: 'sans-serif' }}>
        <h2 style={{ marginTop: 0, textAlign: 'center' }}>Campus Craving</h2>
        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
          <button type="button" onClick={() => { setIsSignup(false); setAuthError(''); }} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: !isSignup ? '#fc8019' : '#27272a', color: '#fff', cursor: 'pointer', fontWeight: 'bold' }}>Login</button>
          <button type="button" onClick={() => { setIsSignup(true); setAuthError(''); }} style={{ flex: 1, padding: '8px', borderRadius: '6px', border: '1px solid #3f3f46', background: isSignup ? '#fc8019' : '#27272a', color: '#fff', cursor: 'pointer', fontWeight: 'bold' }}>Signup</button>
        </div>
        <form onSubmit={isSignup ? handleSignup : handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {isSignup && (
            <>
              <input name="full_name" placeholder="Full Name" value={form.full_name} onChange={handleChange} style={inputStyle} />
              <input name="email" type="email" placeholder="College Email" value={form.email} onChange={handleChange} style={inputStyle} />
            </>
          )}
          <input name="student_id" placeholder="Student ID (e.g. 24AD110)" value={form.student_id} onChange={handleChange} style={inputStyle} />
          {isSignup && <input name="phone" placeholder="Phone (Optional)" value={form.phone} onChange={handleChange} style={inputStyle} />}
          {authError && <p style={{ color: '#f87171', fontSize: '13px', margin: 0 }}>{authError}</p>}
          <button type="submit" disabled={authLoading} style={{ padding: '10px', borderRadius: '6px', border: 'none', background: '#fc8019', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>{authLoading ? 'Please wait...' : isSignup ? 'Create Account' : 'Verify & Login'}</button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '960px', margin: '0 auto', padding: '24px', fontFamily: 'sans-serif', color: '#f4f4f5' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', borderBottom: '1px solid #27272a', paddingBottom: '16px', marginBottom: '20px' }}>
        <div style={{ textAlign: 'left' }}>
          <h1 style={{ margin: 0, fontSize: '28px', color: '#fff' }}>Campus Craving</h1>
          <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#a1a1aa' }}>{user.full_name} ({user.student_id}) <span style={{ color: '#4ade80', fontWeight: 'bold' }}>✓ Verified</span></p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ padding: '8px 12px', borderRadius: '8px', background: '#27272a', fontSize: '14px', fontWeight: 'bold' }}>Cart: {totalItems} items (₹{totalAmount})</span>
          <button onClick={handleLogout} style={{ padding: '8px 14px', borderRadius: '8px', border: '1px solid #52525b', background: '#27272a', color: '#fff', cursor: 'pointer' }}>Logout</button>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '20px' }}>
        <button onClick={() => setActiveTab('menu')} style={{ padding: '10px 18px', borderRadius: '8px', border: '1px solid #3f3f46', background: activeTab === 'menu' ? '#fc8019' : '#18181b', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Food Menu</button>
        <button onClick={() => setActiveTab('subscriptions')} style={{ padding: '10px 18px', borderRadius: '8px', border: '1px solid #3f3f46', background: activeTab === 'subscriptions' ? '#fc8019' : '#18181b', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Breakfast Subscriptions</button>
        <button onClick={() => setActiveTab('orders')} style={{ padding: '10px 18px', borderRadius: '8px', border: '1px solid #3f3f46', background: activeTab === 'orders' ? '#fc8019' : '#18181b', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>My Orders</button>
      </div>

      {activeTab === 'menu' && (
        <>
          {orderSuccess && (
            <div style={{ marginBottom: '20px', padding: '16px', borderRadius: '10px', background: '#14532d', border: '1px solid #22c55e', textAlign: 'left', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
              <div>
                <h3 style={{ margin: '0 0 6px', color: '#bbf7d0' }}>✓ Order Confirmed & Paid!</h3>
                <p style={{ margin: 0, fontSize: '14px', color: '#dcfce7' }}>Order ID: <strong>{orderSuccess.orderId}</strong> | Paid: <strong>₹{orderSuccess.total}</strong> ({orderSuccess.method})</p>
              </div>
              <button onClick={() => setActiveTab('orders')} style={{ padding: '8px 14px', borderRadius: '8px', border: 'none', background: '#22c55e', color: '#052e16', fontWeight: 'bold', cursor: 'pointer' }}>Track Order →</button>
            </div>
          )}

          <div style={{ marginBottom: '20px', padding: '16px', borderRadius: '10px', background: '#18181b', border: '1px solid #3f3f46', textAlign: 'left' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '15px' }}>
              <input type="checkbox" checked={isGroupOrder} onChange={(e) => { setIsGroupOrder(e.target.checked); if (!e.target.checked) setActiveMemberId(user.id); }} />
              Create Group Order (Select Meals per Student ID)
            </label>
            {isGroupOrder && (
              <div style={{ marginTop: '12px' }}>
                <div style={{ display: 'flex', gap: '8px', maxWidth: '420px' }}>
                  <input placeholder="Add Friend Student ID (e.g. 24AD111)" value={friendIdInput} onChange={(e) => setFriendIdInput(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
                  <button type="button" onClick={handleAddFriend} style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', background: '#3b82f6', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Add</button>
                </div>
                {groupError && <p style={{ color: '#f87171', fontSize: '13px', margin: '8px 0 0' }}>{groupError}</p>}
                <p style={{ fontSize: '13px', color: '#a1a1aa', margin: '12px 0 6px' }}>Select a member below to add meals for them:</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                  {allMembers.map((m) => {
                    const isSelected = activeMemberId === m.id;
                    const memberTotal = cart.filter((c) => c.memberId === m.id).reduce((s, c) => s + Number(c.price) * c.quantity, 0);
                    return (
                      <div key={m.id} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <button type="button" onClick={() => setActiveMemberId(m.id)} style={{ padding: '7px 12px', borderRadius: '18px', border: isSelected ? '2px solid #fc8019' : '1px solid #3f3f46', background: isSelected ? '#431407' : '#27272a', color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: isSelected ? 'bold' : 'normal' }}>
                          {m.full_name} ({m.student_id}) {memberTotal > 0 ? `• ₹${memberTotal}` : ''}
                        </button>
                        {m.id !== user.id && <button type="button" onClick={() => removeFriend(m.id)} style={{ background: 'none', border: 'none', color: '#f87171', cursor: 'pointer', fontWeight: 'bold', fontSize: '16px' }}>×</button>}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px', marginBottom: '20px' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {categories.map((cat) => (
                <button key={cat} onClick={() => setSelectedCategory(cat)} style={{ padding: '7px 14px', borderRadius: '20px', border: '1px solid #3f3f46', background: selectedCategory === cat ? '#fc8019' : '#27272a', color: '#fff', cursor: 'pointer', fontSize: '13px', fontWeight: selectedCategory === cat ? 'bold' : 'normal' }}>{cat}</button>
              ))}
            </div>
            <input type="text" placeholder="Search food..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={{ ...inputStyle, maxWidth: '240px' }} />
          </div>

          <h2 style={{ textAlign: 'left', marginBottom: '6px' }}>Today&apos;s Menu</h2>
          {isGroupOrder && currentMember && (
            <p style={{ textAlign: 'left', fontSize: '13px', color: '#fb923c', margin: '0 0 16px' }}>Adding items for: <strong>{currentMember.full_name} ({currentMember.student_id})</strong></p>
          )}
          {menuLoading && <p>Loading menu...</p>}
          {menuError && <p style={{ color: '#f87171' }}>Error: {menuError}</p>}

          {!menuLoading && !menuError && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '16px' }}>
              {filteredItems.map((item) => {
                const qty = getItemQtyForActiveMember(item.id);
                return (
                  <div key={item.id} style={{ border: '1px solid #27272a', borderRadius: '10px', padding: '16px', background: '#18181b', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', textAlign: 'left' }}>
                    <div>
                      <span style={{ fontSize: '12px', color: '#a1a1aa', textTransform: 'uppercase' }}>{item.category}</span>
                      <h3 style={{ margin: '6px 0', color: '#fff' }}>{item.name}</h3>
                      <p style={{ fontSize: '13px', color: '#a1a1aa', margin: '0 0 12px' }}>{item.description}</p>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                      <span style={{ fontWeight: 'bold', fontSize: '18px', color: '#fff' }}>₹{item.price}</span>
                      {qty === 0 ? (
                        <button onClick={() => addToCart(item)} style={{ padding: '6px 14px', borderRadius: '6px', border: 'none', background: '#fc8019', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>+ Add</button>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <button onClick={() => updateQty(item.id, currentMember.id, -1)} style={{ padding: '4px 10px', borderRadius: '6px', border: '1px solid #52525b', background: '#27272a', color: '#fff', cursor: 'pointer', fontWeight: 'bold' }}>-</button>
                          <span style={{ fontWeight: 'bold' }}>{qty}</span>
                          <button onClick={() => updateQty(item.id, currentMember.id, 1)} style={{ padding: '4px 10px', borderRadius: '6px', border: 'none', background: '#fc8019', color: '#fff', cursor: 'pointer', fontWeight: 'bold' }}>+</button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {cart.length > 0 && (
            <div style={{ marginTop: '32px', padding: '20px', border: '1px solid #3f3f46', borderRadius: '12px', background: '#18181b', textAlign: 'left' }}>
              <h3 style={{ marginTop: 0 }}>Review Order ({totalItems} items)</h3>
              {allMembers.map((m) => {
                const mItems = cart.filter((c) => c.memberId === m.id);
                if (mItems.length === 0) return null;
                const mTotal = mItems.reduce((s, c) => s + Number(c.price) * c.quantity, 0);
                return (
                  <div key={m.id} style={{ marginBottom: '12px', padding: '12px', borderRadius: '8px', background: '#27272a' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '14px', marginBottom: '6px', color: '#fb923c' }}>
                      <span>{m.full_name} ({m.student_id})</span>
                      <span>Subtotal: ₹{mTotal}</span>
                    </div>
                    {mItems.map((c) => (
                      <div key={`${c.id}-${c.memberId}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', padding: '3px 0' }}>
                        <span>{c.name} × {c.quantity}</span>
                        <span>₹{Number(c.price) * c.quantity}</span>
                      </div>
                    ))}
                  </div>
                );
              })}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ fontWeight: 'bold', fontSize: '20px' }}>Total: ₹{totalAmount}</div>
                <button onClick={openOrderPayment} style={{ padding: '10px 22px', borderRadius: '8px', border: 'none', background: '#fc8019', color: '#fff', fontSize: '15px', fontWeight: 'bold', cursor: 'pointer' }}>Proceed to Payment →</button>
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'subscriptions' && (
        <div style={{ textAlign: 'left' }}>
          <h2 style={{ marginBottom: '12px' }}>Breakfast Subscription Plans</h2>
          <p style={{ color: '#a1a1aa', fontSize: '14px', marginBottom: '20px' }}>Skip the morning rush! Get hot breakfast delivered straight to your hostel/campus.</p>
          {subMessage && <div style={{ marginBottom: '16px', padding: '12px 16px', borderRadius: '8px', background: subMessage.startsWith('Error') ? '#7f1d1d' : '#14532d', color: '#fff', fontSize: '14px' }}>{subMessage}</div>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '16px', marginBottom: '32px' }}>
            {BREAKFAST_PLANS.map((plan) => (
              <div key={plan.id} style={{ border: '1px solid #3f3f46', borderRadius: '12px', padding: '20px', background: '#18181b', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <span style={{ fontSize: '12px', color: '#fc8019', fontWeight: 'bold', textTransform: 'uppercase' }}>{plan.duration}</span>
                  <h3 style={{ margin: '8px 0 6px', color: '#fff' }}>{plan.name}</h3>
                  <p style={{ fontSize: '13px', color: '#a1a1aa', margin: '0 0 16px' }}>{plan.desc}</p>
                </div>
                <div>
                  <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '12px' }}>₹{plan.price}</div>
                  <button onClick={() => openSubPayment(plan)} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: 'none', background: '#fc8019', color: '#fff', fontWeight: 'bold', cursor: 'pointer' }}>Subscribe &amp; Pay</button>
                </div>
              </div>
            ))}
          </div>
          <h3>Your Active Subscriptions</h3>
          {subscriptions.length === 0 ? <p style={{ color: '#a1a1aa', fontSize: '14px' }}>No active breakfast passes yet.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {subscriptions.map((sub) => (
                <div key={sub.id} style={{ padding: '14px 16px', borderRadius: '8px', border: '1px solid #27272a', background: '#18181b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ textTransform: 'uppercase' }}>{sub.plan_type} Plan</strong>
                    <div style={{ fontSize: '13px', color: '#a1a1aa', marginTop: '2px' }}>{sub.start_date} → {sub.end_date}</div>
                  </div>
                  <span style={{ padding: '4px 10px', borderRadius: '12px', background: '#14532d', color: '#4ade80', fontSize: '12px', fontWeight: 'bold', textTransform: 'uppercase' }}>{sub.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <div style={{ textAlign: 'left' }}>
          <h2 style={{ marginBottom: '12px' }}>My Orders &amp; Live Tracking</h2>
          {ordersLoading ? <p>Loading orders...</p> : orders.length === 0 ? <p style={{ color: '#a1a1aa' }}>No orders placed yet.</p> : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {orders.map((order) => {
                const currentStep = getStepIndex(order.status);
                return (
                  <div key={order.id} style={{ border: '1px solid #3f3f46', borderRadius: '12px', padding: '18px', background: '#18181b' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
                      <div>
                        <strong style={{ fontSize: '15px' }}>Order #{order.id.slice(0, 8)}</strong>
                        <span style={{ marginLeft: '8px', fontSize: '12px', color: '#a1a1aa' }}>
                          {order.is_group_order ? 'Group Order' : 'Individual Order'} • ₹{order.total_amount}
                        </span>
                      </div>
                      {currentStep < ORDER_STEPS.length - 1 && (
                        <button onClick={() => handleAdvanceStatus(order)} style={{ padding: '6px 12px', borderRadius: '6px', border: 'none', background: '#3b82f6', color: '#fff', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer' }}>
                          Advance Status →
                        </button>
                      )}
                    </div>

                    {/* 3-Step Workflow Progress Bar */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '12px' }}>
                      {ORDER_STEPS.map((step, idx) => {
                        const done = idx <= currentStep;
                        return (
                          <div key={step.key} style={{ padding: '10px', borderRadius: '8px', background: done ? '#14532d' : '#27272a', border: done ? '1px solid #22c55e' : '1px solid #3f3f46', textAlign: 'center' }}>
                            <div style={{ fontSize: '12px', fontWeight: 'bold', color: done ? '#4ade80' : '#a1a1aa' }}>
                              {done ? '✓ ' : `${idx + 1}. `}{step.label}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Payment Modal with Dynamic Scannable UPI QR Code */}
      {paymentModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '16px' }}>
          <div style={{ width: '100%', maxWidth: '420px', background: '#18181b', border: '1px solid #3f3f46', borderRadius: '14px', padding: '24px', textAlign: 'left', color: '#fff' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h3 style={{ margin: 0 }}>Secure Payment</h3>
              <button onClick={() => setPaymentModal(null)} style={{ background: 'none', border: 'none', color: '#a1a1aa', fontSize: '20px', cursor: 'pointer' }}>×</button>
            </div>
            <p style={{ margin: '0 0 12px', fontSize: '14px', color: '#a1a1aa' }}>{paymentModal.title}</p>
            <div style={{ padding: '12px', borderRadius: '8px', background: '#27272a', marginBottom: '14px', display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', fontSize: '18px' }}>
              <span>Amount Payable</span>
              <span style={{ color: '#4ade80' }}>₹{paymentModal.amount}</span>
            </div>

            <div style={{ display: 'flex', gap: '8px', marginBottom: '14px' }}>
              {['upi', 'card', 'cash'].map((method) => (
                <button key={method} type="button" onClick={() => { setPaymentMethod(method); setPaymentError(''); }} style={{ flex: 1, padding: '8px', borderRadius: '8px', border: paymentMethod === method ? '2px solid #fc8019' : '1px solid #3f3f46', background: paymentMethod === method ? '#431407' : '#27272a', color: '#fff', fontWeight: 'bold', cursor: 'pointer', textTransform: 'uppercase', fontSize: '12px' }}>
                  {method === 'cash' ? 'Pay at Pickup' : method}
                </button>
              ))}
            </div>

            {paymentMethod === 'upi' && (
              <div style={{ textAlign: 'center', marginBottom: '14px' }}>
                <div style={{ display: 'inline-block', padding: '12px', background: '#fff', borderRadius: '10px', marginBottom: '8px' }}>
                  <img src={qrUrl} alt="UPI QR Code" width="180" height="180" style={{ display: 'block' }} />
                </div>
                <div style={{ fontSize: '12px', color: '#a1a1aa' }}>UPI ID: <strong style={{ color: '#fff' }}>{MERCHANT_UPI_ID}</strong></div>
                <div style={{ fontSize: '12px', color: '#4ade80', marginTop: '2px' }}>Scan with GPay, PhonePe, or Paytm — ₹{paymentModal.amount} auto-fills</div>
              </div>
            )}
            {paymentMethod === 'card' && <p style={{ fontSize: '13px', color: '#a1a1aa', margin: '0 0 12px' }}>Demo Card Mode: Click Pay Now to simulate card authorization.</p>}
            {paymentMethod === 'cash' && <p style={{ fontSize: '13px', color: '#a1a1aa', margin: '0 0 12px' }}>Pay ₹{paymentModal.amount} when you collect your order at the campus counter.</p>}

            {paymentError && <p style={{ color: '#f87171', fontSize: '13px', margin: '0 0 10px' }}>{paymentError}</p>}

            <button onClick={handleConfirmPayment} disabled={processingPayment} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: 'none', background: '#22c55e', color: '#052e16', fontSize: '15px', fontWeight: 'bold', cursor: processingPayment ? 'not-allowed' : 'pointer' }}>
              {processingPayment ? 'Processing Payment...' : `Pay ₹${paymentModal.amount} Now`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

