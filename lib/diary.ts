import type { DayPage, Deposit, Diary, Json, Patch, Wish } from './types';

export const isMap = (v: unknown): v is Patch => !!v && typeof v === 'object' && !Array.isArray(v);

/** 和 Code.gs 的 merge_ 相同：null 刪除、物件往下合併、其他取代。 */
export function merge(old: Patch, patch: Patch): Patch {
  const out = { ...old };
  for (const [k, p] of Object.entries(patch)) {
    let v: Json = p;
    if (isMap(v)) { v = merge(isMap(out[k]) ? (out[k] as Patch) : {}, v); if (!Object.keys(v).length) v = null; }
    if (v === null) delete out[k]; else out[k] = v;
  }
  return out;
}

/** 合併兩次還沒送出的修改；null（刪除）要保留。 */
export function combine(a: Patch | null, b: Patch | null): Patch | null {
  if (!a || !b) return b;
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) out[k] = isMap(v) && isMap(out[k]) ? { ...(out[k] as Patch), ...v } : v;
  return out;
}

export const dayOf = (d: Diary, date: string) => (d['day:' + date] ?? {}) as DayPage;
export const noteOf = (d: Diary, key: string) => String(d[key]?.note ?? '');
export const gotStickers = (d: Diary) => (d['meta:stickers']?.got ?? {}) as Record<string, string>;
/** 某年或某月（前綴 YYYY 或 YYYY-MM）寫過的每一天，由舊到新。 */
export const daysIn = (d: Diary, prefix: string) => Object.keys(d).filter((k) => k.startsWith('day:' + prefix)).sort().map((k) => ({ date: k.slice(4), ...(d[k] as DayPage) }));

export const wishesOf = (d: Diary) => Object.keys(d).filter((k) => k.startsWith('wish:') && d[k].name).map((k) => ({ key: k, ...(d[k] as unknown as Wish) })).sort((a, b) => a.at.localeCompare(b.at));
export const depositsOf = (w: Wish) => Object.entries(w.deposits ?? {}).map(([id, x]) => ({ id, ...(x as Deposit) })).sort((a, b) => b.d.localeCompare(a.d));
/** 只加總親手存入的紀錄。每月目標只算當月。 */
export function savedIn(w: Wish, month: string) {
  const sum = depositsOf(w).filter((x) => w.kind !== 'month' || x.d.startsWith(month)).reduce((a, x) => a + x.n, 0);
  const pct = w.target > 0 ? Math.floor((sum / w.target) * 100) : 0;
  return { sum, left: Math.max(0, w.target - sum), pct: Math.max(0, Math.min(100, pct)), full: sum >= w.target };
}
