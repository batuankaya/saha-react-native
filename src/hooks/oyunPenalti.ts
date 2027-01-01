/**
 * Penaltı mini oyununun saf modeli (Flutter `penalti_ekrani.dart`): kaleci, %85 dürüst ipucu,
 * vuruş çözümü, ipucu süresi. Rastgelelik dışarıdan verilir; testlerde sabitlenir.
 */

/** Kalibre edilmiş sabitler (brief/08-penalti.md ölçümü); ölçmeden değiştirme. */
export const PenaltiAyar = {
  ipucuDurustluk: 0.85,
  ayniBolge: 0.92,
  ayniSutun: 0.55,
  komsuSutun: 0.25,
  uzakSutun: 0.05,
  ustCarpani: 0.55,
  autUst: 0.2,
  autAlt: 0.03,
  ipucuKisaMs: 260,
  ipucuUzunMs: 620,
} as const;

/** Kalenin altı bölgesi: sıra 0 üst / 1 alt; sütun 0 sol / 1 orta / 2 sağ. */
export interface Bolge {
  sira: 0 | 1;
  sutun: 0 | 1 | 2;
}

export const BOLGELER: readonly Bolge[] = [
  { sira: 0, sutun: 0 },
  { sira: 0, sutun: 1 },
  { sira: 0, sutun: 2 },
  { sira: 1, sutun: 0 },
  { sira: 1, sutun: 1 },
  { sira: 1, sutun: 2 },
];

/** Vuruşun üç olası sonucu. */
export type PenaltiSonucu = 'gol' | 'kurtarildi' | 'aut';

/** `sema.md` 4b sözleşmesi: `sonuclar` sırası 0 gol, 1 kurtarıldı, 2 dışarı. -1: zar motora kalır. */
export function sonucNoOf(sonuc: PenaltiSonucu | null): number {
  switch (sonuc) {
    case 'gol':
      return 0;
    case 'kurtarildi':
      return 1;
    case 'aut':
      return 2;
    default:
      return -1;
  }
}

/** 0..1 arası sayı üreten rastgele fonksiyon. */
export type Rnd = () => number;

/** Vuruşun sonucu; [rnd] 0..1 arası sayı üretir. */
export function penaltiCoz(kaleci: Bolge, vurus: Bolge, rnd: Rnd): PenaltiSonucu {
  const ust = vurus.sira === 0;
  if (rnd() < (ust ? PenaltiAyar.autUst : PenaltiAyar.autAlt)) return 'aut';
  const mesafe = Math.abs(kaleci.sutun - vurus.sutun);
  let taban: number;
  if (mesafe === 0) taban = kaleci.sira === vurus.sira ? PenaltiAyar.ayniBolge : PenaltiAyar.ayniSutun;
  else if (mesafe === 1) taban = PenaltiAyar.komsuSutun;
  else taban = PenaltiAyar.uzakSutun;
  if (ust) taban *= PenaltiAyar.ustCarpani;
  return rnd() < taban ? 'kurtarildi' : 'gol';
}

/** Kalecinin atlayacağı bölge ve oyuncuya gösterilecek ipucu sütunu. */
export function penaltiKaleci(rnd: Rnd): { kaleci: Bolge; ipucu: number } {
  const kaleci = BOLGELER[Math.min(BOLGELER.length - 1, Math.floor(rnd() * BOLGELER.length))];
  const durust = rnd() < PenaltiAyar.ipucuDurustluk;
  return { kaleci, ipucu: durust ? kaleci.sutun : Math.min(2, Math.floor(rnd() * 3)) };
}

/** İpucunun ekranda kaldığı süre (ms): yetenek 0'da kısa uç, 100'de uzun uç. Sonuca karışmaz. */
export function ipucuSuresi(yetenek: number): number {
  const t = Math.max(0, Math.min(100, yetenek)) / 100;
  return Math.round(PenaltiAyar.ipucuKisaMs + (PenaltiAyar.ipucuUzunMs - PenaltiAyar.ipucuKisaMs) * t);
}
