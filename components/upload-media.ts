'use client';
/** Tải một ảnh lên thư viện (≤ 6 MB mặc định, hoặc ≤ 15 MB khi giữ độ phân giải gốc `original: true`). */
export async function uploadMedia(file: File, opts?: { original?: boolean }): Promise<string> {
  const maxMb = opts?.original ? 15 : 6;
  if (file.size > maxMb * 1024 * 1024) {
    throw Error(!opts?.original && file.size <= 15 * 1024 * 1024
      ? 'Ảnh vượt 6 MB — hãy tích chọn "Hiện theo kích cỡ gốc" (hoặc "Giữ kích cỡ gốc") để tải ảnh lên tới 15 MB.'
      : `Ảnh tối đa ${maxMb} MB.`);
  }
  const auth = await fetch('/api/admin/session/').then((r) => r.json());
  const r = await fetch(`/api/admin/media/${opts?.original ? '?original=1' : ''}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'x-csrf-token': auth.csrf },
    body: file,
  });
  const v = await r.json();
  if (!r.ok) throw Error(v.error || 'Không thể tải ảnh.');
  return v.url;
}

/** Tải một file video (.mp4, .webm, .mov, ≤ 50 MB) trực tiếp lên máy chủ, giữ nguyên kích cỡ gốc. */
export async function uploadVideo(file: File): Promise<string> {
  if (file.size > 50 * 1024 * 1024) throw Error('Video tối đa 50 MB.');
  const auth = await fetch('/api/admin/session/').then((r) => r.json());
  const r = await fetch('/api/admin/videos/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream', 'x-csrf-token': auth.csrf },
    body: file,
  });
  const v = await r.json();
  if (!r.ok) throw Error(v.error || 'Không thể tải video.');
  return v.url;
}
