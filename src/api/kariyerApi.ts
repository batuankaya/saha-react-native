// Supabase PostgREST ve RPC tabanlı kariyer CRUD + liderlik fonksiyonları.

import type { OyunKaniti } from '../motor/dogrula';
import { ApiHatasi, hataBilgisi } from './apiIstemci';
import {
  guncellemedenSatira,
  satirdanKariyere,
  satirdanLiderlige,
  type KariyerSatiri,
  type LiderlikDbSatiri,
} from './esleme';
import { supabaseGetir } from './supabase';
import type {
  Kariyer,
  KariyerGuncelleme,
  LiderlikSatiri,
} from './tipler';

// Supabase / PostgREST hatalarını Türkçe mesajlı ApiHatasi'na çevirir.
function postgrestHatasiniCevir(hata: unknown): ApiHatasi {
  if (hata instanceof ApiHatasi) {
    return hata;
  }

  const { mesaj, kucuk, kod, durum, agHatasi } = hataBilgisi(hata);
  if (agHatasi) {
    return new ApiHatasi('Sunucuya ulaşılamadı', 0);
  }

  if (kod === 'PGRST116' || kod === '22P02') {
    return new ApiHatasi('Kariyer bulunamadı', 404);
  }

  if (
    durum === 401 ||
    kod === 'PGRST301' ||
    kod === '42501' ||
    kucuk.includes('jwt')
  ) {
    return new ApiHatasi('Oturum süresi doldu', 401);
  }

  if (kod === '23514' || kod === '23502') {
    return new ApiHatasi('Geçersiz veri', 400);
  }

  // supabase/sema.sql'deki kota tetikleyicisi: mesaj zaten Türkçe ve kullanıcıya yönelik.
  if (kod === 'P0001') {
    return new ApiHatasi(mesaj || 'Çok sık kayıt, biraz bekleyin', 429);
  }

  return new ApiHatasi(mesaj || 'Sunucu isteği reddetti', durum || 500);
}

// Ortak sorgu sarmalayıcısı: hata dönerse ya da fırlatılırsa çevrilmiş halini fırlatır.
async function sorgula<T>(islem: () => PromiseLike<{ data: T; error: unknown }>): Promise<T> {
  try {
    const { data, error } = await islem();
    if (error) throw error;
    return data;
  } catch (hata) {
    throw postgrestHatasiniCevir(hata);
  }
}

// Satır yoksa "bulunamadı" hatası verir.
function kariyerOku(satir: KariyerSatiri | null): Kariyer {
  if (!satir) throw new ApiHatasi('Kariyer bulunamadı', 404);
  return satirdanKariyere(satir);
}

/** Kullanıcının kariyerlerini yeniden eskiye getirir; istenirse yalnız favoriler. */
export async function kariyerleriGetir(secenek?: { favori?: boolean }): Promise<Kariyer[]> {
  const satirlar = await sorgula<KariyerSatiri[] | null>(() => {
    const sorgu = supabaseGetir().from('kariyerler').select('*').order('olusturma', { ascending: false });
    return secenek?.favori ? sorgu.eq('favori', true) : sorgu;
  });
  return (satirlar ?? []).map(satirdanKariyere);
}

/** Tek bir kariyeri id ile getirir. */
export async function kariyerGetir(id: string): Promise<Kariyer> {
  const satir = await sorgula(() =>
    supabaseGetir().from('kariyerler').select('*').eq('id', id).maybeSingle(),
  );
  return kariyerOku(satir);
}

/** Oyun kanıtını `kariyer-kaydet` fonksiyonuna gönderir; kaydı sunucu oluşturur. */
export async function kariyerOlustur(body: OyunKaniti): Promise<void> {
  await sorgula(() => supabaseGetir().functions.invoke('kariyer-kaydet', { body }));
}

/** Kariyerin ad, not ya da favori alanlarını günceller ve güncel halini döner. */
export async function kariyerGuncelle(id: string, degisiklik: KariyerGuncelleme): Promise<Kariyer> {
  const satir = await sorgula(() =>
    supabaseGetir().from('kariyerler').update(guncellemedenSatira(degisiklik))
      .eq('id', id).select('*').maybeSingle(),
  );
  return kariyerOku(satir);
}

/** Kariyeri siler; hiçbir satır silinmediyse 404 hatası verir. */
export async function kariyerSil(id: string): Promise<void> {
  const silinen = await sorgula(() =>
    supabaseGetir().from('kariyerler').delete().eq('id', id).select('id'),
  );
  if (!silinen?.length) throw new ApiHatasi('Kariyer bulunamadı', 404);
}

/** En uzun süren kariyerlerin liderlik listesini getirir. */
export async function liderlikGetir(): Promise<LiderlikSatiri[]> {
  const satirlar = await sorgula<LiderlikDbSatiri[] | null>(() => supabaseGetir().rpc('liderlik'));
  return (satirlar ?? []).map(satirdanLiderlige);
}
