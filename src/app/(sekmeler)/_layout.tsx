/** Alt sekmeler: menü, kariyerler, başarımlar, profil. Koyu tema, amber aktif renk. */
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';

import { useMetin } from '@/baglam/AyarBaglami';
import { Ikon, type IkonAdi } from '@/bilesenler/ortak';
import { Renk } from '@/tema';

// Verilen ikon adı için sekme çubuğuna uygun ikon bileşeni üretir.
function sekmeIkonu(ad: IkonAdi) {
  return function SekmeIkonu({ color }: { color: ColorValue }) {
    return <Ikon ad={ad} boyut={20} renk={color} />;
  };
}

/** Alt sekme düzeni. */
export default function SekmeDuzen() {
  const m = useMetin();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: Renk.zemin },
        tabBarActiveTintColor: Renk.vurgu,
        tabBarInactiveTintColor: Renk.metinSolgun,
        tabBarStyle: { backgroundColor: Renk.yuzey, borderTopColor: Renk.cizgi, borderTopWidth: 2 },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '800', letterSpacing: 1 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: m.sekmeMenu, tabBarIcon: sekmeIkonu('menu') }} />
      <Tabs.Screen name="kariyerler" options={{ title: m.sekmeKariyerler, tabBarIcon: sekmeIkonu('kariyerler') }} />
      <Tabs.Screen name="basarimlar" options={{ title: m.sekmeBasarimlar, tabBarIcon: sekmeIkonu('basarimlar') }} />
      <Tabs.Screen name="profil" options={{ title: m.sekmeProfil, tabBarIcon: sekmeIkonu('profil') }} />
    </Tabs>
  );
}
