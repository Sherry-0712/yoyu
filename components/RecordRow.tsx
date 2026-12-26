import { fmt, shortDate } from '@/lib/finance';
import type { Rec } from '@/lib/types';
import { PlanMark } from './PlanAsk';
import { Tag } from './ui';

export function RecordRow({ r, onOpen, withDate }: { r: Rec; onOpen: (r: Rec) => void; withDate?: boolean }) {
  const sub = [withDate && r.date ? shortDate(r.date) : '', r.note, r.account].filter(Boolean).join('、');
  return (<>
    <button className="row" onClick={() => onOpen(r)}>
      <Tag name={r.category} />
      <span className="row-main"><span>{r.item || r.category}</span><small>{sub}</small>
        {(r.pending || r.dateMismatch || r.excluded) && <small className="flags">{[r.pending && '等待同步', r.dateMismatch && r.date && `日期寫 ${shortDate(r.date)}`, r.excluded && '不計入預算'].filter(Boolean).join('、')}</small>}
      </span>
      <span className={`row-amt ${r.kind === 'expense' ? '' : 'in'}`}>{r.amount === null ? '待填' : (r.kind === 'expense' ? '' : '+') + fmt(r.amount)}</span>
    </button>
    <PlanMark r={r} />
  </>);
}
