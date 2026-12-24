import { View, type ViewProps } from 'react-native';

import { type Tone, Tones } from '@/constants/theme';
import { ToneContext } from '@/hooks/use-theme';

/** Aplat de couleur. Tout ce qu'il contient prend des couleurs lisibles dessus. */
export function Toned({ tone, style, ...rest }: ViewProps & { tone: Tone }) {
  return (
    <ToneContext value={Tones[tone]}>
      <View style={[{ backgroundColor: Tones[tone].background }, style]} {...rest} />
    </ToneContext>
  );
}
