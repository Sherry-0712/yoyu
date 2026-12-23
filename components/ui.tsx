'use client';
import Link from 'next/link';
import { useEffect, useRef, type ReactNode } from 'react';
import { CATEGORY_COLOR, POSES, type Pose } from '@/config/assets';
import { useStore } from '@/lib/store';
import { Icon } from './icons';

export function Tag({ name }: { name: string }) {
  return <span className="tag" aria-hidden="true" style={{ background: CATEGORY_COLOR[name] ?? '#ECE7E1' }}>{(name || '？')[0]}</span>;
}

export function SyncState() {
  const { ops, online, lastSync, loading } = useStore();
  const bad = ops.filter((o) => o.state === 'failed' || o.state === 'conflict').length;
  const wait = ops.length - bad;
  const [cls, text] = bad ? ['bad', `${bad} 筆需要處理`]
    : !online ? ['wait', wait ? `離線，${wait} 筆等待同步` : '離線，顯示上次的資料']
    : wait ? ['wait', `同步中，還有 ${wait} 筆`]
    : loading ? ['wait', '更新中']
    : lastSync ? ['ok', `已同步 ${new Date(lastSync).toLocaleTimeString('zh-TW', { hour: '2-digit', minute: '2-digit', hour12: false })}`] : ['wait', '載入中'];
  return <Link href="/settings" className={`sync ${cls}`} role="status">{text}</Link>;
}

export function MonthSwitch() {
  const { year, month, periods, go, step, canStep } = useStore();
  return (
    <div className="month">
      <button className="sq" aria-label="上個月" disabled={!canStep(-1)} onClick={() => step(-1)}><Icon n="left" /></button>
      <label className="month-pick">
        <span>{year} 年 {month} 月</span>
        <select aria-label="選擇年月" value={`${year}-${month}`} onChange={(e) => { const [y, m] = e.target.value.split('-').map(Number); go(y, m); }}>
          {!periods.some((p) => p.year === year && p.months.includes(month)) && <option value={`${year}-${month}`}>{year} 年 {month} 月</option>}
          {[...periods].reverse().map((p) => <optgroup key={p.year} label={`${p.year} 年`}>{p.months.map((m) => <option key={m} value={`${p.year}-${m}`}>{p.year} 年 {m} 月</option>)}</optgroup>)}
        </select>
      </label>
      <button className="sq" aria-label="下個月" disabled={!canStep(1)} onClick={() => step(1)}><Icon n="right" /></button>
    </div>
  );
}

/** 在新分頁打開目前這個月的 Google 試算表。 */
export function SheetLink({ className, children }: { className: string; children: ReactNode }) {
  const { year, month, periods } = useStore();
  const p = periods.find((x) => x.year === year), gid = p?.gids?.[month];
  if (!p?.id || gid === undefined) return null;
  return <a className={className} href={`https://docs.google.com/spreadsheets/d/${encodeURIComponent(p.id)}/edit?gid=${gid}#gid=${gid}`} target="_blank" rel="noopener noreferrer">{children}</a>;
}

/** 柚柚。bust 只露出上半身。 */
export function Yuyu({ size = 150, pose = 'stand', bust, src }: { size?: number; pose?: Pose; bust?: boolean; src?: string }) {
  return <span className={bust ? 'yuyu bust' : 'yuyu'} style={bust ? { width: size, height: size * 1.18 } : { width: size }}><img src={src ?? POSES[pose]} alt="柚柚" width={size} /></span>;
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = box.current!; if (!d.open) d.showModal(); document.body.style.overflow = 'hidden'; return () => { document.body.style.overflow = ''; }; }, []);
  return (
    <dialog ref={box} className="sheet" aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onMouseDown={(e) => { if (e.target === box.current) onClose(); }}>
      <div className="sheet-in">
        <div className="sheet-head"><button className="sq" aria-label="關閉" onClick={onClose}><Icon n="close" /></button><h2>{title}</h2><span className="sq ghost" /></div>
        {children}
        <Toast />
      </div>
    </dialog>
  );
}

export function Notices() {
  const { view, error } = useStore();
  const list = [error, ...(view?.warnings ?? [])].filter(Boolean) as string[];
  return list.length ? <div className="notices">{list.map((x) => <p key={x} className="notice">{x}</p>)}</div> : null;
}

export function Empty({ children }: { children: ReactNode }) { return <div className="card empty">{children}</div>; }

export function Toast() {
  const { toast, notify } = useStore();
  if (!toast) return null;
  return <div className="toast" role="status"><span>{toast.text}</span>{toast.undo && <button type="button" onClick={() => { const u = toast.undo!; notify(null); u(); }}>復原</button>}</div>;
}

/** 前端已更新、但 Google 端還是舊程式時的提醒。 */
export function OldScript() {
  const { diaryOld } = useStore();
  return diaryOld ? <p className="notice">Google 端的程式還是舊版，備註、貼紙和願望要更新後才能存。記帳不受影響。</p> : null;
}
