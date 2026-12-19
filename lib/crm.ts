/**
 * CRM khách hàng (Quản trị → Khách hàng → Hồ sơ khách hàng). Dùng chung cho API và giao diện.
 * Mỗi khách hàng: thông tin liên hệ + sản phẩm/dịch vụ đã mua (thời hạn từng sản phẩm) + hợp đồng (file riêng tư) + nhật ký chăm sóc.
 * Dữ liệu NỘI BỘ ở bảng crm_customers (lib/crm-db.ts), không nằm trong nội dung website công khai.
 */
import { LADI_FILE_ID, LADI_FILES_PER_DOC, normalizeUrl, type LadiFile } from './ladi-sites.ts';

export { formatVnd, daysLeft } from './ladi-sites.ts';
export type CrmFile = LadiFile;

/** Báo "sắp hết hạn" trước bao nhiêu ngày */
export const CRM_SOON_DAYS = 30;
export const CRM_MAX = 5000;
export const CRM_LIMITS = { items: 100, contracts: 50, notes: 300, docs: 60, invoices: 300 } as const;

export const CRM_KIND = {
  company: { label: 'Doanh nghiệp' },
  person: { label: 'Cá nhân' }
} as const;
export type CrmKind = keyof typeof CRM_KIND;

export const CRM_CYCLE = {
  month: { label: 'Theo tháng', short: '/tháng', months: 1 },
  quarter: { label: 'Theo quý', short: '/quý', months: 3 },
  year: { label: 'Theo năm', short: '/năm', months: 12 },
  once: { label: 'Trả một lần', short: '', months: 0 }
} as const;
export type CrmCycle = keyof typeof CRM_CYCLE;

export const CRM_CONTRACT_STATUS = {
  drafting: { label: 'Đang soạn', tone: 'warning' },
  sent: { label: 'Đã gửi khách', tone: 'info' },
  signed: { label: 'Đã ký', tone: 'success' },
  ended: { label: 'Đã thanh lý', tone: 'neutral' },
  cancelled: { label: 'Đã huỷ', tone: 'danger' }
} as const;
export type CrmContractStatus = keyof typeof CRM_CONTRACT_STATUS;

/** Trạng thái một sản phẩm/dịch vụ khách đang dùng (tính theo ngày hết hạn). */
export const CRM_ITEM_STATE = {
  active: { label: 'Đang sử dụng', tone: 'success' },
  forever: { label: 'Không thời hạn', tone: 'info' },
  soon: { label: 'Sắp hết hạn', tone: 'warning' },
  expired: { label: 'Đã hết hạn', tone: 'danger' },
  stopped: { label: 'Đã ngừng', tone: 'neutral' }
} as const;
export type CrmItemState = keyof typeof CRM_ITEM_STATE;

/** Trạng thái khách hàng (để lọc danh sách). */
export const CRM_STATE = {
  expired: { label: 'Có sản phẩm hết hạn', short: 'Đã hết hạn', tone: 'danger' },
  soon: { label: 'Sắp hết hạn', short: 'Sắp hết hạn', tone: 'warning' },
  active: { label: 'Đang sử dụng', short: 'Đang sử dụng', tone: 'success' },
  none: { label: 'Chưa có sản phẩm', short: 'Chưa có sản phẩm', tone: 'neutral' },
  stopped: { label: 'Ngừng sử dụng', short: 'Ngừng sử dụng', tone: 'neutral' }
} as const;
export type CrmState = keyof typeof CRM_STATE;

/**
 * Bước chăm sóc khách. Khách mới đi qua các cột CRM_BOARD; khách đã dùng dịch vụ ở bước "Khách thân thiết".
 * Mỗi bước có việc cần làm gợi ý (CRM_CARE); việc đã làm lưu ở `care`.
 */
export const CRM_STAGE = {
  moi: { label: 'Mới', phase: 'truoc', tone: 'info' },
  'tu-van': { label: 'Đã liên hệ', phase: 'truoc', tone: 'info' },
  'hen-demo': { label: 'Hẹn demo', phase: 'truoc', tone: 'info' },
  'dung-thu': { label: 'Dùng thử', phase: 'truoc', tone: 'warning' },
  chot: { label: 'Đã chốt', phase: 'trong', tone: 'success' },
  // Bước của quy trình cũ: giữ để đọc hồ sơ đã lưu
  'bao-gia': { label: 'Đã gửi báo giá', phase: 'truoc', tone: 'warning' },
  'dam-phan': { label: 'Đàm phán · chờ chốt', phase: 'truoc', tone: 'warning' },
  'thuc-hien': { label: 'Đang thực hiện', phase: 'trong', tone: 'navy' },
  'ban-giao': { label: 'Nghiệm thu · bàn giao', phase: 'trong', tone: 'navy' },
  'than-thiet': { label: 'Khách thân thiết', phase: 'sau', tone: 'success' },
  'that-bai': { label: 'Không thành', phase: 'truoc', tone: 'neutral' }
} as const;
export type CrmStage = keyof typeof CRM_STAGE;
/** Cột của bảng Khách hàng mới (components/admin/CrmNewCustomers.tsx). */
export const CRM_BOARD: CrmStage[] = ['moi', 'tu-van', 'hen-demo', 'dung-thu', 'chot', 'that-bai'];
/** Thứ tự bước kế tiếp: chốt và bàn giao xong thì rời bảng, thành khách thân thiết. */
export const CRM_FLOW: CrmStage[] = ['moi', 'tu-van', 'hen-demo', 'dung-thu', 'chot', 'than-thiet'];

/** Mức quan tâm của khách mới */
export const CRM_HEAT = { nong: 'Nóng', am: 'Ấm', lanh: 'Lạnh' } as const;
export type CrmHeat = keyof typeof CRM_HEAT;

/** Việc chăm sóc gợi ý cho từng bước (mã ổn định để đánh dấu đã làm). */
export const CRM_CARE: Record<CrmStage, [string, string][]> = {
  moi: [['goi-24h', 'Gọi / nhắn Zalo trong 24 giờ'], ['nhu-cau', 'Ghi rõ nhu cầu, ngân sách, thời hạn'], ['ho-so-nl', 'Gửi hồ sơ năng lực DANAVA']],
  'tu-van': [['hen-gap', 'Hẹn gặp / gọi video tư vấn'], ['de-xuat', 'Gửi đề xuất phương án'], ['mau', 'Gửi mẫu / dự án tương tự']],
  'bao-gia': [['gui-bg', 'Tải báo giá (PDF/Word) lên hồ sơ và gửi khách'], ['nhac-3d', 'Hỏi lại sau 3 ngày'], ['sua-bg', 'Cập nhật báo giá theo góp ý']],
  'dam-phan': [['dieu-khoan', 'Thống nhất phạm vi, tiến độ, thanh toán'], ['hop-dong', 'Soạn và gửi hợp đồng'], ['dat-coc', 'Nhận đặt cọc / ký hợp đồng']],
  'hen-demo': [['xac-nhan', 'Xác nhận lịch demo với khách'], ['chuan-bi', 'Chuẩn bị nội dung theo nhu cầu'], ['sau-demo', 'Hỏi góp ý sau demo']],
  'dung-thu': [['tai-khoan', 'Cấp tài khoản và hướng dẫn dùng thử'], ['gui-bg', 'Tải báo giá (PDF/Word) lên hồ sơ và gửi khách'], ['hoi-tham', 'Hỏi thăm sau 3 ngày dùng thử']],
  chot: [['hop-dong', 'Ký hợp đồng / nhận đặt cọc'], ['dich-vu', 'Thêm dịch vụ và thời hạn vào hồ sơ'], ['huong-dan', 'Bàn giao, hướng dẫn sử dụng']],
  'thuc-hien': [['kick-off', 'Họp khởi động, thống nhất đầu mối'], ['tien-do', 'Báo tiến độ hằng tuần'], ['nghiem-thu-gd', 'Duyệt từng giai đoạn với khách']],
  'ban-giao': [['nghiem-thu', 'Nghiệm thu, ký biên bản'], ['huong-dan', 'Hướng dẫn sử dụng, bàn giao tài khoản'], ['thu-du', 'Thu đủ thanh toán']],
  'than-thiet': [['cs-7', 'Hỏi thăm sau 7 ngày'], ['cs-30', 'Chăm sóc sau 30 ngày, hỗ trợ phát sinh'], ['nhan-xet', 'Xin nhận xét / cho phép đăng dự án'], ['gioi-thieu', 'Mời giới thiệu khách mới'], ['gia-han', 'Nhắc gia hạn trước hạn 30 ngày']],
  'that-bai': [['ly-do', 'Ghi lý do chưa thành công'], ['hen-lai', 'Hẹn liên hệ lại sau 3 tháng']]
};

/** Bước hiện tại: hồ sơ cũ chưa có bước → có dịch vụ là khách thân thiết, chưa có là khách mới. */
export const stageOf = (c: Pick<CrmInput, 'stage' | 'items'>): CrmStage => c.stage || (c.items.length ? 'than-thiet' : 'moi');

/** Cột trên bảng Khách hàng mới; null = khách đang dùng dịch vụ, không còn trên bảng. Bước báo giá / đàm phán cũ nằm ở "Đã liên hệ". */
export function boardOf(c: Pick<CrmInput, 'stage' | 'items'>): CrmStage | null {
  const s = stageOf(c);
  if (s === 'bao-gia' || s === 'dam-phan') return 'tu-van';
  return CRM_BOARD.includes(s) ? s : null;
}

/**
 * Đã là khách hàng (hiện trong Hồ sơ khách hàng và số liệu Tổng quan): đã chốt, đã rời bảng Khách hàng mới, hoặc đã có dịch vụ trong hồ sơ.
 * Khách mới chưa chốt chỉ nằm trên bảng Khách hàng mới.
 */
export function isCustomer(c: Pick<CrmInput, 'stage' | 'items'>): boolean {
  const s = boardOf(c);
  return s === null || s === 'chot' || c.items.length > 0;
}

/** Gợi ý tên sản phẩm khi nhập (vẫn gõ tên khác được). */
export const CRM_PRODUCT_HINTS = ['DANAVA Studio', 'DANAVA GO', 'Website', 'Landing page', 'Tên miền', 'Hosting', 'Email doanh nghiệp', 'Marketing & Truyền thông', 'Quảng cáo', 'Tổ chức sự kiện', 'Bảo trì website'];

export type CrmItem = {
  id: string;
  /** Tên sản phẩm / dịch vụ */
  name: string;
  /** Gói, phiên bản, tên miền… */
  plan: string;
  /** Link sản phẩm đã giao (website, app, Google Drive…), '' = không có */
  link: string;
  /** Hợp đồng liên quan ('' = chưa gắn) */
  contractId: string;
  /** Giá mỗi chu kỳ (VNĐ) */
  price: number;
  cycle: CrmCycle;
  /** YYYY-MM-DD */
  start: string;
  /** Ngày hết hạn YYYY-MM-DD, '' = không thời hạn */
  end: string;
  /** Khách đã ngừng dùng / không gia hạn */
  stopped: boolean;
  /** Số tiền khách còn nợ của kỳ hiện tại (VNĐ), 0 = đã thu đủ */
  owed: number;
  note: string;
  /** Mốc nhắc gia hạn đã gửi email: "<ngày hết hạn>|<số ngày>" ('' = chưa nhắc). Đổi ngày hết hạn (gia hạn) → tính lại từ đầu. */
  reminded: string;
};

export type CrmContract = {
  id: string;
  number: string;
  title: string;
  status: CrmContractStatus;
  /** Ngày ký */
  signed: string;
  /** Hiệu lực từ … đến … */
  start: string;
  end: string;
  /** Giá trị hợp đồng (VNĐ) */
  value: number;
  /** Đã thu (VNĐ) */
  paid: number;
  /** Link Google Drive… */
  link: string;
  files: CrmFile[];
  note: string;
};

export type CrmNote = { id: string; at: number; by: string; text: string };

/** Hoá đơn lập tay (gia hạn, phát sinh, đặt cọc…). Gắn với một dịch vụ thì dịch vụ đó thôi tự sinh hoá đơn kỳ hiện tại. */
export type CrmInvoice = {
  id: string;
  /** Nội dung thu */
  title: string;
  /** Gói / kỳ / ghi chú ngắn: "Gia hạn 1 năm", "Đợt 1 – 50%"… */
  plan: string;
  /** Ngày lập YYYY-MM-DD */
  date: string;
  amount: number;
  paid: number;
  note: string;
  /** Dịch vụ liên quan ('' = không gắn) */
  itemId: string;
};

export type CrmInput = {
  kind: CrmKind;
  /** Tên khách hàng / tên doanh nghiệp */
  name: string;
  /** Người liên hệ (doanh nghiệp) hoặc chức vụ */
  contact: string;
  phone: string;
  email: string;
  address: string;
  taxCode: string;
  /** Người phụ trách bên DANAVA */
  owner: string;
  /** Khách biết DANAVA qua đâu */
  source: string;
  note: string;
  /** Không tự gửi email nhắc gia hạn cho khách này */
  noRemind: boolean;
  /** Hộp thư gửi email nhắc gia hạn ('' = hộp thư mặc định), lib/crm-mailbox.ts */
  mailbox: string;
  items: CrmItem[];
  contracts: CrmContract[];
  /** Hồ sơ, tài liệu, báo giá, hợp đồng đã ký… tải lên trực tiếp (không cần điền thông tin) */
  docs: CrmFile[];
  notes: CrmNote[];
  /** Hoá đơn lập tay */
  invoices: CrmInvoice[];
  /** Bước trong quy trình chăm sóc ('' = hồ sơ cũ, xem stageOf) */
  stage: CrmStage | '';
  /** Lúc chuyển sang bước hiện tại (ms) */
  stageAt: number;
  /** Việc chăm sóc đã làm: "<bước>:<mã việc>" */
  care: string[];
  /** Khách hàng mới: mức quan tâm, dịch vụ quan tâm, giá trị dự kiến (VNĐ), ngày liên hệ lại (YYYY-MM-DD) */
  heat: CrmHeat | '';
  interest: string;
  expected: number;
  followUp: string;
};

export type CrmCustomer = CrmInput & { id: string; createdAt: number; updatedAt: number; updatedBy: string };

export const CRM_ID = /^crm_[a-f0-9]{16}$/;
const SUB_ID = /^[a-z]{1,3}_[a-z0-9]{6,20}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const REMINDED = /^\d{4}-\d{2}-\d{2}\|\d{1,3}$/;
const LIMITS = { name: 160, contact: 120, phone: 40, email: 160, address: 300, taxCode: 20, owner: 80, source: 80, note: 2000 } as const;

export const newSubId = (prefix: 'it' | 'hd' | 'nt' | 'hn') => `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
export const emptyCustomer = (): CrmInput => ({ kind: 'company', name: '', contact: '', phone: '', email: '', address: '', taxCode: '', owner: '', source: '', note: '', noRemind: false, mailbox: '', items: [], contracts: [], docs: [], notes: [], invoices: [], stage: 'moi', stageAt: 0, care: [], heat: '', interest: '', expected: 0, followUp: '' });
export const emptyItem = (): CrmItem => ({ id: newSubId('it'), name: '', plan: '', link: '', contractId: '', price: 0, cycle: 'year', start: today(), end: '', stopped: false, owed: 0, note: '', reminded: '' });
export const emptyContract = (): CrmContract => ({ id: newSubId('hd'), number: '', title: '', status: 'signed', signed: today(), start: today(), end: '', value: 0, paid: 0, link: '', files: [], note: '' });

/** Hôm nay theo giờ Việt Nam (YYYY-MM-DD). */
export function today(now = Date.now()) {
  return new Date(now + 7 * 3600_000).toISOString().slice(0, 10);
}

/** Cộng n tháng vào ngày YYYY-MM-DD (31/01 + 1 tháng → 28/02 hoặc 29/02). */
export function addMonths(date: string, months: number): string {
  const [y, m, d] = (DATE.test(date) ? date : today()).split('-').map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0, 10);
}

/** Số ngày còn lại tới hết ngày `end` (giờ Việt Nam): 0 = hết hạn cuối hôm nay, âm = đã quá hạn. */
export function daysTo(end: string, now = Date.now()): number | null {
  if (!DATE.test(end)) return null;
  const t = Date.parse(end + 'T23:59:59+07:00');
  return Number.isNaN(t) ? null : Math.ceil((t - now) / 86400_000) - 1;
}

export function itemState(x: CrmItem, now = Date.now()): CrmItemState {
  if (x.stopped) return 'stopped';
  const d = daysTo(x.end, now);
  if (d === null) return 'forever';
  if (d < 0) return 'expired';
  return d <= CRM_SOON_DAYS ? 'soon' : 'active';
}

/** "Còn 12 ngày" / "Hết hạn hôm nay" / "Quá hạn 3 ngày" */
export function dueText(end: string, now = Date.now()): string {
  const d = daysTo(end, now);
  if (d === null) return 'Không thời hạn';
  if (d === 0) return 'Hết hạn hôm nay';
  return d > 0 ? `Còn ${d} ngày` : `Quá hạn ${-d} ngày`;
}

/** Gia hạn thêm một chu kỳ, tính từ ngày hết hạn cũ (giữ đúng chu kỳ khách đã trả). */
export function renewEnd(x: CrmItem): string {
  const months = CRM_CYCLE[x.cycle].months || 12;
  return addMonths(x.end || today(), months);
}

export type CrmSummary = {
  state: CrmState;
  /** Sản phẩm còn dùng (chưa ngừng, chưa hết hạn) */
  using: CrmItem[];
  soon: number;
  expired: number;
  /** Sản phẩm (chưa ngừng) có hạn gần nhất — kể cả đã quá hạn */
  next: CrmItem | null;
  contractValue: number;
  paid: number;
  owed: number;
  signed: number;
};

export function summarize(c: Pick<CrmInput, 'items' | 'contracts'>, now = Date.now()): CrmSummary {
  const states = c.items.map(x => ({ x, s: itemState(x, now) }));
  const live = states.filter(v => v.s !== 'stopped');
  const soon = states.filter(v => v.s === 'soon').length;
  const expired = states.filter(v => v.s === 'expired').length;
  const dated = live.filter(v => v.x.end).sort((a, b) => a.x.end.localeCompare(b.x.end));
  const counted = c.contracts.filter(k => k.status === 'signed' || k.status === 'ended');
  const contractValue = counted.reduce((n, k) => n + k.value, 0);
  const paid = counted.reduce((n, k) => n + k.paid, 0);
  const using = states.filter(v => v.s === 'active' || v.s === 'soon' || v.s === 'forever').map(v => v.x);
  const state: CrmState = expired ? 'expired' : soon ? 'soon' : using.length ? 'active' : c.items.length ? 'stopped' : 'none';
  return { state, using, soon, expired, next: dated[0]?.x || null, contractValue, paid, owed: Math.max(0, contractValue - paid), signed: counted.length };
}

/** Một dòng hoá đơn: mỗi dịch vụ có giá (kỳ hiện tại) và mỗi hợp đồng nhập theo cách cũ. */
export type CrmBill = { id: string; kind: 'item' | 'contract' | 'invoice'; code: string; title: string; plan: string; period: string; date: string; amount: number; paid: number; owed: number };
/** Tổng phải thu / đã thu / còn nợ của một khách. */
export type CrmBilling = { bills: CrmBill[]; total: number; paid: number; owed: number };

/** "2026-12-17" + "it_ab12cd34…" → "261217-CD34" (mã ngắn, ổn định theo dữ liệu) */
export const docCode = (date: string, id: string) => `${(DATE.test(date) ? date : today()).slice(2).replace(/-/g, '')}-${id.replace(/[^a-z0-9]/gi, '').slice(-4).toUpperCase()}`;

/** Thời hạn dạng ngắn: "1 Tháng", "3 Tháng", "1 Năm", "Trả một lần" */
export function termText(x: Pick<CrmItem, 'start' | 'end' | 'cycle'>): string {
  if (x.start && x.end) {
    const [a, b] = [x.start, x.end].map(d => d.split('-').map(Number));
    const m = Math.max(1, Math.round((b[0] - a[0]) * 12 + (b[1] - a[1]) + (b[2] - a[2]) / 30));
    return m % 12 === 0 ? `${m / 12} Năm` : `${m} Tháng`;
  }
  return { month: '1 Tháng', quarter: '1 Quý', year: '1 Năm', once: 'Trả một lần' }[x.cycle];
}

export function billing(c: Pick<CrmInput, 'items' | 'contracts'> & { invoices?: CrmInvoice[] }): CrmBilling {
  const bills: CrmBill[] = [];
  const valued = new Set(c.contracts.filter(k => k.value > 0).map(k => k.id));
  const manual = c.invoices || [];
  const invoiced = new Set(manual.map(v => v.itemId).filter(Boolean));
  for (const v of manual) {
    const paid = Math.min(v.paid, v.amount);
    bills.push({ id: v.id, kind: 'invoice', code: 'HDN-' + docCode(v.date, v.id), title: v.title, plan: v.plan, period: v.plan || 'Theo hoá đơn', date: v.date, amount: v.amount, paid, owed: v.amount - paid });
  }
  for (const x of c.items) {
    if (x.price <= 0 || valued.has(x.contractId) || invoiced.has(x.id)) continue;
    const owed = Math.min(x.owed || 0, x.price);
    bills.push({ id: x.id, kind: 'item', code: 'HDN-' + docCode(x.start, x.id), title: x.name, plan: x.plan, period: termText(x), date: x.start, amount: x.price, paid: x.price - owed, owed });
  }
  for (const k of c.contracts) {
    if (k.value <= 0 || (k.status !== 'signed' && k.status !== 'ended')) continue;
    const paid = Math.min(k.paid, k.value);
    bills.push({ id: k.id, kind: 'contract', code: 'HDN-' + docCode(k.signed || k.start, k.id), title: k.number ? `HĐ ${k.number}` : k.title, plan: k.number ? k.title : '', period: k.start && k.end ? termText({ start: k.start, end: k.end, cycle: 'once' }) : 'Theo hợp đồng', date: k.signed || k.start, amount: k.value, paid, owed: k.value - paid });
  }
  bills.sort((a, b) => b.date.localeCompare(a.date));
  const total = bills.reduce((n, b) => n + b.amount, 0), paid = bills.reduce((n, b) => n + b.paid, 0);
  return { bills, total, paid, owed: total - paid };
}

/** Mọi file đính kèm của một khách (để xoá file không còn dùng). */
export const crmFileIds = (c: Pick<CrmInput, 'contracts'> & { docs?: CrmFile[] }) => [...c.contracts.flatMap(k => k.files.map(f => f.id)), ...(c.docs || []).map(f => f.id)];

const money = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 1e13 ? Math.round(v) : 0);
const day = (v: unknown) => (typeof v === 'string' && DATE.test(v) && !Number.isNaN(Date.parse(v)) ? v : '');
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().normalize('NFC').slice(0, max) : '');
const obj = (v: unknown) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}) as Record<string, unknown>;

function cleanFiles(v: unknown, max: number = LADI_FILES_PER_DOC, what = 'Mỗi hợp đồng'): CrmFile[] | string {
  if (v === undefined) return [];
  if (!Array.isArray(v) || v.length > max) return `${what} tối đa ${max} file.`;
  const out: CrmFile[] = [];
  for (const f of v) {
    const o = obj(f);
    if (typeof o.id !== 'string' || !LADI_FILE_ID.test(o.id) || typeof o.name !== 'string' || !o.name.trim() || o.name.length > 160) return 'File đính kèm không hợp lệ.';
    out.push({ id: o.id, name: o.name.trim().normalize('NFC'), size: money(o.size), at: money(o.at) });
  }
  return out;
}

function uniqueId(raw: unknown, seen: Set<string>, prefix: 'it' | 'hd' | 'nt' | 'hn') {
  let id = typeof raw === 'string' && SUB_ID.test(raw) ? raw : newSubId(prefix);
  while (seen.has(id)) id = newSubId(prefix);
  seen.add(id);
  return id;
}

/** Kiểm tra + làm sạch dữ liệu khách hàng gửi lên. Trả chuỗi lỗi (tiếng Việt) hoặc dữ liệu sạch. */
export function cleanCustomer(v: unknown): CrmInput | string {
  if (!v || typeof v !== 'object') return 'Thiếu thông tin khách hàng.';
  const o = v as Record<string, unknown>;
  const s = (k: keyof typeof LIMITS) => text(o[k], LIMITS[k]);
  const out: CrmInput = {
    kind: o.kind === 'person' ? 'person' : 'company',
    name: s('name'), contact: s('contact'), phone: s('phone'), email: s('email').toLowerCase(), address: s('address'), taxCode: s('taxCode'),
    owner: s('owner'), source: s('source'), note: s('note'), noRemind: o.noRemind === true, mailbox: typeof o.mailbox === 'string' && /^mb_[a-z0-9]{8,24}$/.test(o.mailbox) ? o.mailbox : '', items: [], contracts: [], docs: [], notes: [], invoices: [],
    stage: typeof o.stage === 'string' && o.stage in CRM_STAGE ? (o.stage as CrmStage) : '', stageAt: money(o.stageAt),
    care: Array.isArray(o.care) ? [...new Set(o.care.filter((k): k is string => typeof k === 'string' && /^[a-z-]{2,20}:[a-z0-9-]{2,20}$/.test(k)))].slice(0, 80) : [],
    heat: typeof o.heat === 'string' && Object.hasOwn(CRM_HEAT, o.heat) ? (o.heat as CrmHeat) : '', interest: text(o.interest, 120), expected: money(o.expected), followUp: day(o.followUp)
  };
  if (!out.name) return 'Nhập tên khách hàng.';
  if (out.phone && !/^[+()\d\s.-]{8,20}$/.test(out.phone)) return 'Số điện thoại chưa đúng.';
  if (out.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(out.email)) return 'Email chưa đúng.';
  if (out.taxCode && !/^[0-9-]{10,14}$/.test(out.taxCode)) return 'Mã số thuế gồm 10 hoặc 13 chữ số.';

  const contracts = Array.isArray(o.contracts) ? o.contracts : [];
  if (contracts.length > CRM_LIMITS.contracts) return `Mỗi khách tối đa ${CRM_LIMITS.contracts} hợp đồng.`;
  const seen = new Set<string>();
  for (const raw of contracts) {
    const k = obj(raw);
    const files = cleanFiles(k.files);
    if (typeof files === 'string') return files;
    const linkRaw = text(k.link, 500);
    const link = linkRaw ? normalizeUrl(linkRaw) : '';
    if (linkRaw && !link) return 'Link hợp đồng chưa đúng.';
    const c: CrmContract = {
      id: uniqueId(k.id, seen, 'hd'), number: text(k.number, 60), title: text(k.title, 160),
      status: typeof k.status === 'string' && k.status in CRM_CONTRACT_STATUS ? (k.status as CrmContractStatus) : 'signed',
      signed: day(k.signed), start: day(k.start), end: day(k.end), value: money(k.value), paid: money(k.paid), link, files, note: text(k.note, 1000)
    };
    if (!c.number && !c.title) return 'Hợp đồng cần số hợp đồng hoặc tên hợp đồng.';
    if (c.start && c.end && c.end < c.start) return `Hợp đồng ${c.number || c.title}: ngày kết thúc trước ngày bắt đầu.`;
    out.contracts.push(c);
  }

  const docs = cleanFiles(o.docs, CRM_LIMITS.docs, 'Hồ sơ mỗi khách');
  if (typeof docs === 'string') return docs;
  out.docs = docs;

  const items = Array.isArray(o.items) ? o.items : [];
  if (items.length > CRM_LIMITS.items) return `Mỗi khách tối đa ${CRM_LIMITS.items} sản phẩm.`;
  const contractIds = new Set(out.contracts.map(c => c.id));
  for (const raw of items) {
    const x = obj(raw);
    const itemLinkRaw = text(x.link, 500);
    const itemLink = itemLinkRaw ? normalizeUrl(itemLinkRaw) : '';
    const it: CrmItem = {
      id: uniqueId(x.id, seen, 'it'), name: text(x.name, 120), plan: text(x.plan, 160), link: itemLink,
      contractId: typeof x.contractId === 'string' && contractIds.has(x.contractId) ? x.contractId : '',
      price: money(x.price), cycle: typeof x.cycle === 'string' && x.cycle in CRM_CYCLE ? (x.cycle as CrmCycle) : 'year',
      start: day(x.start), end: day(x.end), stopped: x.stopped === true, owed: 0, note: text(x.note, 1000),
      reminded: typeof x.reminded === 'string' && REMINDED.test(x.reminded) ? x.reminded : ''
    };
    it.owed = Math.min(money(x.owed), it.price);
    if (!it.name) return 'Nhập tên sản phẩm / dịch vụ.';
    if (itemLinkRaw && !itemLink) return `${it.name}: link sản phẩm chưa đúng.`;
    if (it.start && it.end && it.end < it.start) return `${it.name}: ngày hết hạn trước ngày bắt đầu.`;
    out.items.push(it);
  }

  const invoices = Array.isArray(o.invoices) ? o.invoices : [];
  if (invoices.length > CRM_LIMITS.invoices) return `Mỗi khách tối đa ${CRM_LIMITS.invoices} hoá đơn.`;
  const itemIds = new Set(out.items.map(i => i.id));
  for (const raw of invoices) {
    const v = obj(raw);
    const amount = money(v.amount);
    const inv: CrmInvoice = {
      id: uniqueId(v.id, seen, 'hn'), title: text(v.title, 160), plan: text(v.plan, 120), date: day(v.date) || today(),
      amount, paid: Math.min(money(v.paid), amount), note: text(v.note, 500),
      itemId: typeof v.itemId === 'string' && itemIds.has(v.itemId) ? v.itemId : ''
    };
    if (!inv.title) return 'Hoá đơn cần nội dung thu.';
    if (amount <= 0) return `Hoá đơn “${inv.title}”: nhập số tiền.`;
    out.invoices.push(inv);
  }

  const notes = Array.isArray(o.notes) ? o.notes : [];
  if (notes.length > CRM_LIMITS.notes) return `Nhật ký tối đa ${CRM_LIMITS.notes} dòng. Xoá bớt ghi chú cũ.`;
  for (const raw of notes) {
    const n = obj(raw);
    const t = text(n.text, 2000);
    if (!t) continue;
    out.notes.push({ id: uniqueId(n.id, seen, 'nt'), at: money(n.at), by: text(n.by, 150), text: t });
  }
  return out;
}

/**
 * Nhật ký chăm sóc: ghi chú mới do máy chủ đóng dấu người viết + thời gian (không tin trình duyệt);
 * ghi chú cũ giữ nguyên nội dung, người viết, thời gian (không sửa được ghi chú của người khác, chỉ xoá).
 */
export function stampNotes(next: CrmNote[], before: CrmNote[], by: string, now = Date.now()): CrmNote[] {
  const old = new Map(before.map(n => [n.id, n]));
  return next.map((n, i) => old.get(n.id) || { ...n, by, at: now - i });
}

/** Số điện thoại để so khớp: chỉ chữ số, +84 / 84 → 0. */
export function phoneKey(v: string): string {
  const d = v.replace(/\D/g, '');
  return d.startsWith('84') && d.length >= 11 ? '0' + d.slice(2) : d;
}

export const WEBSITE_AUTHOR = 'Website (khách tự gửi)';

/** Ghi chú nhật ký cho một lần khách gửi biểu mẫu. */
export function leadNote(lead: { service?: string; businessType?: string; source?: string; message: string; leadId?: string }): string {
  const head = ['Khách gửi yêu cầu trên website', lead.service && `Dịch vụ: ${lead.service}`, lead.businessType && `Loại hình: ${lead.businessType}`, lead.source && `Trang: ${lead.source.slice(0, 120)}`]
    .filter(Boolean).join(' · ');
  const msg = lead.message.trim();
  return `${head}\n${msg.length > 1700 ? msg.slice(0, 1700) + '…' : msg}`;
}

/* ================================================================ Nhắc gia hạn qua email */
/** Nhắc trước ngày hết hạn bao nhiêu ngày. Mỗi mốc gửi một lần cho mỗi ngày hết hạn. */
export const REMIND_DAYS = [30, 7, 1] as const;
export const SYSTEM_AUTHOR = 'Hệ thống (nhắc gia hạn)';

/**
 * Mốc nhắc cần gửi bây giờ cho một sản phẩm (30 / 7 / 1), hoặc null.
 * Lấy mốc gấp nhất đã tới: máy chủ nghỉ vài ngày rồi chạy lại cũng không gửi dồn nhiều email cho một sản phẩm.
 * Đã hết hạn (quá ngày) thì không tự nhắc nữa — nhân viên gửi tay nếu cần.
 */
export function remindStage(x: CrmItem, now = Date.now()): number | null {
  if (x.stopped || !x.end) return null;
  const d = daysTo(x.end, now);
  if (d === null || d < 0) return null;
  const reached = REMIND_DAYS.filter(t => d <= t);
  if (!reached.length) return null;
  const stage = Math.min(...reached);
  const [end, sent] = x.reminded.split('|');
  if (end === x.end && Number(sent) <= stage) return null;
  return stage;
}

/** Mốc gấp nhất đã tới (để đánh dấu khi gửi tay), null nếu còn xa hơn mốc đầu tiên. */
export function currentStage(x: CrmItem, now = Date.now()): number | null {
  const d = daysTo(x.end, now);
  if (d === null) return null;
  const reached = REMIND_DAYS.filter(t => d <= t);
  return reached.length ? Math.min(...reached) : null;
}

/** "Đã gửi email nhắc (mốc 7 ngày)" cho sản phẩm, '' nếu chưa nhắc cho ngày hết hạn hiện tại. */
export function remindedText(x: CrmItem): string {
  const [end, stage] = x.reminded.split('|');
  return end && end === x.end ? `Đã gửi email nhắc (mốc ${stage} ngày)` : '';
}

/** Những khách sẽ được gửi ở lần chạy tự động tới. */
export function dueReminders(list: CrmCustomer[], now = Date.now()) {
  return list
    .filter(c => !c.noRemind)
    .map(c => ({ customer: c, items: c.items.filter(i => remindStage(i, now) !== null) }))
    .filter(v => v.items.length);
}
