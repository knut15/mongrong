import { SymbolView, type SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

export type TabItem<K extends string> = { key: K; label: string; icon?: SFSymbol };

export type TabBarProps<K extends string> = {
  tabs: readonly TabItem<K>[];
  selected: K;
  onSelect: (key: K) => void;
  /** small: 내용 폭만 차지하는 작은 전환(필름·레시피). 기본은 화면 폭을 채우는 아래 탭 줄 */
  size?: 'large' | 'small';
};

const SMALL_HEIGHT = space.xl + space.xs;
const SMALL_SLOP = (touch.min - SMALL_HEIGHT) / 2;

/**
 * 탭 줄(tab-polish REQ-001). 둥근 묶음 안에 칸을 두고 고른 칸만 밝은 바탕으로 띄운다.
 * 스크린리더에는 탭 막대와 선택 상태로 읽힌다.
 */
export function TabBar<K extends string>({ tabs, selected, onSelect, size = 'large' }: TabBarProps<K>) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  const small = size === 'small';
  return (
    // iOS는 tabbar 역할만 탭 막대 특성(UIAccessibilityTraitTabBar)으로 연결한다. tablist·tab은 iOS에서 특성이 없다
    <View accessibilityRole="tabbar" style={[styles.bar, small ? styles.barSmall : null]}>
      {tabs.map((tab) => {
        const on = tab.key === selected;
        return (
          <Pressable
            key={tab.key}
            role="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(tab.key)}
            hitSlop={small ? { top: SMALL_SLOP, bottom: SMALL_SLOP } : undefined}
            style={({ pressed }) => [styles.tab, small ? styles.tabSmall : styles.tabLarge, on && styles.tabOn, pressed && styles.pressed]}
          >
            {tab.icon ? <SymbolView name={tab.icon} size={font.size.label} tintColor={on ? color.accent : color.textMuted} /> : null}
            <Text style={[small ? styles.labelSmall : styles.label, on ? styles.labelOn : styles.labelOff]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    bar: {
      flexDirection: 'row',
      gap: space.xs,
      padding: space.xs,
      borderRadius: radius.pill,
      borderWidth: line.hairline,
      borderColor: color.border,
      backgroundColor: color.surface,
    },
    barSmall: { alignSelf: 'flex-start', padding: space.xs - line.hairline },
    tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.xs + line.focus, borderRadius: radius.pill },
    tabLarge: { flex: 1, minHeight: touch.min },
    tabSmall: { minHeight: SMALL_HEIGHT, paddingHorizontal: space.md + line.focus },
    tabOn: { backgroundColor: color.surfaceRaised },
    pressed: { opacity: 0.7 },
    label: { fontSize: font.size.body },
    labelSmall: { fontSize: font.size.caption + line.hairline },
    labelOn: { color: color.text, fontWeight: font.weight.bold },
    labelOff: { color: color.textMuted, fontWeight: font.weight.regular },
  });
