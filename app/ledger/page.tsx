'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Icon } from '@/components/icons';
import { RecordRow } from '@/components/RecordRow';
import { RecordSheet } from '@/components/RecordSheet';
import { Empty, MonthSwitch, Notices, SheetLink, SyncState } from '@/components/ui';
import { fmt, newestFirst, shortDate, sums, weekday } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { Rec } from '@/lib/types';

const KINDS = [['all', '全部'], ['expense', '支出'], ['income', '收入'], ['other', '其他入帳']] as const;

export default function Ledger() {
  const { view, month, year, error, periods, loading } = useStore();
  const [q, setQ] = useState(''), [kind, setKind] = useState<string>('all'), [cat, setCat] = useState(''), [old, setOld] = useState(false), [open, setOpen] = useState<Rec | null>(null);
  const all = useMemo(() => (view?.records ?? []).filter((r) => r.kind !== 'opening'), [view]);
  const cats = [...new Set(all.filter((r) => kind === 'all' || r.kind === kind).map((r) => r.category))];
  const list = useMemo(() => {
    const w = q.trim().toLowerCase();
    const x = all.filter((r) => (kind === 'all' || r.kind === kind) && (!cat || r.category === cat) && (!w || [r.item, r.note, r.account, r.category, String(r.amount)].some((v) => v.toLowerCase().includes(w)))).sort(newestFirst);
    return old ? x.reverse() : x;
  }, [all, q, kind, cat, old]);
  const days = useMemo(() => { const m = new Map<string, Rec[]>(); list.forEach((r) => m.set(r.date ?? '', [...(m.get(r.date ?? '') ?? []), r])); return [...m]; }, [list]);
  const total = sums(list), filtered = !!(q || cat || kind !== 'all');
  const exists = periods.some((p) => p.year === year && p.months.includes(month));
  return (
    <div className="page">
      <header className="head"><h1>我的記帳本</h1><SheetLink className="btn line small as">開 {month} 月試算表</SheetLink></header>
      <SyncState /><MonthSwitch /><Notices />
      <div className="tools">
        <input type="search" aria-label="搜尋紀錄" placeholder="搜尋品項、店家、金額" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="sq" aria-label={old ? '改成新的在前' : '改成舊的在前'} onClick={() => setOld(!old)}><span className={old ? 'flip' : ''}><Icon n="sort" /></span></button>
      </div>
      <div className="chips" role="group" aria-label="篩選類型">{KINDS.map(([k, t]) => <button key={k} aria-pressed={kind === k} onClick={() => { setKind(k); setCat(''); }}>{t}</button>)}
        <select aria-label="篩選分類" value={cat} onChange={(e) => setCat(e.target.value)}><option value="">所有分類</option>{cats.map((c) => <option key={c}>{c}</option>)}</select></div>
      <Link href="/auto" className="link autolink">自動扣款設定</Link>
      {filtered && <p className="fine">找到 {list.length} 筆{total.expense ? `，支出 ${fmt(total.expense)}` : ''}{total.income ? `，收入 ${fmt(total.income)}` : ''}{total.other ? `，其他入帳 ${fmt(total.other)}` : ''}</p>}
      <div className="days">
        {days.map(([d, rs]) => { const e = sums(rs).expense; return (
          <section key={d}><div className="line"><h2>{d ? shortDate(d) : '沒有日期'}{d && <small>星期{weekday(d)}</small>}</h2>{!!e && <span>支出 {fmt(e)}</span>}</div>
            <div className="card rows">{rs.map((r) => <RecordRow key={r.id} r={r} onOpen={setOpen} />)}</div></section>); })}
      </div>
      {view && !list.length && <Empty><b>{filtered ? '沒有符合的紀錄' : `${month} 月還是空白頁`}</b><span>{filtered ? '換個關鍵字，或清除篩選看看。' : '按「記一筆」寫下第一筆。'}</span></Empty>}
      {!view && !error && <p className="fine">{!loading && !exists && periods.length ? `試算表還沒有 ${year} 年 ${month} 月的分頁。` : '載入中'}</p>}
      {open && <RecordSheet rec={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
