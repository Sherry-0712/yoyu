'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_ON_DAY, MOOD, STICKER, STICKERS, stickerSvg, type Sticker } from '@/config/stickers';
import { gotStickers } from '@/lib/diary';
import { longDate, splitDate } from '@/lib/finance';
import { useStore } from '@/lib/store';
import { owned } from './Collector';
import { Sheet } from './ui';

export function Stk({ id, size = 40 }: { id: string; size?: number }) {
  const s = STICKER[id]; if (!s) return null;
  return s.img ? <img className="stk" src={s.img} alt="" width={size} height={size} /> : <span className="stk" aria-hidden="true" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: stickerSvg(s, size) }} />;
}
export function Mood({ id, size = 28 }: { id: string; size?: number }) {
  const m = MOOD[id]; if (!m) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill={m.color} stroke="#66544A" strokeWidth="1.300" /><circle cx="8.600" cy="10" r="1.100" fill="#66544A" /><circle cx="15.400" cy="10" r="1.100" fill="#66544A" /><path d={m.d} fill={id === 'great' ? '#fff' : 'none'} stroke="#66544A" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/** 邊寫邊存：停筆約一秒、離開欄位、或關掉頁面時存檔。 */
export function AutoText({ value, onSave, label, placeholder, max, rows }: { value: string; onSave: (v: string) => void; label: string; placeholder: string; max: number; rows?: number }) {
  const [text, setText] = useState<string | null>(null);
  const live = useRef<string | null>(null), save = useRef(onSave), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  save.current = onSave;
  const flush = useCallback(() => { clearTimeout(timer.current); if (live.current !== null) { save.current(live.current.trim()); live.current = null; } }, []);
  useEffect(() => { const h = () => { if (document.visibilityState === 'hidden') flush(); }; document.addEventListener('visibilitychange', h); return () => { document.removeEventListener('visibilitychange', h); flush(); }; }, [flush]);
  const p = {
    value: text ?? value, maxLength: max, placeholder, 'aria-label': label, onBlur: () => { flush(); setText(null); },
    onChange: (e: { target: { value: string } }) => { setText(e.target.value); live.current = e.target.value; clearTimeout(timer.current); timer.current = setTimeout(flush, 900); },
  };
  return rows ? <textarea className="write" rows={rows} {...p} /> : <input className="write" {...p} />;
}

export function StickerSheet({ date, onClose }: { date?: string; onClose: () => void }) {
  const { diary, saveDiary, month } = useStore();
  const got = gotStickers(diary), have = new Set(owned(got).map((s) => s.id));
  const on = date ? ((diary['day:' + date]?.stickers as string[]) ?? []) : [];
  const day = date && splitDate(date);
  const put = (list: string[]) => saveDiary('day:' + date, { stickers: list.length ? list : null }, `${day && `${day.m}/${day.day}`} 的貼紙`);
  const cell = (s: Sticker) => {
    const mine = have.has(s.id), n = <><Stk id={s.id} size={52} /><span>{s.name}</span></>;
    if (!mine) return <div key={s.id} className="stk-cell locked">{n}<small>{s.how}</small></div>;
    if (!date) return <div key={s.id} className="stk-cell">{n}<small>{got[s.id] ? longDate(got[s.id]) : s.how}</small></div>;
    const used = on.includes(s.id);
    return <button type="button" key={s.id} className="stk-cell" aria-pressed={used} disabled={!used && on.length >= MAX_ON_DAY} onClick={() => put(used ? on.filter((x) => x !== s.id) : [...on, s.id])}>{n}</button>;
  };
  const sorted = [...STICKERS].sort((a, b) => +(b.month === month) - +(a.month === month));
  return (
    <Sheet title={day ? `貼在 ${day.m}/${day.day}` : '貼紙本'} onClose={onClose}>
      <p className="fine center">{date ? (on.length ? `貼了 ${on.length} 張，最多 ${MAX_ON_DAY} 張。再點一次就會撕下來。` : `點一張貼上去，一天最多 ${MAX_ON_DAY} 張。`) : `收集了 ${have.size} / ${STICKERS.length} 張`}</p>
      <div className="stk-grid">{(date ? sorted.filter((s) => have.has(s.id)) : STICKERS).map(cell)}</div>
      {date && have.size < STICKERS.length && <p className="fine center">還有 {STICKERS.length - have.size} 張可以收集，條件寫在貼紙本裡。</p>}
      <button type="button" className="btn big" onClick={onClose}>{date ? '貼好了' : '關閉'}</button>
    </Sheet>
  );
}
