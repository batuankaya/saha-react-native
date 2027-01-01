/**
 * Penaltı mini oyunu: kale altı bölge, kalecinin kısa süreli (%85 dürüst) ipucu hareketi, oyuncu bölge seçer.
 * Sonuç (gol / kurtardı / dışarı) motora `sonucNo` olarak verilir. Ekranda rakam, bar adı ya da kartın etkisi yok.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';

import { Titresim } from '@/ayar/titresim';
import { buyut } from '@/hooks/oyunMantik';
import {
  BOLGELER,
  ipucuSuresi,
  penaltiCoz,
  penaltiKaleci,
  type Bolge,
  type PenaltiSonucu,
} from '@/hooks/oyunPenalti';
import type { OyunMetinleri } from '@/metinler/oyun';
import type { Dil } from '@/metinler/uygulama';
import { Bosluk, Renk } from '@/tema';
import { pikselCerceve } from './ortak';

/** Penaltı ekranının özellikleri. */
interface PenaltiEkraniProps {
  baslik: string;
  /** İpucu süresini belirler; sonuca karışmaz. */
  yetenek: number;
  m: OyunMetinleri;
  dil: Dil;
  /** Sonuç; ekran geri tuşuyla kapatılırsa null (zar motora kalır). */
  onSonuc: (sonuc: PenaltiSonucu | null) => void;
}

/** Penaltı atışı ekranı: ipucu gösterir, vuruşu çözer ve sonucu bildirir. */
export function PenaltiEkrani({ baslik, yetenek, m, dil, onSonuc }: PenaltiEkraniProps) {
  const rnd = Math.random;
  // Kalecinin atlayacağı yer ve ipucu, ekran açılırken bir kez belirlenir.
  const baslangic = useMemo(() => penaltiKaleci(rnd), [rnd]);
  // ipucuAcik: kaleci ipucu veriyor mu; vurus: seçilen bölge; sonuc: vuruş sonucu.
  const [ipucuAcik, ipucuAcikKoy] = useState(false);
  const [vurus, vurusKoy] = useState<Bolge | null>(null);
  const [sonuc, sonucKoy] = useState<PenaltiSonucu | null>(null);
  // vuruldu: çift vuruşu engeller; sonucZamanlayici: sonucu gösterdikten sonra kapatma süresi.
  const vuruldu = useRef(false);
  const sonucZamanlayici = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Zamanlayıcının güncel onSonuc fonksiyonunu çağırması için.
  const onSonucRef = useRef(onSonuc);
  useLayoutEffect(() => {
    onSonucRef.current = onSonuc;
  });

  useEffect(() => {
    // Kısa bir bekleme: oyuncu ekrana yerleşmeden ipucu geçmesin.
    const t1 = setTimeout(() => ipucuAcikKoy(true), 450);
    const t2 = setTimeout(() => ipucuAcikKoy(false), 450 + ipucuSuresi(yetenek));
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [yetenek]);

  // Ekran kapanırsa bekleyen zamanlayıcı iptal edilir.
  useEffect(() => {
    return () => {
      if (sonucZamanlayici.current !== null) clearTimeout(sonucZamanlayici.current);
    };
  }, []);

  // Bölge seçilince sonucu hesaplar, 1,15 sn gösterip bildirir.
  function vur(b: Bolge) {
    if (vuruldu.current) return;
    vuruldu.current = true;
    const s = penaltiCoz(baslangic.kaleci, b, rnd);
    vurusKoy(b);
    sonucKoy(s);
    Titresim.agir();
    sonucZamanlayici.current = setTimeout(() => {
      sonucZamanlayici.current = null;
      onSonucRef.current(s);
    }, 1150);
  }

  // Android geri tuşu: vuruş yapılmadıysa sonuçsuz kapatır.
  function geriBasildi() {
    // Vuruş zaten yapıldıysa geri tuşu sonucu bozmasın ya da çift çağrı üretmesin.
    if (vuruldu.current) return;
    vuruldu.current = true;
    onSonucRef.current(null);
  }

  // Sonuca karşılık gelen yazı ve kalecinin ekrandaki konumu.
  const sonucYazisi =
    sonuc === 'gol' ? m.penaltiGol : sonuc === 'kurtarildi' ? m.penaltiKurtardi : sonuc === 'aut' ? m.penaltiDisari : '';
  const kaleciSutun = vurus ? baslangic.kaleci.sutun : ipucuAcik ? baslangic.ipucu : 1;
  const kaleciUstte = vurus !== null && baslangic.kaleci.sira === 0;

  return (
    <Modal visible animationType="fade" transparent={false} onRequestClose={geriBasildi} statusBarTranslucent>
      <View style={stiller.kok}>
        <View style={stiller.icerik}>
          <Text style={stiller.baslik} accessibilityRole="header">
            {buyut(baslik, dil)}
          </Text>
          {/* Altı bölgeli kale: iki sıra, üç sütun. */}
          <View style={stiller.kale} accessible={false} accessibilityLabel={m.penaltiKale}>
            {[0, 1].map((sira) => (
              <View key={sira} style={stiller.sira}>
                {[0, 1, 2].map((sutun) => {
                  const b = BOLGELER[sira * 3 + sutun];
                  const secili = vurus?.sira === sira && vurus.sutun === sutun;
                  return (
                    <Pressable
                      key={sutun}
                      accessibilityRole="button"
                      accessibilityLabel={m.penaltiBolge(sira, sutun)}
                      accessibilityState={{ disabled: vurus !== null }}
                      disabled={vurus !== null}
                      onPress={() => vur(b)}
                      style={[stiller.kutu, secili && stiller.kutuSecili]}
                      testID={`penalti_${sira}_${sutun}`}
                    />
                  );
                })}
              </View>
            ))}
            {/* Kaleci: ipucu açıkken yaslanır, vuruştan sonra atladığı yerde durur. */}
            <View
              pointerEvents="none"
              style={[
                stiller.kaleci,
                { left: `${(kaleciSutun / 3) * 100}%`, top: kaleciUstte ? '12%' : '56%' },
              ]}
            >
              <MaterialCommunityIcons
                name="hand-back-right"
                size={34}
                color={ipucuAcik || vurus ? Renk.vurgu : Renk.metinSolgun}
              />
            </View>
          </View>
          <View style={stiller.durum}>
            {sonuc ? (
              <Text
                accessibilityLiveRegion="polite"
                style={[stiller.sonuc, { color: sonuc === 'gol' ? Renk.yukselis : Renk.dusus }]}
              >
                {sonucYazisi}
              </Text>
            ) : (
              <Text style={stiller.ipucu}>{m.penaltiIpucu}</Text>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

// Bileşenin stilleri.
const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin, alignItems: 'center', justifyContent: 'center', padding: Bosluk.xl },
  icerik: { width: '100%', maxWidth: 460, gap: Bosluk.xl, alignItems: 'center' },
  baslik: { color: Renk.metinSolgun, fontSize: 11, fontWeight: '700', letterSpacing: 2.4, textAlign: 'center' },
  kale: { ...pikselCerceve(Renk.yuzey, Renk.cizgi, 3), width: '100%', aspectRatio: 3 / 2, padding: Bosluk.s },
  sira: { flex: 1, flexDirection: 'row' },
  kutu: { flex: 1, margin: 3, borderWidth: 2, borderColor: Renk.yuzeyUst, borderRadius: 0 },
  kutuSecili: { borderColor: Renk.vurgu, backgroundColor: 'rgba(255,197,66,0.22)' },
  kaleci: { position: 'absolute', width: '33.33%', alignItems: 'center' },
  durum: { height: 34, justifyContent: 'center' },
  sonuc: { fontSize: 26, fontWeight: '900', letterSpacing: 4 },
  ipucu: { color: Renk.metinSolgun, fontSize: 11, fontWeight: '700', letterSpacing: 2.4 },
});
