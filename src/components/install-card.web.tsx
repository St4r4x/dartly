import { Linking } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { useTexts } from '@/hooks/use-language';
import { isIPhone } from '@/services/browser.web';
import { APK_URL } from '@/services/release';

/** Explique comment installer Dartly, tant que la page est ouverte dans un navigateur de téléphone. */
export function InstallCard() {
  const { install } = useTexts();
  if (matchMedia('(display-mode: standalone)').matches) return null;
  if (isIPhone()) {
    return (
      <Card tone="sisal">
        <Text variant="heading">{install.iphone}</Text>
        <Text>{install.iphoneSteps}</Text>
        <Text variant="strong">{install.iphoneFirst}</Text>
      </Card>
    );
  }
  if (!/Android/.test(navigator.userAgent)) return null;
  return (
    <Card tone="sisal">
      <Text variant="heading">{install.android}</Text>
      <Text>{install.androidText}</Text>
      <Button kind="secondary" title={install.download} onPress={() => Linking.openURL(APK_URL)} />
    </Card>
  );
}
