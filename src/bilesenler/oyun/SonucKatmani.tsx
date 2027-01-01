/**
 * Sonuç katmanı: riskli dalın zarı ya da zarsız dalın "ne oldu" cümlesi, sakatlık bildirimi. Metnin yanında
 * barların ne yaptığı ikon + `+`/`−` ile (rakamsız, bar adsız); dokununca devam edilir.
 */
import { useEffect } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAnimasyonDegeri } from '@/hooks/useAnimasyonDegeri';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import type { SonucBilgisi } from '@/hooks/oyunDurum';
import { BAR_SIRASI } from '@/hooks/oyunMantik';
import type { OyunMetinleri } from '@/metinler/oyun';
import { Bosluk, Renk, Yazi } from '@/tema';
import { BAR_IKONLARI, YEREL_SURUCU, pikselCerceve } from './ortak';

/** Gösterilecek sonuç, metin tablosu ve devam eylemi. */
interface SonucKatmaniProps {
  sonuc: SonucBilgisi;
  m: OyunMetinleri;
  onDevam: () => void;
}

/** Karardan sonra açılan tam ekran sonuç katmanı. */
export function SonucKatmani({ sonuc, m, onDevam }: SonucKatmaniProps) {
  // Kutunun giriş animasyonu (belirme + büyüme).
  const anim = useAnimasyonDegeri(0);
  useEffect(() => {
    const a = Animated.timing(anim, { toValue: 1, duration: 260, easing: Easing.out(Easing.back(1.4)), useNativeDriver: YEREL_SURUCU });
    a.start();
    return () => a.stop();
  }, [anim]);

  const olcek = anim.interpolate({ inputRange: [0, 1], outputRange: [0.88, 1] });
  // Kartın metni yoksa sakatlık cümlesi gösterilir.
  const govde = sonuc.metin ?? (sonuc.sakatlik ? m.sakatlikAdi(sonuc.sakatlik) : '');
  const sakatlikBasligi = sonuc.sakatlik !== null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${m.sonucKatmani}. ${govde}. ${m.dokun}`}
      accessibilityViewIsModal
      onPress={onDevam}
      style={stiller.perde}
      testID="sonuc_katmani"
    >
      <Animated.View style={[stiller.kutu, { opacity: anim, transform: [{ scale: olcek }] }]}>
        {sakatlikBasligi ? <Text style={stiller.baslik}>{m.sakatlik}</Text> : null}
        <Text style={[Yazi.kart, stiller.metin]}>{govde}</Text>
        {sakatlikBasligi && sonuc.metin ? <Text style={stiller.alt}>{m.sakatlikAdi(sonuc.sakatlik ?? '')}</Text> : null}
        <DegisimSatiri degisim={sonuc.degisim} m={m} />
        <Text style={stiller.dokun}>{m.dokun}</Text>
      </Animated.View>
    </Pressable>
  );
}

/** Barların ne yaptığı: ikon + `+`/`−`. Şeridin dili birebir aynı; miktar yok, bar adı yok. */
export function DegisimSatiri({ degisim, m }: { degisim: Record<string, number>; m: OyunMetinleri }) {
  const barlar = BAR_SIRASI.filter((b) => (degisim[b] ?? 0) !== 0);
  if (barlar.length === 0) return null;
  const etiket = barlar.map((b) => ((degisim[b] ?? 0) > 0 ? m.degisimYukselis : m.degisimDusus)).join(', ');
  return (
    <View style={stiller.degisim} accessible accessibilityLabel={etiket}>
      {barlar.map((b) => {
        const yon = degisim[b] ?? 0;
        return (
          <View key={b} style={stiller.degisimOge}>
            <MaterialCommunityIcons name={BAR_IKONLARI[b] ?? 'help'} size={22} color={yon > 0 ? Renk.yukselis : Renk.dusus} />
            <MaterialCommunityIcons name={yon > 0 ? 'plus' : 'minus'} size={16} color={Renk.metin} />
          </View>
        );
      })}
    </View>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  perde: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(16,20,31,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: Bosluk.xxl,
  },
  kutu: {
    ...pikselCerceve(Renk.yuzey, Renk.vurgu, 3),
    width: '100%',
    maxWidth: 380,
    paddingHorizontal: 26,
    paddingTop: 28,
    paddingBottom: 22,
    alignItems: 'center',
    gap: Bosluk.l,
  },
  baslik: { color: Renk.tehlike, fontSize: 12, fontWeight: '800', letterSpacing: 3 },
  metin: { textAlign: 'center' },
  alt: { color: Renk.metinSolgun, fontSize: 14, textAlign: 'center' },
  degisim: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: Bosluk.m },
  degisimOge: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  dokun: { ...Yazi.kucuk, letterSpacing: 2.4, fontWeight: '700', marginTop: Bosluk.s },
});
