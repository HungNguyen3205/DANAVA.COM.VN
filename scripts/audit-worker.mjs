/**
 * Máy kiểm tra: nhận yêu cầu từ trang quản trị, chạy Lighthouse thật, gửi báo cáo về website.
 * Chạy trên máy có Node ≥ 22.19 và Chrome/Edge (máy văn phòng hoặc VPS), KHÔNG chạy trên hosting cPanel.
 *
 *   AUDIT_SITE=https://danava.com.vn DANAVA_AUDIT_KEY=<khóa giống trên máy chủ> node scripts/audit-worker.mjs
 *   Thêm --once để làm hết việc đang chờ rồi thoát (hợp với Task Scheduler / cron).
 *
 * AUDIT_SITE: website nhận việc, cũng là địa chỉ DUY NHẤT được phép kiểm tra.
 * AUDIT_ORIGIN: chỉ đặt khi trang cần kiểm tra ở địa chỉ khác nơi nhận việc.
 * CHROME_PATH: tùy chọn, đường dẫn Chrome/Edge.
 */
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const LIGHTHOUSE = 'lighthouse@13.9.1';
const site = (process.env.AUDIT_SITE || '').replace(/\/+$/, ''), key = (process.env.DANAVA_AUDIT_KEY || '').trim(), once = process.argv.includes('--once');
let origin;
try { origin = new URL(process.env.AUDIT_ORIGIN || site).origin; const u = new URL(site); if (u.protocol !== 'https:' && u.hostname !== 'localhost') throw Error(); } catch { console.error('AUDIT_SITE phải là địa chỉ https:// của website.'); process.exit(2); }
if (key.length < 24) { console.error('DANAVA_AUDIT_KEY phải có ít nhất 24 ký tự và giống trên máy chủ.'); process.exit(2); }

const env = { ...process.env };
delete env.DANAVA_AUDIT_KEY; // trình duyệt và Lighthouse không cần biết khóa
if (!env.CHROME_PATH) {
  const edge = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
  if (edge) env.CHROME_PATH = edge;
}
const wait = ms => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(new Date().toLocaleString('vi-VN'), ...a);

async function call(body) {
  const r = await fetch(`${site}/api/audit-worker/`, { method: 'POST', redirect: 'error', headers: { 'Content-Type': 'application/json', 'x-audit-key': key }, body: JSON.stringify(body), signal: AbortSignal.timeout(60_000) });
  if (r.status === 404) throw Error('Máy chủ từ chối: khóa sai hoặc chưa đặt DANAVA_AUDIT_KEY.');
  if (!r.ok) throw Error(`Máy chủ trả mã ${r.status}.`);
  return r.json();
}

function lighthouse(url, out) {
  return new Promise((done, fail) => {
    const args = ['--yes', LIGHTHOUSE, url, '--output=json', `--output-path=${out}`, '--locale=vi', '--quiet', '--chrome-flags=--headless=new'];
    // Windows: npx là tệp .cmd nên phải qua shell; url đã được kiểm tra chỉ gồm ký tự an toàn
    const win = process.platform === 'win32';
    const opts = { env, stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true };
    // Không đặt npx trong ngoặc kép: cmd sẽ tìm npm trong thư mục hiện tại thay vì nơi cài Node
    const p = win ? spawn(`npx ${args.map(a => `"${a}"`).join(' ')}`, { ...opts, shell: true }) : spawn('npx', args, opts);
    let err = '';
    p.stderr.on('data', d => { err = (err + d).slice(-2000); });
    const t = setTimeout(() => { if (win) spawn('taskkill', ['/pid', String(p.pid), '/t', '/f']); else p.kill('SIGKILL'); fail(Error('Lighthouse chạy quá 5 phút.')); }, 300_000);
    p.on('error', e => { clearTimeout(t); fail(e); });
    // Windows đôi khi báo lỗi dọn thư mục tạm dù báo cáo đã ghi xong: tin vào tệp báo cáo, không tin mã thoát
    p.on('exit', code => { clearTimeout(t); if (existsSync(out)) done(); else fail(Error((err.split('\n').find(l => /error/i.test(l)) || err.trim().split('\n').pop())?.trim().slice(0, 300) || `Lighthouse thoát với mã ${code}.`)); });
  });
}

async function run(job) {
  if (new URL(job.url).origin !== origin || !/^https?:\/\/[a-z0-9.:-]+\/blogs\/[a-z0-9-]+\/$/.test(job.url)) return call({ action: 'fail', id: job.id, error: 'Địa chỉ không nằm trong danh sách được phép của máy kiểm tra.' });
  const dir = await mkdtemp(join(tmpdir(), 'danava-audit-'));
  try {
    const out = join(dir, 'report.json');
    await lighthouse(job.url, out);
    const r = JSON.parse(await readFile(out, 'utf8'));
    // Bỏ ảnh chụp màn hình và phần không dùng để gói gửi nhẹ
    for (const k of ['fullPageScreenshot', 'i18n', 'timing', 'stackPacks']) delete r[k];
    for (const k of ['final-screenshot', 'screenshot-thumbnails']) if (r.audits) delete r.audits[k];
    return await call({ action: 'done', id: job.id, report: r });
  } catch (e) {
    return call({ action: 'fail', id: job.id, error: e.message });
  } finally { await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {}); }
}

log(`Máy kiểm tra sẵn sàng: ${site}${once ? ' (chạy một lượt)' : ''}`);
for (;;) {
  let job = null;
  try {
    ({ job } = await call({ action: 'claim' }));
    if (job) { log('Đang kiểm tra', job.url); const r = await run(job); log(r.accepted ? 'Đã gửi kết quả.' : 'Máy chủ không nhận: yêu cầu đã quá hạn.'); }
  } catch (e) { log('Lỗi:', e.message); if (once) process.exit(1); }
  if (!job) { if (once) break; await wait(30_000); }
}
