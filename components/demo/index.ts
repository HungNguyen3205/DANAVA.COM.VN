import type { ReactNode } from 'react';
import { SonTraDemo } from './SonTra';
import { EmberDemo } from './Ember';
import { LotusDemo } from './Lotus';
import { AuroraDemo } from './Aurora';
import { MayDemo } from './May';
import { SaasDemo } from './Saas';
import { BepLuaDemo } from './BepLua';
import { NexaDemo } from './Nexa';
import { MocSenDemo } from './MocSen';
import { CuoiXinhDemo } from './CuoiXinh';
// Kho mẫu landing page theo chủ đề (components/demo/lp/*, app/demo/lp/*.css)
import { GymIronForgeDemo } from './lp/GymIronForge';
import { GymNeonPulseDemo } from './lp/GymNeonPulse';
import { GymHerStudioDemo } from './lp/GymHerStudio';
import { GymFightClubDemo } from './lp/GymFightClub';
import { GymPt12tuanDemo } from './lp/GymPt12tuan';
import { SpaOnsenDemo } from './lp/SpaOnsen';
import { SpaBaliDemo } from './lp/SpaBali';
import { SpaGoldDecoDemo } from './lp/SpaGoldDeco';
import { SpaSkinLabDemo } from './lp/SpaSkinLab';
import { SpaLaThuocDemo } from './lp/SpaLaThuoc';
import { PilatesReformerDemo } from './lp/PilatesReformer';
import { PilatesBauhausDemo } from './lp/PilatesBauhaus';
import { PilatesMeBauDemo } from './lp/PilatesMeBau';
import { PilatesWall28Demo } from './lp/PilatesWall28';
import { PilatesPhucHoiDemo } from './lp/PilatesPhucHoi';
import { PoolHocBoiDemo } from './lp/PoolHocBoi';
import { PoolRooftopDemo } from './lp/PoolRooftop';
import { PoolAquaFitDemo } from './lp/PoolAquaFit';
import { PoolXayHoDemo } from './lp/PoolXayHo';
import { PoolWaterParkDemo } from './lp/PoolWaterPark';
import { KidsMontessoriDemo } from './lp/KidsMontessori';
import { KidsButSapDemo } from './lp/KidsButSap';
import { KidsSongNguDemo } from './lp/KidsSongNgu';
import { KidsRungXanhDemo } from './lp/KidsRungXanh';
import { KidsSteamDemo } from './lp/KidsSteam';

// Kho mẫu website nhiều trang + quản trị (components/demo/web/*, app/demo/web/*.css; danh sách trang: SITE_PAGES)
import { WebNhaHangDemo } from './web/WebNhaHang';
import { WebKhachSanDemo } from './web/WebKhachSan';
import { WebPhongKhamDemo } from './web/WebPhongKham';
import { WebGymSpaDemo } from './web/WebGymSpa';
import { WebGiaoDucDemo } from './web/WebGiaoDuc';
import { WebBatDongSanDemo } from './web/WebBatDongSan';
import { WebThoiTrangDemo } from './web/WebThoiTrang';
import { WebNoiThatDemo } from './web/WebNoiThat';
import { WebDuLichDemo } from './web/WebDuLich';
import { WebDoanhNghiepDemo } from './web/WebDoanhNghiep';

/** slug (lib/web-templates.ts) → component demo. page = đường dẫn con sau /demo/<slug>/ ('' = trang chủ; chỉ mẫu có SITE_PAGES mới dùng). */
/** Component máy chủ (có thể async — mẫu SaaS đọc bảng giá) */
export const DEMOS: Record<string, (p: { page: string }) => ReactNode | Promise<ReactNode>> = {
  'son-tra-residences': SonTraDemo,
  'ember-gym': EmberDemo,
  'lotus-spa': LotusDemo,
  'aurora-gala': AuroraDemo,
  'may-yoga': MayDemo,
  'studio-saas': SaasDemo,
  // Kho mẫu landing page
  'bep-lua': BepLuaDemo,
  'nexa-ai': NexaDemo,
  'moc-sen': MocSenDemo,
  'cuoi-xinh': CuoiXinhDemo,
  'gym-iron-forge': GymIronForgeDemo,
  'gym-neon-pulse': GymNeonPulseDemo,
  'gym-her-studio': GymHerStudioDemo,
  'gym-fight-club': GymFightClubDemo,
  'gym-pt-12tuan': GymPt12tuanDemo,
  'spa-onsen': SpaOnsenDemo,
  'spa-bali': SpaBaliDemo,
  'spa-gold-deco': SpaGoldDecoDemo,
  'spa-skin-lab': SpaSkinLabDemo,
  'spa-la-thuoc': SpaLaThuocDemo,
  'pilates-reformer': PilatesReformerDemo,
  'pilates-bauhaus': PilatesBauhausDemo,
  'pilates-me-bau': PilatesMeBauDemo,
  'pilates-wall-28': PilatesWall28Demo,
  'pilates-phuc-hoi': PilatesPhucHoiDemo,
  'pool-hoc-boi': PoolHocBoiDemo,
  'pool-rooftop': PoolRooftopDemo,
  'pool-aqua-fit': PoolAquaFitDemo,
  'pool-xay-ho': PoolXayHoDemo,
  'pool-water-park': PoolWaterParkDemo,
  'kids-montessori': KidsMontessoriDemo,
  'kids-but-sap': KidsButSapDemo,
  'kids-song-ngu': KidsSongNguDemo,
  'kids-rung-xanh': KidsRungXanhDemo,
  'kids-steam': KidsSteamDemo,
  // Website nhiều trang + quản trị
  'web-nha-hang': WebNhaHangDemo,
  'web-khach-san': WebKhachSanDemo,
  'web-phong-kham': WebPhongKhamDemo,
  'web-gym-spa': WebGymSpaDemo,
  'web-giao-duc': WebGiaoDucDemo,
  'web-bat-dong-san': WebBatDongSanDemo,
  'web-thoi-trang': WebThoiTrangDemo,
  'web-noi-that': WebNoiThatDemo,
  'web-du-lich': WebDuLichDemo,
  'web-doanh-nghiep': WebDoanhNghiepDemo
};
