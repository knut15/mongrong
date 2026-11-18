import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { StyleSheet, Text, View, type GestureResponderEvent, type LayoutChangeEvent } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

export type CompareSliderProps = {
  /** 구분선 위치(미리보기 폭 기준 0..1) */
  value: number;
  onChange: (value: number) => void;
  /** 사진 가로/세로 비율. 사진은 영역 가운데에 맞춰 보이고, 선은 사진 위아래 빈 공간의 절반만큼만 밖으로 나간다(compare-line REQ-002) */
  photoAspect?: number;
};

/** 선이 영역 위·아래에서 들어오는 거리: 사진 밖 빈 공간(한쪽)의 절반 */
export function dividerInset(width: number, height: number, photoAspect?: number): number {
  if (!(width > 0) || !(height > 0) || !photoAspect || !(photoAspect > 0)) return 0;
  const photoHeight = Math.min(height, width / photoAspect);
  return (height - photoHeight) / 4;
}

/** 손가락 위치(locationX)를 구분선 위치로 바꾼다(0..1로 자른다) */
export function splitAt(locationX: number, width: number): number {
  if (!(width > 0)) return 0.5;
  return Math.min(1, Math.max(0, locationX / width));
}

const STEP = 0.1;
/** 라벨 하나가 들어갈 최소 폭 */
const LABEL_ROOM = touch.min + space.lg;

/**
 * 좌우 원본 비교의 구분선(compare-gauge REQ-001). 미리보기 위에 겹쳐 놓는다.
 * 왼쪽은 원본, 오른쪽은 보정 결과다. 누르거나 끄는 곳으로 선이 따라오고, 스크린리더는 10%씩 옮긴다.
 */
export function CompareSlider({ value, onChange, photoAspect }: CompareSliderProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const inset = dividerInset(width, height, photoAspect);
  // 손잡이·선·라벨은 pointerEvents none이라 터치 대상은 늘 이 겹침 View이고, locationX는 이 View 기준이다
  const follow = (e: GestureResponderEvent) => onChange(splitAt(e.nativeEvent.locationX, width));
  const percent = Math.round(value * 100);
  const x = value * width;

  return (
    <View
      style={StyleSheet.absoluteFill}
      onLayout={(e: LayoutChangeEvent) => setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="원본 비교 구분선"
      accessibilityHint="왼쪽은 원본, 오른쪽은 보정한 사진입니다"
      accessibilityValue={{ min: 0, max: 100, now: percent, text: `원본 ${percent}%` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => onChange(Math.min(1, Math.max(0, value + (e.nativeEvent.actionName === 'increment' ? STEP : -STEP))))}
      testID="compare-slider"
      onStartShouldSetResponder={() => true}
      onMoveShouldSetResponder={() => true}
      onResponderTerminationRequest={() => false}
      onResponderGrant={follow}
      onResponderMove={follow}
    >
      <View pointerEvents="none" testID="compare-divider" style={[styles.line, { left: x - line.hairline / 2, top: inset, bottom: inset }]} />
      <View pointerEvents="none" style={[styles.handle, { left: x - touch.min / 2 }]}>
        <SymbolView name="arrow.left.and.right" size={touch.icon} tintColor={color.bg} />
      </View>
      {/* 라벨은 선 양옆에 두고, 그쪽 공간이 라벨보다 좁으면 숨긴다(끝에서 잘리지 않게) */}
      {x > LABEL_ROOM ? (
        <Text pointerEvents="none" style={[styles.tag, styles.labelLeft, { right: width - x + space.sm }]}>
          원본
        </Text>
      ) : null}
      {width - x > LABEL_ROOM ? (
        <Text pointerEvents="none" style={[styles.tag, styles.labelRight, { left: x + space.sm }]}>
          보정
        </Text>
      ) : null}
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  line: { position: 'absolute', width: line.hairline, backgroundColor: color.divider },
  handle: {
    position: 'absolute',
    top: '50%',
    marginTop: -touch.min / 2,
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    backgroundColor: color.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  labelLeft: { position: 'absolute', top: '50%', marginTop: touch.min / 2 + space.sm },
  labelRight: { position: 'absolute', top: '50%', marginTop: touch.min / 2 + space.sm },
  tag: {
    color: color.text,
    fontSize: font.size.caption,
    fontWeight: font.weight.medium,
    backgroundColor: color.scrim,
    paddingHorizontal: space.sm,
    paddingVertical: space.xs,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
});
