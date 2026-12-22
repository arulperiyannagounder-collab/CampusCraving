import { BackendMessSkipRow, BackendOrderRow } from './apiService';
import { IndividualOrder, ParentOrder } from '../types/campus';

export type StreakMode = 'zero-waste' | 'orders';

export interface StreakStats {
  currentStreak: number;
  maxStreak: number;
  totalActiveDays: number;
  totalCount: number;
  dayCounts: Record<string, number>;
  dayCredits: Record<string, number>;
}

export interface HeatmapCell {
  dateKey: string;
  label: string;
  count: number;
  credit: number;
  level: 0 | 1 | 2 | 3;
  isFuture: boolean;
}

export function toLocalDateKey(input: Date | string): string {
  const d = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
  }
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export function formatReadableDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function computeStreakFromCounts(
  dayCounts: Record<string, number>,
  today: Date = new Date()
): { currentStreak: number; maxStreak: number; totalActiveDays: number; totalCount: number } {
  const activeKeys = Object.keys(dayCounts)
    .filter((k) => dayCounts[k] > 0)
    .sort();

  const totalActiveDays = activeKeys.length;
  const totalCount = activeKeys.reduce((sum, k) => sum + dayCounts[k], 0);

  if (totalActiveDays === 0) {
    return { currentStreak: 0, maxStreak: 0, totalActiveDays: 0, totalCount: 0 };
  }

  // Max streak across all sorted active dates
  let maxStreak = 1;
  let running = 1;
  for (let i = 1; i < activeKeys.length; i++) {
    const prev = new Date(activeKeys[i - 1] + 'T00:00:00');
    const curr = new Date(activeKeys[i] + 'T00:00:00');
    const diffDays = Math.round((curr.getTime() - prev.getTime()) / 86400000);
    if (diffDays === 1) {
      running += 1;
      if (running > maxStreak) maxStreak = running;
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  // Current streak ending today (or yesterday if today has no activity yet)
  const todayKey = toLocalDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = toLocalDateKey(yesterday);

  let anchor: Date | null = null;
  if ((dayCounts[todayKey] || 0) > 0) {
    anchor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  } else if ((dayCounts[yesterdayKey] || 0) > 0) {
    anchor = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
  }

  let currentStreak = 0;
  if (anchor) {
    const cursor = new Date(anchor);
    while ((dayCounts[toLocalDateKey(cursor)] || 0) > 0) {
      currentStreak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
  }

  return { currentStreak, maxStreak, totalActiveDays, totalCount };
}

export function buildZeroWasteStreak(
  skips: BackendMessSkipRow[],
  fallbackSkippedIds: string[] = [],
  today: Date = new Date()
): StreakStats {
  const dayCounts: Record<string, number> = {};
  const dayCredits: Record<string, number> = {};

  if (skips.length > 0) {
    for (const row of skips) {
      const key = row.created_at ? toLocalDateKey(row.created_at) : toLocalDateKey(today);
      dayCounts[key] = (dayCounts[key] || 0) + 1;
      dayCredits[key] = (dayCredits[key] || 0) + Number(row.credit_amount || 0);
    }
  } else if (fallbackSkippedIds.length > 0) {
    const key = toLocalDateKey(today);
    dayCounts[key] = fallbackSkippedIds.length;
    dayCredits[key] = fallbackSkippedIds.length * 50;
  }

  const summary = computeStreakFromCounts(dayCounts, today);
  return {
    ...summary,
    dayCounts,
    dayCredits,
  };
}

export function buildOrderStreak(
  params: {
    backendOrders?: BackendOrderRow[];
    individualOrders?: IndividualOrder[];
    groupOrders?: ParentOrder[];
  },
  today: Date = new Date()
): StreakStats {
  const dayCounts: Record<string, number> = {};
  const seenIds = new Set<string>();

  for (const bo of params.backendOrders || []) {
    if (bo.id && seenIds.has(bo.id)) continue;
    if (bo.id) seenIds.add(bo.id);
    const key = bo.created_at ? toLocalDateKey(bo.created_at) : toLocalDateKey(today);
    dayCounts[key] = (dayCounts[key] || 0) + 1;
  }

  for (const io of params.individualOrders || []) {
    if (io.orderId && seenIds.has(io.orderId)) continue;
    if (io.orderId) seenIds.add(io.orderId);
    const key = toLocalDateKey(io.createdAt);
    dayCounts[key] = (dayCounts[key] || 0) + 1;
  }

  for (const go of params.groupOrders || []) {
    if (go.parentOrderId && seenIds.has(go.parentOrderId)) continue;
    if (go.parentOrderId) seenIds.add(go.parentOrderId);
    const key = toLocalDateKey(go.createdAt);
    dayCounts[key] = (dayCounts[key] || 0) + 1;
  }

  const summary = computeStreakFromCounts(dayCounts, today);
  return {
    ...summary,
    dayCounts,
    dayCredits: {},
  };
}

export function build12WeekHeatmap(
  stats: StreakStats,
  mode: StreakMode,
  today: Date = new Date()
): HeatmapCell[][] {
  const todayMidnight = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  // End of current week (Saturday)
  const endOfWeek = new Date(todayMidnight);
  endOfWeek.setDate(todayMidnight.getDate() + (6 - todayMidnight.getDay()));

  // Start 12 weeks (84 days) back from endOfWeek
  const startDate = new Date(endOfWeek);
  startDate.setDate(endOfWeek.getDate() - 83);

  const weeks: HeatmapCell[][] = [];
  const cursor = new Date(startDate);

  for (let w = 0; w < 12; w++) {
    const col: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const dateKey = toLocalDateKey(cursor);
      const isFuture = cursor.getTime() > todayMidnight.getTime();
      const count = isFuture ? 0 : stats.dayCounts[dateKey] || 0;
      const credit = isFuture ? 0 : stats.dayCredits[dateKey] || 0;

      let level: 0 | 1 | 2 | 3 = 0;
      if (count >= 3) level = 3;
      else if (count === 2) level = 2;
      else if (count === 1) level = 1;

      const readable = formatReadableDate(dateKey);
      let label = readable;
      if (mode === 'zero-waste') {
        label =
          count > 0
            ? `${readable} • ${count} ${count === 1 ? 'meal' : 'meals'} swapped • ₹${credit} saved`
            : `${readable} • No meals swapped`;
      } else {
        label =
          count > 0
            ? `${readable} • ${count} ${count === 1 ? 'order' : 'orders'} placed`
            : `${readable} • No orders placed`;
      }

      col.push({
        dateKey,
        label,
        count,
        credit,
        level,
        isFuture,
      });
      cursor.setDate(cursor.getDate() + 1);
    }
    weeks.push(col);
  }

  return weeks;
}
