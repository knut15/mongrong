import { SymbolView, type SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { usePalette, useThemedStyles, type Palette } from '../theme';

export type ChoiceGroupProps<K extends string> = {
  /** 묶음 이름. 스크린리더가 먼저 읽고, 화면에도 위에 보인다. 예: "프레임" */
  label: string;
  /** icon이 있으면 글자 대신 아이콘만 보이고, label은 스크린리더 이름으로 쓴다 */
  options: readonly { key: K; label: string; icon?: SFSymbol }[];
  selected: K;
  onSelect: (key: K) => void;
};

/**
 * 여럿 중 하나 고르기(edit-info-frames REQ-003, 프레임: 없음·카메라·와이드).
 * 같은 폭 버튼을 한 줄로 두고, 스크린리더에는 radio와 checked 상태로 알린다.
 */
export function ChoiceGroup<K extends string>({ label, options, selected, onSelect }: ChoiceGroupProps<K>) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  return (
    <View role="radiogroup" accessibilityLabel={label} style={styles.group}>
      <Text style={styles.title}>{label}</Text>
      <View style={styles.row}>
        {options.map((option) => {
          const on = option.key === selected;
          return (
            <Pressable
              key={option.key}
              role="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ checked: on }}
              onPress={() => onSelect(option.key)}
              style={({ pressed }) => [styles.option, on ? styles.on : styles.off, pressed && styles.pressed]}
            >
              {option.icon ? (
                <SymbolView name={option.icon} size={touch.icon} tintColor={on ? color.accentText : color.textMuted} />
              ) : (
                <Text style={[styles.label, on ? styles.labelOn : styles.labelOff]}>{option.label}</Text>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    group: { gap: space.sm },
    title: { fontSize: font.size.caption, lineHeight: font.lineHeight.caption, color: color.textMuted },
    row: { flexDirection: 'row', gap: space.sm },
    option: { flex: 1, minHeight: touch.min, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.sm },
    on: { backgroundColor: color.selectedTint, borderWidth: line.focus, borderColor: color.accent },
    off: { backgroundColor: color.surface, borderWidth: line.hairline, borderColor: color.border },
    pressed: { opacity: 0.8 },
    label: { fontSize: font.size.body },
    labelOn: { color: color.accentText, fontWeight: font.weight.bold },
    labelOff: { color: color.textMuted, fontWeight: font.weight.regular },
  });
