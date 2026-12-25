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
import { type Step, STEP_LABELS } from '@/domain/darts/drills';
import { type Dart, dartLabel } from '@/domain/darts/scoring';
import { plural } from '@/domain/format';
import { useCompact } from '@/hooks/use-compact';
import { useQuery } from '@/hooks/use-query';
import { useTapGuard } from '@/hooks/use-tap-guard';
import { getCheckoutStep, listCheckoutReviews, saveCheckoutReview, saveCheckoutStep } from '@/storage/checkouts';

const STEPS = ([1, 2, 3] as const).map((value) => ({ value, label: STEP_LABELS[value] }));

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
  const [from, to] = QUIZ_RANGES[step];
  const { known, total } = knownCount(step, reviews);
  return (
    <Screen
      tone="black"
      hero={
        <>
          <View>
            <Text variant="title">Trouve le chemin jusqu’au double</Text>
            <Text color="textSecondary">
              L’app te donne un reste, tu choisis tes fléchettes. Sans cible, où tu veux.
            </Text>
          </View>
          <Segmented label="Palier" options={STEPS} value={step} onChange={onStep} />
          <View style={styles.known}>
            <Text variant="strong">
              Restes de {from} à {to}
            </Text>
            <ProgressBar ratio={known / total} label="Sorties connues" />
            <Text variant="caption">
              {known} sur {total} {known >= 2 ? 'connues' : 'connue'}
            </Text>
          </View>
          <Button title={`Commencer une série de ${ROUND_LENGTH}`} onPress={onStart} />
        </>
      }>
      <Card>
        <Text variant="heading">Comment ça marche</Text>
        <Text>Tu as trois fléchettes au plus, et la dernière doit être un double ou le bull rouge.</Text>
        <Text>Tous les chemins valables sont acceptés. L’app te montre ensuite celui qu’elle conseille.</Text>
        <Text>Une sortie ratée revient dans la série, puis les jours suivants. Une sortie connue revient de moins en moins.</Text>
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
        {retry ? 'Deuxième essai' : `Sortie ${round.firstTries.length + 1} sur ${ROUND_LENGTH}`}
      </Text>
      <Text
        allowFontScaling={false}
        accessibilityLabel={`Reste ${score}`}
        style={compact ? styles.scoreCompact : styles.score}>
        {score}
      </Text>
    </>
  );

  if (correction) {
    const { title, detail, tone } = explain(correction);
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
              <Text color="textSecondary">{same ? 'C’est le chemin conseillé.' : detail}</Text>
            </View>
            <CheckoutPath darts={correction.route} />
          </>
        }>
        {darts.length > 0 && !same && (
          <Card>
            <Row title="Ta réponse" trailing={<CheckoutPath darts={darts} answer />} />
          </Card>
        )}
        <Button title={round.queue.length === 1 && (found || retry) ? 'Voir le résultat' : 'Suivante'} onPress={() => tapCounts() && onNext(found)} />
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
        canUndo={darts.length > 0}
        submit={{ label: darts.length === 0 ? 'Je passe' : 'Valider', onPress: submit, primary: darts.length > 0 }}
      />
    </Screen>
  );
}

const sameRoute = (a: readonly Dart[], b: readonly Dart[]) => a.map(dartLabel).join() === b.map(dartLabel).join();

/** Verdict en clair, suivi du chemin conseillé. */
function explain({ verdict, route, left }: Correction): { title: string; detail: string; tone: Tone } {
  switch (verdict) {
    case 'best':
      return { title: 'Bien vu !', detail: 'Ça passe. L’app conseille plutôt :', tone: 'green' };
    case 'longer':
      return {
        title: 'Ça passe',
        detail: `Il y a plus court, en ${plural(route.length, 'fléchette')} :`,
        tone: 'green',
      };
    case 'skipped':
      return { title: 'On la reverra', detail: 'Le chemin conseillé :', tone: 'red' };
    case 'no-double':
      return { title: 'Il manque le double', detail: 'Tu arrives à zéro, mais pas sur un double. Essaie plutôt :', tone: 'red' };
    case 'too-much':
      return {
        title: 'Trop de points',
        detail: `${left === 1 ? 'Il resterait 1, impossible à finir.' : `Tu dépasses de ${-left}.`} Essaie plutôt :`,
        tone: 'red',
      };
    case 'short':
      return { title: `Il resterait ${left}`, detail: 'Il faut arriver pile à zéro. Essaie plutôt :', tone: 'red' };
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
  const missed = round.firstTries.filter((t) => !t.found);
  const found = round.firstTries.length - missed.length;
  const { known, total } = knownCount(step, reviews);
  return (
    <Screen
      tone="green"
      overlay={missed.length === 0 && <FallingSegments />}
      hero={
        <ResultHero
          value={`${found}/${round.firstTries.length}`}
          title="du premier coup"
          subtitle={`Tu connais ${known} des ${total} sorties du palier ${STEP_LABELS[step].toLowerCase()}.`}
        />
      }>
      {missed.length > 0 && (
        <Card>
          <Text variant="heading">À revoir</Text>
          {missed.map(({ score }) => (
            <Row key={score} title={String(score)} trailing={<CheckoutPath darts={suggestCheckout(score, 3)!} />} />
          ))}
        </Card>
      )}
      <Button title="Encore une série" onPress={onAgain} />
      <Button kind="plain" title="Terminer" onPress={onDone} />
    </Screen>
  );
}

const score = { fontFamily: Fonts.display, fontVariant: ['tabular-nums' as const] };
const styles = StyleSheet.create({
  known: { gap: Spacing.sm },
  score: { ...score, fontSize: 148, lineHeight: 157 },
  scoreCompact: { ...score, fontSize: 104, lineHeight: 110 },
});
