/**
 * 素材對應表。收到正式圖後：把檔案放進 public/assets/，改 src，再把 placeholder 改成 false。
 */
export const ASSETS = {
  yuyuBase: { src: '/assets/character/base/yuyu_base.webp', placeholder: false, alt: '柚柚' },
  yuyuBust: { src: '/assets/character/base/yuyu_bust.webp', placeholder: false, alt: '柚柚' },
};
export const CATEGORY_COLOR: Record<string, string> = {
  餐食: '#FBE7BF', 飲料: '#DCE9D5', 日用品: '#D5E6EF', 娛樂: '#E6DDF3', 交通: '#CFE3DA',
  看診: '#D9E0F0', 網路: '#E9E3DC', 送禮: '#EBD6EE', 保險: '#E4E4D2', 其他: '#ECE7E1',
  薪資收入: '#E6EEE1', '他人轉帳/給予': '#EEE9F6',
};
