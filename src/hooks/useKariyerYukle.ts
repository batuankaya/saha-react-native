/**
 * Sunucudan kariyer verisi çeken ortak hook (liste ve detay ekranları): yükleme, yenileme,
 * hata durumu ve oturum süresi dolunca çıkış.
 */
import { useCallback, useEffect, useState } from 'react';
import { ApiHatasi } from '@/api';
import { useAuth } from '@/baglam/AuthBaglami';

/** `getir` veriyi çeker, `uygula` gelen veriyi ekranın durumuna yazar. */
export function useKariyerYukle<T>(getir: () => Promise<T>, uygula: (veri: T) => void) {
  const { token, cikisYap } = useAuth();
  // hata: ekranda gösterilecek mesaj; istek: yenileme sayacı; son: en son tamamlanan sorgunun kimliği.
  const [hata, hataKoy] = useState<string | null>(null);
  const [istek, istekKoy] = useState(0);
  const [son, tamamla] = useState<{ token: string; getir: typeof getir; istek: number }>();
  const yenile = useCallback(() => istekKoy(n => n + 1), []);
  // Hatayı mesaja çevirir; 401 ise oturumu kapatır.
  const hataIsle = useCallback((e: unknown) => {
    if (e instanceof ApiHatasi && e.durum === 401) void cikisYap();
    return e instanceof Error ? e.message : String(e);
  }, [cikisYap]);

  // Oturum, sorgu fonksiyonu ya da yenileme sayacı değişince veriyi yeniden çeker.
  useEffect(() => {
    if (!token) return;
    const sorgu = { token, getir, istek };
    // Ekran kapanır ya da yeni sorgu başlarsa eski yanıt yok sayılır.
    let iptal = false;
    async function yukle() {
      try {
        const veri = await getir();
        if (iptal) return;
        uygula(veri);
        hataKoy(null);
      } catch (e) {
        if (!iptal) hataKoy(hataIsle(e));
      } finally {
        if (!iptal) tamamla(sorgu);
      }
    }
    void yukle();
    return () => { iptal = true; };
  }, [token, getir, uygula, hataIsle, istek]);

  // yukleniyor: ilk yükleme; yenileniyor: aynı veri için tekrar istek sürüyor.
  const yukleniyor = !!token && (son?.token !== token || son.getir !== getir);
  return {
    token, hata, hataKoy, hataIsle, yenile,
    yukleniyor,
    yenileniyor: !!token && !yukleniyor && son?.istek !== istek,
  };
}
