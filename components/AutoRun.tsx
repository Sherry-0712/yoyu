'use client';
import { useEffect } from 'react';
import { logOf, nextDue, rulesOf } from '@/lib/auto';
import { today } from '@/lib/finance';
import { useStore } from '@/lib/store';

/** 這次打開 App 已經請 Google 端檢查過的內容 */
let sent = '';
/** 有到期還沒寫入的自動扣款，就請 Google 端現在寫；平常由每天凌晨的排程處理。 */
export function AutoRun() {
  const { diary, view, periods, runAuto, lastSync } = useStore(), d = today(), log = logOf(diary);
  const due = view?.auto && lastSync ? rulesOf(diary).filter(([id, r]) => { const n = !r.off && nextDue(r, log[id]); return n && n <= d && periods.some((p) => p.year === +n.slice(0, 4) && p.months.includes(+n.slice(5, 7))); }).map(([id, r]) => id + nextDue(r, log[id]) + r.amount) : [];
  const key = due.length ? d + due.join() : '';
  useEffect(() => { if (key && key !== sent) { sent = key; runAuto(); } }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}
