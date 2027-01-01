/// <reference types="jest" />
/**
 * Simülasyon: binlerce oyun çökmeden bitiyor mu, ve dağılım Dart altın testinin
 * referansına kabaca yakın mı? RNG farklı olduğu için tohum bazlı eşleşme yok;
 * ±%25 tolerans. Referans (`altin_test.dart`, 5000 oyun, isabet %50, yalnız
 * profiller): medyan 61, sakatlık 1.6, emeklilik %13.7, baskın ölüm %27.9.
 */

import { Oyun } from './oyun';
import { sezgiselSecim } from './test-yardimcilari';
import { veriYukle } from '../veri';

const veri = veriYukle('tr');
const EMEKLILIK = new Set(['son_efsane', 'son_gezgin', 'son_sessiz_emekli', 'son_geri_donuscu']);
const REFERANS = { medyan: 61, sakatlik: 1.6, emeklilik: 13.7, tekOlum: 27.9 };

interface Sonuc {
  medyan: number;
  sakatlik: number;
  emeklilik: number;
  tekOlum: number;
  tukendi: number;
  bitisler: Record<string, number>;
}

function kos(n: number, isabet: number, kokenli: boolean): Sonuc {
  const sayilar: number[] = [];
  let sakatlik = 0;
  let tukendi = 0;
  const bitisler: Record<string, number> = {};
  for (let t = 0; t < n; t++) {
    const o = new Oyun({
      kartlar: veri.kartlar,
      sonlar: veri.sonlar,
      tohum: t,
      profiller: veri.profiller,
      kokenler: kokenli ? veri.kokenler : [],
    });
    while (o.bitis === null) {
      const k = o.sonrakiKart();
      if (!k) {
        tukendi++;
        break;
      }
      o.oyna(k, sezgiselSecim(o, k, isabet));
    }
    const ad = o.bitis ?? 'HAVUZ_TUKENDI';
    bitisler[ad] = (bitisler[ad] ?? 0) + 1;
    sayilar.push(o.d.kartSayisi);
    sakatlik += o.d.sayaclar.sakatlik ?? 0;
  }
  sayilar.sort((a, b) => a - b);
  const m = sayilar.length;
  const medyan = m % 2 ? sayilar[(m - 1) / 2] : (sayilar[m / 2 - 1] + sayilar[m / 2]) / 2;
  const emeklilik = (Object.entries(bitisler).filter(([k]) => EMEKLILIK.has(k)).reduce((a, [, v]) => a + v, 0) / n) * 100;
  const olumler = Object.entries(bitisler).filter(([k]) => k.startsWith('son_') && !k.includes('emekli') && !EMEKLILIK.has(k));
  const tekOlum = olumler.length ? (Math.max(...olumler.map(([, v]) => v)) / n) * 100 : 0;
  return { medyan, sakatlik: sakatlik / n, emeklilik, tekOlum, tukendi: (tukendi / n) * 100, bitisler };
}

const yakin = (olculen: number, ref: number, tol = 0.25): void => {
  expect(olculen).toBeGreaterThanOrEqual(ref * (1 - tol));
  expect(olculen).toBeLessThanOrEqual(ref * (1 + tol));
};

// Çok sayıda oyun oynatıp genel dengeyi ölçer.
describe('simülasyon', () => {
  jest.setTimeout(300000);

  test('2000 oyun (profil + köken, gerçek veri): çökmez, hepsi bir bitişle sonlanır', () => {
    const s = kos(2000, 0.5, true);
    console.log('SIM profil+koken', JSON.stringify({ ...s, bitisler: undefined }));
    expect(s.tukendi).toBe(0);
    expect(s.bitisler.son_tanimsiz ?? 0).toBe(0);
    expect(Object.values(s.bitisler).reduce((a, b) => a + b, 0)).toBe(2000);
    const bilinen = new Set(veri.sonlar.map((x) => x.id));
    for (const id of Object.keys(s.bitisler)) expect(bilinen.has(id)).toBe(true);
    expect(s.medyan).toBeGreaterThan(30);
    expect(s.medyan).toBeLessThan(110);
  });

  test('2000 oyun (yalnız profil, Dart altın testiyle aynı kurulum): referansa ±%25', () => {
    const s = kos(2000, 0.5, false);
    console.log('SIM yalniz profil', JSON.stringify({ ...s, bitisler: undefined }));
    expect(s.tukendi).toBe(0);
    yakin(s.medyan, REFERANS.medyan);
    yakin(s.sakatlik, REFERANS.sakatlik);
    yakin(s.emeklilik, REFERANS.emeklilik);
    yakin(s.tekOlum, REFERANS.tekOlum);
  });

  test('isabet arttıkça oyuncu daha uzun yaşar', () => {
    const acemi = kos(500, 0.4, false);
    const deneyimli = kos(500, 0.6, false);
    expect(deneyimli.medyan).toBeGreaterThan(acemi.medyan);
    expect(deneyimli.emeklilik).toBeGreaterThan(acemi.emeklilik);
  });
});
