/**
 * Ham JSON -> modeller. Dart `veri/yukleyici.dart`'ın dosya sisteminden bağımsız
 * kısmı: motor React Native'e ya da `require`'a bağımlı değil. Dosyaları
 * `require` ile okuyan giriş noktası `src/veri/index.ts::veriYukle`.
 */

import { basarimAyristir, type Basarim, type HamBasarim } from './basarim';
import {
  kokenAyristir,
  profilAyristir,
  type BaslangicProfili,
  type HamKoken,
  type HamProfil,
  type Koken,
} from './baslangic';
import {
  anahtarliCevir,
  basarimlariCevir,
  ceviriAyristir,
  kartlariCevir,
  kokenleriCevir,
  profilleriCevir,
  sonlariCevir,
  type HamKayit,
} from './ceviri';
import { sonAyristir, type HamSon, type Son } from './son';
import { kartAyristir, type HamKart, type Kart } from './tipler';

/** Ham (çevrilmemiş) içerik — `assets/veri/*.json`. */
export interface HamVeri {
  kartlar: unknown;
  sonlar: unknown;
  karakterler: unknown;
  mekanlar: unknown;
  baslangic: unknown;
  basarimlar: unknown;
}

/** Ham çeviri dosyaları — `assets/veri/ceviri/<dil>/`. Türkçede ikisi de boş. */
export interface HamCeviri {
  kartlar?: unknown;
  diger?: unknown;
}

/** Karakter / mekân kaydı: `ad`, dosya adı ve opsiyonel `bolge` varyantları. */
export type GorselKaydi = HamKayit;

/** Motorun kullandığı, ayrıştırılmış ve çevrilmiş oyun içeriğinin tamamı. */
export interface Veri {
  kartlar: Kart[];
  sonlar: Son[];
  karakterler: Record<string, GorselKaydi>;
  mekanlar: Record<string, GorselKaydi>;
  profiller: BaslangicProfili[];
  kokenler: Koken[];
  basarimlar: Basarim[];
  /** Yüklenen içeriğin dili. */
  dil: 'tr' | 'en';
}

// Dizi değilse boş liste döndürür.
function liste(v: unknown): HamKayit[] {
  return Array.isArray(v) ? (v as HamKayit[]) : [];
}

/**
 * `baslangic.json` iki biçimde olabilir: eski düz profil listesi ya da
 * `{"profiller": [...], "kokenler": [...]}`.
 */
function baslangicListesi(ham: unknown, anahtar: 'profiller' | 'kokenler'): HamKayit[] {
  if (Array.isArray(ham)) return anahtar === 'profiller' ? (ham as HamKayit[]) : [];
  if (typeof ham === 'object' && ham !== null) return liste((ham as HamKayit)[anahtar]);
  return [];
}

// Düz nesne değilse boş harita döndürür.
function anahtarli(v: unknown): Record<string, HamKayit> {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, HamKayit>) : {};
}

/** Ham içerik + (varsa) çeviri -> `Veri`. Dil `'tr'` ise çeviri yok sayılır. */
export function veriKur(dil: 'tr' | 'en', ham: HamVeri, ceviri: HamCeviri = {}): Veri {
  // ck: kart çevirisi, cd: diğer metinlerin çevirisi.
  const ck = dil === 'tr' ? {} : ceviriAyristir(ceviri.kartlar);
  const cd = dil === 'tr' ? {} : ceviriAyristir(ceviri.diger);
  const cdKarakter = cd.karakterler;
  const cdMekan = cd.mekanlar;
  return {
    dil,
    kartlar: kartlariCevir(liste(ham.kartlar), ck).map((x) => kartAyristir(x as unknown as HamKart)),
    sonlar: sonlariCevir(liste(ham.sonlar), cd).map((x) => sonAyristir(x as unknown as HamSon)),
    karakterler: anahtarliCevir(anahtarli(ham.karakterler), cdKarakter),
    mekanlar: anahtarliCevir(anahtarli(ham.mekanlar), cdMekan),
    profiller: profilleriCevir(baslangicListesi(ham.baslangic, 'profiller'), cd).map((x) =>
      profilAyristir(x as unknown as HamProfil),
    ),
    kokenler: kokenleriCevir(baslangicListesi(ham.baslangic, 'kokenler'), cd).map((x) =>
      kokenAyristir(x as unknown as HamKoken),
    ),
    basarimlar: basarimlariCevir(liste(ham.basarimlar), cd).map((x) =>
      basarimAyristir(x as unknown as HamBasarim),
    ),
  };
}

/** Bitiş kaydını id ile bulur. */
export function sonBul(veri: Pick<Veri, 'sonlar'>, id: string): Son | undefined {
  return veri.sonlar.find((s) => s.id === id);
}
