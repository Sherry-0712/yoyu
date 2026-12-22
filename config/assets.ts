/**
 * 素材對應表。換圖時：把檔案放進 public/assets/，改這裡的路徑。
 */
const base = '/assets/character/base/';
export const POSES = {
  stand: base + 'yuyu_base.webp', wave: base + 'yuyu_wave.webp', write: base + 'yuyu_write.webp',
  drink: base + 'yuyu_drink.webp', happy: base + 'yuyu_happy.webp', rest: base + 'yuyu_rest.webp',
};
export type Pose = keyof typeof POSES;
export const ROOM_BG = '/assets/room/backgrounds/room_base.webp';
export const CATEGORY_COLOR: Record<string, string> = {
  餐食: '#FBE7BF', 飲料: '#DCE9D5', 日用品: '#D5E6EF', 娛樂: '#E6DDF3', 交通: '#CFE3DA',
  看診: '#D9E0F0', 網路: '#E9E3DC', 送禮: '#EBD6EE', 保險: '#E4E4D2', 其他: '#ECE7E1',
  薪資收入: '#E6EEE1', '他人轉帳/給予': '#EEE9F6',
};
