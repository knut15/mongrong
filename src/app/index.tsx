import { useRouter } from 'expo-router';

import { container, photoSession } from '../bootstrap/container';
import { openAppSettings } from '../infrastructure';
import { HomeScreen } from '../presentation';

export default function Index() {
  const router = useRouter();
  return (
    <HomeScreen
      pick={container.pick}
      capture={container.capture}
      onPicked={(photo) => {
        photoSession.set(photo);
        router.push('/edit');
      }}
      onOpenSettings={openAppSettings}
      onOpenThemes={() => router.push('/theme')}
    />
  );
}
