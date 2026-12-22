export type StudentAccountStatus = 'ACTIVE' | 'INACTIVE';

export type FoodPreference = 'Veg' | 'Non-Veg';

export interface StudentRecord {
  id?: string;
  studentId: string;
  name: string;
  college: string;
  department: string;
  year: string;
  hostelBlock: string;
  roomNumber: string;
  status: StudentAccountStatus;
  email?: string;
  phone?: string;
  password?: string;
  foodPreference?: FoodPreference;
}

export type FoodCategory =
  | 'Breakfast'
  | 'Lunch'
  | 'Dinner'
  | 'Snacks'
  | 'Beverages'
  | 'Combos'
  | 'Rice Bowls';

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  category: FoodCategory;
  isVeg: boolean;
  prepTimeMins: number;
  imageKey: string;
  rating: number;
  ratingCount: number;
  isAvailable: boolean;
  isPopular?: boolean;
  isRecommended?: boolean;
  isTodaySpecial?: boolean;
  calories?: string;
  spiceLevel?: 'Mild' | 'Medium' | 'Spicy';
  servingInfo?: string;
}

export interface CampusBatch {
  batchId: string;
  label: string;
  campusId: string;
  hostelBlock: string;
  dropPointName: string;
  cutoffTime: string;
  etaWindow: string;
  maxRecipients: number;
  gstRate: number; // e.g. 0.05 for 5%
  packagingPerRecipient: number; // e.g. 5
  batchDeliveryFee: number; // e.g. 20
}

export type OrderMode = 'SELF' | 'MULTI_RECIPIENT';

export type ParentPaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'CANCELLED';

export type SuborderPaymentStatus =
  | 'PENDING'
  | 'PAID_THROUGH_COORDINATOR'
  | 'PAID_DIRECT'
  | 'CANCELLED';

export type ParentDeliveryStatus =
  | 'PLACED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED_TO_HOSTEL'
  | 'CANCELLED';

export type SuborderPickupStatus =
  | 'PENDING'
  | 'READY_FOR_PICKUP'
  | 'COLLECTED'
  | 'CANCELLED';

export interface OrderItemAllocation {
  menuItemId: string;
  name: string;
  unitPrice: number;
  quantity: number;
}

export interface RecipientDraft {
  student: StudentRecord;
  items: OrderItemAllocation[];
  confirmationStatus?: 'confirmed' | 'pending' | 'declined';
}

export interface GroupMemberInviteNotification {
  inviteId: string;
  groupId?: string;
  coordinatorStudentId: string;
  coordinatorName: string;
  targetStudentId: string;
  itemsSummary: string;
  shareAmount: number;
  status: 'pending' | 'confirmed' | 'declined';
  createdAt: string;
}

export interface RecipientChargeBreakdown {
  studentId: string;
  studentName: string;
  items: OrderItemAllocation[];
  totalQuantity: number;
  subtotal: number;
  gstShare: number;
  packagingCharge: number;
  deliveryShare: number;
  applicableCharges: number;
  finalAmount: number;
}

export interface CombinedOrderSummary {
  totalRecipients: number;
  totalItemsCount: number;
  foodSubtotal: number;
  gstAmount: number;
  packagingAmount: number;
  deliveryFee: number;
  totalAmount: number;
  recipientBreakdowns: RecipientChargeBreakdown[];
}

export interface RecipientSuborder {
  orderId: string;
  parentOrderId: string;
  recipientStudentId: string;
  recipientName: string;
  hostelBlock: string;
  roomNumber: string;
  items: OrderItemAllocation[];
  quantity: number;
  subtotal: number;
  applicableCharges: number;
  finalAmount: number;
  paymentStatus: SuborderPaymentStatus;
  pickupStatus: SuborderPickupStatus;
  pickupToken: string;
  pickupOtp: string;
  collectedAt?: string;
}

export interface ParentOrder {
  parentOrderId: string;
  coordinatorStudentId: string;
  payerStudentId: string;
  campusId: string;
  hostelBlock: string;
  dropPointName: string;
  batchId: string;
  orderMode: OrderMode;
  totalRecipients: number;
  foodSubtotal: number;
  gstAmount: number;
  packagingAmount: number;
  deliveryFee: number;
  totalAmount: number;
  paymentStatus: ParentPaymentStatus;
  deliveryStatus: ParentDeliveryStatus;
  createdAt: string;
  paidAt?: string;
  deliveredAt?: string;
  paymentFailureReason?: string;
  suborders: RecipientSuborder[];
}

export interface PickupPass {
  recipientStudentId: string;
  recipientName: string;
  orderId: string;
  parentOrderId: string;
  hostelBlock: string;
  dropPointName: string;
  pickupToken: string;
  pickupOtp: string;
  pickupStatus: SuborderPickupStatus;
  itemsSummary: string;
  collectedAt?: string;
}

export interface IndividualCartItem {
  menuItem: MenuItem;
  quantity: number;
}

export interface IndividualOrder {
  orderId: string;
  studentId: string;
  studentName: string;
  hostelBlock: string;
  roomNumber: string;
  dropPointName: string;
  items: OrderItemAllocation[];
  subtotal: number;
  deliveryFee: number;
  gstAmount: number;
  discount: number;
  totalAmount: number;
  paymentMethod: string;
  status: 'PLACED' | 'PREPARING' | 'OUT_FOR_DELIVERY' | 'DELIVERED';
  createdAt: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tagline: string;
  durationLabel: 'Daily' | 'Weekly' | 'Monthly';
  durationDays: number;
  price: number;
  originalPrice: number;
  mealsIncluded: string[];
  benefits: string[];
  imageKey: string;
  badge?: string;
}

export interface ActiveSubscription {
  planId: string;
  planName: string;
  studentId: string;
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'PAUSED';
  dailySlot: string;
  preferredItems: string[];
  pricePaid: number;
}

export interface SpecialOffer {
  id: string;
  code: string;
  title: string;
  description: string;
  discountPercent?: number;
  flatDiscount?: number;
  minOrder: number;
  badge: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'order' | 'offer' | 'subscription' | 'group_invite';
  senderStudentId?: string;
  metadata?: {
    orderId?: string;
    batchLabel?: string;
    coordinatorId?: string;
    coordinatorName?: string;
    status?: 'pending' | 'confirmed' | 'declined';
  };
}

export type UserRole = 'student' | 'delivery';

export interface DeliveryPartnerRecord {
  partnerId: string;
  name: string;
  email: string;
  phone: string;
  college?: string;
  vehicleType: string;
  zone: string;
  status: 'ONLINE' | 'OFFLINE';
}

export type SplitApprovalStatus = 'approved' | 'pending' | 'declined';

export interface SplitMemberApproval {
  studentId: string;
  studentName: string;
  userId?: string;
  itemsSummary: string;
  shareAmount: number;
  approvalStatus: SplitApprovalStatus;
  respondedAt?: string;
}

export interface SplitGroupOrderRequest {
  splitId: string;
  backendOrderId?: string;
  coordinatorStudentId: string;
  coordinatorName: string;
  dropPointName: string;
  totalAmount: number;
  status: 'pending_approvals' | 'confirmed';
  createdAt: string;
  members: SplitMemberApproval[];
}

export interface GroupInviteRecord {
  groupId: string;
  coordinatorStudentId: string;
  coordinatorName: string;
  batchId: string;
  batchLabel: string;
  dropPointName: string;
  college: string;
  createdAt: string;
}
