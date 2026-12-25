import type { ReactNode } from 'react';

import { drillZone, MiniBoard } from '@/components/board/mini-board';
import { ScoreIcon } from '@/components/plan-icon';
import { Card, Row, Text } from '@/components/ui';
import { getDrill } from '@/domain/darts/drills';
import { describeSoloRun, type SoloRun, type SoloRunInfo } from '@/domain/darts/solo-run';
import { useTexts } from '@/hooks/use-language';

/** Parties en solo et exercices laissés en plan. */
export function SoloRunsCard({ runs }: { runs: SoloRun[] }) {
  const t = useTexts();
  const rows = runs.flatMap((run) => {
    const info = describeSoloRun(run, t);
    return info ? [{ id: run.id, info }] : [];
  });
  if (rows.length === 0) return null;

  return (
    <Card tone="black">
      <Text variant="heading">{t.play.toResume}</Text>
      {rows.map(({ id, info }) => (
        <Row
          key={id}
          icon={icon(info)}
          title={info.title}
          subtitle={info.finished ? t.play.toSave : `${info.value} ${info.caption}`}
          href={
            info.game.kind === 'x01'
              ? { pathname: '/x01', params: { start: info.game.start } }
              : { pathname: '/drill/[id]', params: { id: info.game.drillId } }
          }
        />
      ))}
    </Card>
  );
}

function icon({ game }: SoloRunInfo): ReactNode {
  if (game.kind === 'x01') return <ScoreIcon score={game.start} />;
  return <MiniBoard zone={drillZone(getDrill(game.drillId)!)} />;
}
