import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../context/AppContext';
import { BackendMessSkipRow, fetchMessPassSkips } from '../services/apiService';
import { buildOrderStreak, buildZeroWasteStreak, StreakStats } from '../services/streakEngine';

export function useDualStreaks() {
  const { currentUser, backendOrders, individualOrders, groupOrders } = useApp();
  const studentId = currentUser?.studentId || 'STU001';
  const storageKey = `swiggy_mess_pass_skipped_${studentId}`;

  const [skips, setSkips] = useState<BackendMessSkipRow[]>([]);
  const [fallbackIds, setFallbackIds] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey) || '[]');
    } catch {
      return [];
    }
  });
  const [loading, setLoading] = useState(false);

  const loadMessSkips = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchMessPassSkips(studentId);
      setSkips(res.skips || []);
    } catch {
      try {
        setFallbackIds(JSON.parse(localStorage.getItem(storageKey) || '[]'));
      } catch {
        setFallbackIds([]);
      }
    } finally {
      setLoading(false);
    }
  }, [studentId, storageKey]);

  useEffect(() => {
    loadMessSkips();
  }, [loadMessSkips]);

  useEffect(() => {
    const onUpdated = () => {
      try {
        setFallbackIds(JSON.parse(localStorage.getItem(storageKey) || '[]'));
      } catch {
        // ignore
      }
      loadMessSkips();
    };
    window.addEventListener('messpass-updated', onUpdated);
    return () => window.removeEventListener('messpass-updated', onUpdated);
  }, [loadMessSkips, storageKey]);

  const zeroWaste: StreakStats = useMemo(
    () => buildZeroWasteStreak(skips, fallbackIds),
    [skips, fallbackIds]
  );

  const orderStreak: StreakStats = useMemo(
    () => buildOrderStreak({ backendOrders, individualOrders, groupOrders }),
    [backendOrders, individualOrders, groupOrders]
  );

  return {
    zeroWaste,
    orderStreak,
    loading,
    refreshStreaks: loadMessSkips,
  };
}
