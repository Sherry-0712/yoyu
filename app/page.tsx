'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { RecordRow } from '@/components/RecordRow';
import { RecordSheet } from '@/components/RecordSheet';
import { openAdd } from '@/components/Shell';
import { Empty, Notices, SyncState, Yuyu } from '@/components/ui';
import { THEMES } from '@/config/themes';
import { addDays, fmt, newestFirst, splitDate, sums, today, weekday } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { Rec } from '@/lib/types';

const hello = (h: number) => (h < 5 ? '夜深了，早點休息' : h < 11 ? '早安，慢慢來就好' : h < 17 ? '午安，慢慢來就好' : h < 22 ? '晚安，今天辛苦了' : '夜深了，早點休息');

export default function Home() {
  const { view, year, month, periods, go, error } = useStore();
  const [open, setOpen] = useState<Rec | null>(null);
  const d = today(), t = splitDate(d), theme = THEMES[t.m];
  // 首頁固定看今天所在的月份
  const hasNow = periods.some((p) => p.year === t.y && p.months.includes(t.m));
  useEffect(() => { if (hasNow && (year !== t.y || month !== t.m)) go(t.y, t.m); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const s = view && sums(view.records);
  const spent = new Set(view?.records.filter((r) => r.kind === 'expense').map((r) => r.date));
  const monday = addDays(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const n = week.filter((x) => spent.has(x)).length;
  const say = !view ? '我去把手帳拿出來。' : spent.has(d) ? '收到，今天的帳幫你貼好了。' : '今天的帳，想到再記也可以喔。';
  const recent = view ? [...view.records].filter((r) => r.kind !== 'opening' && r.amount !== null).sort(newestFirst).slice(0, 5) : [];
  return (
    <div className="page home">
      <header className="head"><div><p>{t.y} 年 {t.m} 月 {t.day} 日　星期{weekday(d)}</p><h1>{hello(Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Taipei' }).format(new Date())))}</h1></div>
        <span className="stamp" style={{ color: theme.deep, borderColor: theme.deep }}><span>{theme.name.slice(0, -2)}</span><span>{theme.name.slice(-2)}</span></span></header>
      <SyncState />
      <Notices />
      <section className="card diary">
        <i className="tape" style={{ background: theme.soft }} />
        <div className="talk"><div className="frame"><Yuyu size={116} bust /></div><div><p className="bubble">{say}</p><p className="name">柚柚</p></div></div>
        <div className="sum">
          <div className="sum-top"><span>{month} 月結餘</span><Link href="/review">看月度回顧</Link></div>
          <strong>{s ? fmt(s.net) : '—'}</strong>
          <div className="two"><button className="box in" onClick={() => openAdd('income')} aria-label="記一筆收入"><span>收入</span><b>{s ? fmt(s.income) : '—'}</b><em>＋</em></button><button className="box out" onClick={() => openAdd('expense')} aria-label="記一筆支出"><span>支出</span><b>{s ? fmt(s.expense) : '—'}</b><em>＋</em></button></div>
          {!!s?.other && <p className="fine">另有其他入帳 {fmt(s.other)}，不算進結餘</p>}
        </div>
      </section>
      <section className="card weekbox"><span>這週記了 {n} 天</span><div className="dots">{week.map((x) => <i key={x} className={spent.has(x) ? 'on' : x > d ? 'later' : ''} title={x}><span>{weekday(x)}</span></i>)}</div></section>
      <section className="recent"><div className="line"><h2>最近幾筆</h2><Link href="/ledger">全部紀錄</Link></div>
        {recent.map((r) => <RecordRow key={r.id} r={r} withDate onOpen={setOpen} />)}
        {view && !recent.length && <Empty><b>{month} 月還是空白頁</b><span>按「記一筆」寫下第一筆。</span></Empty>}
        {!view && !error && <p className="fine">載入中</p>}
      </section>
      {open && <RecordSheet rec={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
