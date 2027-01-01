/**
 * Ayar bağlamı: dil, titreşim, müzik. `saha:ayarlar`'da kalıcı; değişince Titresim/Muzik kapıları
 * güncellenir. `useMetin()` geçerli dilin metin tablosunu verir.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { Anahtar } from '@/ayar/anahtarlar';
import { Muzik } from '@/ayar/muzik';
import { Titresim } from '@/ayar/titresim';
import { metin, type Dil } from '@/metinler/uygulama';
import { ayarlariCoz, varsayilanAyarlar, type Ayarlar } from './ayarDurum';

export interface AyarBaglam extends Ayarlar {
  hazir: boolean;
  dilDegistir(d: Dil): void;
  titresimDegistir(a: boolean): void;
  muzikDegistir(a: boolean): void;
}

const Baglam = createContext<AyarBaglam | null>(null);

export function AyarSaglayici({ children }: { children: ReactNode }) {
  const [ayarlar, ayarlariKoy] = useState<Ayarlar>(varsayilanAyarlar);
  const [hazir, hazirKoy] = useState(false);

  // Güncel ayarlar ref'te tutulur ki kayıt state güncelleyicisinin içinde (saf olmayan yerde) yapılmasın.
  const guncel = useRef(ayarlar);

  useEffect(() => {
    let iptal = false;
    AsyncStorage.getItem(Anahtar.ayarlar)
      .catch(() => null)
      .then((ham) => {
        if (iptal) return;
        const a = ayarlariCoz(ham);
        Titresim.ayarla(a.titresim);
        Muzik.ayarla(a.muzik);
        guncel.current = a;
        ayarlariKoy(a);
        hazirKoy(true);
      });
    return () => {
      iptal = true;
    };
  }, []);

  const guncelle = useCallback((parca: Partial<Ayarlar>) => {
    const yeni = { ...guncel.current, ...parca };
    guncel.current = yeni;
    ayarlariKoy(yeni);
    AsyncStorage.setItem(Anahtar.ayarlar, JSON.stringify(yeni)).catch(() => undefined);
  }, []);

  const dilDegistir = useCallback((dil: Dil) => guncelle({ dil }), [guncelle]);
  const titresimDegistir = useCallback(
    (titresim: boolean) => {
      Titresim.ayarla(titresim);
      guncelle({ titresim });
    },
    [guncelle],
  );
  const muzikDegistir = useCallback(
    (muzik: boolean) => {
      Muzik.ayarla(muzik);
      guncelle({ muzik });
    },
    [guncelle],
  );

  const deger = useMemo<AyarBaglam>(
    () => ({ ...ayarlar, hazir, dilDegistir, titresimDegistir, muzikDegistir }),
    [ayarlar, hazir, dilDegistir, titresimDegistir, muzikDegistir],
  );

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

export function useAyarlar(): AyarBaglam {
  const baglam = useContext(Baglam);
  if (!baglam) throw new Error('useAyarlar, <AyarSaglayici> dışında çağrıldı.');
  return baglam;
}

/** Geçerli dilin kabuk metinleri. */
export function useMetin() {
  return metin(useAyarlar().dil);
}
