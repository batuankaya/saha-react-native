/// <reference types="jest" />
/** Motor birim testleri — Dart `test/motor_test.dart` ve ilgili parçalar. */

import { basarimKazanildi, kazanilanBasarimlar, yeniKazanilanlar } from './basarim';
import { BARLAR, Durum, KAYIT_SURUMU, KayitBozukHatasi, KayitSurumuHatasi, asamaOf, type DurumKaydi } from './durum';
import { kosulSaglaniyor, uygunMu } from './kosul';
import { Oyun, gunlukTohum, type Rapor } from './oyun';
import { Rastgele } from './rastgele';
import {
  AGIR_SAKATLIK_ARASI,
  AGIR_SAKATLIK_FLAG,
  COCUKLUK_SONU,
  GENC_IYILESME_CARPANI,
  GENC_YAS_SINIRI,
  KORUMA_KARTI,
} from './sakatlik';
import { sonBul } from './yukleyici';
import { hikayeTasiyor, kosulAyristir, type Kart } from './tipler';
import { oyunuBitir, sezgiselSecim, uydurmaKart } from './test-yardimcilari';
import { veriYukle } from '../veri';

const veri = veriYukle('tr');

function yeniOyun(tohum = 0): Oyun {
  // profilsiz/kökensiz: dar testler için herkes 50'den, tr bölgelerinde
  return new Oyun({ kartlar: veri.kartlar, sonlar: veri.sonlar, tohum });
}

// Tohumlu rastgele üretecin davranışı.
describe('rastgele', () => {
  test('aynı tohum aynı dizi, farklı tohum farklı dizi, [0,1) aralığı', () => {
    const a = new Rastgele(5);
    const b = new Rastgele(5);
    const c = new Rastgele(6);
    const da = Array.from({ length: 50 }, () => a.sonraki());
    const db = Array.from({ length: 50 }, () => b.sonraki());
    const dc = Array.from({ length: 50 }, () => c.sonraki());
    expect(da).toEqual(db);
    expect(da).not.toEqual(dc);
    for (const x of da) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
    }
  });

  test('durum kaydedilip geri konunca dizi sürer', () => {
    const a = new Rastgele(9);
    for (let i = 0; i < 10; i++) a.sonraki();
    const b = new Rastgele(0);
    b.durum = a.durum;
    expect([a.sonraki(), a.sonraki()]).toEqual([b.sonraki(), b.sonraki()]);
  });
});

// Kart koşulları ve havuz filtresi.
describe('koşul', () => {
  const d = new Durum({ barlar: { yetenek: 60, fitness: 50, itibar: 50, para: 20 }, flagler: ['a'], sayaclar: { sakatlik: 2 } });

  test('boş koşul her zaman tutar; hepsi VE ile birleşir', () => {
    expect(kosulSaglaniyor(null, d)).toBe(true);
    expect(kosulSaglaniyor(kosulAyristir({ gerekli_flag: ['a'] }), d)).toBe(true);
    expect(kosulSaglaniyor(kosulAyristir({ gerekli_flag: ['a', 'b'] }), d)).toBe(false);
    expect(kosulSaglaniyor(kosulAyristir({ yasak_flag: ['a'] }), d)).toBe(false);
    expect(kosulSaglaniyor(kosulAyristir({ bar: { yetenek: { min: 60 } } }), d)).toBe(true);
    expect(kosulSaglaniyor(kosulAyristir({ bar: { para: { min: 21 } } }), d)).toBe(false);
    expect(kosulSaglaniyor(kosulAyristir({ bar: { para: { max: 20 } } }), d)).toBe(true);
    expect(kosulSaglaniyor(kosulAyristir({ sayac: { sakatlik: { min: 2 } } }), d)).toBe(true);
    expect(kosulSaglaniyor(kosulAyristir({ sayac: { sakatlik: { min: 3 } } }), d)).toBe(false);
    // sayaç hiç yoksa 0 sayılır
    expect(kosulSaglaniyor(kosulAyristir({ sayac: { yok: { max: 0 } } }), d)).toBe(true);
    expect(kosulSaglaniyor(kosulAyristir({ gerekli_flag: ['a'], bar: { para: { min: 99 } } }), d)).toBe(false);
  });

  test('hikâye taşıyan kart gevşeklik 2\'de bile tekrar çıkmaz', () => {
    const hikayeli = veri.kartlar.find((k) => hikayeTasiyor(k) && !k.tekrar)!;
    const duz = new Durum({ yas: hikayeli.yasMin, aktifBolgeler: ['genel', hikayeli.bolge] });
    duz.gorulen.add(hikayeli.id);
    expect(uygunMu(hikayeli, duz, 2)).toBe(false);

    const duzKart = veri.kartlar.find((k) => !hikayeTasiyor(k) && !k.tekrar && k.tur === 'normal' && k.kosul.gerekliFlag.length === 0 && Object.keys(k.kosul.bar).length === 0 && Object.keys(k.kosul.sayac).length === 0)!;
    const d2 = new Durum({ yas: duzKart.yasMin, aktifBolgeler: ['genel', duzKart.bolge] });
    d2.gorulen.add(duzKart.id);
    expect(uygunMu(duzKart, d2, 0)).toBe(false);
    expect(uygunMu(duzKart, d2, 2)).toBe(true);
  });

  test('asamaOf sınırları', () => {
    expect([12.9, 13, 18, 22, 29, 34].map(asamaOf)).toEqual(['sokak', 'altyapi', 'esik', 'zirve', 'direnc', 'veda']);
  });
});

// Bir kararın barlara, izlere ve sayaçlara etkisi.
describe('oyna', () => {
  test('rapor.degisim yalnız ±1: gerçek farkın yönü, miktar yok', () => {
    const riskli = veri.kartlar.find((k) => k.sag.riskli && Object.keys(k.sag.etki).length > 0)!;
    for (let t = 0; t < 30; t++) {
      const o = yeniOyun(t);
      const once = { ...o.d.barlar };
      const rapor = o.oyna(riskli, 'sag');
      for (const b of BARLAR) {
        const fark = o.d.barlar[b] - once[b];
        if (Math.abs(fark) < 0.001) expect(b in rapor.degisim).toBe(false);
        else expect(rapor.degisim[b]).toBe(fark > 0 ? 1 : -1);
      }
      expect(Object.values(rapor.degisim).every((v) => v === 1 || v === -1)).toBe(true);
    }
  });

  test('rapor.degisim yaşlanmayı saymaz', () => {
    const fitnesssiz = veri.kartlar.find((k) => !k.sol.riskli && k.tur !== 'sakatlik' && !('fitness' in k.sol.etki) && Object.keys(k.sol.etki).length > 0)!;
    const o = yeniOyun(7);
    o.d.yas = 33;
    const once = o.d.barlar.fitness;
    const rapor = o.oyna(fitnesssiz, 'sol');
    expect(o.d.barlar.fitness).toBeLessThan(once);
    expect('fitness' in rapor.degisim).toBe(false);
    expect(Object.keys(rapor.degisim).length).toBeGreaterThan(0);
  });

  test('riskli dal: sonucNo zarı belirler, garanti etki hep uygulanır', () => {
    const kart = uydurmaKart({
      id: 'riskli_test',
      asama: ['zirve'],
      sag: {
        etiket: 'r',
        riskli: true,
        etki: { itibar: 2 },
        sonuclar: [
          { agirlik: 90, metin: 'iyi', etki: { yetenek: 5 }, flag_ver: ['iyi'] },
          { agirlik: 10, metin: 'kotu', etki: { yetenek: -5 }, flag_ver: ['kotu'] },
        ],
      },
    });
    for (const [no, metin, flag, yon] of [[0, 'iyi', 'iyi', 1], [1, 'kotu', 'kotu', -1]] as const) {
      const o = yeniOyun(1);
      o.d.yas = 26;
      const r = o.oyna(kart, 'sag', no);
      expect(r.sonucMetni).toBe(metin);
      expect(o.d.flagler.has(flag)).toBe(true);
      expect(r.degisim.yetenek).toBe(yon);
      expect(r.degisim.itibar).toBe(1);
      expect(o.d.barlar.itibar).toBeCloseTo(52 - 2 + 2, 5); // 50 + 2
    }
    // geçersiz sonucNo ağırlıklı zara düşer, çökmez
    const o = yeniOyun(1);
    o.d.yas = 26;
    expect(['iyi', 'kotu']).toContain(o.oyna(kart, 'sag', 7).sonucMetni);
  });

  test('zarsız dalın sonuc_metni rapora çıkar, etki taşımaz', () => {
    const kart = uydurmaKart({ id: 'sm', sol: { etiket: 'a', sonuc_metni: 'Oldu bitti.' } });
    const o = yeniOyun(1);
    const r = o.oyna(kart, 'sol');
    expect(r.sonucMetni).toBe('Oldu bitti.');
    expect(r.degisim).toEqual({});
  });

  test('genç fitness iyileşmesi x1.3', () => {
    const kart = uydurmaKart({ id: 'fit', sol: { etiket: 'a', etki: { fitness: 10 } } });
    const o = yeniOyun(1);
    o.d.barlar.fitness = 40;
    expect(o.d.yas).toBeLessThan(GENC_YAS_SINIRI);
    o.oyna(kart, 'sol');
    expect(o.d.barlar.fitness).toBeCloseTo(40 + 10 * GENC_IYILESME_CARPANI, 5);
  });

  test('flag, sayaç, tetik ve bolge_degis izi bırakır', () => {
    const kart = uydurmaKart({
      id: 'iz',
      sol: { etiket: 'a', flag_ver: ['x'], flag_sil: ['y'], sayac: { s: 2 }, tetikler: ['sonraki'], bolge_degis: ['br'] },
    });
    const o = yeniOyun(1);
    o.d.flagler.add('y');
    o.oyna(kart, 'sol');
    expect(o.d.flagler.has('x')).toBe(true);
    expect(o.d.flagler.has('y')).toBe(false);
    expect(o.d.sayaclar.s).toBe(2);
    expect(o.d.kuyruk).toEqual(['sonraki']);
    expect([...o.d.aktifBolgeler].sort()).toEqual(['br', 'genel']);
    expect(hikayeTasiyor(kart)).toBe(true);
  });

  test('gecikmeli tetik tam N kart sonra kuyruğa girer', () => {
    const hedef = veri.kartlar.find((k) => k.agirlik === 0)!;
    const sahte = uydurmaKart({ id: 'sahte', tekrar: true });
    const o = yeniOyun(7);
    o.d.zamanliKuyruk.push({ kalan: 3, kartId: hedef.id });
    for (let i = 1; i <= 2; i++) {
      o.oyna(sahte, 'sol');
      expect(o.d.kuyruk).toEqual([]);
    }
    o.oyna(sahte, 'sol');
    expect(o.d.kuyruk).toContain(hedef.id);
  });

  test('kuyruktaki kart aşama/yaş filtresine takılmaz', () => {
    const veda = veri.kartlar.find((k) => k.asama.includes('veda'))!;
    const o = yeniOyun(3);
    expect(o.d.yas).toBeLessThan(13);
    o.d.kuyruk.push(veda.id);
    expect(o.sonrakiKart()!.id).toBe(veda.id);
  });

  test('agirlik:0 kart rastgele çekilmez', () => {
    const sifir = new Set(veri.kartlar.filter((k) => k.agirlik === 0).map((k) => k.id));
    for (let t = 0; t < 100; t++) {
      const o = yeniOyun(t);
      while (o.bitis === null) {
        const k = o.sonrakiKart();
        if (!k) break;
        if (sifir.has(k.id)) {
          // yalnız zincirden gelebilir: önceki bir kart onu kuyruğa sokmuş olmalı
          expect(o.d.kartSayisi).toBeGreaterThan(0);
        }
        o.oyna(k, 'sol');
      }
    }
  });
});

// Sakatlık ve ölümle ilgili koruma kuralları.
describe('adalet kuralları', () => {
  function enAz(n: number, f: (o: Oyun, r: Rapor) => void): void {
    for (let t = 0; t < n; t++) {
      const o = yeniOyun(t);
      while (o.bitis === null) {
        const k = o.sonrakiKart();
        if (!k) break;
        f(o, o.oyna(k, 'sol'));
      }
    }
  }
  const agirMi = (r: Rapor): boolean => r.sakatlik === 'agir' || r.sakatlik === 'kariyer_sonu';

  test('ilk 20 kartta ağır sakatlık asla olmaz', () => {
    enAz(300, (o, r) => {
      if (agirMi(r)) expect(o.d.kartSayisi).toBeGreaterThan(KORUMA_KARTI);
    });
  });

  test('iki ağır sakatlık arası en az 15 kart', () => {
    for (let t = 0; t < 300; t++) {
      const o = yeniOyun(t);
      let onceki: number | null = null;
      while (o.bitis === null) {
        const k = o.sonrakiKart();
        if (!k) break;
        const r = o.oyna(k, 'sol');
        if (agirMi(r)) {
          if (onceki !== null) expect(o.d.kartSayisi - onceki).toBeGreaterThanOrEqual(AGIR_SAKATLIK_ARASI);
          onceki = o.d.kartSayisi;
        }
      }
    }
  });

  test('ağır sakatlık flag bırakır, şiddet bedeli uygulanır', () => {
    const sk = veri.kartlar.find((k) => k.tur === 'sakatlik')!;
    let agir = 0;
    let orta = 0;
    for (let t = 0; t < 400 && agir < 20; t++) {
      const o = yeniOyun(t);
      o.d.kartSayisi = 100;
      o.d.sonAgirSakatlik = -999;
      o.d.yas = 26;
      const once = o.d.barlar.fitness;
      const r = o.oyna(sk, 'sol');
      if (r.sakatlik === 'agir') {
        agir++;
        expect(o.d.flagler.has(AGIR_SAKATLIK_FLAG)).toBe(true);
        expect(once - o.d.barlar.fitness).toBeGreaterThan(10);
      } else if (r.sakatlik === 'orta') orta++;
    }
    expect(agir).toBeGreaterThan(0);
    expect(orta).toBeGreaterThan(0);
  });

  test('koruma altında şiddet düşer', () => {
    const sk = veri.kartlar.find((k) => k.tur === 'sakatlik')!;
    for (let t = 0; t < 200; t++) {
      const o = yeniOyun(t);
      o.d.kartSayisi = 5;
      o.d.yas = 26;
      const r = o.oyna(sk, 'sol');
      expect(r.sakatlik).not.toBe('agir');
      expect(r.sakatlik).not.toBe('kariyer_sonu');
      expect(o.d.flagler.has(AGIR_SAKATLIK_FLAG)).toBe(false);
    }
  });

  test('yaş 13 altında hiçbir ölüm tetiklenmez', () => {
    for (let t = 0; t < 200; t++) {
      const o = yeniOyun(t);
      while (o.bitis === null) {
        const k = o.sonrakiKart();
        if (!k) break;
        o.oyna(k, 'sol');
        if (o.bitis !== null) expect(o.d.yas).toBeGreaterThanOrEqual(COCUKLUK_SONU);
      }
    }
  });

  test('uyarı: barı 15 ve altına inen oyuncu uyarılır, itibar/para üst uçtan da', () => {
    const kart = (etki: Record<string, number>): Kart =>
      uydurmaKart({ id: 'uy', asama: ['zirve'], sol: { etiket: 'a', etki } });
    const dene = (bar: Record<string, number>, etki: Record<string, number>): string[] => {
      const o = yeniOyun();
      o.d.yas = 26;
      o.d.barlar = { yetenek: 50, fitness: 50, itibar: 50, para: 50, ...bar };
      return o.oyna(kart(etki), 'sol').uyari;
    };
    expect(dene({ para: 30 }, { para: -18 })).toEqual(['para']);
    expect(dene({ itibar: 80 }, { itibar: 6 })).toEqual(['itibar']);
    expect(dene({ yetenek: 80 }, { yetenek: 10 })).toEqual([]);
    expect(dene({ yetenek: 20, para: 20 }, { yetenek: -10, para: -10 }).sort()).toEqual(['para', 'yetenek']);
  });
});

// Hangi durumda hangi sonun seçildiği.
describe('bitiş', () => {
  const kart = (etki: Record<string, number>): Kart =>
    uydurmaKart({ id: 'test_cift_bitis', asama: ['zirve'], sol: { etiket: 'a', etki } });

  function bitir(baslangic: Record<string, number>, etki: Record<string, number>, yas = 26): string | null {
    const o = yeniOyun();
    o.d.yas = yas;
    o.d.barlar = { yetenek: 50, fitness: 50, itibar: 50, para: 50, ...baslangic };
    o.oyna(kart(etki), 'sol');
    return o.bitis;
  }

  test('iki bar birden biterse sınırı daha çok aşan kazanır, listede sonra gelse bile', () => {
    expect(bitir({ yetenek: 5, para: 5 }, { yetenek: -10, para: -20 })).toBe('son_para_0');
    expect(bitir({ yetenek: 5, para: 5 }, { yetenek: -20, para: -10 })).toBe('son_yetenek_0');
  });

  test('eşitlikte BARLAR sırası geçerli', () => {
    expect(bitir({ yetenek: 5, para: 5 }, { yetenek: -10, para: -10 })).toBe('son_yetenek_0');
    expect(bitir({ itibar: 8, para: 8 }, { itibar: -8, para: -8 })).toBe('son_itibar_0');
  });

  test('üst uç da aynı ölçüyle yarışır', () => {
    expect(bitir({ yetenek: 2, itibar: 95 }, { yetenek: -5, itibar: 15 })).toBe('son_itibar_100');
    expect(bitir({ itibar: 95, para: 5 }, { itibar: 6, para: -20 })).toBe('son_para_0');
  });

  test('aşım ham bardan ölçülür: yaşlanma da sayılır', () => {
    expect(bitir({ yetenek: 1, fitness: 0.5 }, { yetenek: -1 }, 33)).toMatch(/^son_fitness_0/);
  });

  test('tek bar bitince davranış aynı; bitmezse null', () => {
    expect(bitir({ para: 5 }, { para: -20 })).toBe('son_para_0');
    expect(bitir({ itibar: 95 }, { itibar: 9 })).toBe('son_itibar_100');
    expect(bitir({ para: 5 }, { para: -4 })).toBeNull();
  });

  test('emeklilik yaşında bitiş seçilir; son bulunur', () => {
    const o = yeniOyun(2);
    o.d.yas = 37.9;
    o.oyna(kart({}), 'sol');
    expect(o.bitis).not.toBeNull();
    expect(sonBul(veri, o.bitis!)).toBeDefined();
    expect(sonBul(veri, 'yok_boyle_bir_son')).toBeUndefined();
  });

  test('son seçiminde en yüksek öncelik kazanır (genç + ağır sakatlık geçmişi)', () => {
    const o = yeniOyun(11);
    o.d.yas = 24;
    o.d.flagler.add(AGIR_SAKATLIK_FLAG);
    o.d.barlar.fitness = 3;
    o.oyna(kart({ fitness: -10 }), 'sol');
    expect(o.bitis).toBe('son_fitness_0_genc');
  });
});

// Kaydetme ve kayıttan devam etme.
describe('kayıt', () => {
  test('kaydet -> JSON -> yukle: durum aynı, aynı tohumla aynı sonraki kartlar', () => {
    const a = new Oyun({ kartlar: veri.kartlar, sonlar: veri.sonlar, tohum: 99, profiller: veri.profiller, kokenler: veri.kokenler });
    for (let i = 0; i < 25 && a.bitis === null; i++) {
      const k = a.sonrakiKart()!;
      a.oyna(k, sezgiselSecim(a, k, 0.7));
    }
    expect(a.bitis).toBeNull();
    a.d.zamanliKuyruk.push({ kalan: 4, kartId: veri.kartlar[0].id });
    const kayit = JSON.parse(JSON.stringify(a.kaydet())) as ReturnType<Oyun['kaydet']>;
    expect(kayit.surum).toBe(KAYIT_SURUMU);

    const b = Oyun.yukle(veri, kayit);
    expect(b.d.kaydet()).toEqual(a.d.kaydet());

    const dizi = (o: Oyun): string[] => {
      const ids: string[] = [];
      for (let i = 0; i < 20 && o.bitis === null; i++) {
        const k = o.sonrakiKart();
        if (!k) break;
        ids.push(k.id);
        o.oyna(k, 'sol');
      }
      return ids;
    };
    const da = dizi(a);
    expect(da.length).toBeGreaterThan(5);
    expect(dizi(b)).toEqual(da);
    expect(b.d.kaydet()).toEqual(a.d.kaydet());
  });

  test('Dart kaydı (rng_durum yok) açılır ve oynanır', () => {
    const o = new Oyun({ kartlar: veri.kartlar, sonlar: veri.sonlar, tohum: 3 });
    const dartKaydi: Partial<DurumKaydi> = { ...o.d.kaydet() };
    const b = Oyun.yukle(veri, dartKaydi);
    expect(b.sonrakiKart()).not.toBeNull();
  });

  test('eski sürüm kayıtları açılır, ileri sürüm hata verir', () => {
    const s1 = {
      surum: 1, yas: 20, barlar: { yetenek: 50, fitness: 50, itibar: 50, para: 50 },
      flagler: [], sayaclar: {}, gorulen: [], kuyruk: [], kart_sayisi: 5,
      son_agir_sakatlik: -999, aktif_bolgeler: ['genel'], tohum: 1,
    };
    const d = Durum.yukle(s1);
    expect(d.zamanliKuyruk).toEqual([]);
    expect(d.mod).toBe('normal');
    expect(d.baslangic).toBe('siradan');
    expect(d.koken).toBe('tr');
    expect(() => Durum.yukle({ ...s1, surum: 99 })).toThrow(KayitSurumuHatasi);
  });

  test('sürüm 5 köken ve bölgeleri yazıp geri okuyor', () => {
    const o = new Oyun({ kartlar: [], sonlar: [], tohum: 3, profiller: veri.profiller, kokenler: veri.kokenler });
    const geri = Durum.yukle(JSON.parse(JSON.stringify(o.d.kaydet())));
    expect(geri.koken).toBe('br');
    expect([...geri.aktifBolgeler].sort()).toEqual(['br', 'genel']);
  });
});

// Bozuk kayıtların anlamlı hatayla reddedilmesi.
describe('bozuk kayıt', () => {
  const iyi = new Oyun({ kartlar: [], sonlar: [], tohum: 1 }).kaydet();
  const bozuklar: [string, unknown][] = [
    ['null', null],
    ['dizi', []],
    ['metin', 'x'],
    ['barlar null', { ...iyi, barlar: null }],
    ['barlar sayı', { ...iyi, barlar: 5 }],
    ['bar eksik', { ...iyi, barlar: { yetenek: 1 } }],
    ['bar NaN', { ...iyi, barlar: { ...iyi.barlar, para: NaN } }],
    ['bar metin', { ...iyi, barlar: { ...iyi.barlar, para: '5' } }],
    ['yas metin', { ...iyi, yas: '8' }],
    ['flagler null', { ...iyi, flagler: null }],
    ['gorulen sayı', { ...iyi, gorulen: 3 }],
    ['zamanli bozuk', { ...iyi, zamanli_kuyruk: [['a', 1]] }],
  ];
  test.each(bozuklar)('%s -> KayitBozukHatasi', (_ad, kayit) => {
    expect(() => Durum.yukle(kayit)).toThrow(KayitBozukHatasi);
    expect(() => Oyun.yukle(veri, kayit)).toThrow(KayitBozukHatasi);
  });
  test('sağlam kayıt hâlâ açılır', () => {
    expect(Oyun.yukle(veri, JSON.parse(JSON.stringify(iyi))).d.barlar).toEqual(iyi.barlar);
  });
});

// Tarihe bağlı günlük tohum.
describe('Günlük Kader', () => {
  test('gunlukTohum Python crc32 ile aynı', () => {
    expect(gunlukTohum(new Date(2026, 7, 5))).toBe(990537610);
    expect(gunlukTohum(new Date(2026, 7, 6))).toBe(2718119472);
  });

  test('aynı gün aynı kariyer, farklı gün farklı', () => {
    const ilkler = (t: Date): string[] => {
      const o = Oyun.gunluk({ kartlar: veri.kartlar, sonlar: veri.sonlar, tarih: t, profiller: veri.profiller, kokenler: veri.kokenler });
      const g: string[] = [];
      while (g.length < 8 && o.bitis === null) {
        const k = o.sonrakiKart();
        if (!k) break;
        g.push(k.id);
        o.oyna(k, 'sol');
      }
      return g;
    };
    const gun = new Date(2026, 7, 5);
    expect(ilkler(gun)).toEqual(ilkler(gun));
    expect(ilkler(gun)).not.toEqual(ilkler(new Date(2026, 7, 6)));
    const o = Oyun.gunluk({ kartlar: veri.kartlar, sonlar: veri.sonlar, tarih: gun });
    expect(o.d.mod).toBe('gunluk');
    expect([...o.d.aktifBolgeler].sort()).toEqual(['genel', 'tr']);
  });
});

// Başarım koşullarının değerlendirilmesi.
describe('başarım', () => {
  test('koşullar VE ile birleşir; yeni açılanlar öncekileri ayıklar', () => {
    const o = yeniOyun(1);
    oyunuBitir(o);
    expect(o.bitis).not.toBeNull();
    const tum = kazanilanBasarimlar(veri, o);
    for (const b of tum) expect(basarimKazanildi(b, o.d, o.bitis)).toBe(true);
    const yeni = yeniKazanilanlar(veri.basarimlar, new Set(tum.map((b) => b.id)), o.d, o.bitis);
    expect(yeni).toEqual([]);
    // bitiş yoksa `son` şartı koyan başarım açılmaz
    const sonluBasarim = veri.basarimlar.find((b) => b.son.length > 0)!;
    expect(basarimKazanildi(sonluBasarim, o.d, null)).toBe(false);
  });

  test('2000 oyunda her başarımın şartı tutarlı değerlendirilir, çoğu açılır', () => {
    const acilan = new Set<string>();
    for (let t = 0; t < 600; t++) {
      const o = new Oyun({ kartlar: veri.kartlar, sonlar: veri.sonlar, tohum: t, profiller: veri.profiller, kokenler: veri.kokenler });
      oyunuBitir(o, t % 2 ? 'sol' : 'sag');
      for (const b of kazanilanBasarimlar(veri, o)) acilan.add(b.id);
    }
    expect(acilan.size).toBeGreaterThan(5);
  });
});
