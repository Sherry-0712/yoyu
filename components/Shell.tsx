'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { splitDate, today } from '@/lib/finance';
import { gameOf, wearing } from '@/lib/game';
import { useStore } from '@/lib/store';
import { EntrySheet } from './EntrySheet';
import { Icon } from './icons';
import { AutoRun } from './AutoRun';
import { Collector } from './Collector';
import { Toast, Yuyu } from './ui';

const LINKS = [['/', '手帳', 'diary'], ['/ledger', '記帳本', 'book'], ['/calendar', '月曆', 'calendar'], ['/world', '小世界', 'home'], ['/review', '回顧', 'chart'], ['/wishes', '願望', 'star'], ['/settings', '同步', 'gear']] as const;

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { needLogin, ready, diary } = useStore();
  const [add, setAdd] = useState<null | { kind: 'expense' | 'income'; on?: string }>(null);
  useEffect(() => { const f = (e: Event) => setAdd((e as CustomEvent).detail); addEventListener('yoyu:add', f); return () => removeEventListener('yoyu:add', f); }, []);
  useEffect(() => { if (needLogin && path !== '/login') location.href = '/login'; }, [needLogin, path]);
  if (path === '/login') return <>{children}</>;
  const link = ([href, name, icon]: (typeof LINKS)[number], i: number) => <Link key={href} className={i > 3 ? 'side-only' : undefined} href={href} aria-current={path === href ? 'page' : undefined}><Icon n={icon} s={24} /><span>{name}</span></Link>;
  return (
    <div className="shell">
      <nav className="nav" aria-label="主選單">
        <div className="brand"><strong>日日有餘</strong><small>My Little Money Diary</small></div>
        {LINKS.slice(0, 2).map(link)}
        <button className="add" onClick={() => setAdd({ kind: 'expense' })} aria-label="記一筆"><Icon n="plus" s={28} /><span>記一筆</span></button>
        {LINKS.slice(2).map((l, i) => link(l, i + 2))}
        <div className="side-yuyu"><Yuyu size={104} pose="write" src={wearing(gameOf(diary), splitDate(today()).m).stand} /></div>
      </nav>
      <main className="main">{ready ? children : null}</main>
      {add && <EntrySheet start={add.kind} on={add.on} onClose={() => setAdd(null)} />}
      {ready && <><Collector /><AutoRun /></>}
      <Toast />
    </div>
  );
}
export const openAdd = (kind: 'expense' | 'income' = 'expense', on?: string) => dispatchEvent(new CustomEvent('yoyu:add', { detail: { kind, on } }));
