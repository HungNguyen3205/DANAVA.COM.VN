'use client';
/** Lịch sử xuất bản của chiến dịch: mỗi lần xuất bản là một phiên bản; khôi phục vào nháp hoặc khôi phục & xuất bản luôn. Không xoá lịch sử. */
import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, Rocket } from 'lucide-react';
import type { Campaign } from '@/lib/campaign';
import type { Revision } from '@/lib/campaign-db';
import { Button, DataTable, ErrorState, LoadingState, StatusBadge, ask } from '../kit';
import { Empty } from '../ui';
import { campaignApi, errText, fmtTime } from './api';

const KIND: Record<string, { label: string; tone: 'success' | 'info' | 'neutral' }> = {
  publish: { label: 'Xuất bản', tone: 'success' },
  rollback: { label: 'Khôi phục & xuất bản', tone: 'info' }
};

export default function CampaignVersions({ campaign, canPublish, dirty, onRestored }: {
  campaign: Campaign; canPublish: boolean; dirty: boolean; onRestored: (c: Campaign, text: string) => void;
}) {
  const [rows, setRows] = useState<Revision[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(''), [msg, setMsg] = useState('');
  const load = useCallback(() => {
    setError('');
    campaignApi.revisions(campaign.id).then(r => setRows(r.revisions), e => setError(errText(e)));
  }, [campaign.id]);
  useEffect(load, [load]);

  const restore = async (r: Revision, publish: boolean) => {
    const warnDirty = dirty ? ' Thay đổi chưa lưu hiện tại sẽ bị bỏ.' : '';
    const ok = await ask(publish ? `Khôi phục phiên bản ${r.version} và xuất bản?` : `Khôi phục phiên bản ${r.version} vào bản nháp?`, {
      body: publish
        ? `Trang đang chạy sẽ đổi ngay về nội dung phiên bản ${r.version}.${warnDirty}`
        : `Bản nháp sẽ được thay bằng nội dung phiên bản ${r.version}; trang đang chạy chưa đổi cho tới khi Xuất bản.${warnDirty}`,
      confirmLabel: publish ? 'Khôi phục & xuất bản' : 'Khôi phục vào nháp', tone: publish ? 'danger' : 'primary'
    });
    if (!ok) return;
    setBusy(r.id); setMsg('');
    try {
      const c = (await campaignApi.action(campaign.id, { action: 'rollback', revisionId: r.id, publish })).campaign;
      onRestored(c, publish ? `Đã khôi phục phiên bản ${r.version} và xuất bản.` : `Đã khôi phục phiên bản ${r.version} vào bản nháp.`);
    } catch (e) { setMsg(errText(e)); } finally { setBusy(''); }
  };

  if (error) return <ErrorState retry={load}>{error}</ErrorState>;
  if (!rows) return <LoadingState />;
  return (
    <div className="wa-stack cpx-versions">
      <p className="wa-hint">
        Mỗi lần xuất bản lưu một phiên bản. Bản nháp hiện tại: phiên bản {campaign.version}
        {campaign.publishedVersion !== null ? ` · đang chạy: phiên bản ${campaign.publishedVersion}${campaign.publishedAt ? ` (xuất bản ${fmtTime(campaign.publishedAt)}${campaign.publishedBy ? ` bởi ${campaign.publishedBy}` : ''})` : ''}` : ' · chưa xuất bản lần nào'}.
      </p>
      {msg && <p className="ldp-err" role="alert">{msg}</p>}
      <DataTable caption="Lịch sử phiên bản chiến dịch" rows={rows} rowKey={r => r.id}
        empty={<Empty title="Chưa có phiên bản nào">Phiên bản đầu tiên được lưu khi bạn bấm Xuất bản.</Empty>}
        columns={[
          { key: 'v', header: 'Phiên bản', primary: true, width: '120px', cell: r => <span className="ax-cell-title"><b>#{r.version}</b>{r.version === campaign.publishedVersion && <small className="cpx-live">Đang chạy</small>}</span> },
          { key: 'kind', header: 'Loại', width: '170px', cell: r => <StatusBadge tone={KIND[r.kind]?.tone || 'neutral'}>{KIND[r.kind]?.label || r.kind}</StatusBadge> },
          { key: 'note', header: 'Ghi chú', hideOnMobile: true, cell: r => <small>{r.note || '—'}</small> },
          { key: 'time', header: 'Thời gian', cell: r => <small>{fmtTime(r.createdAt)}</small> },
          { key: 'by', header: 'Người làm', hideOnMobile: true, cell: r => <small>{r.createdBy || '—'}</small> },
          { key: 'blocks', header: 'Số khối', align: 'right', width: '90px', cell: r => r.blocks },
          ...(canPublish ? [{ key: 'acts', header: 'Khôi phục', align: 'right' as const, cell: (r: Revision) => (
            <span className="cpx-versions__acts">
              <Button size="sm" disabled={!!busy} loading={busy === r.id} onClick={() => restore(r, false)}><RotateCcw size={14} /> Khôi phục vào nháp</Button>
              <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => restore(r, true)}><Rocket size={14} /> Khôi phục & xuất bản</Button>
            </span>
          ) }] : [])
        ]} />
      {!canPublish && <p className="wa-hint">Khôi phục phiên bản cần quyền xuất bản.</p>}
    </div>
  );
}
