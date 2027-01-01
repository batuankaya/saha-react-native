/**
 * Bitiş ekranı: son başlığı ve metni, yaş / karar sayısı, bu kariyerde açılan başarımlar, sunucu kayıt
 * durumu (kaydediliyor / kaydedildi / hata + tekrar dene) ve yeni kariyer / menü / kariyerlerim düğmeleri.
 */
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { Dugme } from '@/bilesenler/ortak';
import type { KayitDurumu } from '@/hooks/oyunDurum';
import type { OyunMetinleri } from '@/metinler/oyun';
import { Bosluk, Renk, Yazi } from '@/tema';

/** Bitiş ekranında gösterilecek bilgiler ve düğme eylemleri. */
interface BitisEkraniProps {
  m: OyunMetinleri;
  emeklilik: boolean;
  baslik: string | null;
  metin: string;
  yas: number;
  kartSayisi: number;
  basarimAdlari: string[];
  kayit: KayitDurumu;
  onTekrarDene: () => void;
  onYeni: () => void;
  onMenu: () => void;
  onKariyerler: () => void;
}

/** Kariyer bitince gösterilen özet ekranı. */
export function BitisEkrani({
  m,
  emeklilik,
  baslik,
  metin,
  yas,
  kartSayisi,
  basarimAdlari,
  kayit,
  onTekrarDene,
  onYeni,
  onMenu,
  onKariyerler,
}: BitisEkraniProps) {
  return (
    <ScrollView contentContainerStyle={stiller.kok} style={stiller.kaydirma}>
      <View style={stiller.icerik}>
        <Text style={[stiller.ust, { color: emeklilik ? Renk.vurgu : Renk.metinSolgun }]}>
          {emeklilik ? m.kariyerTamamlandi : m.kariyerBitti}
        </Text>
        <Text style={Yazi.sonBaslik} accessibilityRole="header">
          {baslik ?? m.sonYedek}
        </Text>
        <Text style={stiller.metin}>{metin}</Text>

        <View style={stiller.kunye}>
          <Kunye deger={String(yas)} etiket={m.kunyeYas} />
          <Kunye deger={String(kartSayisi)} etiket={m.kunyeKarar} />
        </View>

        {basarimAdlari.length > 0 ? (
          <View style={stiller.basarimlar}>
            <Text style={[stiller.ust, { color: Renk.vurgu }]}>{m.acilanBasarim}</Text>
            {basarimAdlari.map((ad) => (
              <View key={ad} style={stiller.basarim}>
                <MaterialCommunityIcons name="trophy" size={16} color={Renk.vurgu} />
                <Text style={stiller.basarimAd}>{ad}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {/* Sunucu kaydı: hata (tekrar dene), kaydedildi ya da sürüyor. */}
        <View style={stiller.kayit} accessibilityLiveRegion="polite">
          {kayit === 'hata' ? (
            <>
              <Text style={[stiller.kayitYazi, { color: Renk.tehlike }]}>{m.kayitHata}</Text>
              <Dugme etiket={m.tekrarDene} varyant="tehlike" onPress={onTekrarDene} />
            </>
          ) : kayit === 'kaydedildi' ? (
            <Text style={[stiller.kayitYazi, { color: Renk.yukselis }]}>{m.kayitKaydedildi}</Text>
          ) : (
            <View style={stiller.kayitSatir}>
              <ActivityIndicator color={Renk.vurgu} />
              <Text style={stiller.kayitYazi}>{kayit === 'bekliyor' ? m.kayitBekliyor : m.kayitKaydediliyor}</Text>
            </View>
          )}
        </View>

        <View style={stiller.dugmeler}>
          <Dugme etiket={m.yeniKariyer} onPress={onYeni} />
          <Dugme etiket={m.kariyerlerimeGit} varyant="ikincil" onPress={onKariyerler} />
          <Dugme etiket={m.menuyeDon} varyant="ikincil" onPress={onMenu} />
        </View>
      </View>
    </ScrollView>
  );
}

// Büyük sayı ve altında etiketi (yaş, karar sayısı).
function Kunye({ deger, etiket }: { deger: string; etiket: string }) {
  return (
    <View style={stiller.kunyeOge} accessible accessibilityLabel={`${etiket}: ${deger}`}>
      <Text style={stiller.kunyeDeger}>{deger}</Text>
      <Text style={stiller.kunyeEtiket}>{etiket}</Text>
    </View>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  kaydirma: { flex: 1 },
  kok: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: Bosluk.xxl },
  icerik: { width: '100%', maxWidth: 460, gap: Bosluk.l },
  ust: { fontSize: 11, fontWeight: '700', letterSpacing: 2.4, color: Renk.metinSolgun },
  metin: { ...Yazi.kart, fontSize: 17, color: Renk.metinSolgun },
  kunye: { flexDirection: 'row', marginTop: Bosluk.l },
  kunyeOge: { flex: 1 },
  kunyeDeger: { color: Renk.metin, fontSize: 26, fontWeight: '700' },
  kunyeEtiket: { color: Renk.metinSolgun, fontSize: 9, fontWeight: '700', letterSpacing: 2.4, marginTop: 4 },
  basarimlar: { gap: Bosluk.s, marginTop: Bosluk.s },
  basarim: { flexDirection: 'row', alignItems: 'center', gap: Bosluk.s },
  basarimAd: { color: Renk.metin, fontSize: 14, flex: 1 },
  kayit: { gap: Bosluk.s, marginTop: Bosluk.s, minHeight: 28 },
  kayitSatir: { flexDirection: 'row', alignItems: 'center', gap: Bosluk.s },
  kayitYazi: { color: Renk.metinSolgun, fontSize: 13 },
  dugmeler: { gap: Bosluk.s, marginTop: Bosluk.m },
});
