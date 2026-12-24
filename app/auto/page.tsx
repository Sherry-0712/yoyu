'use client';
import { useState } from 'react';
import { Empty, Notices, Sheet, SyncState } from '@/components/ui';
import { EVERY, logOf, nextDue, rulesOf, whenOf, type Rule } from '@/lib/auto';
import { fmt, longDate, today } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { Patch } from '@/lib/types';

export default function Auto() {
  const { diary, view, saveDiary } = useStore(), rules = rulesOf(diary), log = logOf(diary), [edit, setEdit] = useState<string | null>(null);
  const put = (id: string, r: Partial<Rule> | null, label: string) => saveDiary('meta:auto', { [id]: r as Patch | null }, label);
  const now = edit ? rules.find(([id]) => id === edit)?.[1] : undefined;
  return (
    <div className="page">
      <header className="head"><h1>自動扣款</h1></header>
      <SyncState /><Notices />
      <p className="fine">訂閱、電話費、保險這類固定扣款，到了那天會自動寫一筆到試算表，不用打開 App。</p>
      {view && !view.auto && <p className="notice">Google 端還是舊版，更新 Apps Script 之後才會自動寫入。</p>}
      {rules.map(([id, r]) => { const l = log[id], n = nextDue(r, l); return (
        <section key={id} className={r.off ? 'card rule off' : 'card rule'}>
          <div className="line"><b>{r.item}</b><strong>{fmt(r.amount)}</strong></div>
          <p>{whenOf(r)}・{r.cat}・{r.acct}{r.note && <><br />備註：{r.note}</>}</p>
          <p className="fine">{r.off ? '已暫停' : n && n <= today() ? '等待寫入' : `下次 ${n ? longDate(n) : '—'}`}{l?.last && `　上次 ${longDate(l.last)}${l.mine ? '（你已經記過，沒有重複寫）' : ''}`}</p>
          {l?.err && !r.off && <p className="c-over">還沒寫進去：{l.err}</p>}
          <div className="two"><button className="btn line" onClick={() => put(id, r.off ? { off: null as never, since: today() } : { off: true }, `${r.item}自動扣款`)}>{r.off ? '重新開始' : '暫停'}</button><button className="btn line" onClick={() => setEdit(id)}>修改</button></div>
        </section>); })}
      {!rules.length && <Empty><b>還沒有自動扣款</b><span>例如每月 6 號的 YT。</span></Empty>}
      <button className="btn big" onClick={() => setEdit('')}>新增自動扣款</button>
      {edit !== null && <RuleSheet key={edit} old={now} onClose={() => setEdit(null)} onDelete={() => { put(edit, null, `刪除${now?.item}自動扣款`); setEdit(null); }}
        onSave={(r) => { put(edit || Math.random().toString(36).slice(2, 12).padEnd(8, '0'), r, `${r.item}自動扣款`); setEdit(null); }} />}
    </div>
  );
}

function RuleSheet({ old, onSave, onDelete, onClose }: { old?: Rule; onSave: (r: Rule) => void; onDelete: () => void; onClose: () => void }) {
  const { view } = useStore(), opt = view?.options;
  const [r, setR] = useState<Omit<Rule, 'amount'> & { amount: string }>(old ? { ...old, amount: String(old.amount) } : { item: '', amount: '', cat: '娛樂', acct: '信用卡-國泰', note: '', every: 1, start: today(), since: today() });
  const [msg, setMsg] = useState(''), [sure, setSure] = useState(false);
  const set = (p: Partial<typeof r>) => { setMsg(''); setR((o) => ({ ...o, ...p })); };
  const pick = (list: string[] | undefined, v: string) => [...new Set([v, ...(list ?? [])])].map((x) => <option key={x}>{x}</option>);
  const n = r.start ? nextDue({ ...r, amount: 0 }) : null;
  const save = () => {
    const amount = Number(r.amount);
    if (!r.item.trim()) return setMsg('請填品項');
    if (!r.amount || !Number.isFinite(amount) || amount <= 0) return setMsg('請填金額');
    if (!r.start) return setMsg('請選扣款日');
    onSave({ ...r, item: r.item.trim(), note: r.note?.trim() ?? '', amount });
  };
  return (
    <Sheet title={old ? '修改自動扣款' : '新增自動扣款'} onClose={onClose}>
      <form className="entry" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div className="card fields">
          <label><span>品項</span><input value={r.item} maxLength={80} placeholder="例如 YT" onChange={(e) => set({ item: e.target.value })} /></label>
          <label><span>金額</span><input inputMode="decimal" value={r.amount} placeholder="0" onChange={(e) => set({ amount: e.target.value.replace(/[^\d.]/g, '').slice(0, 9) })} /></label>
          <label><span>頻率</span><select value={r.every} onChange={(e) => set({ every: Number(e.target.value) as Rule['every'] })}>{EVERY.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
          <label><span>扣款日</span><input type="date" required value={r.start} min="2020-01-01" max="2099-12-31" onChange={(e) => set({ start: e.target.value })} /></label>
          <label><span>分類</span><select value={r.cat} onChange={(e) => set({ cat: e.target.value })}>{pick(opt?.expenseCategories, r.cat)}</select></label>
          <label><span>付款</span><select value={r.acct} onChange={(e) => set({ acct: e.target.value })}>{pick(opt?.expenseAccounts, r.acct)}</select></label>
          <label><span>備註</span><input value={r.note} maxLength={200} placeholder="會一起寫進試算表，可不填" onChange={(e) => set({ note: e.target.value })} /></label>
        </div>
        <p className="fine">扣款日選任何一次的日期都可以，之後照頻率算。{n && `會從 ${longDate(n)} 開始寫，更早的不會補。`}</p>
        <p className="msg" role="alert">{msg}</p>
        <button className="btn big">儲存</button>
        {old && (sure ? <div className="two"><button type="button" className="btn line" onClick={() => setSure(false)}>先不要</button><button type="button" className="btn" onClick={onDelete}>確定刪除</button></div> : <button type="button" className="link" onClick={() => setSure(true)}>刪除這個設定</button>)}
        {old && sure && <p className="fine">已經寫進試算表的紀錄會留著。</p>}
      </form>
    </Sheet>
  );
}
