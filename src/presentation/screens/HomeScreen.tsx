import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Photo, PickOutcome } from '../../application';
import { Button, IconButton, Toast } from '../components';
import { font, space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';
import { CAMERA_UNAVAILABLE_MESSAGE, problemOf, SourceProblemNotice, type PhotoSource, type SourceProblem } from './SourceProblemNotice';

export type HomeScreenProps = {
  pick: () => Promise<PickOutcome>;
  /** 카메라로 찍기(camera-capture) */
  capture: () => Promise<PickOutcome>;
  onPicked: (photo: Photo) => void;
  onOpenSettings: () => void;
  /** 설정(테마·오류 보고) 화면 열기(themes REQ-002, crash-report-toggle REQ-002) */
  onOpenThemes: () => void;
};

/** 첫 화면(F-1 시작, F-3 권한 거부, F-4 실패, camera-capture) */
export function HomeScreen({ pick, capture, onPicked, onOpenSettings, onOpenThemes }: HomeScreenProps) {
  const styles = useThemedStyles(makeStyles);
  const [busy, setBusy] = useState<PhotoSource | null>(null);
  const [problem, setProblem] = useState<SourceProblem>(null);
  // 카메라 없음은 토스트로(toast REQ-001)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  const start = async (source: PhotoSource) => {
    if (busy) return;
    setBusy(source);
    setProblem(null);
    const outcome = await (source === 'camera' ? capture() : pick());
    setBusy(null);
    if (outcome.kind === 'picked') onPicked(outcome.photo);
    else if (outcome.kind === 'unavailable') setToast((t) => ({ id: (t?.id ?? 0) + 1, message: CAMERA_UNAVAILABLE_MESSAGE }));
    else setProblem(problemOf(outcome, source));
  };

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.topBar}>
        <IconButton icon="gearshape" label="설정" onPress={onOpenThemes} accessibilityHint="테마와 오류 보고를 설정합니다" />
      </View>
      <View style={styles.hero}>
        <Text role="heading" style={styles.title}>
          MONGRONG
        </Text>
        <Text style={styles.subtitle}>사진 한 장에 필름의 결을 입혀요</Text>
      </View>
      <View style={styles.actions}>
        <SourceProblemNotice problem={problem} onOpenSettings={onOpenSettings} onRetry={start} />
        <View style={styles.buttons}>
          <View style={styles.button}>
            <Button label="촬영" variant="ghost" onPress={() => start('camera')} loading={busy === 'camera'} disabled={busy === 'library'} />
          </View>
          <View style={styles.button}>
            <Button label="사진 고르기" onPress={() => start('library')} loading={busy === 'library'} disabled={busy === 'camera'} />
          </View>
        </View>
      </View>
      {toast ? <Toast key={toast.id} message={toast.message} bottom={TOAST_BOTTOM} onHide={() => setToast(null)} /> : null}
    </SafeAreaView>
  );
}

/** [촬영]·[사진 고르기] 버튼 위 */
const TOAST_BOTTOM = touch.min * 2 + space.xl * 2;

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: space.xl, paddingBottom: space.xl },
  topBar: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: space.sm },
  hero: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: space.md },
  title: {
    color: color.text,
    fontSize: font.size.display,
    lineHeight: font.lineHeight.display,
    fontWeight: font.weight.bold,
    letterSpacing: font.letterSpacing.display,
  },
  subtitle: { color: color.textMuted, fontSize: font.size.body, lineHeight: font.lineHeight.body, textAlign: 'center' },
  actions: { gap: space.md },
  buttons: { flexDirection: 'row', gap: space.md },
  button: { flex: 1 },
});
