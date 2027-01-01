/** Piksel düğme: birincil (amber), ikincil (çerçeveli), tehlike. Yükleniyor hali ve basılma geri bildirimi var. */
import { ActivityIndicator, Pressable, StyleSheet, Text, type StyleProp, type ViewStyle } from 'react-native';

import { Titresim } from '@/ayar/titresim';
import { Bosluk, Renk } from '@/tema';

/** Düğmenin görünüm türü. */
export type DugmeVaryant = 'birincil' | 'ikincil' | 'tehlike';

/** Düğmenin aldığı özellikler. */
interface DugmeProps {
  etiket: string;
  onPress: () => void;
  varyant?: DugmeVaryant;
  yukleniyor?: boolean;
  devreDisi?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

/** Uygulamanın ortak düğmesi; basılınca hafif titreşim verir. */
export function Dugme({
  etiket,
  onPress,
  varyant = 'birincil',
  yukleniyor = false,
  devreDisi = false,
  accessibilityLabel,
  testID,
  style,
}: DugmeProps) {
  // Yüklenirken de tıklanamaz; çift gönderimi önler.
  const kapali = devreDisi || yukleniyor;
  const yaziRengi = varyant === 'birincil' ? Renk.zemin : varyant === 'tehlike' ? Renk.tehlike : Renk.metin;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? etiket}
      accessibilityState={{ disabled: kapali, busy: yukleniyor }}
      testID={testID}
      disabled={kapali}
      onPress={() => {
        Titresim.hafif();
        onPress();
      }}
      style={({ pressed }) => [
        stiller.temel,
        stiller[varyant],
        pressed && stiller.basili,
        kapali && stiller.kapali,
        style,
      ]}
    >
      {yukleniyor ? (
        <ActivityIndicator color={yaziRengi} />
      ) : (
        <Text style={[stiller.yazi, { color: yaziRengi }]}>{etiket}</Text>
      )}
    </Pressable>
  );
}

// Ortak stil ve varyant stilleri.
const stiller = StyleSheet.create({
  temel: {
    minHeight: 48,
    paddingHorizontal: Bosluk.xl,
    paddingVertical: Bosluk.m,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderRadius: 0,
  },
  birincil: { backgroundColor: Renk.vurgu, borderColor: Renk.vurgu },
  ikincil: { backgroundColor: 'transparent', borderColor: Renk.cizgi },
  tehlike: { backgroundColor: 'transparent', borderColor: Renk.tehlike },
  basili: { opacity: 0.7, transform: [{ translateY: 2 }] },
  kapali: { opacity: 0.45 },
  yazi: { fontSize: 15, fontWeight: '800', letterSpacing: 2 },
});
