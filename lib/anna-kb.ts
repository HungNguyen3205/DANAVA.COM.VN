/**
 * Kho tri thức ANNA (phần thuần, không đụng database — dùng được ở test, API và trình duyệt).
 * Theo tài liệu "Kho tri thức DANAVA Solutions và trợ lý ANNA" (bản 0.1, 06/12/2026):
 *  - mỗi bài có mã, nguồn, phiên bản, người phụ trách, phạm vi (công khai / nội bộ), trạng thái duyệt và thời hạn hiệu lực;
 *  - ANNA CHỈ dùng bài đã duyệt, đang trong hiệu lực; website công khai chỉ đọc bài "công khai";
 *  - bản đang soạn (json) tách khỏi bản đã duyệt (live): sửa bài đã duyệt không làm ANNA mất bài cho tới khi duyệt lại.
 * Lưu trữ: lib/anna-kb-db.ts. Quản trị: components/admin/AnnaKbScreen.tsx. Dùng khi trả lời: lib/anna-server.ts.
 */

export type KbAudience = 'public' | 'internal';
export const KB_AUDIENCES: Record<KbAudience, string> = { public: 'Công khai (khách trên website)', internal: 'Nội bộ (nhân viên đăng nhập)' };

/** Nội dung một bài (bản đang soạn hoặc bản đã duyệt). */
export type KbArticle = {
  /** Mã bài, ví dụ STUDIO-001 (chữ in hoa, số, gạch ngang) — cũng là khóa chính */
  id: string;
  title: string;
  /** Sản phẩm/dịch vụ liên quan, ví dụ danava-studio, website, su-kien, danava-go, cong-ty */
  product: string;
  language: 'vi';
  audience: KbAudience;
  /** Vai trò chủ bài, ví dụ chu-san-pham-studio */
  ownerRole: string;
  /** Câu hỏi thường gặp (mỗi dòng một cách hỏi) — giúp tìm đúng bài */
  questions: string[];
  /** Nội dung bài: kiến thức để ANNA đọc hiểu rồi trả lời bằng lời của mình */
  answer: string;
  /** Điều kiện áp dụng */
  conditions: string;
  /** Khi nào chuyển người phụ trách */
  handoff: string;
  /** Nguồn: đường dẫn trên website (/...) , URL hoặc tên tài liệu gốc có phiên bản */
  sourceRef: string;
  /** YYYY-MM-DD, trống = không giới hạn */
  effectiveFrom: string;
  expiresAt: string;
  tags: string[];
  /** Phần câu hỏi / thẻ do AI tự tạo từ nội dung (lib/anna-enrich.ts). Sửa nội dung thì AI tạo lại phần này, phần người viết giữ nguyên. */
  ai?: { questions: string[]; tags: string[] };
};

/** Thông tin duyệt gắn với bản đã duyệt. */
export type KbReview = { version: number; reviewedBy: string; reviewedAt: number };

/** Một dòng trong kho: bản đang soạn + bản đã duyệt (nếu có). */
export type KbRecord = {
  draft: KbArticle;
  live: (KbArticle & KbReview) | null;
  updatedAt: number;
  updatedBy: string;
};

export type KbStatus = 'draft' | 'approved' | 'changed';
export const KB_STATUS: Record<KbStatus, { label: string; tone: string }> = {
  draft: { label: 'Nháp, ANNA chưa dùng', tone: 'amber' },
  approved: { label: 'ANNA đang dùng', tone: 'green' },
  changed: { label: 'Có bản sửa chờ duyệt', tone: 'blue' }
};

export const KB_LIMITS = { title: 200, field: 4000, answer: 6000, questions: 30, question: 300, tags: 20, tag: 40, items: 2000 };
const ID = /^[A-Z0-9][A-Z0-9-]{1,38}[A-Z0-9]$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const SLUG = /^[a-z0-9-]{0,60}$/;

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/\r\n/g, '\n').trim().slice(0, max) : '');
const lines = (v: unknown, max: number, each: number) =>
  (Array.isArray(v) ? v : typeof v === 'string' ? v.split('\n') : [])
    .map(x => text(x, each)).filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).slice(0, max);

/** Làm sạch dữ liệu bài gửi lên từ admin. Trả về chuỗi lỗi (tiếng Việt) nếu không hợp lệ. */
export function cleanArticle(input: unknown): KbArticle | string {
  const x = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const id = text(x.id, 40).toUpperCase();
  if (!ID.test(id)) return 'Mã bài gồm chữ in hoa, số và dấu gạch ngang, 3–40 ký tự (ví dụ STUDIO-001).';
  const title = text(x.title, KB_LIMITS.title);
  if (!title) return 'Thiếu tiêu đề bài.';
  const answer = text(x.answer, KB_LIMITS.answer);
  if (!answer) return 'Thiếu nội dung bài.';
  const product = text(x.product, 60).toLowerCase();
  if (!SLUG.test(product)) return 'Mã sản phẩm chỉ gồm chữ thường không dấu, số và gạch ngang.';
  const ownerRole = text(x.ownerRole, 60).toLowerCase();
  if (!SLUG.test(ownerRole)) return 'Vai trò chủ bài chỉ gồm chữ thường không dấu, số và gạch ngang.';
  const effectiveFrom = text(x.effectiveFrom, 10);
  const expiresAt = text(x.expiresAt, 10);
  if (effectiveFrom && !DATE.test(effectiveFrom)) return 'Ngày hiệu lực không đúng dạng YYYY-MM-DD.';
  if (expiresAt && !DATE.test(expiresAt)) return 'Ngày hết hạn không đúng dạng YYYY-MM-DD.';
  if (effectiveFrom && expiresAt && expiresAt < effectiveFrom) return 'Ngày hết hạn phải sau ngày hiệu lực.';
  const ai = x.ai && typeof x.ai === 'object' ? x.ai as Record<string, unknown> : null;
  return {
    id, title, product,
    language: 'vi',
    audience: x.audience === 'internal' ? 'internal' : 'public',
    ownerRole,
    questions: lines(x.questions, KB_LIMITS.questions, KB_LIMITS.question),
    answer,
    conditions: text(x.conditions, KB_LIMITS.field),
    handoff: text(x.handoff, KB_LIMITS.field),
    sourceRef: text(x.sourceRef, 500),
    effectiveFrom, expiresAt,
    tags: lines(x.tags, KB_LIMITS.tags, KB_LIMITS.tag).map(t => t.toLowerCase()),
    ...(ai ? { ai: { questions: lines(ai.questions, KB_LIMITS.questions, KB_LIMITS.question), tags: lines(ai.tags, KB_LIMITS.tags, KB_LIMITS.tag) } } : {})
  };
}

/** So sánh nội dung (bỏ qua thông tin duyệt) để biết bản soạn có khác bản đã duyệt. */
const CONTENT_KEYS: (keyof KbArticle)[] = ['id', 'title', 'product', 'language', 'audience', 'ownerRole', 'questions', 'answer', 'conditions', 'handoff', 'sourceRef', 'effectiveFrom', 'expiresAt', 'tags'];
export function sameContent(a: KbArticle, b: KbArticle) {
  return CONTENT_KEYS.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
}

export function kbStatus(r: Pick<KbRecord, 'draft' | 'live'>): KbStatus {
  if (!r.live) return 'draft';
  return sameContent(r.draft, r.live) ? 'approved' : 'changed';
}

/** Ngày hôm nay theo giờ Việt Nam, dạng YYYY-MM-DD. */
export function vnToday(now = Date.now()) {
  return new Date(now + 7 * 3600_000).toISOString().slice(0, 10);
}

/** Bài đã duyệt có đang trong thời hạn hiệu lực không. */
export function inEffect(a: Pick<KbArticle, 'effectiveFrom' | 'expiresAt'>, today = vnToday()) {
  return (!a.effectiveFrom || a.effectiveFrom <= today) && (!a.expiresAt || a.expiresAt >= today);
}

/** Bài ANNA được dùng: đã duyệt, đúng phạm vi, còn hiệu lực. Website công khai KHÔNG BAO GIỜ nhận bài nội bộ. */
export function usableArticles(records: Pick<KbRecord, 'live'>[], audience: 'public' | 'all', today = vnToday()) {
  return records
    .map(r => r.live)
    .filter((a): a is KbArticle & KbReview => !!a && (audience === 'all' || a.audience === 'public') && inEffect(a, today));
}

/* ------------------------------------------------------------ Tìm kiếm tiếng Việt (có dấu / không dấu) */

/** Chữ thường, bỏ dấu tiếng Việt (đ → d), chỉ giữ chữ và số. */
export function fold(s: string) {
  return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ').trim();
}

/** Từ quá phổ biến, không giúp phân biệt bài. */
const STOP = new Set(('toi ban minh cho cua la va co khong nao gi the nhu duoc can muon hoi voi de thi ma nhe a oi a ah vay sao lam mot cac nhung nay do khi rat cung con da dang se bi o tai tu ra vao len xuong hay hoac neu vi nen thi').split(' '));

export function terms(s: string) {
  const words = fold(s).split(' ').filter(w => w && !STOP.has(w));
  // Thêm cặp từ liền nhau: "co so", "lich lop", "app hoi vien" khớp chính xác hơn từng chữ lẻ
  const out = [...words];
  for (let i = 0; i + 1 < words.length; i++) out.push(`${words[i]} ${words[i + 1]}`);
  return out;
}

/** Một mục đã tách từ để chấm điểm: mỗi trường có trọng số riêng. */
export type Indexed = { fields: { w: number; t: string[]; c?: Map<string, number> }[] };
const countOf = (f: Indexed['fields'][number]) => {
  if (!f.c) { f.c = new Map(); for (const t of f.t) f.c.set(t, (f.c.get(t) || 0) + 1); }
  return f.c;
};
/** Số mục chứa mỗi từ — tính một lần cho mỗi danh sách (danh sách đoạn tài liệu được giữ trong bộ nhớ đệm). */
const dfCache = new WeakMap<Indexed[], Map<string, number>>();
function docFreq(docs: Indexed[]) {
  let df = dfCache.get(docs);
  if (!df) {
    df = new Map();
    for (const d of docs) for (const t of new Set(d.fields.flatMap(f => f.t))) df.set(t, (df.get(t) || 0) + 1);
    dfCache.set(docs, df);
  }
  return df;
}
const indexOf = (a: KbArticle): Indexed => ({
  fields: [
    { w: 3, t: terms(`${a.title} ${a.tags.join(' ')}`) },
    { w: 2.5, t: terms(a.questions.join(' ')) },
    { w: 1, t: terms(`${a.answer} ${a.conditions} ${a.product.replace(/-/g, ' ')}`) }
  ]
});

/**
 * Xếp hạng theo câu hỏi (kiểu BM25 rút gọn, đủ cho vài nghìn mục trong bộ nhớ). Trả về chỉ số mục + điểm,
 * chỉ mục có điểm ≥ minScore, nhiều nhất `limit` mục. Dùng chung cho bài trả lời và đoạn tài liệu.
 */
export function rankIndexed(docs: Indexed[], query: string, limit = 5, minScore = 1): { index: number; score: number }[] {
  const q = [...new Set(terms(query))];
  if (!q.length || !docs.length) return [];
  const df = docFreq(docs);
  const n = docs.length;
  return docs
    .map((d, index) => {
      let score = 0, pairs = 0, singles = 0;
      for (const t of q) {
        const idf = Math.log(1 + (n - (df.get(t) || 0) + 0.5) / ((df.get(t) || 0) + 0.5));
        let tf = 0;
        for (const f of d.fields) { const c = countOf(f).get(t) || 0; if (c) tf += f.w * (c / (c + 1.2)) * 2.2; }
        if (!tf) continue;
        // Cặp từ khớp đáng giá hơn từ lẻ
        if (t.includes(' ')) pairs++; else singles++;
        score += tf * idf * (t.includes(' ') ? 1.6 : 1);
      }
      // Tiếng Việt ghép nghĩa theo cặp âm tiết: một chữ lẻ trùng ("thời" trong "thời gian") chưa đủ để coi là cùng chủ đề
      return { index, score: pairs || singles >= 2 ? score : 0 };
    })
    .filter(x => x.score >= minScore)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export function searchArticles<T extends KbArticle>(articles: T[], query: string, limit = 5, minScore = 1): { article: T; score: number }[] {
  return rankIndexed(articles.map(indexOf), query, limit, minScore).map(h => ({ article: articles[h.index], score: h.score }));
}

/** Đường dẫn khách mở được nằm ở đầu ô nguồn (bỏ ghi chú nội bộ phía sau). */
const sourceLink = (s: string) => /^(\/(?!\/)\S*|https?:\/\/\S+)/.exec(s)?.[0] || '';

/** Phần tài liệu đưa cho AI cùng câu hỏi. */
export function articlesForPrompt(list: KbArticle[]) {
  return list.map(a => [
    `### ${a.title} [${a.id}]`,
    a.questions.length ? `Khách hay hỏi: ${a.questions.join(' | ')}` : '',
    `Nội dung: ${a.answer}`,
    a.conditions ? `Điều kiện áp dụng: ${a.conditions}` : '',
    a.handoff ? `Khi nào chuyển người phụ trách: ${a.handoff}` : '',
    sourceLink(a.sourceRef) ? `Trang xem thêm: ${sourceLink(a.sourceRef)}` : '',
    a.expiresAt ? `Hiệu lực đến: ${a.expiresAt}` : ''
  ].filter(Boolean).join('\n')).join('\n\n');
}

/* ------------------------------------------------------------ Bộ bài mồi (bản nháp chờ duyệt) */

const seed = (a: Partial<KbArticle> & Pick<KbArticle, 'id' | 'title' | 'product' | 'audience' | 'ownerRole' | 'answer'>): KbArticle => ({
  language: 'vi', questions: [], conditions: '', handoff: '', sourceRef: '', effectiveFrom: '', expiresAt: '', tags: [], ...a
});

/**
 * 8 bài mồi trong "Bộ bài mồi cho ANNA · DANAVA Solutions". Nhập ở trạng thái NHÁP: người phụ trách kiểm tra,
 * gắn nguồn chính thức rồi mới duyệt. Không tự duyệt.
 */
export const KB_SEED: KbArticle[] = [
  seed({
    id: 'COMPANY-001', title: 'DANAVA Solutions là ai?', product: 'cong-ty', audience: 'public', ownerRole: 'ban-lanh-dao',
    questions: ['DANAVA Solutions là công ty gì?', 'DANAVA làm những gì?', 'Ai sáng lập DANAVA?'],
    answer: 'DANAVA Solutions do ông Lê Tấn Thành sáng lập, phát triển giải pháp phần mềm và chuyển đổi số cho doanh nghiệp. Bạn có thể hỏi ANNA về phần mềm quản lý phòng tập, website, tổ chức sự kiện hoặc số hóa vận hành nhà xe.',
    sourceRef: 'Hồ sơ công ty và danh mục dịch vụ chính thức (cần gắn)', tags: ['cong ty', 'gioi thieu']
  }),
  seed({
    id: 'STUDIO-001', title: 'Gói DANAVA Studio nào phù hợp với tôi?', product: 'danava-studio', audience: 'public', ownerRole: 'chu-san-pham-studio',
    questions: ['Gói DANAVA Studio nào hợp với phòng tập của tôi?', 'Tôi có hai cơ sở Pilates, nên dùng gói nào?', 'Quản lý nhiều cơ sở dùng gói nào?', 'Cho hội viên tự đặt lịch thì chọn gói nào?'],
    answer: 'DANAVA Studio hỗ trợ quản lý hội viên, gói tập, lịch lớp và check-in cho Gym, Yoga, Pilates, bể bơi và Spa. Bạn đang vận hành bộ môn nào và có bao nhiêu cơ sở? ANNA sẽ dựa trên nhu cầu như app hội viên, đặt lịch hoặc quản lý nhiều cơ sở để tìm gói phù hợp.',
    conditions: 'Chỉ nêu đích danh gói, tính năng theo gói và ưu đãi khi có bảng đối chiếu đang hiệu lực.',
    handoff: 'Khi khách cần xác nhận tính năng chưa có trong ma trận gói, ưu đãi hoặc giá chính thức.',
    sourceRef: '/giai-phap/danava-studio/ · ma trận gói, bảng giá hiện hành (cần gắn)', tags: ['studio', 'goi', 'pilates', 'gym', 'yoga', 'nhieu co so', 'dat lich']
  }),
  seed({
    id: 'STUDIO-002', title: 'App hội viên giúp khách làm gì?', product: 'danava-studio', audience: 'public', ownerRole: 'chu-san-pham-studio',
    questions: ['App hội viên có những gì?', 'Hội viên có tự đặt lịch trên app được không?', 'Có làm app mang thương hiệu riêng không?'],
    answer: 'App hội viên có thể hỗ trợ xem gói tập, đăng ký hoặc đặt lịch tùy cách phòng tập cấu hình. Nếu bạn cần ứng dụng mang thương hiệu riêng, ANNA có thể ghi nhận nhu cầu để DANAVA tư vấn phạm vi triển khai.',
    handoff: 'Khi khách cần app mang thương hiệu riêng hoặc tích hợp đặc thù.',
    sourceRef: 'Tài liệu app hội viên và chính sách triển khai theo gói (cần gắn)', tags: ['studio', 'app hoi vien', 'dat lich']
  }),
  seed({
    id: 'WEB-001', title: 'Làm website cần chuẩn bị gì?', product: 'website', audience: 'public', ownerRole: 'website',
    questions: ['Làm website cần chuẩn bị những gì?', 'Muốn làm website thì bắt đầu thế nào?'],
    answer: 'Bạn có thể chuẩn bị tên thương hiệu, logo nếu đã có, mô tả dịch vụ, hình ảnh, thông tin liên hệ và tên miền đang dùng. Website của bạn chủ yếu dùng để giới thiệu, nhận đăng ký hay bán hàng? Bạn cần đưa website vào sử dụng khi nào?',
    handoff: 'Khi khách cần tích hợp riêng hoặc hỏi thời gian, giá cụ thể.',
    sourceRef: 'Checklist tiếp nhận dự án website (cần gắn)', tags: ['website', 'chuan bi', 'ten mien', 'logo']
  }),
  seed({
    id: 'EVENT-001', title: 'Tôi cần tư vấn tổ chức sự kiện', product: 'su-kien', audience: 'public', ownerRole: 'media-su-kien',
    questions: ['Tôi cần tư vấn tổ chức sự kiện', 'Tổ chức workshop 80 khách', 'DANAVA có tổ chức sự kiện không?'],
    answer: 'Bạn dự định tổ chức sự kiện gì và vào thời gian nào? ANNA có thể ghi nhận địa điểm, số khách, ngân sách dự kiến và hạng mục cần hỗ trợ để đội sự kiện phản hồi.',
    sourceRef: 'Danh mục hạng mục cung cấp và biểu mẫu tiếp nhận (cần gắn)', tags: ['su kien', 'workshop', 'to chuc']
  }),
  seed({
    id: 'GO-001', title: 'DANAVA Go hỗ trợ nhà xe như thế nào?', product: 'danava-go', audience: 'public', ownerRole: 'danava-go',
    questions: ['DANAVA Go là gì?', 'Phần mềm cho nhà xe', 'Nhà xe muốn mở kênh đặt vé trực tiếp'],
    answer: 'DANAVA Go hướng đến ba nhóm sử dụng gồm khách đặt vé, tài xế và đội quản lý nhà xe. Nhà xe đang cần ưu tiên mở kênh đặt vé trực tiếp hay quản lý lịch chạy và đơn đặt vé?',
    handoff: 'Chuyển đội Go xác nhận tích hợp thanh toán, kênh thông báo và điều khoản thương mại.',
    sourceRef: '/giai-phap/danava-go/ · tình trạng triển khai từng chức năng (cần gắn)', tags: ['danava go', 'nha xe', 'dat ve']
  }),
  seed({
    id: 'SALES-001', title: 'Bàn giao khách từ ANNA cho Sales', product: 'kinh-doanh', audience: 'internal', ownerRole: 'kinh-doanh',
    questions: ['Quy trình nhận khách từ ANNA', 'Sales xử lý yêu cầu từ chat thế nào?'],
    answer: 'Bản ghi gồm dịch vụ, nhu cầu, tên và kênh liên hệ khách chọn. Gắn nhóm phụ trách theo dịch vụ. Sales kiểm tra yêu cầu trùng, bổ sung thông tin cần thiết và cập nhật trạng thái trong CRM. Chuyển chủ sản phẩm xác nhận những câu hỏi về tính năng hoặc tích hợp chưa có nguồn.',
    sourceRef: 'Quy trình CRM và danh sách nhóm phụ trách đã duyệt (cần gắn)', tags: ['sales', 'ban giao', 'crm']
  }),
  seed({
    id: 'SUPPORT-001', title: 'Xử lý khi ANNA chưa sẵn sàng', product: 'ky-thuat', audience: 'internal', ownerRole: 'ky-thuat',
    questions: ['ANNA báo Trợ lý AI chưa sẵn sàng', 'Chat ANNA bị lỗi'],
    answer: 'Ghi lại thời điểm, thiết bị, mã yêu cầu và trạng thái phản hồi. Kiểm tra kết nối giao diện đến máy chủ, trạng thái cấu hình nhà cung cấp AI và truy vấn nguồn tri thức. Sau khi sửa, thử câu tư vấn Studio, Báo giá nhanh và gửi yêu cầu trên điện thoại.',
    conditions: 'Không đưa khóa API hoặc nội dung hội thoại có dữ liệu cá nhân vào bài tri thức.',
    sourceRef: 'Runbook hệ thống và log thử nghiệm (cần gắn)', tags: ['ky thuat', 'loi', 'chua san sang']
  })
];
