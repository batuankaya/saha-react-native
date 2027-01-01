/**
 * Başarımlar: tanımlar JSON'dan, açılanlar `saha:basarimlar:<id>`'dan. Açık satır vurgulu; kilitli satırda
 * ipucu görünür. Sayaç ("7 / 19") serbest bilgi.
 */
import { useCallback, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { oyunAnahtarlari } from '@/ayar/anahtarlar';
import { useAuth } from '@/baglam/AuthBaglami';
import { useAyarlar, useMetin } from '@/baglam/AyarBaglami';
import { BosDurum, Ikon, Kutu } from '@/bilesenler/ortak';
import { useBasarimTanimlari } from '@/hooks/useBasarimTanimlari';
import { Bosluk, Renk, Yazi } from '@/tema';

// Saklanan açılmış başarım id'lerini çözer; bozuksa boş liste.
function acilanlariCoz(ham: string | null): string[] {
  if (!ham) return [];
  try {
    const v: unknown = JSON.parse(ham);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

/** Başarımlar sekmesi. */
export default function Basarimlar() {
  const { kullanici } = useAuth();
  const m = useMetin();
  const { dil } = useAyarlar();
  const tanimlar = useBasarimTanimlari(dil);
  // Açılmış başarımların id'leri.
  const [acilan, acilanKoy] = useState<string[]>([]);

  // Sekmeye her dönüldüğünde açılanları cihazdan yeniden okur.
  useFocusEffect(
    useCallback(() => {
      let iptal = false;
      if (!kullanici) return;
      AsyncStorage.getItem(oyunAnahtarlari(kullanici.id).basarimlar)
        .then((ham) => {
          if (!iptal) acilanKoy(acilanlariCoz(ham));
        })
        .catch(() => {
          if (!iptal) acilanKoy([]);
        });
      return () => {
        iptal = true;
      };
    }, [kullanici]),
  );

  const acikSayi = tanimlar.filter((t) => acilan.includes(t.id)).length;

  return (
    <SafeAreaView style={stiller.kok} edges={['top']}>
      <View style={stiller.ust}>
        <Text style={stiller.baslik} accessibilityRole="header">{m.basarimlarBaslikSekme}</Text>
        <Text style={stiller.sayac}>{m.basarimSayaci(acikSayi, tanimlar.length)}</Text>
      </View>
      <FlatList
        data={tanimlar}
        keyExtractor={(t) => t.id}
        contentContainerStyle={stiller.liste}
        ListEmptyComponent={<BosDurum baslik={m.basarimlarBaslikSekme} />}
        renderItem={({ item }) => {
          const acik = acilan.includes(item.id);
          return (
            <Kutu vurgulu={acik} style={[stiller.satir, !acik && stiller.kilitli]}>
              <Ikon ad={acik ? 'yildiz' : 'kilit'} boyut={24} renk={acik ? Renk.vurgu : Renk.metinSolgun} />
              <View style={stiller.govde}>
                <Text style={[stiller.ad, !acik && stiller.adKilitli]}>{acik ? item.ad : m.basarimKilitli}</Text>
                <Text style={stiller.ipucu}>{item.ipucu}</Text>
              </View>
            </Kutu>
          );
        }}
      />
    </SafeAreaView>
  );
}

// Ekranın stilleri.
const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  ust: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', padding: Bosluk.l },
  baslik: Yazi.baslik,
  sayac: { ...Yazi.baslik, fontSize: 18, color: Renk.vurgu },
  liste: { paddingHorizontal: Bosluk.l, paddingBottom: Bosluk.xxl, gap: Bosluk.m },
  satir: { flexDirection: 'row', alignItems: 'center', gap: Bosluk.m },
  kilitli: { opacity: 0.8 },
  govde: { flex: 1, gap: 2 },
  ad: { ...Yazi.etiket, fontWeight: '800' },
  adKilitli: { color: Renk.metinSolgun },
  ipucu: { ...Yazi.govde, color: Renk.metinSolgun },
});
