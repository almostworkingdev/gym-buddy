/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn() }, useLocalSearchParams: () => ({}) }));

import { router } from 'expo-router';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { WHATS_NEW } from '@/content/whatsNew';
import { IntroScreen } from '@/features/onboarding/IntroScreen';
import { WhatsNewCard } from '@/features/home/WhatsNewCard';

beforeEach(() => { jest.clearAllMocks(); useAppStore.getState().replaceAll({ ...emptyAppData }); });

it('new users: intro cards, then Home; they are not shown "What\'s new" afterwards', async () => {
  await renderScreen(<IntroScreen />);
  expect(screen.getByText('Your plan is ready')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Next' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Start' }));
  expect(router.replace).toHaveBeenCalledWith('/');
  expect(useAppStore.getState().settings.seenWhatsNew).toBe(WHATS_NEW.version);
});

it('people who updated see "What\'s new" once', async () => {
  const r = await renderScreen(<WhatsNewCard />);
  expect(screen.getByText(`New in ${WHATS_NEW.version}`)).toBeTruthy();
  expect(screen.getByText('Home screen widget')).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: 'Got it' }));
  await r.rerender(<WhatsNewCard />);
  expect(screen.queryByText(`New in ${WHATS_NEW.version}`)).toBeNull();
});
