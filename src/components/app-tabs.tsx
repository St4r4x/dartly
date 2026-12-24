import { NativeTabs } from 'expo-router/native-tabs';

import { Fonts } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function AppTabs() {
  const theme = useTheme();
  return (
    <NativeTabs
      backgroundColor={theme.surface}
      indicatorColor={theme.accentSoft}
      tintColor={theme.accent}
      labelVisibilityMode="labeled"
      labelStyle={{ default: { fontFamily: Fonts.strong }, selected: { fontFamily: Fonts.strong, color: theme.accent } }}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Aujourd’hui</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="calendar" md="today" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="training">
        <NativeTabs.Trigger.Label>Jouer</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="target" md="target" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="throw">
        <NativeTabs.Trigger.Label>Lancer</NativeTabs.Trigger.Label>
        {/* Ni iOS ni Android n'ont de fléchette parmi leurs icônes. En `template`, elle prend la couleur de l'onglet. */}
        <NativeTabs.Trigger.Icon src={require('../../assets/images/tab-dart.png')} renderingMode="template" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="progress">
        <NativeTabs.Trigger.Label>Progrès</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="chart.line.uptrend.xyaxis" md="trending_up" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
