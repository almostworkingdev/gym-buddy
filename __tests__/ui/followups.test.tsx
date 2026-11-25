import { fireEvent, render, screen } from '@testing-library/react-native';
import { ThemeProvider } from '@/ui/ThemeProvider';
import { renderScreen } from '../../test-utils/render';
import { NumberField } from '@/ui/components/NumberField';
import { SetRow } from '@/features/workout/SetRow';

it('NumberField keeps what you typed when the value only drifts by rounding', async () => {
  const field = (v: number | null) => <ThemeProvider mode="dark"><NumberField value={v} onChange={() => {}} step={5} unit="lb" accessibilityLabel="W" /></ThemeProvider>;
  const view = await render(field(null));
  await fireEvent.changeText(screen.getByLabelText('W'), '62,5');
  await view.rerender(field(62.5000000001));
  expect(screen.getByLabelText('W').props.value).toBe('62,5');
});

it('set number exposes a Remove set accessibility action', async () => {
  const onRemove = jest.fn();
  const set = { id: 's', weightKg: 60, reps: 8, durationSec: null, distanceKm: null, level: null, done: false };
  await renderScreen(<SetRow index={0} set={set} kind="strength" units="metric" onChange={() => {}} onToggle={() => {}} onRemove={onRemove} />);
  const num = screen.getByLabelText('Set 1');
  expect(num.props.accessibilityActions).toEqual([{ name: 'remove', label: 'Remove set' }]);
  await fireEvent(num, 'accessibilityAction', { nativeEvent: { actionName: 'remove' } });
  expect(onRemove).toHaveBeenCalled();
});
