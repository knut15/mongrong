// 촬영 정보(photo-info AC-003·004)
import { cameraLine, formatAperture, formatShutter, formatTakenAt, lensLine, settingsLine, toCameraInfo } from '../../src/domain';

const iphone = toCameraInfo({
  Make: 'Apple',
  Model: 'iPhone 15 Pro',
  LensModel: 'iPhone 15 Pro back triple camera 6.765mm f/1.78',
  FocalLenIn35mmFilm: 24,
  FocalLength: 6.765,
  FNumber: 1.78,
  ExposureTime: 1 / 120,
  ISOSpeedRatings: [64],
})!;

test('아이폰: 카메라·설정 문구, 모델이 든 렌즈 설명은 뺀다', () => {
  expect(cameraLine(iphone)).toBe('Apple iPhone 15 Pro');
  expect(lensLine(iphone)).toBeNull();
  expect(settingsLine(iphone)).toBe('24mm · f/1.8 · 1/120s · ISO 64');
});

test('모델에 제조사가 들어 있으면 반복하지 않고, 다른 렌즈는 보인다', () => {
  const canon = toCameraInfo({ Make: 'Canon', Model: 'Canon EOS R5', LensModel: 'RF24-70mm F2.8 L IS USM', FocalLength: '50', ISOSpeedRatings: '400' })!;
  expect(cameraLine(canon)).toBe('Canon EOS R5');
  expect(lensLine(canon)).toBe('RF24-70mm F2.8 L IS USM');
  // 환산 값이 없으면 실제 초점거리. 없는 값(조리개·셔터)은 뺀다
  expect(settingsLine(canon)).toBe('50mm · ISO 400');
});

test('값이 하나도 없으면 null, 일부만 있으면 그 줄만', () => {
  expect(toCameraInfo({})).toBeNull();
  expect(toCameraInfo({ Make: ' ', FNumber: 0, ISOSpeedRatings: [] })).toBeNull();
  const onlyIso = toCameraInfo({ ISOSpeedRatings: 100 })!;
  expect(cameraLine(onlyIso)).toBeNull();
  expect(settingsLine(onlyIso)).toBe('ISO 100');
});

test('셔터·조리개 문구(AC-004)', () => {
  expect(formatShutter(1 / 120)).toBe('1/120s');
  expect(formatShutter(0.5)).toBe('1/2s');
  expect(formatShutter(2)).toBe('2s');
  expect(formatShutter(1.5)).toBe('1.5s');
  expect(formatAperture(1.78)).toBe('f/1.8');
  expect(formatAperture(2)).toBe('f/2');
});

test('촬영 시각', () => {
  expect(formatTakenAt('2026:10:03 15:20:00')).toBe('2026.10.03 15:20');
  expect(formatTakenAt(null)).toBeNull();
  expect(formatTakenAt('어제')).toBeNull();
});
