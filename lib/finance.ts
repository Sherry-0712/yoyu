import type { Draft, Kind, MonthView, Op, Rec } from './types';

export const SRC_OTHER = '他人轉帳/給予';
export const SRC_OPENING = '上月餘額';

export function kindOf(section: Draft['section'], category: string): Kind {
  if (section === 'expense') return 'expense';
  if (category === SRC_OPENING) return 'opening';
  return category === SRC_OTHER ? 'other' : 'income';
}

/** 結餘＝收入－支出。其他入帳、月初餘額都不算進去。 */
export function sums(records: Rec[]) {
  const o = { income: 0, other: 0, expense: 0, categories: {} as Record<string, number>, sources: {} as Record<string, number> };
  for (const r of records) {
    if (r.amount === null) continue;
    if (r.kind === 'income') { o.income += r.amount; const k = r.item || r.category; o.sources[k] = (o.sources[k] ?? 0) + r.amount; }
    else if (r.kind === 'other') o.other += r.amount;
    else if (r.kind === 'expense') { o.expense += r.amount; const k = r.category || '未分類'; o.categories[k] = (o.categories[k] ?? 0) + r.amount; }
  }
  return { ...o, net: o.income - o.expense };
}

/** 有記帳的日期（不含月初餘額、日期寫到別的月份的）。 */
export const recordedDays = (records: Rec[]) => new Set(records.filter((r) => r.kind !== 'opening' && r.amount !== null && r.date && !r.dateMismatch).map((r) => r.date!));

export function budgetRows(view: MonthView) {
  return view.budgets.map((b) => {
    let used = 0, excluded = 0;
    for (const r of view.records) {
      if (r.kind !== 'expense' || r.amount === null || !b.categories.includes(r.category)) continue;
      if (r.excluded) excluded += r.amount; else used += r.amount;
    }
    return { name: b.categories.join('＋'), limit: b.limit, used, excluded, left: b.limit - used };
  });
}

const toRec = (d: Draft, id: string, excluded = false, order = 0): Rec => ({
  ...d, id, row: 1e6 + order, kind: kindOf(d.section, d.category), dateMismatch: false, formula: false, excluded, pending: true,
});

/** 把還沒同步的操作先套在畫面上。 */
export function withPending(view: MonthView, ops: Op[]): MonthView {
  let records = view.records, opening = view.opening;
  for (const op of ops) {
    if (op.state === 'conflict') continue;
    const b = op.body, here = b.year === view.year && b.month === view.month;
    const ty = b.toYear ?? b.year, tm = b.toMonth ?? b.month, there = ty === view.year && tm === view.month;
    if (op.action === 'setOpening' && here && op.state !== 'failed') opening = opening?.map((o) => { const c = b.opening!.find((x) => x.account === o.account); return c ? { ...o, amount: c.amount } : o; });
    if (op.action === 'addRecord' && here) records = [...records, toRec(b.record!, 'local:' + op.opId, false, records.length)];
    if (op.action === 'deleteRecord' && here) records = records.filter((r) => r.id !== b.id);
    if (op.action === 'setExcluded' && here) records = records.map((r) => (r.id === b.id ? { ...r, excluded: !!b.excluded, pending: true } : r));
    if (op.action === 'updateRecord') {
      const old = records.find((r) => r.id === b.id);
      if (here && there) records = records.map((r) => (r.id === b.id ? { ...toRec(b.record!, r.id, r.excluded), row: r.row } : r));
      else if (here) records = records.filter((r) => r.id !== b.id);
      else if (there) records = [...records, toRec(b.record!, b.id!, old?.excluded)];
    }
  }
  return records === view.records && opening === view.opening ? view : { ...view, records, opening };
}

export const newestFirst = (a: Rec, b: Rec) => (b.date ?? '').localeCompare(a.date ?? '') || b.row - a.row;

export const fmt = (n: number) => (n < 0 ? '−' : '') + Math.abs(Math.round(n * 100) / 100).toLocaleString('en-US');
export const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (y: number, m: number) => `${y}-${pad(m)}`;
export const prevMonth = (y: number, m: number) => (m === 1 ? { y: y - 1, m: 12 } : { y, m: m - 1 });
export function today() {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  return p; // YYYY-MM-DD
}
export const splitDate = (d: string) => { const [y, m, day] = d.split('-').map(Number); return { y, m, day }; };
export const weekday = (d: string) => '日一二三四五六'[new Date(d + 'T00:00:00Z').getUTCDay()];
export const shortDate = (d: string) => { const { m, day } = splitDate(d); return `${m}/${day}`; };
export const longDate = (d: string) => { const { y, m, day } = splitDate(d); return `${y}/${m}/${day}`; };
export function addDays(d: string, n: number) { return new Date(new Date(d + 'T00:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10); }
/** 月曆小格子用：一萬以上寫成 1.2萬。 */
export const short = (n: number) => (Math.abs(n) >= 10000 ? `${Math.round(n / 1000) / 10}萬` : fmt(Math.round(n)));
