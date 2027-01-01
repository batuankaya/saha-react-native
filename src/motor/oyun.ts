/**
 * Oyun motoru — motor.py::Oyun'un birebir çevirisi (Dart `motor/oyun.dart`).
 *
 * Değiştirmen gerekirse Dart ve motor.py'yi de değiştir; denge testi oradan
 * ölçülüyor (CLAUDE.md 4. değişmez kural).
 */

import {
  barFarkiUygula,
  baslangicSec,
  kokenSec,
  type BaslangicProfili,
  type Koken,
} from './baslangic';
import {
  BARLAR,
  CIFT_UCLU,
  EMEKLILIK_YASI,
  KART_BASINA_YIL,
  Durum,
  type BarAdi,
  type DurumKaydi,
} from './durum';
import { kosulSaglaniyor, uygunMu } from './kosul';
import { Rastgele, crc32Metin, type Rng } from './rastgele';
import {
  AGIR_SAKATLIK_ARASI,
  AGIR_SAKATLIK_FLAG,
  COCUKLUK_SONU,
  GENC_IYILESME_CARPANI,
  GENC_YAS_SINIRI,
  KORUMA_KARTI,
  RISK_BOLEN,
  RISK_YAS_ESIGI,
  RISK_YAS_KATSAYISI,
  SIDDET_TABLOSU,
  TEKRAR_BEKLEMESI,
  UYARI_ESIGI,
  YASLANMA_YILLIK,
  siddetAra,
} from './sakatlik';
import type { Son, Tetik } from './son';
import { secimOf, type IzBirakan, type Kart, type Sonuc } from './tipler';
import type { Veri } from './yukleyici';

// Sayıyı başına sıfır ekleyerek sabit genişlikte yazar (tarih metni için).
const iki = (n: number, u: number): string => String(n).padStart(u, '0');

/**
 * Tarihten deterministik tohum (yerel takvim günü). crc32 seçildi çünkü Python'da
 * da Dart'ta da aynı sonucu verir. Tarih verilmezse bugün.
 */
export function gunlukTohum(tarih?: Date): number {
  const t = tarih ?? new Date();
  return crc32Metin(`${iki(t.getFullYear(), 4)}-${iki(t.getMonth() + 1, 2)}-${iki(t.getDate(), 2)}`);
}

/** `oyna()` çağrısının arayüze döndürdüğü şey. */
export interface Rapor {
  sonucMetni?: string;
  sakatlik?: string;
  /** Tehlikedeki barlar. Liste, çünkü iki bar birden kritik olabiliyor. */
  uyari: string[];
  /**
   * Bu kartın barlara ne yaptığı — yalnız **yön**: +1 arttı, -1 azaldı. Miktar
   * taşımaz (CLAUDE.md 1. kural). Motorun gerçekten uyguladığından türetilir;
   * yaşlanma dışarıda — o kararın sonucu değil, zamanın kendisi.
   */
  degisim: Record<string, number>;
}

/** Yeni bir oyun kurmak için gereken içerik ve isteğe bağlı tohum / rastgele üreteç. */
export interface OyunGirdisi {
  kartlar: Kart[];
  sonlar: Son[];
  tohum?: number;
  rng?: Rng;
  /** Boş bırakılırsa dört bar da 50'den başlar. Gerçek oyun profilleri geçirir. */
  profiller?: BaslangicProfili[];
  kokenler?: Koken[];
}

/** Günlük Kader girdisi: tohum yerine tarih alır. */
export interface GunlukGirdisi extends Omit<OyunGirdisi, 'tohum'> {
  tarih?: Date;
}

/**
 * Diske yazılan kayıt: `Durum.kaydet()` + yeniden başlayan oyunun aynı kalması
 * için üç ek alan (Dart bunları kaydetmiyor; eski/Dart kayıtları da açılır).
 */
export interface OyunKaydi extends DurumKaydi {
  rng_durum?: number;
  son_kartlar?: string[];
  son_karakterler?: string[];
}

/** motor.py::bolgeleri_ata — verilen liste + her zaman `genel`. */
export function bolgeleriAta(bolgeler: Iterable<string>): Set<string> {
  return new Set([...bolgeler, 'genel']);
}

// Tohumdan yeni karakteri üretir: başlangıç profili, köken, barlar ve bölgeler.
function dogur(tohum: number, profiller: BaslangicProfili[], kokenler: Koken[]): Durum {
  const b = baslangicSec(tohum, profiller);
  const d = new Durum({ tohum, baslangic: b.profil, barlar: b.barlar });
  const koken = kokenSec(tohum, kokenler);
  if (koken) {
    d.koken = koken.id;
    d.barlar = barFarkiUygula(b.barlar, koken.barFarki);
    for (const f of koken.flagVer) d.flagler.add(f);
    d.aktifBolgeler = bolgeleriAta(koken.bolgeler);
  }
  return d;
}

/** Bir kariyeri yürüten ana sınıf: kart çeker, kararı uygular, bitişi belirler. */
export class Oyun {
  rng: Rng;
  readonly kartlar: Kart[];
  // Karta id ile hızlı erişim.
  readonly sonlar: Son[];
  readonly kartIndex: Map<string, Kart>;

  // d: oyun durumu; sonKarakterler/sonKartlar: tekrarı önlemek için geçmiş; bitis: bitiş id'si.
  d: Durum;
  sonKarakterler: string[] = [];
  sonKartlar: string[] = [];
  bitis: string | null = null;

  /** Kaç kez filtre gevşetmek zorunda kaldık — içerik yetersizliği göstergesi. */
  gevsetme: Record<number, number> = { 1: 0, 2: 0 };

  /** `oyna` sürerken bu kartın uyguladığı etkiler; dışında null. Kayda girmez. */
  private biriken: Record<string, number> | null = null;

  constructor(o: OyunGirdisi) {
    this.kartlar = o.kartlar;
    this.sonlar = o.sonlar;
    const tohum = o.tohum ?? 0;
    this.rng = o.rng ?? new Rastgele(tohum);
    this.kartIndex = new Map(o.kartlar.map((k) => [k.id, k]));
    this.d = dogur(tohum, o.profiller ?? [], o.kokenler ?? []);
  }

  /** `Veri` paketinden (profil + köken dahil) yeni kariyer. */
  static yeni(veri: Veri, tohum?: number, rng?: Rng): Oyun {
    return new Oyun({
      kartlar: veri.kartlar,
      sonlar: veri.sonlar,
      profiller: veri.profiller,
      kokenler: veri.kokenler,
      tohum,
      rng,
    });
  }

  /**
   * Günlük Kader oyunu. Bölgeler ezilmez: köken tohumdan çekildiği için o gün
   * herkes aynı ülkede doğar.
   */
  static gunluk(o: GunlukGirdisi): Oyun {
    const oyun = new Oyun({ ...o, tohum: gunlukTohum(o.tarih) });
    oyun.d.mod = 'gunluk';
    return oyun;
  }

  // ---------------------------------------------------------- kayıt

  /** `Durum.kaydet` + rng durumu ve son kartlar. JSON'a yazılabilir. */
  kaydet(): OyunKaydi {
    const kayit: OyunKaydi = {
      ...this.d.kaydet(),
      son_kartlar: [...this.sonKartlar],
      son_karakterler: [...this.sonKarakterler],
    };
    if (this.rng instanceof Rastgele) kayit.rng_durum = this.rng.durum;
    return kayit;
  }

  /**
   * Kayıttan devam. İleri sürümlü kayıt `KayitSurumuHatasi` fırlatır. `rng_durum`
   * yoksa (Dart kaydı) rng tohum + oynanan kartla yeniden kurulur: başa sarılıp
   * aynı zarları tekrarlamaz.
   */
  static yukle(veri: Veri, kayit: unknown, rng?: Rng): Oyun {
    const d = Durum.yukle(kayit);
    const ek = kayit as Partial<OyunKaydi>;
    const oyun = Oyun.yeni(veri, d.tohum, rng);
    oyun.d = d;
    oyun.sonKartlar = [...(Array.isArray(ek.son_kartlar) ? ek.son_kartlar : [])];
    oyun.sonKarakterler = [...(Array.isArray(ek.son_karakterler) ? ek.son_karakterler : [])];
    if (!rng) {
      const r = new Rastgele(d.tohum + d.kartSayisi * 7919);
      if (typeof ek.rng_durum === 'number') r.durum = ek.rng_durum;
      oyun.rng = r;
    }
    return oyun;
  }

  // ---------------------------------------------------------- kart çekme

  /** tasarim.md Bölüm 8 — sırayla: kuyruk, sakatlık zarı, havuz. */
  sonrakiKart(): Kart | null {
    // 1. zincir kartlar her şeyin önünde; filtreden geçmezler
    while (this.d.kuyruk.length > 0) {
      const kid = this.d.kuyruk.shift() as string;
      const kart = this.kartIndex.get(kid);
      if (kart && (kart.tekrar || !this.d.gorulen.has(kid))) return kart;
    }

    // 2. sakatlık zarı
    if (this.d.yas >= COCUKLUK_SONU && this.rng.sonraki() < this.sakatlikRiski()) {
      const sk = this.havuzdanCek('sakatlik');
      if (sk) return sk;
    }

    // 3. normal havuz
    return this.havuzdanCek('normal');
  }

  /** Sakatlık kartı çıkma olasılığı: fitness düştükçe ve yaş ilerledikçe artar. */
  sakatlikRiski(): number {
    let r = (100 - this.d.barlar.fitness) / RISK_BOLEN;
    r += Math.max(0, this.d.yas - RISK_YAS_ESIGI) * RISK_YAS_KATSAYISI;
    return Math.max(0, r);
  }

  // Uygun kartlardan birini seçer; aday yoksa filtreyi kademe kademe gevşetir.
  private havuzdanCek(tur: string): Kart | null {
    for (let gevseklik = 0; gevseklik <= 2; gevseklik++) {
      let havuz = this.kartlar.filter(
        (k) => k.tur === tur && k.agirlik > 0 && uygunMu(k, this.d, gevseklik),
      );
      if (havuz.length === 0) continue;
      if (gevseklik > 0) this.gevsetme[gevseklik] += 1;

      // yakın geçmişte çıkan kart tekrar gelmesin; başka seçenek yoksa esne
      const yakin =
        this.sonKartlar.length <= TEKRAR_BEKLEMESI
          ? this.sonKartlar
          : this.sonKartlar.slice(this.sonKartlar.length - TEKRAR_BEKLEMESI);
      const taze = havuz.filter((k) => !yakin.includes(k.id));
      if (taze.length > 0) havuz = taze;

      // çeşitlilik: son 8 kartta aynı karakter 3'ten fazla çıkmasın
      let kart = havuz[0];
      for (let deneme = 0; deneme < 5; deneme++) {
        kart = this.agirlikliSec(havuz);
        const son8 =
          this.sonKarakterler.length <= 8
            ? this.sonKarakterler
            : this.sonKarakterler.slice(this.sonKarakterler.length - 8);
        if (son8.filter((x) => x === kart.karakter).length < 3) return kart;
      }
      return kart;
    }
    return null;
  }

  // Kart ağırlıklarıyla orantılı rastgele seçim.
  private agirlikliSec(havuz: Kart[]): Kart {
    const toplam = havuz.reduce((a, k) => a + k.agirlik, 0);
    let n = this.rng.sonraki() * toplam;
    for (const k of havuz) {
      n -= k.agirlik;
      if (n <= 0) return k;
    }
    return havuz[havuz.length - 1];
  }

  // ---------------------------------------------------------- kart oynama

  /**
   * [sonucNo] riskli dalın zarını dışarıdan belirler — yalnız mini oyun kullanır
   * (sema.md Bölüm 4b): oyuncu penaltıyı kendi attığında sonucu zar değil vuruş
   * seçer. Simülasyon hiç vermez, denge kartın kendi ağırlıklarıyla ölçülür.
   */
  oyna(kart: Kart, yon: 'sol' | 'sag', sonucNo?: number): Rapor {
    const secim = secimOf(kart, yon);
    const rapor: Rapor = { uyari: [], degisim: {} };

    // Bu kart boyunca uygulanan her etki buraya birikir; yaşlanma bu yoldan
    // geçmediği için kendiliğinden dışarıda kalır.
    this.biriken = {};

    // garanti etki
    this.etkiUygula(secim.etki);

    // riskli seçim: garanti kısımdan sonra bir sonuç çekilir
    if (secim.riskli && secim.sonuclar.length > 0) {
      const sonuc =
        sonucNo !== undefined && sonucNo >= 0 && sonucNo < secim.sonuclar.length
          ? secim.sonuclar[sonucNo]
          : this.agirlikliSonuc(secim.sonuclar);
      this.etkiUygula(sonuc.etki);
      this.izBirak(sonuc);
      if (sonuc.metin !== null) rapor.sonucMetni = sonuc.metin;
    } else if (secim.sonucMetni) {
      // Zarsız dalın "ne oldu" cümlesi: etki taşımaz, yalnız metin.
      rapor.sonucMetni = secim.sonucMetni;
    }

    this.izBirak(secim);

    this.d.gorulen.add(kart.id);
    this.d.kartSayisi += 1;
    this.d.yas += KART_BASINA_YIL;
    this.sonKarakterler.push(kart.karakter);
    this.sonKartlar.push(kart.id);

    // yaşlanma
    if (this.d.yas >= 30) {
      this.d.barlar.fitness -= YASLANMA_YILLIK * KART_BASINA_YIL;
    }

    if (kart.tur === 'sakatlik') {
      this.d.sayaclar.sakatlik = (this.d.sayaclar.sakatlik ?? 0) + 1;
      rapor.sakatlik = this.sakatlikSiddeti();
    }

    this.zamanlayicilariIsle();
    // Kırpmadan önceki gerçek değerler: aynı kartta iki bar birden biterse
    // hangisinin sınırı daha çok aştığı yalnız buradan okunur. Yerel kalır.
    const ham: Record<string, number> = { ...this.d.barlar };
    this.kirp();
    rapor.uyari = this.uyariGerekli();
    const degisim: Record<string, number> = {};
    for (const [b, v] of Object.entries(this.biriken)) {
      if (v !== 0) degisim[b] = v > 0 ? 1 : -1;
    }
    rapor.degisim = degisim;
    this.biriken = null;
    this.bitis = this.bitisKontrol(rapor.sakatlik, ham);
    return rapor;
  }

  // Riskli seçimin sonuç dallarından ağırlığına göre birini çeker.
  private agirlikliSonuc(sonuclar: Sonuc[]): Sonuc {
    const toplam = sonuclar.reduce((a, s) => a + s.agirlik, 0);
    let n = this.rng.sonraki() * toplam;
    for (const s of sonuclar) {
      n -= s.agirlik;
      if (n <= 0) return s;
    }
    return sonuclar[sonuclar.length - 1];
  }

  // Etkiyi barlara ekler; genç yaşta fitness kazancı artırılır.
  private etkiUygula(etki: Record<string, number>): void {
    for (const [bar, deger] of Object.entries(etki)) {
      let v = deger;
      if (v > 0 && bar === 'fitness' && this.d.yas < GENC_YAS_SINIRI) v *= GENC_IYILESME_CARPANI;
      this.d.barlar[bar] = (this.d.barlar[bar] ?? 0) + v;
      if (this.biriken) this.biriken[bar] = (this.biriken[bar] ?? 0) + v;
    }
  }

  /** motor.py::_iz_birak — `Secim` için de `Sonuc` için de aynı yol. */
  private izBirak(iz: IzBirakan): void {
    for (const f of iz.flagVer) this.d.flagler.add(f);
    for (const f of iz.flagSil) this.d.flagler.delete(f);
    for (const [k, v] of Object.entries(iz.sayac)) {
      this.d.sayaclar[k] = (this.d.sayaclar[k] ?? 0) + v;
    }
    if (iz.bolgeDegis !== null) this.d.aktifBolgeler = bolgeleriAta(iz.bolgeDegis);
    this.d.kuyruk.push(...iz.tetikler);
    for (const g of iz.gecikmeliTetikler) {
      this.d.zamanliKuyruk.push({ kalan: g.gecikme, kartId: g.kart });
    }
  }

  /**
   * Gecikmesi dolan kartlar zorunlu kuyruğa geçer. oyna() sonunda çalışır, yani
   * `gecikme: 1` bir sonraki kartta gelir.
   */
  private zamanlayicilariIsle(): void {
    const kalanlar = [];
    for (const z of this.d.zamanliKuyruk) {
      z.kalan -= 1;
      if (z.kalan <= 0) this.d.kuyruk.push(z.kartId);
      else kalanlar.push(z);
    }
    this.d.zamanliKuyruk = kalanlar;
  }

  /**
   * Şiddet zarı ve adalet kuralları (tasarim.md Bölüm 5b, 5d). Kartın kendi
   * `etki`si oyuncunun tepkisi, buradaki etki sakatlığın kendi bedeli.
   */
  private sakatlikSiddeti(): string {
    const korumali =
      this.d.kartSayisi <= KORUMA_KARTI ||
      this.d.kartSayisi - this.d.sonAgirSakatlik < AGIR_SAKATLIK_ARASI;

    const n = this.rng.sonraki();
    let birikim = 0;
    let secilen = SIDDET_TABLOSU[SIDDET_TABLOSU.length - 1];
    for (const kayit of SIDDET_TABLOSU) {
      birikim += kayit.olasilik;
      if (n <= birikim) {
        secilen = kayit;
        break;
      }
    }

    // koruma altındaysa şiddet düşürülür — bedeliyle birlikte
    if (korumali && (secilen.ad === 'agir' || secilen.ad === 'kariyer_sonu')) {
      secilen = siddetAra('orta');
    }

    this.etkiUygula(secilen.etki);
    if (secilen.ad === 'agir' || secilen.ad === 'kariyer_sonu') {
      this.d.sonAgirSakatlik = this.d.kartSayisi;
      this.d.yas += secilen.yasCezasi;
      this.d.flagler.add(AGIR_SAKATLIK_FLAG);
    }
    return secilen.ad;
  }

  // Barları 0-100 aralığında tutar.
  private kirp(): void {
    for (const b of BARLAR) this.d.barlar[b] = Math.max(0, Math.min(100, this.d.barlar[b]));
  }

  /**
   * Erimeyle gelen ölüm uyarısız gelmez — UI bu barları kırmızı yakar. Olay
   * ölümü bunun dışında: ağır sakatlık ya da batan sözleşme bir barı uyarı
   * bandına hiç girmeden tek kartta bitirebilir (tasarim.md Bölüm 5d).
   */
  private uyariGerekli(): string[] {
    const tehlikede: string[] = [];
    for (const b of BARLAR) {
      const v = this.d.barlar[b];
      if (v <= UYARI_ESIGI || ((CIFT_UCLU as readonly BarAdi[]).includes(b) && v >= 100 - UYARI_ESIGI)) {
        tehlikede.push(b);
      }
    }
    return tehlikede;
  }

  // --------------------------------------------------------------- bitiş

  /**
   * motor.py::_bitis_kontrol. [ham]: barların bu kartta kırpılmadan önceki
   * değerleri. Aynı kartta birden fazla bar biterse sınırı **en çok aşan**
   * kazanır; eşitlikte `BARLAR` sırasında önce gelen. Zar yok.
   */
  private bitisKontrol(sakatlik: string | undefined, ham: Record<string, number>): string | null {
    if (sakatlik === 'kariyer_sonu') return this.sonSec({ olay: 'kariyer_sakatligi' });
    if (this.d.yas < COCUKLUK_SONU) return null; // Sokak aşamasında ölüm kapalı
    let secilen: Tetik | null = null;
    let enAsim = -1;
    for (const b of BARLAR) {
      let yon: string;
      let asim: number;
      if (this.d.barlar[b] <= 0) {
        yon = 'alt';
        asim = 0 - ham[b];
      } else if ((CIFT_UCLU as readonly BarAdi[]).includes(b) && this.d.barlar[b] >= 100) {
        yon = 'ust';
        asim = ham[b] - 100;
      } else {
        continue;
      }
      // kesin büyük: eşitlikte ilk kalır
      if (asim > enAsim) {
        secilen = { bar: b, yon };
        enAsim = asim;
      }
    }
    if (secilen) return this.sonSec(secilen);
    if (this.d.yas >= EMEKLILIK_YASI) return this.sonSec({ yas: EMEKLILIK_YASI });
    return null;
  }

  /** Uyan sonlar arasından en yüksek öncelikli seçilir (sema.md Bölüm 6). */
  private sonSec(tetik: Tetik): string {
    let secilen: Son | null = null;
    for (const son of this.sonlar) {
      const t = son.tetik;
      if (tetik.bar !== undefined) {
        if (t.bar !== tetik.bar || t.yon !== tetik.yon) continue;
      } else if (tetik.yas !== undefined) {
        if (t.yas === undefined) continue;
      } else if (tetik.olay !== undefined) {
        if (t.olay !== tetik.olay) continue;
      }
      if (son.yasMax !== null && this.d.yas > son.yasMax) continue;
      if (!kosulSaglaniyor(son.kosul, this.d)) continue;
      // Dart reduce((a, b) => b.oncelik > a.oncelik ? b : a): eşitlikte ilk kalır
      if (secilen === null || son.oncelik > secilen.oncelik) secilen = son;
    }
    return secilen ? secilen.id : 'son_tanimsiz';
  }
}
