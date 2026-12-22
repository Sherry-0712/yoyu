import { dayOf } from './diary';
import { keyOf, pad } from './finance';
import type { Diary, MonthView } from './types';

/** 月曆每一格的內容。日期寫到別的月份的紀錄放在 away，不硬塞進格子。 */
export function calendarDays(year: number, month: number, view: MonthView | null, diary: Diary) {
  const n = new Date(Date.UTC(year, month, 0)).getUTCDate(), pre = keyOf(year, month);
  const rec = (view?.records ?? []).filter((r) => r.kind !== 'opening' && r.amount !== null && r.date);
  const cells = Array.from({ length: n }, (_, i) => {
    const date = `${pre}-${pad(i + 1)}`, p = dayOf(diary, date), mine = rec.filter((r) => r.date === date);
    const sum = (exp: boolean) => mine.filter((r) => (r.kind === 'expense') === exp).reduce((a, r) => a + r.amount!, 0);
    const written = !!(p.note || p.mood), stickers = p.stickers ?? [];
    return { date, day: i + 1, spent: sum(true), income: sum(false), any: mine.length > 0, written, stickers, event: p.event ?? '', mood: p.mood };
  });
  return { cells, lead: new Date(Date.UTC(year, month - 1, 1)).getUTCDay(), away: rec.filter((r) => !r.date!.startsWith(pre)) };
}
