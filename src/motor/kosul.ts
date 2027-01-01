/** Koşul değerlendirme ve havuz filtresi — motor.py::kosul_saglaniyor, uygun_mu. */

import { Durum, asamaOf } from './durum';
import { hikayeTasiyor, sinirTutuyor, type Kart, type Kosul } from './tipler';

/** Tüm koşullar VE ile birleşir (sema.md Bölüm 5). */
export function kosulSaglaniyor(kosul: Kosul | null | undefined, d: Durum): boolean {
  if (!kosul) return true;
  for (const f of kosul.gerekliFlag) if (!d.flagler.has(f)) return false;
  for (const f of kosul.yasakFlag) if (d.flagler.has(f)) return false;
  for (const [k, s] of Object.entries(kosul.bar)) {
    if (!sinirTutuyor(s, d.barlar[k] ?? 0)) return false;
  }
  for (const [k, s] of Object.entries(kosul.sayac)) {
    if (!sinirTutuyor(s, d.sayaclar[k] ?? 0)) return false;
  }
  return true;
}

/**
 * gevseklik 0 = tam filtre
 *           1 = yaş aralığı yok sayılır (aşama yine tutmalı)
 *           2 = görülmüş kartlar tekrar çıkabilir — ama sadece hikâye taşımayanlar
 *
 * Bölge, aşama ve koşullar hiçbir seviyede gevşetilmez: onlar gevşerse hikâye
 * tutarsızlaşır (13 yaşındaki çocuğa transfer teklifi gelir).
 */
export function uygunMu(kart: Kart, d: Durum, gevseklik = 0): boolean {
  if (!d.aktifBolgeler.has(kart.bolge)) return false;
  if (!kart.asama.includes(asamaOf(d.yas))) return false;
  if (gevseklik < 1 && !(kart.yasMin <= d.yas && d.yas <= kart.yasMax + 0.999)) return false;
  if (!kart.tekrar && d.gorulen.has(kart.id)) {
    if (gevseklik < 2 || hikayeTasiyor(kart)) return false;
  }
  return kosulSaglaniyor(kart.kosul, d);
}
