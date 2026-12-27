import { useToast } from '@/components/toast';
import { useTexts } from '@/hooks/use-language';
import type { Restore } from '@/storage/removal';

/** Retire quelque chose, relit l'écran, et laisse quelques secondes pour changer d'avis. */
export function useRemoval(reload: () => Promise<void>) {
  const { gestures } = useTexts();
  const toast = useToast();
  const failed = (error: unknown) => {
    console.error('Removing or restoring failed', error);
    toast({ message: gestures.failed });
  };
  return async (message: string, remove: () => Promise<Restore>): Promise<void> => {
    try {
      const restore = await remove();
      toast({ message, onUndo: () => void restore().then(reload).catch(failed) });
      await reload();
    } catch (error) {
      failed(error);
    }
  };
}
