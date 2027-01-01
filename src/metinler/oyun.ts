/**
 * Oyun ekranının metinleri (tr + en). Kart/son/başarım içeriği değil — o veriden gelir;
 * burada yalnız çerçevenin yazıları var. Bar adı hiçbir metinde geçmez (1. değişmez kural).
 */
import type { Dil } from './uygulama';

// Türkçe metinler.
const tr = {
  yukleniyor: 'Kariyer hazırlanıyor…',
  havuzTukendi: 'Havuz tükendi — daha fazla kart gerek',
  menuyeDon: 'MENÜYE DÖN',
  cikisBaslik: 'Menüye dönülsün mü?',
  cikisMesaj: 'İlerlemen kaydedildi. Kaldığın yerden devam edebilirsin.',
  cikisOnay: 'MENÜYE DÖN',
  vazgec: 'VAZGEÇ',
  ayarlar: 'Ayarlar',
  cikis: 'Çıkış',
  yasEtiketi: (yas: number): string => `${yas} YAŞ`,
  secimSol: 'Sol seçimi yap',
  secimSag: 'Sağ seçimi yap',
  secimAcikla: (etiket: string): string => (etiket === '' ? '' : `: ${etiket}`),
  riskli: 'Riskli seçim',
  kartErisilebilir: (karakter: string, metin: string): string => `${karakter}. ${metin}`,
  gostergeler: 'Kariyer göstergeleri',
  uyariVar: 'Tehlike uyarısı',
  yasCizgisi: 'Kariyerin ilerlemesi',
  dokun: 'DOKUN',
  sonucKatmani: 'Kararın sonucu',
  sakatlik: 'SAKATLIK',
  sakatlikAdi: (siddet: string): string => {
    switch (siddet) {
      case 'hafif':
        return 'Hafif bir sakatlık.';
      case 'orta':
        return 'Birkaç hafta sürecek bir sakatlık.';
      case 'agir':
        return 'Ağır bir sakatlık. Uzun bir yol seni bekliyor.';
      case 'kariyer_sonu':
        return 'Bu sakatlıktan dönüş yok.';
      default:
        return 'Sakatlandın.';
    }
  },
  degisimYukselis: 'yükseldi',
  degisimDusus: 'düştü',
  // penaltı
  penaltiIpucu: 'KALECİYE BAK, SONRA VUR',
  penaltiGol: 'GOL',
  penaltiKurtardi: 'KURTARDI',
  penaltiDisari: 'DIŞARI',
  penaltiKale: 'Kale, altı bölge',
  penaltiBolge: (sira: number, sutun: number): string =>
    `${sira === 0 ? 'Üst' : 'Alt'} ${['sol', 'orta', 'sağ'][sutun]}`,
  // bitiş
  kariyerTamamlandi: 'KARİYER TAMAMLANDI',
  kariyerBitti: 'KARİYER BİTTİ',
  sonYedek: 'Son',
  kunyeYas: 'YAŞ',
  kunyeKarar: 'KARAR',
  acilanBasarim: 'AÇILAN BAŞARIMLAR',
  kayitBekliyor: 'Kayıt hazırlanıyor…',
  kayitKaydediliyor: 'Kariyer kaydediliyor…',
  kayitKaydedildi: 'Kariyer kaydedildi ✓',
  kayitHata: 'Kariyer sunucuya kaydedilemedi.',
  tekrarDene: 'TEKRAR DENE',
  yeniKariyer: 'YENİ KARİYER',
  kariyerlerimeGit: 'KARİYERLERİME GİT',
};

/** Metin tablosunun tipi; İngilizce tablo aynı anahtarları içermek zorunda. */
export type OyunMetinleri = typeof tr;

// İngilizce metinler.
const en: OyunMetinleri = {
  yukleniyor: 'Preparing your career…',
  havuzTukendi: 'Out of cards — more cards needed',
  menuyeDon: 'BACK TO MENU',
  cikisBaslik: 'Return to the menu?',
  cikisMesaj: 'Your progress is saved. You can pick up where you left off.',
  cikisOnay: 'BACK TO MENU',
  vazgec: 'CANCEL',
  ayarlar: 'Settings',
  cikis: 'Exit',
  yasEtiketi: (yas: number): string => `AGE ${yas}`,
  secimSol: 'Choose the left option',
  secimSag: 'Choose the right option',
  secimAcikla: (etiket: string): string => (etiket === '' ? '' : `: ${etiket}`),
  riskli: 'Risky choice',
  kartErisilebilir: (karakter: string, metin: string): string => `${karakter}. ${metin}`,
  gostergeler: 'Career indicators',
  uyariVar: 'Danger warning',
  yasCizgisi: 'Career progress',
  dokun: 'TAP',
  sonucKatmani: 'Result of your decision',
  sakatlik: 'INJURY',
  sakatlikAdi: (siddet: string): string => {
    switch (siddet) {
      case 'hafif':
        return 'A minor injury.';
      case 'orta':
        return 'An injury that will take a few weeks.';
      case 'agir':
        return 'A serious injury. A long road lies ahead.';
      case 'kariyer_sonu':
        return 'There is no coming back from this one.';
      default:
        return 'You got injured.';
    }
  },
  degisimYukselis: 'rose',
  degisimDusus: 'fell',
  penaltiIpucu: 'WATCH THE KEEPER, THEN SHOOT',
  penaltiGol: 'GOAL',
  penaltiKurtardi: 'SAVED',
  penaltiDisari: 'WIDE',
  penaltiKale: 'Goal, six zones',
  penaltiBolge: (sira: number, sutun: number): string =>
    `${sira === 0 ? 'Top' : 'Bottom'} ${['left', 'middle', 'right'][sutun]}`,
  kariyerTamamlandi: 'CAREER COMPLETE',
  kariyerBitti: 'CAREER OVER',
  sonYedek: 'The End',
  kunyeYas: 'AGE',
  kunyeKarar: 'DECISIONS',
  acilanBasarim: 'ACHIEVEMENTS UNLOCKED',
  kayitBekliyor: 'Preparing to save…',
  kayitKaydediliyor: 'Saving your career…',
  kayitKaydedildi: 'Career saved ✓',
  kayitHata: 'The career could not be saved to the server.',
  tekrarDene: 'TRY AGAIN',
  yeniKariyer: 'NEW CAREER',
  kariyerlerimeGit: 'GO TO MY CAREERS',
};

// Dil koduna göre metin tablosu.
const tablo: Record<Dil, OyunMetinleri> = { tr, en };

/** Seçili dilin oyun ekranı metinlerini verir. */
export function oyunMetin(dil: Dil): OyunMetinleri {
  return tablo[dil];
}
