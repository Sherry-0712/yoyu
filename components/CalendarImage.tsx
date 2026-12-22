'use client';
import { useEffect, useRef, useState } from 'react';
import { STICKER, stickerSvg } from '@/config/stickers';
import { THEMES } from '@/config/themes';
import { calendarDays } from '@/lib/calendar';
import { fmt, short, sums } from '@/lib/finance';
import { gameOf, wearing } from '@/lib/game';
import { useStore } from '@/lib/store';
import { Sheet } from './ui';

const load = (src: string) => new Promise<HTMLImageElement | null>((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });

/** 在手機或電腦上直接畫成圖片，不會上傳。 */
export function CalendarImage({ onClose }: { onClose: () => void }) {
  const { year, month, view, diary } = useStore();
  const cv = useRef<HTMLCanvasElement>(null);
  const [money, setMoney] = useState(false), [events, setEvents] = useState(true), [blob, setBlob] = useState<Blob | null>(null), [url, setUrl] = useState('');
  const name = `日日有餘_${year}-${String(month).padStart(2, '0')}.png`;
  useEffect(() => {
    let live = true;
    (async () => {
      const t = THEMES[month], { cells, lead } = calendarDays(year, month, view, diary), c = cv.current!, x = c.getContext('2d')!;
      const W = 1080, rows = Math.ceil((lead + cells.length) / 7), CH = 158, top = 330, low = top + rows * (CH + 8) + 12, H = low + (money ? 170 : 84);
      const text = `${year} 年 ${month} 月${t.name}手帳日一二三四五六收入支出結餘有0123456789,.−+萬` + cells.map((d) => d.event).join('');
      await document.fonts.load('40px Huninn', text).catch(() => []);
      const ids = [...new Set(cells.flatMap((d) => d.stickers))], img: Record<string, HTMLImageElement | null> = {};
      await Promise.all(ids.map(async (id) => { const s = STICKER[id]; if (s) img[id] = await load(s.img ?? 'data:image/svg+xml;utf8,' + encodeURIComponent(stickerSvg(s, 200))); }));
      const girl = await load(THEMES[month].art?.stand ?? wearing(gameOf(diary), month).stand);
      if (!live) return;
      c.width = W; c.height = H;
      const font = (n: number) => { x.font = `${n}px Huninn, "PingFang TC", "Microsoft JhengHei", sans-serif`; };
      const box = (a: number, b: number, w: number, h: number, r: number) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
      const fit = (s: string, w: number) => { let o = s; while (o && x.measureText(o).width > w) o = o.slice(0, -1); return o === s ? s : o.slice(0, -1) + '…'; };
      x.fillStyle = t.paper; x.fillRect(0, 0, W, H); x.fillStyle = t.soft;
      for (let i = 20; i < W; i += 40) for (let j = 20; j < H; j += 40) { x.beginPath(); x.arc(i, j, 2, 0, 7); x.fill(); }
      x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.fillStyle = t.deep; font(32); x.fillText(`${t.name}手帳`, 56, 104); x.fillStyle = '#66544A'; font(72); x.fillText(`${year} 年 ${month} 月`, 52, 188);
      if (girl) { const w = 190, sh = girl.width * 1.12; x.drawImage(girl, 0, 0, girl.width, sh, W - w - 60, 232 - w * 1.12, w, w * 1.12); }
      x.fillStyle = '#fff'; x.strokeStyle = t.soft; x.lineWidth = 3; box(28, 232, W - 56, low - 232, 36); x.fill(); x.stroke();
      x.save(); x.translate(150, 232); x.rotate(-0.05); x.globalAlpha = 0.92; x.fillStyle = t.soft; x.fillRect(-90, -20, 200, 40); x.restore();
      const cw = (W - 88) / 7; x.textAlign = 'center'; x.fillStyle = t.deep; font(28); [...'日一二三四五六'].forEach((d, i) => x.fillText(d, 44 + cw * (i + 0.5), 304));
      cells.forEach((d, i) => {
        const k = i + lead, a = 44 + (k % 7) * cw + 4, b = top + Math.floor(k / 7) * (CH + 8), w = cw - 8;
        x.fillStyle = '#fff'; x.strokeStyle = '#EADCCB'; x.lineWidth = 2; box(a, b, w, CH, 18); x.fill(); x.stroke();
        x.fillStyle = '#66544A'; x.textAlign = 'left'; font(26); x.fillText(String(d.day), a + 12, b + 32); x.textAlign = 'center';
        const n = d.stickers.length, sz = n === 1 ? 82 : n === 2 ? 60 : 46, y = b + 38 + (n > 1 ? 10 : 0);
        d.stickers.forEach((id, j) => { const g = img[id]; if (g) x.drawImage(g, a + w / 2 - (n * sz * 0.92) / 2 + j * sz * 0.92, y, sz, sz); });
        const lines: [string, string][] = []; if (events && d.event) lines.push([d.event, t.deep]); if (money && d.spent) lines.push([short(d.spent), '#66544A']);
        if (!n && d.any) { x.fillStyle = t.soft; x.strokeStyle = t.deep; x.lineWidth = 3; x.setLineDash([5, 5]); x.beginPath(); x.arc(a + w / 2, b + 76, 15, 0, 7); x.fill(); x.stroke(); x.setLineDash([]); }
        lines.slice(-2).forEach(([s, col], j, all) => { x.fillStyle = col; font(j === all.length - 1 && money && d.spent ? 24 : 20); x.fillText(fit(s, w - 10), a + w / 2, b + CH - 10 - (all.length - 1 - j) * 24); });
      });
      if (money && view) { const s = sums(view.records); [['收入', s.income, '#4F6F4B'], ['支出', s.expense, '#A84F62'], ['結餘', s.net, '#66544A']].forEach(([l, v, col], i) => { const a = W * (0.2 + i * 0.3); x.fillStyle = '#7D6A5D'; font(26); x.fillText(l as string, a, H - 112); x.fillStyle = col as string; font(42); x.fillText(fmt(v as number), a, H - 62); }); }
      else { x.fillStyle = t.deep; font(28); x.fillText('日日有餘', W / 2, H - 34); }
      c.toBlob((o) => { if (live && o) setBlob(o); }, 'image/png');
    })();
    return () => { live = false; };
  }, [year, month, view, diary, money, events]);
  useEffect(() => { if (!blob) return; const u = URL.createObjectURL(blob); setUrl(u); return () => URL.revokeObjectURL(u); }, [blob]);
  const file = blob && new File([blob], name, { type: 'image/png' });
  const canShare = !!file && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });
  return (
    <Sheet title="存成圖片" onClose={onClose}>
      <canvas ref={cv} hidden />
      {url ? <img className="pic" src={url} alt={`${year} 年 ${month} 月的月曆圖片`} /> : <p className="fine center">畫圖中</p>}
      <label className="check card"><input type="checkbox" checked={money} onChange={(e) => setMoney(e.target.checked)} /><span>顯示金額<small>要給別人看的話，建議不要勾。</small></span></label>
      <label className="check card"><input type="checkbox" checked={events} onChange={(e) => setEvents(e.target.checked)} /><span>顯示紀念日和事件<small>生活小記不會出現在圖片裡。</small></span></label>
      <div className={canShare ? 'two' : ''}>
        {canShare && <button className="btn" onClick={() => { navigator.share({ files: [file!] }).catch(() => {}); }}>分享或存到相簿</button>}
        <a className={canShare ? 'btn line as' : 'btn as'} href={url || undefined} download={name}>下載圖片</a>
      </div>
    </Sheet>
  );
}
