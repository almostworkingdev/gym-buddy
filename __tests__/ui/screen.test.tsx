import { Text } from 'react-native';
import { screen } from '@testing-library/react-native';
import { renderScreen } from '../../test-utils/render';
import { Screen } from '@/ui/components/Screen';

it('keeps inputs above the keyboard', async () => {
  await renderScreen(<Screen title="T" footer={<Text>F</Text>}><Text>x</Text></Screen>);
  expect(screen.getByTestId('keyboard-avoider').props.behavior).toBe('padding');
});
