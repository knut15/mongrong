import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

export type ShareButtonProps = {
  /** 글자가 없으므로 스크린리더 이름은 꼭 준다 */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  /** 진행 중이면 누를 수 없고 스크린리더에 busy로 알린다 */
  loading?: boolean;
};

const SIZE = touch.min + space.sm - line.focus;
const GLYPH = touch.icon + line.focus;
const NODE = space.sm - line.hairline;
// 왼쪽 원과 오른쪽 위·아래 원의 중심
const LEFT = { x: NODE / 2, y: GLYPH / 2 };
const RIGHT_X = GLYPH - NODE / 2;
const TOP_Y = NODE / 2;
const BOTTOM_Y = GLYPH - NODE / 2;
const ARM = Math.hypot(RIGHT_X - LEFT.x, LEFT.y - TOP_Y) - NODE;
const ANGLE = (Math.atan2(LEFT.y - TOP_Y, RIGHT_X - LEFT.x) * 180) / Math.PI;

/**
 * 공유 버튼(tab-polish REQ-001). 원 세 개가 선으로 이어진 공유 모양을 그린다(SF Symbol에 없는 모양이라 직접 그린다).
 * 둥근 아이콘 버튼이고 비활성·진행 중에는 눌리지 않는다.
 */
export function ShareButton({ label, onPress, disabled = false, loading = false }: ShareButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  const inactive = disabled || loading;
  const arm = (toY: number, sign: 1 | -1) => ({
    left: (LEFT.x + RIGHT_X) / 2 - ARM / 2,
    top: (LEFT.y + toY) / 2 - line.focus / 2,
    transform: [{ rotate: `${sign * ANGLE}deg` }],
  });
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [styles.base, pressed && !inactive && styles.pressed, inactive && styles.inactive]}
    >
      {loading ? (
        <ActivityIndicator color={color.text} />
      ) : (
        <View pointerEvents="none" style={styles.glyph}>
          <View style={[styles.arm, arm(TOP_Y, -1)]} />
          <View style={[styles.arm, arm(BOTTOM_Y, 1)]} />
          <View style={[styles.node, { left: 0, top: LEFT.y - NODE / 2 }]} />
          <View style={[styles.node, { left: GLYPH - NODE, top: 0 }]} />
          <View style={[styles.node, { left: GLYPH - NODE, top: GLYPH - NODE }]} />
        </View>
      )}
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    base: {
      width: SIZE,
      height: SIZE,
      borderRadius: radius.pill,
      borderWidth: line.hairline,
      borderColor: color.border,
      backgroundColor: color.surface,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pressed: { opacity: 0.7 },
    inactive: { opacity: 0.4 },
    glyph: { width: GLYPH, height: GLYPH },
    node: { position: 'absolute', width: NODE, height: NODE, borderRadius: radius.pill, borderWidth: line.focus - line.hairline / 2, borderColor: color.text },
    arm: { position: 'absolute', width: ARM, height: line.focus - line.hairline / 2, borderRadius: radius.pill, backgroundColor: color.text },
  });
