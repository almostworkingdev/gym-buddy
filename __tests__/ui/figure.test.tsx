import { AccessibilityInfo } from 'react-native';
import { act, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';
import { Figure } from '@/ui/components/Figure';
import { STANDING } from '@/domain/figure';

const squatBottom = { ...STANDING, hip: [50, 70] as [number, number], thigh: 80, shin: -20 };

it('flips between poses', async () => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false);
  await renderScreen(<Figure poses={[STANDING, squatBottom]} props={[]} label="Squat" />);
  expect(screen.getByLabelText('Squat').props.testID).toBe('pose-0');
  await act(async () => { jest.advanceTimersByTime(1300); });
  expect(screen.getByLabelText('Squat').props.testID).toBe('pose-1');
  jest.useRealTimers();
});

it('holds still for reduced motion', async () => {
  jest.useFakeTimers();
  jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true);
  await renderScreen(<Figure poses={[STANDING, squatBottom]} props={[]} label="Squat" />);
  await act(async () => { jest.advanceTimersByTime(3000); });
  expect(screen.getByLabelText('Squat').props.testID).toBe('pose-0');
  jest.useRealTimers();
});
