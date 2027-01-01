/** Hata mesajı + (varsa) tekrar dene düğmesi. */
import { StyleSheet, Text } from 'react-native';

import { Bosluk, Renk } from '@/tema';
import { Dugme } from './Dugme';
import { Kutu } from './Kutu';

/** Hata metni ve isteğe bağlı tekrar dene eylemi. */
interface HataKutusuProps {
  mesaj: string;
  tekrarEtiketi?: string;
  onTekrar?: () => void;
}

/** Kırmızı çerçeveli hata kutusu. */
export function HataKutusu({ mesaj, tekrarEtiketi, onTekrar }: HataKutusuProps) {
  return (
    <Kutu style={stiller.kutu} accessibilityRole="alert">
      <Text style={stiller.mesaj}>{mesaj}</Text>
      {onTekrar && tekrarEtiketi ? <Dugme etiket={tekrarEtiketi} varyant="ikincil" onPress={onTekrar} /> : null}
    </Kutu>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  kutu: { borderColor: Renk.tehlike, gap: Bosluk.m, alignItems: 'stretch' },
  mesaj: { color: Renk.metin, fontSize: 15, lineHeight: 21 },
});
