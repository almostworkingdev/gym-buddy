/** The exercise that is open on the workout screen: the one picked, else the first with a set left, else none. */
export function currentLogId(exercises: { id: string; sets: { done: boolean }[] }[], chosen: string | null): string | null {
  if (chosen && exercises.some((l) => l.id === chosen)) return chosen;
  return exercises.find((l) => l.sets.some((s) => !s.done))?.id ?? null;
}
