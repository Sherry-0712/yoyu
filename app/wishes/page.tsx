'use client';
import { useState } from 'react';
import { OldScript, Sheet, SyncState, Yuyu } from '@/components/ui';
import { depositsOf, savedIn, wishesOf } from '@/lib/diary';
import { fmt, longDate, shortDate, today } from '@/lib/finance';
import { useStore } from '@/lib/store';
import type { Patch } from '@/lib/types';

type W = ReturnType<typeof wishesOf>[number];
const COLORS = [['#A996C9', '#EEE9F6'], ['#7F9C78', '#E6EEE1'], ['#C98593', '#FBE9EC'], ['#7FA6BD', '#E3EEF4'], ['#D9A35B', '#FBEFD9']];
const IDEAS = ['旅遊基金', '購物基金', '緊急預備金'];
const num = (s: string) => { const n = Number(s); return Number.isFinite(n) && n > 0 && n <= 99999999 ? Math.round(n * 100) / 100 : 0; };

function Edit({ w, onClose }: { w?: W; onClose: () => void }) {
  const { diary, saveDiary, notify } = useStore();
  const [name, setName] = useState(w?.name ?? ''), [target, setTarget] = useState(w ? String(w.target) : ''), [due, setDue] = useState(w?.due ?? ''), [kind, setKind] = useState(w?.kind ?? 'total'), [msg, setMsg] = useState(''), [ask, setAsk] = useState(false);
  const submit = () => {
    if (!name.trim()) return setMsg('先幫願望取個名字');
    if (!num(target)) return setMsg('目標金額要大於 0');
    const p: Patch = { name: name.trim(), target: num(target), due: kind === 'total' && due ? due : null, kind: kind === 'month' ? 'month' : null };
    if (w) saveDiary(w.key, p, `修改願望 ${name.trim()}`);
    else saveDiary('wish:' + crypto.randomUUID(), { ...p, at: new Date().toISOString(), color: wishesOf(diary).length % COLORS.length }, `許願 ${name.trim()}`);
    notify({ text: w ? '改好了' : '願望寫好了' }); onClose();
  };
  const remove = () => { const { key, ...old } = w!; saveDiary(key, null, `刪除願望 ${w!.name}`); notify({ text: '刪掉了', undo: () => saveDiary(key, old as unknown as Patch, `復原願望 ${w!.name}`) }); onClose(); };
  return (
    <Sheet title={w ? '修改願望' : '許一個新願望'} onClose={onClose}>
      <form className="entry" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {!w && <div className="chips">{IDEAS.map((x) => <button type="button" key={x} aria-pressed={name === x} onClick={() => setName(x)}>{x}</button>)}</div>}
        <div className="seg duo" role="group" aria-label="計算方式">{([['total', '存到目標為止'], ['month', '每月重新計算']] as const).map(([k, t]) => <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(k)}>{t}</button>)}</div>
        <div className="card fields">
          <label><span>名稱</span><input value={name} maxLength={30} placeholder="想完成的事" onChange={(e) => { setMsg(''); setName(e.target.value); }} /></label>
          <label><span>目標金額</span><input inputMode="decimal" value={target} placeholder="30000" onChange={(e) => { setMsg(''); setTarget(e.target.value.replace(/[^\d.]/g, '')); }} /></label>
          {kind === 'total' && <label><span>完成日期</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>}
        </div>
        <p className="fine">{kind === 'total' ? '完成日期可以不填。' : '每個月 1 日從 0 開始，只算當月存入的金額。'}</p>
        <p className="msg" role="alert">{msg}</p>
        <button className="btn big">{w ? '儲存修改' : '許願'}</button>
        {w && (ask ? <div className="ask card"><p>要刪除「{w.name}」和它的存入紀錄嗎？10 秒內可以復原。</p><div className="two"><button type="button" className="btn line" onClick={() => setAsk(false)}>先不要</button><button type="button" className="btn" onClick={remove}>刪除</button></div></div> : <button type="button" className="link" onClick={() => setAsk(true)}>刪除這個願望</button>)}
      </form>
    </Sheet>
  );
}

function Save({ w, onClose }: { w: W; onClose: () => void }) {
  const { saveDiary, notify, diary } = useStore();
  const now = wishesOf(diary).find((x) => x.key === w.key) ?? w;
  const [n, setN] = useState(''), [d, setD] = useState(today()), [t, setT] = useState(''), [out, setOut] = useState(false), [msg, setMsg] = useState('');
  const list = depositsOf(now), all = list.reduce((a, x) => a + x.n, 0);
  const submit = () => {
    const v = num(n); if (!v) return setMsg('先輸入金額'); if (!d) return setMsg('請選日期');
    if (out && v > all) return setMsg(`目前只有 ${fmt(all)}，不能取出更多`);
    const id = crypto.randomUUID().slice(0, 8);
    saveDiary(w.key, { deposits: { [id]: { d, n: out ? -v : v, ...(t.trim() && { t: t.trim() }) } } }, `${w.name} ${out ? '取出' : '存入'} ${fmt(v)}`);
    notify({ text: out ? '取出了，之後再慢慢存' : '存好了', undo: () => saveDiary(w.key, { deposits: { [id]: null } }, `復原 ${w.name}`) }); onClose();
  };
  return (
    <Sheet title={w.name} onClose={onClose}>
      <form className="entry" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <div className="seg duo" role="group" aria-label="存入或取出"><button type="button" aria-pressed={!out} onClick={() => setOut(false)}>存入</button><button type="button" aria-pressed={out} onClick={() => setOut(true)}>取出</button></div>
        <label className="amount"><span>金額</span><input inputMode="decimal" autoFocus value={n} placeholder="0" onChange={(e) => { setMsg(''); setN(e.target.value.replace(/[^\d.]/g, '').slice(0, 9)); }} /></label>
        <div className="card fields"><label><span>日期</span><input type="date" required value={d} onChange={(e) => setD(e.target.value)} /></label><label><span>備註</span><input value={t} maxLength={40} placeholder="可不填" onChange={(e) => setT(e.target.value)} /></label></div>
        <p className="fine">這裡只記錄存了多少，不會寫進記帳試算表，也不會算成支出。</p>
        <p className="msg" role="alert">{msg}</p>
        <button className="btn big">{out ? '取出' : '存入'}</button>
      </form>
      {!!list.length && <><h3>存入紀錄</h3><div className="card rows">{list.map((x) => <div key={x.id} className="done"><span>{x.n < 0 ? '−' : '+'}{fmt(Math.abs(x.n))}<small>{longDate(x.d)}{x.t ? `　${x.t}` : ''}</small></span><button className="btn line small" aria-label={`刪除 ${shortDate(x.d)} ${fmt(x.n)}`} onClick={() => { const { id, ...v } = x; saveDiary(w.key, { deposits: { [id]: null } }, `刪除 ${w.name} 的一筆`); notify({ text: '刪掉了', undo: () => saveDiary(w.key, { deposits: { [id]: v as unknown as Patch } }, `復原 ${w.name}`) }); }}>刪除</button></div>)}</div></>}
    </Sheet>
  );
}

export default function Wishes() {
  const { diary, diaryReady, saveDiary, notify } = useStore();
  const [edit, setEdit] = useState<W | 'new' | null>(null), [save, setSave] = useState<W | null>(null);
  const all = wishesOf(diary), open = all.filter((w) => !w.done), done = all.filter((w) => w.done), month = today().slice(0, 7);
  return (
    <div className="page">
      <header className="head"><div><p>慢慢存，也很好</p><h1>我的願望清單</h1></div><Yuyu size={76} bust pose={done.length && !open.length ? 'happy' : 'rest'} /></header>
      <SyncState /><OldScript />
      {open.map((w) => { const s = savedIn(w, month), [c, bg] = COLORS[(w.color ?? 0) % COLORS.length]; return (
        <section key={w.key} className="card wish">
          <div className="line"><h2>{w.name}</h2><span className="fine">{w.kind === 'month' ? `${Number(month.slice(5))} 月` : w.due ? `${longDate(w.due)} 前` : '沒有期限'}</span></div>
          <p><b>{fmt(s.sum)}</b><span className="fine">　目標 {fmt(w.target)}</span></p>
          <div className="prog" role="progressbar" aria-label={`${w.name}進度`} aria-valuenow={s.pct} aria-valuemin={0} aria-valuemax={100} style={{ background: bg }}><i style={{ width: `${s.pct}%`, background: c }} /></div>
          <p className="fine">{s.full ? (w.kind === 'month' ? '這個月達成了，辛苦了。' : '存滿了！') : `${s.pct}%，還差 ${fmt(s.left)}`}</p>
          <div className="wish-act"><button className="link" onClick={() => setEdit(w)}>修改</button>
            {s.full && w.kind !== 'month' ? <button className="btn small" onClick={() => { saveDiary(w.key, { done: today() }, `完成願望 ${w.name}`); notify({ text: `「${w.name}」完成了，恭喜！` }); }}>完成願望</button> : null}
            <button className="btn line small" onClick={() => setSave(w)}>存入一筆</button></div>
        </section>); })}
      {diaryReady && !all.length && <section className="card empty"><b>還沒有願望</b><span>想去的地方、想買的東西，或只是想存一筆安心的錢。</span></section>}
      {!diaryReady && <p className="fine">載入中</p>}
      <button className="wish-new" onClick={() => setEdit('new')}>許一個新願望</button>
      {done.map((w) => <section key={w.key} className="card wish-done"><Yuyu size={58} bust pose="happy" /><div><h2>{w.name}　完成了</h2><p className="fine">{longDate(w.done!)} 完成，目標 {fmt(w.target)}。</p></div><button className="link" onClick={() => saveDiary(w.key, { done: null }, `重新打開 ${w.name}`)}>重新打開</button></section>)}
      <p className="fine">累積金額只計算你親手存入的紀錄，不會拿結餘自動推算。</p>
      {edit && <Edit w={edit === 'new' ? undefined : edit} onClose={() => setEdit(null)} />}
      {save && <Save w={save} onClose={() => setSave(null)} />}
    </div>
  );
}
