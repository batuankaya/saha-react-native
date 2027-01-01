/** Vitrin bölümü: başlık, kısa açıklama ve (varsa) bileşenin kullanıldığı dosyalar. */
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Bosluk, Renk, Yazi } from '@/tema';

interface BolumProps {
  ad: string;
  aciklama: string;
  nerede?: string;
  children?: ReactNode;
}

export function Bolum({ ad, aciklama, nerede, children }: BolumProps) {
  return (
    <View style={stiller.bolum}>
      <Text accessibilityRole="header" style={stiller.ad}>{ad}</Text>
      <Text style={stiller.aciklama}>{aciklama}</Text>
      {nerede ? <Text style={stiller.nerede}>Nerede: {nerede}</Text> : null}
      {children}
    </View>
  );
}

const stiller = StyleSheet.create({
  bolum: { gap: Bosluk.m },
  ad: { ...Yazi.baslik, fontSize: 18, letterSpacing: 1, color: Renk.vurgu },
  aciklama: { ...Yazi.govde, color: Renk.metinSolgun },
  nerede: { ...Yazi.kucuk, letterSpacing: 0, color: Renk.barDolu },
});
