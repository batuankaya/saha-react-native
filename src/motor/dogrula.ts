/** Biten oyunun sunucuda doğrulanması: hamleler aynı tohumla yeniden oynatılır. */
import { Oyun } from './oyun';
import { secimOf } from './tipler';
import { kazanilanBasarimlar } from './basarim';
import { sonBul, type Veri } from './yukleyici';

/** Oyuncunun tek bir kararı; `sonucNo` yalnız penaltı mini oyununda dolu olur. */
export interface Hamle { yon: 'sol' | 'sag'; sonucNo?: number }
/** İstemcinin sunucuya gönderdiği "kanıt": skor değil, oyunu yeniden üretmeye yetecek bilgi. */
export interface OyunKaniti {
  oyuncuAdi: string;
  tohum: number;
  gunluk: boolean;
  dil: 'tr' | 'en';
  hamleler: Hamle[];
}

// Sunucu yalnız kararları kabul eder. Skor, yaş ve başarımlar motordan türetilir.
export function dogrula(veri: Veri, girdi: OyunKaniti) {
  // Girdi biçimi ve sınırları kontrol edilir (ad 1-24 karakter, en çok 100 hamle).
  const { tohum, hamleler, gunluk, oyuncuAdi } = girdi;
  if (typeof oyuncuAdi !== 'string' || !oyuncuAdi.trim() || oyuncuAdi.length > 24 ||
      typeof gunluk !== 'boolean' || !Number.isInteger(tohum) || tohum < 0 || tohum > 0xffffffff ||
      !Array.isArray(hamleler) || hamleler.length > 100) throw new Error('Geçersiz kayıt');
  const oyun = Oyun.yeni(veri, tohum);
  if (gunluk) oyun.d.mod = 'gunluk';
  // Hamleleri sırayla yeniden oynat; oyun bitmişken gelen ya da geçersiz hamle reddedilir.
  for (const { yon, sonucNo } of hamleler) {
    if (oyun.bitis || (yon !== 'sol' && yon !== 'sag')) throw new Error('Geçersiz hamle');
    const kart = oyun.sonrakiKart();
    if (!kart) throw new Error('Kart yok');
    const secim = secimOf(kart, yon);
    // Dışarıdan sonuç belirlemek yalnız riskli penaltı seçiminde serbesttir.
    if (sonucNo !== undefined && (!secim.riskli || secim.mini?.tur !== 'penalti' ||
        ![0, 1, 2].includes(sonucNo) || sonucNo >= secim.sonuclar.length)) {
      throw new Error('Geçersiz penaltı');
    }
    oyun.oyna(kart, yon, sonucNo);
  }
  if (!oyun.bitis) throw new Error('Oyun tamamlanmadı');
  const d = oyun.d;
  // Kaydedilecek bütün değerler motorun son durumundan hesaplanır.
  return {
    oyuncuAdi: oyuncuAdi.trim(), gunluk, sonId: oyun.bitis,
    sonBaslik: sonBul(veri, oyun.bitis)?.baslik || oyun.bitis,
    yas: Math.floor(d.yas), kartSayisi: d.kartSayisi, koken: d.koken, baslangic: d.baslangic,
    barlar: Object.fromEntries(Object.entries(d.barlar).map(([k, v]) => [k, Math.round(v)])),
    basarimlar: kazanilanBasarimlar(veri, oyun).map(b => b.id),
  };
}
