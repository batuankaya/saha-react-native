/**
 * Kartın yüzü: mekan görseli + portre (kroma kesilmiş, mekanın içinde duruyor), portrenin sol altında
 * karakter adı (Türkçe büyük harf), altında serif kart metni. Portre yoksa kararlı renkli yer tutucu.
 */
import { memo, useState } from 'react';
import { Animated, Image, StyleSheet, Text, View, type ImageSourcePropType } from 'react-native';

import { buyut, yerTutucuTonu } from '@/hooks/oyunMantik';
import type { Dil } from '@/metinler/uygulama';
import { Bosluk, Renk, Yazi } from '@/tema';

/** Sürükleme sırasında portrenin en fazla kayacağı mesafe (px). */
const PARALAKS = 14;

/** Kartta gösterilecek metin ve görseller. */
interface KartYuzuProps {
  karakterAnahtari: string;
  karakterAdi: string;
  metin: string;
  portre: ImageSourcePropType | null;
  mekan: ImageSourcePropType | null;
  /** Sürükleme ilerlemesi; portre kartın tersine hafifçe kayar (derinlik hissi). */
  ilerleme?: Animated.Value;
  dil?: Dil;
}

/** Kartın sabit yüzü; prop değişmedikçe yeniden çizilmez. */
export const KartYuzu = memo(function KartYuzu({
  karakterAnahtari,
  karakterAdi,
  metin,
  portre,
  mekan,
  ilerleme,
  dil = 'tr',
}: KartYuzuProps) {
  // Yüklenemeyen portre hatırlanır ve yerine yer tutucu gösterilir.
  const [hataliPortre, hataliPortreKoy] = useState<ImageSourcePropType | null>(null);
  // Portre, kartın hareketinin tersine kayar.
  const kayma = ilerleme
    ? ilerleme.interpolate({ inputRange: [-1, 1], outputRange: [PARALAKS, -PARALAKS], extrapolate: 'clamp' })
    : 0;
  const portreVar = portre !== null && hataliPortre !== portre;

  return (
    <View style={stiller.kart} accessible accessibilityLabel={`${karakterAdi}. ${metin}`}>
      <View style={stiller.portreAlani}>
        {mekan ? <Image source={mekan} style={stiller.gorsel} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
        {portreVar ? (
          <Animated.Image
            source={portre}
            resizeMode="contain"
            onError={() => hataliPortreKoy(portre)}
            accessibilityIgnoresInvertColors
            style={[stiller.gorsel, { transform: [{ translateX: kayma }] }]}
          />
        ) : (
          <YerTutucu anahtar={karakterAnahtari} ad={karakterAdi} dil={dil} />
        )}
        <View style={stiller.adPlakasi}>
          <Text style={stiller.ad} numberOfLines={1}>
            {buyut(karakterAdi, dil)}
          </Text>
        </View>
      </View>
      <View style={stiller.ayirac} />
      <View style={stiller.metinAlani}>
        <Text style={[Yazi.kart, stiller.metin]}>{metin}</Text>
      </View>
    </View>
  );
});

// Portre yokken karakterin baş harfini gösteren renkli kutu.
function YerTutucu({ anahtar, ad, dil }: { anahtar: string; ad: string; dil: Dil }) {
  const ton = yerTutucuTonu(anahtar);
  return (
    <View style={[StyleSheet.absoluteFill, stiller.yerTutucu, { backgroundColor: `hsl(${ton}, 42%, 20%)` }]}>
      <View style={[stiller.bas, { backgroundColor: `hsl(${ton}, 42%, 26%)` }]}>
        <Text style={stiller.basHarf}>{ad === '' ? '?' : buyut(ad.charAt(0), dil)}</Text>
      </View>
    </View>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  kart: {
    flex: 1,
    backgroundColor: Renk.yuzey,
    borderColor: Renk.cizgi,
    borderWidth: 3,
    borderRadius: 0,
    overflow: 'hidden',
  },
  portreAlani: { flex: 5, overflow: 'hidden', backgroundColor: Renk.yuzeyUst },
  gorsel: { position: 'absolute', left: 0, top: 0, width: '100%', height: '100%' },
  adPlakasi: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    maxWidth: '80%',
    backgroundColor: 'rgba(16,20,31,0.82)',
    paddingHorizontal: 8,
    paddingTop: 5,
    paddingBottom: 4,
  },
  ad: { color: Renk.vurgu, fontSize: 10, fontWeight: '700', letterSpacing: 2.4 },
  ayirac: { height: 3, backgroundColor: Renk.cizgi },
  metinAlani: { flex: 4, justifyContent: 'center', paddingHorizontal: Bosluk.xl - 4, paddingVertical: Bosluk.l },
  metin: { textAlign: 'center' },
  yerTutucu: { alignItems: 'center', justifyContent: 'center' },
  bas: {
    width: 74,
    height: 74,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(244,244,244,0.55)',
  },
  basHarf: { color: Renk.metin, fontSize: 30, fontWeight: '700' },
});
