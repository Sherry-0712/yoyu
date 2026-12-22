'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { Action, Done, Draft, MonthView, Op, Period, Rec, YearView } from './types';
import { keyOf, splitDate, sums, today, withPending } from './finance';

/* 所有資料與同步都在這裡。畫面只讀這個 store，不直接連 Google。 */

interface Saved { periods: Period[]; months: Record<string, MonthView>; years: Record<number, YearView>; ops: Op[]; done: Done[]; lastSync: number }
const EMPTY: Saved = { periods: [], months: {}, years: {}, ops: [], done: [], lastSync: 0 };
const KEY = 'yoyu:v1';
const WAIT = [2, 4, 8, 16, 32];
/** 這些是 Google 端明確拒絕，沒有寫入，不需要自動重試 */
const RETRY = new Set(['TIMEOUT', 'GOOGLE', 'BUSY', 'SERVER', 'NETWORK']);

class ApiError extends Error { constructor(public code: string, message: string, public data?: { current: Op['current']; currentId: string | null }) { super(message); } }

async function api<T>(action: string, body: object = {}): Promise<T> {
  let r: Response;
  try { r = await fetch('/api/sheet', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, ...body }) }); }
  catch { throw new ApiError('NETWORK', '目前沒有網路'); }
  const j = await r.json().catch(() => null);
  if (!j) throw new ApiError('SERVER', '伺服器沒有正確回應');
  if (!j.ok) throw new ApiError(j.code ?? 'SERVER', j.message ?? '發生錯誤', j.data);
  return j.data as T;
}

interface Toast { text: string; undo?: () => void }
interface Store {
  ready: boolean; online: boolean; loading: boolean; needLogin: boolean; error: string | null; lastSync: number;
  periods: Period[]; year: number; month: number; view: MonthView | null; ops: Op[]; done: Done[]; toast: Toast | null;
  go(y: number, m: number): void; step(n: number): void; canStep(n: number): boolean;
  refresh(): Promise<void>; loadYear(y: number): Promise<void>; yearView(y: number): YearView | null;
  save(draft: Draft, editing?: Rec): string | null; remove(r: Rec): string | null; exclude(r: Rec, on: boolean): void;
  undo(opId: string): void; retry(opId: string): void; discard(opId: string): void; keepMine(opId: string): void;
  notify(t: Toast | null): void; logout(): Promise<void>;
}
const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error('缺少 Provider'); return s; };

export function Provider({ children }: { children: ReactNode }) {
  const [saved, setSavedState] = useState<Saved>(EMPTY);
  const ref = useRef(saved);
  const [ready, setReady] = useState(false);
  const [online, setOnline] = useState(true);
  const [loading, setLoading] = useState(false);
  const [needLogin, setNeedLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [cur, setCur] = useState(() => { const t = splitDate(today()); return { y: t.y, m: t.m }; });
  const curRef = useRef(cur); curRef.current = cur;
  const seq = useRef(0), busy = useRef(false), lastPoll = useRef(0);

  const set = useCallback((f: (s: Saved) => Saved) => {
    ref.current = f(ref.current); setSavedState(ref.current);
    try { localStorage.setItem(KEY, JSON.stringify(ref.current)); } catch { /* 空間不足時仍可使用，只是關掉後不保留 */ }
  }, []);
  const patchOp = useCallback((id: string, p: Partial<Op>) => set((s) => ({ ...s, ops: s.ops.map((o) => (o.opId === id ? { ...o, ...p } : o)) })), [set]);

  const fail = useCallback((e: unknown) => {
    const x = e instanceof ApiError ? e : new ApiError('SERVER', String(e));
    if (x.code === 'LOGIN') setNeedLogin(true);
    else if (x.code === 'NETWORK') setOnline(false);
    else setError(x.message);
  }, []);

  /* ── 讀取 ── */
  const load = useCallback(async (y: number, m: number, first = false) => {
    const at = seq.current;
    setLoading(true); lastPoll.current = Date.now();
    try {
      if (first || !ref.current.periods.length) {
        const b = await api<{ periods: Period[]; month: MonthView | null }>('bootstrap', { year: y, month: m, fresh: true });
        if (at !== seq.current) { setTimeout(() => load(y, m, first), 1200); return; }
        set((s) => ({ ...s, periods: b.periods, lastSync: Date.now(), months: b.month ? { ...s.months, [keyOf(y, m)]: b.month } : s.months }));
        const has = b.periods.some((p) => p.year === y && p.months.includes(m));
        if (!has) {
          const last = b.periods.filter((p) => p.months.length).at(-1);
          if (last && first) setCur({ y: last.year, m: last.months.at(-1)! });
        }
      } else if (ref.current.periods.some((p) => p.year === y && p.months.includes(m))) {
        const v = await api<MonthView & { unchanged?: boolean }>('getMonth', { year: y, month: m, rev: ref.current.months[keyOf(y, m)]?.rev });
        // 讀取途中如果有寫入，這份就是舊的，不採用
        if (at !== seq.current) return;
        set((s) => ({ ...s, lastSync: Date.now(), months: v.unchanged ? s.months : { ...s.months, [keyOf(y, m)]: v } }));
      }
      setError(null); setOnline(true);
    } catch (e) { fail(e); } finally { setLoading(false); }
  }, [fail, set]);

  const loadYear = useCallback(async (y: number) => {
    const at = seq.current;
    try { const v = await api<YearView>('getYear', { year: y }); if (at === seq.current) set((s) => ({ ...s, years: { ...s.years, [y]: v } })); } catch (e) { fail(e); }
  }, [fail, set]);

  /* ── 寫入：一次送一筆 ── */
  const pump = useCallback(async () => {
    if (busy.current || !navigator.onLine) return;
    const op = ref.current.ops.find((o) => o.state === 'wait' && o.nextAt <= Date.now());
    if (!op) return;
    busy.current = true; seq.current++;
    patchOp(op.opId, { state: 'sending', sent: true });
    try {
      const r = await api<{ id: string | null; warning: string | null; months: MonthView[] }>(op.action, { ...op.body, opId: op.opId });
      set((s) => {
        const months = { ...s.months };
        for (const v of r.months) months[keyOf(v.year, v.month)] = v;
        // 後面排隊的操作如果是同一筆，改用新的編號
        const ops = s.ops.filter((o) => o.opId !== op.opId).map((o) => (r.id && op.body.id && o.body.id === op.body.id
          ? { ...o, body: { ...o.body, id: r.id, year: op.body.toYear ?? o.body.year, month: op.body.toMonth ?? o.body.month } } : o));
        let done = s.done;
        if (op.action === 'undo') done = done.map((d) => (d.opId === op.body.targetOpId ? { ...d, undone: true } : d));
        else if (op.action !== 'setExcluded') done = [{ opId: op.opId, label: op.label, at: Date.now(), year: op.body.toYear ?? op.body.year, month: op.body.toMonth ?? op.body.month }, ...done].slice(0, 30);
        return { ...s, months, ops, done, lastSync: Date.now() };
      });
      if (r.warning) setError(r.warning);
      setOnline(true);
    } catch (e) {
      const x = e as ApiError;
      if (x.code === 'LOGIN') { patchOp(op.opId, { state: 'wait', nextAt: Date.now() + 5000 }); setNeedLogin(true); }
      else if (x.code === 'NETWORK') { patchOp(op.opId, { state: 'wait', nextAt: Date.now() + 5000 }); setOnline(false); }
      else if (x.code === 'CONFLICT') patchOp(op.opId, { state: 'conflict', sent: false, error: x.message, current: x.data?.current ?? null, currentId: x.data?.currentId ?? null });
      else if (RETRY.has(x.code) && op.tries < WAIT.length) patchOp(op.opId, { state: 'wait', tries: op.tries + 1, nextAt: Date.now() + WAIT[op.tries] * 1000, error: x.message });
      else patchOp(op.opId, { state: 'failed', sent: RETRY.has(x.code), error: x.message });
    } finally { busy.current = false; seq.current++; setTimeout(pump, 50); }
  }, [patchOp, set]);

  const push = useCallback((action: Action, label: string, body: Op['body']) => {
    const op: Op = { opId: crypto.randomUUID(), action, label, body, at: Date.now(), state: 'wait', sent: false, tries: 0, nextAt: 0 };
    set((s) => ({ ...s, ops: [...s.ops, op] })); setTimeout(pump, 0);
    return op.opId;
  }, [pump, set]);

  /* ── 啟動與定時檢查 ── */
  useEffect(() => {
    let s = EMPTY;
    try { s = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { /* 讀不到就從頭載入 */ }
    // 上次關掉 App 時正在送的，重新排隊；同一個編號不會重複寫入
    s.ops = s.ops.map((o) => (o.state === 'sending' ? { ...o, state: 'wait', nextAt: 0 } : o));
    ref.current = s; setSavedState(s); setOnline(navigator.onLine); setReady(true);
    if (location.pathname !== '/login') { load(curRef.current.y, curRef.current.m, true); pump(); }
    const look = () => {
      if (document.visibilityState !== 'visible' || location.pathname === '/login') return;
      if (Date.now() - lastPoll.current > 10_000) load(curRef.current.y, curRef.current.m);
      pump();
    };
    const up = () => { setOnline(true); ref.current.ops.forEach((o) => o.state === 'wait' && patchOp(o.opId, { nextAt: 0 })); look(); pump(); };
    const down = () => setOnline(false);
    const poll = setInterval(() => { if (Date.now() - lastPoll.current >= 59_000) look(); }, 5000);
    const send = setInterval(pump, 2000);
    document.addEventListener('visibilitychange', look); addEventListener('focus', look); addEventListener('online', up); addEventListener('offline', down);
    if ('serviceWorker' in navigator && process.env.NODE_ENV === 'production') navigator.serviceWorker.register('/sw.js').catch(() => {});
    return () => { clearInterval(poll); clearInterval(send); document.removeEventListener('visibilitychange', look); removeEventListener('focus', look); removeEventListener('online', up); removeEventListener('offline', down); };
  }, [load, patchOp, pump]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), toast.undo ? 10_000 : 5000); return () => clearTimeout(t); }, [toast]);

  const go = useCallback((y: number, m: number) => { setCur({ y, m }); load(y, m); }, [load]);

  const store = useMemo<Store>(() => {
    const flat = saved.periods.flatMap((p) => p.months.map((m) => ({ y: p.year, m })));
    const i = flat.findIndex((x) => x.y === cur.y && x.m === cur.m);
    const raw = saved.months[keyOf(cur.y, cur.m)] ?? null;
    const has = (y: number, m: number) => !saved.periods.length || saved.periods.some((p) => p.year === y && p.months.includes(m));
    const local = (id: string) => saved.ops.find((o) => 'local:' + o.opId === id);
    const undo = (opId: string) => {
      const waiting = ref.current.ops.find((o) => o.opId === opId);
      if (waiting) {
        if (!waiting.sent) { set((s) => ({ ...s, ops: s.ops.filter((o) => o.opId !== opId) })); setToast({ text: '已復原' }); }
        else setToast({ text: '這筆正在同步，完成後再按一次復原' , undo: () => undo(opId) });
        return;
      }
      const d = ref.current.done.find((x) => x.opId === opId);
      if (d && !d.undone) { push('undo', '復原：' + d.label, { year: d.year, month: d.month, targetOpId: opId }); setToast({ text: '復原中，會同步到試算表' }); }
    };
    return {
      ready, online, loading, needLogin, error, lastSync: saved.lastSync, periods: saved.periods, year: cur.y, month: cur.m,
      view: raw && withPending(raw, saved.ops), ops: saved.ops, done: saved.done, toast,
      go, step: (n) => { const t = flat[i + n]; if (t) go(t.y, t.m); }, canStep: (n) => i >= 0 && !!flat[i + n],
      refresh: async () => { setError(null); await load(cur.y, cur.m, false); const p = await api<{ periods: Period[] }>('bootstrap', { year: 0, month: 0, fresh: true }).catch(() => null); if (p) set((s) => ({ ...s, periods: p.periods })); },
      loadYear,
      yearView: (y) => {
        const v = saved.years[y]; if (!v) return null;
        // 已載入的月份用最新內容（含還沒同步的）取代
        return { ...v, months: v.months.map((m) => { const x = saved.months[keyOf(y, m.month)]; return x ? { ...m, ...sums(withPending(x, saved.ops).records) } : m; }) };
      },
      save: (d, editing) => {
        const t = splitDate(d.date), label = `${d.item || d.category} ${d.amount.toLocaleString('en-US')}`;
        // 只改內容、沒改日期：留在原本的分頁
        const stay = !!editing && editing.date === d.date;
        const y = stay ? cur.y : t.y, m = stay ? cur.m : t.m;
        if (!has(y, m)) return `試算表還沒有 ${y} 年「${m}月」分頁，請先建立再記這天。`;
        const own = editing && local(editing.id);
        if (own) {
          if (own.sent) return '這筆正在同步，等幾秒再改。';
          patchOp(own.opId, { label, body: { ...own.body, year: y, month: m, record: d }, state: 'wait', nextAt: 0 }); setToast({ text: '改好了' }); setTimeout(pump, 0); return null;
        }
        const id = editing
          ? push('updateRecord', '修改 ' + label, { year: cur.y, month: cur.m, id: editing.id, row: editing.row, record: d, toYear: y, toMonth: m })
          : push('addRecord', '新增 ' + label, { year: y, month: m, record: d });
        setToast({ text: editing ? '改好了' : y === cur.y && m === cur.m ? '記好了' : `記好了，放在 ${y} 年 ${m} 月`, undo: () => undo(id) });
        return null;
      },
      remove: (r) => {
        const own = local(r.id);
        if (own) { if (own.sent) return '這筆正在同步，等幾秒再刪。'; set((s) => ({ ...s, ops: s.ops.filter((o) => o !== own && o.opId !== own.opId) })); setToast({ text: '刪掉了' }); return null; }
        const id = push('deleteRecord', `刪除 ${r.item || r.category} ${(r.amount ?? 0).toLocaleString('en-US')}`, { year: cur.y, month: cur.m, id: r.id, row: r.row });
        setToast({ text: '刪掉了', undo: () => undo(id) }); return null;
      },
      exclude: (r, on) => { push('setExcluded', '預算標記', { year: cur.y, month: cur.m, id: r.id, row: r.row, excluded: on }); },
      undo,
      retry: (id) => { patchOp(id, { state: 'wait', tries: 0, nextAt: 0, error: undefined }); setTimeout(pump, 0); },
      discard: (id) => { set((s) => ({ ...s, ops: s.ops.filter((o) => o.opId !== id) })); load(cur.y, cur.m); },
      keepMine: (id) => {
        // 衝突時選「用我的」：以試算表目前那一筆為對象重新送出
        const o = ref.current.ops.find((x) => x.opId === id); if (!o) return;
        set((s) => ({ ...s, ops: s.ops.filter((x) => x.opId !== id) }));
        if (o.currentId) push(o.action, o.label, { ...o.body, id: o.currentId });
        else if (o.action === 'updateRecord' && o.body.record) push('addRecord', o.label, { year: o.body.toYear ?? o.body.year, month: o.body.toMonth ?? o.body.month, record: o.body.record });
      },
      notify: setToast,
      logout: async () => { await fetch('/api/auth', { method: 'DELETE' }).catch(() => {}); try { localStorage.removeItem(KEY); } catch { /* 無妨 */ } location.href = '/login'; },
    };
  }, [saved, cur, ready, online, loading, needLogin, error, toast, go, load, loadYear, patchOp, pump, push, set]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}
