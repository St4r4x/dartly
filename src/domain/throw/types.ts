export type Hand = 'right' | 'left';

export type Point = { x: number; y: number };

export const JOINTS = [
  'nose',
  'leftShoulder',
  'rightShoulder',
  'leftElbow',
  'rightElbow',
  'leftWrist',
  'rightWrist',
  'leftHip',
  'rightHip',
  'leftKnee',
  'rightKnee',
  'leftAnkle',
  'rightAnkle',
] as const;
export type Joint = (typeof JOINTS)[number];

/** Position d'une articulation en pixels (y vers le bas) et confiance du détecteur (0 à 1). */
export type JointSample = Point & { confidence: number };

export type PoseFrame = {
  /** Temps réel de l'image, en millisecondes. */
  t: number;
  joints: Partial<Record<Joint, JointSample>>;
};

export type PoseSequence = { width: number; height: number; frames: PoseFrame[] };

/** Une image de la relecture : seulement les points utiles au dessin. */
export type ClipFrame = {
  /** Millisecondes par rapport au lâcher estimé. */
  t: number;
  elbowAngle: number;
  points: Partial<Record<Joint, Point>>;
};

export type ThrowMetrics = {
  /** Durée de l'armé, du début du recul à la flexion maximale. */
  backswingMs: number;
  /** De la flexion maximale au lâcher estimé. */
  forwardMs: number;
  /** Angle du coude à la flexion maximale. */
  cockedAngle: number;
  /** Angle du coude au lâcher estimé. */
  releaseAngle: number;
  /** Angle du coude en fin de geste. 180° = bras tendu. */
  followThroughAngle: number;
  /** Vitesse maximale d'extension du coude, en degrés par seconde. */
  peakElbowSpeed: number;
  /** Déplacement du coude pendant la phase avant, en % de la longueur de l'avant-bras. */
  elbowDrift: number;
  /** Déplacement de l'épaule du début de l'armé au lâcher, en % de l'avant-bras. */
  bodySway: number;
};

export type DetectedThrow = {
  /** Instant du lâcher estimé dans la vidéo. */
  releaseAt: number;
  metrics: ThrowMetrics;
  clip: ClipFrame[];
  /** Index dans `clip` des trois moments clés. */
  keyframes: { cocked: number; release: number; end: number };
};

export type Consistency = {
  /** 0 à 100 : plus c'est haut, plus les lancers se ressemblent. */
  score: number;
  releaseAngleSd: number;
  cockedAngleSd: number;
  /** Écart-type relatif de la durée de la phase avant, null si la vidéo est trop lente. */
  forwardMsCv: number | null;
};

export type Warning = 'low-fps' | 'stretched-time' | 'single-throw';

export type ThrowAnalysis = {
  hand: Hand;
  fps: number;
  throws: DetectedThrow[];
  /** Moyenne de chaque mesure sur l'ensemble des lancers. */
  mean: ThrowMetrics;
  /** null s'il n'y a qu'un seul lancer. */
  consistency: Consistency | null;
  warnings: Warning[];
};

export type AnalysisFailure = 'arm-not-visible' | 'no-throw' | 'video-too-short';

export type AnalysisResult =
  | { ok: true; analysis: ThrowAnalysis }
  | { ok: false; reason: AnalysisFailure };
