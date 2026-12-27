import { type Href, useRouter } from 'expo-router';
import type { ReactNode } from 'react';

import { drillZone, MiniBoard } from '@/components/board/mini-board';
import { ScoreIcon } from '@/components/plan-icon';
import { useSheet } from '@/components/sheet';
import { Card, Row, Text } from '@/components/ui';
import { getDrill } from '@/domain/darts/drills';
import { describeSoloRun, type SoloRun, type SoloRunInfo } from '@/domain/darts/solo-run';
import { useTexts } from '@/hooks/use-language';

/** Parties en solo et exercices laissés en plan. */
export function SoloRunsCard({ runs, onAbandon }: { runs: SoloRun[]; onAbandon: (run: SoloRun) => Promise<void> }) {
  const t = useTexts();
  const router = useRouter();
  const showSheet = useSheet();
  const rows = runs.flatMap((run) => {
    const info = describeSoloRun(run, t);
    return info ? [{ run, info }] : [];
  });
  if (rows.length === 0) return null;

  return (
    <Card tone="black">
      <Text variant="heading">{t.play.toResume}</Text>
      {rows.map(({ run, info }) => {
        const href: Href =
          info.game.kind === 'x01'
            ? { pathname: '/x01', params: { start: info.game.start } }
            : { pathname: '/drill/[id]', params: { id: info.game.drillId } };
        const row = {
          icon: icon(info),
          title: info.title,
          subtitle: info.finished ? t.play.toSave : `${info.value} ${info.caption}`,
        };
        const abandon = () => onAbandon(run);
        return (
          <Row
            key={run.id}
            {...row}
            href={href}
            onLongPress={() =>
              showSheet({
                ...row,
                actions: [
                  { kind: 'main', icon: 'play', label: t.resume, onPress: () => router.push(href) },
                  { kind: 'danger', icon: 'abandon', label: t.gestures.abandon, onPress: abandon },
                ],
              })
            }
            swipe={{ label: t.gestures.abandon, icon: 'abandon', tone: 'red', removes: true, onPress: abandon }}
          />
        );
      })}
    </Card>
  );
}

function icon({ game }: SoloRunInfo): ReactNode {
  if (game.kind === 'x01') return <ScoreIcon score={game.start} />;
  return <MiniBoard zone={drillZone(getDrill(game.drillId)!)} />;
}
