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
import { SERVICE_SEEDS } from './content-defaults.ts';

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

/* ------------------------------------------------------------------------------------------------
 * Thư viện mẫu theo loại chiến dịch (docs/CAMPAIGN.md mục 2.4).
 * Nguồn nội dung: hồ sơ dịch vụ của website (lib/content-defaults.ts SERVICE_SEEDS + trang dịch vụ con),
 * menu Dịch vụ (lib/services-menu.ts), trang Setup Gym (components/site/GymSolutionsPage.tsx),
 * trang Digital Marketing (components/site/MarketingPage.tsx), Video AI (lib/seo-pages.ts).
 * Thông tin cụ thể chưa biết (ngày, giờ, địa điểm, diễn giả, ưu đãi, giá) để dạng "[Điền …]" — admin sửa trước khi xuất bản.
 * Không có giá, số liệu thành tích, đánh giá sao hay lời khen của khách hàng.
 * ------------------------------------------------------------------------------------------------ */
const faqOf = (key: keyof typeof SERVICE_SEEDS, n = 4) => (SERVICE_SEEDS[key].faqs || []).slice(0, n).map(f => ({ q: f.q, a: f.a }));
const steps = (key: keyof typeof SERVICE_SEEDS) => (SERVICE_SEEDS[key].process || []).map(p => ({ title: p.title, text: p.text }));
const PH = { date: '[Điền ngày]', time: '[Điền giờ]', place: '[Điền địa điểm]', seats: '[Điền số chỗ]' };

/** Workshop: buổi chia sẻ quy mô nhỏ, đăng ký qua Webinar & Workshop (tạo workshop ở phân hệ đó rồi gắn vào chiến dịch). */
function workshopBlocks(): PageBlock[] {
  return [
    B('ws-hero', 'cHero', {
      badge: 'Workshop · Số chỗ có hạn', kicker: 'DANAVA WORKSHOP', title: '[Tên workshop]', accent: '[Điều người tham gia mang về]',
      subtitle: '[Workshop dành cho ai]', lead: '[Một câu hỏi chạm đúng vấn đề của người tham gia]',
      image: '/assets/legacy/event-workshop.webp', image2: '', facts: t(PH.date, PH.time, PH.place, PH.seats),
      primaryLabel: 'Giữ chỗ', primaryHref: '#dang-ky', secondaryLabel: 'Xem nội dung', secondaryHref: '#noi-dung', countdown: true, layout: 'split'
    }, { anim: 'fade' }),
    B('ws-audience', 'audience', {
      kicker: 'Dành cho ai', title: 'Workshop phù hợp với', lead: '',
      items: [{ image: '', title: '[Nhóm người tham gia 1]', text: '' }, { image: '', title: '[Nhóm người tham gia 2]', text: '' }, { image: '', title: '[Nhóm người tham gia 3]', text: '' }]
    }, { anim: 'up', bg: 'tint' }),
    B('ws-agenda', 'agenda', {
      kicker: 'Nội dung', title: 'Chương trình workshop', lead: '',
      items: [
        { time: '[Thời lượng]', title: 'Chia sẻ chủ đề', text: '[Mô tả phần chia sẻ]' },
        { time: '[Thời lượng]', title: 'Thực hành', text: '[Mô tả phần thực hành]' },
        { time: '[Thời lượng]', title: 'Hỏi đáp và kết nối', text: 'Trao đổi trực tiếp với diễn giả và người tham gia khác.' }
      ],
      total: ''
    }, { anim: 'up', anchor: 'noi-dung' }),
    B('ws-speaker', 'speakers', {
      kicker: 'Diễn giả', title: 'Người chia sẻ',
      items: [{ image: '', name: '[Họ tên diễn giả]', role: '[Chức danh]', company: '', bio: '', link: '', video: '' }]
    }, { anim: 'up', bg: 'tint' }),
    B('ws-benefits', 'benefits', {
      kicker: 'Quyền lợi', title: 'Bạn nhận được gì', lead: '',
      items: [{ title: '[Quyền lợi 1]', text: '' }, { title: '[Quyền lợi 2]', text: '' }, { title: 'Hỏi trực tiếp diễn giả', text: '' }]
    }, { anim: 'up' }),
    B('ws-schedule', 'schedule', { kicker: 'Lịch workshop', title: 'Chọn buổi phù hợp với bạn', lead: '', cta: 'Chọn buổi này' }, { anim: 'up', bg: 'tint' }),
    B('ws-register', 'register', {
      kicker: 'Số chỗ có hạn', title: 'Đăng ký tham gia workshop', lead: 'DANAVA liên hệ qua Zalo / điện thoại để xác nhận chỗ trước buổi workshop.',
      points: t(`${PH.date} · ${PH.time}`, PH.place), buttonLabel: 'Giữ chỗ'
    }),
    B('ws-faq', 'faq', { title: 'Câu hỏi thường gặp', items: [{ q: 'Workshop có mất phí không?', a: '[Điền thông tin phí tham dự]' }, { q: 'Tôi cần chuẩn bị gì?', a: '[Điền nội dung cần chuẩn bị]' }] }, { anim: 'up' }),
    B('ws-final', 'statement', { kicker: '', title: 'Giữ một chỗ trong workshop', accent: '', lead: '', buttonLabel: 'Đăng ký ngay', buttonHref: '#dang-ky', secondaryLabel: '', secondaryHref: '' }, { anim: 'scale' })
  ];
}

/** Ra mắt sản phẩm: khung chung, nội dung sản phẩm điền sau. Đăng ký nhận tin / demo qua form (vào Khách hàng mới). */
function launchBlocks(): PageBlock[] {
  return [
    B('pl-hero', 'cHero', {
      badge: 'Ra mắt', kicker: 'DANAVA', title: '[Tên sản phẩm]', accent: '[Giá trị chính trong một câu]', subtitle: '', lead: '[Vấn đề sản phẩm giải quyết]',
      image: '', image2: '', facts: t('[Thông tin nhanh 1]', '[Thông tin nhanh 2]'),
      primaryLabel: 'Đăng ký trải nghiệm', primaryHref: '#dang-ky', secondaryLabel: 'Xem tính năng', secondaryHref: '#tinh-nang', countdown: false, layout: 'split'
    }, { anim: 'fade' }),
    B('pl-pains', 'pains', {
      kicker: 'Vấn đề', title: '[Khách hàng đang gặp khó khăn gì?]', lead: '',
      items: [{ title: '[Vấn đề 1]', text: '', icon: '' }, { title: '[Vấn đề 2]', text: '', icon: '' }, { title: '[Vấn đề 3]', text: '', icon: '' }], message: ''
    }, { anim: 'up', bg: 'tint' }),
    B('pl-showcase', 'showcase', {
      kicker: 'Sản phẩm', title: 'Tính năng chính', lead: 'Dùng ảnh chụp màn hình / ảnh sản phẩm thật.',
      items: [{ image: '', title: '[Tính năng 1]', text: '' }, { image: '', title: '[Tính năng 2]', text: '' }, { image: '', title: '[Tính năng 3]', text: '' }],
      buttonLabel: '', buttonHref: ''
    }, { anim: 'up', anchor: 'tinh-nang' }),
    B('pl-shift', 'beforeAfter', {
      kicker: 'Sự thay đổi', title: 'Trước và sau khi dùng [Tên sản phẩm]', lead: '',
      beforeTitle: 'Trước', before: t('[Ý 1]', '[Ý 2]'), afterTitle: 'Sau', after: t('[Ý 1]', '[Ý 2]')
    }, { anim: 'up', bg: 'tint' }),
    B('pl-video', 'video', { kicker: 'Xem nhanh', title: '[Tên sản phẩm] hoạt động thế nào', url: '', poster: '', caption: '' }, { anim: 'up' }),
    B('pl-form', 'form', { title: 'Đăng ký trải nghiệm sớm', lead: 'Để lại thông tin, DANAVA liên hệ khi sản phẩm sẵn sàng.', service: '[Tên sản phẩm]', buttonLabel: 'Đăng ký' }),
    B('pl-faq', 'faq', { title: 'Câu hỏi thường gặp', items: [{ q: '[Câu hỏi]', a: '[Trả lời]' }] }, { anim: 'up' }),
    B('pl-final', 'statement', { kicker: '', title: '[Tên sản phẩm]', accent: '[Giá trị chính]', lead: '', buttonLabel: 'Đăng ký trải nghiệm', buttonHref: '#dang-ky', secondaryLabel: '', secondaryHref: '' }, { anim: 'scale' })
  ];
}

/** DANAVA Studio: tính năng có ảnh chụp màn hình thật, quy trình triển khai, FAQ của hồ sơ dịch vụ Studio. */
function studioBlocks(): PageBlock[] {
  const s = SERVICE_SEEDS.studio;
  return [
    B('st-hero', 'cHero', {
      badge: 'Đăng ký demo', kicker: 'DANAVA STUDIO', title: 'Vận hành phòng tập trên một nền tảng', accent: 'Bớt giấy tờ, thêm thời gian cho khách hàng.',
      subtitle: 'Cho phòng Gym, Yoga, Pilates, Spa & Wellness', lead: s.heroLead || '',
      image: '/assets/studio/dashboard.webp', image2: '/assets/studio/app-01-trang-chu.webp', facts: t('Hội viên & gói tập', 'Lịch lớp', 'Check-in QR', 'Báo cáo doanh thu', 'App hội viên'),
      primaryLabel: 'Đăng ký demo', primaryHref: '#dang-ky', secondaryLabel: 'Xem tính năng', secondaryHref: '#tinh-nang', countdown: false, layout: 'split'
    }, { anim: 'fade' }),
    B('st-pains', 'pains', {
      kicker: 'Thực trạng', title: 'Những việc đang lấy thời gian của bạn', lead: '',
      items: [
        { title: 'Thẻ tập và hạn gói theo dõi bằng Excel', text: (s.problems || [])[0] || '', icon: 'excel' },
        { title: 'Sĩ số lớp nắm qua nhóm chat', text: (s.problems || [])[1] || '', icon: 'schedule' },
        { title: 'Bỏ lỡ thời điểm gia hạn', text: (s.problems || [])[2] || '', icon: 'renew' },
        { title: 'Khó nắm doanh thu khi vắng mặt', text: (s.problems || [])[3] || '', icon: 'revenue' }
      ],
      message: ''
    }, { anim: 'up', bg: 'tint' }),
    B('st-showcase', 'showcase', {
      kicker: 'Tính năng', title: 'Giao diện thật của DANAVA Studio', lead: '',
      items: [
        { image: '/assets/studio/members.webp', title: 'Hội viên và gói tập', text: 'Hồ sơ, lịch sử tập, gói đang dùng và hạn gia hạn của từng hội viên.' },
        { image: '/assets/studio/classes.webp', title: 'Lịch lớp & huấn luyện viên', text: 'Xếp lịch lớp, phân công huấn luyện viên, theo dõi sĩ số.' },
        { image: '/assets/studio/checkin.webp', title: 'Check-in', text: 'Hội viên check-in bằng mã QR.' },
        { image: '/assets/studio/sell.webp', title: 'Bán hàng', text: 'Bán gói, thu tiền và xem doanh thu theo ngày, theo cơ sở.' },
        { image: '/assets/studio/app-01-trang-chu.webp', title: 'App hội viên', text: 'App mang thương hiệu phòng tập: gói của tôi, gia hạn, thông báo.' },
        { image: '/assets/studio/reports.webp', title: 'Báo cáo', text: 'Doanh thu, hội viên mới, gia hạn và hiệu quả từng gói.' }
      ],
      buttonLabel: 'Xem chi tiết DANAVA Studio', buttonHref: '/giai-phap/danava-studio/'
    }, { anim: 'up', bg: 'dark', anchor: 'tinh-nang' }),
    B('st-journey', 'journey', { kicker: 'Triển khai', title: 'Bắt đầu dùng DANAVA Studio', lead: '', items: steps('studio') }, { anim: 'up' }),
    B('st-logos', 'logos', { kicker: 'Đang vận hành bằng DANAVA Studio', title: 'Khách hàng và đối tác', lead: '', source: 'studio', items: [], linkLabel: 'Xem dự án đã triển khai', linkHref: '/du-an/' }, { anim: 'up', bg: 'tint' }),
    B('st-form', 'form', { title: 'Đăng ký demo DANAVA Studio', lead: 'DANAVA liên hệ lại trong ngày làm việc để hẹn lịch demo.', service: 'DANAVA Studio', buttonLabel: 'Đăng ký demo' }),
    B('st-faq', 'faq', { title: 'Câu hỏi thường gặp', items: faqOf('studio', 5) }, { anim: 'up' }),
    B('st-final', 'statement', { kicker: 'DANAVA Studio', title: 'Điều hành phòng tập bằng dữ liệu', accent: '', lead: '', buttonLabel: 'Đăng ký demo', buttonHref: '#dang-ky', secondaryLabel: 'Xem gói và báo giá', secondaryHref: s.productUrl || '' }, { anim: 'scale' })
  ];
}

/** Digital Marketing: nỗi đau và cam kết của trang /giai-phap/digital-marketing/, quy trình + FAQ của hồ sơ dịch vụ. */
function marketingBlocks(): PageBlock[] {
  const s = SERVICE_SEEDS.marketing;
  return [
    B('dm-hero', 'cHero', {
      badge: 'Tư vấn miễn phí', kicker: 'DANAVA DIGITAL MARKETING', title: 'Marketing có kế hoạch,', accent: 'đo được khách đến từ đâu.',
      subtitle: 'Chiến lược, nội dung, quảng cáo và đo lường trong một kế hoạch chung', lead: s.heroLead || '',
      image: '/assets/marketing/hero-on-location.webp', image2: '', facts: t('Quảng cáo Facebook, Google, TikTok', 'Quản trị mạng xã hội', 'Sản xuất video – Video AI'),
      primaryLabel: 'Nhận tư vấn', primaryHref: '#dang-ky', secondaryLabel: '', secondaryHref: '', countdown: false, layout: 'split'
    }, { anim: 'fade' }),
    B('dm-pains', 'pains', {
      kicker: 'Vấn đề', title: 'Bạn đang gặp những vấn đề này?', lead: '',
      items: [
        { title: 'Nội dung thiếu nhất quán', text: (s.problems || [])[0] || '', icon: '', image: '/assets/marketing/content-calendar.webp' },
        { title: 'Chưa rõ khách đến từ đâu', text: (s.problems || [])[1] || '', icon: '', image: '/assets/marketing/attribution.webp' },
        { title: 'Thiếu ảnh và video thật', text: (s.problems || [])[2] || '', icon: '', image: '/assets/marketing/photo-video.webp' },
        { title: 'Tài khoản khó kiểm soát', text: (s.problems || [])[3] || '', icon: '', image: '/assets/marketing/account-access.webp' }
      ],
      message: ''
    }, { anim: 'up', bg: 'tint' }),
    B('dm-benefits', 'benefits', {
      kicker: 'Cam kết', title: 'Tài sản số thuộc về bạn', lead: '',
      items: [
        { title: 'Bạn nắm tài khoản quảng cáo', text: 'Doanh nghiệp đứng tên và thanh toán trực tiếp cho Meta/Google, toàn quyền kiểm soát chi tiêu.' },
        { title: 'Hình ảnh thật', text: 'Nội dung được sản xuất tại chính cơ sở của bạn để khách hàng có cảm nhận chân thực.' },
        { title: 'Tài sản thuộc về bạn', text: 'Fanpage, Zalo OA, kho ảnh/video gốc và tệp khách hàng thuộc quyền sở hữu của doanh nghiệp.' }
      ]
    }, { anim: 'up' }),
    B('dm-journey', 'journey', { kicker: 'Quy trình', title: 'Một chu kỳ marketing', lead: '', items: steps('marketing') }, { anim: 'up', bg: 'tint' }),
    B('dm-form', 'form', { title: 'Nhận tư vấn Digital Marketing', lead: 'DANAVA liên hệ lại trong ngày làm việc.', service: 'Digital Marketing', buttonLabel: 'Nhận tư vấn' }),
    B('dm-faq', 'faq', { title: 'Câu hỏi thường gặp', items: faqOf('marketing') }, { anim: 'up' }),
    B('dm-final', 'statement', { kicker: '', title: 'Bắt đầu kế hoạch marketing', accent: 'cho doanh nghiệp của bạn.', lead: '', buttonLabel: 'Nhận tư vấn', buttonHref: '#dang-ky', secondaryLabel: 'Xem Digital Marketing', secondaryHref: '/giai-phap/digital-marketing/' }, { anim: 'scale' })
  ];
}

/** Website & Landing Page: hồ sơ dịch vụ website + trang dịch vụ landing page, ảnh từ kho mẫu. */
function websiteBlocks(): PageBlock[] {
  const s = SERVICE_SEEDS.website;
  return [
    B('wl-hero', 'cHero', {
      badge: 'Tư vấn miễn phí', kicker: 'WEBSITE & LANDING PAGE', title: 'Website và landing page', accent: 'giúp khách tìm thấy và liên hệ bạn.',
      subtitle: '', lead: s.heroLead || '',
      image: '/assets/mau/web-doanh-nghiep.webp', image2: '', facts: t('Thiết kế theo thương hiệu', 'Ưu tiên điện thoại', 'Trang quản trị tiếng Việt', 'Form thu khách hàng'),
      primaryLabel: 'Nhận tư vấn', primaryHref: '#dang-ky', secondaryLabel: 'Xem kho mẫu', secondaryHref: '/mau-website/', countdown: false, layout: 'split'
    }, { anim: 'fade' }),
    B('wl-pains', 'pains', {
      kicker: 'Vấn đề', title: 'Website hiện tại có đang giữ chân khách?', lead: '',
      items: (s.problems || []).map(p => ({ title: p, text: '', icon: '' })), message: ''
    }, { anim: 'up', bg: 'tint' }),
    B('wl-showcase', 'showcase', {
      kicker: 'Kho mẫu', title: 'Mẫu website và landing page theo ngành', lead: 'Xem thêm trong kho mẫu Website và kho mẫu Landing Page.',
      items: [
        { image: '/assets/mau/web-doanh-nghiep.webp', title: 'Website doanh nghiệp', text: 'Giới thiệu doanh nghiệp, dịch vụ và đội ngũ, có biểu mẫu nhận yêu cầu tư vấn.' },
        { image: '/assets/mau/web-gym-spa.webp', title: 'Website phòng tập & spa', text: 'Thời khóa biểu, huấn luyện viên, gói tập và đăng ký trực tuyến.' },
        { image: '/assets/mau/gym-iron-forge.webp', title: 'Landing page phòng Gym', text: 'Trang đích một mục tiêu cho chiến dịch quảng cáo.' },
        { image: '/assets/mau/spa-bali.webp', title: 'Landing page Spa', text: 'Tải nhanh trên điện thoại, nút liên hệ nổi bật.' }
      ],
      buttonLabel: 'Xem kho mẫu Landing Page', buttonHref: '/mau-landing-page/'
    }, { anim: 'up' }),
    B('wl-benefits', 'benefits', {
      kicker: 'Bạn nhận được', title: 'Mỗi website đều có', lead: '',
      items: [
        { title: 'Thiết kế theo thương hiệu', text: '' }, { title: 'Tối ưu tốc độ và hiển thị trên điện thoại', text: '' },
        { title: 'Trang quản trị tiếng Việt', text: 'Tự đăng bài, đổi hình ảnh, cập nhật bảng giá mà không cần biết code.' },
        { title: 'Form thu thập khách hàng tiềm năng', text: '' }, { title: 'Nền tảng SEO kỹ thuật', text: 'Thẻ meta, OpenGraph, dữ liệu cấu trúc và sitemap.' }
      ]
    }, { anim: 'up', bg: 'tint' }),
    B('wl-journey', 'journey', { kicker: 'Quy trình', title: 'Từ brief đến bàn giao', lead: '', items: steps('website') }, { anim: 'up' }),
    B('wl-form', 'form', { title: 'Nhận tư vấn website / landing page', lead: 'DANAVA liên hệ lại trong ngày làm việc.', service: 'Website & Landing Page', buttonLabel: 'Nhận tư vấn' }),
    B('wl-faq', 'faq', { title: 'Câu hỏi thường gặp', items: faqOf('website') }, { anim: 'up' }),
    B('wl-final', 'statement', { kicker: '', title: 'Sẵn sàng làm mới website?', accent: '', lead: '', buttonLabel: 'Nhận tư vấn', buttonHref: '#dang-ky', secondaryLabel: 'Xem bảng giá', secondaryHref: '/bao-gia-web/' }, { anim: 'scale' })
  ];
}

/** Setup Gym: ba trụ cột + hành trình hội viên + quy trình của trang /giai-phap/setup-van-hanh-phong-gym/. */
function gymBlocks(): PageBlock[] {
  return [
    B('gy-hero', 'cHero', {
      badge: 'Tư vấn miễn phí', kicker: 'SETUP PHÒNG GYM', title: 'Setup và tự động hóa vận hành', accent: 'phòng gym của bạn.',
      subtitle: 'Mô hình, không gian, vận hành và truyền thông trước ngày mở cửa', lead: '[Một câu hỏi cho người chuẩn bị mở phòng tập]',
      image: '/assets/partners/covers/kien-gym-le-van-hien.webp', image2: '/assets/studio/app-01-trang-chu.webp', facts: t('Tư vấn mô hình kinh doanh', 'Thiết kế không gian 3D', 'Thiết bị & lắp đặt', 'DANAVA Studio', 'Marketing khai trương'),
      primaryLabel: 'Nhận tư vấn', primaryHref: '#dang-ky', secondaryLabel: 'Xem combo phòng tập', secondaryHref: '/combo-phong-tap/', countdown: false, layout: 'split'
    }, { anim: 'fade' }),
    B('gy-pillars', 'benefits', {
      kicker: 'Ba trụ cột', title: 'Từ mặt bằng trống đến hội viên đầu tiên', lead: '',
      items: [
        { title: 'Setup phòng gym', text: 'Khảo sát mặt bằng, khách hàng mục tiêu và ngân sách; đề xuất layout, thiết bị; bảng giá hội viên, gói PT và kế hoạch khai trương.' },
        { title: 'Vận hành & tự động hóa', text: 'Quản lý hội viên, gói tập, lớp và lịch PT trên DANAVA Studio; app hội viên đặt lịch, check-in QR; nhắc gia hạn.' },
        { title: 'Truyền thông & bán hàng', text: 'Landing page, Google Maps, hình ảnh và video thật; nội dung Facebook, TikTok, Zalo; quản lý khách tiềm năng (CRM).' }
      ]
    }, { anim: 'up', bg: 'tint' }),
    B('gy-lab', 'imageText', {
      title: 'Dựng thử phòng tập 3D', body: 'Nhập diện tích phòng, chỉnh ô gạch sàn, kéo thả máy móc và xem tổng chi phí thiết bị trước khi đầu tư.',
      image: '', imageSide: 'right', buttonLabel: 'Xem báo giá setup phòng gym', buttonHref: '/bao-gia-setup-phong-gym/'
    }, { anim: 'up' }),
    B('gy-journey', 'journey', {
      kicker: 'Hành trình hội viên', title: 'Vận hành sau khi mở cửa', lead: '',
      items: [
        { title: 'Tiếp nhận khách đăng ký', text: 'Kinh doanh nhận khách trên CRM và hẹn buổi tập thử.' },
        { title: 'Kích hoạt gói tập', text: 'Lễ tân ghi nhận giao dịch và hướng dẫn hội viên dùng app.' },
        { title: 'Đặt lịch và check-in', text: 'Hội viên chọn khung giờ và check-in bằng mã QR.' },
        { title: 'Nhắc gia hạn', text: 'App nhắc hội viên; nhân viên theo dõi gói sắp hết hạn.' }
      ]
    }, { anim: 'up', bg: 'tint' }),
    B('gy-process', 'agenda', {
      kicker: 'Quy trình', title: 'Bốn bước làm việc cùng DANAVA', lead: '',
      items: [
        { time: 'Bước 1', title: 'Khảo sát', text: 'Hiện trạng, mục tiêu và ngân sách của phòng tập.' },
        { time: 'Bước 2', title: 'Chốt phương án', text: 'Phạm vi, chi phí và các mốc bàn giao.' },
        { time: 'Bước 3', title: 'Triển khai', text: 'Setup, cấu hình DANAVA Studio, đào tạo và truyền thông.' },
        { time: 'Bước 4', title: 'Theo dõi', text: 'Lượt tập thử, gói đã bán, lượt tập và tỉ lệ gia hạn.' }
      ],
      total: ''
    }, { anim: 'up' }),
    B('gy-form', 'form', { title: 'Nhận tư vấn setup phòng gym', lead: 'Cho DANAVA biết diện tích, vị trí và ngân sách dự kiến.', service: 'Setup phòng Gym', buttonLabel: 'Nhận tư vấn' }),
    B('gy-final', 'statement', { kicker: '', title: 'Chuẩn bị mở phòng tập?', accent: 'Bắt đầu từ một buổi tư vấn.', lead: '', buttonLabel: 'Nhận tư vấn', buttonHref: '#dang-ky', secondaryLabel: 'Xem thiết bị gym', secondaryHref: '/thiet-bi-gym/' }, { anim: 'scale' })
  ];
}

/** AI & Automation: chỉ những phần đang có — Video AI, form → CRM, nhắc gia hạn / thông báo trên app DANAVA Studio. */
function aiBlocks(): PageBlock[] {
  return [
    B('ai-hero', 'cHero', {
      badge: 'Tư vấn miễn phí', kicker: 'AI & AUTOMATION', title: 'Để công cụ làm việc lặp lại,', accent: 'đội ngũ dành thời gian cho khách hàng.',
      subtitle: '', lead: '[Một câu hỏi về việc lặp lại mỗi ngày của khách hàng]',
      image: '/assets/studio/app-11-thong-bao.webp', image2: '', facts: t('Video AI', 'Khách tiềm năng về một đầu mối', 'Nhắc gia hạn tự động'),
      primaryLabel: 'Nhận tư vấn', primaryHref: '#dang-ky', secondaryLabel: '', secondaryHref: '', countdown: false, layout: 'split'
    }, { anim: 'fade' }),
    B('ai-pains', 'pains', {
      kicker: 'Vấn đề', title: 'Những việc lặp lại mỗi ngày', lead: '',
      items: [
        { title: 'Tin nhắn và đăng ký dễ bị bỏ sót', text: '', icon: 'members' },
        { title: 'Quên nhắc khách khi gói sắp hết hạn', text: '', icon: 'renew' },
        { title: 'Thiếu video để đăng đều đặn', text: '', icon: 'time' }
      ],
      message: ''
    }, { anim: 'up', bg: 'tint' }),
    B('ai-showcase', 'showcase', {
      kicker: 'Giải pháp', title: 'Tự động hóa ở đúng chỗ', lead: '',
      items: [
        { image: '', title: 'Video AI', text: 'Kịch bản sáng tạo, hình ảnh và chuyển động AI, giọng đọc tiếng Việt hoặc tiếng Anh, không cần buổi quay.' },
        { image: '/assets/studio/app-03-gia-han.webp', title: 'Nhắc gia hạn trên app hội viên', text: 'App nhắc hội viên; nhân viên theo dõi gói sắp hết hạn trên DANAVA Studio.' },
        { image: '/assets/studio/app-11-thong-bao.webp', title: 'Thông báo đến hội viên', text: 'Gửi thông báo trên app mang thương hiệu phòng tập.' }
      ],
      buttonLabel: 'Xem báo giá Video AI', buttonHref: '/bao-gia-quay-video/'
    }, { anim: 'up', bg: 'dark' }),
    B('ai-text', 'text', { title: '[Quy trình bạn muốn tự động hóa]', body: '[Mô tả phạm vi tư vấn — chỉ ghi những gì DANAVA thực sự triển khai]' }, { anim: 'up' }),
    B('ai-form', 'form', { title: 'Nhận tư vấn AI & Automation', lead: 'Cho DANAVA biết công việc nào đang tốn thời gian nhất.', service: 'AI & Automation', buttonLabel: 'Nhận tư vấn' }),
    B('ai-faq', 'faq', { title: 'Câu hỏi thường gặp', items: [{ q: '[Câu hỏi]', a: '[Trả lời]' }] }, { anim: 'up' }),
    B('ai-final', 'statement', { kicker: '', title: 'Bắt đầu từ một việc lặp lại', accent: '', lead: '', buttonLabel: 'Nhận tư vấn', buttonHref: '#dang-ky', secondaryLabel: '', secondaryHref: '' }, { anim: 'scale' })
  ];
}

/** Đăng ký sự kiện (trực tiếp): thông tin sự kiện để trống cho admin điền; đăng ký qua form → Khách hàng mới. */
function eventBlocks(): PageBlock[] {
  return [
    B('ev-hero', 'cHero', {
      badge: 'Đăng ký tham dự', kicker: 'DANAVA EVENT', title: '[Tên sự kiện]', accent: '[Thông điệp sự kiện]', subtitle: '', lead: '',
      image: '/assets/legacy/event-group.webp', image2: '', facts: t(PH.date, PH.time, PH.place),
      primaryLabel: 'Đăng ký tham dự', primaryHref: '#dang-ky', secondaryLabel: 'Xem chương trình', secondaryHref: '#chuong-trinh', countdown: false, layout: 'split'
    }, { anim: 'fade' }),
    B('ev-about', 'text', { title: 'Về sự kiện', body: '[Giới thiệu sự kiện: mục tiêu, người tham dự, điểm nổi bật]' }, { anim: 'up' }),
    B('ev-agenda', 'agenda', {
      kicker: 'Chương trình', title: 'Lịch trình sự kiện', lead: '',
      items: [{ time: '[Giờ]', title: 'Đón khách', text: '' }, { time: '[Giờ]', title: '[Phần chính]', text: '' }, { time: '[Giờ]', title: 'Giao lưu và kết nối', text: '' }],
      total: ''
    }, { anim: 'up', bg: 'tint', anchor: 'chuong-trinh' }),
    B('ev-speakers', 'speakers', {
      kicker: 'Khách mời', title: 'Diễn giả & khách mời',
      items: [{ image: '', name: '[Họ tên]', role: '[Chức danh]', company: '', bio: '', link: '', video: '' }]
    }, { anim: 'up' }),
    B('ev-gallery', 'gallery', { title: 'Hình ảnh sự kiện', images: [] }, { anim: 'up' }),
    B('ev-form', 'form', { title: 'Đăng ký tham dự', lead: 'DANAVA liên hệ qua Zalo / điện thoại để xác nhận thông tin tham dự.', service: '[Tên sự kiện]', buttonLabel: 'Đăng ký tham dự' }),
    B('ev-faq', 'faq', { title: 'Câu hỏi thường gặp', items: [{ q: 'Sự kiện có mất phí không?', a: '[Điền thông tin]' }, { q: 'Tôi có thể đi cùng người khác không?', a: '[Điền thông tin]' }] }, { anim: 'up' }),
    B('ev-final', 'statement', { kicker: '', title: 'Hẹn gặp bạn tại sự kiện', accent: '', lead: '', buttonLabel: 'Đăng ký tham dự', buttonHref: '#dang-ky', secondaryLabel: '', secondaryHref: '' }, { anim: 'scale' })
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
    id: 'workshop', label: 'Workshop', category: 'Workshop',
    desc: 'Buổi chia sẻ nhỏ: mở đầu, đối tượng, chương trình, diễn giả, quyền lợi, lịch buổi + form giữ chỗ (gắn một Workshop ở Webinar & Workshop), FAQ, kêu gọi.',
    doc: () => ({ ...blankDoc(workshopBlocks()), sticky: { label: 'Giữ chỗ', href: '#dang-ky' } })
  },
  {
    id: 'ra-mat', label: 'Product Launch', category: 'Ra mắt sản phẩm',
    desc: 'Ra mắt sản phẩm: mở đầu, vấn đề, tính năng (ảnh thật), trước & sau, video, form đăng ký trải nghiệm (vào Khách hàng mới), FAQ, kêu gọi.',
    doc: () => ({ ...blankDoc(launchBlocks()), sticky: { label: 'Đăng ký trải nghiệm', href: '#dang-ky' } })
  },
  {
    id: 'studio', label: 'DANAVA Studio', category: 'DANAVA Studio',
    desc: 'Giới thiệu DANAVA Studio bằng ảnh giao diện thật: vấn đề, tính năng, các bước triển khai, đơn vị đang dùng, form đăng ký demo, FAQ.',
    doc: () => ({
      ...blankDoc(studioBlocks()),
      seo: { title: 'DANAVA Studio — Phần mềm quản lý phòng Gym, Yoga, Pilates, Spa', description: SERVICE_SEEDS.studio.heroLead || '', image: '/assets/studio/dashboard.webp', canonical: '', noindex: false },
      sticky: { label: 'Đăng ký demo', href: '#dang-ky' }
    })
  },
  {
    id: 'digital-marketing', label: 'Digital Marketing', category: 'Digital Marketing',
    desc: 'Dịch vụ Digital Marketing: vấn đề, cam kết tài sản thuộc về khách hàng, chu kỳ marketing, form nhận tư vấn, FAQ.',
    doc: () => ({ ...blankDoc(marketingBlocks()), sticky: { label: 'Nhận tư vấn', href: '#dang-ky' } })
  },
  {
    id: 'website', label: 'Website & Landing Page', category: 'Website & Landing Page',
    desc: 'Thiết kế website / landing page: vấn đề, kho mẫu theo ngành, những gì nhận được, quy trình, form nhận tư vấn, FAQ.',
    doc: () => ({ ...blankDoc(websiteBlocks()), sticky: { label: 'Nhận tư vấn', href: '#dang-ky' } })
  },
  {
    id: 'setup-gym', label: 'Setup Gym', category: 'Setup Gym',
    desc: 'Setup phòng gym: ba trụ cột (setup, vận hành, truyền thông), dựng phòng 3D, hành trình hội viên, quy trình, form nhận tư vấn.',
    doc: () => ({ ...blankDoc(gymBlocks()), sticky: { label: 'Nhận tư vấn', href: '#dang-ky' } })
  },
  {
    id: 'ai-automation', label: 'AI & Automation', category: 'AI & Automation',
    desc: 'Tự động hóa việc lặp lại: Video AI, nhắc gia hạn và thông báo trên app DANAVA Studio, form nhận tư vấn. Phạm vi cụ thể để trống cho admin điền.',
    doc: () => ({ ...blankDoc(aiBlocks()), sticky: { label: 'Nhận tư vấn', href: '#dang-ky' } })
  },
  {
    id: 'su-kien', label: 'Event Registration', category: 'Sự kiện',
    desc: 'Đăng ký sự kiện trực tiếp: mở đầu, giới thiệu, lịch trình, khách mời, bộ ảnh, form đăng ký tham dự (vào Khách hàng mới), FAQ.',
    doc: () => ({ ...blankDoc(eventBlocks()), sticky: { label: 'Đăng ký tham dự', href: '#dang-ky' } })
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
