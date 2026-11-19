import { memo, useMemo, useState } from 'react';
import { StyleSheet, Text, View, type LayoutChangeEvent } from 'react-native';

import { dotGrid, formatCoordinate, type GeoPoint } from '../../domain';
import { font, radius, space } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';

export type DotMapProps = {
  /** 찍은 위치. 없으면 위치 없음 안내(photo-map REQ-005) */
  location: GeoPoint | null;
  isLand: (point: GeoPoint) => boolean;
  /** 가까운 도시 문구. 예: "제주에서 23km" */
  placeName: string | null;
};

/** 가로 점 수(홀수: 가운데 점이 찍은 위치) */
export const DOT_COLUMNS = 41;
/** 가로 범위(km)(photo-map REQ-003) */
export const MAP_WIDTH_KM = 300;

export const NO_LOCATION_TITLE = '이 사진에는 위치 정보가 없어요.';
export const NO_LOCATION_BODY = '앱에서 찍은 사진이나 위치를 빼고 고른 사진은 위치가 없어요.';

/** 찍은 곳 주변을 점으로 그린 지도(photo-map REQ-003·004). 육지에만 점을 찍고 찍은 위치는 강조색 큰 점 */
export function DotMap({ location, isLand, placeName }: DotMapProps) {
  const styles = useThemedStyles(makeStyles);
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);
  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setSize((s) => (s && s.width === width && s.height === height ? s : { width, height }));
  };

  if (!location) {
    return (
      <View style={[styles.card, styles.empty]}>
        <Text style={styles.title} lineBreakStrategyIOS="hangul-word">{NO_LOCATION_TITLE}</Text>
        <Text style={styles.body} lineBreakStrategyIOS="hangul-word">{NO_LOCATION_BODY}</Text>
      </View>
    );
  }

  const coordinate = formatCoordinate(location);
  return (
    <View style={styles.card}>
      <View style={styles.map} onLayout={onLayout} accessible role="img" accessibilityLabel={`찍은 곳 지도${placeName ? `, ${placeName}` : ''}`}>
        {size ? <Dots location={location} isLand={isLand} width={size.width} height={size.height} styles={styles} /> : null}
      </View>
      <View style={styles.caption}>
        {placeName ? <Text style={styles.place}>{placeName}</Text> : null}
        <Text style={styles.body}>{coordinate}</Text>
      </View>
    </View>
  );
}

type Styles = ReturnType<typeof makeStyles>;

const Dots = memo(function Dots({ location, isLand, width, height, styles }: { location: GeoPoint; isLand: (p: GeoPoint) => boolean; width: number; height: number; styles: Styles }) {
  const step = width / DOT_COLUMNS;
  // 세로도 같은 간격. 홀수로 맞춰 가운데 점이 한가운데 오게 한다
  const fit = Math.max(1, Math.floor(height / step));
  const rows = fit % 2 === 1 ? fit : fit - 1;
  const grid = useMemo(() => dotGrid(location, isLand, { cols: DOT_COLUMNS, rows, widthKm: MAP_WIDTH_KM }), [location, isLand, rows]);
  const top = (height - rows * step) / 2;
  const dot = step * 0.42;
  const marker = step * 1.1;
  const halo = step * 2.4;
  const center = (col: number, row: number) => ({ x: (col + 0.5) * step, y: top + (row + 0.5) * step });
  const m = center(grid.marker.col, grid.marker.row);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="dot-map">
      {grid.land.map((land, i) => {
        if (!land) return null;
        const p = center(i % grid.cols, Math.floor(i / grid.cols));
        return <View key={i} style={[styles.land, { left: p.x - dot / 2, top: p.y - dot / 2, width: dot, height: dot, borderRadius: dot / 2 }]} />;
      })}
      <View style={[styles.halo, { left: m.x - halo / 2, top: m.y - halo / 2, width: halo, height: halo, borderRadius: halo / 2 }]} />
      <View testID="dot-map-marker" style={[styles.marker, { left: m.x - marker / 2, top: m.y - marker / 2, width: marker, height: marker, borderRadius: marker / 2 }]} />
    </View>
  );
});

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    card: { flex: 1, backgroundColor: color.surface, borderRadius: radius.lg, overflow: 'hidden' },
    empty: { alignItems: 'center', justifyContent: 'center', padding: space.xl, gap: space.sm },
    map: { flex: 1, margin: space.lg },
    land: { position: 'absolute', backgroundColor: color.textMuted, opacity: 0.55 },
    halo: { position: 'absolute', backgroundColor: color.accent, opacity: 0.22 },
    marker: { position: 'absolute', backgroundColor: color.accent },
    caption: { paddingHorizontal: space.lg, paddingBottom: space.lg, gap: space.xs },
    title: { color: color.text, fontSize: font.size.label, fontWeight: font.weight.bold, textAlign: 'center' },
    place: { color: color.text, fontSize: font.size.label, fontWeight: font.weight.bold, textAlign: 'center' },
    body: { color: color.textMuted, fontSize: font.size.body, lineHeight: font.lineHeight.body, textAlign: 'center' },
  });
