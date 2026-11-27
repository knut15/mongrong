import type { SFSymbol } from 'expo-symbols';
import { useCallback, useMemo, useRef, useState, type ComponentType } from 'react';
import { ScrollView, StyleSheet, Text, View, type GestureResponderEvent, type ScrollViewInstance } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Atlas, Clock, ErrorReporter, ExportOutcome, Photo, PhotoExporter, PickOutcome } from '../../application';
import {
  ADJUSTMENT_RANGES,
  CPL_FIRST,
  CPL_MAX,
  DEFAULT_ADJUSTMENTS,
  MACRO_LEVELS,
  ND_FIRST,
  NEW_PRESETS,
  clampWideOffset,
  fitFrame,
  wideSlack,
  DEFAULT_INTENSITY,
  DEFAULT_SETTINGS,
  deltaFor,
  toolValues,
  FILM_PRESETS,
  FULL_EDITION,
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
  type Edition,
  type Effects,
  type FrameStyle,
  type GeoPoint,
  type NdStops,
} from '../../domain';
import { Button, ChoiceGroup, ColorSwatch, DotMap, FocusPad, HoldToCompare, IconButton, IntensitySlider, Notice, PageDots, PresetChip, ShareButton, StepGauge, TabBar, Toast, ToolButton } from '../components';
import { font, line, radius, space, touch } from '../theme/tokens';
import { usePalette, useThemedStyles, type Palette } from '../theme';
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
  /** 숨길 필름·프레임(free-v1). 없으면 모두 보인다 */
  edition?: Edition;
};

const EFFECTS: { key: keyof Effects; label: string }[] = [
  { key: 'grain', label: '그레인' },
  { key: 'lightLeak', label: '빛샘' },
  { key: 'dateStamp', label: '날짜' },
];

/** 사진 프레임(edit-info-frames REQ-003) */
const FRAMES: { key: FrameStyle; label: string; icon?: SFSymbol }[] = [
  { key: 'none', label: '없음', icon: 'nosign' },
  { key: 'camera', label: 'camera info' },
  { key: 'wide', label: 'wide' },
  { key: 'strip', label: 'date' },
];

/** ND 단계(toy-macro-lens-wide REQ-004). key는 어둡게 하는 스톱 수 */
const ND_STEPS: { key: '1' | '2' | '3'; label: string }[] = [
  { key: '1', label: 'ND2' },
  { key: '2', label: 'ND4' },
  { key: '3', label: 'ND8' },
];
/** 와이드 위치 끌기: 이만큼(pt) 움직여야 끌기로 본다 */
const PAN_START = 4;
/** 접사 패드와 사진 가장자리 사이 */
const PAD_INSET = space.sm + line.focus;

type Tab = 'filter' | 'effect' | 'edit';
/** [필터] 탭 안에서 필터 줄과 레시피 줄 바꾸기(recipes REQ-002) */
type FilterView = 'presets' | 'recipes';
const FILTER_VIEWS: { key: FilterView; label: string }[] = [
  { key: 'presets', label: '필름' },
  { key: 'recipes', label: '레시피' },
];
/** 아래 탭 이름은 영어로 쓴다(tab-polish REQ-001) */
const TABS: { key: Tab; label: string; icon: SFSymbol }[] = [
  { key: 'filter', label: 'Filter', icon: 'film' },
  { key: 'effect', label: 'Effect', icon: 'sparkles' },
  { key: 'edit', label: 'Edit', icon: 'slider.horizontal.3' },
];

/** 이펙트 탭의 타일(tab-polish REQ-004). 켜고 끄기만 하는 것과 조작 카드가 있는 것이 섞여 있다 */
type EffectTile = keyof Effects | 'macro' | 'frame' | 'nd' | 'cpl' | 'uv';
const EFFECT_TILES: { key: EffectTile; label: string; icon: SFSymbol }[] = [
  { key: 'grain', label: '그레인', icon: 'aqi.medium' },
  { key: 'lightLeak', label: '빛샘', icon: 'rays' },
  { key: 'dateStamp', label: '날짜', icon: 'calendar' },
  { key: 'macro', label: '접사', icon: 'camera.macro' },
  { key: 'frame', label: '프레임', icon: 'photo.artframe' },
  { key: 'nd', label: 'ND', icon: 'circle.righthalf.filled' },
  { key: 'cpl', label: 'CPL', icon: 'camera.filters' },
  { key: 'uv', label: 'UV', icon: 'sun.max' },
];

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
export function EditorScreen({ photo: initialPhoto, pick, capture, onPhotoChange, exporter, clock, reporter, Preview, onOpenSettings, onOpenThemes, atlas, edition = FULL_EDITION }: EditorScreenProps) {
  const styles = useThemedStyles(makeStyles);
  const palette = usePalette();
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
  // 이펙트 탭에서 조작 카드를 보여 줄 타일(없으면 카드 없음)
  const [effectTile, setEffectTile] = useState<EffectTile | null>(null);
  // 사진을 누르고 있는 동안 원본(hold-original). 미리보기에만 원본 설정을 넘기고 설정·저장은 그대로다
  const [showingOriginal, setShowingOriginal] = useState(false);
  const [page, setPage] = useState<Page>('photo');
  // 편집 내역의 흐린 배경은 밀기 시작할 때부터 그려 두고 남긴다(멈춘 뒤 그리면 늦게 뜬다, 2026-11-20)
  const [backdrop, setBackdrop] = useState(false);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const pager = useRef<ScrollViewInstance>(null);
  // 지도 데이터가 없으면 사진·편집 내역 2쪽
  const pages = atlas ? ALL_PAGES : ALL_PAGES.filter((p) => p.key !== 'map');
  const presets = FILM_PRESETS.filter((p) => !edition.hiddenPresets.includes(p.id));
  const frames = FRAMES.filter((f) => !edition.hiddenFrames.includes(f.key));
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
      // 사진마다 다른 값: 와이드 위치와 접사 초점은 가운데로 돌린다
      setSettings((s) => ({ ...s, wideOffset: 0, macro: { ...s.macro, x: 0.5, y: 0.5 } }));
      setPanHintSeen(false);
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

  // 와이드 프레임의 사진 위치 맞추기(toy-macro-lens-wide REQ-001). 사진이 잘리는 방향으로만 끌 수 있다
  const slack = settings.frame === 'wide' ? wideSlack(photo.size) : null;
  // 접사 패드는 접사가 켜져 있고 [Effect] 탭에서 접사 타일을 보고 있을 때만 사진 위에 뜬다(REQ-003).
  // 프레임 같은 다른 타일을 고르면 패드가 내려가 사진을 끌어 위치를 맞출 수 있다(2026-11-20 사용자 요청). 접사 효과는 켜진 채다
  const padShown = settings.macro.on && tab === 'effect' && effectTile === 'macro';
  const fitted = pageSize.width && pageSize.height ? fitFrame(settings.frame, photo.size, pageSize, settings.wideOffset) : null;
  const swipeLocked = padShown && page === 'photo';
  const [panning, setPanning] = useState(false);
  const [panHintSeen, setPanHintSeen] = useState(false);
  const pan = useRef({ x: 0, y: 0, from: 0 });
  const along = (e: GestureResponderEvent) => {
    const dx = e.nativeEvent.pageX - pan.current.x;
    const dy = e.nativeEvent.pageY - pan.current.y;
    return slack?.axis === 'horizontal' ? { main: dx, cross: dy } : { main: dy, cross: dx };
  };
  // 미리보기에서 사진이 움직일 수 있는 길이(pt). 이 절반이 위치 100에 해당한다
  const slackPt = fitted && slack ? (slack.axis === 'vertical' ? fitted.layout.image.height - fitted.layout.photo.height : fitted.layout.image.width - fitted.layout.photo.width) : 0;
  const canPan = slack !== null && slackPt > 0 && !padShown && page === 'photo';
  const panHandlers = {
    onStartShouldSetResponderCapture: (e: GestureResponderEvent) => {
      pan.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY, from: settings.wideOffset };
      return false;
    },
    onMoveShouldSetResponderCapture: (e: GestureResponderEvent) => {
      if (!canPan) return false;
      const { main, cross } = along(e);
      return Math.abs(main) > PAN_START && Math.abs(main) > Math.abs(cross);
    },
    // true를 돌려주면 사진 쪽 가로 넘김(스크롤)이 이 손가락을 가져가지 않는다
    onResponderGrant: () => {
      setPanning(true);
      setPanHintSeen(true);
      setShowingOriginal(false);
      return true;
    },
    // 손가락을 아래·오른쪽으로 끌면 사진이 따라 움직여 위·왼쪽 부분이 보인다(위치 값은 줄어든다)
    onResponderMove: (e: GestureResponderEvent) => update({ wideOffset: clampWideOffset(pan.current.from - (along(e).main / (slackPt / 2)) * 100) }),
    onResponderRelease: () => setPanning(false),
    onResponderTerminate: () => setPanning(false),
    onResponderTerminationRequest: () => false,
  };
  // 패드 자리 = 사진이 보이는 자리에서 안쪽으로 PAD_INSET. 패드 안 위치(0..1)와 초점(사진이 보이는 자리 기준 0..1)을 서로 바꾼다
  const padBox = fitted
    ? { left: fitted.origin.x + fitted.layout.photo.x + PAD_INSET, top: fitted.origin.y + fitted.layout.photo.y + PAD_INSET, width: fitted.layout.photo.width - PAD_INSET * 2, height: fitted.layout.photo.height - PAD_INSET * 2 }
    : null;
  const padAt = (focus: number, length: number, full: number) => (length > 0 ? (focus * full - PAD_INSET) / length : 0.5);
  const focusAt = (t: number, length: number, full: number) => (full > 0 ? (PAD_INSET + t * length) / full : 0.5);

  const preset = findPreset(settings.presetId);
  // [편집]은 고른 필터의 값(강도 반영)을 보여 주고, 저장하는 것은 거기서 직접 바꾼 양이다(preset-edit-values)
  const shownTools = toolValues(preset.params, settings.intensity, settings.adjust);
  const setDelta = (key: AdjustmentKey, delta: number) => update({ adjust: { ...settings.adjust, [key]: delta } });
  const range = ADJUSTMENT_RANGES[tool];
  const toolLabel = TOOLS.find((t) => t.key === tool)!.label;

  const effectOn = (key: EffectTile): boolean => {
    switch (key) {
      case 'macro':
        return settings.macro.on;
      case 'frame':
        return settings.frame !== 'none';
      case 'nd':
        return settings.lens.nd > 0;
      case 'cpl':
        return settings.lens.cpl !== null;
      case 'uv':
        return settings.lens.uv;
      default:
        return settings.effects[key];
    }
  };
  const setEffect = (key: Exclude<EffectTile, 'frame'>, on: boolean) => {
    switch (key) {
      case 'macro':
        return update({ macro: { ...settings.macro, on } });
      case 'nd':
        return update({ lens: { ...settings.lens, nd: on ? ND_FIRST : 0 } });
      case 'cpl':
        return update({ lens: { ...settings.lens, cpl: on ? CPL_FIRST : null } });
      case 'uv':
        return update({ lens: { ...settings.lens, uv: on } });
      default:
        return update({ effects: { ...settings.effects, [key]: on } });
    }
  };
  const pressEffect = (key: EffectTile) => {
    // 프레임은 켜고 끄는 것이 아니라 고르는 것이라 선택만 한다
    if (key === 'frame') return setEffectTile('frame');
    // 조작이 없는 효과는 누를 때마다 켜고 끈다
    if (key !== 'macro' && key !== 'nd' && key !== 'cpl') return setEffect(key, !effectOn(key));
    // 조작이 있는 효과: 꺼져 있으면 켜면서 선택, 켜져 있고 다른 타일을 보고 있으면 선택만, 보고 있는 타일이면 끈다
    if (!effectOn(key)) {
      setEffect(key, true);
      setEffectTile(key);
    } else if (effectTile !== key) {
      setEffectTile(key);
    } else {
      setEffect(key, false);
      setEffectTile(null);
    }
  };
  const effectCard = () => {
    if (effectTile === 'macro' && settings.macro.on) {
      return <StepGauge label="흐림 정도" min={1} max={MACRO_LEVELS} value={settings.macro.level} onChange={(level) => update({ macro: { ...settings.macro, level } })} />;
    }
    if (effectTile === 'frame') {
      return (
        <>
          <ChoiceGroup label="프레임" options={frames} selected={settings.frame} onSelect={(frame) => update({ frame })} />
          {settings.frame === 'wide' ? (
            <View testID="wide-row" style={styles.wideRow}>
              {slack ? (
                <View style={styles.wideSlider}>
                  <IntensitySlider label="와이드 위치" min={-100} max={100} value={settings.wideOffset} onChange={(wideOffset) => update({ wideOffset })} />
                </View>
              ) : null}
              <View role="radiogroup" accessibilityLabel="배경" style={styles.wideRow}>
                <ColorSwatch tone="white" mark="W" label="흰색 배경" selected={settings.wideBackground === 'white'} onPress={() => update({ wideBackground: 'white' })} />
                <ColorSwatch tone="black" mark="B" label="검은색 배경" selected={settings.wideBackground === 'black'} onPress={() => update({ wideBackground: 'black' })} />
              </View>
            </View>
          ) : null}
        </>
      );
    }
    if (effectTile === 'nd' && settings.lens.nd > 0) {
      return <ChoiceGroup label="ND 단계" options={ND_STEPS} selected={String(settings.lens.nd) as '1' | '2' | '3'} onSelect={(k) => update({ lens: { ...settings.lens, nd: Number(k) as NdStops } })} />;
    }
    if (effectTile === 'cpl' && settings.lens.cpl !== null) {
      return <IntensitySlider label="CPL 회전 각도" min={0} max={CPL_MAX} value={settings.lens.cpl} onChange={(cpl) => update({ lens: { ...settings.lens, cpl } })} />;
    }
    return null;
  };
  const card = tab === 'effect' ? effectCard() : null;

  const photoPage = () => (
    <View testID="photo-pan" style={styles.fill} {...panHandlers}>
      <HoldToCompare showingOriginal={showingOriginal} onChange={setShowingOriginal} accessibilityLabel={`${preset.name} 필름을 입힌 사진`}>
        <Preview
          photo={photo}
          settings={showingOriginal ? ORIGINAL_SETTINGS : settings}
          stamp={showingOriginal ? null : stamp}
          accessibilityLabel={showingOriginal ? '원본 사진' : `${preset.name} 필름을 입힌 사진 미리보기`}
          onError={onPreviewError}
          cropGuide={panning ? palette.accent : null}
        />
      </HoldToCompare>
      {canPan && !panHintSeen && !showingOriginal ? (
        <View pointerEvents="none" style={styles.panHintWrap}>
          <Text style={styles.panHint}>{slack.axis === 'vertical' ? '위아래로 끌어 보이는 부분 맞추기' : '좌우로 끌어 보이는 부분 맞추기'}</Text>
        </View>
      ) : null}
      {padShown && padBox && padBox.width > 0 && padBox.height > 0 ? (
        <View style={[styles.padBox, padBox]}>
          <FocusPad
            x={padAt(settings.macro.x, padBox.width, padBox.width + PAD_INSET * 2)}
            y={padAt(settings.macro.y, padBox.height, padBox.height + PAD_INSET * 2)}
            onChange={(x, y) => update({ macro: { ...settings.macro, x: focusAt(x, padBox.width, padBox.width + PAD_INSET * 2), y: focusAt(y, padBox.height, padBox.height + PAD_INSET * 2) } })}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <View style={styles.sourceButtons}>
          <Button label="다른 사진" variant="ghost" onPress={() => repick('library')} loading={running === 'pick'} disabled={running !== null && running !== 'pick'} />
          <IconButton icon="camera" label="촬영" onPress={() => repick('camera')} disabled={running !== null} accessibilityHint="찍은 사진으로 바꿉니다" />
        </View>
        <View style={styles.sourceButtons}>
          {onOpenThemes ? <IconButton icon="gearshape" label="설정" onPress={onOpenThemes} accessibilityHint="테마와 오류 보고를 설정합니다" /> : null}
        </View>
      </View>
      <View testID="photo-area" style={styles.preview} onLayout={(e) => setPageSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}>
        <ScrollView
          ref={pager}
          testID="photo-pages"
          horizontal
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          // 접사 패드를 만지거나 와이드 위치를 끄는 동안에는 가로 넘김이 손가락을 가져가지 않게 한다(페이지 점으로는 넘길 수 있다)
          scrollEnabled={!panning && !swipeLocked}
          onScrollBeginDrag={(e) => {
            setBackdrop(true);
            dragFrom.current = e.nativeEvent.contentOffset.x;
          }}
          onScrollEndDrag={(e) => onReleased(e.nativeEvent.contentOffset.x)}
          onMomentumScrollEnd={(e) => onPaged(e.nativeEvent.contentOffset.x)}
        >
          <View style={pageSize}>{photoPage()}</View>
          <View style={pageSize}>
            <EditSummary photo={photo} settings={settings} tools={TOOLS} effects={EFFECTS} frames={frames} Preview={Preview} onPreviewError={onPreviewError} visible={backdrop || page === 'edits'} />
          </View>
          {atlas ? (
            <View style={pageSize}>
              <DotMap location={photo.location} isLand={isLand} placeName={placeName} summary={summary} details={details} />
            </View>
          ) : null}
        </ScrollView>
      </View>
      {/* 접사 패드가 떠 있으면 사진을 넘길 수 없다. 페이지 점 대신 그 이유를 알린다(2026-11-20 사용자 요청) */}
      {swipeLocked ? (
        <View style={styles.swipeNote}>
          <Text style={styles.swipeNoteText}>접사 편집 중에는 사진을 넘길 수 없어요</Text>
        </View>
      ) : (
        <PageDots pages={pages} selected={page} onSelect={(p) => goTo(p)} />
      )}
      <View style={styles.notices}>
        {previewFailed ? (
          <Notice tone="error" message="사진을 표시하지 못했어요. 다른 사진을 골라 주세요." actionLabel="다른 사진 고르기" onAction={() => repick('library')} />
        ) : null}
        <SourceProblemNotice problem={pickProblem} onOpenSettings={onOpenSettings} onRetry={repick} />
        <ResultNotice result={result} onOpenSettings={onOpenSettings} onRetry={(a) => run(a)} />
      </View>

      {tab === 'filter' ? (
        <View>
          <View style={styles.filterHead}>
            <TabBar tabs={FILTER_VIEWS} selected={filterView} onSelect={setFilterView} size="small" />
            <Text style={styles.count}>{filterView === 'presets' ? presets.length : recipesFor(settings.presetId).length}개</Text>
          </View>
          {filterView === 'presets' ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.rowContent}>
              {presets.map((p) => (
                <PresetChip
                  key={p.id}
                  name={p.name}
                  selected={p.id === settings.presetId}
                  isNew={NEW_PRESETS.includes(p.id)}
                  onPress={() => update({ presetId: p.id, intensity: DEFAULT_INTENSITY, adjust: DEFAULT_ADJUSTMENTS })}
                  preview={<Preview photo={photo} settings={{ ...settings, presetId: p.id, effects: { ...settings.effects, dateStamp: false }, macro: { ...settings.macro, on: false } }} stamp={null} fit="cover" onError={onPreviewError} />}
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
                  preview={<Preview photo={photo} settings={applyRecipe(r, { ...settings, macro: { ...settings.macro, on: false } })} stamp={null} fit="cover" onError={onPreviewError} />}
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
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.rowContent}>
            {EFFECT_TILES.map((t) =>
              t.key === 'frame' ? (
                <ToolButton key={t.key} label={t.label} icon={t.icon} selected={effectTile === 'frame'} changed={effectOn('frame')} onPress={() => pressEffect('frame')} />
              ) : (
                <ToolButton key={t.key} kind="switch" label={t.label} icon={t.icon} selected={effectTile === t.key} changed={effectOn(t.key)} onPress={() => pressEffect(t.key)} />
              ),
            )}
          </ScrollView>
          {card ? <View style={[styles.panel, styles.cards]}>{card}</View> : null}
        </View>
      ) : null}

      {tab === 'edit' ? (
        <View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} contentContainerStyle={styles.rowContent}>
            {TOOLS.map((t) => (
              <ToolButton key={t.key} label={t.label} icon={t.icon} selected={t.key === tool} changed={settings.adjust[t.key] !== 0} onPress={() => setTool(t.key)} />
            ))}
          </ScrollView>
          <View style={styles.panel}>
            <IntensitySlider
              label={toolLabel}
              accessibilityLabel={`${toolLabel} 값`}
              min={range.min}
              max={range.max}
              value={shownTools[tool]}
              onChange={(v) => setDelta(tool, deltaFor(preset.params, settings.intensity, tool, v))}
              accessory={
                <IconButton
                  icon="arrow.counterclockwise"
                  label="되돌리기"
                  onPress={() => setDelta(tool, 0)}
                  disabled={settings.adjust[tool] === 0}
                  accessibilityHint={`${toolLabel}을 ${preset.name} 필터 값으로 돌립니다`}
                />
              }
            />
          </View>
        </View>
      ) : null}

      <View style={styles.tabs}>
        <TabBar tabs={TABS} selected={tab} onSelect={setTab} />
      </View>
      <View style={styles.actions}>
        <ShareButton label="공유" onPress={() => run('share')} loading={running === 'share'} disabled={running !== null && running !== 'share'} />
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
  rowContent: { gap: space.md, paddingHorizontal: space.lg, paddingTop: space.xs, paddingBottom: space.md },
  // 조작 카드와 아래 탭 줄 사이 간격은 세 탭이 같다(tab-polish REQ-002)
  panel: { paddingHorizontal: space.lg, paddingBottom: space.md },
  cards: { gap: space.sm },
  wideRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  wideSlider: { flex: 1 },
  filterHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: space.lg, paddingBottom: space.md },
  count: { color: color.textMuted, fontSize: font.size.caption, lineHeight: font.lineHeight.caption },
  tabs: { paddingHorizontal: space.lg },
  // 페이지 점과 같은 높이를 차지해 접사를 켜고 끌 때 화면이 흔들리지 않게 한다
  swipeNote: { minHeight: touch.min, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  swipeNoteText: { color: color.textMuted, fontSize: font.size.caption, lineHeight: font.lineHeight.caption },
  fill: { flex: 1 },
  padBox: { position: 'absolute' },
  panHintWrap: { position: 'absolute', left: 0, right: 0, bottom: space.xl, alignItems: 'center' },
  panHint: {
    overflow: 'hidden',
    color: color.onScrim,
    backgroundColor: color.scrim,
    borderRadius: radius.pill,
    paddingHorizontal: space.md,
    paddingVertical: space.xs,
    fontSize: font.size.caption,
    lineHeight: font.lineHeight.caption,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.md },
  action: { flex: 1 },
});
