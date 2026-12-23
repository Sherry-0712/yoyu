import { BADGES, FLOORS, ITEMS, OUTFIT_DAYS, OUTFITS, TITLES, WALLS, WEEK_DAYS, XP, type Stat } from '@/config/world';
import { monthStickers, STICKERS } from '@/config/stickers';
import { gotStickers, wishesOf } from './diary';
import { addDays } from './finance';
import type { Diary, Patch, YearView } from './types';

type Nums = Record<string, number>; type Dates = Record<string, string>;
export interface Game {
  start?: string; name?: string; outfit?: string; lv?: number; hi?: string; hiN?: number;
  /** 每個月記帳、寫手帳的最多天數。只會增加，刪掉紀錄也不會扣。 */
  days?: Nums; pages?: Nums; weeks?: Nums; once?: Dates; badge?: Dates; own?: Dates; gift?: Dates;
}
export interface Spot { x: number; y: number; f?: boolean; /** 轉成側面 */ s?: boolean }
export interface Room { items?: Record<string, Spot>; wall?: string; floor?: string; me?: Spot }
export const gameOf = (d: Diary) => (d['meta:game'] ?? {}) as Game;
export const roomOf = (d: Diary) => (d['meta:room'] ?? {}) as unknown as Room;
export const nameOf = (d: Diary) => gameOf(d).name || '柚柚';

const add = (o: Nums = {}) => Object.values(o).reduce((a, b) => a + b, 0);
const size = (o: object = {}) => Object.keys(o).length;
const kind = (k: string) => (k.startsWith('wish:') ? XP.wish : k.startsWith('year:') ? XP.year : XP.review);
export const xpOf = (g: Game) => add(g.days) * XP.day + add(g.pages) * XP.page + size(g.weeks) * XP.week + size(g.badge) * XP.badge + (g.hiN ?? 0) * XP.hi + Object.keys(g.once ?? {}).reduce((a, k) => a + kind(k), 0);

/** 每一級需要 60、80、100…，最多 200。 */
export const needFor = (lv: number) => Math.min(200, 60 + 20 * (lv - 1));
export function levelOf(xp: number) { let lv = 1, left = xp; while (left >= needFor(lv)) { left -= needFor(lv); lv++; } return { lv, now: left, need: needFor(lv), title: TITLES.filter(([n]) => n <= lv).at(-1)![1] }; }

const monday = (d: string) => addDays(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7));
const countBy = (list: Iterable<string>, key: (d: string) => string) => { const o: Nums = {}; for (const d of list) o[key(d)] = (o[key(d)] ?? 0) + 1; return o; };

export function ownedItems(g: Game) { const lv = g.lv ?? 1; return ITEMS.filter((i) => (i.lv && i.lv <= lv) || g.own?.[i.id]); }
export function ownedOutfits(g: Game) { return OUTFITS.filter((o) => !o.month || g.own?.[o.id]); }
/** 當月的衣服可以先試穿；收集到之後任何時候都能穿。 */
export function wearing(g: Game, month: number) {
  const own = ownedOutfits(g), now = OUTFITS.find((o) => o.month === month);
  if (g.outfit && g.outfit !== 'auto') { const o = own.find((x) => x.id === g.outfit) ?? (now?.id === g.outfit ? now : null); if (o) return o; }
  return now ?? OUTFITS[0];
}
export const giftsLeft = (g: Game) => Math.max(0, Object.keys(g.once ?? {}).filter((k) => k.startsWith('wish:')).length - size(g.gift));

export function stats(diary: Diary, years: YearView[], recorded: Set<string>): Record<Stat, number> {
  const g = gameOf(diary), got = gotStickers(diary);
  return {
    days: Math.max(years.reduce((a, y) => a + y.months.reduce((b, m) => b + (m.days ?? 0), 0), 0), recorded.size), weeks: size(g.weeks),
    pages: Object.keys(diary).filter((k) => k.startsWith('day:')).length, stickers: STICKERS.filter((s) => s.free || got[s.id]).length,
    reviews: Object.keys(g.once ?? {}).filter((k) => k.startsWith('month:')).length, wishes: Object.keys(g.once ?? {}).filter((k) => k.startsWith('wish:')).length,
    outfits: ownedOutfits(g).length, placed: size(roomOf(diary).items),
  };
}

/** 檢查現在該得到什麼。全部只增不減；沒有新東西時回傳 null。 */
export function collect(diary: Diary, recorded: Set<string>, years: YearView[], today: string) {
  const g = gameOf(diary), start = g.start ?? today.slice(0, 7), won: string[] = [];
  const game: Patch = {}, put = (k: keyof Game, id: string, v: string | number) => { game[k] = { ...(game[k] as Patch), [id]: v }; };
  if (!g.start) game.start = start;
  const past = [...recorded].filter((d) => d <= today);

  for (const [m, n] of Object.entries(countBy(past.filter((d) => d.slice(0, 7) >= start), (d) => d.slice(0, 7)))) if (n > (g.days?.[m] ?? 0)) put('days', m, n);
  const pages = Object.keys(diary).filter((k) => k.startsWith('day:') && k.slice(4, 11) >= start && k.slice(4) <= today).map((k) => k.slice(4));
  for (const [m, n] of Object.entries(countBy(pages, (d) => d.slice(0, 7)))) if (n > (g.pages?.[m] ?? 0)) put('pages', m, n);
  for (const [w, n] of Object.entries(countBy(past.filter((d) => d.slice(0, 7) >= start), monday))) if (n >= WEEK_DAYS && !g.weeks?.[w]) put('weeks', w, 1);
  const once = [...Object.keys(diary).filter((k) => /^(month|year):/.test(k) && diary[k].note), ...wishesOf(diary).filter((w) => w.done).map((w) => w.key)];
  for (const k of once) if (!g.once?.[k]) { put('once', k, today); if (k.startsWith('wish:')) won.push('一份願望禮物'); }

  // 每個月的貼紙、衣服、房間裝飾：看那個月份實際記了幾天
  const got = gotStickers(diary), stickers: Patch = {}, best: Nums = {};
  for (const [m, n] of Object.entries(countBy(past, (d) => d.slice(0, 7)))) best[+m.slice(5)] = Math.max(best[+m.slice(5)] ?? 0, n);
  for (const [m, n] of Object.entries(best)) {
    for (const s of monthStickers(+m)) if (n >= s.days! && !got[s.id]) { stickers[s.id] = today; won.push(s.name); }
    for (const o of OUTFITS) if (o.month === +m && n >= OUTFIT_DAYS && !g.own?.[o.id]) { put('own', o.id, today); won.push(o.name); }
    for (const i of ITEMS) if (i.month === +m && n >= i.days! && !g.own?.[i.id]) { put('own', i.id, today); won.push(i.name); }
  }
  const special: [string, string, boolean][] = [['tidy', '整理好了印章', once.some((k) => k.startsWith('month:'))], ['ribbon', '年度緞帶', once.some((k) => k.startsWith('year:'))], ['star', '願望星星', once.some((k) => k.startsWith('wish:'))]];
  for (const [id, name, ok] of special) if (ok && !got[id]) { stickers[id] = today; won.push(name); }

  const s = stats(diary, years, recorded);
  for (const b of BADGES) if (s[b.stat] >= b.n && !g.badge?.[b.id]) { put('badge', b.id, today); won.push(`成就「${b.name}」`); }

  // 等級用加上這次獎勵之後的經驗值計算
  const next: Game = { ...g }; for (const k of ['days', 'pages', 'weeks', 'once', 'badge'] as const) if (game[k]) next[k] = { ...(g[k] as object), ...(game[k] as object) } as never;
  const lv = levelOf(xpOf(next)).lv, was = g.lv ?? 1;
  let up = '';
  if (lv > was) {
    game.lv = lv;
    const items = [...ITEMS, ...WALLS.map((w) => ({ ...w, name: `${w.name}壁紙` })), ...FLOORS.map((w) => ({ ...w, name: `${w.name}地板` }))].filter((i) => i.lv && i.lv > was && i.lv <= lv).map((i) => i.name);
    won.unshift(...items); up = `${nameOf(diary)}升到 Lv. ${lv}`;
  }
  const has = size(game) > 0, hasS = size(stickers) > 0;
  if (!has && !hasS) return null;
  const list = won.slice(0, 3).join('、') + (won.length > 3 ? ` 等 ${won.length} 項` : '');
  return { game: has ? game : null, stickers: hasS ? stickers : null, text: up || won.length ? [up, won.length && `收到${list}`].filter(Boolean).join('，') : '' };
}
