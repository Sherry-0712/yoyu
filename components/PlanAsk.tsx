'use client';
import { useEffect, useRef } from 'react';
import { today } from '@/lib/finance';
import { Yuyu } from './ui';

/** 選到這個付款方式時，提醒切換信用卡方案。名稱要和試算表裡的一樣。 */
export const PLAN_CARD = '信用卡-國泰';
const KEY = 'yoyu:plan';
type Answer = 'yes' | 'no';
/** 今天在這台裝置上的回答；隔天重新問。 */
export const planToday = (): Answer | null => { try { const [d, a] = (localStorage.getItem(KEY) ?? '').split('|'); return d === today() ? (a as Answer) : null; } catch { return null; } };

export function PlanAsk({ onDone }: { onDone: () => void }) {
  const box = useRef<HTMLDialogElement>(null), done = useRef(false);
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); }, []);
  const answer = (a: Answer) => { done.current = true; try { localStorage.setItem(KEY, `${today()}|${a}`); } catch { /* 存不了就下次再問 */ } box.current?.close(); onDone(); };
  // 一定要選一個才會關：按返回鍵或 Esc 都不算
  return (
    <dialog ref={box} className="plan" aria-labelledby="plan-t" onCancel={(e) => { e.preventDefault(); e.stopPropagation(); }} onClose={() => { if (!done.current) box.current?.showModal(); }}>
      <Yuyu size={92} bust pose="wave" />
      <p className="fine">{PLAN_CARD}</p><h2 id="plan-t">今日切換方案了嗎？</h2>
      <div className="two"><button type="button" className="btn line" onClick={() => answer('no')}>確定不切</button><button type="button" className="btn" onClick={() => answer('yes')}>已切</button></div>
    </dialog>
  );
}
