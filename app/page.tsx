'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { markOpen } from '@/components/BookCover';
import { BudgetCard, CardBills } from '@/components/HomeMoney';
import { NewMonth } from '@/components/NewMonth';
import { OpeningCard, OpeningLink } from '@/components/Opening';
import { RecordRow } from '@/components/RecordRow';
import { RecordSheet } from '@/components/RecordSheet';
import { openAdd } from '@/components/Shell';
import { Empty, Notices, SheetLink, SyncState, Yuyu } from '@/components/ui';
import { stampOf, THEMES } from '@/config/themes';
import { addDays, fmt, newestFirst, splitDate, sums, today, weekday } from '@/lib/finance';
import { dayOf, savedIn, wishesOf } from '@/lib/diary';
import { gameOf, levelOf, nameOf, wearing, xpOf } from '@/lib/game';
import { useStore } from '@/lib/store';
import type { Rec } from '@/lib/types';

const hello = (h: number) => (h < 5 ? '夜深了，早點休息' : h < 11 ? '早安，慢慢來就好' : h < 17 ? '午安，慢慢來就好' : h < 22 ? '晚安，今天辛苦了' : '夜深了，早點休息');

export default function Home() {
  const { view, year, month, periods, go, error, diary, ops } = useStore();
  const [open, setOpen] = useState<Rec | null>(null);
  const d = today(), t = splitDate(d), theme = THEMES[t.m];
  // 首頁固定看今天所在的月份
  const hasNow = periods.some((p) => p.year === t.y && p.months.includes(t.m));
  useEffect(() => { if (hasNow && (year !== t.y || month !== t.m)) go(t.y, t.m); }, [hasNow]); // eslint-disable-line react-hooks/exhaustive-deps
  const s = view && sums(view.records);
  const spent = new Set(view?.records.filter((r) => r.kind === 'expense').map((r) => r.date));
  const monday = addDays(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const n = week.filter((x) => spent.has(x)).length;
  const say = !view ? '我去把手帳拿出來。' : spent.has(d) ? '收到，今天的帳幫你貼好了。' : '今天的帳，想到再記也可以喔。';
  const wish = wishesOf(diary).find((w) => !w.done), got = wish && savedIn(wish, d.slice(0, 7)), page = dayOf(diary, d);
  const g = gameOf(diary), fit = wearing(g, t.m);
  const pose = spent.has(d) ? 'write' : t.m >= 11 || t.m <= 2 ? 'drink' : 'stand';
  const recent = view ? [...view.records].filter((r) => r.kind !== 'opening' && r.amount !== null).sort(newestFirst).slice(0, 5) : [];
  return (
    <div className="page home">
      <header className="head"><div><p>{t.y} 年 {t.m} 月 {t.day} 日　星期{weekday(d)}</p><h1>{hello(Number(new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hour12: false, timeZone: 'Asia/Taipei' }).format(new Date())))}</h1></div>
        <img className="stamp" src={stampOf(t.m)} alt={`${t.m} 月主題：${theme.name}`} width={78} height={78} /></header>
      <SyncState />
      <Notices />
      <NewMonth />
      <section className="card diary">
        <i className="tape" style={{ background: theme.soft }} />
        <div className="talk"><div className="frame"><Yuyu size={116} bust pose={pose} src={fit.id === 'base' ? undefined : spent.has(d) ? fit.play : fit.stand} /></div><div><p className="bubble">{say}</p><Link href="/world" className="name">{nameOf(diary)}　Lv. {levelOf(xpOf(g)).lv}</Link></div></div>
        <div className="sum">
          <div className="sum-top"><span>{month} 月結餘</span><Link href="/review">看月度回顧</Link></div>
          <strong>{s ? fmt(s.net) : '—'}</strong>
          <div className="two"><button className="box in" onClick={() => openAdd('income')} aria-label="記一筆收入"><span>收入</span><b>{s ? fmt(s.income) : '—'}</b><em>＋</em></button><button className="box out" onClick={() => openAdd('expense')} aria-label="記一筆支出"><span>支出</span><b>{s ? fmt(s.expense) : '—'}</b><em>＋</em></button></div>
          {!!s?.other && <p className="fine">另有其他入帳 {fmt(s.other)}，不算進結餘</p>}
        </div>
      </section>
      <OpeningCard />
      {!!view && !!Object.keys(view.balances).length && <section className="card purse"><div className="line"><h2>目前餘額</h2><OpeningLink /></div>
        <dl>{Object.entries(view.balances).map(([k, v]) => <div key={k}><dt>{k}</dt><dd className={v < 0 ? 'c-out' : undefined}>{fmt(v)}</dd></div>)}</dl>
        {!!ops.length && <p className="fine">還有 {ops.length} 筆沒同步，同步後會更新餘額。</p>}</section>}
      <BudgetCard />
      <CardBills />
      <section className="card weekbox"><span>這週記了 {n} 天</span><div className="dots">{week.map((x) => <i key={x} className={spent.has(x) ? 'on' : x > d ? 'later' : ''} title={x}><span>{weekday(x)}</span></i>)}</div></section>
      <div className="two tiles">
        <Link href="/calendar" className="card" onClick={() => markOpen(t.y, t.m)}><small>今天的小記</small><span>{page.note || page.event || '寫一句話、貼張貼紙'}</span></Link>
        <Link href="/wishes" className="card"><small>{wish ? wish.name : '願望清單'}</small>{got ? <><span>{got.full ? '達成了' : `${got.pct}%`}</span><i className="prog"><i style={{ width: `${got.pct}%` }} /></i></> : <span>許一個願望</span>}</Link>
      </div>
      <section className="recent"><div className="line"><h2>最近幾筆</h2><Link href="/ledger">全部紀錄</Link></div>
        {recent.map((r) => <RecordRow key={r.id} r={r} withDate onOpen={setOpen} />)}
        {view && !recent.length && <Empty><b>{month} 月還是空白頁</b><span>按「記一筆」寫下第一筆。</span></Empty>}
        {!view && !error && <p className="fine">載入中</p>}
      </section>
      <SheetLink className="to-sync show">打開 {month} 月的 Google 試算表</SheetLink>
      <Link href="/settings" className="to-sync">同步、復原與登出</Link>
      {open && <RecordSheet rec={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
