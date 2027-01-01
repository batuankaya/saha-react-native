/**
 * Başarım — motor.py::basarim_kazanildi'nin çevirisi. Dart `model/basarim.dart`.
 *
 * Başarım oyunun kurallarını değiştirmez: kariyer bitince bitiş durumuna bir
 * kez bakılır. Koşul dili kartlarınkiyle aynı (`kosulSaglaniyor`).
 */

import { Durum } from './durum';
import { kosulSaglaniyor } from './kosul';
import { BOS_KOSUL, kosulAyristir, type HamKosul, type Kosul } from './tipler';

/** `basarimlar.json` içindeki ham kayıt. */
export type HamBasarim = {
  id: string;
  ad: string;
  ipucu?: string;
  kosul?: HamKosul;
  son?: string[];
  baslangic?: string[];
  yas_min?: number;
};

/** Ayrıştırılmış başarım: hangi koşullarda açılacağını tanımlar. */
export interface Basarim {
  id: string;
  ad: string;
  /** Kilitliyken de gösterilen ipucu. */
  ipucu: string;
  kosul: Kosul;
  /** Boş değilse kariyer bu sonlardan biriyle bitmiş olmalı. */
  son: string[];
  /** Boş değilse oyuncu bu başlangıç profillerinden biriyle doğmuş olmalı. */
  baslangic: string[];
  yasMin: number | null;
}

/** Ham JSON kaydını `Basarim` modeline çevirir. */
export function basarimAyristir(j: HamBasarim): Basarim {
  return {
    id: j.id,
    ad: j.ad,
    ipucu: j.ipucu ?? '',
    kosul: j.kosul ? kosulAyristir(j.kosul) : BOS_KOSUL,
    son: [...(j.son ?? [])],
    baslangic: [...(j.baslangic ?? [])],
    yasMin: j.yas_min ?? null,
  };
}

/** Tüm alanlar VE ile birleşir. */
export function basarimKazanildi(b: Basarim, d: Durum, bitis: string | null): boolean {
  if (b.son.length > 0 && (bitis === null || !b.son.includes(bitis))) return false;
  if (b.baslangic.length > 0 && !b.baslangic.includes(d.baslangic)) return false;
  if (b.yasMin !== null && d.yas < b.yasMin) return false;
  return kosulSaglaniyor(b.kosul, d);
}

/** Bitmiş bir kariyerin açtığı başarımlardan **daha önce açılmamış** olanlar. */
export function yeniKazanilanlar(
  basarimlar: readonly Basarim[],
  acilan: ReadonlySet<string>,
  d: Durum,
  bitis: string | null,
): Basarim[] {
  return basarimlar.filter((b) => !acilan.has(b.id) && basarimKazanildi(b, d, bitis));
}

/** `kazanilanBasarimlar` için gereken en az şey: bir `Oyun` bu şekle uyar. */
export interface BitmisOyun {
  d: Durum;
  bitis: string | null;
}

/**
 * Bitmiş (ya da şu anki) kariyerin koşullarını sağlayan TÜM başarımlar.
 * Daha önce açılmışları ayıklamak için `yeniKazanilanlar`'ı kullan.
 */
export function kazanilanBasarimlar(
  veri: { basarimlar: readonly Basarim[] },
  oyun: BitmisOyun,
): Basarim[] {
  return veri.basarimlar.filter((b) => basarimKazanildi(b, oyun.d, oyun.bitis));
}
