import { KeyboardAvoidingView, Text } from 'react-native';
import { renderScreen } from '../../test-utils/render';
import { Screen } from '@/ui/components/Screen';

it('keeps inputs above the keyboard', async () => {
  const view = await renderScreen(<Screen title="T" footer={<Text>F</Text>}><Text>x</Text></Screen>);
  expect(view.UNSAFE_getByType(KeyboardAvoidingView).props.behavior).toBe('padding');
});
