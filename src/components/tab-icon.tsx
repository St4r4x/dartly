import type { ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

export type TabName = 'index' | 'training' | 'throw' | 'progress';

/** Icônes des onglets sur le web, où les symboles d'iOS et d'Android n'existent pas. */
export function TabIcon({ name, color }: { name: TabName; color: string }) {
  const line = { stroke: color, strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' } as const;
  const drawings: Record<TabName, ReactNode> = {
    index: (
      <>
        <Rect x={4} y={5} width={16} height={15} rx={2.5} {...line} />
        <Path d="M4 10h16M8 3v4M16 3v4" {...line} />
        <Rect x={7.5} y={13} width={4} height={4} rx={0.5} fill={color} />
      </>
    ),
    training: (
      <>
        <Circle cx={12} cy={12} r={9} {...line} />
        <Circle cx={12} cy={12} r={5} {...line} />
        <Circle cx={12} cy={12} r={1.5} fill={color} />
      </>
    ),
    throw: (
      <>
        <Path d="M3 21l5-5M12.5 11.5l3-3" {...line} />
        <Path d="M8 16l4.5-4.5" {...line} strokeWidth={4.5} />
        <Path d="M14 10l1-5 3.5-2.5.5 2.5 2.5.5L19 9z" fill={color} stroke={color} strokeLinejoin="round" />
      </>
    ),
    progress: <Path d="M3 17l6-6 4 4 8-8M15.5 7H21v5.5" {...line} />,
  };
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" aria-hidden>
      {drawings[name]}
    </Svg>
  );
}
