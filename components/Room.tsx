'use client';
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ROOM_BG } from '@/config/assets';
import { BASE_POSES, FLOORS, ITEM, LINES, sideOf, WALLS, type Outfit } from '@/config/world';
import { today } from '@/lib/finance';
import { gameOf, nameOf, roomOf, type Room, type Spot } from '@/lib/game';
import { useStore } from '@/lib/store';
import type { Patch } from '@/lib/types';

/** 平常拖曳放開後，會落在地板上；想放在別的高度可以用佈置模式。 */
const GROUND = 74;
const START: Record<string, Spot> = { bed: { x: 34, y: 79 }, rug: { x: 58, y: 96 } }, ME: Spot = { x: 62, y: 91 };
/** 還沒佈置過時用預設擺法；收光家具後不會自己跑回來。 */
export const placed = (r: Room & { set?: number }) => (r.set ? r.items ?? {} : START);
const near = (y: number) => Math.max(0.74, Math.min(1.1, 0.8 + (y - 70) * 0.0095));

export function useRoom() {
  const { diary, saveDiary } = useStore();
  const room = roomOf(diary) as Room & { set?: number }, items = placed(room);
  const save = (p: Patch) => saveDiary('meta:room', p, '佈置房間');
  const put = (id: string, s: Spot | null) => { const all = room.set ? {} : START; save({ set: 1, items: { ...all, [id]: s } as unknown as Patch }); };
  return { room, items, save, put };
}

export function RoomView({ edit, outfit, picked, pick }: { edit: boolean; outfit: Outfit; picked: string | null; pick: (id: string | null) => void }) {
  const { diary, saveDiary } = useStore();
  const { room, items, put, save } = useRoom(), g = gameOf(diary), name = nameOf(diary);
  const box = useRef<HTMLDivElement>(null), from = useRef<{ id: string; dx: number; dy: number; moved: boolean } | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const [act, setAct] = useState(-1), [line, setLine] = useState('');
  const me = room.me ?? ME, spot = (id: string, s: Spot) => (drag?.id === id ? { ...s, x: drag.x, y: drag.y } : s);
  const clamp = (x: number, y: number) => ({ x: Math.round(Math.max(4, Math.min(96, x)) * 10) / 10, y: Math.round(Math.max(38, Math.min(99, y)) * 10) / 10 });
  const drop = (id: string, s: Spot) => (id === 'me' ? save({ me: s as unknown as Patch }) : put(id, s));
  const at = (e: PointerEvent) => { const r = box.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }; };
  const tapped = useRef(true);
  const hold = (id: string, s: Spot) => !edit && id !== 'me' ? {} : {
    onPointerDown: (e: PointerEvent) => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); tapped.current = true; const p = at(e); from.current = { id, dx: s.x - p.x, dy: s.y - p.y, moved: false }; if (edit) pick(id); },
    onPointerMove: (e: PointerEvent) => { const f = from.current; if (!f || f.id !== id) return; const p = at(e), n = clamp(p.x + f.dx, p.y + f.dy); if (f.moved || Math.abs(n.x - s.x) + Math.abs(n.y - s.y) > (edit ? 1 : 2.5)) { f.moved = true; tapped.current = false; setDrag({ id, ...n }); } },
    onPointerUp: () => { const f = from.current; from.current = null; if (f?.moved && drag) { drop(id, { ...s, x: drag.x, y: edit ? drag.y : Math.max(GROUND, drag.y) }); if (!edit) { setAct(-1); setLine('到了，這裡也很不錯。'); } } setDrag(null); },
    onPointerCancel: () => { from.current = null; setDrag(null); },
    onKeyDown: (e: KeyboardEvent) => { const d = ({ ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] } as Record<string, number[]>)[e.key]; if (d) { e.preventDefault(); drop(id, { ...s, ...clamp(s.x + d[0], s.y + d[1]) }); } },
    onFocus: () => { if (edit) pick(id); },
  };
  const greet = () => {
    if (!tapped.current) { tapped.current = true; return; } // 剛剛是拖曳，不是點一下
    setAct((a) => a + 1); setLine(LINES[Math.floor(Math.random() * LINES.length)]);
    const d = today(); if (g.hi !== d) saveDiary('meta:game', { hi: d, hiN: (g.hiN ?? 0) + 1 }, `和${name}打招呼`);
  };
  const held = !edit && drag?.id === 'me';
  const pose = held ? outfit.play : act < 0 ? outfit.stand : outfit.id === 'base' ? BASE_POSES[act % BASE_POSES.length] : act % 2 ? outfit.stand : outfit.play;
  const list = Object.entries(items).filter(([id]) => ITEM[id]).map(([id, s]) => ({ id, ...spot(id, s), raw: s }));
  const m = spot('me', me), tint = (l: { id: string; color: string }[], id?: string) => l.find((w) => w.id === id)?.color;
  const wall = tint(WALLS, room.wall), floor = tint(FLOORS, room.floor);
  return (
    <div ref={box} className={edit ? 'room editing' : 'room'} onPointerDown={(e) => { if (e.target === e.currentTarget) pick(null); }}>
      <img src={ROOM_BG} alt="" draggable={false} />
      {wall && <i className="wall" style={{ background: wall }} />}{floor && <i className="floor" style={{ background: floor }} />}
      {list.map((i) => { const it = { ...ITEM[i.id], ...(i.s && sideOf(i.id)) }, z = it.flat ? 1 : Math.round(i.y * 10); const st = { left: `${i.x}%`, top: `${i.y}%`, width: `${it.w * near(i.y)}%`, zIndex: z }; const im = <img src={it.img} alt={edit ? '' : it.name} draggable={false} style={i.f ? { transform: 'scaleX(-1)' } : undefined} />;
        return edit ? <button key={i.id} className="thing" aria-label={`${it.name}，拖曳或用方向鍵移動`} aria-pressed={picked === i.id} style={st} {...hold(i.id, i.raw)}>{im}</button> : <span key={i.id} className="thing" style={st}>{im}</span>; })}
      <button className={held ? 'thing me held' : 'thing me'} style={{ left: `${m.x}%`, top: `${m.y}%`, height: `${(pose.includes('rest') ? 40 : 45) * near(m.y)}%`, zIndex: Math.round(m.y * 10) + 1 }} aria-label={edit ? `${name}，拖曳或用方向鍵移動` : `和${name}打招呼，按住可以拖曳移動`} aria-pressed={edit ? picked === 'me' : undefined} onClick={edit ? undefined : greet} {...hold('me', me)}>
        <img key={edit ? 'e' : act} className={act >= 0 && !edit && !held ? 'hop' : undefined} src={pose} alt="" draggable={false} style={me.f ? { transform: 'scaleX(-1)' } : undefined} /></button>
      {!edit && <p className="say" role="status">{held ? '哇，飛起來了！' : line || (g.hi === today() ? `按住${name}，可以帶著到處走。` : `點一下打招呼，按住帶著走。`)}</p>}
    </div>
  );
}
