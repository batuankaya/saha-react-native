/** Kariyer listesi mantığının testi: filtre, iyimser favori, istatistik. */
import type { Kariyer } from '@/api/tipler';
import { favoriDegistirListe, filtrele, istatistikHesapla } from './kariyerMantik';

// Testler için kısa sahte kariyer üretici.
function k(id: string, yas: number, favori: boolean): Kariyer {
  return {
    id,
    kullaniciId: 'u',
    oyuncuAdi: id,
    sonId: 's',
    sonBaslik: 'b',
    yas,
    kartSayisi: 10,
    koken: 'tr',
    baslangic: 'siradan',
    barlar: {},
    basarimlar: [],
    gunluk: false,
    favori,
    not: '',
    olusturma: '2026-01-01T00:00:00.000Z',
    guncelleme: '2026-01-01T00:00:00.000Z',
  };
}

// Filtre, favori güncelleme ve istatistik fonksiyonları.
describe('kariyerMantik', () => {
  const liste = [k('a', 30, false), k('b', 41, true), k('c', 25, true)];

  it('favori filtresi yalnız favorileri verir', () => {
    expect(filtrele(liste, 'tumu')).toHaveLength(3);
    expect(filtrele(liste, 'favoriler').map((x) => x.id)).toEqual(['b', 'c']);
  });
  it('favoriDegistirListe yalnız hedefi değiştirir, girdiyi bozmaz', () => {
    const yeni = favoriDegistirListe(liste, 'a', true);
    expect(yeni[0].favori).toBe(true);
    expect(liste[0].favori).toBe(false);
    expect(yeni[1]).toBe(liste[1]);
  });
  it('istatistik toplam, en uzun yaş ve favori sayısını hesaplar', () => {
    expect(istatistikHesapla(liste)).toEqual({ toplam: 3, enUzunYas: 41, favori: 2 });
    expect(istatistikHesapla([])).toEqual({ toplam: 0, enUzunYas: 0, favori: 0 });
  });
});
