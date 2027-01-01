/** Önizleme yönü, parlayan barlar (rakamsızlık), Türkçe büyütme ve sürükleme eşiği testleri. */
import { kartAyristir, type Kart, type HamKart } from '@/motor';
import { buyut, esikAsildi, ilerlemeHesapla, onizlemeYonu, parlayanBarlar, yasOrani, yasSatiri, yerTutucuTonu } from './oyunMantik';

function kart(sol: object, sag: object): Kart {
  return kartAyristir({ id: 'k', metin: 'm', sol, sag } as unknown as HamKart);
}

// Sürükleme ilerlemesinden yön.
describe('onizlemeYonu', () => {
  it('ölü bölgede null, dışında yön verir', () => {
    expect(onizlemeYonu(0)).toBeNull();
    expect(onizlemeYonu(0.01)).toBeNull();
    expect(onizlemeYonu(0.3)).toBe('sag');
    expect(onizlemeYonu(-0.3)).toBe('sol');
  });
});

// Parlayan barlar yalnız yön gösterir.
describe('parlayanBarlar', () => {
  const k = kart(
    { etiket: 's', etki: { fitness: 12, para: -25, yetenek: 0 } },
    { etiket: 'r', riskli: true, etki: { itibar: 3 }, sonuclar: [{ agirlik: 1, etki: { yetenek: 40 } }] },
  );

  it('yalnız yön verir; miktar ve sıfır etkili bar yok', () => {
    expect(parlayanBarlar(k, 'sol')).toEqual({ fitness: 1, para: -1 });
  });

  it('hiçbir çıktı değeri +1/-1 dışında bir sayı taşımaz (+1 ile +25 aynı görünür)', () => {
    for (const yon of ['sol', 'sag'] as const) {
      for (const v of Object.values(parlayanBarlar(k, yon))) expect([1, -1]).toContain(v);
    }
    const buyuk = kart({ etki: { fitness: 1 } }, { etki: { fitness: 25 } });
    expect(parlayanBarlar(buyuk, 'sol')).toEqual(parlayanBarlar(buyuk, 'sag'));
  });

  it('riskli dalın sonuç içeriği sızmaz', () => {
    expect(parlayanBarlar(k, 'sag')).toEqual({ itibar: 1 });
  });

  it('kart ya da yön yoksa boş', () => {
    expect(parlayanBarlar(null, 'sol')).toEqual({});
    expect(parlayanBarlar(k, null)).toEqual({});
  });
});

// Türkçe büyük harf dönüşümü.
describe('buyut', () => {
  it('Türkçe i/ı kuralı', () => {
    expect(buyut('Gazeteci')).toBe('GAZETECİ');
    expect(buyut('ışık')).toBe('IŞIK');
    expect(buyut('iyi')).toBe('İYİ');
    expect(buyut('Türkiye')).toBe('TÜRKİYE');
  });
  it('İngilizcede Türkçe harf yoksa düz büyütme, varsa Türkçe kural', () => {
    expect(buyut('Italy', 'en')).toBe('ITALY');
    expect(buyut('Türkiye', 'en')).toBe('TÜRKİYE');
  });
  it('boş metin', () => expect(buyut('')).toBe(''));
});

// Eşik ve ilerleme hesabı.
describe('sürükleme', () => {
  it('ilerleme sınırlıdır', () => {
    expect(ilerlemeHesapla(10000, 400)).toBe(1.4);
    expect(ilerlemeHesapla(-10000, 400)).toBe(-1.4);
    expect(ilerlemeHesapla(0, 400)).toBe(0);
  });
  it('eşik yarım ilerlemede', () => {
    expect(esikAsildi(0.49)).toBe(false);
    expect(esikAsildi(-0.5)).toBe(true);
    expect(esikAsildi(ilerlemeHesapla(100, 400))).toBe(false);
    expect(esikAsildi(ilerlemeHesapla(115, 400))).toBe(true);
  });
});

// Yaş satırı, ton ve yaş oranı.
describe('yardımcılar', () => {
  it('yaş satırı ve oranı', () => {
    expect(yasSatiri('8 YAŞ', 'TÜRKİYE')).toBe('8 YAŞ · TÜRKİYE');
    expect(yasSatiri('8 YAŞ', '')).toBe('8 YAŞ');
    expect(yasOrani(8)).toBe(0);
    expect(yasOrani(38)).toBe(1);
    expect(yasOrani(60)).toBe(1);
  });
  it('yer tutucu tonu kararlı ve 0-359', () => {
    expect(yerTutucuTonu('hoca')).toBe(yerTutucuTonu('hoca'));
    expect(yerTutucuTonu('hoca')).toBeLessThan(360);
  });
});
