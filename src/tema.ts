/**
 * 8-bit palet — Flutter sürümündeki `arayuz/tema.dart` ile aynı renkler.
 * Vurgu gece maçı floodlight'ının amberi; renk az ve doygun.
 */
import { TextStyle } from 'react-native';

/** Uygulama renkleri. */
export const Renk = {
  zemin: '#10141F',
  yuzey: '#1D2436',
  yuzeyUst: '#2B3450',
  /** Piksel çerçevenin kenarı; yumuşak gölge yerine derinliği bu taşır. */
  cizgi: '#4A5680',
  metin: '#F4F4F4',
  metinSolgun: '#8A93B2',
  /** Tek vurgu: parlayan bar, riskli ikonu, birincil düğme. */
  vurgu: '#FFC542',
  /** Yalnız ölüm yaklaşırken. */
  tehlike: '#FF4D4D',
  /** Eğilen seçim barı düşürecek. */
  dusus: '#FF7A5C',
  /** Eğilen seçim barı yükseltecek. */
  yukselis: '#4ADE80',
  barDolu: '#7B88B0',
  barBos: '#3B4569',
} as const;

/** Standart boşluk ölçüleri. */
export const Bosluk = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 } as const;

/** Fontlar `src/app/_layout.tsx` içinde `useFonts` ile bu adlarla yüklenir. */
/** Yazı tipi adları. */
export const Font = {
  serif: 'CrimsonPro',
  serifItalik: 'CrimsonProItalic',
} as const;

/** Hazır metin stilleri (kart, başlık, gövde vb.). */
export const Yazi: Record<'kart' | 'sonBaslik' | 'etiket' | 'baslik' | 'govde' | 'kucuk', TextStyle> = {
  kart: { fontFamily: Font.serif, fontSize: 21, lineHeight: 31, color: Renk.metin, fontWeight: '500' },
  sonBaslik: { fontFamily: Font.serif, fontSize: 34, lineHeight: 40, color: Renk.metin, fontWeight: '700' },
  etiket: { fontSize: 16, lineHeight: 21, color: Renk.metin, fontWeight: '500' },
  baslik: { fontSize: 22, color: Renk.metin, fontWeight: '800', letterSpacing: 2 },
  govde: { fontSize: 15, lineHeight: 21, color: Renk.metin },
  kucuk: { fontSize: 12, color: Renk.metinSolgun, letterSpacing: 1 },
};
