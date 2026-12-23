'use client';
import { splitDate, today } from '@/lib/finance';
import { useStore } from '@/lib/store';

/** 首頁：今天所在的月份還沒有分頁時出現。 */
export function NewMonth() {
  const { periods, ops, createMonth, retry, discard, lastSync } = useStore(), t = splitDate(today());
  const p = periods.find((x) => x.year === t.y), op = ops.find((o) => o.action === 'createMonth');
  if (!periods.length || !lastSync || p?.months.includes(t.m)) return null;
  const from = p?.months.filter((m) => m < t.m).at(-1);
  if (!from) return <section className="card ask carry"><h2>還沒有 {t.y} 年 {t.m} 月的分頁</h2><p>{p ? `請先在 ${t.y} 年的試算表建立「${t.m}月」分頁。` : `請先在雲端硬碟的「日日有餘」資料夾放一份「${t.y}支出」試算表。`}</p></section>;
  return (
    <section className="card ask carry" aria-live="polite">
      <h2>{op && op.state !== 'failed' ? `正在建立 ${t.m} 月` : `還沒有 ${t.m} 月的分頁`}</h2>
      {op?.state === 'failed' ? <><p className="c-over">{op.error}</p><div className="two"><button className="btn line" onClick={() => discard(op.opId)}>先不用</button><button className="btn" onClick={() => retry(op.opId)}>再試一次</button></div></>
        : op ? <p>正在複製 {from} 月的版面，大約要幾十秒，可以先做別的事。</p>
          : <><p>會在 {t.y} 年的試算表複製一份 {from} 月的版面，清空紀錄。{from} 月的內容不會變。</p><button className="btn" onClick={() => createMonth(t.y, t.m)}>建立 {t.m} 月</button></>}
    </section>
  );
}
