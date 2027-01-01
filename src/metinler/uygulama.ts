/**
 * Kabuk (giriş, menü, listeler, ayarlar) metinleri, Türkçe ve İngilizce. Ekranlarda gömülü metin
 * yok: `metin(dil).anahtar`. İngilizce nesne Türkçenin tipini taşımak zorunda, eksik anahtar derlenmez.
 */
/** Desteklenen arayüz dilleri. */
export type Dil = 'tr' | 'en';

/** Türkçe metinler; anahtarların tek kaynağı. */
const tr = {
  uygulamaAdi: 'SAHA',
  altBaslik: 'Her kart bir karar. Her karar geri alınamaz.',
  yukleniyor: 'Yükleniyor…',
  tekrarDene: 'TEKRAR DENE',
  vazgec: 'VAZGEÇ',
  tamam: 'TAMAM',
  sil: 'SİL',
  kaydet: 'KAYDET',
  duzenle: 'DÜZENLE',
  geri: 'GERİ',
  hata: 'Bir şeyler ters gitti.',
  baglantiHatasi: 'Sunucuya ulaşılamadı.',

  // giriş / kayıt
  giris: 'GİRİŞ YAP',
  kayit: 'KAYIT OL',
  kullaniciAdi: 'Kullanıcı adı',
  sifre: 'Şifre',
  sifreTekrar: 'Şifre tekrar',
  hesapYok: 'Hesabın yok mu? Kayıt ol',
  hesapVar: 'Zaten hesabın var mı? Giriş yap',
  supabaseAyarliDegil:
    'Supabase ayarlı değil. .env dosyasına EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_ANON_KEY ekleyin.',
  hataKullaniciAdiBos: 'Kullanıcı adı gerekli.',
  hataKullaniciAdiUzunluk: 'Kullanıcı adı 3-20 karakter olmalı.',
  hataKullaniciAdiKarakter: 'Yalnız harf, rakam ve _ kullanılabilir.',
  eposta: 'E-posta',
  eskiHesapIpucu: 'E-posta eklemeden açtığın eski hesaba kullanıcı adınla girebilirsin.',
  dogrulaBaslik: 'E-POSTANI DOĞRULA',
  dogrulaAciklama: (eposta: string): string => `${eposta} adresine gönderilen kodu gir. Görmüyorsan spam klasörüne bak.`,
  dogrulaKod: 'Doğrulama kodu',
  dogrula: 'DOĞRULA',
  koduYenidenGonder: 'KODU YENİDEN GÖNDER',
  koduBekle: (saniye: number): string => `YENİDEN GÖNDER (${saniye})`,
  kodGonderildi: 'Yeni kod gönderildi.',
  giriseDon: 'Giriş ekranına dön',
  hataEpostaBos: 'E-posta gerekli.',
  hataEpostaGecersiz: 'Geçerli bir e-posta gir.',
  hataKodGecersiz: 'E-postadaki kodu eksiksiz gir.',
  hataSifreKisa: 'Şifre en az 8 karakter olmalı.',
  hataSifreEslesmiyor: 'Şifreler aynı değil.',

  // sekmeler
  sekmeMenu: 'MENÜ',
  sekmeKariyerler: 'KARİYERLER',
  sekmeBasarimlar: 'BAŞARIMLAR',
  sekmeProfil: 'PROFİL',

  // menü
  yeniKariyer: 'YENİ KARİYER',
  devamEt: 'DEVAM ET',
  gunlukKader: 'GÜNLÜK KADER',
  gunlukAciklama: 'Bugün herkes aynı çocukla başlar.',
  yarimOnayBaslik: 'Yarım kariyerin var',
  yarimOnayMetin: 'Yeni bir oyun başlatırsan yarım kalan kariyerin silinecek.',
  yarimOnayDevam: 'YENİ OYUN',
  oyuncuAdiSor: 'Oyuncunun adı ne?',
  oyuncuAdi: 'Oyuncu adı',
  oyuncuAdiHata: 'Ad 1-24 karakter olmalı.',
  basla: 'BAŞLA',
  liderlik: 'EN UZUN KARİYERLER',
  ayarlar: 'AYARLAR',
  yasKisa: (yas: number): string => `${Math.floor(yas)} yaş`,
  kartKisa: (sayi: number): string => `${sayi} karar`,

  // kariyerler
  kariyerlerBaslik: 'KARİYERLER',
  filtreTumu: 'TÜMÜ',
  filtreFavoriler: 'FAVORİLER',
  kariyerYok: 'Henüz biten bir kariyerin yok.',
  kariyerYokAciklama: 'Bir kariyeri sonuna kadar oyna, burada görünsün.',
  favoriYok: 'Favori kariyerin yok.',
  favoriYokAciklama: 'Yıldıza dokunarak bir kariyeri favorine ekle.',
  silOnayBaslik: 'Kariyeri sil',
  silOnayMetin: (ad: string): string => `"${ad}" kalıcı olarak silinecek.`,
  favoriEkle: 'Favorilere ekle',
  favoridenCikar: 'Favorilerden çıkar',
  gunlukEtiket: 'GÜNLÜK',

  // detay
  detayBaslik: 'KARİYER',
  detayYuklenemedi: 'Kariyer yüklenemedi.',
  oyuncuAdiEtiket: 'OYUNCU ADI',
  notEtiket: 'NOT',
  notYer: 'Bu kariyer hakkında bir not…',
  notYok: 'Not yok.',
  favoriEtiket: 'Favori',
  barlar: 'SON DURUM',
  basarimlarBaslik: 'AÇILAN BAŞARIMLAR',
  basarimYokBu: 'Bu kariyerde başarım açılmadı.',
  barAdlari: {
    fitness: 'Beden',
    yetenek: 'Yetenek',
    itibar: 'İtibar',
    para: 'Para',
  } as Record<string, string>,
  kunyeYas: 'YAŞ',
  kunyeKarar: 'KARAR',
  tarih: (iso: string, dil: Dil): string =>
    new Date(iso).toLocaleDateString(dil === 'tr' ? 'tr-TR' : 'en-GB'),
  kaydedilmediBaslik: 'Kaydedilmemiş değişiklik',
  kaydedilmediMetin: 'Çıkarsan değişikliklerin kaybolur.',
  cik: 'ÇIK',

  // başarımlar
  basarimlarBaslikSekme: 'BAŞARIMLAR',
  basarimSayaci: (acik: number, toplam: number): string => `${acik} / ${toplam}`,
  basarimKilitli: 'Kilitli',

  // profil
  profilBaslik: 'PROFİL',
  istatistik: 'İSTATİSTİKLER',
  toplamKariyer: 'Toplam kariyer',
  enUzunYas: 'En uzun kariyer',
  favoriSayisi: 'Favori',
  cikisYap: 'ÇIKIŞ YAP',
  cikisOnayBaslik: 'Çıkış yap',
  cikisOnayMetin: 'Hesabından çıkılacak. Devam eden kariyerin bu cihazda kalır.',

  // ayarlar
  ayarlarBaslik: 'AYARLAR',
  dil: 'DİL',
  titresim: 'TİTREŞİM',
  titresimAciklama: 'Kart bırakılınca ve sonuçlarda hafif titreşim.',
  muzik: 'MÜZİK',
  muzikAciklama: 'Menü ve oyun boyunca arka plan müziği.',
  surum: 'Sürüm',
  yerelSil: 'YEREL KAYITLARI SİL',
  yerelSilAciklama: 'Devam eden kariyeri ve açılan başarımları bu cihazdan siler.',
  yerelSilOnayBaslik: 'Yerel kayıtları sil',
  yerelSilOnayMetin: 'Devam eden kariyer ve başarımlar silinecek. Sunucudaki kariyerler etkilenmez.',
  yerelSilindi: 'Yerel kayıtlar silindi.',
  kapat: 'KAPAT',
} as const;

/** Türkçe nesnenin anahtar ve fonksiyon imzaları; İngilizce nesne buna uymak zorunda. */
type Metinler = {
  [K in keyof typeof tr]: (typeof tr)[K] extends (...args: infer A) => string
    ? (...args: A) => string
    : (typeof tr)[K] extends Record<string, string>
      ? Record<string, string>
      : string;
};

/** İngilizce metinler. */
const en: Metinler = {
  uygulamaAdi: 'SAHA',
  altBaslik: 'Every card is a decision. Every decision is final.',
  yukleniyor: 'Loading…',
  tekrarDene: 'TRY AGAIN',
  vazgec: 'CANCEL',
  tamam: 'OK',
  sil: 'DELETE',
  kaydet: 'SAVE',
  duzenle: 'EDIT',
  geri: 'BACK',
  hata: 'Something went wrong.',
  baglantiHatasi: 'Could not reach the server.',

  giris: 'LOG IN',
  kayit: 'SIGN UP',
  kullaniciAdi: 'Username',
  sifre: 'Password',
  sifreTekrar: 'Repeat password',
  hesapYok: "Don't have an account? Sign up",
  hesapVar: 'Already have an account? Log in',
  supabaseAyarliDegil:
    'Supabase is not configured. Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY to .env.',
  hataKullaniciAdiBos: 'Username is required.',
  hataKullaniciAdiUzunluk: 'Username must be 3-20 characters.',
  hataKullaniciAdiKarakter: 'Only letters, digits and _ are allowed.',
  eposta: 'Email',
  eskiHesapIpucu: 'If your older account has no email, log in with your username.',
  dogrulaBaslik: 'VERIFY YOUR EMAIL',
  dogrulaAciklama: (eposta) => `Enter the code sent to ${eposta}. Check your spam folder if you can't find it.`,
  dogrulaKod: 'Verification code',
  dogrula: 'VERIFY',
  koduYenidenGonder: 'RESEND CODE',
  koduBekle: (saniye) => `RESEND (${saniye})`,
  kodGonderildi: 'A new code has been sent.',
  giriseDon: 'Back to log in',
  hataEpostaBos: 'Email is required.',
  hataEpostaGecersiz: 'Enter a valid email.',
  hataKodGecersiz: 'Enter the full code from the email.',
  hataSifreKisa: 'Password must be at least 8 characters.',
  hataSifreEslesmiyor: 'Passwords do not match.',

  sekmeMenu: 'MENU',
  sekmeKariyerler: 'CAREERS',
  sekmeBasarimlar: 'ACHIEVEMENTS',
  sekmeProfil: 'PROFILE',

  yeniKariyer: 'NEW CAREER',
  devamEt: 'CONTINUE',
  gunlukKader: 'DAILY FATE',
  gunlukAciklama: 'Today everyone starts with the same kid.',
  yarimOnayBaslik: 'You have an unfinished career',
  yarimOnayMetin: 'If you start a new game, your unfinished career will be deleted.',
  yarimOnayDevam: 'NEW GAME',
  oyuncuAdiSor: "What is the player's name?",
  oyuncuAdi: 'Player name',
  oyuncuAdiHata: 'Name must be 1-24 characters.',
  basla: 'START',
  liderlik: 'LONGEST CAREERS',
  ayarlar: 'SETTINGS',
  yasKisa: (yas: number): string => `age ${Math.floor(yas)}`,
  kartKisa: (sayi: number): string => `${sayi} decisions`,

  kariyerlerBaslik: 'CAREERS',
  filtreTumu: 'ALL',
  filtreFavoriler: 'FAVORITES',
  kariyerYok: 'No finished careers yet.',
  kariyerYokAciklama: 'Play a career to the end and it will show up here.',
  favoriYok: 'No favorite careers.',
  favoriYokAciklama: 'Tap the star to add a career to your favorites.',
  silOnayBaslik: 'Delete career',
  silOnayMetin: (ad: string): string => `"${ad}" will be deleted permanently.`,
  favoriEkle: 'Add to favorites',
  favoridenCikar: 'Remove from favorites',
  gunlukEtiket: 'DAILY',

  detayBaslik: 'CAREER',
  detayYuklenemedi: 'Could not load the career.',
  oyuncuAdiEtiket: 'PLAYER NAME',
  notEtiket: 'NOTE',
  notYer: 'A note about this career…',
  notYok: 'No note.',
  favoriEtiket: 'Favorite',
  barlar: 'FINAL STATE',
  basarimlarBaslik: 'UNLOCKED ACHIEVEMENTS',
  basarimYokBu: 'No achievements unlocked in this career.',
  barAdlari: {
    fitness: 'Body',
    yetenek: 'Talent',
    itibar: 'Reputation',
    para: 'Money',
  },
  kunyeYas: 'AGE',
  kunyeKarar: 'DECISIONS',
  tarih: (iso: string, dil: Dil): string =>
    new Date(iso).toLocaleDateString(dil === 'tr' ? 'tr-TR' : 'en-GB'),
  kaydedilmediBaslik: 'Unsaved changes',
  kaydedilmediMetin: 'If you leave, your changes are lost.',
  cik: 'LEAVE',

  basarimlarBaslikSekme: 'ACHIEVEMENTS',
  basarimSayaci: (acik: number, toplam: number): string => `${acik} / ${toplam}`,
  basarimKilitli: 'Locked',

  profilBaslik: 'PROFILE',
  istatistik: 'STATISTICS',
  toplamKariyer: 'Total careers',
  enUzunYas: 'Longest career',
  favoriSayisi: 'Favorites',
  cikisYap: 'LOG OUT',
  cikisOnayBaslik: 'Log out',
  cikisOnayMetin: 'You will be logged out. Your ongoing career stays on this device.',

  ayarlarBaslik: 'SETTINGS',
  dil: 'LANGUAGE',
  titresim: 'VIBRATION',
  titresimAciklama: 'Light haptics on card release and results.',
  muzik: 'MUSIC',
  muzikAciklama: 'Background music in the menu and in game.',
  surum: 'Version',
  yerelSil: 'DELETE LOCAL DATA',
  yerelSilAciklama: 'Removes the ongoing career and unlocked achievements from this device.',
  yerelSilOnayBaslik: 'Delete local data',
  yerelSilOnayMetin: 'The ongoing career and achievements will be deleted. Server careers are not affected.',
  yerelSilindi: 'Local data deleted.',
  kapat: 'CLOSE',
};

const tablo: Record<Dil, Metinler> = { tr, en };

export function metin(dil: Dil): Metinler {
  return tablo[dil];
}

/** İlk açılışta cihaz dili: Türkçeyse `tr`, aksi halde `en` (Flutter `cihazDiline` ile aynı). */
export function cihazDili(): Dil {
  try {
    const bolge = Intl.DateTimeFormat().resolvedOptions().locale;
    return bolge.toLowerCase().startsWith('tr') ? 'tr' : 'en';
  } catch {
    return 'tr';
  }
}
