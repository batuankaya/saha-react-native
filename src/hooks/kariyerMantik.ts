/**
 * Kariyer listesi için saf yardımcılar (filtre, iyimser favori güncellemesi, istatistik).
 * Hook'tan ayrıldı ki React'siz test edilebilsin.
 */
import type { Kariyer } from '@/api/tipler';

/** Listede tümü mü yoksa yalnız favoriler mi gösterilecek. */
export type KariyerFiltre = 'tumu' | 'favoriler';

/** Seçili filtreye göre listeyi süzer. */
export function filtrele(liste: Kariyer[], filtre: KariyerFiltre): Kariyer[] {
  return filtre === 'favoriler' ? liste.filter((k) => k.favori) : liste;
}

/** Bir kariyerin favori durumunu değiştirilmiş yeni liste döner (asıl liste değişmez). */
export function favoriDegistirListe(liste: Kariyer[], id: string, favori: boolean): Kariyer[] {
  return liste.map((k) => (k.id === id ? { ...k, favori } : k));
}

/** Profil ekranı gibi yerlerde gösterilecek özet sayılar. */
export interface KariyerIstatistik {
  toplam: number;
  enUzunYas: number;
  favori: number;
}

/** Toplam kariyer, en büyük yaş ve favori sayısını hesaplar. */
export function istatistikHesapla(liste: Kariyer[]): KariyerIstatistik {
  return {
    toplam: liste.length,
    enUzunYas: liste.reduce((en, k) => Math.max(en, k.yas), 0),
    favori: liste.filter((k) => k.favori).length,
  };
}
