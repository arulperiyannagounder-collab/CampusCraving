import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  ActiveSubscription,
  AppNotification,
  CombinedOrderSummary,
  DeliveryPartnerRecord,
  FoodPreference,
  GroupInviteRecord,
  GroupMemberInviteNotification,
  IndividualCartItem,
  IndividualOrder,
  MenuItem,
  ParentOrder,
  RecipientDraft,
  SplitGroupOrderRequest,
  SplitMemberApproval,
  StudentRecord,
  SubscriptionPlan,
  UserRole,
} from '../types/campus';
import { CAMPUS_BATCHES } from '../data/batches';
import { INITIAL_NOTIFICATIONS, SPECIAL_OFFERS } from '../data/subscriptions';
import {
  calculateCombinedOrderSummary,
  confirmHostelBatchDelivery,
  createParentOrder,
  normalizeStudentId,
  simulateCoordinatorPayment,
  validateStudentForRecipient,
  verifyAndConfirmPickup,
} from '../services/orderEngine';
import {
  AUTH_ERRORS,
  createStudentInBackend,
  linkStudentMetadataInSupabase,
  lookupStudentByEmailBackend,
  lookupStudentByIdBackend,
  mapBackendUserToStudent,
  signInWithGoogleOAuth,
  signInWithSupabase,
  signOutSupabase,
  signUpWithSupabase,
} from '../services/authService';
import {
  acceptNotificationInApi,
  addMemberToGroupOrderInApi,
  BackendNotificationRow,
  BackendOrderRow,
  createFullOrderInApi,
  createNotificationInApi,
  createPaymentInApi,
  createSplitRequestInApi,
  createSubscriptionInApi,
  fetchAllOrdersFromApi,
  fetchFoodItemsFromApi,
  fetchNotificationsFromApi,
  fetchOrderMemberStatusesFromApi,
  fetchPendingSplitRequestsInApi,
  fetchSplitRequestByIdInApi,
  fetchSubscriptionsFromApi,
  fetchUserOrdersFromApi,
  markNotificationReadInApi,
  respondToSplitRequestInApi,
  updateOrderMemberApprovalInApi,
  updateOrderStatusInApi,
} from '../services/apiService';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';

// In-memory only for temporary dev testing; NEVER persisted to localStorage.
const devSessionSecrets = new Map<string, string>();

function sanitizeStudent(student: StudentRecord): StudentRecord {
  const { password: _ignored, ...safe } = student;
  return safe;
}

const STORAGE_KEYS = {
  USER: 'swiggy_campus_auth_user',
  ROLE: 'swiggy_campus_auth_role',
  DELIVERY_PARTNER: 'swiggy_campus_delivery_partner',
  INTRO_SEEN: 'swiggy_campus_intro_seen',
  STUDENTS: 'swiggy_campus_students_db',
  CART: 'swiggy_campus_individual_cart',
  GROUP_DRAFTS: 'swiggy_campus_group_drafts',
  GROUP_ORDERS: 'swiggy_campus_group_orders',
  INDIVIDUAL_ORDERS: 'swiggy_campus_individual_orders',
  SUBSCRIPTION: 'swiggy_campus_subscription',
  SPLIT_REQUESTS: 'swiggy_campus_split_requests',
  WALLET_BALANCES: 'swiggy_campus_wallet_balances',
  GROUP_INVITES: 'swiggy_campus_group_invites',
  MEMBER_INVITES: 'swiggy_campus_member_invites',
  NOTIFICATIONS: 'swiggy_campus_notifications',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface RegisterPayload {
  name: string;
  studentId: string;
  email: string;
  phone: string;
  college: string;
  department?: string;
  year?: string;
  hostelBlock: string;
  roomNumber: string;
  password: string;
  foodPreference?: FoodPreference;
}

export type ExperienceState =
  | 'INTRO_ANIMATION'
  | 'LOGIN_PAGE'
  | 'AUTHENTICATING'
  | 'LOGIN_SUCCESS_ANIMATION'
  | 'HOME_PAGE';

export interface ToastState {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

export interface PendingGoogleUser {
  email: string;
  fullName: string;
}

export interface CompleteGooglePayload {
  fullName: string;
  email: string;
  studentId: string;
  phone: string;
  foodPreference?: FoodPreference;
}

export interface DeliveryRegisterPayload {
  name: string;
  partnerId: string;
  email: string;
  phone: string;
  password: string;
  vehicleType?: string;
}

interface AppContextValue {
  students: StudentRecord[];
  currentUser: StudentRecord | null;
  userRole: UserRole;
  deliveryPartner: DeliveryPartnerRecord | null;
  isAuthenticated: boolean;
  pendingGoogleUser: PendingGoogleUser | null;
  experienceState: ExperienceState;
  completeIntro: () => void;
  replayIntro: () => void;
  completeLoginAnimation: () => void;
  login: (
    identifier: string,
    password: string,
    remember?: boolean,
    profileUpdates?: Partial<StudentRecord>
  ) => Promise<{ ok: boolean; message: string }>;
  loginAsDeliveryPartner: (
    identifier: string,
    password: string,
    collegeName?: string
  ) => Promise<{ ok: boolean; message: string }>;
  loginWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  handleGoogleAuthCallback: () => Promise<{ status: 'AUTHENTICATED' | 'NEEDS_REGISTRATION' | 'ERROR'; message?: string }>;
  completeGoogleRegistration: (payload: CompleteGooglePayload) => Promise<{ ok: boolean; message: string }>;
  cancelPendingGoogleAuth: () => Promise<void>;
  verifyStudentIdLookup: (
    studentId: string,
    collegeName?: string
  ) => Promise<{ ok: boolean; message: string }>;
  register: (payload: RegisterPayload, deferMs?: number) => Promise<{ ok: boolean; message: string }>;
  registerDeliveryPartner: (payload: DeliveryRegisterPayload, deferMs?: number) => Promise<{ ok: boolean; message: string }>;
  resetPassword: (identifier: string, newPassword: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => Promise<void>;
  updateProfile: (updates: Partial<StudentRecord>) => void;
  changePassword: (currentPwd: string, newPwd: string) => { ok: boolean; message: string };

  // Menu
  menuItems: MenuItem[];
  menuLoading: boolean;

  // Individual Cart
  individualCart: IndividualCartItem[];
  individualCartCount: number;
  addToCart: (item: MenuItem, quantity?: number) => void;
  updateCartQuantity: (menuItemId: string, quantity: number) => void;
  removeFromCart: (menuItemId: string) => void;
  clearIndividualCart: () => void;

  // Group Ordering
  groupDrafts: RecipientDraft[];
  selectedBatchId: string;
  setSelectedBatchId: (batchId: string) => void;
  groupSummary: CombinedOrderSummary;
  groupCartCount: number;
  addGroupStudent: (rawStudentId: string) => { ok: boolean; message: string };
  lookupAndAddGroupStudent: (rawStudentId: string) => Promise<{ ok: boolean; message: string }>;
  removeGroupStudent: (studentId: string) => void;
  addItemToGroupStudent: (studentId: string, item: MenuItem) => void;
  updateGroupStudentItemQty: (studentId: string, menuItemId: string, delta: number) => void;
  clearGroupDrafts: () => void;

  // Promo
  appliedPromoCode: string | null;
  applyPromoCode: (code: string, orderTotal: number) => { ok: boolean; message: string };
  clearPromoCode: () => void;
  calculateDiscount: (subtotal: number) => number;

  // Orders & Checkout
  groupOrders: ParentOrder[];
  individualOrders: IndividualOrder[];
  backendOrders: BackendOrderRow[];
  ordersLoading: boolean;
  refreshUserOrders: () => Promise<void>;
  fetchAllDeliveryOrders: () => Promise<BackendOrderRow[]>;
  updateBackendOrderStatus: (
    orderId: string,
    status: 'preparing' | 'out_for_delivery' | 'completed'
  ) => Promise<void>;
  placeIndividualOrder: (paymentMethod: string, dropPointName: string) => Promise<IndividualOrder>;
  placeGroupOrder: (paymentMethod: string) => Promise<{ ok: boolean; order?: ParentOrder; message: string }>;
  confirmBatchDelivery: (parentOrderId: string) => void;
  verifyStudentPickup: (params: {
    parentOrderId: string;
    orderId: string;
    studentId: string;
    tokenOrOtp: string;
  }) => { success: boolean; message: string };
  reorderIndividual: (order: IndividualOrder) => void;
  reorderGroup: (order: ParentOrder) => void;

  // Split Campus Wallet Approvals
  walletBalance: number;
  splitRequests: SplitGroupOrderRequest[];
  pendingSplitForCurrentUser: SplitGroupOrderRequest | null;
  sendSplitApprovalRequest: (
    dropPointName: string
  ) => Promise<{ ok: boolean; request?: SplitGroupOrderRequest; message: string }>;
  respondToSplitRequest: (
    splitId: string,
    decision: 'approved' | 'declined'
  ) => Promise<{ ok: boolean; message: string }>;
  removeDeclinedSplitMember: (splitId: string, studentId: string) => void;
  coverDeclinedSplitShare: (splitId: string, studentId: string) => Promise<{ ok: boolean; message: string }>;
  refreshSplitRequestById: (splitId: string) => Promise<void>;

  // Shareable Group Invite & QR Join
  getOrCreateGroupInvite: () => GroupInviteRecord | null;
  getGroupInviteById: (groupId: string) => GroupInviteRecord | null;
  joinGroupByInvite: (
    groupId: string,
    verifiedStudentId?: string
  ) => Promise<{ ok: boolean; message: string }>;

  // Manual Member Confirmation Invites
  memberInvites: GroupMemberInviteNotification[];
  pendingMemberInviteForCurrentUser: GroupMemberInviteNotification | null;
  respondToMemberInvite: (inviteId: string, decision: 'confirmed' | 'declined') => void;

  // Subscription
  activeSubscription: ActiveSubscription | null;
  subscribeToPlan: (plan: SubscriptionPlan, dailySlot: string, preferredItems: string[]) => Promise<void>;
  togglePauseSubscription: () => void;

  // Notifications & Search & Toast
  notifications: AppNotification[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  acceptGroupInviteNotification: (notif: AppNotification) => Promise<{ ok: boolean; message?: string }>;
  toast: ToastState | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [students, setStudents] = useState<StudentRecord[]>(() =>
    readStorage<StudentRecord[]>(STORAGE_KEYS.STUDENTS, [])
  );

  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    const saved = localStorage.getItem(STORAGE_KEYS.USER);
    if (saved) return saved;
    const sessionSaved = sessionStorage.getItem(STORAGE_KEYS.USER);
    return sessionSaved || null;
  });

  const currentUser = useMemo(
    () => students.find((s) => normalizeStudentId(s.studentId) === normalizeStudentId(currentUserId || '')) || null,
    [students, currentUserId]
  );

  const [deliveryPartner, setDeliveryPartner] = useState<DeliveryPartnerRecord | null>(() =>
    readStorage<DeliveryPartnerRecord | null>(STORAGE_KEYS.DELIVERY_PARTNER, null)
  );

  const [userRole, setUserRole] = useState<UserRole>(() => {
    const savedRole = localStorage.getItem(STORAGE_KEYS.ROLE);
    if (savedRole === 'delivery') return 'delivery';
    return 'student';
  });

  const [experienceState, setExperienceState] = useState<ExperienceState>(() => {
    if (currentUserId || localStorage.getItem(STORAGE_KEYS.DELIVERY_PARTNER)) return 'HOME_PAGE';
    return 'INTRO_ANIMATION';
  });

  const completeIntro = () => {
    sessionStorage.setItem(STORAGE_KEYS.INTRO_SEEN, 'true');
    setExperienceState('LOGIN_PAGE');
  };

  const replayIntro = () => {
    setExperienceState('INTRO_ANIMATION');
  };

  const completeLoginAnimation = () => {
    setExperienceState('HOME_PAGE');
  };

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuLoading, setMenuLoading] = useState<boolean>(true);
  const [backendOrders, setBackendOrders] = useState<BackendOrderRow[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);

  const [individualCart, setIndividualCart] = useState<IndividualCartItem[]>(() =>
    readStorage<IndividualCartItem[]>(STORAGE_KEYS.CART, [])
  );

  const [selectedBatchId, setSelectedBatchId] = useState<string>(CAMPUS_BATCHES[0].batchId);

  const [groupDrafts, setGroupDrafts] = useState<RecipientDraft[]>(() =>
    readStorage<RecipientDraft[]>(STORAGE_KEYS.GROUP_DRAFTS, [])
  );

  const [groupOrders, setGroupOrders] = useState<ParentOrder[]>([]);

  const [individualOrders, setIndividualOrders] = useState<IndividualOrder[]>([]);

  const [activeSubscription, setActiveSubscription] = useState<ActiveSubscription | null>(() =>
    readStorage<ActiveSubscription | null>(STORAGE_KEYS.SUBSCRIPTION, null)
  );

  const [appliedPromoCode, setAppliedPromoCode] = useState<string | null>(null);
  const [notifications, setNotifications] = useState<AppNotification[]>(() =>
    readStorage<AppNotification[]>(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS)
  );
  const [toast, setToast] = useState<ToastState | null>(null);
  const [pendingGoogleUser, setPendingGoogleUser] = useState<PendingGoogleUser | null>(null);

  const [walletBalances, setWalletBalances] = useState<Record<string, number>>(() =>
    readStorage<Record<string, number>>(STORAGE_KEYS.WALLET_BALANCES, {})
  );
  const [splitRequests, setSplitRequests] = useState<SplitGroupOrderRequest[]>(() =>
    readStorage<SplitGroupOrderRequest[]>(STORAGE_KEYS.SPLIT_REQUESTS, [])
  );
  const [groupInvites, setGroupInvites] = useState<Record<string, GroupInviteRecord>>(() =>
    readStorage<Record<string, GroupInviteRecord>>(STORAGE_KEYS.GROUP_INVITES, {})
  );
  const [memberInvites, setMemberInvites] = useState<GroupMemberInviteNotification[]>(() =>
    readStorage<GroupMemberInviteNotification[]>(STORAGE_KEYS.MEMBER_INVITES, [])
  );

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GROUP_INVITES, JSON.stringify(groupInvites));
  }, [groupInvites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.MEMBER_INVITES, JSON.stringify(memberInvites));
  }, [memberInvites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WALLET_BALANCES, JSON.stringify(walletBalances));
  }, [walletBalances]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SPLIT_REQUESTS, JSON.stringify(splitRequests));
  }, [splitRequests]);

  // Poll live pending split approval requests from Render backend when student is logged in
  useEffect(() => {
    if (!currentUser || userRole !== 'student') return;
    const sid = normalizeStudentId(currentUser.studentId);
    let active = true;

    const syncPendingFromBackend = async () => {
      try {
        const remotePending = await fetchPendingSplitRequestsInApi<SplitGroupOrderRequest>(sid);
        if (!active || !Array.isArray(remotePending) || remotePending.length === 0) return;
        setSplitRequests((prev) => {
          const byId = new Map(prev.map((r) => [r.splitId, r]));
          for (const item of remotePending) {
            byId.set(item.splitId, item);
          }
          return Array.from(byId.values());
        });
      } catch {
        // ignore transient polling errors
      }
    };

    syncPendingFromBackend();
    const intervalId = window.setInterval(syncPendingFromBackend, 6000);
    const onFocus = () => syncPendingFromBackend();
    window.addEventListener('focus', onFocus);

    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
    };
  }, [currentUser?.studentId, userRole]);

  // Cross-tab sync for split approval updates
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEYS.SPLIT_REQUESTS && e.newValue) {
        try {
          setSplitRequests(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_KEYS.WALLET_BALANCES && e.newValue) {
        try {
          setWalletBalances(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_KEYS.MEMBER_INVITES && e.newValue) {
        try {
          const parsed = JSON.parse(e.newValue) as GroupMemberInviteNotification[];
          setMemberInvites(parsed);
          setGroupDrafts((prev) =>
            prev.map((d) => {
              const match = parsed.find(
                (inv) =>
                  normalizeStudentId(inv.targetStudentId) ===
                  normalizeStudentId(d.student.studentId)
              );
              return match ? { ...d, confirmationStatus: match.status } : d;
            })
          );
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const pendingMemberInviteForCurrentUser = useMemo(() => {
    if (!currentUser) return null;
    const sid = normalizeStudentId(currentUser.studentId);
    return (
      memberInvites.find(
        (inv) => normalizeStudentId(inv.targetStudentId) === sid && inv.status === 'pending'
      ) || null
    );
  }, [currentUser, memberInvites]);

  const walletBalance = useMemo(() => {
    if (!currentUser) return 0;
    const key = normalizeStudentId(currentUser.studentId);
    return walletBalances[key] ?? 2000;
  }, [currentUser, walletBalances]);

  const pendingSplitForCurrentUser = useMemo(() => {
    if (!currentUser) return null;
    const sid = normalizeStudentId(currentUser.studentId);
    return (
      splitRequests.find(
        (req) =>
          req.status === 'pending_approvals' &&
          req.members.some(
            (m) => normalizeStudentId(m.studentId) === sid && m.approvalStatus === 'pending'
          )
      ) || null
    );
  }, [currentUser, splitRequests]);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  };

  // Fetch live food items strictly from GET /api/food-items
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const items = await fetchFoodItemsFromApi();
        if (active) {
          setMenuItems(items);
        }
      } catch (err) {
        if (active) {
          setMenuItems([]);
          showToast(
            err instanceof Error ? err.message : 'Failed to load menu from backend.',
            'error'
          );
        }
      } finally {
        if (active) setMenuLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Ensure a student has a real Supabase UUID in the backend users table
  const ensureBackendUserId = async (student: StudentRecord): Promise<string | null> => {
    if (student.id && /^[0-9a-f-]{36}$/i.test(student.id)) {
      return student.id;
    }
    const existing = await lookupStudentByIdBackend(student.studentId);
    if (existing.found && existing.student?.id) {
      const uid = String(existing.student.id);
      setStudents((prev) =>
        prev.map((s) =>
          normalizeStudentId(s.studentId) === normalizeStudentId(student.studentId)
            ? { ...s, id: uid }
            : s
        )
      );
      return uid;
    }
    const created = await createStudentInBackend({
      full_name: student.name,
      email: student.email || `${student.studentId.toLowerCase()}@domain.com`,
      student_id: normalizeStudentId(student.studentId),
      phone: student.phone || '9876543210',
    });
    if (created.ok && created.data?.id) {
      const uid = String(created.data.id);
      setStudents((prev) =>
        prev.map((s) =>
          normalizeStudentId(s.studentId) === normalizeStudentId(student.studentId)
            ? { ...s, id: uid }
            : s
        )
      );
      return uid;
    }
    return null;
  };

  const refreshUserOrders = async () => {
    if (!currentUser) return;
    setOrdersLoading(true);
    try {
      const uid = await ensureBackendUserId(currentUser);
      if (uid) {
        const rows = await fetchUserOrdersFromApi(uid);
        setBackendOrders(rows);
      }
    } catch {
      // ignore transient error
    } finally {
      setOrdersLoading(false);
    }
  };

  // Fetch user's orders & subscriptions from backend when authenticated
  useEffect(() => {
    if (!currentUser) {
      setBackendOrders([]);
      return;
    }
    refreshUserOrders();
    (async () => {
      try {
        const uid = await ensureBackendUserId(currentUser);
        if (!uid) return;
        const subs = await fetchSubscriptionsFromApi(uid);
        if (subs.length > 0) {
          const latest = subs[0];
          const planLabelMap = {
            daily: { id: 'plan-daily-kickstart', name: 'Daily Morning Kickstart', days: 1, price: 79 },
            weekly: { id: 'plan-weekly-scholar', name: 'Weekly Scholar Tiffin', days: 7, price: 499 },
            monthly: { id: 'plan-monthly-hostel-pro', name: 'Monthly Hostel Pro', days: 30, price: 1899 },
          };
          const meta = planLabelMap[latest.plan_type] || planLabelMap.weekly;
          const start = new Date(latest.created_at);
          const end = new Date(start.getTime() + meta.days * 86400000);
          setActiveSubscription({
            planId: meta.id,
            planName: meta.name,
            studentId: currentUser.studentId,
            startDate: start.toISOString(),
            endDate: end.toISOString(),
            status: 'ACTIVE',
            dailySlot: '08:15 AM – 08:30 AM',
            preferredItems: ['Masala Dosa', 'Chicken Biryani', 'Cold Coffee'],
            pricePaid: meta.price,
          });
        }
      } catch {
        // ignore if offline
      }
    })();
  }, [currentUser?.studentId]);

  // Persist non-sensitive student profiles to localStorage (never passwords/secrets)
  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students.map(sanitizeStudent)));
  }, [students]);

  // Listen for Supabase Auth session persistence when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    supabase.auth.getSession().then(async ({ data }) => {
      const user = data.session?.user;
      if (!user) return;
      const metaSid = user.user_metadata?.student_id as string | undefined;
      if (metaSid) {
        setCurrentUserId(metaSid);
        setExperienceState('HOME_PAGE');
        return;
      }
      if (user.email) {
        const backendRes = await lookupStudentByEmailBackend(user.email);
        if (backendRes.found && backendRes.student) {
          const mapped = mapBackendUserToStudent(backendRes.student);
          setStudents((prev) =>
            prev.some((s) => normalizeStudentId(s.studentId) === mapped.studentId)
              ? prev
              : [mapped, ...prev]
          );
          setCurrentUserId(mapped.studentId);
          setExperienceState('HOME_PAGE');
        } else {
          setPendingGoogleUser({
            email: user.email,
            fullName: (user.user_metadata?.full_name || user.user_metadata?.name || '') as string,
          });
        }
      }
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        setCurrentUserId(null);
        setPendingGoogleUser(null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(individualCart));
  }, [individualCart]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GROUP_DRAFTS, JSON.stringify(groupDrafts));
  }, [groupDrafts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.GROUP_ORDERS, JSON.stringify(groupOrders));
  }, [groupOrders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.INDIVIDUAL_ORDERS, JSON.stringify(individualOrders));
  }, [individualOrders]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.SUBSCRIPTION, JSON.stringify(activeSubscription));
  }, [activeSubscription]);

  // Ensure logged-in user is always included in groupDrafts
  useEffect(() => {
    if (!currentUser) return;
    setGroupDrafts((prev) => {
      const exists = prev.some(
        (d) => normalizeStudentId(d.student.studentId) === normalizeStudentId(currentUser.studentId)
      );
      if (exists) return prev;
      return [{ student: currentUser, items: [] }, ...prev];
    });
  }, [currentUser]);

  const selectedBatch = useMemo(
    () => CAMPUS_BATCHES.find((b) => b.batchId === selectedBatchId) || CAMPUS_BATCHES[0],
    [selectedBatchId]
  );

  const groupSummary = useMemo(
    () => calculateCombinedOrderSummary(groupDrafts, selectedBatch),
    [groupDrafts, selectedBatch]
  );

  const individualCartCount = useMemo(
    () => individualCart.reduce((acc, item) => acc + item.quantity, 0),
    [individualCart]
  );

  const groupCartCount = useMemo(
    () => groupDrafts.reduce((acc, d) => acc + d.items.reduce((s, i) => s + i.quantity, 0), 0),
    [groupDrafts]
  );

  // === AUTH ===
  const findStudentByIdentifier = (identifier: string) => {
    const trimmed = identifier.trim();
    const normalizedId = normalizeStudentId(trimmed);
    const lowerEmail = trimmed.toLowerCase();
    return students.find(
      (s) =>
        normalizeStudentId(s.studentId) === normalizedId ||
        (s.email && s.email.toLowerCase() === lowerEmail)
    );
  };

  const login = async (
    identifier: string,
    password: string,
    remember = true,
    profileUpdates?: Partial<StudentRecord>
  ) => {
    setExperienceState('AUTHENTICATING');
    const trimmed = identifier.trim();
    const isEmailInput = trimmed.includes('@');
    const cleanCollege = profileUpdates?.college?.trim();

    let found: StudentRecord | undefined;

    if (!isEmailInput) {
      const backendRes = await lookupStudentByIdBackend(trimmed);
      if (backendRes.networkError) {
        setExperienceState('LOGIN_PAGE');
        return { ok: false, message: 'Unable to reach backend server (http://localhost:5000).' };
      }
      if (backendRes.found && backendRes.student) {
        const mapped = mapBackendUserToStudent(backendRes.student, findStudentByIdentifier(trimmed));
        const finalMapped = cleanCollege ? { ...mapped, college: cleanCollege } : mapped;
        setStudents((prev) => {
          const exists = prev.some(
            (s) => normalizeStudentId(s.studentId) === normalizeStudentId(finalMapped.studentId)
          );
          return exists
            ? prev.map((s) =>
                normalizeStudentId(s.studentId) === normalizeStudentId(finalMapped.studentId)
                  ? finalMapped
                  : s
              )
            : [finalMapped, ...prev];
        });
        found = finalMapped;
      }
    } else {
      const backendEmailRes = await lookupStudentByEmailBackend(trimmed);
      if (backendEmailRes.found && backendEmailRes.student) {
        const mapped = mapBackendUserToStudent(
          backendEmailRes.student,
          findStudentByIdentifier(trimmed)
        );
        const finalMapped = cleanCollege ? { ...mapped, college: cleanCollege } : mapped;
        setStudents((prev) => [finalMapped, ...prev]);
        found = finalMapped;
      }
    }

    if (!found) {
      setExperienceState('LOGIN_PAGE');
      return { ok: false, message: AUTH_ERRORS.NOT_FOUND };
    }
    if (found.status !== 'ACTIVE') {
      setExperienceState('LOGIN_PAGE');
      return { ok: false, message: AUTH_ERRORS.INVALID_CREDENTIALS };
    }

    // Production Supabase Auth when configured
    if (isSupabaseConfigured) {
      const emailToAuth = found.email || (isEmailInput ? trimmed : '');
      const supaRes = emailToAuth ? await signInWithSupabase(emailToAuth, password) : null;
      if (supaRes && supaRes.configured && supaRes.error) {
        setExperienceState('LOGIN_PAGE');
        return { ok: false, message: supaRes.error.message || AUTH_ERRORS.INVALID_CREDENTIALS };
      }
    } else if (!password.trim()) {
      setExperienceState('LOGIN_PAGE');
      return { ok: false, message: AUTH_ERRORS.EMPTY_FIELDS };
    }

    if (profileUpdates) {
      const filteredUpdates: Partial<StudentRecord> = {};
      if (profileUpdates.name?.trim()) filteredUpdates.name = profileUpdates.name.trim();
      if (profileUpdates.college?.trim()) filteredUpdates.college = profileUpdates.college.trim();
      if (profileUpdates.department?.trim()) filteredUpdates.department = profileUpdates.department.trim();
      if (profileUpdates.year?.trim()) filteredUpdates.year = profileUpdates.year.trim();
      if (profileUpdates.email?.trim()) filteredUpdates.email = profileUpdates.email.trim();
      if (profileUpdates.phone?.trim()) filteredUpdates.phone = profileUpdates.phone.trim();
      if (profileUpdates.hostelBlock?.trim()) filteredUpdates.hostelBlock = profileUpdates.hostelBlock.trim();
      if (profileUpdates.roomNumber?.trim()) filteredUpdates.roomNumber = profileUpdates.roomNumber.trim();
      if (profileUpdates.foodPreference) filteredUpdates.foodPreference = profileUpdates.foodPreference;

      if (Object.keys(filteredUpdates).length > 0) {
        setStudents((prev) =>
          prev.map((s) =>
            normalizeStudentId(s.studentId) === normalizeStudentId(found!.studentId)
              ? { ...s, ...filteredUpdates }
              : s
          )
        );
      }
    }

    setCurrentUserId(found.studentId);
    if (remember) {
      localStorage.setItem(STORAGE_KEYS.USER, found.studentId);
    } else {
      sessionStorage.setItem(STORAGE_KEYS.USER, found.studentId);
      localStorage.removeItem(STORAGE_KEYS.USER);
    }
    setExperienceState('LOGIN_SUCCESS_ANIMATION');
    return { ok: true, message: 'Login successful!' };
  };

  /**
   * Student ID lookup strictly via GET /api/users/:studentId.
   */
  const verifyStudentIdLookup = async (studentId: string, collegeName?: string) => {
    setExperienceState('AUTHENTICATING');
    const normalized = normalizeStudentId(studentId);
    const cleanCollege = collegeName?.trim();
    const backendRes = await lookupStudentByIdBackend(normalized);

    if (backendRes.networkError) {
      setExperienceState('LOGIN_PAGE');
      return { ok: false, message: 'Unable to reach backend server (http://localhost:5000).' };
    }

    if (!backendRes.found || !backendRes.student) {
      setExperienceState('LOGIN_PAGE');
      return { ok: false, message: AUTH_ERRORS.NOT_FOUND };
    }

    const mapped = mapBackendUserToStudent(backendRes.student, findStudentByIdentifier(normalized));
    const finalMapped = cleanCollege ? { ...mapped, college: cleanCollege } : mapped;
    setStudents((prev) => {
      const exists = prev.some((s) => normalizeStudentId(s.studentId) === normalized);
      return exists
        ? prev.map((s) => (normalizeStudentId(s.studentId) === normalized ? finalMapped : s))
        : [finalMapped, ...prev];
    });

    setCurrentUserId(finalMapped.studentId);
    localStorage.setItem(STORAGE_KEYS.USER, finalMapped.studentId);
    setExperienceState('LOGIN_SUCCESS_ANIMATION');
    return { ok: true, message: `Verified ${finalMapped.name} (${finalMapped.studentId})` };
  };

  const register = async (payload: RegisterPayload, deferMs = 0) => {
    const normalized = normalizeStudentId(payload.studentId);
    const lowerEmail = payload.email.trim().toLowerCase();
    const idExists = students.some((s) => normalizeStudentId(s.studentId) === normalized);
    const emailExists = students.some((s) => s.email?.toLowerCase() === lowerEmail);
    if (idExists || emailExists) {
      return { ok: false, message: AUTH_ERRORS.DUPLICATE };
    }

    // Production Supabase Auth signUp when configured
    if (isSupabaseConfigured) {
      const supaRes = await signUpWithSupabase({
        email: payload.email.trim(),
        password: payload.password,
        fullName: payload.name.trim(),
        studentId: normalized,
      });
      if (supaRes.configured && supaRes.error) {
        const msg = supaRes.error.message.toLowerCase();
        if (msg.includes('already') || msg.includes('registered')) {
          return { ok: false, message: AUTH_ERRORS.DUPLICATE };
        }
        return { ok: false, message: supaRes.error.message || AUTH_ERRORS.GENERIC };
      }
    }

    // Persist student record to backend POST /api/users
    const backendRes = await createStudentInBackend({
      full_name: payload.name.trim(),
      email: payload.email.trim(),
      student_id: normalized,
      phone: payload.phone.trim(),
      college_name: payload.college.trim(),
    });

    if (!backendRes.ok) {
      return { ok: false, message: backendRes.error || AUTH_ERRORS.GENERIC };
    }

    // Store non-sensitive profile only; keep password only in ephemeral memory for dev session
    devSessionSecrets.set(normalized, payload.password);

    const newStudent: StudentRecord = {
      studentId: normalized,
      name: payload.name.trim(),
      college: payload.college.trim(),
      department: payload.department?.trim() || '',
      year: payload.year?.trim() || '',
      hostelBlock: payload.hostelBlock.trim(),
      roomNumber: payload.roomNumber.trim(),
      status: 'ACTIVE',
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      foodPreference: payload.foodPreference,
    };
    setStudents((prev) => [newStudent, ...prev]);
    localStorage.setItem(STORAGE_KEYS.USER, newStudent.studentId);
    const finalizeStudentAuth = () => {
      setCurrentUserId(newStudent.studentId);
      setExperienceState('HOME_PAGE');
    };
    if (deferMs > 0) {
      setTimeout(finalizeStudentAuth, deferMs);
    } else {
      setCurrentUserId(newStudent.studentId);
      setExperienceState('LOGIN_SUCCESS_ANIMATION');
    }
    showToast(`Account created for ${newStudent.name} (${newStudent.studentId})!`, 'success');
    return { ok: true, message: 'Registration successful!' };
  };

  const loginWithGoogle = async () => {
    return await signInWithGoogleOAuth();
  };

  const handleGoogleAuthCallback = async () => {
    if (!isSupabaseConfigured || !supabase) {
      return { status: 'ERROR' as const, message: 'Supabase Auth is not configured.' };
    }
    const { data, error } = await supabase.auth.getSession();
    if (error || !data.session?.user) {
      return { status: 'ERROR' as const, message: error?.message || AUTH_ERRORS.GENERIC };
    }
    const user = data.session.user;
    const email = (user.email || '').trim().toLowerCase();
    const fullName = ((user.user_metadata?.full_name || user.user_metadata?.name || '') as string).trim();
    const metaSid = user.user_metadata?.student_id as string | undefined;

    // 1. Check backend by email
    const backendRes = email ? await lookupStudentByEmailBackend(email) : { found: false };
    let matchedStudent: StudentRecord | undefined =
      backendRes.found && backendRes.student ? mapBackendUserToStudent(backendRes.student) : undefined;

    // 2. Fallback check local students by email or metadata student_id
    if (!matchedStudent) {
      matchedStudent = students.find(
        (s) =>
          (email && s.email?.toLowerCase() === email) ||
          (metaSid && normalizeStudentId(s.studentId) === normalizeStudentId(metaSid))
      );
    }

    if (matchedStudent) {
      setStudents((prev) =>
        prev.some((s) => normalizeStudentId(s.studentId) === matchedStudent!.studentId)
          ? prev
          : [matchedStudent!, ...prev]
      );
      setCurrentUserId(matchedStudent.studentId);
      localStorage.setItem(STORAGE_KEYS.USER, matchedStudent.studentId);
      setPendingGoogleUser(null);
      setExperienceState('LOGIN_SUCCESS_ANIMATION');
      return { status: 'AUTHENTICATED' as const };
    }

    // Google account is not yet registered -> redirect to complete student registration
    setPendingGoogleUser({ email, fullName });
    setExperienceState('LOGIN_PAGE');
    return { status: 'NEEDS_REGISTRATION' as const };
  };

  const completeGoogleRegistration = async (payload: CompleteGooglePayload) => {
    const normalized = normalizeStudentId(payload.studentId);
    const lowerEmail = payload.email.trim().toLowerCase();

    const idExists = students.some((s) => normalizeStudentId(s.studentId) === normalized);
    const emailExists = students.some((s) => s.email?.toLowerCase() === lowerEmail);
    if (idExists || emailExists) {
      return { ok: false, message: AUTH_ERRORS.DUPLICATE };
    }

    const existingById = await lookupStudentByIdBackend(normalized);
    if (existingById.found) {
      return { ok: false, message: AUTH_ERRORS.DUPLICATE };
    }

    const backendRes = await createStudentInBackend({
      full_name: payload.fullName.trim(),
      email: payload.email.trim(),
      student_id: normalized,
      phone: payload.phone.trim(),
    });
    if (!backendRes.ok) {
      return { ok: false, message: backendRes.error || AUTH_ERRORS.GENERIC };
    }

    await linkStudentMetadataInSupabase(normalized, payload.fullName);

    const newStudent: StudentRecord = {
      studentId: normalized,
      name: payload.fullName.trim(),
      college: '',
      department: '',
      year: '',
      hostelBlock: '',
      roomNumber: '',
      status: 'ACTIVE',
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      foodPreference: payload.foodPreference,
    };

    setStudents((prev) => [newStudent, ...prev]);
    setCurrentUserId(newStudent.studentId);
    localStorage.setItem(STORAGE_KEYS.USER, newStudent.studentId);
    setPendingGoogleUser(null);
    setExperienceState('LOGIN_SUCCESS_ANIMATION');
    showToast(`Welcome, ${newStudent.name} (${newStudent.studentId})!`, 'success');
    return { ok: true, message: 'Registration complete!' };
  };

  const cancelPendingGoogleAuth = async () => {
    await signOutSupabase();
    setPendingGoogleUser(null);
  };

  const resetPassword = async (identifier: string, newPassword: string) => {
    await new Promise((r) => setTimeout(r, 350));
    const found = findStudentByIdentifier(identifier);
    if (!found) {
      return { ok: false, message: AUTH_ERRORS.NOT_FOUND };
    }
    devSessionSecrets.set(normalizeStudentId(found.studentId), newPassword);
    showToast('Password reset successfully! You can now sign in.', 'success');
    return { ok: true, message: 'Password updated! Redirecting to Sign In...' };
  };

  const loginAsDeliveryPartner = async (
    identifier: string,
    password: string,
    collegeName?: string
  ) => {
    const trimmed = identifier.trim();
    if (!trimmed || !password.trim()) {
      return { ok: false, message: 'Partner ID and password are required.' };
    }

    const backendRes = await lookupStudentByIdBackend(trimmed);
    if (backendRes.networkError) {
      return { ok: false, message: 'Unable to reach backend server. Please try again.' };
    }
    if (!backendRes.found || !backendRes.student) {
      return { ok: false, message: 'Delivery Partner not found.' };
    }
    if (backendRes.student.role !== 'delivery') {
      return {
        ok: false,
        message: 'Access denied: this account does not have a delivery partner role.',
      };
    }

    if (isSupabaseConfigured && backendRes.student.email) {
      const supaRes = await signInWithSupabase(backendRes.student.email, password);
      if (supaRes.configured && supaRes.error) {
        return { ok: false, message: AUTH_ERRORS.INVALID_CREDENTIALS };
      }
    }

    const partner: DeliveryPartnerRecord = {
      partnerId: normalizeStudentId(backendRes.student.student_id),
      name: backendRes.student.full_name,
      email: backendRes.student.email,
      phone: backendRes.student.phone || '',
      college: collegeName?.trim() || backendRes.student.college_name || 'Campus',
      vehicleType: 'Campus Delivery Runner',
      zone: 'Hostel A & B Drop Bays',
      status: 'ONLINE',
    };

    setCurrentUserId(null);
    localStorage.removeItem(STORAGE_KEYS.USER);
    sessionStorage.removeItem(STORAGE_KEYS.USER);
    setDeliveryPartner(partner);
    setUserRole('delivery');
    localStorage.setItem(STORAGE_KEYS.DELIVERY_PARTNER, JSON.stringify(partner));
    localStorage.setItem(STORAGE_KEYS.ROLE, 'delivery');
    setExperienceState('HOME_PAGE');
    showToast(`Signed in as Delivery Partner ${partner.name} (${partner.partnerId})`, 'success');
    return { ok: true, message: 'Delivery Partner login successful!' };
  };

  const registerDeliveryPartner = async (payload: DeliveryRegisterPayload, deferMs = 0) => {
    const normalizedId = normalizeStudentId(payload.partnerId);

    const backendRes = await createStudentInBackend({
      full_name: payload.name.trim(),
      email: payload.email.trim(),
      student_id: normalizedId,
      phone: payload.phone.trim(),
      role: 'delivery',
    });

    if (!backendRes.ok) {
      return {
        ok: false,
        message: backendRes.duplicate
          ? AUTH_ERRORS.DUPLICATE
          : backendRes.error || AUTH_ERRORS.GENERIC,
      };
    }

    if (isSupabaseConfigured) {
      await signUpWithSupabase({
        email: payload.email.trim(),
        password: payload.password,
        fullName: payload.name.trim(),
        studentId: normalizedId,
      });
    }

    const partner: DeliveryPartnerRecord = {
      partnerId: normalizedId,
      name: payload.name.trim(),
      email: payload.email.trim(),
      phone: payload.phone.trim(),
      college: 'Campus',
      vehicleType: payload.vehicleType || 'Bike',
      zone: 'Hostel A & B Drop Bays',
      status: 'ONLINE',
    };

    localStorage.removeItem(STORAGE_KEYS.USER);
    sessionStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.setItem(STORAGE_KEYS.DELIVERY_PARTNER, JSON.stringify(partner));
    localStorage.setItem(STORAGE_KEYS.ROLE, 'delivery');
    const finalizeDeliveryAuth = () => {
      setCurrentUserId(null);
      setDeliveryPartner(partner);
      setUserRole('delivery');
      setExperienceState('HOME_PAGE');
    };
    if (deferMs > 0) {
      setTimeout(finalizeDeliveryAuth, deferMs);
    } else {
      finalizeDeliveryAuth();
    }
    showToast(`Delivery Partner account created for ${partner.name} (${partner.partnerId})!`, 'success');
    return { ok: true, message: 'Delivery Partner registered!' };
  };

  const logout = async () => {
    await signOutSupabase();
    setCurrentUserId(null);
    setDeliveryPartner(null);
    setUserRole('student');
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(STORAGE_KEYS.ROLE);
    localStorage.removeItem(STORAGE_KEYS.DELIVERY_PARTNER);
    sessionStorage.removeItem(STORAGE_KEYS.USER);
    setGroupDrafts([]);
    setIndividualCart([]);
    setAppliedPromoCode(null);
    setExperienceState('LOGIN_PAGE');
    showToast('Logged out successfully.', 'info');
  };

  const updateProfile = (updates: Partial<StudentRecord>) => {
    if (!currentUser) return;
    setStudents((prev) =>
      prev.map((s) =>
        normalizeStudentId(s.studentId) === normalizeStudentId(currentUser.studentId)
          ? { ...s, ...updates }
          : s
      )
    );
    showToast('Profile updated!', 'success');
  };

  const changePassword = (currentPwd: string, newPwd: string) => {
    if (!currentUser) return { ok: false, message: 'Not logged in.' };
    const existingPwd =
      devSessionSecrets.get(normalizeStudentId(currentUser.studentId)) || 'password123';
    if (currentPwd !== existingPwd) {
      return { ok: false, message: 'Current password is incorrect.' };
    }
    devSessionSecrets.set(normalizeStudentId(currentUser.studentId), newPwd);
    showToast('Password updated!', 'success');
    return { ok: true, message: 'Password updated successfully!' };
  };

  // === INDIVIDUAL CART ===
  const addToCart = (item: MenuItem, quantity = 1) => {
    if (!item.isAvailable) {
      showToast(`${item.name} is currently sold out.`, 'error');
      return;
    }
    setIndividualCart((prev) => {
      const existing = prev.find((c) => c.menuItem.id === item.id);
      if (existing) {
        return prev.map((c) =>
          c.menuItem.id === item.id ? { ...c, quantity: c.quantity + quantity } : c
        );
      }
      return [...prev, { menuItem: item, quantity }];
    });
    showToast(`Added ${item.name} to cart`, 'success');
  };

  const updateCartQuantity = (menuItemId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(menuItemId);
      return;
    }
    setIndividualCart((prev) =>
      prev.map((c) => (c.menuItem.id === menuItemId ? { ...c, quantity } : c))
    );
  };

  const removeFromCart = (menuItemId: string) => {
    setIndividualCart((prev) => prev.filter((c) => c.menuItem.id !== menuItemId));
  };

  const clearIndividualCart = () => setIndividualCart([]);

  // === GROUP ORDERING ===
  const addGroupStudent = (rawStudentId: string) => {
    const existingIds = groupDrafts.map((d) => d.student.studentId);
    const validation = validateStudentForRecipient(
      rawStudentId,
      existingIds,
      students,
      selectedBatch.maxRecipients
    );
    if (!validation.valid || !validation.student) {
      return { ok: false, message: validation.message || 'Invalid Student ID.' };
    }
    setGroupDrafts((prev) => [...prev, { student: validation.student!, items: [] }]);
    showToast(`Added ${validation.student.name} (${validation.student.studentId}) to group`, 'success');
    return { ok: true, message: `Added ${validation.student.name}` };
  };

  const lookupAndAddGroupStudent = async (rawStudentId: string) => {
    const normalized = normalizeStudentId(rawStudentId);
    const existingIds = groupDrafts.map((d) => d.student.studentId);

    const backendRes = await lookupStudentByIdBackend(normalized);
    if (backendRes.networkError) {
      return { ok: false, message: 'Unable to reach backend server (http://localhost:5000).' };
    }
    if (!backendRes.found || !backendRes.student) {
      return { ok: false, message: AUTH_ERRORS.NOT_FOUND };
    }

    const mapped = mapBackendUserToStudent(backendRes.student);
    setStudents((prev) => {
      const exists = prev.some((s) => normalizeStudentId(s.studentId) === normalized);
      return exists
        ? prev.map((s) => (normalizeStudentId(s.studentId) === normalized ? mapped : s))
        : [mapped, ...prev];
    });
    const pool = [mapped, ...students.filter((s) => normalizeStudentId(s.studentId) !== normalized)];

    const validation = validateStudentForRecipient(
      normalized,
      existingIds,
      pool,
      selectedBatch.maxRecipients
    );
    if (!validation.valid || !validation.student) {
      return { ok: false, message: validation.message || AUTH_ERRORS.NOT_FOUND };
    }
    const isSelf =
      Boolean(currentUser) &&
      normalizeStudentId(validation.student.studentId) === normalizeStudentId(currentUser!.studentId);
    const initialStatus: 'confirmed' | 'pending' = isSelf ? 'confirmed' : 'pending';

    setGroupDrafts((prev) => [
      ...prev,
      { student: validation.student!, items: [], confirmationStatus: initialStatus },
    ]);

    if (!isSelf && currentUser) {
      const targetSid = normalizeStudentId(validation.student.studentId);
      const coordId = normalizeStudentId(currentUser.studentId);
      const inviteRecord = getOrCreateGroupInvite();
      const newInvite: GroupMemberInviteNotification = {
        inviteId: `MINV-${Date.now().toString(36).toUpperCase()}`,
        coordinatorStudentId: coordId,
        coordinatorName: currentUser.name,
        targetStudentId: targetSid,
        itemsSummary: 'Dishes pending assignment',
        shareAmount: 0,
        status: 'pending',
        createdAt: new Date().toISOString(),
      };
      setMemberInvites((prev) => [
        newInvite,
        ...prev.filter((inv) => normalizeStudentId(inv.targetStudentId) !== targetSid),
      ]);
      createNotificationInApi({
        recipient_student_id: targetSid,
        sender_student_id: coordId,
        type: 'group_invite',
        title: 'Group Order Invite',
        message: `${currentUser.name} (${coordId}) invited you to join the ${selectedBatch.label} group order.`,
        metadata: {
          orderId: inviteRecord?.groupId || selectedBatch.batchId,
          batchLabel: selectedBatch.label,
          coordinatorId: coordId,
          coordinatorName: currentUser.name,
        },
      }).catch(() => null);
      showToast(`Invite notification sent to ${targetSid}`, 'info');
    } else {
      showToast(`Added ${validation.student.name} (${validation.student.studentId}) to group`, 'success');
    }
    return { ok: true, message: `Added ${validation.student.name}` };
  };

  const removeGroupStudent = (studentId: string) => {
    if (currentUser && normalizeStudentId(studentId) === normalizeStudentId(currentUser.studentId)) {
      showToast('You (the coordinator) cannot be removed from the group order.', 'error');
      return;
    }
    setGroupDrafts((prev) =>
      prev.filter((d) => normalizeStudentId(d.student.studentId) !== normalizeStudentId(studentId))
    );
  };

  const addItemToGroupStudent = (studentId: string, item: MenuItem) => {
    if (!item.isAvailable) {
      showToast(`${item.name} is currently unavailable.`, 'error');
      return;
    }
    setGroupDrafts((prev) =>
      prev.map((d) => {
        if (normalizeStudentId(d.student.studentId) !== normalizeStudentId(studentId)) return d;
        const existing = d.items.find((i) => i.menuItemId === item.id);
        if (existing) {
          return {
            ...d,
            items: d.items.map((i) =>
              i.menuItemId === item.id ? { ...i, quantity: i.quantity + 1 } : i
            ),
          };
        }
        return {
          ...d,
          items: [
            ...d.items,
            { menuItemId: item.id, name: item.name, unitPrice: item.price, quantity: 1 },
          ],
        };
      })
    );
  };

  const updateGroupStudentItemQty = (studentId: string, menuItemId: string, delta: number) => {
    setGroupDrafts((prev) =>
      prev.map((d) => {
        if (normalizeStudentId(d.student.studentId) !== normalizeStudentId(studentId)) return d;
        const updated = d.items
          .map((i) =>
            i.menuItemId === menuItemId ? { ...i, quantity: i.quantity + delta } : i
          )
          .filter((i) => i.quantity > 0);
        return { ...d, items: updated };
      })
    );
  };

  const clearGroupDrafts = () => {
    if (currentUser) {
      setGroupDrafts([{ student: currentUser, items: [] }]);
    } else {
      setGroupDrafts([]);
    }
  };

  // === PROMO ===
  const applyPromoCode = (code: string, orderTotal: number) => {
    const clean = code.trim().toUpperCase();
    const offer = SPECIAL_OFFERS.find((o) => o.code === clean);
    if (!offer) {
      return { ok: false, message: 'Invalid promo code. Try CAMPUS20, SQUAD50, or MORNING15.' };
    }
    if (orderTotal < offer.minOrder) {
      return { ok: false, message: `Minimum order of ₹${offer.minOrder} required for ${offer.code}.` };
    }
    setAppliedPromoCode(offer.code);
    showToast(`Promo ${offer.code} applied!`, 'success');
    return { ok: true, message: `${offer.code} applied!` };
  };

  const clearPromoCode = () => setAppliedPromoCode(null);

  const calculateDiscount = (subtotal: number) => {
    if (!appliedPromoCode) return 0;
    const offer = SPECIAL_OFFERS.find((o) => o.code === appliedPromoCode);
    if (!offer || subtotal < offer.minOrder) return 0;
    if (offer.discountPercent) {
      return Math.round((subtotal * offer.discountPercent) / 100);
    }
    return offer.flatDiscount || 0;
  };

  // === CHECKOUT & ORDERS ===
  const placeIndividualOrder = async (
    paymentMethod: string,
    dropPointName: string
  ): Promise<IndividualOrder> => {
    const subtotal = individualCart.reduce((s, c) => s + c.menuItem.price * c.quantity, 0);
    const deliveryFee = subtotal > 0 ? 15 : 0;
    const gstAmount = Math.round(subtotal * 0.05 * 100) / 100;
    const discount = calculateDiscount(subtotal);
    const totalAmount = Math.max(
      0,
      Math.round((subtotal + deliveryFee + gstAmount - discount) * 100) / 100
    );

    let backendOrderId: string | undefined;
    if (currentUser) {
      const uid = await ensureBackendUserId(currentUser);
      if (uid) {
        try {
          const createdOrder = await createFullOrderInApi({
            created_by: uid,
            is_group_order: false,
            member_ids: [uid],
            total_amount: totalAmount,
            items: individualCart.map((c) => ({
              food_item_id: c.menuItem.id,
              user_id: uid,
              quantity: c.quantity,
              unit_price: c.menuItem.price,
            })),
          });
          backendOrderId = createdOrder.id;
          try {
            await createPaymentInApi({
              order_id: createdOrder.id,
              user_id: uid,
              amount: totalAmount,
              status: 'completed',
            });
          } finally {
            await refreshUserOrders();
          }
        } catch (err) {
          showToast(
            err instanceof Error ? err.message : 'Could not sync order with backend.',
            'error'
          );
        }
      }
    }

    const newOrder: IndividualOrder = {
      orderId: backendOrderId || `SWG-IND-${Math.floor(1000 + Math.random() * 9000)}`,
      studentId: currentUser?.studentId || 'GUEST',
      studentName: currentUser?.name || 'Student',
      hostelBlock: currentUser?.hostelBlock || 'Hostel A',
      roomNumber: currentUser?.roomNumber || 'A-101',
      dropPointName,
      items: individualCart.map((c) => ({
        menuItemId: c.menuItem.id,
        name: c.menuItem.name,
        unitPrice: c.menuItem.price,
        quantity: c.quantity,
      })),
      subtotal,
      deliveryFee,
      gstAmount,
      discount,
      totalAmount,
      paymentMethod,
      status: 'PLACED',
      createdAt: new Date().toISOString(),
    };

    setIndividualOrders((prev) => [newOrder, ...prev]);
    setIndividualCart([]);
    setAppliedPromoCode(null);
    return newOrder;
  };

  const placeGroupOrder = async (_paymentMethod: string) => {
    if (!currentUser) {
      return { ok: false, message: 'Please log in to place a group order.' };
    }
    const activeDrafts = groupDrafts.filter(
      (d) => d.items.length > 0 && (d.confirmationStatus ?? 'confirmed') === 'confirmed'
    );
    if (activeDrafts.length === 0) {
      return {
        ok: false,
        message: 'Please ensure at least one confirmed student has assigned food items.',
      };
    }
    const mode = activeDrafts.length > 1 ? 'MULTI_RECIPIENT' : 'SELF';
    const created = createParentOrder({
      coordinatorStudentId: currentUser.studentId,
      recipients: activeDrafts,
      batch: selectedBatch,
      orderMode: mode,
    });
    const paidOrder = simulateCoordinatorPayment(created, { shouldFail: false });

    // Persist combined group order + payment to Supabase backend
    const coordinatorUid = await ensureBackendUserId(currentUser);
    if (coordinatorUid) {
      try {
        const memberUids: string[] = [];
        const apiItems: Array<{
          food_item_id: string;
          user_id: string;
          quantity: number;
          unit_price: number;
        }> = [];

        for (const draft of activeDrafts) {
          const memberUid = (await ensureBackendUserId(draft.student)) || coordinatorUid;
          if (!memberUids.includes(memberUid)) memberUids.push(memberUid);
          for (const it of draft.items) {
            apiItems.push({
              food_item_id: it.menuItemId,
              user_id: memberUid,
              quantity: it.quantity,
              unit_price: it.unitPrice,
            });
          }
        }

        const backendOrder = await createFullOrderInApi({
          created_by: coordinatorUid,
          is_group_order: activeDrafts.length > 1,
          member_ids: memberUids,
          total_amount: paidOrder.totalAmount,
          items: apiItems,
        });
        paidOrder.parentOrderId = backendOrder.id;
        try {
          await createPaymentInApi({
            order_id: backendOrder.id,
            user_id: coordinatorUid,
            amount: paidOrder.totalAmount,
            status: 'completed',
          });
        } finally {
          await refreshUserOrders();
        }
      } catch (err) {
        showToast(
          err instanceof Error ? err.message : 'Could not sync group order with backend.',
          'error'
        );
      }
    }

    setGroupOrders((prev) => [paidOrder, ...prev]);
    clearGroupDrafts();
    setAppliedPromoCode(null);
    return { ok: true, order: paidOrder, message: 'Combined group order placed!' };
  };

  const sendSplitApprovalRequest = async (dropPointName: string) => {
    if (!currentUser) {
      return { ok: false, message: 'Please log in to send a split approval request.' };
    }
    const activeDrafts = groupDrafts.filter((d) => d.items.length > 0);
    if (activeDrafts.length === 0) {
      return { ok: false, message: 'Please assign at least one food item to a student.' };
    }

    const coordSid = normalizeStudentId(currentUser.studentId);
    const coordBreakdown = groupSummary.recipientBreakdowns.find(
      (rb) => normalizeStudentId(rb.studentId) === coordSid
    );
    const coordShare = coordBreakdown?.finalAmount || 0;
    if (walletBalance < coordShare) {
      return {
        ok: false,
        message: `Insufficient Campus Wallet balance (₹${walletBalance.toFixed(2)}) for your share (₹${coordShare.toFixed(2)}).`,
      };
    }

    let backendOrderId: string | undefined;
    const coordinatorUid = await ensureBackendUserId(currentUser);
    if (coordinatorUid) {
      try {
        const memberUids: string[] = [];
        const apiItems: Array<{
          food_item_id: string;
          user_id: string;
          quantity: number;
          unit_price: number;
        }> = [];
        for (const draft of activeDrafts) {
          const uid = (await ensureBackendUserId(draft.student)) || coordinatorUid;
          memberUids.push(uid);
          for (const item of draft.items) {
            apiItems.push({
              food_item_id: item.menuItemId,
              user_id: uid,
              quantity: item.quantity,
              unit_price: item.unitPrice,
            });
          }
        }
        const createdOrder = await createFullOrderInApi({
          created_by: coordinatorUid,
          is_group_order: activeDrafts.length > 1,
          member_ids: memberUids,
          total_amount: groupSummary.totalAmount,
          items: apiItems,
        });
        backendOrderId = createdOrder.id;
      } catch {
        // Non-blocking: keep split approval state even if backend order endpoint rejects pending status
      }
    }

    const members: SplitMemberApproval[] = groupSummary.recipientBreakdowns.map((rb) => {
      const isCoord = normalizeStudentId(rb.studentId) === coordSid;
      const draft = activeDrafts.find(
        (d) => normalizeStudentId(d.student.studentId) === normalizeStudentId(rb.studentId)
      );
      return {
        studentId: normalizeStudentId(rb.studentId),
        studentName: rb.studentName,
        userId: draft?.student.id,
        itemsSummary: rb.items.map((i) => `${i.name} ×${i.quantity}`).join(', '),
        shareAmount: rb.finalAmount,
        approvalStatus: isCoord ? 'approved' : 'pending',
        respondedAt: isCoord ? new Date().toISOString() : undefined,
      };
    });

    const allApproved = members.every((m) => m.approvalStatus === 'approved');

    // Deduct ONLY coordinator's own share immediately
    setWalletBalances((prev) => ({
      ...prev,
      [coordSid]: Math.max(0, Math.round(((prev[coordSid] ?? 2000) - coordShare) * 100) / 100),
    }));

    const newSplit: SplitGroupOrderRequest = {
      splitId: backendOrderId || `SPLIT-${Date.now().toString(36).toUpperCase()}`,
      backendOrderId,
      coordinatorStudentId: coordSid,
      coordinatorName: currentUser.name,
      dropPointName,
      totalAmount: groupSummary.totalAmount,
      status: allApproved ? 'confirmed' : 'pending_approvals',
      createdAt: new Date().toISOString(),
      members,
    };

    setSplitRequests((prev) => [newSplit, ...prev]);
    await createSplitRequestInApi(newSplit).catch(() => null);
    showToast(
      allApproved
        ? 'Group order confirmed via Campus Wallet!'
        : 'Split approval requests sent to group members!',
      'success'
    );
    return { ok: true, request: newSplit, message: 'Split approval request sent!' };
  };

  const respondToSplitRequest = async (
    splitId: string,
    decision: 'approved' | 'declined'
  ) => {
    if (!currentUser) {
      return { ok: false, message: 'Please log in first.' };
    }
    const sid = normalizeStudentId(currentUser.studentId);
    const targetReq = splitRequests.find((r) => r.splitId === splitId);
    if (!targetReq) {
      return { ok: false, message: 'Split request not found.' };
    }
    const member = targetReq.members.find((m) => normalizeStudentId(m.studentId) === sid);
    if (!member) {
      return { ok: false, message: 'You are not part of this group order.' };
    }
    if (decision === 'approved' && walletBalance < member.shareAmount) {
      showToast('Insufficient Campus Wallet balance for your share.', 'error');
      return { ok: false, message: 'Insufficient Campus Wallet balance.' };
    }

    if (decision === 'approved') {
      setWalletBalances((prev) => ({
        ...prev,
        [sid]: Math.max(0, Math.round(((prev[sid] ?? 2000) - member.shareAmount) * 100) / 100),
      }));
    }

    if (targetReq.backendOrderId) {
      await updateOrderMemberApprovalInApi(
        targetReq.backendOrderId,
        member.userId || sid,
        decision
      ).catch(() => null);
    }

    await respondToSplitRequestInApi<SplitGroupOrderRequest>(splitId, sid, decision).catch(
      () => null
    );

    let becameConfirmed = false;
    setSplitRequests((prev) =>
      prev.map((req) => {
        if (req.splitId !== splitId) return req;
        const nextMembers = req.members.map((m) =>
          normalizeStudentId(m.studentId) === sid
            ? { ...m, approvalStatus: decision, respondedAt: new Date().toISOString() }
            : m
        );
        const allApproved = nextMembers.every((m) => m.approvalStatus === 'approved');
        if (allApproved) becameConfirmed = true;
        return {
          ...req,
          members: nextMembers,
          status: allApproved ? 'confirmed' : 'pending_approvals',
        };
      })
    );

    if (becameConfirmed && targetReq.backendOrderId) {
      const coordUid = await ensureBackendUserId(currentUser);
      if (coordUid) {
        await createPaymentInApi({
          order_id: targetReq.backendOrderId,
          user_id: coordUid,
          amount: targetReq.totalAmount,
          status: 'completed',
        }).catch(() => null);
      }
    }

    showToast(
      decision === 'approved'
        ? `Approved & paid ₹${member.shareAmount.toFixed(2)} from your Campus Wallet!`
        : 'Declined group order split request.',
      decision === 'approved' ? 'success' : 'info'
    );
    return {
      ok: true,
      message: decision === 'approved' ? 'Share approved and paid!' : 'Split request declined.',
    };
  };

  const removeDeclinedSplitMember = (splitId: string, studentId: string) => {
    const targetSid = normalizeStudentId(studentId);
    setSplitRequests((prev) =>
      prev.map((req) => {
        if (req.splitId !== splitId) return req;
        const nextMembers = req.members.filter(
          (m) => normalizeStudentId(m.studentId) !== targetSid
        );
        const nextTotal = Math.round(
          nextMembers.reduce((sum, m) => sum + m.shareAmount, 0) * 100
        ) / 100;
        const allApproved =
          nextMembers.length > 0 && nextMembers.every((m) => m.approvalStatus === 'approved');
        return {
          ...req,
          members: nextMembers,
          totalAmount: nextTotal,
          status: allApproved ? 'confirmed' : 'pending_approvals',
        };
      })
    );
    showToast(`Removed ${targetSid} from split order.`, 'info');
  };

  const coverDeclinedSplitShare = async (splitId: string, studentId: string) => {
    if (!currentUser) return { ok: false, message: 'Please log in.' };
    const coordSid = normalizeStudentId(currentUser.studentId);
    const targetSid = normalizeStudentId(studentId);
    const req = splitRequests.find((r) => r.splitId === splitId);
    const member = req?.members.find((m) => normalizeStudentId(m.studentId) === targetSid);
    if (!req || !member) return { ok: false, message: 'Member not found.' };

    if (walletBalance < member.shareAmount) {
      showToast('Insufficient Campus Wallet balance to cover this share.', 'error');
      return { ok: false, message: 'Insufficient Campus Wallet balance.' };
    }

    setWalletBalances((prev) => ({
      ...prev,
      [coordSid]: Math.max(0, Math.round(((prev[coordSid] ?? 2000) - member.shareAmount) * 100) / 100),
    }));

    setSplitRequests((prev) =>
      prev.map((r) => {
        if (r.splitId !== splitId) return r;
        const nextMembers = r.members.map((m) =>
          normalizeStudentId(m.studentId) === targetSid
            ? { ...m, approvalStatus: 'approved' as const, respondedAt: new Date().toISOString() }
            : m
        );
        const allApproved = nextMembers.every((m) => m.approvalStatus === 'approved');
        return {
          ...r,
          members: nextMembers,
          status: allApproved ? 'confirmed' : 'pending_approvals',
        };
      })
    );

    showToast(`Covered ₹${member.shareAmount.toFixed(2)} for ${targetSid}!`, 'success');
    return { ok: true, message: 'Covered declined share.' };
  };

  const refreshSplitRequestById = async (splitId: string) => {
    try {
      const remote = await fetchSplitRequestByIdInApi<SplitGroupOrderRequest>(splitId);
      if (!remote) return;
      setSplitRequests((prev) =>
        prev.some((r) => r.splitId === splitId)
          ? prev.map((r) => (r.splitId === splitId ? remote : r))
          : [remote, ...prev]
      );
    } catch {
      // ignore transient errors
    }
  };

  const getOrCreateGroupInvite = (): GroupInviteRecord | null => {
    if (!currentUser) return null;
    const coordId = normalizeStudentId(currentUser.studentId);
    const existing = Object.values(groupInvites).find(
      (inv) =>
        normalizeStudentId(inv.coordinatorStudentId) === coordId &&
        inv.batchId === selectedBatch.batchId
    );
    if (existing) return existing;

    const shortCode = `GRP-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
    const record: GroupInviteRecord = {
      groupId: shortCode,
      coordinatorStudentId: coordId,
      coordinatorName: currentUser.name,
      batchId: selectedBatch.batchId,
      batchLabel: selectedBatch.label,
      dropPointName: selectedBatch.dropPointName,
      college: currentUser.college || 'Campus',
      createdAt: new Date().toISOString(),
    };
    setGroupInvites((prev) => ({ ...prev, [shortCode]: record }));
    return record;
  };

  const getGroupInviteById = (groupId: string): GroupInviteRecord | null => {
    if (groupInvites[groupId]) return groupInvites[groupId];
    const stored = readStorage<Record<string, GroupInviteRecord>>(STORAGE_KEYS.GROUP_INVITES, {});
    return stored[groupId] || null;
  };

  const joinGroupByInvite = async (groupId: string, verifiedStudentId?: string) => {
    if (!currentUser) {
      return { ok: false, message: 'Please log in to join this group order.' };
    }
    const targetSid = normalizeStudentId(verifiedStudentId || currentUser.studentId);
    const backendCheck = await lookupStudentByIdBackend(targetSid);
    if (backendCheck.networkError) {
      return { ok: false, message: 'Unable to reach backend server (http://localhost:5000).' };
    }
    if (!backendCheck.found || !backendCheck.student) {
      return { ok: false, message: `Student ID "${targetSid}" is not registered.` };
    }

    const verifiedStudent = mapBackendUserToStudent(backendCheck.student, currentUser);
    const invite = getGroupInviteById(groupId);
    if (invite) {
      setSelectedBatchId(invite.batchId);
    }

    const uid = verifiedStudent.id || (await ensureBackendUserId(verifiedStudent));
    if (uid) {
      await addMemberToGroupOrderInApi(groupId, uid).catch(() => null);
      await updateOrderMemberApprovalInApi(groupId, uid, 'approved').catch(() => null);
    }

    setGroupDrafts((prev) => {
      const next = [...prev];
      if (
        invite &&
        !next.some(
          (d) =>
            normalizeStudentId(d.student.studentId) ===
            normalizeStudentId(invite.coordinatorStudentId)
        )
      ) {
        const coordStudent: StudentRecord =
          students.find(
            (s) =>
              normalizeStudentId(s.studentId) ===
              normalizeStudentId(invite.coordinatorStudentId)
          ) || {
            studentId: invite.coordinatorStudentId,
            name: invite.coordinatorName,
            college: invite.college || 'Campus',
            department: 'General',
            year: '1st Year',
            hostelBlock: 'Hostel A',
            roomNumber: 'A-101',
            status: 'ACTIVE',
          };
        next.unshift({ student: coordStudent, items: [], confirmationStatus: 'confirmed' });
      }
      const existingIdx = next.findIndex(
        (d) => normalizeStudentId(d.student.studentId) === targetSid
      );
      if (existingIdx >= 0) {
        next[existingIdx] = { ...next[existingIdx], confirmationStatus: 'confirmed' };
      } else {
        next.push({ student: verifiedStudent, items: [], confirmationStatus: 'confirmed' });
      }
      return next;
    });

    showToast(`Joined & confirmed group order (${groupId}) as ${targetSid}!`, 'success');
    return { ok: true, message: 'Joined & confirmed group order!' };
  };

  const respondToMemberInvite = (inviteId: string, decision: 'confirmed' | 'declined') => {
    const target = memberInvites.find((inv) => inv.inviteId === inviteId);
    setMemberInvites((prev) =>
      prev.map((inv) => (inv.inviteId === inviteId ? { ...inv, status: decision } : inv))
    );
    if (target) {
      const sid = normalizeStudentId(target.targetStudentId);
      setGroupDrafts((prev) =>
        prev.map((d) =>
          normalizeStudentId(d.student.studentId) === sid
            ? { ...d, confirmationStatus: decision }
            : d
        )
      );
    }
    showToast(
      decision === 'confirmed'
        ? 'Group order confirmed! Your dishes are locked in.'
        : 'Declined group order invitation.',
      decision === 'confirmed' ? 'success' : 'info'
    );
  };

  const fetchAllDeliveryOrders = async (): Promise<BackendOrderRow[]> => {
    try {
      const apiOrders = await fetchAllOrdersFromApi();
      setBackendOrders(apiOrders);
      return apiOrders;
    } catch (err) {
      setBackendOrders([]);
      showToast(
        err instanceof Error ? err.message : 'Failed to fetch delivery orders from backend.',
        'error'
      );
      return [];
    }
  };

  const updateBackendOrderStatus = async (
    orderId: string,
    status: 'preparing' | 'out_for_delivery' | 'completed'
  ) => {
    try {
      await updateOrderStatusInApi(orderId, status);
      if (userRole === 'delivery') {
        await fetchAllDeliveryOrders();
      } else if (currentUser) {
        await refreshUserOrders();
      }
      showToast(`Order status updated to ${status.replace(/_/g, ' ')}`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status.', 'error');
    }
  };

  const confirmBatchDelivery = (parentOrderId: string) => {
    setGroupOrders((prev) =>
      prev.map((o) => (o.parentOrderId === parentOrderId ? confirmHostelBatchDelivery(o) : o))
    );
    showToast('Marked as delivered to hostel! Pickup OTPs are now active.', 'success');
  };

  const verifyStudentPickup = (params: {
    parentOrderId: string;
    orderId: string;
    studentId: string;
    tokenOrOtp: string;
  }) => {
    const target = groupOrders.find((o) => o.parentOrderId === params.parentOrderId);
    if (!target) return { success: false, message: 'Order not found.' };
    const result = verifyAndConfirmPickup(target, params);
    if (result.success) {
      setGroupOrders((prev) =>
        prev.map((o) => (o.parentOrderId === params.parentOrderId ? result.updatedOrder : o))
      );
      showToast(result.message, 'success');
    }
    return { success: result.success, message: result.message };
  };

  const reorderIndividual = (order: IndividualOrder) => {
    const itemsToAdd: IndividualCartItem[] = [];
    for (const item of order.items) {
      const menuMatch = menuItems.find((m) => m.id === item.menuItemId || m.name === item.name);
      if (menuMatch && menuMatch.isAvailable) {
        itemsToAdd.push({ menuItem: menuMatch, quantity: item.quantity });
      }
    }
    if (itemsToAdd.length === 0) {
      showToast('None of those items are currently available.', 'error');
      return;
    }
    setIndividualCart(itemsToAdd);
    showToast('Items added to your cart!', 'success');
  };

  const reorderGroup = (order: ParentOrder) => {
    const newDrafts: RecipientDraft[] = order.suborders
      .map((sub) => {
        const student = students.find(
          (s) => normalizeStudentId(s.studentId) === normalizeStudentId(sub.recipientStudentId)
        );
        if (!student) return null;
        return {
          student,
          items: sub.items,
        };
      })
      .filter((d): d is RecipientDraft => d !== null);

    if (newDrafts.length > 0) {
      setGroupDrafts(newDrafts);
      showToast(`Loaded ${newDrafts.length} students into Group Order!`, 'success');
    }
  };

  // === SUBSCRIPTION ===
  const subscribeToPlan = async (
    plan: SubscriptionPlan,
    dailySlot: string,
    preferredItems: string[]
  ) => {
    if (!currentUser) {
      showToast('Please log in to activate a subscription.', 'error');
      return;
    }
    const planType = plan.durationLabel.toLowerCase() as 'daily' | 'weekly' | 'monthly';
    try {
      const uid = await ensureBackendUserId(currentUser);
      if (!uid) {
        throw new Error('Could not verify your student account in backend.');
      }
      await createSubscriptionInApi({ user_id: uid, plan_type: planType });
      await createPaymentInApi({
        user_id: uid,
        amount: plan.price,
        status: 'completed',
      });
      const start = new Date();
      const end = new Date(start.getTime() + plan.durationDays * 86400000);
      setActiveSubscription({
        planId: plan.id,
        planName: plan.name,
        studentId: currentUser.studentId,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
        status: 'ACTIVE',
        dailySlot,
        preferredItems,
        pricePaid: plan.price,
      });
      showToast(`Subscribed to ${plan.name}!`, 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to activate subscription.',
        'error'
      );
      throw err;
    }
  };

  const togglePauseSubscription = () => {
    if (!activeSubscription) return;
    const nextStatus = activeSubscription.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    setActiveSubscription({ ...activeSubscription, status: nextStatus });
    showToast(
      nextStatus === 'PAUSED' ? 'Subscription paused.' : 'Subscription resumed!',
      'info'
    );
  };

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(notifications));
    } catch {
      // ignore storage quota errors
    }
  }, [notifications]);

  useEffect(() => {
    if (!currentUser?.studentId) return;
    const sid = normalizeStudentId(currentUser.studentId);
    let cancelled = false;

    const mapRow = (row: BackendNotificationRow): AppNotification => ({
      id: row.id,
      title: row.title,
      message: row.message,
      time: row.created_at
        ? new Date(row.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : 'Just now',
      read: Boolean(row.is_read),
      type: row.type || 'group_invite',
      senderStudentId: row.sender_student_id || undefined,
      metadata: row.metadata || undefined,
    });

    const syncNotifications = async () => {
      const res = await fetchNotificationsFromApi(sid);
      if (cancelled || !res.notifications.length) return;
      const incoming = res.notifications.map(mapRow);
      setNotifications((prev) => {
        const incomingIds = new Set(incoming.map((n) => n.id));
        const remaining = prev.filter((n) => !incomingIds.has(n.id));
        return [...incoming, ...remaining];
      });
    };

    void syncNotifications();
    const intervalId = window.setInterval(syncNotifications, 5000);
    const onFocus = () => {
      void syncNotifications();
    };
    window.addEventListener('focus', onFocus);

    const channel =
      isSupabaseConfigured && supabase
        ? supabase
            .channel(`notifications-${sid}`)
            .on(
              'postgres_changes',
              {
                event: 'INSERT',
                schema: 'public',
                table: 'notifications',
                filter: `recipient_student_id=eq.${sid}`,
              },
              (payload) => {
                const row = payload.new as BackendNotificationRow | undefined;
                if (!row || !row.id) return;
                const mapped = mapRow(row);
                setNotifications((prev) => [mapped, ...prev.filter((n) => n.id !== mapped.id)]);
              }
            )
            .subscribe()
        : null;

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      if (channel && supabase) {
        void supabase.removeChannel(channel);
      }
    };
  }, [currentUser?.studentId]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void markNotificationReadInApi(id).catch(() => null);
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => {
      prev.forEach((n) => {
        if (!n.read) {
          void markNotificationReadInApi(n.id).catch(() => null);
        }
      });
      return prev.map((n) => ({ ...n, read: true }));
    });
  };

  const acceptGroupInviteNotification = async (notif: AppNotification) => {
    const orderId = notif.metadata?.orderId || selectedBatchId;
    setNotifications((prev) =>
      prev.map((n) =>
        n.id === notif.id
          ? {
              ...n,
              read: true,
              metadata: { ...(n.metadata || {}), status: 'confirmed' },
            }
          : n
      )
    );
    await acceptNotificationInApi(notif.id, {
      studentId: currentUser?.studentId,
      orderId,
    }).catch(() => null);
    const res = await joinGroupByInvite(orderId, currentUser?.studentId);
    return { ok: res.ok, message: res.message };
  };

  useEffect(() => {
    const hasPendingMember = groupDrafts.some((d) => d.confirmationStatus === 'pending');
    if (!hasPendingMember || !currentUser) return;

    const invite = Object.values(groupInvites).find(
      (g) =>
        normalizeStudentId(g.coordinatorStudentId) ===
          normalizeStudentId(currentUser.studentId) && g.batchId === selectedBatchId
    );
    const orderId = invite?.groupId || selectedBatchId;
    let cancelled = false;

    const pollMemberStatuses = async () => {
      const members = await fetchOrderMemberStatusesFromApi(orderId);
      if (cancelled || members.length === 0) return;

      const statusMap = new Map(
        members.map((m) => [normalizeStudentId(m.student_id), m.status])
      );

      setGroupDrafts((prev) => {
        let changed = false;
        const next = prev.map((draft) => {
          const sid = normalizeStudentId(draft.student.studentId);
          const remoteStatus = statusMap.get(sid);
          if (remoteStatus && remoteStatus !== draft.confirmationStatus) {
            changed = true;
            return { ...draft, confirmationStatus: remoteStatus };
          }
          return draft;
        });
        return changed ? next : prev;
      });
    };

    void pollMemberStatuses();
    const intervalId = window.setInterval(pollMemberStatuses, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [groupDrafts, groupInvites, selectedBatchId, currentUser]);

  return (
    <AppContext.Provider
      value={{
        students,
        currentUser,
        userRole,
        deliveryPartner,
        isAuthenticated: Boolean(currentUser || deliveryPartner),
        pendingGoogleUser,
        experienceState,
        completeIntro,
        replayIntro,
        completeLoginAnimation,
        login,
        loginAsDeliveryPartner,
        loginWithGoogle,
        handleGoogleAuthCallback,
        completeGoogleRegistration,
        cancelPendingGoogleAuth,
        verifyStudentIdLookup,
        register,
        registerDeliveryPartner,
        resetPassword,
        logout,
        updateProfile,
        changePassword,
        menuItems,
        menuLoading,
        individualCart,
        individualCartCount,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearIndividualCart,
        groupDrafts,
        selectedBatchId,
        setSelectedBatchId,
        groupSummary,
        groupCartCount,
        addGroupStudent,
        lookupAndAddGroupStudent,
        removeGroupStudent,
        addItemToGroupStudent,
        updateGroupStudentItemQty,
        clearGroupDrafts,
        appliedPromoCode,
        applyPromoCode,
        clearPromoCode,
        calculateDiscount,
        groupOrders,
        individualOrders,
        backendOrders,
        ordersLoading,
        refreshUserOrders,
        fetchAllDeliveryOrders,
        updateBackendOrderStatus,
        placeIndividualOrder,
        placeGroupOrder,
        confirmBatchDelivery,
        verifyStudentPickup,
        reorderIndividual,
        reorderGroup,
        walletBalance,
        splitRequests,
        pendingSplitForCurrentUser,
        sendSplitApprovalRequest,
        respondToSplitRequest,
        removeDeclinedSplitMember,
        coverDeclinedSplitShare,
        refreshSplitRequestById,
        getOrCreateGroupInvite,
        getGroupInviteById,
        joinGroupByInvite,
        memberInvites,
        pendingMemberInviteForCurrentUser,
        respondToMemberInvite,
        activeSubscription,
        subscribeToPlan,
        togglePauseSubscription,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        acceptGroupInviteNotification,
        toast,
        showToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
