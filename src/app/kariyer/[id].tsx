/**
 * Kariyer detayı: son durum (çubuk, rakamsız), açılan başarımlar, düzenleme modu (ad + not → PUT),
 * favori anahtarı ve silme (onay → DELETE → geri). Kaydedilmemiş değişiklikle çıkışta uyarır.
 */
import { useCallback, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { router, useLocalSearchParams, useNavigation, usePreventRemove } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { kariyerGetir, kariyerGuncelle, kariyerSil } from '@/api';
import type { Kariyer } from '@/api/tipler';
import { useKariyerYukle } from '@/hooks/useKariyerYukle';
import { useAyarlar, useMetin } from '@/baglam/AyarBaglami';
import { oyuncuAdiHatasi } from '@/baglam/dogrulama';
import { Dugme, GirisAlani, HataKutusu, Kutu, YuklemeGostergesi, onayIste } from '@/bilesenler/ortak';
import { sonBasligi } from '@/hooks/sonBasligi';
import { useBasarimTanimlari } from '@/hooks/useBasarimTanimlari';
import { Bosluk, Font, Renk, Yazi } from '@/tema';

// Detayda barların gösterim sırası.
const BAR_SIRASI = ['fitness', 'yetenek', 'itibar', 'para'] as const;

/** Tek bir kariyerin detay, düzenleme ve silme ekranı. */
export default function KariyerDetay() {
  const m = useMetin();
  const { dil } = useAyarlar();
  const { id } = useLocalSearchParams<{ id: string }>();
  const navigation = useNavigation();
  const tanimlar = useBasarimTanimlari(dil);

  // kariyer: sunucudaki kayıt; duzenle: düzenleme modu; ad / not: formdaki taslak değerler.
  const [kariyer, kariyerKoy] = useState<Kariyer | null>(null);
  const [duzenle, duzenleKoy] = useState(false);
  const [ad, adKoy] = useState('');
  const [not, notKoy] = useState('');
  // Süren işlemler ve doğrulama hatasının gösterilip gösterilmeyeceği.
  const [kaydediliyor, kaydediliyorKoy] = useState(false);
  const [siliniyor, siliniyorKoy] = useState(false);
  const [denendi, denendiKoy] = useState(false);

  // Kariyeri çeken fonksiyon ve gelen veriyi forma aktaran fonksiyon.
  const getir = useCallback(() => id ? kariyerGetir(id) : Promise.resolve(null), [id]);
  const uygula = useCallback((k: Kariyer | null) => {
    kariyerKoy(k);
    adKoy(k?.oyuncuAdi ?? '');
    notKoy(k?.not ?? '');
  }, []);
  const { token, hata, hataKoy, hataIsle, yukleniyor, yenileniyor, yenile } =
    useKariyerYukle(getir, uygula);

  // Kaydedilmemiş değişiklik var mı?
  const kirli = duzenle && kariyer !== null && (ad.trim() !== kariyer.oyuncuAdi || not !== kariyer.not);

  // Değişiklik varken ekrandan çıkılmak istenirse onay sorulur.
  usePreventRemove(kirli, ({ data }) => {
    onayIste(m.kaydedilmediBaslik, m.kaydedilmediMetin, m.cik, m.vazgec, () => navigation.dispatch(data.action));
  });

  // Bu kariyerde açılan başarımların tanımları.
  const acilanlar = useMemo(
    () => (kariyer ? tanimlar.filter((t) => kariyer.basarimlar.includes(t.id)) : []),
    [kariyer, tanimlar],
  );

  // Ad ve not değişikliğini sunucuya yazar.
  async function kaydet() {
    denendiKoy(true);
    if (!token || !kariyer || oyuncuAdiHatasi(ad)) return;
    kaydediliyorKoy(true);
    try {
      const yeni = await kariyerGuncelle(kariyer.id, { oyuncuAdi: ad.trim(), not });
      kariyerKoy(yeni);
      duzenleKoy(false);
      denendiKoy(false);
      hataKoy(null);
    } catch (e) {
      hataKoy(hataIsle(e));
    } finally {
      kaydediliyorKoy(false);
    }
  }

  // Favori anahtarı: önce arayüz güncellenir, hata olursa eski hale dönülür.
  async function favoriDegistir(favori: boolean) {
    if (!token || !kariyer) return;
    const onceki = kariyer;
    kariyerKoy({ ...kariyer, favori });
    try {
      await kariyerGuncelle(kariyer.id, { favori });
    } catch (e) {
      kariyerKoy(onceki);
      hataKoy(hataIsle(e));
    }
  }

  // Onay alıp kariyeri siler ve listeye döner.
  function silSor() {
    if (!kariyer) return;
    onayIste(m.silOnayBaslik, m.silOnayMetin(kariyer.oyuncuAdi), m.sil, m.vazgec, () => {
      if (!token) return;
      siliniyorKoy(true);
      kariyerSil(kariyer.id)
        .then(() => router.back())
        .catch((e: unknown) => {
          siliniyorKoy(false);
          hataKoy(hataIsle(e));
        });
    });
  }

  // Yüklenirken gösterge, bulunamazsa hata ekranı.
  if (yukleniyor || yenileniyor) return <YuklemeGostergesi metin={m.yukleniyor} />;
  if (!kariyer) {
    return (
      <SafeAreaView style={stiller.kok}>
        <View style={stiller.icerik}>
          <HataKutusu mesaj={hata ?? m.detayYuklenemedi} tekrarEtiketi={m.tekrarDene} onTekrar={yenile} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={stiller.kok} edges={['bottom']}>
      <KeyboardAvoidingView style={stiller.kok} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={stiller.icerik} keyboardShouldPersistTaps="handled">
          {hata ? <HataKutusu mesaj={hata} /> : null}

          <Kutu vurgulu>
            {duzenle ? (
              <>
                <GirisAlani
                  etiket={m.oyuncuAdiEtiket}
                  value={ad}
                  onChangeText={adKoy}
                  maxLength={24}
                  autoCapitalize="words"
                  hata={denendi && oyuncuAdiHatasi(ad) ? m.oyuncuAdiHata : null}
                />
                <GirisAlani
                  etiket={m.notEtiket}
                  value={not}
                  onChangeText={notKoy}
                  maxLength={280}
                  multiline
                  placeholder={m.notYer}
                  autoCapitalize="sentences"
                  autoCorrect
                />
              </>
            ) : (
              <>
                <Text style={stiller.ad}>{kariyer.oyuncuAdi}</Text>
                <Text style={stiller.sonBaslik}>{sonBasligi(kariyer.sonBaslik, dil)}</Text>
                <Text style={stiller.not}>{kariyer.not.length > 0 ? kariyer.not : m.notYok}</Text>
              </>
            )}
          </Kutu>

          {/* Yaş ve karar sayısı */}
          <View style={stiller.kunye}>
            <Kutu style={stiller.kunyeKutu}>
              <Text style={stiller.kunyeDeger}>{Math.floor(kariyer.yas)}</Text>
              <Text style={stiller.kunyeEtiket}>{m.kunyeYas}</Text>
            </Kutu>
            <Kutu style={stiller.kunyeKutu}>
              <Text style={stiller.kunyeDeger}>{kariyer.kartSayisi}</Text>
              <Text style={stiller.kunyeEtiket}>{m.kunyeKarar}</Text>
            </Kutu>
          </View>
          <Text style={stiller.tarih}>{m.tarih(kariyer.olusturma, dil)}</Text>

          {/* Bar durumları: yalnız çubuk, rakam yok */}
          <Kutu style={stiller.bolum}>
            <Text style={stiller.bolumBaslik}>{m.barlar}</Text>
            {BAR_SIRASI.map((bar) => {
              const deger = Math.max(0, Math.min(100, kariyer.barlar[bar] ?? 0));
              return (
                <View key={bar} style={stiller.barSatiri} accessibilityLabel={m.barAdlari[bar] ?? bar}>
                  <Text style={stiller.barAdi}>{m.barAdlari[bar] ?? bar}</Text>
                  <View style={stiller.barZemin}>
                    <View style={[stiller.barDolu, { width: `${deger}%` }]} />
                  </View>
                </View>
              );
            })}
          </Kutu>

          <Kutu style={stiller.bolum}>
            <Text style={stiller.bolumBaslik}>{m.basarimlarBaslik}</Text>
            {acilanlar.length === 0 ? (
              <Text style={stiller.not}>{m.basarimYokBu}</Text>
            ) : (
              acilanlar.map((b) => (
                <View key={b.id}>
                  <Text style={stiller.basarimAd}>{b.ad}</Text>
                  <Text style={stiller.basarimIpucu}>{b.ipucu}</Text>
                </View>
              ))
            )}
          </Kutu>

          <View style={stiller.favoriSatiri}>
            <Text style={stiller.favoriYazi}>{m.favoriEtiket}</Text>
            <Switch
              value={kariyer.favori}
              onValueChange={(v) => void favoriDegistir(v)}
              trackColor={{ false: Renk.barBos, true: Renk.vurgu }}
              thumbColor={Renk.metin}
              accessibilityLabel={m.favoriEtiket}
            />
          </View>

          <View style={stiller.dugmeler}>
            {duzenle ? (
              <>
                <Dugme etiket={m.kaydet} onPress={() => void kaydet()} yukleniyor={kaydediliyor} />
                <Dugme
                  etiket={m.vazgec}
                  varyant="ikincil"
                  onPress={() => {
                    adKoy(kariyer.oyuncuAdi);
                    notKoy(kariyer.not);
                    duzenleKoy(false);
                    denendiKoy(false);
                  }}
                />
              </>
            ) : (
              <Dugme etiket={m.duzenle} varyant="ikincil" onPress={() => duzenleKoy(true)} />
            )}
            <Dugme etiket={m.sil} varyant="tehlike" onPress={silSor} devreDisi={siliniyor} yukleniyor={siliniyor} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

// Ekranın stilleri.
const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  icerik: { padding: Bosluk.l, gap: Bosluk.l, paddingBottom: Bosluk.xxl },
  ad: { ...Yazi.baslik, fontSize: 26 },
  sonBaslik: { fontFamily: Font.serifItalik, fontSize: 22, color: Renk.vurgu, marginTop: Bosluk.xs },
  not: { ...Yazi.govde, color: Renk.metinSolgun, marginTop: Bosluk.s },
  kunye: { flexDirection: 'row', gap: Bosluk.m },
  kunyeKutu: { flex: 1, alignItems: 'center' },
  kunyeDeger: { ...Yazi.baslik, fontSize: 28, color: Renk.vurgu },
  kunyeEtiket: Yazi.kucuk,
  tarih: { ...Yazi.kucuk, textAlign: 'center' },
  bolum: { gap: Bosluk.m },
  bolumBaslik: { ...Yazi.kucuk, fontWeight: '800', letterSpacing: 2, color: Renk.vurgu },
  barSatiri: { gap: Bosluk.xs },
  barAdi: Yazi.etiket,
  barZemin: { height: 12, backgroundColor: Renk.barBos, borderWidth: 2, borderColor: Renk.cizgi },
  barDolu: { height: '100%', backgroundColor: Renk.barDolu },
  basarimAd: { ...Yazi.etiket, fontWeight: '800' },
  basarimIpucu: { ...Yazi.govde, color: Renk.metinSolgun },
  favoriSatiri: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  favoriYazi: Yazi.etiket,
  dugmeler: { gap: Bosluk.m },
});
