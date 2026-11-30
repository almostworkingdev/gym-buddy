import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/** Current date, refreshed when the app comes back to the foreground (so "today" rolls over after midnight). */
export function useToday(): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') setNow(new Date()); });
    return () => sub.remove();
  }, []);
  return now;
}
