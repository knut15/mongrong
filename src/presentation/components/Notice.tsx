import { StyleSheet, Text, View } from 'react-native';

import { font, line, radius, space } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';
import { Button } from './Button';

export type NoticeProps = {
  tone: 'info' | 'error' | 'permission';
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

/** 저장 완료(info), 다시 시도(error), 권한 안내(permission) 알림. 오류·권한은 alert로 바로 읽힌다 */
export function Notice({ tone, message, actionLabel, onAction }: NoticeProps) {
  const styles = useThemedStyles(makeStyles);
  const urgent = tone !== 'info';
  return (
    <View style={[styles.box, tone === 'error' ? styles.error : tone === 'permission' ? styles.permission : styles.info]}>
      {/* 역할은 문구에 둔다. 상자 전체를 하나의 접근성 요소로 묶으면 안의 버튼에 따로 갈 수 없다 */}
      <Text role={urgent ? 'alert' : 'status'} accessibilityLiveRegion={urgent ? 'assertive' : 'polite'} style={styles.message}>
        {message}
      </Text>
      {actionLabel && onAction ? <Button label={actionLabel} variant="ghost" onPress={onAction} /> : null}
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  box: { borderRadius: radius.md, borderWidth: line.hairline, padding: space.lg, gap: space.md, backgroundColor: color.surface },
  info: { borderColor: color.border },
  error: { borderColor: color.danger },
  permission: { borderColor: color.accent },
  message: { color: color.text, fontSize: font.size.body, lineHeight: font.lineHeight.body },
});
