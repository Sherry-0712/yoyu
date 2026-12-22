'use client';
import { useState } from 'react';
import { MOODS } from '@/config/stickers';
import { dayOf } from '@/lib/diary';
import { fmt, newestFirst, shortDate, weekday } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { Rec } from '@/lib/types';
import { AutoText, Mood, Stk, StickerSheet } from './diary';
import { RecordRow } from './RecordRow';
import { RecordSheet } from './RecordSheet';
import { openAdd } from './Shell';

export function DayPanel({ date }: { date: string }) {
  const { view, diary, saveDiary } = useStore();
  const [open, setOpen] = useState<Rec | null>(null), [book, setBook] = useState(false);
  const page = dayOf(diary, date), key = 'day:' + date, name = shortDate(date);
  const list = (view?.records ?? []).filter((r) => r.date === date && r.kind !== 'opening' && r.amount !== null).sort((a, b) => -newestFirst(a, b));
  const total = (exp: boolean) => list.filter((r) => (r.kind === 'expense') === exp).reduce((a, r) => a + r.amount!, 0);
  const out = total(false), spent = total(true);
  return (
    <section className="card day" id="day" aria-label={`${name} 的手帳`}>
      <div className="line"><h2>{name}　星期{weekday(date)}</h2><button className="link" onClick={() => openAdd('expense', date)}>在這天記一筆</button></div>
      {!!list.length && <p className="fine">{[spent && `支出 ${fmt(spent)}`, out && `入帳 ${fmt(out)}`].filter(Boolean).join('　')}</p>}
      {list.length ? <div>{list.map((r) => <RecordRow key={r.id} r={r} onOpen={setOpen} />)}</div> : <p className="fine">這天沒有記帳，空著也沒關係。</p>}

      <h3>貼紙</h3>
      <div className="day-stk">
        {(page.stickers ?? []).map((s) => <Stk key={s} id={s} size={52} />)}
        <button className="btn line small" onClick={() => setBook(true)}>{page.stickers?.length ? '更換貼紙' : '貼貼紙'}</button>
      </div>
      <h3>今天的心情</h3>
      <div className="moods" role="group" aria-label="心情">{MOODS.map((m) => <button key={m.id} aria-pressed={page.mood === m.id} onClick={() => saveDiary(key, { mood: page.mood === m.id ? null : m.id }, `${name} 的心情`)}><Mood id={m.id} size={34} /><span>{m.name}</span></button>)}</div>
      <h3>生活小記</h3>
      <AutoText key={key + 'e'} label="紀念日或事件" placeholder="紀念日或特別的事，會顯示在月曆上" max={30} value={page.event ?? ''} onSave={(v) => saveDiary(key, { event: v || null }, `${name} 的事件`)} />
      <AutoText key={key + 'n'} label="備註" rows={4} placeholder="今天過得怎麼樣？" max={500} value={page.note ?? ''} onSave={(v) => saveDiary(key, { note: v || null }, `${name} 的小記`)} />
      <p className="fine">寫完會自動儲存。</p>
      {open && <RecordSheet rec={open} onClose={() => setOpen(null)} />}
      {book && <StickerSheet date={date} onClose={() => setBook(false)} />}
    </section>
  );
}
