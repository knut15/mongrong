import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Photo, PickOutcome } from '../../application';
import { Button } from '../components';
import { font, space } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';
import { problemOf, SourceProblemNotice, type PhotoSource, type SourceProblem } from './SourceProblemNotice';

export type HomeScreenProps = {
  pick: () => Promise<PickOutcome>;
  /** 카메라로 찍기(camera-capture) */
  capture: () => Promise<PickOutcome>;
  onPicked: (photo: Photo) => void;
  onOpenSettings: () => void;
};

/** 첫 화면(F-1 시작, F-3 권한 거부, F-4 실패, camera-capture) */
export function HomeScreen({ pick, capture, onPicked, onOpenSettings }: HomeScreenProps) {
  const styles = useThemedStyles(makeStyles);
  const [busy, setBusy] = useState<PhotoSource | null>(null);
  const [problem, setProblem] = useState<SourceProblem>(null);

  const start = async (source: PhotoSource) => {
    if (busy) return;
    setBusy(source);
    setProblem(null);
    const outcome = await (source === 'camera' ? capture() : pick());
    setBusy(null);
    if (outcome.kind === 'picked') onPicked(outcome.photo);
    else setProblem(problemOf(outcome, source));
  };

  return (
    <SafeAreaView style={styles.screen}>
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
    </SafeAreaView>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg, paddingHorizontal: space.xl, paddingBottom: space.xl },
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
