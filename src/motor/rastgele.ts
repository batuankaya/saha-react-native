/**
 * Rastgelelik ve karma — motorun dış dünyaya bağımlı olmayan iki parçası.
 *
 * `crc32` Python'ın `zlib.crc32`'si ile aynı sonucu verir: başlangıç/köken
 * çekilişi ve Günlük Kader tohumu buna bağlı (Dart `model/baslangic.dart`).
 * Zar için kullanılan `Rastgele` ise Dart'ın `Random`'ı ile aynı diziyi VERMEZ;
 * yalnız aynı tohumda TS içinde deterministiktir (mulberry32).
 */

/** Motorun ihtiyaç duyduğu tek şey: [0, 1) aralığında sayı. Testler sahtesini verebilir. */
export interface Rng {
  sonraki(): number;
}

/** Tohumlanabilir PRNG (mulberry32). Durumu tek bir 32 bit sayı: kayda girebilir. */
export class Rastgele implements Rng {
  private durumu: number;

  constructor(tohum: number = 0) {
    this.durumu = tohum >>> 0;
  }

  /** [0, 1) aralığında yarı-açık kesirli sayı. */
  sonraki(): number {
    this.durumu = (this.durumu + 0x6d2b79f5) >>> 0;
    let t = this.durumu;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Yazı-tura. */
  sonrakiBool(): boolean {
    return this.sonraki() < 0.5;
  }

  /** Kayda yazılacak iç durum. */
  get durum(): number {
    return this.durumu;
  }

  set durum(d: number) {
    this.durumu = d >>> 0;
  }
}

// CRC32 için 256 elemanlı arama tablosu; modül yüklenirken bir kez hesaplanır.
const CRC_TABLOSU: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
    t.push(c >>> 0);
  }
  return t;
})();

/** Metni UTF-8 baytlarına çevirir (Dart `utf8.encode`). */
export function utf8Baytlari(metin: string): number[] {
  const out: number[] = [];
  for (const ch of metin) {
    const cp = ch.codePointAt(0) as number;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 63));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
    else
      out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
  }
  return out;
}

/** Python `zlib.crc32` ile aynı sonuç (işaretsiz 32 bit). */
export function crc32(baytlar: ArrayLike<number>): number {
  let crc = 0xffffffff;
  for (let i = 0; i < baytlar.length; i++) {
    crc = CRC_TABLOSU[(crc ^ baytlar[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

/** Metnin UTF-8 baytları üzerinden crc32. */
export function crc32Metin(metin: string): number {
  return crc32(utf8Baytlari(metin));
}
