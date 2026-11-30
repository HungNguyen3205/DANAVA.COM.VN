/**
 * Hồ sơ năng lực của từng thành viên (trang /doi-ngu/<mã>/): một danh sách KHUNG xếp trên lưới 12 cột.
 * Mỗi khung lấy từ một trong 7 MẪU (TEMPLATES; khung HTML cho phép nhập file .html/.css có sẵn), tự chọn độ rộng (chia khung), căn lề, nền và số cột.
 * Dùng chung cho trình duyệt (trình soạn trong admin) và máy chủ (kiểm tra trước khi lưu) — không import gì của Node.
 */
import type { Person } from './content';
import { okImage, okLink } from './page-blocks.ts';
import { validCrop } from './image-crop.ts';
import { ABOUT_DANAVA } from './about-danava.ts';
import { CONTACT } from './company.ts';
import { getStaffDetail } from './staff.ts';
import { teamSeedFor } from './team-seed.ts';

export type BlockType = 'hero' | 'text' | 'stats' | 'skills' | 'cards' | 'contact' | 'html';
/** Độ rộng khung trên lưới 12 cột: toàn bộ · 2/3 · 1/2 · 1/3 */
export type Span = 'full' | 'wide' | 'half' | 'third';
export type Align = 'left' | 'center' | 'right';
export type Tone = 'white' | 'soft' | 'navy' | 'orange' | 'gradient';

/** crop: vùng cắt ảnh "x,y,zoom" (lib/image-crop.ts); '' = mặc định. */
export type ProfileItem = { title: string; text: string; image: string; crop: string; link: string; tag: string };
export type ProfileBlock = {
  id: string; type: BlockType; hidden: boolean;
  span: Span; align: Align; tone: Tone; cols: number;
  kicker: string; heading: string; sub: string; body: string; image: string; crop: string;
  phone: string; zalo: string; email: string; link: string; linkLabel: string; qr: boolean;
  /** Khung HTML: mã HTML (kèm <style>) hiển thị trong khung cô lập (iframe sandbox, không chạy script) */
  html: string;
  items: ProfileItem[];
};
/**
 * layout: 'card' = danh thiếp gọn (mặc định — thông tin lấy từ Đội ngũ + website riêng nếu có);
 *         'blocks' = trang nhiều khung tự thiết kế.
 */
export type StaffPage = { blocks: ProfileBlock[]; layout?: 'card' | 'blocks'; website?: string };

/* ------------------------------------------------------------------ Mẫu khung */
type FieldKey = 'kicker' | 'heading' | 'sub' | 'body' | 'image' | 'phone' | 'zalo' | 'email' | 'link' | 'linkLabel';
type ItemKey = keyof ProfileItem;
export type Template = {
  type: BlockType; label: string; hint: string; icon: string;
  fields: { key: FieldKey; label: string; multiline?: boolean; placeholder?: string }[];
  items?: { label: string; add: string; max: number; fields: { key: ItemKey; label: string; multiline?: boolean; placeholder?: string }[] };
  qr?: boolean;
  /** Có chia cột cho các mục bên trong không */
  cols?: boolean;
  make: () => Partial<ProfileBlock>;
};

export const TEMPLATES: Template[] = [
  {
    type: 'hero', label: 'Ảnh bìa & giới thiệu', icon: 'user', hint: 'Ảnh chân dung, họ tên, chức danh, lời giới thiệu và nút gọi/Zalo. Căn trái = ảnh bên trái, căn phải = ảnh bên phải, căn giữa = ảnh ở trên.',
    fields: [
      { key: 'image', label: 'Ảnh chân dung' }, { key: 'heading', label: 'Họ tên' }, { key: 'kicker', label: 'Chức danh' },
      { key: 'sub', label: 'Câu giới thiệu ngắn (slogan)', placeholder: 'vd. Đồng hành chuyển đổi số cho phòng tập' },
      { key: 'body', label: 'Giới thiệu', multiline: true }, { key: 'phone', label: 'Số điện thoại' }, { key: 'zalo', label: 'Zalo (số điện thoại)' }
    ],
    items: { label: 'Điểm nổi bật', add: 'Thêm điểm nổi bật', max: 6, fields: [{ key: 'title', label: 'Nội dung', placeholder: 'vd. 5+ năm kinh nghiệm' }] },
    make: () => ({ span: 'full', align: 'left', tone: 'gradient' })
  },
  {
    type: 'text', label: 'Đoạn văn & ảnh', icon: 'text', hint: 'Câu chuyện, cam kết, cách làm việc hoặc lời nhắn tới khách hàng. Có thể kèm một ảnh.',
    fields: [{ key: 'kicker', label: 'Nhãn nhỏ' }, { key: 'heading', label: 'Tiêu đề' }, { key: 'body', label: 'Nội dung', multiline: true }, { key: 'image', label: 'Ảnh (không bắt buộc)' }],
    make: () => ({ kicker: 'CÂU CHUYỆN', heading: 'Vì sao tôi chọn DANAVA', body: 'Viết vài câu về hành trình, cách bạn làm việc và điều bạn cam kết với khách hàng.' })
  },
  {
    type: 'stats', label: 'Số liệu nổi bật', icon: 'chart', hint: 'Những con số tạo niềm tin: năm kinh nghiệm, số khách hàng, dự án đã làm…', cols: true,
    fields: [{ key: 'kicker', label: 'Nhãn nhỏ' }, { key: 'heading', label: 'Tiêu đề' }],
    items: { label: 'Con số', add: 'Thêm con số', max: 8, fields: [{ key: 'title', label: 'Con số', placeholder: 'vd. 120+' }, { key: 'text', label: 'Ý nghĩa', placeholder: 'vd. Khách hàng đã tư vấn' }] },
    make: () => ({ cols: 3, align: 'center', kicker: 'CON SỐ', heading: 'Kết quả đã đạt được', items: [item({ title: '00+', text: 'Khách hàng đã tư vấn' }), item({ title: '00+', text: 'Dự án đã tham gia' }), item({ title: '00', text: 'Năm kinh nghiệm' })] })
  },
  {
    type: 'skills', label: 'Chuyên môn & kỹ năng', icon: 'star', hint: 'Mỗi nhóm một thẻ; kỹ năng cách nhau bằng dấu phẩy hoặc xuống dòng.', cols: true,
    fields: [{ key: 'kicker', label: 'Nhãn nhỏ' }, { key: 'heading', label: 'Tiêu đề' }],
    items: { label: 'Nhóm kỹ năng', add: 'Thêm nhóm', max: 8, fields: [{ key: 'title', label: 'Tên nhóm' }, { key: 'text', label: 'Kỹ năng', multiline: true, placeholder: 'Tư vấn giải pháp, Đàm phán, Chăm sóc khách hàng' }] },
    make: () => ({ cols: 2, kicker: 'CHUYÊN MÔN', heading: 'Tôi có thể giúp gì cho bạn', items: [item({ title: 'Tư vấn', text: 'Khảo sát nhu cầu, Đề xuất giải pháp' }), item({ title: 'Triển khai', text: 'Đào tạo sử dụng, Hỗ trợ sau bán' })] })
  },
  {
    type: 'cards', label: 'Dự án & giải pháp', icon: 'grid', hint: 'Thẻ có ảnh: dự án đã làm, giải pháp bạn tư vấn, giải thưởng, chứng chỉ…', cols: true,
    fields: [{ key: 'kicker', label: 'Nhãn nhỏ' }, { key: 'heading', label: 'Tiêu đề' }],
    items: { label: 'Thẻ', add: 'Thêm thẻ', max: 12, fields: [
      { key: 'image', label: 'Ảnh' }, { key: 'tag', label: 'Nhãn', placeholder: 'vd. Dự án tiêu biểu' }, { key: 'title', label: 'Tên' },
      { key: 'text', label: 'Mô tả', multiline: true }, { key: 'link', label: 'Đường dẫn (không bắt buộc)', placeholder: '/du-an/… hoặc https://…' }
    ] },
    make: () => ({ cols: 3, kicker: 'DỰ ÁN', heading: 'Dự án tiêu biểu', items: [item({ title: 'Tên dự án', text: 'Bạn đã làm gì và kết quả ra sao.' })] })
  },
  {
    type: 'contact', label: 'Liên hệ & mã QR', icon: 'phone', hint: 'Nút gọi, Zalo, email, đặt lịch và mã QR dẫn tới hồ sơ này — in ra hoặc đưa khách quét.', qr: true,
    fields: [
      { key: 'kicker', label: 'Nhãn nhỏ' }, { key: 'heading', label: 'Tiêu đề' }, { key: 'body', label: 'Lời mời', multiline: true },
      { key: 'phone', label: 'Số điện thoại' }, { key: 'zalo', label: 'Zalo (số điện thoại)' }, { key: 'email', label: 'Email' },
      { key: 'link', label: 'Nút chính: đường dẫn' }, { key: 'linkLabel', label: 'Nút chính: chữ trên nút' }
    ],
    make: () => ({ tone: 'navy', align: 'center', qr: true, kicker: 'LIÊN HỆ', heading: 'Trao đổi cùng tôi', body: 'Để lại lời nhắn hoặc gọi trực tiếp, tôi phản hồi trong giờ làm việc.' })
  },
  {
    type: 'html', label: 'Nhập HTML/CSS', icon: 'code', hint: 'Dán mã hoặc nhập file .html (và .css) đã thiết kế sẵn. Hiển thị trong khung riêng: giữ nguyên giao diện của file, không chạy JavaScript, không có biểu mẫu.',
    fields: [{ key: 'kicker', label: 'Nhãn nhỏ (không bắt buộc)' }, { key: 'heading', label: 'Tiêu đề (không bắt buộc)' }],
    make: () => ({ tone: 'white', html: `<div class="box">
  <h2>Khung HTML của tôi</h2>
  <p>Dán mã HTML hoặc bấm “Nhập file .html”.</p>
</div>
<style>
  .box { padding: 24px; border-radius: 16px; background: #eef2fa; color: #13244f; }
</style>` })
  }
];
export const HTML_MAX = 60000;
export const templateOf = (t: BlockType) => TEMPLATES.find(x => x.type === t)!;

export const SPANS: { id: Span; label: string }[] = [{ id: 'full', label: 'Toàn bộ' }, { id: 'wide', label: '2/3' }, { id: 'half', label: '1/2' }, { id: 'third', label: '1/3' }];
export const ALIGNS: { id: Align; label: string }[] = [{ id: 'left', label: 'Trái' }, { id: 'center', label: 'Giữa' }, { id: 'right', label: 'Phải' }];
export const TONES: { id: Tone; label: string }[] = [
  { id: 'white', label: 'Trắng' }, { id: 'soft', label: 'Xanh nhạt' }, { id: 'navy', label: 'Navy' }, { id: 'orange', label: 'Cam' }, { id: 'gradient', label: 'Chuyển sắc' }
];

/* ------------------------------------------------------------------ Tạo khung */
export function item(v: Partial<ProfileItem> = {}): ProfileItem {
  return { title: '', text: '', image: '', crop: '', link: '', tag: '', ...v };
}
const rid = () => 'b' + Math.random().toString(36).slice(2, 10);

export function newBlock(type: BlockType, v: Partial<ProfileBlock> = {}): ProfileBlock {
  return {
    id: rid(), type, hidden: false, span: 'full', align: 'left', tone: 'white', cols: 3,
    kicker: '', heading: '', sub: '', body: '', image: '', crop: '', phone: '', zalo: '', email: '', link: '', linkLabel: '', qr: false, html: '', items: [],
    ...templateOf(type).make(), ...v
  };
}

/** Hồ sơ gợi ý khi thành viên chưa soạn: lấy họ tên, ảnh, tiểu sử, chuyên môn có sẵn và số liệu thật của DANAVA. */
export function defaultPage(person: Person, photo: string): StaffPage {
  // Ảnh bìa dùng luôn vùng cắt đã chọn cho ảnh thành viên (Hồ sơ thương hiệu → Đội ngũ)
  const d = getStaffDetail(person);
  const seed = teamSeedFor(person.id);
  // Liên hệ riêng của thành viên (Admin → Đội ngũ), không thì hotline/email công ty
  const phone = person.phone || CONTACT.phone, email = person.email || CONTACT.email;
  const callName = person.name.replace(/^(dr|mr|ms|mrs)\.?\s+/i, '').trim().split(/\s+/).slice(-1)[0];
  return {
    blocks: [
      newBlock('hero', {
        image: photo, crop: person.crop || '', heading: person.name, kicker: person.role, sub: 'DANAVA Solutions · Giải pháp số cho doanh nghiệp Wellness',
        body: seed?.bio || d.bio, phone, zalo: phone,
        items: [item({ title: d.departmentName }), item({ title: 'Đà Nẵng · Toàn quốc' })]
      }),
      newBlock('stats', {
        kicker: 'HỆ SINH THÁI DANAVA', heading: 'Đồng hành cùng cộng đồng Wellness', cols: 4,
        items: ABOUT_DANAVA.stats.map(s => item({ title: s.value.toLocaleString('vi-VN') + '+', text: s.label }))
      }),
      newBlock('skills', {
        span: 'half', kicker: 'CHUYÊN MÔN', heading: 'Thế mạnh của tôi', cols: 1,
        items: [item({ title: d.departmentName, text: (seed?.skills || d.expertise).join(', ') })]
      }),
      newBlock('text', {
        span: 'half', tone: 'soft', kicker: 'CAM KẾT', heading: 'Làm việc cùng tôi',
        body: 'Lắng nghe đúng nhu cầu, đề xuất giải pháp phù hợp ngân sách và đồng hành tới khi doanh nghiệp vận hành hiệu quả.'
      }),
      newBlock('cards', {
        kicker: 'GIẢI PHÁP', heading: 'Giải pháp tôi tư vấn', cols: 3,
        items: [
          item({ tag: 'Phần mềm', title: 'DANAVA Studio', text: 'Quản lý hội viên, lớp học, check-in và gia hạn cho Gym, Yoga, Pilates, Spa.', link: '/giai-phap/danava-studio/', image: '/assets/presentation/studio-dashboard.webp' }),
          item({ tag: 'Website', title: 'Website & Landing Page', text: 'Website thương hiệu chuẩn SEO, nhận yêu cầu tư vấn từ khách hàng.', link: '/giai-phap/thiet-ke-website/', image: '/assets/portfolio/vinhomes/desktop-hero.webp' }),
          item({ tag: 'Marketing', title: 'Marketing & Truyền thông', text: 'Chiến lược nội dung, vận hành kênh, quảng cáo và đo lường hiệu quả.', link: '/giai-phap/digital-marketing/', image: '/assets/profile/set-stage.webp' })
        ]
      }),
      newBlock('contact', {
        heading: `Trao đổi cùng ${callName}`, phone, zalo: phone, email,
        link: `/lien-he/?ref=${person.id}`, linkLabel: 'Đặt lịch tư vấn'
      })
    ]
  };
}

/* ------------------------------------------------------------------ Kiểm tra */
const TYPES: BlockType[] = ['hero', 'text', 'stats', 'skills', 'cards', 'contact', 'html'];
const str = (v: unknown, max: number) => typeof v === 'string' && v.length <= max;
const phone = (v: unknown) => typeof v === 'string' && /^[0-9+ .()-]{0,20}$/.test(v);
const email = (v: unknown) => typeof v === 'string' && (v === '' || (/^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,}$/i.test(v)));

/** Lỗi đầu tiên (tiếng Việt) hoặc null khi hợp lệ. */
export function staffPageError(v: unknown): string | null {
  if (!v || typeof v !== 'object' || !Array.isArray((v as StaffPage).blocks)) return 'Dữ liệu hồ sơ không hợp lệ.';
  const pg = v as StaffPage, blocks = pg.blocks;
  if (pg.layout !== undefined && pg.layout !== 'card' && pg.layout !== 'blocks') return 'Mẫu hồ sơ không hợp lệ.';
  if (pg.website !== undefined && (typeof pg.website !== 'string' || (pg.website !== '' && !/^https:\/\/[a-z0-9.-]+\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(pg.website)) || pg.website.length > 300)) return 'Website riêng phải bắt đầu bằng https://';
  if (blocks.length > 40) return 'Tối đa 40 khung trong một hồ sơ.';
  const ids = new Set<string>();
  for (const [i, b] of blocks.entries()) {
    const at = `Khung ${i + 1}`;
    if (!b || typeof b !== 'object') return `${at}: không hợp lệ.`;
    if (!str(b.id, 40) || !b.id || ids.has(b.id)) return `${at}: mã khung trùng hoặc trống.`;
    ids.add(b.id);
    if (!TYPES.includes(b.type)) return `${at}: loại khung không có.`;
    if (typeof b.hidden !== 'boolean' || typeof b.qr !== 'boolean') return `${at}: không hợp lệ.`;
    if (!SPANS.some(x => x.id === b.span) || !ALIGNS.some(x => x.id === b.align) || !TONES.some(x => x.id === b.tone)) return `${at}: bố cục không hợp lệ.`;
    if (!Number.isInteger(b.cols) || b.cols < 1 || b.cols > 4) return `${at}: số cột từ 1 đến 4.`;
    for (const k of ['kicker', 'heading', 'sub', 'linkLabel'] as const) if (!str(b[k], 200)) return `${at}: chữ quá dài (tối đa 200 ký tự).`;
    if (!str(b.body, 3000)) return `${at}: nội dung tối đa 3000 ký tự.`;
    if (!str(b.html, HTML_MAX)) return `${at}: mã HTML tối đa ${HTML_MAX.toLocaleString('vi-VN')} ký tự.`;
    if (!okImage(b.image)) return `${at}: ảnh phải chọn từ Thư viện ảnh.`;
    if (!validCrop(b.crop)) return `${at}: vùng cắt ảnh không hợp lệ.`;
    if (!phone(b.phone) || !phone(b.zalo)) return `${at}: số điện thoại chỉ gồm chữ số.`;
    if (!email(b.email)) return `${at}: email không hợp lệ.`;
    if (!okLink(b.link)) return `${at}: đường dẫn phải bắt đầu bằng / hoặc https://`;
    if (!Array.isArray(b.items) || b.items.length > 12) return `${at}: tối đa 12 mục.`;
    for (const [j, x] of b.items.entries()) {
      const it = `${at}, mục ${j + 1}`;
      if (!x || typeof x !== 'object' || !str(x.title, 200) || !str(x.text, 1000) || !str(x.tag, 80)) return `${it}: chữ quá dài.`;
      if (!okImage(x.image)) return `${it}: ảnh phải chọn từ Thư viện ảnh.`;
      if (!validCrop(x.crop)) return `${it}: vùng cắt ảnh không hợp lệ.`;
      if (!okLink(x.link)) return `${it}: đường dẫn phải bắt đầu bằng / hoặc https://`;
    }
  }
  return null;
}

/** Chỉ giữ đúng các trường đã biết (bỏ trường lạ trước khi lưu). */
export function cleanPage(p: StaffPage): StaffPage {
  return {
    // Hồ sơ lưu trước khi có mẫu danh thiếp (không có layout) là trang nhiều khung
    layout: p.layout === 'card' ? 'card' : 'blocks', website: p.website || '',
    blocks: p.blocks.map(b => ({
      id: b.id, type: b.type, hidden: b.hidden, span: b.span, align: b.align, tone: b.tone, cols: b.cols,
      kicker: b.kicker, heading: b.heading, sub: b.sub, body: b.body, image: b.image, crop: b.crop || '', phone: b.phone, zalo: b.zalo, email: b.email,
      link: b.link, linkLabel: b.linkLabel, qr: b.qr, html: b.type === 'html' ? b.html : '',
      items: b.items.map(x => ({ title: x.title, text: x.text, image: x.image, crop: x.crop || '', link: x.link, tag: x.tag }))
    }))
  };
}

/** Kỹ năng trong một ô: tách theo dấu phẩy / xuống dòng. */
export const splitSkills = (s: string) => s.split(/[,\n]/).map(x => x.trim()).filter(Boolean);
/** Số điện thoại → dạng gọi được (tel:) và Zalo (zalo.me). */
export const telOf = (s: string) => s.replace(/[^0-9+]/g, '');
