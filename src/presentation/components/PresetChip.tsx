import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type PresetChipProps = {
  name: string;
  selected: boolean;
  onPress: () => void;
  /** 작은 미리보기(없으면 빈 칸) */
  preview?: ReactNode;
  /** 무엇의 칩인지: 필름 프리셋(기본) 또는 레시피(recipes REQ-002). 스크린리더 이름 뒤에 붙는다 */
  kind?: '필름' | '레시피';
  /** 스크린리더 힌트(레시피 설명) */
  hint?: string;
  /** 새로 들어온 필름이면 '새' 표시를 붙인다(toy-macro-lens-wide REQ-002) */
  isNew?: boolean;
};

/** 필름 프리셋 하나(REQ-002). 선택 상태를 selected로 알린다 */
export function PresetChip({ name, selected, onPress, preview, kind = '필름', hint, isNew = false }: PresetChipProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <Pressable
      role="button"
      accessibilityLabel={`${name} ${kind}`}
      accessibilityHint={hint ?? (isNew ? '새로 추가된 필름' : undefined)}
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [styles.thumb, selected ? styles.thumbSelected : styles.thumbIdle, pressed && styles.pressed]}
    >
      {preview}
      {/* 이름은 썸네일 아래쪽에 겹친다(tab-polish REQ-003) */}
      <View pointerEvents="none" style={styles.nameWrap}>
        <Text numberOfLines={1} style={[styles.name, selected ? styles.nameSelected : styles.nameIdle]}>
          {name}
        </Text>
      </View>
      {isNew ? (
        <View pointerEvents="none" style={styles.badge}>
          <Text style={styles.badgeText}>새</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

const THUMB_WIDTH = touch.min + space.xl;
const THUMB_HEIGHT = touch.min * 2;

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  pressed: { opacity: 0.8 },
  thumb: { width: THUMB_WIDTH, height: THUMB_HEIGHT, borderRadius: radius.md + line.focus, overflow: 'hidden', backgroundColor: color.surfaceRaised },
  thumbSelected: { borderWidth: line.focus, borderColor: color.accent },
  thumbIdle: { borderWidth: line.hairline, borderColor: color.border },
  // 줄 높이를 고정해 이름 글자에 따라 칩 높이가 달라지지 않게 한다([필름]·[레시피] 전환 시 흔들림 방지)
  nameWrap: { position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: color.scrim, paddingVertical: space.xs, paddingHorizontal: space.xs },
  name: { fontSize: font.size.caption, lineHeight: font.lineHeight.caption, textAlign: 'center' },
  nameSelected: { color: color.onScrim, fontWeight: font.weight.bold },
  nameIdle: { color: color.onScrim, fontWeight: font.weight.regular },
  badge: { position: 'absolute', top: space.xs, left: space.xs, borderRadius: radius.pill, backgroundColor: color.accentFill, paddingHorizontal: space.xs + line.hairline },
  badgeText: { color: color.onAccent, fontSize: font.size.caption, lineHeight: font.lineHeight.caption, fontWeight: font.weight.bold },
});
