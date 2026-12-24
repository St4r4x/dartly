import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

import { analyzeThrows } from '@/domain/throw/analyze';
import { sampleSequence } from '@/domain/throw/sample';

import { SkeletonView } from './skeleton-view';

const FRAME_MS = 45;
/** Images d'attente en fin de geste, avant de recommencer. */
const PAUSE = 16;

const CLIP = (() => {
  const result = analyzeThrows(sampleSequence({ throws: 1, noise: 0 }), 'right');
  return result.ok ? result.analysis.throws[0].clip.filter((_, i) => i % 2 === 0) : [];
})();

/** Silhouette d'exemple qui lance en boucle. */
export function ThrowLoop({ height }: { height: number }) {
  const still = useReducedMotion();
  const focused = useIsFocused();
  const [tick, setTick] = useState(0);
  const running = focused && !still && CLIP.length > 0;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setTick((t) => (t + 1) % (CLIP.length + PAUSE)), FRAME_MS);
    return () => clearInterval(timer);
  }, [running]);

  if (CLIP.length === 0) return null;
  const last = CLIP.length - 1;
  return <SkeletonView clip={CLIP} index={still ? last : Math.min(tick, last)} hand="right" height={height} />;
}
