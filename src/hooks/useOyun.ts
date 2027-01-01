/**
 * Oyun hook'u: arayüz durumu `useReducer`'da. Her karardan sonra kayıt
 * AsyncStorage'a yazılır; bitişte silinir, başarımlar eklenir ve kariyer sunucuya gönderilir.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';

import { kariyerOlustur } from '@/api';
import type { Hamle, OyunKaniti } from '@/motor/dogrula';
import { oyunAnahtarlari } from '@/ayar/anahtarlar';
import { useAuth } from '@/baglam/AuthBaglami';
import { useAyarlar } from '@/baglam/AyarBaglami';
import {
  Oyun,
  secimOf,
  sonBul,
  yeniKazanilanlar,
  type Kart,
  type Son,
  type Veri as MotorVeri,
} from '@/motor';
import { veriYukle } from '@/veri';
import { ILK_DURUM, oyunReducer, type OyunDurumu } from './oyunDurum';
import { basarimListesiCoz, kayitCoz, kayitPaketle, type OyunModu } from './oyunKayit';
import { sonucNoOf, type PenaltiSonucu } from './oyunPenalti';
import type { Yon } from './oyunMantik';

/** Oyun ekranından hook'a gelen açılış bilgisi. */
export interface OyunGirdisi {
  mod: OyunModu;
  oyuncuAdi: string;
}

/** Hook'un oyun ekranına sunduğu durum ve eylemler. */
export interface OyunKolu {
  durum: OyunDurumu;
  veri: MotorVeri;
  /** Bitmişse bitiş kaydı (başlık + metin). */
  son: Son | undefined;
  /** Bu kariyerin açtığı yeni başarımların adları (geçerli dilde). */
  basarimAdlari: string[];
  sec: (yon: Yon) => void;
  onizlemeKoy: (yon: Yon | null) => void;
  penaltiBitti: (sonuc: PenaltiSonucu | null) => void;
  sonucuKapat: () => void;
  kaydiTekrarla: () => void;
  yeniKariyer: () => void;
}

// Motor durumundan ekranın çizeceği alanların kopyasını alır (yeni referans = yeniden çizim).
function ekranVerisi({ yas, kartSayisi, barlar, koken, aktifBolgeler }: Oyun['d']) {
  return { yas, kartSayisi, barlar: { ...barlar }, bolge: { koken, aktifBolgeler: new Set(aktifBolgeler) } };
}

// Yeni kariyer için rastgele tohum.
function rastgeleTohum(): number {
  return Math.floor(Math.random() * 0x7fffffff);
}

/** Oyun akışını yöneten hook: motoru tutar, kararları uygular, kaydeder ve sonucu sunucuya gönderir. */
export function useOyun({ mod, oyuncuAdi: gelenAd }: OyunGirdisi): OyunKolu {
  const { dil } = useAyarlar();
  const { token, kullanici } = useAuth();
  const { kariyer, basarimlar } = oyunAnahtarlari(kullanici!.id);
  const veri = useMemo(() => veriYukle(dil), [dil]);

  // durum ekrana yansır; motor nesnesi ref'te tutulur çünkü yerinde değişir.
  const [durum, gonder] = useReducer(oyunReducer, ILK_DURUM);
  const oyunRef = useRef<Oyun | null>(null);
  // Oyuncu adı, mod, içerik, hamle listesi ve sunucuya gidecek yük: render gerektirmeyen değerler.
  const adRef = useRef(gelenAd);
  const modRef = useRef<'yeni' | 'gunluk'>(mod === 'gunluk' ? 'gunluk' : 'yeni');
  const veriRef = useRef(veri);
  const hamleler = useRef<Hamle[]>([]);
  const yukRef = useRef<OyunKaniti | null>(null);
  // Asenkron işlerin her zaman güncel jetonu görmesi için.
  const tokenRef = useRef(token);
  useLayoutEffect(() => {
    tokenRef.current = token;
  });
  // bagliRef: ekran hâlâ açık mı; oturumNoRef: eski oyuna ait asenkron sonuçları ayıklar.
  const bagliRef = useRef(true);
  const oturumNoRef = useRef(0);
  // Aynı kariyerin iki kez gönderilmesini önler; kuyruk yerel yazma/silme sırasını korur.
  const kayitDurumRef = useRef<'bosta' | 'ucusta' | 'tamam'>('bosta');
  const kayitKuyruguRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    bagliRef.current = true;
    return () => {
      bagliRef.current = false;
    };
  }, []);

  // ---------------------------------------------------------------- kayıt
  // AsyncStorage işlemlerini birbiri ardına çalıştırır.
  const yerelKuyrukla = useCallback((is: () => Promise<void>) => {
    kayitKuyruguRef.current = kayitKuyruguRef.current.then(is, is).catch(() => undefined);
    return kayitKuyruguRef.current;
  }, []);

  // Devam eden oyunu cihaza yazar.
  const yerelYaz = useCallback(
    (oyun: Oyun) => {
      const paket = kayitPaketle(adRef.current, modRef.current, oyun.kaydet(), hamleler.current);
      yerelKuyrukla(() => AsyncStorage.setItem(kariyer, paket));
    },
    [yerelKuyrukla, kariyer],
  );

  // Biten ya da bozuk yerel kaydı siler.
  const yerelSil = useCallback(() => {
    return yerelKuyrukla(() => AsyncStorage.removeItem(kariyer));
  }, [yerelKuyrukla, kariyer]);

  // Oyun kanıtını sunucuya gönderir ve kayıt durumunu ekrana bildirir.
  const sunucuyaGonder = useCallback(async (oturumNo: number) => {
    const yuk = yukRef.current;
    const t = tokenRef.current;
    if (!yuk || kayitDurumRef.current !== 'bosta') return;
    if (!t) {
      if (bagliRef.current && oturumNoRef.current === oturumNo) {
        gonder({ tur: 'kayit', durum: 'hata' });
      }
      return;
    }
    kayitDurumRef.current = 'ucusta';
    if (bagliRef.current && oturumNoRef.current === oturumNo) {
      gonder({ tur: 'kayit', durum: 'kaydediliyor' });
    }
    try {
      await kariyerOlustur(yuk);
      kayitDurumRef.current = 'tamam';
      if (bagliRef.current && oturumNoRef.current === oturumNo) {
        gonder({ tur: 'kayit', durum: 'kaydedildi' });
      }
    } catch {
      kayitDurumRef.current = 'bosta';
      if (bagliRef.current && oturumNoRef.current === oturumNo) {
        gonder({ tur: 'kayit', durum: 'hata' });
      }
    }
  }, []);

  // Oyun bitince: yerel kaydı sil, başarımları ekle, kariyeri sunucuya gönder.
  const bitisiIsle = useCallback(
    async (oyun: Oyun, oturumNo: number) => {
      const v = veriRef.current;
      yerelSil();

      // Başarımlar: yalnız yerelde, daha önce açılmamış olanlar eklenir.
      let yeniIdler: string[] = [];
      try {
        const acilan = basarimListesiCoz(await AsyncStorage.getItem(basarimlar));
        const yeni = yeniKazanilanlar(v.basarimlar, new Set(acilan), oyun.d, oyun.bitis);
        yeniIdler = yeni.map((b) => b.id);
        if (yeniIdler.length > 0) {
          await AsyncStorage.setItem(basarimlar, JSON.stringify([...acilan, ...yeniIdler]));
        }
      } catch {
        // Başarım yazılamazsa oyun akışı durmaz.
      }
      if (!bagliRef.current || oturumNoRef.current !== oturumNo) return;
      gonder({ tur: 'basarimlar', idler: yeniIdler });

      yukRef.current = {
        oyuncuAdi: adRef.current.trim().slice(0, 24) || '—',
        tohum: oyun.d.tohum,
        dil: v.dil,
        gunluk: oyun.d.mod === 'gunluk',
        hamleler: hamleler.current,
      };
      await sunucuyaGonder(oturumNo);
    },
    [sunucuyaGonder, yerelSil, basarimlar],
  );

  // --------------------------------------------------------------- başlatma
  // Yeni, günlük ya da kayıtlı oyunu kurup ilk kartı ekrana verir.
  const baslat = useCallback(
    async (istenen: OyunModu) => {
      const oturumNo = ++oturumNoRef.current;
      kayitDurumRef.current = 'bosta';
      yukRef.current = null;
      hamleler.current = [];
      const v = veriRef.current;
      let oyun: Oyun | null = null;

      if (istenen === 'devam') {
        await kayitKuyruguRef.current;
        const kayit = kayitCoz(await AsyncStorage.getItem(kariyer).catch(() => null));
        if (!bagliRef.current || oturumNoRef.current !== oturumNo) return;
        if (kayit) {
          try {
            oyun = Oyun.yukle(v, kayit.oyun);
            adRef.current = kayit.oyuncuAdi;
            modRef.current = kayit.mod;
            hamleler.current = kayit.hamleler;
          } catch {
            oyun = null; // uyumsuz sürüm
          }
        }
        if (!oyun) {
          await yerelSil();
          if (bagliRef.current && oturumNoRef.current === oturumNo) router.replace('/');
          return;
        }
      } else if (istenen === 'gunluk') {
        modRef.current = 'gunluk';
        oyun = Oyun.gunluk({ kartlar: v.kartlar, sonlar: v.sonlar, profiller: v.profiller, kokenler: v.kokenler });
        yerelYaz(oyun);
      } else {
        modRef.current = 'yeni';
        oyun = Oyun.yeni(v, rastgeleTohum());
        yerelYaz(oyun);
      }

      if (!bagliRef.current || oturumNoRef.current !== oturumNo) return;
      oyunRef.current = oyun;
      gonder({
        tur: 'baslat',
        kart: oyun.sonrakiKart(),
        ...ekranVerisi(oyun.d),
      });
    },
    [yerelSil, yerelYaz, kariyer],
  );

  // Oyun ekran açılışında yalnız bir kez başlatılır.
  const basladi = useRef(false);
  useEffect(() => {
    if (basladi.current) return;
    basladi.current = true;
    baslat(mod).catch(() => {
      if (bagliRef.current) router.replace('/');
    });
  }, [baslat, mod]);

  // Dil değişince aynı kariyer sürer: durum kayıttan yeni içerikle kurulur, ekrandaki kart aynı id ile bulunur.
  useEffect(() => {
    if (veriRef.current === veri) return;
    veriRef.current = veri;
    const oyun = oyunRef.current;
    if (!oyun) return;
    const yeni = Oyun.yukle(veri, oyun.kaydet());
    yeni.bitis = oyun.bitis;
    oyunRef.current = yeni;
    const kartId = durum.kart?.id;
    const kart = kartId ? yeni.kartIndex.get(kartId) : undefined;
    if (kart) gonder({ tur: 'kartDegisti', kart });
  }, [veri, durum.kart?.id]);

  // ---------------------------------------------------------------- karar
  // Kararı motora uygular, kaydeder ve sıradaki kartı ekrana gönderir.
  const uygula = useCallback(
    (kart: Kart, yon: Yon, sonucNo?: number) => {
      const oyun = oyunRef.current;
      if (!oyun || oyun.bitis !== null) return;
      const rapor = oyun.oyna(kart, yon, sonucNo);
      hamleler.current.push({ yon, sonucNo });
      const bitti = oyun.bitis !== null;
      // Kayıt kart ÇEKİLMEDEN önce alınır: devam edince aynı kart (zincir kuyruğu dahil) yeniden çekilir.
      if (!bitti) yerelYaz(oyun);
      const sonraki = bitti ? null : oyun.sonrakiKart();
      gonder({
        tur: 'karar',
        rapor,
        kart: sonraki,
        ...ekranVerisi(oyun.d),
        bitisId: oyun.bitis,
      });
      if (bitti) {
        const oturumNo = oturumNoRef.current;
        bitisiIsle(oyun, oturumNo).catch(() => {
          if (bagliRef.current && oturumNoRef.current === oturumNo) {
            gonder({ tur: 'kayit', durum: 'hata' });
          }
        });
      }
    },
    [bitisiIsle, yerelYaz],
  );

  // Sol/sağ seçim; katman açıkken yok sayılır.
  const sec = useCallback(
    (yon: Yon) => {
      const kart = durum.kart;
      if (!kart || durum.penalti || durum.sonuc || durum.asama !== 'oynuyor') return;
      const secim = secimOf(kart, yon);
      // Mini oyunlu dalda zarı oyuncu atar: kart oynanmadan önce penaltı ekranı açılır.
      if (secim.mini?.tur === 'penalti' && secim.riskli) {
        gonder({ tur: 'penaltiAc', istek: { yon, mini: secim.mini } });
        return;
      }
      uygula(kart, yon);
    },
    [durum.kart, durum.penalti, durum.sonuc, durum.asama, uygula],
  );

  // Penaltı ekranı kapanınca kart, vuruşun sonucuyla oynanır.
  const penaltiBitti = useCallback(
    (sonuc: PenaltiSonucu | null) => {
      const kart = durum.kart;
      const istek = durum.penalti;
      if (!kart || !istek) return;
      gonder({ tur: 'penaltiKapat' });
      // -1: ekran geri tuşuyla kapandı, zar motora kalır.
      const no = sonucNoOf(sonuc);
      uygula(kart, istek.yon, no >= 0 ? no : undefined);
    },
    [durum.kart, durum.penalti, uygula],
  );

  // Ekrana verilen küçük eylemler: önizleme, sonuç katmanını kapatma, sunucu kaydını tekrarlama.
  const onizlemeKoy = useCallback((yon: Yon | null) => gonder({ tur: 'onizleme', yon }), []);
  const sonucuKapat = useCallback(() => gonder({ tur: 'sonucKapat' }), []);
  const kaydiTekrarla = useCallback(() => {
    const oturumNo = oturumNoRef.current;
    sunucuyaGonder(oturumNo).catch(() => {
      if (bagliRef.current && oturumNoRef.current === oturumNo) {
        gonder({ tur: 'kayit', durum: 'hata' });
      }
    });
  }, [sunucuyaGonder]);

  // Bitiş ekranından yeni kariyer başlatır.
  const yeniKariyer = useCallback(() => {
    yerelSil();
    // Günlük kader günde tek tohum: "yeni kariyer" her zaman rastgele bir çocukla başlar.
    baslat('yeni').catch(() => {
      if (bagliRef.current) router.replace('/');
    });
  }, [baslat, yerelSil]);

  // Bitiş kaydı ve yeni başarım adları, geçerli dildeki içerikten bulunur.
  const son = durum.bitisId ? sonBul(veri, durum.bitisId) : undefined;
  const basarimAdlari = useMemo(
    () =>
      durum.yeniBasarimlar.map((id) => veri.basarimlar.find((b) => b.id === id)?.ad ?? id),
    [durum.yeniBasarimlar, veri],
  );

  return {
    durum,
    veri,
    son,
    basarimAdlari,
    sec,
    onizlemeKoy,
    penaltiBitti,
    sonucuKapat,
    kaydiTekrarla,
    yeniKariyer,
  };
}
