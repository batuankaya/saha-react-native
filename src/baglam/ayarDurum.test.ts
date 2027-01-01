/** Ayar çözümlemesinin testi: bozuk kayıt varsayılana düşer, geçerli alanlar korunur. */
import { ayarlariCoz } from './ayarDurum';

describe('ayarlariCoz', () => {
  it('kayıt yoksa ya da bozuksa varsayılan', () => {
    expect(ayarlariCoz(null).titresim).toBe(true);
    expect(ayarlariCoz('{bozuk').muzik).toBe(true);
  });
  it('geçerli alanları okur, geçersizleri varsayılana bırakır', () => {
    const a = ayarlariCoz(JSON.stringify({ dil: 'en', titresim: false, muzik: 'evet' }));
    expect(a.dil).toBe('en');
    expect(a.titresim).toBe(false);
    expect(a.muzik).toBe(true);
  });
});
