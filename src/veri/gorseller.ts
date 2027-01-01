/**
 * Görsel varlıkların statik `require` haritası (Metro dinamik `require` yapamaz)
 * ve bölgeye özel görsel seçimi — Dart `arayuz/bolge_gorseli.dart`.
 *
 * Bu dosya react-native'den yalnız TİP import eder; böylece jest'te düz node
 * ortamında da yüklenir.
 */

import type { ImageSourcePropType } from 'react-native';

import type { Durum } from '../motor/durum';
import type { Veri } from '../motor/yukleyici';

/** `assets/gorsel/karakter/<dosya>` — anahtar dosya adı (uzantı dahil). */
export const KARAKTER_DOSYALARI: Record<string, ImageSourcePropType> = {
  'abi.png': require('../../assets/gorsel/karakter/abi.png'),
  'abi_br.png': require('../../assets/gorsel/karakter/abi_br.png'),
  'abi_de.png': require('../../assets/gorsel/karakter/abi_de.png'),
  'anne.png': require('../../assets/gorsel/karakter/anne.png'),
  'anne_br.png': require('../../assets/gorsel/karakter/anne_br.png'),
  'anne_de.png': require('../../assets/gorsel/karakter/anne_de.png'),
  'baba.png': require('../../assets/gorsel/karakter/baba.png'),
  'baba_br.png': require('../../assets/gorsel/karakter/baba_br.png'),
  'baba_de.png': require('../../assets/gorsel/karakter/baba_de.png'),
  'doktor.png': require('../../assets/gorsel/karakter/doktor.png'),
  'es.png': require('../../assets/gorsel/karakter/es.png'),
  'gazeteci.png': require('../../assets/gorsel/karakter/gazeteci.png'),
  'hoca.png': require('../../assets/gorsel/karakter/hoca.png'),
  'hoca_br.png': require('../../assets/gorsel/karakter/hoca_br.png'),
  'hoca_de.png': require('../../assets/gorsel/karakter/hoca_de.png'),
  'kaptan.png': require('../../assets/gorsel/karakter/kaptan.png'),
  'menajer.png': require('../../assets/gorsel/karakter/menajer.png'),
  'rakip.png': require('../../assets/gorsel/karakter/rakip.png'),
};

/** `assets/gorsel/mekan/<dosya>` — anahtar dosya adı (uzantı dahil). */
export const MEKAN_DOSYALARI: Record<string, ImageSourcePropType> = {
  'altyapi_tesisi.png': require('../../assets/gorsel/mekan/altyapi_tesisi.png'),
  'altyapi_tesisi_br.png': require('../../assets/gorsel/mekan/altyapi_tesisi_br.png'),
  'altyapi_tesisi_de.png': require('../../assets/gorsel/mekan/altyapi_tesisi_de.png'),
  'antrenman.png': require('../../assets/gorsel/mekan/antrenman.png'),
  'basin_odasi.png': require('../../assets/gorsel/mekan/basin_odasi.png'),
  'hastane.png': require('../../assets/gorsel/mekan/hastane.png'),
  'mahalle_sahasi.png': require('../../assets/gorsel/mekan/mahalle_sahasi.png'),
  'mahalle_sahasi_br.png': require('../../assets/gorsel/mekan/mahalle_sahasi_br.png'),
  'mahalle_sahasi_de.png': require('../../assets/gorsel/mekan/mahalle_sahasi_de.png'),
  'mutfak.png': require('../../assets/gorsel/mekan/mutfak.png'),
  'mutfak_br.png': require('../../assets/gorsel/mekan/mutfak_br.png'),
  'mutfak_de.png': require('../../assets/gorsel/mekan/mutfak_de.png'),
  'otel_odasi.png': require('../../assets/gorsel/mekan/otel_odasi.png'),
  'otobus.png': require('../../assets/gorsel/mekan/otobus.png'),
  'soyunma_odasi.png': require('../../assets/gorsel/mekan/soyunma_odasi.png'),
  'stadyum.png': require('../../assets/gorsel/mekan/stadyum.png'),
};

// Görsel kaydı olarak gelen ham nesne.
type Kayit = Record<string, unknown>;

// Değer düz bir nesne mi?
function kayitMi(v: unknown): v is Kayit {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Görsel seçimi için `Durum`'dan gereken iki şey. */
export type GorselDurumu = Pick<Durum, 'koken' | 'aktifBolgeler'>;

/**
 * Bölgeye özel dosya adı (`bolge_gorseli.dart::bolgeGorseli`). [alan] dosya
 * adının durduğu alan (`dosya` / `portre`); [mevcut] paketteki dosya adları.
 *
 * Hangi bölgeye bakılacağını kaydın kendisi söyler: `bolge_kaynagi: "koken"`
 * ise doğulan yer — aile nereye gidersen git aynı yüzdür; yoksa bulunulan yer.
 * Varyantın dosyası yoksa **sessizce temel görsele** düşülür.
 */
export function bolgeGorseli(
  kayit: unknown,
  alan: string,
  bulunulan: Iterable<string>,
  koken: string,
  mevcut: Record<string, unknown>,
): string | null {
  if (!kayitMi(kayit)) return null;
  const temel = typeof kayit[alan] === 'string' ? (kayit[alan] as string) : null;
  const varyantlar = kayit.bolge;
  if (!kayitMi(varyantlar)) return temel;
  const adaylar = kayit.bolge_kaynagi === 'koken' ? [koken] : [...bulunulan];
  for (const b of adaylar) {
    const v = varyantlar[b];
    if (kayitMi(v) && typeof v[alan] === 'string') {
      const ad = v[alan] as string;
      if (ad in mevcut) return ad;
    }
  }
  return temel;
}

/** Karakterin portresi; varyant yoksa temel, temel de yoksa null. */
export function karakterGorseli(
  veri: Pick<Veri, 'karakterler'>,
  karakterAnahtari: string,
  durum: GorselDurumu,
): ImageSourcePropType | null {
  const ad = bolgeGorseli(
    veri.karakterler[karakterAnahtari],
    'portre',
    durum.aktifBolgeler,
    durum.koken,
    KARAKTER_DOSYALARI,
  );
  return ad !== null && ad in KARAKTER_DOSYALARI ? KARAKTER_DOSYALARI[ad] : null;
}

/** Mekânın tam ekran zemini; varyant yoksa temel, temel de yoksa null. */
export function mekanGorseli(
  veri: Pick<Veri, 'mekanlar'>,
  mekanAnahtari: string | null | undefined,
  durum: GorselDurumu,
): ImageSourcePropType | null {
  if (!mekanAnahtari) return null;
  const ad = bolgeGorseli(
    veri.mekanlar[mekanAnahtari],
    'dosya',
    durum.aktifBolgeler,
    durum.koken,
    MEKAN_DOSYALARI,
  );
  return ad !== null && ad in MEKAN_DOSYALARI ? MEKAN_DOSYALARI[ad] : null;
}

// Kayıttaki `ad` alanını okur; yoksa yedek metni döner.
function adOku(kayit: unknown, yedek: string): string {
  return kayitMi(kayit) && typeof kayit.ad === 'string' ? kayit.ad : yedek;
}

/** Kartta gösterilecek karakter adı (çevrilmiş); kayıt yoksa anahtarın kendisi. */
export function karakterAdi(veri: Pick<Veri, 'karakterler'>, anahtar: string): string {
  return adOku(veri.karakterler[anahtar], anahtar);
}

/** Mekânın adı; kayıt yoksa anahtar. */
export function mekanAdi(veri: Pick<Veri, 'mekanlar'>, anahtar: string): string {
  return adOku(veri.mekanlar[anahtar], anahtar);
}

/**
 * Bulunulan yerin adı (`8 YAŞ · GÜNEY AMERİKA`): özel bölgelerinin hepsi aktif
 * olan ilk köken (Dart `oyun_ekrani.dart::_ulkeAdi`). Doğulan değil bulunulan
 * yerdir: `bolge_degis` çocuğu taşıyınca değişir. Büyütme arayüzün işi; yoksa ''.
 */
export function bulunulanYerAdi(
  veri: Pick<Veri, 'kokenler'>,
  durum: Pick<Durum, 'aktifBolgeler'>,
): string {
  for (const k of veri.kokenler) {
    const ozel = k.bolgeler.filter((b) => b !== 'genel');
    if (ozel.length > 0 && ozel.every((b) => durum.aktifBolgeler.has(b))) return k.ad;
  }
  return '';
}
