/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { AccessibilityInfo } from 'react-native';
import { act } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/services/haptics', () => ({ buzz: jest.fn() }));
import { RestSheet } from '@/features/workout/RestSheet';

beforeEach(() => jest.useFakeTimers({ now: 0 }));
afterEach(() => jest.useRealTimers());

it('announces the rest once at the start and once at the end, not every tick', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {});
  const view = await renderScreen(<RestSheet endsAt={3000} totalMs={3000} onAdd={() => {}} onSkip={() => {}} onDone={() => {}} />);
  expect(announce).toHaveBeenCalledTimes(1);
  expect(announce).toHaveBeenLastCalledWith('Rest started, 3 seconds');
  await act(async () => { jest.advanceTimersByTime(3500); });
  expect(announce).toHaveBeenCalledTimes(2);
  expect(announce).toHaveBeenLastCalledWith("Rest's up — next set");
  expect(JSON.stringify(view.toJSON())).not.toContain('accessibilityLiveRegion');
});
