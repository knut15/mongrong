#!/usr/bin/env node
// 행정동 경계 데이터를 만든다(photo-info). vuski/admdongkor의 행정동 GeoJSON을 받아 두고 실행한다.
//   node scripts/build-region-data.mjs <HangJeongDong_verYYYYMMDD.geojson>
// 결과: src/infrastructure/geo/region-data.ts (원본 GeoJSON은 저장소에 넣지 않는다)
// 출처: 통계청 SGIS 행정동 경계(공공누리 제1유형)를 admdongkor가 보정(CC BY 4.0). 앱과 README에 출처를 표시한다.
import { Buffer } from 'node:buffer';
import { readFileSync, writeFileSync } from 'node:fs';

const TOLERANCE = 0.001; // 단순화 허용 오차(도). 약 100m
const SCALE = 1e4; // 좌표를 1e-4°(약 11m) 정수로
const OUT = new URL('../src/infrastructure/geo/region-data.ts', import.meta.url);

const SIDO = {
  서울특별시: '서울', 부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천', 광주광역시: '광주', 대전광역시: '대전',
  울산광역시: '울산', 세종특별자치시: '세종', 경기도: '경기', 강원특별자치도: '강원', 강원도: '강원', 충청북도: '충북',
  충청남도: '충남', 전북특별자치도: '전북', 전라북도: '전북', 전라남도: '전남', 경상북도: '경북', 경상남도: '경남',
  제주특별자치도: '제주',
};

const [input] = process.argv.slice(2);
if (!input) {
  console.error('사용법: node scripts/build-region-data.mjs <HangJeongDong_verYYYYMMDD.geojson>');
  process.exit(1);
}

function simplify(points, tolerance) {
  if (points.length <= 4) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [x1, y1] = points[a];
    const [x2, y2] = points[b];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1e-12;
    let worst = -1;
    let index = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * points[i][0] - dx * points[i][1] + x2 * y1 - y2 * x1) / len;
      if (d > worst) {
        worst = d;
        index = i;
      }
    }
    if (worst > tolerance) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

// 닫힌 고리는 첫 점과 끝 점이 같아 기준선이 0이 된다. 첫 점에서 가장 먼 점으로 둘로 나눠 줄인다
function simplifyRing(points, tolerance) {
  const [x0, y0] = points[0];
  let far = 0;
  points.forEach(([x, y], i) => {
    if (Math.hypot(x - x0, y - y0) > Math.hypot(points[far][0] - x0, points[far][1] - y0)) far = i;
  });
  if (far === 0) return points;
  return [...simplify(points.slice(0, far + 1), tolerance), ...simplify(points.slice(far), tolerance).slice(1)];
}

function ringFor(points) {
  for (const t of [TOLERANCE, TOLERANCE / 5]) {
    const out = simplifyRing(points, t);
    if (out.length >= 4) return out;
  }
  return points;
}

function nameOf(p) {
  const sido = SIDO[p.sidonm] ?? p.sidonm;
  const dong = p.adm_nm.split(' ').at(-1);
  // "성남시분당구" → "성남시 분당구". 세종처럼 시군구가 없으면 시도 다음에 바로 읍면동
  const sgg = (p.sggnm ?? '').replace(/^(.+시)(.+구)$/, '$1 $2');
  return [sido, sgg, dong].filter(Boolean).join(' ');
}

const data = JSON.parse(readFileSync(input, 'utf8'));
const bytes = [];
const varint = (n) => {
  while (n >= 0x80) {
    bytes.push((n & 0x7f) | 0x80);
    n = Math.floor(n / 128);
  }
  bytes.push(n);
};
const zigzag = (n) => (n >= 0 ? n * 2 : -n * 2 - 1);
const names = [];
let px = 0;
let py = 0;
let points = 0;
for (const f of data.features) {
  const g = f.geometry;
  const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
  names.push(nameOf(f.properties));
  const rings = polygons.flat().map(ringFor);
  varint(rings.length);
  for (const ring of rings) {
    varint(ring.length);
    for (const [lon, lat] of ring) {
      const x = Math.round(lon * SCALE);
      const y = Math.round(lat * SCALE);
      varint(zigzag(x - px));
      varint(zigzag(y - py));
      px = x;
      py = y;
      points++;
    }
  }
}

const source = `// 자동 생성 파일. scripts/build-region-data.mjs로 다시 만든다. 직접 고치지 않는다.
// 출처: 통계청 SGIS 행정동 경계(공공누리 제1유형), vuski/admdongkor 보정본(CC BY 4.0, github.com/vuski/admdongkor)

/** 행정동 이름. 예: "경기 남양주시 와부읍" */
export const REGION_NAMES: readonly string[] = ${JSON.stringify(names)};

/** 행정동마다 [고리 수, (점 수, 점…)…]. 점은 1e-4° 정수 경도·위도의 앞 점과의 차이(zigzag varint, base64) */
export const REGION_SHAPES = { scale: ${SCALE}, data: '${Buffer.from(bytes).toString('base64')}' } as const;
`;
writeFileSync(OUT, source);
console.log(`행정동 ${names.length}곳, 점 ${points}개, 경계 ${bytes.length}바이트, 파일 ${Buffer.byteLength(source)}바이트`);
