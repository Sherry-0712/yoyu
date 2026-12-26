'use client';
import { useEffect, useMemo, useState } from 'react';
import { CATEGORY_COLOR } from '@/config/assets';
import { prevMonth, SRC_OPENING, SRC_OTHER, today } from '@/lib/finance';
import { addLater, dropLater, isLater, markOf, PLAN_CARD, planToday } from '@/lib/plan';
import { useStore } from '@/lib/store';
import type { Draft, Rec, Section } from '@/lib/types';
import { Icon } from './icons';
import { PlanAsk } from './PlanAsk';
import { Sheet } from './ui';

type Kind = 'expense' | 'income' | 'other';
const SECTION: Record<Kind, Section> = { expense: 'expense', income: 'income', other: 'available' };
const FALLBACK = {
  expenseCategories: ['餐食', '飲料', '日用品', '娛樂', '交通', '網路', '送禮', '保險', '看診', '其他'],
  expenseAccounts: ['現金', '信用卡-國泰', '信用卡-玉山', '金融卡-Line Bank', 'line pay money'],
  incomeSources: ['薪資收入', SRC_OTHER, '其他'], incomeAccounts: ['現金', '玉山銀行', '台新銀行', 'Line Bank', 'line pay money'],
};
const remember = { get: (k: string) => { try { return localStorage.getItem('yoyu:last:' + k); } catch { return null; } }, set: (k: string, v: string) => { try { localStorage.setItem('yoyu:last:' + k, v); } catch { /* 無妨 */ } } };

export function EntrySheet({ editing, start = 'expense', on, onClose }: { editing?: Rec; start?: 'expense' | 'income'; on?: string; onClose: () => void }) {
  const { view, year, month, peek, save } = useStore();
  const opt = view?.options ?? FALLBACK;
  const [kind, setKind] = useState<Kind>(editing ? (editing.kind === 'expense' ? 'expense' : editing.kind === 'other' ? 'other' : 'income') : start);
  const [amount, setAmount] = useState(editing?.amount != null ? String(editing.amount) : '');
  const [date, setDate] = useState(editing?.date ?? on ?? today());
  const [item, setItem] = useState(editing?.item ?? '');
  const [note, setNote] = useState(editing?.note ?? '');
  const accounts = kind === 'expense' ? opt.expenseAccounts : opt.incomeAccounts;
  const cats = useMemo(() => (kind === 'expense' ? opt.expenseCategories : kind === 'other' ? [SRC_OTHER] : opt.incomeSources.filter((x) => x !== SRC_OPENING && x !== SRC_OTHER)), [kind, opt]);
  const [cat, setCat] = useState(editing?.category ?? '');
  const [acct, setAcct] = useState(editing?.account ?? '');
  const [msg, setMsg] = useState('');
  const category = cats.includes(cat) || (editing && kind !== 'other' && cat === editing.category) ? cat : cats[0];
  const account = accounts.includes(acct) || (editing && acct === editing.account && acct) ? acct : (remember.get(kind) && accounts.includes(remember.get(kind)!) ? remember.get(kind)! : accounts[0]);
  const locked = !!editing?.formula;
  // 記今天的支出、而且一打開就帶入這張卡：當天還沒回答過才問。自己選到這張卡：只要今天還沒切就問。
  // later：按了「晚點再說」，存檔後那筆帳目旁邊會留提醒
  const [ask, setAsk] = useState(false), [later, setLater] = useState(() => !!editing && isLater(markOf(editing)));
  const preset = !editing && kind === 'expense' && account === PLAN_CARD && date === today();
  useEffect(() => { if (preset && !planToday()) setAsk(true); }, [preset]);
  const pickAcct = (a: string) => { setAcct(a); if (kind === 'expense' && a === PLAN_CARD && planToday() !== 'yes') setAsk(true); };

  // 常記的：這個月和上個月記過最多次的品項，付款用最近一次的
  const often = useMemo(() => {
    if (editing) return [];
    const p = prevMonth(year, month), hit = new Map<string, { item: string; cat: string; acct: string; n: number; d: string }>();
    for (const r of [...(peek(p.y, p.m)?.records ?? []), ...(view?.records ?? [])]) {
      if (r.kind !== 'expense' || !r.item || r.amount === null) continue;
      const k = r.item + '|' + r.category, o = hit.get(k), d = r.date ?? '';
      hit.set(k, { item: r.item, cat: r.category, acct: !o || d >= o.d ? r.account : o.acct, n: (o?.n ?? 0) + 1, d: o && o.d > d ? o.d : d });
    }
    return [...hit.values()].sort((a, b) => b.n - a.n || b.d.localeCompare(a.d)).slice(0, 8);
  }, [editing, view, year, month]); // eslint-disable-line react-hooks/exhaustive-deps

  const press = (k: string) => { setMsg(''); setAmount((a) => (k === 'del' ? a.slice(0, -1) : (a + k).replace(/^0+(?=\d)/, '').slice(0, 8))); };
  const submit = () => {
    const n = Number(amount);
    if (!amount || !Number.isFinite(n) || n === 0) return setMsg('先輸入金額');
    if (!date) return setMsg('請選日期');
    const draft: Draft = { section: editing && editing.kind === 'other' && kind === 'other' ? editing.section : SECTION[kind], date, item: item.trim() || category, category, account, amount: n, note: note.trim() };
    const bad = save(draft, editing);
    if (bad) return setMsg(bad);
    if (editing) dropLater(markOf(editing));
    if (later && kind === 'expense' && account === PLAN_CARD) addLater(markOf(draft));
    remember.set(kind, account); onClose();
  };

  return (
    <Sheet title={editing ? '修改紀錄' : '記一筆'} onClose={onClose}>
      <form className="entry" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="seg" role="group" aria-label="類型">
          {([['expense', '支出'], ['income', '收入'], ['other', '其他入帳']] as const).map(([k, t]) => <button type="button" key={k} aria-pressed={kind === k} disabled={locked && kind !== k} onClick={() => setKind(k)}>{t}</button>)}
        </div>
        <label className="amount"><span>金額</span><input inputMode="none" autoFocus={typeof matchMedia !== 'undefined' && matchMedia('(min-width: 900px)').matches} readOnly={locked} value={amount} placeholder="0" onChange={(e) => { setMsg(''); setAmount(e.target.value.replace(/[^\d.\-]/g, '').slice(0, 9)); }} /></label>
        {locked && <p className="notice">這筆金額在試算表是計算式，金額要到試算表修改。</p>}
        {kind === 'expense' && !!often.length && <div className="often" role="group" aria-label="常記的品項"><span>常記</span>
          {often.map((o) => <button type="button" key={o.item + o.cat} aria-pressed={item === o.item && category === o.cat} onClick={() => { setItem(o.item); setCat(o.cat); if (accounts.includes(o.acct)) pickAcct(o.acct); }}>{o.item}</button>)}</div>}
        {kind !== 'other' && <div className="cats" role="group" aria-label="分類">
          {cats.map((c) => <button type="button" key={c} aria-pressed={category === c} style={{ background: CATEGORY_COLOR[c] ?? '#ECE7E1' }} onClick={() => setCat(c)}>{c}</button>)}
        </div>}
        <div className="card fields">
          <label><span>日期</span><input type="date" required value={date} min="2020-01-01" max="2099-12-31" onChange={(e) => setDate(e.target.value)} /></label>
          <label><span>{kind === 'expense' ? '付款' : '入帳'}</span><select value={account} onChange={(e) => pickAcct(e.target.value)}>{[...new Set([account, ...accounts])].filter(Boolean).map((a) => <option key={a}>{a}</option>)}</select></label>
          <label><span>品項</span><input value={item} maxLength={80} placeholder={kind === 'other' ? '誰給的、什麼原因' : category} onChange={(e) => setItem(e.target.value)} /></label>
          <label><span>備註</span><input value={note} maxLength={200} placeholder="店家或想記的事，可不填" onChange={(e) => setNote(e.target.value)} /></label>
        </div>
        {!locked && <div className="keys">{['1', '2', '3', '4', '5', '6', '7', '8', '9', '00', '0', 'del'].map((k) => <button type="button" key={k} aria-label={k === 'del' ? '刪除一位' : k} onClick={() => press(k)}>{k === 'del' ? <Icon n="del" s={26} /> : k}</button>)}</div>}
        <p className="msg" role="alert">{msg}</p>
        <button className="btn big">{editing ? '儲存修改' : '儲存'}</button>
      </form>
      {ask && <PlanAsk onDone={(a) => { setAsk(false); setLater(a === 'later'); }} />}
    </Sheet>
  );
}
