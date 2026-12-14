/**
 * Gemini Embedding: biến một đoạn chữ thành vector "ý nghĩa" để ANNA tìm tài liệu theo NGHĨA của câu hỏi
 * (khách hỏi "phòng em có 2 chi nhánh" vẫn tìm ra bài "quản lý nhiều cơ sở"), không phải so trùng chữ.
 * - Gọi REST batchEmbedContents (không thêm thư viện). Model mặc định gemini-embedding-001, 768 chiều, tự chuẩn hoá độ dài.
 * - Vector của tài liệu lưu trong bảng anna_vectors, khóa = băm (model + nội dung): sửa bài thì tự có vector mới, không cần xóa tay.
 * - Không ghi nội dung hay khóa API vào log.
 */
import { createHash } from 'node:crypto';
import { db } from './database.ts';

export const EMBED_DIMS = 768;
export const embedModel = () => process.env.DANAVA_GEMINI_EMBED_MODEL?.trim() || 'gemini-embedding-001';
export const embedKey = () => process.env.GEMINI_API_KEY?.trim() || '';
type Task = 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY';
const BATCH = 50;
const MAX_CHARS = 6000;

export const VECTORS_TABLE = {
  mysql: 'CREATE TABLE IF NOT EXISTS anna_vectors (k CHAR(40) PRIMARY KEY, vec MEDIUMTEXT NOT NULL, created_at BIGINT NOT NULL) ENGINE=InnoDB DEFAULT CHARSET=ascii',
  sqlite: 'CREATE TABLE IF NOT EXISTS anna_vectors (k TEXT PRIMARY KEY, vec TEXT NOT NULL, created_at INTEGER NOT NULL)'
};
let tableReady = false;
async function sql() {
  const s = await db();
  if (!tableReady) { await s.run(s.kind === 'mysql' ? VECTORS_TABLE.mysql : VECTORS_TABLE.sqlite); tableReady = true; }
  return s;
}

/** Chuẩn hoá độ dài về 1 (vector rút gọn của gemini-embedding-001 phải tự chuẩn hoá) → tích vô hướng = cosine. */
export function normalize(v: ArrayLike<number>): Float32Array {
  let n = 0;
  for (let i = 0; i < v.length; i++) n += v[i] * v[i];
  const out = new Float32Array(v.length);
  const k = n > 0 ? 1 / Math.sqrt(n) : 0;
  for (let i = 0; i < v.length; i++) out[i] = v[i] * k;
  return out;
}
export function cosine(a: Float32Array, b: Float32Array) {
  let s = 0;
  for (let i = 0; i < a.length && i < b.length; i++) s += a[i] * b[i];
  return s;
}
const toB64 = (v: Float32Array) => Buffer.from(v.buffer, v.byteOffset, v.byteLength).toString('base64');
const fromB64 = (s: string) => { const b = Buffer.from(s, 'base64'); return new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4).slice(); };
export const vectorKey = (text: string, task: Task = 'RETRIEVAL_DOCUMENT') =>
  createHash('sha1').update(`${embedModel()}|${EMBED_DIMS}|${task}|${text}`).digest('hex');

/** Gọi Gemini cho tối đa BATCH đoạn. Ném lỗi nếu API từ chối (người gọi tự chuyển sang tìm theo từ khóa). */
async function callApi(texts: string[], task: Task, apiKey: string, signal?: AbortSignal): Promise<Float32Array[]> {
  const model = embedModel();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:batchEmbedContents`;
  // Tài liệu tham chiếu hiện hành: tham số nằm trong embedContentConfig. Bản cũ: nằm thẳng trong từng request → thử lại nếu 400.
  const shapes = [
    (text: string) => ({ model: `models/${model}`, content: { parts: [{ text }] }, embedContentConfig: { taskType: task, outputDimensionality: EMBED_DIMS } }),
    (text: string) => ({ model: `models/${model}`, content: { parts: [{ text }] }, taskType: task, outputDimensionality: EMBED_DIMS })
  ];
  for (const shape of shapes) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({ requests: texts.map(t => shape(t.slice(0, MAX_CHARS))) }),
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(20_000)]) : AbortSignal.timeout(20_000)
    });
    if (res.status === 400 && shape === shapes[0]) continue;
    if (!res.ok) throw Error(`embed-http-${res.status}`);
    const v = await res.json() as { embeddings?: { values?: number[] }[] };
    const list = v.embeddings || [];
    if (list.length !== texts.length || list.some(e => !e.values?.length)) throw Error('embed-shape');
    return list.map(e => normalize(e.values!.slice(0, EMBED_DIMS)));
  }
  throw Error('embed-http-400');
}

/* Bộ nhớ đệm trong tiến trình: vector tài liệu (theo khóa) và vector câu hỏi gần đây. */
const docCache = new Map<string, Float32Array>();
const queryCache = new Map<string, Float32Array>();

/**
 * Vector cho danh sách đoạn tài liệu: lấy từ bộ nhớ → database → gọi Gemini cho phần còn thiếu (tối đa `budget` đoạn
 * mỗi lần, để câu hỏi của khách không phải chờ lâu; phần còn lại được tính ở lần sau hoặc khi làm nóng).
 * Trả về mảng cùng thứ tự, null = chưa có vector.
 */
export async function documentVectors(texts: string[], apiKey: string, budget = 100, signal?: AbortSignal): Promise<(Float32Array | null)[]> {
  const keys = texts.map(t => vectorKey(t));
  const missing = [...new Set(keys.filter(k => !docCache.has(k)))];
  if (missing.length) {
    const s = await sql();
    for (let i = 0; i < missing.length; i += 400) {
      const part = missing.slice(i, i + 400);
      const rows = await s.all<{ k: string; vec: string }>(`SELECT k, vec FROM anna_vectors WHERE k IN (${part.map(() => '?').join(',')})`, part);
      for (const r of rows) docCache.set(r.k, fromB64(r.vec));
    }
    const todo: { k: string; t: string }[] = [];
    const seen = new Set<string>();
    keys.forEach((k, i) => { if (!docCache.has(k) && !seen.has(k)) { seen.add(k); todo.push({ k, t: texts[i] }); } });
    for (let i = 0; i < Math.min(todo.length, budget); i += BATCH) {
      const part = todo.slice(i, Math.min(i + BATCH, budget));
      const vecs = await callApi(part.map(x => x.t), 'RETRIEVAL_DOCUMENT', apiKey, signal);
      const now = Date.now();
      for (let j = 0; j < part.length; j++) {
        docCache.set(part[j].k, vecs[j]);
        await s.run(s.kind === 'mysql' ? 'INSERT IGNORE INTO anna_vectors(k, vec, created_at) VALUES(?, ?, ?)' : 'INSERT OR IGNORE INTO anna_vectors(k, vec, created_at) VALUES(?, ?, ?)', [part[j].k, toB64(vecs[j]), now]);
      }
    }
  }
  return keys.map(k => docCache.get(k) || null);
}

/** Vector của câu hỏi (có bộ nhớ đệm 500 câu gần nhất: khách hay hỏi lại câu giống nhau). */
export async function queryVector(text: string, apiKey: string, signal?: AbortSignal): Promise<Float32Array> {
  const k = vectorKey(text, 'RETRIEVAL_QUERY');
  const hit = queryCache.get(k);
  if (hit) return hit;
  const [v] = await callApi([text], 'RETRIEVAL_QUERY', apiKey, signal);
  queryCache.set(k, v);
  if (queryCache.size > 500) queryCache.delete(queryCache.keys().next().value as string);
  return v;
}
