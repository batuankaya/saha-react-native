/** Yalnız testlerin kullandığı küçük araçlar (üretim kodu bunu içe almaz). */

import { kartAyristir, type HamKart, type Kart } from './tipler';
import type { Oyun } from './oyun';
import { BARLAR, CIFT_UCLU } from './durum';

/** Uydurma kart: içerik değişince test kaymasın. */
export function uydurmaKart(ek: Partial<HamKart> & { id: string }): Kart {
  return kartAyristir({
    karakter: 'hoca',
    asama: ['sokak'],
    yas_min: 8,
    yas_max: 12,
    metin: 'x',
    bolge: 'genel',
    sol: { etiket: 'a' },
    sag: { etiket: 'b' },
    ...ek,
  });
}

/** simule.py::sezgisel_secim — gerçek oyuncunun metinden sezgisi (isabet 0..1). */
export function sezgiselSecim(oyun: Oyun, kart: Kart, isabet: number): 'sol' | 'sag' {
  if (oyun.rng.sonraki() > isabet) return oyun.rng.sonraki() < 0.5 ? 'sol' : 'sag';
  const puan = (yon: 'sol' | 'sag'): number => {
    const secim = yon === 'sol' ? kart.sol : kart.sag;
    let p = 0;
    for (const [bar, v] of Object.entries(secim.etki)) {
      const mevcut = oyun.d.barlar[bar] ?? 0;
      const yeni = Math.max(0, Math.min(100, mevcut + v));
      p += v * (mevcut < 50 ? 1 : -0.3);
      p -= Math.max(0, 12 - yeni) * 3;
      if ((CIFT_UCLU as readonly string[]).includes(bar)) p -= Math.max(0, yeni - 88) * 3;
    }
    if (secim.riskli) p -= 4; // riskten temkinli kaçınma
    return p;
  };
  return puan('sol') >= puan('sag') ? 'sol' : 'sag';
}

/** Her kartta aynı yönü oynayarak oyunu bitirir; bittiyse bitiş id'si. */
export function oyunuBitir(oyun: Oyun, yon: 'sol' | 'sag' = 'sol', enFazla = 600): string | null {
  let n = 0;
  while (oyun.bitis === null && n++ < enFazla) {
    const k = oyun.sonrakiKart();
    if (!k) break;
    oyun.oyna(k, yon);
  }
  return oyun.bitis;
}

export { BARLAR };
