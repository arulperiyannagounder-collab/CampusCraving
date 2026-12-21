import { CheckCircle2, Clock, Minus, Plus, ShieldCheck, Trash2, User, XCircle } from 'lucide-react';
import { RecipientDraft } from '../types/campus';
import { useApp } from '../context/AppContext';
import { FoodImage } from './FoodImage';

interface StudentOrderCardProps {
  draft: RecipientDraft;
  isCoordinator: boolean;
  onRemoveStudent: (studentId: string) => void;
  onUpdateQty: (studentId: string, menuItemId: string, delta: number) => void;
  onOpenMenuForStudent?: (studentId: string) => void;
}

export function StudentOrderCard({
  draft,
  isCoordinator,
  onRemoveStudent,
  onUpdateQty,
  onOpenMenuForStudent,
}: StudentOrderCardProps) {
  const { menuItems } = useApp();
  const { student, items } = draft;
  const studentSubtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm transition hover:border-orange-200 dark:border-gray-800 dark:bg-[#1a1a1d] dark:hover:border-swiggy-orange/40">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-3 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-swiggy-orange font-bold dark:bg-orange-500/15">
            <User className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
                {student.name}
              </span>
              <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-bold text-gray-800 dark:bg-[#242428] dark:text-gray-200">
                {student.studentId}
              </span>
              {isCoordinator && (
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-swiggy-orange border border-orange-200 dark:border-orange-800/60 dark:bg-orange-500/15">
                  <ShieldCheck className="h-3 w-3" />
                  Coordinator (You)
                </span>
              )}
              {(draft.confirmationStatus ?? 'confirmed') === 'confirmed' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400">
                  <CheckCircle2 className="h-3 w-3" />
                  Confirmed
                </span>
              )}
              {draft.confirmationStatus === 'pending' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-400">
                  <Clock className="h-3 w-3" />
                  Pending Confirmation
                </span>
              )}
              {draft.confirmationStatus === 'declined' && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-bold text-red-700 border border-red-200 dark:border-red-800 dark:bg-red-950/60 dark:text-red-400">
                  <XCircle className="h-3 w-3" />
                  Declined
                </span>
              )}
            </div>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {student.department} • {student.hostelBlock} ({student.roomNumber})
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right">
            <p className="text-[11px] text-gray-500 dark:text-gray-400">Student Subtotal</p>
            <p className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
              ₹{studentSubtotal.toFixed(2)}
            </p>
          </div>
          {!isCoordinator && (
            <button
              type="button"
              onClick={() => onRemoveStudent(student.studentId)}
              aria-label={`Remove ${student.name}`}
              className="rounded-xl border border-red-100 bg-red-50/70 p-2 text-red-600 hover:bg-red-100 transition dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-400 dark:hover:bg-red-950/60"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-3 flex items-center justify-between rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-3 text-xs text-gray-500 dark:border-gray-700 dark:bg-[#242428] dark:text-gray-400">
          <span>No food items assigned yet.</span>
          {onOpenMenuForStudent && (
            <button
              type="button"
              onClick={() => onOpenMenuForStudent(student.studentId)}
              className="font-bold text-swiggy-orange hover:underline"
            >
              + Add Dishes
            </button>
          )}
        </div>
      ) : (
        <div className="mt-3 space-y-2">
          {items.map((item) => {
            const menuMatch = menuItems.find((m) => m.id === item.menuItemId || m.name === item.name);
            return (
              <div
                key={item.menuItemId}
                className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50/80 px-3 py-2 dark:border-gray-700 dark:bg-[#242428]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <FoodImage
                    imageKey={menuMatch?.imageKey}
                    alt={item.name}
                    className="h-10 w-10 shrink-0 rounded-lg"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-gray-900 dark:text-gray-100">
                      {item.name}
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      ₹{item.unitPrice} × {item.quantity}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-1 py-0.5 dark:border-gray-700 dark:bg-[#1a1a1d]">
                    <button
                      type="button"
                      onClick={() => onUpdateQty(student.studentId, item.menuItemId, -1)}
                      className="flex h-5 w-5 items-center justify-center rounded text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-white/10"
                      aria-label="Decrease"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="min-w-[1.25rem] text-center text-xs font-bold text-gray-900 dark:text-gray-100">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => onUpdateQty(student.studentId, item.menuItemId, 1)}
                      className="flex h-5 w-5 items-center justify-center rounded text-swiggy-orange hover:bg-orange-50 dark:hover:bg-orange-500/15"
                      aria-label="Increase"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <span className="min-w-[3.25rem] text-right text-xs font-bold text-gray-900 dark:text-gray-100">
                    ₹{(item.unitPrice * item.quantity).toFixed(0)}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
