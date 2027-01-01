/** Profil: kullanıcı adı, sunucudan gelen kariyer istatistikleri (useMemo ile), ayarlar ve çıkış. */
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/baglam/AuthBaglami';
import { useMetin } from '@/baglam/AyarBaglami';
import { Dugme, HataKutusu, Kutu, YuklemeGostergesi, onayIste } from '@/bilesenler/ortak';
import { useKariyerler } from '@/hooks/useKariyerler';
import { Bosluk, Renk, Yazi } from '@/tema';

/** Profil sekmesi. */
export default function Profil() {
  const m = useMetin();
  const { kullanici, cikisYap } = useAuth();
  const { istatistik, yukleniyor, hata, yenile } = useKariyerler();

  // Yan yana gösterilen istatistik kutuları.
  const kartlar: { etiket: string; deger: number }[] = [
    { etiket: m.toplamKariyer, deger: istatistik.toplam },
    { etiket: m.enUzunYas, deger: Math.floor(istatistik.enUzunYas) },
    { etiket: m.favoriSayisi, deger: istatistik.favori },
  ];

  return (
    <SafeAreaView style={stiller.kok} edges={['top']}>
      <ScrollView contentContainerStyle={stiller.icerik}>
        <Text style={stiller.baslik} accessibilityRole="header">{m.profilBaslik}</Text>
        <Kutu vurgulu>
          <Text style={stiller.kullanici}>{kullanici?.kullaniciAdi}</Text>
        </Kutu>

        <Text style={stiller.bolum}>{m.istatistik}</Text>
        {hata ? <HataKutusu mesaj={hata} tekrarEtiketi={m.tekrarDene} onTekrar={yenile} /> : null}
        {yukleniyor ? (
          <View style={stiller.yukleme}>
            <YuklemeGostergesi />
          </View>
        ) : (
          <View style={stiller.kartSatiri}>
            {kartlar.map((k) => (
              <Kutu key={k.etiket} style={stiller.kart}>
                <Text style={stiller.kartDeger}>{k.deger}</Text>
                <Text style={stiller.kartEtiket}>{k.etiket}</Text>
              </Kutu>
            ))}
          </View>
        )}

        <View style={stiller.dugmeler}>
          <Dugme etiket={m.ayarlar} varyant="ikincil" onPress={() => router.push('/ayarlar')} />
          <Dugme
            etiket={m.cikisYap}
            varyant="tehlike"
            onPress={() => onayIste(m.cikisOnayBaslik, m.cikisOnayMetin, m.cikisYap, m.vazgec, () => void cikisYap())}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  icerik: { padding: Bosluk.l, gap: Bosluk.l, paddingBottom: Bosluk.xxl },
  baslik: Yazi.baslik,
  kullanici: { ...Yazi.baslik, fontSize: 24, color: Renk.vurgu },
  bolum: { ...Yazi.kucuk, fontWeight: '800', letterSpacing: 2 },
  yukleme: { height: 96 },
  kartSatiri: { flexDirection: 'row', gap: Bosluk.m },
  kart: { flex: 1, alignItems: 'center', paddingHorizontal: Bosluk.s },
  kartDeger: { ...Yazi.baslik, fontSize: 30, color: Renk.vurgu },
  kartEtiket: { ...Yazi.kucuk, textAlign: 'center' },
  dugmeler: { gap: Bosluk.m, marginTop: Bosluk.l },
});
