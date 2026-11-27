import { act, fireEvent, type RenderResult } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { StyleSheet, Text } from 'react-native';

import { GAUGE_UNIT } from '../../src/presentation/components/IntensitySlider';
import { color, font, frameSwatch, space, touch } from '../../src/presentation/theme/tokens';
import { MAP_CREDIT } from '../../src/presentation/components/DotMap';
import { Button, ChoiceGroup, ColorSwatch, DotMap, FocusPad, FOCUS_PAD_REST_MS, HoldToCompare, IconButton, PageDots, IntensitySlider, Notice, PresetChip, TabBar, ThemeOption, Toast, Toggle, ToolButton, StepGauge, ShareButton } from '../../src/presentation/components';
import { themeById } from '../../src/presentation/theme';

// design.config.cjs의 케이스·상태별 렌더와 실제 동작 확인(design-states.test.tsx가 실행한다).
type Fixture = { render: () => ReactElement; expect?: (screen: RenderResult) => void | Promise<void> };
const onPress = jest.fn();
const onChange = jest.fn();
const PAGES = [{ key: 'photo', label: '사진 보기' }, { key: 'map', label: '정보 보기' }] as const;
const FRAMES = [{ key: 'none', label: '없음' }, { key: 'camera', label: 'camera info' }, { key: 'wide', label: 'wide' }] as const;
const TABS = [{ key: 'filter', label: 'Filter' }, { key: 'effect', label: 'Effect' }, { key: 'edit', label: 'Edit' }] as const;

export const fixtures: Record<string, Record<string, Fixture>> = {
  button: {
    primary: {
      render: () => <Button label="저장" onPress={onPress} />,
      expect: async (s) => {
        onPress.mockClear();
        await fireEvent.press(s.getByRole('button', { name: '저장' }));
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    ghost: {
      render: () => <Button label="공유" variant="ghost" onPress={onPress} />,
      expect: async (s) => {
        onPress.mockClear();
        await fireEvent.press(s.getByRole('button', { name: '공유' }));
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    disabled: {
      render: () => <Button label="저장" disabled onPress={onPress} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '저장' });
        expect(b).toBeDisabled();
        onPress.mockClear();
        await fireEvent.press(b);
        expect(onPress).not.toHaveBeenCalled();
      },
    },
    loading: {
      render: () => <Button label="저장" loading onPress={onPress} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '저장' });
        expect(b).toBeBusy();
        onPress.mockClear();
        await fireEvent.press(b);
        expect(onPress).not.toHaveBeenCalled();
      },
    },
  },
  toggle: {
    on: {
      render: () => <Toggle label="그레인" value onChange={onChange} />,
      expect: async (s) => {
        const t = s.getByRole('switch', { name: '그레인' });
        expect(t).toBeChecked();
        onChange.mockClear();
        await fireEvent.press(t);
        expect(onChange).toHaveBeenCalledWith(false);
      },
    },
    off: {
      render: () => <Toggle label="빛샘" value={false} onChange={onChange} />,
      expect: async (s) => {
        const t = s.getByRole('switch', { name: '빛샘' });
        expect(t).not.toBeChecked();
        onChange.mockClear();
        await fireEvent.press(t);
        expect(onChange).toHaveBeenCalledWith(true);
      },
    },
  },
  'intensity-slider': {
    min: {
      render: () => <IntensitySlider value={0} onChange={onChange} />,
      expect: (s) => expect(s.getByTestId('intensity-value')).toHaveTextContent('0'),
    },
    accessory: {
      // 편집 도구 카드: 이름 글자 없이 값만, 오른쪽 위에 되돌리기
      render: () => <IntensitySlider label="대비" accessibilityLabel="대비 값" min={-100} max={100} value={-21} onChange={onChange} accessory={<IconButton icon="arrow.counterclockwise" label="되돌리기" onPress={onPress} />} />,
      expect: async (s) => {
        expect(s.getByTestId('intensity-value')).toHaveTextContent('-21');
        expect(s.queryByText('대비')).toBeNull();
        expect(s.getByLabelText('대비 값').props.accessibilityValue).toMatchObject({ min: -100, max: 100, now: -21 });
        onPress.mockClear();
        await fireEvent.press(s.getByRole('button', { name: '되돌리기' }));
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    mid: {
      render: () => <IntensitySlider value={50} onChange={onChange} />,
      expect: async (s) => {
        expect(s.getByTestId('intensity-value')).toHaveTextContent('50');
        // 이름 글자는 화면에 두지 않는다(tab-polish REQ-002)
        expect(s.queryByText('강도')).toBeNull();
        const slider = s.getByLabelText('강도');
        expect(slider.props.accessibilityValue).toMatchObject({ min: 0, max: 100, now: 50 });
        onChange.mockClear();
        const e = { nativeEvent: { contentOffset: { x: 73 * GAUGE_UNIT, y: 0 } } };
        await fireEvent(s.getByTestId('gauge-scroll'), 'scrollBeginDrag', e);
        await fireEvent.scroll(s.getByTestId('gauge-scroll'), e);
        expect(onChange).toHaveBeenCalledWith(73);
        expect(slider.props.accessibilityRole).toBe('adjustable');
      },
    },
    max: {
      render: () => <IntensitySlider value={100} onChange={onChange} />,
      expect: (s) => expect(s.getByTestId('intensity-value')).toHaveTextContent('100'),
    },
  },
  'preset-chip': {
    new: {
      render: () => <PresetChip name="토이 컬러" selected={false} isNew onPress={onPress} />,
      expect: (s) => {
        expect(s.getByText('새')).toHaveStyle({ color: color.onAccent });
        expect(s.getByRole('button', { name: '토이 컬러 필름' }).props.accessibilityHint).toBe('새로 추가된 필름');
      },
    },
    recipe: {
      render: () => <PresetChip name="노을 편지" kind="레시피" hint="주황빛 노을을 선명하게" selected onPress={onPress} />,
      expect: (s) => {
        const c = s.getByRole('button', { name: '노을 편지 레시피' });
        expect(c).toBeSelected();
        expect(c.props.accessibilityHint).toBe('주황빛 노을을 선명하게');
        // 이름은 한 줄, 줄 높이 고정: 필름 칩과 레시피 칩 높이가 같다
        const name = s.getByText('노을 편지');
        expect(name.props.numberOfLines).toBe(1);
        expect(name).toHaveStyle({ lineHeight: font.lineHeight.caption });
      },
    },
    selected: {
      render: () => <PresetChip name="몽롱" selected onPress={onPress} />,
      expect: (s) => expect(s.getByRole('button', { name: '몽롱 필름' })).toBeSelected(),
    },
    unselected: {
      render: () => <PresetChip name="새벽" selected={false} onPress={onPress} />,
      expect: async (s) => {
        const c = s.getByRole('button', { name: '새벽 필름' });
        expect(c).not.toBeSelected();
        onPress.mockClear();
        await fireEvent.press(c);
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
  },
  'focus-pad': {
    active: {
      render: () => <FocusPad x={0.5} y={0.5} onChange={onChange} />,
      expect: async (s) => {
        const pad = s.getByRole('adjustable', { name: '초점 위치' });
        await fireEvent(pad, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 200 } } });
        expect(pad.props.accessibilityValue).toEqual({ text: '가로 50%, 세로 50%' });
        // 사용자 지정 불투명도: 흰 점 0.4, 둘레 링 0.2
        expect(s.getByTestId('focus-pad-dot')).toHaveStyle({ opacity: 0.4, backgroundColor: color.onScrim });
        expect(s.getByTestId('focus-pad-ring')).toHaveStyle({ opacity: 0.2, borderColor: color.onScrim });
        // 누른 자리가 초점이 되고, 끌면 손가락을 따라간다
        onChange.mockClear();
        await fireEvent(pad, 'responderGrant', { nativeEvent: { locationX: 75, locationY: 150, pageX: 100, pageY: 400 } });
        expect(onChange).toHaveBeenLastCalledWith(0.25, 0.75);
        await fireEvent(pad, 'responderMove', { nativeEvent: { pageX: 250, pageY: 350 } });
        expect(onChange).toHaveBeenLastCalledWith(0.75, 0.5);
        await fireEvent(pad, 'responderMove', { nativeEvent: { pageX: 900, pageY: -900 } });
        expect(onChange).toHaveBeenLastCalledWith(1, 0);
        // 스크린리더 동작
        onChange.mockClear();
        for (const actionName of ['increment', 'decrement', 'up', 'down']) await fireEvent(pad, 'accessibilityAction', { nativeEvent: { actionName } });
        expect(onChange.mock.calls.map(([x, y]) => [Math.round(x * 100), Math.round(y * 100)])).toEqual([[55, 50], [45, 50], [50, 45], [50, 55]]);
      },
    },
    resting: {
      render: () => <FocusPad x={0.2} y={0.8} onChange={onChange} />,
      expect: async (s) => {
        jest.useFakeTimers();
        try {
          const pad = s.getByTestId('focus-pad');
          await fireEvent(pad, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 200 } } });
          await fireEvent(pad, 'responderGrant', { nativeEvent: { locationX: 10, locationY: 10, pageX: 10, pageY: 10 } });
          await fireEvent(pad, 'responderRelease', { nativeEvent: {} });
          expect(pad).not.toHaveStyle({ opacity: 0.35 });
          await act(async () => { jest.advanceTimersByTime(FOCUS_PAD_REST_MS); });
          expect(pad).toHaveStyle({ opacity: 0.35 });
          // 다시 누르면 또렷해진다
          await fireEvent(pad, 'responderGrant', { nativeEvent: { locationX: 10, locationY: 10, pageX: 10, pageY: 10 } });
          expect(pad).not.toHaveStyle({ opacity: 0.35 });
        } finally {
          jest.useRealTimers();
        }
      },
    },
  },
  'step-gauge': {
    min: {
      render: () => <StepGauge label="흐림 정도" value={1} onChange={onChange} />,
      expect: async (s) => {
        expect(s.getByRole('button', { name: '흐림 정도 줄이기' })).toBeDisabled();
        expect(s.getAllByTestId('step-on')).toHaveLength(1);
        onChange.mockClear();
        await fireEvent.press(s.getByRole('button', { name: '흐림 정도 늘리기' }));
        expect(onChange).toHaveBeenCalledWith(2);
      },
    },
    mid: {
      render: () => <StepGauge label="흐림 정도" value={6} onChange={onChange} />,
      expect: async (s) => {
        const gauge = s.getByRole('adjustable', { name: '흐림 정도' });
        expect(gauge.props.accessibilityValue).toEqual({ min: 1, max: 10, now: 6, text: '6단계' });
        expect(s.getAllByTestId('step-on')).toHaveLength(6);
        // 이름 글자 없이 단계 숫자만 가운데에(tab-polish REQ-002)
        expect(s.getByTestId('step-value')).toHaveTextContent('6');
        expect(s.queryByText('흐림 정도')).toBeNull();
        expect(s.getAllByTestId('step-off')).toHaveLength(4);
        onChange.mockClear();
        await fireEvent(gauge, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
        await fireEvent(gauge, 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
        await fireEvent.press(s.getByRole('button', { name: '흐림 정도 줄이기' }));
        expect(onChange.mock.calls.map((c) => c[0])).toEqual([7, 5, 5]);
        for (const name of ['흐림 정도 줄이기', '흐림 정도 늘리기']) expect(s.getByRole('button', { name })).toHaveStyle({ width: touch.min, height: touch.min });
        // 눈금을 누르면 그 자리의 단계, 좌우로 끌면 손가락을 따라가고 끝에서 멈춘다
        await fireEvent(gauge, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 270, height: 44 } } });
        onChange.mockClear();
        await fireEvent(gauge, 'responderGrant', { nativeEvent: { locationX: 0, pageX: 60 } });
        await fireEvent(gauge, 'responderMove', { nativeEvent: { pageX: 60 + 90 } });
        await fireEvent(gauge, 'responderMove', { nativeEvent: { pageX: 60 + 270 } });
        await fireEvent(gauge, 'responderMove', { nativeEvent: { pageX: 900 } });
        // 값이 6으로 고정된 렌더라 같은 단계(6)는 알리지 않는다: 1, 4, 10, 10
        expect(onChange.mock.calls.map((c) => c[0])).toEqual([1, 4, 10, 10]);
      },
    },
    max: {
      render: () => <StepGauge label="흐림 정도" value={10} onChange={onChange} />,
      expect: async (s) => {
        expect(s.getByRole('button', { name: '흐림 정도 늘리기' })).toBeDisabled();
        expect(s.queryAllByTestId('step-off')).toHaveLength(0);
        onChange.mockClear();
        await fireEvent(s.getByRole('adjustable', { name: '흐림 정도' }), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
        expect(onChange).not.toHaveBeenCalled();
      },
    },
  },
  notice: {
    info: {
      render: () => <Notice tone="info" message="사진 보관함에 저장했어요" />,
      expect: (s) => expect(s.getByText('사진 보관함에 저장했어요')).toBeVisible(),
    },
    error: {
      render: () => <Notice tone="error" message="저장하지 못했어요" actionLabel="다시 시도" onAction={onPress} />,
      expect: async (s) => {
        expect(s.getByRole('alert')).toBeVisible();
        onPress.mockClear();
        await fireEvent.press(s.getByRole('button', { name: '다시 시도' }));
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    permission: {
      render: () => <Notice tone="permission" message="사진 보관함 접근을 허용해 주세요" actionLabel="설정 열기" onAction={onPress} />,
      expect: async (s) => {
        expect(s.getByRole('alert')).toHaveTextContent(/허용해 주세요/);
        onPress.mockClear();
        await fireEvent.press(s.getByRole('button', { name: '설정 열기' }));
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
  },
  'tab-bar': {
    first: {
      render: () => <TabBar tabs={TABS} selected="filter" onSelect={onChange} />,
      expect: async (s) => {
        // 탭 막대는 접근성 요소로 묶지 않는다(묶으면 안의 탭을 하나씩 고를 수 없다). iOS에서 탭으로 읽히는 tabbar 역할을 부모에서 확인한다
        expect(s.getByRole('tab', { name: 'Filter' }).parent?.props.accessibilityRole).toBe('tabbar');
        expect(s.getByRole('tab', { name: 'Filter' })).toBeSelected();
        expect(s.getByRole('tab', { name: 'Edit' })).not.toBeSelected();
        // 선택된 탭 칸만 밝은 바탕으로 띄운다(tab-polish REQ-001)
        expect(s.getByRole('tab', { name: 'Filter' })).toHaveStyle({ backgroundColor: color.surfaceRaised });
        expect(s.getByRole('tab', { name: 'Edit' })).not.toHaveStyle({ backgroundColor: color.surfaceRaised });
        onChange.mockClear();
        await fireEvent.press(s.getByRole('tab', { name: 'Edit' }));
        expect(onChange).toHaveBeenCalledWith('edit');
      },
    },
    last: {
      render: () => <TabBar tabs={TABS} selected="edit" onSelect={onChange} />,
      expect: (s) => expect(s.getByRole('tab', { name: 'Edit' })).toBeSelected(),
    },
    small: {
      // 필름·레시피 전환: 내용 폭만 차지하고, 낮은 칸은 hitSlop으로 44pt를 채운다
      render: () => <TabBar size="small" tabs={[{ key: 'presets', label: '필름' }, { key: 'recipes', label: '레시피' }]} selected="presets" onSelect={onChange} />,
      expect: async (s) => {
        const film = s.getByRole('tab', { name: '필름' });
        expect(film).toBeSelected();
        const { minHeight } = StyleSheet.flatten(film.props.style) as { minHeight: number };
        const slop = film.props.hitSlop as { top: number; bottom: number };
        expect(minHeight + slop.top + slop.bottom).toBeGreaterThanOrEqual(touch.min);
        onChange.mockClear();
        await fireEvent.press(s.getByRole('tab', { name: '레시피' }));
        expect(onChange).toHaveBeenCalledWith('recipes');
      },
    },
  },
  'share-button': {
    enabled: {
      render: () => <ShareButton label="공유" onPress={onPress} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '공유' });
        const { width, height } = StyleSheet.flatten(b.props.style) as { width: number; height: number };
        expect(Math.min(width, height)).toBeGreaterThanOrEqual(touch.min);
        onPress.mockClear();
        await fireEvent.press(b);
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    loading: {
      render: () => <ShareButton label="공유" loading onPress={onPress} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '공유' });
        expect(b).toBeBusy();
        onPress.mockClear();
        await fireEvent.press(b);
        expect(onPress).not.toHaveBeenCalled();
      },
    },
    disabled: {
      render: () => <ShareButton label="공유" disabled onPress={onPress} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '공유' });
        expect(b).toBeDisabled();
        onPress.mockClear();
        await fireEvent.press(b);
        expect(onPress).not.toHaveBeenCalled();
      },
    },
  },
  'tool-button': {
    idle: {
      render: () => <ToolButton label="밝기" icon="sun.max" selected={false} changed={false} onPress={onPress} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '밝기' });
        expect(b).not.toBeSelected();
        onPress.mockClear();
        await fireEvent.press(b);
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    selected: {
      render: () => <ToolButton label="대비" icon="circle.lefthalf.filled" selected changed={false} onPress={onPress} />,
      expect: (s) => expect(s.getByRole('button', { name: '대비' })).toBeSelected(),
    },
    changed: {
      render: () => <ToolButton label="채도" icon="drop" selected={false} changed onPress={onPress} />,
      expect: (s) => {
        expect(s.getByRole('button', { name: '채도, 조정됨' })).toBeTruthy();
        expect(s.getByTestId('tile-dot-on')).toHaveStyle({ backgroundColor: color.accent });
      },
    },
    'switch-on': {
      // 이펙트 타일: 켠 상태는 checked와 점으로, 이름에 "조정됨"을 붙이지 않는다
      render: () => <ToolButton kind="switch" label="접사" icon="camera.macro" selected changed onPress={onPress} />,
      expect: async (s) => {
        const t = s.getByRole('switch', { name: '접사' });
        expect(t).toBeChecked();
        expect(t).toBeSelected();
        expect(s.getByTestId('tile-dot-on')).toBeTruthy();
        onPress.mockClear();
        await fireEvent.press(t);
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    'switch-off': {
      render: () => <ToolButton kind="switch" label="그레인" icon="aqi.medium" selected={false} changed={false} onPress={onPress} />,
      expect: (s) => {
        expect(s.getByRole('switch', { name: '그레인' })).not.toBeChecked();
        expect(s.queryByTestId('tile-dot-on')).toBeNull();
      },
    },
  },
  'hold-to-compare': {
    filtered: {
      render: () => (
        <HoldToCompare showingOriginal={false} onChange={onChange} accessibilityLabel="몽롱 필름을 입힌 사진">
          <Text>사진</Text>
        </HoldToCompare>
      ),
      expect: async (s) => {
        const area = s.getByRole('button', { name: '몽롱 필름을 입힌 사진' });
        expect(area).not.toBeSelected();
        expect(s.queryByText('원본')).toBeNull();
        onChange.mockClear();
        // 누르는 동안 원본, 떼면 보정(hold-original AC-001·002)
        await fireEvent(area, 'pressIn');
        expect(onChange).toHaveBeenLastCalledWith(true);
        await fireEvent(area, 'pressOut');
        expect(onChange).toHaveBeenLastCalledWith(false);
      },
    },
    original: {
      render: () => (
        <HoldToCompare showingOriginal onChange={onChange} accessibilityLabel="몽롱 필름을 입힌 사진">
          <Text>사진</Text>
        </HoldToCompare>
      ),
      expect: async (s) => {
        const area = s.getByRole('button', { name: '원본 사진' });
        expect(area).toBeSelected();
        // "원본" 표시는 사진 위 어두운 받침에 밝은 글자(밝은 테마에서도 읽힘)
        expect(s.getByText('원본')).toHaveStyle({ color: color.onScrim, backgroundColor: color.scrim });
        // 스크린리더 활성화는 원본↔보정 전환(hold-original AC-004)
        onChange.mockClear();
        await fireEvent(area, 'accessibilityAction', { nativeEvent: { actionName: 'activate' } });
        expect(onChange).toHaveBeenCalledWith(false);
      },
    },
  },
  'theme-option': {
    selected: {
      render: () => <ThemeOption theme={themeById('sage')} selected onPress={onPress} />,
      expect: (s) => {
        const option = s.getByRole('button', { name: '세이지 그린 테마' });
        expect(option).toBeSelected();
        expect(s.getByText('세이지 그린')).toHaveStyle({ color: color.accentText });
      },
    },
    unselected: {
      render: () => <ThemeOption theme={themeById('navyCoral')} selected={false} onPress={onPress} />,
      expect: async (s) => {
        const option = s.getByRole('button', { name: '네이비 코랄 테마' });
        expect(option).not.toBeSelected();
        onPress.mockClear();
        await fireEvent.press(option);
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
  },
  toast: {
    shown: {
      render: () => <Toast message="사진 보관함에 저장했어요." bottom={100} onHide={onPress} />,
      expect: (s) => {
        // 상태 메시지로 읽히고, 터치를 막지 않으며, 테마 색을 쓴다
        const text = s.getByRole('status');
        expect(text).toHaveTextContent('사진 보관함에 저장했어요.');
        expect(text).toHaveStyle({ color: color.text, backgroundColor: color.surfaceRaised });
        expect(text.parent?.parent?.props.pointerEvents ?? text.parent?.props.pointerEvents).toBe('none');
      },
    },
  },
  'icon-button': {
    enabled: {
      render: () => <IconButton icon="arrow.counterclockwise" label="되돌리기" onPress={onPress} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '되돌리기' });
        expect(s.queryByText('되돌리기')).toBeNull(); // 글자 없이 아이콘만
        onPress.mockClear();
        await fireEvent.press(b);
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    disabled: {
      render: () => <IconButton icon="arrow.counterclockwise" label="되돌리기" onPress={onPress} disabled />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '되돌리기' });
        expect(b).toBeDisabled();
        onPress.mockClear();
        await fireEvent.press(b);
        expect(onPress).not.toHaveBeenCalled();
      },
    },
  },
  'page-dots': {
    first: {
      render: () => <PageDots pages={PAGES} selected="photo" onSelect={onChange} />,
      expect: async (s) => {
        // 점 사이가 좁다: 버튼 폭 24pt(중심 간격 24pt), 좌우 hitSlop으로 누를 폭 44pt(photo-info AC-006)
        const button = s.getByRole('button', { name: '사진 보기' });
        expect(button).toHaveStyle({ width: space.xl, minHeight: touch.min });
        expect(button.props.hitSlop).toEqual({ left: (touch.min - space.xl) / 2, right: (touch.min - space.xl) / 2 });
        expect(s.getByRole('button', { name: '사진 보기' })).toBeSelected();
        expect(s.getByRole('button', { name: '정보 보기' })).not.toBeSelected();
        onChange.mockClear();
        await fireEvent.press(s.getByRole('button', { name: '정보 보기' }));
        expect(onChange).toHaveBeenCalledWith('map');
      },
    },
    last: {
      render: () => <PageDots pages={PAGES} selected="map" onSelect={onChange} />,
      expect: (s) => expect(s.getByRole('button', { name: '정보 보기' })).toBeSelected(),
    },
  },
  'dot-map': {
    located: {
      // 서쪽 절반만 육지인 가짜 데이터
      render: () => <DotMap location={{ latitude: 33.5, longitude: 126.53 }} isLand={(p) => p.longitude < 126.5} placeName="제주에서 23km" summary="2026.10.03 15:20 · 24mm · f/1.8 · 1/120s · ISO 64" details={['RF24-70mm F2.8 L IS USM']} />,
      expect: async (s) => {
        const map = s.getByRole('img', { name: '찍은 곳 지도, 제주에서 23km' });
        await fireEvent(map, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 270, height: 300 } } });
        const dots = s.getByTestId('dot-map');
        // 270×300에 41열이면 45행. 가운데(126.53°)를 뺀 서쪽 20열만 육지 + 후광 + 찍은 위치
        expect(dots.children).toHaveLength(20 * 45 + 2);
        expect(s.getByTestId('dot-map-marker')).toHaveStyle({ backgroundColor: color.accent });
        // 찍은 위치에서 멀수록 작은 점, 찍은 위치 점이 가장 크다(photo-info AC-008). 행마다 육지 점 20개
        const dot = (k: number) => { const c = dots.children[k]; if (typeof c === 'string') throw new Error('점이 아닌 글자 노드'); return c; };
        const size = (k: number) => StyleSheet.flatten(dot(k).props.style).width as number;
        const corner = size(0);
        const besideMarker = size(22 * 20 + 19);
        const marker = StyleSheet.flatten(s.getByTestId('dot-map-marker').props.style).width as number;
        expect(besideMarker).toBeGreaterThan(corner * 2);
        // 멀수록 흐려진다
        const alpha = (k: number) => StyleSheet.flatten(dot(k).props.style).opacity as number;
        expect(alpha(22 * 20 + 19)).toBeGreaterThan(alpha(0) * 3);
        expect(marker).toBeGreaterThan(besideMarker);
        // 정보는 지도 위에 겹친 반투명 레이어: 지도는 카드 전체(margin만), 레이어는 absolute·scrim(info-overlay AC-001)
        expect(map).toHaveStyle({ flex: 1, margin: space.lg });
        expect(s.getByTestId('dot-map-info')).toHaveStyle({ position: 'absolute', backgroundColor: color.scrim });
        // 글자: 장소 15 굵게, 나머지 12(AC-002). 위·경도 문구는 없다
        expect(s.getByText('제주에서 23km')).toHaveStyle({ color: color.onScrim, fontSize: font.size.body, fontWeight: font.weight.bold });
        expect(s.getByText('2026.10.03 15:20 · 24mm · f/1.8 · 1/120s · ISO 64')).toHaveStyle({ color: color.onScrim, fontSize: font.size.caption });
        expect(s.getByText('RF24-70mm F2.8 L IS USM')).toHaveStyle({ fontSize: font.size.caption });
        expect(s.getByText(MAP_CREDIT)).toHaveStyle({ fontSize: font.size.caption });
        expect(s.queryByText(/°N/)).toBeNull();
      },
    },
    'no-location': {
      render: () => <DotMap location={null} isLand={() => true} placeName={null} summary="2026.10.03 15:20 · ISO 64" />,
      expect: (s) => {
        expect(s.getByText('이 사진에는 위치 정보가 없어요.')).toBeTruthy();
        // 위치가 없어도 촬영 정보와 출처는 레이어에 보인다(info-overlay AC-004)
        expect(s.getByText('2026.10.03 15:20 · ISO 64')).toBeTruthy();
        expect(s.getByText(MAP_CREDIT)).toBeTruthy();
        expect(s.queryByRole('img')).toBeNull();
      },
    },
  },
  'choice-group': {
    first: {
      render: () => <ChoiceGroup label="프레임" options={FRAMES} selected="none" onSelect={onChange} />,
      expect: async (s) => {
        expect(s.getByText('프레임')).toBeTruthy();
        expect(s.getByRole('radio', { name: '없음' })).toBeChecked();
        expect(s.getByRole('radio', { name: 'wide' })).not.toBeChecked();
        expect(s.getByRole('radio', { name: 'camera info' })).toHaveStyle({ minHeight: touch.min });
        onChange.mockClear();
        await fireEvent.press(s.getByRole('radio', { name: 'wide' }));
        expect(onChange).toHaveBeenCalledWith('wide');
      },
    },
    last: {
      render: () => <ChoiceGroup label="프레임" options={FRAMES} selected="wide" onSelect={onChange} />,
      expect: (s) => {
        expect(s.getByRole('radio', { name: 'wide' })).toBeChecked();
        expect(s.getByRole('radio', { name: '없음' })).not.toBeChecked();
        expect(s.getByText('wide')).toHaveStyle({ color: color.accentText, fontWeight: font.weight.bold });
      },
    },
  },
  'color-swatch': {
    selected: {
      render: () => <ColorSwatch tone="white" mark="W" label="흰색 배경" selected onPress={onPress} />,
      expect: async (s) => {
        expect(s.getByRole('radio', { name: '흰색 배경' })).toBeChecked();
        expect(s.getByText('W')).toHaveStyle({ color: frameSwatch.white.mark });
        onPress.mockClear();
        await fireEvent.press(s.getByRole('radio', { name: '흰색 배경' }));
        expect(onPress).toHaveBeenCalledTimes(1);
      },
    },
    unselected: {
      render: () => <ColorSwatch tone="black" mark="B" label="검은색 배경" selected={false} onPress={onPress} />,
      expect: (s) => {
        expect(s.getByRole('radio', { name: '검은색 배경' })).not.toBeChecked();
        expect(s.getByText('B')).toHaveStyle({ color: frameSwatch.black.mark });
      },
    },
  },
};
