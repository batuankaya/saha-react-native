// Sunucu doğrulaması (dogrula) ve yerel kayıt / anahtar testleri.
import { veriYukle } from '../veri';
import { oyunAnahtarlari } from '../ayar/anahtarlar';
import { dogrula, type OyunKaniti } from './dogrula';
import { Oyun } from './oyun';
import { kayitCoz, kayitPaketle } from '../hooks/oyunKayit';

const veri = veriYukle('tr');
const girdi: OyunKaniti = { oyuncuAdi: 'Ali', gunluk: false, tohum: 173, dil: 'tr', hamleler: [] };

test('her hesap kendi kariyer ve başarım anahtarlarını kullanır', () => {
  const a = oyunAnahtarlari('ali');
  const b = oyunAnahtarlari('veli');
  expect(a.kariyer).not.toBe(b.kariyer);
  expect(a.basarimlar).not.toBe(b.basarimlar);
  expect(() => oyunAnahtarlari('')).toThrow();
});

test('devam edilen kariyer yeniden oynatılır, istemcinin skoru kullanılmaz', () => {
  let oyun = Oyun.yeni(veri, girdi.tohum);
  const hamleler: OyunKaniti['hamleler'] = [];
  while (!oyun.bitis && hamleler.length < 100) {
    if (hamleler.length === 3) {
      const kayit = kayitCoz(kayitPaketle('Ali', 'yeni', oyun.kaydet(), hamleler))!;
      expect(kayit.hamleler).toEqual(hamleler);
      oyun = Oyun.yukle(veri, kayit.oyun);
    }
    const kart = oyun.sonrakiKart()!;
    oyun.oyna(kart, 'sol');
    hamleler.push({ yon: 'sol' });
  }
  const istek = { ...girdi, hamleler, kartSayisi: 99999 };
  expect(dogrula(veri, istek)).toMatchObject({ kartSayisi: hamleler.length, sonId: oyun.bitis });
  expect(() => dogrula(veri, { ...istek, hamleler: [...hamleler, { yon: 'sag' }] })).toThrow();
});

test('yarım oyun ve geçersiz hamleler reddedilir', () => {
  expect(() => dogrula(veri, girdi)).toThrow('tamamlanmadı');
  expect(() => dogrula(veri, { ...girdi, hamleler: [{ yon: 'sol', sonucNo: 5 }] })).toThrow('penaltı');
  expect(() => dogrula(veri, { ...girdi, hamleler: Array(101).fill({ yon: 'sol' }) })).toThrow();
});
