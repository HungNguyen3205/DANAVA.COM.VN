/**
 * Khung bài mẫu. Chỉ là khung: chỗ cần điền ghi [cần …] (kiểm tra biên tập sẽ nhắc nếu còn sót),
 * không có số liệu, khách hàng, lời chứng thực hay kết quả dựng sẵn.
 * Mỗi phần chính có một "chỗ đặt ảnh" (khối ảnh rỗng kèm gợi ý): hiện trong trình soạn để điền, trang công khai bỏ qua nếu chưa có ảnh.
 * Giữ nguyên id cũ (huong-dan, checklist, so-sanh, case-study, tru-cot, su-kien): brief.template của bài đã lưu tham chiếu tới.
 */
import type { ArticleBlock, ImageRatio } from './article.ts';
import { ratioLabel } from './article.ts';
import type { PostKind } from './blog-taxonomy.ts';

const h = (text: string, level: 2 | 3 = 2): ArticleBlock => ({ t: 'h', level, text });
const p = (text: string): ArticleBlock => ({ t: 'p', text });
/** Chỗ đặt ảnh: hint mô tả ảnh cần chụp/chọn (tối đa 200 ký tự như lib/article.ts); ratio = khung ảnh để chọn đúng kích thước */
const img = (hint: string, ratio: ImageRatio = '16:9'): ArticleBlock => ({ t: 'images', images: [], hint, ratio });
const note = (kind: 'meo' | 'vi-du' | 'kiem-tra', text: string): ArticleBlock => ({ t: 'note', kind, text });
const quote = (text: string): ArticleBlock => ({ t: 'quote', text, cite: '[cần tên và vai trò người nói, đã đồng ý trích]', url: '' });

export type PostTemplate = { id: string; name: string; use: string; kind: PostKind | ''; blocks: ArticleBlock[] };
export const POST_TEMPLATES: PostTemplate[] = [
  {
    id: 'kien-thuc', name: 'Bài kiến thức SEO', use: 'Trả lời một câu hỏi người đọc hay tìm trên Google, có ví dụ và hỏi đáp', kind: 'huong-dan',
    blocks: [
      p('[cần câu mở gây chú ý: một tình huống quen thuộc hoặc câu hỏi người đọc đang gõ tìm, có từ khóa chính]'),
      p('[cần câu trả lời ngắn 2–3 câu ngay đầu bài: điều quan trọng nhất người đọc cần biết]'),
      img('Ảnh mở bài — cảnh thật tại phòng tập/spa thể hiện đúng vấn đề của bài (không dùng ảnh có chữ quảng cáo)'),
      h('[cần đề mục: khái niệm hoặc vấn đề là gì]'),
      p('[cần giải thích bằng lời đơn giản, tránh thuật ngữ; nếu phải dùng thuật ngữ thì giải nghĩa ngay]'),
      img('Ảnh minh họa khái niệm — sơ đồ đơn giản hoặc ảnh chụp tình huống thực tế', '4:3'),
      h('[cần đề mục: vì sao điều này quan trọng với người đọc]'),
      { t: 'ul', items: ['[cần lý do 1, gắn với việc hằng ngày của người đọc]', '[cần lý do 2]', '[cần lý do 3]'] },
      h('[cần đề mục: cách áp dụng / những điều cần làm]'),
      h('[cần ý con 1]', 3), p('[cần mô tả cách làm và lưu ý]'),
      h('[cần ý con 2]', 3), p('[cần mô tả cách làm và lưu ý]'),
      img('Ảnh minh họa cách áp dụng — người thật đang thao tác hoặc ảnh chụp màn hình phần mềm'),
      note('vi-du', '[cần ví dụ thật từ vận hành của DANAVA hoặc khách hàng đã đồng ý; chưa có thì ghi rõ "Ví dụ giả định:"]'),
      quote('[cần một câu nói thật của chuyên gia hoặc khách hàng, có sự đồng ý; không có thì xóa khối này]'),
      h('[cần đề mục: sai lầm thường gặp]'),
      { t: 'check', items: ['[cần sai lầm và cách tránh]', '[cần sai lầm và cách tránh]'] },
      h('Câu hỏi thường gặp'),
      { t: 'faq', items: [{ q: '[cần câu hỏi thật khách hay hỏi]', a: '[cần câu trả lời ngắn, dựa trên dữ liệu thật]' }, { q: '[cần câu hỏi]', a: '[cần câu trả lời]' }] },
      { t: 'cta', kind: 'tu-van', title: '[cần câu mời cụ thể, nối tiếp nội dung bài]', text: '[cần một câu nói người đọc nhận được gì khi liên hệ]', label: 'Nhận tư vấn', href: '/lien-he/' }
    ]
  },
  {
    id: 'huong-dan', name: 'Bài hướng dẫn từng bước', use: 'Chỉ cách làm một việc từ đầu đến cuối, mỗi bước có ảnh', kind: 'huong-dan',
    blocks: [
      p('[cần câu mở: người đọc đang gặp việc gì, làm xong hướng dẫn này họ có được gì]'),
      img('Ảnh kết quả cuối cùng — thứ người đọc sẽ có sau khi làm xong'),
      h('Chuẩn bị trước khi làm'),
      { t: 'check', items: ['[cần thứ phải có sẵn]', '[cần quyền hoặc tài khoản cần có]', '[cần người phụ trách]'] },
      h('Bước 1: [cần tên bước]'), p('[cần mô tả thao tác và kết quả sau bước này]'),
      img('Ảnh minh họa bước 1 — chụp màn hình thao tác hoặc ảnh người đang làm'),
      h('Bước 2: [cần tên bước]'), p('[cần mô tả thao tác và kết quả sau bước này]'),
      img('Ảnh minh họa bước 2 — chụp màn hình thao tác, khoanh chỗ cần bấm'),
      note('meo', '[cần mẹo giúp làm bước này nhanh hơn hoặc ít lỗi hơn]'),
      h('Bước 3: [cần tên bước]'), p('[cần mô tả thao tác và kết quả sau bước này]'),
      img('Ảnh minh họa bước 3 — màn hình hoặc cảnh thực tế sau khi hoàn tất bước'),
      note('kiem-tra', '[cần dấu hiệu cho biết đã làm đúng]'),
      h('Lỗi thường gặp và cách sửa'),
      { t: 'ul', items: ['[cần lỗi và cách sửa]', '[cần lỗi và cách sửa]'] },
      h('Câu hỏi thường gặp'),
      { t: 'faq', items: [{ q: '[cần câu hỏi thật khách hay hỏi về việc này]', a: '[cần câu trả lời]' }] },
      { t: 'cta', kind: 'demo', title: '[cần câu mời xem thử, phù hợp với bài]', text: '[cần một câu nói buổi demo giúp gì]', label: 'Đăng ký demo', href: '/lien-he/?service=danava-studio' }
    ]
  },
  {
    id: 'su-kien', name: 'Bài sự kiện / giới thiệu dịch vụ', use: 'Thông báo sự kiện, workshop hoặc giới thiệu một dịch vụ của DANAVA', kind: 'tin-danava',
    blocks: [
      p('[cần câu mở: sự kiện / dịch vụ gì, dành cho ai, giải quyết vấn đề gì của họ]'),
      img('Ảnh chính — banner sự kiện hoặc ảnh thật của dịch vụ đang được sử dụng'),
      h('Thông tin chính'),
      { t: 'ul', items: ['Thời gian: [cần ngày giờ]', 'Địa điểm / hình thức: [cần địa chỉ hoặc link tham gia]', 'Dành cho: [cần đối tượng]', 'Đơn vị tổ chức / cung cấp: [cần tên đơn vị]'] },
      h('Vì sao nên tham gia / nên dùng'),
      { t: 'check', items: ['[cần lợi ích cụ thể 1]', '[cần lợi ích cụ thể 2]', '[cần lợi ích cụ thể 3]'] },
      img('Ảnh minh họa lợi ích — cảnh người tham gia hoặc khách đang trải nghiệm (đã đồng ý xuất hiện)', '4:3'),
      h('Nội dung chương trình / dịch vụ gồm những gì'),
      h('[cần phần 1]', 3), p('[cần mô tả ngắn]'),
      h('[cần phần 2]', 3), p('[cần mô tả ngắn]'),
      img('Ảnh minh họa nội dung — slide, khu vực tổ chức hoặc ảnh chụp màn hình sản phẩm'),
      h('Người chia sẻ / đội ngũ phụ trách'),
      p('[cần tên, vai trò và kinh nghiệm thật của người phụ trách; xóa phần này nếu không có]'),
      img('Ảnh chân dung người chia sẻ hoặc đội ngũ — ảnh đã được đồng ý sử dụng', '3:4'),
      quote('[cần lời mời hoặc chia sẻ thật của người tổ chức; không có thì xóa khối này]'),
      note('kiem-tra', 'Xóa khung này trước khi đăng.\n- [cần kiểm tra lại ngày giờ, địa điểm, giá hoặc điều kiện tham gia]\n- [cần sự đồng ý của người xuất hiện trong ảnh]'),
      h('Câu hỏi thường gặp'),
      { t: 'faq', items: [{ q: '[cần câu hỏi về đăng ký / chi phí / điều kiện]', a: '[cần câu trả lời]' }] },
      { t: 'cta', kind: 'tu-van', title: '[cần câu mời đăng ký hoặc liên hệ, đúng với hoạt động]', text: '[cần cách đăng ký và hạn đăng ký nếu có]', label: 'Đăng ký ngay', href: '/lien-he/' }
    ]
  },
  {
    id: 'checklist', name: 'Checklist kèm biểu mẫu', use: 'Danh sách việc để in ra hoặc giao cho nhân viên', kind: 'bieu-mau',
    blocks: [
      p('[cần câu mở: checklist này dùng lúc nào, ai làm]'),
      h('Checklist'), { t: 'check', items: ['[cần việc 1]', '[cần việc 2]', '[cần việc 3]'] },
      img('Ảnh nhân viên đang dùng checklist tại quầy hoặc khu vực làm việc', '4:3'),
      h('Biểu mẫu ghi nhận'), { t: 'table', rows: [['Hạng mục', 'Người làm', 'Thời điểm', 'Ghi chú'], ['', '', '', ''], ['', '', '', '']] },
      h('Cách dùng biểu mẫu'), { t: 'ol', items: ['[cần bước dùng]', '[cần cách lưu và kiểm lại]'] },
      note('meo', '[cần mẹo từ thực tế vận hành]'),
      { t: 'cta', kind: 'tu-van', title: '[cần câu mời phù hợp với bài]', text: '', label: 'Nhận tư vấn', href: '/lien-he/' }
    ]
  },
  {
    id: 'so-sanh', name: 'So sánh lựa chọn', use: 'Giúp người đọc chọn giữa hai hay nhiều phương án', kind: 'huong-dan',
    blocks: [
      p('[cần câu trả lời ngắn: chọn phương án nào trong trường hợp nào]'),
      h('So sánh nhanh'), { t: 'table', rows: [['Tiêu chí', 'Phương án A', 'Phương án B'], ['Chi phí', '', ''], ['Thời gian triển khai', '', ''], ['Phù hợp với', '', '']] },
      h('Khi nào nên chọn phương án A'), p('[cần trường hợp cụ thể và lý do]'),
      img('Ảnh minh họa phương án A — cảnh dùng thực tế'),
      h('Khi nào nên chọn phương án B'), p('[cần trường hợp cụ thể và lý do]'),
      img('Ảnh minh họa phương án B — cảnh dùng thực tế'),
      h('Câu hỏi nên trả lời trước khi quyết định'), { t: 'check', items: ['[cần câu hỏi]', '[cần câu hỏi]'] },
      { t: 'cta', kind: 'tu-van', title: '[cần câu mời tư vấn chọn phương án]', text: '', label: 'Nhận tư vấn', href: '/lien-he/' }
    ]
  },
  {
    id: 'case-study', name: 'Case study', use: 'Kể lại một dự án thật, có sự đồng ý của khách hàng', kind: 'case-study',
    blocks: [
      note('kiem-tra', 'Xóa khung này trước khi đăng.\n- [cần xác nhận khách hàng đồng ý nêu tên và hình ảnh]\n- [cần nguồn của mọi con số trong bài]'),
      h('Khách hàng và bối cảnh'), p('[cần tên, ngành, quy mô đã được khách hàng xác nhận]'),
      img('Ảnh không gian của khách hàng — mặt tiền hoặc khu vực chính (đã được đồng ý)'),
      h('Vấn đề cần giải quyết'), p('[cần vấn đề theo lời khách hàng]'),
      h('Cách DANAVA triển khai'), { t: 'ol', items: ['[cần bước 1]', '[cần bước 2]', '[cần bước 3]'] },
      img('Ảnh quá trình triển khai — đội ngũ đang lắp đặt, đào tạo hoặc màn hình hệ thống'),
      h('Kết quả'), p('[cần kết quả thật kèm cách đo và khoảng thời gian; chưa có số liệu thì mô tả thay đổi quan sát được]'),
      quote('[cần lời nhận xét thật của khách hàng, có sự đồng ý; không có thì xóa khối này]'),
      h('Điều rút ra'), p('[cần bài học người đọc áp dụng được]'),
      { t: 'cta', kind: 'giai-phap', title: '[cần câu dẫn tới giải pháp liên quan]', text: '', label: 'Xem giải pháp', href: '/giai-phap/' }
    ]
  },
  {
    id: 'tru-cot', name: 'Bài trụ cột', use: 'Bài tổng quan một chủ đề lớn, dẫn tới các bài chi tiết', kind: 'huong-dan',
    blocks: [
      p('[cần câu trả lời tổng quan trong 2–3 câu]'),
      img('Ảnh tổng quan chủ đề — cảnh rộng tại phòng tập/spa'),
      h('[cần khái niệm hoặc phạm vi của chủ đề]'), p('[cần giải thích bằng lời đơn giản]'),
      h('Các phần chính cần nắm'), h('[cần phần 1]', 3), p('[cần tóm tắt và liên kết tới bài chi tiết]'),
      h('[cần phần 2]', 3), p('[cần tóm tắt và liên kết tới bài chi tiết]'), h('[cần phần 3]', 3), p('[cần tóm tắt và liên kết tới bài chi tiết]'),
      img('Sơ đồ các phần chính của chủ đề — hình vẽ đơn giản, dễ đọc trên điện thoại', '4:3'),
      h('Bắt đầu từ đâu'), { t: 'ol', items: ['[cần việc đầu tiên]', '[cần việc tiếp theo]'] },
      h('Câu hỏi thường gặp'), { t: 'faq', items: [{ q: '[cần câu hỏi thật của khách]', a: '[cần câu trả lời]' }] },
      { t: 'cta', kind: 'tu-van', title: '[cần câu mời phù hợp với chủ đề]', text: '', label: 'Nhận tư vấn', href: '/lien-he/' }
    ]
  }
];

/* ------------------------------------------------------- Xem trước cấu trúc khung */
export type OutlineRow = { kind: 'h2' | 'h3' | 'anh' | 'khung' | 'hoi-dap' | 'trich' | 'cta' | 'doan'; text: string; size?: string };
const NOTE_NAME = { meo: 'Mẹo', 'vi-du': 'Ví dụ', 'kiem-tra': 'Điều cần kiểm tra' } as const;
/** Dòng xem trước: đề mục, chỗ đặt ảnh, khung nổi bật, hỏi đáp, kêu gọi hành động (đoạn/danh sách gộp thành "doan"). */
export function templateOutline(blocks: ArticleBlock[]): OutlineRow[] {
  const out: OutlineRow[] = [];
  for (const b of blocks) {
    if (b.t === 'h') out.push({ kind: b.level === 2 ? 'h2' : 'h3', text: b.text });
    else if (b.t === 'images') out.push({ kind: 'anh', text: b.hint || 'Chỗ đặt ảnh', size: ratioLabel(b.ratio || '16:9') });
    else if (b.t === 'note') out.push({ kind: 'khung', text: NOTE_NAME[b.kind] });
    else if (b.t === 'faq') out.push({ kind: 'hoi-dap', text: `Hỏi đáp (${b.items.length} câu mẫu)` });
    else if (b.t === 'quote') out.push({ kind: 'trich', text: 'Trích dẫn (chỉ dùng lời nói thật)' });
    else if (b.t === 'cta') out.push({ kind: 'cta', text: `Kêu gọi hành động: ${b.label}` });
    else if (out.at(-1)?.kind !== 'doan') out.push({ kind: 'doan', text: 'Đoạn / danh sách để điền' });
  }
  return out;
}

/* -------------------------------------------------------------- Đặt khung vào bài */
export type PlaceMode = 'cuoi' | 'tai-cho' | 'thay';
/**
 * Ghép khối của khung vào danh sách đang có. Hàm thuần, dùng chung trình soạn và kiểm thử.
 *  - cuoi: thêm vào cuối; tai-cho: chèn ngay sau khối afterKey (không còn khối đó → thêm vào cuối, không bao giờ mất nội dung);
 *  - thay: chỉ còn khối của khung (người soạn đã xác nhận; hoàn tác lấy lại được).
 * Bài trống (chỉ có đoạn rỗng) → luôn chỉ còn khối của khung.
 */
export function placeBlocks<T extends { key: string; b: ArticleBlock }>(items: T[], fresh: T[], mode: PlaceMode, afterKey = ''): { items: T[]; where: PlaceMode } {
  const empty = !items.some(i => i.b.t !== 'p' || i.b.text.trim());
  if (empty || mode === 'thay') return { items: [...fresh], where: 'thay' };
  const at = mode === 'tai-cho' && afterKey ? items.findIndex(i => i.key === afterKey) : -1;
  if (at < 0) return { items: [...items, ...fresh], where: 'cuoi' };
  return { items: [...items.slice(0, at + 1), ...fresh, ...items.slice(at + 1)], where: 'tai-cho' };
}
