/** Chạy một lần khi máy chủ Next.js khởi động: nạp khóa API AI đã nhập trong quản trị vào process.env (lib/ai-keys.ts), bật bộ hẹn giờ bài viết. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  const { startAiKeys } = await import('./lib/ai-keys');
  await startAiKeys();
  // Đăng bài đã hẹn giờ
  const { startPostScheduler } = await import('./lib/posts-db');
  startPostScheduler();
}
