'use client';
import { useEffect } from 'react';
import { STICKERS } from '@/config/stickers';
import { today } from '@/lib/finance';
import { collect } from '@/lib/game';
import { useStore } from '@/lib/store';

/** 達成條件就收進小世界和貼紙本。只會增加，不會收回。 */
export function Collector() {
  const { diary, diaryReady, diaryOld, recorded, allYears, saveDiary, toast, notify } = useStore();
  useEffect(() => {
    if (!diaryReady || diaryOld || toast) return;
    const r = collect(diary, recorded, allYears, today());
    if (!r) return;
    if (r.game) saveDiary('meta:game', r.game, '柚柚的成長');
    if (r.stickers) saveDiary('meta:stickers', { got: r.stickers }, '收集貼紙');
    if (r.text) notify({ text: r.text });
  }, [diary, diaryReady, diaryOld, recorded, allYears, toast, saveDiary, notify]);
  return null;
}
export const owned = (got: Record<string, string>) => STICKERS.filter((s) => s.free || got[s.id]);
