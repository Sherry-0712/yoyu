'use client';
import Link from 'next/link';
import { daysIn, noteOf } from '@/lib/diary';
import { THEMES } from '@/config/themes';
import { MOODS } from '@/config/stickers';
import { fmt, keyOf, pad, recordedDays, shortDate, weekday } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { YearView } from '@/lib/types';
import { markOpen } from './BookCover';
import { AutoText, Mood, Stk } from './diary';

type Days = ReturnType<typeof daysIn>;
function Moods({ days }: { days: Days }) {
  const n = MOODS.map((m) => ({ ...m, n: days.filter((d) => d.mood === m.id).length })).filter((m) => m.n);
  return n.length ? <div className="mood-sum">{n.map((m) => <span key={m.id}><Mood id={m.id} size={30} /><b>{m.n}</b><small>{m.name}</small></span>)}</div> : null;
}
function Stickers({ days, max }: { days: Days; max: number }) {
  const c: Record<string, number> = {}; days.forEach((d) => d.stickers?.forEach((s) => { c[s] = (c[s] ?? 0) + 1; }));
  const list = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, max);
  return list.length ? <div className="stk-sum">{list.map(([id, n]) => <span key={id}><Stk id={id} size={44} />{n > 1 && <small>×{n}</small>}</span>)}</div> : null;
}
const Events = ({ days }: { days: Days }) => { const e = days.filter((d) => d.event); return e.length ? <ul className="events">{e.map((d) => <li key={d.date}><span>{shortDate(d.date)}</span>{d.event}</li>)}</ul> : null; };

export function MonthDiary() {
  const { year, month, view, diary, saveDiary } = useStore();
  const pre = keyOf(year, month), days = daysIn(diary, pre), notes = days.filter((d) => d.note);
  const by: Record<string, number> = {};
  view?.records.forEach((r) => { if (r.kind === 'expense' && r.amount && r.date?.startsWith(pre)) by[r.date] = (by[r.date] ?? 0) + r.amount; });
  const top = Object.entries(by).sort((a, b) => b[1] - a[1])[0], n = view ? [...recordedDays(view.records)].length : 0;
  return (
    <section className="card pad book">{THEMES[month].art?.cover && <img className="book-cover" src={THEMES[month].art!.cover} alt="" loading="lazy" />}<h2>{month} 月的手帳</h2>
      <p>{n ? `這個月有 ${n} 天記了帳` : '這個月還沒有記帳'}{notes.length ? `，寫了 ${notes.length} 天小記` : ''}。{top && `花最多的一天是 ${shortDate(top[0])}（星期${weekday(top[0])}），${fmt(top[1])}。`}</p>
      <Stickers days={days} max={12} /><Moods days={days} /><Events days={days} />
      {!!notes.length && <details><summary>看這個月的小記</summary>{notes.map((d) => <div key={d.date} className="note"><b>{shortDate(d.date)}</b><p>{d.note}</p></div>)}</details>}
      <h3>寫給這個月的自己</h3>
      <AutoText key={pre} rows={3} max={300} label={`寫給 ${month} 月的自己`} placeholder="這個月過得如何？下個月想怎麼過？" value={noteOf(diary, 'month:' + pre)} onSave={(v) => saveDiary('month:' + pre, { note: v || null }, `${month} 月的回顧`)} />
      <Link href="/calendar" onClick={() => markOpen(year, month)}>打開 {month} 月的月曆</Link>
    </section>
  );
}

export function YearDiary({ yv }: { yv: YearView }) {
  const { diary, saveDiary } = useStore();
  const y = yv.year, days = daysIn(diary, String(y)), notes = days.filter((d) => d.note).length;
  const known = yv.months.some((m) => m.days !== undefined), n = yv.months.reduce((a, m) => a + (m.days ?? 0), 0);
  const used = yv.months.filter((m) => m.expense > 0), hi = [...used].sort((a, b) => b.expense - a.expense)[0], save = [...yv.months].filter((m) => m.income > 0).sort((a, b) => (b.income - b.expense) - (a.income - a.expense))[0];
  const words = yv.months.map((m) => ({ m: m.month, t: noteOf(diary, `month:${y}-${pad(m.month)}`) })).filter((x) => x.t);
  return (
    <section className="card pad book year-book"><h2>{y} 年的手帳</h2>
      <p>{known && `這一年記了 ${n} 天帳${notes ? `，寫了 ${notes} 天小記` : ''}。`}{hi && `支出最多的是 ${hi.month} 月。`}{save && used.length > 1 && `結餘最多的是 ${save.month} 月，留下 ${fmt(save.income - save.expense)}。`}</p>
      <Stickers days={days} max={18} /><Moods days={days} /><Events days={days} />
      {!!words.length && <><h3>每個月寫給自己的話</h3>{words.map((w) => <div key={w.m} className="note"><b>{w.m} 月</b><p>{w.t}</p></div>)}</>}
      <h3>寫給 {y} 年的自己</h3>
      <AutoText key={y} rows={3} max={500} label={`寫給 ${y} 年的自己`} placeholder="這一年最想記住的事" value={noteOf(diary, 'year:' + y)} onSave={(v) => saveDiary('year:' + y, { note: v || null }, `${y} 年的回顧`)} />
    </section>
  );
}
