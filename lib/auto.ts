import { addDays, pad, splitDate } from './finance';
import type { Diary } from './types';

/** 自動扣款的一個設定。start 是任何一次扣款日；since 之前的日期不補寫。 */
export type Rule = { item: string; amount: number; cat: string; acct: string; note?: string; every: 1 | 3 | 12; start: string; since: string; off?: boolean };
export type RuleLog = { last?: string; mine?: boolean; err?: string };
export const EVERY: [Rule['every'], string][] = [[1, '每月'], [3, '每季'], [12, '每年']];

export const rulesOf = (d: Diary) => Object.entries((d['meta:auto'] ?? {}) as unknown as Record<string, Rule>).sort((a, b) => a[1].start.slice(8).localeCompare(b[1].start.slice(8)));
export const logOf = (d: Diary) => (d['meta:autolog'] ?? {}) as unknown as Record<string, RuleLog>;

/** 下一次還沒寫入的扣款日（和 Google 端同一套算法）。 */
export function nextDue(r: Rule, log?: RuleLog) {
  const { y, m, day } = splitDate(r.start), before = addDays(r.since, -1), after = log?.last && log.last > before ? log.last : before;
  for (let i = 0; i < 1200; i += r.every) {
    const end = new Date(Date.UTC(y, m + i, 0)), d = `${end.getUTCFullYear()}-${pad(end.getUTCMonth() + 1)}-${pad(Math.min(day, end.getUTCDate()))}`;
    if (d > after) return d;
  }
  return null;
}
export const whenOf = (r: Rule) => { const { m, day } = splitDate(r.start); return r.every === 1 ? `每月 ${day} 號` : r.every === 12 ? `每年 ${m}/${day}` : `每季 ${[0, 3, 6, 9].map((k) => ((m - 1 + k) % 12) + 1).sort((a, b) => a - b).join('、')} 月 ${day} 號`; };
