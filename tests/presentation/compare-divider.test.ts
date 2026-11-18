import { dividerInset } from '../../src/presentation/components/CompareSlider';

// 사진 밖으로 나간 구분선은 위아래 빈 공간의 절반(compare-line AC-003)
test('가로 사진: 빈 공간 한쪽의 절반만큼 들어온다', () => {
  expect(dividerInset(300, 400, 4 / 3)).toBe(43.75);
});

test('사진이 영역을 채우거나 비율을 모르면 끝까지', () => {
  expect(dividerInset(300, 400, 3 / 4)).toBe(0);
  expect(dividerInset(300, 400, 0.5)).toBe(0);
  expect(dividerInset(300, 400)).toBe(0);
  expect(dividerInset(0, 0, 4 / 3)).toBe(0);
});
