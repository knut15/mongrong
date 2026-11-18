import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import '../bootstrap/container';
import { wrapWithSentry } from '../infrastructure';
import { color } from '../presentation';

// container를 먼저 불러 Sentry를 켠다(initSentry는 한 번만 실행된다). DSN이 없으면 꺼진 채로 동작한다(AC-019).

function RootLayout() {
  return (
    <>
      <StatusBar style="light" />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.bg } }} />
    </>
  );
}

export default wrapWithSentry(RootLayout);
