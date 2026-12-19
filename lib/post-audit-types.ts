/** Kiểu dữ liệu kiểm tra kỹ thuật, dùng chung cho máy chủ (lib/post-audit.ts) và tab SEO. */
export type AuditTool = 'lighthouse' | 'seonaut-trang' | 'seonaut-loi';
export type AuditFinding = { id: string; title: string; group: string; severity: 'cao' | 'vua' | 'nhe'; evidence: string[]; hint: string; help: string };
export type AuditResult = {
  url: string;
  /** Lúc công cụ chạy ('chay') hoặc lúc nhập tệp khi tệp không ghi giờ chạy ('nhap') */
  at: number; atKind: 'chay' | 'nhap';
  source: string; device: string;
  scores: { id: string; title: string; score: number | null }[];
  metrics: { title: string; value: string }[];
  findings: AuditFinding[];
  /** Số mục công cụ chấm đạt; null = công cụ không cho biết */
  passed: number | null;
  /** Mục công cụ yêu cầu người kiểm tra bằng tay */
  manual: string[];
  /** Mục công cụ chạy lỗi, không có kết luận */
  broken: number;
};
export type Audit = { id: string; tool: AuditTool; status: 'cho' | 'dang' | 'xong' | 'loi'; requestedAt: number; by: string; finishedAt: number | null; error: string; result: AuditResult | null; changed: boolean };
export type AuditState = { ready: boolean; alive: boolean; url: string; audits: Audit[] };
