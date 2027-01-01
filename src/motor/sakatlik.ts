/**
 * Sakatlık sabitleri ve adalet kuralları — tasarim.md Bölüm 5a-b, 5d.
 * Bu dosyadaki sayılar Dart `motor/sakatlik.dart` ve motor.py başındaki
 * sabitlerin birebir kopyası.
 */

// --- adalet kuralları (tasarim.md Bölüm 5d) ---------------------------------
/** Bu yaşın altında ölüm yok. */
export const COCUKLUK_SONU = 13.0;
/** İlk N kartta ağır sakatlık yok. */
export const KORUMA_KARTI = 20;
/** İki ağır sakatlık arası en az N kart. */
export const AGIR_SAKATLIK_ARASI = 15;
/** Bara bu kadar yaklaşınca oyuncu uyarılır. */
export const UYARI_ESIGI = 15;

/**
 * Bir kart bu kadar karttan önce tekrar çıkmasın. Yumuşak kural — havuzda başka
 * seçenek yoksa esnetilir.
 */
export const TEKRAR_BEKLEMESI = 12;

/** Ağır sakatlık geçirenlere düşen kalıcı iz (sonlar.json bu flag'e bakar). */
export const AGIR_SAKATLIK_FLAG = 'agir_sakatlik_gecirdi';

// --- sakatlık (tasarim.md Bölüm 5a-b) ---------------------------------------
/** Sakatlık riski: (100 - fitness) bu sayıya bölünür. */
export const RISK_BOLEN = 1500;
/** Yaş eşiğinden sonraki her yıl riske eklenen pay. */
export const RISK_YAS_KATSAYISI = 0.004;
/** Yaşın sakatlık riskini artırmaya başladığı sınır. */
export const RISK_YAS_ESIGI = 28;

/** Bir sakatlık şiddetinin çekilme olasılığı, barlara etkisi ve yaş cezası. */
export interface Siddet {
  olasilik: number;
  ad: string;
  etki: Record<string, number>;
  yasCezasi: number;
}

/** Şiddet seçenekleri; olasılıkların toplamı 1'dir. */
export const SIDDET_TABLOSU: readonly Siddet[] = [
  { olasilik: 0.55, ad: 'hafif', etki: { fitness: -5, yetenek: -3 }, yasCezasi: 0.0 },
  { olasilik: 0.3, ad: 'orta', etki: { fitness: -12, itibar: -5 }, yasCezasi: 0.0 },
  { olasilik: 0.12, ad: 'agir', etki: { fitness: -25, yetenek: -15 }, yasCezasi: 0.75 },
  { olasilik: 0.03, ad: 'kariyer_sonu', etki: {}, yasCezasi: 0.0 },
];

/** Ada göre şiddet kaydını bulur; yoksa hata fırlatır. */
export function siddetAra(ad: string): Siddet {
  const s = SIDDET_TABLOSU.find((x) => x.ad === ad);
  if (!s) throw new Error(`Bilinmeyen sakatlık şiddeti: ${ad}`);
  return s;
}

/** 30 yaştan sonra yıllık pasif fitness kaybı. */
export const YASLANMA_YILLIK = 2.5;

/** 25 yaş altı iyileşme bonusu (tasarim.md Bölüm 5e). */
export const GENC_IYILESME_CARPANI = 1.3;
export const GENC_YAS_SINIRI = 25;
