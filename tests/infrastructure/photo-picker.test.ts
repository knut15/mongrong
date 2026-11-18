// 카메라 어댑터(camera-capture). 네이티브 모듈은 흉내 낸다
import { ExpoPhotoPicker } from '../../src/infrastructure/device/photo-picker';

const mockDevice = { isDevice: true };
const mockCalls: string[] = [];
let mockPermission = true;
let mockResult: unknown = { canceled: true, assets: null };

jest.mock('expo-device', () => ({
  get isDevice() {
    return mockDevice.isDevice;
  },
}));
jest.mock('expo-image-picker', () => ({
  UIImagePickerPreferredAssetRepresentationMode: { Compatible: 'compatible' },
  requestCameraPermissionsAsync: async () => {
    mockCalls.push('permission');
    return { granted: mockPermission };
  },
  launchCameraAsync: async (opts: unknown) => {
    mockCalls.push('camera ' + JSON.stringify(opts));
    return mockResult;
  },
  launchImageLibraryAsync: async () => mockResult,
}));

beforeEach(() => {
  mockCalls.length = 0;
  mockDevice.isDevice = true;
  mockPermission = true;
  mockResult = { canceled: true, assets: null };
});

test('카메라가 없는 기기(시뮬레이터)에서는 카메라를 열지 않고 unavailable(AC-004)', async () => {
  mockDevice.isDevice = false;
  await expect(new ExpoPhotoPicker().capture()).resolves.toEqual({ kind: 'unavailable' });
  expect(mockCalls).toEqual([]);
});

test('카메라 권한을 거부하면 카메라를 열지 않고 denied(AC-003)', async () => {
  mockPermission = false;
  await expect(new ExpoPhotoPicker().capture()).resolves.toEqual({ kind: 'denied' });
  expect(mockCalls).toEqual(['permission']);
});

test('찍기를 취소하면 cancelled', async () => {
  await expect(new ExpoPhotoPicker().capture()).resolves.toEqual({ kind: 'cancelled' });
});

test('찍으면 EXIF 촬영일을 담은 사진을 돌려주고 사진 ID는 파일 이름으로 만든다(AC-007)', async () => {
  mockResult = {
    canceled: false,
    assets: [{ uri: 'file:///cache/ImagePicker/ABC123.jpg', width: 4032, height: 3024, assetId: null, exif: { '{Exif}': { DateTimeOriginal: '2026:11:18 14:30:00' } } }],
  };
  const out = await new ExpoPhotoPicker().capture();
  expect(out).toEqual({
    kind: 'picked',
    photo: { id: 'local-ABC123.jpg-4032x3024', uri: 'file:///cache/ImagePicker/ABC123.jpg', size: { width: 4032, height: 3024 }, exifDate: '2026:11:18 14:30:00' },
  });
  expect(mockCalls[1]).toBe('camera ' + JSON.stringify({ mediaTypes: ['images'], exif: true, quality: 1 }));
});
