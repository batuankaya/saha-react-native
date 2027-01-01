// Supabase istemcisi: ortam değişkeni doğrulaması, platforma özel oturum deposu ve AppState oto-yenileme.

import 'react-native-url-polyfill/auto';
import { oturumDeposu } from './oturumDeposu';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

import { ApiHatasi } from './apiIstemci';

/** Uygulama boyunca paylaşılan tek istemci; ilk kullanımda oluşturulur. */
let istemci: SupabaseClient | null = null;
let appStateDinleyiciTakili = false;

/** `.env` içindeki proje adresini ve herkese açık anahtarı okur. */
function ortamDegiskenleri(): { url: string; anonKey: string } {
  return {
    url: process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '',
    anonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? '',
  };
}

/** İki ortam değişkeni de doluysa true; giriş ekranı uyarıyı buna göre gösterir. */
export function supabaseAyarliMi(): boolean {
  const { url, anonKey } = ortamDegiskenleri();
  return url.length > 0 && anonKey.length > 0;
}

/** Tekil Supabase istemcisini döndürür, yoksa oluşturur. Ayar eksikse `ApiHatasi` fırlatır. */
export function supabaseGetir(): SupabaseClient {
  if (istemci) {
    return istemci;
  }

  const { url, anonKey } = ortamDegiskenleri();
  if (!url || !anonKey) {
    throw new ApiHatasi(
      'Supabase ayarlı değil. .env dosyasında EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY tanımlanmalıdır.',
      0,
    );
  }

  // Web çıktısı sunucuda üretilirken `window` yoktur; o sırada oturum saklanmaz.
  const tarayiciDisiWeb = Platform.OS === 'web' && typeof window === 'undefined';

  istemci = createClient(url, anonKey, {
    auth: {
      storage: oturumDeposu,
      autoRefreshToken: true,
      persistSession: !tarayiciDisiWeb,
      detectSessionInUrl: false,
    },
  });

  // Mobilde uygulama arka plandayken token yenilemeyi durdur, öne gelince sürdür.
  if (Platform.OS !== 'web' && !appStateDinleyiciTakili && typeof AppState?.addEventListener === 'function') {
    appStateDinleyiciTakili = true;
    AppState.addEventListener('change', (durum) => {
      if (!istemci) return;
      if (durum === 'active') {
        void istemci.auth.startAutoRefresh();
      } else {
        void istemci.auth.stopAutoRefresh();
      }
    });
  }

  return istemci;
}

/** Testlerde tekil istemciyi sıfırlamak için yardımcı. */
export function _supabaseSifirla(): void {
  istemci = null;
  appStateDinleyiciTakili = false;
}
