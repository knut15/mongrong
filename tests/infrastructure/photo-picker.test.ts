// 카메라 어댑터(camera-capture). 네이티브 모듈은 흉내 낸다
import { ExpoPhotoPicker } from '../../src/infrastructure/device/photo-picker';

const mockDevice: { isDevice: boolean; modelName: string | null; manufacturer: string | null } = { isDevice: true, modelName: null, manufacturer: null };
const mockCalls: string[] = [];
let mockPermission = true;
let mockResult: unknown = { canceled: true, assets: null };

jest.mock('expo-device', () => ({
  get isDevice() {
    return mockDevice.isDevice;
  },
  get modelName() {
    return mockDevice.modelName;
  },
  get manufacturer() {
    return mockDevice.manufacturer;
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
  mockDevice.modelName = null;
  mockDevice.manufacturer = null;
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
    photo: { id: 'local-ABC123.jpg-4032x3024', uri: 'file:///cache/ImagePicker/ABC123.jpg', size: { width: 4032, height: 3024 }, exifDate: '2026:11:18 14:30:00', location: null, camera: null },
  });
  expect(mockCalls[1]).toBe('camera ' + JSON.stringify({ mediaTypes: ['images'], exif: true, quality: 1 }));
});

test('찍은 사진 EXIF에 Make·Model이 없으면 지금 기기의 제조사·모델을 넣는다(frame-caption-exif AC-003)', async () => {
  mockDevice.modelName = 'iPhone 15 Pro';
  mockDevice.manufacturer = 'Apple';
  // expo-image-picker(iOS)는 {Exif}를 펼쳐서 준다
  mockResult = { canceled: false, assets: [{ uri: 'file:///cache/ImagePicker/X.jpg', width: 10, height: 10, assetId: null, exif: { FNumber: 1.78, ExposureTime: 1 / 120, ISOSpeedRatings: [64] } }] };
  const out = await new ExpoPhotoPicker().capture();
  expect(out.kind === 'picked' && out.photo.camera).toMatchObject({ make: 'Apple', model: 'iPhone 15 Pro', fNumber: 1.78, iso: 64 });
});

test('보관함에서 고른 사진은 기기 모델로 채우지 않는다(다른 기기로 찍었을 수 있음)', async () => {
  mockDevice.modelName = 'iPhone 15 Pro';
  mockDevice.manufacturer = 'Apple';
  mockResult = { canceled: false, assets: [{ uri: 'file:///cache/a.jpg', width: 10, height: 10, assetId: 'id-9', exif: { FNumber: 2.8 } }] };
  const out = await new ExpoPhotoPicker().pick();
  expect(out.kind === 'picked' && out.photo.camera).toMatchObject({ make: null, model: null, fNumber: 2.8 });
});

describe('EXIF GPS(photo-map AC-001)', () => {
  const asset = (exif: unknown) => ({ canceled: false, assets: [{ uri: 'file:///cache/a.jpg', width: 10, height: 10, assetId: 'id-1', exif }] });
  const pick = async () => {
    const out = await new ExpoPhotoPicker().pick();
    return out.kind === 'picked' ? out.photo.location : 'not-picked';
  };
  test('iOS {GPS} 사전', async () => {
    mockResult = asset({ '{GPS}': { Latitude: 33.5, LatitudeRef: 'N', Longitude: 126.53, LongitudeRef: 'E' } });
    await expect(pick()).resolves.toEqual({ latitude: 33.5, longitude: 126.53 });
  });
  test('Android 평평한 키, 남위·서경', async () => {
    mockResult = asset({ GPSLatitude: 33.86, GPSLatitudeRef: 'S', GPSLongitude: 70.65, GPSLongitudeRef: 'W' });
    await expect(pick()).resolves.toEqual({ latitude: -33.86, longitude: -70.65 });
  });
  test('GPS가 없으면 null', async () => {
    mockResult = asset({ '{Exif}': { DateTimeOriginal: '2026:11:18 14:30:00' } });
    await expect(pick()).resolves.toBeNull();
    mockResult = asset(null);
    await expect(pick()).resolves.toBeNull();
  });
});

describe('EXIF 촬영 정보(photo-info AC-003)', () => {
  const asset = (exif: unknown) => ({ canceled: false, assets: [{ uri: 'file:///cache/a.jpg', width: 10, height: 10, assetId: 'id-1', exif }] });
  const pick = async () => {
    const out = await new ExpoPhotoPicker().pick();
    return out.kind === 'picked' ? out.photo.camera : 'not-picked';
  };
  test('iOS {TIFF}·{Exif} 사전', async () => {
    mockResult = asset({ '{TIFF}': { Make: 'Apple', Model: 'iPhone 15 Pro' }, '{Exif}': { FNumber: 1.78, ExposureTime: 0.008, ISOSpeedRatings: [64], FocalLenIn35mmFilm: 24 } });
    await expect(pick()).resolves.toMatchObject({ make: 'Apple', model: 'iPhone 15 Pro', fNumber: 1.78, exposureTime: 0.008, iso: 64, focalLength35: 24 });
  });
  test('Android 평평한 키', async () => {
    mockResult = asset({ Make: 'samsung', Model: 'SM-S928N', FNumber: 1.7, ISOSpeedRatings: 50 });
    await expect(pick()).resolves.toMatchObject({ make: 'samsung', model: 'SM-S928N', fNumber: 1.7, iso: 50 });
  });
  test('카메라 값이 없으면 null', async () => {
    mockResult = asset({ '{Exif}': { DateTimeOriginal: '2026:11:18 14:30:00' } });
    await expect(pick()).resolves.toBeNull();
  });
});
