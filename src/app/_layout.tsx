/**
 * Kök düzen: fontlar + ayar + oturum hazır olana kadar splash açık kalır. Oturum yoksa yalnız (auth),
 * varsa sekmeler/oyun/kariyer/ayarlar gösterilir (`Stack.Protected` guard'ı).
 */
import { useEffect } from 'react';
import { Stack, SplashScreen } from 'expo-router';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';

import { AuthSaglayici, useAuth } from '@/baglam/AuthBaglami';
import { AyarSaglayici, useAyarlar, useMetin } from '@/baglam/AyarBaglami';
import { Font, Renk } from '@/tema';

// Hazırlık bitene kadar açılış ekranını açık tut.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Oturum durumuna göre hangi ekranların açılabileceğini belirler. */
function Yonlendirici() {
  const { kullanici, hazir: authHazir } = useAuth();
  const { hazir: ayarHazir } = useAyarlar();
  const m = useMetin();
  const [fontlarHazir, fontHatasi] = useFonts({
    [Font.serif]: require('../../assets/fontlar/CrimsonPro.ttf'),
    [Font.serifItalik]: require('../../assets/fontlar/CrimsonProItalic.ttf'),
  });

  // Font yüklenemese bile uygulama sistem fontuyla açılır.
  const hazir = authHazir && ayarHazir && (fontlarHazir || fontHatasi !== null);
  useEffect(() => {
    if (hazir) SplashScreen.hideAsync().catch(() => undefined);
  }, [hazir]);

  if (!hazir) return null;

  // `key` hesap değişince yığını sıfırlar; önceki kullanıcının ekranları geçmişte kalmaz.
  return (
    <Stack
      key={kullanici?.id ?? 'misafir'}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: Renk.zemin },
        animation: 'fade',
      }}
    >
      <Stack.Protected guard={kullanici !== null}>
        <Stack.Screen name="(sekmeler)" />
        <Stack.Screen name="oyun" options={{ headerShown: false, gestureEnabled: false, animation: 'fade' }} />
        <Stack.Screen
          name="kariyer/[id]"
          options={{
            headerShown: true,
            title: m.detayBaslik,
            headerBackTitle: m.sekmeKariyerler,
            headerStyle: { backgroundColor: Renk.zemin },
            headerTintColor: Renk.vurgu,
            headerTitleStyle: { color: Renk.metin, fontWeight: '800' },
            animation: 'slide_from_right',
          }}
        />
        <Stack.Screen name="ayarlar" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
      </Stack.Protected>
      <Stack.Protected guard={kullanici === null}>
        <Stack.Screen name="(auth)" />
      </Stack.Protected>
    </Stack>
  );
}

/** Uygulamanın kökü: ayar ve oturum sağlayıcıları tüm ekranları sarar. */
export default function KokDuzen() {
  return (
    <AyarSaglayici>
      <AuthSaglayici>
        <StatusBar style="light" />
        <Yonlendirici />
      </AuthSaglayici>
    </AyarSaglayici>
  );
}
