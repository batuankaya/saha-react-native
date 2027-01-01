/**
 * Oyun ekranının arayüz durumu (saf reducer). Mutable motor `useRef`'te kalır; burada yalnız
 * ekranın göstermesi gereken şey var: aktif kart, son rapor, katmanlar, bitiş ve kayıt durumu.
 */
import type { Kart, Mini, Rapor } from '@/motor';
import type { GorselDurumu } from '@/veri/gorseller';
import type { Yon } from './oyunMantik';

/** Ekranın içinde bulunduğu ana durum. */
export type Asama = 'yukleniyor' | 'oynuyor' | 'bitti' | 'havuzBos';
/** Biten kariyerin sunucuya kaydedilme durumu. */
export type KayitDurumu = 'bekliyor' | 'kaydediliyor' | 'kaydedildi' | 'hata';

/** Sonuç katmanında gösterilecek şey: metin (varsa), sakatlık şiddeti (varsa), yön işaretleri. */
export interface SonucBilgisi {
  metin: string | null;
  sakatlik: string | null;
  degisim: Record<string, number>;
}

/** Açılacak penaltı ekranı için seçilen taraf ve mini oyun bilgisi. */
export interface PenaltiIstegi {
  yon: Yon;
  mini: Mini;
}

/** Oyun ekranının çizdiği her şey. */
export interface OyunDurumu {
  asama: Asama;
  kart: Kart | null;
  /** Kart her değiştiğinde artar; kart bileşeni giriş animasyonunu bununla yeniler. */
  kartAnahtari: number;
  yas: number;
  kartSayisi: number;
  bolge: GorselDurumu;
  barlar: Record<string, number>;
  uyari: string[];
  /** Eğilen yön; kart sürüklenirken güncellenir. */
  onizleme: Yon | null;
  sonuc: SonucBilgisi | null;
  penalti: PenaltiIstegi | null;
  bitisId: string | null;
  /** Bu kariyerin açtığı, daha önce açılmamış başarım id'leri. */
  yeniBasarimlar: string[];
  kayit: KayitDurumu;
  /** Son sakatlığın şiddeti; ekran sarsıntısını tetikler. Her sakatlıkta `sakatlikSayaci` artar. */
  sakatlikSiddeti: string | null;
  sakatlikSayaci: number;
}

/** Oyun henüz yüklenmeden önceki başlangıç durumu. */
export const ILK_DURUM: OyunDurumu = {
  asama: 'yukleniyor',
  kart: null,
  kartAnahtari: 0,
  yas: 8,
  kartSayisi: 0,
  bolge: { koken: '', aktifBolgeler: new Set() },
  barlar: {},
  uyari: [],
  onizleme: null,
  sonuc: null,
  penalti: null,
  bitisId: null,
  yeniBasarimlar: [],
  kayit: 'bekliyor',
  sakatlikSiddeti: null,
  sakatlikSayaci: 0,
};

// Kart değiştiren eylemlerin ortak alanları.
type KartDurumu = Pick<OyunDurumu, 'kart' | 'yas' | 'kartSayisi' | 'barlar' | 'bolge'>;

/** Reducer'a gönderilebilecek eylemler. */
export type OyunEylemi =
  | ({ tur: 'baslat' } & KartDurumu)
  | { tur: 'onizleme'; yon: Yon | null }
  | { tur: 'penaltiAc'; istek: PenaltiIstegi }
  | { tur: 'penaltiKapat' }
  | ({ tur: 'karar'; rapor: Rapor; bitisId: string | null } & KartDurumu)
  | { tur: 'sonucKapat' }
  | { tur: 'kartDegisti'; kart: Kart }
  | { tur: 'basarimlar'; idler: string[] }
  | { tur: 'kayit'; durum: KayitDurumu };

/** Eyleme göre yeni ekran durumunu üretir; yan etkisi yoktur. */
export function oyunReducer(d: OyunDurumu, e: OyunEylemi): OyunDurumu {
  switch (e.tur) {
    case 'baslat':
      return {
        ...ILK_DURUM,
        asama: e.kart ? 'oynuyor' : 'havuzBos',
        kart: e.kart,
        kartAnahtari: d.kartAnahtari + 1,
        yas: e.yas,
        kartSayisi: e.kartSayisi,
        barlar: e.barlar,
        bolge: e.bolge,
      };
    case 'onizleme':
      return d.onizleme === e.yon ? d : { ...d, onizleme: e.yon };
    case 'penaltiAc':
      return { ...d, penalti: e.istek };
    case 'penaltiKapat':
      return { ...d, penalti: null };
    // Kart oynandı: oyun bitmediyse ve gösterilecek bir şey varsa sonuç katmanı açılır.
    case 'karar': {
      const bitti = e.bitisId !== null;
      const sonuc: SonucBilgisi | null =
        !bitti && (e.rapor.sonucMetni || e.rapor.sakatlik)
          ? {
              metin: e.rapor.sonucMetni ?? null,
              sakatlik: e.rapor.sakatlik ?? null,
              degisim: e.rapor.degisim,
            }
          : null;
      return {
        ...d,
        asama: bitti ? 'bitti' : e.kart ? 'oynuyor' : 'havuzBos',
        kart: e.kart,
        kartAnahtari: d.kartAnahtari + 1,
        yas: e.yas,
        kartSayisi: e.kartSayisi,
        barlar: e.barlar,
        bolge: e.bolge,
        uyari: e.rapor.uyari,
        onizleme: null,
        sonuc,
        penalti: null,
        bitisId: e.bitisId,
        kayit: bitti ? 'kaydediliyor' : d.kayit,
        sakatlikSiddeti: e.rapor.sakatlik ?? d.sakatlikSiddeti,
        sakatlikSayaci: e.rapor.sakatlik ? d.sakatlikSayaci + 1 : d.sakatlikSayaci,
      };
    }
    case 'sonucKapat':
      return d.sonuc === null ? d : { ...d, sonuc: null };
    case 'kartDegisti':
      // Dil değişti: aynı kart yeni metinle gelir, kariyer ve animasyon sıfırlanmaz.
      return { ...d, kart: e.kart };
    case 'basarimlar':
      return { ...d, yeniBasarimlar: e.idler };
    case 'kayit':
      return d.kayit === e.durum ? d : { ...d, kayit: e.durum };
  }
}
