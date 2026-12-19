/**
 * Kiểm tra kỹ thuật SAU KHI bài đã đăng (tab SEO → nhóm C). Chỉ máy chủ.
 *  - Lighthouse: yêu cầu nằm trong hàng đợi post_audits; scripts/audit-worker.mjs chạy ở MÁY KHÁC, nhận việc qua
 *    /api/audit-worker/ (khóa DANAVA_AUDIT_KEY). Website không tự mở trình duyệt, không chạy khi gõ hay khi lưu.
 *  - SEOnaut không có REST API: chỉ nhận đúng hai loại CSV mà SEOnaut xuất ra (trang và vấn đề).
 *  - Kết quả luôn là số liệu công cụ trả về, kèm địa chỉ, nguồn, thời gian. Thiếu kết quả thì nói là chưa kiểm tra.
 *  - Chỉ kiểm tra bài đang công khai trên địa chỉ đã cấu hình; không nhận địa chỉ tùy ý từ trình duyệt.
 */
import { randomUUID } from 'node:crypto';
import { db, getContent, logAction, type Actor, type Sql } from './database.ts';
import { postHash } from './posts-db.ts';
import type { Post } from './content.ts';
import type { Audit, AuditFinding, AuditResult, AuditState, AuditTool } from './post-audit-types.ts';

const STUCK_MS = 15 * 60_000;
const KEEP = 10;
export const REPORT_MAX = 15_000_000;

/* ---------------------------------------------------------------- Địa chỉ */
const originOf = (v: string | undefined) => { try { return v ? new URL(v).origin : ''; } catch { return ''; } };
/** Địa chỉ được kiểm tra: DANAVA_AUDIT_ORIGIN (bản staging) hoặc SITE_URL. */
export const auditOrigin = () => originOf(process.env.DANAVA_AUDIT_ORIGIN) || originOf(process.env.SITE_URL) || 'https://danava.com.vn';
export const auditReady = () => (process.env.DANAVA_AUDIT_KEY || '').trim().length >= 24;
const urlOf = (p: Post) => `${auditOrigin()}/blogs/${p.slug}/`;
/** Địa chỉ trong báo cáo → địa chỉ chuẩn của bài trên website đã cấu hình; '' = không thuộc website này. */
export function ownUrl(v: unknown): string {
  try {
    const u = new URL(String(v));
    if (u.origin !== auditOrigin() || u.username || u.password) return '';
    const m = /^\/blogs\/([a-z0-9-]+)\/?$/.exec(u.pathname);
    return m ? `${u.origin}/blogs/${m[1]}/` : '';
  } catch { return ''; }
}

/* -------------------------------------------------------- Đọc báo cáo */
const str = (v: unknown, max = 300) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {});
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
/** Mô tả của Lighthouse có liên kết Markdown: tách chữ và địa chỉ hướng dẫn đầu tiên. */
const hintOf = (v: unknown) => {
  const s = str(v, 1500), link = /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/.exec(s);
  return { hint: s.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').slice(0, 500), help: link?.[2].slice(0, 300) || '' };
};
/** Bằng chứng: phần tử / tệp / dòng lỗi đầu tiên mà công cụ nêu ra. */
function evidence(audit: Record<string, unknown>): string[] {
  const plain = (v: unknown, max = 300) => str(str(v, 1000).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1'), max);
  const out = [plain(audit.displayValue, 160), plain(audit.explanation, 240)].filter(Boolean);
  const rows = (v: unknown, depth = 0) => {
    const items = obj(v).items;
    if (!Array.isArray(items)) return;
    for (const raw of items) {
      if (out.length >= 6) return;
      const i = obj(raw), node = obj(i.node), src = obj(i.source);
      const t = str(node.snippet) || (typeof i.url === 'string' ? str(i.url) : '') || str(src.url) || plain(i.description) || (typeof i.source === 'string' ? str(i.source) : '') || (typeof i.label === 'string' ? str(i.label) : '');
      if (t && !out.includes(t)) out.push(t);
      if (!t && depth < 1) rows(raw === i.value ? null : i.value ?? raw, depth + 1);
    }
  };
  rows(audit.details);
  return out;
}
const BLOCKING = new Set(['is-crawlable', 'http-status-code', 'document-title', 'is-on-https', 'errors-in-console', 'canonical']);
const METRICS = ['first-contentful-paint', 'largest-contentful-paint', 'total-blocking-time', 'cumulative-layout-shift', 'speed-index'];

/** Báo cáo JSON của Lighthouse → kết quả gọn. Chuỗi = lý do từ chối. */
export function readLighthouse(raw: unknown): AuditResult | string {
  const r = obj(raw), audits = obj(r.audits), cats = obj(r.categories);
  if (!str(r.lighthouseVersion) || !Object.keys(audits).length) return 'Tệp không phải báo cáo JSON của Lighthouse.';
  const run = obj(r.runtimeError);
  if (run.code && run.code !== 'NO_ERROR') return `Lighthouse không đọc được trang: ${str(run.message, 300) || str(run.code)}`;
  const url = ownUrl(r.requestedUrl || r.finalUrl), final = str(r.finalDisplayedUrl || r.finalUrl);
  if (!url) return `Báo cáo không thuộc bài viết nào trên ${auditOrigin()}.`;
  const at = Date.parse(str(r.fetchTime));
  if (!at || at > Date.now() + 10 * 60_000) return 'Báo cáo không ghi thời gian kiểm tra hợp lệ.';
  if (!ownUrl(final) || ownUrl(final) !== url) return `Trang đã chuyển hướng sang ${final || 'địa chỉ khác'} nên kết quả không phải của bài này.`;

  const findings: AuditFinding[] = [], manual: string[] = [], seen = new Set<string>();
  let passed = 0, broken = 0;
  const scores = Object.entries(cats).map(([id, c]) => {
    const cat = obj(c), title = str(cat.title, 60) || id;
    for (const ref of Array.isArray(cat.auditRefs) ? cat.auditRefs : []) {
      const aid = str(obj(ref).id, 80), a = obj(audits[aid]), mode = str(a.scoreDisplayMode), score = num(a.score);
      if (!aid || seen.has(aid) || !a.id) continue;
      seen.add(aid);
      if (mode === 'manual') { manual.push(str(a.title, 160)); continue; }
      if (mode === 'error') { broken++; continue; }
      if (score === null || mode === 'notApplicable' || mode === 'informative') continue;
      if (METRICS.includes(aid)) continue;
      if (score >= 0.9) { passed++; continue; }
      findings.push({ id: aid, title: str(a.title, 200), group: title, severity: BLOCKING.has(aid) ? 'cao' : score < 0.5 ? 'vua' : 'nhe', evidence: evidence(a), ...hintOf(a.description) });
    }
    const s = num(cat.score);
    return { id, title, score: s === null ? null : Math.round(s * 100) };
  });
  const rank = { cao: 0, vua: 1, nhe: 2 };
  findings.sort((a, b) => rank[a.severity] - rank[b.severity]);
  return {
    url, at, atKind: 'chay', source: `Lighthouse ${str(r.lighthouseVersion, 20)}`,
    device: str(obj(r.configSettings).formFactor, 20) === 'desktop' ? 'Máy tính (mô phỏng)' : 'Điện thoại (mô phỏng)',
    scores, metrics: METRICS.flatMap(id => { const a = obj(audits[id]); return str(a.displayValue) ? [{ title: str(a.title, 80), value: str(a.displayValue, 40) }] : []; }),
    findings: findings.slice(0, 40), passed, manual: manual.slice(0, 20), broken
  };
}

/** CSV theo RFC 4180 (dấu phẩy, ô có ngoặc kép, xuống dòng trong ô). */
export function readCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  const s = text.replace(/^\ufeff/, '');
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quoted) { if (c !== '"') cell += c; else if (s[i + 1] === '"') { cell += '"'; i++; } else quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && s[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.length > 1 || r[0]);
}

/** Cột thật trong internal/services/export.go của SEOnaut (commit a67387fe). */
const PAGE_HEAD = ['Status Code', 'URL', 'Redirect URL', 'Content Type', 'Canonical', 'Lang', 'Title', 'Title Length', 'Description', 'Description Length', 'Robots', 'Header 1', 'Header 2', 'Size', 'Nº of words', 'Depth', 'TTFB'];
const ISSUE_HEAD = ['URL', 'Issue Type', 'Priority'];
const same = (a: string[], b: string[]) => b.every((h, i) => (a[i] || '').trim().toLowerCase() === h.toLowerCase());

/** CSV SEOnaut → kết quả theo từng bài có mặt trong tệp. Chuỗi = lý do từ chối. */
export function readSeonaut(text: string, file: string, now = Date.now()): { tool: 'seonaut-trang' | 'seonaut-loi'; results: AuditResult[] } | string {
  const [head = [], ...rows] = readCsv(text);
  const base = { at: now, atKind: 'nhap' as const, source: `SEOnaut, tệp ${file.replace(/[^\p{L}\p{N} ._-]/gu, '').slice(0, 100) || 'CSV'}`, device: '', scores: [], passed: null, manual: [], broken: 0 };
  const byUrl = new Map<string, AuditResult>();
  if (same(head, PAGE_HEAD)) {
    for (const r of rows) {
      const url = ownUrl(r[1]);
      if (!url) continue;
      const findings: AuditFinding[] = [];
      const add = (id: string, title: string, severity: AuditFinding['severity'], ev: string, hint: string) => findings.push({ id, title, severity, group: 'Số liệu trang', evidence: ev ? [ev.slice(0, 300)] : [], hint, help: '' });
      const code = Number(r[0]);
      if (code !== 200) add('status', `Máy chủ trả mã ${r[0] || 'không rõ'}`, 'cao', r[2], 'Kiểm tra địa chỉ bài và chuyển hướng.');
      else {
        if (/noindex/i.test(r[10] || '')) add('noindex', 'Trang đang chặn lập chỉ mục', 'cao', r[10], 'Nếu không cố ý, tắt “Không cho Google lập chỉ mục” trong Nâng cao.');
        if (!r[6]?.trim()) add('title', 'Không có thẻ tiêu đề', 'cao', '', 'Điền tiêu đề bài hoặc tiêu đề tìm kiếm.');
        if (!r[11]?.trim()) add('h1', 'Không có tiêu đề H1', 'vua', '', 'Kiểm tra tiêu đề bài.');
        if (!r[8]?.trim()) add('desc', 'Không có mô tả tìm kiếm', 'nhe', '', 'Điền mô tả tìm kiếm hoặc tóm tắt.');
        if (r[4]?.trim() && ownUrl(r[4]) !== url) add('canonical', 'Canonical trỏ sang địa chỉ khác', 'vua', r[4], 'Đúng nếu bài gốc nằm ở địa chỉ đó; nếu không, xóa canonical trong Nâng cao.');
      }
      byUrl.set(url, { ...base, url, findings, metrics: ([['Mã phản hồi', r[0]], ['Số từ', r[14]], ['Độ sâu từ trang chủ', r[15]], ['Phản hồi máy chủ', r[16]], ['Dung lượng HTML', r[13]]] as const).filter(x => x[1]).map(([title, value]) => ({ title, value: value.slice(0, 40) })) });
    }
    return byUrl.size ? { tool: 'seonaut-trang', results: [...byUrl.values()] } : `Tệp không có bài viết nào thuộc ${auditOrigin()}.`;
  }
  if (same(head, ISSUE_HEAD)) {
    for (const r of rows) {
      const url = ownUrl(r[0]), title = (r[1] || '').trim().slice(0, 200);
      if (!url || !title) continue;
      const it = byUrl.get(url) || { ...base, url, findings: [], metrics: [] };
      if (!it.findings.some(f => f.title === title) && it.findings.length < 40) it.findings.push({ id: title, title, group: 'Vấn đề SEOnaut', severity: r[2]?.trim() === 'Critical' ? 'cao' : r[2]?.trim() === 'Alert' ? 'vua' : 'nhe', evidence: [], hint: 'Mở bài này trong SEOnaut để xem chi tiết và cách sửa.', help: '' });
      byUrl.set(url, it);
    }
    return byUrl.size ? { tool: 'seonaut-loi', results: [...byUrl.values()] } : `Tệp không nêu vấn đề nào cho bài viết thuộc ${auditOrigin()}. Điều này chưa chứng minh bài đã được quét.`;
  }
  return 'Tệp CSV không đúng mẫu xuất của SEOnaut (danh sách trang hoặc danh sách vấn đề).';
}

/* ------------------------------------------------------------- Hàng đợi */
type Row = { id: string; url: string; tool: string; status: string; requested_at: number; requested_by: string | null; started_at: number | null; finished_at: number | null; result: string | null; error: string | null };
const read = <T,>(s: string | null | undefined): T | null => { try { return s ? (JSON.parse(s) as T) : null; } catch { return null; } };
const newId = () => 'a_' + randomUUID().replace(/-/g, '');
const livePost = async (test: (p: Post) => boolean) => (await getContent()).data.posts.find(p => p.published && test(p));

/** Máy kiểm tra nhận việc rồi im lặng quá lâu → lỗi, không để "đang chạy" mãi. */
async function sweep(s: Sql, now: number) {
  await s.run("UPDATE post_audits SET status='loi', finished_at=?, error=? WHERE status='dang' AND started_at<?", [now, 'Máy kiểm tra không trả kết quả sau 15 phút.', now - STUCK_MS]);
}
async function prune(s: Sql, url: string, tool: string) {
  const old = await s.all<{ id: string }>(`SELECT id FROM post_audits WHERE url=? AND tool=? AND status IN ('xong','loi') ORDER BY requested_at DESC LIMIT 100 OFFSET ${KEEP}`, [url, tool]);
  for (const x of old) await s.run('DELETE FROM post_audits WHERE id=?', [x.id]);
}

const BEAT = 'worker:post-audit';
async function beat(now: number) {
  await (await db()).tx(async s => { await s.run('DELETE FROM attempts WHERE id=?', [BEAT]); await s.run('INSERT INTO attempts(id,count,until) VALUES(?,1,?)', [BEAT, now + 10 * 60_000]); });
}

/** Trạng thái kiểm tra của một bài: lần mới nhất của từng công cụ, kèm lần có kết quả gần nhất nếu lần mới nhất chưa xong. */
export async function auditState(postId: string, now = Date.now()): Promise<AuditState> {
  const post = await livePost(p => p.id === postId), s = await db();
  await sweep(s, now);
  const alive = Number((await s.get<{ until: number }>('SELECT until FROM attempts WHERE id=?', [BEAT]))?.until || 0) > now;
  const head = { ready: auditReady(), alive, url: post ? urlOf(post) : '' };
  if (!post) return { ...head, audits: [] };
  const rows = await s.all<Row>('SELECT * FROM post_audits WHERE url=? ORDER BY requested_at DESC LIMIT 60', [head.url]);
  const hash = postHash(post);
  const view = (r: Row): Audit => {
    const full = r.status === 'xong' ? read<AuditResult & { hash?: string }>(r.result) : null;
    const { hash: was, ...result } = full || {} as AuditResult & { hash?: string };
    return { id: r.id, tool: r.tool as AuditTool, status: r.status as Audit['status'], requestedAt: Number(r.requested_at), by: r.requested_by || '', finishedAt: r.finished_at ? Number(r.finished_at) : null, error: r.error || '', result: full ? result as AuditResult : null, changed: !!was && was !== hash };
  };
  const audits = (['lighthouse', 'seonaut-loi', 'seonaut-trang'] as const).flatMap(tool => {
    const mine = rows.filter(r => r.tool === tool), done = mine.find(r => r.status === 'xong');
    return [...new Set([mine[0], done])].filter((r): r is Row => !!r).map(view);
  });
  return { ...head, audits };
}

/** Xin chạy Lighthouse cho bài đang công khai. Bấm lặp khi đang chờ → giữ yêu cầu cũ. Chuỗi = lý do không nhận. */
export async function requestAudit(postId: string, actor: Actor, now = Date.now()): Promise<string | null> {
  if (!auditReady()) return 'Máy kiểm tra chưa được cấu hình trên máy chủ.';
  const post = await livePost(p => p.id === postId);
  if (!post) return 'Chỉ kiểm tra được bài đang công khai.';
  const url = urlOf(post), s = await db();
  await sweep(s, now);
  if (await s.get("SELECT id FROM post_audits WHERE url=? AND tool='lighthouse' AND status IN ('cho','dang')", [url])) return null;
  await s.run("INSERT INTO post_audits(id, url, tool, status, requested_at, requested_by) VALUES(?,?,'lighthouse','cho',?,?)", [newId(), url, now, actor.name.slice(0, 150)]);
  await logAction(actor, 'yeu-cau-kiem-tra-bai', post.title.slice(0, 200), url);
  return null;
}

/** Máy kiểm tra nhận việc cũ nhất. Nhiều máy cùng hỏi vẫn chỉ một máy nhận được. */
export async function claimAudit(now = Date.now()): Promise<{ id: string; url: string } | null> {
  await beat(now);
  const s = await db();
  await sweep(s, now);
  for (let i = 0; i < 5; i++) {
    const job = await s.tx(async t => {
      const r = await t.get<Row>(`SELECT * FROM post_audits WHERE status='cho' AND tool='lighthouse' ORDER BY requested_at LIMIT 1${t.kind === 'mysql' ? ' FOR UPDATE' : ''}`);
      if (r) await t.run("UPDATE post_audits SET status='dang', started_at=? WHERE id=?", [now, r.id]);
      return r;
    });
    if (!job) return null;
    const post = await livePost(p => urlOf(p) === job.url);
    if (post) { await s.run('UPDATE post_audits SET result=? WHERE id=?', [JSON.stringify({ hash: postHash(post) }), job.id]); return { id: job.id, url: job.url }; }
    await s.run("UPDATE post_audits SET status='loi', finished_at=?, error=? WHERE id=?", [now, 'Bài không còn công khai ở địa chỉ này.', job.id]);
  }
  return null;
}

/** Máy kiểm tra trả kết quả hoặc lỗi. false = yêu cầu không còn chờ kết quả (đã quá hạn hoặc sai mã). */
export async function finishAudit(id: string, report: unknown, failure = '', now = Date.now()): Promise<boolean> {
  await beat(now);
  const s = await db(), row = await s.get<Row>("SELECT * FROM post_audits WHERE id=? AND status='dang'", [id]);
  if (!row) return false;
  const r = failure ? str(failure, 480) : readLighthouse(report);
  const ok = typeof r !== 'string' && r.url === row.url;
  const error = ok ? null : typeof r === 'string' ? r : 'Báo cáo trả về thuộc một địa chỉ khác.';
  await s.run('UPDATE post_audits SET status=?, finished_at=?, result=?, error=? WHERE id=? AND status=\'dang\'', [ok ? 'xong' : 'loi', now, ok ? JSON.stringify({ ...r as AuditResult, hash: read<{ hash?: string }>(row.result)?.hash }) : null, error?.slice(0, 500) ?? null, id]);
  await prune(s, row.url, row.tool);
  return true;
}

/** Nhập báo cáo có sẵn: JSON Lighthouse hoặc CSV SEOnaut. Chỉ lưu cho bài đang công khai. */
export async function importAudit(file: string, text: string, actor: Actor, now = Date.now()): Promise<{ saved: number; skipped: number } | { error: string }> {
  let tool: AuditTool = 'lighthouse', results: AuditResult[];
  if (text.trimStart().startsWith('{')) {
    const r = readLighthouse(read(text));
    if (typeof r === 'string') return { error: r };
    results = [r];
  } else {
    const r = readSeonaut(text, file, now);
    if (typeof r === 'string') return { error: r };
    tool = r.tool; results = r.results;
  }
  const live = new Set((await getContent()).data.posts.filter(p => p.published).map(urlOf)), s = await db();
  const own = results.filter(r => live.has(r.url));
  if (!own.length) return { error: 'Báo cáo không khớp bài nào đang công khai.' };
  for (const r of own) {
    // Báo cáo Lighthouse cũ không được che kết quả mới hơn: xếp theo thời gian chạy ghi trong báo cáo
    const at = Math.min(r.at, now);
    await s.run('INSERT INTO post_audits(id, url, tool, status, requested_at, requested_by, finished_at, result) VALUES(?,?,?,?,?,?,?,?)', [newId(), r.url, tool, 'xong', at, actor.name.slice(0, 150), at, JSON.stringify(r)]);
    await prune(s, r.url, tool);
  }
  await logAction(actor, 'nhap-ket-qua-kiem-tra', `${own.length} bài`, file.slice(0, 200));
  return { saved: own.length, skipped: results.length - own.length };
}
