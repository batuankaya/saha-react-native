// AsyncStorage anahtar adlarının tek yerde tanımlandığı dosya.
/** Cihazdaki ortak ayarların anahtarı. */
export const Anahtar = { ayarlar: 'saha:ayarlar' } as const;

/** Hesaba özel devam eden kariyer ve başarım anahtarlarını üretir. */
export function oyunAnahtarlari(id: string) {
  if (!id) throw new Error('Oturum gerekli');
  return { kariyer: `saha:kariyer:${id}`, basarimlar: `saha:basarimlar:${id}` };
}
