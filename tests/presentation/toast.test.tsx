import { act, render, screen } from '@testing-library/react-native';
import { AccessibilityInfo, Animated, StyleSheet } from 'react-native';

import { Toast } from '../../src/presentation/components';

// 토스트 움직임(toast-motion REQ-001). 테스트 환경은 네이티브 애니메이션을 돌리지 않아,
// 시작 모습과 어떤 애니메이션을 시작하는지로 확인한다(실제 움직임은 시뮬레이터 캡처)
const transformOf = () => {
  const style = StyleSheet.flatten(screen.getByRole('status').parent?.props.style ?? {}) as { transform?: Record<string, number>[] };
  return Object.assign({}, ...(style.transform ?? []));
};

afterEach(() => jest.restoreAllMocks());

test('아래쪽에서 작게 시작해 스프링으로 제자리로 올라온다(AC-001)', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  const spring = jest.spyOn(Animated, 'spring');
  await render(<Toast message="저장했어요" bottom={100} onHide={jest.fn()} />);
  const start = transformOf();
  expect(start.translateY).toBeGreaterThan(0);
  expect(start.scale).toBeLessThan(1);
  await act(async () => {});
  expect(spring).toHaveBeenCalledTimes(1);
  expect(spring.mock.calls[0][1]).toMatchObject({ toValue: 1 });
});

test('동작 줄이기가 켜져 있으면 스프링 없이 바로 제자리(AC-002)', async () => {
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  const spring = jest.spyOn(Animated, 'spring');
  const timing = jest.spyOn(Animated, 'timing');
  await render(<Toast message="저장했어요" bottom={100} onHide={jest.fn()} />);
  await act(async () => {});
  expect(spring).not.toHaveBeenCalled();
  // 이동·크기는 시간 0으로 끝 값에 둔다(움직임 없음), 투명도만 시간을 들여 바뀐다
  expect(timing.mock.calls.map(([, config]) => config.duration)).toEqual(expect.arrayContaining([0]));
});
