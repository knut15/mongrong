import { SymbolView, type SFSymbol } from 'expo-symbols';
import { Pressable, StyleSheet } from 'react-native';

import { line, radius, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

export type IconButtonProps = {
  icon: SFSymbol;
  /** 글자가 없으므로 스크린리더 이름은 꼭 준다 */
  label: string;
  onPress: () => void;
  disabled?: boolean;
  accessibilityHint?: string;
};

/** 아이콘 하나짜리 버튼(icon-reset REQ-001). 44pt 원형, 비활성이면 흐리게 보이고 눌리지 않는다 */
export function IconButton({ icon, label, onPress, disabled = false, accessibilityHint }: IconButtonProps) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  return (
    <Pressable
      role="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.base, pressed && !disabled && styles.pressed, disabled && styles.disabled]}
    >
      <SymbolView name={icon} size={touch.icon} tintColor={color.text} />
    </Pressable>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  base: {
    width: touch.min,
    height: touch.min,
    borderRadius: radius.pill,
    borderWidth: line.hairline,
    borderColor: color.border,
    backgroundColor: color.surfaceRaised,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.7 },
  disabled: { opacity: 0.35 },
});
