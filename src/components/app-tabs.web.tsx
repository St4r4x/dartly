import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet } from 'react-native';

import { Fonts, Spacing } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

import { Text } from './ui';

/** Version simplifiée pour l'aperçu web : la barre native n'existe que sur iOS et Android. */
export default function AppTabs() {
  const theme = useTheme();
  const { screens } = useTexts();
  return (
    <Tabs style={styles.tabs}>
      <TabSlot style={styles.slot} />
      <TabList style={[styles.list, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton>{screens.today}</TabButton>
        </TabTrigger>
        <TabTrigger name="training" href="/training" asChild>
          <TabButton>{screens.play}</TabButton>
        </TabTrigger>
        <TabTrigger name="throw" href="/throw" asChild>
          <TabButton>{screens.throw}</TabButton>
        </TabTrigger>
        <TabTrigger name="progress" href="/progress" asChild>
          <TabButton>{screens.progress}</TabButton>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, isFocused, ref: _ref, ...props }: TabTriggerSlotProps) {
  return (
    <Pressable {...props} style={styles.button}>
      <Text variant="caption" color={isFocused ? 'accent' : 'textSecondary'} style={isFocused && styles.focused}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { height: '100%' },
  slot: { flex: 1 },
  list: { borderTopWidth: 1, justifyContent: 'space-around' },
  button: { flex: 1, alignItems: 'center', paddingVertical: Spacing.lg },
  focused: { fontFamily: Fonts.strong },
});
