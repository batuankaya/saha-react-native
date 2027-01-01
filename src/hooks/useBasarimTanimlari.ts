/**
 * Başarım tanımları (id, ad, ipucu) geçerli dilde. Kaynak `assets/veri/basarimlar.json` + İngilizce
 * çeviri `ceviri/en/diger.json`; yalnız menü metinleri lazım olduğu için motoru yüklemez.
 */
import { useMemo } from 'react';

import type { Dil } from '@/metinler/uygulama';
import basarimlarJson from '../../assets/veri/basarimlar.json';
import digerEn from '../../assets/veri/ceviri/en/diger.json';

/** Menü ekranlarında gösterilen başarım bilgisi. */
export interface BasarimTanimi {
  id: string;
  ad: string;
  ipucu: string;
}

/** JSON dosyasındaki ham başarım. */
interface HamBasarim {
  id: string;
  ad: string;
  ipucu: string;
}

// İngilizce ad ve ipuçları, başarım id'sine göre.
const ceviriEn = digerEn.basarimlar as Record<string, { ad?: string; ipucu?: string }>;

/** Başarım listesini istenen dilde verir; çeviri yoksa Türkçe kalır. */
export function basarimTanimlari(dil: Dil): BasarimTanimi[] {
  return (basarimlarJson as HamBasarim[]).map((b) => ({
    id: b.id,
    ad: dil === 'en' ? (ceviriEn[b.id]?.ad ?? b.ad) : b.ad,
    ipucu: dil === 'en' ? (ceviriEn[b.id]?.ipucu ?? b.ipucu) : b.ipucu,
  }));
}

/** Aynı listeyi dil değişmedikçe yeniden hesaplamadan veren hook. */
export function useBasarimTanimlari(dil: Dil): BasarimTanimi[] {
  return useMemo(() => basarimTanimlari(dil), [dil]);
}
