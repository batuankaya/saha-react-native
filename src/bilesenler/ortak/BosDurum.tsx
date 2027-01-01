/** Liste boşken gösterilen başlık + açıklama (+ opsiyonel eylem). */
import { StyleSheet, Text, View } from 'react-native';

import { Bosluk, Renk, Yazi } from '@/tema';
import { Ikon, type IkonAdi } from './Ikon';

/** Başlık zorunlu; açıklama ve ikon isteğe bağlı. */
interface BosDurumProps {
  baslik: string;
  aciklama?: string;
  ikon?: IkonAdi;
}

/** Boş liste görünümü: ikon, başlık ve açıklama. */
export function BosDurum({ baslik, aciklama, ikon = 'kart' }: BosDurumProps) {
  return (
    <View style={stiller.kap}>
      <Ikon ad={ikon} boyut={40} renk={Renk.cizgi} />
      <Text style={stiller.baslik}>{baslik}</Text>
      {aciklama ? <Text style={stiller.aciklama}>{aciklama}</Text> : null}
    </View>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  kap: { alignItems: 'center', padding: Bosluk.xxl, gap: Bosluk.s },
  baslik: { ...Yazi.baslik, fontSize: 16, textAlign: 'center' },
  aciklama: { ...Yazi.govde, color: Renk.metinSolgun, textAlign: 'center' },
});
