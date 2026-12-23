/**
 * Mẫu chiến dịch: bộ khối + theme dựng sẵn để tạo chiến dịch mới (sửa tự do sau khi tạo).
 * Mẫu chỉ là DỮ LIỆU khởi tạo — trang chạy thật luôn đọc từ database, không có trang nào cố định trong mã.
 *
 * Mẫu "webinar" = chiến dịch đầu tiên FROM OPERATION TO GROWTH. Nội dung lấy từ những gì đã xác nhận:
 * tính năng DANAVA Studio có ảnh chụp màn hình thật (public/assets/studio), thông tin diễn giả và câu hỏi thường gặp
 * của webinar DANAVA Studio (lib/webinar.ts), ảnh thật của đơn vị đang dùng / đối tác (public/assets/partners/covers).
 * Không có số liệu thành tích, đánh giá hay tính năng chưa xác nhận.
 */
import { DEFAULT_THEME, blankDoc, type CampaignDoc } from './campaign.ts';
import { newBlock, type BlockStyle, type BlockType, type PageBlock } from './page-blocks.ts';
import { STUDIO_WEBINAR } from './webinar.ts';

const B = (id: string, type: BlockType, data: Record<string, unknown>, style?: BlockStyle): PageBlock => ({ id, type, data: { ...newBlock(type).data, ...data }, ...(style ? { style } : {}) });
const t = (...xs: string[]) => xs.map(text => ({ text }));

function fotgBlocks(): PageBlock[] {
  return [
    B('fotg-hero', 'cHero', {
      badge: 'Miễn phí · 20 suất mỗi buổi', kicker: 'DANAVA WEBINAR SERIES 01', title: 'FROM OPERATION TO GROWTH', accent: 'Từ vận hành thủ công đến tăng trưởng thông minh.',
      subtitle: 'Webinar cho chủ phòng Gym, Yoga, Pilates, Spa & Wellness',
      lead: 'Bạn mở phòng tập để kinh doanh, hay để mỗi ngày bận rộn với đống việc quản lý?',
      image: '/assets/studio/dashboard.webp', image2: '/assets/studio/app-01-trang-chu.webp',
      facts: t('45 phút Webinar', '20 người mỗi buổi', '14 ngày trải nghiệm DANAVA Studio', 'Google Meet', '20:30–21:15', 'Thứ Bảy & Chủ nhật hàng tuần'),
      primaryLabel: 'Đăng ký miễn phí', primaryHref: '#dang-ky', secondaryLabel: 'Khám phá nội dung', secondaryHref: '#noi-dung', countdown: true, layout: 'split'
    }, { anim: 'fade' }),
    B('fotg-audience', 'audience', {
      kicker: 'Dành cho ai', title: 'Webinar dành riêng cho những người muốn phát triển doanh nghiệp Wellness.', lead: '',
      items: [
        { image: '/assets/partners/covers/kien-gym-le-van-hien.webp', title: 'Chủ phòng Gym & Fitness', text: 'Muốn kiểm soát hội viên, gói tập và doanh thu mà không phải có mặt cả ngày.' },
        { image: '/assets/partners/covers/yoga-club-vietnam.webp', title: 'Chủ CLB Yoga', text: 'Sắp xếp lịch lớp, huấn luyện viên và theo dõi buổi tập của từng hội viên.' },
        { image: '/assets/partners/covers/hue-pilates-yoga.webp', title: 'Chủ Studio Pilates', text: 'Quản lý lớp nhỏ, đặt lịch và gói buổi tập chính xác đến từng buổi.' },
        { image: '/assets/partners/covers/oneness-retreats.webp', title: 'Chủ Spa & Wellness', text: 'Quản lý khách, gói dịch vụ và lịch hẹn trên cùng một nền tảng.' },
        { image: '/assets/partners/covers/kien-gym-hoa-xuan.webp', title: 'Quản lý phòng tập', text: 'Bớt giấy tờ, có số liệu rõ ràng để báo cáo và ra quyết định.' },
        { image: '/assets/partners/covers/nui-do.webp', title: 'Nhà đầu tư chuẩn bị mở phòng tập', text: 'Hình dung trước quy trình vận hành và quản lý trước khi khai trương.' }
      ]
    }, { anim: 'up', bg: 'none' }),
    B('fotg-pains', 'pains', {
      kicker: 'Thực trạng', title: 'Bạn đang điều hành doanh nghiệp hay đang làm tất cả mọi việc?', lead: 'Những việc lặp lại mỗi ngày đang lấy đi thời gian bạn dành cho khách hàng và tăng trưởng.',
      items: [
        { title: 'Hội viên quản lý bằng Excel', text: '', icon: 'excel' }, { title: 'Khó theo dõi gia hạn gói tập', text: '', icon: 'renew' }, { title: 'Lịch lớp thiếu đồng bộ', text: '', icon: 'schedule' },
        { title: 'Điểm danh thủ công', text: '', icon: 'checkin' }, { title: 'Khó kiểm soát doanh thu', text: '', icon: 'revenue' }, { title: 'Không nắm rõ hiệu suất nhân viên', text: '', icon: 'staff' },
        { title: 'Chủ phòng tập phải có mặt liên tục', text: '', icon: 'time' }, { title: 'Khó nhân rộng mô hình kinh doanh', text: '', icon: 'branches' }
      ],
      message: 'Đừng để công việc quản lý thủ công lấy hết thời gian phát triển kinh doanh của bạn.'
    }, { anim: 'up', bg: 'tint' }),
    B('fotg-shift', 'beforeAfter', {
      kicker: 'Sự chuyển đổi', title: 'Từ làm tất cả mọi việc đến điều hành bằng dữ liệu', lead: '',
      beforeTitle: 'Trước', before: t('Quản lý thủ công', 'Dữ liệu phân tán', 'Quy trình thiếu đồng bộ', 'Phụ thuộc vào con người'),
      afterTitle: 'Sau', after: t('Quản lý tập trung', 'Dữ liệu rõ ràng', 'Quy trình được số hóa', 'Có khả năng mở rộng')
    }, { anim: 'up' }),
    B('fotg-studio', 'showcase', {
      kicker: 'DANAVA Studio', title: 'Một nền tảng cho toàn bộ vận hành phòng tập', lead: 'Giao diện thật của DANAVA Studio — bạn sẽ xem demo trực tiếp trong webinar.',
      items: [
        { image: '/assets/studio/members.webp', title: 'Hội viên và gói tập', text: 'Hồ sơ, lịch sử tập, gói đang dùng và hạn gia hạn của từng hội viên.' },
        { image: '/assets/studio/classes.webp', title: 'Lịch lớp & huấn luyện viên', text: 'Xếp lịch lớp, phân công huấn luyện viên, theo dõi sĩ số.' },
        { image: '/assets/studio/checkin.webp', title: 'Check-in', text: 'Hội viên check-in bằng mã QR, không còn điểm danh thủ công.' },
        { image: '/assets/studio/sell.webp', title: 'Doanh thu & bán hàng', text: 'Bán gói, thu tiền và xem doanh thu theo ngày, theo cơ sở.' },
        { image: '/assets/studio/app-01-trang-chu.webp', title: 'App hội viên', text: 'App mang thương hiệu phòng tập: gói của tôi, gia hạn, thông báo.' },
        { image: '/assets/studio/reports.webp', title: 'Báo cáo', text: 'Doanh thu, hội viên mới, gia hạn và hiệu quả từng gói.' },
        { image: '/assets/studio/app-13-nhieu-phong-tap.webp', title: 'Quản lý đa chi nhánh', text: 'Một tài khoản quản lý nhiều cơ sở.' },
        { image: '/assets/studio/staff.webp', title: 'Nhân sự & hoa hồng', text: 'Tài khoản, phân quyền và hoa hồng của nhân viên.' }
      ],
      buttonLabel: 'Xem chi tiết DANAVA Studio', buttonHref: '/giai-phap/danava-studio/'
    }, { anim: 'up', bg: 'dark' }),
    B('fotg-agenda', 'agenda', {
      kicker: 'Nội dung webinar', title: '45 phút, bốn phần, một mục tiêu: vận hành nhẹ hơn.', lead: '',
      items: [
        { time: '5 phút', title: 'Thực trạng vận hành phòng tập', text: 'Những điểm nghẽn phổ biến của phòng Gym, Yoga, Pilates, Spa hiện nay.' },
        { time: '10 phút', title: 'Phương pháp số hóa và tối ưu quy trình', text: 'Bắt đầu từ đâu, số hóa việc gì trước để thấy hiệu quả sớm.' },
        { time: '20 phút', title: 'Live demo DANAVA Studio', text: 'Xem trực tiếp quy trình hội viên, gói tập, lịch lớp, check-in và báo cáo.' },
        { time: '10 phút', title: 'Hỏi đáp và tư vấn', text: 'Hỏi trực tiếp về mô hình của bạn và cách nhận 14 ngày trải nghiệm.' }
      ],
      total: 'Tổng thời lượng: 45 phút'
    }, { anim: 'up', anchor: 'noi-dung' }),
    B('fotg-speaker', 'speakers', {
      kicker: 'Diễn giả', title: 'Người dẫn dắt webinar',
      items: STUDIO_WEBINAR.speakers.map(s => ({ image: '/assets/team/cut/le-tan-thanh.webp', name: s.name, role: 'CEO & Founder', company: 'DANAVA Solutions', bio: s.bio.join('\n'), link: '/doi-ngu/', video: '' }))
    }, { anim: 'up', bg: 'tint' }),
    B('fotg-benefits', 'benefits', {
      kicker: 'Quyền lợi', title: 'Không chỉ là một buổi Webinar.', lead: '',
      items: [
        { title: 'Học hỏi kinh nghiệm vận hành', text: '' }, { title: 'Khám phá phương pháp số hóa', text: '' }, { title: 'Demo trực tiếp phần mềm', text: '' },
        { title: 'Tư vấn mô hình kinh doanh', text: '' }, { title: 'Kết nối đội ngũ DANAVA', text: '' }, { title: 'Nhận 14 ngày trải nghiệm miễn phí', text: '' }
      ]
    }, { anim: 'up' }),
    B('fotg-gift', 'gift', {
      badge: 'Quà tặng cho người tham dự', title: '14 ngày trải nghiệm DANAVA Studio',
      lead: 'Người tham dự được tặng 14 ngày dùng thử, đội ngũ DANAVA hướng dẫn cài đặt ban đầu để bạn chạy thử trên chính phòng tập của mình.',
      image: '/assets/studio/dashboard.webp', items: t('Check-in QR', 'App hội viên', 'Báo cáo doanh thu', 'Đa chi nhánh'),
      buttonLabel: 'Giữ chỗ để nhận quà', buttonHref: '#dang-ky'
    }, { anim: 'scale' }),
    B('fotg-journey', 'journey', {
      kicker: 'Hành trình', title: 'Hành trình chuyển đổi số cùng DANAVA', lead: '',
      items: [
        { title: 'Khám phá', text: 'Nhận ra những việc đang tốn thời gian nhất.' },
        { title: 'Tham gia Webinar', text: '45 phút chia sẻ và demo trực tiếp.' },
        { title: 'Trải nghiệm Studio', text: '14 ngày dùng thử trên dữ liệu của bạn.' },
        { title: 'Số hóa vận hành', text: 'Hội viên, gói tập, lịch lớp, check-in trên một nền tảng.' },
        { title: 'Tối ưu', text: 'Theo dõi báo cáo, điều chỉnh gói và quy trình.' },
        { title: 'Tăng trưởng', text: 'Có thời gian cho khách hàng và mở rộng.' }
      ]
    }, { anim: 'up', bg: 'tint' }),
    B('fotg-clients', 'logos', { kicker: 'Đang vận hành bằng DANAVA Studio', title: 'Khách hàng và đối tác', lead: '', source: 'studio', items: [], linkLabel: 'Xem dự án đã triển khai', linkHref: '/du-an/' }, { anim: 'up' }),
    B('fotg-schedule', 'schedule', { kicker: 'Lịch webinar', title: 'Chọn buổi phù hợp với bạn', lead: 'Thứ Bảy và Chủ nhật hàng tuần · 20:30–21:15 (giờ Việt Nam) · Google Meet · 20 người mỗi buổi.', cta: 'Chọn buổi này' }, { anim: 'up', bg: 'tint' }),
    B('fotg-register', 'register', {
      kicker: 'Miễn phí · 45 phút', title: 'Đăng ký tham gia', lead: 'Điền 2 thông tin chính là đủ. DANAVA liên hệ qua Zalo / điện thoại để xác nhận và gửi link Google Meet trước buổi webinar.',
      points: t('Miễn phí, 20 suất mỗi buổi', 'Xem demo DANAVA Studio trực tiếp', 'Tặng 14 ngày trải nghiệm'), buttonLabel: 'Đăng ký miễn phí'
    }),
    B('fotg-faq', 'faq', { title: 'Câu hỏi thường gặp', items: STUDIO_WEBINAR.faq.map(f => ({ q: f.q, a: f.a })) }, { anim: 'up' }),
    B('fotg-final', 'statement', {
      kicker: 'FROM OPERATION TO GROWTH', title: 'Đã đến lúc xây dựng một hệ thống vận hành thông minh', accent: 'cho phòng tập của bạn.', lead: '',
      buttonLabel: 'Đăng ký webinar miễn phí', buttonHref: '#dang-ky', secondaryLabel: '', secondaryHref: ''
    }, { anim: 'scale' })
  ];
}

/**
 * Webinar xoay quanh diễn giả Lê Tấn Thành: gọn, cá nhân, không phải trang bán sản phẩm.
 * Thông tin diễn giả chỉ lấy từ hồ sơ đã có trên website (lib/webinar.ts, lib/staff.ts, lib/about-danava.ts).
 */
function speakerBlocks(): PageBlock[] {
  const faq = STUDIO_WEBINAR.faq.filter(f => /mất phí|chưa mở|bao lâu|đổi lịch/i.test(f.q)).map(f => ({ q: f.q, a: f.a }));
  return [
    B('ltt-hero', 'cHero', {
      badge: 'Webinar miễn phí · 45 phút', kicker: 'Trò chuyện cùng Lê Tấn Thành', title: 'Bớt làm thay.', accent: 'Bắt đầu điều hành.',
      subtitle: '45 phút chia sẻ thẳng thắn dành cho chủ phòng Gym, Yoga, Pilates và Spa.',
      lead: 'Bạn mở phòng tập để làm điều mình yêu, hay để mỗi ngày chạy theo sổ sách?',
      image: '/assets/team/cut/le-tan-thanh.webp', image2: '',
      facts: t('Thứ Bảy & Chủ nhật', '20:30–21:15', 'Google Meet', '20 người mỗi buổi'),
      primaryLabel: 'Giữ chỗ miễn phí', primaryHref: '#dang-ky', secondaryLabel: 'Về anh Thành', secondaryHref: '#dien-gia', countdown: true, layout: 'portrait'
    }, { anim: 'fade' }),
    B('ltt-speaker', 'speakers', {
      kicker: 'Người dẫn chuyện', title: 'Lê Tấn Thành',
      items: [{
        image: '/assets/about/founder.webp', name: 'Lê Tấn Thành', role: 'Founder & CEO', company: 'DANAVA Solutions',
        bio: ['Founder Yoga Club Vietnam', 'Hơn 10 năm định hướng công nghệ và chuyển đổi số', 'Kinh nghiệm trong lĩnh vực Yoga, truyền thông và công nghệ', 'Trực tiếp đồng hành các phòng tập khi số hóa vận hành'].join('\n'),
        link: '/doi-ngu/le-tan-thanh/', video: ''
      }]
    }, { anim: 'up', bg: 'tint', anchor: 'dien-gia' }),
    B('ltt-quote', 'statement', {
      kicker: 'Điều anh Thành tin', title: '“Chuyển đổi số không chỉ là công nghệ —', accent: 'đó là hành trình kiến tạo giá trị bền vững.”', lead: '',
      buttonLabel: '', buttonHref: '#dang-ky', secondaryLabel: '', secondaryHref: ''
    }, { anim: 'scale' }),
    B('ltt-agenda', 'agenda', {
      kicker: 'Trong 45 phút', title: 'Anh Thành sẽ chia sẻ', lead: '',
      items: [
        { time: '5 phút', title: 'Thực trạng vận hành', text: 'Những điểm nghẽn hay gặp ở phòng Gym, Yoga, Pilates, Spa.' },
        { time: '10 phút', title: 'Số hóa từ đâu', text: 'Việc nào nên làm trước để thấy hiệu quả sớm.' },
        { time: '20 phút', title: 'Làm thử trên công cụ thật', text: 'Xem trực tiếp quy trình hội viên, lịch lớp, check-in và báo cáo trên DANAVA Studio.' },
        { time: '10 phút', title: 'Hỏi đáp trực tiếp', text: 'Mang câu hỏi về chính phòng tập của bạn.' }
      ],
      total: 'Tổng thời lượng: 45 phút'
    }, { anim: 'up' }),
    B('ltt-register', 'register', {
      kicker: 'Miễn phí', title: 'Giữ một chỗ trong buổi trò chuyện', lead: 'Để lại tên và số điện thoại. Link Google Meet sẽ được gửi qua Zalo / điện thoại trước buổi.',
      points: t('Miễn phí, 20 người mỗi buổi', 'Hỏi trực tiếp anh Thành', 'Link Google Meet gửi trước buổi'), buttonLabel: 'Giữ chỗ miễn phí'
    }),
    B('ltt-faq', 'faq', { title: 'Câu hỏi thường gặp', items: faq }, { anim: 'up' })
  ];
}

export type CampaignTemplate = { id: string; label: string; desc: string; category: string; doc: () => CampaignDoc };

export const CAMPAIGN_TEMPLATES: CampaignTemplate[] = [
  {
    id: 'webinar', label: 'Webinar Campaign', category: 'Webinar',
    desc: 'Mẫu FROM OPERATION TO GROWTH: mở đầu, đối tượng, nỗi đau, trước & sau, sản phẩm, nội dung, diễn giả, quyền lợi, quà tặng, hành trình, khách hàng, lịch, form, FAQ, kêu gọi.',
    doc: () => ({
      ...blankDoc(fotgBlocks()), theme: { ...DEFAULT_THEME },
      seo: { title: 'From Operation to Growth — Webinar vận hành phòng tập thông minh', description: '45 phút webinar miễn phí cho chủ phòng Gym, Yoga, Pilates, Spa & Wellness: thực trạng vận hành, phương pháp số hóa và demo trực tiếp DANAVA Studio. Tặng 14 ngày trải nghiệm.', image: '/assets/studio/dashboard.webp', canonical: '', noindex: false },
      sticky: { label: 'Đăng ký miễn phí', href: '#dang-ky' }
    })
  },
  {
    id: 'dien-gia', label: 'Webinar cùng diễn giả', category: 'Webinar',
    desc: 'Gọn, xoay quanh một người: chân dung diễn giả, giới thiệu, câu nói, nội dung 45 phút, form chọn buổi + đăng ký, FAQ.',
    doc: () => ({
      ...blankDoc(speakerBlocks()), theme: { ...DEFAULT_THEME, headingFont: 'display' },
      seo: { title: 'Webinar cùng Lê Tấn Thành — Bớt làm thay, bắt đầu điều hành', description: '45 phút trò chuyện miễn phí cùng Lê Tấn Thành, Founder Yoga Club Vietnam, dành cho chủ phòng Gym, Yoga, Pilates và Spa. Thứ Bảy & Chủ nhật, 20:30–21:15 trên Google Meet.', image: '/assets/about/founder.webp', canonical: '', noindex: false },
      sticky: { label: 'Giữ chỗ miễn phí', href: '#dang-ky' }
    })
  },
  {
    id: 'thu-khach', label: 'Lead Generation', category: 'Thu thập khách hàng',
    desc: 'Mở đầu, quyền lợi, khách hàng, form nhận tư vấn (vào Khách hàng mới), câu hỏi, kêu gọi.',
    doc: () => blankDoc([
      B('lg-hero', 'cHero', { badge: 'Tư vấn miễn phí', kicker: 'DANAVA', title: 'Tiêu đề chiến dịch', accent: 'Lợi ích chính cho khách hàng', facts: [], countdown: false, primaryLabel: 'Nhận tư vấn', primaryHref: '#dang-ky', secondaryLabel: '', secondaryHref: '' }, { anim: 'fade' }),
      B('lg-benefits', 'benefits', {}, { anim: 'up' }),
      B('lg-logos', 'logos', {}, { anim: 'up', bg: 'tint' }),
      B('lg-form', 'form', { title: 'Nhận tư vấn miễn phí' }),
      B('lg-faq', 'faq', {}, { anim: 'up' }),
      B('lg-final', 'statement', {}, { anim: 'scale' })
    ])
  },
  { id: 'trong', label: 'Trang trống', category: 'Khác', desc: 'Chỉ có khối mở đầu chiến dịch.', doc: () => blankDoc([B('blank-hero', 'cHero', { facts: [], countdown: false })]) }
];

export const templateById = (id: string) => CAMPAIGN_TEMPLATES.find(x => x.id === id);

/** Chiến dịch đầu tiên (tạo một lần ở dạng NHÁP — người có quyền xuất bản tự duyệt rồi mới chạy) */
/** Trang webinar xoay quanh diễn giả (tạo một lần ở dạng NHÁP) */
export const SPEAKER_CAMPAIGN = { slug: 'webinar-le-tan-thanh', name: 'Webinar cùng Lê Tấn Thành', category: 'Webinar', template: 'dien-gia', webinarSlug: 'danava-studio' } as const;

export const FIRST_CAMPAIGN = { slug: 'from-operation-to-growth', name: 'FROM OPERATION TO GROWTH', category: 'Webinar', template: 'webinar', webinarSlug: 'danava-studio' } as const;
