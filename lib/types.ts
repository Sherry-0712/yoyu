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
/** 某個帳戶的「上月餘額」；amount 是 null 代表試算表還沒填 */
export interface Opening { account: string; amount: number | null; formula: boolean; rows: number }
export interface OpeningChange { account: string; amount: number | null; was: number | null }
export interface MonthView {
  /** Google 端是舊版時沒有 */
  opening?: Opening[];
  /** Google 端支援自動扣款 */
  auto?: boolean;
  year: number; month: number; records: Rec[]; balances: Record<string, number>; budgets: Budget[];
  sheetExpense: number; options: Options; warnings: string[]; rev: string;
}
/** id、gids（月份 → 分頁編號）用來打開試算表；Google 端是舊版時沒有這兩個 */
export interface Period { year: number; months: number[]; id?: string; gids?: Record<string, number> }
export interface MonthSum {
  month: number; income: number; other: number; expense: number; categories: Record<string, number>; warnings: string[]; days?: number;
}
export interface YearView { year: number; months: MonthSum[] }

export type Action = 'addRecord' | 'updateRecord' | 'deleteRecord' | 'setExcluded' | 'setOpening' | 'createMonth' | 'runAuto' | 'undo' | 'saveDiary';
export interface Op {
  opId: string; action: Action; label: string; at: number;
  body: {
    year: number; month: number; id?: string; row?: number; record?: Draft; toYear?: number; toMonth?: number;
    opening?: OpeningChange[]; excluded?: boolean; targetOpId?: string; key?: string; patch?: Patch | null;
  };
  state: 'wait' | 'sending' | 'failed' | 'conflict';
  /** 已經送出過、不確定 Google 那邊有沒有寫進去 */
  sent: boolean; tries: number; nextAt: number; error?: string;
  current?: (Draft & { amount: number | null }) | null; currentId?: string | null;
}
export interface Done { opId: string; label: string; at: number; year: number; month: number; undone?: boolean }

/* ── 手帳（存在「日日有餘_手帳資料」，和記帳試算表分開） ── */
export type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
export type Patch = { [k: string]: Json };
export type Diary = Record<string, Patch>;
export interface DayPage { mood?: string; event?: string; note?: string; stickers?: string[] }
export interface Deposit { d: string; n: number; t?: string }
export interface Wish {
  name: string; target: number; due?: string; kind?: 'total' | 'month'; color?: number; at: string; done?: string;
  deposits?: Record<string, Deposit>;
}
