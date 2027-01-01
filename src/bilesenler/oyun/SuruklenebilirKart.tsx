/**
 * Sürüklenebilir kart: `PanResponder` + `Animated` (native sürücü). Kart sürüklemeyle döner, eşiği
 * geçince uçar ve karar verilir, geçmezse yaya geri döner. Altta iki küçük düğme (sol/sağ) klavye,
 * web ve ekran okuyucu için aynı kararı verir. Eğilirken seçim etiketi belirir.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ImageSourcePropType,
  type LayoutChangeEvent,
  type PanResponderCallbacks,
} from 'react-native';
import { useAnimasyonDegeri } from '@/hooks/useAnimasyonDegeri';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { Titresim } from '@/ayar/titresim';
import { ESIK_ILERLEME, esikAsildi, ilerlemeHesapla, onizlemeYonu, type Yon } from '@/hooks/oyunMantik';
import type { Dil } from '@/metinler/uygulama';
import type { Kart } from '@/motor';
import { Bosluk, Renk, Yazi } from '@/tema';
import { KartYuzu } from './KartYuzu';
import { YEREL_SURUCU } from './ortak';

// Kartın genişlik / yükseklik oranı.
const KART_ORANI = 0.74;
// Sürüklerken kartın döneceği en büyük açı (derece).
const MAKS_ACI = 15;

/** Sürüklenebilir kartın özellikleri. */
interface SuruklenebilirKartProps {
  kart: Kart;
  /** Kart değişince artar: giriş animasyonu ve kilit bununla yenilenir. */
  kartAnahtari: number;
  karakterAdi: string;
  portre: ImageSourcePropType | null;
  mekan: ImageSourcePropType | null;
  /** -1..1 sürükleme ilerlemesi; bar şeridi ve seçim etiketleri de bunu dinler. */
  ilerleme: Animated.Value;
  onSecim: (yon: Yon) => void;
  onOnizleme: (yon: Yon | null) => void;
  /** Penaltı / sonuç katmanı açıkken kart dokunuşa kapalıdır. */
  devreDisi?: boolean;
  erisimSol: string;
  erisimSag: string;
  riskliEtiketi: string;
  dil?: Dil;
}

/** Parmakla sağa/sola sürüklenerek karar verilen kart. */
export function SuruklenebilirKart({
  kart,
  kartAnahtari,
  karakterAdi,
  portre,
  mekan,
  ilerleme,
  onSecim,
  onOnizleme,
  devreDisi = false,
  erisimSol,
  erisimSag,
  riskliEtiketi,
  dil = 'tr',
}: SuruklenebilirKartProps) {
  const { width } = useWindowDimensions();
  // Kart küçük olsa da parmağın kat edeceği yol küçülmesin: eşik ekran genişliğine göre ölçülür.
  const jestGenisligi = Math.max(280, Math.min(460, width));
  // Kartın yerleşebileceği alanın ölçüsü.
  const [alan, alanKoy] = useState({ w: 0, h: 0 });
  // giris: yeni kartın belirme animasyonu.
  const giris = useAnimasyonDegeri(0);
  // kilitli: kart uçarken yeni hareketi engeller; esikVerildi: titreşimi bir kez verir;
  // sonYon: aynı önizlemeyi tekrar bildirmez; aktifAnim: gerekirse durdurulacak animasyon.
  const kilitli = useRef(false);
  const esikVerildi = useRef(false);
  const sonYon = useRef<Yon | null>(null);
  const bagliRef = useRef(true);
  const aktifAnim = useRef<Animated.CompositeAnimation | null>(null);

  // Pan handler'ları bir kez kurulur; güncel prop'lara bu ref üzerinden bakar.
  const guncel = useRef({ onSecim, onOnizleme, devreDisi, jestGenisligi });
  useLayoutEffect(() => {
    guncel.current = { onSecim, onOnizleme, devreDisi, jestGenisligi };
  });

  // Ekran kapanırken süren animasyonu durdurur.
  useEffect(() => {
    bagliRef.current = true;
    return () => {
      bagliRef.current = false;
      aktifAnim.current?.stop();
      aktifAnim.current = null;
    };
  }, []);

  // Yeni kart gelince kilit ve konum sıfırlanır, giriş animasyonu oynar.
  useEffect(() => {
    aktifAnim.current?.stop();
    aktifAnim.current = null;
    kilitli.current = false;
    esikVerildi.current = false;
    sonYon.current = null;
    ilerleme.setValue(0);
    giris.setValue(0);
    const anim = Animated.timing(giris, {
      toValue: 1,
      duration: 340,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: YEREL_SURUCU,
    });
    anim.start();
    return () => anim.stop();
  }, [kartAnahtari, ilerleme, giris]);

  // Kartı seçilen tarafa uçurur; animasyon bitince kararı bildirir.
  const ucur = useCallback(
    (yon: Yon, sure: number) => {
      if (kilitli.current) return;
      kilitli.current = true;
      guncel.current.onOnizleme(yon);
      aktifAnim.current?.stop();
      const anim = Animated.timing(ilerleme, {
        toValue: yon === 'sag' ? 2.2 : -2.2,
        duration: sure,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: YEREL_SURUCU,
      });
      aktifAnim.current = anim;
      anim.start(({ finished }) => {
        if (aktifAnim.current === anim) aktifAnim.current = null;
        if (!finished || !bagliRef.current) return;
        // Kart görünmez olur, yeni kart gelince giriş animasyonu yeniden oynar.
        giris.setValue(0);
        ilerleme.setValue(0);
        guncel.current.onSecim(yon);
      });
    },
    [ilerleme, giris],
  );

  // Sürükleme hareketini yöneten PanResponder.
  const pan = useMemo(() => {
    const birak: PanResponderCallbacks['onPanResponderRelease'] = (_, { dx }) => {
      if (kilitli.current) return;
      const v = ilerlemeHesapla(dx, guncel.current.jestGenisligi);
      if (!guncel.current.devreDisi && esikAsildi(v)) {
        ucur(v > 0 ? 'sag' : 'sol', 200);
        return;
      }
      // Eşiğin altında kaldı: yerine döner.
      aktifAnim.current?.stop();
      const yay = Animated.spring(ilerleme, { toValue: 0, bounciness: 10, useNativeDriver: YEREL_SURUCU });
      aktifAnim.current = yay;
      yay.start(() => {
        if (aktifAnim.current === yay) aktifAnim.current = null;
      });
      sonYon.current = null;
      esikVerildi.current = false;
      guncel.current.onOnizleme(null);
    };
    const hareketler: PanResponderCallbacks = {
      onMoveShouldSetPanResponder: (_, g) =>
        !kilitli.current && !guncel.current.devreDisi && Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => ilerleme.stopAnimation(),
      onPanResponderMove: (_, g) => {
        if (kilitli.current) return;
        const v = ilerlemeHesapla(g.dx, guncel.current.jestGenisligi);
        ilerleme.setValue(v);
        const yon = onizlemeYonu(v);
        if (yon !== sonYon.current) {
          sonYon.current = yon;
          guncel.current.onOnizleme(yon);
        }
        // Eşiğe ilk varışta hafif titreşim — bir kez.
        if (Math.abs(v) >= ESIK_ILERLEME && !esikVerildi.current) {
          esikVerildi.current = true;
          Titresim.hafif();
        } else if (Math.abs(v) < ESIK_ILERLEME * 0.7) {
          esikVerildi.current = false;
        }
      },
      onPanResponderRelease: birak,
      onPanResponderTerminate: birak,
    };
    // eslint-disable-next-line react-hooks/refs -- PanResponder geri çağrıları saklar, ref'ler yalnızca dokunma sırasında okunur.
    return PanResponder.create(hareketler);
  }, [ilerleme, ucur]);

  // Kart alanı ölçülünce saklanır (değişmediyse yeniden çizim yok).
  function alanOlculdu(e: LayoutChangeEvent) {
    const { width: w, height: h } = e.nativeEvent.layout;
    alanKoy((o) => (o.w === w && o.h === h ? o : { w, h }));
  }

  // Alttaki ok düğmeleri sürüklemeyle aynı kararı verir.
  function dugmeyeBasildi(yon: Yon) {
    if (kilitli.current || devreDisi) return;
    ucur(yon, 260);
  }

  // Alana sığacak en büyük kart boyutu.
  const kw = Math.max(0, Math.min(alan.w, alan.h * KART_ORANI));
  const kh = kw / KART_ORANI;

  // Tek ilerleme değerinden türetilen dönüş, kayma, giriş ve etiket görünürlüğü.
  const aci = ilerleme.interpolate({ inputRange: [-1, 1], outputRange: [`-${MAKS_ACI}deg`, `${MAKS_ACI}deg`] });
  const kaydirX = ilerleme.interpolate({ inputRange: [-1, 1], outputRange: [-0.55 * jestGenisligi, 0.55 * jestGenisligi] });
  const egimY = ilerleme.interpolate({ inputRange: [-1.4, 0, 1.4], outputRange: [17, 0, 17], extrapolate: 'extend' });
  const girisY = giris.interpolate({ inputRange: [0, 1], outputRange: [26, 0] });
  const olcek = giris.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });
  const solGuc = ilerleme.interpolate({ inputRange: [-ESIK_ILERLEME, 0], outputRange: [1, 0], extrapolate: 'clamp' });
  const sagGuc = ilerleme.interpolate({ inputRange: [0, ESIK_ILERLEME], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <View style={stiller.kok}>
      <View style={stiller.alan} onLayout={alanOlculdu}>
        {kw > 0 ? (
          <View style={{ width: kw, height: kh }}>
            {/* Destenin kalanı: iki hayalet kart, "arkada daha çok karar var" der. */}
            {[
              { kayma: 24, olcek: 0.9, opaklik: 0.45 },
              { kayma: 12, olcek: 0.955, opaklik: 1 },
            ].map((h) => (
              <View
                key={h.kayma}
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  stiller.hayalet,
                  { opacity: h.opaklik, transform: [{ translateY: h.kayma }, { scale: h.olcek }] },
                ]}
              />
            ))}
            <Animated.View
              {...pan.panHandlers}
              style={[
                StyleSheet.absoluteFill,
                {
                  opacity: giris,
                  transform: [{ translateX: kaydirX }, { translateY: Animated.add(egimY, girisY) }, { scale: olcek }, { rotate: aci }],
                },
              ]}
            >
              <KartYuzu
                karakterAnahtari={kart.karakter}
                karakterAdi={karakterAdi}
                metin={kart.metin}
                portre={portre}
                mekan={mekan}
                ilerleme={ilerleme}
                dil={dil}
              />
              {/* Riskli taraf işareti: "burada kumar var" der, olasılık vermez. */}
              {kart.sol.riskli ? <RiskIsareti taraf="sol" etiket={riskliEtiketi} /> : null}
              {kart.sag.riskli ? <RiskIsareti taraf="sag" etiket={riskliEtiketi} /> : null}
            </Animated.View>
          </View>
        ) : null}
      </View>

      <View style={stiller.alt}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={erisimSol}
          accessibilityState={{ disabled: devreDisi }}
          onPress={() => dugmeyeBasildi('sol')}
          style={({ pressed }) => [stiller.dugme, pressed && stiller.basili]}
        >
          <MaterialCommunityIcons name="chevron-left" size={26} color={Renk.metin} />
        </Pressable>
        <View style={stiller.etiketler} pointerEvents="none">
          <Animated.Text style={[stiller.etiket, stiller.etiketSol, { opacity: solGuc }]} numberOfLines={2}>
            {kart.sol.etiket}
          </Animated.Text>
          <Animated.Text style={[stiller.etiket, stiller.etiketSag, { opacity: sagGuc }]} numberOfLines={2}>
            {kart.sag.etiket}
          </Animated.Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={erisimSag}
          accessibilityState={{ disabled: devreDisi }}
          onPress={() => dugmeyeBasildi('sag')}
          style={({ pressed }) => [stiller.dugme, pressed && stiller.basili]}
        >
          <MaterialCommunityIcons name="chevron-right" size={26} color={Renk.metin} />
        </Pressable>
      </View>
    </View>
  );
}

// Riskli seçimi gösteren köşedeki "?" rozeti.
function RiskIsareti({ taraf, etiket }: { taraf: Yon; etiket: string }) {
  return (
    <View
      accessible
      accessibilityLabel={etiket}
      style={[stiller.risk, taraf === 'sol' ? { left: 14 } : { right: 14 }]}
    >
      <Text style={stiller.riskYazi}>?</Text>
    </View>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  kok: { flex: 1, alignSelf: 'stretch' },
  alan: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hayalet: { backgroundColor: Renk.yuzeyUst, borderColor: Renk.cizgi, borderWidth: 3, borderRadius: 0 },
  risk: {
    position: 'absolute',
    top: 14,
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Renk.zemin,
    borderColor: Renk.vurgu,
    borderWidth: 3,
    borderRadius: 0,
  },
  riskYazi: { color: Renk.vurgu, fontSize: 17, fontWeight: '700' },
  alt: { flexDirection: 'row', alignItems: 'center', gap: Bosluk.m, minHeight: 48, marginTop: Bosluk.m },
  dugme: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(16,20,31,0.7)',
    borderColor: Renk.cizgi,
    borderWidth: 2,
    borderRadius: 0,
  },
  basili: { opacity: 0.7, transform: [{ translateY: 2 }] },
  etiketler: { flex: 1, justifyContent: 'center', minHeight: 44 },
  etiket: { ...Yazi.etiket, position: 'absolute', left: 0, right: 0, textShadowColor: '#000', textShadowRadius: 4 },
  etiketSol: { textAlign: 'left' },
  etiketSag: { textAlign: 'right' },
});
