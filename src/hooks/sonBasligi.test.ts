import digerEn from '../../assets/veri/ceviri/en/diger.json';
import sonlarJson from '../../assets/veri/sonlar.json';
import { sonBasligi } from './sonBasligi';

describe('sonBasligi', () => {
  test('her son, hangi dilde kaydedildiyse kaydedilsin seçili dilde görünür', () => {
    const en = digerEn.sonlar as Record<string, { baslik: string }>;
    for (const { id, baslik } of sonlarJson as { id: string; baslik: string }[]) {
      const ingilizce = en[id].baslik;
      for (const kayitli of [baslik, ingilizce]) {
        expect(sonBasligi(kayitli, 'tr')).toBe(baslik);
        expect(sonBasligi(kayitli, 'en')).toBe(ingilizce);
      }
    }
  });

  test('tanınmayan başlık olduğu gibi kalır', () => {
    expect(sonBasligi('Eski Son', 'en')).toBe('Eski Son');
  });
});
