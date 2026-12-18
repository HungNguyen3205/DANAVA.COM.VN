/** Chạy một lần khi máy chủ Next.js khởi động: nạp khóa API AI đã nhập trong quản trị vào process.env (lib/ai-keys.ts). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { startAiKeys } = await import('./lib/ai-keys');
  await startAiKeys();
}
