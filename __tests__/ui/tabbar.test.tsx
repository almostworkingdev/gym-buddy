import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QuietTabBar } from '@/ui/components/QuietTabBar';
import { scrollStep } from '@/ui/tabBarScroll';
import { ThemeProvider } from '@/ui/ThemeProvider';

describe('scrollStep', () => {
  const run = (from: { anchor: number | null; hidden: boolean }, ys: number[]) => ys.reduce(scrollStep, from);
  it('hides after scrolling down past the top', () => expect(run({ anchor: 0, hidden: false }, [100]).hidden).toBe(true));
  it('ignores small moves', () => expect(run({ anchor: 100, hidden: true }, [95]).hidden).toBe(true));
  it('shows when scrolling up', () => expect(run({ anchor: 100, hidden: true }, [60]).hidden).toBe(false));
  it('stays visible near the top', () => expect(run({ anchor: 30, hidden: false }, [50]).hidden).toBe(false));
  it('shows at the very top', () => expect(run({ anchor: 200, hidden: true }, [0]).hidden).toBe(false));
  it('a slow scroll up still shows the bar', () => expect(run({ anchor: 800, hidden: true }, [797, 794, 791, 788]).hidden).toBe(false));
  it('the first report after coming back to a tab only records the position', () => {
    expect(run({ anchor: null, hidden: false }, [800])).toEqual({ anchor: 800, hidden: false });
    expect(run({ anchor: null, hidden: false }, [800, 790]).hidden).toBe(false);
  });
});

describe('QuietTabBar', () => {
  const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };
  const wrap = (ui: React.ReactElement) => render(<SafeAreaProvider initialMetrics={metrics}><ThemeProvider mode="dark">{ui}</ThemeProvider></SafeAreaProvider>);
  it('has four tabs and only the active one shows its name', async () => {
    await wrap(<QuietTabBar active="food" onPress={jest.fn()} />);
    expect(screen.getAllByRole('tab')).toHaveLength(4);
    expect(screen.getByText('Food')).toBeTruthy();
    expect(screen.queryByText('Home')).toBeNull();
    expect(screen.queryByText('You')).toBeNull();
  });
  it('navigates by route name', async () => {
    const onPress = jest.fn();
    await wrap(<QuietTabBar active="index" onPress={onPress} />);
    await fireEvent.press(screen.getByRole('tab', { name: 'Progress' }));
    expect(onPress).toHaveBeenCalledWith('progress');
    await fireEvent.press(screen.getByRole('tab', { name: 'You' }));
    expect(onPress).toHaveBeenCalledWith('profile');
  });
});
