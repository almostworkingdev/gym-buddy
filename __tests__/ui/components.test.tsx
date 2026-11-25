import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Button } from '@/ui/components/Button';
import { NumberField } from '@/ui/components/NumberField';
import { ThemeProvider } from '@/ui/ThemeProvider';

const wrap = (ui: React.ReactElement) => render(<ThemeProvider mode="dark">{ui}</ThemeProvider>);

describe('NumberField', () => {
  it('steps up by step', async () => {
    const onChange = jest.fn();
    await wrap(<NumberField value={60} onChange={onChange} step={2.5} unit="kg" accessibilityLabel="Weight" />);
    await fireEvent.press(screen.getByLabelText('Increase Weight'));
    expect(onChange).toHaveBeenCalledWith(62.5);
  });
  it('never steps below zero', async () => {
    const onChange = jest.fn();
    await wrap(<NumberField value={1} onChange={onChange} step={2.5} unit="kg" accessibilityLabel="Weight" />);
    await fireEvent.press(screen.getByLabelText('Decrease Weight'));
    expect(onChange).toHaveBeenCalledWith(0);
  });
  it('parses comma decimals', async () => {
    const onChange = jest.fn();
    await wrap(<NumberField value={null} onChange={onChange} step={1} unit="kg" accessibilityLabel="Weight" />);
    await fireEvent.changeText(screen.getByLabelText('Weight'), '62,5');
    expect(onChange).toHaveBeenLastCalledWith(62.5);
  });
  it('reports junk as null', async () => {
    const onChange = jest.fn();
    await wrap(<NumberField value={null} onChange={onChange} step={1} unit="kg" accessibilityLabel="Weight" />);
    await fireEvent.changeText(screen.getByLabelText('Weight'), 'abc');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});

describe('Button', () => {
  it('is an accessible button at least 48dp tall', async () => {
    const onPress = jest.fn();
    await wrap(<Button label="Start" onPress={onPress} />);
    const btn = screen.getByRole('button', { name: 'Start' });
    expect(StyleSheet.flatten(btn.props.style).minHeight).toBeGreaterThanOrEqual(48);
    await fireEvent.press(btn);
    expect(onPress).toHaveBeenCalled();
  });
});
