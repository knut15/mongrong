import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, StyleSheet, Text } from 'react-native';

import { font, line, radius, space } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type ToastProps = {
  message: string;
  /** 사라진 뒤 부른다(화면이 토스트 상태를 지운다) */
  onHide: () => void;
  /** 화면 아래에서 띄울 거리. 아래 탭·버튼을 가리지 않게 화면이 정한다 */
  bottom: number;
  /** 보이는 시간(ms) */
  duration?: number;
};

export const TOAST_DURATION = 2500;
const FADE = 220;

/**
 * 잠깐 떴다 사라지는 알림(toast REQ-001). 알리기만 하는 메시지(저장 완료, 카메라 없음)에만 쓴다.
 * 버튼이 있는 안내는 Notice를 쓴다: 토스트는 저절로 사라져 누를 시간을 보장하지 못한다.
 * 터치를 막지 않고, 스크린리더에는 상태 메시지로 읽힌다(iOS는 live region이 없어 직접 읽어 준다).
 */
export function Toast({ message, onHide, bottom, duration = TOAST_DURATION }: ToastProps) {
  const styles = useThemedStyles(makeStyles);
  const [opacity] = useState(() => new Animated.Value(0));
  const hide = useRef(onHide);
  useEffect(() => {
    hide.current = onHide;
  }, [onHide]);

  // 나타날 때 아래에서 살짝 튀어 오르며 커지고, 사라질 때 아래로 내려가며 흐려진다.
  // iOS "동작 줄이기"가 켜져 있으면 움직임 없이 흐려지기만 한다
  const [rise] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let reduce = false;
    AccessibilityInfo.announceForAccessibility(message);
    void AccessibilityInfo.isReduceMotionEnabled().then((on) => {
      reduce = on;
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: FADE, useNativeDriver: true }),
        on ? Animated.timing(rise, { toValue: 1, duration: 0, useNativeDriver: true }) : Animated.spring(rise, { toValue: 1, friction: 6, tension: 120, useNativeDriver: true }),
      ]).start();
    });
    const fadeOut = setTimeout(() => {
      Animated.parallel([
        Animated.timing(opacity, { toValue: 0, duration: FADE, useNativeDriver: true }),
        Animated.timing(rise, { toValue: reduce ? 1 : 0, duration: FADE, useNativeDriver: true }),
      ]).start();
    }, duration - FADE);
    const done = setTimeout(() => hide.current(), duration);
    return () => {
      clearTimeout(fadeOut);
      clearTimeout(done);
    };
  }, [message, duration, opacity, rise]);
  const translateY = rise.interpolate({ inputRange: [0, 1], outputRange: [space.lg, 0] });
  const scale = rise.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] });

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { bottom, opacity, transform: [{ translateY }, { scale }] }]}>
      <Text role="status" accessibilityLiveRegion="polite" style={styles.toast}>
        {message}
      </Text>
    </Animated.View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: space.lg },
    toast: {
      overflow: 'hidden',
      color: color.text,
      backgroundColor: color.surfaceRaised,
      borderColor: color.border,
      borderWidth: line.hairline,
      borderRadius: radius.lg,
      paddingHorizontal: space.lg,
      paddingVertical: space.md,
      fontSize: font.size.body,
      lineHeight: font.lineHeight.body,
      textAlign: 'center',
    },
  });
