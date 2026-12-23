/** 12 個月主題。要新增主題只改這個檔案。 */
export interface Decor { id: string; name: string; img: string; w: number; flat?: boolean }
export interface Art { cover?: string; outfit: string; stand: string; play: string; decor: Decor[] }
/** decor：檔名、名稱、寬度（占房間寬度的百分比）、是否平鋪在地上 */
const art = (dir: string, outfit: string, play: string, decor: [string, string, number, boolean?][]): Art => {
  const p = `/assets/themes/monthly/${dir}/`;
  return { cover: p + 'cover.webp', outfit, stand: p + 'yuyu_stand.webp', play: p + `yuyu_${play}.webp`, decor: decor.map(([f, name, w, flat]) => ({ id: dir.slice(0, 2) + '_' + f, name, img: p + `deco_${f}.webp`, w, flat })) };
};

/** 首頁和手帳封面用的每月印章 */
export const stampOf = (month: number) => `/assets/ui/stamps/${String(month).padStart(2, '0')}.webp`;

export interface Theme { id: string; name: string; paper: string; soft: string; deep: string; art?: Art }
export const THEMES: Record<number, Theme> = {
  1: { id: 'snow', name: '雪白冬日', paper: '#F1F5F8', soft: '#CFE0EA', deep: '#3F6679', art: art('01_snow', '雪白冬裝', 'drink', [['kotatsu', '暖桌', 48], ['stove', '煤油暖爐', 17]]) },
  2: { id: 'strawberry', name: '草莓甜點屋', paper: '#FFF4F3', soft: '#F8CFD3', deep: '#A8404F', art: art('02_strawberry', '甜點師圍裙', 'cake', [['cushion', '草莓抱枕', 15], ['showcase', '甜點櫃', 32]]) },
  3: { id: 'sakura', name: '櫻花物語', paper: '#FFF6F7', soft: '#F5D6DC', deep: '#A84F62', art: art('03_sakura', '櫻花羽織', 'petal', [['vase', '櫻花瓶', 19], ['picnic', '賞花野餐墊', 50, true]]) },
  4: { id: 'garden', name: '春日花園', paper: '#FBFBEF', soft: '#DCE9C6', deep: '#55702F', art: art('04_garden', '園藝圍裙', 'flowers', [['stand', '花架', 34], ['toolbox', '園藝木箱', 27]]) },
  5: { id: 'picnic', name: '午後野餐', paper: '#FFF8EC', soft: '#F6DFA8', deep: '#8A5A1E', art: art('05_picnic', '格子野餐裝', 'sandwich', [['mat', '野餐墊', 52, true], ['basket', '野餐籃', 24]]) },
  6: { id: 'rain', name: '雨天咖啡館', paper: '#F3F4F8', soft: '#CCD3E3', deep: '#4A5A7D', art: art('06_rain', '雨天外套', 'umbrella', [['umbrellas', '雨傘架', 18], ['espresso', '咖啡機', 23]]) },
  7: { id: 'sea', name: '夏日海邊', paper: '#F0F9F9', soft: '#BFE3E3', deep: '#1F6B72', art: art('07_sea', '水手服', 'icecream', [['deckchair', '沙灘椅', 36], ['shell', '貝殼小燈', 16]]) },
  8: { id: 'matsuri', name: '夏日祭典', paper: '#F6F3FA', soft: '#D3C8E8', deep: '#5B4788', art: art('08_matsuri', '牽牛花浴衣', 'festival', [['goldfish', '金魚缸', 19], ['lanterns', '燈籠串', 12]]) },
  9: { id: 'forest', name: '森林旅行', paper: '#F7F6EC', soft: '#D3D8B4', deep: '#5A6330', art: art('09_forest', '森林探險裝', 'explore', [['oillight', '樹樁油燈', 19], ['tent', '小帳篷', 50]]) },
  10: { id: 'pumpkin', name: '南瓜魔法屋', paper: '#FFF5EA', soft: '#F6CFA0', deep: '#94500F', art: art('10_pumpkin', '小魔女裝', 'magic', [['jack', '南瓜燈', 21], ['magicshelf', '魔法書櫃', 33]]) },
  11: { id: 'coffee', name: '暖暖咖啡時光', paper: '#FBF5EE', soft: '#E0CBB3', deep: '#7A5236', art: art('11_coffee', '針織披肩', 'read', [['books', '咖啡與書堆', 19], ['sofa', '皮沙發', 42]]) },
  12: { id: 'xmas', name: '聖誕小屋', paper: '#FFF9F0', soft: '#C8D8C0', deep: '#4F6F4B', art: art('12_xmas', '聖誕毛衣', 'gift', [['tree', '聖誕樹', 31], ['gifts', '禮物堆', 21]]) },
};
