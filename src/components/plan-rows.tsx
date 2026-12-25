import type { Href } from 'expo-router';

import { PlanIcon } from '@/components/plan-icon';
import { Row } from '@/components/ui';
import { itemAim } from '@/domain/coaching/aims';
import type { PlanItem } from '@/domain/coaching/plan';
import type { Session } from '@/domain/darts/sessions';
import { decimal } from '@/domain/format';

type Props = { items: PlanItem[]; sessions: Session[]; done: ReadonlySet<string> };

/** Éléments d'une séance. Ceux qui ne sont pas faits s'ouvrent, même après avoir été passés. */
export function PlanRows({ items, sessions, done }: Props) {
  return items.map((item) => (
    <Row
      key={item.id}
      icon={<PlanIcon item={item} />}
      title={item.title}
      subtitle={item.skipped && !done.has(item.id) ? 'Passé' : describeAim(item, sessions)}
      value={`${item.minutes} min`}
      done={done.has(item.id)}
      href={done.has(item.id) ? undefined : itemHref(item)}
    />
  ));
}

/** « Objectif : 7 sur 30 », puis « 8 sur 30, objectif 7 » une fois l'élément fait. */
function describeAim(item: PlanItem, sessions: Session[]): string | undefined {
  const aim = itemAim(item, sessions);
  if (!aim) return undefined;
  const isHits = aim.unit === 'hits';
  if (aim.result !== null) {
    const result = isHits ? `${aim.result} sur ${aim.darts}` : `${decimal(aim.result)} de moyenne`;
    return aim.aim === null ? result : `${result}, objectif ${aim.aim}`;
  }
  if (aim.aim === null) return 'Première mesure';
  return `Objectif : ${aim.aim} ${isHits ? `sur ${aim.darts}` : 'de moyenne'}`;
}

export function itemHref(item: PlanItem): Href {
  const planItemId = item.id;
  if (item.kind === 'drill') {
    return { pathname: '/drill/[id]', params: { id: item.drillId!, planItemId } };
  }
  if (item.kind === 'x01') return { pathname: '/x01', params: { start: '501', planItemId } };
  return { pathname: '/throw', params: { planItemId } };
}
