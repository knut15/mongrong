import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette, type Theme } from '../theme';

export type ThemeOptionProps = {
  theme: Theme;
  selected: boolean;
  onPress: () => void;
};

/** 테마 하나(themes REQ-002). 그 테마의 바탕·면·글자·강조색 견본과 이름, 선택 표시 */
export function ThemeOption({ theme, selected, onPress }: ThemeOptionProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  const swatches = [theme.palette.bg, theme.palette.surfaceRaised, theme.palette.text, theme.palette.accent];
  return (
    <Pressable
      role="button"
      accessibilityLabel={`${theme.name} 테마`}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.base, selected ? styles.selected : styles.idle, pressed && styles.pressed]}
    >
      <View style={[styles.preview, { backgroundColor: theme.palette.bg, borderColor: theme.palette.border }]}>
        {swatches.map((swatch, i) => (
          <View key={i} style={[styles.swatch, { backgroundColor: swatch, borderColor: theme.palette.border }]} />
        ))}
      </View>
      <Text style={[styles.name, selected && styles.nameSelected]}>{theme.name}</Text>
      {selected ? <SymbolView name="checkmark.circle.fill" size={touch.icon} tintColor={color.accent} /> : <View style={styles.checkSpace} />}
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    base: {
      minHeight: touch.min + space.lg,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingHorizontal: space.md,
      paddingVertical: space.sm,
      borderRadius: radius.md,
      backgroundColor: color.surface,
    },
    idle: { borderWidth: line.hairline, borderColor: color.border },
    selected: { borderWidth: line.focus, borderColor: color.accent },
    pressed: { opacity: 0.8 },
    preview: { flexDirection: 'row', gap: space.xs, padding: space.xs, borderRadius: radius.sm, borderWidth: line.hairline },
    swatch: { width: space.lg, height: space.lg, borderRadius: radius.pill, borderWidth: line.hairline },
    name: { flex: 1, color: color.text, fontSize: font.size.label, fontWeight: font.weight.medium },
    nameSelected: { color: color.accentText, fontWeight: font.weight.bold },
    checkSpace: { width: touch.icon },
  });
