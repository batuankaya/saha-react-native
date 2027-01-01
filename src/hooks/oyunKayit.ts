/**
 * Devam eden kariyerin AsyncStorage biçimi: motor kaydı + oyuncu adı + mod. Saf; bozuk veriyi
 * null döndürür (çağıran menüye döner).
 */
import type { OyunKaydi } from '@/motor';

import type { Hamle } from '@/motor/dogrula';

/** Oyun ekranının açılış modu. */
export type OyunModu = 'yeni' | 'devam' | 'gunluk';

/** Cihazda saklanan devam eden kariyer. */
export interface YerelKayit {
  surum: 1;
  oyuncuAdi: string;
  mod: 'yeni' | 'gunluk';
  oyun: OyunKaydi;
  hamleler: Hamle[];
}

/** Oyun durumunu ve hamleleri saklanacak JSON metnine çevirir. */
export function kayitPaketle(oyuncuAdi: string, mod: 'yeni' | 'gunluk', oyun: OyunKaydi, hamleler: Hamle[] = []): string {
  const kayit: YerelKayit = { surum: 1, oyuncuAdi, mod, oyun, hamleler };
  return JSON.stringify(kayit);
}

// Değer düz bir nesne mi?
function nesneMi(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Saklanan metni çözer; yoksa ya da bozuksa null. */
export function kayitCoz(ham: string | null): YerelKayit | null {
  if (ham === null) return null;
  try {
    const v: unknown = JSON.parse(ham);
    if (!nesneMi(v) || !nesneMi(v.oyun) || typeof v.oyuncuAdi !== 'string') return null;
    return {
      surum: 1,
      oyuncuAdi: v.oyuncuAdi,
      mod: v.mod === 'gunluk' ? 'gunluk' : 'yeni',
      hamleler: Array.isArray(v.hamleler) ? v.hamleler : [],
      oyun: v.oyun as unknown as OyunKaydi,
    };
  } catch {
    return null;
  }
}

/** `saha:basarimlar:<id>` içeriği: string listesi; bozuksa boş. */
export function basarimListesiCoz(ham: string | null): string[] {
  if (ham === null) return [];
  try {
    const v: unknown = JSON.parse(ham);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
