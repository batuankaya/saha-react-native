/** Ayarlar (modal): dil, titreşim, müzik, sürüm ve yerel kayıtları silme. */
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { oyunAnahtarlari } from '@/ayar/anahtarlar';
import { useAuth } from '@/baglam/AuthBaglami';
import { useAyarlar, useMetin } from '@/baglam/AyarBaglami';
import { Dugme, Kutu, Zemin, ZeminGorseli, onayIste } from '@/bilesenler/ortak';
import type { Dil } from '@/metinler/uygulama';
import { Bosluk, Renk, Yazi } from '@/tema';

// Seçilebilir diller.
const DILLER: { id: Dil; etiket: string }[] = [
  { id: 'tr', etiket: 'TÜRKÇE' },
  { id: 'en', etiket: 'ENGLISH' },
];

/** Ayarlar ekranı bileşeni. */
export default function Ayarlar() {
  const { kullanici } = useAuth();
  const m = useMetin();
  const a = useAyarlar();
  // Yerel kayıtlar silinince onay mesajı gösterilir.
  const [silindi, silindiKoy] = useState(false);

  // Onaydan sonra bu hesabın cihazdaki kariyer ve başarım kayıtlarını siler.
  function yerelSil() {
    onayIste(m.yerelSilOnayBaslik, m.yerelSilOnayMetin, m.sil, m.vazgec, () => {
      if (!kullanici) return;
      AsyncStorage.multiRemove(Object.values(oyunAnahtarlari(kullanici.id)))
        .then(() => silindiKoy(true))
        .catch(() => undefined);
    });
  }

  return (
    <View style={stiller.kok}>
      <Zemin gorsel={ZeminGorseli.soyunma} karartma={0.62} />
      <SafeAreaView style={stiller.kok}>
        <ScrollView contentContainerStyle={stiller.icerik}>
          <Text style={stiller.baslik} accessibilityRole="header">{m.ayarlarBaslik}</Text>

          {/* Dil seçimi */}
          <Kutu style={stiller.bolum}>
            <Text style={stiller.etiket}>{m.dil}</Text>
            <View style={stiller.dilSatiri}>
              {DILLER.map((d) => (
                <Pressable
                  key={d.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: a.dil === d.id }}
                  onPress={() => a.dilDegistir(d.id)}
                  style={[stiller.dil, a.dil === d.id && stiller.dilAktif]}
                >
                  <Text style={[stiller.dilYazi, a.dil === d.id && stiller.dilYaziAktif]}>{d.etiket}</Text>
                </Pressable>
              ))}
            </View>
          </Kutu>

          {/* Titreşim ve müzik anahtarları */}
          <Kutu style={stiller.bolum}>
            <View style={stiller.anahtarSatiri}>
              <View style={stiller.anahtarMetin}>
                <Text style={stiller.etiket}>{m.titresim}</Text>
                <Text style={stiller.aciklama}>{m.titresimAciklama}</Text>
              </View>
              <Switch
                value={a.titresim}
                onValueChange={a.titresimDegistir}
                trackColor={{ false: Renk.barBos, true: Renk.vurgu }}
                thumbColor={Renk.metin}
                accessibilityLabel={m.titresim}
              />
            </View>
            <View style={stiller.anahtarSatiri}>
              <View style={stiller.anahtarMetin}>
                <Text style={stiller.etiket}>{m.muzik}</Text>
                <Text style={stiller.aciklama}>{m.muzikAciklama}</Text>
              </View>
              <Switch
                value={a.muzik}
                onValueChange={a.muzikDegistir}
                trackColor={{ false: Renk.barBos, true: Renk.vurgu }}
                thumbColor={Renk.metin}
                accessibilityLabel={m.muzik}
              />
            </View>
          </Kutu>

          {/* Yerel kayıtları silme */}
          <Kutu style={stiller.bolum}>
            <Text style={stiller.aciklama}>{m.yerelSilAciklama}</Text>
            <Dugme etiket={m.yerelSil} varyant="tehlike" onPress={yerelSil} />
            {silindi ? <Text accessibilityRole="alert" style={stiller.basari}>{m.yerelSilindi}</Text> : null}
          </Kutu>

          <Text style={stiller.surum}>
            {m.surum} {Constants.expoConfig?.version ?? '1.0.0'}
          </Text>
          <Dugme etiket={m.kapat} varyant="ikincil" onPress={() => router.back()} />
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

// Ekranın stilleri.
const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  icerik: { padding: Bosluk.l, gap: Bosluk.l, paddingBottom: Bosluk.xxl },
  baslik: Yazi.baslik,
  bolum: { gap: Bosluk.m },
  etiket: { ...Yazi.kucuk, fontWeight: '800', letterSpacing: 2, color: Renk.metin },
  aciklama: { ...Yazi.govde, color: Renk.metinSolgun },
  dilSatiri: { flexDirection: 'row', gap: Bosluk.s },
  dil: { flex: 1, alignItems: 'center', paddingVertical: Bosluk.m, borderWidth: 2, borderColor: Renk.cizgi },
  dilAktif: { borderColor: Renk.vurgu, backgroundColor: Renk.yuzeyUst },
  dilYazi: { ...Yazi.kucuk, fontWeight: '800', letterSpacing: 2 },
  dilYaziAktif: { color: Renk.vurgu },
  anahtarSatiri: { flexDirection: 'row', alignItems: 'center', gap: Bosluk.m },
  anahtarMetin: { flex: 1, gap: 2 },
  basari: { ...Yazi.govde, color: Renk.yukselis },
  surum: { ...Yazi.kucuk, textAlign: 'center' },
});
