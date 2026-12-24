import { NextRequest, NextResponse } from 'next/server';
import { COOKIE, sameOrigin, valid } from '@/lib/auth';

export const maxDuration = 60;

const ACTIONS = new Set(['bootstrap', 'getMonth', 'getYear', 'addRecord', 'updateRecord', 'deleteRecord', 'undo', 'setExcluded', 'setOpening', 'createMonth', 'saveDiary', 'runAuto']);
const FIELDS = ['opId', 'year', 'month', 'toYear', 'toMonth', 'id', 'row', 'rev', 'record', 'excluded', 'opening', 'targetOpId', 'fresh', 'key', 'patch', 'diaryRev'];
const no = (code: string, message: string, status: number) => NextResponse.json({ ok: false, code, message }, { status });

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return no('FORBIDDEN', '來源不正確', 403);
  if (!valid(req.cookies.get(COOKIE)?.value)) return no('LOGIN', '請重新登入', 401);
  const text = await req.text();
  if (text.length > 8000) return no('BAD_REQUEST', '內容太長', 400);
  let b: Record<string, unknown>;
  try { b = JSON.parse(text); } catch { return no('BAD_REQUEST', '格式不正確', 400); }
  if (!ACTIONS.has(String(b.action))) return no('BAD_REQUEST', '不支援的動作', 400);
  for (const k of ['year', 'month', 'toYear', 'toMonth']) if (b[k] !== undefined && !Number.isInteger(b[k])) return no('BAD_REQUEST', '年月不正確', 400);

  const send: Record<string, unknown> = { action: b.action, secret: process.env.YOYU_SHEET_SECRET };
  for (const k of FIELDS) if (b[k] !== undefined) send[k] = b[k];
  try {
    const r = await fetch(process.env.YOYU_SHEET_URL!, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(send),
      redirect: 'follow', cache: 'no-store', signal: AbortSignal.timeout(55_000),
    });
    const out = await r.text();
    try { return NextResponse.json(JSON.parse(out)); } catch {
      return no('GOOGLE', 'Google 沒有正確回應。如果一直出現，請檢查 Apps Script 是否部署為「任何人」可存取。', 502);
    }
  } catch {
    return no('TIMEOUT', 'Google 回應太慢，稍後會自動重試。', 504);
  }
}
