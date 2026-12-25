import { TabList, Tabs, TabSlot, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fonts, Spacing } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

import { TabIcon, type TabName } from './tab-icon';
import { Text } from './ui';

/** Même barre que sur téléphone : les onglets natifs n'existent pas dans un navigateur. */
export default function AppTabs() {
  const theme = useTheme();
  const { bottom, left, right } = useSafeAreaInsets();
  const { screens } = useTexts();
  const list = {
    backgroundColor: theme.surface,
    borderColor: theme.border,
    paddingBottom: bottom,
    paddingLeft: left,
    paddingRight: right,
  };
  return (
    <Tabs style={styles.tabs}>
      <TabSlot style={styles.slot} />
      <TabList asChild>
        {/* `asChild` transmet le style au navigateur sans l'aplatir. */}
        <View style={StyleSheet.flatten([styles.list, list])}>
          <TabTrigger name="index" href="/" asChild>
            <TabButton icon="index">{screens.today}</TabButton>
          </TabTrigger>
          <TabTrigger name="training" href="/training" asChild>
            <TabButton icon="training">{screens.play}</TabButton>
          </TabTrigger>
          <TabTrigger name="throw" href="/throw" asChild>
            <TabButton icon="throw">{screens.throw}</TabButton>
          </TabTrigger>
          <TabTrigger name="progress" href="/progress" asChild>
            <TabButton icon="progress">{screens.progress}</TabButton>
          </TabTrigger>
        </View>
      </TabList>
    </Tabs>
  );
}

function TabButton({ children, icon, isFocused, ref: _ref, ...props }: TabTriggerSlotProps & { icon: TabName }) {
  const theme = useTheme();
  return (
    <Pressable {...props} style={styles.button}>
      <TabIcon name={icon} color={isFocused ? theme.accent : theme.textSecondary} />
      <Text variant="caption" color={isFocused ? 'accent' : 'textSecondary'} style={styles.label}>
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { height: '100%' },
  slot: { flex: 1 },
  list: { flexDirection: 'row', borderTopWidth: 1 },
  button: { flex: 1, alignItems: 'center', gap: 2, paddingVertical: Spacing.sm },
  label: { fontFamily: Fonts.strong, fontSize: 12, lineHeight: 16 },
});
