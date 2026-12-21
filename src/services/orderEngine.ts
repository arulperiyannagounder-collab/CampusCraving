import {
  CampusBatch,
  CombinedOrderSummary,
  OrderMode,
  ParentOrder,
  PickupPass,
  RecipientChargeBreakdown,
  RecipientDraft,
  RecipientSuborder,
  StudentRecord,
} from '../types/campus';

export interface StudentValidationResult {
  valid: boolean;
  student?: StudentRecord;
  errorCode?: 'EMPTY' | 'NOT_FOUND' | 'INACTIVE' | 'DUPLICATE' | 'CAPACITY_EXCEEDED';
  message?: string;
}

export interface DraftValidationResult {
  valid: boolean;
  errors: string[];
}

export interface PickupVerificationResult {
  success: boolean;
  updatedOrder: ParentOrder;
  collectedSuborder?: RecipientSuborder;
  errorCode?:
    | 'NOT_DELIVERED'
    | 'SUBORDER_NOT_FOUND'
    | 'STUDENT_MISMATCH'
    | 'ALREADY_COLLECTED'
    | 'NOT_READY'
    | 'INVALID_TOKEN_OR_OTP';
  message: string;
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function generateId(prefix: string): string {
  const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  return `${prefix}-${timePart}${randomPart}`;
}

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function normalizeStudentId(studentId: string): string {
  return studentId.trim().toUpperCase();
}

export function validateStudentForRecipient(
  rawStudentId: string,
  existingRecipientIds: string[],
  studentsDb: StudentRecord[],
  maxRecipients?: number
): StudentValidationResult {
  const normalizedId = normalizeStudentId(rawStudentId);
  if (!normalizedId) {
    return {
      valid: false,
      errorCode: 'EMPTY',
      message: 'Please enter a Student ID.',
    };
  }

  const student = studentsDb.find(
    (s) => normalizeStudentId(s.studentId) === normalizedId
  );

  if (!student) {
    return {
      valid: false,
      errorCode: 'NOT_FOUND',
      message: `Student ID "${normalizedId}" does not exist in the campus database.`,
    };
  }

  if (student.status !== 'ACTIVE') {
    return {
      valid: false,
      student,
      errorCode: 'INACTIVE',
      message: `Account for ${student.name} (${student.studentId}) is INACTIVE and cannot be added.`,
    };
  }

  const normalizedExisting = new Set(existingRecipientIds.map(normalizeStudentId));
  if (normalizedExisting.has(normalizedId)) {
    return {
      valid: false,
      student,
      errorCode: 'DUPLICATE',
      message: `${student.name} (${student.studentId}) is already in the recipient list.`,
    };
  }

  if (maxRecipients !== undefined && existingRecipientIds.length >= maxRecipients) {
    return {
      valid: false,
      student,
      errorCode: 'CAPACITY_EXCEEDED',
      message: `Batch capacity limit of ${maxRecipients} recipients reached.`,
    };
  }

  return {
    valid: true,
    student,
  };
}

export function searchStudents(
  query: string,
  studentsDb: StudentRecord[],
  options?: { activeOnly?: boolean }
): StudentRecord[] {
  const q = query.trim().toLowerCase();
  return studentsDb.filter((s) => {
    if (options?.activeOnly && s.status !== 'ACTIVE') return false;
    if (!q) return true;
    return (
      s.studentId.toLowerCase().includes(q) ||
      s.name.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      s.hostelBlock.toLowerCase().includes(q) ||
      s.roomNumber.toLowerCase().includes(q)
    );
  });
}

export function calculateCombinedOrderSummary(
  recipients: RecipientDraft[],
  batch: CampusBatch
): CombinedOrderSummary {
  const totalRecipients = recipients.length;
  if (totalRecipients === 0) {
    return {
      totalRecipients: 0,
      totalItemsCount: 0,
      foodSubtotal: 0,
      gstAmount: 0,
      packagingAmount: 0,
      deliveryFee: 0,
      totalAmount: 0,
      recipientBreakdowns: [],
    };
  }

  let foodSubtotal = 0;
  let totalItemsCount = 0;

  const subtotals = recipients.map((r) => {
    const sub = r.items.reduce(
      (sum, item) => sum + item.unitPrice * item.quantity,
      0
    );
    const qty = r.items.reduce((sum, item) => sum + item.quantity, 0);
    foodSubtotal += sub;
    totalItemsCount += qty;
    return { sub: round2(sub), qty };
  });

  foodSubtotal = round2(foodSubtotal);
  const gstAmount = round2(foodSubtotal * batch.gstRate);
  const packagingAmount = round2(totalRecipients * batch.packagingPerRecipient);
  const deliveryFee = round2(batch.batchDeliveryFee);
  const totalAmount = round2(
    foodSubtotal + gstAmount + packagingAmount + deliveryFee
  );

  // Split delivery fee evenly across recipients so individual totals sum cleanly
  const baseDeliveryShare = round2(deliveryFee / totalRecipients);

  const recipientBreakdowns: RecipientChargeBreakdown[] = recipients.map(
    (r, idx) => {
      const { sub, qty } = subtotals[idx];
      const gstShare = round2(sub * batch.gstRate);
      const packagingCharge = round2(batch.packagingPerRecipient);
      const deliveryShare =
        idx === totalRecipients - 1
          ? round2(deliveryFee - baseDeliveryShare * (totalRecipients - 1))
          : baseDeliveryShare;
      const applicableCharges = round2(
        gstShare + packagingCharge + deliveryShare
      );
      const finalAmount = round2(sub + applicableCharges);

      return {
        studentId: r.student.studentId,
        studentName: r.student.name,
        items: r.items,
        totalQuantity: qty,
        subtotal: sub,
        gstShare,
        packagingCharge,
        deliveryShare,
        applicableCharges,
        finalAmount,
      };
    }
  );

  return {
    totalRecipients,
    totalItemsCount,
    foodSubtotal,
    gstAmount,
    packagingAmount,
    deliveryFee,
    totalAmount,
    recipientBreakdowns,
  };
}

export function validateOrderDraft(
  coordinatorStudentId: string,
  recipients: RecipientDraft[],
  batch: CampusBatch
): DraftValidationResult {
  const errors: string[] = [];
  const normalizedCoordId = normalizeStudentId(coordinatorStudentId);

  if (recipients.length === 0) {
    errors.push('At least one recipient must be added to place an order.');
  }

  if (recipients.length > batch.maxRecipients) {
    errors.push(
      `Recipient count (${recipients.length}) exceeds batch capacity (${batch.maxRecipients}).`
    );
  }

  const seenIds = new Set<string>();
  let coordinatorFound = false;

  for (const r of recipients) {
    const sid = normalizeStudentId(r.student.studentId);
    if (sid === normalizedCoordId) {
      coordinatorFound = true;
    }
    if (seenIds.has(sid)) {
      errors.push(`Duplicate recipient detected: ${r.student.studentId}.`);
    }
    seenIds.add(sid);

    if (r.student.status !== 'ACTIVE') {
      errors.push(`Recipient ${r.student.studentId} is not an active account.`);
    }

    const totalQty = r.items.reduce((sum, item) => sum + item.quantity, 0);
    if (totalQty <= 0) {
      errors.push(
        `${r.student.name} (${r.student.studentId}) has no food items allocated.`
      );
    }
  }

  if (recipients.length > 0 && !coordinatorFound) {
    errors.push(
      `Coordinator (${normalizedCoordId}) must be included in the recipient list.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function createParentOrder(params: {
  coordinatorStudentId: string;
  recipients: RecipientDraft[];
  batch: CampusBatch;
  orderMode: OrderMode;
}): ParentOrder {
  const { coordinatorStudentId, recipients, batch, orderMode } = params;
  const validation = validateOrderDraft(coordinatorStudentId, recipients, batch);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }

  const summary = calculateCombinedOrderSummary(recipients, batch);
  const parentOrderId = generateId('SCD-P');
  const createdAt = new Date().toISOString();

  const suborders: RecipientSuborder[] = summary.recipientBreakdowns.map(
    (breakdown, index) => {
      const recipient = recipients[index].student;
      const orderId = `${parentOrderId}-R${String(index + 1).padStart(2, '0')}`;
      const pickupToken = `QR:${parentOrderId}:${recipient.studentId}:${Math.random()
        .toString(36)
        .substring(2, 6)
        .toUpperCase()}`;

      return {
        orderId,
        parentOrderId,
        recipientStudentId: recipient.studentId,
        recipientName: recipient.name,
        hostelBlock: recipient.hostelBlock,
        roomNumber: recipient.roomNumber,
        items: breakdown.items,
        quantity: breakdown.totalQuantity,
        subtotal: breakdown.subtotal,
        applicableCharges: breakdown.applicableCharges,
        finalAmount: breakdown.finalAmount,
        paymentStatus: 'PENDING',
        pickupStatus: 'PENDING',
        pickupToken,
        pickupOtp: generateOtp(),
      };
    }
  );

  return {
    parentOrderId,
    coordinatorStudentId: normalizeStudentId(coordinatorStudentId),
    payerStudentId: normalizeStudentId(coordinatorStudentId),
    campusId: batch.campusId,
    hostelBlock: batch.hostelBlock,
    dropPointName: batch.dropPointName,
    batchId: batch.batchId,
    orderMode,
    totalRecipients: summary.totalRecipients,
    foodSubtotal: summary.foodSubtotal,
    gstAmount: summary.gstAmount,
    packagingAmount: summary.packagingAmount,
    deliveryFee: summary.deliveryFee,
    totalAmount: summary.totalAmount,
    paymentStatus: 'PENDING',
    deliveryStatus: 'PLACED',
    createdAt,
    suborders,
  };
}

export function simulateCoordinatorPayment(
  order: ParentOrder,
  options?: { shouldFail?: boolean; failureReason?: string }
): ParentOrder {
  if (order.paymentStatus === 'CANCELLED') {
    throw new Error('Cannot process payment for a cancelled order.');
  }

  if (order.paymentStatus === 'PAID') {
    throw new Error('Duplicate payment blocked: this order is already paid.');
  }

  if (options?.shouldFail) {
    return {
      ...order,
      paymentStatus: 'FAILED',
      paymentFailureReason:
        options.failureReason ?? 'Simulated UPI/Campus Wallet payment declined.',
    };
  }

  const paidAt = new Date().toISOString();
  const suborderPaymentStatus =
    order.orderMode === 'MULTI_RECIPIENT'
      ? 'PAID_THROUGH_COORDINATOR'
      : 'PAID_DIRECT';

  return {
    ...order,
    paymentStatus: 'PAID',
    paymentFailureReason: undefined,
    paidAt,
    deliveryStatus: 'PREPARING',
    suborders: order.suborders.map((sub) =>
      sub.paymentStatus === 'CANCELLED'
        ? sub
        : { ...sub, paymentStatus: suborderPaymentStatus }
    ),
  };
}

export function cancelParentOrder(order: ParentOrder): ParentOrder {
  if (order.deliveryStatus === 'DELIVERED_TO_HOSTEL') {
    throw new Error('Cannot cancel an order already delivered to hostel.');
  }

  return {
    ...order,
    paymentStatus: order.paymentStatus === 'PAID' ? 'PAID' : 'CANCELLED',
    deliveryStatus: 'CANCELLED',
    suborders: order.suborders.map((sub) => ({
      ...sub,
      paymentStatus: sub.paymentStatus === 'PAID_THROUGH_COORDINATOR' ? sub.paymentStatus : 'CANCELLED',
      pickupStatus: 'CANCELLED',
    })),
  };
}

export function cancelRecipientBeforePayment(
  order: ParentOrder,
  recipientStudentId: string,
  batch: CampusBatch
): ParentOrder {
  if (order.paymentStatus === 'PAID') {
    throw new Error('Cannot remove a recipient after payment is completed.');
  }

  const targetId = normalizeStudentId(recipientStudentId);
  if (targetId === normalizeStudentId(order.coordinatorStudentId)) {
    throw new Error('Coordinator cannot be removed from their own order.');
  }

  const remaining = order.suborders.filter(
    (s) => normalizeStudentId(s.recipientStudentId) !== targetId
  );

  if (remaining.length === order.suborders.length) {
    throw new Error(`Recipient ${targetId} not found in order.`);
  }

  const drafts: RecipientDraft[] = remaining.map((s) => ({
    student: {
      studentId: s.recipientStudentId,
      name: s.recipientName,
      college: 'Campus',
      department: '',
      year: '',
      hostelBlock: s.hostelBlock,
      roomNumber: s.roomNumber,
      status: 'ACTIVE',
    },
    items: s.items,
  }));

  const summary = calculateCombinedOrderSummary(drafts, batch);

  return {
    ...order,
    totalRecipients: summary.totalRecipients,
    foodSubtotal: summary.foodSubtotal,
    gstAmount: summary.gstAmount,
    packagingAmount: summary.packagingAmount,
    deliveryFee: summary.deliveryFee,
    totalAmount: summary.totalAmount,
    suborders: remaining.map((sub, idx) => ({
      ...sub,
      applicableCharges: summary.recipientBreakdowns[idx].applicableCharges,
      finalAmount: summary.recipientBreakdowns[idx].finalAmount,
    })),
  };
}

export function confirmHostelBatchDelivery(order: ParentOrder): ParentOrder {
  if (order.paymentStatus !== 'PAID') {
    throw new Error('Cannot mark unpaid order as delivered to hostel.');
  }
  if (order.deliveryStatus === 'CANCELLED') {
    throw new Error('Cannot deliver a cancelled order.');
  }

  const deliveredAt = new Date().toISOString();
  return {
    ...order,
    deliveryStatus: 'DELIVERED_TO_HOSTEL',
    deliveredAt,
    suborders: order.suborders.map((sub) =>
      sub.pickupStatus === 'CANCELLED'
        ? sub
        : {
            ...sub,
            pickupStatus:
              sub.pickupStatus === 'COLLECTED' ? 'COLLECTED' : 'READY_FOR_PICKUP',
          }
    ),
  };
}

export function verifyAndConfirmPickup(
  order: ParentOrder,
  params: {
    orderId: string;
    studentId: string;
    tokenOrOtp: string;
  }
): PickupVerificationResult {
  if (order.deliveryStatus !== 'DELIVERED_TO_HOSTEL') {
    return {
      success: false,
      updatedOrder: order,
      errorCode: 'NOT_DELIVERED',
      message: 'Batch order has not been delivered to the hostel drop-point yet.',
    };
  }

  const targetSuborder = order.suborders.find((s) => s.orderId === params.orderId);
  if (!targetSuborder) {
    return {
      success: false,
      updatedOrder: order,
      errorCode: 'SUBORDER_NOT_FOUND',
      message: `Suborder ${params.orderId} not found under ${order.parentOrderId}.`,
    };
  }

  if (
    normalizeStudentId(targetSuborder.recipientStudentId) !==
    normalizeStudentId(params.studentId)
  ) {
    return {
      success: false,
      updatedOrder: order,
      errorCode: 'STUDENT_MISMATCH',
      message: `Pickup denied: ${params.studentId} does not match package recipient ${targetSuborder.recipientStudentId}.`,
    };
  }

  if (targetSuborder.pickupStatus === 'COLLECTED') {
    return {
      success: false,
      updatedOrder: order,
      errorCode: 'ALREADY_COLLECTED',
      message: `Duplicate pickup blocked: ${targetSuborder.recipientName} (${targetSuborder.recipientStudentId}) already collected this package.`,
    };
  }

  if (targetSuborder.pickupStatus !== 'READY_FOR_PICKUP') {
    return {
      success: false,
      updatedOrder: order,
      errorCode: 'NOT_READY',
      message: `Package is in ${targetSuborder.pickupStatus} state and cannot be collected.`,
    };
  }

  const credential = params.tokenOrOtp.trim();
  const tokenMatches = credential === targetSuborder.pickupToken;
  const otpMatches = credential === targetSuborder.pickupOtp;

  if (!tokenMatches && !otpMatches) {
    return {
      success: false,
      updatedOrder: order,
      errorCode: 'INVALID_TOKEN_OR_OTP',
      message: 'Invalid QR token or OTP. Please check the student pickup pass.',
    };
  }

  const collectedAt = new Date().toISOString();
  const updatedSuborder: RecipientSuborder = {
    ...targetSuborder,
    pickupStatus: 'COLLECTED',
    collectedAt,
  };

  const updatedOrder: ParentOrder = {
    ...order,
    suborders: order.suborders.map((s) =>
      s.orderId === params.orderId ? updatedSuborder : s
    ),
  };

  return {
    success: true,
    updatedOrder,
    collectedSuborder: updatedSuborder,
    message: `Package ${updatedSuborder.orderId} collected by ${updatedSuborder.recipientName} (${updatedSuborder.recipientStudentId}).`,
  };
}

export function buildPickupPass(
  order: ParentOrder,
  suborder: RecipientSuborder
): PickupPass {
  return {
    recipientStudentId: suborder.recipientStudentId,
    recipientName: suborder.recipientName,
    orderId: suborder.orderId,
    parentOrderId: order.parentOrderId,
    hostelBlock: order.hostelBlock,
    dropPointName: order.dropPointName,
    pickupToken: suborder.pickupToken,
    pickupOtp: suborder.pickupOtp,
    pickupStatus: suborder.pickupStatus,
    itemsSummary: suborder.items
      .map((i) => `${i.quantity}x ${i.name}`)
      .join(', '),
    collectedAt: suborder.collectedAt,
  };
}

export function getOrdersForStudent(
  orders: ParentOrder[],
  studentId: string
): {
  asRecipient: Array<{ parentOrder: ParentOrder; suborder: RecipientSuborder }>;
  asCoordinator: ParentOrder[];
} {
  const normalizedId = normalizeStudentId(studentId);
  const asRecipient: Array<{
    parentOrder: ParentOrder;
    suborder: RecipientSuborder;
  }> = [];
  const asCoordinator: ParentOrder[] = [];

  for (const order of orders) {
    if (normalizeStudentId(order.coordinatorStudentId) === normalizedId) {
      asCoordinator.push(order);
    }
    const matchingSuborder = order.suborders.find(
      (s) => normalizeStudentId(s.recipientStudentId) === normalizedId
    );
    if (matchingSuborder) {
      asRecipient.push({ parentOrder: order, suborder: matchingSuborder });
    }
  }

  return { asRecipient, asCoordinator };
}
