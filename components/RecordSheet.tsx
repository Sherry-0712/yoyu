'use client';
import { useState } from 'react';
import { fmt, shortDate, weekday } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { Rec } from '@/lib/types';
import { EntrySheet } from './EntrySheet';
import { Sheet } from './ui';

export function RecordSheet({ rec, onClose }: { rec: Rec; onClose: () => void }) {
  const { month, remove, exclude, view } = useStore();
  const [edit, setEdit] = useState(false), [ask, setAsk] = useState(false), [msg, setMsg] = useState('');
  const now = view?.records.find((r) => r.id === rec.id) ?? rec;
  if (edit) return <EntrySheet editing={now} onClose={onClose} />;
  const rows = [['日期', now.date ? `${shortDate(now.date)} 星期${weekday(now.date)}` : '沒有日期'], [now.kind === 'expense' ? '類別' : '來源', now.category], [now.kind === 'expense' ? '付款' : '入帳', now.account], ['備註', now.note]];
  return (
    <Sheet title={now.item || now.category || '紀錄'} onClose={onClose}>
      <div className="detail-amount">{now.amount === null ? '待填' : fmt(now.amount)}</div>
      {now.dateMismatch && <p className="notice">日期是 {shortDate(now.date!)}，但這筆記在 {month} 月分頁。統計會算在 {month} 月。</p>}
      <dl className="card detail">{rows.filter((r) => r[1]).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      {now.kind === 'expense' && !now.id.startsWith('local:') && <label className="check card"><input type="checkbox" checked={now.excluded} onChange={(e) => exclude(now, e.target.checked)} /><span>不計入預算<small>例如機票。總支出仍會計算。</small></span></label>}
      <p className="msg" role="alert">{msg}</p>
      {ask ? (
        <div className="ask card"><p>要刪除這筆嗎？試算表的紀錄也會一起刪除，10 秒內可以復原。</p><div className="two"><button className="btn line" onClick={() => setAsk(false)}>先不要</button><button className="btn" onClick={() => { const bad = remove(now); if (bad) { setMsg(bad); setAsk(false); } else onClose(); }}>刪除</button></div></div>
      ) : (
        <div className="two"><button className="btn line" onClick={() => setAsk(true)}>刪除</button><button className="btn" onClick={() => setEdit(true)}>修改</button></div>
      )}
    </Sheet>
  );
}
