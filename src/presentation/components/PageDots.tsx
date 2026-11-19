import { Pressable, StyleSheet, View } from 'react-native';

import { radius, space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type PageDotsProps<K extends string> = {
  /** label은 스크린리더 이름. 예: "사진 보기" */
  pages: readonly { key: K; label: string }[];
  selected: K;
  onSelect: (key: K) => void;
};

/**
 * 넘기는 페이지의 위치 점(photo-map REQ-002). 점을 누르면 그 페이지로 간다.
 * 스크린리더 사용자는 밀기 대신 이 버튼으로 페이지를 바꾼다.
 */
export function PageDots<K extends string>({ pages, selected, onSelect }: PageDotsProps<K>) {
  const styles = useThemedStyles(makeStyles);
  return (
    <View style={styles.row}>
      {pages.map((page) => {
        const on = page.key === selected;
        return (
          <Pressable
            key={page.key}
            role="button"
            accessibilityLabel={page.label}
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(page.key)}
            // 점 사이를 좁히려고 버튼 폭은 24pt, 좌우 hitSlop으로 누를 폭 44pt를 맞춘다(photo-info REQ-003)
            hitSlop={HIT_SLOP}
            style={styles.target}
          >
            <View style={[styles.dot, on ? styles.dotOn : styles.dotOff]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const HIT_SLOP = { left: (touch.min - space.xl) / 2, right: (touch.min - space.xl) / 2 };

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    row: { flexDirection: 'row', justifyContent: 'center' },
    target: { width: space.xl, minHeight: touch.min, alignItems: 'center', justifyContent: 'center' },
    dot: { height: space.sm, borderRadius: radius.pill },
    dotOn: { width: space.lg, backgroundColor: color.accent },
    dotOff: { width: space.sm, backgroundColor: color.textMuted },
  });
