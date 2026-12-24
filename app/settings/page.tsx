'use client';
import Link from 'next/link';
import { useState } from 'react';
import { SyncState } from '@/components/ui';
import { fmt, shortDate } from '@/lib/finance';
import { useStore } from '@/lib/store';

const STATE = { wait: '等待同步', sending: '同步中', failed: '沒有成功', conflict: '兩邊都改過' };
export default function Settings() {
  const { ops, done, periods, refresh, loading, retry, discard, keepMine, undo, logout, error } = useStore();
  const [out, setOut] = useState(false);
  return (
    <div className="page">
      <header className="head"><h1>同步與設定</h1></header>
      <SyncState />
      {error && <p className="notice">{error}</p>}
      <button className="btn line wide-btn" disabled={loading} onClick={refresh}>{loading ? '更新中' : '重新整理'}</button>
      <Link href="/auto" className="btn line wide-btn as">自動扣款設定</Link>
      <p className="fine">App 開著時每分鐘會檢查一次試算表。</p>
      {!!ops.length && <section><h2>還沒完成的</h2>{ops.map((o) => (
        <div key={o.opId} className="card op"><div className="line"><b>{o.label}</b><span className={o.state === 'failed' || o.state === 'conflict' ? 'c-over' : ''}>{STATE[o.state]}</span></div>
          {o.error && <p>{o.error}</p>}
          {o.state === 'conflict' && <div className="versus">
            <div><small>我的版本</small>{o.action === 'deleteRecord' ? <p>刪除這筆</p> : o.body.record && <p>{shortDate(o.body.record.date)}　{o.body.record.item}<br />{fmt(o.body.record.amount)}　{o.body.record.account}{o.body.record.note && <><br />{o.body.record.note}</>}</p>}</div>
            <div><small>試算表目前</small>{o.current ? <p>{o.current.date && shortDate(o.current.date)}　{o.current.item}<br />{o.current.amount === null ? '沒有金額' : fmt(o.current.amount)}　{o.current.account}{o.current.note && <><br />{o.current.note}</>}</p> : <p>已經沒有這筆</p>}</div></div>}
          {o.state === 'conflict' && <div className="two"><button className="btn line" onClick={() => discard(o.opId)}>用試算表的</button>{(o.currentId || o.action === 'updateRecord') && <button className="btn" onClick={() => keepMine(o.opId)}>用我的</button>}</div>}
          {o.state === 'failed' && <div className="two"><button className="btn line" onClick={() => discard(o.opId)}>放棄這筆</button><button className="btn" onClick={() => retry(o.opId)}>再試一次</button></div>}
          {o.state === 'failed' && o.sent && <p className="fine">不確定有沒有寫進試算表。「再試一次」不會重複新增；放棄前請先看一下試算表。</p>}
        </div>))}</section>}
      <section><h2>最近的變更</h2>{done.length ? <div className="card rows">{done.slice(0, 10).map((d) => <div key={d.opId} className="done"><span>{d.label}<small>{new Date(d.at).toLocaleString('zh-TW', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false })}</small></span>{d.undone ? <small>已復原</small> : <button className="btn line small" onClick={() => undo(d.opId)}>復原</button>}</div>)}</div> : <p className="fine">從這台裝置改過的紀錄會列在這裡。</p>}</section>
      <section><h2>讀到的試算表</h2><div className="card rows">{periods.map((p) => <div key={p.year} className="done"><span>{p.year} 年</span><small>{p.months.length === 12 ? '1–12 月' : p.months.map((m) => m + ' 月').join('、')}</small></div>)}{!periods.length && <p className="fine pad">還沒有讀到</p>}</div></section>
      {out ? <div className="card ask"><p>{ops.length ? `還有 ${ops.length} 筆沒同步，登出會消失。確定要登出嗎？` : '登出後，這台裝置上的暫存資料會清除。'}</p><div className="two"><button className="btn line" onClick={() => setOut(false)}>先不要</button><button className="btn" onClick={logout}>登出</button></div></div> : <button className="btn line wide-btn" onClick={() => setOut(true)}>登出</button>}
    </div>
  );
}
