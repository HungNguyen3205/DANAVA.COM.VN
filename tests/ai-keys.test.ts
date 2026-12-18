import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

process.env.DANAVA_DATA_DIR = mkdtempSync(join(tmpdir(), 'danava-aikeys-'));
delete process.env.DANAVA_DB_HOST;
process.env.DANAVA_MAIL_KEY = 'test-secret-key-0123456789';
process.env.GEMINI_API_KEY = 'AIzaServerEnvKey00000000000000000000';
delete process.env.ANTHROPIC_API_KEY;

const { aiKeyError, aiKeyStatus, applyAiKeys, saveAiKey } = await import('../lib/ai-keys.ts');
const { db } = await import('../lib/database.ts');

test('kiểm tra định dạng khóa', () => {
  assert.equal(aiKeyError('GEMINI_API_KEY', ''), '');
  assert.equal(aiKeyError('GEMINI_API_KEY', 'AIzaSyA1234567890abcdefghijklmnopqrstu'), '');
  assert.equal(aiKeyError('GEMINI_API_KEY', 'AQ.Ab8RN6Kx1234567890abcdefghijklmnopqrstuv'), '');
  assert.match(aiKeyError('GEMINI_API_KEY', 'sk-ant-abcdefghijklmnopqrstuvwxyz'), /Anthropic/);
  assert.match(aiKeyError('ANTHROPIC_API_KEY', 'AIzaSyA1234567890abcdefghijklmnopqrstu'), /sk-ant/);
  assert.match(aiKeyError('GEMINI_API_KEY', 'AIza 1234567890abcdefghijklmnop'), /khoảng trắng/);
});

test('khóa nhập trong quản trị: mã hoá, ưu tiên hơn biến môi trường, xoá thì quay lại biến môi trường', async () => {
  let s = await aiKeyStatus();
  assert.equal(s.canStore, true);
  assert.deepEqual(s.keys.map(k => [k.name, k.source]), [['GEMINI_API_KEY', 'server'], ['ANTHROPIC_API_KEY', '']]);

  const mine = 'AIzaAdminKey111111111111111111111wxyz';
  assert.equal(await saveAiKey('GEMINI_API_KEY', mine, 'Tester'), '');
  assert.equal(process.env.GEMINI_API_KEY, mine);
  s = await aiKeyStatus();
  const g = s.keys.find(k => k.name === 'GEMINI_API_KEY')!;
  assert.equal(g.source, 'admin');
  assert.equal(g.hint, '••••wxyz');
  assert.equal(JSON.stringify(s).includes(mine), false, 'trạng thái không chứa khóa');

  const row = await (await db()).get<{ value: string }>('SELECT value FROM app_secrets WHERE name=?', ['GEMINI_API_KEY']);
  assert.ok(row && !row.value.includes(mine), 'lưu dạng mã hoá');

  delete process.env.GEMINI_API_KEY; // giả lập tiến trình khác chưa nạp
  await applyAiKeys();
  assert.equal(process.env.GEMINI_API_KEY, mine);

  assert.equal(await saveAiKey('GEMINI_API_KEY', '', 'Tester'), '');
  assert.equal(process.env.GEMINI_API_KEY, 'AIzaServerEnvKey00000000000000000000');
  assert.equal((await aiKeyStatus()).keys[0].source, 'server');
});
