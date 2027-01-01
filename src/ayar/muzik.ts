/**
 * Müziğin TEK kapısı: expo-audio başka yerde çağrılmaz. Anahtar açıksa menü parçası düşük sesle
 * döngüde çalar, kapalıysa durur. Hatalar yutulur ama `sonHata`da durur (ses arızası ekranda görünmez).
 */
import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';

// acik: müzik ayarı; calar: tek oynatıcı; oturum / calarKuruluyor: süren kurulum sözleri.
let acik = true;
let calar: AudioPlayer | null = null;
let oturum: Promise<void> | null = null;
let calarKuruluyor: Promise<AudioPlayer> | null = null;
let sonHataDegeri: unknown = null;

// Ses modunu yalnız bir kez ayarlar.
function oturumuKur(): Promise<void> {
  // Sessize alma anahtarına uy ve oyuncunun kendi müziğini kesme (iOS ambient karşılığı).
  // Hata olursa söz sıfırlanır, bir sonraki çağrı yeniden dener.
  oturum ??= setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch((hata: unknown) => {
    oturum = null;
    throw hata;
  });
  return oturum;
}

// Oynatıcıyı ilk ihtiyaçta oluşturur.
function calariKur(): Promise<AudioPlayer> {
  // Tek söz: eşzamanlı iki çağrı iki AudioPlayer yaratıp birini sızdırmasın.
  calarKuruluyor ??= oturumuKur().then(() => {
    const c = createAudioPlayer(require('../../assets/ses/menu.m4a') as number);
    c.loop = true;
    // Parça zaten yüksek genlikte üretildi; arka planda kalsın diye kısılıyor.
    c.volume = 0.35;
    calar = c;
    return c;
  });
  calarKuruluyor.catch(() => {
    calarKuruluyor = null;
  });
  return calarKuruluyor;
}

// Senkron ya da asenkron hatayı yakalayıp sonHata'ya yazar.
function guvenli(is: () => void | Promise<void>): void {
  try {
    const sonuc = is();
    if (sonuc) sonuc.catch((hata: unknown) => (sonHataDegeri = hata));
  } catch (hata) {
    sonHataDegeri = hata;
  }
}

// Parçayı başlatır (gerekirse önce oynatıcıyı kurar).
function cal(): void {
  guvenli(async () => {
    const c = calar ?? (await calariKur());
    // Kurulum beklenirken ayar kapanmış olabilir.
    if (!acik) return;
    c.play();
  });
}

// Çalan parçayı duraklatır.
function durdur(): void {
  guvenli(() => calar?.pause());
}

// Güncel ayara göre çal ya da durdur.
function tazele(): void {
  if (acik) cal();
  else durdur();
}

/** Uygulamanın kullandığı müzik arayüzü. */
export const Muzik = {
  /** Ayar değiştiğinde ve açılışta çağrılır. */
  ayarla(deger: boolean): void {
    if (deger === acik && calar) return;
    acik = deger;
    tazele();
  },
  get acik(): boolean {
    return acik;
  },
  get sonHata(): unknown {
    return sonHataDegeri;
  },
};
