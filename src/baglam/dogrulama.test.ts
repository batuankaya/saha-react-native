/** Form doğrulama kurallarının testi (sunucu kurallarıyla aynı sınırlar). */
import { epostaHatasi, girisKimligiHatasi, kodHatasi, kullaniciAdiHatasi, oyuncuAdiHatasi, sifreHatasi, sifreTekrarHatasi } from './dogrulama';

describe('kullaniciAdiHatasi', () => {
  it('boş, kısa, uzun ve geçersiz karakteri yakalar', () => {
    expect(kullaniciAdiHatasi('   ')).toBe('hataKullaniciAdiBos');
    expect(kullaniciAdiHatasi('ab')).toBe('hataKullaniciAdiUzunluk');
    expect(kullaniciAdiHatasi('a'.repeat(21))).toBe('hataKullaniciAdiUzunluk');
    expect(kullaniciAdiHatasi('ali veli')).toBe('hataKullaniciAdiKarakter');
    expect(kullaniciAdiHatasi('ali-veli')).toBe('hataKullaniciAdiKarakter');
  });
  it('geçerli adı kabul eder', () => {
    expect(kullaniciAdiHatasi('Ali_99')).toBeNull();
    expect(kullaniciAdiHatasi('abc')).toBeNull();
    expect(kullaniciAdiHatasi('Şükrü_ığ')).toBeNull();
    expect(kullaniciAdiHatasi('a'.repeat(20))).toBeNull();
  });
});

describe('e-posta ve kod', () => {
  it('geçersiz ve iç kullanım adreslerini reddeder', () => {
    expect(epostaHatasi(' ')).toBe('hataEpostaBos');
    expect(epostaHatasi('ali@ornek')).toBe('hataEpostaGecersiz');
    expect(epostaHatasi('a li@ornek.com')).toBe('hataEpostaGecersiz');
    expect(epostaHatasi('ali@SAHA.app')).toBe('hataEpostaGecersiz');
    expect(epostaHatasi(' ali@ornek.com ')).toBeNull();
  });
  it('girişte e-posta ve eski kullanıcı adını kabul eder', () => {
    expect(girisKimligiHatasi('')).toBe('hataEpostaBos');
    expect(girisKimligiHatasi('ali@')).toBe('hataEpostaGecersiz');
    expect(girisKimligiHatasi('ali@ornek.com')).toBeNull();
    expect(girisKimligiHatasi('Şükrü_1')).toBeNull();
  });
  it('kod 6-10 rakam olmalı', () => {
    expect(kodHatasi('12345')).toBe('hataKodGecersiz');
    expect(kodHatasi('12345a')).toBe('hataKodGecersiz');
    expect(kodHatasi('123456')).toBeNull();
    expect(kodHatasi('12345678')).toBeNull();
  });
});

describe('sifre ve oyuncu adı', () => {
  it('şifre en az 8 karakter', () => {
    expect(sifreHatasi('1234567')).toBe('hataSifreKisa');
    expect(sifreHatasi('12345678')).toBeNull();
  });
  it('şifre tekrarı eşleşmeli', () => {
    expect(sifreTekrarHatasi('abcdef', 'abcdeg')).toBe('hataSifreEslesmiyor');
    expect(sifreTekrarHatasi('abcdef', 'abcdef')).toBeNull();
  });
  it('oyuncu adı 1-24 karakter', () => {
    expect(oyuncuAdiHatasi('  ')).toBe('oyuncuAdiHata');
    expect(oyuncuAdiHatasi('a'.repeat(25))).toBe('oyuncuAdiHata');
    expect(oyuncuAdiHatasi('Emre')).toBeNull();
  });
});
