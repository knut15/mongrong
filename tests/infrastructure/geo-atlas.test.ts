// 앱에 넣은 육지·도시 데이터(photo-map AC-005·006)
import { dotGrid, placeLabel } from '../../src/domain';
import { BundledAtlas } from '../../src/infrastructure/geo/bundled-atlas';

const atlas = new BundledAtlas();

test('육지와 바다를 구분한다', () => {
  for (const land of [
    { latitude: 37.57, longitude: 126.98 }, // 서울
    { latitude: 33.36, longitude: 126.53 }, // 한라산
    { latitude: 35.68, longitude: 139.76 }, // 도쿄
    { latitude: 48.86, longitude: 2.35 }, // 파리
  ]) {
    expect(atlas.isLand(land)).toBe(true);
  }
  for (const sea of [
    { latitude: 36.5, longitude: 125.0 }, // 서해
    { latitude: 37.5, longitude: 131.5 }, // 동해
    { latitude: 0, longitude: -150 }, // 태평양
  ]) {
    expect(atlas.isLand(sea)).toBe(false);
  }
});

test('서울 주변 점 지도: 가운데는 육지, 서쪽 끝(서해)은 점 없음, 동쪽 끝(강원 내륙)은 점 있음', () => {
  const grid = dotGrid({ latitude: 37.57, longitude: 126.98 }, (p) => atlas.isLand(p), { cols: 29, rows: 29, widthKm: 300 });
  const at = (col: number, row: number) => grid.land[row * grid.cols + col];
  expect(at(grid.marker.col, grid.marker.row)).toBe(true);
  expect(at(0, grid.marker.row)).toBe(false);
  expect(at(28, grid.marker.row)).toBe(true);
  const count = grid.land.filter(Boolean).length;
  expect(count).toBeGreaterThan(200);
  expect(count).toBeLessThan(29 * 29);
});

test('도시 목록으로 가까운 도시 이름', () => {
  const places = atlas.places();
  expect(places.length).toBeGreaterThan(1000);
  expect(placeLabel({ latitude: 37.5665, longitude: 126.978 }, places)).toBe('서울');
  expect(placeLabel({ latitude: 33.2541, longitude: 126.56 }, places)).toMatch(/^제주에서 \d+km$/);
});

test('같은 데이터를 다시 풀지 않는다', () => {
  const a = atlas.places();
  expect(atlas.places()).toBe(a);
});

describe('행정동 경계(photo-info AC-001·002)', () => {
  test('경계 안이면 시도·시군구·읍면동', () => {
    expect(atlas.regionAt({ latitude: 37.585, longitude: 127.215 })).toBe('경기 남양주시 와부읍');
    expect(atlas.regionAt({ latitude: 37.3784, longitude: 127.1149 })).toMatch(/^경기 성남시 분당구 /);
    expect(atlas.regionAt({ latitude: 37.5665, longitude: 126.978 })).toMatch(/^서울 중구 /);
    expect(atlas.regionAt({ latitude: 33.4996, longitude: 126.5312 })).toMatch(/^제주 제주시 /);
  });
  test('바다·해외는 null', () => {
    expect(atlas.regionAt({ latitude: 36.5, longitude: 125.0 })).toBeNull();
    expect(atlas.regionAt({ latitude: 35.68, longitude: 139.76 })).toBeNull();
  });
});
