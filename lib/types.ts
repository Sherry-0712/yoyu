export type Section = 'income' | 'available' | 'expense';
export type Kind = 'income' | 'other' | 'opening' | 'expense';

export interface Draft {
  section: Section; date: string; item: string; category: string; account: string; amount: number; note: string;
}
export interface Rec extends Omit<Draft, 'date' | 'amount'> {
  id: string; row: number; kind: Kind; date: string | null; amount: number | null;
  dateMismatch: boolean; formula: boolean; excluded: boolean; pending?: boolean;
}
export interface Budget { limit: number; categories: string[] }
export interface Options {
  expenseCategories: string[]; expenseAccounts: string[]; incomeSources: string[]; incomeAccounts: string[];
}
export interface MonthView {
  year: number; month: number; records: Rec[]; balances: Record<string, number>; budgets: Budget[];
  sheetExpense: number; options: Options; warnings: string[]; rev: string;
}
export interface Period { year: number; months: number[] }
export interface MonthSum {
  month: number; income: number; other: number; expense: number; categories: Record<string, number>; warnings: string[];
}
export interface YearView { year: number; months: MonthSum[] }

export type Action = 'addRecord' | 'updateRecord' | 'deleteRecord' | 'setExcluded' | 'undo';
export interface Op {
  opId: string; action: Action; label: string; at: number;
  body: {
    year: number; month: number; id?: string; row?: number; record?: Draft; toYear?: number; toMonth?: number;
    excluded?: boolean; targetOpId?: string;
  };
  state: 'wait' | 'sending' | 'failed' | 'conflict';
  /** 已經送出過、不確定 Google 那邊有沒有寫進去 */
  sent: boolean; tries: number; nextAt: number; error?: string;
  current?: (Draft & { amount: number | null }) | null; currentId?: string | null;
}
export interface Done { opId: string; label: string; at: number; year: number; month: number; undone?: boolean }
