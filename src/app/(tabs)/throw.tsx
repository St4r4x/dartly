import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, Card, Row, Screen, Text } from '@/components/ui';
import { Radius } from '@/constants/theme';
import { plural, shortDate } from '@/domain/format';
import { FAILURE_TEXT } from '@/domain/throw/findings';
import { useQuery } from '@/hooks/use-query';
import { useTheme } from '@/hooks/use-theme';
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
    <Screen tabTitle="Lancer">
      <Card>
        <Text variant="heading">Analyser mon lancer</Text>
        {TIPS.map((tip, i) => (
          <View key={tip} style={styles.tip}>
            <Text variant="strong" color="accent">
              {i + 1}
            </Text>
            <Text style={styles.tipText}>{tip}</Text>
          </View>
        ))}
        {progress !== null ? (
          <ProgressBar value={progress} />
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
        <Text variant="caption">La vidéo est analysée sur ton téléphone et n’est jamais envoyée.</Text>
      </Card>

      {problem && (
        <Card accessibilityRole="alert">
          <Text variant="heading" color="danger">
            {problem.title}
          </Text>
          <Text>{problem.detail}</Text>
        </Card>
      )}

      <Card>
        <Text variant="heading">Mes analyses</Text>
        {analyses?.length === 0 && <Text color="textSecondary">Ta première analyse apparaîtra ici.</Text>}
        {analyses?.map((a) => (
          <Row
            key={a.id}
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

function ProgressBar({ value }: { value: number }) {
  const theme = useTheme();
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}>
      <Text>Analyse en cours : {Math.round(value * 100)} %</Text>
      <View style={[styles.track, { backgroundColor: theme.surfacePressed }]}>
        <View style={[styles.fill, { backgroundColor: theme.accent, width: `${value * 100}%` }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tip: { flexDirection: 'row', gap: 12 },
  tipText: { flex: 1 },
  track: { height: 8, borderRadius: Radius.sm, marginTop: 8, overflow: 'hidden' },
  fill: { height: '100%' },
});
