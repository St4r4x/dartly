import { router } from 'expo-router';
import { Pressable, StyleSheet } from 'react-native';
import { Path, Svg } from 'react-native-svg';

import { useTexts } from '@/hooks/use-language';

/** L'image d'Expo Router reste noire dans Safari, et son libellé est toujours en anglais. */
export const backButton = ({ tintColor }: { tintColor?: string }) => <BackButton color={tintColor} />;

function BackButton({ color }: { color?: string }) {
  const { screens } = useTexts();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={screens.back} onPress={() => router.back()} style={styles.button}>
      <Svg width={24} height={24}>
        <Path d="M20 12 H4.5 M11 5 L4 12 L11 19" fill="none" stroke={color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
});
