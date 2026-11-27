import { Pressable, StyleSheet, Text } from 'react-native';

import { font, frameSwatch, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type ColorSwatchProps = {
  /** 어느 색인지. 원의 채움과 글자 색은 테마와 상관없는 frameSwatch 토큰이다 */
  tone: keyof typeof frameSwatch;
  /** 원 가운데 한 글자. 예: "W" */
  mark: string;
  /** 스크린리더 이름. 예: "흰색 배경" */
  label: string;
  selected: boolean;
  onPress: () => void;
};

const DIAMETER = space.xxl;
const SLOP = (touch.min - DIAMETER) / 2;

/** 원형 색 버튼(frame-strip REQ-003). 보이는 원은 32pt, hitSlop으로 터치 44pt. radiogroup 안에서 쓴다 */
export function ColorSwatch({ tone, mark, label, selected, onPress }: ColorSwatchProps) {
  const styles = useThemedStyles(makeStyles);
  const { fill, mark: markColor } = frameSwatch[tone];
  return (
    <Pressable
      role="radio"
      accessibilityLabel={label}
      accessibilityState={{ checked: selected }}
      hitSlop={SLOP}
      onPress={onPress}
      style={({ pressed }) => [styles.base, { backgroundColor: fill }, selected ? styles.selected : styles.idle, pressed && styles.pressed]}
    >
      <Text style={[styles.mark, { color: markColor }]}>{mark}</Text>
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    base: { width: DIAMETER, height: DIAMETER, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
    idle: { borderWidth: line.hairline, borderColor: color.border },
    selected: { borderWidth: line.focus, borderColor: color.accent },
    pressed: { opacity: 0.8 },
    mark: { fontSize: font.size.caption, fontWeight: font.weight.bold },
  });
