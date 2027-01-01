/** Oyun reducer'ı ve yerel kayıt biçimi testleri. */
import { kartAyristir, type HamKart, type Rapor } from '@/motor';
import { ILK_DURUM, oyunReducer, type OyunDurumu } from './oyunDurum';
import { basarimListesiCoz, kayitCoz, kayitPaketle } from './oyunKayit';

const kart = kartAyristir({ id: 'k1', metin: 'm', sol: {}, sag: {} } as unknown as HamKart);
const kart2 = kartAyristir({ id: 'k2', metin: 'm2', sol: {}, sag: {} } as unknown as HamKart);
const bolge = { koken: 'tr', aktifBolgeler: new Set(['genel']) };
const barlar = { yetenek: 50, fitness: 50, itibar: 50, para: 50 };

function baslamis(): OyunDurumu {
  return oyunReducer(ILK_DURUM, { tur: 'baslat', kart, yas: 8, kartSayisi: 0, barlar, bolge });
}

function rapor(o: Partial<Rapor> = {}): Rapor {
  return { uyari: [], degisim: {}, ...o };
}

// Her eylemin ekran durumunu doğru değiştirmesi.
describe('oyunReducer', () => {
  it('baslat: oynuyor; kart yoksa havuzBos', () => {
    expect(baslamis().asama).toBe('oynuyor');
    expect(oyunReducer(ILK_DURUM, { tur: 'baslat', kart: null, yas: 8, kartSayisi: 0, barlar, bolge }).asama).toBe('havuzBos');
  });

  it('önizleme aynı yönde durumu değiştirmez (gereksiz render yok)', () => {
    const d = oyunReducer(baslamis(), { tur: 'onizleme', yon: 'sag' });
    expect(oyunReducer(d, { tur: 'onizleme', yon: 'sag' })).toBe(d);
    expect(oyunReducer(d, { tur: 'onizleme', yon: null }).onizleme).toBeNull();
  });

  it('karar: yeni kart, önizleme ve penaltı sıfırlanır, uyarı taşınır', () => {
    let d = baslamis();
    d = oyunReducer(d, { tur: 'onizleme', yon: 'sol' });
    d = oyunReducer(d, { tur: 'penaltiAc', istek: { yon: 'sol', mini: { tur: 'penalti', baslik: 'b' } } });
    const s = oyunReducer(d, {
      tur: 'karar',
      rapor: rapor({ uyari: ['para'] }),
      kart: kart2,
      yas: 8.33,
      kartSayisi: 1,
      bolge,
      barlar: { ...barlar, para: 10 },
      bitisId: null,
    });
    expect(s.kart?.id).toBe('k2');
    expect(s.onizleme).toBeNull();
    expect(s.penalti).toBeNull();
    expect(s.uyari).toEqual(['para']);
    expect(s.kartAnahtari).toBeGreaterThan(d.kartAnahtari);
    expect(s.sonuc).toBeNull();
  });

  it('sonuç metni ya da sakatlık varsa katman açılır, kapatılınca kapanır', () => {
    const a = oyunReducer(baslamis(), {
      tur: 'karar', rapor: rapor({ sonucMetni: 'Gol!', degisim: { yetenek: 1 } }), kart: kart2, yas: 9, kartSayisi: 1, barlar, bolge, bitisId: null,
    });
    expect(a.sonuc).toEqual({ metin: 'Gol!', sakatlik: null, degisim: { yetenek: 1 } });
    expect(oyunReducer(a, { tur: 'sonucKapat' }).sonuc).toBeNull();

    const b = oyunReducer(baslamis(), {
      tur: 'karar', rapor: rapor({ sakatlik: 'agir' }), kart: kart2, yas: 9, kartSayisi: 1, barlar, bolge, bitisId: null,
    });
    expect(b.sonuc?.sakatlik).toBe('agir');
    expect(b.sakatlikSayaci).toBe(1);
  });

  it('bitiş: asama bitti, kayıt kaydediliyor, sonuç katmanı açılmaz', () => {
    const s = oyunReducer(baslamis(), {
      tur: 'karar', rapor: rapor({ sonucMetni: 'x' }), kart: null, yas: 38, kartSayisi: 90, barlar, bolge, bitisId: 'son_1',
    });
    expect(s.asama).toBe('bitti');
    expect(s.bitisId).toBe('son_1');
    expect(s.kayit).toBe('kaydediliyor');
    expect(s.sonuc).toBeNull();
  });

  it('kayıt durumu ve başarımlar', () => {
    let s = oyunReducer(baslamis(), { tur: 'kayit', durum: 'hata' });
    expect(s.kayit).toBe('hata');
    s = oyunReducer(s, { tur: 'kayit', durum: 'kaydedildi' });
    expect(s.kayit).toBe('kaydedildi');
    expect(oyunReducer(s, { tur: 'basarimlar', idler: ['a'] }).yeniBasarimlar).toEqual(['a']);
  });

  it('kartDegisti (dil): aynı kariyer, anahtar ve barlar sabit', () => {
    const d = baslamis();
    const s = oyunReducer(d, { tur: 'kartDegisti', kart: kart2 });
    expect(s.kart?.id).toBe('k2');
    expect(s.kartAnahtari).toBe(d.kartAnahtari);
    expect(s.bolge).toBe(bolge);
    expect(s.barlar).toBe(d.barlar);
  });
});

// Yerel kaydın paketlenip çözülmesi ve bozuk veriler.
describe('yerel kayıt', () => {
  it('paketle / çöz gidiş-dönüş', () => {
    const ham = kayitPaketle('Ali', 'gunluk', { surum: 5 } as never);
    const k = kayitCoz(ham);
    expect(k?.oyuncuAdi).toBe('Ali');
    expect(k?.mod).toBe('gunluk');
  });
  it('bozuk kayıt null', () => {
    expect(kayitCoz(null)).toBeNull();
    expect(kayitCoz('{bozuk')).toBeNull();
    expect(kayitCoz('{"oyuncuAdi":1}')).toBeNull();
    expect(kayitCoz('[]')).toBeNull();
  });
  it('başarım listesi bozuksa boş', () => {
    expect(basarimListesiCoz('["a","b"]')).toEqual(['a', 'b']);
    expect(basarimListesiCoz('{x')).toEqual([]);
    expect(basarimListesiCoz('[1,"a"]')).toEqual(['a']);
    expect(basarimListesiCoz(null)).toEqual([]);
  });
});
