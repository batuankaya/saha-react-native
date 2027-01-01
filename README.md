# SAHA (React Native / Expo)

**SAHA**, 8 yaşından emekliliğe kadar bir futbolcunun kariyerini sağa-sola kaydırmalı (swipe) karar kartlarıyla yönettiğiniz mobil ve web simülasyon oyunudur. Her kart geri alınamaz bir karar sunar; dört temel gösterge rakam gösterilmeden yalnızca ikon, parlama rengi ve `+`/`−` yön işaretiyle izlenir, riskli dallar `?` ile işaretlenir ve penaltı mini oyunuyla zar oyuncunun eline verilir. Proje, Expo SDK 58 + TypeScript (`strict`) + `expo-router` ile geliştirilmiş istemci uygulamasını ve kimlik doğrulama, kariyer CRUD ve liderlik tablosu için **Supabase** (PostgreSQL + Auth + RLS + RPC) arka ucunu bir araya getirir.

---

## Ekran Listesi

- **Giriş (`src/app/(auth)/giris.tsx`) ve Kayıt (`src/app/(auth)/kayit.tsx`)**: E-posta + şifre (kayıtta ayrıca kullanıcı adı) doğrulaması, klavye uyumlu form (`KeyboardAvoidingView`), hata kutuları, Supabase yapılandırma uyarısı ve oturum açma/kayıt akışı.
- **E-posta Doğrulama (`src/app/(auth)/dogrula.tsx`)**: Kayıtta e-postaya gelen kodun girilmesi, 60 saniye arayla yeniden kod isteme. Doğrulanmamış hesapla girişte de bu ekran açılır.
- **Menü (`src/app/(sekmeler)/index.tsx`)**: Oyuncu adı alarak **Yeni Kariyer**, yerel kayıt varsa **Devam Et** (yarım kariyer varken yeni oyun başlatmak onay ister), her gün aynı tohumla oynanan **Günlük Kader** ve Supabase `liderlik()` RPC'sinden gelen liderlik özeti.
- **Oyun (`src/app/oyun.tsx`)**: Tam ekran oynanış — mekân arka planı, rakamsız 4'lü bar şeridi (`BarSeridi`), sürüklenebilir karar kartı (`SuruklenebilirKart`), yaş ve bulunulan bölge çizgisi, sonuç katmanı (`SonucKatmani`), penaltı mini oyunu modalı (`PenaltiEkrani`) ve kariyer bitiş ekranı (`BitisEkrani`).
- **Kariyerlerim (`src/app/(sekmeler)/kariyerler.tsx`)**: Biten kariyerlerin `FlatList` listesi, favori filtresi, çekerek yenileme (`RefreshControl`), iyimser favori geçişi, yükleme/hata/boş durumları.
- **Kariyer Detayı (`src/app/kariyer/[id].tsx`)**: Dinamik rota; kariyer özeti, oyuncu adı / not / favori düzenleme (`update`) ve onaylı silme (`delete`).
- **Başarımlar (`src/app/(sekmeler)/basarimlar.tsx`)**: Yerelde kalıcı olarak açılan (`saha:basarimlar`) ve kilitli başarımların listesi.
- **Profil (`src/app/(sekmeler)/profil.tsx`)**: Oturum bilgisi, kariyer istatistik özeti, ayarlara geçiş ve çıkış yapma.
- **Ayarlar (`src/app/ayarlar.tsx`)**: Modal ekran; Türkçe/İngilizce dil seçimi, titreşim (`Switch`) ve arka plan müziği (`Switch`) ayarları.

---

## Kurulum ve Çalıştırma

### Gereksinimler

- Node.js 22.13+ ve npm
- Ücretsiz bir [Supabase](https://supabase.com) hesabı ve projesi
- Fiziksel cihazda denemek için telefonda **Expo Go** uygulaması

### 1. Bağımlılıkları kur

```bash
npm install
```

### 2. Supabase projesini hazırla

1. [Supabase Dashboard](https://supabase.com/dashboard) üzerinden yeni bir proje oluşturun.
2. Sol menüden **SQL Editor**'ü açın, [supabase/sema.sql](supabase/sema.sql) dosyasının tamamını yapıştırıp **Run** ile çalıştırın.
   - Bu betik `profiller` ve `kariyerler` tablolarını, kullanıcı kaydında profil oluşturan tetikleyiciyi, `guncelleme` tetikleyicisini, RLS politikalarını ve `liderlik()` RPC fonksiyonunu idempotent biçimde kurar.
3. E-posta doğrulamasını açın:
   1. **Authentication → SMTP Settings** bölümünde özel bir SMTP sağlayıcısı tanımlayın. Supabase'in yerleşik servisi yalnız proje ekibinin adreslerine, saatte 2 e-posta gönderir. 3 Haziran 2026'dan sonra açılan ücretsiz projelerde e-posta şablonu da ancak özel SMTP ile değiştirilebilir.
   2. **Authentication → Email Templates → Confirm signup** şablonuna kodu ekleyin, örneğin `<p>SAHA doğrulama kodun: {{ .Token }}</p>`. Şablonda `{{ .Token }}` yoksa kullanıcıya kod gitmez.
   3. **Authentication → Providers → Email** bölümünde **"Confirm email"** seçeneğini **AÇIN**. Kapalı kalırsa kayıt, doğrulama istemeden oturum açar.
   - Mevcut projede önce güncel `supabase/sema.sql` dosyasını çalıştırın; eski tetikleyici gerçek e-posta adreslerini reddeder. Yeni şema da eski istemcilerin kayıt isteğini reddeder, giriş yapmalarını etkilemez.
4. **Project Settings → API** sayfasından **Project URL** ve **anon / publishable key** değerlerini kopyalayın.
5. Proje kökünde `.env.example` dosyasını `.env` olarak kopyalayıp iki değişkeni doldurun (`.env` git'e eklenmez):

```env
EXPO_PUBLIC_SUPABASE_URL=https://<proje-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-veya-publishable-key>
```

### Skor kaydını devreye alma

Mevcut projede önce veritabanı yedeği al. Şema geçişi ve uygulama yayınını birlikte planla. Eski istemcilerin doğrudan kariyer ekleme izni geçişte kapanır. Önceden kaydedilmiş kariyerler sahiplerine görünür, doğrulanmış liderlik listesine alınmaz.

1. Proje kökünde `node supabase/hazirla.mjs` ve `node supabase/kontrol.mjs` çalıştır. Motor veya içerik güncellendiğinde bu adımı tekrarla.
2. Supabase CLI oturumu açıkken `npx supabase functions deploy kariyer-kaydet --project-ref <proje-kodu>` ile fonksiyonu yayınla. JWT denetimini açık tut. Fonksiyon Supabase ortamındaki `SUPABASE_SERVICE_ROLE_KEY` değerini kullanır. Bu anahtarı mobil uygulamaya veya Expo ortamına ekleme.
3. Güncel `supabase/sema.sql` dosyasını tek işlem olarak uygula. Yeni projede yukarıdaki SQL adımını tamamladıysan tekrar gerekmez. Doğrudan ekleme yetkisi kapalı olduğu için iki bileşen de hazır olmadan yeni istemciyi yayınlama.
4. Deneme hesabıyla bitmiş bir kariyeri kaydet ve farklı bir hesabın özel kariyerlere erişemediğini kontrol et. Liderlik yalnız oturum açmış kullanıcılara açık olmalı.

Sunucu tohum ve hamleleri yeniden oynatır. Bu denetim otomatik oynanışı, seçilmiş tohumları veya geçerli görünen penaltı sonuçlarını tek başına önlemez. Cihazdaki eski ortak kayıtların sahibi bilinmediği için bunlar otomatik taşınmaz. Mobil kullanıcıların tekrar giriş yapması gerekir. SecureStore ve Crypto için yeni bir native derleme al.

### 3. Expo uygulamasını başlat

Ortam değişkenlerinin Expo tarafından okunması için önbelleği temizleyerek başlatın:

```bash
npx expo start -c
```

- **Telefonda (Expo Go)**: Terminaldeki QR kodu Expo Go ile okutun. Supabase bulutta çalıştığı için telefonun bilgisayarla aynı yerel ağda olmasına veya yerel sunucu açılmasına gerek yoktur.
- **Web'de**: Terminalde `w` tuşuna basın (veya `npm run web`).

---

## Klasör Yapısı ve Katmanlar

```text
saha-react-native/
├── assets/
│   ├── veri/                 # Kartlar, karakterler, mekânlar, sonlar, başlangıç profilleri, başarımlar ve EN çevirileri (JSON)
│   ├── gorsel/               # Karakter portreleri ve mekân görselleri (bölge varyantları dahil)
│   ├── fontlar/              # Crimson Pro / Lora serif fontları
│   └── ses/                  # Menü/oyun arka plan müziği
├── supabase/
│   └── sema.sql              # profiller & kariyerler tabloları, tetikleyiciler, RLS politikaları ve liderlik() RPC'si
└── src/
    ├── tema.ts               # 8-bit renk paleti, boşluk ölçeği ve tipografi sabitleri
    ├── motor/                # Saf TypeScript oyun motoru (React/RN'e bağımlı değil)
    ├── veri/                 # JSON yükleyici, çeviri bindirme ve statik görsel haritası
    ├── api/                  # Supabase istemcisi (supabase.ts), snake_case↔camelCase eşleme (esleme.ts), authApi, kariyerApi, tipler
    ├── baglam/               # AuthBaglami (getSession + onAuthStateChange) ve AyarBaglami
    ├── ayar/                 # AsyncStorage anahtarları, Titresim ve Muzik tek-kapı modülleri
    ├── hooks/                # useOyun, useKariyerler, useBasarimTanimlari + saf reducer/mantık modülleri
    ├── metinler/             # Arayüz ve oyun çerçeve metinleri (tr / en)
    ├── bilesenler/
    │   ├── ortak/            # Dugme, Kutu, GirisAlani, HataKutusu, BosDurum, YuklemeGostergesi, Zemin, onayIste
    │   └── oyun/             # BarSeridi, SuruklenebilirKart, KartYuzu, SonucKatmani, PenaltiEkrani, BitisEkrani
    └── app/                  # expo-router dosya tabanlı rotalar ((auth), (sekmeler), oyun, kariyer/[id], ayarlar)
```

---

## Rubrik Eşlemesi

| # | Kriter | Karşılığı (Dosya / Özellik) |
|---|---|---|
| 1 | Çalışma ve temel işlevler | Uçtan uca swipe kart oyunu: yeni/devam/günlük kariyer → kararlar & penaltı → bitiş → Supabase'e otomatik kayıt (`src/app/oyun.tsx`, `src/hooks/useOyun.ts`, `src/motor/oyun.ts`) |
| 2 | React Native temel bileşenleri | `View`, `Text`, `Image`, `Pressable`, `TextInput`, `FlatList`, `ScrollView`, `Modal`, `Switch`, `ActivityIndicator`, `KeyboardAvoidingView`, `StyleSheet`, `Animated` + `PanResponder` (`src/bilesenler/oyun/*`, `src/bilesenler/ortak/*`, `src/app/*`) |
| 3 | Ekranlar ve Navigation | `expo-router`: korumalı kök `Stack` (`src/app/_layout.tsx`), `(auth)` yığını, 4'lü `(sekmeler)` alt sekme gezgini, tam ekran `oyun`, dinamik `kariyer/[id]`, modal `ayarlar` |
| 4 | State yönetimi ve Hooks | `useState`, `useEffect`, `useReducer` (`src/hooks/oyunDurum.ts`, `src/baglam/authDurum.ts`), `useContext` (`AuthBaglami`, `AyarBaglami`), `useMemo`, `useCallback`, `useRef` (`Animated` + motor örneği), özel hook'lar (`useOyun`, `useKariyerler`, `useBasarimTanimlari`) |
| 5 | CRUD işlemleri | Biten kariyerlerin tam yaşam döngüsü (`kariyerler` tablosu): oluştur (`insert`, oyun bitişi), listele + favori filtresi (`select`, `kariyerler.tsx`), detay (`select`, `kariyer/[id].tsx`), güncelle — oyuncu adı/not/favori (`update`), onaylı sil (`delete`) |
| 6 | API ve veri kaynağı | Supabase (`@supabase/supabase-js`: PostgreSQL PostgREST CRUD, `liderlik()` RPC, RLS şeması `supabase/sema.sql`) + `src/api/` (`supabase.ts`, `esleme.ts`, `authApi.ts`, `kariyerApi.ts`); oyun içeriği `assets/veri/*.json` ve `src/veri/` |
| 7 | Kimlik doğrulama (Login) | Supabase Auth ile kayıt ol, e-posta kodu doğrula (`signUp` → `verifyOtp`), giriş yap, çıkış yap ( `auth.users` tetikleyicisiyle `profiller` satırı), mobilde AES-GCM ve SecureStore ile oturum kalıcılığı (`getSession` + `onAuthStateChange`), `Stack.Protected` ile korumalı rotalar (`src/app/_layout.tsx`) |
| 8 | UI/UX ve erişilebilirlik | 8-bit piksel çerçeve ve renk paleti (`src/tema.ts`), yükleme/hata/boş durum bileşenleri, `Titresim` (haptik) ve `Muzik` tek kapıları, klavye/ekran okuyucu erişilebilirliği (`accessibilityRole`, `accessibilityLabel`, sol/sağ seçim düğmeleri) |
| 9 | Kod kalitesi ve mimari ayrım | Katmanlı yapı: UI'dan bağımsız saf TS `motor/`, `api/`, `baglam/`, `hooks/`, `bilesenler/`, `app/`; TypeScript `strict` (`npx tsc --noEmit`) ve `npx expo-doctor` temiz |
| 10 | Testler ve dokümantasyon | Jest ile birim testleri (motor, simülasyon, hook/mantık, Supabase istemci, eşleme, auth/kariyer API mock testleri); `README.md`, `MIMARI.md` ve `supabase/sema.sql` |

---

## Test ve Doğrulama Komutları

```bash
npm run tip           # TypeScript strict tip kontrolü (tsc --noEmit)
npm test              # Jest test paketi
npm run kontrol       # tsc --noEmit && jest && web export (dist/)
npx expo-doctor       # Expo SDK 58 şema, bağımlılık ve yapılandırma denetimi
```

---

## Sunum İçin Notlar

### Kodda Gösterilebilecek 10 Kilit Yer

1. **`src/bilesenler/oyun/SuruklenebilirKart.tsx` — `SuruklenebilirKart`**
   `PanResponder` + `Animated` ile sürükleme jesti her karede `setState` tetiklemeden çalışır; eşik aşılırsa kart uçar ve `kilitli` bayrağı çift kararı engeller, aşılmazsa yay animasyonuyla geri döner.
2. **`src/bilesenler/oyun/BarSeridi.tsx` — `BarSeridi` ve `Bar`**
   Oyunun 1. değişmez kuralını uygular: barlarda asla sayı veya ad yazmaz, eğilme yönü yeşil/kırmızı parlama + nötr beyaz `+`/`−` ikonuyla gösterilir ve `Animated.Value` paylaşımı sayesinde bar şeridi sürüklemeyi re-render olmadan izler.
3. **`src/hooks/useOyun.ts` + `src/hooks/oyunDurum.ts` — `useOyun` ve `oyunReducer`**
   Mutable `Oyun` motoru `useRef`'te tutulurken ekranın çizdiği durum saf `oyunReducer` içindedir; yerel kayıtlar `AsyncStorage` yarışlarını önlemek için seri bir promise kuyruğundan geçer ve bitişte çift `insert` atılması `kayitDurumRef` ile engellenir.
4. **`src/motor/oyun.ts` — `Oyun` (`sonrakiKart`, `oyna`, `kaydet`, `yukle`)**
   Oyun kuralları React ve React Native'den tamamen bağımsız saf TypeScript sınıflarıdır; bu sayede binlerce kariyeri saniyeler içinde koşturan Jest simülasyon testleri UI kurmadan çalışır.
5. **`src/baglam/AuthBaglami.tsx` — `AuthSaglayici` ve `useAuth`**
   Açılışta `supabase.auth.getSession()` ile mevcut oturumu okur ve `onAuthStateChange` aboneliğiyle token yenileme/çıkış olaylarını otomatik senkronize eder (temizlikte `unsubscribe` çağrılır).
6. **`src/app/_layout.tsx` — `Yonlendirici`**
   Fontlar, ayarlar ve oturum hazır olana kadar açılış ekranını (`SplashScreen`) tutar; `Stack.Protected` ile giriş yapılmamışsa yalnız `(auth)` yığınını, giriş yapılmışsa ana uygulama rotalarını açar.
7. **`src/hooks/useKariyerler.ts` — `useKariyerler` (`favoriDegistir`)**
   Favori yıldızına basıldığında liste anında iyimser (optimistic) olarak güncellenir; Supabase `update` hata verirse önceki durum geri alınır ve hata mesajı gösterilir.
8. **`src/api/supabase.ts` ve `src/api/authApi.ts`**
   Mobilde şifreli oturum kalıcılığı, `AppState` ile önplan/arkaplan token yenileme (`startAutoRefresh`/`stopAutoRefresh`), e-posta kodu doğrulama, eski hesaplar için kullanıcı adı → iç e-posta dönüşümü ve Supabase hatalarının Türkçe `ApiHatasi` çevirisi.
9. **`src/api/esleme.ts` ve `src/api/kariyerApi.ts`**
   PostgreSQL `snake_case` sütunlarıyla uygulama `camelCase` modelleri arasındaki dönüşüm tek dosyada toplanır; böylece ekranlar ve hook'lar arka uç değişiminden etkilenmez.
10. **`supabase/sema.sql` — RLS politikaları, tetikleyiciler ve `liderlik()` RPC'si**
    Row Level Security (RLS) sayesinde her kullanıcı yalnızca `kullanici_id = auth.uid()` olan kendi kariyerlerini okuyabilir/değiştirebilir/silebilir. İstemcide duran `EXPO_PUBLIC_SUPABASE_ANON_KEY` herkese açık bir anahtardır; güvenliği gizli anahtar değil, veritabanı seviyesindeki RLS politikaları ve JWT kimliği sağlar. Liderlik tablosu ise oturum gerektiren bir RPC üzerinden yalnız gerekli 5 özet kolonu (en uzun 10 kariyer) güvenli biçimde açar.

### Sık Sorulabilecek Sorular ve Kısa Cevapları

1. **Neden Redux veya Zustand yerine Context + `useReducer` kullandınız?**
   Uygulamada global durum yalnızca oturum (`AuthBaglami`) ve kullanıcı tercihleri (`AyarBaglami`) ile sınırlı; oyun ekranının karmaşık geçişleri ise yerel `useReducer` (`oyunReducer`) içinde yönetiliyor. Ek bir state kütüphanesi gereksiz bağımlılık ekleyecekti.
2. **Oyun motorunu neden React bileşenlerinden ayırdınız?**
   Kural hesaplamaları, kart seçimi, sakatlık ve başarım koşulları saf TypeScript olduğu için React render döngüsüne bağlı kalmaz; hem `jest` ile hızlı ve deterministik test edilir hem de arayüz değişiklikleri motoru bozmaz.
3. **Barlarda neden hiç rakam veya bar adı yazmıyor?**
   Bu oyunun temel tasarım kuralıdır: oyuncu kesin etki miktarını bilirse optimum stratejiyle oyun kolayca çözülür. İkon + renk + `+`/`−` yönü oyuncuya sezgi verir ama miktarı gizli tutar.
4. **Korumalı rotaları `useEffect` yönlendirmesi yerine neden `Stack.Protected` ile yaptınız?**
   `expo-router`'ın bildirimli `Stack.Protected` guard'ı, yetkisiz ekranın bir anlığına bile çizilmesini (flicker) engeller ve derin link (deep link) ile korumalı ekrana doğrudan girilmesini engeller.
5. **`EXPO_PUBLIC_SUPABASE_ANON_KEY` istemci kodunda duruyor, bu güvenlik açığı değil mi?**
   Hayır. Supabase'in `anon` (publishable) anahtarı zaten tarayıcı ve mobil uygulamalarda kullanılmak üzere tasarlanmıştır; gizli `service_role` anahtarını yalnız sunucudaki Edge Function kullanır. Gerçek erişim kontrolü PostgreSQL'deki **Row Level Security (RLS)** politikalarıyla yapılır: her istek kullanıcının JWT'sindeki `auth.uid()` değerine göre veritabanı katmanında filtrelenir.
6. **RLS aktifken liderlik tablosu diğer kullanıcıların kariyerlerini nasıl gösterebiliyor?**
   `kariyerler` tablosundaki RLS politikası doğrudan sorgularda herkesi yalnız kendi satırlarıyla sınırlar. Liderlik için `public.liderlik()` özel şemadaki `saha_private.liderlik()` fonksiyonuna çağrı yapar. Bu fonksiyon yalnızca doğrulanmış en uzun 10 kariyerin genel özet kolonlarını (`kullanici_adi`, `oyuncu_adi`, `yas`, `kart_sayisi`, `son_baslik`) döndürür, özel notları veya tüm tabloyu açmaz.
7. **E-posta doğrulaması nasıl çalışıyor, eski hesaplar ne oldu?**
   `kayitOl` gerçek e-postayla `signUp` çağırır, Supabase adrese kod gönderir ve kod `verifyOtp` ile doğrulanana kadar oturum açılmaz. Doğrulamadan önce açılmış hesaplar kullanıcı adıyla girmeye devam eder: `kullaniciAdiEpostaya()` adı `<ad>@saha.app` iç adresine çevirir. Kullanıcı adı `auth.users` metadata'sına yazılır ve `trg_auth_users_profil` tetikleyicisiyle `profiller` tablosunda `unique` kısıtla saklanır.
8. **Kariyer biterken internet kesilirse ne olur?**
   Bitiş ekranında hata mesajıyla birlikte **Tekrar Dene** düğmesi görünür; kariyer verisi bellekte tutulur ve bağlantı gelince tek tıkla Supabase'e yeniden gönderilebilir. `kayitDurumRef` kilidi sayesinde başarılı kaydın çiftlenmesi önlenir.
