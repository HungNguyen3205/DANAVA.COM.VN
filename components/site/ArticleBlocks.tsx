/**
 * Dựng các khối của bài soạn mới (Post.format = 2) bên trong vùng nội dung bài (.s-prose).
 * Dùng chung cho trang công khai và phần xem trước đề xuất AI trong admin nên không gọi dữ liệu, không có trạng thái.
 * Chữ đi qua React (tự thoát ký tự) và liên kết qua safeHref: không có HTML thô.
 */
import { Fragment, type ReactNode } from 'react';
import { CTA_KINDS, NOTE_KINDS, parseInline, safeHref, tocOf, type ArticleBlock, type Inline } from '@/lib/article';

const external = (href: string) => /^https?:/i.test(href) && !/^https?:\/\/(www\.)?danava\.com\.vn(\/|$)/i.test(href);
export function A({ href, className, children }: { href: string; className?: string; children: ReactNode }) {
  return <a href={href} className={className} {...(external(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{children}</a>;
}

function nodes(list: Inline[]): ReactNode {
  return list.map((n, i) => {
    if (n.k === 't') return <Fragment key={i}>{n.v.split('\n').map((s, j) => <Fragment key={j}>{j > 0 && <br />}{s}</Fragment>)}</Fragment>;
    if (n.k === 'a') return <A key={i} href={n.href}>{nodes(n.c)}</A>;
    return n.k === 'b' ? <strong key={i}>{nodes(n.c)}</strong> : <em key={i}>{nodes(n.c)}</em>;
  });
}
const inline = (s: string) => nodes(parseInline(s));

/** Chữ trong khung: mỗi dòng một đoạn, dòng bắt đầu bằng "- " thành danh sách. */
function Rows({ text }: { text: string }) {
  const out: ReactNode[] = [];
  let list: string[] = [];
  const flush = () => { if (list.length) { const l = list; out.push(<ul key={out.length}>{l.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>); list = []; } };
  for (const l of text.split('\n').filter(x => x.trim())) {
    if (/^[-*+]\s+/.test(l)) list.push(l.replace(/^[-*+]\s+/, ''));
    else { flush(); out.push(<p key={out.length}>{inline(l)}</p>); }
  }
  flush();
  return <>{out}</>;
}

export function ArticleBlocks({ blocks, title = '' }: { blocks: ArticleBlock[]; title?: string }) {
  const ids = new Map(tocOf(blocks).map(t => [t.index, t.id]));
  return <>{blocks.map((b, i) => {
    switch (b.t) {
      case 'p': return <p key={i}>{inline(b.text)}</p>;
      case 'h': return b.level === 3 ? <h3 key={i} id={ids.get(i)}>{b.text}</h3> : <h2 key={i} id={ids.get(i)}>{b.text}</h2>;
      case 'ul': return <ul key={i}>{b.items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ul>;
      case 'ol': return <ol key={i}>{b.items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ol>;
      case 'check': return <ul key={i} className="ab-check">{b.items.map((x, j) => <li key={j}>{inline(x)}</li>)}</ul>;
      case 'images': {
        // Chỗ đặt ảnh chưa chọn ảnh (khung mẫu / AI gợi ý) không hiện ra ngoài
        const shown = b.images.filter(im => im.src);
        if (!shown.length) return null;
        return (
        <div key={i} className={`s-article-gallery${shown.length > 1 ? ' s-article-gallery--grid' : ''}${shown.length > 2 ? ' s-article-gallery--3' : ''}${b.layout ? ` s-article-gallery--${b.layout}` : ''}`} style={b.ratio ? { ['--ab-ratio' as string]: b.ratio.replace(':', ' / ') } : undefined}>
          {shown.map((im, j) => (
            <figure key={j}>
              <img src={im.src} alt={im.alt || title} loading="lazy" decoding="async" />
              {im.caption && <figcaption>{im.caption}</figcaption>}
            </figure>
          ))}
        </div>
        );
      }
      case 'table': return (
        <div key={i} className="ab-table" tabIndex={0} role="group" aria-label="Bảng, cuộn ngang để xem hết">
          <table>
            <thead><tr>{b.rows[0].map((c, j) => <th key={j} scope="col">{inline(c)}</th>)}</tr></thead>
            <tbody>{b.rows.slice(1).map((r, j) => <tr key={j}>{b.rows[0].map((_, k) => <td key={k}>{inline(r[k] || '')}</td>)}</tr>)}</tbody>
          </table>
        </div>
      );
      case 'quote': {
        const url = safeHref(b.url);
        return (
          <blockquote key={i}>
            <p>{inline(b.text)}</p>
            {(b.cite || url) && <footer className="ab-cite">— {url ? <A href={url}>{b.cite || url}</A> : b.cite}</footer>}
          </blockquote>
        );
      }
      case 'note': return <aside key={i} className={`ab-note ab-note--${b.kind}`}><p className="ab-note__label">{NOTE_KINDS[b.kind]}</p><Rows text={b.text} /></aside>;
      case 'faq': return (
        <div key={i} className="ab-faq">
          {b.items.map((x, j) => <details key={j} open={j === 0}><summary>{x.q}</summary><div><Rows text={x.a} /></div></details>)}
        </div>
      );
      case 'cta': return (
        <aside key={i} className="ab-cta">
          <div>{b.title && <p className="ab-cta__title">{b.title}</p>}{b.text && <p>{b.text}</p>}</div>
          <A className="s-btn s-btn--primary" href={safeHref(b.href) || CTA_KINDS[b.kind].href}>{b.label || CTA_KINDS[b.kind].label}</A>
        </aside>
      );
    }
  })}</>;
}
