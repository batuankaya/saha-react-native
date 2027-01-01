/** E-posta doğrulama ekranı: kayıtta gönderilen kodu alır, doğruysa oturumu açar. */
import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { Link, Redirect, useLocalSearchParams } from 'expo-router';

import { useAuth } from '@/baglam/AuthBaglami';
import { useMetin } from '@/baglam/AyarBaglami';
import { kodHatasi } from '@/baglam/dogrulama';
import { OturumCercevesi } from '@/bilesenler/OturumCercevesi';
import { Dugme, GirisAlani, HataKutusu, Kutu } from '@/bilesenler/ortak';
import { Bosluk, Renk, Yazi } from '@/tema';

/** Supabase aynı adrese varsayılan olarak 60 saniyede bir kod gönderir. */
const BEKLEME_SANIYE = 60;

export default function Dogrula() {
  const m = useMetin();
  const { kodDogrula, kodGonder } = useAuth();
  const { eposta } = useLocalSearchParams<{ eposta?: string }>();
  const [kod, kodKoy] = useState('');
  const [denendi, denendiKoy] = useState(false);
  // Hangi isteğin sürdüğü; ilgili düğmede yükleniyor göstergesi çıkar.
  const [islem, islemKoy] = useState<'dogrula' | 'gonder' | null>(null);
  const [sunucuHatasi, sunucuHatasiKoy] = useState<string | null>(null);
  const [gonderildi, gonderildiKoy] = useState(false);
  // Yeniden gönder düğmesinin açılmasına kalan saniye.
  const [kalan, kalanKoy] = useState(BEKLEME_SANIYE);

  // Geri sayım: sıfıra inene kadar saniyede bir azalt.
  useEffect(() => {
    if (kalan <= 0) return;
    const sayac = setTimeout(() => kalanKoy(kalan - 1), 1000);
    return () => clearTimeout(sayac);
  }, [kalan]);

  // Adres bilinmeden (ör. bağlantıyla doğrudan) açılırsa doğrulanacak bir şey yoktur.
  if (!eposta) return <Redirect href="/giris" />;
  const adres = eposta;
  const hata = kodHatasi(kod);

  /** Verilen isteği çalıştırır; yükleniyor ve hata durumlarını ortak yönetir. */
  async function calistir(tur: 'dogrula' | 'gonder', istek: () => Promise<void>) {
    sunucuHatasiKoy(null);
    gonderildiKoy(false);
    islemKoy(tur);
    try {
      await istek();
    } catch (e) {
      sunucuHatasiKoy(e instanceof Error ? e.message : m.hata);
    } finally {
      islemKoy(null);
    }
  }

  /** Kod doğruysa oturum açılır ve kök düzen kullanıcıyı menüye geçirir. */
  function dogrula() {
    denendiKoy(true);
    if (hata || islem) return;
    void calistir('dogrula', () => kodDogrula(adres, kod));
  }

  /** Yeni kod ister ve geri sayımı baştan başlatır. */
  function yenidenGonder() {
    void calistir('gonder', async () => {
      await kodGonder(adres);
      gonderildiKoy(true);
      kalanKoy(BEKLEME_SANIYE);
    });
  }

  return (
    <OturumCercevesi>
      <Kutu style={stiller.kutu}>
        <Text style={stiller.baslik} accessibilityRole="header">{m.dogrulaBaslik}</Text>
        <Text style={stiller.aciklama}>{m.dogrulaAciklama(adres)}</Text>
        <GirisAlani
          etiket={m.dogrulaKod}
          value={kod}
          onChangeText={kodKoy}
          hata={denendi && hata ? m[hata] : null}
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          maxLength={10}
          onSubmitEditing={dogrula}
        />
        {sunucuHatasi ? <HataKutusu mesaj={sunucuHatasi} /> : null}
        {gonderildi ? <Text style={stiller.bilgi} accessibilityRole="alert">{m.kodGonderildi}</Text> : null}
        <Dugme
          etiket={m.dogrula}
          onPress={dogrula}
          yukleniyor={islem === 'dogrula'}
          devreDisi={islem !== null}
          testID="dogrula-dugme"
        />
        <Dugme
          etiket={kalan > 0 ? m.koduBekle(kalan) : m.koduYenidenGonder}
          varyant="ikincil"
          onPress={yenidenGonder}
          yukleniyor={islem === 'gonder'}
          devreDisi={kalan > 0 || islem !== null}
          testID="kod-gonder-dugme"
        />
      </Kutu>
      <Link href="/giris" replace style={stiller.baglanti} accessibilityRole="link">
        {m.giriseDon}
      </Link>
    </OturumCercevesi>
  );
}

const stiller = StyleSheet.create({
  kutu: { gap: Bosluk.m },
  baslik: { ...Yazi.baslik, fontSize: 18 },
  aciklama: Yazi.govde,
  bilgi: { ...Yazi.govde, color: Renk.yukselis },
  baglanti: { ...Yazi.govde, color: Renk.vurgu, textAlign: 'center', paddingVertical: Bosluk.m },
});
