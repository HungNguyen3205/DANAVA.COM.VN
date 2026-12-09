/**
 * DANAVA Web Builder — mô tả bộ khối, bộ nhận diện và dữ liệu website.
 * Dùng chung cho máy chủ (làm sạch dữ liệu trước khi lưu) và trình duyệt (bảng thuộc tính sinh từ mô tả).
 * Nội dung website chỉ là dữ liệu có cấu trúc: không có HTML, CSS hay JavaScript tùy ý.
 */

export type FieldType = 'text' | 'textarea' | 'image' | 'link' | 'select' | 'toggle' | 'list' | 'video';
export type Field = {
  key: string;
  label: string;
  type: FieldType;
  max?: number;
  help?: string;
  options?: { value: string; label: string }[];
  /** list: các trường của mỗi mục */
  fields?: Field[];
  maxItems?: number;
  /** list: trường dùng làm nhãn của mục */
  itemLabel?: string;
};

export type BlockType =
  | 'header' | 'hero' | 'about' | 'services' | 'benefits' | 'gallery' | 'video' | 'pricing'
  | 'team' | 'partners' | 'faq' | 'text' | 'form' | 'cta' | 'footer';

export type BlockStyle = { bg: 'light' | 'soft' | 'brand' | 'dark'; align: 'left' | 'center'; space: 's' | 'm' | 'l'; anchor: string };
export type Props = Record<string, unknown>;
export type Block = { id: string; type: BlockType; variant: string; hidden?: boolean; style: BlockStyle; props: Props };
export type PageSeo = { title: string; description: string; image: string };
export type Page = { id: string; path: string; title: string; seo: PageSeo; blocks: Block[] };
export type Theme = {
  brand: string;
  logo: string;
  logoAlt: string;
  primary: string;
  accent: string;
  font: 'sans' | 'serif' | 'system';
  radius: 'soft' | 'pill' | 'square';
};
export type Contact = { phone: string; email: string; zalo: string; address: string };
export type SiteDoc = { theme: Theme; contact: Contact; pages: Page[] };
export type SiteKind = 'landing' | 'multi';

export const LIMITS = {
  pages: 12,
  blocksPerPage: 40,
  docBytes: 400_000
};

/** Hạn mức phần mềm theo không gian làm việc: cấu hình có kiểm soát, không có mức "không giới hạn". */
export const WORKSPACE_QUOTA = {
  sites: 30,
  storageBytes: 300 * 1024 * 1024,
  imageBytes: 6 * 1024 * 1024
};

const t = (key: string, label: string, max = 120, help?: string): Field => ({ key, label, type: 'text', max, help });
const ta = (key: string, label: string, max = 600, help?: string): Field => ({ key, label, type: 'textarea', max, help });
const img = (key: string, label = 'Ảnh'): Field => ({ key, label, type: 'image' });
const lnk = (key: string, label = 'Liên kết'): Field => ({ key, label, type: 'link', max: 300, help: 'Trang trong website (vd /lien-he/), mục trên trang (#dang-ky), số điện thoại (tel:…) hoặc địa chỉ web đầy đủ.' });
const alt = (key = 'imageAlt'): Field => t(key, 'Mô tả ảnh (alt)', 160, 'Mô tả ngắn cho người dùng trình đọc màn hình và công cụ tìm kiếm.');

export type BlockDef = {
  type: BlockType;
  label: string;
  desc: string;
  group: 'Đầu & cuối trang' | 'Giới thiệu' | 'Nội dung' | 'Chuyển đổi';
  variants: { value: string; label: string }[];
  fields: Field[];
  defaults: () => Props;
  style?: Partial<BlockStyle>;
};

export const BLOCKS: Record<BlockType, BlockDef> = {
  header: {
    type: 'header', label: 'Đầu trang & menu', desc: 'Logo, menu và nút liên hệ', group: 'Đầu & cuối trang',
    variants: [{ value: 'light', label: 'Nền sáng' }, { value: 'brand', label: 'Nền màu thương hiệu' }],
    fields: [
      { key: 'links', label: 'Mục menu', type: 'list', maxItems: 6, itemLabel: 'label', fields: [t('label', 'Chữ hiển thị', 40), lnk('href')] },
      t('ctaLabel', 'Chữ trên nút', 40), lnk('ctaHref')
    ],
    defaults: () => ({ links: [{ label: 'Dịch vụ', href: '#dich-vu' }, { label: 'Bảng giá', href: '#bang-gia' }, { label: 'Liên hệ', href: '#lien-he' }], ctaLabel: 'Đăng ký tư vấn', ctaHref: '#lien-he' }),
    style: { space: 's' }
  },
  hero: {
    type: 'hero', label: 'Banner chính', desc: 'Tiêu đề lớn, câu dẫn và nút hành động', group: 'Giới thiệu',
    variants: [{ value: 'split', label: 'Chữ và ảnh hai cột' }, { value: 'center', label: 'Căn giữa' }, { value: 'cover', label: 'Ảnh nền toàn khung' }],
    fields: [t('eyebrow', 'Dòng chữ nhỏ', 60), t('title', 'Tiêu đề', 120), ta('subtitle', 'Câu dẫn', 300), img('image'), alt(), t('ctaLabel', 'Nút chính', 40), lnk('ctaHref', 'Liên kết nút chính'), t('cta2Label', 'Nút phụ', 40), lnk('cta2Href', 'Liên kết nút phụ')],
    defaults: () => ({ eyebrow: 'Chào mừng bạn', title: 'Tiêu đề giới thiệu ngắn gọn về thương hiệu', subtitle: 'Một câu mô tả giá trị chính bạn mang lại cho khách hàng.', image: '', imageAlt: '', ctaLabel: 'Đăng ký ngay', ctaHref: '#lien-he', cta2Label: 'Xem dịch vụ', cta2Href: '#dich-vu' }),
    style: { space: 'l' }
  },
  about: {
    type: 'about', label: 'Giới thiệu', desc: 'Câu chuyện thương hiệu kèm ảnh', group: 'Giới thiệu',
    variants: [{ value: 'image-left', label: 'Ảnh bên trái' }, { value: 'image-right', label: 'Ảnh bên phải' }],
    fields: [t('eyebrow', 'Dòng chữ nhỏ', 60), t('title', 'Tiêu đề', 120), ta('text', 'Nội dung', 1200), img('image'), alt(),
      { key: 'points', label: 'Điểm nổi bật', type: 'list', maxItems: 6, itemLabel: 'text', fields: [t('text', 'Nội dung', 120)] }],
    defaults: () => ({ eyebrow: 'Về chúng tôi', title: 'Câu chuyện của thương hiệu', text: 'Giới thiệu ngắn về hành trình, giá trị và cách bạn phục vụ khách hàng.', image: '', imageAlt: '', points: [{ text: 'Điểm nổi bật thứ nhất' }, { text: 'Điểm nổi bật thứ hai' }] })
  },
  services: {
    type: 'services', label: 'Dịch vụ', desc: 'Danh sách dịch vụ hoặc sản phẩm', group: 'Nội dung',
    variants: [{ value: 'cards', label: 'Thẻ có ảnh' }, { value: 'list', label: 'Danh sách gọn' }],
    fields: [t('eyebrow', 'Dòng chữ nhỏ', 60), t('title', 'Tiêu đề', 120), ta('subtitle', 'Câu dẫn', 300),
      { key: 'items', label: 'Dịch vụ', type: 'list', maxItems: 9, itemLabel: 'title', fields: [t('title', 'Tên dịch vụ', 80), ta('text', 'Mô tả', 300), t('price', 'Giá (tùy chọn)', 40), img('image'), alt()] }],
    defaults: () => ({ eyebrow: 'Dịch vụ', title: 'Dịch vụ của chúng tôi', subtitle: '', items: [1, 2, 3].map(n => ({ title: `Dịch vụ ${n}`, text: 'Mô tả ngắn về lợi ích của dịch vụ.', price: '', image: '', imageAlt: '' })) }),
    style: { anchor: 'dich-vu' }
  },
  benefits: {
    type: 'benefits', label: 'Lợi ích', desc: 'Lý do khách hàng chọn bạn', group: 'Nội dung',
    variants: [{ value: 'grid', label: 'Lưới' }, { value: 'numbered', label: 'Đánh số' }],
    fields: [t('eyebrow', 'Dòng chữ nhỏ', 60), t('title', 'Tiêu đề', 120),
      { key: 'items', label: 'Lợi ích', type: 'list', maxItems: 8, itemLabel: 'title', fields: [t('title', 'Tiêu đề', 80), ta('text', 'Mô tả', 240)] }],
    defaults: () => ({ eyebrow: 'Vì sao chọn chúng tôi', title: 'Lợi ích dành cho bạn', items: [1, 2, 3].map(n => ({ title: `Lợi ích ${n}`, text: 'Mô tả ngắn gọn, cụ thể.' })) })
  },
  gallery: {
    type: 'gallery', label: 'Hình ảnh', desc: 'Bộ ảnh không gian, sản phẩm', group: 'Nội dung',
    variants: [{ value: 'grid', label: 'Lưới đều' }, { value: 'mosaic', label: 'Ảnh lớn nhỏ xen kẽ' }],
    fields: [t('title', 'Tiêu đề', 120), { key: 'images', label: 'Ảnh', type: 'list', maxItems: 12, itemLabel: 'alt', fields: [img('image'), alt('alt'), t('caption', 'Chú thích', 120)] }],
    defaults: () => ({ title: 'Hình ảnh', images: [1, 2, 3, 4].map(() => ({ image: '', alt: '', caption: '' })) })
  },
  video: {
    type: 'video', label: 'Video', desc: 'Video YouTube nhúng', group: 'Nội dung',
    variants: [{ value: 'wide', label: 'Toàn khung' }, { value: 'side', label: 'Video kèm chữ' }],
    fields: [t('title', 'Tiêu đề', 120), ta('text', 'Mô tả', 400), { key: 'url', label: 'Đường dẫn YouTube', type: 'video', max: 200, help: 'Dán link YouTube, ví dụ https://www.youtube.com/watch?v=…' }],
    defaults: () => ({ title: 'Video giới thiệu', text: '', url: '' })
  },
  pricing: {
    type: 'pricing', label: 'Bảng giá', desc: 'Gói dịch vụ và mức giá', group: 'Chuyển đổi',
    variants: [{ value: 'cards', label: 'Thẻ giá' }],
    fields: [t('eyebrow', 'Dòng chữ nhỏ', 60), t('title', 'Tiêu đề', 120), ta('subtitle', 'Câu dẫn', 300),
      { key: 'plans', label: 'Gói', type: 'list', maxItems: 4, itemLabel: 'name', fields: [t('name', 'Tên gói', 60), t('price', 'Giá', 40), t('period', 'Đơn vị (vd /tháng)', 30), ta('features', 'Quyền lợi (mỗi dòng một ý)', 800), { key: 'featured', label: 'Làm nổi bật gói này', type: 'toggle' }, t('ctaLabel', 'Chữ trên nút', 40), lnk('ctaHref')] },
      ta('note', 'Ghi chú dưới bảng giá', 300)],
    defaults: () => ({ eyebrow: 'Bảng giá', title: 'Chọn gói phù hợp', subtitle: '', plans: [{ name: 'Cơ bản', price: 'Liên hệ', period: '', features: 'Quyền lợi 1\nQuyền lợi 2', featured: false, ctaLabel: 'Đăng ký', ctaHref: '#lien-he' }, { name: 'Phổ biến', price: 'Liên hệ', period: '', features: 'Quyền lợi 1\nQuyền lợi 2\nQuyền lợi 3', featured: true, ctaLabel: 'Đăng ký', ctaHref: '#lien-he' }], note: '' }),
    style: { anchor: 'bang-gia', bg: 'soft' }
  },
  team: {
    type: 'team', label: 'Đội ngũ', desc: 'Giới thiệu thành viên', group: 'Giới thiệu',
    variants: [{ value: 'grid', label: 'Lưới ảnh' }],
    fields: [t('title', 'Tiêu đề', 120), ta('subtitle', 'Câu dẫn', 300), { key: 'people', label: 'Thành viên', type: 'list', maxItems: 8, itemLabel: 'name', fields: [t('name', 'Họ tên', 80), t('role', 'Vai trò', 80), img('image'), alt()] }],
    defaults: () => ({ title: 'Đội ngũ', subtitle: '', people: [1, 2, 3].map(n => ({ name: `Thành viên ${n}`, role: 'Vai trò', image: '', imageAlt: '' })) })
  },
  partners: {
    type: 'partners', label: 'Đối tác', desc: 'Logo đối tác, khách hàng', group: 'Giới thiệu',
    variants: [{ value: 'row', label: 'Một hàng logo' }],
    fields: [t('title', 'Tiêu đề', 120), { key: 'logos', label: 'Logo', type: 'list', maxItems: 12, itemLabel: 'alt', fields: [img('image', 'Logo'), alt('alt'), lnk('href')] }],
    defaults: () => ({ title: 'Đối tác đồng hành', logos: [] })
  },
  faq: {
    type: 'faq', label: 'Câu hỏi thường gặp', desc: 'Hỏi đáp dạng mở rộng', group: 'Chuyển đổi',
    variants: [{ value: 'accordion', label: 'Mở rộng từng câu' }],
    fields: [t('title', 'Tiêu đề', 120), { key: 'items', label: 'Câu hỏi', type: 'list', maxItems: 12, itemLabel: 'q', fields: [t('q', 'Câu hỏi', 200), ta('a', 'Trả lời', 800)] }],
    defaults: () => ({ title: 'Câu hỏi thường gặp', items: [{ q: 'Câu hỏi thứ nhất?', a: 'Câu trả lời ngắn gọn.' }, { q: 'Câu hỏi thứ hai?', a: 'Câu trả lời ngắn gọn.' }] })
  },
  text: {
    type: 'text', label: 'Đoạn nội dung', desc: 'Tiêu đề và đoạn văn', group: 'Nội dung',
    variants: [{ value: 'narrow', label: 'Khung đọc hẹp' }],
    fields: [t('title', 'Tiêu đề', 160), ta('text', 'Nội dung (xuống dòng để tách đoạn)', 4000)],
    defaults: () => ({ title: 'Tiêu đề đoạn nội dung', text: 'Nội dung chi tiết.' })
  },
  form: {
    type: 'form', label: 'Form liên hệ', desc: 'Khách để lại thông tin, lưu vào Khách liên hệ', group: 'Chuyển đổi',
    variants: [{ value: 'split', label: 'Chữ và form hai cột' }, { value: 'center', label: 'Form căn giữa' }],
    fields: [t('title', 'Tiêu đề', 120), ta('subtitle', 'Câu dẫn', 300), { key: 'askEmail', label: 'Hỏi email', type: 'toggle' }, { key: 'askMessage', label: 'Hỏi nội dung cần tư vấn', type: 'toggle' },
      t('buttonLabel', 'Chữ trên nút gửi', 40), ta('successText', 'Lời cảm ơn sau khi gửi', 240)],
    defaults: () => ({ title: 'Đăng ký tư vấn', subtitle: 'Để lại thông tin, chúng tôi sẽ liên hệ lại.', askEmail: false, askMessage: true, buttonLabel: 'Gửi thông tin', successText: 'Cảm ơn bạn! Chúng tôi đã nhận thông tin và sẽ liên hệ lại sớm.' }),
    style: { anchor: 'lien-he', bg: 'soft' }
  },
  cta: {
    type: 'cta', label: 'Kêu gọi hành động', desc: 'Dải nhấn mạnh kèm nút', group: 'Chuyển đổi',
    variants: [{ value: 'band', label: 'Dải ngang' }, { value: 'card', label: 'Thẻ nổi' }],
    fields: [t('title', 'Tiêu đề', 120), ta('text', 'Mô tả', 300), t('ctaLabel', 'Nút chính', 40), lnk('ctaHref', 'Liên kết nút chính'), t('cta2Label', 'Nút phụ', 40), lnk('cta2Href', 'Liên kết nút phụ')],
    defaults: () => ({ title: 'Sẵn sàng bắt đầu?', text: 'Liên hệ để được tư vấn miễn phí.', ctaLabel: 'Liên hệ ngay', ctaHref: '#lien-he', cta2Label: '', cta2Href: '' }),
    style: { bg: 'brand', align: 'center' }
  },
  footer: {
    type: 'footer', label: 'Chân trang', desc: 'Thông tin liên hệ và bản quyền', group: 'Đầu & cuối trang',
    variants: [{ value: 'dark', label: 'Nền tối' }, { value: 'light', label: 'Nền sáng' }],
    fields: [ta('about', 'Giới thiệu ngắn', 300), { key: 'links', label: 'Liên kết', type: 'list', maxItems: 8, itemLabel: 'label', fields: [t('label', 'Chữ hiển thị', 40), lnk('href')] }, t('copyright', 'Dòng bản quyền', 120)],
    defaults: () => ({ about: '', links: [], copyright: '' }),
    style: { space: 's' }
  }
};

export const BLOCK_TYPES = Object.keys(BLOCKS) as BlockType[];
export const BLOCK_GROUPS = ['Đầu & cuối trang', 'Giới thiệu', 'Nội dung', 'Chuyển đổi'] as const;

export const THEME_FONTS: { value: Theme['font']; label: string; css: string }[] = [
  { value: 'sans', label: 'Be Vietnam Pro — hiện đại', css: "var(--font-bvp), 'Be Vietnam Pro', system-ui, sans-serif" },
  { value: 'serif', label: 'Có chân — sang trọng', css: "Georgia, 'Times New Roman', 'Noto Serif', serif" },
  { value: 'system', label: 'Chữ hệ thống — gọn nhẹ', css: "system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif" }
];
export const THEME_RADII: { value: Theme['radius']; label: string }[] = [
  { value: 'soft', label: 'Bo góc mềm' }, { value: 'pill', label: 'Bo tròn' }, { value: 'square', label: 'Góc vuông' }
];
export const SWATCHES = ['#2b4294', '#0f766e', '#7c3aed', '#be185d', '#b45309', '#1f2937', '#0369a1', '#4d7c0f'];

export const DEFAULT_STYLE: BlockStyle = { bg: 'light', align: 'left', space: 'm', anchor: '' };

/* ---------- Tiện ích ---------- */

export const newId = () => {
  const a = new Uint8Array(8);
  globalThis.crypto.getRandomValues(a);
  return Array.from(a, b => (b % 36).toString(36)).join('');
};

export function makeBlock(type: BlockType, variant?: string, props?: Props, style?: Partial<BlockStyle>): Block {
  const def = BLOCKS[type];
  return { id: newId(), type, variant: variant || def.variants[0].value, style: { ...DEFAULT_STYLE, ...def.style, ...style }, props: { ...def.defaults(), ...props } };
}

/** Sao chép sâu và đổi toàn bộ mã khối/trang: bản sao không dùng chung dữ liệu với nguồn. */
export function cloneDoc(doc: SiteDoc): SiteDoc {
  const c = structuredClone(doc);
  for (const p of c.pages) { p.id = newId(); for (const b of p.blocks) b.id = newId(); }
  return c;
}

export function cloneBlock(b: Block): Block {
  return { ...structuredClone(b), id: newId() };
}

/** Lấy mã video YouTube từ đường dẫn; '' nếu không hợp lệ. */
export function youtubeId(url: string) {
  const m = String(url || '').trim().match(/^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})(?:[?&#].*)?$/);
  return m ? m[1] : '';
}

/** Đường dẫn trang: '' là trang chủ. */
export const PAGE_PATH = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SITE_SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function slugify(s: string, max = 40) {
  return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, max).replace(/-+$/g, '');
}

/** Liên kết được phép: trong website, neo, tel/mailto, http(s). Không chấp nhận javascript:, data: … */
export function safeHref(v: unknown): string {
  const s = String(v ?? '').trim().slice(0, 300);
  if (!s) return '';
  if (/^#[A-Za-z0-9_-]{0,60}$/.test(s)) return s;
  if (/^\/(?!\/)[A-Za-z0-9\-._~/%#?=&]*$/.test(s)) return s;
  if (/^tel:\+?[0-9 .()-]{3,20}$/.test(s)) return s.replace(/\s+/g, '');
  if (/^mailto:[^\s<>"']{3,200}$/.test(s)) return s;
  if (/^https?:\/\/[^\s<>"']+$/i.test(s)) { try { const u = new URL(s); return u.protocol === 'http:' || u.protocol === 'https:' ? u.href : ''; } catch { return ''; } }
  return '';
}

export const isHex = (v: unknown) => typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v);

/** Ảnh tĩnh có sẵn trong website (public/assets) — không gồm kho ảnh tải lên của DANAVA. */
export const STATIC_IMAGE = /^\/assets\/(?!uploads\/|bw\/)[A-Za-z0-9/_.-]+\.(?:webp|png|jpe?g|svg)$/;
/** Ảnh trong thư viện của một không gian làm việc */
export const WS_IMAGE = /^\/assets\/bw\/(ws_[a-z0-9]{6,24})\/([a-f0-9-]{36}\.webp)$/;

/* ---------- Làm sạch dữ liệu (máy chủ gọi trước khi lưu) ---------- */

export type CleanCtx = { workspaceId: string };

const clean = (v: unknown, max: number, multiline = false) => {
  let s = typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  // Bỏ ký tự điều khiển (giữ xuống dòng cho ô nhiều dòng)
  s = s.replace(multiline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g, '');
  return s.normalize('NFC').slice(0, max);
};

export function cleanImage(v: unknown, ctx: CleanCtx): string {
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (STATIC_IMAGE.test(s) && !s.includes('..')) return s;
  const m = s.match(WS_IMAGE);
  // Chỉ dùng được ảnh thuộc chính không gian làm việc của website
  return m && m[1] === ctx.workspaceId ? s : '';
}

function cleanField(f: Field, v: unknown, ctx: CleanCtx): unknown {
  switch (f.type) {
    case 'text': return clean(v, f.max || 120);
    case 'textarea': return clean(v, f.max || 600, true);
    case 'link': return safeHref(v);
    case 'image': return cleanImage(v, ctx);
    case 'video': { const s = clean(v, 200).trim(); return youtubeId(s) ? s : ''; }
    case 'toggle': return v === true;
    case 'select': { const s = String(v ?? ''); return f.options?.some(o => o.value === s) ? s : f.options?.[0]?.value || ''; }
    case 'list': {
      const arr = Array.isArray(v) ? v.slice(0, f.maxItems || 10) : [];
      return arr.map(item => cleanProps(f.fields || [], item, ctx));
    }
  }
}

function cleanProps(fields: Field[], v: unknown, ctx: CleanCtx): Props {
  const src = v && typeof v === 'object' && !Array.isArray(v) ? (v as Props) : {};
  const out: Props = {};
  for (const f of fields) out[f.key] = cleanField(f, src[f.key], ctx);
  return out;
}

const pick = <T extends string>(v: unknown, list: readonly T[], d: T): T => (list.includes(v as T) ? (v as T) : d);
const ID = /^[a-z0-9]{6,16}$/;

export function cleanBlock(v: unknown, ctx: CleanCtx): Block | null {
  if (!v || typeof v !== 'object') return null;
  const b = v as Partial<Block>;
  const def = b.type && BLOCKS[b.type as BlockType];
  if (!def) return null;
  const st = (b.style || {}) as Partial<BlockStyle>;
  const anchor = slugify(String(st.anchor || ''), 40);
  return {
    id: typeof b.id === 'string' && ID.test(b.id) ? b.id : newId(),
    type: def.type,
    variant: pick(b.variant, def.variants.map(x => x.value), def.variants[0].value),
    ...(b.hidden === true ? { hidden: true } : {}),
    style: {
      bg: pick(st.bg, ['light', 'soft', 'brand', 'dark'] as const, 'light'),
      align: pick(st.align, ['left', 'center'] as const, 'left'),
      space: pick(st.space, ['s', 'm', 'l'] as const, 'm'),
      anchor
    },
    props: cleanProps(def.fields, b.props, ctx)
  };
}

export class DocError extends Error {}

export function cleanDoc(v: unknown, ctx: CleanCtx, kind: SiteKind = 'multi'): SiteDoc {
  if (!v || typeof v !== 'object') throw new DocError('Dữ liệu website không hợp lệ.');
  const d = v as Partial<SiteDoc>;
  const th = (d.theme || {}) as Partial<Theme>;
  const theme: Theme = {
    brand: clean(th.brand, 80) || 'Thương hiệu',
    logo: cleanImage(th.logo, ctx),
    logoAlt: clean(th.logoAlt, 160),
    primary: isHex(th.primary) ? th.primary!.toLowerCase() : '#2b4294',
    accent: isHex(th.accent) ? th.accent!.toLowerCase() : '#f2850e',
    font: pick(th.font, ['sans', 'serif', 'system'] as const, 'sans'),
    radius: pick(th.radius, ['soft', 'pill', 'square'] as const, 'soft')
  };
  const c = (d.contact || {}) as Partial<Contact>;
  const contact: Contact = {
    phone: clean(c.phone, 30).replace(/[^0-9+ .()-]/g, ''),
    email: /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(String(c.email || '').trim()) ? clean(c.email, 200).trim() : '',
    zalo: clean(c.zalo, 30).replace(/[^0-9+]/g, ''),
    address: clean(c.address, 300)
  };
  const rawPages = Array.isArray(d.pages) ? d.pages : [];
  if (!rawPages.length) throw new DocError('Website cần ít nhất một trang.');
  const max = kind === 'landing' ? 1 : LIMITS.pages;
  const seen = new Set<string>();
  const pages: Page[] = [];
  for (const [i, raw] of rawPages.slice(0, max).entries()) {
    const p = (raw || {}) as Partial<Page>;
    let path = i === 0 ? '' : slugify(String(p.path || ''), 60);
    if (i > 0 && (!path || seen.has(path))) path = `trang-${i + 1}`;
    while (i > 0 && seen.has(path)) path += '-x';
    seen.add(path);
    const seo = (p.seo || {}) as Partial<PageSeo>;
    const blocks = (Array.isArray(p.blocks) ? p.blocks : []).slice(0, LIMITS.blocksPerPage).map(b => cleanBlock(b, ctx)).filter((b): b is Block => !!b);
    pages.push({
      id: typeof p.id === 'string' && ID.test(p.id) ? p.id : newId(),
      path,
      title: clean(p.title, 80) || (i === 0 ? 'Trang chủ' : `Trang ${i + 1}`),
      seo: { title: clean(seo.title, 70), description: clean(seo.description, 170), image: cleanImage(seo.image, ctx) },
      blocks
    });
  }
  const doc = { theme, contact, pages };
  if (JSON.stringify(doc).length > LIMITS.docBytes) throw new DocError('Website quá lớn. Hãy bớt khối hoặc nội dung.');
  return doc;
}

/* ---------- Kiểm tra trước khi xuất bản (không dùng AI) ---------- */

/** Độ tương phản WCAG giữa hai màu hex */
export function contrast(a: string, b: string) {
  const lum = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const ch = [n >> 16, (n >> 8) & 255, n & 255].map(v => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
    return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
  };
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export type Issue = { level: 'warn' | 'info'; text: string; pageId?: string; blockId?: string };

export function checkDoc(doc: SiteDoc): Issue[] {
  const out: Issue[] = [];
  if (contrast('#ffffff', doc.theme.primary) < 4.5) out.push({ level: 'warn', text: 'Màu chủ đạo hơi sáng: chữ trắng trên nút và dải màu sẽ khó đọc. Nên chọn màu đậm hơn.' });
  if (doc.theme.logo && !doc.theme.logoAlt) out.push({ level: 'info', text: 'Logo chưa có mô tả ảnh (alt).' });
  const anchors = new Set(doc.pages.flatMap(p => p.blocks.map(b => b.style.anchor)).filter(Boolean));
  const paths = new Set(doc.pages.map(p => p.path));
  for (const p of doc.pages) {
    if (!p.seo.description) out.push({ level: 'info', text: `Trang “${p.title}” chưa có mô tả chia sẻ (SEO).`, pageId: p.id });
    for (const b of p.blocks) {
      if (b.hidden) continue;
      const label = BLOCKS[b.type].label;
      const walk = (fields: Field[], props: Props) => {
        for (const f of fields) {
          const v = props[f.key];
          if (f.type === 'list' && Array.isArray(v)) v.forEach(item => walk(f.fields || [], item as Props));
          if (f.type === 'image' && v) {
            const altKey = fields.find(x => x.key === 'imageAlt' || x.key === 'alt');
            if (altKey && !props[altKey.key]) out.push({ level: 'info', text: `Khối “${label}” có ảnh chưa có mô tả (alt).`, pageId: p.id, blockId: b.id });
          }
          if (f.type === 'link') {
            const labelKey = f.key.replace(/Href$/, 'Label');
            const hasLabel = labelKey !== f.key ? !!props[labelKey] : 'label' in props ? !!props.label : false;
            const href = String(v || '');
            if (hasLabel && !href) out.push({ level: 'warn', text: `Khối “${label}” có nút/liên kết chưa gắn đường dẫn.`, pageId: p.id, blockId: b.id });
            if (href.startsWith('#') && href.length > 1 && !anchors.has(href.slice(1))) out.push({ level: 'warn', text: `Khối “${label}” trỏ tới mục ${href} nhưng chưa có khối nào mang mã neo này.`, pageId: p.id, blockId: b.id });
            const m = href.match(/^\/([a-z0-9-]*)\/?$/);
            if (m && !paths.has(m[1])) out.push({ level: 'warn', text: `Khối “${label}” trỏ tới trang /${m[1]}/ chưa tồn tại.`, pageId: p.id, blockId: b.id });
          }
        }
      };
      walk(BLOCKS[b.type].fields, b.props);
    }
  }
  // Gộp cảnh báo trùng
  const seen = new Set<string>();
  return out.filter(i => { const k = i.text + i.pageId; if (seen.has(k)) return false; seen.add(k); return true; });
}
