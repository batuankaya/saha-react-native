/** Giriş ve kayıt ekranlarının ortak formu. `kayit` açıkken kullanıcı adı ve şifre tekrarı da istenir. */
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Link, router } from 'expo-router';

import { ApiHatasi, EPOSTA_DOGRULANMADI, epostaDuzelt, supabaseAyarliMi } from '@/api';
import { useAuth } from '@/baglam/AuthBaglami';
import { useMetin } from '@/baglam/AyarBaglami';
import {
  epostaHatasi,
  girisKimligiHatasi,
  kullaniciAdiHatasi,
  sifreHatasi,
  sifreTekrarHatasi,
} from '@/baglam/dogrulama';
import { OturumCercevesi } from '@/bilesenler/OturumCercevesi';
import { Dugme, GirisAlani, HataKutusu, Kutu } from '@/bilesenler/ortak';
import { Bosluk, Renk, Yazi } from '@/tema';

export function OturumFormu({ kayit = false }: { kayit?: boolean }) {
  const m = useMetin();
  const { kayitOl, girisYap, kodGonder } = useAuth();
  const [ad, adKoy] = useState('');
  // Girişte e-posta yerine eski hesabın kullanıcı adı da yazılabilir.
  const [eposta, epostaKoy] = useState('');
  const [sifre, sifreKoy] = useState('');
  const [tekrar, tekrarKoy] = useState('');
  // Alan hataları ilk gönderme denemesinden sonra görünür.
  const [denendi, denendiKoy] = useState(false);
  const [yukleniyor, yukleniyorKoy] = useState(false);
  const [sunucuHatasi, sunucuHatasiKoy] = useState<string | null>(null);

  const adHatasi = kayit ? kullaniciAdiHatasi(ad) : null;
  const adresHatasi = kayit ? epostaHatasi(eposta) : girisKimligiHatasi(eposta);
  const parolaHatasi = sifreHatasi(sifre);
  const tekrarHatasi = kayit ? sifreTekrarHatasi(sifre, tekrar) : null;

  /** E-postaya gelen kodun girildiği ekrana geçer. */
  function kodEkraninaGit() {
    router.push({ pathname: '/dogrula', params: { eposta: epostaDuzelt(eposta) } });
  }

  /** Formu denetler, kayıt ya da giriş isteğini gönderir. Oturum açılınca yönlendirmeyi kök düzen yapar. */
  async function gonder() {
    denendiKoy(true);
    sunucuHatasiKoy(null);
    if (adHatasi || adresHatasi || parolaHatasi || tekrarHatasi) return;
    yukleniyorKoy(true);
    try {
      if (kayit) {
        if (await kayitOl(ad, eposta, sifre)) kodEkraninaGit();
      } else {
        await girisYap(eposta, sifre);
      }
    } catch (e) {
      // Kaydı yarım kalmış hesap: yeni kod iste ve kod ekranına geç.
      if (e instanceof ApiHatasi && e.durum === EPOSTA_DOGRULANMADI && eposta.includes('@')) {
        // Gönderilemezse önceki kod hâlâ geçerli olabilir; kod ekranında yeniden gönder düğmesi var.
        await kodGonder(eposta).catch(() => undefined);
        kodEkraninaGit();
      } else {
        sunucuHatasiKoy(e instanceof Error ? e.message : m.hata);
      }
    } finally {
      yukleniyorKoy(false);
    }
  }

  return (
    <OturumCercevesi dar={kayit}>
      <Kutu>
        {kayit && (
          <GirisAlani
            etiket={m.kullaniciAdi}
            value={ad}
            onChangeText={adKoy}
            hata={denendi && adHatasi ? m[adHatasi] : null}
            textContentType="nickname"
            maxLength={20}
          />
        )}
        <GirisAlani
          etiket={m.eposta}
          value={eposta}
          onChangeText={epostaKoy}
          hata={denendi && adresHatasi ? m[adresHatasi] : null}
          keyboardType="email-address"
          autoComplete="email"
          textContentType="username"
          maxLength={254}
        />
        <GirisAlani
          etiket={m.sifre}
          value={sifre}
          onChangeText={sifreKoy}
          hata={denendi && parolaHatasi ? m[parolaHatasi] : null}
          secureTextEntry
          textContentType={kayit ? 'newPassword' : 'password'}
          onSubmitEditing={kayit ? undefined : gonder}
        />
        {kayit && (
          <GirisAlani
            etiket={m.sifreTekrar}
            value={tekrar}
            onChangeText={tekrarKoy}
            hata={denendi && tekrarHatasi ? m[tekrarHatasi] : null}
            secureTextEntry
            textContentType="newPassword"
            onSubmitEditing={gonder}
          />
        )}
        {!kayit && <Text style={stiller.ipucu}>{m.eskiHesapIpucu}</Text>}
        {sunucuHatasi ? <HataKutusu mesaj={sunucuHatasi} /> : null}
        <View style={stiller.bosluk} />
        <Dugme
          etiket={kayit ? m.kayit : m.giris}
          onPress={gonder}
          yukleniyor={yukleniyor}
          testID={kayit ? 'kayit-dugme' : 'giris-dugme'}
        />
      </Kutu>
      <Link href={kayit ? '/giris' : '/kayit'} style={stiller.baglanti} accessibilityRole="link">
        {kayit ? m.hesapVar : m.hesapYok}
      </Link>
      {!supabaseAyarliMi() ? <HataKutusu mesaj={m.supabaseAyarliDegil} /> : null}
    </OturumCercevesi>
  );
}

const stiller = StyleSheet.create({
  bosluk: { height: Bosluk.s },
  ipucu: { ...Yazi.kucuk, letterSpacing: 0 },
  baglanti: { ...Yazi.govde, color: Renk.vurgu, textAlign: 'center', paddingVertical: Bosluk.m },
});
