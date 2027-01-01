/**
 * Vitrinin teknik sekmesi: rota haritası, canlı router bilgisi ve uygulamanın kullandığı
 * React Native bileşenlerinin küçük çalışan örnekleri.
 */
import { useMemo, useState } from 'react';
import { Animated, FlatList, Modal, PanResponder, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams, usePathname, useSegments } from 'expo-router';

import { Dugme, GirisAlani, Ikon, Kutu, onayIste } from '@/bilesenler/ortak';
import { useAnimasyonDegeri } from '@/hooks/useAnimasyonDegeri';
import { Bosluk, Renk, Yazi } from '@/tema';
import { Bolum } from './Bolum';

/** Haritadaki tek satır: girinti, dosya ve gezinme türü. */
interface RotaSatiri {
  derinlik: number;
  dosya: string;
  tur: string;
}

const ROTALAR: RotaSatiri[] = [
  { derinlik: 0, dosya: '_layout', tur: 'Stack + Stack.Protected' },
  { derinlik: 1, dosya: '(auth)', tur: 'Stack · oturum yoksa' },
  { derinlik: 2, dosya: 'giris', tur: '/giris' },
  { derinlik: 2, dosya: 'kayit', tur: '/kayit' },
  { derinlik: 2, dosya: 'dogrula', tur: '/dogrula?eposta=' },
  { derinlik: 1, dosya: '(sekmeler)', tur: 'Tabs · oturum varsa' },
  { derinlik: 2, dosya: 'index', tur: '/' },
  { derinlik: 2, dosya: 'kariyerler', tur: '/kariyerler' },
  { derinlik: 2, dosya: 'basarimlar', tur: '/basarimlar' },
  { derinlik: 2, dosya: 'profil', tur: '/profil' },
  { derinlik: 1, dosya: 'oyun', tur: 'fade · /oyun?mod=' },
  { derinlik: 1, dosya: 'kariyer/[id]', tur: 'sağdan kayar · dinamik' },
  { derinlik: 1, dosya: 'ayarlar', tur: 'modal · alttan açılır' },
];

const LISTE = ['Sokak', 'Altyapı', 'Profesyonel', 'Yıldız', 'Emeklilik'];

export function TeknikVitrin() {
  const yol = usePathname();
  const parcalar = useSegments();
  const { deneme } = useLocalSearchParams<{ deneme?: string }>();
  const sayi = Number(deneme) || 0;

  const [acik, acikKoy] = useState(true);
  const [pencere, pencereKoy] = useState(false);
  const [metin, metinKoy] = useState('');
  const [basma, basmaKoy] = useState(0);
  const [onay, onayKoy] = useState(false);

  return (
    <>
      <Bolum ad="Rota haritası" aciklama="Expo Router: src/app altındaki dosyalar ekrandır" nerede="src/app">
        <Kutu style={stiller.harita}>
          {ROTALAR.map((r) => (
            <View key={`${r.derinlik}-${r.dosya}`} style={[stiller.rota, { paddingLeft: r.derinlik * Bosluk.l }]}>
              <Text style={[stiller.dosya, r.derinlik < 2 && stiller.dizin]}>{r.dosya}</Text>
              <Text style={stiller.tur}>{r.tur}</Text>
            </View>
          ))}
        </Kutu>
      </Bolum>

      <Bolum ad="Canlı router" aciklama="Bu sayfanın adresinden okunan değerler" nerede="oyun, kariyer/[id], dogrula (useLocalSearchParams)">
        <Kutu style={stiller.harita}>
          <Satir ad="usePathname" deger={yol} />
          <Satir ad="useSegments" deger={JSON.stringify(parcalar)} />
          <Satir ad="useLocalSearchParams" deger={`deneme = ${deneme ?? 'yok'}`} />
        </Kutu>
        <Dugme etiket="PARAMETREYİ ARTIR" onPress={() => router.setParams({ deneme: String(sayi + 1) })} />
        <Dugme etiket="router.push('/giris')" varyant="ikincil" onPress={() => router.push('/giris')} />
      </Bolum>

      <Bolum ad="Pressable" aciklama="Dokunma alanı, basılıyken rengi değişir" nerede="Dugme, SuruklenebilirKart, PenaltiEkrani, menü, ayarlar">
        <Pressable
          accessibilityRole="button"
          onPress={() => basmaKoy((n) => n + 1)}
          style={({ pressed }) => [stiller.basilan, pressed && stiller.basili]}
        >
          <Text style={Yazi.govde}>Basıldı: {basma}</Text>
        </Pressable>
      </Bolum>

      <Bolum ad="TextInput" aciklama="Kontrollü metin girişi" nerede="GirisAlani">
        <GirisAlani etiket="Yaz" value={metin} onChangeText={metinKoy} placeholder="Yazdıkça sayılır" />
        <Text style={stiller.tur}>{metin.length} karakter</Text>
      </Bolum>

      <Bolum ad="Switch" aciklama="Aç / kapat" nerede="ayarlar, kariyer/[id]">
        <View style={stiller.yatay}>
          <Text style={Yazi.govde}>{acik ? 'Açık' : 'Kapalı'}</Text>
          <Switch
            accessibilityLabel="Örnek anahtar"
            value={acik}
            onValueChange={acikKoy}
            trackColor={{ false: Renk.barBos, true: Renk.vurgu }}
            thumbColor={Renk.metin}
          />
        </View>
      </Bolum>

      <Bolum ad="FlatList" aciklama="Uzun listeler için; burada yatay örnek" nerede="kariyerler (RefreshControl ile), basarimlar">
        <FlatList
          horizontal
          data={LISTE}
          keyExtractor={(oge) => oge}
          contentContainerStyle={stiller.liste}
          renderItem={({ item, index }) => (
            <Kutu style={stiller.oge}>
              <Text style={stiller.tur}>{index + 1}</Text>
              <Text style={Yazi.govde}>{item}</Text>
            </Kutu>
          )}
        />
      </Bolum>

      <Bolum ad="Modal" aciklama="Ekranın üstünde açılan pencere" nerede="menü, PenaltiEkrani">
        <Dugme etiket="MODAL AÇ" onPress={() => pencereKoy(true)} />
        <Modal visible={pencere} transparent animationType="fade" onRequestClose={() => pencereKoy(false)}>
          <View style={stiller.perde}>
            <Kutu vurgulu style={stiller.pencere}>
              <Text style={Yazi.baslik}>MODAL</Text>
              <Text style={Yazi.govde}>Android geri tuşu onRequestClose ile kapatır.</Text>
              <Dugme etiket="KAPAT" onPress={() => pencereKoy(false)} />
            </Kutu>
          </View>
        </Modal>
      </Bolum>

      <Bolum ad="PanResponder + Animated" aciklama="Kutuyu sürükle, bırakınca yaylanıp döner" nerede="SuruklenebilirKart">
        <SuruklemeOrnegi />
      </Bolum>

      <Bolum ad="Alert" aciklama="Telefonda Alert, web'de window.confirm" nerede="onayIste">
        <Dugme
          etiket={onay ? 'ONAYLANDI' : 'ONAY SOR'}
          varyant="tehlike"
          onPress={() => onayIste('Örnek onay', 'Hiçbir şey silinmez.', 'Onayla', 'Vazgeç', () => onayKoy(true))}
        />
      </Bolum>

      <Bolum ad="Ekranda görünmeyenler" aciklama="Yerleşim ve donanım davranışları">
        <Kutu style={stiller.harita}>
          <Satir ad="SafeAreaView" deger="Çentik ve alt çubuk boşluğu" />
          <Satir ad="KeyboardAvoidingView" deger="Klavye açılınca formu kaydırır" />
          <Satir ad="RefreshControl" deger="Listeyi çekip yenileme (telefon)" />
          <Satir ad="BackHandler" deger="Oyunda Android geri tuşu" />
          <Satir ad="useFocusEffect" deger="Ekrana dönünce veriyi yeniler" />
        </Kutu>
      </Bolum>
    </>
  );
}

/** Solda API adı, sağda değeri. */
function Satir({ ad, deger }: { ad: string; deger: string }) {
  return (
    <View style={stiller.rota}>
      <Text style={stiller.dosya}>{ad}</Text>
      <Text style={stiller.tur}>{deger}</Text>
    </View>
  );
}

/** Yatay sürüklenen küçük kutu; asıl kartla aynı API'leri kullanır. */
function SuruklemeOrnegi() {
  const x = useAnimasyonDegeri(0);
  const pan = useMemo(() => {
    const don = () => Animated.spring(x, { toValue: 0, useNativeDriver: Platform.OS !== 'web' }).start();
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => x.stopAnimation(),
      onPanResponderMove: (_, g) => x.setValue(Math.max(-140, Math.min(140, g.dx))),
      onPanResponderRelease: don,
      onPanResponderTerminate: don,
    });
  }, [x]);
  const donus = x.interpolate({ inputRange: [-140, 140], outputRange: ['-12deg', '12deg'] });

  return (
    <View style={stiller.saha}>
      <Animated.View {...pan.panHandlers} style={[stiller.top, { transform: [{ translateX: x }, { rotate: donus }] }]}>
        <Ikon ad="yetenek" boyut={36} renk={Renk.zemin} />
      </Animated.View>
    </View>
  );
}

const stiller = StyleSheet.create({
  harita: { gap: Bosluk.s },
  rota: { flexDirection: 'row', justifyContent: 'space-between', gap: Bosluk.m },
  dosya: { ...Yazi.govde, flexShrink: 0 },
  dizin: { color: Renk.vurgu, fontWeight: '700' },
  tur: { ...Yazi.kucuk, letterSpacing: 0, flexShrink: 1, textAlign: 'right' },
  basilan: { padding: Bosluk.l, alignItems: 'center', borderWidth: 2, borderColor: Renk.cizgi, backgroundColor: Renk.yuzey },
  basili: { backgroundColor: Renk.yuzeyUst, borderColor: Renk.vurgu },
  yatay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  liste: { gap: Bosluk.s },
  oge: { width: 130, gap: Bosluk.xs, alignItems: 'flex-start' },
  perde: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Bosluk.xl, backgroundColor: 'rgba(0,0,0,0.7)' },
  pencere: { width: '100%', maxWidth: 380, gap: Bosluk.l },
  saha: { height: 120, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: Renk.cizgi, overflow: 'hidden' },
  top: { width: 72, height: 72, alignItems: 'center', justifyContent: 'center', backgroundColor: Renk.vurgu },
});
