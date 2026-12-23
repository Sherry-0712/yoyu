/** 小世界的物品、等級和成就。之後要加家具或衣服，只改這裡和 config/themes.ts。 */
import { THEMES } from './themes';

export interface Item { id: string; name: string; img: string; w: number; flat?: boolean; lv?: number; month?: number; days?: number; how: string }
const f = (id: string, name: string, w: number, lv: number, flat?: boolean): Item => ({ id, name, img: `/assets/room/furniture/${id}_01.webp`, w, lv, flat, how: lv === 1 ? '一開始就有' : `升到 Lv. ${lv}` });
const basic: Item[] = [f('bed', '格紋小床', 54, 1), f('rug', '柚子地毯', 44, 1, true), f('desk', '小木桌', 40, 2), f('chair', '粉紅椅墊椅', 20, 3), f('lamp', '落地燈', 17, 4), f('shelf', '小書櫃', 34, 5)];
export const DECOR_DAYS = [5, 15], OUTFIT_DAYS = 10;
const seasonal: Item[] = Object.entries(THEMES).flatMap(([m, t]) => (t.art?.decor ?? []).map((d, i) => ({ ...d, month: +m, days: DECOR_DAYS[i], how: `在任何一年的 ${m} 月記帳滿 ${DECOR_DAYS[i]} 天` })));
export const ITEMS = [...basic, ...seasonal];
export const ITEM: Record<string, Item> = Object.fromEntries(ITEMS.map((x) => [x.id, x]));

/** 第一次擺出來的位置（占房間寬、高的百分比） */
export const SPOT: Record<string, [number, number]> = {
  bed: [34, 79], rug: [58, 96], desk: [70, 76], chair: [74, 87], lamp: [89, 79], shelf: [50, 73], '01_kotatsu': [36, 95], '01_stove': [13, 91],
  '02_cushion': [24, 88], '02_showcase': [62, 73], '03_vase': [88, 74], '03_picnic': [44, 97], '04_stand': [66, 73], '04_toolbox': [28, 94], '05_mat': [44, 97], '05_basket': [80, 92], '06_umbrellas': [12, 90], '06_espresso': [84, 85],
  '07_deckchair': [72, 82], '07_shell': [20, 95], '08_goldfish': [82, 90], '08_lanterns': [24, 43], '09_oillight': [87, 92], '09_tent': [66, 78],
  '10_jack': [78, 95], '10_magicshelf': [70, 73], '11_books': [85, 94], '11_sofa': [66, 80], '12_tree': [84, 83], '12_gifts': [80, 95],
};

/** 有側面圖的家具可以轉向：數字是側面的寬度（占房間寬度的百分比）。圖放在 public/assets/room/side/。 */
const SIDES: Record<string, number> = { bed: 36, desk: 30, chair: 21, shelf: 15.5, '02_showcase': 23, '04_stand': 26, '10_magicshelf': 17, '11_sofa': 39 };
export const sideOf = (id: string) => (SIDES[id] ? { img: `/assets/room/side/${id}.webp`, w: SIDES[id] } : null);

export interface Outfit { id: string; name: string; month?: number; stand: string; play: string; how: string }
const base = '/assets/character/base/yuyu_';
export const OUTFITS: Outfit[] = [
  { id: 'base', name: '日常開襟衫', stand: base + 'base.webp', play: base + 'happy.webp', how: '一開始就有' },
  ...Object.entries(THEMES).filter(([, t]) => t.art).map(([m, t]) => ({ id: 'o' + m, name: t.art!.outfit, month: +m, stand: t.art!.stand, play: t.art!.play, how: `在任何一年的 ${m} 月記帳滿 ${OUTFIT_DAYS} 天` })),
];
/** 日常服有比較多動作 */
export const BASE_POSES = ['wave', 'happy', 'drink', 'write', 'rest'].map((p) => base + p + '.webp');

export const WALLS = [
  { id: 'cream', name: '奶油白', color: '', lv: 1 }, { id: 'pink', name: '櫻花粉', color: '#F9DDE1', lv: 2 }, { id: 'sage', name: '鼠尾草', color: '#DCE8D3', lv: 4 },
  { id: 'sky', name: '天空藍', color: '#D6E7F0', lv: 6 }, { id: 'lilac', name: '薰衣草', color: '#E4DBF1', lv: 8 }, { id: 'honey', name: '柚子黃', color: '#FBECB9', lv: 10 },
];
export const FLOORS = [
  { id: 'honey', name: '蜂蜜木', color: '', lv: 1 }, { id: 'walnut', name: '胡桃木', color: '#C99F7C', lv: 3 }, { id: 'rose', name: '玫瑰木', color: '#EDC0B4', lv: 7 }, { id: 'ash', name: '灰橡木', color: '#D3D0CC', lv: 9 },
];

export const TITLES: [number, string][] = [[1, '小手帳新生'], [3, '小手帳見習生'], [6, '手帳好朋友'], [10, '生活記錄家'], [15, '日日有餘達人'], [20, '手帳收藏家'], [30, '時光守護者']];

export const XP = { day: 10, page: 5, week: 20, hi: 2, badge: 20, review: 30, year: 100, wish: 50 };
export const WEEK_DAYS = 4;
export const XP_RULES: [string, number][] = [
  ['記帳的每一天', XP.day], [`一週記帳滿 ${WEEK_DAYS} 天`, XP.week], ['寫小記、選心情或貼貼紙的每一天', XP.page], ['寫月回顧', XP.review], ['寫年回顧', XP.year], ['完成一個願望', XP.wish], ['拿到一個成就', XP.badge], ['每天打一次招呼', XP.hi],
];

export type Stat = 'days' | 'weeks' | 'pages' | 'stickers' | 'reviews' | 'wishes' | 'outfits' | 'placed';
export const BADGES: { id: string; name: string; stat: Stat; n: number; how: string }[] = [
  { id: 'd1', name: '第一筆', stat: 'days', n: 1, how: '記下第一天的帳' }, { id: 'd30', name: '記了 30 天', stat: 'days', n: 30, how: '累計記帳 30 天' },
  { id: 'd100', name: '記了 100 天', stat: 'days', n: 100, how: '累計記帳 100 天' }, { id: 'd365', name: '記了 365 天', stat: 'days', n: 365, how: '累計記帳 365 天' }, { id: 'd1000', name: '記了 1000 天', stat: 'days', n: 1000, how: '累計記帳 1000 天' },
  { id: 'w4', name: '一個月的好習慣', stat: 'weeks', n: 4, how: `有 4 週記帳滿 ${WEEK_DAYS} 天` }, { id: 'w26', name: '半年的好習慣', stat: 'weeks', n: 26, how: `有 26 週記帳滿 ${WEEK_DAYS} 天` },
  { id: 'p1', name: '第一頁手帳', stat: 'pages', n: 1, how: '寫下第一天的手帳' }, { id: 'p30', name: '生活觀察家', stat: 'pages', n: 30, how: '有 30 天的手帳' }, { id: 'p100', name: '一百頁生活', stat: 'pages', n: 100, how: '有 100 天的手帳' },
  { id: 's20', name: '貼紙愛好者', stat: 'stickers', n: 20, how: '收集 20 張貼紙' }, { id: 's35', name: '貼紙達人', stat: 'stickers', n: 35, how: '收集 35 張貼紙' },
  { id: 'r1', name: '回頭看看', stat: 'reviews', n: 1, how: '寫一次月回顧' }, { id: 'r12', name: '十二個月的話', stat: 'reviews', n: 12, how: '寫 12 次月回顧' },
  { id: 'v1', name: '願望成真', stat: 'wishes', n: 1, how: '完成 1 個願望' }, { id: 'v5', name: '一步一步來', stat: 'wishes', n: 5, how: '完成 5 個願望' },
  { id: 'o3', name: '換季了', stat: 'outfits', n: 3, how: '收集 3 套衣服' }, { id: 'h5', name: '溫暖小窩', stat: 'placed', n: 5, how: '房間擺 5 件物品' },
];

export const LINES = ['今天也慢慢來就好。', '有好好吃飯嗎？', '記不起來的花費，寫個大概也可以喔。', '花錢買到開心，也是很好的紀錄。', '休息一下，我在這裡看手帳。', '想到什麼就寫下來吧。', '你來了，我好開心。', '這個月辛苦了。', '願望慢慢存，不用急。', '隔了幾天才來也沒關係。'];
