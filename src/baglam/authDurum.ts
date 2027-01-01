/**
 * Oturum durumunun reducer'ı (saf mantık, React'siz test edilir). `hazir` açılıştaki token
 * doğrulaması bitince true olur; kök yönlendirme bunu bekler.
 */
import type { Kullanici } from '@/api/tipler';

/** Bağlamda tutulan oturum durumu. */
export interface AuthDurum {
  kullanici: Kullanici | null;
  token: string | null;
  hazir: boolean;
}

/** Durumu değiştirebilen olaylar: açılış kontrolü bitti, giriş yapıldı, çıkış yapıldı. */
export type AuthEylem =
  | { tur: 'hazir'; kullanici: Kullanici | null; token: string | null }
  | { tur: 'giris'; kullanici: Kullanici; token: string }
  | { tur: 'cikis' };

/** Uygulama açılırken, saklı oturum henüz okunmadan önceki durum. */
export const baslangicAuth: AuthDurum = { kullanici: null, token: null, hazir: false };

/** Olaya göre yeni oturum durumunu üretir; mevcut nesneyi değiştirmez. */
export function authReducer(durum: AuthDurum, eylem: AuthEylem): AuthDurum {
  switch (eylem.tur) {
    case 'hazir':
      return { kullanici: eylem.kullanici, token: eylem.token, hazir: true };
    case 'giris':
      return { kullanici: eylem.kullanici, token: eylem.token, hazir: true };
    case 'cikis':
      return { kullanici: null, token: null, hazir: true };
    default:
      return durum;
  }
}
