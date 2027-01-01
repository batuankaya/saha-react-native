// API katmanı ortak hata sınıfı.

/** API katmanının fırlattığı hata; kullanıcıya gösterilecek mesajın yanında durum kodu taşır. */
export class ApiHatasi extends Error {
  readonly durum: number;

  constructor(mesaj: string, durum: number) {
    super(mesaj);
    this.name = 'ApiHatasi';
    this.durum = durum;
    // TypeScript derlemesinde `instanceof ApiHatasi` doğru çalışsın diye.
    Object.setPrototypeOf(this, ApiHatasi.prototype);
  }
}

/** Bilinmeyen bir hata nesnesinden mesaj, kod, durum ve ağ hatası bilgisini güvenle çıkarır. */
export function hataBilgisi(hata: unknown) {
  const h = (hata && typeof hata === 'object' ? hata : {}) as Record<string, unknown>;
  const mesaj = typeof h.message === 'string' ? h.message : '';
  const kucuk = mesaj.toLowerCase();
  return {
    mesaj,
    kucuk,
    kod: typeof h.code === 'string' ? h.code : '',
    durum: typeof h.status === 'number' ? h.status : 0,
    ad: h.name,
    agHatasi: /failed to fetch|network request failed|networkerror|fetch failed/.test(kucuk),
  };
}
