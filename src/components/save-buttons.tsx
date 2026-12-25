import { useRouter } from 'expo-router';

import { itemHref } from '@/components/plan-rows';
import { Button, Text } from '@/components/ui';
import { itemTitle, type PlanItem } from '@/domain/coaching/plan';
import { useTexts } from '@/hooks/use-language';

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
  const t = useTexts();
  const router = useRouter();
  if (!next) return <Button title={title} disabled={saving} onPress={() => onSave()} />;
  return (
    <>
      <Button
        title={t.save.andContinue}
        disabled={saving}
        onPress={() => onSave(() => router.replace(itemHref(next)))}
      />
      <Text color="textSecondary">{t.save.next(itemTitle(next, t), next.minutes)}</Text>
      <Button kind="secondary" title={t.save.andStop} disabled={saving} onPress={() => onSave()} />
    </>
  );
}
