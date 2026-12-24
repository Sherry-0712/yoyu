'use client';
import Link from 'next/link';
import { CARDS, cycle, spentOn } from '@/lib/cards';
import { budgetRows, fmt, shortDate, splitDate, today } from '@/lib/finance';
import { useStore } from '@/lib/store';
import { useMonths } from './useMonths';

/** 首頁：這個月的預算還有多少。 */
export function BudgetCard() {
  const { view } = useStore(), t = splitDate(today());
  if (!view?.budgets.length || view.year !== t.y || view.month !== t.m) return null;
  const left = new Date(Date.UTC(t.y, t.m, 0)).getUTCDate() - t.day + 1;
  return (
    <section className="card mini"><div className="line"><h2>預算還有</h2><Link href="/review" className="link">看明細</Link></div>
      <div className="budgets">{budgetRows(view).map((b) => <div key={b.name}><div className="line"><span>{b.name}</span><span className={b.left < 0 ? 'c-over' : 'c-in'}>{b.left < 0 ? `比預算多 ${fmt(-b.left)}` : fmt(b.left)}</span></div>
        <i><b className={b.left < 0 ? 'over' : ''} style={{ width: `${Math.min(100, Math.max(0, (b.used / b.limit) * 100))}%` }} /></i>
        {b.name.includes('餐食') && b.left > 0 && <small>{left > 1 ? `到月底還有 ${left} 天，每天約 ${fmt(Math.floor(b.left / left))}` : '今天是這個月最後一天'}</small>}</div>)}</div></section>
  );
}

/** 首頁：每張信用卡這期刷了多少、上一期要繳多少。 */
export function CardBills() {
  const d = today(), list = CARDS.map((c) => ({ c, k: cycle(c, d) }));
  const { views, ready, have } = useMonths(list.flatMap((x) => x.k.months).filter((p, i, a) => a.findIndex((q) => q.y === p.y && q.m === p.m) === i));
  const known = (ym: string) => have.some((p) => ym.startsWith(`${p.y}-${String(p.m).padStart(2, '0')}`));
  return (
    <section className="card mini cards"><h2>信用卡</h2>
      {!ready ? <p className="fine">整理中</p> : list.map(({ c, k }) => { const bill = spentOn(views, c.account, k.prev, k.last), open = spentOn(views, c.account, k.last, k.next); return (
        <div key={c.account}><b>{c.name}</b>
          <div className="line"><span>這期已刷<small>{shortDate(k.next)} 結帳</small></span><strong>{fmt(open)}</strong></div>
          {k.due >= d && known(k.prev) && <div className="line"><span>上期帳單<small>{shortDate(k.due)} 前繳</small></span><strong>{fmt(bill)}</strong></div>}
        </div>); })}
      {ready && <p className="fine">用你記的消費日期估算，實際金額和日期以銀行帳單為準。</p>}
    </section>
  );
}
