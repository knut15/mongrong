import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ComponentType } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Photo } from '../../application';
import { ADJUSTMENT_RANGES, DEFAULT_ADJUSTMENTS, findPreset, lensLabels, toolValues, type AdjustmentKey, type EditSettings, type Effects, type FrameStyle } from '../../domain';
import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

// 편집 내역 페이지(edit-info-frames REQ-002). 지금 사진을 흐리게 깔고 지금 필름에 적용된 도구 7개 값을 모두 보여 준다.
// 다이얼·눈금은 이 화면에서만 쓰는 읽기 전용 그림이라 공통 컴포넌트로 두지 않는다.

/** 이 페이지가 쓰는 미리보기 속성. EditorScreen의 PreviewProps와 맞는다(서로 import하면 순환이 된다) */
type BackdropPreviewProps = {
  photo: Photo;
  settings: EditSettings;
  stamp: string | null;
  fit?: 'contain' | 'cover';
  blur?: number;
  onError?: (error: unknown) => void;
};

export type SummaryTool = { key: AdjustmentKey; label: string; icon: SFSymbol };

export type EditSummaryProps = {
  photo: Photo;
  settings: EditSettings;
  tools: readonly SummaryTool[];
  effects: readonly { key: keyof Effects; label: string }[];
  frames: readonly { key: FrameStyle; label: string }[];
  Preview: ComponentType<BackdropPreviewProps>;
  onPreviewError?: (error: unknown) => void;
  /** 이 쪽이 보일 때만 흐린 배경을 그린다(보이지 않는 쪽의 미리보기를 줄인다) */
  visible: boolean;
};

/** 다이얼 줄 크기 배율(2026-11-20 "사이즈를 1/5 정도 줄여") */
const SCALE = 0.8;
const DIAL = Math.round((touch.min + space.sm) * SCALE);
const SIDE = Math.round((touch.min - space.xs) * SCALE);
const ICON = Math.round((touch.icon - space.xs) * SCALE);
/** 눈금 개수(가운데가 0) */
const TICKS = 31;
const BACKDROP_BLUR = space.xl;

export const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);

export function EditSummary({ photo, settings, tools, effects, frames, Preview, onPreviewError, visible }: EditSummaryProps) {
  const styles = useThemedStyles(makeStyles);
  const preset = findPreset(settings.presetId);
  const shown = toolValues(preset.params, settings.intensity, settings.adjust);
  const base = toolValues(preset.params, settings.intensity, DEFAULT_ADJUSTMENTS);
  const onEffects = effects.filter((e) => settings.effects[e.key]);
  const frame = settings.frame === 'none' ? null : frames.find((f) => f.key === settings.frame)!.label;
  // 접사와 렌즈 필터도 켠 것만(toy-macro-lens-wide REQ-005)
  const extras = [...(settings.macro.on ? ['접사'] : []), ...lensLabels(settings.lens)];

  return (
    <View style={styles.page}>
      {visible ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          <Preview photo={photo} settings={settings} stamp={null} fit="cover" blur={BACKDROP_BLUR} onError={onPreviewError} />
        </View>
      ) : null}
      <View style={[StyleSheet.absoluteFill, styles.dim]} pointerEvents="none" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <Text style={styles.header}>
          {preset.name} · 강도 {settings.intensity}
        </Text>
        {tools.map((t) => (
          <ToolDial key={t.key} tool={t} tools={tools} value={Math.round(shown[t.key])} base={Math.round(base[t.key])} />
        ))}
        {onEffects.length || frame || extras.length ? (
          <View style={styles.chips}>
            {onEffects.map((e) => (
              <Text key={e.key} style={styles.chip}>
                {e.label}
              </Text>
            ))}
            {extras.map((label) => (
              <Text key={label} style={styles.chip}>
                {label}
              </Text>
            ))}
            {frame ? <Text style={styles.chip}>프레임 {frame}</Text> : null}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function ToolDial({ tool, tools, value, base }: { tool: SummaryTool; tools: readonly SummaryTool[]; value: number; base: number }) {
  const styles = useThemedStyles(makeStyles);
  const color = usePalette();
  const { min, max } = ADJUSTMENT_RANGES[tool.key];
  const at = tools.findIndex((t) => t.key === tool.key);
  const near = (offset: number) => tools[(at + offset + tools.length) % tools.length];
  const reach = Math.max(Math.abs(min), Math.abs(max));
  const sweep = Math.min(360, (Math.abs(value) / reach) * 360);
  const pos = (v: number) => `${((v - min) / (max - min)) * 100}%` as const;

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={`${tool.label} ${signed(value)}`} style={styles.tool}>
      <Text style={styles.toolName}>{tool.label}</Text>
      <View style={styles.dialRow}>
        {[near(-2), near(-1)].map((t, i) => (
          <View key={`${t.key}-l`} style={[styles.side, i === 0 ? styles.far : null]}>
            <SymbolView name={t.icon} size={ICON} tintColor={color.onScrim} />
          </View>
        ))}
        <View style={styles.dial}>
          <ValueArc sweep={sweep} counterClockwise={value < 0} />
          <Text style={[styles.value, value === base ? null : styles.valueChanged]}>{signed(value)}</Text>
        </View>
        {[near(1), near(2)].map((t, i) => (
          <View key={`${t.key}-r`} style={[styles.side, i === 1 ? styles.far : null]}>
            <SymbolView name={t.icon} size={ICON} tintColor={color.onScrim} />
          </View>
        ))}
      </View>
      <View style={styles.ruler}>
        {Array.from({ length: TICKS }, (_, i) => (
          <View key={i} style={[styles.tick, i % 5 === 0 ? styles.tickMajor : null]} />
        ))}
        <View style={[styles.baseDot, { left: pos(base) }]} />
        <View style={[styles.marker, { left: pos(value) }]} />
      </View>
    </View>
  );
}

/**
 * 다이얼 테두리 위의 값 호. 흰 테두리와 같은 지름·두께의 빨간 선이 12시에서 시작해
 * 양수는 시계 방향, 음수는 반시계 방향으로 sweep도만큼 이어진다.
 * 오른쪽·왼쪽 반을 각각 잘라 보이는 상자 안에서, 반원 테두리(위·오른쪽 변만 칠한 원)를 돌려 그린다.
 */
function ValueArc({ sweep, counterClockwise }: { sweep: number; counterClockwise: boolean }) {
  const styles = useThemedStyles(makeStyles);
  if (sweep <= 0) return null;
  // 반원 테두리는 회전 45도일 때 0~180도(오른쪽 반)를 덮는다. a도까지 보이려면 a-180도만큼 더 돌린다
  const turn = (a: number) => ({ transform: [{ rotate: `${45 + a - 180}deg` }] });
  return (
    <View pointerEvents="none" style={[styles.arc, counterClockwise ? styles.mirror : null]}>
      <View style={[styles.arcClip, styles.arcRight]}>
        <View style={[styles.halfRing, styles.halfRingInRight, turn(Math.min(sweep, 180))]} />
      </View>
      {sweep > 180 ? (
        <View style={[styles.arcClip, styles.arcLeft]}>
          <View style={[styles.halfRing, styles.halfRingInLeft, turn(sweep)]} />
        </View>
      ) : null}
    </View>
  );
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    page: { flex: 1, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.surface },
    dim: { backgroundColor: color.scrim, opacity: 0.45 },
    // 도구 줄 사이를 넓힌다(2026-11-20 "간격을 좀더 넓히고")
    content: { alignItems: 'center', gap: space.xxl, paddingVertical: space.lg, paddingHorizontal: space.md },
    header: {
      color: color.onScrim,
      fontSize: font.size.caption,
      lineHeight: font.lineHeight.caption,
      fontWeight: font.weight.bold,
      backgroundColor: color.scrim,
      borderRadius: radius.pill,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
      overflow: 'hidden',
    },
    tool: { alignItems: 'center', gap: space.sm, alignSelf: 'stretch' },
    toolName: {
      color: color.onScrim,
      fontSize: font.size.caption,
      lineHeight: font.lineHeight.caption,
      letterSpacing: font.letterSpacing.label,
      backgroundColor: color.scrim,
      borderRadius: radius.pill,
      paddingHorizontal: space.sm,
      overflow: 'hidden',
    },
    dialRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm + space.xs / 2 },
    side: {
      width: SIDE,
      height: SIDE,
      borderRadius: radius.pill,
      borderWidth: line.hairline,
      borderColor: color.divider,
      alignItems: 'center',
      justifyContent: 'center',
      opacity: 0.8,
    },
    far: { opacity: 0.45 },
    dial: {
      width: DIAL,
      height: DIAL,
      borderRadius: radius.pill,
      borderWidth: line.focus,
      borderColor: color.onScrim,
      backgroundColor: color.scrim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    // 다이얼 테두리 바깥쪽 끝에 맞춰 겹친다(다이얼 테두리 두께만큼 바깥으로)
    arc: { position: 'absolute', top: -line.focus, left: -line.focus, width: DIAL, height: DIAL },
    mirror: { transform: [{ scaleX: -1 }] },
    arcClip: { position: 'absolute', top: 0, width: DIAL / 2, height: DIAL, overflow: 'hidden' },
    arcRight: { left: DIAL / 2 },
    arcLeft: { left: 0 },
    halfRing: {
      position: 'absolute',
      top: 0,
      width: DIAL,
      height: DIAL,
      borderRadius: DIAL / 2,
      borderWidth: line.focus,
      borderColor: color.transparent,
      borderTopColor: color.accent,
      borderRightColor: color.accent,
    },
    halfRingInRight: { left: -DIAL / 2 },
    halfRingInLeft: { left: 0 },
    value: { color: color.onScrim, fontSize: font.size.caption, fontWeight: font.weight.medium },
    valueChanged: { color: color.accent },
    ruler: { width: '64%', height: space.md * SCALE, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    tick: { width: line.hairline, height: space.sm * SCALE, backgroundColor: color.divider },
    tickMajor: { height: space.md * SCALE, backgroundColor: color.onScrim },
    baseDot: { position: 'absolute', top: -space.sm, width: space.xs, height: space.xs, marginLeft: -space.xs / 2, borderRadius: radius.pill, backgroundColor: color.onScrim },
    marker: { position: 'absolute', bottom: 0, width: line.focus, height: (space.lg + space.xs) * SCALE, marginLeft: -line.focus / 2, backgroundColor: color.accent },
    chips: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
    chip: {
      color: color.onScrim,
      fontSize: font.size.caption,
      lineHeight: font.lineHeight.caption,
      borderWidth: line.hairline,
      borderColor: color.accent,
      borderRadius: radius.pill,
      paddingHorizontal: space.md,
      paddingVertical: space.xs,
      overflow: 'hidden',
    },
  });
