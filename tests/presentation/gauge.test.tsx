import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { useEffect, useState } from 'react';
import { ScrollView } from 'react-native';

import { GAUGE_UNIT, IntensitySlider } from '../../src/presentation/components/IntensitySlider';

// 눈금 게이지(compare-gauge REQ-002)
// 테스트가 바깥에서 값을 바꿀 수 있게 setter를 모듈 변수로 내보낸다
const external: { set: (n: number) => void } = { set: () => {} };
function Harness({ initial, min, max, onValue }: { initial: number; min?: number; max?: number; onValue?: (v: number) => void }) {
  const [v, setV] = useState(initial);
  useEffect(() => {
    external.set = setV;
  }, []);
  return <IntensitySlider label="밝기" min={min} max={max} value={v} onChange={(n) => { setV(n); onValue?.(n); }} />;
}
const offset = (x: number) => ({ nativeEvent: { contentOffset: { x, y: 0 } } });
/** 손가락으로 끄는 것처럼: 끌기 시작 → 스크롤 → 손 뗌 */
const scrollTo = async (x: number) => {
  const el = screen.getByTestId('gauge-scroll');
  await fireEvent(el, 'scrollBeginDrag', offset(x));
  await fireEvent.scroll(el, offset(x));
  await fireEvent(el, 'scrollEndDrag', offset(x));
};
const layout = async () => fireEvent(screen.getByTestId('gauge-scroll').parent!, 'layout', { nativeEvent: { layout: { width: 300, height: 44 } } });

test('눈금 37칸 위치로 끌면 값 37이 상자에 보인다(AC-006)', async () => {
  await render(<Harness initial={100} />);
  await scrollTo(37 * GAUGE_UNIT);
  expect(screen.getByTestId('intensity-value')).toHaveTextContent('37');
  expect(screen.getByLabelText('밝기').props.accessibilityValue).toMatchObject({ min: 0, max: 100, now: 37 });
});

test('편집 도구 범위(−100~100): +15는 "+15"로, 범위 밖은 끝에서 멈춘다(AC-007)', async () => {
  await render(<Harness initial={0} min={-100} max={100} />);
  await scrollTo(115 * GAUGE_UNIT);
  expect(screen.getByTestId('intensity-value')).toHaveTextContent('+15');
  await scrollTo(400 * GAUGE_UNIT);
  expect(screen.getByTestId('intensity-value')).toHaveTextContent('+100');
  await scrollTo(-50 * GAUGE_UNIT);
  expect(screen.getByTestId('intensity-value')).toHaveTextContent('-100');
});

test('값이 밖에서 바뀌면 눈금자가 그 위치로 옮겨 간다(AC-008)', async () => {
  const spy = jest.spyOn(ScrollView.prototype as unknown as { scrollTo: (o: unknown) => void }, 'scrollTo').mockImplementation(() => {});
  await render(<Harness initial={0} min={-100} max={100} />);
  await layout();
  spy.mockClear();
  await act(async () => external.set(25));
  expect(spy).toHaveBeenLastCalledWith({ x: 125 * GAUGE_UNIT, animated: false });
  spy.mockRestore();
});

test('스크린리더로 increment·decrement 하면 1씩 바뀌고 범위를 넘지 않는다(AC-009)', async () => {
  const seen: number[] = [];
  await render(<Harness initial={99} onValue={(v) => seen.push(v)} />);
  const gauge = screen.getByLabelText('밝기');
  expect(gauge.props.accessibilityRole).toBe('adjustable');
  await fireEvent(gauge, 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  await fireEvent(screen.getByLabelText('밝기'), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  await fireEvent(screen.getByLabelText('밝기'), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(seen).toEqual([100, 100, 99]);
});

// gauge-jitter: [이펙트]·[편집]에서 [필터]로 돌아오면 레이아웃 재배치 스크롤이 값을 바꿔 게이지가 요동쳤다
test('끌기 없이 오는 스크롤(레이아웃 재배치)은 값을 바꾸지 않는다(gauge-jitter AC-001)', async () => {
  const seen: number[] = [];
  await render(<Harness initial={100} onValue={(v) => seen.push(v)} />);
  await layout();
  await fireEvent.scroll(screen.getByTestId('gauge-scroll'), offset(55 * GAUGE_UNIT));
  await fireEvent.scroll(screen.getByTestId('gauge-scroll'), offset(0));
  expect(seen).toEqual([]);
  expect(screen.getByTestId('intensity-value')).toHaveTextContent('100');
});

test('손을 뗀 뒤 관성 이동은 값을 따르고, 멈춘 뒤 스크롤은 무시한다(gauge-jitter AC-002)', async () => {
  await render(<Harness initial={100} />);
  const el = screen.getByTestId('gauge-scroll');
  await fireEvent(el, 'scrollBeginDrag', offset(90 * GAUGE_UNIT));
  await fireEvent.scroll(el, offset(80 * GAUGE_UNIT));
  await fireEvent(el, 'scrollEndDrag', offset(80 * GAUGE_UNIT));
  await fireEvent(el, 'momentumScrollBegin', offset(80 * GAUGE_UNIT));
  await fireEvent.scroll(el, offset(72 * GAUGE_UNIT));
  await fireEvent(el, 'momentumScrollEnd', offset(72 * GAUGE_UNIT));
  expect(screen.getByTestId('intensity-value')).toHaveTextContent('72');
  await fireEvent.scroll(el, offset(10 * GAUGE_UNIT));
  expect(screen.getByTestId('intensity-value')).toHaveTextContent('72');
});
