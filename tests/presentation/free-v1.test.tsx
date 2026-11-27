// 무료 구성의 숨김과 프레임 이름(free-v1 AC-001~AC-003)
import { fireEvent, render, screen } from '@testing-library/react-native';

import { createPhotoExporter } from '../../src/application';
import { FILM_PRESETS, FREE_EDITION, type Edition } from '../../src/domain';
import { EditorScreen } from '../../src/presentation';
import { FakeLibrary, FakeRenderer, FakeReporter, FakeSharer, fixedClock, photo } from '../application/fakes';

jest.mock('react-native-safe-area-context', () => {
  const { View } = jest.requireActual('react-native');
  return { SafeAreaView: View };
});

const TOYS = ['Toy Pop', 'Toy Grey', 'Toy Cross'];

async function editor(edition?: Edition) {
  const deps = { renderer: new FakeRenderer(), library: new FakeLibrary(), sharer: new FakeSharer(), reporter: new FakeReporter(), clock: fixedClock };
  await render(<EditorScreen photo={photo} pick={async () => ({ kind: 'cancelled' })} capture={async () => ({ kind: 'cancelled' })} exporter={createPhotoExporter(deps)} clock={fixedClock} reporter={deps.reporter} Preview={() => null} onOpenSettings={jest.fn()} edition={edition} />);
}
describe('무료 구성', () => {
  test('토이 필름 3개가 없고 개수는 16개, "새" 표시도 없다(AC-001)', async () => {
    await editor(FREE_EDITION);
    for (const name of TOYS) expect(screen.queryByRole('button', { name: `${name} 필름` })).toBeNull();
    expect(screen.getByText('16개')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: / 필름$/ })).toHaveLength(16);
    expect(screen.queryByText('새')).toBeNull();
  });

  test('프레임 선택지는 없음·camera info 둘이다(AC-002)', async () => {
    await editor(FREE_EDITION);
    await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
    await fireEvent.press(screen.getByRole('button', { name: '프레임' }));
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    expect(screen.getByRole('radio', { name: '없음' })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'camera info' })).toBeTruthy();
  });
});

test('기본 구성은 필름 19개, 프레임 없음·camera info·wide·date(AC-003)', async () => {
  await editor();
  for (const p of FILM_PRESETS) expect(screen.getByRole('button', { name: `${p.name} 필름` })).toBeTruthy();
  expect(screen.getByText('19개')).toBeTruthy();
  await fireEvent.press(screen.getByRole('tab', { name: 'Effect' }));
  await fireEvent.press(screen.getByRole('button', { name: '프레임' }));
  expect(screen.getAllByRole('radio')).toHaveLength(4);
  for (const name of ['없음', 'camera info', 'wide', 'date']) expect(screen.getByRole('radio', { name })).toBeTruthy();
});
