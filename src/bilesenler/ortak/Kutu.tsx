/** Piksel çerçeveli yüzey: keskin köşe, 2px düz kenar, gölge yok (derinliği çizgi taşır). */
import { StyleSheet, View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';

import { Bosluk, Renk } from '@/tema';

/** View özelliklerine ek olarak vurgulu kenar seçeneği. */
interface KutuProps extends ViewProps {
  /** Vurgulu kenar (amber). */
  vurgulu?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** İçeriği piksel çerçeveli bir yüzeye koyar. */
export function Kutu({ vurgulu = false, style, children, ...diger }: KutuProps) {
  return (
    <View {...diger} style={[stiller.kutu, vurgulu && stiller.vurgulu, style]}>
      {children}
    </View>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  kutu: {
    backgroundColor: Renk.yuzey,
    borderWidth: 2,
    borderColor: Renk.cizgi,
    borderRadius: 0,
    padding: Bosluk.l,
  },
  vurgulu: { borderColor: Renk.vurgu },
});
