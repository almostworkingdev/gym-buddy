import { ListGroup, ListRow } from '@/ui';

/** The ⋯ menu under the open exercise: how-to, plates, machine taken, too heavy, remove. */
export function ExerciseMenu({ items }: { items: { label: string; accessibilityLabel: string; onPress: () => void }[] }) {
  return (
    <ListGroup>
      {items.map((i) => <ListRow key={i.accessibilityLabel} title={i.label} accessibilityLabel={i.accessibilityLabel} onPress={i.onPress} />)}
    </ListGroup>
  );
}
