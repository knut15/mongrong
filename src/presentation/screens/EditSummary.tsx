import { SymbolView, type SFSymbol } from 'expo-symbols';
import type { ComponentType } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { Photo } from '../../application';
import { ADJUSTMENT_RANGES, DEFAULT_ADJUSTMENTS, findPreset, toolValues, type AdjustmentKey, type EditSettings, type Effects, type FrameStyle } from '../../domain';
import { font, line, radius, space, touch } from '../theme/tokens';
import { useThemedStyles, usePalette, type Palette } from '../theme';

// 편집 내역 페이지(edit-info-frames REQ-002). 지금 사진을 흐리게 깔고 바꾼 값만 보여 준다.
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

/** 다이얼 둘레의 점 개수(점으로 그린 호) */
const DIAL_DOTS = 36;
const DIAL = touch.min + space.sm;
/** 눈금 개수(가운데가 0) */
const TICKS = 31;
const BACKDROP_BLUR = space.xl;

export const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);

export function EditSummary({ photo, settings, tools, effects, frames, Preview, onPreviewError, visible }: EditSummaryProps) {
  const styles = useThemedStyles(makeStyles);
  const preset = findPreset(settings.presetId);
  const shown = toolValues(preset.params, settings.intensity, settings.adjust);
  const base = toolValues(preset.params, settings.intensity, DEFAULT_ADJUSTMENTS);
  const changed = tools.filter((t) => settings.adjust[t.key] !== 0);
  const onEffects = effects.filter((e) => settings.effects[e.key]);
  const frame = settings.frame === 'none' ? null : frames.find((f) => f.key === settings.frame)!.label;
  const empty = changed.length === 0 && onEffects.length === 0 && frame === null;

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
        {changed.map((t) => (
          <ToolDial key={t.key} tool={t} tools={tools} value={Math.round(shown[t.key])} base={Math.round(base[t.key])} />
        ))}
        {onEffects.length || frame ? (
          <View style={styles.chips}>
            {onEffects.map((e) => (
              <Text key={e.key} style={styles.chip}>
                {e.label}
              </Text>
            ))}
            {frame ? <Text style={styles.chip}>프레임 {frame}</Text> : null}
          </View>
        ) : null}
        {empty ? <Text style={styles.empty}>조정한 값이 없어요</Text> : null}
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
  const lit = Math.round((Math.abs(value) / reach) * DIAL_DOTS);
  // 위(12시)에서 시작해 양수는 시계 방향, 음수는 반시계 방향으로 점을 켠다
  const dots = Array.from({ length: lit }, (_, i) => {
    const angle = ((value >= 0 ? i : -i) / DIAL_DOTS) * Math.PI * 2 - Math.PI / 2;
    const r = DIAL / 2 - line.focus;
    return { left: DIAL / 2 + r * Math.cos(angle) - line.focus, top: DIAL / 2 + r * Math.sin(angle) - line.focus };
  });
  const pos = (v: number) => `${((v - min) / (max - min)) * 100}%` as const;

  return (
    <View accessible accessibilityRole="text" accessibilityLabel={`${tool.label} ${signed(value)}`} style={styles.tool}>
      <Text style={styles.toolName}>{tool.label}</Text>
      <View style={styles.dialRow}>
        {[near(-2), near(-1)].map((t, i) => (
          <View key={`${t.key}-l`} style={[styles.side, i === 0 ? styles.far : null]}>
            <SymbolView name={t.icon} size={touch.icon - space.xs} tintColor={color.onScrim} />
          </View>
        ))}
        <View style={styles.dial}>
          {dots.map((d, i) => (
            <View key={i} style={[styles.arcDot, d]} />
          ))}
          <Text style={[styles.value, value === base ? null : styles.valueChanged]}>{signed(value)}</Text>
        </View>
        {[near(1), near(2)].map((t, i) => (
          <View key={`${t.key}-r`} style={[styles.side, i === 1 ? styles.far : null]}>
            <SymbolView name={t.icon} size={touch.icon - space.xs} tintColor={color.onScrim} />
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

const makeStyles = (color: Palette) =>
  StyleSheet.create({
    page: { flex: 1, borderRadius: radius.lg, overflow: 'hidden', backgroundColor: color.surface },
    dim: { backgroundColor: color.scrim, opacity: 0.45 },
    content: { alignItems: 'center', gap: space.lg, paddingVertical: space.lg, paddingHorizontal: space.md },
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
    dialRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
    side: {
      width: touch.min - space.xs,
      height: touch.min - space.xs,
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
      borderWidth: line.hairline,
      borderColor: color.onScrim,
      backgroundColor: color.scrim,
      alignItems: 'center',
      justifyContent: 'center',
    },
    arcDot: { position: 'absolute', width: line.focus * 2, height: line.focus * 2, borderRadius: radius.pill, backgroundColor: color.accent },
    value: { color: color.onScrim, fontSize: font.size.body, fontWeight: font.weight.medium },
    valueChanged: { color: color.accent },
    ruler: { width: '80%', height: space.md, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
    tick: { width: line.hairline, height: space.sm, backgroundColor: color.divider },
    tickMajor: { height: space.md, backgroundColor: color.onScrim },
    baseDot: { position: 'absolute', top: -space.sm, width: space.xs, height: space.xs, marginLeft: -space.xs / 2, borderRadius: radius.pill, backgroundColor: color.onScrim },
    marker: { position: 'absolute', bottom: 0, width: line.focus, height: space.lg + space.xs, marginLeft: -line.focus / 2, backgroundColor: color.accent },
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
    empty: { color: color.onScrim, fontSize: font.size.body, backgroundColor: color.scrim, borderRadius: radius.pill, paddingHorizontal: space.lg, paddingVertical: space.sm, overflow: 'hidden' },
  });
