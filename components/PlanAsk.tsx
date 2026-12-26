'use client';
import { useEffect, useRef } from 'react';
import { today } from '@/lib/finance';
import { answerPlan, dropLater, markOf, PLAN_CARD, useLater, type Answer } from '@/lib/plan';
import type { Rec } from '@/lib/types';
import { Yuyu } from './ui';

export function PlanAsk({ onDone }: { onDone: (a: Answer | 'later') => void }) {
  const box = useRef<HTMLDialogElement>(null), done = useRef(false);
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); }, []);
  const answer = (a: Answer | 'later') => { done.current = true; if (a !== 'later') answerPlan(a, today()); box.current?.close(); onDone(a); };
  // 一定要選一個才會關：按返回鍵或 Esc 都不算
  return (
    <dialog ref={box} className="plan" aria-labelledby="plan-t" onCancel={(e) => { e.preventDefault(); e.stopPropagation(); }} onClose={() => { if (!done.current) box.current?.showModal(); }}>
      <Yuyu size={92} bust pose="wave" />
      <p className="fine">{PLAN_CARD}</p><h2 id="plan-t">今日切換方案了嗎？</h2>
      <div className="two"><button type="button" className="btn line" onClick={() => answer('no')}>確定不切</button><button type="button" className="btn" onClick={() => answer('yes')}>已切</button></div>
      <button type="button" className="link" onClick={() => answer('later')}>晚點再說</button>
    </dialog>
  );
}

/** 帳目下面的小提醒：按「晚點再說」存的那筆才有，回答後就消失。 */
export function PlanMark({ r }: { r: Rec }) {
  const m = markOf(r), on = useLater(m);
  if (!on || r.kind !== 'expense' || r.account !== PLAN_CARD) return null;
  const answer = (a: Answer) => { if (r.date) answerPlan(a, r.date); dropLater(m); };
  return (
    <div className="plan-mark" role="group" aria-label={`${r.item}，國泰方案切了嗎`}><span>國泰方案切了嗎？</span>
      <button onClick={() => answer('no')}>不切</button><button className="yes" onClick={() => answer('yes')}>已切</button></div>
  );
}
