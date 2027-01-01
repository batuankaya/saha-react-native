/// <reference types="jest" />
// Supabase istemci başlatma, ortam değişkeni kontrolü ve AppState oto-yenileme testleri.

import { AppState, Platform } from 'react-native';
import { ApiHatasi } from './apiIstemci';
import { _supabaseSifirla, supabaseAyarliMi, supabaseGetir } from './supabase';

const mockStartAutoRefresh = jest.fn();
const mockStopAutoRefresh = jest.fn();
const mockCreateClient = jest.fn((..._args: unknown[]) => ({
  auth: {
    startAutoRefresh: mockStartAutoRefresh,
    stopAutoRefresh: mockStopAutoRefresh,
  },
}));

jest.mock('@supabase/supabase-js', () => ({
  createClient: (...args: unknown[]) => mockCreateClient(...args),
}));

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: { getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() },
}));

// İstemci kurulumu, eksik ayar hatası ve oturum yenileme davranışı.
describe('supabase istemcisi', () => {
  const orijinalUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const orijinalKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  const orijinalOs = Platform.OS;

  beforeEach(() => {
    _supabaseSifirla();
    mockCreateClient.mockClear();
    mockStartAutoRefresh.mockClear();
    mockStopAutoRefresh.mockClear();
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    Object.defineProperty(Platform, 'OS', { value: 'ios', configurable: true });
  });

  afterAll(() => {
    if (orijinalUrl === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    else process.env.EXPO_PUBLIC_SUPABASE_URL = orijinalUrl;
    if (orijinalKey === undefined) delete process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    else process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = orijinalKey;
    Object.defineProperty(Platform, 'OS', { value: orijinalOs, configurable: true });
  });

  test('ortam değişkenleri eksikse supabaseAyarliMi false döner ve supabaseGetir ApiHatasi fırlatır', () => {
    expect(supabaseAyarliMi()).toBe(false);
    expect(() => supabaseGetir()).toThrow(ApiHatasi);
    try {
      supabaseGetir();
    } catch (e) {
      expect(e).toBeInstanceOf(ApiHatasi);
      expect((e as ApiHatasi).durum).toBe(0);
      expect((e as ApiHatasi).message).toContain('Supabase ayarlı değil');
    }
  });

  test('ortam değişkenleri varken istemciyi tek kez kurar ve AppState dinleyicisi bağlar', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://ornek.supabase.co';
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key-123';

    let appStateCallback: ((durum: string) => void) | null = null;
    const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_tur, cb) => {
      appStateCallback = cb as (durum: string) => void;
      return { remove: jest.fn() };
    });

    expect(supabaseAyarliMi()).toBe(true);
    const a = supabaseGetir();
    const b = supabaseGetir();
    expect(a).toBe(b);
    expect(mockCreateClient).toHaveBeenCalledTimes(1);
    expect(mockCreateClient).toHaveBeenCalledWith(
      'https://ornek.supabase.co',
      'anon-key-123',
      expect.objectContaining({
        auth: expect.objectContaining({
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
        }),
      }),
    );

    expect(appStateCallback).not.toBeNull();
    appStateCallback!('active');
    expect(mockStartAutoRefresh).toHaveBeenCalledTimes(1);
    appStateCallback!('background');
    expect(mockStopAutoRefresh).toHaveBeenCalledTimes(1);

    spy.mockRestore();
  });
});
