// 사진 위치와 점 지도 계산(photo-map)
import { distanceKm, dotGrid, formatCoordinate, fromExifGps, placeLabel, type GeoPoint, type Place } from '../../src/domain';

describe('fromExifGps(AC-001)', () => {
  test('북위·동경은 그대로', () => {
    expect(fromExifGps(33.5, 'N', 126.53, 'E')).toEqual({ latitude: 33.5, longitude: 126.53 });
  });
  test('남위·서경은 음수', () => {
    expect(fromExifGps(33.86, 'S', 151.21, 'W')).toEqual({ latitude: -33.86, longitude: -151.21 });
  });
  test('문자열 숫자도 읽는다', () => {
    expect(fromExifGps('37.5', 'N', '127', 'E')).toEqual({ latitude: 37.5, longitude: 127 });
  });
  test('값이 없거나 범위를 벗어나면 null', () => {
    expect(fromExifGps(undefined, 'N', 126, 'E')).toBeNull();
    expect(fromExifGps(37, 'N', null, 'E')).toBeNull();
    expect(fromExifGps(95, 'N', 126, 'E')).toBeNull();
    expect(fromExifGps(Number.NaN, 'N', 126, 'E')).toBeNull();
  });
});

describe('dotGrid', () => {
  const center: GeoPoint = { latitude: 37.57, longitude: 126.98 };
  test('가운데 칸이 찍은 위치이고, 격자 크기만큼 점을 만든다', () => {
    const seen: GeoPoint[] = [];
    const grid = dotGrid(center, (p) => (seen.push(p), true), { cols: 5, rows: 3, widthKm: 40 });
    expect(grid.marker).toEqual({ col: 2, row: 1 });
    expect(grid.land).toHaveLength(15);
    expect(seen[7]!.latitude).toBeCloseTo(center.latitude, 9);
    expect(seen[7]!.longitude).toBeCloseTo(center.longitude, 9);
  });
  test('점 간격은 km로 같다: 위도가 높으면 경도 간격이 넓다', () => {
    const seen: GeoPoint[] = [];
    dotGrid(center, (p) => (seen.push(p), false), { cols: 3, rows: 3, widthKm: 20 });
    const east = distanceKm(seen[4]!, seen[5]!);
    const north = distanceKm(seen[4]!, seen[1]!);
    expect(east).toBeCloseTo(10, 0);
    expect(north).toBeCloseTo(10, 0);
    expect(seen[5]!.longitude - seen[4]!.longitude).toBeGreaterThan(seen[1]!.latitude - seen[4]!.latitude);
  });
  test('날짜변경선을 넘으면 경도를 -180~180으로 돌린다', () => {
    const seen: GeoPoint[] = [];
    dotGrid({ latitude: 0, longitude: 179.99 }, (p) => (seen.push(p), false), { cols: 3, rows: 1, widthKm: 20 });
    expect(seen[2]!.longitude).toBeLessThan(-179);
  });
});

describe('placeLabel(AC-006)', () => {
  const places: Place[] = [
    { name: '서울특별시', point: { latitude: 37.566, longitude: 126.978 } },
    { name: '제주시', point: { latitude: 33.5, longitude: 126.53 } },
    { name: '광주광역시', point: { latitude: 35.16, longitude: 126.85 } },
  ];
  test('10km 안이면 이름만, 끝의 특별시·시를 뗀다', () => {
    expect(placeLabel({ latitude: 37.5663, longitude: 126.9779 }, places)).toBe('서울');
  });
  test('멀면 거리를 붙인다', () => {
    expect(placeLabel({ latitude: 33.25, longitude: 126.56 }, places)).toMatch(/^제주에서 2\dkm$/);
  });
  test('도시가 없으면 null', () => {
    expect(placeLabel({ latitude: 0, longitude: 0 }, [])).toBeNull();
  });
});

test('formatCoordinate', () => {
  expect(formatCoordinate({ latitude: 33.4996, longitude: 126.5312 })).toBe('33.50°N 126.53°E');
  expect(formatCoordinate({ latitude: -33.86, longitude: -70.65 })).toBe('33.86°S 70.65°W');
});
