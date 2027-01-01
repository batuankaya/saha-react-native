/**
 * Kariyer sonunun başlığını geçerli dilde verir. Veritabanında başlık, kariyer hangi dilde bittiyse
 * o dilde durur; ekranlar kayıtlı metni doğrudan basmak yerine buradan geçirir.
 */
import type { Dil } from '@/metinler/uygulama';
import digerEn from '../../assets/veri/ceviri/en/diger.json';
import sonlarJson from '../../assets/veri/sonlar.json';

const ceviriEn = digerEn.sonlar as Record<string, { baslik?: string }>;

// Türkçe ya da İngilizce kayıtlı başlıktan iki dildeki karşılığına.
const basliklar = new Map<string, Record<Dil, string>>();
for (const { id, baslik } of sonlarJson as { id: string; baslik: string }[]) {
  const ikili = { tr: baslik, en: ceviriEn[id]?.baslik ?? baslik };
  basliklar.set(ikili.tr, ikili);
  basliklar.set(ikili.en, ikili);
}

/** Kayıtlı başlığı istenen dile çevirir; tanınmayan (ör. sonradan değişmiş) başlık olduğu gibi kalır. */
export function sonBasligi(kayitli: string, dil: Dil): string {
  return basliklar.get(kayitli)?.[dil] ?? kayitli;
}
