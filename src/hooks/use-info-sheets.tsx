import { useRouter } from 'expo-router';

import { drillZone, MiniBoard } from '@/components/board/mini-board';
import { describeSession, sessionStats } from '@/components/describe-session';
import { CricketIcon, PlanIcon, ScoreIcon } from '@/components/plan-icon';
import { type SheetAction, useSheet } from '@/components/sheet';
import { drillAim, drillRecord } from '@/domain/coaching/aims';
import { itemTitle, type PlanItem } from '@/domain/coaching/plan';
import { DARTS_PER_TARGET, type Drill, getDrill } from '@/domain/darts/drills';
import { drillHistory, soloRecord } from '@/domain/darts/records';
import { matchRecord, type Metric, type Session } from '@/domain/darts/sessions';
import { useTexts } from '@/hooks/use-language';

/** Fiches ouvertes par un appui long. `sessions` doit être trié du plus récent au plus ancien. */
export function useInfoSheets(sessions: readonly Session[]) {
  const t = useTexts();
  const router = useRouter();
  const show = useSheet();
  const texts = t.gestures;

  /** Consignes, barre à viser et résultats d'un exercice. */
  const aboutDrill = (drill: Drill) => {
    const { runs, last } = drillHistory(drill, sessions);
    const record = drillRecord(drill, sessions);
    const aim = drillAim(drill, sessions);
    const result = (value: number) =>
      drill.scoring === 'bobs27' ? t.session.shortPoints(value) : `${value}/${drill.targets.length * DARTS_PER_TARGET}`;
    return {
      icon: <MiniBoard zone={drillZone(drill)} />,
      title: t.drills[drill.id].name,
      subtitle: `${t.plan.step(drill.skill, drill.step)}, ${t.minutes(drill.minutes)}`,
      text: [
        t.drills[drill.id].howTo,
        aim !== null && t.run.aim(aim, drill.targets.length * DARTS_PER_TARGET),
        runs === 0 && texts.neverPlayed,
      ]
        .filter(Boolean)
        .join(' '),
      stats:
        last && record !== null
          ? [
              { label: texts.record, value: result(record) },
              { label: texts.last, value: result(last.points ?? last.hits) },
              { label: texts.runs, value: String(runs) },
            ]
          : [],
    };
  };

  /** Règle et bilan des parties en solo. */
  const aboutSolo = (start: number) => {
    const record = soloRecord(start, sessions);
    return {
      icon: <ScoreIcon score={start} />,
      title: String(start),
      text: [t.play.aloneText, !record && texts.noGames].filter(Boolean).join(' '),
      stats: record
        ? [
            { label: texts.bestAverage, value: t.decimal(record.bestAverage) },
            { label: texts.fewestDarts, value: String(record.fewestDarts) },
            { label: texts.games, value: String(record.games) },
          ]
        : [],
    };
  };

  return {
    drill: (drill: Drill) =>
      show({
        ...aboutDrill(drill),
        actions: [
          {
            kind: 'main',
            icon: 'play',
            label: texts.play,
            onPress: () => router.push({ pathname: '/drill/[id]', params: { id: drill.id } }),
          },
        ],
      }),

    solo: (start: number) =>
      show({
        ...aboutSolo(start),
        actions: [
          {
            kind: 'main',
            icon: 'play',
            label: texts.play,
            onPress: () => router.push({ pathname: '/x01', params: { start } }),
          },
        ],
      }),

    match: (game: 'cricket' | 'x01') => {
      const { played, won } = matchRecord(sessions, game);
      show({
        icon: game === 'cricket' ? <CricketIcon /> : <ScoreIcon score="X01" />,
        title: game === 'cricket' ? 'Cricket' : 'X01',
        subtitle: game === 'cricket' ? t.play.cricketText : t.play.x01Text,
        text: [texts.rules[game], played === 0 && texts.noGames].filter(Boolean).join(' '),
        stats:
          played === 0
            ? []
            : [
                { label: t.progress.played(played), value: String(played) },
                { label: t.progress.won(won), value: String(won) },
                { label: t.progress.winRate, value: t.percent(won / played) },
              ],
        actions: [
          {
            kind: 'main',
            icon: 'play',
            label: texts.newGame,
            onPress: () => router.push({ pathname: '/match', params: { game } }),
          },
        ],
      });
    },

    /** Élément du programme. `actions` : ce que l'écran permet en plus, comme le passer. */
    planItem: (item: PlanItem, start: (() => void) | null, actions: SheetAction[]) => {
      const drill = item.kind === 'drill' ? getDrill(item.drillId!) : undefined;
      const played = sessions.find((s) => s.planItemId === item.id);
      const about = drill
        ? aboutDrill(drill)
        : item.kind === 'x01'
          ? { ...aboutSolo(501), title: itemTitle(item, t) }
          : { icon: <PlanIcon item={item} />, title: itemTitle(item, t), text: texts.film };
      show({
        ...about,
        actions: [
          ...(start ? [{ kind: 'main', icon: 'play', label: texts.play, onPress: start } as const] : []),
          ...(played
            ? [
                {
                  icon: 'detail',
                  label: texts.result,
                  onPress: () => router.push({ pathname: '/session/[id]', params: { id: played.id } }),
                } as const,
              ]
            : []),
          ...actions,
        ],
      });
    },

    session: (session: Session, onDelete: () => void) => {
      const { icon, title, subtitle } = describeSession(session, t);
      const replay = () => {
        if (session.kind === 'drill') router.push({ pathname: '/drill/[id]', params: { id: session.drillId } });
        else if (session.match) router.push({ pathname: '/match', params: { game: session.kind } });
        else if (session.kind === 'x01') router.push({ pathname: '/x01', params: { start: session.start } });
      };
      show({
        icon,
        title,
        subtitle,
        stats: sessionStats(session, t),
        actions: [
          {
            kind: 'main',
            icon: 'detail',
            label: texts.open,
            onPress: () => router.push({ pathname: '/session/[id]', params: { id: session.id } }),
          },
          { icon: 'play', label: texts.playAgain, onPress: replay },
          { kind: 'danger', icon: 'delete', label: texts.delete, onPress: onDelete },
        ],
      });
    },

    /** Ce que mesure un chiffre de « Ton niveau en ce moment ». */
    metric: (metric: Metric, value: string) =>
      show({
        title: metric === 'average' ? t.averageLabel : t.skills[metric],
        subtitle: value,
        text: t.goal.help[metric],
        actions: [{ icon: 'chart', label: texts.seeProgress, onPress: () => router.navigate('/progress') }],
      }),
  };
}
