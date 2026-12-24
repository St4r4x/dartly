import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { VideoIcon } from '@/components/plan-icon';
import { ThrowLoop } from '@/components/throw-loop';
import { Button, Card, ProgressBar, Row, Screen, Text } from '@/components/ui';
import { Board, Spacing } from '@/constants/theme';
import { plural, shortDate } from '@/domain/format';
import { FAILURE_TEXT } from '@/domain/throw/findings';
import { useQuery } from '@/hooks/use-query';
import {
  analyzeThrowVideo,
  isPoseDetectorAvailable,
  MediaPermissionError,
  pickThrowVideo,
} from '@/services/throw-video';
import { addAnalysis, listAnalyses } from '@/storage/analyses';
import { getProfile } from '@/storage/profile';

type Problem = { title: string; detail: string };

const TIPS = [
  'Pose le téléphone de profil, du côté de ton bras lanceur, à hauteur d’épaule et à 2 mètres.',
  'Utilise le mode ralenti de ton appareil photo (120 ou 240 images par seconde).',
  'Filme trois fléchettes d’affilée, puis raccourcis la vidéo à 15 secondes au plus.',
];

export default function ThrowScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { planItemId } = useLocalSearchParams<{ planItemId?: string }>();
  const { data: analyses } = useQuery(listAnalyses);
  const [progress, setProgress] = useState<number | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);

  const analyze = async (source: 'library' | 'camera') => {
    setProblem(null);
    try {
      const uri = await pickThrowVideo(source);
      if (!uri) return;
      setProgress(0);
      const { profile } = await getProfile(db);
      const result = await analyzeThrowVideo(uri, profile.hand, setProgress);
      if (!result.ok) {
        setProblem(FAILURE_TEXT[result.reason]);
        return;
      }
      const id = await addAnalysis(db, result.analysis, planItemId ?? null);
      // Un élément du programme ne valide qu'une seule analyse.
      router.setParams({ planItemId: undefined });
      router.push({ pathname: '/analysis/[id]', params: { id } });
    } catch (error) {
      console.error('Throw analysis failed', error);
      setProblem(
        error instanceof MediaPermissionError
          ? { title: 'Accès refusé', detail: 'Autorise l’appareil photo et les photos dans les réglages du téléphone.' }
          : { title: 'Vidéo illisible', detail: error instanceof Error ? error.message : String(error) },
      );
    } finally {
      setProgress(null);
    }
  };

  return (
    <Screen
      tone="sisal"
      tabTitle="Lancer"
      hero={
        <>
          <View style={styles.intro}>
            <View style={styles.pitch}>
              <Text variant="title">Regarde ton geste comme un coach</Text>
              <Text color="textSecondary">Coude, épaule, vitesse du bras : filme-toi, l’app mesure.</Text>
            </View>
            <View style={styles.figure}>
              <ThrowLoop height={190} />
            </View>
          </View>
        {progress !== null ? (
          <View style={styles.progress}>
            <Text variant="strong">Analyse en cours : {Math.round(progress * 100)} %</Text>
            <ProgressBar ratio={progress} label="Analyse de la vidéo" />
          </View>
        ) : isPoseDetectorAvailable ? (
          <>
            <Button title="Choisir une vidéo" onPress={() => analyze('library')} />
            <Button kind="secondary" title="Filmer sans ralenti" onPress={() => analyze('camera')} />
          </>
        ) : (
          <Text color="warn">
            L’analyse vidéo n’est pas disponible ici. Elle demande l’app installée sur un téléphone, pas Expo Go ni le
            web.
          </Text>
        )}
        </>
      }>
      {problem && (
        <Card accessibilityRole="alert">
          <Text variant="heading" color="danger">
            {problem.title}
          </Text>
          <Text>{problem.detail}</Text>
        </Card>
      )}

      <Card>
        <Text variant="heading">Bien filmer</Text>
        {TIPS.map((tip, i) => (
          <View key={tip} style={styles.tip}>
            <View style={styles.number}>
              <Text variant="heading" style={styles.digit}>
                {i + 1}
              </Text>
            </View>
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
        <Text variant="caption">La vidéo est analysée sur ton téléphone et n’est jamais envoyée.</Text>
      </Card>

      <Card>
        <Text variant="heading">Mes analyses</Text>
        {analyses?.length === 0 && <Text color="textSecondary">Ta première analyse apparaîtra ici.</Text>}
        {analyses?.map((a) => (
          <Row
            key={a.id}
            icon={<VideoIcon />}
            title={shortDate(a.createdAt)}
            subtitle={plural(a.throwCount, 'lancer')}
            value={a.score === null ? undefined : `Régularité ${a.score}`}
            href={{ pathname: '/analysis/[id]', params: { id: a.id } }}
          />
        ))}
        <Link href={{ pathname: '/analysis/[id]', params: { id: 'demo' } }} asChild>
          <Button kind="plain" title="Voir un exemple" />
        </Link>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  pitch: { flex: 1, gap: Spacing.sm },
  figure: { width: 132 },
  progress: { gap: Spacing.sm },
  tip: { flexDirection: 'row', gap: Spacing.md },
  tipText: { flex: 1 },
  number: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Board.black,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: { color: '#FFFFFF', fontSize: 22, lineHeight: 26 },
});
