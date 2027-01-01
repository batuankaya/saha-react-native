/** Oturum reducer'ının testi: hazır, giriş ve çıkış geçişleri. */
import { authReducer, baslangicAuth } from './authDurum';

const kullanici = { id: 'k1', kullaniciAdi: 'ali' };

describe('authReducer', () => {
  it('başlangıçta hazır değil', () => {
    expect(baslangicAuth.hazir).toBe(false);
    expect(baslangicAuth.kullanici).toBeNull();
  });
  it('açılış doğrulaması oturumu hazır yapar (oturumsuz da)', () => {
    expect(authReducer(baslangicAuth, { tur: 'hazir', kullanici: null, token: null })).toEqual({
      kullanici: null,
      token: null,
      hazir: true,
    });
  });
  it('giriş token ve kullanıcıyı koyar, çıkış temizler', () => {
    const girdi = authReducer(baslangicAuth, { tur: 'giris', kullanici, token: 't' });
    expect(girdi).toEqual({ kullanici, token: 't', hazir: true });
    expect(authReducer(girdi, { tur: 'cikis' })).toEqual({ kullanici: null, token: null, hazir: true });
  });
});
