/**
 * Çeviri katmanı: Türkçe kaynak JSON'un üstüne metin bindirir. Dart `veri/ceviri.dart`.
 *
 * Bindirme **yalnız metin alanlarına** dokunur (kart `metin`, `etiket`,
 * `sonuc_metni`, `sonuclar[].metin`, `mini.baslik`; son/başarım/karakter/köken
 * adları). Etki, koşul, flag, ağırlık — motorun gördüğü hiçbir şey değişmez;
 * dil motor davranışını değiştiremez. Çevirisi olmayan alan Türkçe kalır.
 */

/** Ham JSON nesnesi. */
export type HamKayit = Record<string, unknown>;
/** Çeviri dosyasının id -> metinler haritası. */
export type CeviriHaritasi = Record<string, unknown>;

// Değer düz bir nesneyse döndürür, değilse null.
function harita(v: unknown): HamKayit | null {
  return typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as HamKayit) : null;
}

// Boş olmayan metinse döndürür, değilse null.
function metin(v: unknown): string | null {
  return typeof v === 'string' && v.trim().length > 0 ? v : null;
}

/** Çeviri dosyasının içeriğini haritaya çevirir; geçersiz/boş = çeviri yok. */
export function ceviriAyristir(ham: unknown): CeviriHaritasi {
  return harita(ham) ?? {};
}

// Kayıt listesinde id'si eşleşenlerin belirtilen metin alanlarını çeviriyle değiştirir.
function kayitListesiCevir(
  kaynak: HamKayit[],
  ceviri: unknown,
  alanlar: string[],
): HamKayit[] {
  const c = harita(ceviri);
  if (!c || Object.keys(c).length === 0) return kaynak;
  return kaynak.map((k) => {
    const kc = harita(c[String(k.id)]);
    if (!kc) return k;
    const yeni: HamKayit = { ...k };
    for (const a of alanlar) {
      const m = metin(kc[a]);
      if (m !== null) yeni[a] = m;
    }
    return yeni;
  });
}

// Tek bir seçimin etiket, sonuç cümlesi, mini oyun başlığı ve sonuç metinlerini çevirir.
function secimCevir(secim: HamKayit, cv: unknown): HamKayit {
  const c = harita(cv);
  if (!c) return secim;
  const yeni: HamKayit = { ...secim };
  const etiket = metin(c.etiket);
  if (etiket !== null) yeni.etiket = etiket;
  // Kaynakta olmayan sonuc_metni eklenmez: alanın varlığı davranışı belirler.
  const sonucMetni = metin(c.sonuc_metni);
  if (sonucMetni !== null && 'sonuc_metni' in secim) yeni.sonuc_metni = sonucMetni;
  const miniBaslik = metin(c.mini_baslik);
  const mini = harita(secim.mini);
  if (miniBaslik !== null && mini) yeni.mini = { ...mini, baslik: miniBaslik };
  const sonuclar = secim.sonuclar;
  const cs = c.sonuclar;
  // Sıra korunur; sayı tutmuyorsa hiçbirine dokunulmaz (kaymış bindirme, yanlış
  // sonuca yanlış metin vermekten kötü).
  if (Array.isArray(sonuclar) && Array.isArray(cs) && cs.length === sonuclar.length) {
    yeni.sonuclar = sonuclar.map((s, i) => {
      const sh = harita(s);
      const m = metin(cs[i]);
      return sh && m !== null ? { ...sh, metin: m } : s;
    });
  }
  return yeni;
}

// Kartın ana metnini ve iki seçimini çevirir.
function kartCevir(k: HamKayit, c: HamKayit): HamKayit {
  const yeni: HamKayit = { ...k };
  const m = metin(c.metin);
  if (m !== null) yeni.metin = m;
  for (const yon of ['sol', 'sag']) {
    const s = harita(k[yon]);
    if (s) yeni[yon] = secimCevir(s, c[yon]);
  }
  return yeni;
}

/** `kartlar.json` listesine `ceviri/<dil>/kartlar.json` bindirir. */
export function kartlariCevir(kaynak: HamKayit[], ceviri: CeviriHaritasi): HamKayit[] {
  if (Object.keys(ceviri).length === 0) return kaynak;
  return kaynak.map((k) => {
    const c = harita(ceviri[String(k.id)]);
    return c ? kartCevir(k, c) : k;
  });
}

// Aşağıdaki dört yardımcı: son, başarım, köken ve profil listelerinde hangi alanların çevrileceğini belirler.
export const sonlariCevir = (kaynak: HamKayit[], diger: CeviriHaritasi): HamKayit[] =>
  kayitListesiCevir(kaynak, diger.sonlar, ['baslik', 'metin']);

export const basarimlariCevir = (kaynak: HamKayit[], diger: CeviriHaritasi): HamKayit[] =>
  kayitListesiCevir(kaynak, diger.basarimlar, ['ad', 'ipucu']);

export const kokenleriCevir = (kaynak: HamKayit[], diger: CeviriHaritasi): HamKayit[] =>
  kayitListesiCevir(kaynak, diger.kokenler, ['ad']);

export const profilleriCevir = (kaynak: HamKayit[], diger: CeviriHaritasi): HamKayit[] =>
  kayitListesiCevir(kaynak, diger.profiller, ['ad']);

/** `karakterler.json` / `mekanlar.json`: anahtar -> kayıt haritası. */
/** Anahtarlı haritadaki kayıtların yalnız `ad` alanını çevirir. */
export function anahtarliCevir(kaynak: Record<string, HamKayit>, ceviri: unknown): Record<string, HamKayit> {
  const c = harita(ceviri);
  if (!c || Object.keys(c).length === 0) return kaynak;
  const out: Record<string, HamKayit> = {};
  for (const [anahtar, deger] of Object.entries(kaynak)) {
    const kc = harita(c[anahtar]);
    const ad = kc ? metin(kc.ad) : null;
    out[anahtar] = ad !== null ? { ...deger, ad } : deger;
  }
  return out;
}
