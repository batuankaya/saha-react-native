// Mobilde Supabase oturumunu şifreli saklayan depo (web için oturumDeposu.ts kullanılır).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AESEncryptionKey, AESSealedData, aesDecryptAsync, aesEncryptAsync } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

// Oturum JSON'u Keychain boyut sınırını aşabilir. Yalnız AES-GCM anahtarını orada tut.
export const oturumDeposu = {
  // Her yazışta yeni anahtar üretip veriyi şifreler; anahtar SecureStore'a, şifreli veri AsyncStorage'a.
  async setItem(ad: string, deger: string) {
    const anahtar = await AESEncryptionKey.generate();
    const sifreli = await aesEncryptAsync(new TextEncoder().encode(deger), anahtar);
    await SecureStore.setItemAsync(ad, await anahtar.encoded('base64'), {
      keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
    });
    await AsyncStorage.setItem(ad, await sifreli.combined('base64'));
  },
  // Şifreli veriyi ve anahtarı okuyup çözer; çözülemezse oturum yok sayılır.
  async getItem(ad: string) {
    const veri = await AsyncStorage.getItem(ad);
    if (!veri) return null;
    const kod = await SecureStore.getItemAsync(ad);
    if (!kod) {
      // Eski düz metin oturumunu yeniden kullanma.
      await AsyncStorage.removeItem(ad);
      return null;
    }
    try {
      const anahtar = await AESEncryptionKey.import(kod, 'base64');
      const acik = await aesDecryptAsync(AESSealedData.fromCombined(veri), anahtar);
      return new TextDecoder().decode(acik);
    } catch {
      return null;
    }
  },
  // Anahtarı ve şifreli veriyi birlikte siler.
  async removeItem(ad: string) {
    await Promise.all([SecureStore.deleteItemAsync(ad), AsyncStorage.removeItem(ad)]);
  },
};
