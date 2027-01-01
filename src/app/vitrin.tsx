/**
 * Bileşen vitrini: uygulamanın ortak ve oyun bileşenlerini örnek veriyle tek sayfada gösterir.
 * Yalnız geliştirmede açılır (`/vitrin`); yayın derlemesinde boş döner. Sunucuya hiçbir şey yazmaz.
 */
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { BosDurum, Dugme, GirisAlani, HataKutusu, Ikon, Kutu, YuklemeGostergesi, Zemin, ZeminGorseli, type IkonAdi } from '@/bilesenler/ortak';
import { BarSeridi } from '@/bilesenler/oyun/BarSeridi';
import { BitisEkrani } from '@/bilesenler/oyun/BitisEkrani';
import { PenaltiEkrani } from '@/bilesenler/oyun/PenaltiEkrani';
import { SonucKatmani } from '@/bilesenler/oyun/SonucKatmani';
import { SuruklenebilirKart } from '@/bilesenler/oyun/SuruklenebilirKart';
import { Bolum } from '@/bilesenler/vitrin/Bolum';
import { TeknikVitrin } from '@/bilesenler/vitrin/TeknikVitrin';
import { parlayanBarlar, type Yon } from '@/hooks/oyunMantik';
import { useAnimasyonDegeri } from '@/hooks/useAnimasyonDegeri';
import { oyunMetin } from '@/metinler/oyun';
import { karakterAdi, karakterGorseli, mekanGorseli, veriYukle, type GorselDurumu } from '@/veri';
import { Bosluk, Renk, Yazi } from '@/tema';

const IKONLAR: IkonAdi[] = [
  'menu', 'kariyerler', 'basarimlar', 'profil', 'ayarlar', 'yildizBos', 'kart', 'kilit', 'arti', 'eksi',
  'soru', 'kafatasi', 'cikis', 'kupa', 'fitness', 'yetenek', 'itibar', 'para',
];
// Görseller Türkiye'de başlayan bir kariyere göre seçilir.
const GORSEL_DURUMU: GorselDurumu = { koken: 'tr', aktifBolgeler: new Set(['tr']) };
// Örnek metinler Türkçe olduğu için vitrin cihaz diline bakmaz.
const dil = 'tr';
const bos = () => undefined;

/** Geliştirme dışında hiçbir şey çizmez. */
export default function VitrinEkrani() {
  return __DEV__ ? <Vitrin /> : null;
}

/** Üstteki iki sekme; seçim adreste (`?bolum=teknik`) durur, yenileyince kaybolmaz. */
function Vitrin() {
  const { bolum } = useLocalSearchParams<{ bolum?: string }>();
  const teknik = bolum === 'teknik';
  return (
    <ScrollView key={teknik ? 'teknik' : 'gorsel'} style={stiller.kok} contentContainerStyle={stiller.icerik}>
      <Text style={stiller.logo}>SAHA</Text>
      <View style={stiller.sekmeler}>
        <Dugme etiket="GÖRSEL" varyant={teknik ? 'ikincil' : 'birincil'} style={stiller.sekme} onPress={() => router.setParams({ bolum: 'gorsel' })} />
        <Dugme etiket="TEKNİK" varyant={teknik ? 'birincil' : 'ikincil'} style={stiller.sekme} onPress={() => router.setParams({ bolum: 'teknik' })} />
      </View>
      {teknik ? <TeknikVitrin /> : <GorselVitrin />}
    </ScrollView>
  );
}

/** Tema, ortak bileşenler ve oyun bileşenleri. */
function GorselVitrin() {
  const m = oyunMetin(dil);
  const veri = veriYukle(dil);
  const ilerleme = useAnimasyonDegeri(0);
  const [sira, siraKoy] = useState(0);
  const [onizleme, onizlemeKoy] = useState<Yon | null>(null);
  const [metin, metinKoy] = useState('');
  const [penalti, penaltiKoy] = useState(false);

  // Kart seçilince sıradaki örnek karta geçilir.
  const kartlar = useMemo(() => veri.kartlar.slice(0, 12), [veri]);
  const kart = kartlar[sira % kartlar.length];
  const parlayan = useMemo(() => parlayanBarlar(kart, onizleme), [kart, onizleme]);

  return (
    <>
      <Bolum ad="Renkler" aciklama="tema.ts içindeki palet">
        <View style={stiller.satir}>
          {Object.entries(Renk).map(([ad, renk]) => (
            <View key={ad} style={stiller.renkOge}>
              <View style={[stiller.renk, { backgroundColor: renk }]} />
              <Text style={stiller.not}>{ad}</Text>
            </View>
          ))}
        </View>
      </Bolum>

      <Bolum ad="Yazı stilleri" aciklama="Başlıklar, kart metni ve gövde">
        <Text style={Yazi.sonBaslik}>Son başlığı</Text>
        <Text style={Yazi.kart}>Kart metni: Karar senin.</Text>
        <Text style={Yazi.baslik}>BAŞLIK</Text>
        <Text style={Yazi.etiket}>Etiket</Text>
        <Text style={Yazi.govde}>Gövde metni</Text>
        <Text style={Yazi.kucuk}>Küçük metin</Text>
      </Bolum>

      <Bolum ad="Dugme" aciklama="Birincil, ikincil, tehlike, yükleniyor, kapalı">
        <Dugme etiket="BİRİNCİL" onPress={bos} />
        <Dugme etiket="İKİNCİL" varyant="ikincil" onPress={bos} />
        <Dugme etiket="TEHLİKE" varyant="tehlike" onPress={bos} />
        <Dugme etiket="YÜKLENİYOR" yukleniyor onPress={bos} />
        <Dugme etiket="KAPALI" devreDisi onPress={bos} />
      </Bolum>

      <Bolum ad="GirisAlani" aciklama="Normal ve hatalı metin kutusu">
        <GirisAlani etiket="Oyuncu adı" placeholder="Bir şey yaz" value={metin} onChangeText={metinKoy} />
        <GirisAlani etiket="Hatalı alan" defaultValue="ab" hata="En az 3 karakter olmalı" />
      </Bolum>

      <Bolum ad="Kutu" aciklama="Piksel çerçeve, normal ve vurgulu">
        <Kutu><Text style={Yazi.govde}>Normal kutu</Text></Kutu>
        <Kutu vurgulu><Text style={Yazi.govde}>Vurgulu kutu</Text></Kutu>
      </Bolum>

      <Bolum ad="HataKutusu" aciklama="Hata mesajı ve tekrar dene düğmesi">
        <HataKutusu mesaj="Bağlantı kurulamadı." tekrarEtiketi="TEKRAR DENE" onTekrar={bos} />
      </Bolum>

      <Bolum ad="BosDurum" aciklama="Liste boşken görünür">
        <BosDurum baslik="Henüz kariyer yok" aciklama="İlk kariyerini başlat." />
      </Bolum>

      <Bolum ad="YuklemeGostergesi" aciklama="Veri beklenirken">
        <View style={stiller.yukleme}><YuklemeGostergesi metin="Yükleniyor" /></View>
      </Bolum>

      <Bolum ad="Ikon" aciklama="Uygulamanın ikon seti">
        <View style={stiller.satir}>
          {IKONLAR.map((ad) => (
            <View key={ad} style={stiller.renkOge}>
              <Ikon ad={ad} boyut={26} renk={Renk.vurgu} />
              <Text style={stiller.not}>{ad}</Text>
            </View>
          ))}
        </View>
      </Bolum>

      <Bolum ad="Zemin" aciklama="Yavaşça hareket eden arka plan">
        <View style={stiller.zemin}><Zemin gorsel={ZeminGorseli.altyapi} karartma={0.2} /></View>
      </Bolum>

      <Bolum ad="BarSeridi + SuruklenebilirKart" aciklama="Kartı sağa sola sürükle: barlar parlar, bırakınca sıradaki kart gelir">
        <BarSeridi
          degerler={{ yetenek: 62, fitness: 45, itibar: 78, para: 12 }}
          parlayan={parlayan}
          ilerleme={ilerleme}
          uyari={['para']}
          etiket={m.gostergeler}
        />
        <View style={stiller.kart}>
          <SuruklenebilirKart
            kart={kart}
            kartAnahtari={sira}
            karakterAdi={karakterAdi(veri, kart.karakter)}
            portre={karakterGorseli(veri, kart.karakter, GORSEL_DURUMU)}
            mekan={mekanGorseli(veri, kart.mekan, GORSEL_DURUMU)}
            ilerleme={ilerleme}
            onSecim={() => {
              onizlemeKoy(null);
              siraKoy((s) => s + 1);
            }}
            onOnizleme={onizlemeKoy}
            erisimSol={m.secimSol + m.secimAcikla(kart.sol.etiket)}
            erisimSag={m.secimSag + m.secimAcikla(kart.sag.etiket)}
            riskliEtiketi={m.riskli}
            dil={dil}
          />
        </View>
      </Bolum>

      <Bolum ad="SonucKatmani" aciklama="Karardan sonra ne olduğunu gösterir">
        <View style={stiller.sahne}>
          <SonucKatmani
            sonuc={{ metin: 'Hoca maçtan sonra yanına geldi. Bu kez bağırmadı.', sakatlik: null, degisim: { yetenek: 6, fitness: -4 } }}
            m={m}
            onDevam={bos}
          />
        </View>
      </Bolum>

      <Bolum ad="PenaltiEkrani" aciklama="Tam ekran mini oyun; vuruştan sonra vitrine döner">
        <Dugme etiket="PENALTIYI AÇ" onPress={() => penaltiKoy(true)} />
      </Bolum>

      <Bolum ad="BitisEkrani" aciklama="Kariyer bitince çıkan özet">
        <View style={stiller.bitis}>
          <BitisEkrani
            m={m}
            emeklilik
            baslik="Efsane"
            metin="Son maçında tribün adını söyledi. Sen de ilk kez dönüp dinledin."
            yas={36}
            kartSayisi={74}
            basarimAdlari={['İlk krampon', 'Kaptan']}
            kayit="kaydedildi"
            onTekrarDene={bos}
            onYeni={bos}
            onMenu={bos}
            onKariyerler={bos}
          />
        </View>
      </Bolum>

      {penalti ? <PenaltiEkrani baslik="Son dakika penaltısı" yetenek={60} m={m} dil={dil} onSonuc={() => penaltiKoy(false)} /> : null}
    </>
  );
}

const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  icerik: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: Bosluk.xl, gap: Bosluk.xxl },
  logo: { ...Yazi.baslik, letterSpacing: 12, color: Renk.vurgu, textAlign: 'center' },
  sekmeler: { flexDirection: 'row', gap: Bosluk.m },
  sekme: { flex: 1 },
  satir: { flexDirection: 'row', flexWrap: 'wrap', gap: Bosluk.m },
  renkOge: { width: 84, alignItems: 'center', gap: Bosluk.xs },
  renk: { width: 48, height: 48, borderWidth: 2, borderColor: Renk.cizgi },
  not: { ...Yazi.kucuk, letterSpacing: 0 },
  yukleme: { height: 120 },
  zemin: { height: 220, overflow: 'hidden' },
  kart: { height: 520 },
  sahne: { height: 380, overflow: 'hidden' },
  bitis: { height: 620 },
});
