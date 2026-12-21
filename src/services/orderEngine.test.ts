import { describe, it, expect } from 'vitest';
import { MOCK_STUDENTS } from '../data/students';
import { CAMPUS_MENU } from '../data/menu';
import { CAMPUS_BATCHES } from '../data/batches';
import {
  calculateCombinedOrderSummary,
  cancelParentOrder,
  cancelRecipientBeforePayment,
  confirmHostelBatchDelivery,
  createParentOrder,
  getOrdersForStudent,
  simulateCoordinatorPayment,
  validateOrderDraft,
  validateStudentForRecipient,
  verifyAndConfirmPickup,
} from './orderEngine';
import { RecipientDraft } from '../types/campus';

const batch = CAMPUS_BATCHES[0];

function buildTenStudentDrafts(): RecipientDraft[] {
  const allocations: Array<{ id: string; items: string[] }> = [
    { id: 'KCE23AI001', items: ['2 Idli', 'Pongal'] },
    { id: 'KCE23AI002', items: ['Dosa Combo'] },
    { id: 'KCE23AI003', items: ['Pongal'] },
    { id: 'KCE23AI004', items: ['2 Idli'] },
    { id: 'KCE23AI005', items: ['Lemon Rice'] },
    { id: 'KCE23AI006', items: ['Dosa Combo'] },
    { id: 'KCE23AI007', items: ['Pongal'] },
    { id: 'KCE23AI008', items: ['Idli Combo'] },
    { id: 'KCE23AI009', items: ['Curd Rice'] },
    { id: 'KCE23AI010', items: ['Dosa Combo'] },
  ];

  return allocations.map((entry) => {
    const student = MOCK_STUDENTS.find((s) => s.studentId === entry.id)!;
    return {
      student,
      items: entry.items.map((name) => {
        const m = CAMPUS_MENU.find((item) => item.name === name)!;
        return {
          menuItemId: m.id,
          name: m.name,
          unitPrice: m.price,
          quantity: 1,
        };
      }),
    };
  });
}

describe('Student ID Validation & Duplicate Prevention', () => {
  it('validates an active registered Student ID (case-insensitive)', () => {
    const res = validateStudentForRecipient(
      ' kce23ai002 ',
      ['KCE23AI001'],
      MOCK_STUDENTS,
      batch.maxRecipients
    );
    expect(res.valid).toBe(true);
    expect(res.student?.name).toBe('Priya Dharshini');
  });

  it('rejects non-existent Student IDs', () => {
    const res = validateStudentForRecipient(
      'KCE99XX999',
      ['KCE23AI001'],
      MOCK_STUDENTS
    );
    expect(res.valid).toBe(false);
    expect(res.errorCode).toBe('NOT_FOUND');
  });

  it('rejects inactive student accounts', () => {
    const res = validateStudentForRecipient(
      'KCE23AI099',
      ['KCE23AI001'],
      MOCK_STUDENTS
    );
    expect(res.valid).toBe(false);
    expect(res.errorCode).toBe('INACTIVE');
  });

  it('rejects duplicate Student IDs in the same order', () => {
    const res = validateStudentForRecipient(
      'KCE23AI001',
      ['KCE23AI001'],
      MOCK_STUDENTS
    );
    expect(res.valid).toBe(false);
    expect(res.errorCode).toBe('DUPLICATE');
  });

  it('enforces batch capacity limit', () => {
    const existing = Array.from({ length: 10 }, (_, i) => `KCE23AI00${i + 1}`);
    const res = validateStudentForRecipient(
      'KCE23AI011',
      existing,
      MOCK_STUDENTS,
      10
    );
    expect(res.valid).toBe(false);
    expect(res.errorCode).toBe('CAPACITY_EXCEEDED');
  });
});

describe('Multi-Recipient Order Creation & Combined Billing', () => {
  it('requires coordinator to be included and every recipient to have food', () => {
    const drafts = buildTenStudentDrafts();
    const withoutCoord = drafts.slice(1);
    const res1 = validateOrderDraft('KCE23AI001', withoutCoord, batch);
    expect(res1.valid).toBe(false);
    expect(res1.errors.some((e) => e.includes('Coordinator'))).toBe(true);

    const noFoodDrafts: RecipientDraft[] = [
      { student: MOCK_STUDENTS[0], items: [] },
    ];
    const res2 = validateOrderDraft('KCE23AI001', noFoodDrafts, batch);
    expect(res2.valid).toBe(false);
    expect(res2.errors.some((e) => e.includes('no food items'))).toBe(true);
  });

  it('calculates combined bill accurately for 10 students', () => {
    const drafts = buildTenStudentDrafts();
    const summary = calculateCombinedOrderSummary(drafts, batch);

    // 115 + 105 + 70 + 45 + 75 + 105 + 70 + 90 + 70 + 105 = 850
    expect(summary.totalRecipients).toBe(10);
    expect(summary.foodSubtotal).toBe(850);
    expect(summary.gstAmount).toBe(42.5);
    expect(summary.packagingAmount).toBe(50);
    expect(summary.deliveryFee).toBe(20);
    expect(summary.totalAmount).toBe(962.5);
  });

  it('creates 1 parent order with 10 linked recipient suborders', () => {
    const drafts = buildTenStudentDrafts();
    const parentOrder = createParentOrder({
      coordinatorStudentId: 'KCE23AI001',
      recipients: drafts,
      batch,
      orderMode: 'MULTI_RECIPIENT',
    });

    expect(parentOrder.coordinatorStudentId).toBe('KCE23AI001');
    expect(parentOrder.payerStudentId).toBe('KCE23AI001');
    expect(parentOrder.totalRecipients).toBe(10);
    expect(parentOrder.totalAmount).toBe(962.5);
    expect(parentOrder.suborders).toHaveLength(10);
    expect(
      parentOrder.suborders.every(
        (s) => s.parentOrderId === parentOrder.parentOrderId
      )
    ).toBe(true);
  });
});

describe('Coordinator Payment, Failure/Retry & Cancellations', () => {
  it('never marks order paid on payment failure and supports retry', () => {
    const order = createParentOrder({
      coordinatorStudentId: 'KCE23AI001',
      recipients: buildTenStudentDrafts(),
      batch,
      orderMode: 'MULTI_RECIPIENT',
    });

    const failed = simulateCoordinatorPayment(order, { shouldFail: true });
    expect(failed.paymentStatus).toBe('FAILED');
    expect(failed.suborders.every((s) => s.paymentStatus === 'PENDING')).toBe(
      true
    );

    const paid = simulateCoordinatorPayment(failed, { shouldFail: false });
    expect(paid.paymentStatus).toBe('PAID');
    expect(
      paid.suborders.every(
        (s) => s.paymentStatus === 'PAID_THROUGH_COORDINATOR'
      )
    ).toBe(true);

    // Duplicate payment prevented
    expect(() => simulateCoordinatorPayment(paid)).toThrow(/Duplicate payment/);
  });

  it('supports removing an individual recipient before payment and cancelling parent order', () => {
    const order = createParentOrder({
      coordinatorStudentId: 'KCE23AI001',
      recipients: buildTenStudentDrafts(),
      batch,
      orderMode: 'MULTI_RECIPIENT',
    });

    const reduced = cancelRecipientBeforePayment(order, 'KCE23AI010', batch);
    expect(reduced.totalRecipients).toBe(9);
    expect(reduced.suborders).toHaveLength(9);

    const cancelled = cancelParentOrder(reduced);
    expect(cancelled.deliveryStatus).toBe('CANCELLED');
    expect(cancelled.suborders.every((s) => s.pickupStatus === 'CANCELLED')).toBe(
      true
    );
  });
});

describe('Hostel Delivery, Independent Pickup & Order History', () => {
  it('unlocks all suborders on hostel delivery and isolates individual pickups', () => {
    const draft = createParentOrder({
      coordinatorStudentId: 'KCE23AI001',
      recipients: buildTenStudentDrafts(),
      batch,
      orderMode: 'MULTI_RECIPIENT',
    });
    const paid = simulateCoordinatorPayment(draft);
    const delivered = confirmHostelBatchDelivery(paid);

    expect(delivered.deliveryStatus).toBe('DELIVERED_TO_HOSTEL');
    expect(
      delivered.suborders.every((s) => s.pickupStatus === 'READY_FOR_PICKUP')
    ).toBe(true);

    // Student 2 picks up via QR token
    const sub2 = delivered.suborders[1];
    const pickup1 = verifyAndConfirmPickup(delivered, {
      orderId: sub2.orderId,
      studentId: sub2.recipientStudentId,
      tokenOrOtp: sub2.pickupToken,
    });
    expect(pickup1.success).toBe(true);
    expect(pickup1.collectedSuborder?.pickupStatus).toBe('COLLECTED');

    // Remaining 9 stay READY_FOR_PICKUP
    const remainingReady = pickup1.updatedOrder.suborders.filter(
      (s) => s.pickupStatus === 'READY_FOR_PICKUP'
    );
    expect(remainingReady).toHaveLength(9);

    // Duplicate pickup for Student 2 is blocked
    const dup = verifyAndConfirmPickup(pickup1.updatedOrder, {
      orderId: sub2.orderId,
      studentId: sub2.recipientStudentId,
      tokenOrOtp: sub2.pickupOtp,
    });
    expect(dup.success).toBe(false);
    expect(dup.errorCode).toBe('ALREADY_COLLECTED');

    // Student 5 picks up via OTP fallback
    const sub5 = pickup1.updatedOrder.suborders[4];
    const pickup2 = verifyAndConfirmPickup(pickup1.updatedOrder, {
      orderId: sub5.orderId,
      studentId: sub5.recipientStudentId,
      tokenOrOtp: sub5.pickupOtp,
    });
    expect(pickup2.success).toBe(true);
    expect(
      pickup2.updatedOrder.suborders.filter(
        (s) => s.pickupStatus === 'READY_FOR_PICKUP'
      )
    ).toHaveLength(8);
  });

  it('filters order history for both coordinator and individual recipients', () => {
    const order = simulateCoordinatorPayment(
      createParentOrder({
        coordinatorStudentId: 'KCE23AI001',
        recipients: buildTenStudentDrafts(),
        batch,
        orderMode: 'MULTI_RECIPIENT',
      })
    );

    const coordHistory = getOrdersForStudent([order], 'KCE23AI001');
    expect(coordHistory.asCoordinator).toHaveLength(1);
    expect(coordHistory.asRecipient).toHaveLength(1);

    const memberHistory = getOrdersForStudent([order], 'KCE23AI007');
    expect(memberHistory.asCoordinator).toHaveLength(0);
    expect(memberHistory.asRecipient).toHaveLength(1);
    expect(memberHistory.asRecipient[0].suborder.recipientStudentId).toBe(
      'KCE23AI007'
    );
  });
});
