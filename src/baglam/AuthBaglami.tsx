/**
 * Oturum bağlamı: oturum kalıcılığını Supabase istemcisi yönetir.
 * Açılışta `getSession()` okunur ve `onAuthStateChange` ile oturum değişimleri izlenir.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react';

import {
  cikisYap as sunucuCikis,
  dogrulamaKoduGonder,
  epostaKoduDogrula,
  girisYap as sunucuGiris,
  kayitOl as sunucuKayit,
  kullaniciCikar,
  supabaseAyarliMi,
  supabaseGetir,
} from '@/api';
import type { Kullanici } from '@/api/tipler';
import { authReducer, baslangicAuth } from './authDurum';

/** `useAuth()` ile ekranlara açılan oturum bilgisi ve işlemleri. */
export interface AuthBaglam {
  kullanici: Kullanici | null;
  token: string | null;
  hazir: boolean;
  /** E-posta ya da eski hesabın kullanıcı adıyla giriş. */
  girisYap(kimlik: string, sifre: string): Promise<void>;
  /** `true` dönerse e-postaya kod gönderilmiştir, kullanıcı kod ekranına yönlendirilmelidir. */
  kayitOl(ad: string, eposta: string, sifre: string): Promise<boolean>;
  /** E-postadaki kodu doğrular ve oturumu açar. */
  kodDogrula(eposta: string, kod: string): Promise<void>;
  /** Doğrulama kodunu yeniden gönderir. */
  kodGonder(eposta: string): Promise<void>;
  cikisYap(): Promise<void>;
}

const Baglam = createContext<AuthBaglam | null>(null);

/** Oturumu tutan sağlayıcı; kök düzende tüm uygulamayı sarar. */
export function AuthSaglayici({ children }: { children: ReactNode }) {
  const [durum, gonder] = useReducer(authReducer, baslangicAuth);

  useEffect(() => {
    if (!supabaseAyarliMi()) {
      gonder({ tur: 'hazir', kullanici: null, token: null });
      return;
    }

    // Bileşen kaldırıldıktan sonra gelen yanıtların durumu değiştirmesini önler.
    let iptal = false;
    const supabase = supabaseGetir();

    // Cihazda saklı oturum varsa onunla başla.
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (iptal) return;
        const oturum = data.session;
        if (oturum?.user) {
          gonder({
            tur: 'hazir',
            kullanici: kullaniciCikar(oturum.user),
            token: oturum.access_token,
          });
        } else {
          gonder({ tur: 'hazir', kullanici: null, token: null });
        }
      })
      .catch(() => {
        if (!iptal) gonder({ tur: 'hazir', kullanici: null, token: null });
      });

    // Token yenileme, kod doğrulama ve çıkış gibi sonraki değişiklikleri izle.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_olay, oturum) => {
      if (iptal) return;
      if (oturum?.user) {
        gonder({
          tur: 'giris',
          kullanici: kullaniciCikar(oturum.user),
          token: oturum.access_token,
        });
      } else {
        gonder({ tur: 'cikis' });
      }
    });

    return () => {
      iptal = true;
      subscription.unsubscribe();
    };
  }, []);

  const girisYap = useCallback(async (kimlik: string, sifre: string) => {
    const sonuc = await sunucuGiris(kimlik, sifre);
    gonder({ tur: 'giris', kullanici: sonuc.kullanici, token: sonuc.token });
  }, []);

  const kayitOl = useCallback(async (ad: string, eposta: string, sifre: string) => {
    const sonuc = await sunucuKayit(ad, eposta, sifre);
    if (!sonuc) return true;
    gonder({ tur: 'giris', kullanici: sonuc.kullanici, token: sonuc.token });
    return false;
  }, []);

  const kodDogrula = useCallback(async (eposta: string, kod: string) => {
    const sonuc = await epostaKoduDogrula(eposta, kod);
    gonder({ tur: 'giris', kullanici: sonuc.kullanici, token: sonuc.token });
  }, []);

  const cikisYap = useCallback(async () => {
    try {
      await sunucuCikis();
    } catch {
      // Sunucuya ulaşılamasa da yerel durum temizlenir.
    }
    gonder({ tur: 'cikis' });
  }, []);

  const deger = useMemo<AuthBaglam>(
    () => ({ ...durum, girisYap, kayitOl, kodDogrula, kodGonder: dogrulamaKoduGonder, cikisYap }),
    [durum, girisYap, kayitOl, kodDogrula, cikisYap],
  );

  return <Baglam.Provider value={deger}>{children}</Baglam.Provider>;
}

/** Oturum bağlamını okuyan hook; sağlayıcı dışında kullanılırsa hata verir. */
export function useAuth(): AuthBaglam {
  const baglam = useContext(Baglam);
  if (!baglam) throw new Error('useAuth, <AuthSaglayici> dışında çağrıldı.');
  return baglam;
}
