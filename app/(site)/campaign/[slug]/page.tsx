import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { LandingBlocks } from '@/components/site/LandingBlocks';
import { CampaignShell } from '@/components/site/campaign/CampaignShell';
import { CampaignTracker } from '@/components/site/campaign/CampaignTracker';
import type { CampaignCtx } from '@/components/site/campaign/contract';
import { getSiteContent } from '@/lib/database';
import { canPreview } from '@/lib/auth';
import { publicState, validCampaignSlug, type Campaign, type CampaignDoc } from '@/lib/campaign';
import { getCampaignBySlug } from '@/lib/campaign-db';
import { ensureSessions, getWebinarById, listSessions, webinarSettings } from '@/lib/webinar-db';
import { publicSessions, type PublicSession } from '@/lib/webinar-view';
import { webinarEventsLD, type Webinar } from '@/lib/webinar';
import { absoluteURL, breadcrumbLD, jsonLD, notFoundMeta, plainExcerpt, seo, siteURL } from '@/lib/seo';

/**
 * Trang chiến dịch, ví dụ /campaign/from-operation-to-growth/. Đọc trực tiếp từ database mỗi lần tải.
 * Khách: chỉ bản XUẤT BẢN khi publicState = 'live'; 'paused' → trang báo tạm dừng (không form); còn lại → 404.
 * Người có quyền xem nội dung: ?ban-nhap=1 (hoặc chiến dịch chưa chạy) → xem BẢN NHÁP, noindex, có dải báo xem trước.
 */
export const dynamic = 'force-dynamic';

type Params = { params: Promise<{ slug: string }>; searchParams: Promise<{ 'ban-nhap'?: string }> };

type View =
  | { kind: 'none' }
  | { kind: 'paused'; campaign: Campaign }
  | { kind: 'page'; campaign: Campaign; doc: CampaignDoc; preview: boolean; state: ReturnType<typeof publicState> };

async function load(slug: string, draft: boolean): Promise<View> {
  if (!validCampaignSlug(slug)) return { kind: 'none' };
  const c = await getCampaignBySlug(slug).catch(() => null);
  if (!c) return { kind: 'none' };
  const state = publicState(c);
  if (state === 'live' && !draft && c.published) return { kind: 'page', campaign: c, doc: c.published, preview: false, state };
  // Bản nháp chỉ cho người có quyền xem nội dung (kiểm tra phía máy chủ)
  if (await canPreview()) return { kind: 'page', campaign: c, doc: c.draft, preview: true, state };
  if (state === 'live' && c.published) return { kind: 'page', campaign: c, doc: c.published, preview: false, state };
  if (state === 'paused') return { kind: 'paused', campaign: c };
  return { kind: 'none' };
}

/** Webinar gắn với chiến dịch + các buổi công khai. Phân hệ webinar tắt / webinar ẩn → null (xem trước vẫn thấy). */
async function linkedWebinar(doc: CampaignDoc, preview: boolean): Promise<{ webinar: Webinar; sessions: PublicSession[]; public: boolean } | null> {
  if (!doc.webinarId) return null;
  try {
    const [w, st] = await Promise.all([getWebinarById(doc.webinarId), webinarSettings()]);
    if (!w) return null;
    const pub = st.enabled && w.live;
    if (!pub && !preview) return null;
    await ensureSessions(w);
    return { webinar: w, sessions: publicSessions(await listSessions([w.id])), public: pub };
  } catch {
    return null;
  }
}

/** Câu dẫn của khối mở đầu (cHero / hero) làm mô tả dự phòng */
function heroText(doc: CampaignDoc, key: 'lead' | 'image') {
  const hero = doc.blocks.find(b => (b.type === 'cHero' || b.type === 'hero') && !b.hidden);
  const v = hero?.data[key];
  return typeof v === 'string' ? v : '';
}

const STATE_LABEL = { live: 'đang chạy', paused: 'đang tạm dừng', hidden: 'chưa công khai' } as const;

export async function generateMetadata({ params, searchParams }: Params): Promise<Metadata> {
  const { slug } = await params;
  const v = await load(slug, (await searchParams)['ban-nhap'] === '1');
  if (v.kind === 'none') return notFoundMeta;
  const path = `/campaign/${v.campaign.slug}/`;
  if (v.kind === 'paused') return seo(v.campaign.name, 'Chương trình này đang tạm dừng. Mời bạn xem các webinar và workshop khác của DANAVA.', path, undefined, { noindex: true });
  const s = v.doc.seo;
  const desc = plainExcerpt(s.description || heroText(v.doc, 'lead') || v.campaign.name, 300);
  const meta = seo(s.title || v.campaign.name, desc, path, s.image || heroText(v.doc, 'image') || undefined, { noindex: s.noindex || v.preview || v.state !== 'live' });
  if (s.canonical) meta.alternates = { ...meta.alternates, canonical: absoluteURL(s.canonical) };
  return meta;
}

export default async function Page({ params, searchParams }: Params) {
  const { slug } = await params;
  const v = await load(slug, (await searchParams)['ban-nhap'] === '1');
  if (v.kind === 'none') notFound();
  if (v.kind === 'paused') return <Paused name={v.campaign.name} />;

  const { campaign: c, doc, preview } = v;
  const [{ data }, linked] = await Promise.all([getSiteContent(), linkedWebinar(doc, preview)]);
  const ctx: CampaignCtx = {
    campaign: c.slug,
    webinar: linked ? { id: linked.webinar.id, slug: linked.webinar.slug, title: linked.webinar.content.title, format: linked.webinar.content.format } : null,
    sessions: linked?.sessions || [],
    preview
  };
  // Xem trước không khai báo sự kiện cho Google; sự kiện trỏ về trang webinar gốc
  const ld = preview ? [] : [
    ...(linked?.public ? webinarEventsLD(linked.webinar, linked.sessions, siteURL, { name: 'DANAVA Solutions', url: siteURL }) : []),
    breadcrumbLD([{ label: 'Trang chủ', href: '/' }, { label: 'Chiến dịch', href: '/campaign/' }, { label: c.name, href: `/campaign/${c.slug}/` }])
  ];
  return (
    <>
      {ld.map((x, i) => <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLD(x) }} />)}
      {preview && (
        <div className="u-draft" role="status">
          Bản xem trước — bản nháp chưa xuất bản (chiến dịch {STATE_LABEL[v.state]}). Khách truy cập chưa thấy nội dung này; form không gửi thật.
        </div>
      )}
      <main id="main">
        <CampaignShell theme={doc.theme} sticky={doc.sticky.label ? doc.sticky : undefined} preview={preview} campaign={c.slug}>
          <LandingBlocks blocks={doc.blocks} data={data} slug={c.slug} ctx={ctx} />
        </CampaignShell>
      </main>
      <CampaignTracker slug={c.slug} preview={preview} />
    </>
  );
}

function Paused({ name }: { name: string }) {
  return (
    <main id="main" className="not-found-page-wrapper">
      <div className="s-container">
        <div className="not-found-card">
          <p className="not-found-code">CHƯƠNG TRÌNH TẠM DỪNG</p>
          <h1 className="s-h1 not-found-title">{name}</h1>
          <p className="s-lead not-found-desc">Chương trình này đang tạm dừng nhận đăng ký. Mời bạn xem các webinar và workshop khác của DANAVA, hoặc quay lại sau.</p>
          <div className="s-row s-row--center not-found-actions">
            <Link href="/webinar/" className="s-btn s-btn--primary s-btn--lg">Xem Webinar & Workshop</Link>
            <Link href="/" className="s-btn s-btn--secondary s-btn--lg">Về Trang chủ</Link>
          </div>
        </div>
      </div>
    </main>
  );
}
