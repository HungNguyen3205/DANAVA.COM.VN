/**
 * Kho mẫu DANAVA Web Builder: 5 hướng ngành + trang trắng.
 * Nội dung trong mẫu là chữ minh họa để thay bằng thông tin thật; không chứa số liệu, đánh giá hay khách hàng thật.
 * Mẫu là dữ liệu gốc chỉ đọc: tạo website luôn sao chép sâu (cloneDoc) nên sửa website không đổi mẫu.
 */
import { makeBlock, newId, type Block, type Page, type SiteDoc, type SiteKind, type Theme } from './schema.ts';

export type Template = {
  id: string;
  name: string;
  industry: string;
  desc: string;
  features: string[];
  theme: Partial<Theme>;
  home: (kind: SiteKind) => Block[];
  pages: () => Omit<Page, 'id'>[];
};

const page = (path: string, title: string, description: string, blocks: Block[]): Omit<Page, 'id'> => ({ path, title, seo: { title: '', description, image: '' }, blocks });
const NAV_MULTI = [{ label: 'Giới thiệu', href: '/gioi-thieu/' }, { label: 'Dịch vụ', href: '/dich-vu/' }, { label: 'Liên hệ', href: '/lien-he/' }];
const header = (kind: SiteKind, landing: { label: string; href: string }[], cta: string, variant = 'light') =>
  makeBlock('header', variant, { links: kind === 'multi' ? NAV_MULTI : landing, ctaLabel: cta, ctaHref: kind === 'multi' ? '/lien-he/' : '#lien-he' });
const footer = (about: string) => makeBlock('footer', 'dark', { about, links: [], copyright: '' });
const form = (title: string, subtitle: string, button: string, anchor = 'lien-he') =>
  makeBlock('form', 'split', { title, subtitle, askEmail: false, askMessage: true, buttonLabel: button, successText: 'Cảm ơn bạn! Chúng tôi đã nhận thông tin và sẽ liên hệ lại trong giờ làm việc.' }, { anchor, bg: 'soft' });

export const TEMPLATES: Template[] = [
  {
    id: 'yoga',
    name: 'Mẫu Yoga',
    industry: 'Gym · Yoga · Pilates',
    desc: 'Studio yoga, pilates, phòng tập nhỏ: lớp học, lịch tập, gói hội viên và đăng ký học thử.',
    features: ['Lớp học và huấn luyện viên', 'Gói hội viên', 'Form đăng ký học thử'],
    theme: { primary: '#3f6b5a', accent: '#d9822b', font: 'sans', radius: 'pill' },
    home: kind => [
      header(kind, [{ label: 'Lớp học', href: '#lop-hoc' }, { label: 'Gói tập', href: '#bang-gia' }, { label: 'Hỏi đáp', href: '#hoi-dap' }], 'Học thử'),
      makeBlock('hero', 'split', { eyebrow: 'Yoga · Pilates · Thiền', title: 'Tập luyện nhẹ nhàng, cơ thể khỏe hơn mỗi ngày', subtitle: 'Lớp nhỏ, huấn luyện viên theo sát từng học viên. Phù hợp người mới bắt đầu và người muốn nâng cao.', ctaLabel: 'Đăng ký học thử', ctaHref: '#lien-he', cta2Label: 'Xem lớp học', cta2Href: '#lop-hoc' }),
      makeBlock('benefits', 'grid', { eyebrow: 'Vì sao chọn studio', title: 'Không gian để bạn chậm lại và tập đúng', items: [
        { title: 'Lớp nhỏ', text: 'Số học viên mỗi lớp được giới hạn để huấn luyện viên chỉnh tư thế cho từng người.' },
        { title: 'Lịch linh hoạt', text: 'Nhiều khung giờ sáng, trưa, tối trong tuần.' },
        { title: 'Lộ trình rõ ràng', text: 'Bắt đầu từ nền tảng, tăng dần theo thể lực của bạn.' }] }),
      makeBlock('services', 'cards', { eyebrow: 'Lớp học', title: 'Chọn lớp phù hợp với bạn', items: [
        { title: 'Hatha Yoga', text: 'Nền tảng hơi thở và tư thế, phù hợp người mới.', price: '', image: '', imageAlt: '' },
        { title: 'Pilates Mat', text: 'Tăng sức mạnh cơ trung tâm và sự ổn định.', price: '', image: '', imageAlt: '' },
        { title: 'Thiền & giãn cơ', text: 'Thư giãn sâu cuối ngày, cải thiện giấc ngủ.', price: '', image: '', imageAlt: '' }] }, { anchor: 'lop-hoc' }),
      makeBlock('pricing', 'cards', { eyebrow: 'Gói tập', title: 'Gói hội viên', subtitle: 'Giá trong mẫu là chữ minh họa — cập nhật theo bảng giá của studio.', plans: [
        { name: 'Theo buổi', price: 'Liên hệ', period: '', features: 'Tham gia 1 lớp bất kỳ\nPhù hợp tập thử', featured: false, ctaLabel: 'Đăng ký', ctaHref: '#lien-he' },
        { name: 'Gói tháng', price: 'Liên hệ', period: '/tháng', features: 'Tham gia các lớp trong khung giờ đã chọn\nTư vấn lộ trình', featured: true, ctaLabel: 'Đăng ký', ctaHref: '#lien-he' },
        { name: 'Gói quý', price: 'Liên hệ', period: '/3 tháng', features: 'Như gói tháng\nBảo lưu theo quy định', featured: false, ctaLabel: 'Đăng ký', ctaHref: '#lien-he' }], note: '' }),
      makeBlock('faq', 'accordion', { title: 'Câu hỏi thường gặp', items: [
        { q: 'Người mới chưa tập bao giờ có theo được không?', a: 'Có. Lớp nền tảng hướng dẫn từ hơi thở và tư thế cơ bản.' },
        { q: 'Cần mang theo gì khi đến tập?', a: 'Trang phục thoải mái và bình nước. Thảm tập có sẵn tại studio.' }] }, { anchor: 'hoi-dap' }),
      form('Đăng ký học thử', 'Để lại thông tin, studio sẽ gọi lại để xếp lịch phù hợp.', 'Đăng ký học thử'),
      footer('Studio yoga và pilates — tập luyện nhẹ nhàng, bền vững.')
    ],
    pages: () => [
      page('gioi-thieu', 'Giới thiệu', 'Câu chuyện và đội ngũ huấn luyện viên của studio.', [
        makeBlock('about', 'image-left', { eyebrow: 'Về studio', title: 'Nơi tập luyện dành cho mọi người', text: 'Giới thiệu câu chuyện thành lập, triết lý tập luyện và không gian của studio.', points: [{ text: 'Huấn luyện viên có chứng chỉ' }, { text: 'Không gian yên tĩnh, thoáng' }] }),
        makeBlock('team', 'grid', { title: 'Huấn luyện viên', subtitle: '', people: [{ name: 'Huấn luyện viên 1', role: 'Hatha Yoga', image: '', imageAlt: '' }, { name: 'Huấn luyện viên 2', role: 'Pilates', image: '', imageAlt: '' }, { name: 'Huấn luyện viên 3', role: 'Thiền', image: '', imageAlt: '' }] }),
        makeBlock('cta', 'band', { title: 'Bắt đầu buổi tập đầu tiên', text: 'Đăng ký học thử để được tư vấn lớp phù hợp.', ctaLabel: 'Đăng ký học thử', ctaHref: '/lien-he/' })
      ]),
      page('dich-vu', 'Lớp học & gói tập', 'Các lớp học và gói hội viên.', [
        makeBlock('services', 'list', { eyebrow: 'Lớp học', title: 'Lịch và lớp học', subtitle: 'Cập nhật lịch lớp theo tuần.', items: [{ title: 'Hatha Yoga', text: 'Thứ 2, 4, 6', price: '', image: '', imageAlt: '' }, { title: 'Pilates Mat', text: 'Thứ 3, 5, 7', price: '', image: '', imageAlt: '' }] }),
        makeBlock('gallery', 'mosaic', { title: 'Không gian studio', images: [1, 2, 3, 4].map(() => ({ image: '', alt: '', caption: '' })) })
      ]),
      page('lien-he', 'Liên hệ', 'Đăng ký học thử và thông tin liên hệ.', [form('Liên hệ studio', 'Để lại thông tin, chúng tôi sẽ gọi lại.', 'Gửi thông tin', 'dang-ky')])
    ]
  },
  {
    id: 'spa',
    name: 'Mẫu Spa',
    industry: 'Spa · Làm đẹp',
    desc: 'Spa, thẩm mỹ, chăm sóc da: liệu trình, không gian, bảng giá và đặt lịch tư vấn.',
    features: ['Liệu trình kèm ảnh', 'Thư viện không gian', 'Form đặt lịch tư vấn'],
    theme: { primary: '#8a4b5c', accent: '#c08a3e', font: 'serif', radius: 'soft' },
    home: kind => [
      header(kind, [{ label: 'Liệu trình', href: '#dich-vu' }, { label: 'Không gian', href: '#khong-gian' }, { label: 'Bảng giá', href: '#bang-gia' }], 'Đặt lịch'),
      makeBlock('hero', 'cover', { eyebrow: 'Spa & chăm sóc da', title: 'Thư giãn trọn vẹn, làn da được chăm sóc đúng cách', subtitle: 'Liệu trình được tư vấn theo tình trạng da, thực hiện bởi kỹ thuật viên của spa.', ctaLabel: 'Đặt lịch tư vấn', ctaHref: '#lien-he', cta2Label: 'Xem liệu trình', cta2Href: '#dich-vu' }),
      makeBlock('services', 'cards', { eyebrow: 'Liệu trình', title: 'Liệu trình nổi bật', items: [
        { title: 'Chăm sóc da cơ bản', text: 'Làm sạch sâu, cấp ẩm, phục hồi.', price: '', image: '', imageAlt: '' },
        { title: 'Massage thư giãn', text: 'Giảm căng thẳng, thư giãn cơ.', price: '', image: '', imageAlt: '' },
        { title: 'Gội đầu dưỡng sinh', text: 'Thư giãn vùng đầu, cổ, vai gáy.', price: '', image: '', imageAlt: '' }] }),
      makeBlock('gallery', 'mosaic', { title: 'Không gian spa', images: [1, 2, 3, 4, 5].map(() => ({ image: '', alt: '', caption: '' })) }, { anchor: 'khong-gian' }),
      makeBlock('pricing', 'cards', { eyebrow: 'Bảng giá', title: 'Bảng giá tham khảo', subtitle: 'Giá trong mẫu là chữ minh họa — cập nhật theo bảng giá của spa.', plans: [
        { name: 'Liệu trình lẻ', price: 'Liên hệ', period: '', features: 'Tư vấn tình trạng da\nThực hiện 1 buổi', featured: false, ctaLabel: 'Đặt lịch', ctaHref: '#lien-he' },
        { name: 'Liệu trình gói', price: 'Liên hệ', period: '', features: 'Nhiều buổi theo phác đồ\nTheo dõi kết quả', featured: true, ctaLabel: 'Đặt lịch', ctaHref: '#lien-he' }], note: '' }),
      form('Đặt lịch tư vấn', 'Chọn thời gian thuận tiện, spa sẽ gọi lại xác nhận.', 'Gửi yêu cầu đặt lịch'),
      footer('Spa chăm sóc da và thư giãn.')
    ],
    pages: () => [
      page('gioi-thieu', 'Giới thiệu', 'Câu chuyện và đội ngũ kỹ thuật viên.', [
        makeBlock('about', 'image-right', { eyebrow: 'Về spa', title: 'Chăm sóc bằng sự tận tâm', text: 'Giới thiệu spa, quy trình chăm sóc và cam kết về vệ sinh, an toàn.', points: [] }),
        makeBlock('team', 'grid', { title: 'Kỹ thuật viên', subtitle: '', people: [] })
      ]),
      page('dich-vu', 'Liệu trình', 'Danh sách liệu trình chăm sóc.', [makeBlock('services', 'list', { eyebrow: 'Liệu trình', title: 'Tất cả liệu trình', subtitle: '', items: [{ title: 'Liệu trình 1', text: 'Mô tả', price: '', image: '', imageAlt: '' }] })]),
      page('lien-he', 'Liên hệ', 'Đặt lịch và thông tin liên hệ.', [form('Liên hệ spa', 'Để lại thông tin, chúng tôi sẽ gọi lại.', 'Gửi thông tin', 'dat-lich')])
    ]
  },
  {
    id: 'tour',
    name: 'Mẫu Tour miền Trung',
    industry: 'Du lịch',
    desc: 'Công ty lữ hành, tour trải nghiệm: hành trình, điểm đến, video và nhận tư vấn tour.',
    features: ['Hành trình nổi bật', 'Video điểm đến', 'Form nhận tư vấn tour'],
    theme: { primary: '#0b5d8a', accent: '#f2850e', font: 'sans', radius: 'soft' },
    home: kind => [
      header(kind, [{ label: 'Hành trình', href: '#hanh-trinh' }, { label: 'Điểm đến', href: '#diem-den' }, { label: 'Hỏi đáp', href: '#hoi-dap' }], 'Nhận tư vấn', 'brand'),
      makeBlock('hero', 'cover', { eyebrow: 'Đà Nẵng · Hội An · Huế', title: 'Hành trình miền Trung theo cách của bạn', subtitle: 'Tour nhóm nhỏ và tour riêng, lịch trình điều chỉnh theo nhu cầu của đoàn.', ctaLabel: 'Nhận tư vấn tour', ctaHref: '#lien-he', cta2Label: 'Xem hành trình', cta2Href: '#hanh-trinh' }),
      makeBlock('services', 'cards', { eyebrow: 'Hành trình', title: 'Hành trình gợi ý', subtitle: 'Lịch trình và giá được tư vấn theo số khách và thời gian.', items: [
        { title: 'Đà Nẵng – Hội An', text: 'Phố cổ, làng nghề, ẩm thực địa phương.', price: '', image: '', imageAlt: '' },
        { title: 'Cố đô Huế', text: 'Đại Nội, lăng tẩm, sông Hương.', price: '', image: '', imageAlt: '' },
        { title: 'Đèo Hải Vân', text: 'Cung đường ven biển và núi.', price: '', image: '', imageAlt: '' }] }, { anchor: 'hanh-trinh' }),
      makeBlock('video', 'side', { title: 'Khám phá điểm đến', text: 'Thêm video giới thiệu hành trình hoặc điểm đến của bạn.', url: '' }, { anchor: 'diem-den' }),
      makeBlock('benefits', 'numbered', { eyebrow: 'Quy trình', title: 'Đặt tour trong 3 bước', items: [
        { title: 'Gửi nhu cầu', text: 'Số khách, thời gian, điểm đến mong muốn.' },
        { title: 'Nhận lịch trình', text: 'Tư vấn viên gửi lịch trình và báo giá.' },
        { title: 'Xác nhận & khởi hành', text: 'Chốt dịch vụ và chuẩn bị chuyến đi.' }] }),
      makeBlock('faq', 'accordion', { title: 'Câu hỏi thường gặp', items: [{ q: 'Có nhận tour riêng cho gia đình không?', a: 'Có. Lịch trình được thiết kế theo nhu cầu của đoàn.' }] }, { anchor: 'hoi-dap' }),
      form('Nhận tư vấn tour', 'Cho chúng tôi biết số khách và thời gian dự kiến.', 'Gửi yêu cầu'),
      footer('Tour trải nghiệm miền Trung.')
    ],
    pages: () => [
      page('gioi-thieu', 'Giới thiệu', 'Về đơn vị lữ hành.', [makeBlock('about', 'image-left', { eyebrow: 'Về chúng tôi', title: 'Người bạn đồng hành ở miền Trung', text: 'Giới thiệu đơn vị, giấy phép kinh doanh lữ hành và cách bạn phục vụ khách.', points: [] })]),
      page('dich-vu', 'Tour', 'Danh sách tour.', [makeBlock('services', 'list', { eyebrow: 'Tour', title: 'Tất cả tour', subtitle: '', items: [{ title: 'Tour 1', text: 'Mô tả', price: '', image: '', imageAlt: '' }] })]),
      page('lien-he', 'Liên hệ', 'Nhận tư vấn tour.', [form('Liên hệ', 'Để lại thông tin, chúng tôi sẽ gọi lại.', 'Gửi thông tin', 'tu-van')])
    ]
  },
  {
    id: 'edu',
    name: 'Mẫu Giáo dục',
    industry: 'Giáo dục · Đào tạo',
    desc: 'Trung tâm đào tạo, khóa học: chương trình, giảng viên, học phí và đăng ký tư vấn.',
    features: ['Chương trình học', 'Giảng viên', 'Form đăng ký tư vấn khóa học'],
    theme: { primary: '#3730a3', accent: '#f2850e', font: 'sans', radius: 'soft' },
    home: kind => [
      header(kind, [{ label: 'Khóa học', href: '#khoa-hoc' }, { label: 'Học phí', href: '#bang-gia' }, { label: 'Hỏi đáp', href: '#hoi-dap' }], 'Đăng ký'),
      makeBlock('hero', 'center', { eyebrow: 'Trung tâm đào tạo', title: 'Khóa học thực hành, lộ trình rõ ràng', subtitle: 'Lớp học quy mô nhỏ, bài tập theo dự án và giảng viên đồng hành trong suốt khóa.', ctaLabel: 'Đăng ký tư vấn', ctaHref: '#lien-he', cta2Label: 'Xem khóa học', cta2Href: '#khoa-hoc' }),
      makeBlock('services', 'cards', { eyebrow: 'Khóa học', title: 'Chương trình đào tạo', items: [
        { title: 'Khóa nền tảng', text: 'Dành cho người mới bắt đầu.', price: '', image: '', imageAlt: '' },
        { title: 'Khóa nâng cao', text: 'Thực hành dự án chuyên sâu.', price: '', image: '', imageAlt: '' },
        { title: 'Lớp kèm riêng', text: 'Lộ trình cá nhân hóa.', price: '', image: '', imageAlt: '' }] }, { anchor: 'khoa-hoc' }),
      makeBlock('team', 'grid', { title: 'Giảng viên', subtitle: 'Giới thiệu giảng viên và kinh nghiệm thực tế.', people: [1, 2, 3].map(n => ({ name: `Giảng viên ${n}`, role: 'Chuyên môn', image: '', imageAlt: '' })) }),
      makeBlock('pricing', 'cards', { eyebrow: 'Học phí', title: 'Học phí tham khảo', subtitle: 'Học phí trong mẫu là chữ minh họa — cập nhật theo chương trình thật.', plans: [
        { name: 'Khóa nền tảng', price: 'Liên hệ', period: '/khóa', features: 'Giáo trình\nBài tập thực hành', featured: false, ctaLabel: 'Đăng ký', ctaHref: '#lien-he' },
        { name: 'Khóa nâng cao', price: 'Liên hệ', period: '/khóa', features: 'Dự án thực tế\nGiảng viên nhận xét', featured: true, ctaLabel: 'Đăng ký', ctaHref: '#lien-he' }], note: '' }),
      makeBlock('faq', 'accordion', { title: 'Câu hỏi thường gặp', items: [{ q: 'Có học thử trước khi đăng ký không?', a: 'Liên hệ trung tâm để được xếp buổi học thử nếu có.' }] }, { anchor: 'hoi-dap' }),
      form('Đăng ký tư vấn khóa học', 'Để lại thông tin, trung tâm sẽ tư vấn lộ trình phù hợp.', 'Đăng ký tư vấn'),
      footer('Trung tâm đào tạo.')
    ],
    pages: () => [
      page('gioi-thieu', 'Giới thiệu', 'Về trung tâm.', [makeBlock('about', 'image-right', { eyebrow: 'Về trung tâm', title: 'Học để làm được', text: 'Giới thiệu sứ mệnh, phương pháp và cơ sở vật chất.', points: [] })]),
      page('dich-vu', 'Khóa học', 'Danh sách khóa học.', [makeBlock('services', 'list', { eyebrow: 'Khóa học', title: 'Tất cả khóa học', subtitle: '', items: [{ title: 'Khóa học 1', text: 'Mô tả', price: '', image: '', imageAlt: '' }] })]),
      page('lien-he', 'Liên hệ', 'Đăng ký tư vấn.', [form('Liên hệ', 'Để lại thông tin, chúng tôi sẽ gọi lại.', 'Gửi thông tin', 'dang-ky')])
    ]
  },
  {
    id: 'biz',
    name: 'Mẫu Doanh nghiệp',
    industry: 'Doanh nghiệp dịch vụ',
    desc: 'Doanh nghiệp dịch vụ B2B/B2C: năng lực, dịch vụ, quy trình, đối tác và liên hệ báo giá.',
    features: ['Năng lực & dịch vụ', 'Quy trình làm việc', 'Form yêu cầu báo giá'],
    theme: { primary: '#2b4294', accent: '#f2850e', font: 'sans', radius: 'soft' },
    home: kind => [
      header(kind, [{ label: 'Dịch vụ', href: '#dich-vu' }, { label: 'Quy trình', href: '#quy-trinh' }, { label: 'Liên hệ', href: '#lien-he' }], 'Yêu cầu báo giá'),
      makeBlock('hero', 'split', { eyebrow: 'Giải pháp cho doanh nghiệp', title: 'Đối tác tin cậy cho hoạt động của doanh nghiệp bạn', subtitle: 'Mô tả ngắn về lĩnh vực, khách hàng mục tiêu và giá trị khác biệt.', ctaLabel: 'Yêu cầu báo giá', ctaHref: '#lien-he', cta2Label: 'Xem dịch vụ', cta2Href: '#dich-vu' }),
      makeBlock('services', 'cards', { eyebrow: 'Dịch vụ', title: 'Dịch vụ chính', items: [1, 2, 3].map(n => ({ title: `Dịch vụ ${n}`, text: 'Mô tả phạm vi và lợi ích.', price: '', image: '', imageAlt: '' })) }),
      makeBlock('benefits', 'numbered', { eyebrow: 'Quy trình', title: 'Cách chúng tôi làm việc', items: [
        { title: 'Khảo sát nhu cầu', text: 'Trao đổi mục tiêu và phạm vi.' },
        { title: 'Đề xuất & báo giá', text: 'Phương án, tiến độ và chi phí rõ ràng.' },
        { title: 'Triển khai & bàn giao', text: 'Thực hiện, nghiệm thu và hỗ trợ sau bàn giao.' }] }, { anchor: 'quy-trinh' }),
      makeBlock('partners', 'row', { title: 'Đối tác đồng hành', logos: [] }),
      makeBlock('cta', 'card', { title: 'Cần tư vấn giải pháp?', text: 'Chia sẻ nhu cầu, chúng tôi phản hồi trong giờ làm việc.', ctaLabel: 'Liên hệ ngay', ctaHref: '#lien-he', cta2Label: '', cta2Href: '' }),
      form('Yêu cầu báo giá', 'Mô tả ngắn nhu cầu để được tư vấn phương án phù hợp.', 'Gửi yêu cầu'),
      footer('Doanh nghiệp dịch vụ.')
    ],
    pages: () => [
      page('gioi-thieu', 'Giới thiệu', 'Về doanh nghiệp.', [makeBlock('about', 'image-left', { eyebrow: 'Về chúng tôi', title: 'Năng lực và giá trị cốt lõi', text: 'Giới thiệu lịch sử, năng lực và đội ngũ.', points: [] }), makeBlock('team', 'grid', { title: 'Đội ngũ', subtitle: '', people: [] })]),
      page('dich-vu', 'Dịch vụ', 'Danh sách dịch vụ.', [makeBlock('services', 'list', { eyebrow: 'Dịch vụ', title: 'Tất cả dịch vụ', subtitle: '', items: [{ title: 'Dịch vụ 1', text: 'Mô tả', price: '', image: '', imageAlt: '' }] })]),
      page('lien-he', 'Liên hệ', 'Yêu cầu báo giá.', [form('Liên hệ', 'Để lại thông tin, chúng tôi sẽ gọi lại.', 'Gửi thông tin', 'bao-gia')])
    ]
  },
  {
    id: 'blank',
    name: 'Trang trắng',
    industry: 'Tự dựng bố cục',
    desc: 'Chỉ có đầu trang, banner và chân trang. Dùng khi muốn tự sắp xếp từ bộ khối.',
    features: ['Bố cục tối giản', 'Tự thêm khối', 'Phù hợp chiến dịch riêng'],
    theme: { primary: '#2b4294', accent: '#f2850e', font: 'sans', radius: 'soft' },
    home: kind => [header(kind, [], 'Liên hệ'), makeBlock('hero', 'center'), footer('')],
    pages: () => []
  }
];

export const templateById = (id: string) => TEMPLATES.find(t => t.id === id);

/** Tạo dữ liệu website MỚI từ mẫu (mã khối mới hoàn toàn, không dùng chung tham chiếu với mẫu). */
export function docFromTemplate(tpl: Template, kind: SiteKind, brand: Partial<Theme> = {}, contact: Partial<SiteDoc['contact']> = {}): SiteDoc {
  const home: Page = { id: newId(), path: '', title: 'Trang chủ', seo: { title: '', description: '', image: '' }, blocks: tpl.home(kind) };
  const extra = kind === 'multi' ? tpl.pages().map(p => ({ ...structuredClone(p), id: newId() })) : [];
  // Website nhiều trang: thêm đầu trang/chân trang giống trang chủ cho các trang con
  if (extra.length) {
    const head = home.blocks.find(b => b.type === 'header'), foot = home.blocks.find(b => b.type === 'footer');
    for (const p of extra) p.blocks = [...(head ? [{ ...structuredClone(head), id: newId() }] : []), ...p.blocks, ...(foot ? [{ ...structuredClone(foot), id: newId() }] : [])];
  }
  return structuredClone({
    theme: { brand: 'Thương hiệu', logo: '', logoAlt: '', primary: '#2b4294', accent: '#f2850e', font: 'sans', radius: 'soft', ...tpl.theme, ...Object.fromEntries(Object.entries(brand).filter(([, v]) => v !== undefined && v !== '')) } as Theme,
    contact: { phone: '', email: '', zalo: '', address: '', ...contact },
    pages: [home, ...extra]
  });
}
