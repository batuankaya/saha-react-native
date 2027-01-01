/**
 * Titreşimin TEK kapısı: expo-haptics başka hiçbir yerde çağrılmaz. Ayar kapalıyken
 * sessiz kalır; web'de ve hata durumunda hiçbir şey yapmaz (Flutter titresim.dart ile aynı gerekçe).
 */
import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

// Titreşim ayarının açık olup olmadığı.
let acik = true;

// Verilen güçte tek bir dokunsal geri bildirim üretir.
function vur(stil: Haptics.ImpactFeedbackStyle): void {
  if (!acik || Platform.OS === 'web') return;
  Haptics.impactAsync(stil).catch(() => {
    // Titreşim olmazsa oyun durmaz.
  });
}

/** Hafif, orta ve ağır titreşim ile aç/kapat ayarı. */
export const Titresim = {
  hafif: (): void => vur(Haptics.ImpactFeedbackStyle.Light),
  orta: (): void => vur(Haptics.ImpactFeedbackStyle.Medium),
  agir: (): void => vur(Haptics.ImpactFeedbackStyle.Heavy),
  ayarla: (deger: boolean): void => {
    acik = deger;
  },
  get acik(): boolean {
    return acik;
  },
};
