/* eslint-disable import/first -- jest.mock must precede the imports it mocks */
import { fireEvent, screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';

jest.mock('@/state/useAppStore', () => {
  const { createAppStore } = jest.requireActual('@/state/store');
  const mem = new Map<string, string>();
  return { useAppStore: createAppStore({ getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }) };
});
jest.mock('expo-router', () => ({ router: { push: jest.fn(), replace: jest.fn(), back: jest.fn(), navigate: jest.fn(), dismissTo: jest.fn() }, useLocalSearchParams: () => ({}) }));
jest.mock('expo-camera', () => {
  const { Pressable, Text } = jest.requireActual('react-native');
  return {
    useCameraPermissions: () => [{ granted: true, canAskAgain: true }, jest.fn()],
    CameraView: ({ onBarcodeScanned }: { onBarcodeScanned?: (r: { data: string }) => void }) => (
      <>
        <Pressable accessibilityRole="button" accessibilityLabel="fake scan" onPress={() => onBarcodeScanned?.({ data: '6001234567890' })}><Text>cam</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="burst" onPress={() => { for (let i = 0; i < 5; i++) onBarcodeScanned?.({ data: '6001234567890' }); }}><Text>burst</Text></Pressable>
      </>
    ),
  };
});

import { router } from 'expo-router';
import { useAppStore } from '@/state/useAppStore';
import { emptyAppData } from '@/domain/types';
import { ScanScreen } from '@/features/food/ScanScreen';

const respond = (status: number, body: unknown) => jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: status === 200, status, json: async () => body } as Response);
beforeEach(() => { jest.restoreAllMocks(); jest.clearAllMocks(); useAppStore.getState().replaceAll({ ...emptyAppData }); });

it('found on Open Food Facts → cached and picked on the Food tab', async () => {
  respond(200, { status: 1, product: { product_name: 'Bar', nutriments: { proteins_100g: 30, 'energy-kcal_100g': 380 } } });
  await renderScreen(<ScanScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'fake scan' }));
  const f = useAppStore.getState().food.foods[0];
  expect(f).toMatchObject({ name: 'Bar', barcode: '6001234567890', source: 'off' });
  expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/food', params: { pick: f.id, at: expect.any(String) } });
});

it('already scanned before → no network call', async () => {
  const f = useAppStore.getState().saveFood({ name: 'Mine', per100: { protein: 1, kcal: 1 }, barcode: '6001234567890', source: 'custom' });
  const spy = respond(200, {});
  await renderScreen(<ScanScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'fake scan' }));
  expect(spy).not.toHaveBeenCalled();
  expect(router.dismissTo).toHaveBeenCalledWith({ pathname: '/food', params: { pick: f.id, at: expect.any(String) } });
});

it('not found → add it yourself, saved against the barcode', async () => {
  respond(404, { status: 0 });
  await renderScreen(<ScanScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'fake scan' }));
  expect(screen.getByText(/isn’t in Open Food Facts yet/)).toBeTruthy();
  await fireEvent.changeText(screen.getByLabelText('Food name'), 'Local rusks');
  await fireEvent.changeText(screen.getByLabelText('Protein per 100 g'), '9');
  await fireEvent.changeText(screen.getByLabelText('Calories per 100 g'), '420');
  await fireEvent.press(screen.getByRole('button', { name: 'Save food' }));
  expect(useAppStore.getState().food.foods[0]).toMatchObject({ name: 'Local rusks', barcode: '6001234567890', source: 'custom', per100: { protein: 9, kcal: 420 } });
  expect(router.dismissTo).toHaveBeenCalled();
});

it('a burst of scan events only looks up once', async () => {
  const spy = respond(200, { status: 1, product: { product_name: 'Bar', nutriments: { proteins_100g: 30, 'energy-kcal_100g': 380 } } });
  await renderScreen(<ScanScreen />);
  await fireEvent.press(screen.getByRole('button', { name: 'burst' }));
  expect(spy).toHaveBeenCalledTimes(1);
  expect(router.dismissTo).toHaveBeenCalledTimes(1);
});
