// 사진 프레임 배치와 글자(edit-info-frames AC-006·AC-007, REQ-003)
import {
  CAMERA_BOTTOM,
  CAMERA_MARGIN,
  DEFAULT_SETTINGS,
  ORIGINAL_SETTINGS,
  RECIPES,
  WIDE_BAR,
  applyRecipe,
  captionPlacement,
  frameCaption,
  frameLayout,
  stripCaption,
  stripPlacement,
  matchesRecipe,
  toCameraInfo,
  type CameraInfo,
} from '../../src/domain';

const landscape = { width: 4000, height: 3000 };
const portrait = { width: 3000, height: 4000 };

describe('frameLayout(AC-006)', () => {
  test('없음: 사진 크기 그대로, 글자 자리 없음', () => {
    expect(frameLayout('none', landscape)).toEqual({
      size: landscape,
      photo: { x: 0, y: 0, ...landscape },
      image: { x: 0, y: 0, ...landscape },
      caption: null,
      band: null,
    });
  });

  test('카메라: 둘레 3%, 아래 13% 여백에 글자 자리, 사진은 자르지 않는다', () => {
    const l = frameLayout('camera', portrait);
    const m = 3000 * CAMERA_MARGIN;
    const bottom = 3000 * CAMERA_BOTTOM;
    expect(l.size).toEqual({ width: 3000 + m * 2, height: 4000 + m + bottom });
    expect(l.photo).toEqual({ x: m, y: m, width: 3000, height: 4000 });
    expect(l.image).toEqual(l.photo);
    expect(l.caption).toEqual({ x: 0, y: m + 4000, width: 3000 + m * 2, height: bottom });
  });

  test.each([
    ['가로', landscape],
    ['세로', portrait],
  ])('와이드(%s 사진): 16:9로 잘라 위아래 22% 흰 여백, 글자 없음', (_, size) => {
    const l = frameLayout('wide', size);
    const w = size.width;
    const ph = Math.round((w * 9) / 16);
    const bar = Math.round(w * WIDE_BAR);
    expect(l.size).toEqual({ width: w, height: ph + bar * 2 });
    expect(l.photo).toEqual({ x: 0, y: bar, width: w, height: ph });
    expect(l.caption).toBeNull();
    // 원본은 보이는 자리를 덮고(잘림) 가운데 맞춤이다
    expect(l.image.width).toBeGreaterThanOrEqual(l.photo.width);
    expect(l.image.height).toBeGreaterThanOrEqual(l.photo.height);
    expect(l.image.width / l.image.height).toBeCloseTo(size.width / size.height);
    expect(l.image.y + l.image.height / 2).toBeCloseTo(l.photo.y + l.photo.height / 2);
  });
});

describe('frameCaption(AC-007)', () => {
  const camera: CameraInfo = { make: 'Apple', model: 'iPhone 18 Pro', lens: null, focalLength: null, focalLength35: 100, fNumber: 2.8, exposureTime: 1 / 506, iso: 50 };

  test('모델이 있으면 Shot on + 모델, 둘째 줄은 촬영 설정', () => {
    expect(frameCaption(camera, '2026:11:20 10:00:00')).toEqual({ lead: 'Shot on ', strong: 'iPhone 18 Pro', detail: '100mm  f/2.8  1/506s  ISO 50' });
  });
  test('Model이 없으면 렌즈 이름 앞부분을 모델로 쓴다(frame-caption-exif AC-001)', () => {
    const noModel = toCameraInfo({ LensModel: 'iPhone 15 Pro back triple camera 6.765mm f/1.78', FocalLenIn35mmFilm: 24, FNumber: 1.78, ExposureTime: 1 / 120, ISOSpeedRatings: [64] });
    expect(frameCaption(noModel, '2026:11:20 10:00:00')).toEqual({ lead: 'Shot on ', strong: 'iPhone 15 Pro', detail: '24mm  f/1.8  1/120s  ISO 64' });
  });
  test('모델을 못 찾아도 노출 정보는 날짜 아래에 쓴다(frame-caption-exif AC-002)', () => {
    const exposureOnly = toCameraInfo({ FNumber: 2.8, ExposureTime: 1 / 506, ISOSpeedRatings: [50] });
    expect(frameCaption(exposureOnly, '2026:11:20 10:00:00')).toEqual({ lead: '2026.11.20', strong: null, detail: 'f/2.8  1/506s  ISO 50' });
  });
  test('모델이 없고 날짜가 있으면 날짜 한 줄', () => {
    expect(frameCaption(null, '2012:08:08 14:29:00')).toEqual({ lead: '2012.08.08', strong: null, detail: null });
  });
  test('둘 다 없으면 글자 없음', () => {
    expect(frameCaption(null, null)).toBeNull();
  });
  test('글자 자리: 두 줄이면 위아래, 한 줄이면 가운데 근처', () => {
    const box = { x: 0, y: 1000, width: 500, height: 100 };
    const two = captionPlacement(box, true);
    expect(two.titleBaseline).toBeLessThan(two.detailBaseline);
    expect(two.detailBaseline).toBeLessThanOrEqual(box.y + box.height);
    const one = captionPlacement(box, false);
    expect(one.titleBaseline).toBeGreaterThan(box.y + box.height / 2);
  });
});

describe('설정의 프레임(REQ-003)', () => {
  test('기본과 원본 비교 설정은 프레임 없음', () => {
    expect(DEFAULT_SETTINGS.frame).toBe('none');
    expect(ORIGINAL_SETTINGS.frame).toBe('none');
  });
  test('레시피를 적용해도 넘겨받은 프레임을 유지하고, 레시피 일치 판단은 프레임을 보지 않는다', () => {
    const recipe = RECIPES[0];
    const applied = applyRecipe(recipe, { frame: 'wide' });
    expect(applied.frame).toBe('wide');
    expect(matchesRecipe(applied, recipe)).toBe(true);
    expect(matchesRecipe({ ...applied, frame: 'camera' }, recipe)).toBe(true);
  });
  test('와이드 배경은 기본 흰색이고, 레시피를 적용해도 넘겨받은 값을 유지한다(AC-008)', () => {
    expect(DEFAULT_SETTINGS.wideBackground).toBe('white');
    expect(ORIGINAL_SETTINGS.wideBackground).toBe('white');
    expect(applyRecipe(RECIPES[0], { wideBackground: 'black' }).wideBackground).toBe('black');
    expect(applyRecipe(RECIPES[0]).wideBackground).toBe('white');
  });
});

describe('정보 띠(frame-strip AC-001~003)', () => {
  const camera: CameraInfo = { make: 'Apple', model: 'iPhone 15 Pro', lens: null, focalLength: 6.8, focalLength35: 24, fNumber: 1.8, exposureTime: 1 / 120, iso: 64 };
  const date = '2026:10:03 15:20:00';

  test('모델·초점거리·날짜를 한 줄로(AC-001)', () => {
    expect(stripCaption(camera, date)).toBe('iPhone 15 Pro · 24 mm  /  2026.10.03');
  });
  test('35mm 환산값이 없으면 실제 초점거리를 반올림한다', () => {
    expect(stripCaption({ ...camera, focalLength35: null }, date)).toBe('iPhone 15 Pro · 7 mm  /  2026.10.03');
  });
  test('없는 항목은 빼고 구분자도 함께 뺀다(AC-002)', () => {
    expect(stripCaption({ ...camera, focalLength35: null, focalLength: null }, null)).toBe('iPhone 15 Pro');
    expect(stripCaption(null, date)).toBe('2026.10.03');
    expect(stripCaption({ ...camera, model: null, make: null }, date)).toBe('24 mm  /  2026.10.03');
    expect(stripCaption(null, null)).toBeNull();
  });
  test('날짜는 날짜 각인과 같은 규칙으로 읽는다: 앞뒤 공백은 정리하고 없는 날짜는 뺀다', () => {
    expect(stripCaption(null, ' 2026:10:03 15:20:00')).toBe('2026.10.03');
    expect(stripCaption(null, '0000:00:00 00:00:00')).toBeNull();
  });
  test.each([
    ['가로', landscape],
    ['세로', portrait],
  ])('배치(%s): 결과 크기·사진 자리는 원본과 같고 띠는 사진 아래쪽 안(AC-003)', (_, size) => {
    const l = frameLayout('strip', size);
    expect(l.size).toEqual(size);
    expect(l.photo).toEqual({ x: 0, y: 0, ...size });
    expect(l.image).toEqual(l.photo);
    expect(l.caption).toBeNull();
    const band = l.band!;
    expect(band.x).toBe(0);
    expect(band.width).toBe(size.width);
    expect(band.y + band.height).toBe(size.height);
    expect(band.height).toBeGreaterThan(0);
    expect(band.height).toBeLessThan(size.height / 2);
    const p = stripPlacement(band);
    expect(p.lineY).toBeGreaterThan(band.y);
    expect(p.textBaseline).toBeGreaterThan(p.lineY);
    expect(p.textBaseline).toBeLessThanOrEqual(band.y + band.height);
    expect(p.right - p.left).toBeGreaterThan(0);
  });
  test('다른 프레임에는 띠가 없다', () => {
    for (const f of ['none', 'camera', 'wide'] as const) expect(frameLayout(f, landscape).band).toBeNull();
  });
});
