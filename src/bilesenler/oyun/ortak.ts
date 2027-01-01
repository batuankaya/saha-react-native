/**
 * Oyun bileşenlerinin ortak küçük şeyleri: native sürücü bayrağı, bar ikonları, piksel çerçeve stili.
 */
import { Platform, type ViewStyle } from 'react-native';
import type { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';

import { Renk } from '@/tema';

/** Web'de native sürücü yok; orada JS sürücüsüne düşülür (uyarı basmadan). */
export const YEREL_SURUCU = Platform.OS !== 'web';

/** MaterialCommunityIcons ikon adı tipi. */
export type SimgeAdi = ComponentProps<typeof MaterialCommunityIcons>['name'];

/** Barların ikonları. Şerit ve sonuç katmanı aynı tabloyu kullanır; iki yerde iki ikon çizilmesin. */
export const BAR_IKONLARI: Record<string, SimgeAdi> = {
  yetenek: 'soccer',
  fitness: 'heart',
  itibar: 'bullhorn',
  para: 'piggy-bank',
};

/** Keskin köşe + kalın kenar çerçeve (8-bit: yuvarlak köşe ve yumuşak gölge yok). */
export function pikselCerceve(dolgu: string = Renk.yuzey, kenar: string = Renk.cizgi, kalinlik = 3): ViewStyle {
  return { backgroundColor: dolgu, borderColor: kenar, borderWidth: kalinlik, borderRadius: 0 };
}
