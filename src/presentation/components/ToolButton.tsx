import { SymbolView, type SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

export type ToolButtonProps = {
  label: string;
  icon: SFSymbol;
  selected: boolean;
  /** 값이 0이 아니면 아이콘 아래 점으로 표시한다 */
  changed: boolean;
  onPress: () => void;
};

/** 편집 도구 하나(밝기·대비 등). 고른 도구는 selected, 바뀐 값은 점과 "조정됨"으로 알린다 */
export function ToolButton({ label, icon, selected, changed, onPress }: ToolButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  return (
    <Pressable
      role="button"
      accessibilityLabel={changed ? `${label}, 조정됨` : label}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.base, pressed && styles.pressed]}
    >
      <View style={[styles.icon, selected ? styles.iconOn : styles.iconOff]}>
        <SymbolView name={icon} size={touch.icon} tintColor={selected ? color.accent : color.text} />
      </View>
      <Text style={[styles.label, selected ? styles.labelOn : styles.labelOff]}>{label}</Text>
      <View style={[styles.dot, changed ? styles.dotOn : null]} />
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  base: { alignItems: 'center', gap: space.xs, minWidth: touch.min + space.md, paddingVertical: space.xs },
  pressed: { opacity: 0.7 },
  icon: { width: touch.min, height: touch.min, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', borderWidth: line.hairline },
  iconOn: { borderColor: color.accent, backgroundColor: color.surfaceRaised },
  iconOff: { borderColor: color.border, backgroundColor: color.surface },
  label: { fontSize: font.size.caption },
  labelOn: { color: color.accentText, fontWeight: font.weight.bold },
  labelOff: { color: color.textMuted, fontWeight: font.weight.regular },
  dot: { width: space.xs, height: space.xs, borderRadius: radius.pill, backgroundColor: color.transparent },
  dotOn: { backgroundColor: color.accent },
});
