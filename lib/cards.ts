import { addDays, pad, prevMonth, splitDate } from './finance';
import type { MonthView } from './types';

/** 信用卡結帳日。due：結帳日加幾天是繳款截止日。account 要和試算表的付款方式一樣。 */
export const CARDS = [
  { account: '信用卡-國泰', name: '國泰 CUBE 卡', close: 17, due: 16 },
  { account: '信用卡-玉山', name: '玉山熊本熊雙幣卡', close: 7, due: 15 },
];

export type Ym = { y: number; m: number };
const at = (p: Ym, day: number) => `${p.y}-${pad(p.m)}-${pad(day)}`;

/** 結帳日當天的消費算在這一期。用消費日期估算，銀行實際以入帳日為準。 */
export function cycle(card: (typeof CARDS)[number], d: string) {
  const { y, m, day } = splitDate(d), now = { y, m }, next = m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
  const lastP = day > card.close ? now : prevMonth(y, m), prevP = prevMonth(lastP.y, lastP.m);
  const last = at(lastP, card.close);
  return { prev: at(prevP, card.close), last, due: addDays(last, card.due), next: at(day > card.close ? next : now, card.close), months: [prevP, lastP, now, next].filter((p, i, a) => a.findIndex((q) => q.y === p.y && q.m === p.m) === i) };
}
/** 某張卡在 (from, to] 之間刷了多少 */
export const spentOn = (views: MonthView[], account: string, from: string, to: string) =>
  views.flatMap((v) => v.records).reduce((n, r) => (r.kind === 'expense' && r.account === account && r.amount !== null && r.date && r.date > from && r.date <= to ? n + r.amount : n), 0);
