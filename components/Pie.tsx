'use client';
import { useState } from 'react';
import { CATEGORY_INK } from '@/config/assets';
import { fmt } from '@/lib/finance';

export const inkOf = (c: string) => CATEGORY_INK[c] ?? '#A39A92';

/** 圓餅圖：點一塊看那個分類；名稱和金額在下面的長條也都有。退款造成負數的分類不畫。 */
export function Pie({ data }: { data: [string, number][] }) {
  const [on, setOn] = useState<string | null>(null);
  const list = data.filter((d) => d[1] > 0), total = list.reduce((n, d) => n + d[1], 0);
  if (!total) return null;
  const R = 92, r = 56, pt = (a: number, q: number) => `${(110 + q * Math.sin(a)).toFixed(2)} ${(110 - q * Math.cos(a)).toFixed(2)}`;
  let a = 0;
  const parts = list.map(([n, v]) => { const from = a, to = (a += (v / total) * Math.PI * 2); return { n, v, from, to, mid: (from + to) / 2, share: v / total }; });
  const sel = parts.find((p) => p.n === on);
  return (
    <svg className="pie" viewBox="0 0 220 220" role="group" aria-label="各分類占比圓餅圖">
      {parts.map((p) => { const big = p.to - p.from > Math.PI ? 1 : 0, end = Math.min(p.to, p.from + Math.PI * 2 - 0.0001); return (
        <path key={p.n} d={`M${pt(p.from, R)}A${R} ${R} 0 ${big} 1 ${pt(end, R)}L${pt(end, r)}A${r} ${r} 0 ${big} 0 ${pt(p.from, r)}Z`} fill={inkOf(p.n)} stroke="#fff" strokeWidth={parts.length > 1 ? 2.5 : 0} opacity={on && on !== p.n ? 0.35 : 1}
          role="button" tabIndex={0} aria-pressed={on === p.n} aria-label={`${p.n} ${fmt(p.v)}，占 ${Math.round(p.share * 100)}%`} onClick={(e) => setOn(on === p.n && (e.nativeEvent as PointerEvent).pointerType !== 'mouse' ? null : p.n)} onPointerEnter={(e) => { if (e.pointerType === 'mouse') setOn(p.n); }} onPointerLeave={(e) => { if (e.pointerType === 'mouse') setOn(null); }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setOn(on === p.n ? null : p.n); } }} />); })}
      {parts.filter((p) => p.share >= 0.09).map((p) => <text key={p.n} className="on" x={110 + 74 * Math.sin(p.mid)} y={114 - 74 * Math.cos(p.mid)}>{p.n}</text>)}
      <text x={110} y={102}>{sel ? sel.n : '總支出'}</text><text x={110} y={126} className="big">{fmt(sel ? sel.v : total)}</text>{sel && <text x={110} y={144}>{Math.round(sel.share * 100)}%</text>}
    </svg>
  );
}
