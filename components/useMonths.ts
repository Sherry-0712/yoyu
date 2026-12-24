'use client';
import { useEffect } from 'react';
import { keyOf } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { Ym } from '@/lib/cards';
import type { MonthView } from '@/lib/types';

/** 這次打開 App 已經重新讀過的月份 */
const asked = new Set<string>();

/** 其他月份的內容；沒有分頁的月份不會出現。還沒讀到時 ready 是 false。 */
export function useMonths(list: Ym[]) {
  const { periods, peek, fetchMonth, ready } = useStore();
  const have = list.filter((p) => periods.some((x) => x.year === p.y && x.months.includes(p.m))), key = have.map((p) => keyOf(p.y, p.m)).join();
  useEffect(() => {
    if (!ready) return;
    for (const p of have) { const k = keyOf(p.y, p.m); if (!asked.has(k)) { asked.add(k); fetchMonth(p.y, p.m).then((ok) => { if (!ok) asked.delete(k); }); } }
  }, [ready, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const views = have.map((p) => peek(p.y, p.m)).filter((v): v is MonthView => !!v);
  return { views, ready: !!periods.length && views.length === have.length, have };
}
