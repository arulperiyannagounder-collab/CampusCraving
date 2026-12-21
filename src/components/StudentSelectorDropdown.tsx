import { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { RecipientDraft } from '../types/campus';
import { normalizeStudentId } from '../services/orderEngine';

interface StudentSelectorDropdownProps {
  drafts: RecipientDraft[];
  selectedStudentId: string;
  onSelect: (studentId: string) => void;
}

export function StudentSelectorDropdown({
  drafts,
  selectedStudentId,
  onSelect,
}: StudentSelectorDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selected =
    drafts.find(
      (d) => normalizeStudentId(d.student.studentId) === normalizeStudentId(selectedStudentId)
    ) || drafts[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  if (!selected) return null;

  const selectedTotalQty = selected.items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <div ref={containerRef} className="relative mt-2.5">
      {/* Trigger Button */}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition focus:outline-none ${
          isOpen
            ? 'border-[#fc8019] bg-white ring-2 ring-[#fc8019]/15 dark:bg-[#242428]'
            : 'border-gray-200 bg-white hover:border-gray-300 focus:border-[#fc8019] focus:ring-2 focus:ring-[#fc8019]/15 dark:border-gray-700 dark:bg-[#242428] dark:hover:border-gray-600'
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 font-extrabold text-gray-900 dark:text-gray-100">
            {selected.student.studentId}
          </span>
          <span className="truncate font-semibold text-gray-700 dark:text-gray-300">
            — {selected.student.name}
          </span>
          <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 text-[11px] font-bold text-[#fc8019] dark:bg-orange-500/15">
            {selectedTotalQty} {selectedTotalQty === 1 ? 'item' : 'items'}
          </span>
        </div>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-[#fc8019]' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu List */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute left-0 right-0 z-30 mt-1.5 max-h-60 overflow-y-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg dark:border-gray-700 dark:bg-[#1a1a1d]"
        >
          {drafts.map((d) => {
            const isSelected =
              normalizeStudentId(d.student.studentId) ===
              normalizeStudentId(selected.student.studentId);
            const itemCount = d.items.reduce((sum, i) => sum + i.quantity, 0);

            return (
              <button
                key={d.student.studentId}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onSelect(d.student.studentId);
                  setIsOpen(false);
                }}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs transition ${
                  isSelected
                    ? 'bg-orange-50 font-semibold text-[#fc8019] dark:bg-orange-500/15'
                    : 'text-gray-800 hover:bg-orange-50 hover:text-[#fc8019] dark:text-gray-200 dark:hover:bg-orange-500/10 dark:hover:text-[#fc8019]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className="shrink-0 font-bold">{d.student.studentId}</span>
                  <span className="truncate">— {d.student.name}</span>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isSelected
                        ? 'bg-white/80 text-[#fc8019] dark:bg-[#242428]'
                        : 'bg-gray-100 text-gray-600 dark:bg-[#242428] dark:text-gray-400'
                    }`}
                  >
                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                  </span>
                </div>

                {isSelected && <Check className="h-4 w-4 shrink-0 text-[#fc8019]" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
