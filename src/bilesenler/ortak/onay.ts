/** Platforma göre onay penceresi: mobilde Alert, web'de window.confirm (Alert web'de çok düğmeli çalışmaz). */
import { Alert, Platform } from 'react-native';

/** Başlık ve mesajla onay sorar; kullanıcı onaylarsa `onay` çalışır. */
export function onayIste(
  baslik: string,
  mesaj: string,
  onayEtiketi: string,
  vazgecEtiketi: string,
  onay: () => void,
  tehlikeli = true,
): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${baslik}\n${mesaj}`)) onay();
    return;
  }
  Alert.alert(baslik, mesaj, [
    { text: vazgecEtiketi, style: 'cancel' },
    { text: onayEtiketi, style: tehlikeli ? 'destructive' : 'default', onPress: onay },
  ]);
}
