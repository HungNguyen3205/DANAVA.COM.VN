'use client';
/** Nhóm C và D của tab SEO: kết quả kiểm tra kỹ thuật của địa chỉ đã đăng. Chưa chạy thì ghi đúng là chưa kiểm tra. */
export function AuditBox({ path }: { path: string }) {
  return <section className="pe-findings"><b>C. Kiểm tra kỹ thuật</b><p>{path ? 'Chưa kiểm tra.' : 'Chưa kiểm tra. Bài cần được đăng trước.'}</p></section>;
}
