import { useRouter } from 'expo-router';
import { type SQLiteDatabase, useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { CheckoutPath } from '@/components/checkout-path';
import { DartPad } from '@/components/dart-pad';
import { FallingSegments } from '@/components/effects/falling-segments';
import { haptics } from '@/components/effects/haptics';
import { ResultHero } from '@/components/result-hero';
import { Button, Card, ProgressBar, Row, Screen, Segmented, Text } from '@/components/ui';
import { VisitSlots } from '@/components/visit-slots';
import { Fonts, Spacing, type Tone } from '@/constants/theme';
import { suggestCheckout } from '@/domain/darts/checkout';
import {
  advanceRound,
  correctCheckout,
  type Correction,
  isFound,
  isRetry,
  knownCount,
  pickRound,
  QUIZ_RANGES,
  type Review,
  reviewAfter,
  type Round,
  ROUND_LENGTH,
  startRound,
} from '@/domain/darts/checkout-quiz';
import type { Step } from '@/domain/darts/drills';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import type { Texts } from '@/domain/i18n';
import { useCompact } from '@/hooks/use-compact';
import { useTexts } from '@/hooks/use-language';
import { useQuery } from '@/hooks/use-query';
import { useTapGuard } from '@/hooks/use-tap-guard';
import { getCheckoutStep, listCheckoutReviews, saveCheckoutReview, saveCheckoutStep } from '@/storage/checkouts';

const STEPS = [1, 2, 3] as const;

async function loadQuiz(db: SQLiteDatabase) {
  return { reviews: await listCheckoutReviews(db), step: await getCheckoutStep(db) };
}

export default function CheckoutsScreen() {
  const { data } = useQuery(loadQuiz);
  return data ? <Quiz {...data} /> : <Screen tone="black" />;
}

function Quiz({ reviews: saved, step: savedStep }: { reviews: Review[]; step: Step }) {
  const db = useSQLiteContext();
  const router = useRouter();
  const [reviews, setReviews] = useState(saved);
  const [step, setStep] = useState(savedStep);
  const [round, setRound] = useState<Round | null>(null);

  const start = () => {
    void saveCheckoutStep(db, step);
    setRound(startRound(pickRound(step, reviews, new Date())));
  };

  if (!round) return <Setup step={step} reviews={reviews} onStep={setStep} onStart={start} />;
  if (round.queue.length === 0) {
    return <Result round={round} step={step} reviews={reviews} onAgain={start} onDone={() => router.back()} />;
  }

  const score = round.queue[0];
  const answer = (correction: Correction) => {
    const next = reviewAfter(reviews.find((r) => r.score === score), score, correction.verdict, new Date());
    setReviews((all) => [...all.filter((r) => r.score !== score), next]);
    // Enregistré à chaque réponse : quitter la série ne perd rien.
    void saveCheckoutReview(db, next);
  };
  return (
    <Question
      // Une même sortie peut revenir dans la série : chaque passage repart de zéro.
      key={`${score}-${round.firstTries.length}-${round.queue.length}`}
      round={round}
      onAnswer={answer}
      onNext={(found) => setRound(advanceRound(round, found))}
    />
  );
}

function Setup({
  step,
  reviews,
  onStep,
  onStart,
}: {
  step: Step;
  reviews: Review[];
  onStep: (step: Step) => void;
  onStart: () => void;
}) {
  const t = useTexts();
  const [from, to] = QUIZ_RANGES[step];
  const { known, total } = knownCount(step, reviews);
  return (
    <Screen
      tone="black"
      hero={
        <>
          <View>
            <Text variant="title">{t.checkouts.title}</Text>
            <Text color="textSecondary">{t.checkouts.text}</Text>
          </View>
          <Segmented
            label={t.checkouts.step}
            options={STEPS.map((value) => ({ value, label: t.steps[value] }))}
            value={step}
            onChange={onStep}
          />
          <View style={styles.known}>
            <Text variant="strong">{t.checkouts.range(from, to)}</Text>
            <ProgressBar ratio={known / total} label={t.checkouts.knownLabel} />
            <Text variant="caption">{t.checkouts.known(known, total)}</Text>
          </View>
          <Button title={t.checkouts.start(ROUND_LENGTH)} onPress={onStart} />
        </>
      }>
      <Card>
        <Text variant="heading">{t.checkouts.how}</Text>
        {t.checkouts.howText.map((text) => (
          <Text key={text}>{text}</Text>
        ))}
      </Card>
    </Screen>
  );
}

const MAX_DARTS = 3;

function Question({
  round,
  onAnswer,
  onNext,
}: {
  round: Round;
  onAnswer: (correction: Correction) => void;
  onNext: (found: boolean) => void;
}) {
  const t = useTexts();
  const compact = useCompact();
  const [darts, setDarts] = useState<Dart[]>([]);
  const [correction, setCorrection] = useState<Correction | null>(null);
  const [score] = round.queue;
  const retry = isRetry(round);
  const tapCounts = useTapGuard(correction);

  const submit = () => {
    const result = correctCheckout(score, darts);
    if (isFound(result.verdict)) haptics.success();
    else haptics.fail();
    setCorrection(result);
    onAnswer(result);
  };

  const remaining = (
    <>
      <Text variant="strong" color="textSecondary">
        {retry ? t.checkouts.retry : t.checkouts.position(round.firstTries.length + 1, ROUND_LENGTH)}
      </Text>
      <Text
        allowFontScaling={false}
        accessibilityLabel={t.x01.remaining(score)}
        style={compact ? styles.scoreCompact : styles.score}>
        {score}
      </Text>
    </>
  );

  if (correction) {
    const { title, detail, tone } = explain(correction, t);
    const found = isFound(correction.verdict);
    const same = sameRoute(darts, correction.route);
    return (
      <Screen
        tone={tone}
        hero={
          <>
            <View>{remaining}</View>
            <View accessibilityLiveRegion="polite">
              <Text variant="title">{title}</Text>
              <Text color="textSecondary">{same ? t.checkouts.same : detail}</Text>
            </View>
            <CheckoutPath darts={correction.route} />
          </>
        }>
        {darts.length > 0 && !same && (
          <Card>
            <Row title={t.checkouts.yourAnswer} trailing={<CheckoutPath darts={darts} answer />} />
          </Card>
        )}
        <Button
          title={round.queue.length === 1 && (found || retry) ? t.checkouts.seeResult : t.checkouts.next}
          onPress={() => tapCounts() && onNext(found)}
        />
      </Screen>
    );
  }

  return (
    <Screen
      tone="black"
      hero={
        <>
          <View>{remaining}</View>
          <VisitSlots darts={darts} />
        </>
      }>
      <DartPad
        onDart={(dart) => setDarts((d) => (d.length < MAX_DARTS ? [...d, dart] : d))}
        onUndo={() => setDarts((d) => d.slice(0, -1))}
        onUndoVisit={() => setDarts([])}
        canUndo={darts.length > 0}
        submit={{
          label: darts.length === 0 ? t.checkouts.pass : t.checkouts.submit,
          onPress: submit,
          primary: darts.length > 0,
        }}
      />
    </Screen>
  );
}

const sameRoute = (a: readonly Dart[], b: readonly Dart[]) => a.map(dartLabel).join() === b.map(dartLabel).join();

/** Verdict en clair, suivi du chemin conseillé. */
function explain({ verdict, route, left }: Correction, t: Texts): { title: string; detail: string; tone: Tone } {
  const texts = t.checkouts;
  switch (verdict) {
    case 'best':
      return { title: texts.best[0], detail: texts.best[1], tone: 'green' };
    case 'longer':
      return { title: texts.longer, detail: texts.longerText(route.length), tone: 'green' };
    case 'skipped':
      return { title: texts.skipped[0], detail: texts.skipped[1], tone: 'red' };
    case 'no-double':
      return { title: texts.noDouble[0], detail: texts.noDouble[1], tone: 'red' };
    case 'too-much':
      return { title: texts.tooMuch, detail: left === 1 ? texts.oneLeft : texts.over(-left), tone: 'red' };
    case 'short':
      return { title: texts.short(left), detail: texts.shortText, tone: 'red' };
  }
}

function Result({
  round,
  step,
  reviews,
  onAgain,
  onDone,
}: {
  round: Round;
  step: Step;
  reviews: Review[];
  onAgain: () => void;
  onDone: () => void;
}) {
  const t = useTexts();
  const missed = round.firstTries.filter((answer) => !answer.found);
  const found = round.firstTries.length - missed.length;
  const { known, total } = knownCount(step, reviews);
  return (
    <Screen
      tone="green"
      overlay={missed.length === 0 && <FallingSegments />}
      hero={
        <ResultHero
          value={`${found}/${round.firstTries.length}`}
          title={t.checkouts.firstTry}
          subtitle={t.checkouts.knownOfStep(known, total, step)}
        />
      }>
      {missed.length > 0 && (
        <Card>
          <Text variant="heading">{t.checkouts.toReview}</Text>
          {missed.map(({ score }) => (
            <Row key={score} title={String(score)} trailing={<CheckoutPath darts={suggestCheckout(score, 3)!} />} />
          ))}
        </Card>
      )}
      <Button title={t.checkouts.again} onPress={onAgain} />
      <Button kind="plain" title={t.checkouts.done} onPress={onDone} />
    </Screen>
  );
}

const score = { fontFamily: Fonts.display, fontVariant: ['tabular-nums' as const] };
const styles = StyleSheet.create({
  known: { gap: Spacing.sm },
  score: { ...score, fontSize: 148, lineHeight: 157 },
  scoreCompact: { ...score, fontSize: 104, lineHeight: 110 },
});
