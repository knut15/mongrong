// 와이드 위치·토이 필름·접사·렌즈 필터의 화면 동작(toy-macro-lens-wide AC-002~004, AC-006, AC-007, AC-011, AC-012)
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';

import { createPhotoExporter, type Photo, type PickOutcome } from '../../src/application';
import { DEFAULT_LENS, DEFAULT_MACRO, NEW_PRESETS, ORIGINAL_SETTINGS, fitFrame, type EditSettings } from '../../src/domain';
import { EditorScreen, themeById, type PreviewProps } from '../../src/presentation';
import { GAUGE_UNIT } from '../../src/presentation/components/IntensitySlider';
import { FakeLibrary, FakeRenderer, FakeReporter, FakeSharer, fixedClock, photo } from '../application/fakes';

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View };
});

// 가짜 미리보기: 화면이 렌더러에 넘기는 값을 글자로 보여 준다(큰 미리보기만)
function SpyPreview({ fit, photo: shownPhoto, settings: shownSettings, cropGuide }: PreviewProps) {
  if (fit === 'cover') return null;
  return <Text testID="preview">{JSON.stringify({ photoId: shownPhoto.id, settings: shownSettings, cropGuide: cropGuide ?? null })}</Text>;
}
type Shown = { photoId: string; settings: EditSettings; cropGuide: string | null };
const shown = (): Shown => JSON.parse(screen.getByTestId('preview').props.children as string) as Shown;
const settings = (): EditSettings => shown().settings;

const portrait: Photo = { ...photo, id: 'portrait', size: { width: 3000, height: 4000 } };
const panorama: Photo = { ...photo, id: 'panorama', size: { width: 4000, height: 1500 } };
const AREA = { width: 300, height: 400 };

async function editor(start: Photo = portrait, pick: () => Promise<PickOutcome> = async () => ({ kind: 'cancelled' })) {
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  await render(<EditorScreen photo={start} pick={pick} capture={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={SpyPreview} onOpenSettings={jest.fn()} />);
  await fireEvent(screen.getByTestId('photo-area'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, ...AREA } } });
  return deps;
}
const tab = (name: string) => fireEvent.press(screen.getByRole('tab', { name }));
/** 이펙트 탭에서 프레임 타일을 고르고 카드에서 프레임을 고른다 */
async function pickFrame(name: string) {
  await fireEvent.press(screen.getByRole('button', { name: '프레임' }));
  await fireEvent.press(screen.getByRole('radio', { name }));
}
const at = (pageX: number, pageY: number) => ({ nativeEvent: { pageX, pageY } });

/** 사진 영역을 (x0,y0)에서 (x1,y1)까지 끈다. 끌기로 잡혔는지를 돌려준다 */
async function drag(from: [number, number], to: [number, number], release = true) {
  const el = screen.getByTestId('photo-pan');
  el.props.onStartShouldSetResponderCapture(at(...from));
  const mid: [number, number] = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const taken = el.props.onMoveShouldSetResponderCapture(at(...mid)) as boolean;
  if (!taken) return false;
  await fireEvent(el, 'responderGrant', at(...mid));
  await fireEvent(el, 'responderMove', at(...to));
  if (release) await fireEvent(el, 'responderRelease', at(...to));
  return true;
}
async function setGauge(label: string, value: number, min: number) {
  const el = within(screen.getByLabelText(label)).getByTestId('gauge-scroll');
  const e = { nativeEvent: { contentOffset: { x: (value - min) * GAUGE_UNIT, y: 0 }, contentSize: { width: 2000, height: 44 }, layoutMeasurement: { width: 300, height: 44 } } };
  await fireEvent(el, 'scrollBeginDrag', e);
  await fireEvent.scroll(el, e);
  await fireEvent(el, 'scrollEndDrag', e);
}

describe('와이드 위치(AC-002, AC-003)', () => {
  // 미리보기에서 사진이 움직일 수 있는 길이
  const slackPt = () => {
    const { layout } = fitFrame('wide', portrait.size, AREA);
    return layout.image.height - layout.photo.height;
  };

  test('와이드가 아니면 끌어도 잡지 않고, 위치 눈금과 안내도 없다', async () => {
    await editor();
    expect(await drag([150, 200], [150, 260])).toBe(false);
    await tab('Effect');
    expect(screen.queryByLabelText('와이드 위치')).toBeNull();
    expect(screen.queryByText(/끌어 보이는 부분 맞추기/)).toBeNull();
  });

  test('세로 사진: 위아래로 끌면 위치가 바뀌고, 끄는 동안만 안내선을 켠다. 끈 뒤 안내 문구는 사라진다', async () => {
    await editor();
    await tab('Effect');
    await pickFrame('wide');
    expect(screen.getByText('위아래로 끌어 보이는 부분 맞추기')).toBeTruthy();
    expect(shown().cropGuide).toBeNull();
    // 가로로 끌면 잡지 않는다(사진 쪽 넘기기에 맡긴다)
    expect(await drag([150, 200], [90, 204])).toBe(false);
    // 아래로 남는 길이의 1/4만큼 끌면 사진이 내려가 위쪽이 보인다: 위치 −50
    const quarter = slackPt() / 4;
    expect(await drag([150, 200], [150, 200 + quarter], false)).toBe(true);
    expect(settings().wideOffset).toBe(-50);
    expect(shown().cropGuide).toBe(themeById('mongrong').palette.accent);
    await fireEvent(screen.getByTestId('photo-pan'), 'responderRelease', at(150, 200 + quarter));
    expect(shown().cropGuide).toBeNull();
    expect(screen.queryByText(/끌어 보이는 부분 맞추기/)).toBeNull();
    // 끝을 넘겨 끌어도 끝에서 멈춘다
    await drag([150, 200], [150, -2000]);
    expect(settings().wideOffset).toBe(100);
  });

  test('16:9보다 넓은 사진은 좌우로 끈다', async () => {
    await editor(panorama);
    await tab('Effect');
    await pickFrame('wide');
    expect(screen.getByText('좌우로 끌어 보이는 부분 맞추기')).toBeTruthy();
    expect(await drag([150, 200], [150, 260])).toBe(false);
    expect(await drag([150, 200], [400, 200])).toBe(true);
    expect(settings().wideOffset).toBe(-100);
  });

  test('위치 눈금으로도 바꿀 수 있고, 필름·레시피를 바꿔도 유지되며 저장 요청에 들어간다', async () => {
    const deps = await editor();
    await tab('Effect');
    await pickFrame('wide');
    await setGauge('와이드 위치', 40, -100);
    expect(settings().wideOffset).toBe(40);
    await tab('Filter');
    await fireEvent.press(screen.getByRole('button', { name: 'Toy Grey 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    await fireEvent.press(screen.getAllByRole('button', { name: /레시피$/ })[0]);
    expect(settings()).toMatchObject({ presetId: 'toyMono', frame: 'wide', wideOffset: 40 });
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(deps.renderer.requests[0].settings).toMatchObject({ frame: 'wide', wideOffset: 40 });
  });

  test('다른 사진을 고르면 위치와 접사 초점이 가운데로 돌아가고 안내가 다시 뜬다', async () => {
    const next: Photo = { ...portrait, id: 'next' };
    await editor(portrait, async () => ({ kind: 'picked', photo: next }));
    await tab('Effect');
    await pickFrame('wide');
    await drag([150, 200], [150, 230]);
    expect(settings().wideOffset).not.toBe(0);
    await fireEvent.press(screen.getByRole('button', { name: '다른 사진' }));
    expect(shown().photoId).toBe('next');
    expect(settings()).toMatchObject({ frame: 'wide', wideOffset: 0 });
    expect(screen.getByText('위아래로 끌어 보이는 부분 맞추기')).toBeTruthy();
  });
});

describe('토이 필름(AC-004)', () => {
  test('토이 3종 칩에만 새 표시가 있고, 고르면 그 필름이 된다', async () => {
    await editor();
    expect(screen.getAllByText('새')).toHaveLength(NEW_PRESETS.length);
    for (const name of ['Toy Pop', 'Toy Grey', 'Toy Cross']) expect(within(screen.getByRole('button', { name: `${name} 필름` })).getByText('새')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Toy Cross 필름' }));
    expect(settings().presetId).toBe('toyCross');
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    expect(screen.getAllByRole('button', { name: /레시피$/ })).toHaveLength(3);
  });
});

describe('접사(AC-006, AC-007)', () => {
  test('접사를 켜고 이펙트 탭일 때만 패드와 흐림 정도가 보인다', async () => {
    await editor();
    await tab('Effect');
    expect(screen.queryByTestId('focus-pad')).toBeNull();
    expect(screen.queryByLabelText('흐림 정도')).toBeNull();
    await fireEvent.press(screen.getByRole('switch', { name: '접사' }));
    expect(settings().macro).toEqual({ ...DEFAULT_MACRO, on: true });
    expect(screen.getByTestId('focus-pad')).toBeTruthy();
    expect(screen.getByRole('adjustable', { name: '흐림 정도' })).toBeTruthy();
    // 패드가 떠 있는 동안은 사진을 넘길 수 없어 페이지 점 대신 안내를 보여 주고 가로 넘김을 잠근다
    const NOTE = '접사 편집 중에는 사진을 넘길 수 없어요';
    expect(screen.getByText(NOTE)).toBeTruthy();
    expect(screen.queryByRole('button', { name: '편집 내역 보기' })).toBeNull();
    expect(screen.getByTestId('photo-pages').props.scrollEnabled).toBe(false);
    await tab('Filter');
    expect(screen.queryByText(NOTE)).toBeNull();
    expect(screen.getByRole('button', { name: '편집 내역 보기' })).toBeTruthy();
    expect(screen.getByTestId('photo-pages').props.scrollEnabled).toBe(true);
    expect(screen.queryByTestId('focus-pad')).toBeNull();
    expect(settings().macro.on).toBe(true);
    await tab('Effect');
    await fireEvent.press(screen.getByRole('switch', { name: '접사' }));
    expect(screen.queryByTestId('focus-pad')).toBeNull();
    expect(settings().macro.on).toBe(false);
  });

  test('패드는 사진이 보이는 자리 안쪽에 놓이고, 누른 자리가 사진 기준 초점 위치가 된다', async () => {
    await editor();
    await tab('Effect');
    await fireEvent.press(screen.getByRole('switch', { name: '접사' }));
    const pad = screen.getByTestId('focus-pad');
    // 3000x4000 사진은 300x400 영역을 꽉 채운다. 패드는 안쪽으로 10pt
    await fireEvent(pad, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 280, height: 380 } } });
    expect(pad.props.accessibilityValue).toEqual({ text: '가로 50%, 세로 50%' });
    // 패드의 왼쪽 위 끝 = 사진의 (10, 10)pt
    await fireEvent(pad, 'responderGrant', { nativeEvent: { locationX: 0, locationY: 0, pageX: 0, pageY: 0 } });
    expect(settings().macro.x).toBeCloseTo(10 / 300);
    expect(settings().macro.y).toBeCloseTo(10 / 400);
    // 패드 가운데로 끌면 사진 가운데
    await fireEvent(pad, 'responderMove', { nativeEvent: { pageX: 140, pageY: 190 } });
    expect(settings().macro.x).toBeCloseTo(0.5);
    expect(settings().macro.y).toBeCloseTo(0.5);
    // 프레임 타일을 고르면 패드가 내려가고(접사 효과는 켜진 채) 페이지 점이 돌아와, 사진을 끌어 와이드 위치를 맞출 수 있다
    await pickFrame('wide');
    expect(screen.queryByTestId('focus-pad')).toBeNull();
    expect(settings().macro.on).toBe(true);
    expect(screen.getByRole('button', { name: '편집 내역 보기' })).toBeTruthy();
    expect(await drag([150, 200], [150, 260])).toBe(true);
    expect(settings().wideOffset).not.toBe(0);
    // 접사 타일을 다시 고르면 패드가 다시 뜨고 끌기는 잡지 않는다
    await fireEvent.press(screen.getByRole('switch', { name: '접사' }));
    expect(settings().macro.on).toBe(true);
    expect(screen.getByTestId('focus-pad')).toBeTruthy();
    expect(await drag([150, 200], [150, 260])).toBe(false);
  });

  test('흐림 정도는 1..10에서 멈추고, 필름·레시피를 바꿔도 접사 설정이 유지되며 저장 요청에 들어간다', async () => {
    const deps = await editor();
    await tab('Effect');
    await fireEvent.press(screen.getByRole('switch', { name: '접사' }));
    const more = screen.getByRole('button', { name: '흐림 정도 늘리기' });
    for (let i = 0; i < 6; i++) await fireEvent.press(more);
    expect(settings().macro.level).toBe(10);
    await fireEvent.press(screen.getByRole('button', { name: '흐림 정도 줄이기' }));
    expect(settings().macro.level).toBe(9);
    await tab('Filter');
    await fireEvent.press(screen.getByRole('button', { name: 'Silver 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    await fireEvent.press(screen.getAllByRole('button', { name: /레시피$/ })[0]);
    expect(settings().macro).toMatchObject({ on: true, level: 9 });
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(deps.renderer.requests[0].settings.macro).toMatchObject({ on: true, level: 9 });
  });
});

describe('렌즈 필터(AC-011)', () => {
  test('세 필터를 따로 켜고 끌 수 있고, ND 단계와 CPL 회전은 켰을 때만 보인다', async () => {
    const deps = await editor();
    await tab('Effect');
    expect(settings().lens).toEqual(DEFAULT_LENS);
    expect(screen.queryByLabelText('ND 단계')).toBeNull();
    expect(screen.queryByLabelText('CPL 회전 각도')).toBeNull();

    await fireEvent.press(screen.getByRole('switch', { name: 'ND' }));
    expect(settings().lens.nd).toBe(2);
    expect(screen.getByRole('radio', { name: 'ND4' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'ND8' }));
    expect(settings().lens.nd).toBe(3);

    await fireEvent.press(screen.getByRole('switch', { name: 'CPL' }));
    expect(settings().lens.cpl).toBe(45);
    await setGauge('CPL 회전 각도', 80, 0);
    expect(settings().lens.cpl).toBe(80);

    await fireEvent.press(screen.getByRole('switch', { name: 'UV' }));
    expect(settings().lens).toEqual({ nd: 3, cpl: 80, uv: true });

    // 필름·레시피를 바꿔도 유지되고 저장 요청에 들어간다
    await tab('Filter');
    await fireEvent.press(screen.getByRole('button', { name: 'Seaside 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    await fireEvent.press(screen.getAllByRole('button', { name: /레시피$/ })[1]);
    expect(settings().lens).toEqual({ nd: 3, cpl: 80, uv: true });
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(deps.renderer.requests[0].settings.lens).toEqual({ nd: 3, cpl: 80, uv: true });

    // 모두 끄면 처음 값으로
    // 조작이 있는 타일(ND·CPL)은 켜져 있으면 한 번은 선택, 한 번 더 누르면 꺼진다. UV는 누를 때마다 켜고 끈다
    await tab('Effect');
    await fireEvent.press(screen.getByRole('switch', { name: 'ND' }));
    expect(settings().lens.nd).toBe(3);
    expect(screen.getByRole('radio', { name: 'ND8' })).toBeChecked();
    for (const name of ['ND', 'CPL', 'CPL', 'UV']) await fireEvent.press(screen.getByRole('switch', { name }));
    expect(settings().lens).toEqual(DEFAULT_LENS);
    expect(screen.queryByLabelText('ND 단계')).toBeNull();
  });
});

describe('편집 내역과 원본 보기(AC-012)', () => {
  test('켠 접사·렌즈 필터가 편집 내역에 보이고, 누르고 있으면 접사·렌즈 필터 없는 원본 설정을 넘긴다', async () => {
    await editor();
    await tab('Effect');
    for (const name of ['접사', 'ND', 'CPL', 'UV']) await fireEvent.press(screen.getByRole('switch', { name }));
    await tab('Filter');
    await fireEvent(screen.getByRole('button', { name: '몽롱 필름을 입힌 사진' }), 'pressIn');
    expect(shown().settings).toEqual(ORIGINAL_SETTINGS);
    await fireEvent(screen.getByRole('button', { name: '원본 사진' }), 'pressOut');
    expect(settings().lens).toEqual({ nd: 2, cpl: 45, uv: true });
    await fireEvent.press(screen.getByRole('button', { name: '편집 내역 보기' }));
    for (const label of ['접사', 'ND4', 'CPL', 'UV']) expect(screen.getAllByText(label).length).toBeGreaterThan(0);
  });

  test('아무것도 켜지 않으면 편집 내역에 접사·렌즈 필터 항목이 없다', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('button', { name: '편집 내역 보기' }));
    for (const label of ['접사', 'ND4', 'CPL', 'UV']) expect(screen.queryByText(label)).toBeNull();
  });
});
