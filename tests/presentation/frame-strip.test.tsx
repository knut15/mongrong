// 편집 화면 프레임 선택의 "정보 띠"(frame-strip AC-005)
import { fireEvent, render, screen } from '@testing-library/react-native';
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
  await fireEvent.press(screen.getByRole('radio', { name: '정보 띠' }));
  expect(settings().frame).toBe('strip');
});
