import { useMemo } from 'react';
import { HOME_GYM, availableExercises } from '@/domain/catalog';
import type { InjuryId } from '@/domain/types';
import { useAppStore } from '@/state/useAppStore';

const NO_INJURIES: InjuryId[] = [];

export function useAllGyms() {
  const gyms = useAppStore((s) => s.gyms);
  return useMemo(() => [...gyms, HOME_GYM], [gyms]);
}

export function useAvailableExercises(gymId: string | undefined) {
  const gyms = useAllGyms();
  const injuries = useAppStore((s) => s.profile?.injuries ?? NO_INJURIES);
  const custom = useAppStore((s) => s.customExercises);
  return useMemo(() => {
    const gym = gyms.find((g) => g.id === gymId) ?? HOME_GYM;
    return availableExercises(gym, injuries, custom);
  }, [gyms, gymId, injuries, custom]);
}
