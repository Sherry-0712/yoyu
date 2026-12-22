/** 12 個月主題。Phase 7 會加上背景、造型和貼紙；要新增主題只改這個檔案。 */
export interface Theme { id: string; name: string; paper: string; soft: string; deep: string }
export const THEMES: Record<number, Theme> = {
  1: { id: 'snow', name: '雪白冬日', paper: '#F1F5F8', soft: '#CFE0EA', deep: '#3F6679' },
  2: { id: 'strawberry', name: '草莓甜點屋', paper: '#FFF4F3', soft: '#F8CFD3', deep: '#A8404F' },
  3: { id: 'sakura', name: '櫻花物語', paper: '#FFF6F7', soft: '#F5D6DC', deep: '#A84F62' },
  4: { id: 'garden', name: '春日花園', paper: '#FBFBEF', soft: '#DCE9C6', deep: '#55702F' },
  5: { id: 'picnic', name: '午後野餐', paper: '#FFF8EC', soft: '#F6DFA8', deep: '#8A5A1E' },
  6: { id: 'rain', name: '雨天咖啡館', paper: '#F3F4F8', soft: '#CCD3E3', deep: '#4A5A7D' },
  7: { id: 'sea', name: '夏日海邊', paper: '#F0F9F9', soft: '#BFE3E3', deep: '#1F6B72' },
  8: { id: 'matsuri', name: '夏日祭典', paper: '#F6F3FA', soft: '#D3C8E8', deep: '#5B4788' },
  9: { id: 'forest', name: '森林旅行', paper: '#F7F6EC', soft: '#D3D8B4', deep: '#5A6330' },
  10: { id: 'pumpkin', name: '南瓜魔法屋', paper: '#FFF5EA', soft: '#F6CFA0', deep: '#94500F' },
  11: { id: 'coffee', name: '暖暖咖啡時光', paper: '#FBF5EE', soft: '#E0CBB3', deep: '#7A5236' },
  12: { id: 'xmas', name: '聖誕小屋', paper: '#FFF9F0', soft: '#C8D8C0', deep: '#4F6F4B' },
};
