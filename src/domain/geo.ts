// 사진 위치와 점 지도 계산(photo-map). 지도 데이터는 모른다: 육지 여부와 도시 목록은 밖에서 받는다.

export type GeoPoint = { readonly latitude: number; readonly longitude: number };
export type Place = { readonly name: string; readonly point: GeoPoint };

const KM_PER_DEGREE = 111.32;
const EARTH_RADIUS_KM = 6371;

/** EXIF GPS 값(도 단위 양수와 N/S·E/W)을 위치로 바꾼다. 값이 없거나 범위를 벗어나면 null(REQ-001) */
export function fromExifGps(latitude: unknown, latitudeRef: unknown, longitude: unknown, longitudeRef: unknown): GeoPoint | null {
  const lat = toNumber(latitude);
  const lon = toNumber(longitude);
  if (lat === null || lon === null) return null;
  const signedLat = refIs(latitudeRef, 'S') ? -Math.abs(lat) : lat;
  const signedLon = refIs(longitudeRef, 'W') ? -Math.abs(lon) : lon;
  if (Math.abs(signedLat) > 90 || Math.abs(signedLon) > 180) return null;
  return { latitude: signedLat, longitude: signedLon };
}

function toNumber(value: unknown): number | null {
  const n = typeof value === 'string' ? Number(value) : value;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

function refIs(ref: unknown, letter: 'S' | 'W'): boolean {
  return typeof ref === 'string' && ref.trim().toUpperCase().startsWith(letter);
}

export type DotGridOptions = {
  /** 가로 점 수. 홀수여야 가운데 점이 찍은 위치에 놓인다 */
  readonly cols: number;
  readonly rows: number;
  /** 가로 범위(km) */
  readonly widthKm: number;
};

export type DotGrid = {
  readonly cols: number;
  readonly rows: number;
  /** 행 우선 순서. true면 육지 점 */
  readonly land: readonly boolean[];
  /** 찍은 위치의 칸 */
  readonly marker: { readonly col: number; readonly row: number };
};

/** 가운데를 찍은 위치로 두고 같은 km 간격의 점 격자를 만든다(REQ-003). 경도 간격은 위도에 맞춰 넓힌다 */
export function dotGrid(center: GeoPoint, isLand: (point: GeoPoint) => boolean, { cols, rows, widthKm }: DotGridOptions): DotGrid {
  const stepKm = widthKm / Math.max(1, cols - 1);
  const midCol = Math.floor(cols / 2);
  const midRow = Math.floor(rows / 2);
  const cosLat = Math.max(0.01, Math.cos((center.latitude * Math.PI) / 180));
  const land: boolean[] = [];
  for (let row = 0; row < rows; row++) {
    const latitude = clamp(center.latitude + ((midRow - row) * stepKm) / KM_PER_DEGREE, -90, 90);
    for (let col = 0; col < cols; col++) {
      const longitude = wrapLongitude(center.longitude + ((col - midCol) * stepKm) / (KM_PER_DEGREE * cosLat));
      land.push(isLand({ latitude, longitude }));
    }
  }
  return { cols, rows, land, marker: { col: midCol, row: midRow } };
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function wrapLongitude(lon: number) {
  return ((((lon + 180) % 360) + 360) % 360) - 180;
}

/** 두 위치 사이 거리(km) */
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const rad = Math.PI / 180;
  const dLat = (b.latitude - a.latitude) * rad;
  const dLon = (b.longitude - a.longitude) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.latitude * rad) * Math.cos(b.latitude * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

const SUFFIX = /(특별자치시|특별시|광역시|시)$/;
/** 이 거리 안이면 거리를 붙이지 않는다 */
export const NEAR_KM = 10;

/** 가장 가까운 도시의 표시 문구(REQ-004). 예: "서울", "제주에서 23km". 도시가 없으면 null */
export function placeLabel(point: GeoPoint, places: readonly Place[]): string | null {
  let best: Place | null = null;
  let bestKm = Infinity;
  for (const place of places) {
    const km = distanceKm(point, place.point);
    if (km < bestKm) {
      best = place;
      bestKm = km;
    }
  }
  if (!best) return null;
  const name = shortName(best.name);
  return bestKm < NEAR_KM ? name : `${name}에서 ${Math.round(bestKm)}km`;
}

function shortName(name: string) {
  const short = name.replace(SUFFIX, '');
  return short.length >= 2 ? short : name;
}

/** 좌표 문구. 예: "33.50°N 126.53°E" */
export function formatCoordinate({ latitude, longitude }: GeoPoint): string {
  const lat = `${Math.abs(latitude).toFixed(2)}°${latitude < 0 ? 'S' : 'N'}`;
  const lon = `${Math.abs(longitude).toFixed(2)}°${longitude < 0 ? 'W' : 'E'}`;
  return `${lat} ${lon}`;
}
