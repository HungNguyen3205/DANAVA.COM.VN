import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'danava-blog-layout-'));
process.env.DANAVA_DATA_DIR = dir;
delete process.env.DANAVA_DB_HOST;
const { closeDb, getContent, getWorkingContent, writeContent } = await import('../lib/database.ts');
const { blogLayout, planBlogLayout } = await import('../lib/blog-layout.ts');
after(async () => { await closeDb(); rmSync(dir, { recursive: true, force: true }); });

test('bố cục blog lưu qua database, giữ nháp khác và từ chối ghi với revision cũ', async () => {
  const live = await getContent();
  const draft = { ...live.data, headline: 'Đổi riêng trong nháp', blogLayout: blogLayout({ mode: 'list' }) };
  const current = await getWorkingContent();
  const revision = await writeContent(draft, current.revision, { draftOnly: true });
  assert.ok(revision !== null);
  assert.equal((await getContent()).data.blogLayout, undefined, 'lưu nháp không đổi website');
  const working = await getWorkingContent();
  const layout = blogLayout({ mode: 'grid', columns: 4, showDate: false });
  const plan = planBlogLayout(live.data, working.data, layout);
  const next = await writeContent(plan.data, working.revision, { keepDraft: plan.keepDraft });
  assert.ok(next !== null);
  assert.deepEqual((await getContent()).data.blogLayout, layout);
  assert.equal((await getContent()).data.headline, live.data.headline);
  assert.equal((await getWorkingContent()).data.headline, draft.headline);
  assert.deepEqual((await getWorkingContent()).data.blogLayout, layout);
  assert.equal(await writeContent(draft, working.revision), null, 'phiên cũ không ghi đè cấu hình mới');
});
