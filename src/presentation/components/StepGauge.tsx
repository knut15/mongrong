import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, type GestureResponderEvent } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type StepGaugeProps = {
  /** 무엇의 단계인지(스크린리더 이름). 화면에는 이름을 쓰지 않고 단계 숫자만 가운데에 보인다. 예: "흐림 정도" */
  label: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
const BAR = line.focus + line.hairline;
const BAR_MIN = space.md + line.focus;
const BAR_MAX = space.xl;

/**
 * 몇 단계 중 하나를 − / + 로 고르는 게이지(toy-macro-lens-wide REQ-003, 접사 흐림 정도).
 * 눈금 위를 좌우로 끌거나 누르면 그 자리의 단계가 된다(2026-11-20 "좌우 드래그로 강도를 선택").
 * 켜진 칸은 강조색이고 뒤로 갈수록 길다. 스크린리더에는 조절 요소로 한 단계씩 바뀐다.
 */
export function StepGauge({ label, value, onChange, min = 1, max = 10 }: StepGaugeProps) {
  const styles = useThemedStyles(makeStyles);
  const now = clamp(Math.round(value), min, max);
  const set = (next: number) => {
    const v = clamp(next, min, max);
    if (v !== now) onChange(v);
  };
  // 눈금 폭 안에서 누른 자리(끄는 동안은 화면 좌표의 차이로 따라간다)를 단계로 바꾼다
  const [width, setWidth] = useState(0);
  const start = useRef({ lx: 0, px: 0 });
  const pick = (lx: number) => {
    if (width > 0) set(min + Math.round((Math.min(width, Math.max(0, lx)) / width) * (max - min)));
  };
  const onGrant = (e: GestureResponderEvent) => {
    start.current = { lx: e.nativeEvent.locationX, px: e.nativeEvent.pageX };
    pick(e.nativeEvent.locationX);
  };
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i);
  return (
    <View style={styles.wrap}>
      <Text style={styles.value} testID="step-value">
        {now}
      </Text>
      <View style={styles.row}>
        <Pressable role="button" accessibilityLabel={`${label} 줄이기`} accessibilityState={{ disabled: now <= min }} disabled={now <= min} onPress={() => set(now - 1)} style={({ pressed }) => [styles.end, pressed && styles.pressed]}>
          <Text style={[styles.sign, now <= min ? styles.signOff : null]}>−</Text>
        </Pressable>
        <View
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          accessibilityValue={{ min, max, now, text: `${now}단계` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => set(now + (e.nativeEvent.actionName === 'increment' ? 1 : -1))}
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          onStartShouldSetResponder={() => true}
          onResponderGrant={onGrant}
          onResponderMove={(e) => pick(start.current.lx + e.nativeEvent.pageX - start.current.px)}
          onResponderTerminationRequest={() => false}
          style={styles.bars}
        >
          {steps.map((s, i) => (
            <View key={s} pointerEvents="none" testID={s <= now ? 'step-on' : 'step-off'} style={[styles.bar, s <= now ? [styles.on, { height: BAR_MIN + ((BAR_MAX - BAR_MIN) * i) / Math.max(1, steps.length - 1) }] : styles.off]} />
          ))}
        </View>
        <Pressable role="button" accessibilityLabel={`${label} 늘리기`} accessibilityState={{ disabled: now >= max }} disabled={now >= max} onPress={() => set(now + 1)} style={({ pressed }) => [styles.end, pressed && styles.pressed]}>
          <Text style={[styles.sign, now >= max ? styles.signOff : null]}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    wrap: { paddingTop: space.xs + line.focus, paddingHorizontal: space.sm, borderRadius: radius.lg - line.focus, borderWidth: line.hairline, borderColor: color.border, backgroundColor: color.surface },
    value: { color: color.text, fontSize: font.size.body, lineHeight: font.lineHeight.body, fontWeight: font.weight.bold, textAlign: 'center', fontVariant: ['tabular-nums'] },
    // 버튼은 44pt를 지키고, 숫자와 겹치지 않는 만큼만 위로 당겨 카드를 낮춘다
    row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: -space.sm },
    end: { width: touch.min, height: touch.min, alignItems: 'center', justifyContent: 'center' },
    pressed: { opacity: 0.6 },
    sign: { color: color.text, fontSize: font.size.title, lineHeight: font.lineHeight.title },
    signOff: { color: color.border },
    bars: { flex: 1, height: touch.min, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', paddingVertical: space.sm },
    bar: { width: BAR, borderRadius: radius.sm },
    on: { backgroundColor: color.accent },
    off: { height: BAR_MIN, backgroundColor: color.border },
  });
