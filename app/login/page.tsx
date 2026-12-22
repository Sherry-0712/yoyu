'use client';
import { useState } from 'react';
import { Yuyu } from '@/components/ui';

export default function Login() {
  const [v, setV] = useState(''), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false);
  const go = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setMsg('');
    try {
      const r = await fetch('/api/auth', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passcode: v }) });
      if (r.ok) { location.href = '/'; return; }
      setMsg((await r.json().catch(() => null))?.message ?? '登入沒有成功，請再試一次。');
    } catch { setMsg('目前沒有網路。'); }
    setBusy(false);
  };
  return (
    <main className="login"><Yuyu pose="wave" size={120} /><h1>日日有餘</h1><p>歡迎回來，手帳在這裡。</p>
      <form onSubmit={go} className="card"><input type="text" name="username" autoComplete="username" value="yoyu" readOnly hidden /><label htmlFor="p">通行碼</label><input id="p" type="password" autoComplete="current-password" value={v} onChange={(e) => setV(e.target.value)} /><p className="msg" role="alert">{msg}</p><button className="btn big" disabled={busy || !v}>{busy ? '打開中' : '打開手帳'}</button></form></main>
  );
}
