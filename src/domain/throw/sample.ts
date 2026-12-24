import type { Hand, Joint, JointSample, PoseFrame, PoseSequence } from './types';

export type SampleOptions = {
  hand?: Hand;
  throws?: number;
  fps?: number;
  /** Bruit du détecteur, en pixels. */
  noise?: number;
  /** Avancée du coude pendant la phase avant, en % de l'avant-bras. */
  elbowDrift?: number;
  /** Écart d'angle au lâcher d'un lancer à l'autre, en degrés. */
  angleSpread?: number;
  forwardMs?: number;
  extendedAngle?: number;
  seed?: number;
};

const FOREARM = 150;
const UPPER_ARM = 160;
const COCKED = 45;
const AIM = 95;

/**
 * Séquence de poses synthétique : un joueur de profil, cible à droite.
 * Sert aux tests et au mode démonstration. Ce ne sont pas de vraies mesures.
 */
export function sampleSequence({
  hand = 'right',
  throws = 3,
  fps = 240,
  noise = 0,
  elbowDrift = 0,
  angleSpread = 0,
  forwardMs = 130,
  extendedAngle = 165,
  seed = 1,
}: SampleOptions = {}): PoseSequence {
  const random = mulberry32(seed);
  const frames: PoseFrame[] = [];
  const phases = { aim: 700, back: 500, forward: forwardMs, hold: 350, reset: 600 };
  const cycle = Object.values(phases).reduce((a, b) => a + b, 0);

  for (let i = 0; i * (1000 / fps) < cycle * throws; i++) {
    const t = i * (1000 / fps);
    const n = Math.floor(t / cycle);
    const spread = throws > 1 ? angleSpread * ((2 * n) / (throws - 1) - 1) : 0;
    const cocked = COCKED + spread;
    const extended = extendedAngle + spread;

    let u = t - n * cycle;
    let angle: number;
    let reach = 0; // 0 = coude en place, 1 = coude avancé
    if (u < phases.aim) angle = AIM;
    else if ((u -= phases.aim) < phases.back) angle = ease(AIM, cocked, u / phases.back);
    else if ((u -= phases.back) < phases.forward) {
      angle = ease(cocked, extended, u / phases.forward);
      reach = ease(0, 1, u / phases.forward);
    } else if ((u -= phases.forward) < phases.hold) {
      angle = extended;
      reach = 1;
    } else {
      u -= phases.hold;
      angle = ease(extended, AIM, u / phases.reset);
      reach = ease(1, 0, u / phases.reset);
    }

    const shoulder = { x: 300, y: 320 };
    // Le coude est devant l'épaule, presque à l'horizontale.
    const armTilt = rad(-8);
    const elbow = {
      x: shoulder.x + UPPER_ARM * Math.cos(armTilt) + (reach * elbowDrift * FOREARM) / 100,
      y: shoulder.y + UPPER_ARM * Math.sin(armTilt),
    };
    const toShoulder = Math.atan2(shoulder.y - elbow.y, shoulder.x - elbow.x);
    const forearm = toShoulder + rad(angle);
    const wrist = {
      x: elbow.x + FOREARM * Math.cos(forearm),
      y: elbow.y + FOREARM * Math.sin(forearm),
    };

    const other = hand === 'right' ? 'left' : 'right';
    const at = (x: number, y: number): JointSample => ({
      x: x + gaussian(random) * noise,
      y: y + gaussian(random) * noise,
      confidence: 0.9,
    });
    const joints: Partial<Record<Joint, JointSample>> = {
      nose: at(355, 215),
      [`${hand}Shoulder`]: at(shoulder.x, shoulder.y),
      [`${hand}Elbow`]: at(elbow.x, elbow.y),
      [`${hand}Wrist`]: at(wrist.x, wrist.y),
      [`${other}Shoulder`]: at(270, 325),
      [`${hand}Hip`]: at(270, 610),
      [`${other}Hip`]: at(250, 612),
      [`${hand}Knee`]: at(300, 830),
      [`${other}Knee`]: at(195, 820),
      [`${hand}Ankle`]: at(320, 1050),
      [`${other}Ankle`]: at(120, 1020),
    };
    frames.push({ t, joints });
  }
  return { width: 720, height: 1280, frames };
}

/** Transition douce de `a` à `b` (vitesse nulle aux deux bouts). */
function ease(a: number, b: number, u: number): number {
  return a + ((b - a) * (1 - Math.cos(Math.PI * Math.min(1, u)))) / 2;
}

function rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function gaussian(random: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
}

/** Générateur pseudo-aléatoire reproductible. */
function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
