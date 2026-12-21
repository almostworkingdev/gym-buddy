import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { Button } from '@/ui/components/Button';
import { NumberField } from '@/ui/components/NumberField';
import { StatTile } from '@/ui/components/StatTile';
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

describe('redesign: graphite components', () => {
  const { darkTheme } = jest.requireActual('@/ui/theme');
  const bgOf = (el: { props: { style?: unknown } }) => (StyleSheet.flatten(el.props.style as never) as { backgroundColor?: string } | undefined)?.backgroundColor;
  it('primary Button is a white pill', async () => {
    await wrap(<Button label="Go" onPress={jest.fn()} />);
    expect(bgOf(screen.getByRole('button', { name: 'Go' }))).toBe(darkTheme.color.text);
  });
  it('StatTile numbers are text-coloured, not orange', async () => {
    await wrap(<StatTile label="Week streak" value="5" />);
    expect(StyleSheet.flatten(screen.getByText('5').props.style)).toMatchObject({ color: darkTheme.color.text });
  });
  it('bare NumberField has no steppers', async () => {
    await wrap(<NumberField bare value={60} onChange={jest.fn()} step={2.5} unit="kg" accessibilityLabel="Weight" />);
    expect(screen.queryByLabelText('Increase Weight')).toBeNull();
  });
  it('bare NumberField parses typed decimals and clearing', async () => {
    const onChange = jest.fn();
    await wrap(<NumberField bare value={null} onChange={onChange} step={1} unit="kg" accessibilityLabel="Weight" />);
    await fireEvent.changeText(screen.getByLabelText('Weight'), '82.5');
    expect(onChange).toHaveBeenLastCalledWith(82.5);
    await fireEvent.changeText(screen.getByLabelText('Weight'), '82,5');
    expect(onChange).toHaveBeenLastCalledWith(82.5);
    await fireEvent.changeText(screen.getByLabelText('Weight'), '');
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
  it('ProgressRing draws in the given colour', async () => {
    const { ProgressRing } = jest.requireActual('@/ui/components/ProgressRing');
    // react-native-svg encodes colours as ARGB ints: #FF6B35 -> 0xFFFF6B35.
    const orange = String(0xffff6b35);
    await wrap(<ProgressRing progress={0.5} label="96 g" color="#FF6B35" />);
    expect(JSON.stringify(screen.toJSON())).toContain(orange);
    await wrap(<ProgressRing progress={0.5} label="1,240" />);
    expect(JSON.stringify(screen.toJSON())).not.toContain(orange);
  });
  it('selected Chip is not orange', async () => {
    const { Chip } = jest.requireActual('@/ui/components/Chip');
    await wrap(<Chip label="kg" selected onPress={jest.fn()} />);
    expect(bgOf(screen.getByLabelText('kg'))).toBe(darkTheme.color.text);
  });
});
