/**
 * Sunucudaki kariyer listesi: yükleme/hata durumu, yenile, sil, favori değiştir (iyimser, hata olursa
 * geri alınır) ve filtre. 401 gelirse oturumu kapatır, kök yönlendirme girişe atar.
 */
import { useCallback, useMemo, useRef, useState } from 'react';

import { useFocusEffect } from 'expo-router';
import { kariyerGuncelle, kariyerSil, kariyerleriGetir } from '@/api';
import type { Kariyer } from '@/api/tipler';
import { useKariyerYukle } from '@/hooks/useKariyerYukle';
import { favoriDegistirListe, filtrele, istatistikHesapla, type KariyerFiltre } from './kariyerMantik';

/** Kariyerler ekranının listesi, filtresi ve eylemleri. */
export function useKariyerler() {
  const [liste, listeKoy] = useState<Kariyer[]>([]);
  const [filtre, filtreKoy] = useState<KariyerFiltre>('tumu');

  const { token, hata, hataKoy, hataIsle, yukleniyor, yenileniyor, yenile } =
    useKariyerYukle(kariyerleriGetir, listeKoy);

  // İlk odaklanmada veri zaten yükleniyor; sonraki dönüşlerde liste yenilenir.
  const ilkOdak = useRef(true);
  useFocusEffect(useCallback(() => {
    if (!ilkOdak.current) yenile();
    ilkOdak.current = false;
  }, [yenile]));

  // Sunucudan siler, başarılıysa listeden çıkarır.
  const sil = useCallback(
    async (id: string) => {
      if (!token) return;
      try {
        await kariyerSil(id);
        listeKoy((l) => l.filter((k) => k.id !== id));
      } catch (e) {
        hataKoy(hataIsle(e));
      }
    },
    [token, hataIsle, hataKoy],
  );

  // Arayüz hemen güncellenir (iyimser); sunucu reddederse geri alınır.
  const favoriDegistir = useCallback(
    async (id: string, favori: boolean) => {
      if (!token) return;
      listeKoy((l) => favoriDegistirListe(l, id, favori));
      try {
        await kariyerGuncelle(id, { favori });
      } catch (e) {
        listeKoy((l) => favoriDegistirListe(l, id, !favori));
        hataKoy(hataIsle(e));
      }
    },
    [token, hataIsle, hataKoy],
  );

  // Filtrelenmiş liste ve özet sayılar.
  const gorunen = useMemo(() => filtrele(liste, filtre), [liste, filtre]);
  const istatistik = useMemo(() => istatistikHesapla(liste), [liste]);

  return {
    gorunen,
    istatistik,
    yukleniyor,
    yenileniyor,
    hata,
    filtre,
    filtreDegistir: filtreKoy,
    yenile,
    sil,
    favoriDegistir,
  };
}
