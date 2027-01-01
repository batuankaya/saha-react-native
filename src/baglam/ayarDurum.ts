/**
 * Ayarların saf yanı: varsayılan, kayıttan okunan ham veriyi güvenle çözme. Bozuk ya da eksik kayıt
 * varsayılana düşer, çökmez.
 */
import { cihazDili, type Dil } from '../metinler/uygulama';

export interface Ayarlar {
  dil: Dil;
  titresim: boolean;
  muzik: boolean;
}

export function varsayilanAyarlar(): Ayarlar {
  return { dil: cihazDili(), titresim: true, muzik: true };
}

export function ayarlariCoz(ham: string | null): Ayarlar {
  const varsayilan = varsayilanAyarlar();
  if (!ham) return varsayilan;
  try {
    const v = JSON.parse(ham) as Partial<Ayarlar>;
    return {
      dil: v.dil === 'tr' || v.dil === 'en' ? v.dil : varsayilan.dil,
      titresim: typeof v.titresim === 'boolean' ? v.titresim : varsayilan.titresim,
      muzik: typeof v.muzik === 'boolean' ? v.muzik : varsayilan.muzik,
    };
  } catch {
    return varsayilan;
  }
}
