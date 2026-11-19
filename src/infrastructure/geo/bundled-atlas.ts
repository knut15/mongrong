import type { Atlas } from '../../application';
import type { GeoPoint, Place } from '../../domain';
import { LAND_MASK, PLACES } from './atlas-data';
import { REGION_NAMES, REGION_SHAPES } from './region-data';

type Mask = { cellDegrees: number; cols: number; rows: number; runs: string };
type Shapes = { scale: number; data: string };
/** 행정동 하나: 경계 상자와 고리들(경도·위도를 번갈아 담은 배열) */
type Region = { minX: number; minY: number; maxX: number; maxY: number; rings: Float64Array[] };

/**
 * 앱에 넣은 데이터로 육지 여부·도시(Natural Earth, photo-map)와 한국 행정동(통계청 SGIS·admdongkor, photo-info)을 알려 준다.
 * 육지 격자는 처음 물어볼 때 풀어 행마다 바다/육지 경계 칸 번호로 둔다(약 10만 개).
 */
export class BundledAtlas implements Atlas {
  private bounds: Uint16Array[] | null = null;
  private placeList: Place[] | null = null;
  private regions: Region[] | null = null;

  constructor(
    private readonly mask: Mask = LAND_MASK,
    private readonly placeRows: readonly (readonly [string, number, number])[] = PLACES,
    private readonly regionNames: readonly string[] = REGION_NAMES,
    private readonly shapes: Shapes = REGION_SHAPES,
  ) {}

  regionAt({ latitude: y, longitude: x }: GeoPoint): string | null {
    const regions = this.regionList();
    for (let i = 0; i < regions.length; i++) {
      const r = regions[i]!;
      if (x < r.minX || x > r.maxX || y < r.minY || y > r.maxY) continue;
      // 짝홀 규칙: 모든 고리(구멍 포함)를 가로지르는 횟수가 홀수면 안쪽
      let inside = false;
      for (const ring of r.rings) {
        for (let a = 0, b = ring.length - 2; a < ring.length; b = a, a += 2) {
          const ax = ring[a]!;
          const ay = ring[a + 1]!;
          const bx = ring[b]!;
          const by = ring[b + 1]!;
          if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
        }
      }
      if (inside) return this.regionNames[i] ?? null;
    }
    return null;
  }

  private regionList(): Region[] {
    if (this.regions) return this.regions;
    const bytes = decodeBase64(this.shapes.data);
    let i = 0;
    const readCount = () => {
      let n = 0;
      let mul = 1;
      let b: number;
      do {
        b = bytes[i++]!;
        n += (b & 0x7f) * mul;
        mul *= 128;
      } while (b & 0x80);
      return n;
    };
    const read = () => {
      const n = readCount();
      return n % 2 === 0 ? n / 2 : -(n + 1) / 2;
    };
    const scale = this.shapes.scale;
    let px = 0;
    let py = 0;
    const list: Region[] = [];
    for (let k = 0; k < this.regionNames.length; k++) {
      const region: Region = { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity, rings: [] };
      const ringCount = readCount();
      for (let r = 0; r < ringCount; r++) {
        const count = readCount();
        const ring = new Float64Array(count * 2);
        for (let p = 0; p < count; p++) {
          px += read();
          py += read();
          const x = px / scale;
          const y = py / scale;
          ring[p * 2] = x;
          ring[p * 2 + 1] = y;
          if (x < region.minX) region.minX = x;
          if (x > region.maxX) region.maxX = x;
          if (y < region.minY) region.minY = y;
          if (y > region.maxY) region.maxY = y;
        }
        region.rings.push(ring);
      }
      list.push(region);
    }
    this.regions = list;
    return list;
  }

  isLand({ latitude, longitude }: GeoPoint): boolean {
    const { cellDegrees, cols, rows } = this.mask;
    const row = Math.min(rows - 1, Math.max(0, Math.floor((90 - latitude) / cellDegrees)));
    const col = Math.min(cols - 1, Math.max(0, Math.floor((longitude + 180) / cellDegrees)));
    const edges = this.rows()[row]!;
    // edges[i]는 i번째 바뀌는 칸. 바다로 시작하므로 col 이하 경계 수가 홀수면 육지
    let lo = 0;
    let hi = edges.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (edges[mid]! <= col) lo = mid + 1;
      else hi = mid;
    }
    return lo % 2 === 1;
  }

  places(): readonly Place[] {
    this.placeList ??= this.placeRows.map(([name, latitude, longitude]) => ({ name, point: { latitude, longitude } }));
    return this.placeList;
  }

  private rows(): Uint16Array[] {
    if (this.bounds) return this.bounds;
    const bytes = decodeBase64(this.mask.runs);
    const result: Uint16Array[] = [];
    let i = 0;
    const read = () => {
      let n = 0;
      let shift = 0;
      let b: number;
      do {
        b = bytes[i++]!;
        n |= (b & 0x7f) << shift;
        shift += 7;
      } while (b & 0x80);
      return n;
    };
    for (let r = 0; r < this.mask.rows; r++) {
      // 바다·육지 런을 번갈아 읽고, 런이 끝나는 칸(마지막 제외)을 경계로 둔다
      const edges: number[] = [];
      let col = 0;
      let runs = 0;
      while (col < this.mask.cols) {
        if (runs > 0) edges.push(col);
        col += read();
        runs++;
      }
      // 육지로 끝난 행은 생성기가 길이 0인 바다 런을 붙였다. 육지가 행 끝까지 이어진다
      if (runs % 2 === 0) {
        read();
        edges.push(col);
      }
      result.push(Uint16Array.from(edges));
    }
    this.bounds = result;
    return result;
  }
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

function decodeBase64(text: string): Uint8Array {
  const clean = text.replace(/=+$/, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let buffer = 0;
  let bits = 0;
  let o = 0;
  for (let k = 0; k < clean.length; k++) {
    buffer = (buffer << 6) | ALPHABET.indexOf(clean[k]!);
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[o++] = (buffer >> bits) & 0xff;
    }
  }
  return out;
}
