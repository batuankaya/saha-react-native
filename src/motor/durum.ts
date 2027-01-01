/** Oyun durumu — sema.md Bölüm 2. Dart `model/durum.dart`. */

/** Oyuncunun dört göstergesinin adları. */
export type BarAdi = 'yetenek' | 'fitness' | 'itibar' | 'para';

/** Barların sabit sırası. */
export const BARLAR: readonly BarAdi[] = ['yetenek', 'fitness', 'itibar', 'para'];

/** Profil verilmediğinde her barın değeri. */
export const BASLANGIC_BAR = 50;
/** Profil belirtilmediğinde kullanılan profil kimliği. */
export const VARSAYILAN_PROFIL = 'siradan';
/** Köken belirtilmediğinde kullanılan ülke (Türkiye). */
export const VARSAYILAN_KOKEN = 'tr';

/** motor.py::VARSAYILAN_BOLGELER. */
export const VARSAYILAN_BOLGELER: readonly string[] = ['genel', 'tr'];
/** Oyun 8 yaşında başlar. */
export const BASLANGIC_YAS = 8.0;
/** Her kart yaşı bu kadar ilerletir (üç kart = bir yıl). */
export const KART_BASINA_YIL = 1 / 3;
/** Bu yaşa gelince kariyer emeklilikle biter. */
export const EMEKLILIK_YASI = 38.0;

/** Sadece bu iki bar üst uçtan da öldürür (tasarim.md Bölüm 3). */
export const CIFT_UCLU: readonly BarAdi[] = ['itibar', 'para'];

/** 1 -> 2: zamanliKuyruk, 2 -> 3: mod, 3 -> 4: baslangic, 4 -> 5: koken. */
export const KAYIT_SURUMU = 5;

/** Gecikmesi dolmayı bekleyen zincir kartı. */
export interface ZamanliGiris {
  kalan: number;
  kartId: string;
}

/** Diske yazılan biçim (Dart `Durum.kaydet`) — alan adları Dart ile aynı. */
export interface DurumKaydi {
  surum: number;
  mod: string;
  baslangic: string;
  koken: string;
  yas: number;
  barlar: Record<string, number>;
  flagler: string[];
  sayaclar: Record<string, number>;
  gorulen: string[];
  kuyruk: string[];
  zamanli_kuyruk: [number, string][];
  kart_sayisi: number;
  son_agir_sakatlik: number;
  aktif_bolgeler: string[];
  tohum: number;
}

/** Kayıt, uygulamanın desteklediğinden daha yeni bir sürümdeyse fırlatılır. */
export class KayitSurumuHatasi extends Error {
  constructor(
    public readonly bulunan: number,
    public readonly desteklenen: number,
  ) {
    super(`Desteklenmeyen kayıt sürümü: ${bulunan} (bu sürüm en fazla ${desteklenen} açar)`);
    this.name = 'KayitSurumuHatasi';
  }
}

/** Kayıt nesnesi bozuk (null, eksik/yanlış tipli alan, sonsuz sayı). */
export class KayitBozukHatasi extends Error {
  constructor(public readonly sebep: string) {
    super(`Bozuk kayıt: ${sebep}`);
    this.name = 'KayitBozukHatasi';
  }
}

// Kayıt doğrulamasında kullanılan küçük tip kontrolleri.
const nesneMi = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const sonluMu = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const metinDizisiMi = (v: unknown): v is string[] =>
  Array.isArray(v) && v.every((x) => typeof x === 'string');

/** Kaydı sıkı doğrular; geçersizse `KayitBozukHatasi`. */
function kayitDogrula(d: unknown): asserts d is Partial<DurumKaydi> {
  if (!nesneMi(d)) throw new KayitBozukHatasi('kayıt bir nesne değil');
  if (d.surum !== undefined && !sonluMu(d.surum)) throw new KayitBozukHatasi('surum sayı değil');
  if (!sonluMu(d.yas)) throw new KayitBozukHatasi('yas sayı değil');
  if (!nesneMi(d.barlar)) throw new KayitBozukHatasi('barlar nesne değil');
  for (const b of ['yetenek', 'fitness', 'itibar', 'para']) {
    if (!sonluMu(d.barlar[b])) throw new KayitBozukHatasi(`bar geçersiz: ${b}`);
  }
  for (const a of ['kart_sayisi', 'son_agir_sakatlik', 'tohum']) {
    if (!sonluMu(d[a])) throw new KayitBozukHatasi(`${a} sayı değil`);
  }
  for (const a of ['flagler', 'gorulen', 'kuyruk', 'aktif_bolgeler']) {
    if (d[a] !== undefined && !metinDizisiMi(d[a])) throw new KayitBozukHatasi(`${a} metin dizisi değil`);
  }
  if (d.sayaclar !== undefined) {
    if (!nesneMi(d.sayaclar) || !Object.values(d.sayaclar).every(sonluMu)) {
      throw new KayitBozukHatasi('sayaclar geçersiz');
    }
  }
  if (d.zamanli_kuyruk !== undefined) {
    const z = d.zamanli_kuyruk;
    if (!Array.isArray(z) || !z.every((x) => Array.isArray(x) && sonluMu(x[0]) && typeof x[1] === 'string')) {
      throw new KayitBozukHatasi('zamanli_kuyruk geçersiz');
    }
  }
}

/** `Durum` kurucusuna verilebilecek alanlar; hepsi isteğe bağlıdır. */
export interface DurumGirdisi {
  surum?: number;
  mod?: string;
  baslangic?: string;
  koken?: string;
  yas?: number;
  barlar?: Record<string, number>;
  flagler?: Iterable<string>;
  sayaclar?: Record<string, number>;
  gorulen?: Iterable<string>;
  kuyruk?: string[];
  zamanliKuyruk?: ZamanliGiris[];
  kartSayisi?: number;
  sonAgirSakatlik?: number;
  aktifBolgeler?: Iterable<string>;
  tohum?: number;
}

/** Bir kariyerin o anki tüm bilgisi: yaş, barlar, flagler, sayaçlar ve kart kuyrukları. */
export class Durum {
  surum: number;
  /** "normal" | "gunluk" */
  mod: string;
  /** Hangi profille doğdu (bilgi amaçlı). */
  baslangic: string;
  /** Hangi ülkede doğdu (bilgi amaçlı). */
  koken: string;
  yas: number;
  barlar: Record<string, number>;
  // Hikâyede yaşananları işaretleyen bayraklar ve sayısal izler.
  flagler: Set<string>;
  sayaclar: Record<string, number>;
  // gorulen: oynanmış kartlar; kuyruk: sıradaki zorunlu kartlar; zamanliKuyruk: gecikmeli kartlar.
  gorulen: Set<string>;
  kuyruk: string[];
  zamanliKuyruk: ZamanliGiris[];
  kartSayisi: number;
  sonAgirSakatlik: number;
  aktifBolgeler: Set<string>;
  tohum: number;

  /** Verilmeyen alanları yeni oyun varsayılanlarıyla doldurur. */
  constructor(g: DurumGirdisi = {}) {
    this.surum = g.surum ?? KAYIT_SURUMU;
    this.mod = g.mod ?? 'normal';
    this.baslangic = g.baslangic ?? VARSAYILAN_PROFIL;
    this.koken = g.koken ?? VARSAYILAN_KOKEN;
    this.yas = g.yas ?? BASLANGIC_YAS;
    this.barlar = g.barlar ?? {
      yetenek: BASLANGIC_BAR,
      fitness: BASLANGIC_BAR,
      itibar: BASLANGIC_BAR,
      para: BASLANGIC_BAR,
    };
    this.flagler = new Set(g.flagler ?? []);
    this.sayaclar = g.sayaclar ?? {};
    this.gorulen = new Set(g.gorulen ?? []);
    this.kuyruk = g.kuyruk ?? [];
    this.zamanliKuyruk = g.zamanliKuyruk ?? [];
    this.kartSayisi = g.kartSayisi ?? 0;
    this.sonAgirSakatlik = g.sonAgirSakatlik ?? -999;
    this.aktifBolgeler = new Set(g.aktifBolgeler ?? VARSAYILAN_BOLGELER);
    this.tohum = g.tohum ?? 0;
  }

  /** Durumu JSON'a yazılabilir düz nesneye çevirir (kümeler sıralı diziye döner). */
  kaydet(): DurumKaydi {
    return {
      surum: this.surum,
      mod: this.mod,
      baslangic: this.baslangic,
      koken: this.koken,
      yas: this.yas,
      barlar: { ...this.barlar },
      flagler: [...this.flagler].sort(),
      sayaclar: { ...this.sayaclar },
      gorulen: [...this.gorulen].sort(),
      kuyruk: [...this.kuyruk],
      zamanli_kuyruk: this.zamanliKuyruk.map((z) => [z.kalan, z.kartId] as [number, string]),
      kart_sayisi: this.kartSayisi,
      son_agir_sakatlik: this.sonAgirSakatlik,
      aktif_bolgeler: [...this.aktifBolgeler].sort(),
      tohum: this.tohum,
    };
  }

  /** İleri sürümlü kayıt açılmaz; geri sürümlüler varsayılanlarla tamamlanır. */
  static yukle(d: unknown): Durum {
    kayitDogrula(d);
    const s = Math.trunc(d.surum ?? 1);
    if (s > KAYIT_SURUMU) throw new KayitSurumuHatasi(s, KAYIT_SURUMU);
    if (d.yas === undefined || d.barlar === undefined || d.kart_sayisi === undefined ||
        d.son_agir_sakatlik === undefined || d.tohum === undefined) {
      throw new KayitBozukHatasi('yas, barlar, kart_sayisi, son_agir_sakatlik, tohum zorunlu');
    }
    return new Durum({
      // sürüm 1-2 kayıtlarında mod yok; normal oyun sayılır
      mod: d.mod ?? 'normal',
      // sürüm 1-3 kayıtlarında profil yok
      baslangic: d.baslangic ?? VARSAYILAN_PROFIL,
      // sürüm 1-4 kayıtlarında köken yok; Türkiye sayılır
      koken: d.koken ?? VARSAYILAN_KOKEN,
      yas: d.yas,
      barlar: { ...d.barlar },
      flagler: d.flagler ?? [],
      sayaclar: { ...(d.sayaclar ?? {}) },
      gorulen: d.gorulen ?? [],
      kuyruk: [...(d.kuyruk ?? [])],
      // sürüm 1 kayıtlarında bu alan yok; boş kuyrukla açılır
      zamanliKuyruk: (d.zamanli_kuyruk ?? []).map(([kalan, kartId]) => ({
        kalan: Math.trunc(kalan),
        kartId,
      })),
      kartSayisi: Math.trunc(d.kart_sayisi),
      sonAgirSakatlik: Math.trunc(d.son_agir_sakatlik),
      aktifBolgeler: d.aktif_bolgeler ?? [],
      tohum: Math.trunc(d.tohum),
    });
  }
}

/** motor.py::asama_of */
// Yaşa göre kariyer aşaması; kartlar hangi aşamada çıkacağını bununla belirtir.
export function asamaOf(yas: number): string {
  if (yas < 13) return 'sokak';
  if (yas < 18) return 'altyapi';
  if (yas < 22) return 'esik';
  if (yas < 29) return 'zirve';
  if (yas < 34) return 'direnc';
  return 'veda';
}
