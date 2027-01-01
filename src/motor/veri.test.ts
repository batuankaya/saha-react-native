/// <reference types="jest" />
/** İçerik yükleme, çeviri bindirme ve görsel seçimi. */

import { Oyun } from './oyun';
import { sezgiselSecim } from './test-yardimcilari';
import { Rastgele } from './rastgele';
import { bolgeGorseli, bulunulanYerAdi, karakterAdi, karakterGorseli, mekanAdi, mekanGorseli, KARAKTER_DOSYALARI, MEKAN_DOSYALARI, veriYukle } from '../veri';
import { Durum } from './durum';

const tr = veriYukle('tr');
const en = veriYukle('en');

// İçeriğin eksiksiz yüklenmesi.
describe('veriYukle', () => {
  test('dil başına önbellekli, içerik yüklü', () => {
    expect(veriYukle('tr')).toBe(tr);
    expect(veriYukle('en')).toBe(en);
    expect(tr.kartlar.length).toBeGreaterThanOrEqual(363);
    expect(tr.sonlar.length).toBeGreaterThan(5);
    expect(tr.profiller.length).toBe(7);
    expect(tr.kokenler.map((k) => k.id)).toEqual(['tr', 'br', 'de']);
    expect(tr.basarimlar.length).toBe(19);
    expect(Object.keys(tr.karakterler).length).toBe(10);
    expect(Object.keys(tr.mekanlar).length).toBe(10);
  });

  test('tüm kart id\'leri benzersiz, dallar iki yönlü', () => {
    expect(new Set(tr.kartlar.map((k) => k.id)).size).toBe(tr.kartlar.length);
    for (const k of tr.kartlar) {
      expect(k.sol.etiket).not.toBe('');
      expect(k.sag.etiket).not.toBe('');
    }
  });
});

// İngilizce bindirme yalnız metinleri değiştiriyor mu?
describe('çeviri', () => {
  test('en: metinler İngilizce, id\'ler ve oyun alanları aynı', () => {
    expect(en.kartlar.map((k) => k.id)).toEqual(tr.kartlar.map((k) => k.id));
    expect(en.kartlar.some((k, i) => k.metin !== tr.kartlar[i].metin)).toBe(true);
    for (let i = 0; i < tr.kartlar.length; i++) {
      const { metin: _m1, sol: s1, sag: g1, ...rest1 } = tr.kartlar[i];
      const { metin: _m2, sol: s2, sag: g2, ...rest2 } = en.kartlar[i];
      expect(rest2).toEqual(rest1);
      for (const [a, b] of [[s1, s2], [g1, g2]] as const) {
        expect(b.etki).toEqual(a.etki);
        expect(b.flagVer).toEqual(a.flagVer);
        expect(b.riskli).toBe(a.riskli);
        expect(b.sonuclar.map((s) => [s.agirlik, s.etki])).toEqual(a.sonuclar.map((s) => [s.agirlik, s.etki]));
        // alanın varlığı davranışı belirler: çeviri sonuc_metni eklemez/silmez
        expect(b.sonucMetni === null).toBe(a.sonucMetni === null);
        expect(b.mini === null).toBe(a.mini === null);
      }
    }
    expect(karakterAdi(en, 'baba')).not.toBe('');
    expect(en.sonlar.length).toBe(tr.sonlar.length);
    expect(en.kokenler.map((k) => k.ad)).not.toEqual(tr.kokenler.map((k) => k.ad));
  });

  test('aynı tohumda tr ve en aynı kart id dizisini ve barları verir', () => {
    const oyna = (v: typeof tr): { ids: string[]; barlar: Record<string, number>; bitis: string | null } => {
      const o = new Oyun({ kartlar: v.kartlar, sonlar: v.sonlar, tohum: 17, profiller: v.profiller, kokenler: v.kokenler });
      const ids: string[] = [];
      while (o.bitis === null && ids.length < 400) {
        const k = o.sonrakiKart();
        if (!k) break;
        ids.push(k.id);
        o.oyna(k, sezgiselSecim(o, k, 0.5));
      }
      return { ids, barlar: o.d.barlar, bitis: o.bitis };
    };
    const a = oyna(tr);
    const b = oyna(en);
    expect(a.ids.length).toBeGreaterThan(20);
    expect(b).toEqual(a);
  });

  test('dil değişince devam eden kariyer aynı durumla sürer (kayıt dilden bağımsız)', () => {
    const a = Oyun.yeni(tr, 5);
    for (let i = 0; i < 15; i++) a.oyna(a.sonrakiKart()!, 'sol');
    const b = Oyun.yukle(en, JSON.parse(JSON.stringify(a.kaydet())));
    expect(b.d.kaydet()).toEqual(a.d.kaydet());
    expect(b.sonrakiKart()!.id).toBe(a.sonrakiKart()!.id);
  });
});

// Bölgeye göre karakter ve mekân görseli seçimi.
describe('görseller', () => {
  const br = new Durum({ koken: 'br', aktifBolgeler: ['genel', 'br'] });
  const trD = new Durum({ koken: 'tr', aktifBolgeler: ['genel', 'tr'] });

  test('her karakter ve mekân anahtarının temel dosyası haritada var', () => {
    for (const k of Object.keys(tr.karakterler)) expect(karakterGorseli(tr, k, trD)).not.toBeNull();
    for (const m of Object.keys(tr.mekanlar)) expect(mekanGorseli(tr, m, trD)).not.toBeNull();
  });

  test('her varyant dosyası haritada var', () => {
    for (const kayit of [...Object.values(tr.karakterler), ...Object.values(tr.mekanlar)]) {
      const bolge = kayit.bolge as Record<string, { portre?: string; dosya?: string }> | undefined;
      for (const v of Object.values(bolge ?? {})) {
        const ad = (v.portre ?? v.dosya) as string;
        expect(ad in KARAKTER_DOSYALARI || ad in MEKAN_DOSYALARI).toBe(true);
      }
    }
  });

  test('bulunulan yere göre mekân varyantı; yurt dışından dönünce temel', () => {
    const temel = mekanGorseli(tr, 'mahalle_sahasi', trD);
    expect(mekanGorseli(tr, 'mahalle_sahasi', br)).toBe(MEKAN_DOSYALARI['mahalle_sahasi_br.png']);
    expect(mekanGorseli(tr, 'mahalle_sahasi', br)).not.toBe(temel);
    // br doğumlu çocuk Türkiye'ye taşındı: hoca/saha temele döner
    const tasindi = new Durum({ koken: 'br', aktifBolgeler: ['genel', 'tr'] });
    expect(mekanGorseli(tr, 'mahalle_sahasi', tasindi)).toBe(temel);
  });

  test('bolge_kaynagi=koken: aile doğulan yere göre, taşınsa da aynı yüz', () => {
    const tasindi = new Durum({ koken: 'br', aktifBolgeler: ['genel', 'tr'] });
    expect(karakterGorseli(tr, 'baba', tasindi)).toBe(KARAKTER_DOSYALARI['baba_br.png']);
    // bulunulan yere bakan karakter (hoca) temele düşer
    expect(karakterGorseli(tr, 'hoca', tasindi)).toBe(KARAKTER_DOSYALARI['hoca.png']);
  });

  test('varyantı olmayan karakter/mekân temelde kalır; kayıt yoksa null', () => {
    expect(karakterGorseli(tr, 'doktor', br)).toBe(KARAKTER_DOSYALARI['doktor.png']);
    expect(karakterGorseli(tr, 'yok_boyle', br)).toBeNull();
    expect(mekanGorseli(tr, 'yok_boyle', br)).toBeNull();
    expect(mekanGorseli(tr, null, br)).toBeNull();
  });

  test('bolgeGorseli: paket dosyası yoksa sessizce temele düşer', () => {
    const kayit = { portre: 'a.png', bolge: { br: { portre: 'a_br.png' } } };
    expect(bolgeGorseli(kayit, 'portre', ['br'], 'tr', { 'a_br.png': 1 })).toBe('a_br.png');
    expect(bolgeGorseli(kayit, 'portre', ['br'], 'tr', {})).toBe('a.png');
    expect(bolgeGorseli(null, 'portre', ['br'], 'tr', {})).toBeNull();
  });

  test('adlar çeviriden gelir; ülke adı bulunulan yerden', () => {
    expect(karakterAdi(tr, 'baba')).toBe('Baba');
    expect(karakterAdi(en, 'baba')).not.toBe('Baba');
    expect(mekanAdi(tr, 'stadyum')).not.toBe('');
    expect(karakterAdi(tr, 'yok')).toBe('yok');
    expect(bulunulanYerAdi(tr, trD)).toBe('Türkiye');
    expect(bulunulanYerAdi(tr, br)).toBe('Güney Amerika');
    expect(bulunulanYerAdi(en, br)).not.toBe('Güney Amerika');
    expect(bulunulanYerAdi(tr, new Durum({ aktifBolgeler: ['genel'] }))).toBe('');
  });

  test('Rastgele dışa verilir', () => {
    expect(new Rastgele(1).sonraki()).toBeLessThan(1);
  });
});
