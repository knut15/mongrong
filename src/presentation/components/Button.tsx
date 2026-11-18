import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

export type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'ghost';
  disabled?: boolean;
  /** 진행 중이면 누를 수 없고 스크린리더에 busy로 알린다 */
  loading?: boolean;
  accessibilityHint?: string;
};

export function Button({ label, onPress, variant = 'primary', disabled = false, loading = false, accessibilityHint }: ButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  const inactive = disabled || loading;
  const primary = variant === 'primary';
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        primary ? styles.primary : styles.ghost,
        pressed && !inactive && styles.pressed,
        inactive && styles.inactive,
      ]}
    >
      {loading ? <ActivityIndicator color={primary ? color.onAccent : color.text} /> : null}
      <Text style={[styles.label, primary ? styles.primaryLabel : styles.ghostLabel]}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  base: {
    minHeight: touch.min,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  primary: { backgroundColor: color.accentFill },
  ghost: { backgroundColor: color.surfaceRaised, borderWidth: line.hairline, borderColor: color.border },
  pressed: { opacity: 0.8 },
  inactive: { opacity: 0.45 },
  label: { fontSize: font.size.label, fontWeight: font.weight.medium, letterSpacing: font.letterSpacing.label },
  primaryLabel: { color: color.onAccent },
  ghostLabel: { color: color.text },
});
