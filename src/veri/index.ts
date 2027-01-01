/**
 * İçerik yükleyici: `assets/veri/*.json` ve `assets/veri/ceviri/en/*.json`
 * dosyalarını statik `require` ile okur (Metro dinamik `require` yapamaz),
 * çeviriyi id'ye göre bindirir. Sonuç dil başına önbelleklenir.
 */

import { veriKur, type Veri } from '../motor/yukleyici';

export * from './gorseller';
export type { Veri } from '../motor/yukleyici';

// Türkçe kaynak içerik.
const HAM = {
  kartlar: require('../../assets/veri/kartlar.json') as unknown,
  sonlar: require('../../assets/veri/sonlar.json') as unknown,
  karakterler: require('../../assets/veri/karakterler.json') as unknown,
  mekanlar: require('../../assets/veri/mekanlar.json') as unknown,
  baslangic: require('../../assets/veri/baslangic.json') as unknown,
  basarimlar: require('../../assets/veri/basarimlar.json') as unknown,
};

// İngilizce metin çevirileri.
const CEVIRI_EN = {
  kartlar: require('../../assets/veri/ceviri/en/kartlar.json') as unknown,
  diger: require('../../assets/veri/ceviri/en/diger.json') as unknown,
};

// Dil başına kurulan içerik burada saklanır.
const onbellek: Partial<Record<'tr' | 'en', Veri>> = {};

/** Dil başına bir kez kurulur; aynı `Veri` nesnesi tekrar tekrar döner. */
export function veriYukle(dil: 'tr' | 'en'): Veri {
  let v = onbellek[dil];
  if (!v) {
    v = veriKur(dil, HAM, dil === 'en' ? CEVIRI_EN : {});
    onbellek[dil] = v;
  }
  return v;
}
