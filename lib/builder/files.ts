/** Nơi lưu ảnh của từng không gian làm việc: <DANAVA_DATA_DIR>/builder/<ws>/<uuid>.webp (tách khỏi kho ảnh của website DANAVA). */
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

export const WS_ID = /^ws_[a-z0-9]{6,24}$/;
export const ASSET_FILE = /^[a-f0-9-]{36}\.webp$/;

export async function assetDir(wsId: string) {
  if (!WS_ID.test(wsId)) throw Error('invalid workspace');
  const base = process.env.VERCEL
    ? (process.env.DANAVA_DATA_DIR && process.env.DANAVA_DATA_DIR.startsWith('/tmp') ? process.env.DANAVA_DATA_DIR : '/tmp/.data')
    : resolve(/* turbopackIgnore: true */ process.env.DANAVA_DATA_DIR || '.data');
  const dir = resolve(base, 'builder', wsId);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  return dir;
}
