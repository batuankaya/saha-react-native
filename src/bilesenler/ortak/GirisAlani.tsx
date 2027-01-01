/** Etiketli metin girişi; altında (varsa) hata mesajı. */
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { Bosluk, Renk, Yazi } from '@/tema';

/** `TextInput` özelliklerinin tamamı geçer; stil bileşene aittir. */
interface GirisAlaniProps extends Omit<TextInputProps, 'style'> {
  etiket: string;
  hata?: string | null;
}

/** Hata varsa çerçeve kırmızıya döner ve mesaj ekran okuyucuya uyarı olarak bildirilir. */
export function GirisAlani({ etiket, hata, ...girdi }: GirisAlaniProps) {
  return (
    <View style={stiller.kap}>
      <Text style={stiller.etiket}>{etiket}</Text>
      <TextInput
        accessibilityLabel={etiket}
        placeholderTextColor={Renk.metinSolgun}
        autoCapitalize="none"
        autoCorrect={false}
        {...girdi}
        style={[stiller.girdi, !!hata && stiller.hataliGirdi, girdi.multiline && stiller.cokSatir]}
      />
      {hata ? (
        <Text accessibilityRole="alert" style={stiller.hata}>
          {hata}
        </Text>
      ) : null}
    </View>
  );
}

const stiller = StyleSheet.create({
  kap: { marginBottom: Bosluk.m },
  etiket: { ...Yazi.kucuk, fontWeight: '700', letterSpacing: 2, marginBottom: Bosluk.xs },
  girdi: {
    backgroundColor: Renk.zemin,
    borderWidth: 2,
    borderColor: Renk.cizgi,
    borderRadius: 0,
    color: Renk.metin,
    fontSize: 16,
    paddingHorizontal: Bosluk.m,
    paddingVertical: Bosluk.m,
  },
  cokSatir: { minHeight: 88, textAlignVertical: 'top' },
  hataliGirdi: { borderColor: Renk.tehlike },
  hata: { color: Renk.tehlike, fontSize: 13, marginTop: Bosluk.xs },
});
