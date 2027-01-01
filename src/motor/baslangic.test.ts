/// <reference types="jest" />
/**
 * Başlangıç / köken çekilişi: Dart (ve Python) ile TAM eşleşme. Beklenen
 * değerler `uygulama/test/baslangic_test.dart` ve `koken_test.dart`'tan.
 */

import { kokenAyristir, profilAyristir, baslangicSec, kokenSec, barFarkiUygula, type HamKoken, type HamProfil } from './baslangic';
import { BARLAR, VARSAYILAN_PROFIL, VARSAYILAN_KOKEN, VARSAYILAN_BOLGELER } from './durum';
import { Oyun } from './oyun';
import { crc32, crc32Metin } from './rastgele';
import { veriYukle } from '../veri';

/** Sıra: profil, yetenek, fitness, itibar, para. */
const ALTIN_PROFIL: Record<number, [string, number, number, number, number]> = {
  0: ['yetenekli', 67, 55, 56, 49],
  1: ['gec_gelisen', 44, 57, 45, 44],
  2: ['siradan', 41, 43, 51, 51],
  3: ['dayanikli', 49, 62, 52, 38],
  7: ['siradan', 51, 53, 55, 50],
  42: ['zor_baslangic', 49, 46, 49, 37],
  1000: ['zor_baslangic', 57, 44, 52, 34],
  123456: ['varlikli', 49, 44, 51, 71],
};

const SAHTE_KOKENLER: HamKoken[] = [
  { id: 'tr', agirlik: 50, bolgeler: ['tr'] },
  { id: 'br', agirlik: 30, bolgeler: ['br'], bar_farki: { yetenek: 6, para: -8 }, flag_ver: ['br_dogumlu'] },
  { id: 'de', agirlik: 15, bolgeler: ['de'], bar_farki: { para: 60, fitness: -50 } },
  { id: 'en', agirlik: 5, bolgeler: ['en'] },
];

/** Sıra: köken, yetenek, fitness, itibar, para. Tohum 7 iki kırpmayı da içerir. */
const ALTIN_KOKEN: Record<number, [string, number, number, number, number]> = {
  0: ['br', 73, 55, 56, 41],
  1: ['en', 44, 57, 45, 44],
  2: ['tr', 41, 43, 51, 51],
  3: ['br', 55, 62, 52, 30],
  7: ['de', 51, 16, 55, 84],
  42: ['tr', 49, 46, 49, 37],
  1000: ['en', 57, 44, 52, 34],
  123456: ['en', 49, 44, 51, 71],
  99: ['tr', 53, 51, 53, 51],
  555: ['br', 50, 45, 56, 42],
  31337: ['tr', 72, 73, 50, 58],
  2024: ['tr', 39, 54, 46, 55],
};

const veri = veriYukle('tr');
const sahteKokenler = SAHTE_KOKENLER.map(kokenAyristir);

// crc32 sonuçları Python/Dart ile aynı mı?
describe('crc32', () => {
  test('Python zlib.crc32 ile aynı değerler', () => {
    expect(crc32Metin('2026-08-05')).toBe(990537610);
    expect(crc32Metin('2026-08-06')).toBe(2718119472);
    expect(crc32Metin('0:profil')).toBe(3152569660);
    expect(crc32Metin('0:koken')).toBe(3947563154);
    expect(crc32Metin('123456:bar:para')).toBe(3582365051);
    expect(crc32([])).toBe(0);
  });

  test('UTF-8: Türkçe harf ve emoji baytları doğru', () => {
    expect(crc32Metin('Türkiye ğ 😀')).toBe(453504955);
  });
});

// Aynı tohum her zaman beklenen profili ve barları veriyor mu?
describe('profil çekilişi', () => {
  test('Python referansıyla bire bir aynı', () => {
    for (const [t, b] of Object.entries(ALTIN_PROFIL)) {
      const r = baslangicSec(Number(t), veri.profiller);
      expect([r.profil, r.barlar.yetenek, r.barlar.fitness, r.barlar.itibar, r.barlar.para]).toEqual(b);
    }
  });

  test('çekilen değer profilin aralığında', () => {
    const index = new Map(veri.profiller.map((p) => [p.id, p]));
    for (let t = 0; t < 500; t++) {
      const b = baslangicSec(t, veri.profiller);
      const p = index.get(b.profil)!;
      for (const bar of BARLAR) {
        const [alt, ust] = p.araliklar[bar];
        expect(b.barlar[bar]).toBeGreaterThanOrEqual(alt);
        expect(b.barlar[bar]).toBeLessThanOrEqual(ust);
      }
    }
  });

  test('dağılım ağırlıklara uyuyor (±%15)', () => {
    const sayim: Record<string, number> = {};
    const n = 20000;
    for (let t = 0; t < n; t++) {
      const id = baslangicSec(t, veri.profiller).profil;
      sayim[id] = (sayim[id] ?? 0) + 1;
    }
    const toplam = veri.profiller.reduce((a, p) => a + p.agirlik, 0);
    for (const p of veri.profiller) {
      const beklenen = (p.agirlik / toplam) * n;
      expect(sayim[p.id] ?? 0).toBeGreaterThanOrEqual(beklenen * 0.85);
      expect(sayim[p.id] ?? 0).toBeLessThanOrEqual(beklenen * 1.15);
    }
  });

  test('profil listesi boşsa herkes 50', () => {
    const b = baslangicSec(5, []);
    expect(b.profil).toBe(VARSAYILAN_PROFIL);
    for (const bar of BARLAR) expect(b.barlar[bar]).toBe(50);
  });

  test('profilAyristir ham şemayı okur', () => {
    const p = profilAyristir({ id: 'x', agirlik: 3, araliklar: { yetenek: [1, 2] } } as HamProfil);
    expect(p).toEqual({ id: 'x', ad: '', agirlik: 3, araliklar: { yetenek: [1, 2] } });
  });
});

// Köken çekilişi ve bar farklarının kırpılması.
describe('köken çekilişi', () => {
  function dogur(tohum: number, kokenler = sahteKokenler): Oyun {
    return new Oyun({ kartlar: [], sonlar: [], tohum, profiller: veri.profiller, kokenler });
  }

  test('köken ve bar sapması Python referansıyla bire bir aynı', () => {
    for (const [t, b] of Object.entries(ALTIN_KOKEN)) {
      const d = dogur(Number(t)).d;
      expect([d.koken, d.barlar.yetenek, d.barlar.fitness, d.barlar.itibar, d.barlar.para]).toEqual(b);
    }
  });

  test('köken eklemek profil çekilişini değiştirmiyor (farklı tuz)', () => {
    for (let t = 0; t < 300; t++) expect(dogur(t).d.baslangic).toBe(dogur(t, []).d.baslangic);
  });

  test('köken flag ve bölgeleri veriyor, genel her zaman açık', () => {
    const d = dogur(0).d; // br
    expect([...d.flagler]).toEqual(['br_dogumlu']);
    expect([...d.aktifBolgeler].sort()).toEqual(['br', 'genel']);
  });

  test('kökensiz veri: tr, varsayılan bölgeler, barlar profilden', () => {
    const d = dogur(42, []).d;
    expect(d.koken).toBe(VARSAYILAN_KOKEN);
    expect([...d.aktifBolgeler].sort()).toEqual([...VARSAYILAN_BOLGELER].sort());
    expect(d.barlar.yetenek).toBe(49);
    expect(d.flagler.size).toBe(0);
  });

  test('gerçek veri: tr (tohum 2) ve br (tohum 3) Python ile eşleşiyor', () => {
    expect(veri.kokenler.map((k) => k.id)).toEqual(expect.arrayContaining(['tr', 'br', 'de']));
    const tr = dogur(2, veri.kokenler).d;
    expect(tr.koken).toBe('tr');
    expect([tr.barlar.yetenek, tr.barlar.fitness, tr.barlar.itibar, tr.barlar.para]).toEqual([41, 43, 51, 51]);
    const br = dogur(3, veri.kokenler).d;
    expect(br.koken).toBe('br');
    expect([...br.aktifBolgeler].sort()).toEqual(['br', 'genel']);
    expect(br.flagler.has('koken_br')).toBe(true);
    expect([br.barlar.yetenek, br.barlar.fitness, br.barlar.itibar, br.barlar.para]).toEqual([55, 62, 52, 30]);
  });

  test('kokenSec boş listede null; barFarkiUygula kırpar', () => {
    expect(kokenSec(1, [])).toBeNull();
    const k = barFarkiUygula({ yetenek: 50, fitness: 3, itibar: 90, para: 110 }, {});
    expect(k).toEqual({ yetenek: 50, fitness: 16, itibar: 84, para: 84 });
  });
});
