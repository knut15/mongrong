// 편집 화면 프레임 선택의 "정보 띠"(frame-strip AC-005)
import { fireEvent, render, screen, within } from '@testing-library/react-native';
import { Text } from 'react-native';

import { createPhotoExporter, type Photo } from '../../src/application';
import type { EditSettings } from '../../src/domain';
import { EditorScreen, type PreviewProps } from '../../src/presentation';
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

test('프레임에서 "정보 띠"를 고르면 설정의 frame이 strip', async () => {
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  await render(<EditorScreen photo={portrait} pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={SpyPreview} onOpenSettings={jest.fn()} />);
  await fireEvent(screen.getByTestId('photo-area'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } } });
  await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
  await fireEvent.press(screen.getByRole('button', { name: '프레임' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'date' }));
  expect(settings().frame).toBe('strip');
});

test('와이드를 고르면 배경 버튼이 나오고 "검은색 배경"을 누르면 wideBackground가 black, 와이드가 아니면 버튼이 없다(AC-007)', async () => {
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  await render(<EditorScreen photo={portrait} pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={SpyPreview} onOpenSettings={jest.fn()} />);
  await fireEvent(screen.getByTestId('photo-area'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } } });
  await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
  await fireEvent.press(screen.getByRole('button', { name: '프레임' }));
  expect(screen.queryByRole('radio', { name: '검은색 배경' })).toBeNull();
  await fireEvent.press(screen.getByRole('radio', { name: 'wide' }));
  expect(settings().wideBackground).toBe('white');
  await fireEvent.press(screen.getByRole('radio', { name: '검은색 배경' }));
  expect(settings().wideBackground).toBe('black');
});

test('와이드에서 W·B 원형 버튼이 위치 눈금과 같은 줄에 있고 선택 상태가 바뀐다(AC-009)', async () => {
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  await render(<EditorScreen photo={portrait} pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={SpyPreview} onOpenSettings={jest.fn()} />);
  await fireEvent(screen.getByTestId('photo-area'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 300, height: 400 } } });
  await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
  await fireEvent.press(screen.getByRole('button', { name: '프레임' }));
  await fireEvent.press(screen.getByRole('radio', { name: 'wide' }));
  expect(screen.getByText('W')).toBeTruthy();
  expect(screen.getByText('B')).toBeTruthy();
  expect(screen.getByRole('radio', { name: '흰색 배경' })).toBeChecked();
  expect(screen.getByRole('radio', { name: '검은색 배경' })).not.toBeChecked();
  // 눈금(와이드 위치)과 버튼은 같은 줄 안에 있다
  const row = within(screen.getByTestId('wide-row'));
  expect(row.getByLabelText('와이드 위치')).toBeTruthy();
  expect(row.getByRole('radio', { name: '검은색 배경' })).toBeTruthy();
  await fireEvent.press(screen.getByRole('radio', { name: '검은색 배경' }));
  expect(screen.getByRole('radio', { name: '검은색 배경' })).toBeChecked();
  expect(screen.getByRole('radio', { name: '흰색 배경' })).not.toBeChecked();
});
