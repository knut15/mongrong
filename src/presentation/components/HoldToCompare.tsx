import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, radius, space } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type HoldToCompareProps = {
  /** 지금 원본을 보여 주는 중인지 */
  showingOriginal: boolean;
  onChange: (showingOriginal: boolean) => void;
  /** 보정된 사진의 이름(스크린리더). 예: "몽롱 필름을 입힌 사진" */
  accessibilityLabel: string;
  children: ReactNode;
};

/**
 * 사진을 누르고 있는 동안 원본, 떼면 보정 결과(hold-original REQ-001).
 * 스크린리더는 길게 누르기가 어려워 활성화(두 번 탭)로 원본과 보정을 번갈아 바꾼다(REQ-002).
 */
export function HoldToCompare({ showingOriginal, onChange, accessibilityLabel, children }: HoldToCompareProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      role="button"
      accessibilityLabel={showingOriginal ? '원본 사진' : accessibilityLabel}
      accessibilityHint="누르고 있으면 원본을 보여 줍니다. 스크린리더에서는 두 번 탭해 원본과 보정을 바꿉니다"
      accessibilityState={{ selected: showingOriginal }}
      accessibilityActions={[{ name: 'activate' }]}
      onAccessibilityAction={(e) => {
        if (e.nativeEvent.actionName === 'activate') onChange(!showingOriginal);
      }}
      // 사진을 밀어 지도로 넘길 때 원본이 깜박이지 않게, 누른 채 잠깐 머물러야 원본으로 바꾼다(photo-map REQ-002)
      unstable_pressDelay={HOLD_DELAY_MS}
      onPressIn={() => onChange(true)}
      onPressOut={() => onChange(false)}
      style={styles.area}
    >
      {children}
      {showingOriginal ? (
        <View pointerEvents="none" style={styles.badgeWrap}>
          <Text style={styles.badge}>원본</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export const HOLD_DELAY_MS = 120;

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    area: { flex: 1 },
    badgeWrap: { position: 'absolute', top: space.md, left: space.md },
    badge: {
      overflow: 'hidden',
      color: color.onScrim,
      backgroundColor: color.scrim,
      borderRadius: radius.pill,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
      fontSize: font.size.caption,
      lineHeight: font.lineHeight.caption,
      fontWeight: font.weight.bold,
    },
  });
