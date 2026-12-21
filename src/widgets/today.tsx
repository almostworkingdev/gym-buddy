import { Column, Row, Text } from '@expo/ui/jetpack-compose';
import { background, cornerRadius, fillMaxSize, openURL, paddingAll, weight } from '@expo/ui/jetpack-compose/modifiers';
import { createWidget } from 'expo-widgets';

import type { WidgetProps } from '@/domain/widget';

/**
 * Android home screen widget. The 'widget' function is turned into a standalone string at build time,
 * so it may only use its props and Expo UI components — no app imports, no outside variables.
 */
const TodayWidget = (props: WidgetProps) => {
  'widget';
  const now = new Date();
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  const fresh = props.day === `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  const card = [fillMaxSize(), background('#0C0C0D'), cornerRadius(16), paddingAll(14), openURL('gymbuddy://')];
  if (!fresh) {
    return (
      <Column modifiers={card} verticalArrangement={{ spacedBy: 4 }}>
        <Text color="#8D8D96" style={{ fontSize: 13, fontWeight: '600' }}>Gym Buddy</Text>
        <Text color="#F4F4F5" style={{ fontSize: 16 }}>Open the app to update today</Text>
        {props.dayLabel ? <Text color="#8D8D96" style={{ fontSize: 12 }}>{`Last updated ${props.dayLabel}`}</Text> : null}
      </Column>
    );
  }
  return (
    <Row modifiers={card} horizontalArrangement={{ spacedBy: 14 }}>
      <Column modifiers={[weight(1)]} verticalArrangement={{ spacedBy: 2 }}>
        <Text color="#8D8D96" style={{ fontSize: 12 }}>Protein left</Text>
        <Text color="#FF6B35" style={{ fontSize: 26, fontWeight: '700' }}>{`${props.proteinLeft} g`}</Text>
        <Text color="#8D8D96" style={{ fontSize: 12 }}>{`of ${props.proteinGoal} g · ${props.kcalLeft} kcal left`}</Text>
      </Column>
      <Column modifiers={[weight(1)]} verticalArrangement={{ spacedBy: 2 }}>
        <Text color="#8D8D96" style={{ fontSize: 12 }}>{props.dayLabel}</Text>
        <Text color="#F4F4F5" style={{ fontSize: 18, fontWeight: '600' }} maxLines={1}>{props.today}</Text>
        <Text color="#8D8D96" style={{ fontSize: 12 }}>{`${props.weekDone} of ${props.weekGoal} this week`}</Text>
      </Column>
    </Row>
  );
};

// Placeholder until the app sends real numbers: shows "Open the app to update today".
const EMPTY: WidgetProps = { day: '', dayLabel: '', proteinLeft: 0, proteinGoal: 0, kcalLeft: 0, today: '', weekDone: 0, weekGoal: 0 };
export const todayWidget = createWidget<WidgetProps>('Today', TodayWidget, EMPTY);
