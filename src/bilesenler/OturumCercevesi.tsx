/** Giriş, kayıt ve kod ekranlarının ortak çerçevesi: arka plan, klavye uyumu, logo ve kaydırma. */
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useMetin } from '@/baglam/AyarBaglami';
import { Zemin, ZeminGorseli } from '@/bilesenler/ortak';
import { Bosluk, Renk, Yazi } from '@/tema';

/** `dar`, çok alanlı kayıt formuna yer açmak için logoyu küçültür. */
export function OturumCercevesi({ dar = false, children }: { dar?: boolean; children: ReactNode }) {
  const m = useMetin();
  return (
    <View style={stiller.kok}>
      <Zemin gorsel={ZeminGorseli.altyapi} karartma={0.7} />
      <SafeAreaView style={stiller.guvenli}>
        <KeyboardAvoidingView style={stiller.guvenli} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={stiller.icerik} keyboardShouldPersistTaps="handled">
            <Text style={[stiller.logo, { fontSize: dar ? 48 : 56 }]} accessibilityRole="header">{m.uygulamaAdi}</Text>
            <Text style={[stiller.altBaslik, { marginBottom: dar ? Bosluk.s : Bosluk.l }]}>{m.altBaslik}</Text>
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const stiller = StyleSheet.create({
  kok: { flex: 1, backgroundColor: Renk.zemin },
  guvenli: { flex: 1 },
  icerik: { flexGrow: 1, justifyContent: 'center', padding: Bosluk.xl, gap: Bosluk.l },
  logo: { ...Yazi.baslik, letterSpacing: 12, color: Renk.vurgu, textAlign: 'center' },
  altBaslik: { ...Yazi.govde, color: Renk.metinSolgun, textAlign: 'center' },
});
