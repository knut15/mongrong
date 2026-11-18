import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton, ThemeOption } from '../components';
import { font, space } from '../theme/tokens';
import { THEMES, useThemedStyles, type Palette, type Theme, type ThemeId } from '../theme';

export type ThemeScreenProps = {
  themeId: ThemeId;
  onSelect: (theme: Theme) => void;
  onClose: () => void;
};

/** 색 테마 고르기(themes REQ-002). 고르면 바로 앱 전체 색이 바뀐다 */
export function ThemeScreen({ themeId, onSelect, onClose }: ThemeScreenProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton icon="chevron.left" label="뒤로" onPress={onClose} />
        <Text role="heading" style={styles.title}>
          테마
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {THEMES.map((theme) => (
          <ThemeOption key={theme.id} theme={theme} selected={theme.id === themeId} onPress={() => onSelect(theme)} />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: color.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm },
    title: { color: color.text, fontSize: font.size.title, lineHeight: font.lineHeight.title, fontWeight: font.weight.bold },
    list: { gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.xl },
  });
