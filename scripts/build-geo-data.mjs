#!/usr/bin/env node
// 점 지도용 육지·도시 데이터를 만든다(photo-map). Natural Earth 1:10m(퍼블릭 도메인)을 받아 두고 실행한다.
//   node scripts/build-geo-data.mjs <ne_10m_land.geojson> <ne_10m_populated_places.geojson>
// 결과: src/infrastructure/geo/atlas-data.ts (원본 GeoJSON은 저장소에 넣지 않는다)
import { Buffer } from 'node:buffer';
import { readFileSync, writeFileSync } from 'node:fs';

const CELL = 0.05; // 격자 한 칸(도). 약 5.5km
const COLS = Math.round(360 / CELL);
const ROWS = Math.round(180 / CELL);
const OUT = new URL('../src/infrastructure/geo/atlas-data.ts', import.meta.url);

const [landPath, placesPath] = process.argv.slice(2);
if (!landPath || !placesPath) {
  console.error('사용법: node scripts/build-geo-data.mjs <ne_10m_land.geojson> <ne_10m_populated_places.geojson>');
  process.exit(1);
}

// 1. 육지: 행마다 칸 가운데 위도에서 다각형 경계와 만나는 경도를 구해 홀짝 규칙으로 칠한다
const land = JSON.parse(readFileSync(landPath, 'utf8'));
const rowEdges = Array.from({ length: ROWS }, () => []);
let polygonId = 0;
for (const feature of land.features) {
  const g = feature.geometry;
  const polygons = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
  for (const rings of polygons) {
    const id = polygonId++;
    for (const ring of rings) {
      for (let i = 0; i < ring.length - 1; i++) {
        const [x1, y1] = ring[i];
        const [x2, y2] = ring[i + 1];
        if (y1 === y2) continue;
        const top = Math.max(y1, y2);
        const bottom = Math.min(y1, y2);
        const r0 = Math.max(0, Math.ceil((90 - top) / CELL - 0.5));
        const r1 = Math.min(ROWS - 1, Math.floor((90 - bottom) / CELL - 0.5));
        for (let r = r0; r <= r1; r++) {
          const lat = 90 - (r + 0.5) * CELL;
          if (lat < bottom || lat >= top) continue;
          rowEdges[r].push(id, x1 + ((lat - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
    }
  }
}

const bytes = [];
const varint = (n) => {
  while (n >= 0x80) {
    bytes.push((n & 0x7f) | 0x80);
    n >>>= 7;
  }
  bytes.push(n);
};
const row = new Uint8Array(COLS);
let landCells = 0;
for (let r = 0; r < ROWS; r++) {
  row.fill(0);
  const byPolygon = new Map();
  const edges = rowEdges[r];
  for (let i = 0; i < edges.length; i += 2) {
    const list = byPolygon.get(edges[i]) ?? [];
    list.push(edges[i + 1]);
    byPolygon.set(edges[i], list);
  }
  for (const xs of byPolygon.values()) {
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const c0 = Math.max(0, Math.ceil((xs[i] + 180) / CELL - 0.5));
      const c1 = Math.min(COLS - 1, Math.floor((xs[i + 1] + 180) / CELL - 0.5));
      for (let c = c0; c <= c1; c++) row[c] = 1;
    }
  }
  // 런 길이: 바다부터 시작해 바다·육지를 번갈아 적는다. 합은 COLS
  let value = 0;
  let run = 0;
  for (let c = 0; c < COLS; c++) {
    landCells += row[c];
    if (row[c] === value) run++;
    else {
      varint(run);
      value = row[c];
      run = 1;
    }
  }
  varint(run);
  if (value === 1) varint(0); // 행이 늘 바다로 끝나게 맞춘다
}

// 2. 도시: 한국어 이름이 있는 곳만
const places = JSON.parse(readFileSync(placesPath, 'utf8'))
  .features.map((f) => f.properties)
  .filter((p) => typeof p.NAME_KO === 'string' && p.NAME_KO.trim() !== '')
  .map((p) => [p.NAME_KO.trim(), Number(p.LATITUDE.toFixed(3)), Number(p.LONGITUDE.toFixed(3))])
  .sort((a, b) => a[1] - b[1] || a[2] - b[2]);

const runs = Buffer.from(bytes).toString('base64');
const source = `// 자동 생성 파일. scripts/build-geo-data.mjs로 다시 만든다. 직접 고치지 않는다.
// 출처: Natural Earth 1:10m land, populated places (퍼블릭 도메인, naturalearthdata.com)

/** 육지 격자. 행은 북위 90°부터 남쪽으로, 열은 서경 180°부터 동쪽으로. 행마다 바다·육지 칸 수를 번갈아 적은 varint(base64) */
export const LAND_MASK = { cellDegrees: ${CELL}, cols: ${COLS}, rows: ${ROWS}, runs: '${runs}' } as const;

/** [한국어 이름, 위도, 경도] */
export const PLACES: readonly (readonly [string, number, number])[] = ${JSON.stringify(places)};
`;
writeFileSync(OUT, source);
console.log(`육지 칸 ${landCells}/${COLS * ROWS}, 런 ${bytes.length}바이트, 도시 ${places.length}곳, 파일 ${source.length}자`);
