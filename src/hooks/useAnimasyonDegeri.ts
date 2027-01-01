// Bileşen ömrü boyunca aynı kalan bir Animated.Value veren hook.
import { useState } from 'react';
import { Animated } from 'react-native';

// react-native-web, useAnimatedValue sunmuyor.
export function useAnimasyonDegeri(baslangic = 0) {
  const [deger] = useState(() => new Animated.Value(baslangic));
  return deger;
}
