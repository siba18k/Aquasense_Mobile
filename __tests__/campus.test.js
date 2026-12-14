const mockStorage = new Map();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key) => Promise.resolve(mockStorage.has(key) ? mockStorage.get(key) : null)),
    setItem: jest.fn((key, val) => {
      mockStorage.set(key, val);
      return Promise.resolve();
    }),
    removeItem: jest.fn((key) => {
      mockStorage.delete(key);
      return Promise.resolve();
    }),
  },
}));

const mockEq = jest.fn();
const mockUpdate = jest.fn(() => ({ eq: mockEq }));
const mockMaybeSingle = jest.fn();
const mockSelectEq = jest.fn(() => ({ maybeSingle: mockMaybeSingle }));
const mockSelect = jest.fn(() => ({ eq: mockSelectEq }));

jest.mock('@/lib/supabase', () => ({
  supabase: {
    from: jest.fn(() => ({
      update: mockUpdate,
      select: mockSelect,
    })),
  },
}));

import {
  CAMPUSES,
  normalizeCampus,
  cacheCampus,
  getCachedCampus,
  setPendingCampus,
  applyPendingCampus,
  getCampusPreference,
} from '@/lib/campus';

beforeEach(() => {
  mockStorage.clear();
  jest.clearAllMocks();
});

describe('normalizeCampus', () => {
  test('normalizes shorthand and full campus codes regardless of case or spacing', () => {
    expect(normalizeCampus('apk')).toBe('UJ APK');
    expect(normalizeCampus('  apb  ')).toBe('UJ APB');
    expect(normalizeCampus('UJ swc')).toBe('UJ SWC');
    expect(normalizeCampus('UJ DFC')).toBe('UJ DFC');
  });

  test('returns null for unknown, empty, or null values', () => {
    expect(normalizeCampus('')).toBeNull();
    expect(normalizeCampus(null)).toBeNull();
    expect(normalizeCampus(undefined)).toBeNull();
    expect(normalizeCampus('WITS')).toBeNull();
    expect(normalizeCampus('UJ UNKNOWN')).toBeNull();
  });

  test('lists all four UJ campuses', () => {
    expect(CAMPUSES).toEqual(['UJ APK', 'UJ APB', 'UJ SWC', 'UJ DFC']);
  });
});

describe('campus caching and preference sync', () => {
  test('caches only valid normalized campuses', async () => {
    await cacheCampus('apb');
    expect(await getCachedCampus()).toBe('UJ APB');

    await cacheCampus('INVALID');
    expect(await getCachedCampus()).toBe('UJ APB');
  });

  test('applies and clears pending campus choice on successful Supabase update', async () => {
    mockEq.mockResolvedValueOnce({ error: null });
    await setPendingCampus('dfc');

    await applyPendingCampus('user-123');

    expect(mockUpdate).toHaveBeenCalledWith({ campus_preference: 'UJ DFC' });
    expect(mockEq).toHaveBeenCalledWith('id', 'user-123');
    expect(mockStorage.has('pending_campus_choice')).toBe(false);
  });

  test('retains pending campus choice when Supabase update returns an error', async () => {
    mockEq.mockResolvedValueOnce({ error: { message: 'network failure' } });
    await setPendingCampus('swc');

    await applyPendingCampus('user-123');

    expect(mockStorage.get('pending_campus_choice')).toBe('swc');
  });

  test('fetches and caches saved user campus preference', async () => {
    mockMaybeSingle.mockResolvedValueOnce({ data: { campus_preference: 'apk' } });

    const pref = await getCampusPreference('user-456');

    expect(pref).toBe('UJ APK');
    expect(await getCachedCampus()).toBe('UJ APK');
  });
});
