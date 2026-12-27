import { type Href, useRouter } from 'expo-router';

import { PlanIcon } from '@/components/plan-icon';
import { Row } from '@/components/ui';
import { itemAim } from '@/domain/coaching/aims';
import { itemTitle, type PlanItem } from '@/domain/coaching/plan';
import type { Session } from '@/domain/darts/sessions';
import type { Texts } from '@/domain/i18n';
import { useInfoSheets } from '@/hooks/use-info-sheets';
import { useTexts } from '@/hooks/use-language';

type Props = {
  items: PlanItem[];
  sessions: Session[];
  done: ReadonlySet<string>;
  /** Passe l'élément, ou le remet au programme. */
  onSkip: (item: PlanItem, skipped: boolean) => void;
};

/** Éléments d'une séance. Ceux qui ne sont pas faits s'ouvrent, même après avoir été passés. Les autres montrent leur fiche. */
export function PlanRows({ items, sessions, done, onSkip }: Props) {
  const t = useTexts();
  const router = useRouter();
  const sheets = useInfoSheets(sessions);
  return items.map((item) => {
    const isDone = done.has(item.id);
    const skip = {
      label: item.skipped ? t.gestures.putBack : t.gestures.skip,
      icon: item.skipped ? 'putBack' : 'skip',
      onPress: () => onSkip(item, !item.skipped),
    } as const;
    const about = () =>
      sheets.planItem(item, isDone ? null : () => router.push(itemHref(item)), isDone ? [] : [skip]);
    return (
      <Row
        key={item.id}
        icon={<PlanIcon item={item} />}
        title={itemTitle(item, t)}
        subtitle={item.skipped && !isDone ? t.plan.skipped : describeAim(item, sessions, t)}
        value={t.minutes(item.minutes)}
        done={isDone}
        {...(isDone ? { onPress: about } : { href: itemHref(item) })}
        onLongPress={about}
        swipe={isDone ? undefined : { ...skip, tone: 'green' }}
      />
    );
  });
}

/** « Objectif : 7 sur 30 », puis « 8 sur 30, objectif 7 » une fois l'élément fait. */
function describeAim(item: PlanItem, sessions: Session[], t: Texts): string | undefined {
  const aim = itemAim(item, sessions);
  if (!aim) return undefined;
  const isHits = aim.unit === 'hits';
  if (aim.result !== null) {
    const result = isHits ? t.outOf(aim.result, aim.darts) : t.average(t.decimal(aim.result));
    return aim.aim === null ? result : t.plan.resultAndAim(result, aim.aim);
  }
  if (aim.aim === null) return t.plan.firstMeasure;
  return t.plan.aim(isHits ? t.outOf(aim.aim, aim.darts) : t.average(String(aim.aim)));
}

export function itemHref(item: PlanItem): Href {
  const planItemId = item.id;
  if (item.kind === 'drill') {
    return { pathname: '/drill/[id]', params: { id: item.drillId!, planItemId } };
  }
  if (item.kind === 'x01') return { pathname: '/x01', params: { start: '501', planItemId } };
  return { pathname: '/throw', params: { planItemId } };
}
