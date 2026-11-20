import * as Device from 'expo-device';
import * as ImagePicker from 'expo-image-picker';

import type { Photo, PhotoPicker, PickResult } from '../../application';
import { fromExifGps, toCameraInfo, type CameraInfo, type GeoPoint } from '../../domain';

// 사진 보관함에서 한 장 고르기(REQ-001). iOS는 시스템 사진 선택기(PHPicker)를 써서 보관함 전체 권한을 묻지 않는다.
// Compatible 모드로 받아 HEIC도 Skia가 읽을 수 있는 JPEG로 온다.

const DENIED = /permission|denied|not authorized|unauthorized/i;

function exifDate(exif: Record<string, unknown> | null | undefined): string | null {
  if (!exif) return null;
  const nested = exif['{Exif}'] as Record<string, unknown> | undefined;
  const value = exif.DateTimeOriginal ?? nested?.DateTimeOriginal ?? null;
  return typeof value === 'string' ? value : null;
}

/** iOS는 `{GPS}` 사전(Latitude·LatitudeRef…), Android는 평평한 GPSLatitude… 키로 준다(photo-map REQ-001) */
function exifLocation(exif: Record<string, unknown> | null | undefined): GeoPoint | null {
  if (!exif) return null;
  const gps = exif['{GPS}'] as Record<string, unknown> | undefined;
  if (gps) return fromExifGps(gps.Latitude, gps.LatitudeRef, gps.Longitude, gps.LongitudeRef);
  return fromExifGps(exif.GPSLatitude, exif.GPSLatitudeRef, exif.GPSLongitude, exif.GPSLongitudeRef);
}

const CAMERA_KEYS = ['Make', 'Model', 'LensModel', 'FocalLenIn35mmFilm', 'FocalLength', 'FNumber', 'ExposureTime', 'ISOSpeedRatings'] as const;

/** iOS는 `{TIFF}`(Make·Model)와 `{Exif}`(나머지) 사전에, Android는 평평한 키로 준다(photo-info REQ-002) */
function exifCamera(exif: Record<string, unknown> | null | undefined): CameraInfo | null {
  if (!exif) return null;
  const tiff = exif['{TIFF}'] as Record<string, unknown> | undefined;
  const nested = exif['{Exif}'] as Record<string, unknown> | undefined;
  const raw = Object.fromEntries(CAMERA_KEYS.map((key) => [key, exif[key] ?? nested?.[key] ?? tiff?.[key]]));
  return toCameraInfo(raw);
}

export class ExpoPhotoPicker implements PhotoPicker {
  async pick(): Promise<PickResult> {
    let result: ImagePicker.ImagePickerResult;
    try {
      result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: false,
        exif: true,
        quality: 1,
        preferredAssetRepresentationMode: ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      });
    } catch (error) {
      if (error instanceof Error && DENIED.test(error.message)) return { kind: 'denied' };
      throw error;
    }
    return toResult(result);
  }

  /**
   * 시스템 카메라로 찍는다(camera-capture). 시뮬레이터처럼 카메라가 없는 기기에서 카메라를 열면 iOS가 예외를 던져
   * 앱이 꺼질 수 있어서, 실제 기기가 아니면 열지 않고 unavailable을 돌려준다.
   */
  async capture(): Promise<PickResult> {
    if (!Device.isDevice) return { kind: 'unavailable' };
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) return { kind: 'denied' };
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], exif: true, quality: 1 });
    // 방금 이 기기로 찍은 사진이다. 카메라 EXIF에 Make·Model이 빠져 있으면 기기 값으로 채운다(frame-caption-exif REQ-001)
    return withDeviceCamera(toResult(result));
  }
}

function withDeviceCamera(result: PickResult): PickResult {
  if (result.kind !== 'picked') return result;
  const camera = result.photo.camera;
  const make = camera?.make ?? Device.manufacturer ?? null;
  const model = camera?.model ?? Device.modelName ?? null;
  if (!make && !model) return result;
  const base: CameraInfo = camera ?? { make: null, model: null, lens: null, focalLength35: null, focalLength: null, fNumber: null, exposureTime: null, iso: null };
  return { kind: 'picked', photo: { ...result.photo, camera: { ...base, make, model } } };
}

function toResult(result: ImagePicker.ImagePickerResult): PickResult {
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return { kind: 'cancelled' };
  const photo: Photo = {
    // 찍은 사진은 보관함 ID가 없다. 그레인 무늬가 사진마다 고정되도록 파일 주소로 ID를 만든다(주소는 보고에 넣지 않는다)
    id: asset.assetId ?? `local-${asset.uri.split('/').pop() ?? ''}-${asset.width}x${asset.height}`,
    uri: asset.uri,
    size: { width: asset.width, height: asset.height },
    exifDate: exifDate(asset.exif),
    location: exifLocation(asset.exif),
    camera: exifCamera(asset.exif),
  };
  return { kind: 'picked', photo };
}
