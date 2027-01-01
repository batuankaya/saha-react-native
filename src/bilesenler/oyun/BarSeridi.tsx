/**
 * Dört bar: ikonlu, SAYISIZ, bar adı yazmaz (1. değişmez kural). Eğilirken etkilenecek barlar yön
 * renginde parlar (+ / − ikonu nötr beyaz), seçimden sonra bar akar, kritik bar kırmızı yanar + kafatası.
 */
import { memo, useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useAnimasyonDegeri } from '@/hooks/useAnimasyonDegeri';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { BAR_SIRASI, type ParlayanBarlar, type YonIsareti } from '@/hooks/oyunMantik';
import { Bosluk, Renk } from '@/tema';
import { BAR_IKONLARI, YEREL_SURUCU } from './ortak';

/** Şeridin aldığı bar değerleri, parlama ve uyarı bilgisi. */
interface BarSeridiProps {
  degerler: Record<string, number>;
  parlayan: ParlayanBarlar;
  /** Kartın sürükleme ilerlemesi (-1..1); parlama gücü buradan gelir, her karede render gerekmez. */
  ilerleme: Animated.Value;
  uyari: string[];
  etiket: string;
}

/** Dört barı yan yana çizen şerit. */
export function BarSeridi({ degerler, parlayan, ilerleme, uyari, etiket }: BarSeridiProps) {
  // Uyarıdaki barların yanıp sönmesi için ortak nabız değeri.
  const nabiz = useAnimasyonDegeri(0);
  const uyariVar = uyari.length > 0;

  // Nabız yalnız uyarı varken döner; sürekli döndürmek boşuna iş.
  useEffect(() => {
    if (!uyariVar) {
      nabiz.setValue(0);
      return;
    }
    const dongu = Animated.loop(
      Animated.sequence([
        Animated.timing(nabiz, { toValue: 1, duration: 900, useNativeDriver: YEREL_SURUCU }),
        Animated.timing(nabiz, { toValue: 0, duration: 900, useNativeDriver: YEREL_SURUCU }),
      ]),
    );
    dongu.start();
    return () => dongu.stop();
  }, [uyariVar, nabiz]);

  return (
    <View
      style={stiller.serit}
      accessible
      accessibilityRole="summary"
      accessibilityLabel={etiket}
      importantForAccessibility="yes"
    >
      {BAR_SIRASI.map((ad) => (
        <Bar
          key={ad}
          ad={ad}
          deger={degerler[ad] ?? 0}
          yon={parlayan[ad] ?? null}
          ilerleme={ilerleme}
          uyariyor={uyari.includes(ad)}
          nabiz={nabiz}
        />
      ))}
    </View>
  );
}

/** Tek bir barın özellikleri. */
interface BarProps {
  ad: string;
  deger: number;
  yon: YonIsareti | null;
  ilerleme: Animated.Value;
  uyariyor: boolean;
  nabiz: Animated.Value;
}

/** Tek bar: ikon, doluluk ve animasyonlar; prop değişmedikçe yeniden çizilmez. */
const Bar = memo(function Bar({ ad, deger, yon, ilerleme, uyariyor, nabiz }: BarProps) {
  // dolum: gösterilen doluluk; sonme: akış renginin sönmesi; onceki: değişimin yönünü bulmak için son değer.
  const dolum = useAnimasyonDegeri(deger);
  const sonme = useAnimasyonDegeri(0);
  const onceki = useRef(deger);
  // Son değişimin yönü (akış rengi).
  const [akis, akisKoy] = useState<YonIsareti>(1);

  // Değer değişince bar akar; akış rengi o akışın yönünden gelir (renk eğilirken "olacak", akarken "oldu").
  useEffect(() => {
    if (deger === onceki.current) return;
    akisKoy(deger > onceki.current ? 1 : -1);
    onceki.current = deger;
    sonme.setValue(1);
    const anim = Animated.parallel([
      Animated.timing(dolum, { toValue: deger, duration: 300, easing: Easing.out(Easing.cubic), useNativeDriver: YEREL_SURUCU }),
      Animated.timing(sonme, { toValue: 0, duration: 520, easing: Easing.out(Easing.cubic), useNativeDriver: YEREL_SURUCU }),
    ]);
    anim.start();
    return () => anim.stop();
  }, [deger, dolum, sonme]);

  // Parlama var/yok kadar sade: ilerleme eşikte tam güce çıkar, miktarla ölçeklenmez.
  const parlama = ilerleme.interpolate({
    inputRange: [-0.5, -0.02, 0.02, 0.5],
    outputRange: [1, 0, 0, 1],
    extrapolate: 'clamp',
  });
  const ikonSoluk = ilerleme.interpolate({ inputRange: [-0.25, -0.02, 0.02, 0.25], outputRange: [1, 0, 0, 1], extrapolate: 'clamp' });
  const oran = dolum.interpolate({
    inputRange: [0, 100],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const nabizOpaklik = nabiz.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] });
  const yonRengi = yon === 1 ? Renk.yukselis : Renk.dusus;
  const akisRengi = akis === 1 ? Renk.yukselis : Renk.dusus;
  const ikonRengi = yon !== null ? yonRengi : uyariyor ? Renk.tehlike : Renk.metinSolgun;

  return (
    <View style={stiller.bar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
      {/* Üst yuva: uyarı varsa kafatası, yoksa yön işareti. Ölüm uyarısı her şeyin önünde. */}
      <View style={stiller.ustYuva}>
        {uyariyor ? (
          <Animated.View style={{ opacity: nabizOpaklik }}>
            <MaterialCommunityIcons name="skull" size={16} color={Renk.tehlike} />
          </Animated.View>
        ) : yon !== null ? (
          <Animated.View style={{ opacity: ikonSoluk }}>
            <MaterialCommunityIcons name={yon === 1 ? 'plus' : 'minus'} size={18} color={Renk.metin} />
          </Animated.View>
        ) : null}
      </View>
      <MaterialCommunityIcons name={BAR_IKONLARI[ad] ?? 'help'} size={20} color={ikonRengi} />
      <View style={stiller.oluk}>
        <Animated.View style={[stiller.dolgu, { transform: [{ scaleX: oran }] }]}>
          {uyariyor ? <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: Renk.tehlike, opacity: nabizOpaklik }]} /> : null}
          {yon !== null ? <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: yonRengi, opacity: parlama }]} /> : null}
          <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: akisRengi, opacity: sonme }]} />
        </Animated.View>
        {yon !== null ? (
          <Animated.View pointerEvents="none" style={[stiller.cerceve, { borderColor: yonRengi, opacity: parlama }]} />
        ) : null}
      </View>
    </View>
  );
});

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  serit: { flexDirection: 'row', alignSelf: 'stretch', gap: Bosluk.s },
  bar: { flex: 1, alignItems: 'center', gap: Bosluk.xs },
  ustYuva: { height: 18, alignItems: 'center', justifyContent: 'center' },
  oluk: {
    width: '100%',
    height: 12,
    backgroundColor: Renk.barBos,
    borderRadius: 0,
    borderWidth: 2,
    borderColor: Renk.cizgi,
    overflow: 'hidden',
  },
  dolgu: { ...StyleSheet.absoluteFill, transformOrigin: 'left center', backgroundColor: Renk.barDolu },
  cerceve: { ...StyleSheet.absoluteFill, borderWidth: 2 },
});
