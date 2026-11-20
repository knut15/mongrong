import type { SFSymbol } from 'expo-symbols';
import { useCallback, useMemo, useRef, useState, type ComponentType } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Atlas, Clock, ErrorReporter, ExportOutcome, Photo, PhotoExporter, PickOutcome } from '../../application';
import {
  ADJUSTMENT_RANGES,
  DEFAULT_ADJUSTMENTS,
  DEFAULT_INTENSITY,
  DEFAULT_SETTINGS,
  deltaFor,
  toolValues,
  FILM_PRESETS,
  recipesFor,
  applyRecipe,
  matchesRecipe,
  findPreset,
  formatDateStamp,
  ORIGINAL_SETTINGS,
  stampDate,
  placeLabel,
  lensLine,
  settingsLine,
  formatTakenAt,
  type AdjustmentKey,
  type EditSettings,
  type Effects,
  type FrameStyle,
  type GeoPoint,
} from '../../domain';
import { Button, ChoiceGroup, DotMap, HoldToCompare, IconButton, IntensitySlider, Notice, PageDots, PresetChip, TabBar, Toast, Toggle, ToolButton } from '../components';
import { space, touch } from '../theme/tokens';
import { useThemedStyles, type Palette } from '../theme';
import { EditSummary } from './EditSummary';
import { CAMERA_UNAVAILABLE_MESSAGE, problemOf, SourceProblemNotice, type PhotoSource, type SourceProblem } from './SourceProblemNotice';

export type PreviewProps = {
  photo: Photo;
  settings: EditSettings;
  stamp: string | null;
  accessibilityLabel?: string;
  fit?: 'contain' | 'cover';
  /** 좌우 원본 비교 위치(0..1). 없으면 비교하지 않는다 */
  split?: number | null;
  onError?: (error: unknown) => void;
  /** 흐림 반경. 편집 내역 페이지 배경(edit-info-frames REQ-002) */
  blur?: number;
  /** 와이드 위치를 끄는 동안의 안내선 색(toy-macro-lens-wide REQ-001) */
  cropGuide?: string | null;
};

export type EditorScreenProps = {
  /** 처음 보여 줄 사진. [다른 사진]으로 화면 안에서 바뀐다 */
  photo: Photo;
  /** 사진 고르기. 첫 화면으로 돌아가지 않고 이 화면에서 연다(editor-repick REQ-001) */
  pick: () => Promise<PickOutcome>;
  /** 카메라로 찍어 이 화면에서 사진 바꾸기(camera-capture) */
  capture: () => Promise<PickOutcome>;
  onPhotoChange?: (photo: Photo) => void;
  exporter: PhotoExporter;
  clock: Clock;
  reporter: ErrorReporter;
  /** 필터 미리보기. bootstrap이 Skia 구현을, 테스트가 가짜를 넣는다 */
  Preview: ComponentType<PreviewProps>;
  onOpenSettings: () => void;
  /** 테마 화면 열기(themes: 어느 화면에서든). 돌아오면 사진·설정은 그대로 */
  onOpenThemes?: () => void;
  /** 점 지도 데이터(photo-map). 없으면 지도 페이지를 두지 않는다 */
  atlas?: Atlas;
};

const EFFECTS: { key: keyof Effects; label: string }[] = [
  { key: 'grain', label: '그레인' },
  { key: 'lightLeak', label: '빛샘' },
  { key: 'dateStamp', label: '날짜' },
];

/** 사진 프레임(edit-info-frames REQ-003) */
const FRAMES: { key: FrameStyle; label: string }[] = [
  { key: 'none', label: '없음' },
  { key: 'camera', label: '카메라' },
  { key: 'wide', label: '와이드' },
];

type Tab = 'filter' | 'effect' | 'edit';
/** [필터] 탭 안에서 필터 줄과 레시피 줄 바꾸기(recipes REQ-002) */
type FilterView = 'presets' | 'recipes';
const FILTER_VIEWS: { key: FilterView; label: string }[] = [
  { key: 'presets', label: '필름' },
  { key: 'recipes', label: '레시피' },
];
const TABS = [
  { key: 'filter', label: '필터' },
  { key: 'effect', label: '이펙트' },
  { key: 'edit', label: '편집' },
] as const;

/** 편집 도구(editor-tabs REQ-002). 아이콘은 SF Symbol */
const TOOLS: { key: AdjustmentKey; label: string; icon: SFSymbol }[] = [
  { key: 'brightness', label: '밝기', icon: 'sun.max' },
  { key: 'contrast', label: '대비', icon: 'circle.lefthalf.filled' },
  { key: 'saturation', label: '채도', icon: 'drop' },
  { key: 'warmth', label: '색온도', icon: 'thermometer.medium' },
  { key: 'fade', label: '바랜', icon: 'cloud.fog' },
  { key: 'vignette', label: '비네팅', icon: 'camera.aperture' },
  { key: 'grain', label: '그레인', icon: 'aqi.medium' },
];

/** 사진 영역을 왼쪽으로 밀면 편집 내역, 한 번 더 밀면 지도(edit-info-frames REQ-001, photo-map REQ-002) */
type Page = 'photo' | 'edits' | 'map';
const ALL_PAGES: { key: Page; label: string }[] = [
  { key: 'photo', label: '사진 보기' },
  { key: 'edits', label: '편집 내역 보기' },
  { key: 'map', label: '정보 보기' },
];

type Action = 'save' | 'share';
type Busy = Action | 'pick' | 'capture';

/** 편집 화면(F-1~F-4) */
export function EditorScreen({ photo: initialPhoto, pick, capture, onPhotoChange, exporter, clock, reporter, Preview, onOpenSettings, onOpenThemes, atlas }: EditorScreenProps) {
  const styles = useThemedStyles(makeStyles);
  const [photo, setPhoto] = useState<Photo>(initialPhoto);
  const [settings, setSettings] = useState<EditSettings>(DEFAULT_SETTINGS);
  const [running, setRunning] = useState<Busy | null>(null);
  const [pickProblem, setPickProblem] = useState<SourceProblem>(null);
  const [result, setResult] = useState<{ action: Action; outcome: ExportOutcome } | null>(null);
  // 알리기만 하는 메시지(저장 완료, 카메라 없음)는 토스트로(toast REQ-001)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const showToast = (message: string) => setToast((t) => ({ id: (t?.id ?? 0) + 1, message }));
  const [previewFailed, setPreviewFailed] = useState(false);
  const [tab, setTab] = useState<Tab>('filter');
  const [filterView, setFilterView] = useState<FilterView>('presets');
  const [tool, setTool] = useState<AdjustmentKey>('brightness');
  // 사진을 누르고 있는 동안 원본(hold-original). 미리보기에만 원본 설정을 넘기고 설정·저장은 그대로다
  const [showingOriginal, setShowingOriginal] = useState(false);
  const [page, setPage] = useState<Page>('photo');
  // 편집 내역의 흐린 배경은 밀기 시작할 때부터 그려 두고 남긴다(멈춘 뒤 그리면 늦게 뜬다, 2026-11-20)
  const [backdrop, setBackdrop] = useState(false);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const pager = useRef<ScrollViewInstance>(null);
  // 지도 데이터가 없으면 사진·편집 내역 2쪽
  const pages = atlas ? ALL_PAGES : ALL_PAGES.filter((p) => p.key !== 'map');
  const goTo = (next: Page, animated = true) => {
    setPage(next);
    if (next !== 'photo') setBackdrop(true);
    if (next !== 'photo') setShowingOriginal(false);
    pager.current?.scrollTo({ x: pages.findIndex((p) => p.key === next) * pageSize.width, animated });
  };
  // 짧게 밀어도 넘어간다(2026-11-20 "슬라이드가 좀더 작은 영역에서도"): 손을 뗄 때 폭의 15% 이상 밀었으면 그 방향 쪽으로
  const dragFrom = useRef(0);
  const onReleased = (x: number) => {
    if (!pageSize.width) return;
    const from = Math.round(dragFrom.current / pageSize.width);
    const moved = (x - dragFrom.current) / pageSize.width;
    const step = moved >= SWIPE_SHARE ? 1 : moved <= -SWIPE_SHARE ? -1 : 0;
    goTo(pages[Math.min(pages.length - 1, Math.max(0, from + step))].key);
  };
  const onPaged = (x: number) => {
    const at = pageSize.width ? Math.round(x / pageSize.width) : 0;
    const next = pages[Math.min(pages.length - 1, Math.max(0, at))].key;
    setPage(next);
    if (next !== 'photo') setShowingOriginal(false);
  };
  const isLand = useCallback((point: GeoPoint) => atlas?.isLand(point) ?? false, [atlas]);
  // 한국 안이면 행정동 경계로, 밖(해외·바다)이면 가까운 도시로(photo-info REQ-001)
  const placeName = useMemo(
    () => (atlas && photo.location ? (atlas.regionAt(photo.location) ?? placeLabel(photo.location, atlas.places())) : null),
    [atlas, photo.location],
  );
  // 촬영 시각과 설정은 한 줄로, 카메라 모델 줄과 위·경도는 두지 않는다(info-overlay REQ-002)
  const summary = [formatTakenAt(photo.exifDate), photo.camera ? settingsLine(photo.camera) : null].filter(Boolean).join(' · ') || null;
  const details = useMemo(() => {
    const lens = photo.camera ? lensLine(photo.camera) : null;
    return lens ? [lens] : [];
  }, [photo.camera]);
  // 미리보기 7개(큰 미리보기와 썸네일)가 같은 실패를 알려도 한 번만 보고한다(REQ-009, 리뷰 R-2)
  const reported = useRef(false);
  const onPreviewError = useCallback(
    (error: unknown) => {
      if (!reported.current) {
        reported.current = true;
        reporter.report(error, { feature: 'preview' });
      }
      setPreviewFailed(true);
    },
    [reporter],
  );

  const dateText = useMemo(() => formatDateStamp(stampDate(photo.exifDate, clock.today())), [photo.exifDate, clock]);
  const stamp = settings.effects.dateStamp ? dateText : null;
  const update = (patch: Partial<EditSettings>) => {
    setResult(null);
    setPickProblem(null);
    setSettings((s) => ({ ...s, ...patch }));
  };

  const run = async (action: Action) => {
    if (running) return;
    setRunning(action);
    setResult(null);
    setPickProblem(null);
    const outcome = await (action === 'save' ? exporter.save(photo, settings) : exporter.share(photo, settings));
    setRunning(null);
    if (outcome === 'saved') showToast(SAVED_MESSAGE);
    else setResult({ action, outcome });
  };

  // 고른 사진으로 이 화면에서 바꾼다. 설정은 그대로 두고, 이전 사진의 안내는 지운다
  const repick = async (source: PhotoSource = 'library') => {
    if (running) return;
    setRunning(source === 'camera' ? 'capture' : 'pick');
    setPickProblem(null);
    const outcome = await (source === 'camera' ? capture() : pick());
    setRunning(null);
    if (outcome.kind === 'picked') {
      setPhoto(outcome.photo);
      setResult(null);
      setToast(null);
      setPreviewFailed(false);
      goTo('photo', false);
      reported.current = false;
      onPhotoChange?.(outcome.photo);
    } else if (outcome.kind === 'unavailable') {
      showToast(CAMERA_UNAVAILABLE_MESSAGE);
    } else {
      setPickProblem(problemOf(outcome, source));
    }
  };

  const preset = findPreset(settings.presetId);
  // [편집]은 고른 필터의 값(강도 반영)을 보여 주고, 저장하는 것은 거기서 직접 바꾼 양이다(preset-edit-values)
  const shownTools = toolValues(preset.params, settings.intensity, settings.adjust);
  const setDelta = (key: AdjustmentKey, delta: number) => update({ adjust: { ...settings.adjust, [key]: delta } });
  const range = ADJUSTMENT_RANGES[tool];
  const toolLabel = TOOLS.find((t) => t.key === tool)!.label;

  const photoPage = () => (
    <HoldToCompare showingOriginal={showingOriginal} onChange={setShowingOriginal} accessibilityLabel={`${preset.name} 필름을 입힌 사진`}>
      <Preview
        photo={photo}
        settings={showingOriginal ? ORIGINAL_SETTINGS : settings}
        stamp={showingOriginal ? null : stamp}
        accessibilityLabel={showingOriginal ? '원본 사진' : `${preset.name} 필름을 입힌 사진 미리보기`}
        onError={onPreviewError}
      />
    </HoldToCompare>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.sourceButtons}>
          <Button label="다른 사진" variant="ghost" onPress={() => repick('library')} loading={running === 'pick'} disabled={running !== null && running !== 'pick'} />
          <IconButton icon="camera" label="촬영" onPress={() => repick('camera')} disabled={running !== null} accessibilityHint="찍은 사진으로 바꿉니다" />
        </View>
        <View style={styles.sourceButtons}>
          {onOpenThemes ? <IconButton icon="paintpalette" label="테마" onPress={onOpenThemes} accessibilityHint="앱 색 테마를 고릅니다" /> : null}
        </View>
      </View>
      <View testID="photo-area" style={styles.preview} onLayout={(e) => setPageSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        <ScrollView
          ref={pager}
          testID="photo-pages"
          horizontal
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          onScrollBeginDrag={(e) => {
            setBackdrop(true);
            dragFrom.current = e.nativeEvent.contentOffset.x;
          }}
          onScrollEndDrag={(e) => onReleased(e.nativeEvent.contentOffset.x)}
          onMomentumScrollEnd={(e) => onPaged(e.nativeEvent.contentOffset.x)}
        >
          <View style={pageSize}>{photoPage()}</View>
          <View style={pageSize}>
            <EditSummary photo={photo} settings={settings} tools={TOOLS} effects={EFFECTS} frames={FRAMES} Preview={Preview} onPreviewError={onPreviewError} visible={backdrop || page === 'edits'} />
          </View>
          {atlas ? (
            <View style={pageSize}>
              <DotMap location={photo.location} isLand={isLand} placeName={placeName} summary={summary} details={details} />
            </View>
          ) : null}
        </ScrollView>
      </View>
      <PageDots pages={pages} selected={page} onSelect={(p) => goTo(p)} />
      <View style={styles.notices}>
        {previewFailed ? (
          <Notice tone="error" message="사진을 표시하지 못했어요. 다른 사진을 골라 주세요." actionLabel="다른 사진 고르기" onAction={() => repick('library')} />
        ) : null}
        <SourceProblemNotice problem={pickProblem} onOpenSettings={onOpenSettings} onRetry={repick} />
        <ResultNotice result={result} onOpenSettings={onOpenSettings} onRetry={(a) => run(a)} />
      </View>

      {tab === 'filter' ? (
        <View>
          <TabBar tabs={FILTER_VIEWS} selected={filterView} onSelect={setFilterView} />
          {filterView === 'presets' ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.rowContent}>
              {FILM_PRESETS.map((p) => (
                <PresetChip
                  key={p.id}
                  name={p.name}
                  selected={p.id === settings.presetId}
                  onPress={() => update({ presetId: p.id, intensity: DEFAULT_INTENSITY, adjust: DEFAULT_ADJUSTMENTS })}
                  preview={<Preview photo={photo} settings={{ ...settings, presetId: p.id, effects: { ...settings.effects, dateStamp: false } }} stamp={null} fit="cover" onError={onPreviewError} />}
                />
              ))}
            </ScrollView>
          ) : (
            <View>
              {/* 고른 필름의 레시피만 보여 준다. 제목 줄은 두지 않는다: [필름]과 높이가 달라 전환할 때 화면이 흔들렸다 */}
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.rowContent}>
              {recipesFor(settings.presetId).map((r) => (
                <PresetChip
                  key={r.id}
                  name={r.name}
                  kind="레시피"
                  hint={r.note}
                  selected={matchesRecipe(settings, r)}
                  onPress={() => update(applyRecipe(r, settings))}
                  preview={<Preview photo={photo} settings={applyRecipe(r, settings)} stamp={null} fit="cover" onError={onPreviewError} />}
                />
              ))}
              </ScrollView>
            </View>
          )}
          <View style={styles.panel}>
            <IntensitySlider value={settings.intensity} onChange={(intensity) => update({ intensity })} />
          </View>
        </View>
      ) : null}

      {tab === 'effect' ? (
        <View style={styles.effectPanel}>
          <View style={styles.toggles}>
            {EFFECTS.map((e) => (
              <Toggle key={e.key} label={e.label} value={settings.effects[e.key]} onChange={(v) => update({ effects: { ...settings.effects, [e.key]: v } })} />
            ))}
          </View>
          <ChoiceGroup label="프레임" options={FRAMES} selected={settings.frame} onSelect={(frame) => update({ frame })} />
        </View>
      ) : null}

      {tab === 'edit' ? (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.rowContent}>
            {TOOLS.map((t) => (
              <ToolButton key={t.key} label={t.label} icon={t.icon} selected={t.key === tool} changed={settings.adjust[t.key] !== 0} onPress={() => setTool(t.key)} />
            ))}
          </ScrollView>
          <View style={[styles.panel, styles.toolRow]}>
            <View style={styles.toolSlider}>
              <IntensitySlider label={toolLabel} accessibilityLabel={`${toolLabel} 값`} min={range.min} max={range.max} value={shownTools[tool]} onChange={(v) => setDelta(tool, deltaFor(preset.params, settings.intensity, tool, v))} />
            </View>
            <IconButton
              icon="arrow.counterclockwise"
              label="되돌리기"
              onPress={() => setDelta(tool, 0)}
              disabled={settings.adjust[tool] === 0}
              accessibilityHint={`${toolLabel}을 ${preset.name} 필터 값으로 돌립니다`}
            />
          </View>
        </View>
      ) : null}

      <TabBar tabs={TABS} selected={tab} onSelect={setTab} />
      <View style={styles.actions}>
        <View style={styles.action}>
          <Button label="공유" variant="ghost" onPress={() => run('share')} loading={running === 'share'} disabled={running !== null && running !== 'share'} />
        </View>
        <View style={styles.action}>
          <Button label="저장" onPress={() => run('save')} loading={running === 'save'} disabled={running !== null && running !== 'save'} />
        </View>
      </View>
      {toast ? <Toast key={toast.id} message={toast.message} bottom={TOAST_BOTTOM} onHide={() => setToast(null)} /> : null}
    </SafeAreaView>
  );
}

const SAVED_MESSAGE = '사진 보관함에 저장했어요.';
/** 손을 뗄 때 이만큼(폭 대비) 밀었으면 다음·이전 쪽으로 넘긴다 */
const SWIPE_SHARE = 0.15;
/** 아래 탭과 공유·저장 버튼 위 */
const TOAST_BOTTOM = touch.min * 3 + space.xl * 2;

function ResultNotice({
  result,
  onOpenSettings,
  onRetry,
}: {
  result: { action: Action; outcome: ExportOutcome } | null;
  onOpenSettings: () => void;
  onRetry: (action: Action) => void;
}) {
  if (!result) return null;
  switch (result.outcome) {
    // 저장 완료는 토스트로 알린다(toast)
    case 'denied':
      return <Notice tone="permission" message="저장하려면 사진 보관함에 사진 추가를 허용해 주세요." actionLabel="설정 열기" onAction={onOpenSettings} />;
    case 'failed':
      return (
        <Notice
          tone="error"
          message={result.action === 'save' ? '저장하지 못했어요. 다시 시도해 주세요.' : '공유하지 못했어요. 다시 시도해 주세요.'}
          actionLabel="다시 시도"
          onAction={() => onRetry(result.action)}
        />
      );
    default:
      return null;
  }
}

const makeStyles = (color: Palette) =>
  StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  sourceButtons: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: space.lg, paddingBottom: space.sm },
  preview: { flex: 1, marginHorizontal: space.lg },
  notices: { paddingHorizontal: space.lg, gap: space.sm, paddingTop: space.sm },
  // 가로 목록이 남는 세로 공간을 차지하지 않게 한다(리뷰 R-4)
  row: { flexGrow: 0 },
  rowContent: { gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  panel: { paddingHorizontal: space.lg, paddingBottom: space.sm },
  effectPanel: { paddingHorizontal: space.lg, paddingTop: space.md, paddingBottom: space.sm, gap: space.md },
  toggles: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  toolRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  toolSlider: { flex: 1 },
  actions: { flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.sm },
  action: { flex: 1 },
});
