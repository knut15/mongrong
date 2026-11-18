import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type ToggleProps = {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
};

/** 효과 켜기·끄기(그레인·빛샘·날짜). 스크린리더에는 switch와 checked 상태로 알린다 */
export function Toggle({ label, value, onChange }: ToggleProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      role="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={({ pressed }) => [styles.base, value ? styles.on : styles.off, pressed && styles.pressed]}
    >
      <View style={[styles.dot, value ? styles.dotOn : styles.dotOff]} />
      <Text style={[styles.label, value ? styles.labelOn : styles.labelOff]}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  base: {
    minHeight: touch.min,
    paddingHorizontal: space.lg,
    borderRadius: radius.pill,
    borderWidth: line.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  on: { backgroundColor: color.surfaceRaised, borderColor: color.accent },
  off: { backgroundColor: color.surface, borderColor: color.border },
  pressed: { opacity: 0.8 },
  dot: { width: space.sm, height: space.sm, borderRadius: radius.pill },
  dotOn: { backgroundColor: color.accent },
  dotOff: { backgroundColor: color.border },
  label: { fontSize: font.size.body, fontWeight: font.weight.medium },
  labelOn: { color: color.text },
  labelOff: { color: color.textMuted },
});
