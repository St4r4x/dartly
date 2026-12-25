import { Link, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { VideoIcon } from '@/components/plan-icon';
import { ThrowLoop } from '@/components/throw-loop';
import { Button, Card, ProgressBar, Row, Screen, Text } from '@/components/ui';
import { Board, Spacing } from '@/constants/theme';
import { useTexts } from '@/hooks/use-language';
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

export default function ThrowScreen() {
  const t = useTexts();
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
        setProblem(t.throw.failures[result.reason]);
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
          ? { title: t.throw.denied, detail: t.throw.deniedText }
          : { title: t.throw.unreadable, detail: error instanceof Error ? error.message : String(error) },
      );
    } finally {
      setProgress(null);
    }
  };

  return (
    <Screen
      tone="sisal"
      tabTitle={t.screens.throw}
      hero={
        <>
          <View style={styles.intro}>
            <View style={styles.pitch}>
              <Text variant="title">{t.throw.title}</Text>
              <Text color="textSecondary">{t.throw.text}</Text>
            </View>
            <View style={styles.figure}>
              <ThrowLoop height={190} />
            </View>
          </View>
        {progress !== null ? (
          <View style={styles.progress}>
            <Text variant="strong">{t.throw.analyzing(progress)}</Text>
            <ProgressBar ratio={progress} label={t.throw.analyzingLabel} />
          </View>
        ) : isPoseDetectorAvailable ? (
          <>
            <Button title={t.throw.pick} onPress={() => analyze('library')} />
            <Button kind="secondary" title={t.throw.film} onPress={() => analyze('camera')} />
          </>
        ) : (
          <Text>{t.throw.unavailable}</Text>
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

      {isPoseDetectorAvailable && (
        <Card>
          <Text variant="heading">{t.throw.tipsTitle}</Text>
          {t.throw.tips.map((tip, i) => (
            <View key={tip} style={styles.tip}>
              <View style={styles.number}>
                <Text variant="heading" style={styles.digit}>
                  {i + 1}
                </Text>
              </View>
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
          <Text variant="caption">{t.throw.privacy}</Text>
        </Card>
      )}

      <Card>
        <Text variant="heading">{t.throw.mine}</Text>
        {analyses?.length === 0 && isPoseDetectorAvailable && <Text color="textSecondary">{t.throw.none}</Text>}
        {analyses?.map((a) => (
          <Row
            key={a.id}
            icon={<VideoIcon />}
            title={t.shortDate(a.createdAt)}
            subtitle={t.throw.throws(a.throwCount)}
            value={a.score === null ? undefined : t.throw.consistency(a.score)}
            href={{ pathname: '/analysis/[id]', params: { id: a.id } }}
          />
        ))}
        <Link href={{ pathname: '/analysis/[id]', params: { id: 'demo' } }} asChild>
          <Button kind="plain" title={t.throw.example} />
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
    backgroundColor: Board.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  digit: { color: '#FFFFFF', fontSize: 22, lineHeight: 26 },
});
