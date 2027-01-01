/**
 * Oyun arayüzünün saf mantığı: önizleme yönü, parlayan barlar, Türkçe büyütme, sürükleme eşiği.
 * React / react-native'e bağımlı değil; jest'te doğrudan test edilir.
 */
import { secimOf, type Kart } from '@/motor';

/** Kartın eğildiği / seçilen taraf. */
export type Yon = 'sol' | 'sag';

/** Bar şeridindeki sıra. İkonlar bileşen tarafında bu sıraya göre çizilir. */
export const BAR_SIRASI = ['yetenek', 'fitness', 'itibar', 'para'] as const;

/** Eşik: sürükleme ilerlemesinin (-1..1) yarısı kadar eğilince seçim kesinleşir. */
export const ESIK_ILERLEME = 0.5;
/** Önizleme bu değerin altında "eğilmiyor" sayılır. */
export const OLU_BOLGE = 0.02;

/** Yalnız yön: +1 yükselecek, -1 düşecek. Miktar bilerek yok (1. değişmez kural). */
export type YonIsareti = 1 | -1;
/** Etkilenecek bar -> yön haritası. */
export type ParlayanBarlar = Partial<Record<string, YonIsareti>>;

/** Sürükleme ilerlemesinden önizleme yönü; ölü bölgedeyse null. */
export function onizlemeYonu(ilerleme: number): Yon | null {
  if (Math.abs(ilerleme) < OLU_BOLGE) return null;
  return ilerleme > 0 ? 'sag' : 'sol';
}

/**
 * Eğilen dalın dokunacağı barlar ve yönleri. Yalnız garanti `etki`: riskli dalın
 * sonuçları sızmaz, onun işareti kartın köşesindeki `?` (Flutter `_parlayanBarlar`).
 */
export function parlayanBarlar(kart: Kart | null, yon: Yon | null): ParlayanBarlar {
  if (!kart || !yon) return {};
  const cikti: ParlayanBarlar = {};
  for (const [bar, deger] of Object.entries(secimOf(kart, yon).etki)) {
    if (deger !== 0) cikti[bar] = deger > 0 ? 1 : -1;
  }
  return cikti;
}

/** Bırakılınca seçim kesinleşiyor mu? */
export function esikAsildi(ilerleme: number): boolean {
  return Math.abs(ilerleme) >= ESIK_ILERLEME;
}

/** Sürüklenen mesafeyi (px) ilerlemeye çevirir; -1.4..1.4 ile sınırlı. */
export function ilerlemeHesapla(dx: number, genislik: number): number {
  const v = dx / (genislik * 0.55);
  return Math.max(-1.4, Math.min(1.4, v));
}

// Türkçeye özgü harfleri yakalar.
const TURKCE_HARF = /[çğıöşüÇĞİÖŞÜ]/;

/**
 * Büyük harfe çevirme. Hermes'te `toLocaleUpperCase('tr-TR')` güvenilmez; bu yüzden
 * `i -> İ`, `ı -> I` elle yapılır. Metin Türkçeye özgü harf içeriyorsa (ya da dil
 * Türkçeyse) Türkçe kural, aksi halde düz büyütme: "Gazeteci" -> "GAZETECİ".
 */
export function buyut(metin: string, dil: 'tr' | 'en' = 'tr'): string {
  const turkce = dil === 'tr' || TURKCE_HARF.test(metin);
  const hazir = turkce ? metin.replace(/i/g, 'İ').replace(/ı/g, 'I') : metin;
  return hazir.toUpperCase();
}

/** `8 YAŞ · GÜNEY AMERİKA` — yer boşsa yalnız yaş. */
export function yasSatiri(yasEtiketi: string, yer: string): string {
  return yer === '' ? yasEtiketi : `${yasEtiketi} · ${yer}`;
}

/** Karakter anahtarından kararlı bir ton (yer tutucu portre rengi). */
export function yerTutucuTonu(anahtar: string): number {
  let h = 0;
  for (let i = 0; i < anahtar.length; i++) h = (h * 31 + anahtar.charCodeAt(i)) & 0x7fffffff;
  return h % 360;
}

/** Yaş çizgisi için 0..1 doluluk (8 yaşında 0, 38'de 1). */
export function yasOrani(yas: number): number {
  return Math.max(0, Math.min(1, (yas - 8) / 30));
}
