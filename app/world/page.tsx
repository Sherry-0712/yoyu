'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { StickerSheet } from '@/components/diary';
import { owned } from '@/components/Collector';
import { Icon } from '@/components/icons';
import { RoomView, useRoom } from '@/components/Room';
import { OldScript, Sheet, SyncState } from '@/components/ui';
import { STICKERS } from '@/config/stickers';
import { BADGES, FLOORS, ITEM, ITEMS, OUTFITS, sideOf, SPOT, WALLS, XP_RULES } from '@/config/world';
import { gotStickers } from '@/lib/diary';
import { longDate, splitDate, today } from '@/lib/finance';
import { gameOf, giftsLeft, levelOf, nameOf, ownedItems, ownedOutfits, stats, wearing, xpOf } from '@/lib/game';
import { useStore } from '@/lib/store';

type Open = null | 'wear' | 'stickers' | 'badges' | 'grow' | 'gift';
export default function World() {
  const { diary, diaryReady, saveDiary, notify, periods, loadYear, allYears, recorded } = useStore();
  const g = gameOf(diary), name = nameOf(diary), L = levelOf(xpOf(g)), month = splitDate(today()).m, now = wearing(g, month);
  const [edit, setEdit] = useState(false), [tab, setTab] = useState<'items' | 'wall' | 'floor'>('items'), [picked, pick] = useState<string | null>(null), [open, setOpen] = useState<Open>(null);
  const { room, items, put, save } = useRoom();
  // 累計天數需要每一年的資料，第一次進來時補讀
  const need = periods.filter((p) => !allYears.some((y) => y.year === p.year)).map((p) => p.year).join();
  useEffect(() => { if (need) need.split(',').forEach((y) => loadYear(+y)); }, [need, loadYear]);
  const mine = new Set(ownedItems(g).map((i) => i.id)), clothes = ownedOutfits(g), S = stats(diary, allYears, recorded), gifts = giftsLeft(g);
  useEffect(() => { if (edit) scrollTo(0, 0); }, [edit]);
  const wear = (id: string) => saveDiary('meta:game', { outfit: id === 'auto' ? null : id }, '換衣服');
  const lv = g.lv ?? 1, sel = picked && picked !== 'me' ? items[picked] : null;
  const toggle = (id: string) => { if (items[id]) { put(id, null); if (picked === id) pick(null); } else { const [x, y] = SPOT[id] ?? [50, ITEM[id].flat ? 95 : 84]; put(id, { x, y }); pick(id); } };
  const take = (id: string, what: string) => { saveDiary('meta:game', { own: { [id]: today() }, gift: { [id]: today() } }, `願望禮物：${what}`); notify({ text: `收到「${what}」` }); setOpen(null); };
  return (
    <div className={edit ? 'page world on' : 'page world'}>
      <header className="head"><div><p>{L.title}</p><h1>我的小世界</h1></div>{!edit && <button className="btn line small" onClick={() => { setEdit(true); pick(null); }}>佈置房間</button>}</header>
      <SyncState /><OldScript />
      <button className="card level" onClick={() => setOpen('grow')} aria-label={`${name}，等級 ${L.lv}，離下一級還有 ${L.need - L.now} 經驗值，看成長紀錄`}>
        <span className="line"><b>{name}　Lv. {L.lv}</b><small>{L.now} / {L.need}</small></span><span className="prog"><i style={{ width: `${(L.now / L.need) * 100}%` }} /></span></button>
      <RoomView edit={edit} outfit={now} picked={picked} pick={pick} />
      <div className="side">{edit ? <section className="card tray">
        <div className="tray-top"><p className="fine">{picked ? <b>{picked === 'me' ? name : ITEM[picked]?.name}</b> : '拖曳可以移動，點一下可以轉向、翻面或收起來。'}</p>
          {picked && (picked === 'me' ? <button className="link" onClick={() => save({ me: { ...(room.me ?? { x: 62, y: 91 }), f: !room.me?.f } })}>翻面</button>
            : sel && <>{sideOf(picked) && <button className="link" onClick={() => put(picked, { ...sel, s: !sel.s })}>轉向</button>}<button className="link" onClick={() => put(picked, { ...sel, f: !sel.f })}>翻面</button><button className="link" onClick={() => toggle(picked)}>收起來</button></>)}
          <button className="btn small" onClick={() => { setEdit(false); pick(null); }}>完成</button></div>
        <div className="seg" role="group" aria-label="佈置項目">{([['items', '家具'], ['wall', '壁紙'], ['floor', '地板']] as const).map(([k, t]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)}>{t}</button>)}</div>
        {tab === 'items' ? <div className="shelf">{[...ITEMS].sort((a, b) => +mine.has(b.id) - +mine.has(a.id)).map((i) => mine.has(i.id)
          ? <button key={i.id} aria-pressed={!!items[i.id]} onClick={() => toggle(i.id)}><img src={i.img} alt="" loading="lazy" /><span>{i.name}</span></button>
          : <div key={i.id} className="locked"><img src={i.img} alt="" loading="lazy" /><span>{i.name}</span><small>{i.how}</small></div>)}</div>
          : <div className="shelf">{(tab === 'wall' ? WALLS : FLOORS).map((w) => { const on = (room[tab] ?? (tab === 'wall' ? 'cream' : 'honey')) === w.id, sw = <i className="swatch" style={{ background: w.color || (tab === 'wall' ? '#FBF3E6' : '#E8C48F') }} />;
            return w.lv <= lv ? <button key={w.id} aria-pressed={on} onClick={() => save({ [tab]: w.id })}>{sw}<span>{w.name}</span></button> : <div key={w.id} className="locked">{sw}<span>{w.name}</span><small>升到 Lv. {w.lv}</small></div>; })}</div>}
      </section> : <>
        {!!gifts && <button className="card gift" onClick={() => setOpen('gift')}><b>你有 {gifts} 份願望禮物</b><span>選一件還沒收集到的家具或衣服</span></button>}
        <div className="two boxes">
          <button className="card" onClick={() => setOpen('wear')}><span>衣櫃</span><small>{clothes.length} / {OUTFITS.length} 套</small></button>
          <button className="card" onClick={() => setEdit(true)}><span>家具</span><small>{mine.size} / {ITEMS.length} 件</small></button>
          <button className="card" onClick={() => setOpen('stickers')}><span>貼紙本</span><small>{owned(gotStickers(diary)).length} / {STICKERS.length} 張</small></button>
          <button className="card" onClick={() => setOpen('badges')}><span>成就</span><small>{Object.keys(g.badge ?? {}).length} / {BADGES.length} 個</small></button>
        </div>
        <Link href="/wishes" className="to-sync show">打開願望清單</Link>
        {!diaryReady && <p className="fine">載入中</p>}
      </>}</div>
      {open === 'stickers' && <StickerSheet onClose={() => setOpen(null)} />}
      {open === 'wear' && <Sheet title="衣櫃" onClose={() => setOpen(null)}>
        <div className="wear"><button aria-pressed={!g.outfit} onClick={() => wear('auto')}><img src={(OUTFITS.find((o) => o.month === month) ?? OUTFITS[0]).stand} alt="" /><span>跟著月份換</span><small>每個月自動換季</small></button>
          {OUTFITS.map((o) => { const has = clothes.includes(o), trial = o.month === month; return has || trial
            ? <button key={o.id} aria-pressed={g.outfit === o.id} onClick={() => wear(o.id)}><img src={o.stand} alt="" /><span>{o.name}</span><small>{has ? (g.own?.[o.id] ? longDate(g.own[o.id]) : o.how) : '這個月可以試穿'}</small></button>
            : <div key={o.id} className="locked"><img src={o.stand} alt="" /><span>{o.name}</span><small>{o.how}</small></div>; })}</div>
        <button className="btn big" onClick={() => setOpen(null)}>穿好了</button></Sheet>}
      {open === 'badges' && <Sheet title="成就" onClose={() => setOpen(null)}>
        <p className="fine center">拿到就會一直留著，不會因為休息或花比較多而消失。</p>
        <div className="card rows">{BADGES.map((b) => { const d = g.badge?.[b.id]; return <div key={b.id} className={d ? 'badge on' : 'badge'}><i aria-hidden="true"><Icon n="star" s={22} /></i><span>{b.name}<small>{b.how}</small></span><small>{d ? longDate(d) : `${Math.min(S[b.stat], b.n)} / ${b.n}`}</small></div>; })}</div></Sheet>}
      {open === 'gift' && <Sheet title="願望禮物" onClose={() => setOpen(null)}><p className="fine center">完成願望的禮物，選一件帶回家。</p>
        <div className="shelf wide">{ITEMS.filter((i) => !mine.has(i.id)).map((i) => <button key={i.id} onClick={() => take(i.id, i.name)}><img src={i.img} alt="" /><span>{i.name}</span></button>)}{OUTFITS.filter((o) => !clothes.includes(o)).map((o) => <button key={o.id} onClick={() => take(o.id, o.name)}><img src={o.stand} alt="" /><span>{o.name}</span></button>)}</div>
        {mine.size === ITEMS.length && clothes.length === OUTFITS.length && <p className="center">目前全部都收集到了，禮物先幫你留著。</p>}</Sheet>}
      {open === 'grow' && <Grow onClose={() => setOpen(null)} />}
    </div>
  );
}

function Grow({ onClose }: { onClose: () => void }) {
  const { diary, saveDiary } = useStore();
  const g = gameOf(diary), xp = xpOf(g), L = levelOf(xp), [name, setName] = useState(nameOf(diary));
  const done = () => { const n = name.trim(); if (n && n !== nameOf(diary)) saveDiary('meta:game', { name: n === '柚柚' ? null : n }, '改名字'); onClose(); };
  return (
    <Sheet title="成長紀錄" onClose={done}>
      <div className="detail-amount">Lv. {L.lv}</div><p className="center">{L.title}，共 {xp.toLocaleString('en-US')} 經驗值</p>
      <div className="card fields"><label><span>名字</span><input value={name} maxLength={12} onChange={(e) => setName(e.target.value)} /></label></div>
      <h3>怎麼得到經驗值</h3>
      <dl className="card detail">{XP_RULES.map(([t, n]) => <div key={t}><dt>{t}</dt><dd>+{n}</dd></div>)}</dl>
      <p className="fine">花多花少都一樣。沒記帳的日子不會扣分，刪掉紀錄也不會扣。{g.start && `從 ${Number(g.start.slice(0, 4))} 年 ${Number(g.start.slice(5))} 月開始計算。`}</p>
      <button className="btn big" onClick={done}>好</button>
    </Sheet>
  );
}
