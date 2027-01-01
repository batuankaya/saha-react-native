# SAHA — React Native sürümü: mimari ve dosya sözleşmesi

Kaynak: `/Users/batuhankaya/Projeler/saha` (Flutter). O depo **yalnız okunur**, hiçbir dosyasına yazılmaz.
Bu proje onun React Native (Expo SDK 58, TypeScript, expo-router) çevirisi + ders rubriği için eklenen
Supabase kimlik doğrulama / CRUD / API katmanlarıdır.

## Rubrik → nerede karşılanıyor

| # | Kriter | Karşılığı |
|---|---|---|
| 1 | Çalışma ve temel işlevler | Swipe kart oyunu uçtan uca: yeni kariyer → kartlar → bitiş → kayıt |
| 2 | RN temel bileşenleri | `View`, `Text`, `Image`/`ImageBackground`, `Pressable`, `TextInput`, `FlatList`, `ScrollView`, `Modal`, `Switch`, `ActivityIndicator`, `Animated` + `PanResponder` (swipe), `KeyboardAvoidingView`, `StyleSheet` |
| 3 | Ekranlar ve Navigation | expo-router: auth grubu (stack), sekmeler (tabs), oyun (tam ekran stack), dinamik `kariyer/[id]`, modal `ayarlar` |
| 4 | State ve Hooks | `useState`, `useEffect`, `useReducer` (oyun), `useContext` (Auth/Ayar), `useMemo`, `useCallback`, `useRef` (Animated), özel hook'lar (`useOyun`, `useKariyerler`) |
| 5 | CRUD | Biten kariyerler Supabase PostgreSQL'de (`kariyerler` tablosu): oluştur (kariyer bitince otomatik), listele + favori filtresi, detay, güncelle (oyuncu adı/not/favori), onaylı sil |
| 6 | API / veri kaynağı | Supabase (`@supabase/supabase-js`: Auth, PostgREST CRUD, `liderlik()` RPC, RLS şeması `supabase/sema.sql`) + `src/api/` istemci katmanı; oyun içeriği `assets/veri/*.json` |
| 7 | Login | Supabase Auth ile kayıt ol / e-posta kodu doğrula / giriş yap / çıkış, mobilde şifreli oturum kalıcılığı, `Stack.Protected` korumalı rotalar |
| 8 | UI/UX | 8-bit palet (`src/tema.ts`), yükleme/hata/boş durumları, haptik, müzik |
| 9 | Kod kalitesi | Katmanlar: motor (saf TS, UI'dan bağımsız) / api / baglam / hooks / bilesenler / app; jest testleri; `tsc --noEmit` |

## Klasörler ve katmanlar

```
src/
  tema.ts                 8-bit renk paleti, boşluk ve tipografi sabitleri
  motor/                  saf TS oyun motoru, React'e bağımlı değil
  veri/                   JSON yükleyici + çeviri bindirme + statik görsel haritası
  api/                    Supabase istemcisi (supabase.ts), eşleme (esleme.ts), authApi, kariyerApi, tipler
  baglam/                 AuthBaglami (Supabase oturum dinleyicisi), AyarBaglami
  ayar/                   anahtarlar.ts, titresim.ts, muzik.ts tek kapıları
  metinler/uygulama.ts    arayüz metinleri tr/en
  metinler/oyun.ts        oyun ekranı metinleri tr/en
  bilesenler/ortak/       Dugme, Kutu, GirisAlani, YuklemeGostergesi, HataKutusu, BosDurum, Zemin, onayIste
  bilesenler/oyun/        KartYuzu, SuruklenebilirKart, BarSeridi, SonucKatmani, PenaltiEkrani, BitisEkrani
  hooks/useOyun.ts        oyun akışı ve yerel/bulut kayıt
  hooks/useKariyerler.ts  kariyer listesi, favori filtresi, iyimser güncelleme, silme
  app/                    expo-router dosya tabanlı rotalar
supabase/
  sema.sql                idempotent tablolar (profiller, kariyerler), tetikleyiciler, RLS politikaları ve liderlik() RPC
```

## Motor sözleşmesi (`src/motor/index.ts` dışa verir)

Dart `lib/motor`, `lib/model`, `lib/veri` birebir TS'e çevrilir; isimler Türkçe camelCase kalır.

```ts
export type BarAdi = 'fitness' | 'yetenek' | 'itibar' | 'para';
export interface Rapor { sonucMetni?: string; sakatlik?: string; uyari: string[]; degisim: Record<string, number>; }
export class Oyun {
  constructor(o: { kartlar: Kart[]; sonlar: Son[]; tohum?: number; profiller?: BaslangicProfili[]; kokenler?: Koken[] });
  static gunluk(o: {...; tarih?: Date}): Oyun;
  d: Durum;                 // barlar, yas, kartSayisi, flagler, bolgeler, koken, baslangic ...
  bitis: string | null;     // son id
  sonrakiKart(): Kart | null;
  oyna(kart: Kart, yon: 'sol' | 'sag', sonucNo?: number): Rapor;
  kaydet(): object;         // Durum.kaydet karşılığı (JSON'a yazılabilir)
  static yukle(veri: Veri, kayit: object): Oyun;
}
export function veriYukle(dil: 'tr' | 'en'): Veri;
export function kazanilanBasarimlar(veri: Veri, oyun: Oyun): Basarim[];
export function sonBul(veri: Veri, id: string): Son | undefined;
export function gorselKaynagi(...): ImageSourcePropType;
```

## Supabase veri ve API sözleşmesi

Arka uç `supabase/sema.sql` ile kurulan Supabase (PostgreSQL + Auth + PostgREST + RLS) projesidir.

- **Kimlik doğrulama (`src/api/authApi.ts`)**:
  - Kayıt ve giriş gerçek e-postayla yapılır. Eski hesaplar kullanıcı adıyla girer; ad `<ascii_ad>@saha.app` iç adresine çevrilir (`kimlikEpostaya`, `kullaniciAdiEpostaya`).
  - `kayitOl` → `auth.signUp({ email, password, options: { data: { kullanici_adi } } })`; `auth.users` insert tetikleyicisi `public.profiller` satırını oluşturur. Supabase panelinde **Confirm email** açık olmalı ve e-posta şablonu `{{ .Token }}` içermelidir. Oturum dönmezse `null` verilir ve kod ekranı açılır.
  - `epostaKoduDogrula` → `auth.verifyOtp({ type: 'email' })`, `dogrulamaKoduGonder` → `auth.resend({ type: 'signup' })`.
  - `girisYap` → `auth.signInWithPassword`, `ben` → `auth.getUser`, `cikisYap` → `auth.signOut`.
  - Tüm Supabase hata kodları/mesajları Türkçe `ApiHatasi` sınıfına çevrilir (`401` geçersiz giriş, `403` doğrulanmamış e-posta, `409` alınmış kullanıcı adı veya e-posta, `0` ağ hatası).
- **Veritabanı tabloları (`supabase/sema.sql`)**:
  - `public.profiller`: `id` (`auth.users` FK), `kullanici_adi` (`unique`, 3-20 karakter Türkçe harf/rakam/`_` check), `olusturma`.
  - `public.kariyerler`: `id`, `kullanici_id` (`default auth.uid()`), `oyuncu_adi` (1-24 check), `son_id`, `son_baslik`, `yas`, `kart_sayisi`, `koken`, `baslangic`, `barlar` (`jsonb`), `basarimlar` (`text[]`), `gunluk`, `favori`, `"not"` (≤280 check), `olusturma`, `guncelleme` (before update trigger).
  - RLS iki tabloda da etkin. Kullanıcı kendi profilini ve kariyerlerini okuyabilir. Kariyerde yalnız oyuncu adı, not ve favori alanlarını güncelleyebilir, kendi kaydını silebilir. Yeni kayıtları `kariyer-kaydet` fonksiyonu kullanıcıyı doğrulayıp hamleleri yeniden oynattıktan sonra ekler.
  - `public.liderlik()` oturum açmış kullanıcılar için doğrulanmış en uzun 10 kariyerin özetini döndürür.
- **İstemci katmanı (`src/api/`)**:
  - `supabase.ts`: `EXPO_PUBLIC_SUPABASE_URL` ve `EXPO_PUBLIC_SUPABASE_ANON_KEY` ile tekil istemci, platforma özel oturum deposu, `AppState` ile `startAutoRefresh`/`stopAutoRefresh`, `supabaseAyarliMi()` yardımcısı.
  - `esleme.ts`: veritabanı `snake_case` ↔ uygulama `camelCase` dönüşümleri.
  - `kariyerApi.ts`: `kariyerleriGetir`, `kariyerGetir`, `kariyerOlustur`, `kariyerGuncelle`, `kariyerSil`, `liderlikGetir`.

```ts
interface KariyerGirdisi {
  oyuncuAdi: string;       // 1-24 karakter
  sonId: string; sonBaslik: string;
  yas: number; kartSayisi: number;
  koken: string; baslangic: string;
  barlar: Record<string, number>;
  basarimlar: string[];    // açılan başarım id'leri
  gunluk: boolean;
  not?: string;            // ≤ 280
}
interface Kariyer extends KariyerGirdisi { id: string; kullaniciId: string; favori: boolean; not: string; olusturma: string; guncelleme: string; }
```

## Bağlam sözleşmesi

```ts
// src/baglam/AuthBaglami.tsx
export function useAuth(): { kullanici: Kullanici | null; token: string | null; hazir: boolean;
  girisYap(kimlik: string, sifre: string): Promise<void>;
  kayitOl(ad: string, eposta: string, sifre: string): Promise<boolean>; // true: kod ekranına geç
  kodDogrula(eposta: string, kod: string): Promise<void>; kodGonder(eposta: string): Promise<void>; cikisYap(): Promise<void>; };
// src/baglam/AyarBaglami.tsx
export function useAyarlar(): { dil: 'tr' | 'en'; titresim: boolean; muzik: boolean; hazir: boolean;
  dilDegistir(d: 'tr' | 'en'): void; titresimDegistir(a: boolean): void; muzikDegistir(a: boolean): void; };
// src/ayar/titresim.ts — tek kapı; expo-haptics doğrudan başka yerde çağrılmaz
export const Titresim: { hafif(): void; orta(): void; agir(): void; ayarla(acik: boolean): void };
// src/ayar/muzik.ts — tek kapı; expo-audio doğrudan başka yerde çağrılmaz
```

Kariyer ve başarımlar hesap kimliğine göre `saha:kariyer:<id>` ve `saha:basarimlar:<id>` anahtarlarında saklanır. Ayarlar cihazda ortaktır. Mobil oturum verisi AES-GCM ile şifrelenir ve anahtar SecureStore içinde tutulur. Web sürümü tarayıcı deposunu kullanır.

## Rotalar (expo-router, `src/app/`)

```
_layout.tsx               kök: fontlar, AyarSaglayici, AuthSaglayici, Stack; giriş yoksa (auth)'a yönlendirir
(auth)/_layout.tsx        Stack
(auth)/giris.tsx
(auth)/kayit.tsx
(auth)/dogrula.tsx        params: { eposta }; e-posta kodu
(sekmeler)/_layout.tsx    Tabs: index (MENÜ), kariyerler, basarimlar, profil
(sekmeler)/index.tsx      Menü: YENİ KARİYER (oyuncu adı sorar) / DEVAM ET / GÜNLÜK KADER, liderlik özeti
(sekmeler)/kariyerler.tsx FlatList, favori filtresi, çekerek yenile, boş/hata durumu
(sekmeler)/basarimlar.tsx
(sekmeler)/profil.tsx     kullanıcı, istatistik, ayarlar linki, çıkış
kariyer/[id].tsx          detay + düzenle (oyuncu adı, not, favori) + sil (onay)
ayarlar.tsx               modal: dil, titreşim, müzik
oyun.tsx                  params: { mod: 'yeni' | 'devam' | 'gunluk', oyuncuAdi?: string }
```

## Oyunun değişmez kuralları (Flutter deposundaki CLAUDE.md'den, burada da geçerli)

1. Etkinin **miktarı** gösterilmez: kart eğilirken etkilenecek barlar parlar, yön yeşil/kırmızı + `+`/`−` ikonu; rakam yok.
   Yön `Rapor.degisim`'den. Riskli dalın işareti `?`.
2. Kart metni, etki, koşul koda gömülmez — hepsi `assets/veri/*.json`.
3. Kart `id`'leri değişmez.
4. Motor Dart'tan sapmaz.
