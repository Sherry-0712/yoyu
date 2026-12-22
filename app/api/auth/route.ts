import { NextRequest, NextResponse } from 'next/server';
import { COOKIE, MAX_AGE, issue, passcodeOk, sameOrigin } from '@/lib/auth';

const fails = { n: 0, until: 0 };

export async function POST(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403 });
  const { YOYU_PASSCODE: p, YOYU_SHEET_URL: u, YOYU_SHEET_SECRET: s } = process.env;
  if (!p || !u || !s) return NextResponse.json({ ok: false, message: 'Vercel 的三個環境變數還沒填完，填好後要重新部署一次。' }, { status: 500 });
  if (p.length < 8) return NextResponse.json({ ok: false, message: '通行碼太短，請在 Vercel 改成至少 8 個字後重新部署。' }, { status: 500 });
  if (Date.now() < fails.until) return NextResponse.json({ ok: false, message: '試太多次了，請 5 分鐘後再試。' }, { status: 429 });
  const body = await req.json().catch(() => ({}));
  if (!passcodeOk(String(body.passcode ?? ''))) {
    if (++fails.n >= 8) { fails.n = 0; fails.until = Date.now() + 5 * 60e3; }
    await new Promise((r) => setTimeout(r, 700));
    return NextResponse.json({ ok: false, message: '通行碼不對，再試一次。' }, { status: 401 });
  }
  fails.n = 0;
  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE, issue(), { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' && !req.nextUrl.hostname.startsWith('localhost'), path: '/', maxAge: MAX_AGE });
  return res;
}

export async function DELETE(req: NextRequest) {
  if (!sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 403 });
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE);
  return res;
}
