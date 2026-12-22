import { createHmac, timingSafeEqual, createHash } from 'node:crypto';

export const COOKIE = 'yoyu_session';
export const MAX_AGE = 60 * 60 * 24 * 90;

function key() {
  const { YOYU_PASSCODE: p, YOYU_SHEET_SECRET: s } = process.env;
  if (!p || !s) throw new Error('環境變數還沒設定');
  // 換掉通行碼或密鑰，所有舊登入都會失效
  return createHash('sha256').update(p + '\u0000' + s).digest();
}
const sign = (exp: string) => createHmac('sha256', key()).update(exp).digest('base64url');
const same = (a: string, b: string) => {
  const h = (x: string) => createHash('sha256').update(x).digest();
  return timingSafeEqual(h(a), h(b));
};
export const passcodeOk = (x: string) => same(x, process.env.YOYU_PASSCODE ?? '');
export function issue() { const exp = String(Date.now() + MAX_AGE * 1000); return `${exp}.${sign(exp)}`; }
export function valid(token?: string) {
  const [exp, sig] = (token ?? '').split('.');
  return !!exp && !!sig && Number(exp) > Date.now() && same(sig, sign(exp));
}
/** 只接受從自己網站送出的請求 */
export function sameOrigin(req: Request) {
  const o = req.headers.get('origin');
  return !!o && new URL(o).host === (req.headers.get('x-forwarded-host') ?? req.headers.get('host'));
}
