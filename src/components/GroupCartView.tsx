import React, { useMemo, useState } from 'react';
import {
  User,
  Users,
  Search,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Utensils,
  ShieldCheck,
  XCircle,
  RotateCcw,
} from 'lucide-react';
import {
  CampusBatch,
  MenuItem,
  OrderItemAllocation,
  OrderMode,
  ParentOrder,
  RecipientDraft,
  StudentRecord,
} from '../types/campus';
import {
  calculateCombinedOrderSummary,
  createParentOrder,
  normalizeStudentId,
  searchStudents,
  simulateCoordinatorPayment,
  validateOrderDraft,
  validateStudentForRecipient,
} from '../services/orderEngine';

interface GroupCartViewProps {
  currentUser: StudentRecord;
  students: StudentRecord[];
  menu: MenuItem[];
  batches: CampusBatch[];
  onOrderPaid: (order: ParentOrder) => void;
  onGoToPickup: (parentOrderId: string) => void;
}

const DEMO_ALLOCATIONS: Array<{ studentId: string; itemNames: string[] }> = [
  { studentId: 'KCE23AI001', itemNames: ['2 Idli', 'Pongal'] },
  { studentId: 'KCE23AI002', itemNames: ['Dosa Combo'] },
  { studentId: 'KCE23AI003', itemNames: ['Pongal'] },
  { studentId: 'KCE23AI004', itemNames: ['2 Idli'] },
  { studentId: 'KCE23AI005', itemNames: ['Lemon Rice'] },
  { studentId: 'KCE23AI006', itemNames: ['Dosa Combo'] },
  { studentId: 'KCE23AI007', itemNames: ['Pongal'] },
  { studentId: 'KCE23AI008', itemNames: ['Idli Combo'] },
  { studentId: 'KCE23AI009', itemNames: ['Curd Rice'] },
  { studentId: 'KCE23AI010', itemNames: ['Dosa Combo'] },
];

export const GroupCartView: React.FC<GroupCartViewProps> = ({
  currentUser,
  students,
  menu,
  batches,
  onOrderPaid,
  onGoToPickup,
}) => {
  const [orderMode, setOrderMode] = useState<OrderMode>('MULTI_RECIPIENT');
  const [selectedBatchId, setSelectedBatchId] = useState<string>(batches[0].batchId);
  const [recipients, setRecipients] = useState<RecipientDraft[]>([
    { student: currentUser, items: [] },
  ]);
  const [activeRecipientId, setActiveRecipientId] = useState<string>(
    currentUser.studentId
  );

  // Student ID entry & search state
  const [studentIdInput, setStudentIdInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Checkout / Payment simulation state
  const [pendingOrder, setPendingOrder] = useState<ParentOrder | null>(null);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(null);

  const selectedBatch = useMemo(
    () => batches.find((b) => b.batchId === selectedBatchId) ?? batches[0],
    [batches, selectedBatchId]
  );

  // Keep coordinator synced when demo user switches
  React.useEffect(() => {
    setRecipients((prev) => {
      const hasCurrent = prev.some(
        (r) =>
          normalizeStudentId(r.student.studentId) ===
          normalizeStudentId(currentUser.studentId)
      );
      if (orderMode === 'SELF') {
        return [{ student: currentUser, items: prev[0]?.items ?? [] }];
      }
      if (!hasCurrent) {
        return [{ student: currentUser, items: [] }, ...prev];
      }
      return prev;
    });
    setActiveRecipientId(currentUser.studentId);
  }, [currentUser, orderMode]);

  const handleModeSwitch = (mode: OrderMode) => {
    setOrderMode(mode);
    setPendingOrder(null);
    setValidationError(null);
    setPaymentMessage(null);
    if (mode === 'SELF') {
      const existingSelf = recipients.find(
        (r) => r.student.studentId === currentUser.studentId
      );
      setRecipients([
        existingSelf ?? { student: currentUser, items: [] },
      ]);
      setActiveRecipientId(currentUser.studentId);
    }
  };

  // Live preview of typed Student ID before adding
  const previewValidation = useMemo(() => {
    if (!studentIdInput.trim()) return null;
    return validateStudentForRecipient(
      studentIdInput,
      recipients.map((r) => r.student.studentId),
      students,
      selectedBatch.maxRecipients
    );
  }, [studentIdInput, recipients, students, selectedBatch.maxRecipients]);

  const searchResults = useMemo(() => {
    const existing = new Set(recipients.map((r) => r.student.studentId));
    return searchStudents(searchQuery, students).filter(
      (s) => !existing.has(s.studentId)
    );
  }, [searchQuery, students, recipients]);

  const addRecipientById = (rawId: string) => {
    const result = validateStudentForRecipient(
      rawId,
      recipients.map((r) => r.student.studentId),
      students,
      selectedBatch.maxRecipients
    );
    if (!result.valid || !result.student) {
      setValidationError(result.message ?? 'Invalid Student ID.');
      return;
    }
    setValidationError(null);
    const added = result.student;
    setRecipients((prev) => [...prev, { student: added, items: [] }]);
    setActiveRecipientId(added.studentId);
    setStudentIdInput('');
  };

  const removeRecipient = (studentId: string) => {
    if (
      normalizeStudentId(studentId) ===
      normalizeStudentId(currentUser.studentId)
    ) {
      setValidationError(
        `Coordinator (${currentUser.studentId}) must remain in the recipient list.`
      );
      return;
    }
    setValidationError(null);
    setRecipients((prev) => {
      const next = prev.filter((r) => r.student.studentId !== studentId);
      if (activeRecipientId === studentId && next.length > 0) {
        setActiveRecipientId(next[0].student.studentId);
      }
      return next;
    });
  };

  const updateItemQuantity = (
    studentId: string,
    menuItem: MenuItem,
    delta: number
  ) => {
    setRecipients((prev) =>
      prev.map((r) => {
        if (r.student.studentId !== studentId) return r;
        const existing = r.items.find((i) => i.menuItemId === menuItem.id);
        let nextItems: OrderItemAllocation[];
        if (!existing && delta > 0) {
          nextItems = [
            ...r.items,
            {
              menuItemId: menuItem.id,
              name: menuItem.name,
              unitPrice: menuItem.price,
              quantity: delta,
            },
          ];
        } else if (existing) {
          const newQty = existing.quantity + delta;
          if (newQty <= 0) {
            nextItems = r.items.filter((i) => i.menuItemId !== menuItem.id);
          } else {
            nextItems = r.items.map((i) =>
              i.menuItemId === menuItem.id ? { ...i, quantity: newQty } : i
            );
          }
        } else {
          nextItems = r.items;
        }
        return { ...r, items: nextItems };
      })
    );
  };

  const loadTenStudentDemo = () => {
    setOrderMode('MULTI_RECIPIENT');
    setPendingOrder(null);
    setValidationError(null);
    setPaymentMessage(null);

    const demoDrafts: RecipientDraft[] = DEMO_ALLOCATIONS.map((entry) => {
      const student = students.find((s) => s.studentId === entry.studentId)!;
      const items: OrderItemAllocation[] = entry.itemNames.map((itemName) => {
        const found = menu.find((m) => m.name === itemName)!;
        return {
          menuItemId: found.id,
          name: found.name,
          unitPrice: found.price,
          quantity: 1,
        };
      });
      return { student, items };
    });

    setRecipients(demoDrafts);
    setActiveRecipientId(demoDrafts[0].student.studentId);
  };

  const summary = useMemo(
    () => calculateCombinedOrderSummary(recipients, selectedBatch),
    [recipients, selectedBatch]
  );

  const draftValidation = useMemo(
    () =>
      validateOrderDraft(currentUser.studentId, recipients, selectedBatch),
    [currentUser.studentId, recipients, selectedBatch]
  );

  const activeRecipient =
    recipients.find((r) => r.student.studentId === activeRecipientId) ??
    recipients[0];

  const handleProceedToPayment = () => {
    if (!draftValidation.valid) {
      setValidationError(draftValidation.errors[0]);
      return;
    }
    setValidationError(null);
    setPaymentMessage(null);
    const created = createParentOrder({
      coordinatorStudentId: currentUser.studentId,
      recipients,
      batch: selectedBatch,
      orderMode,
    });
    setPendingOrder(created);
  };

  const handleSimulatePayment = (shouldFail: boolean) => {
    if (!pendingOrder) return;
    try {
      const result = simulateCoordinatorPayment(pendingOrder, { shouldFail });
      setPendingOrder(result);
      if (result.paymentStatus === 'PAID') {
        setPaymentMessage(
          `Payment successful! Parent Order ${result.parentOrderId} and ${result.suborders.length} recipient suborders created.`
        );
        onOrderPaid(result);
      } else {
        setPaymentMessage(
          result.paymentFailureReason ?? 'Payment failed. Please retry.'
        );
      }
    } catch (err) {
      setPaymentMessage((err as Error).message);
    }
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher + Batch Selector */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center">
        <div>
          <h1 className="text-xl font-bold text-swiggy-dark">
            Campus Group Cart & Batch Ordering
          </h1>
          <p className="mt-0.5 text-sm text-swiggy-muted">
            One Student Pays. Multiple Students Eat. Every Meal Is Individually Identified.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex rounded-xl bg-gray-100 p-1">
            <button
              type="button"
              onClick={() => handleModeSwitch('SELF')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                orderMode === 'SELF'
                  ? 'bg-white text-swiggy-dark shadow-sm'
                  : 'text-swiggy-muted hover:text-swiggy-dark'
              }`}
            >
              <User className="h-4 w-4" />
              <span>Order for Myself</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeSwitch('MULTI_RECIPIENT')}
              className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                orderMode === 'MULTI_RECIPIENT'
                  ? 'bg-swiggy-orange text-white shadow-sm'
                  : 'text-swiggy-muted hover:text-swiggy-dark'
              }`}
            >
              <Users className="h-4 w-4" />
              <span>Order for Multiple Students</span>
            </button>
          </div>

          {orderMode === 'MULTI_RECIPIENT' && (
            <button
              type="button"
              onClick={loadTenStudentDemo}
              className="flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-2 text-sm font-semibold text-gray-800 transition hover:border-swiggy-orange hover:text-swiggy-orange"
            >
              <Users className="h-4 w-4 text-swiggy-orange" />
              <span>Load 10-Student Demo</span>
            </button>
          )}
        </div>
      </div>

      {/* Batch Drop-Point Selection */}
      <div className="grid gap-3 sm:grid-cols-3">
        {batches.map((batch) => {
          const isSelected = batch.batchId === selectedBatch.batchId;
          return (
            <button
              key={batch.batchId}
              type="button"
              onClick={() => setSelectedBatchId(batch.batchId)}
              className={`rounded-xl border p-4 text-left transition ${
                isSelected
                  ? 'border-swiggy-orange bg-swiggy-orangeLight/50 ring-1 ring-swiggy-orange'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-swiggy-orange">
                  {batch.hostelBlock}
                </span>
                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-swiggy-muted">
                  Max {batch.maxRecipients} students
                </span>
              </div>
              <div className="mt-1 font-bold text-swiggy-dark">{batch.label}</div>
              <div className="mt-1 text-xs text-swiggy-muted">
                {batch.dropPointName} • ETA {batch.etaWindow}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left & Center: Recipient Management + Individual Food Allocation */}
        <div className="space-y-6 lg:col-span-8">
          {orderMode === 'MULTI_RECIPIENT' && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-swiggy-dark">
                    Add & Verify Student Recipients
                  </h2>
                  <p className="text-xs text-swiggy-muted">
                    Enter a registered Student ID or search by name/department. Coordinator{' '}
                    <span className="font-semibold text-swiggy-dark">
                      {currentUser.studentId}
                    </span>{' '}
                    is included automatically.
                  </p>
                </div>
                <span className="rounded-full bg-swiggy-orangeLight px-3 py-1 text-xs font-bold text-swiggy-orange">
                  {recipients.length} / {selectedBatch.maxRecipients} students added
                </span>
              </div>

              {/* Student ID Input */}
              <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                <div className="relative flex-1">
                  <input
                    type="text"
                    value={studentIdInput}
                    onChange={(e) => {
                      setStudentIdInput(e.target.value);
                      setValidationError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addRecipientById(studentIdInput);
                      }
                    }}
                    placeholder="Enter Student ID (e.g. KCE23AI002 or KCE23AI099)"
                    className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-medium uppercase placeholder:normal-case focus:border-swiggy-orange focus:outline-none focus:ring-2 focus:ring-swiggy-orange/20"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => addRecipientById(studentIdInput)}
                  className="flex items-center justify-center gap-2 rounded-xl bg-swiggy-orange px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-swiggy-orangeHover"
                >
                  <Plus className="h-4 w-4" />
                  <span>Add Recipient</span>
                </button>
              </div>

              {/* Live Student Identity Preview BEFORE Adding */}
              {previewValidation && (
                <div
                  className={`mt-3 flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm ${
                    previewValidation.valid
                      ? 'border-green-200 bg-green-50 text-green-900'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {previewValidation.valid && previewValidation.student ? (
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-swiggy-green" />
                      <span>
                        <strong className="font-bold">
                          {previewValidation.student.studentId}
                        </strong>{' '}
                        — {previewValidation.student.name} •{' '}
                        {previewValidation.student.department} (
                        {previewValidation.student.year}) •{' '}
                        {previewValidation.student.hostelBlock} (
                        {previewValidation.student.roomNumber})
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <AlertCircle className="h-4 w-4 text-red-600" />
                      <span>{previewValidation.message}</span>
                    </div>
                  )}
                </div>
              )}

              {validationError && !previewValidation && (
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-800">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                  <span>{validationError}</span>
                </div>
              )}

              {/* Search Registered Students */}
              <div className="mt-4">
                <div className="relative">
                  <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search registered campus students by name, ID, department, or hostel..."
                    className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2 pl-9 pr-4 text-xs focus:border-swiggy-orange focus:bg-white focus:outline-none"
                  />
                </div>
                {searchQuery.trim() && (
                  <div className="mt-2 max-h-44 overflow-y-auto rounded-xl border border-gray-200 divide-y divide-gray-100">
                    {searchResults.length === 0 ? (
                      <div className="p-3 text-xs text-swiggy-muted">
                        No matching unadded students found.
                      </div>
                    ) : (
                      searchResults.map((s) => (
                        <div
                          key={s.studentId}
                          className="flex items-center justify-between px-3 py-2 text-xs hover:bg-gray-50"
                        >
                          <div>
                            <span className="font-bold text-swiggy-dark">
                              {s.studentId}
                            </span>{' '}
                            — {s.name} • {s.department} • {s.hostelBlock}
                            {s.status === 'INACTIVE' && (
                              <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-700">
                                INACTIVE
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => addRecipientById(s.studentId)}
                            className="rounded-lg bg-swiggy-orangeLight px-2.5 py-1 font-semibold text-swiggy-orange hover:bg-swiggy-orange hover:text-white"
                          >
                            + Add
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>

              {/* Selected Recipients Chips / List */}
              <div className="mt-5">
                <div className="mb-2 text-xs font-bold uppercase tracking-wider text-swiggy-muted">
                  Selected Recipients (Click to allocate food)
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {recipients.map((r, index) => {
                    const isSelected =
                      r.student.studentId === activeRecipient?.student.studentId;
                    const isCoord =
                      r.student.studentId === currentUser.studentId;
                    const itemCount = r.items.reduce(
                      (sum, i) => sum + i.quantity,
                      0
                    );
                    const sub = r.items.reduce(
                      (sum, i) => sum + i.unitPrice * i.quantity,
                      0
                    );

                    return (
                      <div
                        key={r.student.studentId}
                        onClick={() => setActiveRecipientId(r.student.studentId)}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 transition ${
                          isSelected
                            ? 'border-swiggy-orange bg-swiggy-orangeLight/60 ring-1 ring-swiggy-orange'
                            : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-swiggy-muted">
                              #{index + 1}
                            </span>
                            <span className="truncate text-sm font-bold text-swiggy-dark">
                              {r.student.studentId}
                            </span>
                            {isCoord && (
                              <span className="rounded bg-swiggy-dark px-1.5 py-0.5 text-[10px] font-bold text-white">
                                COORDINATOR
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-swiggy-muted">
                            {r.student.name} • {r.student.hostelBlock}
                          </div>
                          <div className="mt-1 text-xs font-semibold">
                            {itemCount > 0 ? (
                              <span className="text-swiggy-green">
                                {itemCount} item{itemCount > 1 ? 's' : ''} • ₹{sub}
                              </span>
                            ) : (
                              <span className="text-amber-600">
                                No food assigned yet
                              </span>
                            )}
                          </div>
                        </div>

                        {!isCoord && (
                          <button
                            type="button"
                            aria-label={`Remove ${r.student.studentId}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              removeRecipient(r.student.studentId);
                            }}
                            className="ml-2 rounded-lg p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Individual Food Allocation Panel */}
          {activeRecipient && (
            <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-swiggy-orangeLight text-swiggy-orange">
                    <Utensils className="h-4 w-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-swiggy-dark">
                      Allocate Food for {activeRecipient.student.name} (
                      {activeRecipient.student.studentId})
                    </h2>
                    <p className="text-xs text-swiggy-muted">
                      {activeRecipient.student.department} •{' '}
                      {activeRecipient.student.hostelBlock} (
                      {activeRecipient.student.roomNumber})
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {menu.map((item) => {
                  const allocated = activeRecipient.items.find(
                    (i) => i.menuItemId === item.id
                  );
                  const qty = allocated?.quantity ?? 0;

                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-gray-200 p-3.5 transition hover:border-gray-300"
                    >
                      <div className="pr-3">
                        <div className="flex items-center gap-1.5">
                          <span className="inline-block h-3 w-3 rounded-sm border border-swiggy-green p-[2px]">
                            <span className="block h-full w-full rounded-full bg-swiggy-green" />
                          </span>
                          <span className="font-bold text-swiggy-dark text-sm">
                            {item.name}
                          </span>
                        </div>
                        <p className="mt-0.5 text-xs text-swiggy-muted line-clamp-1">
                          {item.description}
                        </p>
                        <div className="mt-1 text-sm font-bold text-swiggy-dark">
                          ₹{item.price}
                        </div>
                      </div>

                      {qty === 0 ? (
                        <button
                          type="button"
                          onClick={() =>
                            updateItemQuantity(
                              activeRecipient.student.studentId,
                              item,
                              1
                            )
                          }
                          className="rounded-lg border border-swiggy-orange px-3 py-1.5 text-xs font-bold text-swiggy-orange transition hover:bg-swiggy-orange hover:text-white"
                        >
                          ADD
                        </button>
                      ) : (
                        <div className="flex items-center gap-2 rounded-lg border border-swiggy-orange bg-swiggy-orangeLight px-2 py-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateItemQuantity(
                                activeRecipient.student.studentId,
                                item,
                                -1
                              )
                            }
                            className="px-1 text-sm font-bold text-swiggy-orange"
                          >
                            −
                          </button>
                          <span className="min-w-[16px] text-center text-xs font-bold text-swiggy-dark">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updateItemQuantity(
                                activeRecipient.student.studentId,
                                item,
                                1
                              )
                            }
                            className="px-1 text-sm font-bold text-swiggy-orange"
                          >
                            +
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Individual Allocations Table + Combined Bill + Coordinator Payment */}
        <div className="space-y-6 lg:col-span-4">
          <div className="sticky top-20 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-swiggy-dark">
              Combined Order Summary
            </h2>

            {/* Payer vs Recipients */}
            <div className="mt-3 space-y-2 rounded-xl bg-gray-50 p-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-medium text-swiggy-muted">
                  Payment Payer:
                </span>
                <span className="font-bold text-swiggy-dark">
                  Coordinator ({currentUser.studentId})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-medium text-swiggy-muted">
                  Food Recipients:
                </span>
                <span className="font-bold text-swiggy-orange">
                  {summary.totalRecipients} Student ID
                  {summary.totalRecipients > 1 ? 's' : ''}
                </span>
              </div>
            </div>

            {/* Individual Breakdowns */}
            <div className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
              {summary.recipientBreakdowns.map((b) => (
                <div
                  key={b.studentId}
                  className="rounded-xl border border-gray-100 bg-gray-50/70 p-2.5 text-xs"
                >
                  <div className="flex items-center justify-between font-bold text-swiggy-dark">
                    <span>
                      {b.studentId} — {b.studentName}
                    </span>
                    <span>₹{b.finalAmount.toFixed(2)}</span>
                  </div>
                  <div className="mt-1 text-swiggy-muted">
                    {b.items.length > 0
                      ? b.items
                          .map((i) => `${i.quantity}x ${i.name}`)
                          .join(' + ')
                      : 'No items allocated'}
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] text-gray-500">
                    <span>Subtotal: ₹{b.subtotal.toFixed(2)}</span>
                    <span>Charges: ₹{b.applicableCharges.toFixed(2)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Totals */}
            <div className="mt-4 space-y-2 border-t border-gray-200 pt-4 text-sm">
              <div className="flex justify-between text-swiggy-muted">
                <span>
                  Food Total ({summary.totalRecipients} student
                  {summary.totalRecipients > 1 ? 's' : ''})
                </span>
                <span>₹{summary.foodSubtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-swiggy-muted">
                <span>GST ({(selectedBatch.gstRate * 100).toFixed(0)}%)</span>
                <span>₹{summary.gstAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-swiggy-muted">
                <span>
                  Packaging (₹{selectedBatch.packagingPerRecipient} ×{' '}
                  {summary.totalRecipients})
                </span>
                <span>₹{summary.packagingAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-swiggy-muted">
                <span>Batch Delivery Fee</span>
                <span>₹{summary.deliveryFee.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-dashed border-gray-300 pt-2 text-base font-extrabold text-swiggy-dark">
                <span>Final Combined Amount</span>
                <span>₹{summary.totalAmount.toFixed(2)}</span>
              </div>
            </div>

            {/* Validation Notice */}
            {!draftValidation.valid && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                <div className="font-bold">Complete before checkout:</div>
                <ul className="mt-1 list-disc pl-4 space-y-0.5">
                  {draftValidation.errors.slice(0, 3).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Checkout & Payment Simulation */}
            {!pendingOrder ? (
              <button
                type="button"
                disabled={!draftValidation.valid}
                onClick={handleProceedToPayment}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-swiggy-orange py-3 text-sm font-bold text-white shadow-sm transition hover:bg-swiggy-orangeHover disabled:cursor-not-allowed disabled:bg-gray-300"
              >
                <CreditCard className="h-4 w-4" />
                <span>Pay ₹{summary.totalAmount.toFixed(2)} as Coordinator</span>
              </button>
            ) : (
              <div className="mt-5 space-y-3 rounded-xl border border-swiggy-orange/40 bg-swiggy-orangeLight/40 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-swiggy-dark">
                    Payment Simulation
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      pendingOrder.paymentStatus === 'PAID'
                        ? 'bg-green-100 text-green-800'
                        : pendingOrder.paymentStatus === 'FAILED'
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {pendingOrder.paymentStatus}
                  </span>
                </div>
                <div className="text-xs text-swiggy-muted">
                  Parent Order: <strong>{pendingOrder.parentOrderId}</strong>
                  <br />
                  Payer: <strong>{pendingOrder.payerStudentId}</strong> •{' '}
                  {pendingOrder.totalRecipients} suborders
                </div>

                {paymentMessage && (
                  <div
                    className={`rounded-lg p-2.5 text-xs font-medium ${
                      pendingOrder.paymentStatus === 'PAID'
                        ? 'bg-green-100 text-green-900'
                        : 'bg-red-100 text-red-800'
                    }`}
                  >
                    {paymentMessage}
                  </div>
                )}

                {pendingOrder.paymentStatus !== 'PAID' ? (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleSimulatePayment(false)}
                      className="flex items-center justify-center gap-1.5 rounded-lg bg-swiggy-green py-2 text-xs font-bold text-white hover:opacity-95"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      <span>
                        {pendingOrder.paymentStatus === 'FAILED'
                          ? `Retry ₹${pendingOrder.totalAmount.toFixed(2)}`
                          : `Simulate Pay ₹${pendingOrder.totalAmount.toFixed(2)}`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSimulatePayment(true)}
                      className="flex items-center justify-center gap-1.5 rounded-lg border border-red-300 bg-white py-2 text-xs font-bold text-red-600 hover:bg-red-50"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Simulate Fail</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => onGoToPickup(pendingOrder.parentOrderId)}
                      className="w-full rounded-lg bg-swiggy-dark py-2.5 text-xs font-bold text-white hover:opacity-90"
                    >
                      Open Hostel Drop & QR Pickup →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPendingOrder(null);
                        setPaymentMessage(null);
                      }}
                      className="flex w-full items-center justify-center gap-1 text-xs font-semibold text-swiggy-muted hover:text-swiggy-dark"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Start Another Order</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
