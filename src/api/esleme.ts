// Veritabanı (snake_case) <-> uygulama (camelCase) satır eşleme fonksiyonları.

import type {
  Kariyer,
  KariyerGirdisi,
  KariyerGuncelleme,
  LiderlikSatiri,
} from './tipler';

/** `kariyerler` tablosundan okunan satır. */
export interface KariyerSatiri {
  id: string;
  kullanici_id: string;
  oyuncu_adi: string;
  son_id: string;
  son_baslik: string;
  yas: number | string;
  kart_sayisi: number;
  koken: string;
  baslangic: string;
  barlar: Record<string, number> | null;
  basarimlar: string[] | null;
  gunluk: boolean;
  favori: boolean;
  not: string | null;
  olusturma: string;
  guncelleme: string;
}

/** Yeni kariyer eklenirken yazılan satır. */
export interface KariyerEklemeSatiri {
  oyuncu_adi: string;
  son_id: string;
  son_baslik: string;
  yas: number;
  kart_sayisi: number;
  koken: string;
  baslangic: string;
  barlar: Record<string, number>;
  basarimlar: string[];
  gunluk: boolean;
  not: string;
}

/** Güncellenebilen sütunlar. */
export interface KariyerGuncellemeSatiri {
  oyuncu_adi?: string;
  not?: string;
  favori?: boolean;
}

/** `liderlik()` fonksiyonunun döndürdüğü satır. */
export interface LiderlikDbSatiri {
  kullanici_adi: string;
  oyuncu_adi: string;
  yas: number | string;
  kart_sayisi: number;
  son_baslik: string;
}

/** Veritabanı satırını uygulamanın `Kariyer` nesnesine çevirir. */
export function satirdanKariyere(satir: KariyerSatiri): Kariyer {
  return {
    id: satir.id,
    kullaniciId: satir.kullanici_id,
    oyuncuAdi: satir.oyuncu_adi,
    sonId: satir.son_id,
    sonBaslik: satir.son_baslik,
    yas: Number(satir.yas),
    kartSayisi: satir.kart_sayisi,
    koken: satir.koken,
    baslangic: satir.baslangic,
    barlar: satir.barlar ?? {},
    basarimlar: satir.basarimlar ?? [],
    gunluk: satir.gunluk,
    favori: satir.favori,
    not: satir.not ?? '',
    olusturma: satir.olusturma,
    guncelleme: satir.guncelleme,
  };
}

/** Kariyer girdisini eklenecek satıra çevirir; metinleri kırpar. */
export function girdidenSatira(girdi: KariyerGirdisi): KariyerEklemeSatiri {
  return {
    oyuncu_adi: girdi.oyuncuAdi.trim(),
    son_id: girdi.sonId.trim(),
    son_baslik: girdi.sonBaslik.trim(),
    yas: girdi.yas,
    kart_sayisi: girdi.kartSayisi,
    koken: girdi.koken,
    baslangic: girdi.baslangic,
    barlar: { ...girdi.barlar },
    basarimlar: [...girdi.basarimlar],
    gunluk: girdi.gunluk,
    not: girdi.not ?? '',
  };
}

/** Yalnız verilen alanları içeren güncelleme satırı üretir. */
export function guncellemedenSatira(
  degisiklik: KariyerGuncelleme,
): KariyerGuncellemeSatiri {
  const satir: KariyerGuncellemeSatiri = {};
  if (degisiklik.oyuncuAdi !== undefined) {
    satir.oyuncu_adi = degisiklik.oyuncuAdi.trim();
  }
  if (degisiklik.not !== undefined) {
    satir.not = degisiklik.not;
  }
  if (degisiklik.favori !== undefined) {
    satir.favori = degisiklik.favori;
  }
  return satir;
}

/** Liderlik satırını uygulama biçimine çevirir. */
export function satirdanLiderlige(satir: LiderlikDbSatiri): LiderlikSatiri {
  return {
    kullaniciAdi: satir.kullanici_adi,
    oyuncuAdi: satir.oyuncu_adi,
    yas: Number(satir.yas),
    kartSayisi: satir.kart_sayisi,
    sonBaslik: satir.son_baslik,
  };
}
