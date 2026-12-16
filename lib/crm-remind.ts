/**
 * Nội dung email nhắc gia hạn gửi khách (dùng chung: máy chủ gửi thật, trang quản trị xem trước).
 * Chỉ dùng thông tin đã có trong CRM + thông tin liên hệ chính thức của DANAVA (lib/company.ts). Không hứa hẹn ưu đãi.
 */
import { CONTACT } from './company.ts';
import { CRM_CYCLE, daysTo, formatVnd, type CrmCustomer, type CrmItem } from './crm.ts';

const vnDate = (d: string) => d.split('-').reverse().join('/');
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

export type ReminderMail = { to: string; subject: string; text: string; html: string };

function whenText(end: string, now: number): string {
  const d = daysTo(end, now);
  if (d === null) return '';
  if (d > 0) return `hết hạn ngày ${vnDate(end)} (còn ${d} ngày)`;
  if (d === 0) return `hết hạn hôm nay, ${vnDate(end)}`;
  return `đã hết hạn từ ngày ${vnDate(end)}`;
}

function itemLine(x: CrmItem, now: number) {
  const title = x.plan ? `${x.name} (${x.plan})` : x.name;
  const fee = x.price > 0 && x.cycle !== 'once' ? `Phí gia hạn: ${formatVnd(x.price)}${CRM_CYCLE[x.cycle].short}.` : '';
  return { title, when: whenText(x.end, now), fee };
}

/** Soạn email nhắc gia hạn cho một khách, gồm các sản phẩm `items` (đã có ngày hết hạn). */
export function composeReminder(c: Pick<CrmCustomer, 'name' | 'email' | 'kind' | 'owner'>, items: CrmItem[], now = Date.now()): ReminderMail {
  const lines = items.map(x => itemLine(x, now));
  const expired = items.every(x => (daysTo(x.end, now) ?? 0) < 0);
  const first = lines[0];
  const subject = items.length === 1
    ? `[DANAVA] Nhắc gia hạn: ${first.title} ${first.when.replace(/ \(còn.*\)$/, '')}`
    : `[DANAVA] Nhắc gia hạn: ${items.length} dịch vụ ${expired ? 'đã hết hạn' : 'sắp hết hạn'}`;
  const greet = `Kính gửi Quý khách ${c.name},`;
  const intro = `DANAVA Solutions xin thông báo ${items.length === 1 ? 'dịch vụ' : 'các dịch vụ'} sau của Quý khách ${expired ? 'đã hết hạn' : 'sắp hết hạn'}:`;
  const ask = expired
    ? 'Để dịch vụ được hoạt động trở lại, Quý khách vui lòng liên hệ DANAVA để gia hạn.'
    : 'Để dịch vụ không bị gián đoạn, Quý khách vui lòng liên hệ DANAVA để gia hạn trước ngày hết hạn.';
  const skip = 'Nếu Quý khách đã gia hạn, xin vui lòng bỏ qua email này.';
  const contact = [c.owner && `Người phụ trách: ${c.owner}`, `Hotline: ${CONTACT.phoneDisplay}`, `Email: ${CONTACT.email}`].filter(Boolean) as string[];

  const text = [
    greet, '', intro, '',
    ...lines.map(l => `• ${l.title}: ${l.when}.${l.fee ? ' ' + l.fee : ''}`), '',
    ask, skip, '',
    'Mọi thắc mắc, Quý khách có thể trả lời email này hoặc liên hệ:', ...contact.map(x => `  ${x}`), '',
    'Trân trọng,', 'DANAVA Solutions', CONTACT.address
  ].join('\n');

  const html = `<!doctype html><html lang="vi"><body style="margin:0;padding:24px 12px;background:#f4f6fa;font-family:Arial,Helvetica,sans-serif;color:#111a33">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e3e8f0">
<tr><td style="padding:20px 28px;border-bottom:3px solid #f26b1d"><b style="font-size:18px;color:#13244f">DANAVA Solutions</b></td></tr>
<tr><td style="padding:24px 28px;font-size:15px;line-height:1.6">
<p style="margin:0 0 12px">${esc(greet)}</p>
<p style="margin:0 0 12px">${esc(intro)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 16px;border:1px solid #e3e8f0;border-radius:8px">
${lines.map(l => `<tr><td style="padding:12px 14px;border-bottom:1px solid #eef1f6"><b>${esc(l.title)}</b><br><span style="color:${expired ? '#b42318' : '#9a5b00'}">${esc(l.when)}</span>${l.fee ? `<br><span style="color:#3a4664">${esc(l.fee)}</span>` : ''}</td></tr>`).join('\n')}
</table>
<p style="margin:0 0 8px">${esc(ask)}</p>
<p style="margin:0 0 16px;color:#6b7690">${esc(skip)}</p>
<p style="margin:0 0 4px">Mọi thắc mắc, Quý khách có thể trả lời email này hoặc liên hệ:</p>
<p style="margin:0 0 16px">${contact.map(esc).join('<br>')}</p>
<p style="margin:0">Trân trọng,<br><b>DANAVA Solutions</b><br><span style="color:#6b7690;font-size:13px">${esc(CONTACT.address)}</span></p>
</td></tr></table></body></html>`;
  return { to: c.email, subject: subject.slice(0, 200), text, html };
}
