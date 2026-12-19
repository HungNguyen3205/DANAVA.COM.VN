/**
 * Sáu khung bài mẫu. Chỉ là khung: chỗ cần điền ghi [cần …] (kiểm tra biên tập sẽ nhắc nếu còn sót),
 * không có số liệu, khách hàng hay kết quả dựng sẵn.
 */
import type { ArticleBlock } from './article.ts';
import type { PostKind } from './blog-taxonomy.ts';

const h = (text: string, level: 2 | 3 = 2): ArticleBlock => ({ t: 'h', level, text });
const p = (text: string): ArticleBlock => ({ t: 'p', text });

export type PostTemplate = { id: string; name: string; use: string; kind: PostKind | ''; blocks: ArticleBlock[] };
export const POST_TEMPLATES: PostTemplate[] = [
  {
    id: 'huong-dan', name: 'Hướng dẫn theo bước', use: 'Chỉ cách làm một việc từ đầu đến cuối', kind: 'huong-dan',
    blocks: [
      p('[cần câu mở: người đọc đang gặp việc gì, làm xong hướng dẫn này họ có được gì]'),
      h('Chuẩn bị trước khi làm'), { t: 'check', items: ['[cần thứ phải có sẵn]', '[cần người phụ trách]'] },
      h('Bước 1: [cần tên bước]'), p('[cần mô tả thao tác và kết quả sau bước này]'),
      h('Bước 2: [cần tên bước]'), p('[cần mô tả thao tác và kết quả sau bước này]'),
      h('Bước 3: [cần tên bước]'), p('[cần mô tả thao tác và kết quả sau bước này]'),
      { t: 'note', kind: 'kiem-tra', text: '[cần dấu hiệu cho biết đã làm đúng]' },
      h('Lỗi thường gặp'), { t: 'ul', items: ['[cần lỗi và cách sửa]'] },
      { t: 'cta', kind: 'tu-van', title: '[cần câu mời phù hợp với bài]', text: '', label: 'Nhận tư vấn', href: '/lien-he/' }
    ]
  },
  {
    id: 'checklist', name: 'Checklist kèm biểu mẫu', use: 'Danh sách việc để in ra hoặc giao cho nhân viên', kind: 'bieu-mau',
    blocks: [
      p('[cần câu mở: checklist này dùng lúc nào, ai làm]'),
      h('Checklist'), { t: 'check', items: ['[cần việc 1]', '[cần việc 2]', '[cần việc 3]'] },
      h('Biểu mẫu ghi nhận'), { t: 'table', rows: [['Hạng mục', 'Người làm', 'Thời điểm', 'Ghi chú'], ['', '', '', ''], ['', '', '', '']] },
      h('Cách dùng biểu mẫu'), { t: 'ol', items: ['[cần bước dùng]', '[cần cách lưu và kiểm lại]'] },
      { t: 'note', kind: 'meo', text: '[cần mẹo từ thực tế vận hành]' }
    ]
  },
  {
    id: 'so-sanh', name: 'So sánh lựa chọn', use: 'Giúp người đọc chọn giữa hai hay nhiều phương án', kind: 'huong-dan',
    blocks: [
      p('[cần câu trả lời ngắn: chọn phương án nào trong trường hợp nào]'),
      h('So sánh nhanh'), { t: 'table', rows: [['Tiêu chí', 'Phương án A', 'Phương án B'], ['Chi phí', '', ''], ['Thời gian triển khai', '', ''], ['Phù hợp với', '', '']] },
      h('Khi nào nên chọn phương án A'), p('[cần trường hợp cụ thể và lý do]'),
      h('Khi nào nên chọn phương án B'), p('[cần trường hợp cụ thể và lý do]'),
      h('Câu hỏi nên trả lời trước khi quyết định'), { t: 'check', items: ['[cần câu hỏi]', '[cần câu hỏi]'] }
    ]
  },
  {
    id: 'case-study', name: 'Case study', use: 'Kể lại một dự án thật, có sự đồng ý của khách hàng', kind: 'case-study',
    blocks: [
      { t: 'note', kind: 'kiem-tra', text: 'Xóa khung này trước khi đăng.\n- [cần xác nhận khách hàng đồng ý nêu tên và hình ảnh]\n- [cần nguồn của mọi con số trong bài]' },
      h('Khách hàng và bối cảnh'), p('[cần tên, ngành, quy mô đã được khách hàng xác nhận]'),
      h('Vấn đề cần giải quyết'), p('[cần vấn đề theo lời khách hàng]'),
      h('Cách DANAVA triển khai'), { t: 'ol', items: ['[cần bước 1]', '[cần bước 2]', '[cần bước 3]'] },
      h('Kết quả'), p('[cần kết quả thật kèm cách đo và khoảng thời gian; chưa có số liệu thì mô tả thay đổi quan sát được]'),
      h('Điều rút ra'), p('[cần bài học người đọc áp dụng được]'),
      { t: 'cta', kind: 'giai-phap', title: '[cần câu dẫn tới giải pháp liên quan]', text: '', label: 'Xem giải pháp', href: '/giai-phap/' }
    ]
  },
  {
    id: 'tru-cot', name: 'Bài trụ cột', use: 'Bài tổng quan một chủ đề lớn, dẫn tới các bài chi tiết', kind: 'huong-dan',
    blocks: [
      p('[cần câu trả lời tổng quan trong 2–3 câu]'),
      h('[cần khái niệm hoặc phạm vi của chủ đề]'), p('[cần giải thích bằng lời đơn giản]'),
      h('Các phần chính cần nắm'), h('[cần phần 1]', 3), p('[cần tóm tắt và liên kết tới bài chi tiết]'),
      h('[cần phần 2]', 3), p('[cần tóm tắt và liên kết tới bài chi tiết]'), h('[cần phần 3]', 3), p('[cần tóm tắt và liên kết tới bài chi tiết]'),
      h('Bắt đầu từ đâu'), { t: 'ol', items: ['[cần việc đầu tiên]', '[cần việc tiếp theo]'] },
      h('Câu hỏi thường gặp'), { t: 'faq', items: [{ q: '[cần câu hỏi thật của khách]', a: '[cần câu trả lời]' }] }
    ]
  },
  {
    id: 'su-kien', name: 'Tin hoạt động / workshop', use: 'Thông báo hoặc ghi lại một hoạt động đã diễn ra', kind: 'tin-danava',
    blocks: [
      p('[cần câu mở: sự kiện gì, ở đâu, ngày nào, dành cho ai]'),
      h('Thông tin chính'), { t: 'ul', items: ['Thời gian: [cần ngày giờ]', 'Địa điểm: [cần địa chỉ]', 'Đơn vị tổ chức: [cần tên đơn vị]'] },
      h('Nội dung chương trình'), p('[cần các phần chính của chương trình]'),
      h('Hình ảnh'), p('[cần thêm khối Nhóm ảnh, có mô tả từng ảnh và sự đồng ý của người trong ảnh]'),
      h('Đăng ký hoặc liên hệ'), { t: 'cta', kind: 'tu-van', title: '[cần câu mời đúng với hoạt động]', text: '', label: 'Liên hệ', href: '/lien-he/' }
    ]
  }
];
