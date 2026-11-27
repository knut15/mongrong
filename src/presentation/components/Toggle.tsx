import { Pressable, StyleSheet, Switch, Text, View } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { usePalette, useThemedStyles, type Palette } from '../theme';

export type ToggleProps = {
  label: string;
  value: boolean;
  onChange: (next: boolean) => void;
  /** pill: 효과 켜기·끄기 칩(기본). switch: 설정 화면 한 줄(이름 + iOS 스위치) */
  variant?: 'pill' | 'switch';
};

/** 효과 켜기·끄기(그레인·빛샘·날짜). 스크린리더에는 switch와 checked 상태로 알린다 */
export function Toggle({ label, value, onChange, variant = 'pill' }: ToggleProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  if (variant === 'switch') {
    return (
      <View style={styles.row}>
        <Text style={styles.rowLabel} accessibilityElementsHidden importantForAccessibility="no">
          {label}
        </Text>
        <Switch
          accessibilityLabel={label}
          value={value}
          onValueChange={onChange}
          trackColor={{ true: color.accentFill, false: color.border }}
          ios_backgroundColor={color.border}
        />
      </View>
    );
  }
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
  row: { minHeight: touch.min, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md },
  rowLabel: { flex: 1, color: color.text, fontSize: font.size.body, fontWeight: font.weight.medium },
});
