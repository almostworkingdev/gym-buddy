import { fireEvent, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { QuietTabBar } from '@/ui/components/QuietTabBar';
import { nextHidden } from '@/ui/tabBarScroll';
import { ThemeProvider } from '@/ui/ThemeProvider';

describe('nextHidden', () => {
  it('hides after scrolling down past the top', () => expect(nextHidden(0, 100, false)).toBe(true));
  it('ignores small moves', () => expect(nextHidden(100, 95, true)).toBe(true));
  it('shows when scrolling up', () => expect(nextHidden(100, 60, true)).toBe(false));
  it('stays visible near the top', () => expect(nextHidden(30, 50, false)).toBe(false));
  it('shows at the very top', () => expect(nextHidden(200, 0, true)).toBe(false));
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
