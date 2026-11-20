import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';

import { font, line, radius, space } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type IntensitySliderProps = {
  value: number;
  onChange: (value: number) => void;
  /** 스크린리더 이름. 기본은 필터 강도(0..100). 화면에는 이름을 쓰지 않고 값만 가운데에 보인다(tab-polish REQ-002) */
  label?: string;
  /** 스크린리더 이름. 같은 이름의 버튼이 화면에 있으면 구별되게 따로 준다(예: "밝기 값") */
  accessibilityLabel?: string;
  min?: number;
  max?: number;
  /** 카드 오른쪽 위에 둘 것(편집 도구의 되돌리기) */
  accessory?: ReactNode;
};

/** 눈금 한 칸(값 1)의 폭 */
export const GAUGE_UNIT = space.sm;
const MAJOR_EVERY = 10;
/** 눈금 줄 높이. 카드 전체(값 + 눈금)가 조절 요소라 터치 영역은 44pt를 넘는다 */
const RULER = space.xl + space.sm;

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * 눈금 게이지 카드(compare-gauge REQ-002). 값은 카드 가운데 위에 크게, 가운데 기준선은 고정이고 눈금자를 좌우로 끌어 값을 바꾼다.
 * 스크롤 위치 x는 값 min + x / GAUGE_UNIT에 대응한다. 스크린리더에는 조절 가능한 요소로 1씩 바뀐다.
 */
export function IntensitySlider({ value, onChange, label = '강도', accessibilityLabel, min = 0, max = 100, accessory }: IntensitySliderProps) {
  const styles = useThemedStyles(makeStyles);
  const [width, setWidth] = useState(0);
  const scroll = useRef<ScrollViewInstance>(null);
  // 사용자가 끌고 있거나 손을 뗀 뒤 관성으로 움직이는 중인지. 이때의 스크롤만 값으로 바꾼다.
  // 탭을 오가 게이지가 다시 그려질 때 iOS가 보내는 레이아웃 재배치 스크롤이 값을 바꿔 요동쳤다(gauge-jitter)
  const dragging = useRef(false);
  const momentum = useRef(false);
  const shown = min < 0 && value > 0 ? `+${value}` : `${value}`;

  // 값이 밖에서 바뀌면(프리셋·도구 변경, 되돌리기) 눈금자를 그 위치로 옮긴다. 끄는 중에는 손가락을 따른다
  useEffect(() => {
    if (!dragging.current && !momentum.current && width > 0) scroll.current?.scrollTo({ x: (value - min) * GAUGE_UNIT, animated: false });
  }, [value, min, width]);

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!dragging.current && !momentum.current) return;
    const next = clamp(min + Math.round(e.nativeEvent.contentOffset.x / GAUGE_UNIT), min, max);
    if (next !== value) onChange(next);
  };
  const ticks = Array.from({ length: max - min + 1 }, (_, i) => min + i);

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityValue={{ min, max, now: value, text: shown }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(clamp(value + (e.nativeEvent.actionName === 'increment' ? 1 : -1), min, max))}
      style={styles.wrap}
    >
      <View style={styles.header}>
        <Text style={styles.value} testID="intensity-value">
          {shown}
        </Text>
        {accessory ? <View style={styles.accessory}>{accessory}</View> : null}
      </View>
      <View style={styles.ruler} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
        <ScrollView
          ref={scroll}
          testID="gauge-scroll"
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={GAUGE_UNIT}
          decelerationRate="fast"
          scrollEventThrottle={16}
          contentOffset={{ x: (value - min) * GAUGE_UNIT, y: 0 }}
          contentContainerStyle={[styles.ticks, { paddingHorizontal: width / 2 }]}
          onScroll={onScroll}
          onScrollBeginDrag={() => (dragging.current = true)}
          onScrollEndDrag={() => (dragging.current = false)}
          onMomentumScrollBegin={() => (momentum.current = true)}
          onMomentumScrollEnd={() => (momentum.current = false)}
        >
          {ticks.map((t) => (
            <View key={t} style={styles.cell}>
              <View style={[styles.tick, t % MAJOR_EVERY === 0 ? styles.major : styles.minor, t === 0 && min < 0 ? styles.zero : null]} />
            </View>
          ))}
        </ScrollView>
        <View pointerEvents="none" style={[styles.indicator, { left: width / 2 - line.focus / 2 }]} />
      </View>
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  // 카드는 낮게, 숫자는 작게(2026-11-20 "게이지 영역을 작게 … 높이를 줄이고 텍스트도 작게")
  wrap: { paddingTop: space.xs + line.focus, paddingHorizontal: space.md, borderRadius: radius.lg - line.focus, borderWidth: line.hairline, borderColor: color.border, backgroundColor: color.surface },
  header: { minHeight: font.lineHeight.body, alignItems: 'center', justifyContent: 'center' },
  accessory: { position: 'absolute', right: 0, top: 0 },
  value: { color: color.text, fontSize: font.size.body, lineHeight: font.lineHeight.body, fontWeight: font.weight.bold, fontVariant: ['tabular-nums'] },
  ruler: { height: RULER, justifyContent: 'center' },
  ticks: { alignItems: 'flex-end', height: RULER, paddingBottom: space.xs + line.focus },
  cell: { width: GAUGE_UNIT, alignItems: 'flex-start' },
  tick: { width: line.hairline, backgroundColor: color.textMuted },
  minor: { height: space.sm },
  major: { height: space.md + line.focus, backgroundColor: color.text },
  zero: { backgroundColor: color.accent, width: line.focus },
  indicator: { position: 'absolute', top: space.xs, bottom: space.xs, width: line.focus, borderRadius: line.focus, backgroundColor: color.accent },
});
