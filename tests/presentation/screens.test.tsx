import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { createPhotoExporter, type Photo, type PickOutcome } from '../../src/application';
import { ADJUSTMENT_RANGES, DEFAULT_ADJUSTMENTS, FILM_PRESETS, ORIGINAL_SETTINGS, findPreset, toolValues } from '../../src/domain';
import { TOAST_DURATION } from '../../src/presentation/components';
import { EditorScreen, HomeScreen, ThemeProvider, ThemeScreen, themeById, useThemeChoice, type PreviewProps } from '../../src/presentation';
import { GAUGE_UNIT } from '../../src/presentation/components/IntensitySlider';
import { FakeLibrary, FakeRenderer, FakeReporter, FakeSharer, fixedClock, photo } from '../application/fakes';

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View };
});

// 가짜 미리보기: 받은 설정을 글자로 보여 준다. 화면이 렌더러에 어떤 값을 넘기는지 확인하려는 것이다.
function FakePreview({ photo: shown, settings, stamp, fit, accessibilityLabel }: PreviewProps) {
  if (fit === 'cover') return null;
  return (
    <Text testID="preview" accessibilityHint={accessibilityLabel}>
      {`${shown.id === photo.id ? '' : `${shown.id}:`}${settings.presetId}|${settings.intensity}|${settings.effects.grain ? 'g' : '-'}${settings.effects.lightLeak ? 'l' : '-'}|${stamp ?? 'none'}`}
    </Text>
  );
}

describe('첫 화면(REQ-001)', () => {
  async function home(outcome: PickOutcome, captureImpl: () => Promise<PickOutcome> = async () => ({ kind: 'cancelled' })) {
    const onPicked = jest.fn();
    const onOpenSettings = jest.fn();
    await render(<HomeScreen pick={async () => outcome} capture={captureImpl} onPicked={onPicked} onOpenThemes={jest.fn()} onOpenSettings={onOpenSettings} />);
    return { onPicked, onOpenSettings };
  }

  test('사진을 고르면 그 사진으로 편집 화면에 넘긴다(AC-001)', async () => {
    const { onPicked } = await home({ kind: 'picked', photo });
    await fireEvent.press(screen.getByRole('button', { name: '사진 고르기' }));
    expect(onPicked).toHaveBeenCalledWith(photo);
  });

  test('취소하면 첫 화면에 머물고 안내가 없다(AC-002)', async () => {
    const { onPicked } = await home({ kind: 'cancelled' });
    await fireEvent.press(screen.getByRole('button', { name: '사진 고르기' }));
    expect(onPicked).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('button', { name: '사진 고르기' })).toBeEnabled();
  });

  test('권한이 거부되면 안내와 [설정 열기]가 보인다(AC-003)', async () => {
    const { onOpenSettings } = await home({ kind: 'denied' });
    await fireEvent.press(screen.getByRole('button', { name: '사진 고르기' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/허용해 주세요/);
    await fireEvent.press(screen.getByRole('button', { name: '설정 열기' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  test('불러오기 실패는 다시 시도 안내를 보여 준다(F-4)', async () => {
    await home({ kind: 'failed' });
    await fireEvent.press(screen.getByRole('button', { name: '사진 고르기' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/불러오지 못했어요/);
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeTruthy();
  });
});

async function editor(pick: () => Promise<PickOutcome> = async () => ({ kind: 'cancelled' })) {
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  const exporter = createPhotoExporter(deps);
  const onOpenSettings = jest.fn();
  const onPhotoChange = jest.fn();
  await render(
    <EditorScreen photo={photo} capture={captureFn} pick={pick} onPhotoChange={onPhotoChange} exporter={exporter} clock={fixedClock} reporter={deps.reporter} Preview={FakePreview} onOpenSettings={onOpenSettings} />,
  );
  return { ...deps, onOpenSettings, onPhotoChange };
}
/** 눈금 게이지를 value 위치로 끈다(compare-gauge REQ-002) */
/** 손가락으로 게이지를 끄는 것처럼: 끌기 시작 → 스크롤 → 손 뗌(gauge-jitter) */
const gauge = async (label: string, value: number, min = 0) => {
  const el = within(screen.getByLabelText(label)).getByTestId('gauge-scroll');
  const e = { nativeEvent: { contentOffset: { x: (value - min) * GAUGE_UNIT, y: 0 } } };
  await fireEvent(el, 'scrollBeginDrag', e);
  await fireEvent.scroll(el, e);
  await fireEvent(el, 'scrollEndDrag', e);
};
/** 기본 촬영: 취소 */
const captureFn = async (): Promise<PickOutcome> => ({ kind: 'cancelled' });
const preview = () => screen.getByTestId('preview').props.children as string;

describe('편집 화면', () => {
  test('프리셋 19개가 보이고 첫 번째가 선택되어 있다(AC-004, more-presets AC-001)', async () => {
    await editor();
    const chips = FILM_PRESETS.map((p) => screen.getByRole('button', { name: `${p.name} 필름` }));
    expect(chips).toHaveLength(19);
    expect(chips[0]).toBeSelected();
    for (const c of chips.slice(1)) expect(c).not.toBeSelected();
    expect(preview()).toBe("mongrong|70|--|none"); // default-intensity AC-001
  });

  test('다른 프리셋을 누르면 선택이 옮겨 가고 미리보기 값이 바뀐다(AC-005)', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('button', { name: 'Silver 필름' }));
    expect(screen.getByRole('button', { name: 'Silver 필름' })).toBeSelected();
    expect(screen.getByRole('button', { name: '몽롱 필름' })).not.toBeSelected();
    expect(preview()).toMatch(/^mono\|/);
  });

  // mongrong-v1 AC-007("강도는 프리셋을 바꿔도 유지")은 default-intensity REQ-001로 대체됐다
  test('강도 50은 다른 필름을 고르기 전까지 유지되고, 필름을 고르면 70(default-intensity AC-002)', async () => {
    await editor();
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('70');
    await gauge('강도', 50);
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('50');
    expect(preview()).toBe('mongrong|50|--|none');
    await fireEvent.press(screen.getByRole('button', { name: 'Salt Air 필름' }));
    expect(preview()).toBe('summer|70|--|none');
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('70');
  });

  test('레시피를 적용하면 강도 100(default-intensity AC-003)', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    await fireEvent.press(screen.getByRole('button', { name: '꿈결 레시피' }));
    expect(preview()).toBe('mongrong|100|--|none');
  });

  test('효과는 처음에 모두 꺼져 있고, 켜면 checked로 보이고 미리보기에 반영된다(AC-008, effects-off AC-001)', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    for (const name of ['그레인', '빛샘', '날짜']) expect(screen.getByRole('switch', { name })).not.toBeChecked();
    expect(preview()).toBe('mongrong|70|--|none');
    await fireEvent.press(screen.getByRole('switch', { name: '그레인' }));
    await fireEvent.press(screen.getByRole('switch', { name: '빛샘' }));
    await fireEvent.press(screen.getByRole('switch', { name: '날짜' }));
    expect(screen.getByRole('switch', { name: '그레인' })).toBeChecked();
    expect(screen.getByRole('switch', { name: '빛샘' })).toBeChecked();
    expect(preview()).toBe("mongrong|70|gl|'24 03 05");
  });

  test('저장하면 보관함에 한 번 저장되고 완료 안내가 보인다(AC-012)', async () => {
    const s = await editor();
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(s.library.saved).toEqual(['file:///cache/out-1.jpg']);
    expect(screen.getByRole('status')).toHaveTextContent(/저장했어요/);
  });

  test('저장 중에는 [저장]이 busy이고 다시 눌러도 한 번만 저장된다(AC-014)', async () => {
    const s = await editor();
    s.renderer.hold = true;
    // 저장이 끝나지 않은 상태를 보려고 누르기의 완료를 기다리지 않는다
    const first = fireEvent.press(screen.getByRole('button', { name: '저장' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '저장' })).toBeBusy());
    const second = fireEvent.press(screen.getByRole('button', { name: '저장' }));
    await act(async () => s.renderer.release?.());
    await Promise.all([first, second]);
    expect(screen.getByRole('status')).toHaveTextContent(/저장했어요/);
    expect(s.renderer.requests).toHaveLength(1);
    expect(s.library.saved).toHaveLength(1);
  });

  test('권한 거부와 실패는 다른 안내를 보여 준다(AC-015)', async () => {
    const s = await editor();
    s.library.answer = 'denied';
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/허용해 주세요/);
    await fireEvent.press(screen.getByRole('button', { name: '설정 열기' }));
    expect(s.onOpenSettings).toHaveBeenCalledTimes(1);
    expect(s.reporter.reports).toHaveLength(0);

    s.library.answer = 'saved';
    s.renderer.fail = new Error('encode');
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/저장하지 못했어요/);
    expect(s.reporter.reports.map((r) => r.context.feature)).toEqual(['save-photo']);
    s.renderer.fail = null;
    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
    expect(screen.getByRole('status')).toHaveTextContent(/저장했어요/);
  });

  test('공유는 결과 파일로 공유 포트를 부른다(AC-016)', async () => {
    const s = await editor();
    await fireEvent.press(screen.getByRole('button', { name: '공유' }));
    expect(s.sharer.shared).toEqual(['file:///cache/out-1.jpg']);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('공유 중에는 [저장]을 누를 수 없다', async () => {
    const s = await editor();
    s.renderer.hold = true;
    const share = fireEvent.press(screen.getByRole('button', { name: '공유' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '저장' })).toBeDisabled());
    await act(async () => s.renderer.release?.());
    await share;
    expect(s.sharer.shared).toHaveLength(1);
  });
});

describe('미리보기 실패(REQ-009, 리뷰 R-2)', () => {
  // 사진을 읽지 못한 미리보기 7개가 모두 실패를 알린다
  function BrokenPreview({ onError }: PreviewProps) {
    useEffect(() => onError?.(new Error('image decode failed')), [onError]);
    return null;
  }

  test('안내를 보여 주고 preview로 한 번만 보고한다', async () => {
    const reporter = new FakeReporter();
    const pick = jest.fn(async (): Promise<PickOutcome> => ({ kind: 'cancelled' }));
    const exporter = createPhotoExporter({ renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter, clock: fixedClock });
    await render(<EditorScreen photo={photo} capture={captureFn} pick={pick} exporter={exporter} clock={fixedClock} reporter={reporter} Preview={BrokenPreview} onOpenSettings={jest.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent(/표시하지 못했어요/);
    expect(reporter.reports.map((r) => r.context.feature)).toEqual(['preview']);
    await fireEvent.press(screen.getByRole('button', { name: '다른 사진 고르기' }));
    expect(pick).toHaveBeenCalledTimes(1);
  });
});

describe('편집 화면에서 다른 사진 고르기(editor-repick)', () => {
  const other = { id: 'asset-2', uri: 'file:///picked/b.jpg', size: { width: 800, height: 600 }, exifDate: '2021:07:09 08:00:00', location: null, camera: null };

  test('고른 사진으로 같은 화면에서 바뀌고 설정은 그대로다(AC-001)', async () => {
    const s = await editor(async () => ({ kind: 'picked', photo: other }));
    await fireEvent.press(screen.getByRole('button', { name: 'Silver 필름' }));
    await gauge('강도', 40);
    await fireEvent.press(screen.getByRole('button', { name: '다른 사진' }));
    expect(preview()).toBe('asset-2:mono|40|--|none');
    expect(screen.getByRole('button', { name: 'Silver 필름' })).toBeSelected();
    expect(s.onPhotoChange).toHaveBeenCalledWith(other);
  });

  test('취소하면 사진과 설정이 그대로이고 안내가 없다(AC-002)', async () => {
    const s = await editor(async () => ({ kind: 'cancelled' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Honey Noon 필름' }));
    await fireEvent.press(screen.getByRole('button', { name: '다른 사진' }));
    expect(preview()).toBe('afternoon|70|--|none');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(s.onPhotoChange).not.toHaveBeenCalled();
  });

  test('권한 거부는 권한 안내, 실패는 다시 시도 안내(AC-003)', async () => {
    const outcomes: PickOutcome[] = [{ kind: 'denied' }, { kind: 'failed' }, { kind: 'picked', photo: other }];
    const s = await editor(async () => outcomes.shift()!);
    await fireEvent.press(screen.getByRole('button', { name: '다른 사진' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/허용해 주세요/);
    await fireEvent.press(screen.getByRole('button', { name: '설정 열기' }));
    expect(s.onOpenSettings).toHaveBeenCalledTimes(1);
    await fireEvent.press(screen.getByRole('button', { name: '다른 사진' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/불러오지 못했어요/);
    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(preview()).toMatch(/^asset-2:/);
  });

  test('고르는 중에는 저장·공유를 못 누르고, 저장 중에는 다른 사진을 못 누른다(AC-004)', async () => {
    let finish!: (o: PickOutcome) => void;
    const s = await editor(() => new Promise<PickOutcome>((r) => (finish = r)));
    const picking = fireEvent.press(screen.getByRole('button', { name: '다른 사진' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '다른 사진' })).toBeBusy());
    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();
    expect(screen.getByRole('button', { name: '공유' })).toBeDisabled();
    await act(async () => finish({ kind: 'cancelled' }));
    await picking;

    s.renderer.hold = true;
    const saving = fireEvent.press(screen.getByRole('button', { name: '저장' }));
    await waitFor(() => expect(screen.getByRole('button', { name: '다른 사진' })).toBeDisabled());
    await act(async () => s.renderer.release?.());
    await saving;
  });

  test('새 사진은 자기 촬영일로 각인되고 이전 저장 안내는 사라진다(AC-005)', async () => {
    await editor(async () => ({ kind: 'picked', photo: other }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    await fireEvent.press(screen.getByRole('switch', { name: '날짜' }));
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByRole('status')).toHaveTextContent(/저장했어요/);
    await fireEvent.press(screen.getByRole('button', { name: '다른 사진' }));
    expect(preview()).toBe("asset-2:mongrong|70|--|'21 07 09");
    expect(screen.queryByRole('status')).toBeNull();
  });
});

describe('편집 화면 탭·편집 도구·원본 비교(editor-tabs)', () => {
  const adjustOf = () => (screen.getByTestId('preview').props.children as string);
  const lastSettings: { current: import('../../src/domain').EditSettings | null } = { current: null };
  function SpyPreview(props: PreviewProps) {
    if (props.fit !== 'cover') {
      lastSettings.current = props.settings;
    }
    return FakePreview(props);
  }
  async function open() {
    const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
    await render(<EditorScreen photo={photo} capture={captureFn} pick={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={SpyPreview} onOpenSettings={jest.fn()} />);
    return deps;
  }

  test('처음에는 [필터] 탭: 프리셋과 강도만 보인다(AC-001)', async () => {
    await open();
    // [필터] 탭 안에는 [필름 | 레시피] 전환이 함께 있다(recipes AC-004)
    expect(screen.getAllByRole('tab').map((t) => t.props.accessibilityLabel)).toEqual(['필름', '레시피', 'Filter', 'Effect', 'Edit']);
    expect(screen.getByRole('tab', { name: 'Filter' })).toBeSelected();
    expect(screen.getByRole('button', { name: '몽롱 필름' })).toBeTruthy();
    expect(screen.getByLabelText('강도')).toBeTruthy();
    expect(screen.queryByRole('switch', { name: '그레인' })).toBeNull();
    expect(screen.queryByRole('button', { name: '밝기' })).toBeNull();
  });

  test('탭을 바꿔도 프리셋·강도·효과가 남는다(AC-002)', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Frost 필름' }));
    await gauge('강도', 60);
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    expect(screen.queryByRole('button', { name: 'Frost 필름' })).toBeNull();
    await fireEvent.press(screen.getByRole('switch', { name: '빛샘' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Filter' }));
    expect(screen.getByRole('button', { name: 'Frost 필름' })).toBeSelected();
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('60');
    expect(adjustOf()).toBe('winter|60|-l|none');
  });

  test('[편집] 값을 바꾸면 미리보기와 저장 요청에 들어가고 [되돌리기]는 그 도구만 필터 값으로(editor-tabs AC-004·005, preset-edit-values로 갱신)', async () => {
    const deps = await open();
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: '밝기' })).toBeSelected();
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('+12'); // 몽롱 노출 0.1 = 밝기 +17, 강도 70이면 +12
    await gauge('밝기 값', 50, -100);
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('+50');
    expect(screen.getByRole('button', { name: '밝기, 조정됨' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '대비' }));
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('-21');
    await gauge('대비 값', -20, -100);
    expect(lastSettings.current?.adjust).toMatchObject({ brightness: 38, contrast: 1 });
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(deps.renderer.requests[0].settings.adjust).toMatchObject({ brightness: 38, contrast: 1 });
    await fireEvent.press(screen.getByRole('button', { name: '되돌리기' }));
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('-21');
    expect(lastSettings.current?.adjust).toMatchObject({ brightness: 38, contrast: 0 });
    expect(screen.getByRole('button', { name: '되돌리기' })).toBeDisabled();
  });

  test('봄을 고르고 [편집]에 가면 봄의 값이 보이고 표시점은 없다(preset-edit-values AC-001)', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Petal 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    // 필름을 고르면 강도 70(default-intensity): 보이는 값 = 봄 값 × 0.7, 그레인은 강도와 무관
    const expected: [string, string][] = [['밝기', '+14'], ['대비', '-17'], ['채도', '+4'], ['색온도', '+3'], ['바랜', '23'], ['비네팅', '12'], ['그레인', '30']];
    for (const [name, value] of expected) {
      await fireEvent.press(screen.getByRole('button', { name }));
      expect({ name, value: screen.getByTestId('intensity-value').props.children }).toEqual({ name, value });
    }
    expect(screen.queryByRole('button', { name: /조정됨/ })).toBeNull();
  });

  test('밝기 +35에서 [되돌리기]는 봄 값 +20으로 돌아간다(preset-edit-values AC-005, AC-007)', async () => {
    await open();
    // icon-reset AC-001: 되돌리기는 글자 없는 아이콘 버튼이다
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    expect(screen.getByRole('button', { name: '되돌리기' })).toBeTruthy();
    expect(screen.queryByText('되돌리기')).toBeNull();
    await fireEvent.press(screen.getByRole('tab', { name: 'Filter' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Petal 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    await gauge('밝기 값', 35, -100);
    expect(screen.getByRole('button', { name: '밝기, 조정됨' })).toBeTruthy();
    expect(lastSettings.current?.adjust.brightness).toBe(21);
    await fireEvent.press(screen.getByRole('button', { name: '되돌리기' }));
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('+14'); // 봄 +20 × 강도 70
    expect(screen.getByRole('button', { name: '밝기' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '되돌리기' })).toBeDisabled();
  });

  test('밝기를 바꾼 뒤 겨울을 고르면 겨울 값이 보이고 표시점이 없다(preset-edit-values AC-008)', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Petal 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    await gauge('밝기 값', 60, -100);
    await fireEvent.press(screen.getByRole('tab', { name: 'Filter' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Frost 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('+9'); // 겨울 노출 0.08 = +13, 강도 70이면 +9
    expect(screen.queryByRole('button', { name: /조정됨/ })).toBeNull();
    expect(lastSettings.current?.adjust.brightness).toBe(0);
  });

  // [원본] 버튼과 좌우 비교(compare-gauge·compare-line)는 hold-original로 대체됐다
  test('사진을 누르고 있으면 원본, 떼면 보정. [원본] 버튼·비교선은 없다(hold-original AC-001~003)', async () => {
    await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Silver 필름' }));
    expect(screen.queryByRole('button', { name: '원본 비교' })).toBeNull();
    expect(screen.queryByLabelText('원본 비교 구분선')).toBeNull();
    const photoArea = screen.getByRole('button', { name: 'Silver 필름을 입힌 사진' });
    await fireEvent(photoArea, 'pressIn');
    expect(lastSettings.current).toEqual(ORIGINAL_SETTINGS);
    expect(screen.getByText('원본')).toBeTruthy();
    await fireEvent(screen.getByRole('button', { name: '원본 사진' }), 'pressOut');
    expect(lastSettings.current).toMatchObject({ presetId: 'mono', intensity: 70 });
    expect(screen.queryByText('원본')).toBeNull();
  });

  test('스크린리더 활성화로 원본을 켠 채 저장해도 저장 요청은 보정 설정(hold-original AC-004, AC-005)', async () => {
    const deps = await open();
    await fireEvent.press(screen.getByRole('button', { name: 'Salt Air 필름' }));
    await fireEvent(screen.getByRole('button', { name: 'Salt Air 필름을 입힌 사진' }), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
    expect(screen.getByRole('button', { name: '원본 사진' })).toBeSelected();
    expect(lastSettings.current).toEqual(ORIGINAL_SETTINGS);
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(deps.renderer.requests[0].settings).toMatchObject({ presetId: 'summer', intensity: 70 });
    await fireEvent(screen.getByRole('button', { name: '원본 사진' }), 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
    expect(lastSettings.current).toMatchObject({ presetId: 'summer', intensity: 70 });
  });
});

describe('[편집] 그레인 도구(preset-grain AC-004)', () => {
  test('봄 그레인 30이 보이고, 55로 바꾸면 조정됨, 되돌리기로 30', async () => {
    const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
    await render(<EditorScreen photo={photo} capture={captureFn} pick={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={FakePreview} onOpenSettings={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: 'Petal 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    await fireEvent.press(screen.getByRole('button', { name: '그레인' }));
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('30');
    await gauge('그레인 값', 55, 0);
    expect(screen.getByRole('button', { name: '그레인, 조정됨' })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(deps.renderer.requests[0].settings.adjust.grain).toBe(25);
    await fireEvent.press(screen.getByRole('button', { name: '되돌리기' }));
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('30');
  });
});

describe('찍고 바로 편집(camera-capture)', () => {
  test('첫 화면 [촬영] → 찍은 사진으로 편집 화면(AC-001)', async () => {
    const onPicked = jest.fn();
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'picked', photo })} onPicked={onPicked} onOpenThemes={jest.fn()} onOpenSettings={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(onPicked).toHaveBeenCalledWith(photo);
  });

  test('찍기를 취소하면 그대로이고 안내가 없다(AC-002)', async () => {
    const onPicked = jest.fn();
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'cancelled' })} onPicked={onPicked} onOpenThemes={jest.fn()} onOpenSettings={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(onPicked).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
  });

  test('카메라 권한 거부는 카메라 안내와 [설정 열기](AC-003)', async () => {
    const onOpenSettings = jest.fn();
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'denied' })} onPicked={jest.fn()} onOpenThemes={jest.fn()} onOpenSettings={onOpenSettings} />);
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/카메라 접근을 허용해 주세요/);
    await fireEvent.press(screen.getByRole('button', { name: '설정 열기' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  test('카메라가 없는 기기는 안내만 보여 준다(AC-004)', async () => {
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'unavailable' })} onPicked={jest.fn()} onOpenThemes={jest.fn()} onOpenSettings={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(screen.getByRole('status')).toHaveTextContent(/카메라를 쓸 수 없어요/);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('찍기 실패는 다시 시도 안내이고 다시 시도는 카메라로(AC-005 화면)', async () => {
    const capture = jest.fn().mockResolvedValueOnce({ kind: 'failed' }).mockResolvedValueOnce({ kind: 'cancelled' });
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={capture} onPicked={jest.fn()} onOpenThemes={jest.fn()} onOpenSettings={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/사진을 찍지 못했어요/);
    await fireEvent.press(screen.getByRole('button', { name: '다시 시도' }));
    expect(capture).toHaveBeenCalledTimes(2);
  });

  test('편집 화면 촬영 아이콘 → 같은 화면에서 사진만 바뀌고 설정 유지(AC-006)', async () => {
    const shot = { id: 'cam-1', uri: 'file:///cache/ImagePicker/x.jpg', size: { width: 4032, height: 3024 }, exifDate: null, location: null, camera: null };
    const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
    const onPhotoChange = jest.fn();
    await render(
      <EditorScreen photo={photo} pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'picked', photo: shot })} onPhotoChange={onPhotoChange} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={FakePreview} onOpenSettings={jest.fn()} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Silver 필름' }));
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(onPhotoChange).toHaveBeenCalledWith(shot);
    expect(preview()).toMatch(/^cam-1:mono\|70\|/);
  });

  test('편집 화면에서 카메라가 없으면 안내(AC-004)', async () => {
    const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
    await render(
      <EditorScreen photo={photo} pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'unavailable' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={FakePreview} onOpenSettings={jest.fn()} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(screen.getByRole('status')).toHaveTextContent(/카메라를 쓸 수 없어요/);
    expect(deps.reporter.reports).toHaveLength(0);
  });
});

describe('레시피(recipes, recipes-per-film)', () => {
  test('[필터] 탭은 처음에 필름 줄, [레시피]로 바꾸면 고른 필름(몽롱)의 레시피 3개, 제목 줄 없음(recipes AC-004, recipes-per-film AC-003)', async () => {
    await editor();
    expect(screen.getByRole('tab', { name: '필름' })).toBeSelected();
    expect(screen.getByRole('button', { name: '몽롱 필름' })).toBeOnTheScreen();
    expect(screen.queryAllByRole('button', { name: /레시피$/ })).toHaveLength(0);
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    // 필름 이름 제목 줄은 없다(전환할 때 높이가 달라져 흔들렸음)
    expect(screen.queryByRole('header')).toBeNull();
    expect(screen.getAllByRole('button', { name: /레시피$/ }).map((b) => b.props.accessibilityLabel)).toEqual(['몽롱한 오후 레시피', '꿈결 레시피', '몽롱한 밤 레시피']);
    expect(screen.queryByRole('button', { name: '몽롱 필름' })).toBeNull();
  });

  test('필름을 흑백으로 바꾸면 레시피 줄도 흑백 레시피 3개(recipes-per-film AC-004)', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('button', { name: 'Silver 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    expect(screen.getAllByRole('button', { name: /레시피$/ }).map((b) => b.props.accessibilityLabel)).toEqual(['조용한 흑백 레시피', '선명한 흑백 레시피', '바랜 흑백 레시피']);
  });

  test('레시피를 누르면 필름은 그대로, 선택 표시, [편집]에 레시피 값(recipes AC-005, recipes-per-film AC-005)', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('button', { name: 'Low Sun 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    const chip = screen.getByRole('button', { name: '노을 편지 레시피' });
    expect(chip.props.accessibilityHint).toBe('주황빛 노을을 선명하게');
    await fireEvent.press(chip);
    expect(screen.getByRole('button', { name: '노을 편지 레시피' })).toBeSelected();
    expect(preview()).toBe('sunset|100|--|none');
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    const expected: [string, string][] = [['밝기', '+2'], ['대비', '+12'], ['채도', '+14'], ['색온도', '+40'], ['바랜', '10'], ['비네팅', '16'], ['그레인', '55']];
    for (const [name, value] of expected) {
      await fireEvent.press(screen.getByRole('button', { name: new RegExp(`^${name}`) }));
      expect({ name, value: screen.getByTestId('intensity-value').props.children }).toEqual({ name, value });
    }
  });

  test('적용 후 값을 바꾸면 레시피 표시는 사라지고 설정은 유지(recipes AC-006)', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('button', { name: 'Frost 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    await fireEvent.press(screen.getByRole('button', { name: '겨울 공기 레시피' }));
    expect(screen.getByRole('button', { name: '겨울 공기 레시피' })).toBeSelected();
    await fireEvent(screen.getByRole('adjustable'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
    expect(preview()).toBe('winter|99|--|none');
    expect(screen.getByRole('button', { name: '겨울 공기 레시피' })).not.toBeSelected();
  });
});

describe('테마 고르기(themes)', () => {
  test('첫 화면 설정 버튼은 설정 화면을 연다(AC-003, crash-report-toggle AC-006)', async () => {
    const onOpenThemes = jest.fn();
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'cancelled' })} onPicked={jest.fn()} onOpenSettings={jest.fn()} onOpenThemes={onOpenThemes} />);
    await fireEvent.press(screen.getByRole('button', { name: '설정' }));
    expect(onOpenThemes).toHaveBeenCalledTimes(1);
  });

  test('권한 안내의 [설정 열기]와 설정 버튼은 이름이 겹치지 않고 각자 할 일을 한다(crash-report-toggle AC-006)', async () => {
    const onOpenThemes = jest.fn();
    const onOpenSettings = jest.fn();
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'denied' })} onPicked={jest.fn()} onOpenSettings={onOpenSettings} onOpenThemes={onOpenThemes} />);
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    await fireEvent.press(screen.getByRole('button', { name: '설정' }));
    expect(onOpenThemes).toHaveBeenCalledTimes(1);
    expect(onOpenSettings).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByRole('button', { name: '설정 열기' }));
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
    expect(onOpenThemes).toHaveBeenCalledTimes(1);
  });

  test('테마 화면은 6개를 보여 주고 지금 테마가 선택됨(AC-003)', async () => {
    await render(<ThemeScreen themeId="mongrong" onSelect={jest.fn()} onClose={jest.fn()} reportingEnabled onReportingChange={jest.fn()} />);
    expect(screen.getAllByRole('button', { name: / 테마$/ }).map((b) => b.props.accessibilityLabel)).toEqual(['몽롱 테마', '화이트 블루 테마', '네이비 코랄 테마', '암실 레드 테마', '세이지 그린 테마', '필름 옐로 테마']);
    expect(screen.getByRole('button', { name: '몽롱 테마' })).toBeSelected();
    expect(screen.getByRole('button', { name: '네이비 코랄 테마' })).not.toBeSelected();
  });

  test('네이비 코랄을 고르면 앱 색이 바뀌고 고른 값이 넘어간다(AC-004)', async () => {
    function Harness({ onPick }: { onPick: (id: string) => void }) {
      const [theme, setTheme] = useState(themeById('mongrong'));
      return (
        <ThemeProvider theme={theme} onChoose={(t) => { setTheme(t); onPick(t.id); }}>
          <ThemeChoiceRoute />
        </ThemeProvider>
      );
    }
    function ThemeChoiceRoute() {
      const { theme, choose } = useThemeChoice();
      return <ThemeScreen themeId={theme.id} onSelect={choose} onClose={jest.fn()} reportingEnabled onReportingChange={jest.fn()} />;
    }
    const picked: string[] = [];
    await render(<Harness onPick={(id) => picked.push(id)} />);
    await fireEvent.press(screen.getByRole('button', { name: '네이비 코랄 테마' }));
    expect(picked).toEqual(['navyCoral']);
    expect(screen.getByRole('button', { name: '네이비 코랄 테마' })).toBeSelected();
    expect(screen.getByRole('heading', { name: '설정' })).toHaveStyle({ color: '#F5F1EB' });
    expect(screen.getByText('네이비 코랄')).toHaveStyle({ color: '#FF7A66' });
  });
});

describe('오류 보고 스위치(crash-report-toggle)', () => {
  test('설정 화면은 제목·테마 목록·켜진 오류 보고 스위치를 보여 준다(AC-005)', async () => {
    await render(<ThemeScreen themeId="mongrong" onSelect={jest.fn()} onClose={jest.fn()} reportingEnabled onReportingChange={jest.fn()} />);
    expect(screen.getByRole('heading', { name: '설정' })).toBeTruthy();
    expect(screen.getAllByRole('button', { name: / 테마$/ })).toHaveLength(6);
    expect(screen.getByRole('switch', { name: '오류 보고 보내기' })).toBeChecked();
    expect(screen.getByText('앱 오류 정보를 보내 문제를 고치는 데 써요. 사진과 위치는 보내지 않아요.')).toBeTruthy();
  });

  test('스위치를 누르면 반대 값을 넘긴다(AC-005)', async () => {
    const onReportingChange = jest.fn();
    await render(<ThemeScreen themeId="mongrong" onSelect={jest.fn()} onClose={jest.fn()} reportingEnabled={false} onReportingChange={onReportingChange} />);
    const toggle = screen.getByRole('switch', { name: '오류 보고 보내기' });
    expect(toggle).not.toBeChecked();
    await fireEvent(toggle, 'valueChange', true);
    expect(onReportingChange).toHaveBeenCalledWith(true);
  });
});

describe('이펙트 기본 끔(effects-off)', () => {
  test('레시피를 적용하면 효과 3개가 꺼지고, 그레인을 켜면 레시피의 그레인 값으로(AC-002, AC-003)', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    await fireEvent.press(screen.getByRole('switch', { name: '빛샘' }));
    await fireEvent.press(screen.getByRole('tab', { name: 'Filter' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    await fireEvent.press(screen.getByRole('button', { name: '꿈결 레시피' }));
    expect(preview()).toBe('mongrong|100|--|none');
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    for (const name of ['그레인', '빛샘', '날짜']) expect(screen.getByRole('switch', { name })).not.toBeChecked();
    await fireEvent.press(screen.getByRole('switch', { name: '그레인' }));
    expect(preview()).toBe('mongrong|100|g-|none');
    await fireEvent.press(screen.getByRole('tab', { name: 'Filter' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    expect(screen.getByRole('button', { name: '꿈결 레시피' })).not.toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    await fireEvent.press(screen.getByRole('button', { name: /^그레인/ }));
    expect(screen.getByTestId('intensity-value').props.children).toBe('50');
  });
});

test('편집 화면에서도 테마 버튼으로 테마 화면을 연다(themes: 어디서든)', async () => {
  const onOpenThemes = jest.fn();
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  await render(
    <EditorScreen photo={photo} pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={FakePreview} onOpenSettings={jest.fn()} onOpenThemes={onOpenThemes} />,
  );
  await fireEvent.press(screen.getByRole('button', { name: '설정' }));
  expect(onOpenThemes).toHaveBeenCalledTimes(1);
});

describe('알림 토스트(toast)', () => {
  afterEach(() => jest.useRealTimers());

  test('저장 완료는 토스트로 떴다가 2.5초 뒤 사라지고, 화면 안 안내 상자는 없다(AC-001)', async () => {
    jest.useFakeTimers();
    await editor();
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByRole('status')).toHaveTextContent('사진 보관함에 저장했어요.');
    expect(screen.getAllByText(/저장했어요/)).toHaveLength(1);
    await act(async () => jest.advanceTimersByTime(TOAST_DURATION + 50));
    expect(screen.queryByRole('status')).toBeNull();
  });

  test('첫 화면에서 카메라가 없으면 토스트로 알리고 사라진다(AC-002)', async () => {
    jest.useFakeTimers();
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'unavailable' })} onPicked={jest.fn()} onOpenThemes={jest.fn()} onOpenSettings={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(screen.getByRole('status')).toHaveTextContent(/카메라를 쓸 수 없어요/);
    expect(screen.getAllByText(/카메라를 쓸 수 없어요/)).toHaveLength(1);
    await act(async () => jest.advanceTimersByTime(TOAST_DURATION + 50));
    expect(screen.queryByRole('status')).toBeNull();
  });

  test('권한 거부는 지금처럼 화면 안 안내와 [설정 열기](AC-003)', async () => {
    await render(<HomeScreen pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'denied' })} onPicked={jest.fn()} onOpenThemes={jest.fn()} onOpenSettings={jest.fn()} />);
    await fireEvent.press(screen.getByRole('button', { name: '촬영' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/카메라 접근을 허용해 주세요/);
    expect(screen.getByRole('button', { name: '설정 열기' })).toBeTruthy();
  });
});

describe('밀어서 점 지도(photo-map)', () => {
  const jeju: Photo = { ...photo, location: { latitude: 33.5, longitude: 126.53 } };
  const atlas = {
    isLand: (p: { longitude: number }) => p.longitude < 126.6,
    places: () => [{ name: '제주시', point: { latitude: 33.5, longitude: 126.53 } }],
    regionAt: () => null,
  };
  async function open(start = jeju, pick: () => Promise<PickOutcome> = async () => ({ kind: 'cancelled' })) {
    const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
    await render(
      <EditorScreen photo={start} capture={captureFn} pick={pick} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={FakePreview} onOpenSettings={jest.fn()} atlas={atlas} />,
    );
    await fireEvent(screen.getByTestId('photo-area'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } } });
  }
  const swipe = (x: number) => fireEvent(screen.getByTestId('photo-pages'), 'momentumScrollEnd', { nativeEvent: { contentOffset: { x, y: 0 } } });

  test('처음에는 사진 페이지, 두 번 넘기면 지도 페이지와 도시 이름·좌표(AC-003, edit-info-frames AC-001)', async () => {
    await open();
    expect(screen.getByRole('button', { name: '사진 보기' })).toBeSelected();
    expect(screen.getAllByRole('button', { name: /보기$/ }).map((b) => b.props.accessibilityLabel)).toEqual(['사진 보기', '편집 내역 보기', '정보 보기']);
    await swipe(300);
    expect(screen.getByRole('button', { name: '편집 내역 보기' })).toBeSelected();
    await swipe(600);
    expect(screen.getByRole('button', { name: '정보 보기' })).toBeSelected();
    expect(screen.getByText('제주')).toBeTruthy();
    expect(screen.getByText('2024.03.05 10:00')).toBeTruthy();
    expect(screen.getByRole('img', { name: '찍은 곳 지도, 제주' })).toBeTruthy();
    // 조금만 밀다 돌아오면 사진 페이지
    await swipe(100);
    expect(screen.getByRole('button', { name: '사진 보기' })).toBeSelected();
  });

  test('페이지 점을 눌러도 바뀌고, 지도에서는 원본 상태가 풀린다(AC-003)', async () => {
    await open();
    await fireEvent(screen.getByRole('button', { name: /필름을 입힌 사진/ }), 'pressIn');
    await fireEvent.press(screen.getByRole('button', { name: '정보 보기' }));
    expect(screen.getByRole('button', { name: '정보 보기' })).toBeSelected();
    expect(screen.queryByText('원본')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '사진 보기' }));
    expect(screen.getByRole('button', { name: '사진 보기' })).toBeSelected();
  });

  test('다른 사진으로 바꾸면 사진 페이지로 돌아온다(AC-004)', async () => {
    const other = { ...jeju, id: 'asset-2', location: null, camera: null };
    await open(jeju, async () => ({ kind: 'picked', photo: other }));
    await swipe(600);
    await fireEvent.press(screen.getByRole('button', { name: '다른 사진' }));
    expect(screen.getByRole('button', { name: '사진 보기' })).toBeSelected();
  });

  test('위치가 없는 사진은 지도 대신 안내 두 줄(AC-007)', async () => {
    await open({ ...photo, location: null });
    await swipe(600);
    expect(screen.getByText('이 사진에는 위치 정보가 없어요.')).toBeTruthy();
    expect(screen.getByText('앱에서 찍은 사진이나 위치를 빼고 고른 사진은 위치가 없어요.')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });

  test('폭의 15% 이상만 밀어도 그 방향 쪽으로 넘어가고, 그보다 짧으면 제자리(edit-info-frames TASK-007)', async () => {
    await open();
    const pages = screen.getByTestId('photo-pages');
    const drag = async (from: number, to: number) => {
      await fireEvent(pages, 'scrollBeginDrag', { nativeEvent: { contentOffset: { x: from, y: 0 } } });
      await fireEvent(pages, 'scrollEndDrag', { nativeEvent: { contentOffset: { x: to, y: 0 } } });
    };
    await drag(0, 30); // 10%
    expect(screen.getByRole('button', { name: '사진 보기' })).toBeSelected();
    await drag(0, 50); // 약 17%
    expect(screen.getByRole('button', { name: '편집 내역 보기' })).toBeSelected();
    await drag(300, 360);
    expect(screen.getByRole('button', { name: '정보 보기' })).toBeSelected();
    await drag(600, 540);
    expect(screen.getByRole('button', { name: '편집 내역 보기' })).toBeSelected();
  });

  test('지도 데이터가 없으면 사진·편집 내역 2쪽(edit-info-frames AC-002)', async () => {
    await editor();
    expect(screen.queryByRole('button', { name: '정보 보기' })).toBeNull();
    expect(screen.getAllByRole('button', { name: /보기$/ }).map((b) => b.props.accessibilityLabel)).toEqual(['사진 보기', '편집 내역 보기']);
  });
});

describe('정보 페이지(photo-info)', () => {
  const shot: Photo = {
    ...photo,
    exifDate: '2026:10:03 15:20:00',
    location: { latitude: 37.585, longitude: 127.215 },
    camera: { make: 'Apple', model: 'iPhone 15 Pro', lens: 'iPhone 15 Pro back triple camera 6.765mm f/1.78', focalLength35: 24, focalLength: 6.765, fNumber: 1.78, exposureTime: 1 / 120, iso: 64 },
  };
  const atlas = {
    isLand: () => true,
    places: () => [{ name: '성남시', point: { latitude: 37.441, longitude: 127.136 } }],
    regionAt: (p: { longitude: number }) => (p.longitude > 127 ? '경기 남양주시 와부읍' : null),
  };
  async function open(start: Photo) {
    const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
    await render(
      <EditorScreen photo={start} capture={captureFn} pick={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={FakePreview} onOpenSettings={jest.fn()} atlas={atlas} />,
    );
    await fireEvent.press(screen.getByRole('button', { name: '정보 보기' }));
  }

  test('경계 안이면 행정동 이름, 촬영 시각·카메라·설정 줄(AC-001·005)', async () => {
    await open(shot);
    expect(screen.getByText('경기 남양주시 와부읍')).toBeTruthy();
    expect(screen.queryByText(/성남/)).toBeNull();
    // 시각과 설정은 한 줄, 카메라 모델 줄과 위·경도는 없다(info-overlay AC-003)
    expect(screen.getByText('2026.10.03 15:20 · 24mm · f/1.8 · 1/120s · ISO 64')).toBeTruthy();
    expect(screen.queryByText(/iPhone 15 Pro/)).toBeNull();
    expect(screen.queryByText(/°N|°E/)).toBeNull();
  });

  test('경계 밖이면 가까운 도시와 거리(AC-002)', async () => {
    await open({ ...shot, location: { latitude: 37.441, longitude: 126.9 } });
    expect(screen.getByText(/^성남에서 \d+km$/)).toBeTruthy();
  });

  test('위치가 없어도 촬영 정보는 보인다(AC-005)', async () => {
    await open({ ...shot, location: null });
    expect(screen.getByText('이 사진에는 위치 정보가 없어요.')).toBeTruthy();
    expect(screen.getByText('2026.10.03 15:20 · 24mm · f/1.8 · 1/120s · ISO 64')).toBeTruthy();
  });
});

describe('프레임 선택(edit-info-frames AC-005)', () => {
  test('이펙트 탭에서 와이드를 고르면 다른 필름·레시피로 바꿔도 유지되고, 저장 요청에 들어간다', async () => {
    const deps = await editor();
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    // 프레임 선택은 프레임 타일을 골라야 카드에 보인다(tab-polish REQ-004)
    expect(screen.queryByRole('radio', { name: '없음' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: '프레임' }));
    expect(screen.getByRole('radio', { name: '없음' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'wide' }));
    expect(screen.getByRole('radio', { name: 'wide' })).toBeChecked();
    await fireEvent.press(screen.getByRole('tab', { name: 'Filter' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Silver 필름' }));
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    await fireEvent.press(screen.getAllByRole('button', { name: /레시피$/ })[0]);
    expect(screen.getAllByRole('button', { name: /레시피$/ })[0]).toBeSelected();
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    expect(screen.getByRole('radio', { name: 'wide' })).toBeChecked();
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(deps.renderer.requests[0].settings.frame).toBe('wide');
  });
});

describe('편집 내역 페이지(edit-info-frames AC-003·AC-004)', () => {
  const ORDER = ['밝기', '대비', '채도', '색온도', '바랜', '비네팅', '그레인'];
  const dialLabels = () => screen.getAllByRole('text').map((t) => t.props.accessibilityLabel).filter(Boolean) as string[];
  const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);

  test('기본 설정(몽롱 70)이면 몽롱에 적용된 도구 7개 값이 [편집] 탭 숫자 그대로 보인다', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('button', { name: '편집 내역 보기' }));
    expect(screen.getByText('몽롱 · 강도 70')).toBeTruthy();
    const shown = toolValues(findPreset('mongrong').params, 70, DEFAULT_ADJUSTMENTS);
    const keys = ['brightness', 'contrast', 'saturation', 'warmth', 'fade', 'vignette', 'grain'] as const;
    expect(dialLabels()).toEqual(keys.map((k, i) => `${ORDER[i]} ${signed(Math.round(shown[k]))}`));
    expect(screen.queryByText('조정한 값이 없어요')).toBeNull();
  });

  test('값을 바꾸면 바꾼 숫자로, 켠 효과와 프레임도 보인다', async () => {
    await editor();
    await fireEvent.press(screen.getByRole('tab', { name: 'Edit' }));
    await fireEvent.press(screen.getByRole('button', { name: /^대비/ }));
    await gauge('대비 값', -20, ADJUSTMENT_RANGES.contrast.min);
    await fireEvent.press(screen.getByRole('button', { name: /^밝기/ }));
    await gauge('밝기 값', 10, ADJUSTMENT_RANGES.brightness.min);
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    await fireEvent.press(screen.getByRole('switch', { name: '그레인' }));
    await fireEvent.press(screen.getByRole('button', { name: '프레임' }));
    await fireEvent.press(screen.getByRole('radio', { name: 'camera info' }));
    await fireEvent.press(screen.getByRole('button', { name: '편집 내역 보기' }));
    const dials = dialLabels();
    expect(dials.map((d) => d.split(' ')[0])).toEqual(ORDER);
    expect(dials.slice(0, 2)).toEqual(['밝기 +10', '대비 -20']);
    // 이펙트 탭의 스위치 이름과 편집 내역의 효과 표시, 두 곳
    expect(screen.getAllByText('그레인').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('프레임 camera info')).toBeTruthy();
  });
});
