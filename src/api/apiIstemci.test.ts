/// <reference types="jest" />
// authApi ve kariyerApi için Supabase mock tabanlı birim testleri.

import { ApiHatasi } from './apiIstemci';
import {
  EPOSTA_DOGRULANMADI,
  authHatasiniCevir,
  ben,
  cikisYap,
  dogrulamaKoduGonder,
  epostaKoduDogrula,
  girisYap,
  kayitOl,
  kullaniciAdiEpostaya,
} from './authApi';
import {
  kariyerGetir,
  kariyerGuncelle,
  kariyerOlustur,
  kariyerSil,
  kariyerleriGetir,
  liderlikGetir,
} from './kariyerApi';

const mockAuth = {
  signUp: jest.fn(),
  signInWithPassword: jest.fn(),
  verifyOtp: jest.fn(),
  resend: jest.fn(),
  getUser: jest.fn(),
  signOut: jest.fn(),
};

const mockFrom = jest.fn();
const mockRpc = jest.fn();

const mockSupabase = {
  functions: { invoke: jest.fn() },
  auth: mockAuth,
  from: mockFrom,
  rpc: mockRpc,
};

jest.mock('./supabase', () => ({
  supabaseGetir: () => mockSupabase,
  supabaseAyarliMi: () => true,
}));

const ornekSatir = {
  id: 'k-1',
  kullanici_id: 'u-1',
  oyuncu_adi: 'Arda',
  son_id: 's1',
  son_baslik: 'Efsane',
  yas: 32,
  kart_sayisi: 40,
  koken: 'mahalle',
  baslangic: 'altyapi',
  barlar: { fitness: 60 },
  basarimlar: ['b1'],
  gunluk: false,
  favori: false,
  not: '',
  olusturma: '2026-01-01T00:00:00Z',
  guncelleme: '2026-01-01T00:00:00Z',
};

describe('authApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('kullaniciAdiEpostaya Türkçe harfleri ASCII küçük harfe indirger', () => {
    expect(kullaniciAdiEpostaya('Çağıl_ÖŞÜ')).toBe('cagil_osu@saha.app');
    expect(kullaniciAdiEpostaya('  Işıkİpek10  ')).toBe('isikipek10@saha.app');
    expect(kullaniciAdiEpostaya('Batuhan')).toBe('batuhan@saha.app');
  });

  test('authHatasiniCevir Supabase hatalarını uygun Türkçe ApiHatasi nesnelerine çevirir', () => {
    expect(authHatasiniCevir({ message: 'Invalid login credentials', status: 400 })).toMatchObject({
      durum: 401,
      message: 'E-posta veya şifre hatalı',
    });

    expect(authHatasiniCevir({ message: 'User already registered', status: 422 })).toMatchObject({
      durum: 409,
      message: 'Bu e-posta zaten kayıtlı',
    });

    expect(authHatasiniCevir({ message: 'Database error saving new user', status: 500 })).toMatchObject({
      durum: 409,
      message: 'Bu kullanıcı adı zaten alınmış',
    });

    expect(authHatasiniCevir(new TypeError('Network request failed'))).toMatchObject({
      durum: 0,
      message: 'Sunucuya ulaşılamadı',
    });

    expect(authHatasiniCevir({ message: 'Email not confirmed', status: 400 })).toMatchObject({
      durum: EPOSTA_DOGRULANMADI,
      message: 'E-posta adresin henüz doğrulanmadı',
    });
  });

  test('kayitOl gerçek e-postayla signUp çağırır, oturum dönmezse kod adımı için null verir', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: { session: null, user: { id: 'u-1', email: 'cagil@ornek.com', identities: [{}], user_metadata: {} } },
      error: null,
    });

    await expect(kayitOl(' Çağıl ', ' Cagil@Ornek.com ', 'sifre123')).resolves.toBeNull();
    expect(mockAuth.signUp).toHaveBeenCalledWith({
      email: 'cagil@ornek.com',
      password: 'sifre123',
      options: { data: { kullanici_adi: 'Çağıl' } },
    });
  });

  test('kayitOl Confirm email kapalıysa doğrudan oturum döndürür', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: {
        session: { access_token: 'tok-kayit' },
        user: { id: 'u-1', email: 'cagil@ornek.com', identities: [{}], user_metadata: { kullanici_adi: 'Çağıl' } },
      },
      error: null,
    });
    await expect(kayitOl('Çağıl', 'cagil@ornek.com', 'sifre123')).resolves.toEqual({
      token: 'tok-kayit',
      kullanici: { id: 'u-1', kullaniciAdi: 'Çağıl' },
    });
  });

  test('kayitOl kayıtlı e-postayı boş identities listesinden anlar', async () => {
    mockAuth.signUp.mockResolvedValue({
      data: { session: null, user: { id: 'x', email: 'ali@ornek.com', identities: [], user_metadata: {} } },
      error: null,
    });
    await expect(kayitOl('ali', 'ali@ornek.com', 'sifre123')).rejects.toMatchObject({
      durum: 409,
      message: 'Bu e-posta zaten kayıtlı',
    });
  });

  test('epostaKoduDogrula doğru kodda oturum açar, hatalı kodu çevirir', async () => {
    mockAuth.verifyOtp.mockResolvedValueOnce({
      data: {
        session: { access_token: 'tok-kod' },
        user: { id: 'u-1', email: 'ali@ornek.com', user_metadata: { kullanici_adi: 'ali' } },
      },
      error: null,
    });
    await expect(epostaKoduDogrula('Ali@ornek.com', ' 123456 ')).resolves.toEqual({
      token: 'tok-kod',
      kullanici: { id: 'u-1', kullaniciAdi: 'ali' },
    });
    expect(mockAuth.verifyOtp).toHaveBeenCalledWith({ email: 'ali@ornek.com', token: '123456', type: 'email' });

    mockAuth.verifyOtp.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { code: 'otp_expired', message: 'Token has expired or is invalid', status: 403 },
    });
    await expect(epostaKoduDogrula('ali@ornek.com', '000000')).rejects.toMatchObject({
      durum: 400,
      message: 'Kod hatalı veya süresi dolmuş',
    });
  });

  test('dogrulamaKoduGonder resend çağırır ve gönderim sınırını çevirir', async () => {
    mockAuth.resend.mockResolvedValueOnce({ data: {}, error: null });
    await expect(dogrulamaKoduGonder('Ali@ornek.com')).resolves.toBeUndefined();
    expect(mockAuth.resend).toHaveBeenCalledWith({ type: 'signup', email: 'ali@ornek.com' });

    mockAuth.resend.mockResolvedValueOnce({
      data: {},
      error: { code: 'over_email_send_rate_limit', message: 'For security purposes…', status: 429 },
    });
    await expect(dogrulamaKoduGonder('ali@ornek.com')).rejects.toMatchObject({ durum: 429 });
  });

  test('girisYap e-postayı olduğu gibi kullanır, doğrulanmamış hesabı ayırt eder', async () => {
    mockAuth.signInWithPassword.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { code: 'email_not_confirmed', message: 'Email not confirmed', status: 400 },
    });
    await expect(girisYap(' Ali@Ornek.com ', 'sifre123')).rejects.toMatchObject({ durum: EPOSTA_DOGRULANMADI });
    expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({ email: 'ali@ornek.com', password: 'sifre123' });
  });

  test('girisYap eski hesabı kullanıcı adıyla açar ve 401 hatasını çevirir', async () => {
    mockAuth.signInWithPassword.mockResolvedValueOnce({
      data: {
        session: { access_token: 'tok-giris' },
        user: { id: 'u-2', email: 'ali@saha.app', user_metadata: { kullanici_adi: 'ali' } },
      },
      error: null,
    });

    const yanit = await girisYap('Ali', 'sifre123');
    expect(mockAuth.signInWithPassword).toHaveBeenCalledWith({
      email: 'ali@saha.app',
      password: 'sifre123',
    });
    expect(yanit).toEqual({
      token: 'tok-giris',
      kullanici: { id: 'u-2', kullaniciAdi: 'ali' },
    });

    mockAuth.signInWithPassword.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { message: 'Invalid login credentials', status: 400 },
    });

    await expect(girisYap('Ali', 'yanlis')).rejects.toMatchObject({
      name: 'ApiHatasi',
      durum: 401,
      message: 'E-posta veya şifre hatalı',
    });
  });

  test('ben ve cikisYap Supabase auth yöntemlerini çağırır', async () => {
    mockAuth.getUser.mockResolvedValue({
      data: { user: { id: 'u-1', email: 'ali@saha.app', user_metadata: { kullanici_adi: 'ali' } } },
      error: null,
    });
    expect(await ben()).toEqual({ kullanici: { id: 'u-1', kullaniciAdi: 'ali' } });

    mockAuth.signOut.mockResolvedValue({ error: null });
    await expect(cikisYap()).resolves.toBeUndefined();
    expect(mockAuth.signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});

describe('kariyerApi', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('sorgu başlatılırken oluşan ağ hatasını ve sunucunun oturum hatasını çevirir', async () => {
    mockFrom.mockImplementationOnce(() => { throw new TypeError('Fetch failed'); });
    await expect(kariyerleriGetir()).rejects.toMatchObject({ durum: 0 });
    mockFrom.mockReturnValueOnce({
      select: () => ({ order: async () => ({ error: { code: 'PGRST301' } }) }),
    });
    await expect(kariyerleriGetir()).rejects.toMatchObject({ durum: 401 });
  });

  test('kariyerleriGetir tümünü ve favori filtresini doğru sorgu zinciriyle çeker', async () => {
    const orderMock = jest.fn().mockResolvedValue({ data: [ornekSatir], error: null });
    const selectMock = jest.fn(() => ({ order: orderMock }));
    mockFrom.mockReturnValueOnce({ select: selectMock });

    const tumu = await kariyerleriGetir();
    expect(mockFrom).toHaveBeenCalledWith('kariyerler');
    expect(selectMock).toHaveBeenCalledWith('*');
    expect(orderMock).toHaveBeenCalledWith('olusturma', { ascending: false });
    expect(tumu).toHaveLength(1);
    expect(tumu[0].oyuncuAdi).toBe('Arda');

    const eqFavMock = jest.fn().mockResolvedValue({ data: [{ ...ornekSatir, favori: true }], error: null });
    const orderFavMock = jest.fn(() => ({ eq: eqFavMock }));
    mockFrom.mockReturnValueOnce({ select: jest.fn(() => ({ order: orderFavMock })) });

    const favoriler = await kariyerleriGetir({ favori: true });
    expect(eqFavMock).toHaveBeenCalledWith('favori', true);
    expect(favoriler[0].favori).toBe(true);
  });

  test('kariyerGetir satır varsa döner, yoksa 404 ApiHatasi fırlatır', async () => {
    const maybeSingleMock = jest
      .fn()
      .mockResolvedValueOnce({ data: ornekSatir, error: null })
      .mockResolvedValueOnce({ data: null, error: null });
    const eqMock = jest.fn(() => ({ maybeSingle: maybeSingleMock }));
    mockFrom.mockReturnValue({ select: jest.fn(() => ({ eq: eqMock })) });

    const bulunan = await kariyerGetir('k-1');
    expect(eqMock).toHaveBeenCalledWith('id', 'k-1');
    expect(bulunan.id).toBe('k-1');

    await expect(kariyerGetir('yok')).rejects.toMatchObject({
      name: 'ApiHatasi',
      durum: 404,
    });
  });

  test('kariyerOlustur doğrulama fonksiyonuna hamleleri gönderir', async () => {
    const body = { oyuncuAdi: 'Arda', tohum: 1, gunluk: false, dil: 'tr' as const, hamleler: [] };
    mockSupabase.functions.invoke.mockResolvedValue({ data: {}, error: null });
    await kariyerOlustur(body);
    expect(mockSupabase.functions.invoke).toHaveBeenCalledWith('kariyer-kaydet', { body });
    expect(mockFrom).not.toHaveBeenCalled();
  });

  test('kariyerGuncelle kısmi güncelleme yapar ve bulunamayınca 404 fırlatır', async () => {
    const maybeSingleMock = jest
      .fn()
      .mockResolvedValueOnce({ data: { ...ornekSatir, favori: true }, error: null })
      .mockResolvedValueOnce({ data: null, error: null });
    const selectMock = jest.fn(() => ({ maybeSingle: maybeSingleMock }));
    const eqMock = jest.fn(() => ({ select: selectMock }));
    const updateMock = jest.fn(() => ({ eq: eqMock }));
    mockFrom.mockReturnValue({ update: updateMock });

    const guncel = await kariyerGuncelle('k-1', { favori: true });
    expect(updateMock).toHaveBeenCalledWith({ favori: true });
    expect(eqMock).toHaveBeenCalledWith('id', 'k-1');
    expect(guncel.favori).toBe(true);

    await expect(kariyerGuncelle('yok', { favori: false })).rejects.toBeInstanceOf(ApiHatasi);
  });

  test('kariyerSil silinen satır yoksa 404 fırlatır', async () => {
    const selectMock = jest
      .fn()
      .mockResolvedValueOnce({ data: [{ id: 'k-1' }], error: null })
      .mockResolvedValueOnce({ data: [], error: null });
    const eqMock = jest.fn(() => ({ select: selectMock }));
    const deleteMock = jest.fn(() => ({ eq: eqMock }));
    mockFrom.mockReturnValue({ delete: deleteMock });

    await expect(kariyerSil('k-1')).resolves.toBeUndefined();
    await expect(kariyerSil('yok')).rejects.toMatchObject({
      name: 'ApiHatasi',
      durum: 404,
    });
  });

  test('liderlikGetir rpc("liderlik") çağırır ve satırları eşler', async () => {
    mockRpc.mockResolvedValueOnce({
      data: [
        {
          kullanici_adi: 'batuhan',
          oyuncu_adi: 'Arda',
          yas: 35,
          kart_sayisi: 48,
          son_baslik: 'Efsane',
        },
      ],
      error: null,
    });

    const liste = await liderlikGetir();
    expect(mockRpc).toHaveBeenCalledWith('liderlik');
    expect(liste).toEqual([
      {
        kullaniciAdi: 'batuhan',
        oyuncuAdi: 'Arda',
        yas: 35,
        kartSayisi: 48,
        sonBaslik: 'Efsane',
      },
    ]);
  });
});
