/**
 * Piksel arayüz ikonları: MaterialCommunityIcons üzerinden, tek yerde adlandırılmış. Prop API'si
 * (`ad`, `boyut`, `renk`) sabit; yeni ikon eklemek için yalnız `IKON` tablosuna satır eklenir.
 */
import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { Renk } from '@/tema';

// Uygulamadaki ikon adları -> MaterialCommunityIcons adları.
const IKON = {
  menu: 'play',
  kariyerler: 'format-list-bulleted',
  basarimlar: 'star',
  profil: 'account',
  ayarlar: 'cog',
  yildiz: 'star',
  yildizBos: 'star-outline',
  kart: 'cards-outline',
  kilit: 'lock',
  artiBir: 'plus',
  arti: 'plus',
  eksi: 'minus',
  soru: 'help',
  kafatasi: 'skull',
  cikis: 'logout',
  kupa: 'trophy',
  fitness: 'heart-pulse',
  yetenek: 'soccer',
  itibar: 'account-star',
  para: 'cash',
} as const satisfies Record<string, ComponentProps<typeof MaterialCommunityIcons>['name']>;

/** Kullanılabilecek ikon adları. */
export type IkonAdi = keyof typeof IKON;

/** İkonun adı, boyutu ve rengi. */
interface IkonProps {
  ad: IkonAdi;
  boyut?: number;
  renk?: ColorValue;
}

/** Adı verilen ikonu çizer; süs olduğu için ekran okuyucuya kapalıdır. */
export function Ikon({ ad, boyut = 20, renk = Renk.metin }: IkonProps) {
  return <MaterialCommunityIcons name={IKON[ad]} size={boyut} color={renk as string} accessible={false} />;
}
