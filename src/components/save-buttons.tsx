import { useRouter } from 'expo-router';

import { itemHref } from '@/components/plan-rows';
import { Button, Text } from '@/components/ui';
import type { PlanItem } from '@/domain/coaching/plan';

type Props = {
  title: string;
  /** Élément suivant de la séance, null en dehors du programme ou à la fin. */
  next: PlanItem | null;
  saving: boolean;
  /** Enregistre, puis lance `onSaved`, ou revient en arrière. */
  onSave: (onSaved?: () => void) => void;
};

/** Boutons d'un écran de fin. Au programme, le principal enchaîne sur l'élément suivant. */
export function SaveButtons({ title, next, saving, onSave }: Props) {
  const router = useRouter();
  if (!next) return <Button title={title} disabled={saving} onPress={() => onSave()} />;
  return (
    <>
      <Button
        title="Enregistrer et continuer"
        disabled={saving}
        onPress={() => onSave(() => router.replace(itemHref(next)))}
      />
      <Text color="textSecondary">
        Ensuite : {next.title}, {next.minutes} min.
      </Text>
      <Button kind="secondary" title="Enregistrer et m’arrêter là" disabled={saving} onPress={() => onSave()} />
    </>
  );
}
