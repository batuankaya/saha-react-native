/**
 * Kart, Dal (Secim), Sonuc, Kosul — sema.md Bölüm 3 ve 4. Dart `model/kart.dart`.
 *
 * Bilinmeyen JSON alanları sessizce yok sayılır: içerik şeması motordan hızlı
 * büyüyor, yeni bir alan eski uygulamayı çökertmemeli.
 */

// ------------------------------------------------------------ ham JSON tipleri

/** Sayaç ve bar etkileri için ad -> sayı haritası. */
export type HamSayiHaritasi = Record<string, number>;

/** JSON'daki gecikmeli kart tetikleyicisi. */
export type HamGecikmeliTetik = { kart: string; gecikme: number };

/** JSON'daki alt/üst sınır. */
export type HamSinir = { min?: number; max?: number };

/** JSON'daki görünme/açılma koşulu. */
export type HamKosul = {
  gerekli_flag?: string[];
  yasak_flag?: string[];
  bar?: Record<string, HamSinir>;
  sayac?: Record<string, HamSinir>;
  /** Yalnız bitişlerde (`sonlar.json`) kullanılır. */
  yas_max?: number;
};

/** JSON'da bir seçimin bırakabileceği izler. */
export type HamIz = {
  flag_ver?: string[];
  flag_sil?: string[];
  sayac?: HamSayiHaritasi;
  tetikler?: string[];
  gecikmeli_tetikler?: HamGecikmeliTetik[];
  bolge_degis?: string[];
};

/** JSON'daki riskli sonuç dalı. */
export type HamSonuc = HamIz & {
  agirlik?: number;
  metin?: string;
  etki?: HamSayiHaritasi;
};

/** JSON'daki mini oyun tanımı. */
export type HamMini = { tur?: string; baslik?: string };

/** JSON'daki sol/sağ seçim. */
export type HamSecim = HamIz & {
  etiket?: string;
  etki?: HamSayiHaritasi;
  riskli?: boolean;
  sonuclar?: HamSonuc[];
  mini?: HamMini;
  sonuc_metni?: string;
};

/** `kartlar.json` içindeki ham kart. */
export type HamKart = {
  id: string;
  tur?: string;
  bolge?: string;
  asama?: string[];
  yas_min?: number;
  yas_max?: number;
  karakter?: string;
  metin?: string;
  kosul?: HamKosul;
  sol: HamSecim;
  sag: HamSecim;
  agirlik?: number;
  tekrar?: boolean;
  mekan?: string;
};

// ------------------------------------------------------------------ model

/** Gecikmeli zincir tetikleyicisi: N kart sonra kuyruğa girer. */
export interface GecikmeliTetik {
  kart: string;
  gecikme: number;
}

/**
 * Seçilince kalıcı iz bırakabilen şey: flag, sayaç, zincir. `Secim` de `Sonuc`
 * da bu alanları taşır; motor ikisini aynı yoldan geçirir (`izBirak`).
 */
export interface IzBirakan {
  flagVer: string[];
  flagSil: string[];
  sayac: Record<string, number>;
  tetikler: string[];
  gecikmeliTetikler: GecikmeliTetik[];
  /** null değilse aktif bölgelerin YERİNE geçer (`genel` hep açık kalır). */
  bolgeDegis: string[] | null;
}

/** Riskli dalın ağırlıklı sonuç dallarından biri. */
export interface Sonuc extends IzBirakan {
  agirlik: number;
  metin: string | null;
  etki: Record<string, number>;
}

/** Riskli dalın sonucunu oyuncuya attıran mini oyun (ör. penaltı). Motor tanımaz. */
export interface Mini {
  tur: string;
  baslik: string;
}

/** Sol ya da sağ seçim. */
export interface Secim extends IzBirakan {
  etiket: string;
  etki: Record<string, number>;
  riskli: boolean;
  sonuclar: Sonuc[];
  mini: Mini | null;
  /** Zarsız dalın "ne oldu" cümlesi. Etki taşımaz. */
  sonucMetni: string | null;
}

/** Bir değer için alt ve üst sınır; null ise o uç sınırsız. */
export interface Sinir {
  min: number | null;
  max: number | null;
}

/** Kartın, sonun ya da başarımın gerektirdiği flag, bar ve sayaç koşulları. */
export interface Kosul {
  gerekliFlag: string[];
  yasakFlag: string[];
  bar: Record<string, Sinir>;
  sayac: Record<string, Sinir>;
}

/** Oyundaki tek bir kart: metin, koşullar ve iki seçim. */
export interface Kart {
  id: string;
  tur: string;
  bolge: string;
  asama: string[];
  yasMin: number;
  yasMax: number;
  karakter: string;
  metin: string;
  kosul: Kosul;
  sol: Secim;
  sag: Secim;
  agirlik: number;
  tekrar: boolean;
  /** `mekanlar.json` anahtarı; opsiyonel. */
  mekan: string | null;
}

/** Koşulu olmayan kayıtlar için ortak boş koşul. */
export const BOS_KOSUL: Kosul = { gerekliFlag: [], yasakFlag: [], bar: {}, sayac: {} };

// -------------------------------------------------------------- ayrıştırma

/** Listenin kopyasını verir; alan yoksa boş liste. */
function metinListesi(v: string[] | undefined): string[] {
  return v ? [...v] : [];
}

/** Sayı haritasının kopyasını verir; alan yoksa boş nesne. */
function sayiHaritasi(v: HamSayiHaritasi | undefined): Record<string, number> {
  return v ? { ...v } : {};
}

/** JSON sınırlarını `Sinir` biçimine çevirir. */
function sinirHaritasi(v: Record<string, HamSinir> | undefined): Record<string, Sinir> {
  const out: Record<string, Sinir> = {};
  if (!v) return out;
  for (const [k, s] of Object.entries(v)) {
    out[k] = { min: s.min ?? null, max: s.max ?? null };
  }
  return out;
}

/** Ham koşulu `Kosul` modeline çevirir. */
export function kosulAyristir(j: HamKosul | undefined | null): Kosul {
  if (!j) return BOS_KOSUL;
  return {
    gerekliFlag: metinListesi(j.gerekli_flag),
    yasakFlag: metinListesi(j.yasak_flag),
    bar: sinirHaritasi(j.bar),
    sayac: sinirHaritasi(j.sayac),
  };
}

/** Seçim ve sonuçlardaki ortak iz alanlarını ayrıştırır. */
function izAyristir(j: HamIz): IzBirakan {
  return {
    flagVer: metinListesi(j.flag_ver),
    flagSil: metinListesi(j.flag_sil),
    sayac: sayiHaritasi(j.sayac),
    tetikler: metinListesi(j.tetikler),
    // gecikme 0 ya da negatif gelirse anında tetiklenmiş sayılır
    gecikmeliTetikler: (j.gecikmeli_tetikler ?? []).map((g) => ({
      kart: g.kart,
      gecikme: Math.trunc(g.gecikme) < 1 ? 1 : Math.trunc(g.gecikme),
    })),
    bolgeDegis: j.bolge_degis !== undefined ? metinListesi(j.bolge_degis) : null,
  };
}

/** Ham sonuç dalını `Sonuc` modeline çevirir. */
export function sonucAyristir(j: HamSonuc): Sonuc {
  return {
    ...izAyristir(j),
    agirlik: Math.trunc(j.agirlik ?? 0),
    metin: j.metin ?? null,
    etki: sayiHaritasi(j.etki),
  };
}

/** Ham seçimi `Secim` modeline çevirir. */
export function secimAyristir(j: HamSecim): Secim {
  return {
    ...izAyristir(j),
    etiket: j.etiket ?? '',
    etki: sayiHaritasi(j.etki),
    riskli: j.riskli ?? false,
    sonucMetni: j.sonuc_metni ?? null,
    mini: j.mini ? { tur: j.mini.tur ?? '', baslik: j.mini.baslik ?? '' } : null,
    sonuclar: (j.sonuclar ?? []).map(sonucAyristir),
  };
}

/** Ham kartı `Kart` modeline çevirir; eksik alanlara varsayılan verir. */
export function kartAyristir(j: HamKart): Kart {
  return {
    id: j.id,
    tur: j.tur ?? 'normal',
    bolge: j.bolge ?? 'genel',
    asama: metinListesi(j.asama),
    yasMin: j.yas_min ?? 0,
    yasMax: j.yas_max ?? 0,
    karakter: j.karakter ?? '',
    metin: j.metin ?? '',
    kosul: kosulAyristir(j.kosul),
    sol: secimAyristir(j.sol),
    sag: secimAyristir(j.sag),
    agirlik: Math.trunc(j.agirlik ?? 10),
    tekrar: j.tekrar ?? false,
    mekan: j.mekan ?? null,
  };
}

// ----------------------------------------------------------------- yardımcılar

/** Sınır tutuyor mu? (iki uç da dahil) */
export function sinirTutuyor(s: Sinir, deger: number): boolean {
  if (s.min !== null && deger < s.min) return false;
  if (s.max !== null && deger > s.max) return false;
  return true;
}

/** Kalıcı iz bırakıyor mu? `hikayeTasiyor` bunu kullanır. */
export function izBirakiyor(iz: IzBirakan): boolean {
  return (
    iz.flagVer.length > 0 ||
    iz.flagSil.length > 0 ||
    Object.keys(iz.sayac).length > 0 ||
    iz.tetikler.length > 0 ||
    iz.gecikmeliTetikler.length > 0 ||
    iz.bolgeDegis !== null
  );
}

/** `'sol'` ya da `'sag'` dalını verir. */
export function secimOf(kart: Kart, yon: 'sol' | 'sag'): Secim {
  return yon === 'sol' ? kart.sol : kart.sag;
}

/** motor.py::hikaye_tasiyor — flag/sayaç/zincir bırakan kart bir kez yaşanır. */
export function hikayeTasiyor(kart: Kart): boolean {
  for (const s of [kart.sol, kart.sag]) {
    if (izBirakiyor(s)) return true;
    for (const sonuc of s.sonuclar) if (izBirakiyor(sonuc)) return true;
  }
  return false;
}
