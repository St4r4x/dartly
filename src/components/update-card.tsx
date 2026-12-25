import { useCallback, useRef, useState } from 'react';
import { Linking } from 'react-native';

import { Appear } from '@/components/effects/appear';
import { haptics } from '@/components/effects/haptics';
import { Button, Card, ProgressBar, Text } from '@/components/ui';
import type { Release } from '@/domain/release';
import { useOnVisible } from '@/hooks/use-on-visible';
import { DOWNLOAD_PAGE, findRelease, installRelease } from '@/services/release';

const CHECK_EVERY_MS = 60 * 60 * 1000;
const MAX_NOTES = 3;

/** Annonce une version plus récente et l'installe. Rien ne s'affiche si l'app est à jour ou hors ligne. */
export function UpdateCard() {
  const checkedAt = useRef(0);
  const [release, setRelease] = useState<Release | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useOnVisible(
    useCallback(() => {
      if (Date.now() - checkedAt.current < CHECK_EVERY_MS) return;
      checkedAt.current = Date.now();
      void findRelease().then((found) => found && setRelease(found));
    }, []),
  );

  if (!release) return null;

  const install = async () => {
    setProgress(0);
    setFailed(false);
    try {
      await installRelease(release, setProgress);
    } catch {
      haptics.fail();
      setFailed(true);
    } finally {
      setProgress(null);
    }
  };

  return (
    <Appear>
      <Card tone="sisal">
        <Text variant="heading">Version {release.version} disponible</Text>
        {release.notes.slice(0, MAX_NOTES).map((note) => (
          <Text key={note}>{note}</Text>
        ))}
        {failed && <Text variant="strong">Le téléchargement a échoué. Vérifie ta connexion, puis réessaie.</Text>}
        {progress === null ? (
          <Button kind="secondary" title={failed ? 'Réessayer' : 'Installer'} onPress={install} />
        ) : (
          <>
            <ProgressBar ratio={progress} label="Téléchargement" />
            <Text variant="caption">Android te demandera ensuite de confirmer.</Text>
          </>
        )}
        {failed && (
          <Button kind="plain" title="Ouvrir la page de téléchargement" onPress={() => Linking.openURL(DOWNLOAD_PAGE)} />
        )}
      </Card>
    </Appear>
  );
}
