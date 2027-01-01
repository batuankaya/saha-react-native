/**
 * Menü: yeni kariyer (oyuncu adı sorar), devam et (yerel kayıt varsa), günlük kader ve liderlik özeti.
 * Mekan zemini üstünde; sağ üstte ayarlar.
 */
import { useCallback, useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { liderlikGetir } from '@/api';
import type { LiderlikSatiri } from '@/api/tipler';
import { oyunAnahtarlari } from '@/ayar/anahtarlar';
import { useAuth } from '@/baglam/AuthBaglami';
import { useAyarlar, useMetin } from '@/baglam/AyarBaglami';
import { oyuncuAdiHatasi } from '@/baglam/dogrulama';
import { Dugme, GirisAlani, Ikon, Kutu, onayIste, Zemin, ZeminGorseli } from '@/bilesenler/ortak';
import { sonBasligi } from '@/hooks/sonBasligi';
import { Bosluk, Renk, Yazi } from '@/tema';

// Yeni başlatılabilecek oyun türleri.
type ModAdi = 'yeni' | 'gunluk';

/** Ana menü ekranı. */
export default function Menu() {
  const m = useMetin();
  const { dil } = useAyarlar();
  const { token, kullanici } = useAuth();
  // devamVar: yerel kayıt var mı; liderlik: ilk üç sıra; sorulanMod: ad penceresi hangi mod için açık.
  const [devamVar, devamVarKoy] = useState(false);
  const [liderlik, liderlikKoy] = useState<LiderlikSatiri[]>([]);
  const [sorulanMod, sorulanModKoy] = useState<ModAdi | null>(null);
  // Oyuncu adı kutusu ve doğrulama hatasının gösterilip gösterilmeyeceği.
  const [oyuncuAdi, oyuncuAdiKoy] = useState('');
  const [denendi, denendiKoy] = useState(false);

  // Her odaklanmada yerel kayıt var mı diye bak: oyundan dönünce DEVAM ET güncel olsun.
  useFocusEffect(
    useCallback(() => {
      if (!kullanici) return;
      AsyncStorage.getItem(oyunAnahtarlari(kullanici.id).kariyer)
        .then((ham) => devamVarKoy(ham !== null))
        .catch(() => devamVarKoy(false));
    }, [kullanici]),
  );

  // Oturum açılınca liderlik listesinden ilk üçü çeker.
  useEffect(() => {
    if (!token) return;
    let iptal = false;
    liderlikGetir()
      .then((l) => {
        if (!iptal) liderlikKoy(l.slice(0, 3));
      })
      .catch(() => {
        if (!iptal) liderlikKoy([]); // hata sessizce gizlenir
      });
    return () => {
      iptal = true;
    };
  }, [token]);

  const hata = denendi ? oyuncuAdiHatasi(oyuncuAdi) : null;

  // Ad penceresini kapatır.
  function sorKapat() {
    sorulanModKoy(null);
    denendiKoy(false);
  }

  // Ad geçerliyse pencereyi kapatıp oyun ekranına gider.
  function baslat() {
    denendiKoy(true);
    if (oyuncuAdiHatasi(oyuncuAdi) || !sorulanMod) return;
    const mod = sorulanMod;
    sorKapat();
    router.push({ pathname: '/oyun', params: { mod, oyuncuAdi: oyuncuAdi.trim() } });
  }

  // Yarım kariyer varsa yenisi onun yerine geçeceği için önce onay ister, sonra ad penceresini açar.
  function yeniIste(mod: ModAdi) {
    if (!devamVar) {
      sor(mod);
      return;
    }
    onayIste(m.yarimOnayBaslik, m.yarimOnayMetin, m.yarimOnayDevam, m.vazgec, () => sor(mod));
  }

  // Ad penceresini açar; kutu boşsa kullanıcı adıyla doldurur.
  function sor(mod: ModAdi) {
    if (oyuncuAdi.trim() === '' && kullanici) oyuncuAdiKoy(kullanici.kullaniciAdi);
    sorulanModKoy(mod);
  }

  return (
    <View style={stiller.kok}>
      <Zemin gorsel={ZeminGorseli.altyapi} karartma={0.45} />
      <SafeAreaView style={stiller.guvenli} edges={['top']}>
        <View style={stiller.ust}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={m.ayarlar}
            hitSlop={12}
            onPress={() => router.push('/ayarlar')}
            style={stiller.ayarDugme}
          >
            <Ikon ad="ayarlar" boyut={26} />
          </Pressable>
        </View>
        <ScrollView contentContainerStyle={stiller.icerik}>
          <Text style={stiller.logo} accessibilityRole="header">{m.uygulamaAdi}</Text>
          <Text style={stiller.altBaslik}>{m.altBaslik}</Text>

          <View style={stiller.dugmeler}>
            {devamVar ? (
              <Dugme etiket={m.devamEt} onPress={() => router.push({ pathname: '/oyun', params: { mod: 'devam' } })} />
            ) : null}
            <Dugme
              etiket={m.yeniKariyer}
              varyant={devamVar ? 'ikincil' : 'birincil'}
              onPress={() => yeniIste('yeni')}
            />
            <Dugme etiket={m.gunlukKader} varyant="ikincil" onPress={() => yeniIste('gunluk')} />
            <Text style={stiller.aciklama}>{m.gunlukAciklama}</Text>
          </View>

          {liderlik.length > 0 ? (
            <Kutu style={stiller.liderlik}>
              <Text style={stiller.liderlikBaslik}>{m.liderlik}</Text>
              {liderlik.map((s, i) => (
                <View key={`${s.kullaniciAdi}-${s.oyuncuAdi}-${i}`} style={stiller.satir}>
                  <Text style={stiller.sira}>{i + 1}</Text>
                  <View style={stiller.satirGovde}>
                    <Text style={stiller.satirAd} numberOfLines={1}>{s.oyuncuAdi}</Text>
                    <Text style={stiller.satirAlt} numberOfLines={1}>
                      {s.kullaniciAdi} · {sonBasligi(s.sonBaslik, dil)}
                    </Text>
                  </View>
                  <Text style={stiller.satirYas}>{m.yasKisa(s.yas)}</Text>
                </View>
              ))}
            </Kutu>
          ) : null}
        </ScrollView>
      </SafeAreaView>

      {/* Oyuncu adı soran pencere */}
      <Modal visible={sorulanMod !== null} transparent animationType="fade" onRequestClose={sorKapat}>
        <KeyboardAvoidingView style={stiller.modalKok} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Kutu vurgulu style={stiller.modalKutu} accessibilityViewIsModal>
            <Text style={stiller.modalBaslik}>{m.oyuncuAdiSor}</Text>
            <GirisAlani
              etiket={m.oyuncuAdi}
              value={oyuncuAdi}
              onChangeText={oyuncuAdiKoy}
              hata={hata ? m[hata] : null}
              autoCapitalize="words"
              maxLength={24}
              autoFocus
              onSubmitEditing={baslat}
              testID="oyuncu-adi"
            />
            <View style={stiller.modalDugmeler}>
              <Dugme etiket={m.vazgec} varyant="ikincil" onPress={sorKapat} style={stiller.yarim} />
              <Dugme etiket={m.basla} onPress={baslat} style={stiller.yarim} testID="basla-dugme" />
            </View>
          </Kutu>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

// Ekranın stilleri.
const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  guvenli: { flex: 1 },
  ust: { flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: Bosluk.l, paddingTop: Bosluk.s },
  ayarDugme: { padding: Bosluk.s },
  icerik: { flexGrow: 1, padding: Bosluk.xl, gap: Bosluk.xl, justifyContent: 'center' },
  logo: { ...Yazi.baslik, fontSize: 64, letterSpacing: 14, color: Renk.vurgu, textAlign: 'center' },
  altBaslik: { ...Yazi.govde, color: Renk.metin, textAlign: 'center' },
  dugmeler: { gap: Bosluk.m },
  aciklama: { ...Yazi.kucuk, textAlign: 'center' },
  liderlik: { gap: Bosluk.s },
  liderlikBaslik: { ...Yazi.kucuk, fontWeight: '800', letterSpacing: 2, color: Renk.vurgu },
  satir: { flexDirection: 'row', alignItems: 'center', gap: Bosluk.m },
  sira: { ...Yazi.baslik, fontSize: 20, width: 24, color: Renk.metinSolgun },
  satirGovde: { flex: 1 },
  satirAd: { ...Yazi.etiket, fontWeight: '700' },
  satirAlt: Yazi.kucuk,
  satirYas: { ...Yazi.etiket, color: Renk.vurgu },
  modalKok: { flex: 1, justifyContent: 'center', padding: Bosluk.xl, backgroundColor: 'rgba(16,20,31,0.85)' },
  modalKutu: { gap: Bosluk.s },
  modalBaslik: { ...Yazi.baslik, fontSize: 18, marginBottom: Bosluk.m },
  modalDugmeler: { flexDirection: 'row', gap: Bosluk.m, marginTop: Bosluk.s },
  yarim: { flex: 1, paddingHorizontal: Bosluk.s },
});
