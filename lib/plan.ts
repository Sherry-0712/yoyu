import { useSyncExternalStore } from 'react';
import { today } from './finance';

/** 選到這個付款方式時，提醒切換信用卡方案。名稱要和試算表裡的一樣。 */
export const PLAN_CARD = '信用卡-國泰';
export type Answer = 'yes' | 'no';
const KEY = 'yoyu:plan', LATER = 'yoyu:plan-later';
const read = (k: string) => { try { return localStorage.getItem(k) ?? ''; } catch { return ''; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* 存不了就下次再問 */ } };

/** 今天在這台裝置上的回答；隔天重新問。 */
export const planToday = (): Answer | null => { const [d, a] = read(KEY).split('|'); return d === today() ? (a as Answer) : null; };

/* 按「晚點再說」的帳目。紀錄的編號同步後會變，所以用內容認；只存在這台裝置，不寫進試算表。 */
type Entry = { date: string | null; item: string; category: string; amount: number | null };
export const markOf = (r: Entry) => [r.date, r.item, r.category, r.amount].join('|');
const subs = new Set<() => void>();
const list = (): string[] => { try { const v = JSON.parse(read(LATER) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; } };
const put = (v: string[]) => { write(LATER, JSON.stringify(v.slice(-60))); subs.forEach((f) => f()); };
export const addLater = (m: string) => put([...list().filter((x) => x !== m), m]);
export const dropLater = (m: string) => { if (list().includes(m)) put(list().filter((x) => x !== m)); };
export const isLater = (m: string) => list().includes(m);
export const useLater = (m: string) => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => isLater(m), () => false);

/** 今天切過了：今天其他還沒回答的帳目也一起消掉。 */
export function answerPlan(a: Answer, date: string) {
  if (date === today()) write(KEY, `${date}|${a}`);
  if (a === 'yes') put(list().filter((x) => !x.startsWith(date + '|')));
}
