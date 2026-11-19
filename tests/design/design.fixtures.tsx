import { fireEvent } from '@testing-library/react-native';
import type { ReactElement } from 'react';

import { GAUGE_UNIT } from '../../src/presentation/components/IntensitySlider';
import { color, font, line } from '../../src/presentation/theme/tokens';
import { Button, CompareButton, CompareSlider, IconButton, IntensitySlider, Notice, PresetChip, TabBar, ThemeOption, Toast, Toggle, ToolButton } from '../../src/presentation/components';
import { themeById } from '../../src/presentation/theme';

// design.config.cjs의 케이스·상태별 렌더와 실제 동작 확인(design-states.test.tsx가 실행한다).
type Fixture = { render: () => ReactElement; expect?: (screen: any) => void | Promise<void> };
const onPress = jest.fn();
const onChange = jest.fn();
const TABS = [{ key: 'filter', label: '필터' }, { key: 'effect', label: '이펙트' }, { key: 'edit', label: '편집' }] as const;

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
    mid: {
      render: () => <IntensitySlider value={50} onChange={onChange} />,
      expect: async (s) => {
        expect(s.getByTestId('intensity-value')).toHaveTextContent('50');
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
        expect(s.getByRole('tab', { name: '필터' }).parent?.props.accessibilityRole).toBe('tabbar');
        expect(s.getByRole('tab', { name: '필터' })).toBeSelected();
        expect(s.getByRole('tab', { name: '편집' })).not.toBeSelected();
        // 선택된 탭 칸은 강조색을 아주 옅게 깐다
        expect(s.getByRole('tab', { name: '필터' })).toHaveStyle({ backgroundColor: color.selectedTint });
        expect(s.getByRole('tab', { name: '편집' })).not.toHaveStyle({ backgroundColor: color.selectedTint });
        onChange.mockClear();
        await fireEvent.press(s.getByRole('tab', { name: '편집' }));
        expect(onChange).toHaveBeenCalledWith('edit');
      },
    },
    last: {
      render: () => <TabBar tabs={TABS} selected="edit" onSelect={onChange} />,
      expect: (s) => expect(s.getByRole('tab', { name: '편집' })).toBeSelected(),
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
      expect: (s) => expect(s.getByRole('button', { name: '채도, 조정됨' })).toBeTruthy(),
    },
  },
  'compare-button': {
    off: {
      render: () => <CompareButton active={false} onChange={onChange} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '원본 비교' });
        expect(b).not.toBeSelected();
        onChange.mockClear();
        await fireEvent.press(b);
        expect(onChange).toHaveBeenCalledWith(true);
      },
    },
    on: {
      render: () => <CompareButton active onChange={onChange} />,
      expect: async (s) => {
        const b = s.getByRole('button', { name: '원본 비교' });
        expect(b).toBeSelected();
        onChange.mockClear();
        await fireEvent.press(b);
        expect(onChange).toHaveBeenCalledWith(false);
      },
    },
  },
  'compare-slider': {
    center: {
      render: () => <CompareSlider value={0.5} onChange={onChange} photoAspect={4 / 3} />,
      expect: async (s) => {
        await fireEvent(s.getByTestId('compare-slider'), 'layout', { nativeEvent: { layout: { width: 300, height: 400 } } });
        const sl = s.getByLabelText('원본 비교 구분선');
        expect(sl.props.accessibilityRole).toBe('adjustable');
        expect(sl.props.accessibilityValue).toMatchObject({ now: 50, text: '원본 50%' });
        expect(s.getByText('원본')).toBeTruthy();
        expect(s.getByText('보정')).toBeTruthy();
        // 구분선은 1pt 반투명(compare-line AC-001)
        const divider = s.getByTestId('compare-divider');
        expect(divider).toHaveStyle({ width: line.hairline, backgroundColor: color.divider, left: 150 - line.hairline / 2 });
        // 300×400 영역의 4:3 사진(높이 225): 위아래 빈 공간 87.5의 절반만 나간다(compare-line AC-003)
        expect(divider).toHaveStyle({ top: 43.75, bottom: 43.75 });
      },
    },
    edge: {
      render: () => <CompareSlider value={1} onChange={onChange} />,
      expect: (s) => expect(s.getByLabelText('원본 비교 구분선').props.accessibilityValue).toMatchObject({ now: 100 }),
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
};
