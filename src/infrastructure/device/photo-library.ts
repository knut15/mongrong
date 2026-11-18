import { Asset, requestPermissionsAsync } from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Linking } from 'react-native';

import type { PhotoLibrary, Sharer } from '../../application';

// 보관함 저장(REQ-007)과 공유(REQ-008). 저장은 추가 전용(writeOnly) 권한만 묻는다.

export class ExpoPhotoLibrary implements PhotoLibrary {
  async save(fileUri: string): Promise<'saved' | 'denied'> {
    const permission = await requestPermissionsAsync(true);
    if (!permission.granted) return 'denied';
    await Asset.create(fileUri);
    return 'saved';
  }
}

export class ExpoSharer implements Sharer {
  async share(fileUri: string): Promise<'shared' | 'cancelled'> {
    if (!(await Sharing.isAvailableAsync())) throw new Error('sharing is not available on this device');
    // iOS 공유 시트는 취소 여부를 알려 주지 않는다. 시트가 닫히면 shared로 본다.
    await Sharing.shareAsync(fileUri, { mimeType: 'image/jpeg', UTI: 'public.jpeg' });
    return 'shared';
  }
}

export const openAppSettings = (): Promise<void> => Linking.openSettings();
