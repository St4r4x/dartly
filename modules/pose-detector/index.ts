import { type EventSubscription, type NativeModule, requireOptionalNativeModule } from 'expo';

import { type Joint, JOINTS, type PoseFrame, type PoseSequence } from '../../src/domain/throw/types';

type DetectionOptions = {
  /** Les images en trop sont ignorées, pour limiter la durée de l'analyse. */
  maxFps: number;
  maxDurationMs: number;
  /** Ordre des articulations dans chaque ligne de `frames`. */
  joints: readonly Joint[];
};

/** Une ligne par image : [t, x₀, y₀, confiance₀, x₁, y₁, confiance₁, …]. */
type NativeResult = { width: number; height: number; frames: number[][] };

type PoseDetectorEvents = { onProgress: (event: { progress: number }) => void };

declare class PoseDetectorNativeModule extends NativeModule<PoseDetectorEvents> {
  detectPosesAsync(uri: string, options: DetectionOptions): Promise<NativeResult>;
}

/** Absent sur le web et dans Expo Go. */
const native = requireOptionalNativeModule<PoseDetectorNativeModule>('PoseDetector');

export const isPoseDetectorAvailable = native !== null;

/** Détecte la posture image par image. La vidéo n'est lue que sur le téléphone. */
export async function detectPoses(
  uri: string,
  onProgress?: (progress: number) => void,
): Promise<PoseSequence> {
  if (!native) throw new Error('PoseDetector native module is not available in this build');

  let subscription: EventSubscription | undefined;
  if (onProgress) subscription = native.addListener('onProgress', (e) => onProgress(e.progress));
  try {
    const { width, height, frames } = await native.detectPosesAsync(uri, {
      maxFps: 120,
      maxDurationMs: 15_000,
      joints: JOINTS,
    });
    return { width, height, frames: frames.map(decodeFrame) };
  } finally {
    subscription?.remove();
  }
}

function decodeFrame([t, ...values]: number[]): PoseFrame {
  const joints: PoseFrame['joints'] = {};
  JOINTS.forEach((joint, i) => {
    const [x, y, confidence] = values.slice(i * 3, i * 3 + 3);
    if (confidence > 0) joints[joint] = { x, y, confidence };
  });
  return { t, joints };
}
