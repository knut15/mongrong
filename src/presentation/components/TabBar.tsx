import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, line, space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type TabItem<K extends string> = { key: K; label: string };

export type TabBarProps<K extends string> = {
  tabs: readonly TabItem<K>[];
  selected: K;
  onSelect: (key: K) => void;
};

/** 편집 화면 아래 탭(필터·이펙트·편집). 스크린리더에는 탭 막대와 선택 상태로 읽힌다 */
export function TabBar<K extends string>({ tabs, selected, onSelect }: TabBarProps<K>) {
  const styles = useThemedStyles(makeStyles);
  return (
    // iOS는 tabbar 역할만 탭 막대 특성(UIAccessibilityTraitTabBar)으로 연결한다. tablist·tab은 iOS에서 특성이 없다
    <View accessibilityRole="tabbar" style={styles.bar}>
      {tabs.map((tab) => {
        const on = tab.key === selected;
        return (
          <Pressable
            key={tab.key}
            role="tab"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: on }}
            onPress={() => onSelect(tab.key)}
            style={({ pressed }) => [styles.tab, on && styles.tabOn, pressed && styles.pressed]}
          >
            <Text style={[styles.label, on ? styles.labelOn : styles.labelOff]}>{tab.label}</Text>
            <View style={[styles.underline, on ? styles.underlineOn : null]} />
          </Pressable>
        );
      })}
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  bar: { flexDirection: 'row', borderTopWidth: line.hairline, borderTopColor: color.border },
  tab: { flex: 1, minHeight: touch.min, alignItems: 'center', justifyContent: 'center', paddingTop: space.sm, gap: space.xs },
  tabOn: { backgroundColor: color.selectedTint },
  pressed: { opacity: 0.7 },
  label: { fontSize: font.size.body },
  labelOn: { color: color.text, fontWeight: font.weight.bold },
  labelOff: { color: color.textMuted, fontWeight: font.weight.regular },
  underline: { height: line.focus, width: space.xl, borderRadius: line.focus, backgroundColor: color.transparent },
  underlineOn: { backgroundColor: color.accent },
});
