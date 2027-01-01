/**
 * Kariyer listesi (CRUD: oku, favori güncelle, sil). FlatList + çekerek yenile + Tümü/Favoriler filtresi;
 * uzun basınca silme onayı, dokununca detay.
 */
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Kariyer } from '@/api/tipler';
import { useAyarlar, useMetin } from '@/baglam/AyarBaglami';
import { BosDurum, HataKutusu, Ikon, Kutu, YuklemeGostergesi, onayIste } from '@/bilesenler/ortak';
import { sonBasligi } from '@/hooks/sonBasligi';
import { useKariyerler } from '@/hooks/useKariyerler';
import type { KariyerFiltre } from '@/hooks/kariyerMantik';
import { Bosluk, Font, Renk, Yazi } from '@/tema';

/** Kariyerler sekmesi. */
export default function Kariyerler() {
  const m = useMetin();
  const { dil } = useAyarlar();
  const k = useKariyerler();

  // Silmeden önce onay sorar.
  function silSor(kariyer: Kariyer) {
    onayIste(m.silOnayBaslik, m.silOnayMetin(kariyer.oyuncuAdi), m.sil, m.vazgec, () => void k.sil(kariyer.id));
  }

  // Filtre düğmeleri.
  const filtreler: { id: KariyerFiltre; etiket: string }[] = [
    { id: 'tumu', etiket: m.filtreTumu },
    { id: 'favoriler', etiket: m.filtreFavoriler },
  ];

  return (
    <SafeAreaView style={stiller.kok} edges={['top']}>
      <Text style={stiller.baslik} accessibilityRole="header">{m.kariyerlerBaslik}</Text>
      <View style={stiller.filtreSatiri}>
        {filtreler.map((f) => (
          <Pressable
            key={f.id}
            accessibilityRole="button"
            accessibilityState={{ selected: k.filtre === f.id }}
            onPress={() => k.filtreDegistir(f.id)}
            style={[stiller.filtre, k.filtre === f.id && stiller.filtreAktif]}
          >
            <Text style={[stiller.filtreYazi, k.filtre === f.id && stiller.filtreYaziAktif]}>{f.etiket}</Text>
          </Pressable>
        ))}
      </View>

      {/* Hata kutusu; tekrar dene listeyi yeniler. */}
      {k.hata ? (
        <View style={stiller.hataKap}>
          <HataKutusu mesaj={k.hata} tekrarEtiketi={m.tekrarDene} onTekrar={k.yenile} />
        </View>
      ) : null}

      {k.yukleniyor ? (
        <YuklemeGostergesi metin={m.yukleniyor} />
      ) : (
        <FlatList
          data={k.gorunen}
          keyExtractor={(x) => x.id}
          contentContainerStyle={stiller.liste}
          refreshControl={
            <RefreshControl refreshing={k.yenileniyor} onRefresh={k.yenile} tintColor={Renk.vurgu} colors={[Renk.vurgu]} />
          }
          ListEmptyComponent={
            k.hata ? undefined : k.filtre === 'favoriler' ? (
              <BosDurum baslik={m.favoriYok} aciklama={m.favoriYokAciklama} ikon="yildizBos" />
            ) : (
              <BosDurum baslik={m.kariyerYok} aciklama={m.kariyerYokAciklama} />
            )
          }
          renderItem={({ item }) => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.oyuncuAdi}, ${sonBasligi(item.sonBaslik, dil)}`}
              onPress={() => router.push({ pathname: '/kariyer/[id]', params: { id: item.id } })}
              onLongPress={() => silSor(item)}
              style={({ pressed }) => pressed && stiller.basili}
            >
              <Kutu style={stiller.satir}>
                <View style={stiller.govde}>
                  <Text style={stiller.ad} numberOfLines={1}>
                    {item.oyuncuAdi}
                    {item.gunluk ? `  · ${m.gunlukEtiket}` : ''}
                  </Text>
                  <Text style={stiller.sonBaslik} numberOfLines={1}>{sonBasligi(item.sonBaslik, dil)}</Text>
                  <Text style={stiller.alt}>
                    {m.yasKisa(item.yas)} · {m.kartKisa(item.kartSayisi)} · {m.tarih(item.olusturma, dil)}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={item.favori ? m.favoridenCikar : m.favoriEkle}
                  hitSlop={10}
                  onPress={() => void k.favoriDegistir(item.id, !item.favori)}
                >
                  <Ikon ad={item.favori ? 'yildiz' : 'yildizBos'} boyut={26} renk={item.favori ? Renk.vurgu : Renk.metinSolgun} />
                </Pressable>
              </Kutu>
            </Pressable>
          )}
        />
      )}
    </SafeAreaView>
  );
}

// Ekranın stilleri.
const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  baslik: { ...Yazi.baslik, padding: Bosluk.l, paddingBottom: Bosluk.s },
  filtreSatiri: { flexDirection: 'row', gap: Bosluk.s, paddingHorizontal: Bosluk.l, paddingBottom: Bosluk.m },
  filtre: { paddingHorizontal: Bosluk.l, paddingVertical: Bosluk.s, borderWidth: 2, borderColor: Renk.cizgi },
  filtreAktif: { borderColor: Renk.vurgu, backgroundColor: Renk.yuzey },
  filtreYazi: { ...Yazi.kucuk, fontWeight: '800', letterSpacing: 2 },
  filtreYaziAktif: { color: Renk.vurgu },
  hataKap: { paddingHorizontal: Bosluk.l, paddingBottom: Bosluk.m },
  liste: { paddingHorizontal: Bosluk.l, paddingBottom: Bosluk.xxl, gap: Bosluk.m, flexGrow: 1 },
  satir: { flexDirection: 'row', alignItems: 'center', gap: Bosluk.m },
  basili: { opacity: 0.75 },
  govde: { flex: 1, gap: 2 },
  ad: { ...Yazi.etiket, fontWeight: '800' },
  sonBaslik: { fontFamily: Font.serifItalik, fontSize: 17, color: Renk.vurgu },
  alt: Yazi.kucuk,
});
