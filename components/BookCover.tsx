'use client';
import { useEffect, useRef, useState } from 'react';
import { stampOf, THEMES } from '@/config/themes';

/** 這次打開 App 之後翻開過的月份，關掉 App 就重新從封面開始。 */
const opened = new Set<string>();
const keyOf = (y: number, m: number) => `${y}-${m}`;
export const markOpen = (y: number, m: number) => { opened.add(keyOf(y, m)); };
/** 夜空有月亮、煙火的封面，標籤改成直式才不會蓋到 */
const TALL = [8, 10];
const TIME = { open: 1020, close: 700 };

export function useBook(year: number, month: number) {
  const key = keyOf(year, month), [turn, setTurn] = useState<{ key: string; to: 'open' | 'close' } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (to: 'open' | 'close') => {
    clearTimeout(timer.current);
    if (to === 'open') opened.add(key); else opened.delete(key);
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTurn({ key, to }); timer.current = setTimeout(() => setTurn(null), still ? 0 : TIME[to]);
  };
  const moving = turn?.key === key ? turn.to : null;
  return { open: opened.has(key), moving, turnTo: go };
}

export function BookCover({ year, month, moving, onOpen }: { year: number; month: number; moving: 'open' | 'close' | null; onOpen: () => void }) {
  const t = THEMES[month];
  return (
    <button className={`bookcover ${moving ?? ''}`} onClick={onOpen} disabled={!!moving} aria-label={`打開 ${year} 年 ${month} 月的手帳，${t.name}`} style={{ '--deep': t.deep, '--tint': t.soft } as React.CSSProperties}>
      <span className="leaf"><span className="front">{t.art?.cover && <img src={t.art.cover} alt="" draggable={false} />}
        <span className={TALL.includes(month) ? 'label tall' : 'label'}><span><small>{year}</small><b>{month} 月</b><em>{t.name}</em></span><img src={stampOf(month)} alt="" /></span></span><span className="back" /></span>
    </button>
  );
}
