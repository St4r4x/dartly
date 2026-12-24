import { describe, expect, it } from 'vitest';

import { analyzeThrows } from './analyze';
import { throwFindings } from './findings';
import { sampleSequence, type SampleOptions } from './sample';
import { jointAngle } from './signal';
import type { ThrowAnalysis } from './types';

function analyze(options: SampleOptions = {}): ThrowAnalysis {
  const result = analyzeThrows(sampleSequence(options), options.hand ?? 'right');
  if (!result.ok) throw new Error(result.reason);
  return result.analysis;
}

const levels = (a: ThrowAnalysis) => Object.fromEntries(throwFindings(a).map((f) => [f.id, f.level]));

describe('jointAngle', () => {
  it('mesure angle droit et bras tendu', () => {
    expect(jointAngle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(90);
    expect(jointAngle({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(180);
  });
});

describe('analyzeThrows', () => {
  it.each([120, 240])('retrouve les paramètres du geste simulé à %i images/s', (fps) => {
    const { mean, throws, warnings, fps: measured } = analyze({ fps });
    expect(measured).toBeCloseTo(fps, 0);
    expect(throws).toHaveLength(3);
    expect(warnings).toEqual([]);
    expect(mean.cockedAngle).toBeGreaterThan(43);
    expect(mean.cockedAngle).toBeLessThan(50);
    expect(mean.followThroughAngle).toBeGreaterThan(160);
    expect(mean.followThroughAngle).toBeLessThan(167);
    // Le pic de vitesse du poignet est au milieu des 130 ms d'extension.
    expect(mean.forwardMs).toBeGreaterThan(50);
    expect(mean.forwardMs).toBeLessThan(90);
    expect(mean.backswingMs).toBeGreaterThan(400);
    expect(mean.backswingMs).toBeLessThan(560);
    expect(mean.elbowDrift).toBeLessThan(2);
    expect(mean.bodySway).toBeLessThan(2);
  });

  it('résiste au bruit du détecteur', () => {
    const analysis = analyze({ noise: 2.5 });
    expect(analysis.throws).toHaveLength(3);
    expect(levels(analysis)).toEqual({
      elbow: 'good',
      body: 'good',
      'follow-through': 'good',
      consistency: 'good',
    });
  });

  it.each([0, 1, 2, 3])('mesure la durée de l’armé avec un bruit de %i px', (noise) => {
    // 500 ms simulées, encadrées par une visée immobile.
    for (const seed of [1, 2, 3, 4, 5]) {
      for (const { metrics } of analyze({ noise, seed }).throws) {
        expect(metrics.backswingMs).toBeGreaterThan(380);
        expect(metrics.backswingMs).toBeLessThan(620);
      }
    }
  });

  it('donne les mêmes mesures pour un gaucher', () => {
    expect(analyze({ hand: 'left' }).mean).toEqual(analyze().mean);
  });

  it('repère un coude qui avance', () => {
    const drift = analyze({ elbowDrift: 60 });
    expect(drift.mean.elbowDrift).toBeGreaterThan(20);
    expect(levels(drift).elbow).not.toBe('good');
  });

  it('repère un geste coupé', () => {
    expect(levels(analyze({ extendedAngle: 130 }))['follow-through']).toBe('fix');
  });

  it('note moins bien des lancers irréguliers', () => {
    const steady = analyze().consistency!;
    const uneven = analyze({ angleSpread: 12 }).consistency!;
    expect(steady.score).toBeGreaterThan(95);
    expect(uneven.score).toBeLessThan(steady.score - 25);
    expect(uneven.releaseAngleSd).toBeGreaterThan(8);
  });

  it('signale une vidéo trop lente et ignore alors les durées', () => {
    const analysis = analyze({ fps: 60 });
    expect(analysis.warnings).toContain('low-fps');
    expect(analysis.consistency!.forwardMsCv).toBeNull();
  });

  it('signale une vidéo exportée au ralenti', () => {
    const sequence = sampleSequence({ forwardMs: 1000 });
    const result = analyzeThrows(sequence, 'right');
    expect(result.ok ? result.analysis.warnings : result.reason).toContain('stretched-time');
  });

  it('ne note pas la régularité sur un seul lancer', () => {
    const analysis = analyze({ throws: 1 });
    expect(analysis.consistency).toBeNull();
    expect(analysis.warnings).toEqual(['single-throw']);
  });

  it('fournit une relecture bornée avec ses trois moments clés', () => {
    const { clip, keyframes } = analyze().throws[0];
    expect(clip.length).toBeLessThanOrEqual(63);
    expect(clip[keyframes.release].t).toBe(0);
    expect(keyframes.cocked).toBeGreaterThanOrEqual(0);
    expect(keyframes.cocked).toBeLessThan(keyframes.release);
    expect(keyframes.release).toBeLessThan(keyframes.end);
  });

  it('explique pourquoi une vidéo est inexploitable', () => {
    const sequence = sampleSequence();
    const still = { ...sequence, frames: sequence.frames.filter((f) => f.t < 600) };
    expect(analyzeThrows(still, 'right')).toEqual({ ok: false, reason: 'no-throw' });
    expect(analyzeThrows(sequence, 'left')).toEqual({ ok: false, reason: 'arm-not-visible' });
    expect(analyzeThrows({ ...sequence, frames: [] }, 'right')).toEqual({ ok: false, reason: 'video-too-short' });
  });

  it('ignore une extension du bras vers le bas', () => {
    const sequence = sampleSequence({ throws: 1 });
    // Même mouvement, coude nettement sous l'épaule.
    for (const f of sequence.frames) {
      f.joints.rightElbow!.y += 150;
      f.joints.rightWrist!.y += 150;
    }
    expect(analyzeThrows(sequence, 'right')).toEqual({ ok: false, reason: 'no-throw' });
  });
});
