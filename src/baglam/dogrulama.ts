/**
 * Form doğrulama kuralları (saf fonksiyonlar, sunucu kurallarıyla aynı). Ekranlar bunları çağırır;
 * dönen değer metin anahtarı ya da null (hata yok).
 */
/** Metin tablosundaki hata anahtarları; ekran `m[anahtar]` ile çevirisini gösterir. */
export type DogrulamaHatasi =
  | 'hataKullaniciAdiBos'
  | 'hataKullaniciAdiUzunluk'
  | 'hataKullaniciAdiKarakter'
  | 'hataEpostaBos'
  | 'hataEpostaGecersiz'
  | 'hataKodGecersiz'
  | 'hataSifreKisa'
  | 'hataSifreEslesmiyor'
  | 'oyuncuAdiHata';

/** Kullanıcı adı: 3-20 karakter, Türkçe harf, rakam ve `_`. */
export function kullaniciAdiHatasi(ad: string): DogrulamaHatasi | null {
  const t = ad.trim();
  if (t.length === 0) return 'hataKullaniciAdiBos';
  if (t.length < 3 || t.length > 20) return 'hataKullaniciAdiUzunluk';
  if (!/^[A-Za-z0-9_çÇğĞıİöÖşŞüÜ]+$/.test(t)) return 'hataKullaniciAdiKarakter';
  return null;
}

/** Kayıt e-postası. `@saha.app` eski hesapların iç adresi olduğu için yeni kayıtta kabul edilmez. */
export function epostaHatasi(eposta: string): DogrulamaHatasi | null {
  const t = eposta.trim();
  if (t.length === 0) return 'hataEpostaBos';
  if (t.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t)) return 'hataEpostaGecersiz';
  return t.toLowerCase().endsWith('@saha.app') ? 'hataEpostaGecersiz' : null;
}

/** Giriş alanı: e-posta ya da (eski hesaplar için) kullanıcı adı kabul eder. */
export function girisKimligiHatasi(kimlik: string): DogrulamaHatasi | null {
  if (kimlik.trim().length === 0) return 'hataEpostaBos';
  return kimlik.includes('@') ? epostaHatasi(kimlik) : kullaniciAdiHatasi(kimlik);
}

/** E-posta kodu: Supabase ayarına göre 6-10 rakam. */
export function kodHatasi(kod: string): DogrulamaHatasi | null {
  return /^\d{6,10}$/.test(kod.trim()) ? null : 'hataKodGecersiz';
}

/** Şifre en az 8 karakter olmalı. */
export function sifreHatasi(sifre: string): DogrulamaHatasi | null {
  return sifre.length < 8 ? 'hataSifreKisa' : null;
}

/** Kayıtta iki şifre alanı aynı olmalı. */
export function sifreTekrarHatasi(sifre: string, tekrar: string): DogrulamaHatasi | null {
  return sifre === tekrar ? null : 'hataSifreEslesmiyor';
}

/** Kariyerdeki futbolcunun adı: 1-24 karakter. */
export function oyuncuAdiHatasi(ad: string): DogrulamaHatasi | null {
  const t = ad.trim();
  return t.length < 1 || t.length > 24 ? 'oyuncuAdiHata' : null;
}
