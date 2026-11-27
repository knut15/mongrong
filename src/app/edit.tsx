import { Redirect, Stack, useRouter } from 'expo-router';

import { container, photoSession } from '../bootstrap/container';
import { FREE_EDITION } from '../domain';
import { FilmPreview, openAppSettings } from '../infrastructure';
import { EditorScreen } from '../presentation';

export default function Edit() {
  const router = useRouter();
  const photo = photoSession.get();
  if (!photo) return <Redirect href="/" />;
  return (
    <>
      {/* 좌우 비교선·게이지를 끄는 가로 동작이 iOS 뒤로 가기 쓸기로 잡혀 첫 화면으로 돌아갔다(compare-gauge 리뷰).
          사진은 [다른 사진]으로 이 화면에서 바꾸므로 뒤로 가기 쓸기를 끈다 */}
      <Stack.Screen options={{ gestureEnabled: false, fullScreenGestureEnabled: false }} />
      <EditorScreen
        photo={photo}
        pick={container.pick}
        capture={container.capture}
        onPhotoChange={photoSession.set}
        exporter={container.exporter}
        clock={container.clock}
        reporter={container.reporter}
        Preview={FilmPreview}
        onOpenSettings={openAppSettings}
        onOpenThemes={() => router.push('/theme')}
        atlas={container.atlas}
        edition={FREE_EDITION}
      />
    </>
  );
}
