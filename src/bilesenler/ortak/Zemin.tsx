/**
 * Tam ekran mekan zemini + okunurluk karartması. Flutter `HareketliZemin` gibi 18 sn'lik
 * gidip-gelen yavaş yaklaşma; sistemde "hareketi azalt" açıksa durur. Yalnız ekranın arkasına konur.
 */
import { useEffect } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, Platform, StyleSheet, View, type ImageSourcePropType } from 'react-native';
import { useAnimasyonDegeri } from '@/hooks/useAnimasyonDegeri';

import { Renk } from '@/tema';

/** Kabuk ekranlarında kullanılan iki mekan görseli (Metro dinamik require yapamaz). */
export const ZeminGorseli = {
  altyapi: require('../../../assets/gorsel/mekan/altyapi_tesisi.png') as ImageSourcePropType,
  soyunma: require('../../../assets/gorsel/mekan/soyunma_odasi.png') as ImageSourcePropType,
} as const;

/** Gösterilecek görsel ve karartma miktarı. */
interface ZeminProps {
  gorsel: ImageSourcePropType;
  /** Üstteki zemin renginin saydamsızlığı, 0-1. */
  karartma?: number;
}

/** Yavaşça hareket eden arka plan görseli. */
export function Zemin({ gorsel, karartma = 0.55 }: ZeminProps) {
  // 0..1 arasında gidip gelen animasyon değeri.
  const ilerleme = useAnimasyonDegeri(0);

  // "Hareketi azalt" kapalıysa sonsuz döngüyü başlatır; ekran kapanınca durdurur.
  useEffect(() => {
    let dongu: Animated.CompositeAnimation | null = null;
    let iptal = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((azalt) => {
        if (iptal || azalt) return;
        dongu = Animated.loop(
          Animated.sequence([
            Animated.timing(ilerleme, { toValue: 1, duration: 18000, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
            Animated.timing(ilerleme, { toValue: 0, duration: 18000, easing: Easing.inOut(Easing.quad), useNativeDriver: Platform.OS !== 'web' }),
          ]),
        );
        dongu.start();
      });
    return () => {
      iptal = true;
      dongu?.stop();
    };
  }, [ilerleme]);

  // Ölçek 1'in altına inmez: cover'ın kırptığı payın dışına çıkıp kenardan zemin sızardı.
  const olcek = ilerleme.interpolate({ inputRange: [0, 1], outputRange: [1.05, 1.22] });
  const kaydir = ilerleme.interpolate({ inputRange: [0, 1], outputRange: [-14, 14] });

  // Görsel katmanı ve üstünde karartma; dokunmaları engellemez.
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, { transform: [{ translateX: kaydir }, { scale: olcek }] }]}>
        <Image source={gorsel} style={stiller.resim} resizeMode="cover" />
      </Animated.View>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: Renk.zemin, opacity: karartma }]} />
    </View>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  resim: { width: '100%', height: '100%' },
});
