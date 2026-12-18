import {
  Anton, Bricolage_Grotesque, Cormorant_Garamond, Fraunces, Great_Vibes, Playfair_Display,
  Oswald, Unbounded, Barlow_Condensed, Bungee, Lora, Prata, Josefin_Sans, Montserrat, Baloo_2, Mali, Playpen_Sans,
  Pacifico, Dancing_Script, Space_Grotesk, Chakra_Petch, Yeseva_One, Quicksand, Nunito
} from 'next/font/google';

/* Chữ riêng của các mẫu demo (/demo/*) — chỉ nạp trong app/demo/layout.tsx, không ảnh hưởng website chính. Tất cả có bộ chữ tiếng Việt. */
const anton = Anton({ subsets: ['vietnamese', 'latin'], weight: '400', display: 'swap', variable: '--f-anton' });
const cormorant = Cormorant_Garamond({ subsets: ['vietnamese', 'latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], display: 'swap', variable: '--f-cormorant' });
const vibes = Great_Vibes({ subsets: ['vietnamese', 'latin'], weight: '400', display: 'swap', variable: '--f-vibes' });
const playfair = Playfair_Display({ subsets: ['vietnamese', 'latin'], weight: ['400', '500', '600', '700'], style: ['normal', 'italic'], display: 'swap', variable: '--f-playfair' });
const fraunces = Fraunces({ subsets: ['vietnamese', 'latin'], weight: ['300', '400', '600'], style: ['normal', 'italic'], display: 'swap', variable: '--f-fraunces' });
const bricolage = Bricolage_Grotesque({ subsets: ['vietnamese', 'latin'], weight: ['400', '600', '800'], display: 'swap', variable: '--f-bricolage' });

/* Bộ chữ thêm cho kho mẫu landing page (gym, spa, pilates, hồ bơi, mầm non). preload: false — trình duyệt chỉ tải chữ mà trang đang dùng. */
const oswald = Oswald({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-oswald' });
const unbounded = Unbounded({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-unbounded' });
const barlowC = Barlow_Condensed({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, weight: ['400', '600', '800'], style: ['normal', 'italic'], variable: '--f-barlowc' });
const bungee = Bungee({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, weight: '400', variable: '--f-bungee' });
const lora = Lora({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, style: ['normal', 'italic'], variable: '--f-lora' });
const prata = Prata({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, weight: '400', variable: '--f-prata' });
const josefin = Josefin_Sans({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-josefin' });
const montserrat = Montserrat({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-montserrat' });
const baloo = Baloo_2({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-baloo' });
const mali = Mali({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, weight: ['400', '600', '700'], variable: '--f-mali' });
const playpen = Playpen_Sans({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-playpen' });
const pacifico = Pacifico({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, weight: '400', variable: '--f-pacifico' });
const dancing = Dancing_Script({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-dancing' });
const spaceG = Space_Grotesk({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-spaceg' });
const chakra = Chakra_Petch({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, weight: ['400', '600', '700'], variable: '--f-chakra' });
const yeseva = Yeseva_One({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, weight: '400', variable: '--f-yeseva' });
const quicksand = Quicksand({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-quicksand' });
const nunito = Nunito({ subsets: ['vietnamese', 'latin'], display: 'swap', preload: false, variable: '--f-nunito' });

export const demoFontVars = [
  anton, cormorant, vibes, playfair, fraunces, bricolage,
  oswald, unbounded, barlowC, bungee, lora, prata, josefin, montserrat, baloo, mali, playpen, pacifico, dancing, spaceG, chakra, yeseva, quicksand, nunito
].map(f => f.variable).join(' ');
