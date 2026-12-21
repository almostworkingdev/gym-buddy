let mockGranted: { recordType: string; accessType: string }[] = [];
jest.mock('react-native-health-connect', () => ({
  SdkAvailabilityStatus: { SDK_AVAILABLE: 3 },
  getSdkStatus: jest.fn(async () => 3),
  initialize: jest.fn(async () => true),
  requestPermission: jest.fn(async () => mockGranted),
  getGrantedPermissions: jest.fn(async () => mockGranted),
  aggregateRecord: jest.fn(async ({ recordType }: { recordType: string }) =>
    recordType === 'Steps' ? { COUNT_TOTAL: 8200 } : { ACTIVE_CALORIES_TOTAL: { inKilocalories: 410 } }),
  aggregateGroupByPeriod: jest.fn(async () => [{ result: { COUNT_TOTAL: 9000 }, startTime: '2026-12-20T00:00:00', endTime: '2026-12-21T00:00:00' }]),
}));

// eslint-disable-next-line import/first
import { todayHealth } from '@/services/health';

it('only Steps allowed: steps still come through, calories are 0', async () => {
  mockGranted = [{ recordType: 'Steps', accessType: 'read' }];
  expect(await todayHealth()).toEqual({ activeKcal: 0, steps: 8200, stepDays: ['2026-12-20'], canSteps: true });
});

it('nothing allowed: null', async () => {
  mockGranted = [];
  expect(await todayHealth()).toBeNull();
});

it('both allowed: both come through', async () => {
  mockGranted = [{ recordType: 'Steps', accessType: 'read' }, { recordType: 'ActiveCaloriesBurned', accessType: 'read' }];
  expect(await todayHealth()).toMatchObject({ activeKcal: 410, steps: 8200 });
});
