/** 貼紙目錄：12 張基本貼紙、每個月 4 張，紀念貼紙用程式畫。 */
export interface Sticker { id: string; name: string; how: string; free?: boolean; month?: number; days?: number; svg?: string; img?: string }

const F = '一開始就有';
const B = (id: string, name: string): Sticker => ({ id, name, how: F, free: true, img: `/assets/diary/stickers/${id}.webp` });
const base: Sticker[] = [
  B('yuzu', '柚子'), B('taiyaki', '鯛魚燒'), B('pencil', '鉛筆'), B('notebook', '小手帳'),
  B('milktea', '珍珠奶茶'), B('onigiri', '飯糰'), B('toast', '吐司'), B('noodles', '熱湯麵'),
  B('bag', '帆布袋'), B('bus', '小巴士'), B('plant', '小綠植'), B('cat', '睡覺的貓'),
];
const face = (y: number) => `<circle cx="20" cy="${y}" r="1.3" fill="#66544A" stroke="none"/><circle cx="28" cy="${y}" r="1.3" fill="#66544A" stroke="none"/><path d="M22 ${y + 3}q2 2 4 0" fill="none"/>`;
const how = (month: number, days: number) => `在任何一年的 ${month} 月記帳滿 ${days} 天`;
/** 每個月一組 4 張，記帳滿 3、7、12、18 天各得一張。 */
const P = (month: number, dir: string, list: [string, string][]): Sticker[] => list.map(([name, file], i) => ({
  id: `m${String(month).padStart(2, '0')}_${file}`, name, month, days: [3, 7, 12, 18][i], how: how(month, [3, 7, 12, 18][i]), img: `/assets/themes/monthly/${dir}/sticker_${file}.webp`,
}));
const monthly: Sticker[] = [
  ...P(1, '01_snow', [['雪花', 'flake'], ['手套', 'mittens'], ['熱可可', 'cocoa'], ['圍巾', 'scarf']]),
  ...P(2, '02_strawberry', [['草莓', 'berry'], ['草莓蛋糕', 'cake'], ['愛心', 'heart'], ['杯子蛋糕', 'cupcake']]),
  ...P(3, '03_sakura', [['櫻花', 'flower'], ['三色糰子', 'dango'], ['賞花便當', 'bento'], ['抹茶', 'tea']]),
  ...P(4, '04_garden', [['小雛菊', 'daisy'], ['蝴蝶', 'butterfly'], ['澆水壺', 'wateringcan'], ['小盆栽', 'sprout']]),
  ...P(5, '05_picnic', [['野餐籃', 'basket'], ['三明治', 'sandwich'], ['檸檬水', 'lemonade'], ['蘋果', 'apple']]),
  ...P(6, '06_rain', [['雨傘', 'umbrella'], ['水滴', 'drops'], ['拿鐵', 'latte'], ['下雨的雲', 'cloud']]),
  ...P(7, '07_sea', [['霜淇淋', 'softcream'], ['貝殼', 'shell'], ['海浪', 'wave'], ['海星', 'starfish']]),
  ...P(8, '08_matsuri', [['燈籠', 'lantern'], ['煙火', 'fireworks'], ['團扇', 'fan'], ['蘋果糖', 'candyapple']]),
  ...P(9, '09_forest', [['蘑菇', 'mushroom'], ['葉子', 'leaf'], ['松果', 'pinecone'], ['露營燈', 'light']]),
  ...P(10, '10_pumpkin', [['笑臉南瓜', 'pumpkin'], ['小幽靈', 'ghost'], ['魔女帽', 'hat'], ['星星', 'star']]),
  ...P(11, '11_coffee', [['咖啡', 'coffee'], ['翻開的書', 'book'], ['楓葉', 'maple'], ['可頌', 'croissant']]),
  ...P(12, '12_xmas', [['聖誕樹', 'tree'], ['禮物盒', 'gifts'], ['雪人', 'snowman'], ['拐杖糖', 'cane']]),
];
const special: Sticker[] = [
  { id: 'tidy', name: '整理好了印章', how: '寫下任何一個月的回顧', svg: `<circle cx="24" cy="24" r="17" fill="#FBE9EC" stroke="#A84F62"/><circle cx="24" cy="24" r="13" fill="none" stroke="#A84F62" stroke-dasharray="2 3"/><path d="M16 24l6 6 11-12" fill="none" stroke="#A84F62" stroke-width="3"/>` },
  { id: 'star', name: '願望星星', how: '完成一個願望', svg: `<path d="M24 5l5.500 12 13 1.500-9.700 8.800 2.700 12.900L24 33.700 12.500 40.200l2.700-12.900L5.500 18.500l13-1.500z" fill="#F7D266"/>${face(22)}` },
  { id: 'ribbon', name: '年度緞帶', how: '寫下任何一年的回顧', svg: `<path d="M17 26l-6 17 7-3 4 4 3-13zM31 26l6 17-7-3-4 4-3-13z" fill="#C9BCE2"/><circle cx="24" cy="19" r="13" fill="#DDD5EC"/><circle cx="24" cy="19" r="8" fill="#FFF9F0"/><path d="M20 19l3 3 5-6" fill="none"/>` },
];
export const STICKERS: Sticker[] = [...base, ...monthly, ...special];
export const STICKER: Record<string, Sticker> = Object.fromEntries(STICKERS.map((s) => [s.id, s]));
// 某個月換成正式貼紙組之前收集的那張（m04 這種舊編號），改顯示正式組的第一張
for (let m = 1; m <= 12; m++) { const old = 'm' + String(m).padStart(2, '0'); STICKER[old] ??= monthly.find((s) => s.month === m)!; }
export const monthStickers = (m: number) => monthly.filter((s) => s.month === m);
export const MAX_ON_DAY = 3;

/** 圖案外圍加一圈白邊，看起來像剪下來的貼紙。 */
export const stickerSvg = (s: Sticker, size = 48) => {
  const art = s.svg ?? '';
  const under = art.replace(/ stroke="#[^"]+"| stroke-width="[^"]+"| stroke-dasharray="[^"]+"/g, '');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${size}" height="${size}" stroke-linecap="round" stroke-linejoin="round"><g stroke="#fff" stroke-width="6">${under}</g><g stroke="#66544A" stroke-width="1.700">${art}</g></svg>`;
};

export const MOODS = [
  { id: 'great', name: '很開心', color: '#FBE08F', d: 'M8 13q4 5 8 0z' },
  { id: 'good', name: '還不錯', color: '#CFE0C5', d: 'M9 14q3 3 6 0' },
  { id: 'calm', name: '平平的', color: '#E9E3DC', d: 'M9 15h6' },
  { id: 'tired', name: '有點累', color: '#CBD8EA', d: 'M9 16q3-2 6 0' },
  { id: 'sad', name: '不太好', color: '#DDD5EC', d: 'M8.500 17q3.500-4 7 0' },
];
export const MOOD = Object.fromEntries(MOODS.map((m) => [m.id, m]));
