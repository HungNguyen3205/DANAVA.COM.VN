/** Website "Lam An Clinic" — 5 trang công khai (trang chủ, giới thiệu, chuyên khoa, tin tức, liên hệ). CSS: app/demo/web/web-phong-kham.css (.ws03) */
import Link from 'next/link';
import type { ReactNode } from 'react';
import { DemoFx, DemoForm } from '../../fx';
import { Ico, ini } from './charts';

const B = '/demo/web-phong-kham/';
const d = (ms: number) => ({ ['--d' as string]: `${ms}ms` });
const NAV = [['', 'Trang chủ'], ['gioi-thieu', 'Giới thiệu'], ['dich-vu', 'Chuyên khoa'], ['tin-tuc', 'Cẩm nang'], ['lien-he', 'Liên hệ']];

const SPECS = [
  { k: 'tim', n: 'Tim mạch', i: 'heart', d: 'Siêu âm tim, holter 24h, tầm soát tăng huyết áp.', doc: 4, p: '350.000', tag: 'Nội khoa' },
  { k: 'nhi', n: 'Nhi khoa', i: 'star', d: 'Khám trẻ từ sơ sinh, tiêm chủng, dinh dưỡng.', doc: 6, p: '250.000', tag: 'Gia đình' },
  { k: 'san', n: 'Sản phụ khoa', i: 'drop', d: 'Theo dõi thai kỳ, siêu âm 5D, tầm soát HPV.', doc: 5, p: '300.000', tag: 'Gia đình' },
  { k: 'tieu', n: 'Tiêu hoá', i: 'leaf', d: 'Nội soi không đau, điều trị HP, gan mật.', doc: 3, p: '320.000', tag: 'Nội khoa' },
  { k: 'than', n: 'Thần kinh', i: 'pulse', d: 'Đau đầu, mất ngủ, rối loạn tiền đình.', doc: 2, p: '350.000', tag: 'Nội khoa' },
  { k: 'da', n: 'Da liễu', i: 'eye', d: 'Mụn, viêm da cơ địa, soi da kỹ thuật số.', doc: 3, p: '280.000', tag: 'Thẩm mỹ' },
  { k: 'xn', n: 'Xét nghiệm', i: 'shield', d: 'Hơn 600 chỉ số, trả kết quả qua Zalo sau 2 giờ.', doc: 8, p: '90.000', tag: 'Cận lâm sàng' },
  { k: 'cxk', n: 'Cơ xương khớp', i: 'bolt', d: 'Thoái hoá, gout, vật lý trị liệu phục hồi.', doc: 3, p: '300.000', tag: 'Phục hồi' },
  { k: 'tmh', n: 'Tai mũi họng', i: 'chat', d: 'Nội soi TMH, viêm xoang, viêm amidan ở trẻ.', doc: 3, p: '250.000', tag: 'Gia đình' },
  { k: 'mat', n: 'Mắt', i: 'eye', d: 'Đo khúc xạ, kiểm soát cận thị học đường.', doc: 2, p: '220.000', tag: 'Gia đình' },
  { k: 'rhm', n: 'Răng hàm mặt', i: 'star', d: 'Nha khoa tổng quát, niềng răng trong suốt.', doc: 4, p: '200.000', tag: 'Thẩm mỹ' },
  { k: 'cdha', n: 'Chẩn đoán hình ảnh', i: 'grid', d: 'X-quang kỹ thuật số, CT 128 lát, MRI 1.5T.', doc: 5, p: '180.000', tag: 'Cận lâm sàng' },
];
const DOCS = [
  ['BS.CKII Trần Minh Thư', 'Trưởng khoa Nhi', '22 năm', 'a'],
  ['TS.BS Lê Quang Huy', 'Tim mạch can thiệp', '18 năm', 'b'],
  ['ThS.BS Nguyễn Hà My', 'Sản phụ khoa', '14 năm', 'c'],
  ['BS.CKI Phạm Đức Anh', 'Tiêu hoá – Gan mật', '12 năm', 'd'],
];
const PKGS = [
  { n: 'Cơ bản', p: '1.290.000', f: ['Khám nội tổng quát', '22 chỉ số xét nghiệm', 'X-quang ngực', 'Siêu âm bụng'] },
  { n: 'Toàn diện', p: '3.890.000', f: ['Mọi mục gói Cơ bản', '48 chỉ số + tầm soát ung thư', 'Siêu âm tim, tuyến giáp', 'Nội soi dạ dày không đau', 'Bác sĩ đọc kết quả 1:1'], hot: true },
  { n: 'Gia đình 4 người', p: '9.900.000', f: ['4 gói Toàn diện', 'Bác sĩ gia đình 12 tháng', 'Ưu tiên lịch cuối tuần', 'Hồ sơ sức khoẻ điện tử'] },
];
const POSTS = [
  { c: 'Nhi khoa', t: '7 dấu hiệu sốt ở trẻ cần đưa đi khám ngay, không chờ qua đêm', a: 'BS.CKII Trần Minh Thư', dt: '16/12/2026', r: '6 phút', h: 'a' },
  { c: 'Tim mạch', t: 'Huyết áp buổi sáng cao hơn buổi tối — có đáng lo không?', a: 'TS.BS Lê Quang Huy', dt: '14/12/2026', r: '5 phút', h: 'b' },
  { c: 'Dinh dưỡng', t: 'Ăn Tết không lo tăng đường huyết: thực đơn 5 ngày cho người tiểu đường', a: 'ThS. Võ Ngọc Lan', dt: '12/12/2026', r: '8 phút', h: 'c' },
  { c: 'Sản phụ khoa', t: 'Siêu âm 5D tuần thứ mấy là đẹp nhất? Lịch khám thai chuẩn 40 tuần', a: 'ThS.BS Nguyễn Hà My', dt: '10/12/2026', r: '7 phút', h: 'd' },
  { c: 'Tiêu hoá', t: 'Nội soi không đau: chuẩn bị gì trước 24 giờ để kết quả chính xác', a: 'BS.CKI Phạm Đức Anh', dt: '08/12/2026', r: '4 phút', h: 'a' },
  { c: 'Sống khoẻ', t: 'Ngủ đủ 7 tiếng nhưng vẫn mệt: 4 nguyên nhân ít người để ý', a: 'BS. Hoàng Minh Khoa', dt: '05/12/2026', r: '5 phút', h: 'b' },
  { c: 'Xét nghiệm', t: 'Đọc hiểu phiếu xét nghiệm máu tổng quát trong 3 phút', a: 'KTV. Đinh Thu Trang', dt: '02/12/2026', r: '6 phút', h: 'c' },
];

/** Hoạ tiết "bình minh": quầng sáng + đường nhịp tim vẽ dần */
function Dawn({ small }: { small?: boolean }) {
  return (
    <div className={`ws03-dawn${small ? ' ws03-dawn--sm' : ''}`} aria-hidden="true">
      <span className="ws03-dawn__sun" /><span className="ws03-dawn__ring" /><span className="ws03-dawn__ring ws03-dawn__ring--2" />
      <svg className="ws03-dawn__ecg" viewBox="0 0 600 120" preserveAspectRatio="none"><path d="M0 70 H170 l14 -10 l10 10 h20 l12 -52 l16 96 l14 -64 l10 20 h40 l12 -8 l12 8 H600" /></svg>
      <span className="ws03-dawn__cell ws03-dawn__cell--1" /><span className="ws03-dawn__cell ws03-dawn__cell--2" /><span className="ws03-dawn__cell ws03-dawn__cell--3" />
    </div>
  );
}

function Shell({ page, children }: { page: string; children: ReactNode }) {
  return (
    <main className="ws03 ws03-site">
      <DemoFx />
      <div className="ws03-top"><span><Ico n="clock" /> Mở cửa 6:30 – 20:00 mỗi ngày, kể cả Chủ nhật</span><span><Ico n="phone" /> Cấp cứu 24/7: <b>1900 6868</b></span></div>
      <header className="ws03-nav">
        <Link className="ws03-logo" href={B}><i aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 4c5 4 7 8 7 12s-3 9-7 12c-4-3-7-8-7-12s2-8 7-12z" /><path d="M10 16h12M16 10v12" /></svg></i><span>Lam An<small>Clinic · Đa khoa</small></span></Link>
        <nav aria-label="Menu chính">{NAV.map(([p, l]) => <Link key={p} href={`${B}${p ? p + '/' : ''}`} aria-current={p === page ? 'page' : undefined}>{l}</Link>)}</nav>
        <Link className="ws03-btn ws03-btn--sm" href={`${B}lien-he/`}>Đặt lịch khám</Link>
      </header>
      {children}
      <footer className="ws03-foot">
        <div className="ws03-wrap ws03-foot__grid">
          <div>
            <p className="ws03-logo ws03-logo--foot"><i aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M16 4c5 4 7 8 7 12s-3 9-7 12c-4-3-7-8-7-12s2-8 7-12z" /><path d="M10 16h12M16 10v12" /></svg></i><span>Lam An<small>Clinic · Đa khoa</small></span></p>
            <p className="ws03-foot__lead">Phòng khám đa khoa tư nhân đạt chuẩn JCI-ready. Chăm sóc từng gia đình Đà Nẵng bằng y khoa chính xác và sự tận tâm.</p>
          </div>
          <div><h3>Khám nhanh</h3><ul>{SPECS.slice(0, 5).map(s => <li key={s.k}><Link href={`${B}dich-vu/`}>{s.n}</Link></li>)}</ul></div>
          <div><h3>Phòng khám</h3><ul>{NAV.slice(1).map(([p, l]) => <li key={p}><Link href={`${B}${p}/`}>{l}</Link></li>)}<li><Link href={`${B}quan-tri/`}>Cổng nhân viên</Link></li></ul></div>
          <div><h3>Liên hệ</h3><ul><li>128 Nguyễn Văn Linh, Hải Châu, Đà Nẵng</li><li>Tổng đài: 1900 6868</li><li>xinchao@lamanclinic.vn</li></ul></div>
        </div>
        <div className="ws03-wrap ws03-foot__bar"><span>© 2026 Lam An Clinic. Giấy phép hoạt động số 0412/ĐNa-GPHĐ.</span><span>Thông tin trên website chỉ mang tính tham khảo, không thay thế chẩn đoán của bác sĩ.</span></div>
      </footer>
    </main>
  );
}

function Head({ kick, title, lead, crumbs }: { kick: string; title: ReactNode; lead: string; crumbs: string }) {
  return (
    <section className="ws03-phead">
      <Dawn small />
      <div className="ws03-wrap">
        <p className="ws03-crumb"><Link href={B}>Trang chủ</Link> / {crumbs}</p>
        <p className="ws03-kick" data-rv>{kick}</p>
        <h1 data-rv style={d(100)}>{title}</h1>
        <p className="ws03-lead" data-rv style={d(200)}>{lead}</p>
      </div>
    </section>
  );
}

function Doc({ n, r, y, h }: { n: string; r: string; y: string; h: string }) {
  return (
    <article className={`ws03-doc ws03-doc--${h}`}>
      <div className="ws03-doc__art" aria-hidden="true"><span className="ws03-doc__halo" /><span className="ws03-doc__face">{ini(n.replace(/^\S+\s/, ''))}</span><span className="ws03-doc__coat" /></div>
      <h3>{n}</h3><p>{r}</p><small>{y} kinh nghiệm · <b>4,9 ★</b></small>
    </article>
  );
}

function Home() {
  return (
    <>
      <section className="ws03-hero">
        <Dawn />
        <div className="ws03-wrap ws03-hero__in">
          <div className="ws03-hero__copy">
            <p className="ws03-chip" data-rv><i aria-hidden="true" />Đang có 18 bác sĩ trực · chờ trung bình 12 phút</p>
            <h1 data-rv style={d(100)}>Chăm sóc sức khoẻ <em>dịu dàng</em> như một buổi bình minh</h1>
            <p className="ws03-lead" data-rv style={d(200)}>Khám đa khoa, xét nghiệm và chẩn đoán hình ảnh dưới một mái nhà. Đặt lịch trước, đến là khám — kết quả gửi thẳng về Zalo của bạn.</p>
            <div className="ws03-row" data-rv style={d(300)}>
              <Link className="ws03-btn" href={`${B}lien-he/`}>Đặt lịch khám ngay <Ico n="arrow" /></Link>
              <Link className="ws03-btn ws03-btn--ghost" href={`${B}dich-vu/`}>Xem 12 chuyên khoa</Link>
            </div>
            <ul className="ws03-proof" data-rv style={d(400)}>
              <li><b data-count="">186.000</b><small>lượt khám mỗi năm</small></li>
              <li><b data-count="">62</b><small>bác sĩ chuyên khoa</small></li>
              <li><b>4,9★</b><small>trên 9.800 đánh giá</small></li>
            </ul>
          </div>
          <div className="ws03-hero__art" aria-hidden="true">
            <div className="ws03-orb"><span className="ws03-orb__core" /><span className="ws03-orb__wave" /><span className="ws03-orb__wave ws03-orb__wave--2" />
              <svg viewBox="0 0 200 200" className="ws03-orb__plus"><path d="M100 40c26 18 34 38 34 60s-14 44-34 60c-20-16-34-38-34-60s8-42 34-60z" /><path d="M76 100h48M100 76v48" /></svg>
            </div>
            <div className="ws03-float ws03-float--1"><span className="ws03-av">MT</span><div><b>BS. Trần Minh Thư</b><small>Nhi khoa · đang trực</small></div><i className="ws03-live" /></div>
            <div className="ws03-float ws03-float--2"><small>Kết quả xét nghiệm</small><b>Đã gửi qua Zalo</b><div className="ws03-mini">{[40, 62, 48, 80, 66, 92, 74].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}</div></div>
            <div className="ws03-float ws03-float--3"><Ico n="cal" /><div><small>Lịch hẹn của bạn</small><b>Thứ Bảy, 19/12 · 08:30</b></div></div>
          </div>
        </div>
      </section>

      <section className="ws03-wrap ws03-quick" data-rv>
        <DemoForm className="ws03-quick__form">
          <label><span>Chuyên khoa</span><select defaultValue="Nhi khoa">{SPECS.map(s => <option key={s.k}>{s.n}</option>)}</select></label>
          <label><span>Ngày khám</span><input type="date" defaultValue="2026-12-19" /></label>
          <label><span>Số điện thoại</span><input type="tel" placeholder="09xx xxx xxx" /></label>
          <button className="ws03-btn" type="submit">Giữ chỗ miễn phí</button>
        </DemoForm>
      </section>

      <section className="ws03-sec">
        <div className="ws03-wrap">
          <div className="ws03-sechead"><div><p className="ws03-kick" data-rv>12 chuyên khoa</p><h2 data-rv>Một nơi cho cả gia đình, <em>mọi lứa tuổi</em></h2></div><Link className="ws03-link" href={`${B}dich-vu/`}>Tất cả chuyên khoa <Ico n="arrow" /></Link></div>
          <ul className="ws03-specs">
            {SPECS.slice(0, 8).map((s, i) => (
              <li key={s.k} data-rv style={d(i * 60)}><Link href={`${B}dich-vu/`}><i><Ico n={s.i} /></i><b>{s.n}</b><small>{s.d}</small><span className="ws03-specs__go"><Ico n="arrow" /></span></Link></li>
            ))}
          </ul>
        </div>
      </section>

      <section className="ws03-sec ws03-journey">
        <div className="ws03-wrap">
          <p className="ws03-kick" data-rv>Hành trình 60 phút</p>
          <h2 data-rv>Không xếp hàng. <em>Không chờ đợi mơ hồ.</em></h2>
          <svg className="ws03-journey__path" viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40 C 120 0, 220 80, 340 40 S 560 0, 680 40 S 880 80, 1000 40" /></svg>
          <ol className="ws03-steps">
            {[['01', 'Đặt lịch 30 giây', 'Qua website, Zalo hoặc tổng đài. Nhận mã QR check-in.'], ['02', 'Quét mã tại quầy', 'Không điền giấy tờ, hồ sơ đã sẵn trên hệ thống.'], ['03', 'Khám & cận lâm sàng', 'Phòng xét nghiệm, siêu âm cùng tầng, đi tối đa 40 bước.'], ['04', 'Nhận kết quả', 'Bác sĩ giải thích 1:1, đơn thuốc và kết quả gửi về Zalo.']].map(([k, t, x], i) => (
              <li key={k} data-rv style={d(i * 120)}><span>{k}</span><h3>{t}</h3><p>{x}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="ws03-sec">
        <div className="ws03-wrap">
          <div className="ws03-sechead"><div><p className="ws03-kick" data-rv>Đội ngũ</p><h2 data-rv>Bác sĩ giỏi, <em>nói chuyện dễ hiểu</em></h2></div><Link className="ws03-link" href={`${B}gioi-thieu/`}>Gặp cả đội ngũ <Ico n="arrow" /></Link></div>
          <div className="ws03-docs">{DOCS.map(([n, r, y, h], i) => <div key={n} data-rv style={d(i * 100)}><Doc n={n} r={r} y={y} h={h} /></div>)}</div>
        </div>
      </section>

      <section className="ws03-sec ws03-pkgs">
        <div className="ws03-wrap">
          <p className="ws03-kick" data-rv>Gói khám sức khoẻ</p>
          <h2 data-rv>Biết sớm một chút, <em>an tâm cả năm</em></h2>
          <div className="ws03-pkgs__grid">
            {PKGS.map((p, i) => (
              <article key={p.n} className={`ws03-pkg${p.hot ? ' ws03-pkg--hot' : ''}`} data-rv style={d(i * 120)}>
                {p.hot && <span className="ws03-pkg__badge">Được chọn nhiều nhất</span>}
                <h3>Gói {p.n}</h3><p className="ws03-pkg__p"><b>{p.p}</b>đ</p>
                <ul>{p.f.map(f => <li key={f}><Ico n="check" />{f}</li>)}</ul>
                <Link className={`ws03-btn${p.hot ? '' : ' ws03-btn--ghost'}`} href={`${B}lien-he/`}>Chọn gói này</Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="ws03-sec">
        <div className="ws03-wrap ws03-voices">
          <div data-rv>
            <p className="ws03-kick">Người bệnh nói gì</p>
            <h2>9.800 lời cảm ơn, <em>và vẫn đang tiếp tục</em></h2>
            <p className="ws03-ins">Liên kết bảo hiểm:<span>Bảo Việt</span><span>PVI</span><span>Manulife</span><span>AIA</span><span>BHYT</span></p>
          </div>
          <div className="ws03-quotes">
            {[['Con mình sốt cao lúc 7 giờ tối, đến nơi được khám ngay, bác sĩ Thư dặn dò kỹ từng cữ thuốc. Cảm giác như có người nhà làm bác sĩ.', 'Chị Ngọc Hân', 'Mẹ bé Bin, 3 tuổi'], ['Gói khám Toàn diện xong trong buổi sáng, chiều đã có kết quả trên Zalo. Không phải xin nghỉ cả ngày như trước.', 'Anh Quốc Bảo', 'Kỹ sư phần mềm']].map(([q, n, r], i) => (
              <blockquote key={n} data-rv style={d(i * 140)}><p>“{q}”</p><footer><span className="ws03-av">{ini(n)}</span><b>{n}</b><small>{r}</small></footer></blockquote>
            ))}
          </div>
        </div>
      </section>

      <section className="ws03-cta">
        <Dawn small />
        <div className="ws03-wrap ws03-cta__in" data-rv>
          <h2>Sức khoẻ không đợi được. <em>Lịch hẹn thì sẵn rồi.</em></h2>
          <div className="ws03-row"><Link className="ws03-btn ws03-btn--light" href={`${B}lien-he/`}>Đặt lịch hôm nay</Link><a className="ws03-btn ws03-btn--ghost ws03-btn--onDark" href="#">Gọi 1900 6868</a></div>
        </div>
      </section>
    </>
  );
}

function About() {
  return (
    <>
      <Head crumbs="Giới thiệu" kick="Câu chuyện Lam An" title={<>Bắt đầu từ một phòng khám <em>ba chiếc ghế chờ</em></>} lead="Năm 2012, bác sĩ Trần Minh Thư mở phòng khám nhi nhỏ trên đường Lê Lợi với một niềm tin: người bệnh xứng đáng được lắng nghe. Mười bốn năm sau, Lam An vẫn giữ nguyên điều đó — chỉ là rộng hơn một chút." />
      <section className="ws03-sec">
        <div className="ws03-wrap ws03-story">
          <div className="ws03-story__art" data-rv aria-hidden="true">
            <div className="ws03-building"><span className="ws03-building__sky" /><span className="ws03-building__sun" />
              <div className="ws03-building__body">{Array.from({ length: 15 }, (_, i) => <i key={i} />)}</div><span className="ws03-building__sign">LAM AN</span></div>
          </div>
          <div className="ws03-story__copy">
            <p className="ws03-kick" data-rv>Sứ mệnh</p>
            <h2 data-rv>Y khoa chính xác, <em>đối xử như người thân</em></h2>
            <p data-rv>Lam An được thiết kế quanh hành trình của người bệnh: phòng chờ có ánh sáng tự nhiên, khu khám nhi riêng có góc vẽ tranh, xét nghiệm và chẩn đoán hình ảnh cùng một tầng. Mỗi bác sĩ dành tối thiểu 15 phút cho một lượt khám.</p>
            <ul className="ws03-values">
              {[['Lắng nghe', 'Hỏi kỹ trước khi chỉ định, không xét nghiệm thừa.'], ['Minh bạch', 'Báo giá trước, không phát sinh chi phí bất ngờ.'], ['Liên tục', 'Hồ sơ điện tử theo bạn suốt đời, tái khám nhắc tự động.']].map(([t, x], i) => (
                <li key={t} data-rv style={d(i * 100)}><b>{t}</b><span>{x}</span></li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className="ws03-sec ws03-tl">
        <div className="ws03-wrap">
          <p className="ws03-kick" data-rv>Hành trình</p>
          <h2 data-rv>Mười bốn năm, <em>từng bước vững vàng</em></h2>
          <ol className="ws03-tl__list">
            {[['2012', 'Phòng khám nhi đầu tiên', '3 bác sĩ, 1 phòng khám trên đường Lê Lợi.'], ['2016', 'Mở rộng đa khoa', 'Thêm Sản, Tim mạch, Tiêu hoá; 20 bác sĩ.'], ['2019', 'Trung tâm xét nghiệm', 'Đạt chuẩn ISO 15189, trả kết quả trong 2 giờ.'], ['2022', 'Hồ sơ sức khoẻ số', 'Ứng dụng đặt lịch, kết quả qua Zalo.'], ['2024', 'Toà nhà Nguyễn Văn Linh', '7 tầng, CT 128 lát, MRI 1.5T.'], ['2026', 'Lam An thứ hai', 'Chi nhánh Sơn Trà khai trương tháng 3/2027.']].map(([y, t, x], i) => (
              <li key={y} data-rv style={d(i * 90)}><span className="ws03-tl__y">{y}</span><span className="ws03-tl__dot" /><h3>{t}</h3><p>{x}</p></li>
            ))}
          </ol>
        </div>
      </section>
      <section className="ws03-sec">
        <div className="ws03-wrap">
          <div className="ws03-sechead"><div><p className="ws03-kick" data-rv>Ban chuyên môn</p><h2 data-rv>Những người <em>giữ nhịp</em> cho Lam An</h2></div></div>
          <div className="ws03-docs ws03-docs--6">
            {[...DOCS, ['BS.CKI Hoàng Minh Khoa', 'Thần kinh', '10 năm', 'b'], ['ThS. Võ Ngọc Lan', 'Dinh dưỡng lâm sàng', '9 năm', 'c']].map(([n, r, y, h], i) => <div key={n} data-rv style={d(i * 80)}><Doc n={n} r={r} y={y} h={h} /></div>)}
          </div>
        </div>
      </section>
      <section className="ws03-sec ws03-stats">
        <div className="ws03-wrap ws03-stats__in">
          {[['7', 'tầng khám chữa bệnh'], ['62', 'bác sĩ chuyên khoa'], ['600', 'chỉ số xét nghiệm'], ['98', '% người bệnh hài lòng']].map(([v, l], i) => (
            <div key={l} data-rv style={d(i * 100)}><b data-count="">{v}</b><span>{l}</span></div>
          ))}
        </div>
      </section>
      <section className="ws03-sec">
        <div className="ws03-wrap ws03-certs" data-rv>
          {['ISO 15189:2022', 'JCI-ready 2025', 'Sở Y tế Đà Nẵng', 'Bệnh viện Thân thiện', 'Top 10 Phòng khám 2026'].map(c => <span key={c}><Ico n="shield" />{c}</span>)}
        </div>
      </section>
    </>
  );
}

function Specs() {
  return (
    <>
      <Head crumbs="Chuyên khoa" kick="12 chuyên khoa · 62 bác sĩ" title={<>Tìm đúng bác sĩ, <em>đúng chuyên khoa</em></>} lead="Chọn chuyên khoa hoặc gõ triệu chứng. Nếu chưa chắc, đặt lịch Nội tổng quát — bác sĩ sẽ chuyển bạn đến đúng nơi, không mất thêm phí." />
      <section className="ws03-sec ws03-sec--tight">
        <div className="ws03-wrap">
          <div className="ws03-filter" data-rv>
            <label className="ws03-filter__search"><Ico n="search" /><input placeholder="Ví dụ: đau dạ dày, ho kéo dài, khám thai…" /></label>
            <div className="ws03-filter__chips">{['Tất cả', 'Nội khoa', 'Gia đình', 'Cận lâm sàng', 'Thẩm mỹ', 'Phục hồi'].map((c, i) => <button key={c} type="button" aria-pressed={i === 0}>{c}</button>)}</div>
          </div>
          <div className="ws03-spgrid">
            {SPECS.map((s, i) => (
              <article key={s.k} className="ws03-sp" data-rv style={d((i % 3) * 90)}>
                <div className="ws03-sp__top"><i><Ico n={s.i} /></i><span className="ws03-pill">{s.tag}</span></div>
                <h3>{s.n}</h3><p>{s.d}</p>
                <div className="ws03-sp__meta"><span><Ico n="users" />{s.doc} bác sĩ</span><span>Từ <b>{s.p}đ</b></span></div>
                <Link className="ws03-link" href={`${B}lien-he/`}>Đặt lịch <Ico n="arrow" /></Link>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="ws03-sec ws03-compare">
        <div className="ws03-wrap">
          <p className="ws03-kick" data-rv>So sánh gói khám</p>
          <h2 data-rv>Chọn gói <em>vừa vặn</em> với bạn</h2>
          <div className="ws03-table" data-rv>
            <table>
              <thead><tr><th>Hạng mục</th>{PKGS.map(p => <th key={p.n}>{p.n}<small>{p.p}đ</small></th>)}</tr></thead>
              <tbody>
                {[['Khám nội tổng quát', 1, 1, 1], ['Xét nghiệm máu & nước tiểu', '22 chỉ số', '48 chỉ số', '48 chỉ số × 4'], ['Siêu âm bụng tổng quát', 1, 1, 1], ['Siêu âm tim & tuyến giáp', 0, 1, 1], ['Nội soi dạ dày không đau', 0, 1, 1], ['Tầm soát ung thư sớm', 0, 1, 1], ['Bác sĩ gia đình 12 tháng', 0, 0, 1]].map(([k, ...v]) => (
                  <tr key={k as string}><td>{k}</td>{v.map((x, i) => <td key={i}>{x === 1 ? <span className="ws03-yes"><Ico n="check" /></span> : x === 0 ? <span className="ws03-no">—</span> : x}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </>
  );
}

function News() {
  const [f, ...rest] = POSTS;
  return (
    <>
      <Head crumbs="Cẩm nang" kick="Cẩm nang sức khoẻ" title={<>Hiểu cơ thể mình, <em>mỗi tuần một chút</em></>} lead="Bài viết do bác sĩ Lam An biên soạn và kiểm duyệt. Không giật tít, không bán thuốc — chỉ những điều bạn cần biết." />
      <section className="ws03-sec ws03-sec--tight">
        <div className="ws03-wrap">
          <div className="ws03-filter__chips ws03-filter__chips--tabs" data-rv>{['Mới nhất', 'Nhi khoa', 'Tim mạch', 'Sản phụ khoa', 'Dinh dưỡng', 'Sống khoẻ'].map((c, i) => <button key={c} type="button" aria-pressed={i === 0}>{c}</button>)}</div>
          <article className="ws03-feat" data-rv>
            <div className={`ws03-thumb ws03-thumb--${f.h} ws03-thumb--big`} aria-hidden="true"><span /><span /><span /></div>
            <div className="ws03-feat__copy">
              <span className="ws03-pill">{f.c} · Nổi bật</span>
              <h2>{f.t}</h2>
              <p>Sốt là phản ứng tự nhiên, nhưng có những trường hợp chờ đến sáng là quá muộn. Bác sĩ Minh Thư liệt kê 7 dấu hiệu cha mẹ cần đưa trẻ đi khám ngay, kèm cách hạ sốt đúng tại nhà.</p>
              <p className="ws03-byline"><span className="ws03-av">{ini(f.a)}</span><b>{f.a}</b><small>{f.dt} · {f.r} đọc</small></p>
            </div>
          </article>
          <div className="ws03-news">
            <div className="ws03-news__grid">
              {rest.map((p, i) => (
                <article key={p.t} className="ws03-post" data-rv style={d((i % 2) * 100)}>
                  <div className={`ws03-thumb ws03-thumb--${p.h}`} aria-hidden="true"><span /><span /><span /></div>
                  <span className="ws03-pill">{p.c}</span><h3>{p.t}</h3><p className="ws03-byline"><b>{p.a}</b><small>{p.dt} · {p.r}</small></p>
                </article>
              ))}
            </div>
            <aside className="ws03-side">
              <div className="ws03-side__box ws03-side__box--dark" data-rv>
                <h3>Bản tin sức khoẻ mỗi sáng thứ Hai</h3><p>Một email, ba lời khuyên ngắn từ bác sĩ. Hơn 24.000 người đang đọc.</p>
                <DemoForm className="ws03-sub"><input type="email" placeholder="Email của bạn" /><button className="ws03-btn ws03-btn--light" type="submit">Đăng ký</button></DemoForm>
              </div>
              <div className="ws03-side__box" data-rv>
                <h3>Được đọc nhiều</h3>
                <ol className="ws03-rank">{['Lịch tiêm chủng cho trẻ 0–6 tuổi năm 2027', 'Men gan cao: khi nào cần lo?', 'Tầm soát ung thư: nên bắt đầu ở tuổi nào?', 'Viêm xoang mùa lạnh và cách rửa mũi đúng'].map((t, i) => <li key={t}><span>0{i + 1}</span>{t}</li>)}</ol>
              </div>
              <div className="ws03-side__box" data-rv>
                <h3>Chủ đề</h3>
                <p className="ws03-tags">{['Tiêm chủng', 'Huyết áp', 'Tiểu đường', 'Thai kỳ', 'Giấc ngủ', 'Dạ dày', 'Xét nghiệm', 'Dinh dưỡng Tết'].map(t => <span key={t}>#{t}</span>)}</p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}

function Contact() {
  return (
    <>
      <Head crumbs="Liên hệ" kick="Đặt lịch & liên hệ" title={<>Chúng tôi ở đây, <em>từ 6:30 sáng</em></>} lead="Đặt lịch trực tuyến để được ưu tiên, hoặc gọi tổng đài để điều dưỡng tư vấn chuyên khoa phù hợp." />
      <section className="ws03-sec ws03-sec--tight">
        <div className="ws03-wrap ws03-contact">
          <div className="ws03-map" data-rv aria-label="Bản đồ minh hoạ vị trí phòng khám">
            <svg viewBox="0 0 600 420" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
              <rect width="600" height="420" fill="#eaf5f3" />
              <path d="M430 0 C 400 90, 470 160, 440 250 S 470 380, 450 420 L600 420 L600 0Z" fill="#cde9f2" />
              <path d="M430 0 C 400 90, 470 160, 440 250 S 470 380, 450 420" fill="none" stroke="#a9d7e6" strokeWidth="3" />
              {[[0, 120, 600, 90], [0, 300, 600, 330], [140, 0, 170, 420], [320, 0, 290, 420]].map(([a, b, c, e], i) => <line key={i} x1={a} y1={b} x2={c} y2={e} stroke="#fff" strokeWidth={i === 0 ? 18 : 12} strokeLinecap="round" />)}
              {[[30, 20, 90, 70], [200, 20, 90, 60], [30, 160, 90, 110], [200, 140, 70, 130], [30, 350, 90, 60], [200, 345, 80, 70], [345, 140, 70, 140], [345, 20, 60, 70]].map(([x, y, w, h], i) => <rect key={i} x={x} y={y} width={w} height={h} rx="10" fill={i === 3 ? '#bfe6dc' : '#fff'} opacity={i === 3 ? 1 : .7} />)}
              <circle cx="235" cy="205" r="30" fill="#0e9f8e" opacity=".12"><animate attributeName="r" values="18;46;18" dur="2.6s" repeatCount="indefinite" /><animate attributeName="opacity" values=".3;0;.3" dur="2.6s" repeatCount="indefinite" /></circle>
              <path d="M235 170c-13 0-22 9-22 21 0 16 22 34 22 34s22-18 22-34c0-12-9-21-22-21z" fill="#0b2b3c" /><circle cx="235" cy="191" r="7" fill="#fff" />
              <text x="470" y="210" fontSize="14" fill="#5b8fa3" fontStyle="italic">Sông Hàn</text>
              <text x="20" y="114" fontSize="12" fill="#5b7280">Nguyễn Văn Linh</text>
            </svg>
            <div className="ws03-map__card"><b>Lam An Clinic</b><small>128 Nguyễn Văn Linh, Hải Châu · Bãi đỗ xe tầng hầm miễn phí</small></div>
          </div>
          <div className="ws03-contact__form" data-rv style={d(120)}>
            <h2>Đặt lịch khám</h2>
            <p className="ws03-muted">Điều dưỡng sẽ gọi xác nhận trong 10 phút (giờ hành chính).</p>
            <DemoForm className="ws03-form">
              <div className="ws03-form__2"><label><span>Họ và tên</span><input placeholder="Nguyễn Văn A" /></label><label><span>Số điện thoại</span><input type="tel" placeholder="09xx xxx xxx" /></label></div>
              <div className="ws03-form__2"><label><span>Chuyên khoa</span><select>{SPECS.map(s => <option key={s.k}>{s.n}</option>)}</select></label><label><span>Ngày mong muốn</span><input type="date" defaultValue="2026-12-21" /></label></div>
              <fieldset className="ws03-slots"><legend>Khung giờ</legend>{['07:00', '08:30', '10:00', '13:30', '15:00', '17:30'].map((t, i) => <label key={t}><input type="radio" name="slot" defaultChecked={i === 1} /><span>{t}</span></label>)}</fieldset>
              <label><span>Triệu chứng (không bắt buộc)</span><textarea rows={3} placeholder="Mô tả ngắn để bác sĩ chuẩn bị trước" /></label>
              <button className="ws03-btn" type="submit">Xác nhận đặt lịch</button>
            </DemoForm>
          </div>
        </div>
        <div className="ws03-wrap ws03-info">
          {[['phone', 'Tổng đài', '1900 6868', 'Cấp cứu 24/7'], ['chat', 'Zalo OA', 'Lam An Clinic', 'Trả lời trong 5 phút'], ['mail', 'Email', 'xinchao@lamanclinic.vn', 'Hợp tác & hồ sơ'], ['pin', 'Địa chỉ', '128 Nguyễn Văn Linh', 'Hải Châu, Đà Nẵng']].map(([i, t, v, s], k) => (
            <div key={t} data-rv style={d(k * 80)}><i><Ico n={i} /></i><small>{t}</small><b>{v}</b><span>{s}</span></div>
          ))}
        </div>
        <div className="ws03-wrap ws03-hours" data-rv>
          <h3>Giờ làm việc</h3>
          <ul>{[['Thứ Hai – Thứ Sáu', '06:30 – 20:00'], ['Thứ Bảy', '06:30 – 18:00'], ['Chủ nhật & ngày lễ', '07:00 – 12:00'], ['Cấp cứu', '24/7']].map(([k, v]) => <li key={k}><span>{k}</span><i /><b>{v}</b></li>)}</ul>
        </div>
      </section>
    </>
  );
}

export function ClinicSite({ page }: { page: string }) {
  const body = page === 'gioi-thieu' ? <About /> : page === 'dich-vu' ? <Specs /> : page === 'tin-tuc' ? <News /> : page === 'lien-he' ? <Contact /> : <Home />;
  return <Shell page={page}>{body}</Shell>;
}
