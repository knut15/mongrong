import { memo, useEffect, useRef, useState } from 'react';
import { StyleSheet, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

import { line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type FocusPadProps = {
  /** 초점 위치(패드 안 0..1) */
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
};

/** 격자 점 간격 */
const GRID = space.lg;
/** 십자 점선의 점 간격 */
const DASH = space.sm - line.focus;
const DOT = touch.icon + line.focus;
const RING = space.xs + line.focus;
/** 손을 뗀 뒤 옅어지기까지 */
export const FOCUS_PAD_REST_MS = 1500;
/** 스크린리더 동작 한 번에 옮기는 양 */
const STEP = 0.05;

const unit = (v: number) => Math.min(1, Math.max(0, v));
const percent = (v: number) => Math.round(unit(v) * 100);

/**
 * 접사 초점 패드(toy-macro-lens-wide REQ-003). 사진 위에 겹쳐 두고, 끌거나 누른 자리를 초점으로 알린다.
 * 점 격자와 흰 점, 흰 점을 지나는 가로·세로 점선으로 이루어진다. 손을 떼고 잠시 뒤 옅어진다.
 * 스크린리더에는 조절 요소로 읽히고 왼쪽·오른쪽·위·아래 동작으로 초점을 옮긴다.
 */
export function FocusPad({ x, y, onChange }: FocusPadProps) {
  const styles = useThemedStyles(makeStyles);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [resting, setResting] = useState(false);
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 누른 자리(패드 안 좌표)와 그때의 화면 좌표. 끄는 동안은 화면 좌표의 차이로 따라간다
  const start = useRef({ lx: 0, ly: 0, px: 0, py: 0 });
  useEffect(() => () => clearTimeout(rest.current ?? undefined), []);

  const wake = () => {
    clearTimeout(rest.current ?? undefined);
    setResting(false);
  };
  const settle = () => {
    clearTimeout(rest.current ?? undefined);
    rest.current = setTimeout(() => setResting(true), FOCUS_PAD_REST_MS);
  };
  const moveTo = (lx: number, ly: number) => {
    if (size.width && size.height) onChange(unit(lx / size.width), unit(ly / size.height));
  };
  const onGrant = (e: GestureResponderEvent) => {
    const { locationX, locationY, pageX, pageY } = e.nativeEvent;
    start.current = { lx: locationX, ly: locationY, px: pageX, py: pageY };
    wake();
    moveTo(locationX, locationY);
    // 사진 쪽의 가로 넘김(스크롤)이 손가락을 가져가지 않게 한다
    return true;
  };
  const onMove = (e: GestureResponderEvent) => {
    const s = start.current;
    moveTo(s.lx + e.nativeEvent.pageX - s.px, s.ly + e.nativeEvent.pageY - s.py);
  };

  const cx = unit(x) * size.width;
  const cy = unit(y) * size.height;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="초점 위치"
      accessibilityHint="끌거나 누른 자리에 초점을 맞춥니다"
      accessibilityValue={{ text: `가로 ${percent(x)}%, 세로 ${percent(y)}%` }}
      accessibilityActions={[
        { name: 'increment', label: '오른쪽으로' },
        { name: 'decrement', label: '왼쪽으로' },
        { name: 'up', label: '위로' },
        { name: 'down', label: '아래로' },
      ]}
      onAccessibilityAction={(e) => {
        const move: Record<string, [number, number]> = { increment: [STEP, 0], decrement: [-STEP, 0], up: [0, -STEP], down: [0, STEP] };
        const [dx, dy] = move[e.nativeEvent.actionName] ?? [0, 0];
        onChange(unit(x + dx), unit(y + dy));
      }}
      onLayout={(e: LayoutChangeEvent) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      onStartShouldSetResponder={() => true}
      onResponderGrant={onGrant}
      onResponderMove={onMove}
      onResponderRelease={settle}
      onResponderTerminate={settle}
      onResponderTerminationRequest={() => false}
      testID="focus-pad"
      style={[styles.pad, resting ? styles.resting : null]}
    >
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.shade]} />
      <Grid width={size.width} height={size.height} />
      <Cross length={size.width} at={cx} fixed={cy} horizontal />
      <Cross length={size.height} at={cy} fixed={cx} horizontal={false} />
      <View pointerEvents="none" testID="focus-pad-ring" style={[styles.ring, { left: cx - DOT / 2 - RING, top: cy - DOT / 2 - RING }]} />
      <View pointerEvents="none" testID="focus-pad-dot" style={[styles.dot, { left: cx - DOT / 2, top: cy - DOT / 2 }]} />
    </View>
  );
}

const Grid = memo(function Grid({ width, height }: { width: number; height: number }) {
  const styles = useThemedStyles(makeStyles);
  const cols = Math.floor(width / GRID);
  const rows = Math.floor(height / GRID);
  if (cols < 1 || rows < 1) return null;
  const left = (width - (cols - 1) * GRID) / 2;
  const top = (height - (rows - 1) * GRID) / 2;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: cols * rows }, (_, i) => (
        <View key={i} style={[styles.gridDot, { left: left + (i % cols) * GRID - line.hairline, top: top + Math.floor(i / cols) * GRID - line.hairline }]} />
      ))}
    </View>
  );
});

/** 흰 점을 지나는 점선 한 줄. 흰 점 안을 지나는 점은 더 옅다 */
function Cross({ length, at, fixed, horizontal }: { length: number; at: number; fixed: number; horizontal: boolean }) {
  const styles = useThemedStyles(makeStyles);
  const count = Math.floor(length / DASH);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: count }, (_, i) => {
        const p = i * DASH + DASH / 2;
        const inside = Math.abs(p - at) <= DOT / 2;
        const place = horizontal ? { left: p - line.hairline, top: fixed - line.hairline } : { left: fixed - line.hairline, top: p - line.hairline };
        return <View key={i} style={[styles.dash, inside ? styles.dashInside : null, place]} />;
      })}
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    pad: { flex: 1, borderRadius: radius.lg, borderWidth: line.hairline, borderColor: color.divider, overflow: 'hidden' },
    resting: { opacity: 0.35 },
    shade: { backgroundColor: color.scrim, opacity: 0.4 },
    gridDot: { position: 'absolute', width: line.focus, height: line.focus, borderRadius: radius.pill, backgroundColor: color.onScrim, opacity: 0.35 },
    // 불투명도: 점선 0.3, 흰 점 안의 점선 0.1, 흰 점 0.4(아래 그림자), 둘레 링 0.2 (2026-11-20 사용자 지정)
    dash: { position: 'absolute', width: line.focus, height: line.focus, borderRadius: radius.pill, backgroundColor: color.onScrim, opacity: 0.3 },
    dashInside: { opacity: 0.1 },
    ring: { position: 'absolute', width: DOT + RING * 2, height: DOT + RING * 2, borderRadius: radius.pill, borderWidth: RING, borderColor: color.onScrim, opacity: 0.2 },
    dot: {
      position: 'absolute',
      width: DOT,
      height: DOT,
      borderRadius: radius.pill,
      backgroundColor: color.onScrim,
      opacity: 0.4,
      shadowColor: color.scrim,
      shadowOpacity: 1,
      shadowRadius: space.xs,
      shadowOffset: { width: 0, height: line.focus },
    },
  });
