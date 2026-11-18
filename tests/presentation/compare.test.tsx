import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';

import { CompareSlider, splitAt } from '../../src/presentation/components';

// 좌우 원본 비교 구분선(compare-gauge REQ-001)
function Harness({ onValue }: { onValue: (v: number) => void }) {
  const [v, setV] = useState(0.5);
  return <CompareSlider value={v} onChange={(n) => { setV(n); onValue(n); }} />;
}

async function setup() {
  const seen: number[] = [];
  await render(<Harness onValue={(v) => seen.push(Math.round(v * 100) / 100)} />);
  const el = screen.getByTestId('compare-slider');
  await fireEvent(el, 'layout', { nativeEvent: { layout: { width: 300, height: 400 } } });
  return { el: () => screen.getByTestId('compare-slider'), seen };
}

test('누른 곳과 끄는 곳으로 구분선이 따라오고 폭 밖은 0·1에서 멈춘다(AC-002)', async () => {
  const { el, seen } = await setup();
  await fireEvent(el(), 'responderGrant', { nativeEvent: { locationX: 90 } });
  await fireEvent(el(), 'responderMove', { nativeEvent: { locationX: -40 } });
  await fireEvent(el(), 'responderMove', { nativeEvent: { locationX: 420 } });
  expect(seen).toEqual([0.3, 0, 1]);
  expect(el().props.accessibilityValue).toMatchObject({ now: 100 });
  expect(splitAt(150, 0)).toBe(0.5);
});

test('스크린리더 increment·decrement는 10%씩 옮긴다(AC-003)', async () => {
  const { el, seen } = await setup();
  await fireEvent(el(), 'accessibilityAction', { nativeEvent: { actionName: 'increment' } });
  await fireEvent(el(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  await fireEvent(el(), 'accessibilityAction', { nativeEvent: { actionName: 'decrement' } });
  expect(seen).toEqual([0.6, 0.5, 0.4]);
  expect(el().props.accessibilityValue).toMatchObject({ now: 40, text: '원본 40%' });
});

test('구분선이 끝에 가까우면 그쪽 라벨을 숨겨 잘리지 않게 한다', async () => {
  const { el } = await setup();
  await fireEvent(el(), 'responderGrant', { nativeEvent: { locationX: 290 } });
  expect(screen.getByText('원본')).toBeTruthy();
  expect(screen.queryByText('보정')).toBeNull();
  await fireEvent(el(), 'responderMove', { nativeEvent: { locationX: 10 } });
  expect(screen.queryByText('원본')).toBeNull();
  expect(screen.getByText('보정')).toBeTruthy();
});
