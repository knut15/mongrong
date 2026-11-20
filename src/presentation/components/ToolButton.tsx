import { SymbolView, type SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

export type ToolButtonProps = {
  label: string;
  icon: SFSymbol;
  selected: boolean;
  /** 도구: 값을 직접 바꿨는지. 효과: 켜져 있는지. 타일 오른쪽 위 점과 강조색 아이콘으로 표시한다 */
  changed: boolean;
  onPress: () => void;
  /** tool(기본): 편집 도구, 바뀐 값은 "조정됨"으로 읽힌다. switch: 켜고 끄는 효과, checked 상태로 읽힌다(tab-polish REQ-004) */
  kind?: 'tool' | 'switch';
};

export const TILE = touch.min + space.md;

/** 아이콘 타일 하나(편집 도구, 이펙트). 고른 타일은 강조색 테두리와 selected, 바뀐·켠 상태는 점으로 알린다 */
export function ToolButton({ label, icon, selected, changed, onPress, kind = 'tool' }: ToolButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  const isSwitch = kind === 'switch';
  return (
    <Pressable
      role={isSwitch ? 'switch' : 'button'}
      accessibilityLabel={!isSwitch && changed ? `${label}, 조정됨` : label}
      accessibilityState={isSwitch ? { checked: changed, selected } : { selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.base, pressed && styles.pressed]}
    >
      <View style={[styles.icon, selected ? styles.iconOn : styles.iconOff]}>
        <SymbolView name={icon} size={touch.icon + line.focus} tintColor={selected || changed ? color.accent : color.textMuted} />
        <View testID={changed ? 'tile-dot-on' : 'tile-dot-off'} style={[styles.dot, changed ? styles.dotOn : null]} />
      </View>
      <Text numberOfLines={1} style={[styles.label, selected ? styles.labelOn : styles.labelOff]}>
        {label}
      </Text>
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    base: { alignItems: 'center', gap: space.xs + line.hairline, minWidth: TILE },
    pressed: { opacity: 0.7 },
    icon: { width: TILE, height: TILE, borderRadius: radius.lg - line.focus, alignItems: 'center', justifyContent: 'center' },
    iconOn: { borderWidth: line.focus, borderColor: color.accent, backgroundColor: color.selectedTint },
    iconOff: { borderWidth: line.hairline, borderColor: color.border, backgroundColor: color.surface },
    label: { fontSize: font.size.caption, lineHeight: font.lineHeight.caption },
    labelOn: { color: color.text, fontWeight: font.weight.bold },
    labelOff: { color: color.textMuted, fontWeight: font.weight.regular },
    dot: { position: 'absolute', top: space.xs + line.focus, right: space.xs + line.focus, width: space.xs + line.focus, height: space.xs + line.focus, borderRadius: radius.pill, backgroundColor: color.transparent },
    dotOn: { backgroundColor: color.accent },
  });
