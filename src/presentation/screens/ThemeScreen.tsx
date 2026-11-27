import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { IconButton, ThemeOption, Toggle } from '../components';
import { font, space } from '../theme/tokens';
import { THEMES, useThemedStyles, type Palette, type Theme, type ThemeId } from '../theme';

export type ThemeScreenProps = {
  themeId: ThemeId;
  onSelect: (theme: Theme) => void;
  onClose: () => void;
  reportingEnabled: boolean;
  onReportingChange: (next: boolean) => void;
};

/** 설정: 색 테마 고르기(themes REQ-002)와 오류 보고 켜기·끄기(crash-report-toggle REQ-002) */
export function ThemeScreen({ themeId, onSelect, onClose, reportingEnabled, onReportingChange }: ThemeScreenProps) {
  const styles = useThemedStyles(makeStyles);
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.header}>
        <IconButton icon="chevron.left" label="뒤로" onPress={onClose} />
        <Text role="heading" style={styles.title}>
          설정
        </Text>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {THEMES.map((theme) => (
          <ThemeOption key={theme.id} theme={theme} selected={theme.id === themeId} onPress={() => onSelect(theme)} />
        ))}
        <Text role="heading" style={styles.section}>
          개인정보
        </Text>
        <Toggle variant="switch" label="오류 보고 보내기" value={reportingEnabled} onChange={onReportingChange} />
        <Text style={styles.note}>앱 오류 정보를 보내 문제를 고치는 데 써요. 사진과 위치는 보내지 않아요.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: color.bg },
    header: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.sm },
    title: { color: color.text, fontSize: font.size.title, lineHeight: font.lineHeight.title, fontWeight: font.weight.bold },
    section: { marginTop: space.lg, color: color.text, fontSize: font.size.label, fontWeight: font.weight.bold },
    note: { color: color.textMuted, fontSize: font.size.caption, lineHeight: font.lineHeight.caption },
    list: { gap: space.md, paddingHorizontal: space.lg, paddingBottom: space.xl },
  });
