/** Giriş, kayıt ve e-posta doğrulama ekranlarının yığını (başlıksız, koyu zemin). */
import { Stack } from 'expo-router';

import { Renk } from '@/tema';

export default function AuthDuzen() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Renk.zemin } }} />;
}
