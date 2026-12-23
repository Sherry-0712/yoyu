'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { BookCover, useBook } from '@/components/BookCover';
import { CalendarImage } from '@/components/CalendarImage';
import { DayPanel } from '@/components/DayPanel';
import { Stk, StickerSheet } from '@/components/diary';
import { Empty, MonthSwitch, Notices, OldScript, SyncState } from '@/components/ui';
import { STICKERS } from '@/config/stickers';
import { owned } from '@/components/Collector';
import { THEMES } from '@/config/themes';
import { calendarDays } from '@/lib/calendar';
import { gotStickers } from '@/lib/diary';
import { fmt, short, shortDate, sums, today } from '@/lib/finance';
import { useStore } from '@/lib/store';

export default function Calendar() {
  const { view, year, month, diary, error, loading, periods } = useStore();
  const now = today(), theme = THEMES[month];
  const [pick, setPick] = useState<string | null>(now), [book, setBook] = useState(false), [pic, setPic] = useState(false);
  const panel = useRef<HTMLDivElement>(null), inside = useRef<HTMLDivElement>(null), cover = useBook(year, month);
  useEffect(() => {
    const b = document.body.style; b.setProperty('--paper', theme.paper); b.setProperty('--dot', theme.soft);
    return () => { b.removeProperty('--paper'); b.removeProperty('--dot'); };
  }, [theme]);
  const { cells, lead, away } = calendarDays(year, month, view, diary);
  const sel = cells.some((c) => c.date === pick) ? pick : null;
  const s = view && sums(view.records);
  const choose = (d: string) => { setPick(d); if (matchMedia('(max-width: 1099px)').matches) setTimeout(() => panel.current?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 30); };
  const missing = !!periods.length && !periods.some((p) => p.year === year && p.months.includes(month));
  return (
    <div className="page wide cal-page">
      <header className="head"><div><p style={{ color: theme.deep }}>{theme.name}手帳</p><h1>我的生活月曆</h1></div>{cover.open && !cover.moving && <button className="btn line small" onClick={() => { scrollTo(0, 0); cover.turnTo('close'); }}>合上手帳</button>}</header>
      <SyncState /><MonthSwitch /><OldScript /><Notices />
      <div className="binder">
      {(!cover.open || cover.moving) && <BookCover year={year} month={month} moving={cover.moving} onOpen={() => { cover.turnTo('open'); setTimeout(() => inside.current?.focus({ preventScroll: true }), 30); }} />}
      {(cover.open || cover.moving) && <div className="cal-wrap" ref={inside} tabIndex={-1}>
        <div className="cal-left">
          <section className="card cal" style={{ borderColor: theme.soft }}><i className="tape" style={{ background: theme.soft }} />
            <div className="cal-week" aria-hidden="true">{[...'日一二三四五六'].map((w) => <span key={w}>{w}</span>)}</div>
            <div className="cal-grid">
              {Array.from({ length: lead }, (_, i) => <span key={'x' + i} />)}
              {cells.map((c) => (
                <button key={c.date} className={c.date === now ? 'now' : undefined} aria-pressed={c.date === sel} style={c.date === sel ? { borderColor: theme.deep, background: theme.paper } : undefined} onClick={() => choose(c.date)}
                  aria-label={[shortDate(c.date), c.event, c.spent && `支出 ${fmt(c.spent)}`, c.income && `入帳 ${fmt(c.income)}`, c.written && '有寫小記', c.stickers.length && `貼紙 ${c.stickers.length} 張`, !c.any && '沒有紀錄'].filter(Boolean).join('，')}>
                  <span className="d">{c.day}{c.written && <i style={{ background: theme.deep }} />}</span>
                  <span className="m">{c.stickers.length ? c.stickers.map((x) => <Stk key={x} id={x} size={c.stickers.length > 1 ? 20 : 26} />) : c.any ? <i className="seal" style={{ borderColor: theme.deep, background: theme.soft }} /> : null}</span>
                  {!!c.event && <span className="ev" style={{ color: theme.deep }}>{c.event}</span>}
                  {!!c.spent && <span className="amt">{short(c.spent)}</span>}
                  {!!c.income && <span className="amt c-in">+{short(c.income)}</span>}
                </button>))}
            </div>
          </section>
          {!view && !error && !missing && loading && <p className="fine">載入中</p>}
          {missing && <Empty><b>{month} 月還是空白頁</b><span>試算表有「{month}月」分頁之後，這裡就會出現。</span></Empty>}
          {s && <div className="cal-sum"><div><span>收入</span><b className="c-in">{fmt(s.income)}</b></div><div><span>支出</span><b className="c-out">{fmt(s.expense)}</b></div><div><span>結餘</span><b>{fmt(s.net)}</b></div></div>}
          {!!away.length && <p className="notice">有 {away.length} 筆記在 {month} 月分頁，但日期寫別的月份：{away.slice(0, 3).map((r) => `${r.item || r.category}（${shortDate(r.date!)}）`).join('、')}。總計有算進去，月曆格子不會顯示。</p>}
          <Link href="/review" className="btn line as">看 {month} 月回顧</Link>
          <div className="two"><button className="btn line" onClick={() => setBook(true)}>貼紙本 {owned(gotStickers(diary)).length}/{STICKERS.length}</button><button className="btn line" onClick={() => setPic(true)}>存成圖片</button></div>
        </div>
        <div ref={panel} className="cal-right">{sel ? <DayPanel key={sel} date={sel} /> : <Empty><b>點一天看看</b><span>可以看當天的紀錄、寫小記、貼貼紙。</span></Empty>}</div>
      </div>}
      {!cover.open && !cover.moving && <p className="fine center tap">點一下封面，打開這個月的手帳</p>}
      </div>
      {book && <StickerSheet onClose={() => setBook(false)} />}
      {pic && <CalendarImage onClose={() => setPic(false)} />}
    </div>
  );
}
