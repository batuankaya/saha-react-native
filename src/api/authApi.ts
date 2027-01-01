// Supabase Auth tabanlı kimlik doğrulama fonksiyonları ve Türkçe hata çevirisi.

import type { Session, User } from '@supabase/supabase-js';

import { ApiHatasi, hataBilgisi } from './apiIstemci';
import { supabaseGetir } from './supabase';
import type { Kullanici, OturumYaniti } from './tipler';

/** Şifre doğru ama e-posta henüz onaylanmamışsa dönen `ApiHatasi.durum` değeri. */
export const EPOSTA_DOGRULANMADI = 403;

/** Türkçe harflerin ASCII karşılıkları (eski hesapların iç e-postasını üretmek için). */
const TR_ASCII_HARITA: Record<string, string> = {
  ç: 'c',
  Ç: 'c',
  ğ: 'g',
  Ğ: 'g',
  ı: 'i',
  I: 'i',
  İ: 'i',
  ö: 'o',
  Ö: 'o',
  ş: 's',
  Ş: 's',
  ü: 'u',
  Ü: 'u',
};

/** E-posta doğrulamasından önce açılmış hesapların iç adresini (`<ascii_kucuk_harf>@saha.app`) üretir. */
export function kullaniciAdiEpostaya(ad: string): string {
  const temiz = ad.trim();
  const ascii = temiz
    .replace(/[çÇğĞıIİöÖşŞüÜ]/g, (karakter) => TR_ASCII_HARITA[karakter] ?? karakter)
    .toLowerCase();
  return `${ascii}@saha.app`;
}

/** E-postayı Supabase'in sakladığı biçime (boşluksuz, küçük harf) getirir. */
export function epostaDuzelt(eposta: string): string {
  return eposta.trim().toLowerCase();
}

/** Giriş alanındaki değer `@` içeriyorsa e-posta, içermiyorsa eski hesabın kullanıcı adı sayılır. */
export function kimlikEpostaya(kimlik: string): string {
  return kimlik.includes('@') ? epostaDuzelt(kimlik) : kullaniciAdiEpostaya(kimlik);
}

/** Supabase oturumunu uygulamanın kullandığı sade yanıta çevirir. */
function oturumYaniti(oturum: Session, user: User): OturumYaniti {
  return { token: oturum.access_token, kullanici: kullaniciCikar(user) };
}

/** Supabase User nesnesinden uygulama içi `Kullanici` bilgisini çıkarır. */
export function kullaniciCikar(user: Pick<User, 'id' | 'email' | 'user_metadata'>): Kullanici {
  const metaAd =
    typeof user.user_metadata?.kullanici_adi === 'string'
      ? user.user_metadata.kullanici_adi.trim()
      : '';
  const epostaOnEk = user.email?.split('@')[0] ?? '';
  return {
    id: user.id,
    kullaniciAdi: metaAd || epostaOnEk,
  };
}

/** Supabase Auth veya ağ hatalarını Türkçe `ApiHatasi`'na çevirir. */
export function authHatasiniCevir(hata: unknown): ApiHatasi {
  if (hata instanceof ApiHatasi) {
    return hata;
  }

  const { mesaj, kucuk, kod: hamKod, durum, ad, agHatasi } = hataBilgisi(hata);
  const kod = hamKod.toLowerCase();

  if (ad === 'AuthRetryableFetchError' || agHatasi || (!durum && !kod && !mesaj)) {
    return new ApiHatasi('Sunucuya ulaşılamadı', 0);
  }

  if (
    kod === 'invalid_credentials' ||
    kucuk.includes('invalid login credentials') ||
    kucuk.includes('invalid_credentials')
  ) {
    return new ApiHatasi('E-posta veya şifre hatalı', 401);
  }

  if (
    kod === 'email_not_confirmed' ||
    kucuk.includes('email not confirmed')
  ) {
    return new ApiHatasi('E-posta adresin henüz doğrulanmadı', EPOSTA_DOGRULANMADI);
  }

  if (kod === 'otp_expired' || kucuk.includes('token has expired or is invalid')) {
    return new ApiHatasi('Kod hatalı veya süresi dolmuş', 400);
  }

  if (kod === 'email_address_invalid') {
    return new ApiHatasi('Bu e-posta adresi kullanılamıyor', 400);
  }

  // Özel SMTP kurulmadıysa Supabase yalnız proje üyelerinin adresine e-posta gönderir.
  if (kod === 'email_address_not_authorized') {
    return new ApiHatasi('Bu adrese doğrulama e-postası gönderilemiyor', 400);
  }

  if (kucuk.includes('error sending confirmation')) {
    return new ApiHatasi('Doğrulama e-postası gönderilemedi, lütfen tekrar dene', 500);
  }

  if (
    kod === 'user_already_exists' ||
    kod === 'email_exists' ||
    kucuk.includes('user already registered') ||
    kucuk.includes('already been registered')
  ) {
    return new ApiHatasi('Bu e-posta zaten kayıtlı', 409);
  }

  // Profil tetikleyicisi alınmış kullanıcı adını reddedince Auth genel bir veritabanı hatası döner.
  if (
    kucuk.includes('duplicate key') ||
    kucuk.includes('23505') ||
    kucuk.includes('database error saving new user')
  ) {
    return new ApiHatasi('Bu kullanıcı adı zaten alınmış', 409);
  }

  if (
    kod === 'weak_password' ||
    kucuk.includes('password should be at least')
  ) {
    return new ApiHatasi('Şifre en az 8 karakter olmalı', 400);
  }

  if (
    durum === 429 ||
    kod === 'over_request_rate_limit' ||
    kucuk.includes('rate limit')
  ) {
    return new ApiHatasi('Çok fazla deneme yapıldı, lütfen biraz bekleyin', 429);
  }

  if (durum === 401 || kucuk.includes('jwt') || kucuk.includes('session')) {
    return new ApiHatasi('Oturum süresi doldu', 401);
  }

  return new ApiHatasi(mesaj || 'İşlem tamamlanamadı', durum || 500);
}

/**
 * Yeni hesap açar. Supabase'de "Confirm email" açıkken oturum dönmez, adrese kod gönderilir;
 * bu durumda `null` döner ve ekran kod adımına geçer. Ayar kapalıysa doğrudan oturum döner.
 */
export async function kayitOl(ad: string, eposta: string, sifre: string): Promise<OturumYaniti | null> {
  try {
    const { data, error } = await supabaseGetir().auth.signUp({
      email: epostaDuzelt(eposta),
      password: sifre,
      options: {
        // Veritabanındaki tetikleyici profil satırını bu addan oluşturur.
        data: { kullanici_adi: ad.trim() },
      },
    });
    if (error) throw error;
    // Adres zaten doğrulanmış bir hesaba aitse Supabase hata vermez, `identities` listesini boş döner.
    if (data.user?.identities?.length === 0) {
      throw new ApiHatasi('Bu e-posta zaten kayıtlı', 409);
    }
    return data.session && data.user ? oturumYaniti(data.session, data.user) : null;
  } catch (hata) {
    throw authHatasiniCevir(hata);
  }
}

/** E-posta (ya da eski hesaplarda kullanıcı adı) ve şifreyle oturum açar. */
export async function girisYap(kimlik: string, sifre: string): Promise<OturumYaniti> {
  try {
    const { data, error } = await supabaseGetir().auth.signInWithPassword({
      email: kimlikEpostaya(kimlik),
      password: sifre,
    });
    if (error) throw error;
    if (!data.session || !data.user) {
      throw new ApiHatasi('E-posta veya şifre hatalı', 401);
    }
    return oturumYaniti(data.session, data.user);
  } catch (hata) {
    throw authHatasiniCevir(hata);
  }
}

/** E-postayla gelen kodu doğrular; kod doğruysa adres onaylanır ve oturum açılır. */
export async function epostaKoduDogrula(eposta: string, kod: string): Promise<OturumYaniti> {
  try {
    const { data, error } = await supabaseGetir().auth.verifyOtp({
      email: epostaDuzelt(eposta),
      token: kod.trim(),
      type: 'email',
    });
    if (error) throw error;
    if (!data.session || !data.user) {
      throw new ApiHatasi('Kod hatalı veya süresi dolmuş', 400);
    }
    return oturumYaniti(data.session, data.user);
  } catch (hata) {
    throw authHatasiniCevir(hata);
  }
}

/** Doğrulanmamış hesabın adresine yeni bir kayıt kodu gönderir. */
export async function dogrulamaKoduGonder(eposta: string): Promise<void> {
  try {
    const { error } = await supabaseGetir().auth.resend({ type: 'signup', email: epostaDuzelt(eposta) });
    if (error) throw error;
  } catch (hata) {
    throw authHatasiniCevir(hata);
  }
}

/** Geçerli oturumun kullanıcısını sunucudan doğrulayarak getirir. */
export async function ben(): Promise<{ kullanici: Kullanici }> {
  try {
    const { data, error } = await supabaseGetir().auth.getUser();
    if (error) throw error;
    if (!data.user) {
      throw new ApiHatasi('Oturum bulunamadı', 401);
    }
    return { kullanici: kullaniciCikar(data.user) };
  } catch (hata) {
    throw authHatasiniCevir(hata);
  }
}

/** Yalnız bu cihazdaki oturumu kapatır; diğer cihazlar etkilenmez. */
export async function cikisYap(): Promise<void> {
  try {
    const { error } = await supabaseGetir().auth.signOut({ scope: 'local' });
    if (error) throw error;
  } catch (hata) {
    throw authHatasiniCevir(hata);
  }
}
