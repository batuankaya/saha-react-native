/** Ortalanmış yükleme göstergesi (amber). */
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useMetin } from '@/baglam/AyarBaglami';
import { Bosluk, Renk, Yazi } from '@/tema';

/** Dönen gösterge ve isteğe bağlı açıklama yazısı. */
export function YuklemeGostergesi({ metin }: { metin?: string }) {
  const m = useMetin();
  return (
    <View style={stiller.kap} accessibilityRole="progressbar" accessibilityLabel={metin ?? m.yukleniyor}>
      <ActivityIndicator size="large" color={Renk.vurgu} />
      {metin ? <Text style={stiller.yazi}>{metin}</Text> : null}
    </View>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  kap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Bosluk.xl, gap: Bosluk.m },
  yazi: Yazi.kucuk,
});
