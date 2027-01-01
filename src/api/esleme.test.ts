/// <reference types="jest" />
// Veritabanı (snake_case) <-> uygulama (camelCase) eşleme testleri.

import {
  girdidenSatira,
  guncellemedenSatira,
  satirdanKariyere,
  satirdanLiderlige,
  type KariyerSatiri,
} from './esleme';

// Her eşleme fonksiyonunun alan dönüşümleri ve varsayılanları.
describe('esleme', () => {
  test('satirdanKariyere snake_case satırı camelCase Kariyer nesnesine çevirir', () => {
    const satir: KariyerSatiri = {
      id: 'k-1',
      kullanici_id: 'u-1',
      oyuncu_adi: 'Arda',
      son_id: 'efsane',
      son_baslik: 'Efsane Oldu',
      yas: '34.5',
      kart_sayisi: 42,
      koken: 'mahalle',
      baslangic: 'altyapi',
      barlar: { fitness: 70, yetenek: 85, itibar: 90, para: 60 },
      basarimlar: ['ilk_gol', 'kaptan'],
      gunluk: true,
      favori: true,
      not: 'Harika sezon',
      olusturma: '2026-01-01T10:00:00Z',
      guncelleme: '2026-01-02T12:00:00Z',
    };

    expect(satirdanKariyere(satir)).toEqual({
      id: 'k-1',
      kullaniciId: 'u-1',
      oyuncuAdi: 'Arda',
      sonId: 'efsane',
      sonBaslik: 'Efsane Oldu',
      yas: 34.5,
      kartSayisi: 42,
      koken: 'mahalle',
      baslangic: 'altyapi',
      barlar: { fitness: 70, yetenek: 85, itibar: 90, para: 60 },
      basarimlar: ['ilk_gol', 'kaptan'],
      gunluk: true,
      favori: true,
      not: 'Harika sezon',
      olusturma: '2026-01-01T10:00:00Z',
      guncelleme: '2026-01-02T12:00:00Z',
    });
  });

  test('satirdanKariyere null barlar, basarimlar ve not alanlarını güvenli varsayılanlara çeker', () => {
    const satir: KariyerSatiri = {
      id: 'k-2',
      kullanici_id: 'u-1',
      oyuncu_adi: 'Mert',
      son_id: 'erken',
      son_baslik: 'Erken Bitti',
      yas: 19,
      kart_sayisi: 8,
      koken: 'koy',
      baslangic: 'amator',
      barlar: null,
      basarimlar: null,
      gunluk: false,
      favori: false,
      not: null,
      olusturma: '2026-01-01T10:00:00Z',
      guncelleme: '2026-01-01T10:00:00Z',
    };

    const sonuc = satirdanKariyere(satir);
    expect(sonuc.barlar).toEqual({});
    expect(sonuc.basarimlar).toEqual([]);
    expect(sonuc.not).toBe('');
  });

  test('girdidenSatira KariyerGirdisi nesnesini snake_case ekleme satırına çevirir', () => {
    const satir = girdidenSatira({
      oyuncuAdi: '  Kerem  ',
      sonId: '  zirve ',
      sonBaslik: ' Zirvede Bıraktı ',
      yas: 36,
      kartSayisi: 55,
      koken: 'mahalle',
      baslangic: 'altyapi',
      barlar: { fitness: 50 },
      basarimlar: ['sampiyon'],
      gunluk: false,
    });

    expect(satir).toEqual({
      oyuncu_adi: 'Kerem',
      son_id: 'zirve',
      son_baslik: 'Zirvede Bıraktı',
      yas: 36,
      kart_sayisi: 55,
      koken: 'mahalle',
      baslangic: 'altyapi',
      barlar: { fitness: 50 },
      basarimlar: ['sampiyon'],
      gunluk: false,
      not: '',
    });
  });

  test('guncellemedenSatira yalnızca verilen alanları ekler', () => {
    expect(guncellemedenSatira({ favori: true })).toEqual({ favori: true });
    expect(guncellemedenSatira({ oyuncuAdi: '  Hakan ', not: 'Notum' })).toEqual({
      oyuncu_adi: 'Hakan',
      not: 'Notum',
    });
    expect(guncellemedenSatira({})).toEqual({});
  });

  test('satirdanLiderlige RPC satırını camelCase LiderlikSatiri nesnesine çevirir', () => {
    expect(
      satirdanLiderlige({
        kullanici_adi: 'batuhan',
        oyuncu_adi: 'Arda',
        yas: '38',
        kart_sayisi: 61,
        son_baslik: 'Kaptan',
      }),
    ).toEqual({
      kullaniciAdi: 'batuhan',
      oyuncuAdi: 'Arda',
      yas: 38,
      kartSayisi: 61,
      sonBaslik: 'Kaptan',
    });
  });
});
