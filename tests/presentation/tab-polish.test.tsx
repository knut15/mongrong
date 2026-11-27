// 탭 다듬기의 화면 동작(tab-polish AC-001, AC-002, AC-004~008)
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';

import { createPhotoExporter, type Photo } from '../../src/application';
import { DEFAULT_ADJUSTMENTS, findPreset, toolValues, type EditSettings } from '../../src/domain';
import { EditorScreen, type PreviewProps } from '../../src/presentation';
import { GAUGE_UNIT } from '../../src/presentation/components/IntensitySlider';
import { FakeLibrary, FakeRenderer, FakeReporter, FakeSharer, fixedClock, photo } from '../application/fakes';

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View };
});

function SpyPreview({ fit, settings: shownSettings }: PreviewProps) {
  if (fit === 'cover') return null;
  return <Text testID="preview">{JSON.stringify(shownSettings)}</Text>;
}
const settings = (): EditSettings => JSON.parse(screen.getByTestId('preview').props.children as string) as EditSettings;
const portrait: Photo = { ...photo, id: 'portrait', size: { width: 3000, height: 4000 } };

async function editor() {
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  await render(<EditorScreen photo={portrait} pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={SpyPreview} onOpenSettings={jest.fn()} />);
  await fireEvent(screen.getByTestId('photo-area'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } } });
  return deps;
}
const tab = (name: string) => fireEvent.press(screen.getByRole('tab', { name }));
const tile = (name: string) => screen.getByRole('switch', { name });
const press = (name: string) => fireEvent.press(tile(name));
// 지금 보이는 조작 카드의 이름(눈금, 단계 눈금, 고르기 묶음). 사진 위 접사 패드는 카드가 아니라 뺀다
const CARDS = ['와이드 위치', '프레임', '흐림 정도', 'ND 단계', 'CPL 회전 각도'];
// 프레임은 타일 이름과 같아서 카드 안의 '없음' 선택지로 확인한다
const cards = () => CARDS.filter((label) => (label === '프레임' ? screen.queryByRole('radio', { name: '없음' }) : screen.queryByLabelText(label)) !== null);

describe('아래 탭 줄과 공유(AC-001, AC-002)', () => {
  test('탭 이름은 Filter·Effect·Edit이고 누르면 그 탭 내용으로 바뀐다', async () => {
    await editor();
    expect(screen.getByRole('tab', { name: 'Filter' })).toBeSelected();
    for (const old of ['필터', '이펙트', '편집']) expect(screen.queryByRole('tab', { name: old })).toBeNull();
    await tab('Effect');
    expect(screen.getByRole('tab', { name: 'Effect' })).toBeSelected();
    expect(tile('그레인')).toBeTruthy();
    await tab('Edit');
    expect(screen.getByRole('tab', { name: 'Edit' })).toBeSelected();
    expect(screen.getByRole('button', { name: '밝기' })).toBeTruthy();
  });

  test('공유는 이름이 "공유"인 아이콘 버튼이고 누르면 공유한다. 저장도 그대로 동작한다', async () => {
    const deps = await editor();
    const share = screen.getByRole('button', { name: '공유' });
    expect(within(share).queryByText('공유')).toBeNull();
    await fireEvent.press(share);
    expect(deps.sharer.shared).toHaveLength(1);
    await fireEvent.press(screen.getByRole('button', { name: '저장' }));
    expect(deps.library.saved).toHaveLength(1);
  });
});

describe('Filter 탭(AC-003, AC-004)', () => {
  test('필름 개수와 레시피 개수를 보여 주고, 강도 카드는 이름 글자 없이 값만 보인다', async () => {
    await editor();
    expect(screen.getByText('19개')).toBeTruthy();
    expect(screen.getByRole('button', { name: '몽롱 필름' })).toBeSelected();
    expect(screen.getAllByText('새')).toHaveLength(3);
    expect(screen.getByLabelText('강도').props.accessibilityValue).toMatchObject({ now: 70 });
    expect(screen.queryByText('강도')).toBeNull();
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('70');
    await fireEvent.press(screen.getByRole('tab', { name: '레시피' }));
    expect(screen.getByText('3개')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /레시피$/ })).toHaveLength(3);
  });
});

describe('Effect 탭(AC-005~007)', () => {
  test('타일 8개가 한 줄에 있고, 처음에는 조작 카드가 없다', async () => {
    await editor();
    await tab('Effect');
    for (const name of ['그레인', '빛샘', '날짜', '접사', 'ND', 'CPL', 'UV']) expect(tile(name)).not.toBeChecked();
    expect(screen.getByRole('button', { name: '프레임' })).not.toBeSelected();
    expect(cards()).toEqual([]);
  });

  test('조작이 없는 타일(그레인·UV)은 누를 때마다 켜고 끄며 카드가 생기지 않는다', async () => {
    await editor();
    await tab('Effect');
    await press('그레인');
    await press('UV');
    expect(tile('그레인')).toBeChecked();
    expect(tile('UV')).toBeChecked();
    expect(settings()).toMatchObject({ effects: { grain: true }, lens: { uv: true } });
    expect(cards()).toEqual([]);
    await press('그레인');
    await press('UV');
    expect(settings()).toMatchObject({ effects: { grain: false }, lens: { uv: false } });
  });

  test('조작이 있는 타일(접사·ND·CPL): 켜면서 선택, 켜진 채 선택만, 선택된 것을 누르면 꺼짐', async () => {
    await editor();
    await tab('Effect');
    await press('접사');
    expect(tile('접사')).toBeChecked();
    expect(tile('접사')).toBeSelected();
    expect(cards()).toEqual(['흐림 정도']);
    // ND를 켜면 카드가 ND 단계로 바뀌고, 접사는 켜진 채 선택만 풀린다
    await press('ND');
    expect(cards()).toEqual(['ND 단계']);
    expect(tile('접사')).toBeChecked();
    expect(tile('접사')).not.toBeSelected();
    await press('CPL');
    expect(cards()).toEqual(['CPL 회전 각도']);
    // 켜져 있는 접사를 다시 누르면 꺼지지 않고 선택만 된다
    await press('접사');
    expect(settings().macro.on).toBe(true);
    expect(cards()).toEqual(['흐림 정도']);
    // 선택된 상태에서 한 번 더 누르면 꺼지고 카드가 없어진다
    await press('접사');
    expect(settings().macro.on).toBe(false);
    expect(tile('접사')).not.toBeSelected();
    expect(cards()).toEqual([]);
    expect(settings().lens).toMatchObject({ nd: 2, cpl: 45 });
  });

  test('프레임 타일: 누르면 선택 카드가 보이고, 와이드를 고르면 켠 표시와 위치 눈금이 생긴다', async () => {
    await editor();
    await tab('Effect');
    const frame = () => screen.getByRole('button', { name: /^프레임/ });
    await fireEvent.press(frame());
    expect(frame()).toBeSelected();
    expect(cards()).toEqual(['프레임']);
    expect(screen.getByRole('radio', { name: '없음' })).toBeChecked();
    await fireEvent.press(screen.getByRole('radio', { name: 'wide' }));
    expect(settings().frame).toBe('wide');
    expect(frame().props.accessibilityLabel).toBe('프레임, 조정됨');
    expect(cards()).toEqual(['와이드 위치', '프레임']);
    // 다시 눌러도 프레임은 꺼지지 않는다
    await fireEvent.press(frame());
    expect(settings().frame).toBe('wide');
    await fireEvent.press(screen.getByRole('radio', { name: 'camera info' }));
    expect(cards()).toEqual(['프레임']);
  });
});

describe('Edit 탭(AC-008)', () => {
  test('도구 타일에는 값 숫자가 없고, 고른 도구의 값은 카드에 보이며 되돌리기가 동작한다', async () => {
    await editor();
    await tab('Edit');
    const base = toolValues(findPreset('mongrong').params, 70, DEFAULT_ADJUSTMENTS);
    const shown = (v: number) => (v > 0 ? `+${v}` : `${v}`);
    for (const name of ['밝기', '대비', '채도', '색온도', '바랜', '비네팅', '그레인']) {
      const t = screen.getByRole('button', { name });
      expect(within(t).queryByText(/\d/)).toBeNull();
    }
    expect(screen.queryByText('밝기 값')).toBeNull();
    expect(screen.getByTestId('intensity-value')).toHaveTextContent(shown(base.brightness));
    await fireEvent.press(screen.getByRole('button', { name: '대비' }));
    expect(screen.getByTestId('intensity-value')).toHaveTextContent(shown(base.contrast));
    expect(screen.getByRole('button', { name: '되돌리기' })).toBeDisabled();
    const el = within(screen.getByLabelText('대비 값')).getByTestId('gauge-scroll');
    const e = { nativeEvent: { contentOffset: { x: (40 + 100) * GAUGE_UNIT, y: 0 }, contentSize: { width: 2000, height: 44 }, layoutMeasurement: { width: 300, height: 44 } } };
    await fireEvent(el, 'scrollBeginDrag', e);
    await fireEvent.scroll(el, e);
    await fireEvent(el, 'scrollEndDrag', e);
    expect(screen.getByTestId('intensity-value')).toHaveTextContent('+40');
    expect(screen.getByRole('button', { name: '대비, 조정됨' })).toBeSelected();
    await fireEvent.press(screen.getByRole('button', { name: '되돌리기' }));
    expect(screen.getByTestId('intensity-value')).toHaveTextContent(shown(base.contrast));
  });
});
