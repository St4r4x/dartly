import { derivative, distance, jointAngle, mean, median, smooth, standardDeviation } from './signal';
import {
  type AnalysisResult,
  type ClipFrame,
  type Consistency,
  type DetectedThrow,
  type Hand,
  type Joint,
  JOINTS,
  type Point,
  type PoseFrame,
  type PoseSequence,
  type ThrowMetrics,
  type Warning,
} from './types';

/** En dessous, les durées et l'instant du lâcher ne sont plus fiables. */
export const MIN_TIMING_FPS = 100;

const MIN_CONFIDENCE = 0.3;
const MIN_FRAMES = 10;
const MIN_ARM_VISIBILITY = 0.5;
const SMOOTHING_MS = 10;

// Critères de détection d'un lancer.
/** Plancher bas, pour reconnaître aussi une vidéo exportée au ralenti et l'expliquer. */
const MIN_PEAK_SPEED = 80; // °/s
/** Un lancer doit atteindre cette part de la vitesse du plus rapide de la vidéo. */
const MIN_RELATIVE_SPEED = 0.4;
const MIN_EXTENSION = 40; // degrés gagnés pendant la phase avant
const MAX_COCKED_ANGLE = 110;
const MIN_GAP_MS = 500;
const MAX_FORWARD_MS = 1500;
const MAX_FOLLOW_THROUGH_MS = 1500;
const MAX_BACKSWING_MS = 2500;
/** Une phase avant plus longue que ça trahit une vidéo exportée au ralenti. */
const MAX_PLAUSIBLE_FORWARD_MS = 350;

const CLIP_BEFORE_MS = 500;
const CLIP_AFTER_MS = 300;
const CLIP_MAX_FRAMES = 60;

/** Trace du bras lanceur, lissée, sur les images où il est visible. */
type ArmTrack = {
  frames: PoseFrame[];
  t: number[];
  shoulder: Point[];
  elbow: Point[];
  wrist: Point[];
  angle: number[];
  angleSpeed: number[];
  wristSpeed: number[];
};

export function analyzeThrows(sequence: PoseSequence, hand: Hand): AnalysisResult {
  const { frames } = sequence;
  if (frames.length < MIN_FRAMES) return { ok: false, reason: 'video-too-short' };

  const track = buildArmTrack(frames, hand);
  if (!track) return { ok: false, reason: 'arm-not-visible' };

  const candidates = findPeaks(track)
    .map((peak) => measureThrow(track, peak))
    .filter((t): t is DetectedThrow => t !== null);
  if (candidates.length === 0) return { ok: false, reason: 'no-throw' };
  const fastest = Math.max(...candidates.map((t) => t.metrics.peakElbowSpeed));
  const throws = candidates.filter((t) => t.metrics.peakElbowSpeed >= fastest * MIN_RELATIVE_SPEED);

  const fps = 1000 / median(frames.slice(1).map((f, i) => f.t - frames[i].t));
  const average = meanMetrics(throws);

  const warnings: Warning[] = [];
  if (average.forwardMs > MAX_PLAUSIBLE_FORWARD_MS) warnings.push('stretched-time');
  if (fps < MIN_TIMING_FPS) warnings.push('low-fps');
  if (throws.length === 1) warnings.push('single-throw');

  return {
    ok: true,
    analysis: {
      hand,
      fps,
      throws,
      mean: average,
      consistency: throws.length > 1 ? measureConsistency(throws, fps >= MIN_TIMING_FPS) : null,
      warnings,
    },
  };
}

function buildArmTrack(frames: PoseFrame[], hand: Hand): ArmTrack | null {
  const names = {
    shoulder: `${hand}Shoulder`,
    elbow: `${hand}Elbow`,
    wrist: `${hand}Wrist`,
  } satisfies Record<string, Joint>;
  const visible = frames.filter((f) =>
    Object.values(names).every((n) => (f.joints[n]?.confidence ?? 0) >= MIN_CONFIDENCE),
  );
  if (visible.length < MIN_FRAMES || visible.length / frames.length < MIN_ARM_VISIBILITY) return null;

  const t = visible.map((f) => f.t);
  const smoothJoint = (name: Joint): Point[] => {
    const x = smooth(t, visible.map((f) => f.joints[name]!.x), SMOOTHING_MS);
    const y = smooth(t, visible.map((f) => f.joints[name]!.y), SMOOTHING_MS);
    return x.map((v, i) => ({ x: v, y: y[i] }));
  };
  const shoulder = smoothJoint(names.shoulder);
  const elbow = smoothJoint(names.elbow);
  const wrist = smoothJoint(names.wrist);
  const angle = elbow.map((e, i) => jointAngle(shoulder[i], e, wrist[i]));
  const vx = derivative(t, wrist.map((p) => p.x));
  const vy = derivative(t, wrist.map((p) => p.y));

  return {
    frames: visible,
    t,
    shoulder,
    elbow,
    wrist,
    angle,
    angleSpeed: derivative(t, angle),
    wristSpeed: vx.map((v, i) => Math.hypot(v, vy[i])),
  };
}

/** Maxima de vitesse d'extension du coude, espacés d'au moins MIN_GAP_MS. */
function findPeaks({ t, angleSpeed }: ArmTrack): number[] {
  const candidates = angleSpeed
    .map((speed, i) => ({ speed, i }))
    .filter(
      ({ speed, i }) =>
        speed >= MIN_PEAK_SPEED &&
        speed >= (angleSpeed[i - 1] ?? -Infinity) &&
        speed > (angleSpeed[i + 1] ?? -Infinity),
    )
    .sort((a, b) => b.speed - a.speed);

  const kept: number[] = [];
  for (const { i } of candidates) {
    if (kept.every((k) => Math.abs(t[k] - t[i]) >= MIN_GAP_MS)) kept.push(i);
  }
  return kept.sort((a, b) => a - b);
}

function measureThrow(track: ArmTrack, peak: number): DetectedThrow | null {
  const { t, shoulder, elbow, wrist, angle, angleSpeed, wristSpeed } = track;

  // Flexion maximale : on remonte tant que le coude s'ouvrait déjà.
  let cocked = peak;
  while (cocked > 0 && angleSpeed[cocked] > 0) {
    cocked -= 1;
    if (t[peak] - t[cocked] > MAX_FORWARD_MS) return null;
  }
  // Fin de geste : l'extension est pratiquement arrêtée.
  let end = peak;
  while (end < t.length - 1 && angleSpeed[end] > angleSpeed[peak] * 0.05) {
    end += 1;
    if (t[end] - t[peak] > MAX_FOLLOW_THROUGH_MS) return null;
  }
  // Geste coupé par le début ou la fin de la vidéo.
  if (cocked === 0 || end === t.length - 1) return null;

  const upperArm = median(range(cocked, end).map((i) => distance(shoulder[i], elbow[i])));
  const forearm = median(range(cocked, end).map((i) => distance(elbow[i], wrist[i])));

  // Écarte les autres extensions du bras : ramasser les fléchettes, baisser le bras…
  const elbowIsUp = elbow[cocked].y <= shoulder[cocked].y + upperArm * 0.6;
  if (angle[end] - angle[cocked] < MIN_EXTENSION || angle[cocked] > MAX_COCKED_ANGLE || !elbowIsUp) {
    return null;
  }

  // Le doigt n'est pas suivi : on estime le lâcher au pic de vitesse du poignet.
  const release = range(cocked, end).reduce((best, i) => (wristSpeed[i] > wristSpeed[best] ? i : best), cocked);
  const backswing = findBackswingStart(track, cocked);

  const drift = (points: Point[], from: number, to: number) =>
    (Math.max(...range(from, to).map((i) => distance(points[i], points[from]))) / forearm) * 100;

  return {
    releaseAt: t[release],
    metrics: {
      backswingMs: t[cocked] - t[backswing],
      forwardMs: t[release] - t[cocked],
      cockedAngle: angle[cocked],
      releaseAngle: angle[release],
      followThroughAngle: angle[end],
      peakElbowSpeed: angleSpeed[peak],
      elbowDrift: drift(elbow, cocked, release),
      bodySway: drift(shoulder, backswing, release),
    },
    ...buildClip(track, { cocked, release, end }),
  };
}

/**
 * Remonte de la flexion maximale au moment où le coude a commencé à se fermer.
 * On suit l'angle et non la vitesse, trop sensible au bruit quand le bras est presque immobile.
 */
function findBackswingStart({ t, angle }: ArmTrack, cocked: number): number {
  const MIN_GAIN = 3; // degrés
  /** Sans gain pendant ce temps, le bras visait encore. */
  const STILL_MS = 200;
  /** Certains joueurs marquent un temps d'arrêt en fin d'armé. */
  const COCKED_PAUSE_MS = 600;
  let start = cocked;
  for (let i = cocked - 1; i >= 0 && t[cocked] - t[i] <= MAX_BACKSWING_MS; i--) {
    if (angle[i] >= angle[start] + MIN_GAIN) start = i;
    else if (t[start] - t[i] > (start === cocked ? COCKED_PAUSE_MS : STILL_MS)) break;
  }
  return start;
}

function buildClip(
  { frames, t, angle }: ArmTrack,
  moments: { cocked: number; release: number; end: number },
): Pick<DetectedThrow, 'clip' | 'keyframes'> {
  const inWindow = range(0, t.length - 1).filter(
    (i) => t[i] >= t[moments.cocked] - CLIP_BEFORE_MS && t[i] <= t[moments.end] + CLIP_AFTER_MS,
  );
  const step = Math.max(1, Math.ceil(inWindow.length / CLIP_MAX_FRAMES));
  const keys = Object.values(moments);
  const indices = inWindow.filter((i, n) => n % step === 0 || keys.includes(i));

  const clip = indices.map((i): ClipFrame => {
    const points: ClipFrame['points'] = {};
    for (const joint of JOINTS) {
      const sample = frames[i].joints[joint];
      if (sample && sample.confidence >= MIN_CONFIDENCE) {
        points[joint] = { x: Math.round(sample.x), y: Math.round(sample.y) };
      }
    }
    return { t: Math.round(t[i] - t[moments.release]), elbowAngle: round1(angle[i]), points };
  });
  return {
    clip,
    keyframes: {
      cocked: indices.indexOf(moments.cocked),
      release: indices.indexOf(moments.release),
      end: indices.indexOf(moments.end),
    },
  };
}

function meanMetrics(throws: DetectedThrow[]): ThrowMetrics {
  const keys = Object.keys(throws[0].metrics) as (keyof ThrowMetrics)[];
  return Object.fromEntries(
    keys.map((k) => [k, mean(throws.map((t) => t.metrics[k]))]),
  ) as ThrowMetrics;
}

function measureConsistency(throws: DetectedThrow[], timingIsReliable: boolean): Consistency {
  const values = (k: keyof ThrowMetrics) => throws.map((t) => t.metrics[k]);
  const releaseAngleSd = standardDeviation(values('releaseAngle'));
  const cockedAngleSd = standardDeviation(values('cockedAngle'));
  const forwardMsCv = timingIsReliable
    ? standardDeviation(values('forwardMs')) / mean(values('forwardMs'))
    : null;

  // Chaque pénalité va de 0 (très régulier) à 1 (très irrégulier).
  const penalties = [ramp(releaseAngleSd, 2, 12), ramp(cockedAngleSd, 2, 12)];
  if (forwardMsCv !== null) penalties.push(ramp(forwardMsCv, 0.03, 0.2));

  return { score: Math.round(100 * (1 - mean(penalties))), releaseAngleSd, cockedAngleSd, forwardMsCv };
}

function ramp(value: number, low: number, high: number): number {
  return Math.min(1, Math.max(0, (value - low) / (high - low)));
}

/** Entiers de `from` à `to` inclus. */
function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

function round1(v: number): number {
  return Math.round(v * 10) / 10;
}
