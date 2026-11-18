import { SymbolView } from 'expo-symbols';
import { Pressable, StyleSheet, Text } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

export type CompareButtonProps = {
  /** 좌우 비교를 켰는지 */
  active: boolean;
  onChange: (on: boolean) => void;
};

/** 원본 비교 켜고 끄기(compare-gauge REQ-001). 켜면 미리보기가 좌우로 나뉘어 원본과 보정을 함께 보여 준다 */
export function CompareButton({ active, onChange }: CompareButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  return (
    <Pressable
      role="button"
      accessibilityLabel="원본 비교"
      accessibilityHint="켜면 사진을 좌우로 나눠 원본과 보정을 함께 보여 줍니다"
      accessibilityState={{ selected: active }}
      onPress={() => onChange(!active)}
      style={({ pressed }) => [styles.base, active ? styles.on : styles.off, pressed && styles.pressed]}
    >
      <SymbolView name="square.split.2x1" size={touch.icon} tintColor={active ? color.onAccent : color.text} />
      <Text style={[styles.label, active ? styles.labelOn : styles.labelOff]}>원본</Text>
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  base: {
    minHeight: touch.min,
    paddingHorizontal: space.md,
    borderRadius: radius.pill,
    borderWidth: line.hairline,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.xs,
  },
  on: { backgroundColor: color.accentFill, borderColor: color.accentFill },
  off: { backgroundColor: color.surfaceRaised, borderColor: color.border },
  pressed: { opacity: 0.8 },
  label: { fontSize: font.size.body, fontWeight: font.weight.medium },
  labelOn: { color: color.onAccent },
  labelOff: { color: color.text },
});
