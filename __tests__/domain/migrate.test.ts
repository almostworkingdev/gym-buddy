import { withDefaults } from '@/domain/migrate';
import { emptyAppData } from '@/domain/types';

const v1 = {
  version: 1 as const,
  profile: { name: 'Jordan', dob: '1999-01-01', sex: 'male' as const, heightCm: 178, weightKg: 84, experience: 'beginner' as const, injuries: [], build: 'cut' as const, measuringEnabled: false },
  settings: { units: 'metric' as const, theme: 'dark' as const },
  gyms: [{ id: 'g1', name: 'Zone', equipment: ['dumbbells' as const], isHome: false }],
  sessions: [{ id: 's1', gymId: 'g1', openedAt: 1, pauses: [], exercises: [] }],
  active: null,
  customExercises: [],
};

it('keeps v1 data and adds plan-2 defaults', () => {
  const d = withDefaults(v1);
  expect(d.sessions).toEqual(v1.sessions);
  expect(d.gyms).toEqual(v1.gyms);
  expect(d.profile).toEqual(v1.profile);
  expect(d.schedule).toBeNull();
  expect(d.routine).toBeNull();
  expect(d.targets).toEqual({});
  expect(d.training).toEqual({ targetMinutes: 60, recent: [] });
});

it('leaves existing plan-2 fields alone', () => {
  const d = withDefaults({ ...emptyAppData, training: { targetMinutes: 50, recent: [] } });
  expect(d.training.targetMinutes).toBe(50);
});
