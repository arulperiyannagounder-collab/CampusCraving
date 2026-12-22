import { useMemo, useState } from 'react';
import { Calendar, Flame, Leaf } from 'lucide-react';
import { build12WeekHeatmap, StreakMode, StreakStats } from '../services/streakEngine';

interface StreakCalendarCardProps {
  zeroWaste: StreakStats;
  orderStreak: StreakStats;
}

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function StreakCalendarCard({ zeroWaste, orderStreak }: StreakCalendarCardProps) {
  const [mode, setMode] = useState<StreakMode>('zero-waste');
  const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

  const activeStats = mode === 'zero-waste' ? zeroWaste : orderStreak;
  const weeks = useMemo(() => build12WeekHeatmap(activeStats, mode), [activeStats, mode]);

  const milestoneTarget = mode === 'zero-waste' ? 5 : 7;
  const milestoneProgress = Math.min(activeStats.currentStreak, milestoneTarget);
  const milestonePct = Math.round((milestoneProgress / milestoneTarget) * 100);
  const milestoneText =
    mode === 'zero-waste'
      ? '5-day streak unlocks ₹25 Bonus Swiggy Money'
      : '7-day streak unlocks Free Delivery on Snacks';

  const getCellStyle = (level: 0 | 1 | 2 | 3, isFuture: boolean) => {
    if (isFuture) {
      return 'opacity-30 bg-[#F3F4F6] dark:bg-[#242428]';
    }
    if (level === 0) {
      return 'bg-[#F3F4F6] dark:bg-[#242428]';
    }
    if (mode === 'zero-waste') {
      if (level === 1) return 'bg-[#BBF7D0] dark:bg-emerald-900/60';
      if (level === 2) return 'bg-[#34D399] dark:bg-emerald-600';
      return 'bg-[#059669] dark:bg-emerald-500';
    }
    if (level === 1) return 'bg-[#FED7AA] dark:bg-orange-900/60';
    if (level === 2) return 'bg-[#FB923C] dark:bg-orange-600';
    return 'bg-[#FC8019] dark:bg-[#FC8019]';
  };

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-[#1a1a1d]">
      {/* Header + Mode Toggle Pill */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl ${
              mode === 'zero-waste'
                ? 'bg-emerald-50 text-[#059669] dark:bg-emerald-950/50 dark:text-emerald-400'
                : 'bg-orange-50 text-[#FC8019] dark:bg-orange-500/15'
            }`}
          >
            {mode === 'zero-waste' ? (
              <Leaf className="h-4.5 w-4.5" />
            ) : (
              <Flame className="h-4.5 w-4.5" />
            )}
          </div>
          <div>
            <h2 className="text-sm font-extrabold text-gray-900 dark:text-gray-100">
              Streak &amp; Activity Heatmap
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {hoveredLabel ||
                (mode === 'orders'
                  ? 'Order any daily meal or snack (even ₹25 chai) to keep your streak alive.'
                  : 'Last 12 weeks of campus activity')}
            </p>
          </div>
        </div>

        {/* Toggle Pill */}
        <div className="inline-flex rounded-xl border border-gray-200 bg-gray-50 p-1 dark:border-gray-700 dark:bg-[#242428]">
          <button
            type="button"
            onClick={() => setMode('zero-waste')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              mode === 'zero-waste'
                ? 'bg-white text-[#059669] shadow-sm dark:bg-[#1a1a1d] dark:text-emerald-400'
                : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }`}
          >
            Zero-Waste Streak
          </button>
          <button
            type="button"
            onClick={() => setMode('orders')}
            className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
              mode === 'orders'
                ? 'bg-white text-[#FC8019] shadow-sm dark:bg-[#1a1a1d]'
                : 'text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-100'
            }`}
          >
            Daily Campus Streak
          </button>
        </div>
      </div>

      {/* Dynamic Stats Row */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className="rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 dark:border-gray-700 dark:bg-[#242428]">
          <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
            Current Streak
          </p>
          <p
            className={`mt-0.5 text-lg font-extrabold ${
              mode === 'zero-waste'
                ? 'text-[#059669] dark:text-emerald-400'
                : 'text-[#FC8019]'
            }`}
          >
            {activeStats.currentStreak} {activeStats.currentStreak === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 dark:border-gray-700 dark:bg-[#242428]">
          <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Max Streak</p>
          <p className="mt-0.5 text-lg font-extrabold text-gray-900 dark:text-gray-100">
            {activeStats.maxStreak} {activeStats.maxStreak === 1 ? 'day' : 'days'}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-gray-50/70 px-3.5 py-2.5 dark:border-gray-700 dark:bg-[#242428]">
          <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">
            Total Active Days
          </p>
          <p className="mt-0.5 text-lg font-extrabold text-gray-900 dark:text-gray-100">
            {activeStats.totalActiveDays}
          </p>
        </div>
      </div>

      {/* Reward Milestone Pill */}
      <div
        className={`mt-3 rounded-xl border px-3.5 py-2.5 ${
          mode === 'zero-waste'
            ? 'border-emerald-200/80 bg-[#ECFDF5] dark:border-emerald-900/40 dark:bg-emerald-950/30'
            : 'border-orange-200/80 bg-[#FFF7ED] dark:border-orange-900/40 dark:bg-orange-500/10'
        }`}
      >
        <div className="flex items-center justify-between gap-2 text-xs">
          <span
            className={`font-semibold ${
              mode === 'zero-waste'
                ? 'text-[#059669] dark:text-emerald-300'
                : 'text-[#C25A0A] dark:text-orange-300'
            }`}
          >
            {milestoneText}
          </span>
          <span
            className={`shrink-0 font-extrabold ${
              mode === 'zero-waste'
                ? 'text-[#059669] dark:text-emerald-400'
                : 'text-[#FC8019]'
            }`}
          >
            {milestoneProgress} / {milestoneTarget} days
          </span>
        </div>
        <div
          className={`mt-2 h-1.5 w-full overflow-hidden rounded-full ${
            mode === 'zero-waste'
              ? 'bg-emerald-200/70 dark:bg-emerald-950'
              : 'bg-orange-200/70 dark:bg-orange-950/60'
          }`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              mode === 'zero-waste' ? 'bg-[#059669]' : 'bg-[#FC8019]'
            }`}
            style={{ width: `${milestonePct}%` }}
          />
        </div>
      </div>

      {/* 12-Week LeetCode-style Heatmap Grid */}
      <div className="mt-5 overflow-x-auto pb-1">
        <div className="inline-flex items-start gap-2">
          {/* Day-of-week labels */}
          <div className="grid grid-rows-7 gap-1.5 pr-1 text-[10px] font-medium text-gray-400 dark:text-gray-500">
            {DAY_LABELS.map((day, idx) => (
              <span key={day} className="flex h-3.5 items-center leading-none">
                {idx % 2 === 1 ? day : ''}
              </span>
            ))}
          </div>

          {/* 12 Week Columns */}
          <div className="flex gap-1.5">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="grid grid-rows-7 gap-1.5">
                {week.map((cell) => (
                  <div
                    key={cell.dateKey}
                    title={cell.label}
                    aria-label={cell.label}
                    onMouseEnter={() => setHoveredLabel(cell.label)}
                    onMouseLeave={() => setHoveredLabel(null)}
                    className={`h-3.5 w-3.5 rounded-[3px] transition-transform hover:scale-125 ${getCellStyle(
                      cell.level,
                      cell.isFuture
                    )}`}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-3 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
        <span className="inline-flex items-center gap-1">
          <Calendar className="h-3.5 w-3.5" />
          12-week rolling window
        </span>
        <div className="flex items-center gap-1.5">
          <span>Less</span>
          <span className="h-3 w-3 rounded-[3px] bg-[#F3F4F6] dark:bg-[#242428]" />
          <span
            className={`h-3 w-3 rounded-[3px] ${
              mode === 'zero-waste'
                ? 'bg-[#BBF7D0] dark:bg-emerald-900/60'
                : 'bg-[#FED7AA] dark:bg-orange-900/60'
            }`}
          />
          <span
            className={`h-3 w-3 rounded-[3px] ${
              mode === 'zero-waste'
                ? 'bg-[#34D399] dark:bg-emerald-600'
                : 'bg-[#FB923C] dark:bg-orange-600'
            }`}
          />
          <span
            className={`h-3 w-3 rounded-[3px] ${
              mode === 'zero-waste'
                ? 'bg-[#059669] dark:bg-emerald-500'
                : 'bg-[#FC8019]'
            }`}
          />
          <span>More</span>
        </div>
      </div>
    </section>
  );
}
