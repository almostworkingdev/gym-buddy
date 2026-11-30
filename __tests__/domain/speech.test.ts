import { estimateSeconds, speechSupport } from '@/domain/speech';

const GB = 1024 ** 3;
it('rates the phone from its memory and chip', () => {
  expect(speechSupport({ totalMemory: 8 * GB, archs: ['arm64-v8a', 'armeabi-v7a'], yearClass: 2023 })).toBe('ok');
  expect(speechSupport({ totalMemory: 3 * GB, archs: ['arm64-v8a'], yearClass: 2019 })).toBe('slow');
  expect(speechSupport({ totalMemory: 6 * GB, archs: ['arm64-v8a'], yearClass: 2016 })).toBe('slow');
  expect(speechSupport({ totalMemory: 1.5 * GB, archs: ['arm64-v8a'], yearClass: 2018 })).toBe('unsupported');
  expect(speechSupport({ totalMemory: 4 * GB, archs: ['armeabi-v7a'], yearClass: 2018 })).toBe('unsupported');
  expect(speechSupport({ totalMemory: null, archs: null, yearClass: null })).toBe('slow');
});
it('estimates time for a video from the benchmark', () => {
  // one 30 s chunk ≈ encode + 40% of the 256-token decode
  expect(estimateSeconds({ encodeMs: 2000, decodeMs: 2500 }, 60)).toBe(6);
  expect(estimateSeconds({ encodeMs: 9000, decodeMs: 10000 }, 45)).toBe(26);
});
