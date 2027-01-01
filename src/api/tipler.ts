// API katmanının istek ve yanıt tipleri.

/** Oturum açmış kullanıcı. */
export interface Kullanici {
  id: string;
  kullaniciAdi: string;
}

/** Başarılı giriş, kayıt veya kod doğrulama sonucu. */
export interface OturumYaniti {
  token: string;
  kullanici: Kullanici;
}

/** Biten bir kariyerin kaydedilen bilgileri. */
export interface KariyerGirdisi {
  oyuncuAdi: string;
  sonId: string;
  sonBaslik: string;
  yas: number;
  kartSayisi: number;
  koken: string;
  baslangic: string;
  barlar: Record<string, number>;
  basarimlar: string[];
  gunluk: boolean;
  not?: string;
}

/** Veritabanından gelen kariyer; girdiye kimlik, favori ve tarih alanları eklenir. */
export interface Kariyer extends KariyerGirdisi {
  id: string;
  kullaniciId: string;
  favori: boolean;
  not: string;
  olusturma: string;
  guncelleme: string;
}

/** Detay ekranında değiştirilebilen alanlar. */
export interface KariyerGuncelleme {
  oyuncuAdi?: string;
  not?: string;
  favori?: boolean;
}

/** Menüdeki liderlik listesinin bir satırı. */
export interface LiderlikSatiri {
  kullaniciAdi: string;
  oyuncuAdi: string;
  yas: number;
  kartSayisi: number;
  sonBaslik: string;
}
