/**
 * Thư viện khối cho landing page nội bộ (/lp/{slug}/).
 * Một bảng định nghĩa dùng chung cho: kiểm tra hợp lệ (máy chủ), bảng thuộc tính (trình chỉnh sửa),
 * tạo khối mới và hiển thị (components/site/LandingBlocks.tsx).
 * Mỗi khối: { id ổn định, type, hidden?, data, style? }. Dữ liệu lạ hoặc sai kiểu bị từ chối khi lưu.
 */

import { PAIN_ICON_OPTIONS } from './pain-icons.ts';

export type FieldKind = 'text' | 'textarea' | 'image' | 'link' | 'select' | 'product' | 'boolean' | 'list' | 'video';
export type Field = {
  key: string;
  label: string;
  kind: FieldKind;
  max?: number;
  options?: { value: string; label: string }[];
  /** list: các trường của mỗi mục */
  fields?: Field[];
  maxItems?: number;
  hint?: string;
};

export type BlockType = 'hero' | 'text' | 'features' | 'imageText' | 'image' | 'gallery' | 'product' | 'pricing' | 'faq' | 'cta' | 'form'
  // Khối chiến dịch (DANAVA Campaign Platform, components/site/campaign/CampaignBlock.tsx) — dùng được cả ở /lp/
  | 'cHero' | 'audience' | 'pains' | 'beforeAfter' | 'showcase' | 'agenda' | 'speakers' | 'benefits' | 'gift' | 'journey' | 'logos'
  | 'statement' | 'video' | 'spacer' | 'divider'
  // Chỉ có ở trang chiến dịch: cần webinar gắn với chiến dịch (lịch buổi và số suất đọc từ database)
  | 'schedule' | 'register';

export type BlockDef = {
  type: BlockType;
  label: string;
  desc: string;
  fields: Field[];
  defaults: Record<string, unknown>;
  /** Nhóm trong thư viện khối */
  group?: 'co-ban' | 'chien-dich' | 'webinar' | 'bo-cuc';
  /** 'campaign': chỉ hiện trong thư viện của trình dựng chiến dịch */
  scope?: 'campaign';
};

const text = (key: string, label: string, max = 200, hint?: string): Field => ({ key, label, kind: 'text', max, hint });
const area = (key: string, label: string, max = 3000, hint?: string): Field => ({ key, label, kind: 'textarea', max, hint });
const image = (key = 'image', label = 'Ảnh'): Field => ({ key, label, kind: 'image' });
const link = (key: string, label: string): Field => ({ key, label, kind: 'link', max: 300, hint: 'Trang trong website (/lien-he/) hoặc https://…' });
const kicker = (): Field => text('kicker', 'Dòng chữ nhỏ phía trên', 80);
const lines = (key: string, label: string, maxItems: number, max = 200): Field => ({ key, label, kind: 'list', maxItems, fields: [text('text', 'Nội dung', max)] });

export const BLOCKS: BlockDef[] = [
  {
    type: 'hero', label: 'Mở đầu', desc: 'Tiêu đề lớn, câu dẫn, ảnh và nút kêu gọi.',
    fields: [text('kicker', 'Dòng chữ nhỏ', 80), text('title', 'Tiêu đề (H1)', 150), area('lead', 'Câu dẫn', 500), image(),
      text('primaryLabel', 'Nút chính: chữ', 40), link('primaryHref', 'Nút chính: đường dẫn'), text('secondaryLabel', 'Nút phụ: chữ', 40), link('secondaryHref', 'Nút phụ: đường dẫn')],
    defaults: { kicker: 'DANAVA', title: 'Tiêu đề landing page', lead: 'Một câu nói rõ lợi ích chính cho khách hàng.', image: '', primaryLabel: 'Nhận tư vấn', primaryHref: '#dang-ky', secondaryLabel: '', secondaryHref: '' }
  },
  {
    type: 'text', label: 'Đoạn văn', desc: 'Tiêu đề và nội dung chữ. Dòng trống tách đoạn.',
    fields: [text('title', 'Tiêu đề', 150), area('body', 'Nội dung', 6000)],
    defaults: { title: 'Tiêu đề đoạn', body: 'Nội dung đoạn văn.' }
  },
  {
    type: 'features', label: 'Tính năng / lợi ích', desc: 'Lưới các ý chính, mỗi ý có tiêu đề và mô tả.',
    fields: [text('title', 'Tiêu đề', 150), area('lead', 'Câu dẫn', 500),
      { key: 'items', label: 'Các ý', kind: 'list', maxItems: 12, fields: [text('title', 'Tiêu đề', 120), area('text', 'Mô tả', 500)] }],
    defaults: { title: 'Vì sao chọn DANAVA', lead: '', items: [{ title: 'Lợi ích 1', text: 'Mô tả ngắn.' }, { title: 'Lợi ích 2', text: 'Mô tả ngắn.' }, { title: 'Lợi ích 3', text: 'Mô tả ngắn.' }] }
  },
  {
    type: 'imageText', label: 'Ảnh + chữ', desc: 'Ảnh một bên, chữ và nút một bên.',
    fields: [text('title', 'Tiêu đề', 150), area('body', 'Nội dung', 3000), image(),
      { key: 'imageSide', label: 'Ảnh nằm bên', kind: 'select', options: [{ value: 'left', label: 'Trái' }, { value: 'right', label: 'Phải' }] },
      text('buttonLabel', 'Nút: chữ', 40), link('buttonHref', 'Nút: đường dẫn')],
    defaults: { title: 'Tiêu đề', body: 'Nội dung.', image: '', imageSide: 'right', buttonLabel: '', buttonHref: '' }
  },
  {
    type: 'image', label: 'Ảnh', desc: 'Một ảnh lớn kèm chú thích.',
    fields: [image(), text('alt', 'Mô tả ảnh (cho Google, người khiếm thị)', 200), text('caption', 'Chú thích', 200)],
    defaults: { image: '', alt: '', caption: '' }
  },
  {
    type: 'gallery', label: 'Bộ ảnh', desc: 'Lưới nhiều ảnh.',
    fields: [text('title', 'Tiêu đề', 150), { key: 'images', label: 'Ảnh', kind: 'list', maxItems: 12, fields: [image('src', 'Ảnh'), text('caption', 'Chú thích', 150)] }],
    defaults: { title: '', images: [] }
  },
  {
    type: 'product', label: 'Thẻ sản phẩm', desc: 'Tên, mô tả và tính năng lấy từ hồ sơ sản phẩm đã xuất bản. Sửa ở hồ sơ là cập nhật mọi nơi.',
    fields: [{ key: 'productId', label: 'Sản phẩm', kind: 'product' }, { key: 'showFeatures', label: 'Hiện danh sách tính năng', kind: 'boolean' }, text('buttonLabel', 'Nút: chữ', 40)],
    defaults: { productId: '', showFeatures: true, buttonLabel: 'Xem chi tiết' }
  },
  {
    type: 'pricing', label: 'Bảng giá', desc: 'Các gói & giá lấy từ hồ sơ sản phẩm đã xuất bản.',
    fields: [text('title', 'Tiêu đề', 150), { key: 'productId', label: 'Sản phẩm', kind: 'product' }],
    defaults: { title: 'Bảng giá', productId: '' }
  },
  {
    type: 'faq', label: 'Câu hỏi thường gặp', desc: 'Danh sách câu hỏi – trả lời.',
    fields: [text('title', 'Tiêu đề', 150), { key: 'items', label: 'Câu hỏi', kind: 'list', maxItems: 20, fields: [text('q', 'Câu hỏi', 300), area('a', 'Trả lời', 2000)] }],
    defaults: { title: 'Câu hỏi thường gặp', items: [{ q: 'Câu hỏi?', a: 'Trả lời.' }] }
  },
  {
    type: 'cta', label: 'Kêu gọi hành động', desc: 'Dải màu với tiêu đề và nút.',
    fields: [text('title', 'Tiêu đề', 150), area('lead', 'Câu dẫn', 500), text('buttonLabel', 'Nút: chữ', 40), link('buttonHref', 'Nút: đường dẫn')],
    defaults: { title: 'Sẵn sàng bắt đầu?', lead: 'Để lại thông tin, DANAVA liên hệ trong ngày làm việc.', buttonLabel: 'Liên hệ ngay', buttonHref: '#dang-ky' }
  },
  {
    type: 'form', label: 'Biểu mẫu đăng ký', desc: 'Khách để lại họ tên, số điện thoại, nhu cầu. Yêu cầu về mục Khách hàng, nguồn là landing page này.',
    fields: [text('title', 'Tiêu đề', 150), area('lead', 'Câu dẫn', 500), text('service', 'Dịch vụ quan tâm (ghi vào yêu cầu)', 120), text('buttonLabel', 'Nút gửi: chữ', 40)],
    defaults: { title: 'Đăng ký nhận tư vấn', lead: 'DANAVA liên hệ lại trong ngày làm việc.', service: '', buttonLabel: 'Gửi đăng ký' }
  }  ,
  /* ------------------------------------------------ Khối chiến dịch */
  {
    type: 'cHero', group: 'chien-dich', label: 'Mở đầu chiến dịch', desc: 'Banner lớn gần hết màn hình: nhãn, tiêu đề chữ lớn, dòng nhấn, câu hỏi, thông tin nhanh, ảnh sản phẩm, đếm ngược tới buổi gần nhất.',
    fields: [text('badge', 'Nhãn (pill)', 60), kicker(), text('title', 'Tiêu đề lớn (H1)', 120), text('accent', 'Dòng nhấn (màu nhấn)', 120), text('subtitle', 'Thông điệp phụ', 200), area('lead', 'Câu dẫn / câu hỏi', 500),
      image('image', 'Ảnh chính (giao diện sản phẩm)'), image('image2', 'Ảnh phụ (điện thoại)'), lines('facts', 'Thông tin nhanh', 8, 80),
      text('primaryLabel', 'Nút chính: chữ', 40), link('primaryHref', 'Nút chính: đường dẫn'), text('secondaryLabel', 'Nút phụ: chữ', 40), link('secondaryHref', 'Nút phụ: đường dẫn'),
      { key: 'countdown', label: 'Hiện đếm ngược tới buổi webinar gần nhất', kind: 'boolean' },
      { key: 'layout', label: 'Bố cục', kind: 'select', options: [{ value: 'split', label: 'Chữ trái · ảnh phải' }, { value: 'center', label: 'Căn giữa · ảnh dưới' }, { value: 'portrait', label: 'Chữ trái · chân dung diễn giả (ảnh chính)' }] }],
    defaults: { badge: 'Webinar miễn phí', kicker: 'DANAVA WEBINAR SERIES', title: 'Tiêu đề chiến dịch', accent: 'Dòng nhấn', subtitle: '', lead: 'Một câu hỏi chạm đúng vấn đề của khách hàng.', image: '', image2: '', facts: [{ text: '45 phút' }, { text: 'Trực tuyến' }],
      primaryLabel: 'Đăng ký miễn phí', primaryHref: '#dang-ky', secondaryLabel: 'Khám phá nội dung', secondaryHref: '#noi-dung', countdown: true, layout: 'split' }
  },
  {
    type: 'audience', group: 'chien-dich', label: 'Đối tượng tham gia', desc: 'Thẻ ảnh cho từng nhóm khách hàng: ảnh, tiêu đề, mô tả.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400),
      { key: 'items', label: 'Nhóm khách hàng', kind: 'list', maxItems: 8, fields: [image('image', 'Ảnh'), text('title', 'Tiêu đề', 80), area('text', 'Mô tả', 240)] }],
    defaults: { kicker: 'Dành cho ai', title: 'Chương trình dành cho', lead: '', items: [{ image: '', title: 'Nhóm khách hàng', text: 'Mô tả ngắn.' }] }
  },
  {
    type: 'pains', group: 'chien-dich', label: 'Nỗi đau khách hàng', desc: 'Thẻ navy kiểu trang Digital Marketing: icon cam, tiêu đề, mô tả, liên kết, minh hoạ (ảnh 3D hoặc icon lớn); câu chốt chữ lớn ở cuối.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400),
      { key: 'items', label: 'Vấn đề', kind: 'list', maxItems: 12, fields: [text('title', 'Vấn đề', 100), area('text', 'Giải thích (tuỳ chọn)', 240),
        { key: 'icon', label: 'Icon', kind: 'select', options: PAIN_ICON_OPTIONS }, image('image', 'Minh hoạ (ảnh 3D, tuỳ chọn)'),
        text('linkLabel', 'Liên kết: chữ (tuỳ chọn)', 40), link('linkHref', 'Liên kết: đường dẫn')] }, area('message', 'Câu chốt', 300)],
    defaults: { kicker: 'Vấn đề', title: 'Bạn đang gặp những vấn đề này?', lead: '', items: [{ title: 'Vấn đề 1', text: '', icon: '', image: '', linkLabel: '', linkHref: '' }], message: '' }
  },
  {
    type: 'beforeAfter', group: 'chien-dich', label: 'Trước & sau', desc: 'So sánh hai cột: trước khi thay đổi và sau khi thay đổi.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400), text('beforeTitle', 'Cột trước: tiêu đề', 60), lines('before', 'Cột trước: các ý', 8, 120),
      text('afterTitle', 'Cột sau: tiêu đề', 60), lines('after', 'Cột sau: các ý', 8, 120)],
    defaults: { kicker: 'Sự thay đổi', title: 'Trước và sau', lead: '', beforeTitle: 'Trước', before: [{ text: 'Ý 1' }], afterTitle: 'Sau', after: [{ text: 'Ý 1' }] }
  },
  {
    type: 'showcase', group: 'chien-dich', label: 'Giới thiệu sản phẩm (ảnh thật)', desc: 'Lưới bento ảnh chụp màn hình thật: mỗi ô một nhóm tính năng.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400),
      { key: 'items', label: 'Nhóm tính năng', kind: 'list', maxItems: 12, fields: [image('image', 'Ảnh chụp màn hình thật'), text('title', 'Tiêu đề', 80), area('text', 'Mô tả', 240)] },
      text('buttonLabel', 'Nút: chữ', 40), link('buttonHref', 'Nút: đường dẫn')],
    defaults: { kicker: 'Giải pháp', title: 'Sản phẩm', lead: '', items: [{ image: '', title: 'Tính năng', text: 'Mô tả ngắn.' }], buttonLabel: '', buttonHref: '' }
  },
  {
    type: 'agenda', group: 'webinar', label: 'Nội dung chương trình', desc: 'Các khối nội dung đánh số lớn, mỗi khối có thời lượng.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400),
      { key: 'items', label: 'Phần', kind: 'list', maxItems: 8, fields: [text('time', 'Thời lượng (vd. 10 phút)', 24), text('title', 'Tiêu đề', 120), area('text', 'Mô tả', 300)] }, text('total', 'Tổng thời lượng', 40)],
    defaults: { kicker: 'Nội dung', title: 'Chương trình', lead: '', items: [{ time: '10 phút', title: 'Phần 1', text: '' }], total: '' }
  },
  {
    type: 'speakers', group: 'webinar', label: 'Diễn giả', desc: 'Thẻ diễn giả: ảnh thật, họ tên, chức danh, đơn vị, tiểu sử, liên kết.',
    fields: [kicker(), text('title', 'Tiêu đề', 160),
      { key: 'items', label: 'Diễn giả', kind: 'list', maxItems: 4, fields: [image('image', 'Ảnh thật'), text('name', 'Họ tên', 80), text('role', 'Chức danh', 100), text('company', 'Đơn vị', 100),
        area('bio', 'Tiểu sử / thành tựu (mỗi dòng một ý)', 800), link('link', 'Liên kết (mạng xã hội, hồ sơ)'), { key: 'video', label: 'Video giới thiệu (YouTube)', kind: 'video' }] }],
    defaults: { kicker: 'Diễn giả', title: 'Người chia sẻ', items: [{ image: '', name: 'Họ tên', role: 'Chức danh', company: '', bio: '', link: '', video: '' }] }
  },
  {
    type: 'benefits', group: 'chien-dich', label: 'Quyền lợi', desc: 'Lưới quyền lợi khi tham gia.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400), { key: 'items', label: 'Quyền lợi', kind: 'list', maxItems: 9, fields: [text('title', 'Quyền lợi', 100), area('text', 'Mô tả (tuỳ chọn)', 240)] }],
    defaults: { kicker: 'Quyền lợi', title: 'Bạn nhận được gì', lead: '', items: [{ title: 'Quyền lợi 1', text: '' }] }
  },
  {
    type: 'gift', group: 'chien-dich', label: 'Quà tặng', desc: 'Dải nổi bật nền tối: quà tặng, ảnh, các nhãn nổi và nút.',
    fields: [text('badge', 'Nhãn', 60), text('title', 'Tiêu đề lớn', 120), area('lead', 'Mô tả', 400), image('image', 'Ảnh'), lines('items', 'Nhãn nổi trên ảnh', 6, 60),
      text('buttonLabel', 'Nút: chữ', 40), link('buttonHref', 'Nút: đường dẫn')],
    defaults: { badge: 'Quà tặng', title: 'Quà tặng cho người tham gia', lead: '', image: '', items: [], buttonLabel: 'Đăng ký ngay', buttonHref: '#dang-ky' }
  },
  {
    type: 'journey', group: 'chien-dich', label: 'Hành trình', desc: 'Các bước nối tiếp nhau (chỉ để truyền thông, không có số liệu nội bộ).',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400), { key: 'items', label: 'Bước', kind: 'list', maxItems: 8, fields: [text('title', 'Bước', 60), area('text', 'Mô tả', 200)] }],
    defaults: { kicker: 'Hành trình', title: 'Các bước', lead: '', items: [{ title: 'Bước 1', text: '' }, { title: 'Bước 2', text: '' }] }
  },
  {
    type: 'logos', group: 'chien-dich', label: 'Khách hàng & đối tác', desc: 'Logo và đơn vị đã triển khai thật. Nguồn "DANAVA Studio" lấy từ danh sách dự án đã xác minh.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400),
      { key: 'source', label: 'Nguồn dữ liệu', kind: 'select', options: [{ value: 'studio', label: 'Đơn vị đang dùng DANAVA Studio (đã xác minh)' }, { value: 'manual', label: 'Tự chọn logo' }] },
      { key: 'items', label: 'Logo (khi tự chọn)', kind: 'list', maxItems: 24, fields: [image('image', 'Logo'), text('name', 'Tên đơn vị', 80), text('text', 'Mô tả ngắn', 160)] },
      text('linkLabel', 'Liên kết cuối: chữ', 60), link('linkHref', 'Liên kết cuối: đường dẫn')],
    defaults: { kicker: 'Khách hàng', title: 'Đơn vị đã đồng hành', lead: '', source: 'studio', items: [], linkLabel: 'Xem dự án đã triển khai', linkHref: '/du-an/' }
  },
  {
    type: 'statement', group: 'chien-dich', label: 'Kêu gọi lớn', desc: 'Chữ cực lớn trên nền tối và nút: dùng làm CTA cuối trang.',
    fields: [kicker(), text('title', 'Tiêu đề', 120), text('accent', 'Dòng nhấn', 120), area('lead', 'Câu dẫn', 400), text('buttonLabel', 'Nút chính: chữ', 40), link('buttonHref', 'Nút chính: đường dẫn'),
      text('secondaryLabel', 'Nút phụ: chữ', 40), link('secondaryHref', 'Nút phụ: đường dẫn')],
    defaults: { kicker: '', title: 'Sẵn sàng bắt đầu?', accent: '', lead: '', buttonLabel: 'Đăng ký ngay', buttonHref: '#dang-ky', secondaryLabel: '', secondaryHref: '' }
  },
  {
    type: 'video', group: 'co-ban', label: 'Video', desc: 'Video YouTube / Vimeo hoặc file MP4 trong thư viện.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), { key: 'url', label: 'Đường dẫn video', kind: 'video', hint: 'https://www.youtube.com/watch?v=… · https://vimeo.com/… · /assets/…/video.mp4' }, image('poster', 'Ảnh bìa (MP4)'), text('caption', 'Chú thích', 200)],
    defaults: { kicker: '', title: '', url: '', poster: '', caption: '' }
  },
  {
    type: 'spacer', group: 'bo-cuc', label: 'Khoảng trống', desc: 'Tạo khoảng cách giữa hai khối.',
    fields: [{ key: 'height', label: 'Chiều cao', kind: 'select', options: [{ value: 's', label: 'Nhỏ (24px)' }, { value: 'm', label: 'Vừa (56px)' }, { value: 'l', label: 'Lớn (96px)' }, { value: 'xl', label: 'Rất lớn (160px)' }] }],
    defaults: { height: 'm' }
  },
  {
    type: 'divider', group: 'bo-cuc', label: 'Đường kẻ', desc: 'Đường phân cách giữa hai khối.',
    fields: [{ key: 'look', label: 'Kiểu', kind: 'select', options: [{ value: 'line', label: 'Đường mảnh' }, { value: 'dots', label: 'Chấm' }, { value: 'accent', label: 'Vạch màu nhấn' }] }],
    defaults: { look: 'line' }
  },
  {
    type: 'schedule', group: 'webinar', scope: 'campaign', label: 'Lịch webinar', desc: 'Các buổi sắp tới của webinar gắn với chiến dịch: ngày, giờ, nền tảng, số suất còn lại (đọc từ database).',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 400), text('cta', 'Chữ nút chọn buổi', 40)],
    defaults: { kicker: 'Lịch webinar', title: 'Chọn buổi phù hợp với bạn', lead: '', cta: 'Chọn buổi này' }
  },
  {
    type: 'register', group: 'webinar', scope: 'campaign', label: 'Form đăng ký webinar', desc: 'Form đăng ký thật: lưu vào Webinar & Workshop, kiểm tra suất, chống trùng, ghi nguồn chiến dịch + UTM, đẩy vào Khách hàng mới.',
    fields: [kicker(), text('title', 'Tiêu đề', 160), area('lead', 'Câu dẫn', 500), lines('points', 'Ý nhấn bên cạnh form', 5, 120), text('buttonLabel', 'Nút gửi: chữ', 40)],
    defaults: { kicker: 'Miễn phí', title: 'Đăng ký tham gia', lead: 'DANAVA liên hệ qua Zalo / điện thoại để xác nhận và gửi link tham gia trước buổi webinar.', points: [], buttonLabel: 'Đăng ký miễn phí' }
  }
];

export const blockDef = (type: string) => BLOCKS.find(b => b.type === type);

/* ------------------------------------------------------------ Cấu hình hiển thị (bám lưới, có giới hạn) */
export type BlockStyle = {
  align?: 'left' | 'center' | 'right';
  /** Cỡ chữ: % so với mặc định */
  size?: number;
  color?: 'default' | 'navy' | 'orange' | 'white' | 'muted';
  /** dark/primary/accent/tint đi theo màu của theme chiến dịch (mặc định là màu DANAVA); image = ảnh nền + lớp phủ */
  bg?: 'none' | 'white' | 'soft' | 'navy' | 'orange' | 'dark' | 'primary' | 'accent' | 'tint' | 'image';
  bgImage?: string;
  /** Độ tối lớp phủ trên ảnh nền (%) */
  overlay?: number;
  width?: 'narrow' | 'normal' | 'wide' | 'full';
  /** Chiều cao tối thiểu (px) */
  minHeight?: number;
  padTop?: number;
  padBottom?: number;
  /** Hiệu ứng khi cuộn tới (tắt khi người xem bật "giảm chuyển động") */
  anim?: 'none' | 'fade' | 'up' | 'left' | 'right' | 'scale';
  animDur?: number;
  animDelay?: number;
  /** Ẩn theo thiết bị */
  hideDesktop?: boolean;
  hideTablet?: boolean;
  hideMobile?: boolean;
  /** Điện thoại: cỡ chữ (%) và khoảng cách riêng */
  mSize?: number;
  mPadTop?: number;
  mPadBottom?: number;
  /** Mã neo (#ma-neo) để nút / menu cuộn tới */
  anchor?: string;
};

export const STYLE_LIMITS = { size: [80, 160], minHeight: [0, 900], padTop: [0, 200], padBottom: [0, 200], overlay: [0, 90], animDur: [200, 1500], animDelay: [0, 1000], mSize: [70, 140], mPadTop: [0, 160], mPadBottom: [0, 160] } as const;
export const STYLE_STEP = { size: 5, minHeight: 20, padTop: 8, padBottom: 8, overlay: 5, animDur: 100, animDelay: 100, mSize: 5, mPadTop: 8, mPadBottom: 8 } as const;
export const STYLE_OPTIONS = {
  align: [{ value: 'left', label: 'Trái' }, { value: 'center', label: 'Giữa' }, { value: 'right', label: 'Phải' }],
  color: [{ value: 'default', label: 'Mặc định' }, { value: 'navy', label: 'Xanh navy' }, { value: 'orange', label: 'Cam' }, { value: 'white', label: 'Trắng' }, { value: 'muted', label: 'Xám nhạt' }],
  bg: [{ value: 'none', label: 'Trong suốt' }, { value: 'white', label: 'Trắng' }, { value: 'soft', label: 'Kem nhạt' }, { value: 'navy', label: 'Navy' }, { value: 'orange', label: 'Cam' },
    { value: 'dark', label: 'Theme: nền tối' }, { value: 'primary', label: 'Theme: màu chính' }, { value: 'accent', label: 'Theme: màu nhấn' }, { value: 'tint', label: 'Theme: nền nhạt' }, { value: 'image', label: 'Ảnh nền' }],
  anim: [{ value: 'none', label: 'Không' }, { value: 'fade', label: 'Hiện dần' }, { value: 'up', label: 'Trượt lên' }, { value: 'left', label: 'Trượt từ trái' }, { value: 'right', label: 'Trượt từ phải' }, { value: 'scale', label: 'Phóng to nhẹ' }],
  width: [{ value: 'narrow', label: 'Hẹp (720px)' }, { value: 'normal', label: 'Vừa (1040px)' }, { value: 'wide', label: 'Rộng (1240px)' }, { value: 'full', label: 'Tràn màn hình' }]
} as const;

export type PageBlock = { id: string; type: BlockType; hidden?: boolean; data: Record<string, unknown>; style?: BlockStyle };

/* ------------------------------------------------------------ Kiểm tra hợp lệ */
const IMAGE_PATH = /^\/assets\/[a-zA-Z0-9/_.-]+\.(webp|png|jpe?g|svg)$/;
const obj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
export const okImage = (v: unknown) => typeof v === 'string' && (v === '' || (IMAGE_PATH.test(v) && !v.includes('..')));
/** Đường dẫn nút: trống, neo trong trang (#…), trang trong website (/…) hoặc https://… */
export const okLink = (v: unknown) => typeof v === 'string' && v.length <= 300
  && (v === '' || /^#[a-z0-9-]{1,60}$/.test(v) || (/^\/[a-z0-9\-/#?=&._%]*$/i.test(v) && !v.startsWith('//')) || /^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(v));

function okField(f: Field, v: unknown): boolean {
  switch (f.kind) {
    case 'text': case 'textarea': return typeof v === 'string' && v.length <= (f.max || 3000);
    case 'image': return okImage(v);
    case 'link': return okLink(v);
    case 'select': return typeof v === 'string' && !!f.options?.some(o => o.value === v);
    case 'product': return typeof v === 'string' && v.length <= 100;
    case 'boolean': return typeof v === 'boolean';
    case 'video': return okVideo(v);
    // Mục danh sách được thiếu trường (trường thêm sau, dữ liệu cũ / mẫu chưa có) — khi hiển thị coi như trống
    case 'list': return Array.isArray(v) && v.length <= (f.maxItems || 20) && v.every(item => obj(item) && (f.fields || []).every(sf => item[sf.key] === undefined || okField(sf, item[sf.key])) && Object.keys(item).every(k => f.fields!.some(sf => sf.key === k)));
  }
}

/** Video: YouTube, Vimeo (https) hoặc file MP4 trong thư viện. Không nhận mã nhúng HTML. */
export const okVideo = (v: unknown) => typeof v === 'string' && v.length <= 300 && (v === ''
  || /^https:\/\/(www\.)?(youtube\.com\/(watch\?v=|embed\/|shorts\/)|youtu\.be\/)[A-Za-z0-9_-]{6,20}([?&][A-Za-z0-9_=&%.-]*)?$/.test(v)
  || /^https:\/\/(www\.|player\.)?vimeo\.com\/(video\/)?\d{5,12}$/.test(v)
  || (/^\/assets\/[a-zA-Z0-9/_.-]+\.mp4$/.test(v) && !v.includes('..')));
/** Đường dẫn nhúng an toàn cho iframe (YouTube không cookie) hoặc file mp4; '' nếu không hợp lệ. */
export function videoEmbed(url: string): { kind: 'iframe' | 'file'; src: string } | null {
  if (!url || !okVideo(url)) return null;
  if (url.endsWith('.mp4')) return { kind: 'file', src: url };
  const yt = url.match(/(?:v=|embed\/|shorts\/|youtu\.be\/)([A-Za-z0-9_-]{6,20})/);
  if (yt) return { kind: 'iframe', src: `https://www.youtube-nocookie.com/embed/${yt[1]}?rel=0` };
  const vm = url.match(/vimeo\.com\/(?:video\/)?(\d{5,12})/);
  return vm ? { kind: 'iframe', src: `https://player.vimeo.com/video/${vm[1]}` } : null;
}

const inRange = (v: unknown, [lo, hi]: readonly [number, number]) => v === undefined || (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi);
const inOptions = (v: unknown, opts: readonly { value: string }[]) => v === undefined || opts.some(o => o.value === v);

export function validStyle(s: unknown): boolean {
  if (s === undefined) return true;
  if (!obj(s)) return false;
  const known = ['align', 'size', 'color', 'bg', 'width', 'minHeight', 'padTop', 'padBottom', 'bgImage', 'overlay', 'anim', 'animDur', 'animDelay', 'hideDesktop', 'hideTablet', 'hideMobile', 'mSize', 'mPadTop', 'mPadBottom', 'anchor'];
  const bool = (v: unknown) => v === undefined || typeof v === 'boolean';
  return Object.keys(s).every(k => known.includes(k))
    && inOptions(s.align, STYLE_OPTIONS.align) && inOptions(s.color, STYLE_OPTIONS.color) && inOptions(s.bg, STYLE_OPTIONS.bg) && inOptions(s.width, STYLE_OPTIONS.width) && inOptions(s.anim, STYLE_OPTIONS.anim)
    && inRange(s.size, STYLE_LIMITS.size) && inRange(s.minHeight, STYLE_LIMITS.minHeight) && inRange(s.padTop, STYLE_LIMITS.padTop) && inRange(s.padBottom, STYLE_LIMITS.padBottom)
    && inRange(s.overlay, STYLE_LIMITS.overlay) && inRange(s.animDur, STYLE_LIMITS.animDur) && inRange(s.animDelay, STYLE_LIMITS.animDelay)
    && inRange(s.mSize, STYLE_LIMITS.mSize) && inRange(s.mPadTop, STYLE_LIMITS.mPadTop) && inRange(s.mPadBottom, STYLE_LIMITS.mPadBottom)
    && bool(s.hideDesktop) && bool(s.hideTablet) && bool(s.hideMobile)
    && (s.bgImage === undefined || okImage(s.bgImage)) && (s.anchor === undefined || (typeof s.anchor === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(s.anchor)));
}

export function validPageBlock(b: unknown): b is PageBlock {
  if (!obj(b) || typeof b.id !== 'string' || !/^[a-z0-9_-]{4,40}$/i.test(b.id) || typeof b.type !== 'string') return false;
  const def = blockDef(b.type);
  if (!def || !obj(b.data) || (b.hidden !== undefined && typeof b.hidden !== 'boolean') || !validStyle(b.style)) return false;
  const data = b.data;
  return def.fields.every(f => okField(f, data[f.key])) && Object.keys(data).every(k => def.fields.some(f => f.key === k));
}

/** Khối mới với dữ liệu mặc định và ID ổn định. */
export function newBlock(type: BlockType): PageBlock {
  const def = blockDef(type)!;
  return { id: 'b' + globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 11), type, data: structuredClone(def.defaults) };
}

/** Mẫu landing page: bộ khối dựng sẵn để bắt đầu nhanh (sửa tự do sau khi tạo). */
export const LANDING_TEMPLATES: { id: string; label: string; desc: string; types: BlockType[] }[] = [
  { id: 'trong', label: 'Trang trống', desc: 'Chỉ có khối mở đầu.', types: ['hero'] },
  { id: 'san-pham', label: 'Giới thiệu sản phẩm', desc: 'Mở đầu, lợi ích, thẻ sản phẩm, bảng giá, câu hỏi, đăng ký.', types: ['hero', 'features', 'product', 'pricing', 'faq', 'form'] },
  { id: 'su-kien', label: 'Sự kiện / chương trình', desc: 'Mở đầu, giới thiệu, ảnh + chữ, bộ ảnh, kêu gọi, đăng ký.', types: ['hero', 'text', 'imageText', 'gallery', 'cta', 'form'] },
  { id: 'thu-khach', label: 'Thu thập khách hàng', desc: 'Mở đầu, lợi ích, đăng ký.', types: ['hero', 'features', 'form'] }
];

export const blocksFromTemplate = (id: string): PageBlock[] => (LANDING_TEMPLATES.find(t => t.id === id) || LANDING_TEMPLATES[0]).types.map(newBlock);

/** Nhân bản khối: dữ liệu giống hệt, ID mới. */
export const cloneBlock = (b: PageBlock): PageBlock => ({ ...structuredClone(b), id: newBlock(b.type).id });
