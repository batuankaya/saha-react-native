/**
 * Oyun ekranı (tam ekran stack): mekan zemini + bar şeridi + sürüklenebilir kart + yaş çizgisi; sonuç katmanı,
 * penaltı ve bitiş ekranı bunun üstünde. Ayarlar ve çıkış (onaylı) üst satırda; Android geri tuşu aynı onaya bağlı.
 */
import { useCallback, useEffect, useMemo } from 'react';
import { ActivityIndicator, Animated, BackHandler, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAnimasyonDegeri } from '@/hooks/useAnimasyonDegeri';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Titresim } from '@/ayar/titresim';
import { useAyarlar } from '@/baglam/AyarBaglami';
import { Dugme, onayIste } from '@/bilesenler/ortak';
import { BarSeridi } from '@/bilesenler/oyun/BarSeridi';
import { BitisEkrani } from '@/bilesenler/oyun/BitisEkrani';
import { YEREL_SURUCU } from '@/bilesenler/oyun/ortak';
import { PenaltiEkrani } from '@/bilesenler/oyun/PenaltiEkrani';
import { SonucKatmani } from '@/bilesenler/oyun/SonucKatmani';
import { SuruklenebilirKart } from '@/bilesenler/oyun/SuruklenebilirKart';
import { buyut, parlayanBarlar, yasOrani, yasSatiri } from '@/hooks/oyunMantik';
import type { OyunModu } from '@/hooks/oyunKayit';
import { useOyun } from '@/hooks/useOyun';
import { oyunMetin } from '@/metinler/oyun';
import { bulunulanYerAdi, karakterAdi, karakterGorseli, mekanGorseli } from '@/veri';
import { Bosluk, Renk, Yazi } from '@/tema';

// Yaş çizgisindeki parça sayısı.
const YAS_PARCASI = 15;
/** Üst perde: bar ikonları hareketli sahnenin üstünde kaybolmasın diye tepeden inen koyu bantlar. */
const PERDE_BANTLARI = [0.88, 0.7, 0.52, 0.34, 0.18, 0.06];

// Adres parametresinden gelen modu doğrular; tanınmayan değer "yeni" sayılır.
function modCoz(ham: string | undefined): OyunModu {
  return ham === 'devam' || ham === 'gunluk' ? ham : 'yeni';
}

/** Oyun ekranı bileşeni. */
export default function OyunEkrani() {
  const parametre = useLocalSearchParams<{ mod?: string; oyuncuAdi?: string }>();
  const { dil } = useAyarlar();
  const m = oyunMetin(dil);
  const o = useOyun({ mod: modCoz(parametre.mod), oyuncuAdi: parametre.oyuncuAdi ?? '' });
  const { durum, veri } = o;
  // ilerleme: kart sürüklemesi; sarsinti / sarsintiGucu: sakatlıkta ekran titremesinin zamanı ve şiddeti.
  const ilerleme = useAnimasyonDegeri(0);
  const sarsinti = useAnimasyonDegeri(0);
  const sarsintiGucu = useAnimasyonDegeri(0);

  // Menüye dönüş ve onay isteyen çıkış.
  const menuyeDon = useCallback(() => router.replace('/'), []);
  const cikisIste = useCallback(() => {
    onayIste(m.cikisBaslik, m.cikisMesaj, m.cikisOnay, m.vazgec, menuyeDon, false);
  }, [m, menuyeDon]);

  // Android geri tuşu: oyun sürerken çıkış onayı, bitince doğrudan menü. Penaltı kendi geri tuşunu yönetir.
  useEffect(() => {
    const abone = BackHandler.addEventListener('hardwareBackPress', () => {
      if (durum.penalti) return true;
      if (durum.asama === 'oynuyor') cikisIste();
      else menuyeDon();
      return true;
    });
    return () => abone.remove();
  }, [durum.penalti, durum.asama, cikisIste, menuyeDon]);

  // Sakatlıkta kısa ekran sarsıntısı, şiddete göre yoğunlaşır.
  useEffect(() => {
    if (durum.sakatlikSayaci === 0) return;
    const guc =
      durum.sakatlikSiddeti === 'kariyer_sonu' ? 1 : durum.sakatlikSiddeti === 'agir' ? 0.8 : durum.sakatlikSiddeti === 'orta' ? 0.5 : 0.28;
    sarsintiGucu.setValue(guc);
    sarsinti.setValue(0);
    if (guc >= 0.5) Titresim.agir();
    else Titresim.orta();
    const anim = Animated.timing(sarsinti, { toValue: 1, duration: 520, useNativeDriver: YEREL_SURUCU });
    anim.start();
    return () => anim.stop();
  }, [durum.sakatlikSayaci, durum.sakatlikSiddeti, sarsinti, sarsintiGucu]);

  // Eğilen seçimin etkileyeceği barlar.
  const kart = durum.kart;
  const parlayan = useMemo(() => parlayanBarlar(kart, durum.onizleme), [kart, durum.onizleme]);

  // Görseller motorun o anki bölge durumundan seçilir; kart değişince yeniden hesaplanır.
  const gorseller = useMemo(() => {
    if (!kart) return { portre: null, mekan: null, yer: '' };
    return {
      portre: karakterGorseli(veri, kart.karakter, durum.bolge),
      mekan: mekanGorseli(veri, kart.mekan, durum.bolge),
      yer: buyut(bulunulanYerAdi(veri, durum.bolge), dil),
    };
  }, [veri, kart, durum.bolge, dil]);

  // Sarsıntının yatay kayması.
  const sarsintiX = Animated.multiply(
    sarsinti.interpolate({
      inputRange: [0, 0.14, 0.28, 0.42, 0.57, 0.71, 0.85, 1],
      outputRange: [0, 13, -13, 10, -8, 5, -2, 0],
    }),
    sarsintiGucu,
  );

  // ------------------------------------------------------------ bitiş / yükleme
  if (durum.asama === 'bitti') {
    return (
      <SafeAreaView style={stiller.kokDuz}>
        <BitisEkrani
          m={m}
          emeklilik={o.son?.tip === 'emeklilik'}
          baslik={o.son?.baslik ?? null}
          metin={o.son?.metin ?? ''}
          yas={Math.floor(durum.yas)}
          kartSayisi={durum.kartSayisi}
          basarimAdlari={o.basarimAdlari}
          kayit={durum.kayit}
          onTekrarDene={o.kaydiTekrarla}
          onYeni={o.yeniKariyer}
          onMenu={menuyeDon}
          onKariyerler={() => router.replace('/kariyerler')}
        />
      </SafeAreaView>
    );
  }

  if (durum.asama === 'yukleniyor') {
    return (
      <View style={[stiller.kokDuz, stiller.ortala]} accessibilityRole="progressbar" accessibilityLabel={m.yukleniyor}>
        <ActivityIndicator size="large" color={Renk.vurgu} />
        <Text style={Yazi.kucuk}>{m.yukleniyor}</Text>
      </View>
    );
  }

  if (durum.asama === 'havuzBos' || !kart) {
    return (
      <View style={[stiller.kokDuz, stiller.ortala]}>
        <Text style={stiller.havuz}>{m.havuzTukendi}</Text>
        <Dugme etiket={m.menuyeDon} varyant="ikincil" onPress={menuyeDon} />
      </View>
    );
  }

  // Ekranda gösterilecek tam yaş, yaş çizgisinin doluluğu ve kartın kilitli olup olmadığı.
  const yas = Math.floor(durum.yas);
  const doluParca = Math.round(yasOrani(durum.yas) * YAS_PARCASI);
  const secimAcik = durum.sonuc !== null || durum.penalti !== null;

  return (
    <View style={stiller.kok}>
      {/* Zemin: kartın mekânı arkada duran sahne; üstte okunurluk karartması ve tepeden inen perde. */}
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {gorseller.mekan ? <Image source={gorseller.mekan} style={stiller.zemin} resizeMode="cover" accessibilityIgnoresInvertColors /> : null}
        <View style={[StyleSheet.absoluteFill, { backgroundColor: Renk.zemin, opacity: gorseller.mekan ? 0.55 : 1 }]} />
        {gorseller.mekan ? (
          <View style={stiller.perde}>
            {PERDE_BANTLARI.map((a) => (
              <View key={a} style={[stiller.bant, { backgroundColor: Renk.zemin, opacity: a }]} />
            ))}
          </View>
        ) : null}
      </View>

      {/* Sakatlıkta sarsılan asıl içerik. */}
      <Animated.View style={[stiller.kapsam, { transform: [{ translateX: sarsintiX }] }]}>
        <SafeAreaView style={stiller.guvenli}>
          <View style={stiller.sutun}>
            <View style={stiller.ustSatir}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={m.ayarlar}
                hitSlop={10}
                onPress={() => router.push('/ayarlar')}
                style={stiller.ikonDugme}
              >
                <MaterialCommunityIcons name="cog" size={20} color={Renk.metinSolgun} />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={m.cikis} hitSlop={10} onPress={cikisIste} style={stiller.ikonDugme}>
                <MaterialCommunityIcons name="exit-to-app" size={20} color={Renk.metinSolgun} />
              </Pressable>
            </View>

            <BarSeridi
              degerler={durum.barlar}
              parlayan={parlayan}
              ilerleme={ilerleme}
              uyari={durum.uyari}
              etiket={m.gostergeler}
            />

            <View style={stiller.kartAlani}>
              <SuruklenebilirKart
                kart={kart}
                kartAnahtari={durum.kartAnahtari}
                karakterAdi={karakterAdi(veri, kart.karakter)}
                portre={gorseller.portre}
                mekan={gorseller.mekan}
                ilerleme={ilerleme}
                onSecim={o.sec}
                onOnizleme={o.onizlemeKoy}
                devreDisi={secimAcik}
                erisimSol={m.secimSol + m.secimAcikla(kart.sol.etiket)}
                erisimSag={m.secimSag + m.secimAcikla(kart.sag.etiket)}
                riskliEtiketi={m.riskli}
                dil={dil}
              />
            </View>

            {/* Yaş yazısı ve altında kariyerin ne kadarının yürüdüğünü gösteren ince çizgi: bar değil, takvim. */}
            <Text style={stiller.yas} accessibilityLabel={`${m.yasCizgisi}, ${yasSatiri(m.yasEtiketi(yas), gorseller.yer)}`}>
              {yasSatiri(m.yasEtiketi(yas), gorseller.yer)}
            </Text>
            <View style={stiller.yasCizgisi} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {Array.from({ length: YAS_PARCASI }, (_, i) => (
                <View key={i} style={[stiller.yasParca, i < doluParca && stiller.yasParcaDolu]} />
              ))}
            </View>
          </View>
        </SafeAreaView>
      </Animated.View>

      {/* Kararın üstüne açılan katmanlar: sonuç ve penaltı. */}
      {durum.sonuc ? <SonucKatmani sonuc={durum.sonuc} m={m} onDevam={o.sonucuKapat} /> : null}

      {durum.penalti ? (
        <PenaltiEkrani
          baslik={durum.penalti.mini.baslik}
          yetenek={durum.barlar.yetenek ?? 50}
          m={m}
          dil={dil}
          onSonuc={o.penaltiBitti}
        />
      ) : null}
    </View>
  );
}

// Ekranın stilleri.
const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  kokDuz: { flex: 1, backgroundColor: Renk.zemin },
  ortala: { alignItems: 'center', justifyContent: 'center', gap: Bosluk.l, padding: Bosluk.xl },
  havuz: { color: Renk.metinSolgun, textAlign: 'center' },
  zemin: { width: '100%', height: '100%' },
  perde: { position: 'absolute', top: 0, left: 0, right: 0 },
  bant: { height: 38 },
  kapsam: { flex: 1 },
  guvenli: { flex: 1, alignItems: 'center' },
  sutun: { flex: 1, width: '100%', maxWidth: 460, paddingHorizontal: Bosluk.l + 4, paddingTop: Bosluk.s, paddingBottom: Bosluk.l },
  ustSatir: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', height: 34 },
  ikonDugme: { padding: 6 },
  kartAlani: { flex: 1, marginTop: Bosluk.l },
  yas: { ...Yazi.kucuk, textAlign: 'center', letterSpacing: 2.4, fontWeight: '700', marginTop: Bosluk.s },
  yasCizgisi: { flexDirection: 'row', gap: 2, width: 120, height: 4, alignSelf: 'center', marginTop: Bosluk.s },
  yasParca: { flex: 1, backgroundColor: Renk.barBos },
  yasParcaDolu: { backgroundColor: Renk.vurgu },
});
