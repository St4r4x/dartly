import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { type Dart, dartLabel, MISS, type Multiplier } from '@/domain/darts/scoring';
import { useTapGuard } from '@/hooks/use-tap-guard';
import { useTexts } from '@/hooks/use-language';
import { useTheme } from '@/hooks/use-theme';

import { zoneColors } from './board/geometry';
import { Key, Segmented } from './ui';


const ROWS = [0, 1, 2, 3].map((row) => Array.from({ length: 5 }, (_, i) => 20 - row * 5 - i));

type Props = {
  onDart: (dart: Dart) => void;
  onUndo: () => void;
  canUndo: boolean;
  /** Touche de validation, à la place de « Raté » : sert à composer un chemin sans rien lancer. */
  submit?: { label: string; onPress: () => void; primary: boolean };
};

/**
 * Saisie fléchette par fléchette. Chaque touche a la couleur de sa zone sur la cible.
 * Le multiplicateur revient à « Simple » après chaque appui.
 */
export function DartPad({ onDart, onUndo, canUndo, submit }: Props) {
  const { pad, undo } = useTexts();
  const theme = useTheme();
  const [multiplier, setMultiplier] = useState<Multiplier>(1);
  const tapCounts = useTapGuard();
  const press = (dart: Dart) => {
    if (!tapCounts()) return;
    onDart(dart);
    setMultiplier(1);
  };
  const bull: Dart = { segment: 25, multiplier: multiplier === 2 ? 2 : 1 };

  return (
    <View style={styles.pad}>
      <Segmented
        label={pad.multiplier}
        options={[
          { value: 1, label: pad.single },
          { value: 2, label: pad.double },
          { value: 3, label: pad.triple },
        ]}
        value={multiplier}
        onChange={setMultiplier}
      />
      {ROWS.map((row) => (
        <View key={row[0]} style={styles.row}>
          {row.map((segment) => (
            <Key
              key={segment}
              label={dartLabel({ segment, multiplier })}
              colors={zoneColors({ segment, multiplier })}
              onPress={() => press({ segment, multiplier })}
            />
          ))}
        </View>
      ))}
      <View style={styles.row}>
        <Key label={dartLabel(bull)} colors={zoneColors(bull)} disabled={multiplier === 3} onPress={() => press(bull)} />
        {!submit && <Key label={pad.miss} onPress={() => press(MISS)} />}
        <Key label={undo} quiet disabled={!canUndo} onPress={onUndo} />
        {submit && (
          <Key
            label={submit.label}
            colors={submit.primary ? { fill: theme.primary, ink: theme.onPrimary } : undefined}
            onPress={() => tapCounts() && submit.onPress()}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  pad: { gap: Spacing.sm },
  row: { flexDirection: 'row', gap: Spacing.sm },
});
