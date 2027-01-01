/** Penaltı modeli: ipucu dürüstlüğü, çözüm olasılıkları, ipucu süresi, sonuç numarası. */
import { BOLGELER, PenaltiAyar, ipucuSuresi, penaltiCoz, penaltiKaleci, sonucNoOf, type Bolge } from './oyunPenalti';

/** Sabit sıralı sayılar veren sahte rastgele. */
function dizi(...sayilar: number[]) {
  let i = 0;
  return () => sayilar[i++ % sayilar.length];
}

// Sonucun motor sonuç numarasına çevrilmesi.
describe('sonucNoOf', () => {
  it('gol 0, kurtarıldı 1, dışarı 2, iptal -1', () => {
    expect(sonucNoOf('gol')).toBe(0);
    expect(sonucNoOf('kurtarildi')).toBe(1);
    expect(sonucNoOf('aut')).toBe(2);
    expect(sonucNoOf(null)).toBe(-1);
  });
});

// Yeteneğe göre ipucu süresi.
describe('ipucuSuresi', () => {
  it('yetenekle uzar, sınırlıdır', () => {
    expect(ipucuSuresi(0)).toBe(PenaltiAyar.ipucuKisaMs);
    expect(ipucuSuresi(100)).toBe(PenaltiAyar.ipucuUzunMs);
    expect(ipucuSuresi(50)).toBe(440);
    expect(ipucuSuresi(-20)).toBe(PenaltiAyar.ipucuKisaMs);
    expect(ipucuSuresi(500)).toBe(PenaltiAyar.ipucuUzunMs);
  });
});

// Kaleci bölgesi ve ipucunun dürüstlüğü.
describe('penaltiKaleci', () => {
  it('dürüst ipucu kalecinin sütunudur', () => {
    // bölge indeksi 0.9 -> son bölge (alt sağ); dürüstlük 0.1 < 0.85 -> dürüst
    const k = penaltiKaleci(dizi(0.9, 0.1));
    expect(k.kaleci).toEqual({ sira: 1, sutun: 2 });
    expect(k.ipucu).toBe(2);
  });
  it('dürüst değilse ipucu rastgele sütun', () => {
    const k = penaltiKaleci(dizi(0.9, 0.95, 0.0));
    expect(k.ipucu).toBe(0);
  });
  it('uzun vadede ipucu ~%85+ dürüst', () => {
    let durust = 0;
    const n = 20000;
    let s = 12345;
    const rnd = () => {
      s = (s * 1664525 + 1013904223) % 4294967296;
      return s / 4294967296;
    };
    for (let i = 0; i < n; i++) {
      const k = penaltiKaleci(rnd);
      if (k.ipucu === k.kaleci.sutun) durust++;
    }
    // 0.85 + 0.15/3 = 0.90 beklenir
    expect(durust / n).toBeGreaterThan(0.88);
    expect(durust / n).toBeLessThan(0.92);
  });
});

// Vuruş sonucunun olasılıkları.
describe('penaltiCoz', () => {
  const kaleci: Bolge = { sira: 1, sutun: 0 };
  it('aynı bölgeye vurmak büyük olasılıkla kurtarılır', () => {
    expect(penaltiCoz(kaleci, { sira: 1, sutun: 0 }, dizi(0.5, 0.5))).toBe('kurtarildi');
  });
  it('uzak sütuna vurmak gol', () => {
    expect(penaltiCoz(kaleci, { sira: 1, sutun: 2 }, dizi(0.5, 0.5))).toBe('gol');
  });
  it('düşük zar dışarı yollar (üstte daha olası)', () => {
    expect(penaltiCoz(kaleci, { sira: 0, sutun: 2 }, dizi(0.1))).toBe('aut');
    expect(penaltiCoz(kaleci, { sira: 1, sutun: 2 }, dizi(0.1, 0.5))).toBe('gol');
  });
  it('altı bölge tanımlı', () => expect(BOLGELER).toHaveLength(6));
});
