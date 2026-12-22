'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useStore } from '@/lib/store';
import { EntrySheet } from './EntrySheet';
import { Icon } from './icons';
import { Yuyu } from './ui';

const LINKS = [['/', '手帳', 'diary'], ['/ledger', '記帳本', 'book'], ['/review', '回顧', 'chart'], ['/settings', '同步', 'gear']] as const;

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { toast, notify, needLogin, ready } = useStore();
  const [add, setAdd] = useState<null | 'expense' | 'income'>(null);
  useEffect(() => { const f = (e: Event) => setAdd((e as CustomEvent).detail); addEventListener('yoyu:add', f); return () => removeEventListener('yoyu:add', f); }, []);
  useEffect(() => { if (needLogin && path !== '/login') location.href = '/login'; }, [needLogin, path]);
  if (path === '/login') return <>{children}</>;
  const link = ([href, name, icon]: (typeof LINKS)[number]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}><Icon n={icon} s={24} /><span>{name}</span></Link>;
  return (
    <div className="shell">
      <nav className="nav" aria-label="主選單">
        <div className="brand"><strong>日日有餘</strong><small>My Little Money Diary</small></div>
        {link(LINKS[0])}{link(LINKS[1])}
        <button className="add" onClick={() => setAdd('expense')} aria-label="記一筆"><Icon n="plus" s={28} /><span>記一筆</span></button>
        {link(LINKS[2])}{link(LINKS[3])}
        <div className="side-yuyu"><Yuyu size={104} /></div>
      </nav>
      <main className="main">{ready ? children : null}</main>
      {add && <EntrySheet start={add} onClose={() => setAdd(null)} />}
      {toast && <div className="toast" role="status"><span>{toast.text}</span>{toast.undo && <button onClick={() => { const u = toast.undo!; notify(null); u(); }}>復原</button>}</div>}
    </div>
  );
}
export const openAdd = (k: 'expense' | 'income' = 'expense') => dispatchEvent(new CustomEvent('yoyu:add', { detail: k }));
