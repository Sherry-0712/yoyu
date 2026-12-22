/**
 * 貼紙目錄。12 張基本貼紙是正式圖；其他月份和紀念貼紙先用程式畫的簡單圖示，正式圖好了之後，
 * 放進 public/assets/diary/stickers/，在該項加上 img: '/assets/diary/stickers/xxx.webp' 就會換掉。
 */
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
const M = (month: number, id: string, name: string, _theme: string, svg: string): Sticker => ({ id, name, month, days: 10, how: how(month, 10), svg });
/** 收到當月貼紙組後用這個：一組 4 張，記帳滿 3、7、12、18 天各得一張。 */
const P = (month: number, dir: string, list: [string, string][]): Sticker[] => list.map(([name, file], i) => ({
  id: `m${String(month).padStart(2, '0')}_${file}`, name, month, days: [3, 7, 12, 18][i], how: how(month, [3, 7, 12, 18][i]), img: `/assets/themes/monthly/${dir}/sticker_${file}.webp`,
}));
const monthly: Sticker[] = [
  ...P(1, '01_snow', [['雪花', 'flake'], ['手套', 'mittens'], ['熱可可', 'cocoa'], ['圍巾', 'scarf']]),
  ...P(2, '02_strawberry', [['草莓', 'berry'], ['草莓蛋糕', 'cake'], ['愛心', 'heart'], ['杯子蛋糕', 'cupcake']]),
  ...P(3, '03_sakura', [['櫻花', 'flower'], ['三色糰子', 'dango'], ['賞花便當', 'bento'], ['抹茶', 'tea']]),
  M(4, 'm04', '小雛菊', '春日花園', `<path d="M24 28v15M24 38q-8 0-9-6 8 0 9 6z" fill="#A9C7A0"/><g fill="#FFFDF8">${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<ellipse cx="24" cy="9.500" rx="4" ry="6" transform="rotate(${a} 24 18)"/>`).join('')}</g><circle cx="24" cy="18" r="5" fill="#F7D266"/>`),
  M(5, 'm05', '野餐籃', '午後野餐', `<path d="M12 21a12 13 0 0 1 24 0" fill="none"/><path d="M8 21h32l-3 19H11z" fill="#D9AE7C"/><path d="M8 21h32l-1 7-6-3-5 4-5-4-5 4-5-4-4 3z" fill="#F3A7A7"/>`),
  M(6, 'm06', '雨傘', '雨天咖啡館', `<path d="M24 24v14q0 4 4 4t4-4" fill="none"/><path d="M6 25Q7 8 24 8t18 17q-4-4-9-1-4-4-9 0-5-4-9 0-5-3-9 1z" fill="#AEBBDB"/><path d="M24 8V5" fill="none"/>`),
  M(7, 'm07', '冰淇淋', '夏日海邊', `<path d="M15 23h18l-9 20z" fill="#E8BC82"/><path d="M12 23a12 12 0 0 1 24 0q-3 4-6 0-3 4-6 0-3 4-6 0-3 4-6 0z" fill="#9ED3D4"/><circle cx="24" cy="9" r="3.500" fill="#E0707F"/>`),
  M(8, 'm08', '祭典燈籠', '夏日祭典', `<path d="M24 4v5M24 39v5" fill="none"/><ellipse cx="24" cy="24" rx="14" ry="13" fill="#E58A7C"/><path d="M12 18q12 5 24 0M12 30q12-5 24 0" fill="none"/><rect x="17" y="8" width="14" height="4" rx="1" fill="#66544A"/><rect x="17" y="36" width="14" height="4" rx="1" fill="#66544A"/>`),
  M(9, 'm09', '蘑菇', '森林旅行', `<path d="M18 26h12l2 13q0 3-8 3t-8-3z" fill="#FFF3DF"/><path d="M6 27Q7 8 24 8t18 19q-18 5-36 0z" fill="#CC8260"/><g fill="#FFF9F0" stroke="none"><circle cx="16" cy="19" r="3"/><circle cx="27" cy="14" r="2.500"/><circle cx="33" cy="22" r="3"/></g>`),
  M(10, 'm10', '南瓜', '南瓜魔法屋', `<path d="M24 14q-1-6 4-8" fill="none"/><ellipse cx="14" cy="27" rx="9" ry="12" fill="#EFA35B"/><ellipse cx="34" cy="27" rx="9" ry="12" fill="#EFA35B"/><ellipse cx="24" cy="27" rx="9" ry="13" fill="#F4B26F"/>${face(26)}`),
  M(11, 'm11', '咖啡和書', '暖暖咖啡時光', `<rect x="7" y="33" width="34" height="8" rx="2" fill="#B98C68"/><path d="M12 37h24" fill="none" stroke="#FFF3DF"/><path d="M32 19h3a4 4 0 0 1 0 8h-3" fill="none"/><path d="M12 16h20v9a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8z" fill="#FFF3DF"/><path d="M18 12q-3-3 0-6M25 12q-3-3 0-6" fill="none"/>`),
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
