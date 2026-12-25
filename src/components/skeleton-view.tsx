import { View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';

import type { ClipFrame, Hand, Joint, Point } from '@/domain/throw/types';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

const BODY: [Joint, Joint][] = [
  ['leftShoulder', 'rightShoulder'],
  ['leftShoulder', 'leftHip'],
  ['rightShoulder', 'rightHip'],
  ['leftHip', 'rightHip'],
  ['leftHip', 'leftKnee'],
  ['leftKnee', 'leftAnkle'],
  ['rightHip', 'rightKnee'],
  ['rightKnee', 'rightAnkle'],
];

/** Silhouette du joueur à un instant du geste, bras lanceur en couleur, avec la course du poignet. */
export function SkeletonView({
  clip,
  index,
  hand,
  height = 260,
}: {
  clip: ClipFrame[];
  index: number;
  hand: Hand;
  height?: number;
}) {
  const { analysis } = useTexts();
  const theme = useTheme();
  const { points } = clip[index];
  const box = boundingBox(clip);
  const unit = box.height / 100;

  const arm: Joint[] = [`${hand}Shoulder`, `${hand}Elbow`, `${hand}Wrist`];
  const other = hand === 'right' ? 'left' : 'right';
  const bones: [Joint, Joint][] = [...BODY, [`${other}Shoulder`, `${other}Elbow`], [`${other}Elbow`, `${other}Wrist`]];
  const trail = clip.slice(0, index + 1).flatMap((f) => f.points[`${hand}Wrist`] ?? []);
  const armPoints = arm.flatMap((j) => points[j] ?? []);

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={analysis.skeleton(Math.round(clip[index].elbowAngle))}>
      <Svg width="100%" height={height} viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}>
        {bones.map(([a, b]) => {
          const [from, to] = [points[a], points[b]];
          return (
            from &&
            to && (
              <Line
                key={a + b}
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={theme.textSecondary}
                strokeOpacity={0.6}
                strokeWidth={unit * 2.4}
                strokeLinecap="round"
              />
            )
          );
        })}
        {points.nose && (
          <Circle
            cx={points.nose.x}
            cy={points.nose.y}
            r={unit * 5}
            fill="none"
            stroke={theme.textSecondary}
            strokeOpacity={0.6}
            strokeWidth={unit * 2.4}
          />
        )}
        <Path d={polyline(trail)} fill="none" stroke={theme.accent} strokeOpacity={0.45} strokeWidth={unit * 1.4} />
        <Path
          d={polyline(armPoints)}
          fill="none"
          stroke={theme.accent}
          strokeWidth={unit * 3.4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {armPoints.map((p, i) => (
          <Circle
            key={arm[i]}
            cx={p.x}
            cy={p.y}
            r={unit * 2.8}
            fill={theme.accent}
            stroke={theme.background}
            strokeWidth={unit * 0.9}
          />
        ))}
      </Svg>
    </View>
  );
}

function polyline(points: Point[]): string {
  return points.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('');
}

/** Cadre commun à tout le clip, pour que le dessin ne bouge pas d'une image à l'autre. */
function boundingBox(clip: ClipFrame[]) {
  const all = clip.flatMap((f) => Object.values(f.points));
  const xs = all.map((p) => p.x);
  const ys = all.map((p) => p.y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const margin = Math.max(w, h) * 0.08;
  return { x: left - margin, y: top - margin, width: w + 2 * margin, height: h + 2 * margin };
}
