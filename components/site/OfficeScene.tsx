'use client';
/**
 * Sa bàn 3D văn phòng DANAVA (Three.js, dựng bằng code) theo ảnh thật phòng họp tại Đà Nẵng.
 * Phòng chữ nhật dài: bàn họp chạy dọc về TV trên vách cuối; vách lam gỗ sẫm xen tấm vân sáng; viền trần giật cấp
 * có đèn hắt và đèn âm trần; ghế đen chân quỳ khung inox, tay vịn cong; cửa gỗ + khung chứng nhận bên trái;
 * ghế tiếp khách khung gỗ đệm caro đỏ phía trước trái; bàn làm việc gỗ tối có cờ Việt Nam phía trước phải;
 * cửa kính khung tối + cây môn lá lớn bên phải.
 * Góc nhìn 3/4 phía trước-trái, hơi cao; vách nằm giữa người xem và nội thất tự mờ khi xoay.
 * Màn mở đầu ~3,6 s: đế → vách → nội thất → đèn + TV → camera dừng ở góc đẹp. Sau đó chỉ còn cây khẽ lay.
 * Kéo xoay có giới hạn, tự về góc ban đầu (hoặc bấm nút). Giảm chuyển động: khung tĩnh. Không có WebGL: ảnh thật.
 */
import { useEffect, useRef, useState } from 'react';
import type * as T from 'three';
import { RotateCcw, QrCode, ArrowLeft } from 'lucide-react';
import { useSite } from '../SiteStore';
import { ct } from './cms';
import { BOARD, SHADOW_SPAN, drawBeam, drawBoard, drawShadow, drawSheen, drawSheenMask, drawStud, qrLayout, type Stud } from './qr-board';

type Ctl = { reset: () => void; toggleQr: () => void; dispose: () => void };

/** qrUrl: bấm vào mô hình → văn phòng biến thành bảng mã QR chữ D (./qr-board.ts) dẫn tới đường dẫn này (vd. Zalo hotline). */
export function OfficeScene({ fallback, qrUrl }: { fallback: string; qrUrl?: string }) {
  // Chữ trên nút / chú thích: sửa được + dịch theo ngôn ngữ đang xem (lib/site-text.ts)
  const { data } = useSite();
  const L = (k: string, def: string) => ct(data, `home.office.${k}`, def, 'Mô hình 3D: chữ trên nút', { scope: 'global' });
  const back = L('back', 'Về Meeting Room'), qrL = L('qr', 'Mã QR Zalo'), scan = L('scan', 'Quét mã để nhắn Zalo DANAVA'), open = L('open', 'Mở Zalo'), reset = L('reset', 'Về góc nhìn ban đầu');
  const host = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const ctl = useRef<Ctl | null>(null);
  const [ready, setReady] = useState(false);
  const [moved, setMoved] = useState(false);
  const [noGL, setNoGL] = useState(false);
  const [qr, setQr] = useState(false);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    let dead = false;
    (async () => {
      const probe = document.createElement('canvas');
      // Không có WebGL (hoặc tải thư viện lỗi) → mới dùng ảnh văn phòng thật; mặc định mở đầu bằng sàn 3D
      if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) { setNoGL(true); return; }
      let mods;
      try {
        mods = await Promise.all([
          import('three'),
          import('three/examples/jsm/geometries/RoundedBoxGeometry.js'),
          import('three/examples/jsm/environments/RoomEnvironment.js')
        ]);
      } catch { if (!dead) setNoGL(true); return; }
      const [THREE, rb, env] = mods;
      if (dead) return;
      ctl.current = build(THREE, rb.RoundedBoxGeometry, env.RoomEnvironment, el, {
        ready: () => setReady(true),
        moved: (m: boolean) => setMoved(m),
        qr: (on: boolean) => setQr(on),
        qrUrl
      });
    })();
    return () => { dead = true; ctl.current?.dispose(); ctl.current = null; };
  }, [qrUrl]);

  return (
    <div ref={root} className={`hb-office${ready ? ' is-ready' : ''}${noGL ? ' is-fallback' : ''}${qr ? ' is-qr' : ''}`}>
      <div className="hb-office__stage" ref={host} role="img" aria-label="Mô hình 3D DANAVA Meeting Room tại Đà Nẵng: phòng họp dài với bàn họp, ghế chân quỳ, TV trên vách lam gỗ, ghế tiếp khách, bàn làm việc có cờ Việt Nam và cửa kính nhìn ra cây xanh">
        <img className="hb-office__fallback" src={fallback} alt="" width={1100} height={825} />
      </div>
      {qrUrl && ready && (
        <>
          <button type="button" className="hb-office__qrbtn" aria-pressed={qr} onClick={() => {
            const opening = !qr;
            ctl.current?.toggleQr();
            // Mở mã QR: cuộn trang tới khung 3D (dưới thanh tiêu đề) để mã nằm trong màn hình
            if (opening) {
              const block = root.current?.closest('.hb-cover__3d') as HTMLElement | null;
              const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              block?.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
            }
          }}>
            {qr ? <><ArrowLeft aria-hidden="true" /><span {...back.a}>{back.v}</span></> : <><QrCode aria-hidden="true" /><span {...qrL.a}>{qrL.v}</span></>}
          </button>
          <p className="hb-office__qrcap" aria-live="polite">
            {qr && <><span {...scan.a}>{scan.v}</span> · <a href={qrUrl} target="_blank" rel="noopener noreferrer"><span {...open.a}>{open.v}</span><span className="s-sr"> (mở tab mới)</span></a></>}
          </p>
        </>
      )}
      <button type="button" className={`hb-office__reset${moved ? ' is-moved' : ''}`} onClick={() => ctl.current?.reset()} aria-label={reset.v} data-tip={reset.v} hidden={!ready}>
        <RotateCcw aria-hidden="true" />
      </button>
    </div>
  );
}

type RBCtor = new (w?: number, h?: number, d?: number, seg?: number, r?: number) => T.BufferGeometry;
type EnvCtor = new () => T.Scene;

function build(THREE: typeof import('three'), RoundedBox: RBCtor, RoomEnv: EnvCtor, el: HTMLElement, cb: { ready: () => void; moved: (m: boolean) => void; qr: (on: boolean) => void; qrUrl?: string }): Ctl {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;   // đèn nắng gắn theo khối nổi → chỉ tính lại bóng khi bố cục đổi
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  const canvas = renderer.domElement;
  canvas.className = 'hb-office__canvas';
  el.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnv(), .04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = .55;
  const camera = new THREE.PerspectiveCamera(26, 1, .1, 120);

  /* ================= kết cấu vẽ bằng canvas ================= */
  const disposables: { dispose: () => void }[] = [];
  const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    disposables.push(t);
    return t;
  };
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  /** Vân gỗ: nền + nhiều sợi vân mảnh lượn nhẹ, biến thiên sắc độ */
  const grain = (c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, base: string, dark: string, vertical = true, lines = 40) => {
    c.fillStyle = base; c.fillRect(x, y, w, h);
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip();
    for (let i = 0; i < lines; i++) {
      c.strokeStyle = dark; c.globalAlpha = .06 + rnd() * .14; c.lineWidth = .6 + rnd() * 1.6;
      c.beginPath();
      const o = (vertical ? x : y) + rnd() * (vertical ? w : h), amp = 1 + rnd() * 3, f = .01 + rnd() * .03;
      for (let k = 0; k <= (vertical ? h : w); k += 6) {
        const d = o + Math.sin(k * f + i) * amp;
        if (vertical) c.lineTo(d, y + k); else c.lineTo(x + k, d);
      }
      c.stroke();
    }
    c.restore(); c.globalAlpha = 1;
  };
  // Sàn: gạch giả gỗ chữ nhật so le, tông mật ong ấm (giảm cam)
  const floorTex = canvasTex(1024, 1024, c => {
    const tones = ['#c98a4b', '#d69a58', '#bb7b40', '#cf9252', '#dba462', '#c38447'];
    const tw = 128, th = 512;
    c.fillStyle = tones[0]; c.fillRect(0, 0, 1024, 1024);
    for (let col = 0; col < 1024 / tw; col++) {
      const off = Math.floor(rnd() * th);
      for (let y = -off; y < 1024; y += th) {
        grain(c, col * tw, y, tw, th, tones[Math.floor(rnd() * tones.length)], '#5a3a22', true, 22);
        c.fillStyle = 'rgba(70,45,25,.28)'; c.fillRect(col * tw, y, tw, 2);
      }
      c.fillStyle = 'rgba(70,45,25,.22)'; c.fillRect(col * tw, 0, 2, 1024);
    }
  }, [1.3, 2.1]);
  const slatTex = canvasTex(64, 512, c => grain(c, 0, 0, 64, 512, '#5a321d', '#24120a', true, 30));
  const panelTex = canvasTex(256, 512, c => grain(c, 0, 0, 256, 512, '#e6d3b6', '#a88a63', true, 70), [1, 1]);
  const tableTex = canvasTex(512, 512, c => { grain(c, 0, 0, 512, 512, '#5b5751', '#2c2a27', false, 60); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(0, 254, 512, 4); });
  const deskTex = canvasTex(512, 256, c => grain(c, 0, 0, 512, 256, '#4a2f22', '#1d110a', false, 50));
  const doorTex = canvasTex(256, 512, c => grain(c, 0, 0, 256, 512, '#94512a', '#4a230f', true, 40));
  const lightWood = canvasTex(256, 256, c => grain(c, 0, 0, 256, 256, '#a8683a', '#5a2f14', true, 30));
  const sofaTex = canvasTex(256, 256, c => {
    c.fillStyle = '#f4eee6'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      if ((x + y * 3) % 3 === 0) { c.fillStyle = '#b11f2a'; c.fillRect(x * 32 + 3, y * 32 + 3, 26, 14); }
      if ((x * 2 + y) % 4 === 1) { c.fillStyle = '#c8303b'; c.fillRect(x * 32 + 6, y * 32 + 18, 12, 12); }
    }
  });
  const certTex = canvasTex(96, 128, c => {
    c.fillStyle = '#7a5a2a'; c.fillRect(0, 0, 96, 128);
    c.fillStyle = '#fbf6e8'; c.fillRect(8, 8, 80, 112);
    c.fillStyle = '#b8323b'; c.fillRect(18, 20, 60, 6);
    c.fillStyle = '#c9a85a'; for (let i = 0; i < 6; i++) c.fillRect(18, 36 + i * 10, 60 - (i % 3) * 12, 3);
    c.beginPath(); c.fillStyle = '#d9b34a'; c.arc(70, 102, 9, 0, 7); c.fill();
  });
  const flagTex = canvasTex(180, 120, c => {
    c.fillStyle = '#da251d'; c.fillRect(0, 0, 180, 120);
    c.fillStyle = '#ffde00'; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 14 : 36, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(90 + r * Math.cos(a), 60 + r * Math.sin(a)); }
    c.fill();
  });
  const leafTex = canvasTex(256, 256, c => {
    const g = c.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, '#2f7d3f'); g.addColorStop(1, '#5fb565');
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    c.strokeStyle = 'rgba(220,255,210,.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(128, 230); c.lineTo(128, 10); c.stroke();
    c.lineWidth = 1.6; c.strokeStyle = 'rgba(210,250,200,.38)';
    for (let i = 0; i < 9; i++) { const y = 210 - i * 22; c.beginPath(); c.moveTo(128, y); c.quadraticCurveTo(80, y - 18, 20, y - 30); c.moveTo(128, y); c.quadraticCurveTo(176, y - 18, 236, y - 30); c.stroke(); }
  });
  const shadowTex = canvasTex(128, 128, c => {
    const g = c.createRadialGradient(64, 64, 4, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 128, 128);
  });
  // Màn hình TV: nhận diện DANAVA (logo thật nạp xong thì vẽ đè)
  const tvCanvas = document.createElement('canvas'); tvCanvas.width = 1024; tvCanvas.height = 576;
  const drawTV = (logo?: HTMLImageElement) => {
    const c = tvCanvas.getContext('2d')!;
    // Giao diện minh hoạ bảng điều khiển DANAVA Studio (không có số liệu)
    const rr = (x: number, y: number, w: number, h: number, r: number, fill: string) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); };
    c.fillStyle = '#eef1f7'; c.fillRect(0, 0, 1024, 576);
    const sb = c.createLinearGradient(0, 0, 0, 576); sb.addColorStop(0, '#16275e'); sb.addColorStop(1, '#22398a');
    c.fillStyle = sb; c.fillRect(0, 0, 210, 576);
    if (logo) c.drawImage(logo, 22, 30, 554 * .3, 135 * .3);
    ['Tổng quan', 'Lịch lớp', 'Hội viên', 'Bán hàng', 'Báo cáo'].forEach((t, i) => {
      if (i === 0) rr(14, 104, 182, 40, 10, 'rgba(242,107,29,.95)');
      rr(30, 117 + i * 52, 14, 14, 4, i === 0 ? '#fff' : 'rgba(255,255,255,.45)');
      c.fillStyle = i === 0 ? '#fff' : 'rgba(255,255,255,.75)'; c.font = '600 19px sans-serif'; c.fillText(t, 56, 131 + i * 52);
    });
    c.fillStyle = '#13244f'; c.font = '700 30px sans-serif'; c.fillText('DANAVA Studio', 240, 56);
    c.fillStyle = '#7a849c'; c.font = '500 17px sans-serif'; c.fillText('Tổng quan vận hành', 240, 84);
    rr(870, 30, 124, 40, 20, '#f26b1d'); c.fillStyle = '#fff'; c.font = '700 17px sans-serif'; c.fillText('+ Đặt lớp', 892, 56);
    ['#f26b1d', '#2b4294', '#19b27b', '#ffb347'].forEach((col, i) => {
      const x = 240 + i * 192; rr(x, 108, 176, 96, 14, '#fff'); rr(x + 16, 124, 30, 30, 9, col);
      rr(x + 16, 166, 90, 12, 6, '#dfe3ee'); rr(x + 16, 184, 56, 10, 5, '#eceff5');
    });
    rr(240, 222, 480, 324, 16, '#fff');
    c.fillStyle = '#13244f'; c.font = '700 19px sans-serif'; c.fillText('Hoạt động trong tuần', 262, 256);
    const pts = [[262, 480], [330, 450], [398, 462], [466, 410], [534, 392], [602, 350], [690, 300]];
    const ag = c.createLinearGradient(0, 290, 0, 520); ag.addColorStop(0, 'rgba(242,107,29,.35)'); ag.addColorStop(1, 'rgba(242,107,29,0)');
    c.fillStyle = ag; c.beginPath(); c.moveTo(262, 520); pts.forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(690, 520); c.fill();
    c.strokeStyle = '#f26b1d'; c.lineWidth = 4; c.beginPath(); pts.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.stroke();
    rr(738, 222, 256, 324, 16, '#fff');
    c.fillStyle = '#13244f'; c.font = '700 19px sans-serif'; c.fillText('Lịch lớp hôm nay', 758, 256);
    [['Yoga', '#fff1e6'], ['Pilates', '#eef2fb'], ['Thiền', '#e8f7f0'], ['Spa', '#fff1e6']].forEach(([t, bg], i) => {
      rr(758, 278 + i * 64, 216, 50, 12, bg); c.fillStyle = '#13244f'; c.font = '600 17px sans-serif'; c.fillText(t, 774, 309 + i * 64);
      rr(900, 294 + i * 64, 58, 16, 8, 'rgba(19,36,79,.12)');
    });
  };
  drawTV();
  const tvTex = new THREE.CanvasTexture(tvCanvas); tvTex.colorSpace = THREE.SRGBColorSpace; tvTex.anisotropy = 8; disposables.push(tvTex);
  const logoImg = new Image(); logoImg.onload = () => { drawTV(logoImg); tvTex.needsUpdate = true; wake(); }; logoImg.src = '/assets/danava-logo-light.png';

  /* ================= vật liệu ================= */
  const std = (o: T.MeshStandardMaterialParameters) => { const m = new THREE.MeshStandardMaterial(o); disposables.push(m); return m; };
  const M = {
    floor: std({ map: floorTex, roughness: .38, metalness: 0 }),
    slat: std({ map: slatTex, roughness: .55 }),
    slatBack: std({ color: 0x1e140e, roughness: .8 }),
    panel: () => std({ map: panelTex, roughness: .8, transparent: true }),
    rim: std({ map: slatTex, roughness: .5 }),
    ceilingEdge: std({ color: 0xf1ece4, roughness: .9 }),
    cove: std({ color: 0xfff1d6, emissive: 0xffe2b0, emissiveIntensity: 0 }),
    downlight: std({ color: 0xfff7e6, emissive: 0xfff0cc, emissiveIntensity: 0 }),
    table: std({ map: tableTex, roughness: .42 }),
    frameBlack: std({ color: 0x15161a, roughness: .35, metalness: .55 }),
    fabric: std({ color: 0x17181c, roughness: .92 }),
    mesh: std({ color: 0x1b1c21, roughness: .8, metalness: .1 }),
    chrome: std({ color: 0xe8ebee, roughness: .16, metalness: 1 }),
    desk: std({ map: deskTex, roughness: .28 }),
    door: std({ map: doorTex, roughness: .22 }),
    doorGlass: std({ color: 0xcfdde3, roughness: .2, metalness: .1, transparent: true, opacity: .55, envMapIntensity: 1.4 }),
    lightWood: std({ map: lightWood, roughness: .35 }),
    sofa: std({ map: sofaTex, roughness: .9 }),
    winFrame: std({ color: 0x2b2e34, roughness: .35, metalness: .6 }),
    glass: std({ color: 0xe4f2f8, roughness: .03, metalness: .15, transparent: true, opacity: .18, envMapIntensity: 1.6, depthWrite: false }),
    blind: std({ color: 0x8e9196, roughness: .5, metalness: .4 }),
    tvBody: std({ color: 0x0c0d10, roughness: .3, metalness: .3 }),
    tvScreen: std({ map: tvTex, emissive: 0xffffff, emissiveMap: tvTex, emissiveIntensity: 0, color: 0x050608, roughness: .25 }),
    gold: std({ color: 0xd7b45a, roughness: .25, metalness: 1 }),
    granite: std({ color: 0x23272e, roughness: .18, metalness: .2 }),
    red: std({ color: 0x7a1a1a, roughness: .35 }),
    white: std({ color: 0xf6f3ec, roughness: .6 }),
    clearGlass: std({ color: 0xffffff, roughness: .05, metalness: .1, transparent: true, opacity: .35, envMapIntensity: 1.5 }),
    leaf: std({ map: leafTex, roughness: .55, side: THREE.DoubleSide }),
    stem: std({ color: 0x5f8a45, roughness: .6 }),
    pot: std({ color: 0x6b6e75, roughness: .85 }),
    soil: std({ color: 0x3a2c22, roughness: 1 }),
    base: std({ color: 0xfbf6ee, roughness: .75 }),
    baseNavy: std({ color: 0x13244f, roughness: .45 }),
    baseOrange: std({ color: 0xf26b1d, roughness: .4, emissive: 0xf26b1d, emissiveIntensity: .15 }),
    shadow: (() => { const m = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .8 }); disposables.push(m); return m; })(),
    flag: std({ map: flagTex, side: THREE.DoubleSide, roughness: .8 }),
    cert: std({ map: certTex, roughness: .5 }),
    stub: std({ map: panelTex, roughness: .8, color: 0xf3eee6 })
  };

  /* ================= tiện ích hình khối ================= */
  const geos: T.BufferGeometry[] = [];
  const g = <G extends T.BufferGeometry>(x: G) => { geos.push(x); return x; };
  const add = (parent: T.Object3D, geo: T.BufferGeometry, mat: T.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz);
    m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m;
  };
  const rbox = (w: number, h: number, d: number, r = .015) => g(new RoundedBox(w, h, d, 3, Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001)));
  const bx = (w: number, h: number, d: number) => g(new THREE.BoxGeometry(w, h, d));
  const tube = (pts: [number, number, number][], r = .012) => g(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), 48, r, 10, false));
  const contact = (parent: T.Object3D, w: number, d: number, x: number, z: number, o = .8) => {
    const m = new THREE.Mesh(g(new THREE.PlaneGeometry(w, d)), M.shadow); m.rotation.x = -Math.PI / 2; m.position.set(x, .004, z); m.renderOrder = 1;
    (m.material as T.MeshBasicMaterial).opacity = o; parent.add(m); return m;
  };

  /* ================= kích thước phòng ================= */
  const W = 5.2, D = 5.2, H = 2.8, TH = .1;
  const L = -W / 2, R = W / 2, BK = -D / 2, FR = D / 2;
  const model = new THREE.Group(); scene.add(model);

  // Trình tự xuất hiện
  type Stage = { obj: T.Object3D; kind: 'base' | 'rise' | 'drop'; at: number; dur: number; y0: number };
  const stages: Stage[] = [];
  const stage = (obj: T.Object3D, kind: Stage['kind'], at: number, dur = .6) => { stages.push({ obj, kind, at, dur, y0: obj.position.y }); return obj; };

  /* ---------- đế mô hình: mỏng, sạch, vạch navy + cam ---------- */
  const base = new THREE.Group(); model.add(base);
  add(base, bx(W + TH * 2, .2, D + TH * 2), M.floor, 0, -.1, 0);
  add(base, rbox(W + .5, .1, D + .5, .04), M.base, 0, -.25, 0);
  add(base, rbox(W + .52, .016, D + .52, .006), M.baseOrange, 0, -.308, 0);
  add(base, rbox(W + .54, .06, D + .54, .025), M.baseNavy, 0, -.346, 0);
  stage(base, 'base', 0, .7);

  /* ---------- vách (gốc ở chân để "dựng lên") ---------- */
  type Wall = { group: T.Group; normal: T.Vector3; center: T.Vector3; mats: T.Material[]; extras: T.Object3D[]; stubs: T.Object3D[]; shown: boolean };
  const walls: Wall[] = [];
  const wall = (center: [number, number, number], normal: [number, number, number]) => {
    const grp = new THREE.Group(); grp.position.set(center[0], 0, center[2]); model.add(grp);
    const w: Wall = { group: grp, normal: new THREE.Vector3(...normal), center: new THREE.Vector3(center[0], H / 2, center[2]), mats: [], extras: [], stubs: [], shown: true };
    walls.push(w); return w;
  };
  const fadeable = (w: Wall, m: T.Material) => { const c = m.clone(); c.transparent = true; disposables.push(c); w.mats.push(c); return c; };
  const slatRun = (parent: T.Object3D, len: number, along: 'x' | 'z', h: number, y0: number, depthDir: number, slatMat: T.Material = M.slat, backMat: T.Material = M.slatBack) => {
    const n = Math.round(len / .07);
    const geo = g(new THREE.BoxGeometry(along === 'x' ? .045 : .03, h, along === 'x' ? .03 : .045));
    const inst = new THREE.InstancedMesh(geo, slatMat, n); inst.castShadow = true; inst.receiveShadow = true;
    const mtx = new THREE.Matrix4();
    for (let i = 0; i < n; i++) {
      const p = -len / 2 + .035 + i * .07;
      mtx.makeTranslation(along === 'x' ? p : .018 * depthDir, y0 + h / 2, along === 'x' ? .018 * depthDir : p);
      inst.setMatrixAt(i, mtx);
    }
    parent.add(inst);
    add(parent, bx(along === 'x' ? len : .01, h, along === 'x' ? .01 : len), backMat, 0, y0 + h / 2, 0, 0, 0, 0, false);
    return inst;
  };

  // Vách cuối (TV): lam sẫm | tấm sáng | lam sẫm giữa (TV) | tấm sáng | lam sẫm
  const back = wall([0, 0, BK - TH / 2], [0, 0, 1]);
  add(back.group, bx(W, H, TH), fadeable(back, M.panel()), 0, H / 2, 0);
  const sec = [[-2.13, .94, 'slat'], [-1.18, .97, 'panel'], [0, 1.39, 'slat'], [1.18, .97, 'panel'], [2.13, .94, 'slat']] as const;
  sec.forEach(([cx, wd, kind]) => {
    const grp = new THREE.Group(); grp.position.set(cx, 0, TH / 2 + .02); back.group.add(grp);
    if (kind === 'slat') slatRun(grp, wd, 'x', H - .42, 0, 1);
  });
  // Vách trái: tấm vân sáng, cửa gỗ, khung chứng nhận, công tắc
  const left = wall([L - TH / 2, 0, 0], [1, 0, 0]);
  add(left.group, bx(TH, H, D), fadeable(left, M.panel()), 0, H / 2, 0);
  const door = new THREE.Group(); door.position.set(TH / 2 + .01, 0, 1.55); left.group.add(door);
  add(door, rbox(.06, 2.02, .96, .01), fadeable(left, M.door), .03, 1.01, 0);
  add(door, rbox(.07, 2.08, 1.04, .01), fadeable(left, M.lightWood), 0, 1.04, 0);
  add(door, bx(.02, 1.4, .2), fadeable(left, M.doorGlass), .065, 1.05, -.26);
  add(door, g(new THREE.CylinderGeometry(.012, .012, .14, 12)), fadeable(left, M.chrome), .09, 1.0, .36, 0, 0, Math.PI / 2);
  [[.55, 1.62, .3, .4], [.92, 1.55, .22, .3], [.62, 1.12, .26, .34]].forEach(([z, y, w, h]) => {
    const f = add(left.group, g(new THREE.PlaneGeometry(w, h)), fadeable(left, M.cert), TH / 2 + .012, y, z, 0, Math.PI / 2, 0, false);
    f.receiveShadow = false;
  });
  add(left.group, rbox(.02, .12, .08, .005), fadeable(left, M.white), TH / 2 + .01, 1.15, 2.25);
  // Vách phải: hai bộ cửa kính khung tối + hộp rèm cuốn, giữa là tấm vân sáng
  const right = wall([R + TH / 2, 0, 0], [-1, 0, 0]);
  add(right.group, bx(TH, .3, D), fadeable(right, M.panel()), 0, H - .15, 0);
  add(right.group, bx(TH, H - .3, .45), fadeable(right, M.panel()), 0, (H - .3) / 2, -2.375);
  add(right.group, bx(TH, H - .3, .65), fadeable(right, M.panel()), 0, (H - .3) / 2, -.125);
  add(right.group, bx(TH, H - .3, .5), fadeable(right, M.panel()), 0, (H - .3) / 2, 2.35);
  const glassUnit = (z: number, len: number) => {
    const u = new THREE.Group(); u.position.set(0, 0, z); right.group.add(u);
    const fh = H - .42;
    [-len / 2, 0, len / 2].forEach(p => add(u, bx(.06, fh, .05), fadeable(right, M.winFrame), 0, fh / 2, p));
    add(u, bx(.06, .05, len), fadeable(right, M.winFrame), 0, fh, 0);
    add(u, bx(.06, .05, len), fadeable(right, M.winFrame), 0, .025, 0);
    add(u, bx(.012, fh - .08, len - .06), M.glass, 0, fh / 2, 0, 0, 0, 0, false);
    add(u, rbox(.12, .1, len + .1, .02), fadeable(right, M.blind), -.07, fh + .1, 0);
    [-len / 4, len / 4].forEach(p => add(u, bx(.02, .16, .02), fadeable(right, M.chrome), -.04, 1.0, p + (p < 0 ? .2 : -.2)));
  };
  glassUnit(-1.3, 1.7);
  glassUnit(1.15, 1.9);

  // Viền trần giật cấp: lam gỗ quanh 3 vách + mép trần sáng + đèn hắt + đèn âm trần
  const rim = new THREE.Group(); model.add(rim);
  const rimDepth = .42;
  const rimBack = new THREE.Group(); rimBack.position.set(0, H - .4, BK + .02); rim.add(rimBack); slatRun(rimBack, W, 'x', .4, 0, 1);
  add(rim, bx(W, .05, rimDepth), M.ceilingEdge, 0, H + .02, BK + rimDepth / 2);
  add(rim, bx(W - rimDepth * 2, .025, .03), M.cove, 0, H + .055, BK + rimDepth);
  // viền trần hai bên thuộc vách tương ứng → cùng dựng lên và cùng mờ khi vách che nội thất
  ([[left, 1], [right, -1]] as const).forEach(([w, dir]) => {
    const inner = dir * (TH / 2);
    const run = new THREE.Group(); run.position.set(inner + dir * .02, H - .4, 0); w.group.add(run);
    slatRun(run, D, 'z', .4, 0, dir, fadeable(w, M.slat), fadeable(w, M.slatBack));
    add(w.group, bx(rimDepth, .05, D), fadeable(w, M.ceilingEdge), inner + dir * rimDepth / 2, H + .02, 0);
    w.extras.push(add(w.group, bx(.03, .025, D), M.cove, inner + dir * rimDepth, H + .055, 0));
    // chân vách thấp: khi vách ẩn đi vẫn giữ đường viền căn phòng (kiểu sa bàn cắt)
    const stub = add(w.group, bx(TH + .006, .2, D + .006), M.stub, 0, .1, 0); stub.visible = false; w.stubs.push(stub);
  });
  const dl = g(new THREE.CylinderGeometry(.05, .05, .015, 20));
  [[-1.2, BK + .2], [0, BK + .2], [1.2, BK + .2]].forEach(([x, z]) => add(rim, dl, M.downlight, x, H - .005, z, 0, 0, 0, false));
  stage(rim, 'drop', 1.2, .6);

  /* ---------- TV + kệ ---------- */
  const tv = new THREE.Group(); tv.position.set(0, 0, BK + .02); model.add(tv);
  add(tv, rbox(1.62, .93, .05, .012), M.tvBody, 0, 1.32, .06);
  const screen = add(tv, g(new THREE.PlaneGeometry(1.56, .87)), M.tvScreen, 0, 1.32, .087, 0, 0, 0, false);
  add(tv, rbox(1.3, .36, .34, .02), M.lightWood, 0, .18, .2);
  contact(tv, 1.5, .5, 0, .2, .6);
  stage(tv, 'drop', 1.55, .55);

  /* ---------- bàn họp dài ---------- */
  const TL = 2.4, TW = 1.0, TZ = -.55;
  const table = new THREE.Group(); table.position.set(0, 0, TZ); model.add(table);
  add(table, rbox(TW, .045, TL / 2 - .005, .012), M.table, 0, .745, -TL / 4);
  add(table, rbox(TW, .045, TL / 2 - .005, .012), M.table, 0, .745, TL / 4);
  [-TL / 2 + .08, TL / 2 - .08].forEach(z => {
    add(table, bx(.05, .7, .05), M.frameBlack, -TW / 2 + .06, .36, z);
    add(table, bx(.05, .7, .05), M.frameBlack, TW / 2 - .06, .36, z);
    add(table, bx(TW - .1, .05, .05), M.frameBlack, 0, .025, z);
    add(table, bx(TW - .1, .05, .05), M.frameBlack, 0, .7, z);
  });
  add(table, bx(.05, .05, TL - .2), M.frameBlack, 0, .7, 0);
  add(table, rbox(.5, .5, .55, .02), M.tvBody, 0, .25, .25);
  // vật dụng trên bàn: laptop, cốc thuỷ tinh, máy tính bảng, rổ nhỏ, kệ mica
  add(table, rbox(.32, .012, .22, .004), M.chrome, -.2, .774, .55);
  add(table, g(new THREE.CylinderGeometry(.04, .035, .1, 18)), M.clearGlass, -.32, .82, .85);
  add(table, rbox(.24, .01, .17, .004), M.tvBody, .22, .773, -.2);
  add(table, rbox(.2, .09, .14, .01), M.white, 0, .813, -.75);
  add(table, rbox(.16, .2, .02, .004), M.white, -.05, .87, -1.05);
  contact(table, TW + .5, TL + .4, 0, 0, .85);
  stage(table, 'drop', 1.45, .6);

  /* ---------- ghế chân quỳ ---------- */
  const chair = (x: number, z: number, face: number, at: number) => {
    const c = new THREE.Group(); c.position.set(x, 0, z); c.rotation.y = face; model.add(c);
    // đệm ngồi + lưng lưới mảnh, hơi ngả
    add(c, rbox(.46, .07, .44, .025), M.fabric, 0, .47, 0);
    const bk = new THREE.Group(); bk.position.set(0, .5, -.21); bk.rotation.x = -.14; c.add(bk);
    add(bk, rbox(.42, .7, .03, .012), M.mesh, 0, .36, 0);
    add(bk, tube([[-.215, .02, 0], [-.215, .72, 0]], .009), M.chrome);
    add(bk, tube([[.215, .02, 0], [.215, .72, 0]], .009), M.chrome);
    // khung quỳ inox hai bên + tay vịn cong
    [-.24, .24].forEach(s => {
      add(c, tube([[s, .44, .17], [s, .3, .24], [s, .06, .26], [s, .015, .2], [s, .015, -.16], [s, .03, -.22]], .011), M.chrome);
      add(c, tube([[s, .5, -.2], [s, .64, -.12], [s, .66, .06], [s, .58, .17], [s, .47, .18]], .009), M.chrome);
      add(c, rbox(.04, .025, .2, .01), M.fabric, s, .665, -.02);
    });
    add(c, tube([[-.24, .015, -.18], [0, .01, -.2], [.24, .015, -.18]], .009), M.chrome);
    contact(c, .7, .7, 0, 0, .55);
    stage(c, 'drop', at, .5);
  };
  [-1.95, -1.38, -.81, -.24].forEach((z, i) => {
    chair(-.78, TZ + z + .96, Math.PI / 2, 1.6 + i * .07);
    chair(.78, TZ + z + .96, -Math.PI / 2, 1.64 + i * .07);
  });

  /* ---------- ghế tiếp khách khung gỗ (trước trái) ---------- */
  const sofa = new THREE.Group(); sofa.position.set(L + .62, 0, FR - .95); sofa.rotation.y = Math.PI / 2 - .15; model.add(sofa);
  add(sofa, rbox(1.2, .06, .62, .015), M.lightWood, 0, .3, 0);
  add(sofa, rbox(1.12, .14, .56, .04), M.sofa, 0, .4, .02);
  add(sofa, rbox(1.12, .44, .1, .035), M.sofa, 0, .68, -.25);
  [-.6, .6].forEach(s => {
    add(sofa, rbox(.07, .06, .68, .02), M.lightWood, s, .62, 0);
    [-.28, .28].forEach(zz => add(sofa, rbox(.06, .6, .06, .01), M.lightWood, s, .3, zz));
    for (let k = 0; k < 4; k++) add(sofa, bx(.03, .26, .02), M.lightWood, s, .45, -.18 + k * .12);
  });
  contact(sofa, 1.5, .9, 0, 0);
  stage(sofa, 'drop', 1.75, .55);
  // bàn trà kính
  const coffee = new THREE.Group(); coffee.position.set(L + .62, 0, FR - .22); model.add(coffee);
  add(coffee, rbox(.6, .025, .5, .008), M.clearGlass, 0, .45, 0);
  add(coffee, rbox(.6, .04, .5, .01), M.lightWood, 0, .42, 0);
  [[-.26, -.21], [.26, -.21], [-.26, .21], [.26, .21]].forEach(([x, z]) => add(coffee, bx(.04, .42, .04), M.lightWood, x, .21, z));
  contact(coffee, .8, .7, 0, 0);
  stage(coffee, 'drop', 1.8, .5);

  /* ---------- bàn làm việc gỗ tối (trước phải) ---------- */
  const desk = new THREE.Group(); desk.position.set(R - .7, 0, FR - .95); desk.rotation.y = .12; model.add(desk);
  add(desk, rbox(.82, .055, 1.7, .02), M.desk, 0, .78, 0);
  add(desk, rbox(.76, .72, 1.6, .02), M.desk, 0, .38, .02);
  [-.4, 0, .4].forEach(zz => add(desk, bx(.005, .2, .5), M.slatBack, -.385, .55, zz));
  // cờ Việt Nam trên đế mạ vàng
  add(desk, g(new THREE.CylinderGeometry(.06, .07, .03, 24)), M.gold, -.2, .82, .45);
  add(desk, g(new THREE.CylinderGeometry(.006, .006, .48, 10)), M.gold, -.2, 1.05, .45);
  add(desk, g(new THREE.SphereGeometry(.014, 12, 8)), M.gold, -.2, 1.3, .45);
  const flagGeo = g(new THREE.PlaneGeometry(.28, .19, 12, 4));
  const fp = flagGeo.attributes.position as T.BufferAttribute;
  for (let i = 0; i < fp.count; i++) fp.setZ(i, Math.sin((fp.getX(i) + .14) * 14) * .012 * (fp.getX(i) + .14) * 4);
  flagGeo.computeVertexNormals();
  add(desk, flagGeo, M.flag, -.2, 1.17, .3, 0, Math.PI / 2, 0);
  // kỷ niệm chương đứng, quả cầu đá trên đế đỏ, cốc bút, bảng giấy khen nằm
  add(desk, rbox(.04, .34, .26, .008), M.white, .2, .98, -.55, 0, 0, -.12);
  add(desk, rbox(.03, .14, .12, .004), M.gold, .18, 1.0, -.55, 0, 0, -.12);
  add(desk, rbox(.1, .04, .32, .008), M.tvBody, .2, .825, -.55);
  add(desk, g(new THREE.CylinderGeometry(.08, .1, .1, 24)), M.red, .1, .86, .7);
  add(desk, g(new THREE.SphereGeometry(.15, 32, 20)), M.granite, .1, 1.05, .7);
  add(desk, g(new THREE.CylinderGeometry(.035, .035, .12, 16)), M.clearGlass, -.18, .87, .05);
  add(desk, g(new THREE.PlaneGeometry(.36, .26)), M.cert, .1, .812, .1, -Math.PI / 2, 0, .25, false);
  contact(desk, 1.2, 2.1, 0, 0, .9);
  stage(desk, 'drop', 1.85, .55);

  /* ---------- cây môn lá lớn ngoài cửa kính ---------- */
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 1);
  leafShape.bezierCurveTo(.42, .72, .62, .3, .46, -.05);
  leafShape.bezierCurveTo(.36, -.24, .16, -.3, 0, -.12);
  leafShape.bezierCurveTo(-.16, -.3, -.36, -.24, -.46, -.05);
  leafShape.bezierCurveTo(-.62, .3, -.42, .72, 0, 1);
  const leafGeo = g(new THREE.ShapeGeometry(leafShape, 18));
  const lp = leafGeo.attributes.position as T.BufferAttribute, uv = leafGeo.attributes.uv as T.BufferAttribute;
  for (let i = 0; i < lp.count; i++) {
    const x = lp.getX(i), y = lp.getY(i);
    lp.setZ(i, -.22 * x * x - .12 * (y - .3) * (y - .3) + .05);
    uv.setXY(i, (x + .62) / 1.24, (y + .3) / 1.3);
  }
  leafGeo.computeVertexNormals();
  const plants: { leaf: T.Object3D; phase: number; base: number }[] = [];
  const plant = (z: number, scale: number, seedOff: number) => {
    const p = new THREE.Group(); p.position.set(R + .55, 0, z); model.add(p);
    add(p, g(new THREE.CylinderGeometry(.22, .18, .34, 24)), M.pot, 0, .17, 0);
    add(p, g(new THREE.CylinderGeometry(.2, .2, .02, 24)), M.soil, 0, .34, 0);
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + seedOff, hgt = (1.05 + (k % 3) * .32) * scale, lean = .22 + (k % 2) * .12;
      const tip: [number, number, number] = [Math.cos(a) * lean, hgt, Math.sin(a) * lean];
      add(p, tube([[0, .34, 0], [tip[0] * .4, hgt * .6, tip[2] * .4], tip], .014), M.stem);
      const holder = new THREE.Group(); holder.position.set(...tip); p.add(holder);
      const leaf = new THREE.Mesh(leafGeo, M.leaf); leaf.castShadow = true;
      const s = (.42 + (k % 3) * .1) * scale; leaf.scale.set(s, s * 1.15, s);
      leaf.rotation.set(-1.0 - (k % 2) * .25, 0, 0);
      holder.rotation.y = -a + Math.PI / 2;
      holder.add(leaf);
      plants.push({ leaf: holder, phase: k + seedOff, base: holder.rotation.y });
    }
    stage(p, 'drop', 2.0, .6);
  };
  plant(-1.65, 1.1, .3);
  plant(-.85, .95, 1.7);
  plant(.75, 1.15, 2.6);
  plant(1.65, .9, .9);

  /* ---------- vách dựng lên theo thứ tự ---------- */
  stage(back.group, 'drop', .8, .6);
  stage(left.group, 'drop', .9, .6);
  stage(right.group, 'drop', 1.0, .6);

  /* ================= ánh sáng ================= */
  const hemi = new THREE.HemisphereLight(0xffeccc, 0x6a4a30, .6); scene.add(hemi);
  // ánh sáng ban ngày qua cửa kính (bên phải)
  const sun = new THREE.DirectionalLight(0xffe0b0, 2.2);
  sun.position.set(7, 7.5, 2.5); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 25 });
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .02; sun.shadow.radius = 5;
  model.add(sun, sun.target);   // gắn theo khối: nổi/nghiêng không làm lệch bóng
  const fill = new THREE.DirectionalLight(0xdfe8ff, .45); fill.position.set(-6, 4, 6); scene.add(fill);
  // ánh sáng viền rất nhẹ từ phía sau: tách khối sa bàn khỏi nền
  const rimLight = new THREE.DirectionalLight(0xfff0dc, .7); rimLight.position.set(-3, 3, -9); scene.add(rimLight);
  // bóng đổ lớn, mềm dưới đế (nằm ngoài khối nổi; co giãn theo độ cao)
  const floorMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: .5, color: 0x3a2a1c }); disposables.push(floorMat);
  const floor = new THREE.Mesh(g(new THREE.PlaneGeometry(W + 2.6, D + 2.6)), floorMat);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -.75; scene.add(floor);
  // đèn nội thất ấm (sáng dần trong màn mở đầu)
  const warm1 = new THREE.PointLight(0xffd7a0, 0, 5.5, 2); warm1.position.set(0, H - .3, -1.2); scene.add(warm1);
  const warm2 = new THREE.PointLight(0xffd7a0, 0, 5, 2); warm2.position.set(-.6, H - .3, 1.6); scene.add(warm2);
  const tvGlow = new THREE.PointLight(0x5b7bd8, 0, 3, 2); tvGlow.position.set(0, 1.3, BK + .7); scene.add(tvGlow);
  // ánh sáng hắt ấm lên vách lam phía sau
  const wash = new THREE.SpotLight(0xffc98a, 0, 7, .9, .7, 1.6); wash.position.set(0, H - .1, BK + 2.2); wash.target.position.set(0, .9, BK); scene.add(wash, wash.target);

  /* ================= văn phòng biến thành bảng mã QR ================= */
  // Vật liệu không chịu đèn, không tone-mapping: màu đúng như đã thử quét. Ô dữ liệu là lớp riêng để "mọc" từ tâm ra.
  let qrGroup: T.Group | null = null, qrBoard: T.Group | null = null, qrShadow: T.Mesh | null = null, sheenTex: T.Texture | null = null, beam: T.Mesh | null = null, beamFrom = 0, beamSpan = 0, beamT = 0, qrLayers: { mesh: T.InstancedMesh; studs: Stud[] }[] = [], gone = false;
  const QS = W + .5;
  if (cb.qrUrl) {
    const url = cb.qrUrl;
    qrGroup = new THREE.Group(); qrGroup.visible = false; model.add(qrGroup);
    const board = new THREE.Group(); qrGroup.add(board); qrBoard = board;
    const loadImage = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => { const img = new Image(); img.onload = () => resolve(img); img.onerror = reject; img.src = src; });
    const font = getComputedStyle(document.body).fontFamily;
    const flat = (map: T.Texture) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }); disposables.push(m); return m; };
    Promise.all([loadImage('/assets/danava-mark.png'), loadImage('/assets/danava-logo-light.png'),
      // nạp đủ bộ chữ tiếng Việt trước khi vẽ lên canvas
      document.fonts.load(`700 38px ${font}`, 'Quét Tư vấn cùng').catch(() => []), document.fonts.load(`500 27px ${font}`, 'Đà Nẵng').catch(() => [])
    ]).then(([mark, logo]) => {
      if (gone) return;
      const layout = qrLayout(url, mark);
      const px = coarse ? 1400 : 2048, k = QS / BOARD;
      const face = new THREE.Mesh(g(new THREE.PlaneGeometry(QS, QS).rotateX(-Math.PI / 2)), flat(canvasTex(px, px, c => drawBoard(c, px, layout, logo, mark, font))));
      face.position.y = .19; face.renderOrder = 2; board.add(face);

      // thân gỗ dày dưới mặt bảng, thấy được lúc camera đang bay lên
      const r = 70 * k, h = QS / 2 - .006, shape = new THREE.Shape();
      shape.moveTo(-h + r, -h); shape.lineTo(h - r, -h); shape.quadraticCurveTo(h, -h, h, -h + r); shape.lineTo(h, h - r); shape.quadraticCurveTo(h, h, h - r, h);
      shape.lineTo(-h + r, h); shape.quadraticCurveTo(-h, h, -h, h - r); shape.lineTo(-h, -h + r); shape.quadraticCurveTo(-h, -h, -h + r, -h);
      const body = new THREE.Mesh(g(new THREE.ExtrudeGeometry(shape, { depth: .18, bevelEnabled: false, curveSegments: 10 }).rotateX(-Math.PI / 2)), std({ color: 0xb98350, roughness: .5 }));
      board.add(body);

      // bóng mềm theo hình bảng, nằm thấp hơn mép bảng lúc nghiêng hết cỡ
      const square = (side: number) => g(new THREE.PlaneGeometry(side, side).rotateX(-Math.PI / 2));
      qrShadow = new THREE.Mesh(square(QS * SHADOW_SPAN), flat(canvasTex(512, 512, c => drawShadow(c, 512))));
      qrShadow.position.y = -.4; qrShadow.renderOrder = 1; qrGroup!.add(qrShadow);

      if (!still) {
        sheenTex = canvasTex(512, 4, c => drawSheen(c, 512, 4));
        sheenTex.center.set(.5, .5); sheenTex.rotation = .45;
        const shineMat = flat(sheenTex), mask = canvasTex(512, 512, c => drawSheenMask(c, 512));
        mask.colorSpace = THREE.NoColorSpace; shineMat.alphaMap = mask;
        const shine = new THREE.Mesh(square(QS), shineMat);
        shine.position.y = .199; shine.renderOrder = 4; board.add(shine);

        const span = layout.n * layout.cell;
        beamFrom = (layout.origin.y - BOARD / 2) * k; beamSpan = span * k;
        const beamMat = flat(canvasTex(256, 32, c => drawBeam(c, 256, 32))); beamMat.opacity = 0;
        beam = new THREE.Mesh(g(new THREE.PlaneGeometry(span * k, 12 * k).rotateX(-Math.PI / 2)), beamMat);
        beam.position.y = .202; beam.renderOrder = 5; board.add(beam);
      }

      const tile = g(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2));
      qrLayers = (['navy', 'blue', 'orange'] as const).flatMap(ink => {
        const studs = layout.studs.filter(s => s.ink === ink);
        if (!studs.length) return [];
        const mesh = new THREE.InstancedMesh(tile, flat(canvasTex(64, 64, c => drawStud(c, 64, ink))), studs.length);
        mesh.renderOrder = 3; mesh.frustumCulled = false; board.add(mesh);
        return [{ mesh, studs }];
      });
      paintStuds();
      wake();
    }).catch(() => { /* không tải được ảnh: vẫn còn liên kết "Mở Zalo" */ });
  }
  let qrK = 0, qrGoal = 0, builtNow = false, latched = false, lockUntil = 0, lockArmed = false, chose = false;
  // Vừa hoàn thiện: chặn lướt XUỐNG khoảng 2 s để nút QR rơi xuống và khách kịp chọn; lướt lên vẫn được
  // Không giữ khi khách đã chọn QR, khi bìa đã trôi khỏi màn hình (tải lại giữa trang, kéo thanh cuộn),
  // khi đang gõ (phím cách!) hoặc cuộn bên trong hộp thoại (ANNA, menu). Không bao giờ giữ quá HOLD_MAX.
  const HOLD = 2000, HOLD_MAX = 4000;
  const holding = () => performance.now() < lockUntil && (pin?.getBoundingClientRect().bottom ?? 0) > window.innerHeight * .6;
  const ownInput = (e: Event) => e.target instanceof Element && !!e.target.closest('input, textarea, select, [contenteditable], dialog');
  const onLockWheel = (e: WheelEvent) => { if (e.deltaY > 0 && !ownInput(e) && holding()) e.preventDefault(); };
  const onLockKey = (e: KeyboardEvent) => { if (['ArrowDown', 'PageDown', ' ', 'End'].includes(e.key) && !ownInput(e) && holding()) e.preventDefault(); };
  window.addEventListener('wheel', onLockWheel, { passive: false });
  window.addEventListener('keydown', onLockKey);
  const qrMtx = new THREE.Matrix4(), qrPos = new THREE.Vector3(), qrScale = new THREE.Vector3(), qrQuat = new THREE.Quaternion();
  // hàm khai báo (hoisted): được gọi cả khi ảnh vừa tải xong lẫn mỗi khung hình
  function paintStuds() {
    const e2 = THREE.MathUtils.clamp((qrK - .3) / .7, 0, 1), k = QS / BOARD;
    for (const { mesh, studs } of qrLayers) {
      studs.forEach((s, i) => {
        const h = 1 - Math.pow(1 - THREE.MathUtils.clamp(e2 * 2.1 - .2 - s.d * .64, 0, 1), 3);   // mọc từ tâm ra ngoài
        const size = Math.max(.0001, s.size * k * h);
        qrPos.set((s.x - BOARD / 2) * k, .196, (s.y - BOARD / 2) * k); qrScale.set(size, 1, size);
        mesh.setMatrixAt(i, qrMtx.compose(qrPos, qrQuat, qrScale));
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  const toggleQr = () => {
    if (!qrGroup || !builtNow) return;
    chose = true; lockArmed = false; lockUntil = 0;   // đã chọn rồi thì trả quyền cuộn ngay
    qrGoal = qrGoal ? 0 : 1; cb.qr(qrGoal === 1);
    wrap.classList.toggle('is-qr', qrGoal === 1);
    vel = 0; resetting = true; aimX = aimY = beamT = 0; fit(); wake();
  };

  /* ================= camera & tương tác ================= */
  // Góc mặc định 3/4 phía trước-trái, hơi cao: thấy rõ bàn họp, TV và cửa kính bên phải
  const AZ = .5, EL = .62, QR_TILT = THREE.MathUtils.degToRad(6);
  const coarse = window.matchMedia('(hover: none), (pointer: coarse)').matches;
  let az = AZ, elv = EL, distK = 1;
  let yaw = 0, vel = 0, drag = false, lastX = 0, userMoved = false;
  let tiltX = 0, tiltY = 0, aimX = 0, aimY = 0;          // nghiêng theo con trỏ (có độ trễ)
  let floatT = 0, lastNow = 0;                           // đồng hồ chuyển động nổi (dừng khi kéo)
  const target = new THREE.Vector3(0, .36, -.1);
  const wrap = (el.closest('.hb-cover__3d') as HTMLElement | null) ?? el;
  const hero = (el.closest('.hb-cover') as HTMLElement | null) ?? wrap;
  let fitDist = 20, qrDist = 12;
  const qrTarget = new THREE.Vector3(0, .19, 0), camAim = new THREE.Vector3();
  const fit = () => {
    const w = el.clientWidth || el.parentElement!.clientWidth, h = el.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const r = 4.6, vf = THREE.MathUtils.degToRad(camera.fov) / 2, hf = Math.atan(Math.tan(vf) * camera.aspect);
    fitDist = Math.max(r / Math.sin(vf), r / Math.sin(hf)) * .84;
    // Bảng QR lấp gần hết khung, chừa chỗ cho nút và dòng hướng dẫn (máy hẹp: dòng hướng dẫn nằm dưới)
    const narrow = w < 560, top = 76, bottom = narrow ? 50 : 2;
    // Laptop thấp: khung 3D cao hơn màn hình → chỉ tính phần nhìn thấy khi bìa đang ghim
    let seen = h;
    if (scrollMode && pinInner) {
      const pinnedTop = (parseFloat(getComputedStyle(pinInner).top) || 0) + el.getBoundingClientRect().top - pinInner.getBoundingClientRect().top;
      seen = Math.min(h, window.innerHeight - pinnedTop);
    }
    // chừa hai bên và phía dưới cho bóng đổ + độ nghiêng (máy hẹp: bóng rơi vào khoảng của dòng hướng dẫn)
    const below = narrow ? 0 : .06, room = seen - top - bottom;
    const side = Math.max(120, Math.min(w / 1.09, room / (1 + below))), unit = side / QS;
    qrDist = h / unit / 2 / Math.tan(vf);
    qrTarget.z = -((top + (room - side * below) / 2) - h / 2) / unit;   // ngắm lệch → bảng nằm giữa vùng trống
    wrap.classList.toggle('is-narrow', narrow);
    wrap.style.setProperty('--qr-cut', `${Math.max(0, h - seen)}px`);   // phần khung nằm dưới mép màn hình
    camera.updateProjectionMatrix();
    wake();
  };
  const placeCamera = () => {
    const qe = qrK <= 0 ? 0 : (qrK < .5 ? 4 * qrK * qrK * qrK : 1 - Math.pow(-2 * qrK + 2, 3) / 2);
    const d = THREE.MathUtils.lerp(fitDist * distK, qrDist, qe);
    const a = THREE.MathUtils.lerp(az, 0, qe), e = THREE.MathUtils.lerp(elv, Math.PI / 2 - .0005, qe);
    camAim.lerpVectors(target, qrTarget, qe);
    camera.position.set(camAim.x - Math.sin(a) * Math.cos(e) * d, camAim.y + Math.sin(e) * d, camAim.z + Math.cos(a) * Math.cos(e) * d);
    camera.lookAt(camAim);
  };
  let resetting = false;
  let downX = 0, downY = 0, downT = 0;
  canvas.addEventListener('pointerdown', e => { drag = true; resetting = false; lastX = e.clientX; downX = e.clientX; downY = e.clientY; downT = performance.now(); canvas.setPointerCapture(e.pointerId); el.classList.add('is-drag'); wake(); });
  canvas.addEventListener('pointermove', e => {
    if (!drag || qrGoal) return;
    vel = (e.clientX - lastX) * .005; yaw = THREE.MathUtils.clamp(yaw + vel, -.7, .7); lastX = e.clientX;
    if (!userMoved && Math.abs(yaw) > .05) { userMoved = true; cb.moved(true); }
    wake();
  });
  const up = (e: PointerEvent) => {
    const tap = e.type === 'pointerup' && Math.hypot(e.clientX - downX, e.clientY - downY) < 6 && performance.now() - downT < 400;
    drag = false; el.classList.remove('is-drag');
    if (tap) toggleQr();
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  const onHover = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    if (qrGoal) {
      // bảng QR nghiêng theo vị trí con trỏ so với chính khung 3D
      const b = el.getBoundingClientRect();
      aimX = THREE.MathUtils.clamp((e.clientX - b.left - b.width / 2) / (b.width / 2), -1, 1);
      aimY = THREE.MathUtils.clamp((e.clientY - b.top - b.height / 2) / (b.height / 2), -1, 1);
      return;
    }
    const r = hero.getBoundingClientRect();
    aimX = THREE.MathUtils.clamp((e.clientX - (r.left + r.width * .62)) / (r.width * .45), -1, 1);
    aimY = THREE.MathUtils.clamp((e.clientY - (r.top + r.height * .45)) / (r.height * .55), -1, 1);
  };
  const onLeave = () => { aimX = 0; aimY = 0; };
  if (!still && !coarse) { hero.addEventListener('pointermove', onHover); hero.addEventListener('pointerleave', onLeave); }
  const reset = () => { resetting = true; vel = 0; wake(); };
  const ro = new ResizeObserver(fit); ro.observe(el);
  window.addEventListener('resize', fit);

  /* ================= vòng lặp ================= */
  const ease = (k: number) => 1 - Math.pow(1 - k, 3);
  const inOut = (k: number) => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
  const INTRO = 3.0;
  let started = false, tStart = 0, frame = 0, visible = true, readySent = false, settledSent = false;
  const tmp = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  if (!still) wrap.classList.add('is-intro');

  // Cuộn để dựng: hero nằm trong .hb-pin (phần tử con dính) → tiến độ cuộn 0..1 điều khiển dòng thời gian
  const pin = (el.closest('.hb-pin') as HTMLElement | null);
  const pinInner = pin?.firstElementChild as HTMLElement | null;
  const pinTotal = () => pin && pinInner ? pin.offsetHeight - pinInner.offsetHeight : 0;
  const scrollMode = !still && pinTotal() > 40;
  const scrollP = () => {
    if (!pin || !pinInner) return 1;
    const total = pinTotal(); if (total <= 0) return 1;
    const top = parseFloat(getComputedStyle(pinInner).top) || 0;
    return THREE.MathUtils.clamp((top - pin.getBoundingClientRect().top) / total, 0, 1);
  };
  const T0 = .72, T1 = 3.3;                 // sàn đã có sẵn ở 0 → đèn & TV sáng ở cuối
  const buildSteps = Array.from(wrap.querySelectorAll<HTMLElement>('[data-build-step]'));
  const STEP_AT = [0, .8, 1.45, 1.75, 2.25];  // Sàn · Vách · Bàn họp · Nội thất · Hoàn thiện
  let pS = scrollMode ? scrollP() : 1, lastStep = -1;
  if (scrollMode) wrap.classList.add('is-building');

  const applyIntro = (t: number) => {
    const ts = scrollMode ? T0 + pS * (T1 - T0) : t * 1.25;   // theo cuộn, hoặc dựng trong ~2,6 s
    const dropH = scrollMode ? 2.6 : .35;                       // khi cuộn: rơi từ trên cao xuống
    stages.forEach(s => {
      const k = THREE.MathUtils.clamp((ts - s.at) / s.dur, 0, 1), e = ease(k);
      s.obj.visible = k > 0;
      if (s.kind === 'base') { s.obj.scale.set(.94 + .06 * e, Math.max(.001, e), .94 + .06 * e); }
      else if (s.kind === 'rise') { s.obj.scale.y = Math.max(.001, e); }
      else { s.obj.position.y = s.y0 + (1 - e) * dropH; s.obj.scale.setScalar(.95 + .05 * e); }
    });
    if (scrollMode) {
      const step = STEP_AT.reduce((acc, at, i) => ts >= at ? i : acc, 0);
      if (step !== lastStep) { lastStep = step; buildSteps.forEach((li, i) => li.classList.toggle('is-on', i <= step)); }
      wrap.style.setProperty('--build', pS.toFixed(3));
    }
    const lk = ease(THREE.MathUtils.clamp((ts - 2.2) / .9, 0, 1));
    M.cove.emissiveIntensity = 2.6 * lk; M.downlight.emissiveIntensity = 3 * lk;
    warm1.intensity = 7.5 * lk; warm2.intensity = 5.5 * lk; wash.intensity = 6 * lk;
    const tk = ease(THREE.MathUtils.clamp((ts - 2.55) / .6, 0, 1));
    M.tvScreen.emissiveIntensity = .95 * tk; M.tvScreen.color.setScalar(.02 + .1 * tk); tvGlow.intensity = 1.6 * tk;
    // camera tiến gần và xoay ~10° rồi dừng ở góc mặc định; mô hình nâng vào vị trí cùng lúc
    const ck = inOut(THREE.MathUtils.clamp(scrollMode ? pS : t / INTRO, 0, 1));
    az = AZ + .18 * (1 - ck); elv = EL + .05 * (1 - ck); distK = 1 + .1 * (1 - ck);
    return scrollMode ? 0 : -.5 * (1 - ease(THREE.MathUtils.clamp(t / 1.8, 0, 1)));
  };

  const fadeWalls = () => {
    walls.forEach(w => {
      tmp.copy(w.normal).applyAxisAngle(Y, model.rotation.y);
      const c = w.center.clone().applyAxisAngle(Y, model.rotation.y);
      const toCam = camera.position.clone().sub(c).normalize();
      const shown = tmp.dot(toCam) > -.12;      // người xem đứng sau vách → vách che nội thất → ẩn, chỉ còn chân vách
      const goal = shown ? 1 : 0;
      w.mats.forEach(m => { m.opacity += (goal - m.opacity) * .18; if (Math.abs(goal - m.opacity) < .01) m.opacity = goal; m.depthWrite = m.opacity > .9; });
      if (shown !== w.shown) {
        w.shown = shown;
        w.extras.forEach(o => { o.visible = shown; });
        w.stubs.forEach(o => { o.visible = !shown; });
        w.group.traverse(o => { if ((o as T.Mesh).isMesh && !w.stubs.includes(o)) o.castShadow = shown; });
        renderer.shadowMap.needsUpdate = true;
      }
    });
  };

  const tick = (now: number) => {
    frame = 0;
    if (!started) { started = true; tStart = now; lastNow = now; }
    const dt = Math.min(.05, (now - lastNow) / 1000); lastNow = now;
    const t = still ? 99 : (now - tStart) / 1000;
    const prevP = pS;
    if (scrollMode) {
      const sp = scrollP();
      if (!latched && sp >= .85) { latched = true; if (!chose) { lockUntil = performance.now() + HOLD_MAX; lockArmed = true; } }   // tới mốc hoàn thiện → giữ yên trang tới khi dựng xong
      else if (latched && sp < .55) latched = false;                                            // lướt ngược xa mới tháo
      const tg = latched ? 1 : Math.min(1, sp / .85);
      pS += (tg - pS) * .14; if (Math.abs(tg - pS) < .0005) pS = tg;
      if (lockArmed && pS > .97) { lockArmed = false; lockUntil = Math.min(lockUntil, performance.now() + HOLD); }   // dựng xong thật sự → dừng thêm ~2 s
      if (!latched && lockArmed) { lockArmed = false; lockUntil = 0; }
    }
    const lift = applyIntro(t);
    const built = scrollMode ? pS > .97 : t > INTRO;
    builtNow = scrollMode ? pS > .95 : t > 2.3;
    if (qrGoal && !builtNow) { qrGoal = 0; cb.qr(false); wrap.classList.remove('is-qr'); }   // cuộn ngược tháo mô hình → bỏ QR
    const prevQr = qrK, qd = qrGoal - qrK;
    qrK = still ? qrGoal : qrK + Math.sign(qd) * Math.min(Math.abs(qd), dt * .62);
    if (qrGroup && qrK > 0) {
      const e1 = ease(THREE.MathUtils.clamp(qrK * 1.8, 0, 1)), e2 = THREE.MathUtils.clamp((qrK - .3) / .7, 0, 1);
      stages.forEach(st => {
        const k = Math.max(.001, 1 - e1); st.obj.scale.multiplyScalar(k);
        if (k < .02) st.obj.visible = false;
      });
      const pop = Math.max(.001, ease(Math.min(1, e2 * 2.4)));
      qrBoard?.scale.setScalar(pop);
      qrShadow?.scale.setScalar(pop);
      if (qrK !== prevQr) paintStuds();
    }
    if (qrGroup) qrGroup.visible = qrK > 0;
    if (qrK !== prevQr) renderer.shadowMap.needsUpdate = true;
    if (!drag) {
      vel *= .93; yaw = THREE.MathUtils.clamp(yaw + vel, -.7, .7);
      if (Math.abs(vel) < .0002) vel = 0;
      if (resetting) {
        yaw += (0 - yaw) * .07;
        if (Math.abs(yaw) < .002) { yaw = 0; resetting = false; if (userMoved) { userMoved = false; cb.moved(false); } }
      }
    }
    // nổi nhẹ: biên độ ~8 px, chu kỳ 8 s (sin tự êm ở hai đầu); tạm dừng khi kéo
    if (!still && !drag) floatT += dt;
    const bob = still ? 0 : Math.sin(floatT * Math.PI * 2 / 8) * (coarse ? .06 : .1) * (scrollMode ? Math.min(1, Math.max(0, (pS - .9) * 10)) : Math.min(1, Math.max(0, t - 1.2)));
    const calm = 1 - Math.min(1, qrK * 2);
    model.position.y = lift + bob * calm;
    floor.scale.setScalar(1 - bob * .35);
    (floor.material as T.MeshBasicMaterial).opacity = Math.max(0, .5 - bob * .9 + lift * .6) * calm;
    // nghiêng theo con trỏ (chậm, biên độ nhỏ); nhãn trôi theo ít hơn để tạo chiều sâu
    tiltX += ((drag ? 0 : aimX) - tiltX) * .045; tiltY += ((drag ? 0 : aimY) - tiltY) * .045;
    model.rotation.y = yaw + tiltX * .08 * calm;
    model.rotation.x = tiltY * .035 * calm;
    if (qrBoard && qrK > 0) {
      const on = THREE.MathUtils.smoothstep(qrK, .5, 1);
      qrBoard.rotation.set(tiltY * QR_TILT * on, 0, -tiltX * QR_TILT * on);
      if (qrShadow) { qrShadow.position.x = -tiltX * .06 * on; qrShadow.position.z = -tiltY * .04 * on; }
      if (sheenTex) sheenTex.offset.x = tiltX * .55 + tiltY * .3 + Math.sin(floatT * Math.PI * 2 / 9) * .6;
      if (beam) {
        if (qrK === 1) beamT += dt;
        const p = Math.min(1, (beamT % 5.4) / 4.6);       // quét 4,6 s rồi nghỉ 0,8 s
        beam.position.z = beamFrom + beamSpan * inOut(p);
        (beam.material as T.MeshBasicMaterial).opacity = .25 * on * Math.min(1, p / .07, (1 - p) / .07);
      }
    }
    wrap.style.setProperty('--hx', (tiltX * 6).toFixed(2));
    wrap.style.setProperty('--hy', (tiltY * 4 - bob * 25).toFixed(2));
    if (!still && built) plants.forEach(p => { p.leaf.rotation.y = p.base + Math.sin(now * .0009 + p.phase) * .05; });
    placeCamera();
    fadeWalls();
    if (scrollMode ? Math.abs(pS - prevP) > .0003 : t < INTRO + .3) renderer.shadowMap.needsUpdate = true;
    model.updateMatrixWorld(); sun.shadow.updateMatrices(sun);   // bóng đã vẽ sẵn vẫn khớp khi khối nổi/xoay
    renderer.render(scene, camera);
    if (!readySent) { readySent = true; cb.ready(); }
    if (!settledSent && (scrollMode ? pS > .95 : t > 2.3)) { settledSent = true; wrap.classList.add('is-settled'); }
    if (scrollMode) wrap.classList.toggle('is-built', pS > .95);
    const settling = drag || resetting || vel !== 0 || qrK !== qrGoal || walls.some(w => w.mats.some(m => m.opacity > 0 && m.opacity < 1));
    if ((!still || settling) && visible && !document.hidden) frame = requestAnimationFrame(tick);
  };
  function wake() { if (!frame && visible) frame = requestAnimationFrame(tick); }
  // chỉ bắt đầu màn mở đầu khi mô hình hiện trên màn hình
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake(); }, { threshold: .15 });
  io.observe(el);
  const onVis = () => { if (!document.hidden) wake(); };
  document.addEventListener('visibilitychange', onVis);
  fit();

  return {
    reset,
    toggleQr,
    dispose: () => {
      gone = true;
      cancelAnimationFrame(frame);
      io.disconnect(); ro.disconnect();
      window.removeEventListener('resize', fit);
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('wheel', onLockWheel); window.removeEventListener('keydown', onLockKey);
      hero.removeEventListener('pointermove', onHover); hero.removeEventListener('pointerleave', onLeave);
      wrap.classList.remove('is-intro', 'is-settled', 'is-building', 'is-built', 'is-qr', 'is-narrow');
      geos.forEach(x => x.dispose());
      disposables.forEach(x => x.dispose());
      envTex.dispose(); pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    }
  };
}
