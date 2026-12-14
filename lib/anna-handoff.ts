/**
 * Chuyển khách cho nhân viên Sales ngay trong chat ANNA (phần thuần — dùng ở trình duyệt, máy chủ và test).
 *
 * Luồng: AI thấy khách muốn được tư vấn / báo giá chính thức → thêm mã ẩn HANDOFF_MARK cuối câu trả lời (máy chủ lọc bỏ)
 * → giao diện mời "Gửi nhu cầu cho nhân viên" → AI tóm tắt nhu cầu từ hội thoại → KHÁCH đọc, sửa, nhập liên hệ, xác nhận
 * → lưu bằng /api/lead (saveLead + chặn gửi lặp). Chỉ báo "đã gửi" sau khi máy chủ lưu xong.
 * Giá: cùng nguồn với Báo giá nhanh (bảng giá CMS, lib/quote.ts); không có giá → "Yêu cầu báo giá", không ước lượng.
 */
import { estimate, money, recommendPlan, type Need, type PriceTable } from './quote.ts';
import { redactPII } from './anna-gaps.ts';

/** Mã AI thêm vào cuối câu trả lời khi nên mời khách để lại liên hệ cho nhân viên. */
export const HANDOFF_MARK = '[[CHUYEN_NHAN_VIEN]]';
export const HANDOFF_LIMITS = { summary: 1200, name: 150, phone: 25, email: 200 };
/** Dịch vụ có bảng giá tự tính (giống Báo giá nhanh). */
export const PRICED_SERVICE = 'studio';
export const OTHER_SERVICE = 'khac';

export type HandoffDraft = { serviceId: string; summary: string } & Need;

const count = (v: unknown) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v.replace(/\D/g, '')) : 0;
  return Number.isFinite(n) && n > 0 ? Math.min(999_999, Math.floor(n)) : 0;
};

/** Làm sạch kết quả AI (hoặc dữ liệu khách sửa): dịch vụ phải có trong danh sách, số âm / lạ → 0, xóa thông tin cá nhân. */
export function cleanDraft(raw: unknown, serviceIds: string[]): HandoffDraft {
  const x = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const serviceId = typeof x.serviceId === 'string' && serviceIds.includes(x.serviceId) ? x.serviceId : OTHER_SERVICE;
  const summary = typeof x.summary === 'string' ? redactPII(x.summary).replace(/\r/g, '').replace(/\n{3,}/g, '\n\n').trim().slice(0, HANDOFF_LIMITS.summary) : '';
  return { serviceId, summary, members: count(x.members), staff: count(x.staff), branches: count(x.branches) };
}

/** Khi AI không tóm tắt được: ghép nguyên văn các câu khách đã hỏi để khách tự sửa (không đoán ý). */
export function fallbackDraft(questions: string[]): HandoffDraft {
  const summary = questions.map(q => q.trim()).filter(Boolean).slice(-4).map(q => `- ${q.replace(/\s+/g, ' ')}`).join('\n');
  return { serviceId: OTHER_SERVICE, summary: redactPII(summary).slice(0, HANDOFF_LIMITS.summary), members: 0, staff: 0, branches: 0 };
}

export type HandoffQuote =
  | { kind: 'reference'; plan: string; lines: { label: string; amount: number }[]; total: number }
  /** Không có giá công bố cho nhu cầu này → nhân viên báo giá. `reason` để hiện câu phù hợp. */
  | { kind: 'ask'; reason: 'no-table' | 'need-scale' | 'over' };

/** Báo giá tham khảo cho nhu cầu — đúng cách tính của Báo giá nhanh. */
export function quoteFor(pricing: PriceTable | null, serviceId: string, need: Need): HandoffQuote {
  if (serviceId !== PRICED_SERVICE || !pricing?.enabled || !pricing.plans.length) return { kind: 'ask', reason: 'no-table' };
  if (!need.members && !need.staff && !need.branches) return { kind: 'ask', reason: 'need-scale' };
  const plan = recommendPlan(pricing, need);
  const result = plan && estimate(pricing, plan.id, {});
  if (!plan || !result || result.total === null) return { kind: 'ask', reason: 'over' };
  return { kind: 'reference', plan: plan.name, lines: result.lines.map(l => ({ label: l.label, amount: l.amount! })), total: result.total };
}

/** Tổng tạm tính: 0 → "Miễn phí" (gói Khởi đầu), như bảng giá. */
export const quoteTotal = (total: number) => (total === 0 ? 'Miễn phí' : money(total));

/** Nội dung lead gửi nhân viên: đúng những gì khách đã xác nhận + báo giá khách đã thấy. */
export function leadMessage(draft: HandoffDraft, serviceTitle: string, quote: HandoffQuote) {
  const scale = ([['members', 'hội viên'], ['staff', 'nhân sự'], ['branches', 'chi nhánh']] as const)
    .filter(([k]) => draft[k] > 0).map(([k, label]) => `${draft[k]} ${label}`);
  return [
    'Yêu cầu từ trợ lý ANNA (khách đã đọc và xác nhận bản tóm tắt).',
    `Dịch vụ: ${serviceTitle}`,
    scale.length ? `Quy mô: ${scale.join(', ')}` : '',
    `Nhu cầu:\n${draft.summary}`,
    quote.kind === 'reference'
      ? `Báo giá tham khảo khách đã thấy: Gói ${quote.plan} — ${quoteTotal(quote.total)} (cần nhân viên xác nhận)`
      : 'Giá: khách yêu cầu báo giá'
  ].filter(Boolean).join('\n').slice(0, 5000);
}
