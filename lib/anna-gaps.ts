/**
 * Vòng học của ANNA (phần thuần, không đụng database — dùng được ở test và máy chủ).
 * Chỉ ghi lại câu hỏi ANNA chưa trả lời được (AI tự báo bằng mã ẩn GAP_MARK) hoặc khách bấm "Chưa đúng ý".
 * Trước khi lưu: xóa số điện thoại, email, dãy số dài (CCCD, số thẻ, tài khoản). Tự xóa sau GAP_KEEP_DAYS ngày.
 * Nhân viên xử lý ở Quản trị → Trợ lý ANNA → Kho tri thức → tab Câu hỏi chưa có bài; ANNA chỉ "học" qua bài đã duyệt.
 */
import { fold } from './anna-kb.ts';

/** Mã AI thêm vào cuối câu trả lời khi dữ liệu không đủ để trả lời. Máy chủ lọc bỏ trước khi gửi cho khách. */
export const GAP_MARK = '[[CHUA_CO_THONG_TIN]]';
export const GAP_KEEP_DAYS = 90;
export const GAP_MAX_ROWS = 5000;

export type GapReason = 'gap' | 'unhelpful';
export type GapStatus = 'open' | 'done' | 'ignored';
export const GAP_STATUS: Record<GapStatus, string> = { open: 'Chờ xử lý', done: 'Đã có bài', ignored: 'Bỏ qua' };

export type GapRecord = {
  key: string; question: string; context: string; answer: string;
  gaps: number; unhelpful: number; firstAt: number; lastAt: number;
  status: GapStatus; articleId: string; handledBy: string; handledAt: number | null;
};

/** Xóa thông tin cá nhân: email, số điện thoại, dãy số dài. Giữ phần còn lại để hiểu câu hỏi. */
export function redactPII(s: string) {
  return s
    .replace(/[\p{L}\p{N}._%+-]+@[\p{L}\p{N}.-]+\.[\p{L}]{2,}/gu, '[email]')
    .replace(/(?<![\p{N}])(?:\+?84|0)(?:[\s.\-]?\d){8,10}(?![\p{N}])/gu, '[số điện thoại]')
    .replace(/(?<![\p{N}])\d(?:[\s.\-]?\d){8,}(?![\p{N}])/gu, '[dãy số]')
    .replace(/https?:\/\/\S+/g, '[liên kết]');
}

/** Khóa gộp câu hỏi giống nhau (không dấu, không phân biệt hoa thường, bỏ dấu câu). */
export function gapKey(question: string) {
  return fold(redactPII(question)).replace(/\s+/g, ' ').trim().slice(0, 300);
}

/**
 * Lọc mã ẩn khỏi luồng chữ AI trả về. Mã có thể bị cắt giữa hai gói dữ liệu, nên giữ lại phần đuôi
 * có thể là đầu của mã cho tới khi chắc chắn.
 */
export class MarkerFilter {
  found = false;
  private held = '';
  private mark: string;
  constructor(mark = GAP_MARK) { this.mark = mark; }

  push(delta: string): string {
    let s = this.held + delta;
    const at = s.indexOf(this.mark);
    if (at >= 0) { this.found = true; s = s.slice(0, at) + s.slice(at + this.mark.length); }
    // Giữ lại đuôi trùng với phần đầu của mã
    let keep = 0;
    for (let n = Math.min(this.mark.length - 1, s.length); n > 0; n--) if (this.mark.startsWith(s.slice(-n))) { keep = n; break; }
    this.held = s.slice(s.length - keep);
    return s.slice(0, s.length - keep);
  }

  end(): string {
    const out = this.held;
    this.held = '';
    return out;
  }
}

/** Mã bài mới viết từ một câu hỏi: FAQ-<thời gian base36>. */
export const faqId = (now = Date.now()) => `FAQ-${now.toString(36).toUpperCase()}`;
