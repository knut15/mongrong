import { render, screen } from '@testing-library/react-native';

import { Button, ChoiceGroup, PresetChip } from '../../src/presentation/components';
import { ThemeProvider, themeById } from '../../src/presentation/theme';

// 컴포넌트가 고정 색이 아니라 고른 테마의 색을 쓴다(themes REQ-002)
test('Provider 없이는 몽롱, 네이비 코랄 안에서는 코랄 버튼', async () => {
  await render(<Button label="저장" onPress={jest.fn()} />);
  expect(screen.getByRole('button', { name: '저장' })).toHaveStyle({ backgroundColor: '#B9A5F7' });
  await render(
    <ThemeProvider theme={themeById('navyCoral')}>
      <Button label="저장" onPress={jest.fn()} />
    </ThemeProvider>,
  );
  expect(screen.getByRole('button', { name: '저장' })).toHaveStyle({ backgroundColor: '#FF7A66' });
});

test('밝은 테마의 선택된 이름은 글자용 강조색(대비 4.5:1)', async () => {
  await render(
    <ThemeProvider theme={themeById('whiteBlue')}>
      <ChoiceGroup label="프레임" options={[{ key: 'none', label: '없음' }, { key: 'wide', label: '와이드' }]} selected="wide" onSelect={jest.fn()} />
      <PresetChip name="몽롱" selected onPress={jest.fn()} />
    </ThemeProvider>,
  );
  expect(screen.getByText('와이드')).toHaveStyle({ color: '#1A6AD6' });
  // 필름 칩의 이름은 사진 위 어두운 받침에 올라가 테마와 상관없이 밝은 글자다(tab-polish REQ-003)
  expect(screen.getByText('몽롱')).toHaveStyle({ color: themeById('whiteBlue').palette.onScrim });
});
