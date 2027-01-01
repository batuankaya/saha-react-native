/**
 * Başlangıç profili ve köken — motor.py::baslangic_sec / koken_sec'in çevirisi.
 *
 * Çekiliş `rng`'den DEĞİL, tohumdan crc32 ile yapılır: aynı tohum her dilde ve
 * her platformda aynı çocuğu vermek zorunda (Dart `model/baslangic.dart`).
 */

import {
  BARLAR,
  BASLANGIC_BAR,
  CIFT_UCLU,
  VARSAYILAN_PROFIL,
  type BarAdi,
} from './durum';
import { crc32Metin } from './rastgele';
import { UYARI_ESIGI } from './sakatlik';

/** `baslangic.json` içindeki ham profil. */
export type HamProfil = {
  id: string;
  ad?: string;
  agirlik: number;
  araliklar?: Record<string, number[]>;
};

/** `baslangic.json` içindeki ham köken. */
export type HamKoken = {
  id: string;
  ad?: string;
  agirlik: number;
  bolgeler?: string[];
  flag_ver?: string[];
  bar_farki?: Record<string, number>;
};

/** Oyuncunun doğarken alabileceği profil ve çekilme ağırlığı. */
export interface BaslangicProfili {
  id: string;
  ad: string;
  agirlik: number;
  /** bar -> [alt, üst], iki uç da dahil. */
  araliklar: Record<string, number[]>;
}

/** Doğulan ülke / kıta — `baslangic.json`'daki `kokenler` (sema.md Bölüm 2b). */
export interface Koken {
  id: string;
  ad: string;
  agirlik: number;
  bolgeler: string[];
  flagVer: string[];
  /** bar -> sapma; profilin barlarına eklenip kırpılır. */
  barFarki: Record<string, number>;
}

/** Seçilen profil ve dört barın başlangıç değeri. */
export interface Baslangic {
  profil: string;
  barlar: Record<string, number>;
}

/** Ham profili `BaslangicProfili` modeline çevirir. */
export function profilAyristir(j: HamProfil): BaslangicProfili {
  const araliklar: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(j.araliklar ?? {})) araliklar[k] = v.map(Math.trunc);
  return { id: j.id, ad: j.ad ?? '', agirlik: Math.trunc(j.agirlik), araliklar };
}

/** Ham kökeni `Koken` modeline çevirir. */
export function kokenAyristir(j: HamKoken): Koken {
  const barFarki: Record<string, number> = {};
  for (const [k, v] of Object.entries(j.bar_farki ?? {})) barFarki[k] = Math.trunc(v);
  return {
    id: j.id,
    ad: j.ad ?? '',
    agirlik: Math.trunc(j.agirlik),
    bolgeler: [...(j.bolgeler ?? [])],
    flagVer: [...(j.flag_ver ?? [])],
    barFarki,
  };
}

// Tohum ve anahtardan kararlı bir sayı üretir; aynı girdi her zaman aynı sonucu verir.
function karma(tohum: number, anahtar: string): number {
  return crc32Metin(`${tohum}:${anahtar}`);
}

/**
 * Tohumdan başlangıç profilini ve dört barın değerini üretir.
 * Profil listesi boşsa herkes 50'den başlar (eski davranış).
 */
export function baslangicSec(tohum: number, profiller: readonly BaslangicProfili[]): Baslangic {
  if (profiller.length === 0) {
    const barlar: Record<string, number> = {};
    for (const b of BARLAR) barlar[b] = BASLANGIC_BAR;
    return { profil: VARSAYILAN_PROFIL, barlar };
  }
  // Ağırlıklı seçim: karma değeri toplam ağırlığa göre bir profile denk gelir.
  const toplam = profiller.reduce((a, p) => a + p.agirlik, 0);
  let n = karma(tohum, 'profil') % toplam;
  let secilen = profiller[profiller.length - 1];
  for (const p of profiller) {
    n -= p.agirlik;
    if (n < 0) {
      secilen = p;
      break;
    }
  }
  // Her bar için profilin aralığından bir değer seç.
  const degerler: Record<string, number> = {};
  for (const b of BARLAR) {
    const aralik = secilen.araliklar[b];
    if (!aralik) {
      degerler[b] = BASLANGIC_BAR;
      continue;
    }
    const [alt, ust] = aralik;
    degerler[b] = alt + (karma(tohum, `bar:${b}`) % (ust - alt + 1));
  }
  return { profil: secilen.id, barlar: degerler };
}

/**
 * Profil çekilişiyle aynı yöntem, FARKLI tuz ("koken"); profilin çekilişine
 * dokunmaz. Liste boşsa null.
 */
export function kokenSec(tohum: number, kokenler: readonly Koken[]): Koken | null {
  if (kokenler.length === 0) return null;
  const toplam = kokenler.reduce((a, k) => a + k.agirlik, 0);
  let n = karma(tohum, 'koken') % toplam;
  for (const k of kokenler) {
    n -= k.agirlik;
    if (n < 0) return k;
  }
  return kokenler[kokenler.length - 1];
}

/**
 * Sapmayı ekler, kırpar. Hiçbir bar UYARI_ESIGI'nin altından başlayamaz;
 * itibar/para üst uçtan da öldürdüğü için `100 - UYARI_ESIGI`'nin altında kalır.
 */
export function barFarkiUygula(
  bar: Record<string, number>,
  fark: Record<string, number>,
): Record<string, number> {
  const sonuc: Record<string, number> = { ...bar };
  for (const [k, v] of Object.entries(fark)) sonuc[k] = sonuc[k] + v;
  for (const b of BARLAR) {
    const ust = (CIFT_UCLU as readonly BarAdi[]).includes(b) ? 100 - UYARI_ESIGI - 1 : 100;
    sonuc[b] = Math.max(UYARI_ESIGI + 1, Math.min(ust, sonuc[b]));
  }
  return sonuc;
}
