import { timingSafeEqual } from 'node:crypto';

export const cronReady = () => (process.env.DANAVA_CRON_SECRET || '').trim().length >= 24;
/** Request có gửi đúng khóa bí mật không (mặc định: khóa cron, header x-cron-key). Chưa cài khóa → luôn false. */
export function cronAllowed(req: Request, secret = process.env.DANAVA_CRON_SECRET, header = 'x-cron-key') {
  const want = Buffer.from((secret || '').trim());
  if (want.length < 24) return false;
  const got = Buffer.from(req.headers.get(header) || '');
  return got.length === want.length && timingSafeEqual(got, want);
}
