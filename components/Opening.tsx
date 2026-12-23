'use client';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { fmt, keyOf, prevMonth } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { Patch } from '@/lib/types';
import { Sheet } from './ui';

const KEY = 'meta:opening';
/** 這次打開 App 已經去拿過的上個月 */
const asked = new Set<string>();

/** 上個月底的餘額。帶入時會記下當時的數字，之後補記上個月的帳才知道有沒有變。 */
function usePrev() {
  const { year, month, periods, peek, fetchMonth, diary, ready } = useStore();
  const p = prevMonth(year, month), has = periods.some((x) => x.year === p.y && x.months.includes(p.m)), k = keyOf(p.y, p.m);
  useEffect(() => { if (ready && has && !asked.has(k)) { asked.add(k); fetchMonth(p.y, p.m).then((ok) => { if (!ok) asked.delete(k); }); } }, [ready, has, k]); // eslint-disable-line react-hooks/exhaustive-deps
  const view = has ? peek(p.y, p.m) : null;
  return { month: p.m, left: view?.balances ?? null, noted: diary[KEY]?.[keyOf(year, month)] as Record<string, number> | undefined };
}

export function OpeningLink() {
  const { view, month } = useStore(), [open, setOpen] = useState(false);
  if (!view?.opening?.length) return null;
  return <><button className="link" onClick={() => setOpen(true)}>修改上月餘額</button>{open && <OpeningSheet key={month} onClose={() => setOpen(false)} />}</>;
}

/** 首頁：還沒填，或填完後上個月的餘額又變了，才會出現。 */
export function OpeningCard() {
  const { view, year, month, saveDiary, ops } = useStore(), prev = usePrev(), [open, setOpen] = useState(false);
  const list = view?.opening ?? [], blank = list.filter((o) => o.amount === null);
  const busy = ops.length > 0;
  const moved = !blank.length && !busy && prev.left && prev.noted ? list.filter((o) => prev.noted![o.account] !== undefined && prev.left![o.account] !== undefined && prev.noted![o.account] !== prev.left![o.account]) : [];
  if (!open && !blank.length && !moved.length) return null;
  const keep = () => saveDiary(KEY, { [keyOf(year, month)]: prev.left as Patch }, '上月餘額提醒');
  return (
    <section className="card ask carry">
      {blank.length ? <><h2>{month} 月還沒填上月餘額</h2><p>{prev.left ? <>{prev.month} 月底剩下：{blank.filter((o) => prev.left![o.account] !== undefined).map((o) => `${o.account} ${fmt(prev.left![o.account])}`).join('、')}</> : '填好之後，目前餘額才會正確。'}</p>
        <button className="btn" onClick={() => setOpen(true)}>填上月餘額</button></>
        : <><h2>{prev.month} 月的餘額變了</h2><p>{moved.map((o) => `${o.account} 現在是 ${fmt(prev.left![o.account])}，${month} 月填的是 ${fmt(o.amount ?? 0)}`).join('。')}。</p>
        <div className="two"><button className="btn line" onClick={keep}>維持不變</button><button className="btn" onClick={() => setOpen(true)}>看看要不要改</button></div></>}
      {open && <OpeningSheet onClose={() => setOpen(false)} />}
    </section>
  );
}

export function OpeningSheet({ onClose }: { onClose: () => void }) {
  const { view, year, month, saveOpening, saveDiary, ops } = useStore(), prev = usePrev();
  const list = view?.opening ?? [], waiting = ops.some((o) => o.action === 'setOpening' && o.body.year === year && o.body.month === month);
  // 只存使用者改過的格子；沒改過的，還沒填就先放上個月底的數字
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState('');
  const left = (a: string) => prev.left?.[a];
  const shown = (o: (typeof list)[number]) => typed[o.account] ?? String(o.amount ?? left(o.account) ?? '');
  const save = () => {
    const out = [];
    for (const o of list) {
      if (o.formula || o.rows > 1) continue;
      const t = shown(o).trim(), n = Number(t);
      if (!t || !Number.isFinite(n)) return setMsg(`「${o.account}」請填數字，沒有錢就填 0`);
      if (Math.abs(n) > 99999999) return setMsg('金額太大了');
      if (n !== o.amount) out.push({ account: o.account, amount: n, was: o.amount });
    }
    if (out.length) saveOpening(out);
    if (prev.left && JSON.stringify(prev.left) !== JSON.stringify(prev.noted)) saveDiary(KEY, { [keyOf(year, month)]: prev.left as Patch }, '上月餘額提醒');
    onClose();
  };
  return createPortal(
    <Sheet title={`${month} 月的上月餘額`} onClose={onClose}>
      <form className="opening" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <p className="fine">對一下錢包和帳戶裡實際的金額，不一樣就直接改。</p>
        <div className="card fields">{list.map((o) => {
          const n = left(o.account), lock = o.formula || o.rows > 1 || waiting;
          return <div className="op-row" key={o.account}><label><span>{o.account}</span><input inputMode="decimal" autoComplete="off" value={shown(o)} readOnly={lock} aria-describedby={`op-${o.account}`} onChange={(e) => { setMsg(''); setTyped((s) => ({ ...s, [o.account]: e.target.value.replace(/[^\d.\-]/g, '').slice(0, 11) })); }} /></label>
            <p className="fine" id={`op-${o.account}`}>{o.formula ? '試算表是計算式，要到試算表修改' : o.rows > 1 ? '試算表有兩列，要到試算表修改' : n === undefined ? '沒有上個月的餘額可以參考' : `${prev.month} 月底剩 ${fmt(n)}`}
              {!lock && n !== undefined && Number(shown(o)) !== n && <button type="button" className="link" onClick={() => setTyped((s) => ({ ...s, [o.account]: String(n) }))}>帶入</button>}</p></div>;
        })}</div>
        <p className="msg" role="alert">{waiting ? '剛才的修改還在同步，等幾秒再改。' : msg}</p>
        <button className="btn big" disabled={waiting}>存到試算表</button>
      </form>
    </Sheet>, document.body,
  );
}
