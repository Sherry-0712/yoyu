'use client';
import { useEffect } from 'react';
import { Empty, MonthSwitch, Notices, SyncState } from '@/components/ui';
import { OpeningLink } from '@/components/Opening';
import { MonthDiary, YearDiary } from '@/components/ReviewDiary';
import { Pie, inkOf } from '@/components/Pie';
import { useMonths } from '@/components/useMonths';
import { budgetRows, fmt, prevMonth, splitDate, sums, today } from '@/lib/finance';
import { useStore } from '@/lib/store';

const wan = (n: number) => (n >= 10000 ? (n / 10000).toFixed(1) + '萬' : fmt(n));

function Bars({ data, total, dots }: { data: [string, number][]; total: number; dots?: boolean }) {
  const max = Math.max(...data.map((d) => d[1]), 1);
  return <div className="bars">{data.map(([n, v]) => <div key={n}><span>{dots && <em style={{ background: inkOf(n) }} />}{n}</span><i><b style={{ width: `${Math.max(0, (v / max) * 100)}%` }} /></i><span>{fmt(v)}</span><small>{total ? Math.round((v / total) * 100) : 0}%</small></div>)}</div>;
}

/** 每個分類和上個月比。這個月還沒過完時，只和上個月同一天之前比，才公平。 */
function Compare() {
  const { view, year, month } = useStore(), p = prevMonth(year, month), t = splitDate(today()), last = useMonths([p]).views[0];
  if (!view || !last) return null;
  const partial = t.y === year && t.m === month, upto = partial ? t.day : 31;
  const cut = (v: typeof view) => sums(v.records.filter((r) => !r.date || r.dateMismatch || splitDate(r.date).day <= upto));
  const a = cut(view), b = cut(last);
  if (!b.expense) return null;
  const rows = [...new Set([...Object.keys(a.categories), ...Object.keys(b.categories)])].map((k) => ({ k, now: a.categories[k] ?? 0, was: b.categories[k] ?? 0 })).sort((x, y) => Math.abs(y.now - y.was) - Math.abs(x.now - x.was));
  const diff = (n: number) => (Math.abs(n) < 0.5 ? '一樣' : `${n > 0 ? '多' : '少'} ${fmt(Math.abs(n))}`);
  return (
    <section className="card pad"><h2>和 {p.m} 月比</h2>{partial && <p className="fine">這個月還沒過完，兩邊都只算到 {t.day} 號。</p>}
      <table><thead><tr><th>分類</th><th>{p.m} 月</th><th>{month} 月</th><th>差多少</th></tr></thead><tbody>{rows.map((r) => <tr key={r.k}><th scope="row">{r.k}</th><td>{fmt(r.was)}</td><td>{fmt(r.now)}</td><td>{diff(r.now - r.was)}</td></tr>)}</tbody>
        <tfoot><tr><th scope="row">合計</th><td>{fmt(b.expense)}</td><td>{fmt(a.expense)}</td><td>{diff(a.expense - b.expense)}</td></tr></tfoot></table></section>
  );
}

export default function Review() {
  const { view, year, month, yearView, loadYear, go, lastSync, ops } = useStore();
  const yv = yearView(year), t = splitDate(today()), current = t.y === year && t.m === month;
  useEffect(() => { loadYear(year); }, [year, loadYear]);
  const s = view && sums(view.records), months = yv?.months ?? [];
  const prev = months.find((m) => m.month === month - 1);
  const cats = s ? Object.entries(s.categories).sort((a, b) => b[1] - a[1]) : [];
  const src = s ? Object.entries(s.sources).sort((a, b) => b[1] - a[1]) : [];
  const top = Math.max(...months.map((m) => m.expense), 1), W = 480, H = 220, bw = W / 12;
  const all = months.reduce((o, m) => ({ i: o.i + m.income, e: o.e + m.expense, x: o.x + m.other }), { i: 0, e: 0, x: 0 });
  const mark = new Set([month, ...[...months].sort((a, b) => b.expense - a.expense).slice(0, 1).map((m) => m.month)]);
  const synced = !ops.length && lastSync > 0;
  return (
    <div className="page wide">
      <header className="head"><h1>月度回顧</h1></header>
      <SyncState /><MonthSwitch /><Notices />
      {!s || !view ? <p className="fine">載入中</p> : <>
        <section className="card summary"><i className="tape" />
          <div className="main-num"><span>結餘</span><strong>{fmt(s.net)}</strong></div>
          <div><span>收入</span><b className="c-in">{fmt(s.income)}</b></div><div><span>支出</span><b className="c-out">{fmt(s.expense)}</b></div><div><span>其他入帳</span><b>{fmt(s.other)}</b></div>
          <p>{!s.expense ? '這個月還沒有支出紀錄。' : `花最多的是${cats[0][0]}，占 ${Math.round((cats[0][1] / s.expense) * 100)}%。`}{current ? '這個月還沒結束，數字會繼續變。' : prev && s.expense ? `比上個月${s.expense >= prev.expense ? '多' : '少'} ${fmt(Math.abs(s.expense - prev.expense))}。` : ''}</p>
          {synced && Math.abs(view.sheetExpense - s.expense) > 0.01 && <p className="notice">試算表的支出總額是 {fmt(view.sheetExpense)}，和這裡差 {fmt(Math.abs(view.sheetExpense - s.expense))}，請檢查試算表的公式範圍。</p>}
        </section>
        {!s.expense && !s.income ? <Empty><b>{month} 月還是空白頁</b><span>有紀錄之後，這裡會出現分類和預算。</span></Empty> : <div className="grid">
          {!!cats.length && <section className="card pad"><h2>花在哪裡</h2><Pie data={cats} /><Bars data={cats} total={s.expense} dots /></section>}
          {!!cats.length && <Compare />}
          {!!view.budgets.length && <section className="card pad"><h2>預算</h2><div className="budgets">{budgetRows(view).map((b) => <div key={b.name}><div className="line"><span>{b.name}</span><span className={b.left < 0 ? 'c-over' : 'c-in'}>{b.left < 0 ? `比預算多 ${fmt(-b.left)}` : `還有 ${fmt(b.left)}`}</span></div><i><b className={b.left < 0 ? 'over' : ''} style={{ width: `${Math.min(100, Math.max(0, (b.used / b.limit) * 100))}%` }} /></i>{!!b.excluded && <small>另有 {fmt(b.excluded)} 不計入預算</small>}</div>)}</div></section>}
          {src.length > 1 && <section className="card pad"><h2>收入來源</h2><Bars data={src} total={s.income} /></section>}
          {!!Object.keys(view.balances).length && <section className="card pad"><div className="line"><h2>帳戶餘額</h2><OpeningLink /></div><dl className="bal">{Object.entries(view.balances).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{fmt(v)}</dd></div>)}</dl><p className="fine">由試算表計算{ops.length ? '，同步完成後更新' : ''}。</p></section>}
        </div>}
        <MonthDiary />
      </>}
      <h2 className="year-title">{year} 年</h2>
      {!yv ? <p className="fine">載入全年資料中，第一次需要幾秒</p> : <div className="grid">
        <section className="card pad"><h2>每個月的支出</h2>
          <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="group" aria-label={`${year} 年每月支出`}>{months.map((m) => { const h = (m.expense / top) * (H - 48), x = (m.month - 1) * bw; return (
            <g key={m.month} className={m.month === month ? 'col on' : 'col'} role="button" tabIndex={0} aria-label={`${m.month} 月支出 ${fmt(m.expense)}`} onClick={() => go(year, m.month)} onKeyDown={(e) => { if (e.key === 'Enter') go(year, m.month); }}>
              <rect x={x} y={0} width={bw} height={H} fill="transparent" /><rect className="bar" x={x + bw * 0.18} y={H - 22 - h} width={bw * 0.64} height={h} rx={4} /><text x={x + bw / 2} y={H - 5}>{m.month}</text>{mark.has(m.month) && !!m.expense && <text x={x + bw / 2} y={H - 28 - h}>{wan(m.expense)}</text>}</g>); })}</svg></section>
        <section className="card pad"><h2>全年明細</h2><table><thead><tr><th>月份</th><th>收入</th><th>支出</th><th>結餘</th></tr></thead>
          <tbody>{months.map((m) => <tr key={m.month}><th scope="row">{m.month} 月</th><td>{fmt(m.income)}</td><td>{fmt(m.expense)}</td><td>{fmt(m.income - m.expense)}</td></tr>)}</tbody>
          <tfoot><tr><th scope="row">合計</th><td>{fmt(all.i)}</td><td>{fmt(all.e)}</td><td>{fmt(all.i - all.e)}</td></tr></tfoot></table>{!!all.x && <p className="fine">另有其他入帳 {fmt(all.x)}</p>}</section>
        <YearDiary yv={yv} />
      </div>}
    </div>
  );
}
